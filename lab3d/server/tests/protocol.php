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

/* ============================================================================================
 * Cycle 032 — the five things the Owner asked for, each with its own test:
 *   (2) a population endpoint with minimal fields; (4) the slim wire; (5) reads that do not write
 *   and a run that is NOT restarted from zero silently; and the equivalence of "continue after one
 *   submission" with "replay from generation 0" (the change that made submit cheaper).
 * ============================================================================================ */

/* ---- 9. the work answer carries the five fields the client uses, and not the history ---- */
$coW = new Coordinator(new FileStore(tmpdir()), testCfg(1000));
$wj = $coW->nextJob('w', 10);
ok('a work answer state has exactly the 5 used fields', array_keys($wj['state']) === ['gen', 'evaluations', 'budget', 'best', 'contributors'],
    implode(',', array_keys($wj['state'])));
ok('a work answer carries no history and no bestEver genes', !isset($wj['state']['history']) && !isset($wj['state']['bestEver']));
$wsub = $coW->submit('w', $wj['job']['jobId'], ['perSeed' => synthResult($wj['job'])['perSeed']], 11);
ok('a submit that sends ONLY perSeed is accepted (aggregate recomputed by the server)',
    ($wsub['accepted'] ?? false) === true, json_encode($wsub));
ok('the submit answer is slim too', array_keys($wsub['state']) === ['gen', 'evaluations', 'budget', 'best', 'contributors']);

/* ---- 10. the old client shape still works (a page loaded before the deploy) ---- */
$jobOld = $coW->nextJob('old', 12)['job'];
$rOld = $coW->submit('old', $jobOld['jobId'], synthResult($jobOld), 13);
ok('a submit with the cycle-031 result shape is still accepted', ($rOld['accepted'] ?? false) === true, json_encode($rOld));

/* ---- 11. reads do not write the state file (before: every request rewrote it) ---- */
$dirR = tmpdir();
$stR = new FileStore($dirR);
$coR = new Coordinator($stR, testCfg(1000), null);
$coR->reset(20);
$w0 = $stR->writes();
$before = file_get_contents($stR->path());
$coR->status();
$coR->status(true);
$coR->population();
$coR->export();
ok('status/population/export never write the state file', $stR->writes() === $w0, 'writes ' . $w0 . ' -> ' . $stR->writes());
ok('the state file is byte-identical after the reads', file_get_contents($stR->path()) === $before);

/* ---- 12. a damaged state file is never silently replaced by an empty run ---- */
$dirC = tmpdir();
$stC = new FileStore($dirC);
$coC = new Coordinator($stC, testCfg(1000));
$cj = $coC->nextJob('c', 100)['job'];
$coC->submit('c', $cj['jobId'], synthResult($cj), 101);      /* one accepted delivery -> a .bak exists */
$coC->submit('c', 'x', [], 102);                              /* a rejected one: a second write, so .bak is fresh */
$good = json_decode(file_get_contents($stC->path()), true);
file_put_contents($stC->path(), '{"version":2,"cfg":');       /* truncated write */
$stC2 = new FileStore($dirC);
$coC2 = new Coordinator($stC2, testCfg(1000));
$recovered = $coC2->status();
ok('a damaged file falls back on the previous good copy', $stC2->recovered() === true);
ok('the recovered run is the real one, not an empty run', $recovered['oracleSize'] === count($good['oracle']),
    'oracle ' . $recovered['oracleSize'] . ' vs ' . count($good['oracle']));
@unlink($dirC . '/state.json.bak');
$threw = false;
try { $coC2->status(); } catch (\Throwable $e) { $threw = true; }
ok('with no good copy either, the store refuses instead of restarting from zero', $threw);

