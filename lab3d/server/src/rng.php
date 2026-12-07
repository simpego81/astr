<?php
/* Lab3D server — deterministic counter-based RNG (port of lab3d/src/sim/rng.js).
 * Pure: only integer arithmetic and division. PHP ints are 64-bit; every value stays in 0..2^32-1
 * so `>>` is a logical shift exactly like JavaScript's `>>>`. Math.imul is emulated in halves to
 * avoid a 64-bit overflow (2^32 * 2^32 does not fit). No float is used before the final division. */
declare(strict_types=1);

namespace Lab3d;

final class Rng
{
    private const M32 = 0xFFFFFFFF;

    public static function imul(int $a, int $b): int
    {
        $a &= self::M32;
        $b &= self::M32;
        $aL = $a & 0xFFFF;
        $aH = ($a >> 16) & 0xFFFF;
        $bL = $b & 0xFFFF;
        $bH = ($b >> 16) & 0xFFFF;
        $lo = $aL * $bL;                                    /* < 2^32 */
        $mid = (($aH * $bL + $aL * $bH) & 0xFFFF) << 16;    /* < 2^32 */
        return ($lo + $mid) & self::M32;
    }

    public static function mix(int $x): int
    {
        $x &= self::M32;
        $x = ($x ^ ($x >> 16)) & self::M32;
        $x = self::imul($x, 0x7feb352d);
        $x = ($x ^ ($x >> 15)) & self::M32;
        $x = self::imul($x, 0x846ca68b);
        $x = ($x ^ ($x >> 16)) & self::M32;
        return $x;
    }

    public static function unit(int $seed, int $a, int $b): float
    {
        $h = self::mix($seed);
        $h = self::mix(($h ^ self::imul($a, 0x9e3779b1)) & self::M32);
        $h = self::mix(($h ^ self::imul($b, 0x85ebca6b)) & self::M32);
        return $h / 4294967296.0;
    }

    public static function gauss(int $seed, int $a, int $b): float
    {
        $s = self::unit($seed, $a, 3 * $b)
           + self::unit($seed, $a, 3 * $b + 1)
           + self::unit($seed, $a, 3 * $b + 2);
        return ($s - 1.5) * 2.0;
    }
}
