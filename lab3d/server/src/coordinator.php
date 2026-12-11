<?php
/* Lab3D server — coordinator (cycle 031, reshaped in cycle 032). The state machine of §4 of
 * docs/lab3d/architettura-server.md: SCREEN -> VALIDATE -> BREED, with jobs leased to contributors and
 * the request that completes the last delivery of a phase running advance().
 *
 * KEY DESIGN CHOICE — the oracle is the only persisted truth. The GA run is NOT stored: on every request
 * it is REBUILT from the oracle by replaying the genetic decisions (no physics: the results are already
 * in the oracle). Consequences:
 *   - the run is bit-for-bit what Ga::replay/JS importRun produce, so the aliasing the JS reference relies
 *     on is preserved inside the call and never has to survive a JSON round-trip;
 *   - the completion order of the results is irrelevant (the oracle is keyed by genome+fidelity, P-024-TRANSPORT);
 *   - a crashed or hours-long run resumes exactly.
 * The cost is re-running the (cheap) genetic decisions per request; the (expensive) physics never runs here.
 *
 * Cycle 032 changes, all driven by measurements (evidence-032/server-growth.php):
 *   - `advance()` is now a separate step: `submit()` replays ONCE and then CONTINUES from where the replay
 *     stopped, instead of replaying the whole run from generation 0 twice (measured: submit 90,5 -> 465,8 ms
 *     from gen 0 to gen 20 with popSize 16).
 *   - Every work answer carries `workState()` (5 fields) instead of the full `summary()` (history, bestEver
 *     with genes and vectors, fidelity configs...): the payload no longer grows with the generations
 *     (measured: job response 1268 -> 5485 B). The full history stays available on request: `status($full)`.
 *   - `population()` is new and read-only: this cycle's "page that visualises the GA population".
 *   - `status()` and `population()` use the store's SHARED read path: they no longer rewrite the state file.
 */
declare(strict_types=1);

namespace Lab3d;

final class Coordinator
{
    public const VERSION = 3;
    public const LEASE_TTL = 120;   /* seconds a leased job is hidden from other contributors */

