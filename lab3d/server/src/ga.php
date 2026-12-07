<?php
/* Lab3D server — genetic algorithm core (port of lab3d/src/ga/evolve.js).
 *
 * The GENETIC decisions (population, tournament, elitism, crossover, mutation, re-injection, genome
 * levels, Pareto-lite archive, history, budget) live here, on the server. The FITNESS is NOT computed
 * here: the physics engine stays in the browser. This port consumes fitness results through an
 * "oracle" map { cacheKey => fitnessResult } — the exact result a client (or the frozen reference run)
 * would have produced — and every genetic decision is byte-for-byte the one the JavaScript reference
 * takes on the same results. The conformance suite (tests/conformance.php) proves it by replaying
 * recorded runs and detecting the FIRST cache key that would diverge (a cache miss).
 *
 * Money-oriented trust note: because selection ranks by the SCREENING score, a single forged result can
 * shift selection. The port therefore treats the oracle as untrusted input; validation is the caller's
 * job (see docs/lab3d/architettura-server.md, cycle 026 trust model).
 *
 * Data model (chosen to reproduce the JavaScript aliasing EXACTLY):
 *   run        : PHP array (assoc), always passed by reference
 *   individual : \stdClass  { genes, score, vector, perSeed, floorsPassed, val, fidelity }
 *   genes      : \stdClass  (shared by reference where the reference shares it)
 */
declare(strict_types=1);

namespace Lab3d;

final class Ga
{
    public const VERSION = 'lab3d-ga/1';

    public const DEFAULTS = [
        'seed' => 1,
        'popSize' => 16,
        'elite' => 2,
        'tournament' => 3,
        'mutRate' => 0.25,
        'mutSigma' => 0.08,
        'bigJump' => 0.04,
        'crossoverBias' => 0.5,
        'stallGens' => 3,
        'reinject' => 3,
        'levelUpGens' => 4,
        'level' => 1,
        'budget' => 20000,
        'archiveMax' => 24,
        'init' => 'seeded',
        'initJitter' => 0.08,
        'initRandom' => 2,
        'fidelity' => ['n' => 120, 't' => 20, 'seeds' => [11], 'minCycle' => 1],
        'validation' => ['n' => 200, 't' => 40, 'seeds' => [11, 22], 'minCycle' => 1],
        'topK' => 2,
    ];

    public static function cfgOf(?array $user): array
    {
        $c = self::DEFAULTS;
        if ($user) {
            foreach ($user as $k => $v) { $c[$k] = $v; }
            $c['fidelity'] = array_merge(self::DEFAULTS['fidelity'], $user['fidelity'] ?? []);
            $c['validation'] = array_merge(self::DEFAULTS['validation'], $user['validation'] ?? []);
        }
        return $c;
    }

    public static function keyOf(\stdClass $genes): string { return json_encode($genes); }

    public static function fkey(array $cfg): string
    {
        return $cfg['n'] . '|' . $cfg['t'] . '|' . implode(',', $cfg['seeds']) . '|' . $cfg['minCycle'];
    }

    public static function makeIndividual(\stdClass $genes): \stdClass
    {
        $o = new \stdClass();
        $o->genes = $genes;
        $o->score = null;
        $o->vector = null;
        $o->perSeed = null;
        $o->floorsPassed = false;
        $o->val = null;
        $o->fidelity = null;
        return $o;
    }

    public static function create(?array $user): array
    {
        $cfg = self::cfgOf($user);
        $pop = [];
        if ($cfg['init'] === 'seeded') {
            $base = Genome::c15b();
            $pop[] = self::makeIndividual(Genome::validate($base));
            for ($i = 0; $i < $cfg['initRandom'] && count($pop) < $cfg['popSize']; $i++) {
                $pop[] = self::makeIndividual(Genome::random($cfg['seed'], 500 + count($pop), $cfg['level']));
            }
            while (count($pop) < $cfg['popSize']) {
                $j = count($pop);
                $o = new \stdClass();
                foreach (Genome::GENES as $g) {
                    $key = $g['key'];
                    $keep = $g['level'] > $cfg['level']
                        ? $base->{$key}
                        : $base->{$key} + Rng::gauss($cfg['seed'], 800 + $j, 11 + strlen($key)) * $cfg['initJitter'] * ($g['max'] - $g['min']);
                    $v = min((float)$g['max'], max((float)$g['min'], $keep));
                    $o->{$key} = !empty($g['integer']) ? Genome::jsRound((float)$v) : $v;
                }
                $pop[] = self::makeIndividual(Genome::validate($o));
            }
        } else {
            while (count($pop) < $cfg['popSize']) {
                $pop[] = self::makeIndividual(Genome::random($cfg['seed'], count($pop), $cfg['level']));
            }
        }
        return ['version' => self::VERSION, 'config' => $cfg, 'gen' => 0, 'evaluations' => 0, 'pop' => $pop,
            'history' => [], 'archive' => [], 'cache' => [], 'stall' => 0, 'bestEver' => null, 'reinjected' => 0,
            'level' => $cfg['level'], 'stopped' => null];
    }

