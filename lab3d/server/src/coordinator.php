<?php
/* Lab3D server — coordinator (cycle 031). The state machine of §4 of docs/lab3d/architettura-server.md:
 * SCREEN -> VALIDATE -> BREED, with jobs leased to contributors and the request that completes the last
 * delivery of a phase running advance().
 *
 * KEY DESIGN CHOICE — the oracle is the only persisted truth. The GA run is NOT stored: on every request
 * it is REBUILT from the oracle by replaying the genetic decisions (no physics: the results are already
 * in the oracle). Consequences:
 *   - the run is bit-for-bit what Ga::replay/JS importRun produce, so the aliasing the JS reference relies
 *     on is preserved inside the call and never has to survive a JSON round-trip;
 *   - the completion order of the results is irrelevant (the oracle is keyed by genome+fidelity, P-024-TRANSPORT);
 *   - a crashed or hours-long run resumes exactly.
 * The cost is re-running the (cheap) genetic decisions per request; the (expensive) physics never runs here.
 */
declare(strict_types=1);

namespace Lab3d;

final class Coordinator
{
    public const VERSION = 1;
    public const LEASE_TTL = 120;   /* seconds a leased job is hidden from other contributors */

    private Store $store;
    private array $cfg;
    private ?string $token;

    public function __construct(Store $store, array $userCfg = [], ?string $token = null)
    {
        $this->store = $store;
        $this->cfg = Ga::cfgOf($userCfg);
        $this->token = $token;
    }

    public function requiresToken(): bool { return $this->token !== null && $this->token !== ''; }
    public function checkToken(?string $given): bool { return !$this->requiresToken() || ($given !== null && hash_equals($this->token, $given)); }

    /* ---------------- public operations ---------------- */

    /** Lease the next needed job to $contributor, or report that there is nothing (yet) to do. */
    public function nextJob(string $contributor, ?int $now = null): array
    {
        $now = $now ?? time();
        return $this->store->transact(function (array &$state) use ($contributor, $now) {
            $this->ensure($state, $now);
            $run = $this->replay($state);
            if ($run['stopped']) {
                return ['job' => null, 'reason' => 'stopped', 'stopped' => $run['stopped'], 'state' => $this->summary($run, $state, $now)];
            }
            $busy = 0;
            foreach ($this->pendingJobs($run) as $j) {
                $lease = $state['leases'][$j['jobId']] ?? null;
                $mine = $lease !== null && ($lease['by'] ?? null) === $contributor;
                if ($lease !== null && $lease['exp'] > $now && !$mine) { $busy++; continue; }
                $state['leases'][$j['jobId']] = ['exp' => $now + self::LEASE_TTL, 'by' => $contributor];
                $state['stats']['jobs'] = (int)($state['stats']['jobs'] ?? 0) + 1;
                if (!isset($state['stats']['by'][$contributor])) { $state['stats']['by'][$contributor] = 0; }
                return [
                    'job' => [
                        'jobId' => $j['jobId'],
                        'phase' => $j['phase'],
                        'genes' => $j['genes'],
                        'cfg' => ['n' => $j['cfg']['n'], 't' => $j['cfg']['t'], 'seeds' => $j['cfg']['seeds'], 'minCycle' => $j['cfg']['minCycle']],
                        'gen' => $run['gen'],
                    ],
                    'reason' => null,
                    'state' => $this->summary($run, $state, $now),
                ];
            }
            return ['job' => null, 'reason' => $busy > 0 ? 'busy' : 'idle', 'state' => $this->summary($run, $state, $now)];
        });
    }

