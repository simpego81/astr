<?php
/* Lab3D server — public endpoint (cycle 031, reshaped in cycle 032).
 *
 *   GET  api.php?op=health                 liveness + versions
 *   GET  api.php?op=state[&full=1]         progress of the shared run (dashboard; full adds the history)
 *   GET  api.php?op=population             the population of the current generation (the population page)
 *   GET  api.php?op=job                    lease the next needed simulation
 *   POST api.php?op=submit  {jobId,perSeed} deliver a result (validated before it enters the run)
 *   GET  api.php?op=export                 the reproducible registro (config + oracle)
 *   POST api.php?op=reset                  start a fresh run (requires the token when configured)
 *
 * Same origin as lab3d.html, so no CORS is needed. Every answer is JSON {ok,...}.
 * A random per-browser id (cookie, no personal data) groups the contributions; a result is attributed
 * to the run, never to a named person.
 *
 * Cycle 032 (this file):
 *   - `op=population` added (the population page);
 *   - `op=submit` accepts the per-seed projection only ({jobId, perSeed}); the cycle-031 shape
 *     ({jobId, result:{...}}) is still accepted so a page loaded before the deploy keeps working;
 *   - the answer of `job`/`submit` is the FIVE-field work state, so the traffic does not grow with the
 *     generations (measured before: job response 1268 -> 5485 B from gen 0 to gen 20);
 *   - the data directory is chosen OUTSIDE the served tree when the host allows it, with a deny guard
 *     inside as a safety net: an anonymous GET of /api/data/state.json returned the whole run
 *     (measured on the live site: 525.817 B).
 */
declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';

use Lab3d\FileStore;
use Lab3d\Coordinator;

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function out(array $payload, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function request_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') { return []; }
    if (strlen($raw) > 262144) { out(['ok' => false, 'error' => 'body-too-large'], 413); }
    $j = json_decode($raw, true);
    return is_array($j) ? $j : [];
}

function bearer(): ?string
{
    $auth = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    return preg_match('/^Bearer\s+(.+)$/i', (string)$auth, $m) === 1 ? trim($m[1]) : null;
}

function contributor(): string
{
    $c = $_COOKIE['l3cid'] ?? null;
    if (is_string($c) && preg_match('/^[a-f0-9]{16}$/', $c) === 1) { return $c; }
    $id = bin2hex(random_bytes(8));
    setcookie('l3cid', $id, ['expires' => time() + 31536000, 'path' => '/', 'samesite' => 'Lax', 'httponly' => true]);
    return $id;
}

/** Can this directory hold the state (created if needed, and writable)? */
function usable_dir(string $dir): bool
{
    if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) { return false; }
    if (!is_writable($dir)) { return false; }
    $probe = rtrim($dir, '/\\') . DIRECTORY_SEPARATOR . '.write-probe';
    if (@file_put_contents($probe, 'ok') === false) { return false; }
    @unlink($probe);
    return true;
}

/** The data directory, preferring one that the web server does NOT serve (cycle 032, AC-3207).
 *  ONE level above the API directory is the site root; two levels up is outside it on shared hosting
 *  (upload path "htdocs" -> the account home). If the host forbids that, the API directory is used and
 *  FileStore writes a deny guard inside it. */
function data_dir(string $apiDir): string
{
    $outside = dirname($apiDir, 2) . DIRECTORY_SEPARATOR . '.lab3d-data';
    if (usable_dir($outside)) { return $outside; }
    return $apiDir . DIRECTORY_SEPARATOR . 'data';
}