    /* --- evaluation, cached per (genome, fidelity) ---
     * In the JavaScript reference the miss branch calls L3.Fitness.evaluate (the physics). Here the miss
     * branch must find the result in the oracle; a miss means this port produced a DIFFERENT genome (or
     * fidelity) than the reference and therefore diverged — fail loudly instead of guessing. */
    public static function evalCached(array &$run, \stdClass $genes, array $cfg): array
    {
        $k = self::keyOf($genes) . '#' . self::fkey($cfg);
        if (array_key_exists($k, $run['cache'])) { return $run['cache'][$k]; }
        if (!array_key_exists($k, $run['oracle'])) {
            throw new \RuntimeException('GA conformance: oracle cache miss for ' . $k);
        }
        $r = $run['oracle'][$k];
        $run['cache'][$k] = $r;
        $run['evaluations'] += $r['evaluations'];
        return $r;
    }

    public static function screen(array &$run, \stdClass $ind): \stdClass
    {
        if ($ind->score !== null) { return $ind; }
        $r = self::evalCached($run, $ind->genes, $run['config']['fidelity']);
        $ind->score = $r['score'];
        $ind->vector = $r['vector'];
        $ind->perSeed = $r['perSeed'];
        $ind->floorsPassed = $r['floorsPassed'];
        $ind->fidelity = 'screen';
        return $ind;
    }

    public static function validate(array &$run, \stdClass $ind): \stdClass
    {
        $r = self::evalCached($run, $ind->genes, $run['config']['validation']);
        $ind->val = ['score' => $r['score'], 'vector' => $r['vector'], 'floorsPassed' => $r['floorsPassed'],
            'fidelity' => self::fkey($run['config']['validation'])];
        return $ind;
    }

    public static function best(array $run): ?\stdClass
    {
        $b = null;
        foreach ($run['pop'] as $p) {
            if ($p->score !== null && ($b === null || $p->score > $b->score)) { $b = $p; }
        }
        return $b;
    }

    public static function summary(array $run): array
    {
        $b = self::best($run);
        return ['gen' => $run['gen'], 'evaluations' => $run['evaluations'], 'level' => $run['level'],
            'reinjected' => $run['reinjected'], 'popSize' => count($run['pop']),
            'best' => $b ? ['score' => $b->score, 'vector' => $b->vector, 'floorsPassed' => $b->floorsPassed,
                'val' => $b->val, 'genes' => $b->genes] : null,
            'bestEver' => $run['bestEver'], 'history' => $run['history'], 'archive' => $run['archive'],
            'stopped' => $run['stopped']];
    }

    /* --- Pareto-lite archive on (cycles, minPhase, robustness) --- */
    public static function dominates(array $a, array $b): bool
    {
        return $a['cycles'] >= $b['cycles'] && $a['minPhase'] >= $b['minPhase'] && $a['robustness'] >= $b['robustness']
            && ($a['cycles'] > $b['cycles'] || $a['minPhase'] > $b['minPhase'] || $a['robustness'] > $b['robustness']);
    }

    public static function archiveAdd(array &$run, \stdClass $ind): void
    {
        if ($ind->vector === null) { return; }
        $v = $ind->vector;
        $kg = self::keyOf($ind->genes);
        foreach ($run['archive'] as $a) {
            if (self::keyOf($a['genes']) !== $kg && self::dominates($a['vector'], $v)) { return; }
        }
        $run['archive'] = array_values(array_filter($run['archive'],
            static fn($a) => self::keyOf($a['genes']) === $kg || !self::dominates($v, $a['vector'])));
        $present = false;
        foreach ($run['archive'] as $a) { if (self::keyOf($a['genes']) === $kg) { $present = true; break; } }
        if (!$present) {
            $run['archive'][] = ['gen' => $run['gen'], 'score' => $ind->score, 'vector' => $v, 'genes' => $ind->genes, 'val' => $ind->val];
        }
        if (count($run['archive']) > $run['config']['archiveMax']) {
            $worst = 0; $worstD = INF;
            $na = count($run['archive']);
            for ($k = 0; $k < $na; $k++) {
                $d = INF;
                for ($j = 0; $j < $na; $j++) {
                    if ($j === $k) { continue; }
                    $a = $run['archive'][$k]['vector']; $b = $run['archive'][$j]['vector'];
                    $dd = abs($a['cycles'] - $b['cycles']) + abs($a['minPhase'] - $b['minPhase']) + abs($a['robustness'] - $b['robustness']);
                    if ($dd < $d) { $d = $dd; }
                }
                if ($d < $worstD) { $worstD = $d; $worst = $k; }
            }
            array_splice($run['archive'], $worst, 1);
        }
    }

