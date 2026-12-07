<?php
/* Lab3D server — fitness aggregation (port of the seed-aggregation part of lab3d/src/ga/fitness.js).
 *
 * Only combine() and configHash() are server-side: the per-seed simulation (runSeed) needs the physics
 * engine and stays in the browser / is never re-implemented here. combine() takes the per-seed results
 * exactly as a client reports them (in seed order) and aggregates them with pure arithmetic (+ - * / sqrt),
 * which is IEEE-754 exact and engine-independent.
 *
 * configHash() is ported too, as a self-check: it must reproduce the JavaScript hash (dbafced1).
 */
declare(strict_types=1);

namespace Lab3d;

final class Fitness
{
    public const CONFIG = [
        'phaseLo' => 0.08,
        'phaseHi' => 0.50,
        'floorPhase' => 0.5,
        'floorGate' => [1.0, 0.4, 0.15, 0.02],
        'weights' => ['phase' => 1, 'cycles' => 2, 'chain' => 1, 'transitions' => 1, 'regularity' => 1, 'cascade' => 0.5],
        'frozenSpeed' => 0.05,
        'rigidChurn' => 0.05,
        'dispersion' => 0.15,
    ];

    /** FNV-1a over JSON.stringify(CONFIG); must equal the JavaScript L3.Fitness.configHash(). */
    public static function configHash(): string
    {
        $s = json_encode(self::CONFIG);
        $h = 0x811c9dc5;
        $len = strlen($s);
        for ($i = 0; $i < $len; $i++) {
            $h = Rng::imul($h ^ ord($s[$i]), 0x01000193);
        }
        return substr('00000000' . dechex($h), -8);
    }

    public static function clamp01(float $x): float
    {
        return $x < 0 ? 0.0 : ($x > 1 ? 1.0 : $x);
    }

    /** cfg = { n, t, seeds: [..], minCycle }; perSeed = runSeed() results in seed order. */
    public static function combine(array $perSeed, array $cfg): array
    {
        $scores = array_map(static fn($r) => $r['score'], $perSeed);
        $n = count($scores);
        $mean = array_sum($scores) / $n;
        $sd = 0.0;
        if ($n > 1) {
            $v = 0.0;
            foreach ($scores as $s) { $v += ($s - $mean) * ($s - $mean); }
            $sd = sqrt($v / $n);
        }
        $cv = $mean > 1e-9 ? $sd / $mean : 0.0;
        $passed = count(array_filter($perSeed, static fn($r) => $r['floorsPassed']));
        $robustness = $passed / count($perSeed);
        $minPhase = min(array_map(static fn($r) => $r['minPhase'], $perSeed));
        $cycles = array_sum(array_map(static fn($r) => $r['cycles'], $perSeed)) / count($perSeed);
        $cascade = array_sum(array_map(static fn($r) => $r['cascade'], $perSeed)) / count($perSeed);
        return [
            'score' => $mean * (1 - self::CONFIG['dispersion'] * self::clamp01($cv)),
            'raw' => $mean,
            'dispersion' => $cv,
            'robustness' => $robustness,
            'vector' => ['cycles' => $cycles, 'minPhase' => $minPhase, 'robustness' => $robustness, 'cascade' => $cascade],
            'perSeed' => array_map(static fn($r) => [
                'seed' => $r['seed'], 'score' => $r['score'], 'cycles' => $r['cycles'], 'seq' => $r['seq'],
                'flags' => $r['flags'], 'violations' => $r['violations'], 'minPhase' => $r['minPhase'],
                'cascade' => $r['cascade'], 'passes' => $r['floorsPassed'],
            ], $perSeed),
            'floorsPassed' => $passed === count($perSeed),
            'evaluations' => count($cfg['seeds']),
            'simSeconds' => count($cfg['seeds']) * $cfg['t'],
        ];
    }
}