/* ---- 13. "continue after one submission" == "replay from generation 0" (AC-12) ---- */
$coI = new Coordinator(new FileStore(tmpdir()), testCfg(24));
$mismatch = 0; $checked = 0; $steps = 0;
while ($steps < 16) {
    $jr = $coI->nextJob('inc', 500 + $steps);
    if ($jr['job'] === null) { break; }
    $sr = $coI->submit('inc', $jr['job']['jobId'], ['perSeed' => synthResult($jr['job'])['perSeed']], 500 + $steps);
    $steps++;
    if (!($sr['accepted'] ?? false)) { continue; }
    /* the same oracle, read by a FRESH store + coordinator: it replays from generation 0 */
    $d2 = tmpdir();
    $st2 = new FileStore($d2);
    file_put_contents($st2->path(), json_encode(['version' => Coordinator::VERSION, 'cfg' => $coI->export()['config'],
        'oracle' => $coI->export()['oracle'], 'leases' => [], 'stats' => []], JSON_UNESCAPED_SLASHES));
    $co2 = new Coordinator(new FileStore($d2), testCfg(24));
    $fromScratch = $co2->status(true);
    $incremental = $coI->status(true);
    $checked++;
    if ($fromScratch['gen'] !== $incremental['gen']
        || $fromScratch['evaluations'] !== $incremental['evaluations']
        || json_encode($fromScratch['bestEver']) !== json_encode($incremental['bestEver'])
        || json_encode($fromScratch['best']) !== json_encode($incremental['best'])) {
        $mismatch++;
    }
    if ($steps >= 16) { break; }
}
ok('continuing a run after a delivery equals replaying it from zero', $checked >= 8 && $mismatch === 0,
    'checked ' . $checked . ', mismatches ' . $mismatch);

/* ---- 14. the population endpoint (point 2 of the request) ---- */
$coP = new Coordinator(new FileStore(tmpdir()), testCfg(1000));
$pop0 = $coP->population();
ok('population: one row per individual', count($pop0['individuals']) === 4, 'rows=' . count($pop0['individuals']));
ok('population: the gene intervals come from the validator schema', count($pop0['geneSpec']) === count(\Lab3d\Genome::GENES)
    && isset($pop0['geneSpec'][0]['key'], $pop0['geneSpec'][0]['min'], $pop0['geneSpec'][0]['max']));
ok('population: on a fresh run every individual is pending, with no invented score',
    array_sum(array_map(fn($r) => $r['status'] === 'pending' ? 1 : 0, $pop0['individuals'])) === 4
    && $pop0['individuals'][0]['score'] === null && $pop0['individuals'][0]['vector'] === null);
ok('population: nothing but the needed fields per individual',
    array_keys($pop0['individuals'][0]) === ['i', 'status', 'genes', 'score', 'vector', 'floorsPassed', 'val']);
ok('population: no history, no archive, no perSeed', !isset($pop0['history']) && !isset($pop0['archive']) && !isset($pop0['individuals'][0]['perSeed']));
$pj = $coP->nextJob('p', 60)['job'];
$coP->submit('p', $pj['jobId'], ['perSeed' => synthResult($pj)['perSeed']], 61);
$pop1 = $coP->population(62);
$scored = array_values(array_filter($pop1['individuals'], fn($r) => $r['status'] === 'scored'));
ok('population: a delivered individual shows the score the run holds',
    count($scored) === 1 && is_float($scored[0]['score']) && $scored[0]['score'] >= 0 && $scored[0]['score'] <= 1);
ok('population: the boni vector is the one the validator computed',
    isset($scored[0]['vector']['cycles'], $scored[0]['vector']['minPhase'], $scored[0]['vector']['robustness'], $scored[0]['vector']['cascade']));
ok('population: an individual being computed is marked leased, not pending', (function () use ($coP) {
    $coP->nextJob('q', 70);
    $p = $coP->population(71);
    return array_sum(array_map(fn($r) => $r['status'] === 'leased' ? 1 : 0, $p['individuals'])) >= 1;
})());
$stP = $coP->status();
ok('status: changed is when the DATA changed, servedAt is when the request was served',
    isset($stP['changed'], $stP['servedAt']) && $stP['changed'] <= $stP['servedAt'] && $stP['changed'] >= 1);
ok('status: the history is only sent on request (full=1)', !isset($stP['history']) && isset($coP->status(true)['history']));
$coF = new Coordinator(new FileStore(tmpdir()), testCfg());
for ($i = 0; $i < 50; $i++) {                                   /* drive one whole generation (budget 8) */
    $fj = $coF->nextJob('f', 900 + $i);
    if ($fj['job'] === null) { break; }
    if (!($coF->submit('f', $fj['job']['jobId'], ['perSeed' => synthResult($fj['job'])['perSeed']], 900 + $i)['accepted'] ?? false)) { break; }
}
$stF = $coF->status(); $stFF = $coF->status(true);
ok('status: the bestEver genes are only sent on request',
    $stF['bestEver'] !== null && !isset($stF['bestEver']['genes']) && isset($stFF['bestEver']['genes']));

echo "\n--- lab3d server protocol: $pass PASS / $fail FAIL ---\n";
exit($fail === 0 ? 0 : 1);