    /** Validate and record a delivered result; the delivery that completes a phase advances the run. */
    public function submit(string $contributor, string $jobId, array $result, ?int $now = null): array
    {
        $now = $now ?? time();
        return $this->store->transact(function (array &$state) use ($contributor, $jobId, $result, $now) {
            $this->ensure($state, $now);
            $run = $this->replay($state);
            if ($run['stopped']) { return ['status' => 409, 'error' => 'run-stopped']; }
            if (array_key_exists($jobId, $state['oracle'])) {
                unset($state['leases'][$jobId]);
                return ['status' => 200, 'accepted' => false, 'reason' => 'already-done', 'state' => $this->summary($run, $state, $now)];
            }
            $known = null;
            foreach ($this->pendingJobs($run) as $j) { if ($j['jobId'] === $jobId) { $known = $j; break; } }
            if ($known === null) {
                $state['stats']['rejected'] = (int)($state['stats']['rejected'] ?? 0) + 1;
                $this->event($state, $now, 'reject', $contributor, 'unknown-job');
                return ['status' => 409, 'error' => 'unknown-job'];
            }
            $v = $this->validateResult($known, $result);
            if (!$v['ok']) {
                $state['stats']['rejected'] = (int)($state['stats']['rejected'] ?? 0) + 1;
                $this->event($state, $now, 'reject', $contributor, $v['error']);
                return ['status' => 422, 'error' => $v['error']];
            }
            $state['oracle'][$jobId] = $v['result'];
            unset($state['leases'][$jobId]);
            $state['stats']['submitted'] = (int)($state['stats']['submitted'] ?? 0) + 1;
            $state['stats']['by'][$contributor] = (int)($state['stats']['by'][$contributor] ?? 0) + 1;
            $this->event($state, $now, 'accept', $contributor, $known['phase']);
            $run2 = $this->replay($state);
            return ['status' => 200, 'accepted' => true, 'state' => $this->summary($run2, $state, $now)];
        });
    }

    /** The public progress of the shared run (what the dashboard reads). */
    public function status(?int $now = null): array
    {
        $now = $now ?? time();
        return $this->store->transact(function (array &$state) use ($now) {
            $this->ensure($state, $now);
            return $this->summary($this->replay($state), $state, $now);
        });
    }

    /** The reproducible registro: config + the delivered results, replayable with Ga::replay / JS importRun. */
    public function export(?int $now = null): array
    {
        return $this->store->transact(function (array &$state) use ($now) {
            $this->ensure($state, $now ?? time());
            return ['version' => self::VERSION, 'ga' => Ga::VERSION, 'config' => $state['cfg'],
                'oracle' => (object)$state['oracle'], 'stats' => $state['stats']];
        });
    }

    /** Start a fresh shared run (guarded by the token at the HTTP layer). */
    public function reset(?int $now = null): void
    {
        $now = $now ?? time();
        $this->store->transact(function (array &$state) use ($now) {
            $state = ['version' => self::VERSION, 'cfg' => $this->cfg, 'oracle' => [], 'leases' => [],
                'stats' => ['jobs' => 0, 'submitted' => 0, 'rejected' => 0, 'by' => [], 'started' => $now], 'events' => []];
            return null;
        });
    }

    /* ---------------- the GA state machine ---------------- */

    /** Rebuild the run from (config + oracle), advancing as far as the available results allow. */
    private function replay(array $state): array
    {
        $run = Ga::create($state['cfg']);
        $run['oracle'] = $state['oracle'];
        for ($guard = 0; $guard < 1000000; $guard++) {
            if ($run['stopped']) { break; }
            if ($run['evaluations'] >= $run['config']['budget']) { $run['stopped'] = 'budget'; break; }
            if ($this->missingScreen($run)) { break; }
            $ranked = Ga::phaseScreen($run);
            if ($this->missingValidate($run, $ranked)) { break; }
            Ga::phaseValidate($run, $ranked);
            Ga::phaseBreed($run, $ranked);
        }
        return $run;
    }

    private function missingScreen(array $run): bool
    {
        $fk = Ga::fkey($run['config']['fidelity']);
        foreach ($run['pop'] as $ind) {
            if ($ind->score !== null) { continue; }
            if (!array_key_exists(Ga::keyOf($ind->genes) . '#' . $fk, $run['oracle'])) { return true; }
        }
        return false;
    }

