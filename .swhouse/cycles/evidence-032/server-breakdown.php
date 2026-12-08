<?php
/* Cycle 032 — Step 9 evidence: WHERE does the per-request cost of the shared run go, and what is left of
 * the growth after cycle 032? The growth probe (server-growth.php) measures the whole exchange; this one
 * decomposes it at a few generations, over the REAL Coordinator and FileStore, in process:
 *
 *   readPlain   : open + shared lock + json_decode of the whole state document (pure I/O + parsing)
 *   status      : read + REPLAY the GA from the oracle + project the summary + encode
 *   statusFull  : the same with the history attached (what the dashboard may ask for)
 *   population  : read + replay + project the population
 *   job         : transact: read + replay + lease + write-if-changed
 *   submit      : transact: read + replay + validate + insert + advance (ONE replay since cycle 032) + write
 *
 * Each figure is the median of 5 calls, so a single scheduler hiccup does not move it. The difference
 * status - readPlain is the replay; it is the honest residual: it grows with the generations because the
 * genetic decisions must be re-run from generation 0 (a derived checkpoint is the proposed next step).
 *
 *   php .swhouse/cycles/evidence-032/server-breakdown.php [--tag after] [--maxgens 30]
 */
declare(strict_types=1);

require_once __DIR__ . '/../../../lab3d/server/api/bootstrap.php';

use Lab3d\FileStore;
use Lab3d\Coordinator;
use Lab3d\Fitness;

$tag = 'after';
$maxGens = 30;
foreach ($argv as $i => $a) {
    if ($a === '--tag') { $tag = (string)($argv[$i + 1] ?? 'after'); }
    if ($a === '--maxgens') { $maxGens = (int)($argv[$i + 1] ?? 30); }
}

function synthSeed($genes, int $seed): array
{
    $s = json_encode($genes) . '|' . $seed;
    $h = 0x811c9dc5;
    for ($i = 0; $i < strlen($s); $i++) { $h = (($h ^ ord($s[$i])) * 16777619) & 0xffffffff; }
    $u = ($h % 100000) / 100000.0;
    $score = 0.05 + 0.9 * $u;
    return ['seed' => $seed, 'score' => $score, 'cycles' => round($score * 4, 3), 'seq' => 'FTAW',
        'flags' => ['invalid' => false, 'frozen' => false, 'rigid' => false, 'monopoly' => false, 'nan' => 0, 'outside' => 0, 'clamps' => 0],
        'violations' => 0, 'minPhase' => 0.3 + 0.6 * $u, 'cascade' => $u, 'floorsPassed' => true];
}
function synthResult(array $job): array
{
    $per = [];
    foreach ($job['cfg']['seeds'] as $s) { $per[] = synthSeed($job['genes'], (int)$s); }
    return Fitness::combine($per, $job['cfg']);
}
function median(callable $fn, int $n = 5): float
{
    $t = [];
    for ($i = 0; $i < $n; $i++) { $a = hrtime(true); $fn(); $b = hrtime(true); $t[] = ($b - $a) / 1e6; }
    sort($t);
    return $t[intdiv($n, 2)];
}

$dir = sys_get_temp_dir() . '/lab3d-breakdown-' . bin2hex(random_bytes(4));
mkdir($dir, 0775, true);
$store = new FileStore($dir);
$co = new Coordinator($store, ['budget' => 100000000]);
$file = $store->path();

$marks = [0, 5, 10, 20, 30];
if (!in_array($maxGens, $marks, true)) { $marks[] = $maxGens; }
$rows = [];
$measure = function (int $gen) use ($co, $store, $file, &$rows) {
    clearstatcache();
    $esize = filesize($file);
    $oracleN = count(get_object_vars($co->export()['oracle']));
    $r = ['gen' => $gen, 'oracle' => $oracleN, 'stateBytes' => $esize];
    $r['readPlain'] = +median(function () use ($store) { $store->read(function (array $s) { return count($s); }); }) ;
    $r['status'] = +median(function () use ($co) { $co->status(); });
    $r['statusFull'] = +median(function () use ($co) { $co->status(true); });
    $r['population'] = +median(function () use ($co) { $co->population(); });
    $r['job'] = +median(function () use ($co) { $co->nextJob('probe'); });
    $j = $co->nextJob('probe');
    if ($j['job'] !== null) {
        /* One real, ACCEPTED submit (it advances the run, which is fine: the mark was taken above).
         * Repeating it would measure the already-done path instead of the real one. */
        $res = ['perSeed' => synthResult($j['job'])['perSeed']];
        $a = hrtime(true);
        $co->submit('probe', $j['job']['jobId'], $res);
        $r['submit'] = +((hrtime(true) - $a) / 1e6);
    } else {
        $r['submit'] = null;
    }
    $r['replayMs'] = max(0.0, $r['status'] - $r['readPlain']);
    $rows[] = $r;
    printf("%5d %8d %10d %10.2f %8.2f %9.2f %9.2f %8.2f %9.2f %8.2f\n", $r['gen'], $oracleN, $esize, $r['readPlain'],
        $r['replayMs'], $r['status'], $r['statusFull'], $r['population'], $r['job'], (float)$r['submit']);
};

printf("%5s %8s %10s %10s %8s %9s %9s %8s %9s %8s\n", 'gen', 'oracle', 'state B', 'read ms', 'replay', 'status', 'statusFull', 'popul', 'job', 'submit');

$cur = 0; $done = [];
for ($i = 0; $i < 20000; $i++) {
    $r = $co->nextJob('probe');
    if ($r['job'] === null) { break; }
    $gen = (int)$r['state']['gen'];
    if ($gen !== $cur) { $cur = $gen; }
    if (in_array($gen, $marks, true) && !isset($done[$gen])) { $done[$gen] = true; $measure($gen); }
    if ($gen > $maxGens) { break; }
    $s = $co->submit('probe', $r['job']['jobId'], ['perSeed' => synthResult($r['job'])['perSeed']]);
    if (!($s['accepted'] ?? false)) { echo "rejected: " . json_encode($s) . "\n"; break; }
}
if (!isset($done[$maxGens])) { $done[$maxGens] = true; $measure($maxGens); }

file_put_contents(__DIR__ . '/server-breakdown-' . $tag . '.json',
    json_encode(['php' => PHP_VERSION, 'tag' => $tag, 'note' => 'median of 5 calls per figure, in process', 'rows' => $rows], JSON_PRETTY_PRINT) . "\n");
echo "wrote server-breakdown-$tag.json\n";
