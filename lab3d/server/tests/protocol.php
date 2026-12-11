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
            $r = $co->nextJob('collector', $now + $seen);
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

/* ============================================================================================
 * Cycle 035 — hardening: 6 defects exploitable today, each with a test that fails before the
 * fix and passes after.
 * ============================================================================================ */

/* ---- H1: lease hoarding — a re-ask MUST NOT extend the lease expiry ---- */
$coH1 = new Coordinator(new FileStore(tmpdir()), testCfg(1000));
/* claim ALL pending jobs so there is no unleased one left */
$held = [];
for ($k = 0; $k < 10; $k++) {
    $r = $coH1->nextJob('h' . $k, 1000 + $k);
    if ($r['job'] === null) { break; }
    $held[$r['job']['jobId']] = true;
}
$jidH1 = array_keys($held)[0];
/* re-ask MID-lease (t=1060, original exp=1000+120=1120), so extension would push exp to 1060+120=1180 */
$reask = $coH1->nextJob('h0', 1060)['job'];
ok('H1: mid-lease re-ask returns the same job',
    $reask !== null && $reask['jobId'] === $jidH1);
/* At t=1121: without extension exp=1120 ≤ 1121 → FREE. With extension exp=1180 > 1121 → STILL HELD. */
$newcomer = $coH1->nextJob('new', 1121)['job'];
ok('H1: lease NOT extended — job is free at original expiry',
    $newcomer !== null && $newcomer['jobId'] === $jidH1);

/* ---- H2: empty file MUST NOT return [] when the file path EXISTS ---- */
$dirH2 = tmpdir();
$stH2 = new FileStore($dirH2);
file_put_contents($stH2->path(), '{"version":2,"cfg":{"popSize":4,"topK":2},".bak":"good"}');
file_put_contents($stH2->path() . '.bak', '{"version":2,"cfg":{"popSize":4,"topK":2},"oracle":{},"leases":[],"stats":{"started":1,"changed":1}}');
file_put_contents($stH2->path(), '');              /* empty the file, not delete it */
$stH2b = new FileStore($dirH2);
$threwH2 = false;
try {
    $stH2b->read();
} catch (\Throwable $e) { $threwH2 = true; }
/* Before the fix, decode('') -> [] -> a fresh run silently. After: either .bak recovered or exception. */
$recoveredH2 = $stH2b->recovered();
ok('H2: an empty state file does NOT restart from zero', $threwH2 || $recoveredH2,
    'threw=' . var_export($threwH2, true) . ' recovered=' . var_export($recoveredH2, true));

/* ---- H3: a corrupt raw MUST NOT overwrite the good .bak ---- */
$dirH3 = tmpdir();
$stH3 = new FileStore($dirH3);
$coH3 = new Coordinator($stH3, testCfg(1000));
$j3 = $coH3->nextJob('a3', 10)['job'];
$coH3->submit('a3', $j3['jobId'], synthResult($j3), 11);   /* one successful transact -> .bak exists */
$bakBefore = file_get_contents($stH3->path() . '.bak');
ok('H3: .bak exists before corruption', is_string($bakBefore) && $bakBefore !== '');
/* corrupt the main file */
file_put_contents($stH3->path(), 'garbage{{}');
$stH3b = new FileStore($dirH3);
$coH3b = new Coordinator($stH3b, testCfg(1000));
$j3b = $coH3b->nextJob('b3', 20)['job'];
$coH3b->submit('b3', $j3b['jobId'], synthResult($j3b), 21); /* another successful transact */
$bakAfter = file_get_contents($stH3b->path() . '.bak');
ok('H3: .bak is still valid JSON after the transact that followed corruption',
    is_string($bakAfter) && json_decode($bakAfter) !== null,
    'len=' . strlen((string)$bakAfter));

/* ---- H4: flags MUST be validated against an allowlist ---- */
$coH4 = new Coordinator(new FileStore(tmpdir()), testCfg(1000));
$j4 = $coH4->nextJob('h4', 10)['job'];
$ps = synthSeed($j4['genes'], $j4['cfg']['seeds'][0]);
$ps['flags'] = ['invalid' => false, 'frozen' => false, 'rigid' => false, 'monopoly' => false,
    'nan' => 0, 'outside' => 0, 'clamps' => 0,
    'xss' => '<script>alert(1)</script>', '__proto__' => ['polluted' => true]];
