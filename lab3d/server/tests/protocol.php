<?php
/* Lab3D server — protocol tests (cycle 031). No HTTP, no database, no physics: they drive the REAL
 * Coordinator over a REAL FileStore with synthetic-but-consistent client results (built with the same
 * Fitness::combine a browser sends). They prove the state machine §4: lease, submit, advance, dedupe,
 * lease expiry, validation rejection, budget stop, token, and order-independence of the deliveries.
 *
 *   php lab3d/server/tests/protocol.php
 */
declare(strict_types=1);

require_once __DIR__ . '/../api/bootstrap.php';

use Lab3d\FileStore;
use Lab3d\Coordinator;
use Lab3d\Fitness;

$pass = 0; $fail = 0;
function ok(string $label, bool $cond, string $detail = ''): void
{
    global $pass, $fail;
    if ($cond) { $pass++; echo "PASS  $label\n"; }
    else { $fail++; echo "FAIL  $label" . ($detail !== '' ? "   [$detail]" : '') . "\n"; }
}
function tmpdir(): string
{
    $d = sys_get_temp_dir() . '/lab3d-' . bin2hex(random_bytes(6));
    mkdir($d, 0775, true);
    return $d;
}
function testCfg(int $budget = 8): array
{
    return ['popSize' => 4, 'topK' => 2, 'budget' => $budget, 'seed' => 1,
        'fidelity' => ['n' => 20, 't' => 2, 'seeds' => [1], 'minCycle' => 1],
        'validation' => ['n' => 20, 't' => 2, 'seeds' => [1, 2], 'minCycle' => 1]];
}
/* The synthetic "client": the per-seed result of a deterministic pseudo-physics, then combine() — the
 * exact shape and the exact arithmetic a browser sends. */
function synthSeed($genes, int $seed): array
{
    $s = json_encode($genes) . '|' . $seed;
    $h = 0x811c9dc5;
    for ($i = 0; $i < strlen($s); $i++) { $h = (($h ^ ord($s[$i])) * 16777619) & 0xffffffff; }
    $u = ($h % 100000) / 100000.0;
    $score = 0.05 + 0.9 * $u;
    return ['seed' => $seed, 'score' => $score, 'cycles' => round($score * 4, 3), 'seq' => 'FTAW',
        'flags' => ['invalid' => false, 'frozen' => false, 'rigid' => false, 'monopoly' => false,
            'nan' => 0, 'outside' => 0, 'clamps' => 0],
        'violations' => 0, 'minPhase' => 0.3 + 0.6 * $u, 'cascade' => $u, 'floorsPassed' => true];
}
function synthResult(array $job): array
{
    $cfg = $job['cfg'];
    $perSeed = [];
    foreach ($cfg['seeds'] as $s) { $perSeed[] = synthSeed($job['genes'], (int)$s); }
    return Fitness::combine($perSeed, $cfg);
}

/* ---- 1. fresh run: gen 0, the whole population is pending ---- */
$co = new Coordinator(new FileStore(tmpdir()), testCfg());
$st = $co->status();
ok('fresh run starts at generation 0', $st['gen'] === 0, 'gen=' . $st['gen']);
ok('fresh run has popSize pending screening jobs', $st['pending'] === 4, 'pending=' . $st['pending']);
ok('fresh run has no contributors', $st['contributors'] === 0);

/* ---- 2. reclaiming the same job (refresh) does not change the job ---- */
$j1 = $co->nextJob('alice', 1000)['job'];
$j2 = $co->nextJob('alice', 1001)['job'];
ok('the same contributor receives the same leased job', $j1 !== null && $j2 !== null && $j1['jobId'] === $j2['jobId']);

/* ---- 3. drive a whole generation: SCREEN -> VALIDATE -> BREED -> next gen ---- */
$accepted = 0;
for ($i = 0; $i < 200; $i++) {
    $r = $co->nextJob('alice', 2000 + $i);
    if ($r['job'] === null) { break; }
    $s = $co->submit('alice', $r['job']['jobId'], synthResult($r['job']), 2000 + $i);
    if (!($s['accepted'] ?? false)) { break; }
    $accepted++;
}
$st = $co->status();
ok('a full generation consumed 6 deliveries (4 screen + 2 validation jobs)', $accepted === 6, 'accepted=' . $accepted);
ok('a full generation counted 8 evaluations (4x1 + 2x2 seeds)', $st['evaluations'] === 8, 'ev=' . $st['evaluations']);
ok('a completed generation advanced the run to gen 1', $st['gen'] === 1, 'gen=' . $st['gen']);
ok('the budget stop is honoured', $st['stopped'] === 'budget', 'stopped=' . var_export($st['stopped'], true));
ok('the run has a best individual with a score in [0,1]', $st['best'] !== null && $st['best']['score'] >= 0 && $st['best']['score'] <= 1);

