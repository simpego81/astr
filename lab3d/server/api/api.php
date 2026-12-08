<?php
/* Lab3D server — public endpoint (cycle 031).
 *
 *   GET  api.php?op=health                 liveness + versions
 *   GET  api.php?op=state                  progress of the shared run (dashboard)
 *   GET  api.php?op=job                    lease the next needed simulation
 *   POST api.php?op=submit  {jobId,result} deliver a result (validated before it enters the run)
 *   GET  api.php?op=export                 the reproducible registro (config + oracle)
 *   POST api.php?op=reset                  start a fresh run (requires the token when configured)
 *
 * Same origin as lab3d.html, so no CORS is needed. Every answer is JSON {ok,...}.
 * A random per-browser id (cookie, no personal data) groups the contributions; a result is attributed
 * to the run, never to a named person.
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

try {
    $config = [];
    $cfgFile = __DIR__ . '/config.php';
    if (is_file($cfgFile)) { $config = (array)(require $cfgFile); }

    /* Env overrides are for LOCAL testing (php -S) only; shared hosting uses config.php. */
    $dataDir = getenv('LAB3D_DATA_DIR');
    if ($dataDir === false || $dataDir === '') { $dataDir = (string)($config['data_dir'] ?? __DIR__ . '/data'); }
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

    if ($op === 'job' || $op === 'submit') {
        if (!$co->checkToken(bearer())) { out(['ok' => false, 'error' => 'unauthorized'], 401); }
    }
    if ($op === 'reset') {
        if (!$co->requiresToken() || !$co->checkToken(bearer())) { out(['ok' => false, 'error' => 'unauthorized'], 401); }
        $co->reset();
        out(['ok' => true, 'data' => $co->status()]);
    }

    switch ($op) {
        case 'health':
            out(['ok' => true, 'data' => ['version' => Coordinator::VERSION, 'php' => PHP_VERSION]]);
            // no break (out exits)
        case 'state':
            out(['ok' => true, 'data' => $co->status()]);
        case 'export':
            out(['ok' => true, 'data' => $co->export()]);
        case 'job':
            $r = $co->nextJob(contributor());
            out(['ok' => true, 'job' => $r['job'], 'reason' => $r['reason'],
                'stopped' => $r['stopped'] ?? null, 'state' => $r['state']]);
            // no break
        case 'submit':
            $b = request_body();
            $jobId = isset($b['jobId']) ? (string)$b['jobId'] : '';
            $result = isset($b['result']) && is_array($b['result']) ? $b['result'] : null;
            if ($jobId === '' || $result === null) { out(['ok' => false, 'error' => 'bad-request'], 400); }
            $r = $co->submit(contributor(), $jobId, $result);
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
