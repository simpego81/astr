<?php
/* Lab3D server — JS <-> PHP conformance test.
 *
 *   php lab3d/server/tests/conformance.php [golden.json]
 *
 * Reads the golden vectors produced by tools/gen-vectors.mjs (from the frozen JavaScript reference)
 * and checks that the PHP port reproduces them EXACTLY. Comparison is canonical JSON (keys sorted,
 * -0 normalised) so it is sensitive to values but not to object key order.
 *
 * Exit code 0 = all pass, 1 = at least one failure.
 */
declare(strict_types=1);

/* PHP's json_encode must use the shortest round-trip representation, like JavaScript. */
ini_set('serialize_precision', '-1');
/* The generated fixture is large (tens of thousands of vectors); PHP's decoded form is several times
 * its size, so do not let a default 128M limit abort the run. */
ini_set('memory_limit', '-1');

$here = __DIR__;
require $here . '/../src/rng.php';
require $here . '/../src/genome.php';
require $here . '/../src/fitness.php';
require $here . '/../src/ga.php';

use Lab3d\Rng;
use Lab3d\Genome;
use Lab3d\Fitness;
use Lab3d\Ga;

$goldenPath = $argv[1] ?? ($here . '/golden.json');
if (!is_file($goldenPath)) {
    fwrite(STDERR, "missing golden vectors: $goldenPath\nrun: node lab3d/server/tools/gen-vectors.mjs\n");
    exit(1);
}
$G = json_decode(file_get_contents($goldenPath), true);

function canon($v)
{
    if (is_object($v)) {
        $a = get_object_vars($v);
        ksort($a);
        foreach ($a as $k => $x) { $a[$k] = canon($x); }
        return (object)$a;
    }
    if (is_array($v)) {
        if (array_is_list($v)) { return array_map('canon', $v); }
        ksort($v);
        foreach ($v as $k => $x) { $v[$k] = canon($x); }
        return (object)$v;
    }
    if (is_float($v) && $v == 0.0) { return 0; }
    return $v;
}
function canonStr($v) { return json_encode(canon($v)); }

$pass = 0;
$fail = 0;
function check(string $label, bool $ok, string $detail = ''): void
{
    global $pass, $fail;
    if ($ok) { $pass++; echo "PASS  $label\n"; }
    else { $fail++; echo "FAIL  $label" . ($detail !== '' ? "   [$detail]" : '') . "\n"; }
}

/* ---- meta self-check: the fitness config hash must match the reference ---- */
$wantHash = $G['meta']['fitness'] ?? null;
check('Fitness::configHash == ' . $wantHash, Fitness::configHash() === $wantHash, 'got ' . Fitness::configHash());

/* ---- rng ---- */
$bad = 0; $first = '';
foreach ($G['rng'] as $v) {
    $u = Rng::unit((int)$v['seed'], (int)$v['a'], (int)$v['b']);
    $g = Rng::gauss((int)$v['seed'], (int)$v['a'], (int)$v['b']);
    if (canonStr($u) !== canonStr($v['unit']) || canonStr($g) !== canonStr($v['gauss'])) {
        $bad++;
        if ($first === '') { $first = sprintf('seed=%d a=%d b=%d unit=%s/%s gauss=%s/%s', $v['seed'], $v['a'], $v['b'], canonStr($u), canonStr($v['unit']), canonStr($g), canonStr($v['gauss'])); }
    }
}
check('Rng.unit / Rng.gauss  (' . count($G['rng']) . ' vectors)', $bad === 0, $first);

/* ---- genome.random ---- */
$bad = 0; $first = '';
foreach ($G['genomeRandom'] as $v) {
    $genes = Genome::random((int)$v['seed'], (int)$v['idx'], (int)$v['level']);
    if (canonStr($genes) !== canonStr($v['genes'])) { $bad++; if ($first === '') { $first = 'seed=' . $v['seed'] . ' idx=' . $v['idx'] . ' level=' . $v['level']; } }
}
check('Genome.random  (' . count($G['genomeRandom']) . ' vectors)', $bad === 0, $first);

/* ---- fitness.combine ---- */
$bad = 0; $first = '';
foreach ($G['combine'] as $v) {
    $got = Fitness::combine($v['perSeed'], $v['cfg']);
    if (canonStr($got) !== canonStr($v['expected'])) { $bad++; if ($first === '') { $first = 'case score ' . canonStr($got['score']) . ' vs ' . canonStr($v['expected']['score']); } }
}
check('Fitness.combine  (' . count($G['combine']) . ' vectors)', $bad === 0, $first);

/* ---- replays ---- */
$keys = ['version', 'config', 'gen', 'evaluations', 'level', 'reinjected', 'stall', 'pop', 'history', 'archive', 'bestEver', 'stopped'];
foreach ($G['replays'] as $rep) {
    $label = 'replay "' . $rep['name'] . '" (gens=' . $rep['gens'] . ')';
    try {
        $run = Ga::replay($rep['config'], $rep['oracle'], (int)$rep['gens']);
        $php = Ga::exportGa($run);
    } catch (\Throwable $e) {
        check($label, false, 'threw: ' . $e->getMessage());
        continue;
    }
    $exp = json_decode($rep['expected'], true);
    $diffs = [];
    foreach ($keys as $k) {
        if (canonStr($php[$k]) !== canonStr($exp[$k])) { $diffs[] = $k; }
    }
    check($label, count($diffs) === 0, count($diffs) ? 'differing fields: ' . implode(', ', $diffs) : '');
    if (count($diffs)) {
        foreach ($diffs as $k) {
            echo "      field '$k'\n        php: " . substr(canonStr($php[$k]), 0, 300) . "\n        ref: " . substr(canonStr($exp[$k]), 0, 300) . "\n";
        }
    }
}

echo "--- lab3d server conformance: $pass PASS / $fail FAIL ---\n";
exit($fail === 0 ? 0 : 1);