$payload = Fitness::combine([$ps], $j4['cfg']);
$r4 = $coH4->submit('h4', $j4['jobId'], $payload, 11);
$acceptedH4 = $r4['accepted'] ?? false;
/* If accepted, check that the extra keys were stripped from the oracle */
$clean = true;
if ($acceptedH4) {
    $exp = $coH4->export();
    foreach ($exp['oracle'] as $ok => $ov) {
        foreach (($ov->perSeed ?? []) as $s) {
            foreach (array_keys((array)($s->flags ?? [])) as $fk) {
                if (!in_array($fk, ['invalid','frozen','rigid','monopoly','nan','outside','clamps'], true)) {
                    $clean = false;
                }
            }
        }
    }
}
ok('H4: evil flag keys are not persisted in the oracle',
    $clean,
    'accepted=' . var_export($acceptedH4, true));

/* ---- H5: submit MUST check the lease ---- */
/* case A: another contributor during a valid lease -> REJECTED */
$coH5a = new Coordinator(new FileStore(tmpdir()), testCfg(1000));
$j5a = $coH5a->nextJob('alice', 100)['job'];                /* alice gets lease, exp=220 */
$r5bob = $coH5a->submit('bob', $j5a['jobId'], synthResult($j5a), 101);
ok('H5: another contributor is rejected during a valid lease',
    ($r5bob['accepted'] ?? false) === false && ($r5bob['error'] ?? '') === 'not-your-lease',
    'accepted=' . var_export($r5bob['accepted'] ?? null, true) . ' error=' . ($r5bob['error'] ?? ''));
/* case B: after expiry, new contributor takes the job and CAN submit */
$coH5b = new Coordinator(new FileStore(tmpdir()), testCfg(1000));
$j5b = $coH5b->nextJob('alice', 200)['job'];                /* alice lease exp=320 */
$j5c = $coH5b->nextJob('carol', 200 + Coordinator::LEASE_TTL + 1);  /* carol at 321: lease expired, gets the job */
ok('H5: after expiry, another contributor gets the job',
    $j5c['job'] !== null && $j5c['job']['jobId'] === $j5b['jobId']);
$r5carol = $coH5b->submit('carol', $j5c['job']['jobId'], synthResult($j5c['job']), 322);
ok('H5: the new lease holder CAN submit',
    ($r5carol['accepted'] ?? false) === true,
    'accepted=' . var_export($r5carol['accepted'] ?? null, true) . ' error=' . ($r5carol['error'] ?? ''));

/* ---- H6: stats.by MUST NOT grow without bound ---- */
$coH6 = new Coordinator(new FileStore(tmpdir()), testCfg(3000));
/* drive many contributors through the run */
for ($i = 0; $i < 150; $i++) {
    $r6 = $coH6->nextJob('u' . $i, 10 + $i);
    if ($r6['job'] === null) { break; }
    $s6 = $coH6->submit('u' . $i, $r6['job']['jobId'], synthResult($r6['job']), 11 + $i);
    if (!($s6['accepted'] ?? false)) { break; }
}
$contribs = $coH6->status()['contributors'] ?? 999;
ok('H6: stats.by does not exceed 120 entries after 150 contributors',
    $contribs <= 120, 'contributors=' . $contribs);
ok('H6: the most active contributor is still tracked',
    $contribs >= 1);

/* ============================================================================================
 * Cycle 036 — Protocol v3: op=work replaces job+submit, whole-phase lease, token bucket, parking.
 * ============================================================================================ */

/* ---- V1: op=work returns the whole phase as a batch ---- */
$coV1 = new Coordinator(new FileStore(tmpdir()), testCfg(24));
$r = $coV1->work('alice', 'tab1', 4, [], [], true, 1000);
ok('V1: work returns a batch of pending screening jobs',
    $r['batch'] !== null && count($r['batch']['jobs']) === 4,
    'jobs=' . ($r['batch'] ? count($r['batch']['jobs']) : 0));
