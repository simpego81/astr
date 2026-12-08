<?php
/* Cycle 032 — diagnosis probe (Step 1). How do the cost and the size of ONE job/submit exchange grow
 * while the shared run advances?  It drives the REAL Coordinator over a REAL FileStore, in process
 * (no HTTP: what is measured is the server work and the JSON that would travel), with the default run
 * shape (popSize 16, topK 2) and synthetic-but-consistent results (same generator as tests/protocol.php).
 *
 *   php .swhouse/cycles/evidence-032/server-growth.php [maxSeconds=150] [maxGens=400]
 */
declare(strict_types=1);

require_once __DIR__ . '/../../../lab3d/server/api/bootstrap.php';

use Lab3d\FileStore;
use Lab3d\Coordinator;
use Lab3d\Fitness;

$maxSeconds = (float)($argv[1] ?? 150);
$maxGens = (int)($argv[2] ?? 400);
$tag = 'before';
$shape = 'full';
$where = '';
foreach ($argv as $i => $a) {
    if ($a === '--tag') { $tag = (string)($argv[$i + 1] ?? 'before'); }
    if ($a === '--shape') { $shape = (string)($argv[$i + 1] ?? 'full'); }
    if ($a === '--dir') { $where = (string)($argv[$i + 1] ?? ''); }
}

function synthSeed($genes, int $seed): array
{
    $s = json_encode($genes) . '|' . $seed;
    $h = 0x811c9dc5;
    for ($i = 0; $i < strlen($s); $i++) { $h = (($h ^ ord($s[$i])) * 16777619) & 0xffffffff; }
    $u = ($h % 100000) / 100000.0;
    $score = 0.05 + 0.9 * $u;
    return ['seed' => $seed, 'score' => $score, 'cycles' => round($score * 4, 3), 'seq' => 'FTAWFTAWFTAWF',
        'flags' => ['invalid' => false, 'frozen' => false, 'rigid' => false, 'monopoly' => false,
            'nan' => 0, 'outside' => 0, 'clamps' => 0],
        'violations' => 0, 'minPhase' => 0.3 + 0.6 * $u, 'cascade' => $u, 'floorsPassed' => true];
}
function synthResult(array $job): array
{
    $perSeed = [];
    foreach ($job['cfg']['seeds'] as $s) { $perSeed[] = synthSeed($job['genes'], (int)$s); }
    return Fitness::combine($perSeed, $job['cfg']);
}
function ms(float $ns): string { return number_format($ns / 1e6, 2, '.', ''); }

$dir = $where !== '' ? $where : sys_get_temp_dir() . '/lab3d-growth-' . bin2hex(random_bytes(4));
if (!is_dir($dir)) { mkdir($dir, 0775, true); }
$store = new FileStore($dir);
$co = new Coordinator($store, ['budget' => 100000000]);
$stateFile = $dir . '/state.json';
$flags = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE;

$marks = [0, 1, 2, 5, 10, 20, 35, 50, 75, 100, 150, 200, 300, 400];
$acc = ['n' => 0, 'tj' => 0.0, 'ts' => 0.0, 'bj' => 0, 'bs' => 0, 'br' => 0];
$curGen = 0;
$t00 = hrtime(true);
printf("%5s %8s %10s %10s %12s %12s %12s %12s\n", 'gen', 'requests', 'job ms', 'submit ms', 'job resp B', 'submit resp B', 'submit req B', 'state.json B');
$rows = [];
$emit = function (int $gen) use (&$acc, &$rows, $stateFile, $marks) {
    if ($acc['n'] === 0) { return; }
    if (in_array($gen, $marks, true)) {
        clearstatcache();
        $row = ['gen' => $gen, 'requests' => $acc['n'], 'jobMs' => $acc['tj'] / $acc['n'] / 1e6, 'submitMs' => $acc['ts'] / $acc['n'] / 1e6,
            'jobRespBytes' => intdiv($acc['bj'], $acc['n']), 'submitRespBytes' => intdiv($acc['bs'], $acc['n']),
            'submitReqBytes' => intdiv($acc['br'], $acc['n']), 'stateBytes' => filesize($stateFile)];
        $rows[] = $row;
        printf("%5d %8d %10s %10s %12d %12d %12d %12d\n", $gen, $acc['n'], ms($acc['tj'] / $acc['n']), ms($acc['ts'] / $acc['n']),
            $row['jobRespBytes'], $row['submitRespBytes'], $row['submitReqBytes'], $row['stateBytes']);
    }
    $acc = ['n' => 0, 'tj' => 0.0, 'ts' => 0.0, 'bj' => 0, 'bs' => 0, 'br' => 0];
};

while (true) {
    $a = hrtime(true);
    $r = $co->nextJob('probe');
    $b = hrtime(true);
    if ($r['job'] === null) { echo "no job: " . ($r['reason'] ?? '?') . "\n"; break; }
    $respJob = json_encode(['ok' => true, 'job' => $r['job'], 'reason' => $r['reason'], 'stopped' => $r['stopped'] ?? null, 'state' => $r['state']], $flags);
    $gen = (int)$r['state']['gen'];
    if ($gen !== $curGen) { $emit($curGen); $curGen = $gen; }
    if ($gen > $maxGens || (hrtime(true) - $t00) / 1e9 > $maxSeconds) { break; }
    $result = synthResult($r['job']);
    /* What a client actually puts on the wire: cycle 031 sent the whole aggregate, cycle 032 sends only
     * the per-seed projection the server consumes. --shape picks which one to measure. */
    $wire = $shape === 'perSeed' ? ['jobId' => $r['job']['jobId'], 'perSeed' => $result['perSeed']]
        : ['jobId' => $r['job']['jobId'], 'result' => $result];
    $req = json_encode($wire, $flags);
    $c = hrtime(true);
    $s = $co->submit('probe', $r['job']['jobId'], $result);
    $d = hrtime(true);
    if (!($s['accepted'] ?? false)) { echo "rejected: " . json_encode($s) . "\n"; break; }
    $respSub = json_encode(['ok' => true, 'accepted' => true, 'reason' => null, 'state' => $s['state']], $flags);
    $acc['n']++; $acc['tj'] += ($b - $a); $acc['ts'] += ($d - $c);
    $acc['bj'] += strlen($respJob); $acc['bs'] += strlen($respSub); $acc['br'] += strlen($req);
}
printf("elapsed %.1f s, reached generation %d\n", (hrtime(true) - $t00) / 1e9, $curGen);
printf("store writes=%d, in-place fallbacks=%d (a fallback means the OS refused to replace the document)\n",
    $store->writes(), $store->fallbacks());
file_put_contents(__DIR__ . '/server-growth-' . $tag . '.json',
    json_encode(['php' => PHP_VERSION, 'tag' => $tag, 'shape' => $shape, 'dir' => $dir,
        'writes' => $store->writes(), 'fallbacks' => $store->fallbacks(), 'rows' => $rows], JSON_PRETTY_PRINT) . "\n");

foreach (glob($dir . '/*') as $f) { @unlink($f); }
@rmdir($dir);