try {
    $config = [];
    $cfgFile = __DIR__ . '/config.php';
    if (is_file($cfgFile)) { $config = (array)(require $cfgFile); }

    /* Env overrides are for LOCAL testing (php -S) only; shared hosting uses config.php. */
    $dataDir = getenv('LAB3D_DATA_DIR');
    if ($dataDir === false || $dataDir === '') { $dataDir = (string)($config['data_dir'] ?? ''); }
    if ($dataDir === '') { $dataDir = data_dir(__DIR__); }
    $runCfg = (array)($config['run'] ?? []);
    $envRun = getenv('LAB3D_RUN');
    if ($envRun !== false && $envRun !== '') {
        $decodedRun = json_decode($envRun, true);
        if (is_array($decodedRun)) { $runCfg = $decodedRun; }
    }

    $store = new FileStore($dataDir);
    $token = isset($config['token']) && $config['token'] !== '' ? (string)$config['token'] : null;
    $co = new Coordinator($store, $runCfg, $token);

    $op = (string)($_GET['op'] ?? 'state');

    if ($op === 'job' || $op === 'submit' || $op === 'work') {
        if (!$co->checkToken(bearer())) { out(['ok' => false, 'error' => 'unauthorized'], 401); }
    }
    if ($op === 'reset') {
        if (!$co->requiresToken() || !$co->checkToken(bearer())) { out(['ok' => false, 'error' => 'unauthorized'], 401); }
        $co->reset();
        out(['ok' => true, 'data' => $co->status(true)]);
    }

    switch ($op) {
        case 'health':
            out(['ok' => true, 'data' => ['version' => Coordinator::VERSION, 'php' => PHP_VERSION]]);
            // no break (out exits)
        case 'state':
            $full = (string)($_GET['full'] ?? '') === '1';
            $since = isset($_GET['since']) ? (int)$_GET['since'] : 0;
            $data = $co->status($full);
            if ($since > 0 && $since === ($data['rev'] ?? 0)) {
                out(['ok' => true, 'data' => ['same' => true, 'rev' => $data['rev'], 'servedAt' => $data['servedAt']]]);
            }
            out(['ok' => true, 'data' => $data]);
        case 'population':
            out(['ok' => true, 'data' => $co->population()]);
        case 'export':
            out(['ok' => true, 'data' => $co->export()]);
        case 'job':
            /* Protocol v3 gate (cycle 036): old clients without a version parameter get a 426
             * so they stop polling and show "aggiornare la pagina". The old submit still works
             * so a job already in flight is not lost. */
            $v = isset($_GET['v']) ? (int)$_GET['v'] : 0;
            if ($v < 3) { out(['ok' => false, 'error' => 'aggiornare-la-pagina'], 426); }
            $r = $co->nextJob(contributor());
            out(['ok' => true, 'job' => $r['job'], 'reason' => $r['reason'],
                'stopped' => $r['stopped'] ?? null, 'state' => $r['state']]);
            // no break
        case 'work':
            if (!$co->checkToken(bearer())) { out(['ok' => false, 'error' => 'unauthorized'], 401); }
            $b = request_body();
            $tab = isset($b['tab']) ? (string)$b['tab'] : '';
            if ($tab === '' || !preg_match('/^[a-f0-9]{12,32}$/', $tab)) {
                out(['ok' => false, 'error' => 'bad-tab'], 400);
            }
            $results = [];
            if (isset($b['results']) && is_array($b['results'])) { $results = $b['results']; }
            $release = [];
            if (isset($b['release']) && is_array($b['release'])) { $release = $b['release']; }
            $want = !empty($b['want']);
            $workers = max(1, min(16, (int)($b['workers'] ?? 4)));
            $r = $co->work(contributor(), $tab, $workers, $results, $release, $want);
            out($r);
            // no break
        case 'submit':
            $b = request_body();
            $jobId = isset($b['jobId']) ? (string)$b['jobId'] : '';
            /* Cycle 032 wire format: {jobId, perSeed}. The cycle-031 format {jobId, result:{...}} is still
             * accepted, so a page loaded before the deploy keeps working. Either way the Coordinator sees a
             * payload whose perSeedOf() can find the per-seed projection; nothing else is read. */
            $payload = null;
            if (isset($b['result']) && is_array($b['result'])) { $payload = $b['result']; }
            elseif (isset($b['perSeed']) && is_array($b['perSeed'])) { $payload = ['perSeed' => $b['perSeed']]; }
            if ($jobId === '' || $payload === null) { out(['ok' => false, 'error' => 'bad-request'], 400); }
            $r = $co->submit(contributor(), $jobId, $payload);
            if (!isset($r['accepted'])) { out(['ok' => false, 'error' => $r['error'] ?? 'error'], (int)($r['status'] ?? 400)); }
            out(['ok' => true, 'accepted' => (bool)$r['accepted'], 'reason' => $r['reason'] ?? null, 'state' => $r['state'] ?? null]);
            // no break
        default:
            out(['ok' => false, 'error' => 'unknown-op'], 404);
    }
} catch (\Throwable $e) {
    error_log('lab3d api: ' . $e->getMessage());
    out(['ok' => false, 'error' => 'server-error'], 500);
}