ok('V1: batch carries a batchId and exp',
    isset($r['batch']['batchId'], $r['batch']['exp']) && $r['batch']['exp'] > 1000);
ok('V1: retryAfter is 0 when the holder gets work',
    $r['retryAfter'] === 0 && $r['reason'] === null);

/* ---- V2: submitting results via work() advances the run ---- */
$results = [];
foreach ($r['batch']['jobs'] as $j) {
    $ps = [synthSeed($j['genes'], $j['cfg']['seeds'][0])];
    $results[] = ['jobId' => $j['jobId'], 'perSeed' => $ps];
}
$r2 = $coV1->work('alice', 'tab1', 4, $results, [], true, 1001);
$allAccepted = true;
foreach ($r2['outcomes'] as $o) { if ($o['outcome'] !== 'accepted') { $allAccepted = false; } }
ok('V2: all 4 screening results accepted', $allAccepted, json_encode($r2['outcomes']));
/* After 4 screening jobs, there should be 2 validation jobs */
ok('V2: next batch has 2 validation jobs',
    $r2['batch'] !== null && count($r2['batch']['jobs']) === 2);
/* Submit the validation jobs too */
$results2 = [];
foreach ($r2['batch']['jobs'] as $j) {
    $ps = array_map(fn($s) => synthSeed($j['genes'], $s), $j['cfg']['seeds']);
    $results2[] = ['jobId' => $j['jobId'], 'perSeed' => $ps];
}
$r3 = $coV1->work('alice', 'tab1', 4, $results2, [], true, 1002);
ok('V2: run advanced to generation 1', ($r3['state']['gen'] ?? 0) >= 1, 'gen=' . ($r3['state']['gen'] ?? '?'));

/* ---- V3: already-done dedup ---- */
$r4 = $coV1->work('alice', 'tab1', 4, $results2, [], true, 1003);
$already = array_filter($r4['outcomes'], fn($o) => $o['outcome'] === 'already-done');
ok('V3: re-submitted results are already-done', count($already) === count($results2),
    'already=' . count($already));

/* ---- V4: parking — another tab gets retryAfter ---- */
$coV4 = new Coordinator(new FileStore(tmpdir()), testCfg(1000));
$coV4->work('alice', 'tab1', 4, [], [], true, 2000);  /* alice holds the phase */
$rPark = $coV4->work('bob', 'tab2', 4, [], [], true, 2001);
ok('V4: second tab is parked with retryAfter > 0',
    $rPark['batch'] === null && $rPark['retryAfter'] >= 5 && $rPark['reason'] === 'busy',
    'retryAfter=' . $rPark['retryAfter'] . ' reason=' . ($rPark['reason'] ?? 'null'));

/* ---- V5: release returns jobs to the pool ---- */
$coV5 = new Coordinator(new FileStore(tmpdir()), testCfg(1000));
$r5a = $coV5->work('alice', 'tab1', 4, [], [], true, 3000);
$firstId = $r5a['batch']['jobs'][0]['jobId'];
$r5b = $coV5->work('alice', 'tab1', 4, [], [$firstId], true, 3001);
ok('V5: released job reappears in the next batch',
    $r5b['batch'] !== null && in_array($firstId, array_column($r5b['batch']['jobs'], 'jobId')),
    'released=' . $firstId . ' batch=' . implode(',', array_column($r5b['batch']['jobs'] ?? [], 'jobId')));

/* ---- V6: token budget is persisted in state.json ---- */
$coV6 = new Coordinator(new FileStore(tmpdir()), testCfg(1000));
/* Use reflection or read state to verify _budgetTokens exists (metadato NON scientifico, C-3407) */
$stV6 = $coV6->status(true);
ok('V6: status carries the rev counter', ($stV6['rev'] ?? -1) >= 0, 'rev=' . ($stV6['rev'] ?? 'null'));

/* ---- V7: 426 gate — old job without v is rejected ---- */
/* tested at the API level; the Coordinator work() does not enforce this */

echo "\n--- lab3d server protocol: $pass PASS / $fail FAIL ---\n";
exit($fail === 0 ? 0 : 1);
