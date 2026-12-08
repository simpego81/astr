<?php
/* Cycle 032 — controlled A/B of the shared-run request cost: the SAME probe, the SAME machine, the SAME
 * data directory (outside %TEMP%, which this machine scans aggressively), run once on the pre-cycle code
 * (worktree at HEAD, old wire) and once on the cycle-032 code (new slim wire). Use:
 *   php .swhouse/cycles/evidence-032/ab-cost.php <tag>
 */
require __DIR__ . '/../../../lab3d/server/api/bootstrap.php';
use Lab3d\FileStore; use Lab3d\Coordinator; use Lab3d\Fitness;

$tag = $argv[1] ?? 'x';
$wire = $argv[2] ?? 'full';        // full = cycle-031 shape, perSeed = cycle-032 shape
$maxSeconds = (float)($argv[3] ?? 120);
$dir = 'C:/projects/astr/.bench-data-' . $tag;
if (!is_dir($dir)) { mkdir($dir, 0775, true); }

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

$store = new FileStore($dir);
$co = new Coordinator($store, ['budget' => 100000000]);
$flags = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE;
$rows = []; $t00 = hrtime(true); $curGen = 0; $marks = [0, 1, 2, 5, 10, 20];
$acc = [];
printf("wire=%s dir=%s\n", $wire, $dir);
printf("%5s %9s %9s %8s %12s %13s %12s %12s\n", 'gen', 'job ms', 'submit ms', 'req N', 'job resp B', 'submit resp B', 'submit req B', 'state.json B');
while ((hrtime(true) - $t00) / 1e9 < $maxSeconds) {
    $a = hrtime(true); $r = $co->nextJob('probe'); $jobMs = (hrtime(true) - $a) / 1e6;
    if ($r['job'] === null) { break; }
    $gen = (int)$r['state']['gen']; $curGen = $gen;
    $jobResp = strlen(json_encode($r, $flags));
    $res = synthResult($r['job']);
    $wireBody = $wire === 'perSeed' ? ['jobId' => $r['job']['jobId'], 'perSeed' => $res['perSeed']]
        : ['jobId' => $r['job']['jobId'], 'result' => $res];
    $req = json_encode($wireBody, $flags);
    $a = hrtime(true); $sr = $co->submit('probe', $r['job']['jobId'], $res); $subMs = (hrtime(true) - $a) / 1e6;
    $subResp = strlen(json_encode($sr, $flags));
    if (!isset($acc[$gen])) { $acc[$gen] = ['job' => [], 'sub' => [], 'jobB' => 0, 'subB' => 0, 'reqB' => 0, 'reqN' => 0, 'state' => 0]; }
    $acc[$gen]['job'][] = $jobMs; $acc[$gen]['sub'][] = $subMs;
    $acc[$gen]['jobB'] = $jobResp; $acc[$gen]['subB'] = $subResp; $acc[$gen]['reqB'] = strlen($req);
    $acc[$gen]['reqN']++; $acc[$gen]['state'] = filesize($store->path());
    if (in_array($gen, $marks, true) && isset($acc[$gen]) && $acc[$gen]['reqN'] >= 14) {
        $m = $acc[$gen];
        sort($m['job']); sort($m['sub']);
        $row = ['gen' => $gen, 'jobMs' => $m['job'][intdiv(count($m['job']), 2)], 'submitMs' => $m['sub'][intdiv(count($m['sub']), 2)],
            'reqN' => $m['reqN'], 'jobRespBytes' => $m['jobB'], 'submitRespBytes' => $m['subB'], 'submitReqBytes' => $m['reqB'], 'stateBytes' => $m['state']];
        $rows[] = $row; unset($acc[$gen]);
        printf("%5d %9.2f %9.2f %8d %12d %13d %12d %12d\n", $row['gen'], $row['jobMs'], $row['submitMs'], $row['reqN'],
            $row['jobRespBytes'], $row['submitRespBytes'], $row['submitReqBytes'], $row['stateBytes']);
    }
}
printf("elapsed %.1f s, reached generation %d\n", (hrtime(true) - $t00) / 1e9, $curGen);
file_put_contents(__DIR__ . '/ab-cost-' . $tag . '.json', json_encode(['php' => PHP_VERSION, 'tag' => $tag, 'wire' => $wire, 'rows' => $rows], JSON_PRETTY_PRINT) . "\n");
