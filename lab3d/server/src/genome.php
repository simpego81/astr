<?php
/* Lab3D server — genome schema (port of lab3d/src/sim/genome.js).
 *
 * Genes are held as \stdClass objects, NOT associative arrays. In the JavaScript reference the GA
 * shares gene objects by reference (the Pareto archive keeps the SAME object as the population
 * individual, so promote() mutating a gene in place is visible in the archive too). PHP arrays are
 * value types and would silently copy: using objects reproduces the reference semantics exactly.
 *
 * Gene keys are produced in the SAME ORDER as the JavaScript GENES array because the fitness cache
 * key is JSON.stringify(genes): the order is part of the key.
 */
declare(strict_types=1);

namespace Lab3d;

final class Genome
{
    /* key, level, min, max, def, neutral (L2 only), integer */
    public const GENES = [
        ['key' => 'sigma',   'level' => 1, 'min' => 0,    'max' => 10,  'def' => 1.0],
        ['key' => 'vS',      'level' => 1, 'min' => 0.05, 'max' => 5,   'def' => 0.7],
        ['key' => 'drain',   'level' => 1, 'min' => 0,    'max' => 1,   'def' => 1.0],
        ['key' => 'qTh',     'level' => 1, 'min' => 0.1,  'max' => 50,  'def' => 4.0],
        ['key' => 'qBond',   'level' => 1, 'min' => 0,    'max' => 1,   'def' => 0.5],
        ['key' => 'kRep',    'level' => 1, 'min' => 5,    'max' => 200, 'def' => 50],
        ['key' => 'eta',     'level' => 1, 'min' => 0,    'max' => 10,  'def' => 1.0],
        ['key' => 'kBond',   'level' => 1, 'min' => 1,    'max' => 200, 'def' => 30],
        ['key' => 'rForm',   'level' => 1, 'min' => 1.05, 'max' => 3,   'def' => 1.8],
        ['key' => 'vCap',    'level' => 1, 'min' => 0.01, 'max' => 5,   'def' => 0.6],
        ['key' => 'kAtt',    'level' => 1, 'min' => 0,    'max' => 5,   'def' => 0.3],
        ['key' => 'rAtt',    'level' => 1, 'min' => 1.1,  'max' => 4,   'def' => 3.0],
        ['key' => 'gamma',   'level' => 1, 'min' => 0,    'max' => 10,  'def' => 0.8],
        ['key' => 'mu',      'level' => 2, 'min' => 0,    'max' => 1,   'def' => 0,   'neutral' => 0],
        ['key' => 'cBond',   'level' => 2, 'min' => 0,    'max' => 20,  'def' => 0,   'neutral' => 0],
        ['key' => 'valence', 'level' => 2, 'min' => 1,    'max' => 12,  'def' => 12,  'neutral' => 12, 'integer' => true],
        ['key' => 'sBreak',  'level' => 2, 'min' => 1.1,  'max' => 10,  'def' => 10,  'neutral' => 10],
        ['key' => 'sunFree', 'level' => 2, 'min' => 0,    'max' => 1,   'def' => 1,   'neutral' => 1],
    ];

    /* Hand-tuned existence proof (cycle 015). C15B = C15A with kRep 200 (no interpenetration). */
    public const PRESET_C15B = [
        'sigma' => 1, 'vS' => 0.8, 'drain' => 0, 'qTh' => 4, 'qBond' => 0.4, 'kRep' => 200, 'eta' => 3, 'kBond' => 30,
        'rForm' => 1.5, 'vCap' => 5, 'kAtt' => 1, 'rAtt' => 3, 'gamma' => 0.5, 'mu' => 0.8, 'cBond' => 1, 'valence' => 12,
        'sBreak' => 10, 'sunFree' => 1,
    ];

    /** A fresh C15B gene object (never shared, so it can be jittered safely). */
    public static function c15b(): \stdClass
    {
        $o = new \stdClass();
        foreach (self::PRESET_C15B as $k => $v) { $o->{$k} = $v; }
        return $o;
    }

    /** JavaScript Math.round for the non-negative values this genome uses: floor(x + 0.5).
     *  PHP's round() pre-rounds to 15 significant digits and would change `valence`. */
    public static function jsRound(float $v): float
    {
        return floor($v + 0.5);
    }

    /** Throws on any problem; returns a fresh, complete gene object in GENES order. */
    public static function validate($genes): \stdClass
    {
        if (!is_object($genes) && !is_array($genes)) {
            throw new \InvalidArgumentException('genome: genes must be an object');
        }
        $props = is_object($genes) ? get_object_vars($genes) : $genes;
        $known = [];
        foreach (self::GENES as $g) { $known[$g['key']] = true; }
        foreach (array_keys($props) as $k) {
            if (!isset($known[$k])) { throw new \InvalidArgumentException('genome: unknown gene "' . $k . '"'); }
        }
        $out = new \stdClass();
        foreach (self::GENES as $g) {
            $key = $g['key'];
            $v = array_key_exists($key, $props) ? $props[$key] : ($g['level'] > 1 ? $g['neutral'] : null);
            if (!is_int($v) && !is_float($v)) { throw new \InvalidArgumentException('genome: gene "' . $key . '" must be a finite number'); }
            $v = (float)$v;
            if (!is_finite($v)) { throw new \InvalidArgumentException('genome: gene "' . $key . '" must be a finite number'); }
            if ($v < $g['min'] || $v > $g['max']) { throw new \InvalidArgumentException('genome: gene "' . $key . '"=' . $v . ' outside [' . $g['min'] . ',' . $g['max'] . ']'); }
            if (!empty($g['integer']) && self::jsRound($v) !== $v) { throw new \InvalidArgumentException('genome: gene "' . $key . '" must be an integer'); }
            $out->{$key} = $v;
        }
        return $out;
    }

    /** Random individual of the given level: level-1 genes uniform in range, higher levels at neutral. */
    public static function random(int $seed, int $idx, int $level): \stdClass
    {
        $o = new \stdClass();
        foreach (self::GENES as $k => $g) {
            if ($g['level'] > $level) { $o->{$g['key']} = (float)($g['level'] > 1 ? $g['neutral'] : $g['def']); continue; }
            $u = Rng::unit($seed, 7919 + $idx, $k);
            $v = $g['min'] + $u * ($g['max'] - $g['min']);
            $o->{$g['key']} = !empty($g['integer']) ? self::jsRound((float)$v) : (float)$v;
        }
        return $o;
    }

    /** Clamp to [min,max] and normalise -0 to 0 (PHP json_encode would print -0). */
    public static function clampTo(array $g, float $v): float
    {
        if ($v < $g['min']) { $v = (float)$g['min']; }
        if ($v > $g['max']) { $v = (float)$g['max']; }
        return $v == 0.0 ? 0.0 : $v;
    }
}