/* ---- 4. dedupe: re-submitting a delivered job is not accepted again ---- */
$coD = new Coordinator(new FileStore(tmpdir()), testCfg(1000));
$dj = $coD->nextJob('alice', 20)['job'];
$first = $coD->submit('alice', $dj['jobId'], synthResult($dj), 21);
$again = $coD->submit('alice', $dj['jobId'], synthResult($dj), 22);
ok('a delivery is accepted once', ($first['accepted'] ?? false) === true);
ok('re-submitting a delivered job is refused (already-done)', ($again['accepted'] ?? true) === false && ($again['reason'] ?? '') === 'already-done', var_export($again, true));

/* ---- 5. validation: a tampered score and a non-finite value are rejected ---- */
$co2 = new Coordinator(new FileStore(tmpdir()), testCfg(1000));
$job = $co2->nextJob('bob', 10)['job'];
$bad = synthResult($job); $bad['score'] = 0.999999;         /* not what combine() yields */
$r = $co2->submit('bob', $job['jobId'], $bad, 11);
ok('a forged aggregate score is rejected', ($r['accepted'] ?? false) === false && ($r['error'] ?? '') === 'score-mismatch', $r['error'] ?? '');
$bad2 = synthResult($job); $bad2['perSeed'][0]['score'] = INF;
$r = $co2->submit('bob', $job['jobId'], $bad2, 12);
ok('a non-finite per-seed score is rejected', ($r['accepted'] ?? false) === false && ($r['error'] ?? '') === 'non-finite-or-out-of-range', $r['error'] ?? '');
$r = $co2->submit('bob', 'not-a-real-job', synthResult($job), 13);
ok('an unknown jobId is rejected', ($r['error'] ?? '') === 'unknown-job', $r['error'] ?? '');

/* ---- 6. lease expiry: another contributor gets the job after the TTL ---- */
$co3 = new Coordinator(new FileStore(tmpdir()), testCfg(1000));
$a = $co3->nextJob('a', 5000)['job'];
$hidden = $co3->nextJob('b', 5000 + Coordinator::LEASE_TTL - 1);
ok('a live lease hides the job from others', $hidden['job'] === null || $hidden['job']['jobId'] !== $a['jobId']);
$after = $co3->nextJob('b', 5000 + Coordinator::LEASE_TTL + 1);
ok('an expired lease hands the job to the next contributor', $after['job'] !== null && $after['job']['jobId'] === $a['jobId']);

/* ---- 7. token gate ---- */
$coT = new Coordinator(new FileStore(tmpdir()), testCfg(), 's3cret');
ok('a token-gated server rejects a missing token', $coT->checkToken(null) === false);
ok('a token-gated server rejects a wrong token', $coT->checkToken('nope') === false);
ok('a token-gated server accepts the right token', $coT->checkToken('s3cret') === true);

/* ---- 8. the registro is reproducible: same oracle -> same decisions, order-independent ---- */
function collectAndSubmit(Coordinator $co, bool $reverse): array
{
    $now = 3000; $seen = 0;
    for ($round = 0; $round < 50; $round++) {
        $jobs = [];
        for ($k = 0; $k < 8; $k++) {
            $r = $co->nextJob('collector-' . $seen, $now + $seen);
            if ($r['job'] === null) { break; }
            $jobs[] = $r['job']; $seen++;
        }
        if (!$jobs) { break; }
        if ($reverse) { $jobs = array_reverse($jobs); }
        foreach ($jobs as $j) { $co->submit('collector', $j['jobId'], synthResult($j), $now + $seen); }
    }
    return $co->status();
}
$a1 = new Coordinator(new FileStore(tmpdir()), testCfg(24));
$a2 = new Coordinator(new FileStore(tmpdir()), testCfg(24));
$s1 = collectAndSubmit($a1, false);
$s2 = collectAndSubmit($a2, true);
ok('delivery order does not change the run (gen)', $s1['gen'] === $s2['gen'], $s1['gen'] . ' vs ' . $s2['gen']);
ok('delivery order does not change the best score', $s1['best']['score'] === $s2['best']['score']);
ok('delivery order does not change the evaluations', $s1['evaluations'] === $s2['evaluations']);
$exp = $a1->export();
ok('export carries the config and the oracle', isset($exp['config']) && isset($exp['oracle']) && count(get_object_vars($exp['oracle'])) > 0);

echo "\n--- lab3d server protocol: $pass PASS / $fail FAIL ---\n";
exit($fail === 0 ? 0 : 1);