    /* --- operators: randomness only from (seed, gen, slot, channel) --- */
    public static function U(array $run, int $slot, int $ch): float
    {
        return Rng::unit($run['config']['seed'], $run['gen'] * 4096 + $slot, $ch);
    }

    public static function G(array $run, int $slot, int $ch): float
    {
        return Rng::gauss($run['config']['seed'], $run['gen'] * 4096 + $slot, $ch);
    }

    public static function tournament(array $run, int $slot): \stdClass
    {
        $k = $run['config']['tournament'];
        $b = null;
        for ($i = 0; $i < $k; $i++) {
            $n = count($run['pop']);
            $idx = (int)floor(self::U($run, $slot, 7000 + $i) * $n) % $n;
            $p = $run['pop'][$idx];
            if ($p->score === null) { continue; }
            if ($b === null || $p->score > $b->score) { $b = $p; }
        }
        return $b ?? $run['pop'][0];
    }

    /* Genes above the current level are NOT neutralised: they carry their parent's value. */
    public static function crossover(array $run, \stdClass $a, \stdClass $b, int $slot): \stdClass
    {
        $o = new \stdClass();
        $bias = $run['config']['crossoverBias'];
        foreach (Genome::GENES as $k => $g) {
            $key = $g['key'];
            if ($g['level'] > $run['level']) { $o->{$key} = $a->genes->{$key}; continue; }
            $take = self::U($run, $slot, 2000 + $k) < $bias;
            $base = $take ? $a->genes->{$key} : $b->genes->{$key};
            $other = $take ? $b->genes->{$key} : $a->genes->{$key};
            $w = 0.5 + 0.5 * (self::U($run, $slot, 3000 + $k) - 0.5);
            $o->{$key} = $base * $w + $other * (1 - $w);
        }
        return $o;
    }

    public static function mutate(array $run, \stdClass $genes, int $slot): \stdClass
    {
        $c = $run['config'];
        $o = new \stdClass();
        foreach (Genome::GENES as $k => $g) {
            $key = $g['key'];
            $v = $genes->{$key};
            if ($g['level'] > $run['level']) { $o->{$key} = $v; continue; }
            if (self::U($run, $slot, 100 + $k) < $c['mutRate']) {
                if (self::U($run, $slot, 4000 + $k) < $c['bigJump']) {
                    $v = $g['min'] + self::U($run, $slot, 5000 + $k) * ($g['max'] - $g['min']);
                } else {
                    $v = $v + self::G($run, $slot, 200 + $k) * $c['mutSigma'] * ($g['max'] - $g['min']);
                }
            }
            $v = min((float)$g['max'], max((float)$g['min'], $v));
            if (!empty($g['integer'])) { $v = Genome::jsRound((float)$v); }
            $o->{$key} = ($v == 0.0) ? 0.0 : $v;
        }
        return $o;
    }

    /* Structure mutation: the genome gains the L2 genes, around their CURRENT values. Mutating the
     * gene object IN PLACE is deliberate: the Pareto archive holds the same object (see the class note). */
    public static function promote(array &$run): bool
    {
        if ($run['level'] >= 2) { return false; }
        $run['level'] = 2;
        foreach ($run['pop'] as $i => $ind) {
            foreach (Genome::GENES as $g) {
                if ($g['level'] <= 1) { continue; }
                $key = $g['key'];
                $span = $g['max'] - $g['min'];
                $v = $ind->genes->{$key} + Rng::gauss($run['config']['seed'], 60000 + $i, 7 + strlen($key)) * 0.05 * $span;
                $v = min((float)$g['max'], max((float)$g['min'], $v));
                $ind->genes->{$key} = !empty($g['integer']) ? Genome::jsRound((float)$v) : (($v == 0.0) ? 0.0 : $v);
            }
            $ind->score = null; $ind->vector = null; $ind->perSeed = null; $ind->val = null; $ind->fidelity = null;
        }
        return true;
    }

    public static function phaseScreen(array &$run): array
    {
        foreach ($run['pop'] as $ind) { self::screen($run, $ind); }
        $ranked = $run['pop'];
        usort($ranked, static fn($a, $b) => $b->score <=> $a->score);
        return $ranked;
    }