    private function missingValidate(array $run, array $ranked): bool
    {
        $fk = Ga::fkey($run['config']['validation']);
        $k = min($run['config']['topK'], count($ranked));
        for ($i = 0; $i < $k; $i++) {
            $ind = $ranked[$i];
            if ($ind->val !== null) { continue; }  /* already validated in this replay -> the oracle had it */
            if (!array_key_exists(Ga::keyOf($ind->genes) . '#' . $fk, $run['oracle'])) { return true; }
        }
        return false;
    }

    /** The evaluations the current phase still waits for (empty = nothing to hand out). */
    private function pendingJobs(array $run): array
    {
        if ($run['stopped']) { return []; }
        $out = [];
        $fk = Ga::fkey($run['config']['fidelity']);
        foreach ($run['pop'] as $ind) {
            if ($ind->score !== null) { continue; }
            $key = Ga::keyOf($ind->genes) . '#' . $fk;
            if (!array_key_exists($key, $run['oracle'])) {
                $out[$key] = ['jobId' => $key, 'genes' => $ind->genes, 'cfg' => $run['config']['fidelity'], 'phase' => 'screen'];
            }
        }
        if ($out) { return array_values($out); }
        $ranked = $run['pop'];
        usort($ranked, static function ($a, $b) { return $b->score <=> $a->score; });
        $k = min($run['config']['topK'], count($ranked));
        $fv = Ga::fkey($run['config']['validation']);
        for ($i = 0; $i < $k; $i++) {
            $ind = $ranked[$i];
            if ($ind->val !== null) { continue; }
            $key = Ga::keyOf($ind->genes) . '#' . $fv;
            if (!array_key_exists($key, $run['oracle'])) {
                $out[$key] = ['jobId' => $key, 'genes' => $ind->genes, 'cfg' => $run['config']['validation'], 'phase' => 'validate'];
            }
        }
        return array_values($out);
    }

    /* ---------------- result validation (the trust boundary) ---------------- */

    private function validateResult(array $job, array $res): array
    {
        $cfg = $job['cfg'];
        $seeds = $cfg['seeds'];
        if (!isset($res['perSeed']) || !is_array($res['perSeed'])) { return ['ok' => false, 'error' => 'missing-perSeed']; }
        if (count($res['perSeed']) !== count($seeds)) { return ['ok' => false, 'error' => 'wrong-seed-count']; }
        $in = [];
        foreach ($res['perSeed'] as $i => $r) {
            if (!is_array($r)) { return ['ok' => false, 'error' => 'bad-perSeed']; }
            if ((int)($r['seed'] ?? -1) !== (int)$seeds[$i]) { return ['ok' => false, 'error' => 'seed-mismatch']; }
            $score = $r['score'] ?? null;
            $minPhase = $r['minPhase'] ?? null;
            $cycles = $r['cycles'] ?? null;
            $cascade = $r['cascade'] ?? null;
            if (!$this->finite01($score) || !$this->finite01($minPhase) || !$this->finite01($cascade) || !$this->finiteNum($cycles)) {
                return ['ok' => false, 'error' => 'non-finite-or-out-of-range'];
            }
            $seq = (string)($r['seq'] ?? '');
            if (strlen($seq) > 64 || preg_match('/[^FTAW.\-]/', $seq) === 1) { return ['ok' => false, 'error' => 'bad-seq']; }
            $in[] = ['seed' => (int)$r['seed'], 'score' => (float)$score, 'cycles' => (float)$cycles, 'seq' => $seq,
                'flags' => is_array($r['flags'] ?? null) ? $r['flags'] : [],
                'violations' => max(0, min(64, (int)($r['violations'] ?? 0))),
                'minPhase' => (float)$minPhase, 'cascade' => (float)$cascade,
                'floorsPassed' => !empty($r['passes'])];
        }
        /* recompute the aggregation: the client may not invent a score, only (trusted) per-seed results */
        $agg = Fitness::combine($in, $cfg);
        if (!$this->finite01($agg['score'])) { return ['ok' => false, 'error' => 'recompute-not-finite']; }
        if (isset($res['score']) && is_numeric($res['score'])) {
            $claimed = (float)$res['score'];
            if (!is_finite($claimed) || abs($claimed - $agg['score']) > 1e-9 * max(1.0, abs($agg['score']))) {
                return ['ok' => false, 'error' => 'score-mismatch'];
            }
        }
        return ['ok' => true, 'result' => [
            'score' => $agg['score'], 'vector' => $agg['vector'], 'perSeed' => $agg['perSeed'],
            'floorsPassed' => $agg['floorsPassed'], 'evaluations' => count($seeds),
        ]];
    }

