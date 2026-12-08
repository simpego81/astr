<?php
/* Cycle 032 — AC-07 evidence: is the residual variation of the job answer a GROWTH with the generations,
 * or the noise of the encoded gene values?
 *
 * At each marked generation it serialises the answer of EVERY job of that generation (the real "job"
 * envelope: ok, job{jobId, phase, genes, cfg}, state{5 fields}) and reports the spread WITHIN the
 * generation. If the spread inside one generation is of the same order as the difference between
 * generation 0 and generation 20, then the difference is not a growth: it is the length of the random
 * gene values, which has nothing to do with how far the run has advanced.
 *
 *   php .swhouse/cycles/evidence-032/payload-variance.php [maxGen=20]
 */
declare(strict_types=1);

require_once __DIR__ . '/../../../lab3d/server/api/bootstrap.php';

use Lab3d\FileStore;
use Lab3d\Coordinator;
use Lab3d\Fitness;

$maxGen = (int)($argv[1] ?? 20);
$dir = sys_get_temp_dir() . '/lab3d-payload-' . bin2hex(random_bytes(4));
mkdir($dir, 0775, true);
$co = new Coordinator(new FileStore($dir), ['budget' => 100000000]);

function synthSeed($genes, int $seed): array {
    $s = json_encode($genes) . '|' . $seed; $h = 0x811c9dc5;
    for ($i = 0; $i < strlen($s); $i++) { $h = (($h ^ ord($s[$i])) * 16777619) & 0xffffffff; }
    $u = ($h % 100000) / 100000.0; $score = 0.05 + 0.9 * $u;
    return ['seed' => $seed, 'score' => $score, 'cycles' => round($score * 4, 3), 'seq' => 'FTAW',
        'flags' => ['invalid' => false, 'frozen' => false, 'rigid' => false, 'monopoly' => false, 'nan' => 0, 'outside' => 0, 'clamps' => 0],
        'violations' => 0, 'minPhase' => 0.3 + 0.6 * $u, 'cascade' => $u, 'floorsPassed' => true];
}
function synthResult(array $job): array {
    $per = []; foreach ($job['cfg']['seeds'] as $s) { $per[] = synthSeed($job['genes'], (int)$s); }
    return Fitness::combine($per, $job['cfg']);
}

$flags = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE;
$keys = fn(array $r) => $r;   /* the answer the client receives is the whole thing */

/* The envelope is built here exactly as api.php builds it, so the size is the size on the wire. */
$envelope = function (array $ans) use ($flags) { return strlen(json_encode($ans, $flags)); };

$marks = [0, 10, 20];
if (!in_array($maxGen, $marks, true)) { $marks[] = $maxGen; }
$sizes = [];
$gen = 0;
for ($i = 0; $i < 200000; $i++) {
    $r = $co->nextJob('probe');
    if ($r['job'] === null) { break; }
    $gen = (int)$r['state']['gen'];
    if (in_array($gen, $marks, true)) {
        $sizes[$gen][] = $envelope(['ok' => true, 'job' => $r['job'], 'state' => $r['state']]);
    }
    if ($gen > $maxGen) { break; }
    $s = $co->submit('probe', $r['job']['jobId'], ['perSeed' => synthResult($r['job'])['perSeed']]);
    if (!($s['accepted'] ?? false)) { break; }
}

printf("%5s %6s %8s %8s %8s %8s\n", 'gen', 'jobs', 'min B', 'max B', 'spread', 'median');
$spread = [];
foreach ($sizes as $g => $v) {
    sort($v);
    $sp = $v[count($v) - 1] - $v[0];
    $spread[$g] = $sp;
    printf("%5d %6d %8d %8d %8d %8d\n", $g, count($v), $v[0], $v[count($v) - 1], $sp, $v[intdiv(count($v), 2)]);
}
$g0 = $sizes[0] ?? [0]; $gN = $sizes[$maxGen] ?? [0];
$diff = max($gN) - max($g0);
$noise = max($spread);
printf("\ndifference between gen 0 and gen %d (max): %d B\n", $maxGen, $diff);
printf("largest spread INSIDE a single generation : %d B\n", $noise);
printf("verdict: %s\n", $diff <= $noise ? 'the difference is within the noise of the encoded genes (NOT a growth with the generations)'
    : 'the answer really grows with the generations');
file_put_contents(__DIR__ . '/payload-variance.json', json_encode(['spread' => $spread, 'sizes' => $sizes], JSON_PRETTY_PRINT) . "\n");
foreach (glob($dir . '/*') as $f) { @unlink($f); }
@rmdir($dir);