    /* Protocol v3 (cycle 036) — the budget lives inside state.json, not a separate file. */
    public const BUDGET_DAY = 18000;    /* prudent: 36% of the 50k account limit, 10% below worst-case sim */
    public const BUDGET_CAP = 2000;     /* token bucket capacity (~1 full run) */
    public const PARK_CAP = 300;        /* max retryAfter seconds */
    public const HOLDER_TURN = 600;     /* max seconds one holder keeps the phase */
    public const ACTIVE_WINDOW = 600;   /* window for counting active (cid,tab) pairs */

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
                return ['job' => null, 'reason' => 'stopped', 'stopped' => $run['stopped'],
                    'state' => $this->workState($run, $state)];
            }
            $busy = 0;
            foreach ($this->pendingJobs($run) as $j) {
                $lease = $state['leases'][$j['jobId']] ?? null;
                $mine = $lease !== null && ($lease['by'] ?? null) === $contributor;
                if ($lease !== null && $lease['exp'] > $now) {
                    if ($mine) {
                        /* The same contributor already holds this job. Return it WITHOUT extending
                         * the expiry: a forged cookie that re-asks every N seconds must not renew
                         * the lease indefinitely (cycle 035, H1). */
                        return [
                            'job' => [
                                'jobId' => $j['jobId'],
                                'phase' => $j['phase'],
                                'genes' => $j['genes'],
                                'cfg' => ['n' => $j['cfg']['n'], 't' => $j['cfg']['t'], 'seeds' => $j['cfg']['seeds'], 'minCycle' => $j['cfg']['minCycle']],
                            ],
                            'reason' => null,
                            'state' => $this->workState($run, $state),
                        ];
                    }
                    $busy++; continue;
                }
                $state['leases'][$j['jobId']] = ['exp' => $now + self::LEASE_TTL, 'by' => $contributor];
                $state['stats']['jobs'] = (int)($state['stats']['jobs'] ?? 0) + 1;
                if (!isset($state['stats']['by'][$contributor])) { $state['stats']['by'][$contributor] = 0; }
                $this->pruneStats($state);
                return [
                    'job' => [
                        'jobId' => $j['jobId'],
                        'phase' => $j['phase'],
                        'genes' => $j['genes'],
                        'cfg' => ['n' => $j['cfg']['n'], 't' => $j['cfg']['t'], 'seeds' => $j['cfg']['seeds'], 'minCycle' => $j['cfg']['minCycle']],
                    ],
                    'reason' => null,
                    'state' => $this->workState($run, $state),
                ];
            }
            return ['job' => null, 'reason' => $busy > 0 ? 'busy' : 'idle', 'state' => $this->workState($run, $state)];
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
                return ['status' => 200, 'accepted' => false, 'reason' => 'already-done', 'state' => $this->workState($run, $state)];
            }
            $known = null;
            foreach ($this->pendingJobs($run) as $j) { if ($j['jobId'] === $jobId) { $known = $j; break; } }
            if ($known === null) {
                $state['stats']['rejected'] = (int)($state['stats']['rejected'] ?? 0) + 1;
                $this->event($state, $now, 'reject', $contributor, 'unknown-job');
                return ['status' => 409, 'error' => 'unknown-job'];
            }
            /* The contributor must hold the lease for this job, unless the lease has
             * already expired (the job is back in the pool). (cycle 035, H5) */
            $lease = $state['leases'][$jobId] ?? null;
            if ($lease !== null && ($lease['exp'] ?? 0) > $now && ($lease['by'] ?? null) !== $contributor) {
                $state['stats']['rejected'] = (int)($state['stats']['rejected'] ?? 0) + 1;
                $this->event($state, $now, 'reject', $contributor, 'not-your-lease');
                return ['status' => 409, 'error' => 'not-your-lease'];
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
            $this->pruneStats($state);
            $state['stats']['changed'] = $now;   /* the freshness the UI may show: data changed here */
            $this->event($state, $now, 'accept', $contributor, $known['phase']);
            /* ONE replay, then continue: the oracle just grew, so the run can only advance from where it
             * stopped. Deterministic, and identical to replaying from generation 0 (see protocol test). */
            $run['oracle'] = $state['oracle'];
            $this->advance($run);
            return ['status' => 200, 'accepted' => true, 'state' => $this->workState($run, $state)];
        });
    }

    /** Protocol v3 (cycle 036): replace separate job+submit with a single op=work.
     *  Delivers results, releases jobs, and asks for new work in one request.
     *  The whole phase goes to ONE holder; other tabs are parked with retryAfter.
     *  A global token bucket in state.json limits total API requests per day. */
    public function work(string $contributor, string $tab, int $workers, array $results, array $release, bool $want, ?int $now = null): array
    {
        $now = $now ?? time();
        return $this->store->transact(function (array &$state) use ($contributor, $tab, $workers, $results, $release, $want, $now) {
            $this->ensure($state, $now);
            $this->refillBudget($state, $now);
            $run = $this->replay($state);

            /* mark this (cid,tab) as seen */
            $state['_seen'][$contributor . '|' . $tab] = $now;
            /* prune stale seen entries */
            $cutoff = $now - self::ACTIVE_WINDOW;
            foreach (($state['_seen'] ?? []) as $k => $t) { if ($t < $cutoff) { unset($state['_seen'][$k]); } }
            $nActive = count($state['_seen'] ?? []);

            $outcomes = [];
            $replays = 0;

            /* ---- 1. process results ---- */
            foreach ($results as $r) {
                $jobId = (string)($r['jobId'] ?? '');
                $perSeed = $r['perSeed'] ?? null;
                if ($jobId === '' || $perSeed === null) { $outcomes[] = ['jobId' => $jobId, 'outcome' => 'rejected', 'error' => 'bad-request']; continue; }
                if ($run['stopped']) { $outcomes[] = ['jobId' => $jobId, 'outcome' => 'rejected', 'error' => 'run-stopped']; continue; }
                if (array_key_exists($jobId, $state['oracle'])) {
                    unset($state['leases'][$jobId]);
                    $outcomes[] = ['jobId' => $jobId, 'outcome' => 'already-done']; continue;
                }
                $known = null;
                foreach ($this->pendingJobs($run) as $j) { if ($j['jobId'] === $jobId) { $known = $j; break; } }
                if ($known === null) {
                    $state['stats']['rejected'] = (int)($state['stats']['rejected'] ?? 0) + 1;
                    $outcomes[] = ['jobId' => $jobId, 'outcome' => 'rejected', 'error' => 'unknown-job']; continue;
                }
                /* lease check (H5 hardening) */
                $lease = $state['leases'][$jobId] ?? null;
                if ($lease !== null && ($lease['exp'] ?? 0) > $now && ($lease['by'] ?? null) !== $contributor) {
                    $state['stats']['rejected'] = (int)($state['stats']['rejected'] ?? 0) + 1;
                    $outcomes[] = ['jobId' => $jobId, 'outcome' => 'rejected', 'error' => 'not-your-lease']; continue;
                }
                $payload = ['perSeed' => $perSeed];
                $v = $this->validateResult($known, $payload);
                if (!$v['ok']) {
                    $state['stats']['rejected'] = (int)($state['stats']['rejected'] ?? 0) + 1;
                    $outcomes[] = ['jobId' => $jobId, 'outcome' => 'rejected', 'error' => $v['error']]; continue;
                }
                $state['oracle'][$jobId] = $v['result'];
                unset($state['leases'][$jobId]);
                $state['stats']['submitted'] = (int)($state['stats']['submitted'] ?? 0) + 1;
                $state['stats']['by'][$contributor] = (int)($state['stats']['by'][$contributor] ?? 0) + 1;
                $this->pruneStats($state);
                $outcomes[] = ['jobId' => $jobId, 'outcome' => 'accepted'];
                $replays++;
            }
            if ($replays > 0) {
                $run['oracle'] = $state['oracle'];
                $this->advance($run);
            }

            /* ---- 2. process releases ---- */
            foreach ($release as $jobId) {
                $jobId = (string)$jobId;
                $lease = $state['leases'][$jobId] ?? null;
                /* only the lease holder (or an expired lease) can release */
                if ($lease !== null && ($lease['by'] ?? null) === $contributor) {
                    unset($state['leases'][$jobId]);
                }
            }

            /* ---- 3. consume a budget token ---- */
            $tokens = (float)($state['_budgetTokens'] ?? self::BUDGET_CAP);
            $tokens = max(0, $tokens - 1);
            $state['_budgetTokens'] = $tokens;
            $paced = $tokens < 0.5;

            /* ---- 4. allocate new work ---- */
            $batch = null;
            $reason = null;
            $retryAfter = 0;

            if ($run['stopped']) {
                $reason = 'stopped';
            } elseif ($want && !$paced) {
                /* Check if this (cid,tab) can hold the phase */
                $holderKey = $state['_holder'] ?? null;
                $holderSince = $state['_holderSince'] ?? 0;
                $canHold = $holderKey === null
                    || $holderKey === ($contributor . '|' . $tab)
                    || ($now - $holderSince) > self::HOLDER_TURN;

                if ($canHold) {
                    $phaseJobs = $this->pendingJobs($run);
                    if (!empty($phaseJobs)) {
                        /* lease ALL pending jobs of the current phase to this holder */
                        $exp = $now + max(self::LEASE_TTL, (int)ceil(count($phaseJobs) / max($workers, 1) * 2) + 30);
                        $batchJobs = [];
                        foreach ($phaseJobs as $j) {
                            $state['leases'][$j['jobId']] = ['exp' => $exp, 'by' => $contributor];
                            $batchJobs[] = [
                                'jobId' => $j['jobId'], 'phase' => $j['phase'], 'genes' => $j['genes'],
                                'cfg' => ['n' => $j['cfg']['n'], 't' => $j['cfg']['t'], 'seeds' => $j['cfg']['seeds'], 'minCycle' => $j['cfg']['minCycle']],
                            ];
                        }
                        $state['_holder'] = $contributor . '|' . $tab;
                        $state['_holderSince'] = $now;
                        $batch = ['batchId' => 'b-' . $now . '-' . substr($tab, 0, 4), 'exp' => $exp, 'jobs' => $batchJobs];
                        $reason = null;
                    } else {
                        $reason = 'idle';
                        $retryAfter = (int)self::clamp($nActive * 86400 / max((int)($state['_budgetIdle'] ?? 4000), 1), 5, self::PARK_CAP);
                    }
                } else {
                    $reason = 'busy';
                    $retryAfter = (int)self::clamp($nActive * 86400 / max((int)($state['_budgetIdle'] ?? 4000), 1), 5, self::PARK_CAP);
                }
            } elseif ($want && $paced) {
                $reason = 'paced';
                $retryAfter = (int)self::clamp($nActive * 60, 5, self::PARK_CAP);
            } elseif (!$run['stopped']) {
                $reason = 'idle';
                $retryAfter = (int)self::clamp($nActive * 86400 / max((int)($state['_budgetIdle'] ?? 4000), 1), 5, self::PARK_CAP);
            }

            $state['stats']['changed'] = $now;
            $state['stats']['rev'] = (int)($state['stats']['rev'] ?? 0) + ($replays > 0 ? 1 : 0);

            return [
                'ok' => true,
                'v' => self::VERSION,
                'serverTime' => $now,
                'outcomes' => $outcomes,
                'batch' => $batch,
                'retryAfter' => $retryAfter,
                'reason' => $reason,
                'stopped' => $run['stopped'] ?? null,
                'state' => $this->workState($run, $state),
                'budget' => ['tokens' => (int)$tokens, 'active' => $nActive],
            ];
        });
    }

    /** Refill the token bucket based on elapsed time (cycle 036). */
    private function refillBudget(array &$state, int $now): void
    {
        $cap = self::BUDGET_CAP;
        $day = self::BUDGET_DAY;
        $rate = $day / 86400.0;
        $tokens = (float)($state['_budgetTokens'] ?? $cap);
        $last = (int)($state['_budgetLastRefill'] ?? $now);
        if ($last < $now) {
            $tokens = min($cap, $tokens + ($now - $last) * $rate);
        }
        $state['_budgetTokens'] = $tokens;
        $state['_budgetLastRefill'] = $now;
    }

    /** The public progress of the shared run (the dashboard reads this). $full adds the whole history. */
    public function status(bool $full = false, ?int $now = null): array
    {
        $now = $now ?? time();
        return $this->store->read(function (array $state) use ($full, $now) {
            $run = $this->isReady($state) ? $this->replay($state) : $this->emptyRun();
            return $this->summary($run, $this->isReady($state) ? $state : [], $now, $full);
        });
    }

    /** The population of the current generation: the smallest set of fields that can be visualised. */
    public function population(?int $now = null): array
    {
        $now = $now ?? time();
        return $this->store->read(function (array $state) use ($now) {
            $run = $this->isReady($state) ? $this->replay($state) : $this->emptyRun();
            $leased = [];
            foreach ($state['leases'] ?? [] as $jid => $l) {
                if (($l['exp'] ?? 0) > $now) { $leased[$jid] = true; }
            }
            $fk = Ga::fkey($run['config']['fidelity']);
            $fv = Ga::fkey($run['config']['validation']);
            $rows = [];
            foreach ($run['pop'] as $i => $p) {
                $key = Ga::keyOf($p->genes) . '#' . $fk;
                /* A delivered result is read straight from the oracle: the run in memory only carries scores
                 * once a whole phase is complete, and reporting an already-measured individual as "pending"
                 * would be exactly the kind of silently wrong label this cycle is here to remove. */
                $score = $p->score;
                $vector = $p->vector;
                $floors = (bool)$p->floorsPassed;
                if ($score === null && array_key_exists($key, $run['oracle'])) {
                    $r = $run['oracle'][$key];
                    $score = $r['score']; $vector = $r['vector']; $floors = (bool)$r['floorsPassed'];
                }
                $val = null;
                if ($p->val !== null) {
                    $val = ['score' => $p->val['score'], 'floorsPassed' => (bool)$p->val['floorsPassed']];
                } else {
                    $vkey = Ga::keyOf($p->genes) . '#' . $fv;
                    if (array_key_exists($vkey, $run['oracle'])) {
                        $r = $run['oracle'][$vkey];
                        $val = ['score' => $r['score'], 'floorsPassed' => (bool)$r['floorsPassed']];
                    }
                }
                $status = $score !== null ? 'scored' : (isset($leased[$key]) ? 'leased' : 'pending');
                $rows[] = [
                    'i' => $i,
                    'status' => $status,
                    'genes' => $p->genes,
                    'score' => $score,
                    'vector' => $vector,
                    'floorsPassed' => $floors,
                    'val' => $val,
                ];
            }
            return [
                'version' => self::VERSION,
                'gen' => $run['gen'],
                'popSize' => count($run['pop']),
                'evaluations' => $run['evaluations'],
                'budget' => $run['config']['budget'],
                'level' => $run['level'],
                'stopped' => $run['stopped'],
                'changed' => $this->changedAt($state, $now),
                'servedAt' => $now,
                'fidelity' => ['n' => $run['config']['fidelity']['n'], 't' => $run['config']['fidelity']['t'],
                    'seeds' => $run['config']['fidelity']['seeds']],
                'validation' => ['n' => $run['config']['validation']['n'], 't' => $run['config']['validation']['t'],
                    'seeds' => $run['config']['validation']['seeds']],
                'geneSpec' => array_map(static fn(array $g) => ['key' => $g['key'], 'min' => $g['min'], 'max' => $g['max'],
                    'level' => $g['level'], 'integer' => !empty($g['integer'])], Genome::GENES),
                'individuals' => $rows,
            ];
        });
    }

    /** The reproducible registro: config + the delivered results, replayable with Ga::replay / JS importRun. */
    public function export(?int $now = null): array
    {
        return $this->store->read(function (array $state) use ($now) {
            $ready = $this->isReady($state);
            return ['version' => self::VERSION, 'ga' => Ga::VERSION,
                'config' => $ready ? $state['cfg'] : $this->cfg,
                'oracle' => (object)($ready ? $state['oracle'] : []),
                'stats' => $ready ? $state['stats'] : null];
        });
    }

    /** Prune stats.by when it exceeds the cap: keep only the most active contributors.
     *  A forged cookie can create unbounded entries. (cycle 035, H6) */
    private function pruneStats(array &$state, int $cap = 100): void
    {
        $by = $state['stats']['by'] ?? [];
        if (count($by) <= $cap) { return; }
        arsort($by);   /* highest job count first */
        $state['stats']['by'] = array_slice($by, 0, $cap, true);
    }

    /** Start a fresh shared run (guarded by the token at the HTTP layer). */
    public function reset(?int $now = null): void
    {
        $now = $now ?? time();
        $this->store->transact(function (array &$state) use ($now) {
            $state = ['version' => self::VERSION, 'cfg' => $this->cfg, 'oracle' => [], 'leases' => [],
                'stats' => ['jobs' => 0, 'submitted' => 0, 'rejected' => 0, 'by' => [], 'started' => $now, 'changed' => $now],
                'events' => []];
            return null;
        });
    }

    /* ---------------- the GA state machine ---------------- */

    /** True when the stored document carries a real run (config + oracle). A fresh store does not. */
    private function isReady(array $state): bool
    {
        return isset($state['version']) && isset($state['cfg']) && isset($state['oracle']);
    }

    /** Rebuild the run from (config + oracle), advancing as far as the available results allow. */
    private function replay(array $state): array
    {
        $run = Ga::create($state['cfg']);
        $run['oracle'] = $state['oracle'];
        $this->advance($run);
        return $run;
    }

    /** A run with no oracle at all (fresh install): the same shape replay() returns, so everything downstream
     *  (pendingJobs, summary, population) works on an empty run exactly as on a full one. */
    private function emptyRun(): array
    {
        $run = Ga::create($this->cfg);
        $run['oracle'] = [];
        return $run;
    }

    /** Advance the run as far as the oracle allows. Called from replay() and directly by submit(). */
    private function advance(array &$run): void
    {
        for ($guard = 0; $guard < 1000000; $guard++) {
            if ($run['stopped']) { break; }
            if ($run['evaluations'] >= $run['config']['budget']) { $run['stopped'] = 'budget'; break; }
            if ($this->missingScreen($run)) { break; }
            $ranked = Ga::phaseScreen($run);
            if ($this->missingValidate($run, $ranked)) { break; }
            Ga::phaseValidate($run, $ranked);
            Ga::phaseBreed($run, $ranked);
        }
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

    /** Accepts the per-seed projection only. The aggregate is recomputed here: a client cannot invent it. */
    private function validateResult(array $job, array $res): array
    {
        $cfg = $job['cfg'];
        $seeds = $cfg['seeds'];
        $per = $this->perSeedOf($res);
        if ($per === null) { return ['ok' => false, 'error' => 'missing-perSeed']; }
        if (count($per) !== count($seeds)) { return ['ok' => false, 'error' => 'wrong-seed-count']; }
        $in = [];
        foreach ($per as $i => $r) {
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
            if (count((array)($r['flags'] ?? [])) > 16) { return ['ok' => false, 'error' => 'bad-flags']; }
            /* Allowlist the flag keys: the browser sends a known set of flags
             * (lab3d/src/ga/fitness.js:89-94). Unknown keys and non-canonical types
             * are stripped instead of being persisted in the oracle (cycle 035, H4). */
            $cleanFlags = [];
            $flagSchema = ['invalid' => 'bool', 'frozen' => 'bool', 'rigid' => 'bool', 'monopoly' => 'bool',
                'nan' => 'int', 'outside' => 'int', 'clamps' => 'int'];
            if (is_array($r['flags'] ?? null)) {
                foreach ($r['flags'] as $fk => $fv) {
                    if (!isset($flagSchema[$fk])) { continue; }
                    $cleanFlags[$fk] = match ($flagSchema[$fk]) {
                        'bool' => (bool)$fv,
                        'int'  => max(0, (int)$fv),
                    };
                }
            }
            $in[] = ['seed' => (int)$r['seed'], 'score' => (float)$score, 'cycles' => (float)$cycles, 'seq' => $seq,
                'flags' => $cleanFlags,
                'violations' => max(0, min(64, (int)($r['violations'] ?? 0))),
                'minPhase' => (float)$minPhase, 'cascade' => (float)$cascade,
                'floorsPassed' => !empty($r['passes'])];
        }
        /* recompute the aggregation: the client may not invent a score, only (trusted) per-seed results */
        $agg = Fitness::combine($in, $cfg);
        if (!$this->finite01($agg['score'])) { return ['ok' => false, 'error' => 'recompute-not-finite']; }
        $claimed = $res['score'] ?? (is_array($res['result'] ?? null) ? ($res['result']['score'] ?? null) : null);
        if (is_numeric($claimed)) {   /* still checked for clients that send the old full aggregate */
            $claimed = (float)$claimed;
            if (!is_finite($claimed) || abs($claimed - $agg['score']) > 1e-9 * max(1.0, abs($agg['score']))) {
                return ['ok' => false, 'error' => 'score-mismatch'];
            }
        }
        return ['ok' => true, 'result' => [
            'score' => $agg['score'], 'vector' => $agg['vector'], 'perSeed' => $agg['perSeed'],
            'floorsPassed' => $agg['floorsPassed'], 'evaluations' => count($seeds),
        ]];
    }

    /** Cycle 032: the wire format is {jobId, perSeed}. The cycle-031 format {jobId, result:{perSeed,...}}
     *  is still accepted, so a page loaded before the deploy keeps working. */
    private function perSeedOf(array $res): ?array
    {
        if (isset($res['perSeed']) && is_array($res['perSeed'])) { return $res['perSeed']; }
        if (isset($res['result']['perSeed']) && is_array($res['result']['perSeed'])) { return $res['result']['perSeed']; }
        return null;
    }

    private function finiteNum($v): bool { return (is_int($v) || is_float($v)) && is_finite((float)$v); }
    private function finite01($v): bool { return $this->finiteNum($v) && (float)$v >= -1e-9 && (float)$v <= 1 + 1e-9; }

    /* ---------------- state helpers ---------------- */

    private function ensure(array &$state, int $now): void
    {
        if (!$this->isReady($state)) {
            $state = ['version' => self::VERSION, 'cfg' => $this->cfg, 'oracle' => [], 'leases' => [],
                'stats' => ['jobs' => 0, 'submitted' => 0, 'rejected' => 0, 'by' => [], 'started' => $now, 'changed' => $now, 'rev' => 0],
                'events' => [],
                '_budgetTokens' => self::BUDGET_CAP, '_budgetLastRefill' => $now,
                '_budgetIdle' => 4000, '_seen' => [], '_holder' => null, '_holderSince' => 0];
        }
        $state['stats'] += ['jobs' => 0, 'submitted' => 0, 'rejected' => 0, 'by' => [], 'started' => $now, 'changed' => $now, 'rev' => 0];
        $state['events'] = $state['events'] ?? [];
        $state['leases'] = $state['leases'] ?? [];
        $state['_seen'] = $state['_seen'] ?? [];
    }

    /** When the DATA last changed (a delivery or a reset) — not when this request was served (Critic R5). */
    private function changedAt(array $state, int $now): int
    {
        $started = (int)($state['stats']['started'] ?? $now);
        $changed = (int)($state['stats']['changed'] ?? $started);
        return max($started, $changed);
    }

    private function event(array &$state, int $now, string $what, string $by, ?string $detail): void
    {
        $state['events'][] = ['t' => $now, 'what' => $what, 'by' => $by, 'detail' => $detail];
        if (count($state['events']) > 50) { $state['events'] = array_slice($state['events'], -50); }
    }

    /** The five fields a working client actually uses (was: the whole run history on every answer). */
    private function workState(array $run, array $state): array
    {
        $b = Ga::best($run);
        return [
            'gen' => $run['gen'],
            'evaluations' => $run['evaluations'],
            'budget' => $run['config']['budget'],
            'best' => $b ? $b->score : null,
            'contributors' => count($state['stats']['by'] ?? []),
        ];
    }

    /** The dashboard / observability projection. `$full` adds the history the dashboard may plot. */
    private function summary(array $run, array $state, int $now, bool $full = false): array
    {
        $s = Ga::summary($run);
        $out = [
            'version' => self::VERSION, 'ga' => Ga::VERSION, 'gen' => $s['gen'],
            'evaluations' => $s['evaluations'], 'budget' => $run['config']['budget'], 'level' => $s['level'],
            'stopped' => $s['stopped'], 'popSize' => $s['popSize'],
            'fidelity' => ['n' => $run['config']['fidelity']['n'], 't' => $run['config']['fidelity']['t'], 'seeds' => $run['config']['fidelity']['seeds']],
            'validation' => ['n' => $run['config']['validation']['n'], 't' => $run['config']['validation']['t'], 'seeds' => $run['config']['validation']['seeds']],
            'best' => $s['best'] ? ['score' => $s['best']['score'], 'vector' => $s['best']['vector'],
                'floorsPassed' => $s['best']['floorsPassed'], 'val' => $s['best']['val']] : null,
            'bestEver' => $s['bestEver'] ? ['score' => $s['bestEver']['score'], 'gen' => $s['bestEver']['gen']] : null,
            'archiveSize' => count($s['archive']),
            'pending' => count($this->pendingJobs($run)),
            'jobs' => ['served' => (int)($state['stats']['jobs'] ?? 0), 'submitted' => (int)($state['stats']['submitted'] ?? 0),
                'rejected' => (int)($state['stats']['rejected'] ?? 0)],
            'contributors' => count($state['stats']['by'] ?? []), 'oracleSize' => count($state['oracle'] ?? []),
            'changed' => $this->changedAt($state, $now), 'servedAt' => $now,
            'rev' => (int)($state['stats']['rev'] ?? 0),
        ];
        if ($full) {
            $out['history'] = $s['history'];
            $out['archive'] = $s['archive'];
            if ($s['bestEver']) {
                $out['bestEver'] = ['score' => $s['bestEver']['score'], 'gen' => $s['bestEver']['gen'],
                    'vector' => $s['bestEver']['vector'], 'genes' => $s['bestEver']['genes']];
            }
        }
        return $out;
    }

    /** Clamp a numeric value between min and max. */
    private static function clamp(float $v, float $min, float $max): float
    {
        return max($min, min($max, $v));
    }
}