    private function finiteNum($v): bool { return (is_int($v) || is_float($v)) && is_finite((float)$v); }
    private function finite01($v): bool { return $this->finiteNum($v) && (float)$v >= -1e-9 && (float)$v <= 1 + 1e-9; }

    /* ---------------- state helpers ---------------- */

    private function ensure(array &$state, int $now): void
    {
        if (!isset($state['version']) || !isset($state['cfg']) || !isset($state['oracle'])) {
            $state = ['version' => self::VERSION, 'cfg' => $this->cfg, 'oracle' => [], 'leases' => [],
                'stats' => ['jobs' => 0, 'submitted' => 0, 'rejected' => 0, 'by' => [], 'started' => $now], 'events' => []];
        }
        $state['stats'] += ['jobs' => 0, 'submitted' => 0, 'rejected' => 0, 'by' => [], 'started' => $now];
        $state['events'] = $state['events'] ?? [];
        $state['leases'] = $state['leases'] ?? [];
    }

    private function event(array &$state, int $now, string $what, string $by, ?string $detail): void
    {
        $state['events'][] = ['t' => $now, 'what' => $what, 'by' => $by, 'detail' => $detail];
        if (count($state['events']) > 50) { $state['events'] = array_slice($state['events'], -50); }
    }

    private function summary(array $run, array $state, int $now): array
    {
        $s = Ga::summary($run);
        return [
            'version' => self::VERSION, 'ga' => Ga::VERSION, 'gen' => $s['gen'],
            'evaluations' => $s['evaluations'], 'budget' => $run['config']['budget'], 'level' => $s['level'],
            'stopped' => $s['stopped'], 'popSize' => $s['popSize'],
            'fidelity' => ['n' => $run['config']['fidelity']['n'], 't' => $run['config']['fidelity']['t'], 'seeds' => $run['config']['fidelity']['seeds']],
            'validation' => ['n' => $run['config']['validation']['n'], 't' => $run['config']['validation']['t'], 'seeds' => $run['config']['validation']['seeds']],
            'best' => $s['best'] ? ['score' => $s['best']['score'], 'vector' => $s['best']['vector'],
                'floorsPassed' => $s['best']['floorsPassed'], 'val' => $s['best']['val']] : null,
            'bestEver' => $s['bestEver'] ? ['score' => $s['bestEver']['score'], 'gen' => $s['bestEver']['gen'],
                'vector' => $s['bestEver']['vector'], 'genes' => $s['bestEver']['genes']] : null,
            'history' => $s['history'], 'archiveSize' => count($s['archive']),
            'pending' => count($this->pendingJobs($run)),
            'jobs' => ['served' => (int)$state['stats']['jobs'], 'submitted' => (int)$state['stats']['submitted'], 'rejected' => (int)$state['stats']['rejected']],
            'contributors' => count($state['stats']['by']), 'oracleSize' => count($state['oracle']),
            'updated' => $now,
        ];
    }
}