    public static function phaseValidate(array &$run, array $ranked): void
    {
        $k = min($run['config']['topK'], count($ranked));
        for ($i = 0; $i < $k; $i++) { self::validate($run, $ranked[$i]); }
    }

    public static function step(array &$run): array
    {
        if ($run['stopped']) { return $run; }
        if ($run['evaluations'] >= $run['config']['budget']) { $run['stopped'] = 'budget'; return $run; }
        $ranked = self::phaseScreen($run);
        self::phaseValidate($run, $ranked);
        return self::phaseBreed($run, $ranked);
    }

    public static function phaseBreed(array &$run, array $ranked): array
    {
        $c = $run['config'];
        $m2 = min(2, count($ranked));
        for ($i = 0; $i < $m2; $i++) { self::archiveAdd($run, $ranked[$i]); }
        $b = $ranked[0];
        $prevBest = $run['bestEver'] ? $run['bestEver']['score'] : -INF;
        if ($b->score > $prevBest + 1e-9) {
            $run['bestEver'] = ['score' => $b->score, 'vector' => $b->vector,
                'genes' => json_decode(json_encode($b->genes)), 'gen' => $run['gen'], 'val' => $b->val, 'floor' => $b->fidelity];
            $run['stall'] = 0;
        } else {
            $run['stall']++;
        }
        $sum = 0.0;
        foreach ($ranked as $p) { $sum += $p->score; }
        $mean = $sum / count($ranked);
        $floors = 0;
        foreach ($ranked as $p) { if ($p->floorsPassed) { $floors++; } }
        $run['history'][] = ['gen' => $run['gen'], 'best' => $b->score, 'mean' => $mean, 'level' => $run['level'],
            'floorsPassed' => $floors, 'bestVal' => $b->val ? $b->val['score'] : null,
            'bestValFloors' => $b->val ? $b->val['floorsPassed'] : null, 'stall' => $run['stall'],
            'evaluations' => $run['evaluations']];
        /* diversity + level promotion */
        if ($run['stall'] >= $c['stallGens'] && count($ranked) > $c['elite']) {
            $lim = min($c['reinject'], count($ranked) - $c['elite']);
            for ($i = 0; $i < $lim; $i++) {
                $p = $ranked[count($ranked) - 1 - $i];
                $p->genes = Genome::validate(Genome::random($c['seed'], 900000 + $run['gen'] * 32 + $i, $run['level']));
                $p->score = null; $p->val = null; $p->fidelity = null;
                $run['reinjected']++;
            }
            $run['history'][count($run['history']) - 1]['reinjectedNow'] = true;
            $run['stall'] = 0;
        }
        if ($run['level'] < 2 && count($run['history']) >= $c['levelUpGens']) {
            $lastK = array_map(static fn($h) => $h['best'], array_slice($run['history'], -$c['levelUpGens']));
            $flat = true;
            foreach ($lastK as $v) { if (abs($v - $lastK[0]) >= 1e-9) { $flat = false; break; } }
            if ($flat && self::promote($run)) { $run['history'][count($run['history']) - 1]['promotedTo'] = 2; }
        }
        $next = array_slice($ranked, 0, $c['elite']);
        while (count($next) < $c['popSize']) {
            $slot = count($next);
            $pa = self::tournament($run, $slot);
            $pb = self::tournament($run, $slot + 1000);
            $next[] = self::makeIndividual(Genome::validate(self::mutate($run, self::crossover($run, $pa, $pb, $slot), $slot + 2000)));
        }
        $run['pop'] = $next;
        $run['gen']++;
        return $run;
    }

    /** The generator-relevant part of exportRun() (engine/observer/fitness hashes are not knowable here). */
    public static function exportGa(array $run): array
    {
        return ['version' => self::VERSION, 'config' => $run['config'], 'gen' => $run['gen'],
            'evaluations' => $run['evaluations'], 'level' => $run['level'], 'reinjected' => $run['reinjected'],
            'stall' => $run['stall'], 'pop' => $run['pop'], 'history' => $run['history'], 'archive' => $run['archive'],
            'cache' => $run['cache'], 'bestEver' => $run['bestEver'], 'stopped' => $run['stopped']];
    }

    /** Replay a recorded run: create() from the config, step() gens times, dwelling only on the oracle. */
    public static function replay(array $config, array $oracle, int $gens): array
    {
        $run = self::create($config);
        $run['oracle'] = $oracle;
        for ($i = 0; $i < $gens; $i++) {
            if ($run['stopped']) { break; }
            if ($run['evaluations'] >= $run['config']['budget']) { $run['stopped'] = 'budget'; break; }
            self::step($run);
        }
        return $run;
    }
}
