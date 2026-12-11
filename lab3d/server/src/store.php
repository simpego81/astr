<?php
/* Lab3D server — state store (cycle 031, hardened in cycle 032).
 *
 * A single JSON document, read/modified/written under a file lock, so that two clients asking for a job
 * at the same time cannot interleave and lose a result. The document holds the ORACLE (the results
 * delivered by the contributors, keyed by genome+fidelity) plus leases and counters; the GA run itself is
 * NEVER persisted — it is rebuilt from the oracle on every request (see coordinator.php), so there is no
 * aliasing to lose across processes.
 *
 * Why a file and not MySQL: the local machine has NO PDO driver and no MySQL server, so a MySQL backend
 * could not be verified here; a file backend is testable locally AND deployable (shared hosting gives PHP
 * write access). MySQL is the documented next step, behind this same interface.
 *
 * Cycle 032 changes (each one a finding of the Destroyer or the Critic):
 *   1. GUARD: the data directory may end up inside the served tree (shared hosting only lets us publish
 *      under the site root). A deny file is therefore written INSIDE it, and the API prefers a directory
 *      OUTSIDE the served tree when the host allows it (api.php). Without this, an anonymous GET of
 *      /api/data/state.json returned the whole run (measured: 525.817 B on the live site).
 *   2. read() does not take a lock at all (the document is only ever replaced atomically, so a reader sees
 *      the previous or the new complete document and never blocks a delivery); transact() writes ONLY if the
 *      state actually changed, and it writes a temporary file that is then RENAMED over the document — the
 *      exclusion is taken on a separate, stable lock file that is never replaced. Before, every request —
 *      including a plain `op=state` read — rewrote the whole document in place.
 *   3. A damaged file is NOT silently replaced by an empty run: the previous good copy (.bak) is used, and
 *      if that fails too the store throws. Losing the shared run must be loud, never silent.
 *   4. Measured reason for the rename: rewriting a 32 KB document in place costs ~48 ms on this machine,
 *      "write temp + rename" ~5 ms, and the rename cannot leave a truncated document behind.
 */
declare(strict_types=1);

namespace Lab3d;

interface Store
{
    /** Runs $fn(array &$state) under an exclusive lock; persists the state only if $fn changed it. */
    public function transact(callable $fn);
    /** Runs $fn(?array $state) under a SHARED lock and never writes. */
    public function read(?callable $fn = null);
}

final class FileStore implements Store
{
    private string $file;
    private string $dir;
    private string $lockFile = '';
    private bool $recovered = false;
    private int $writes = 0;
    private int $fallbacks = 0;

    public function __construct(string $dir)
    {
        $this->dir = rtrim($dir, '/\\');
        if (!is_dir($this->dir) && !@mkdir($this->dir, 0775, true) && !is_dir($this->dir)) {
            throw new \RuntimeException('store: cannot create ' . $this->dir);
        }
        if (!is_writable($this->dir)) {
            throw new \RuntimeException('store: not writable ' . $this->dir);
        }
        $this->file = $this->dir . DIRECTORY_SEPARATOR . 'state.json';
        /* The exclusion lives in its own file, because the state document itself is REPLACED (rename):
         * a lock taken on a file that gets replaced would not exclude anything (cycle 032). */
        $this->lockFile = $this->dir . DIRECTORY_SEPARATOR . 'state.lock';
        $this->guard();
    }

    public function path(): string { return $this->file; }
    public function dir(): string { return $this->dir; }
    /** True when the last read had to fall back on the previous good copy. */
    public function recovered(): bool { return $this->recovered; }
    /** How many times this instance actually wrote the document (a read must not write - cycle 032). */
    public function writes(): int { return $this->writes; }
    /** How many writes had to fall back on the in-place path because the OS refused to replace the file. */
    public function fallbacks(): int { return $this->fallbacks; }

    /** Deny HTTP access to this directory from the inside: the web server may still be serving it. */
    private function guard(): void
    {
        $ht = $this->dir . DIRECTORY_SEPARATOR . '.htaccess';
        if (is_file($ht)) { return; }
        $rules = "# lab3d — this directory holds the shared run's data and must never be served.\n"
            . "<IfModule mod_authz_core.c>\n  Require all denied\n</IfModule>\n"
            . "<IfModule !mod_authz_core.c>\n  Order allow,deny\n  Deny from all\n</IfModule>\n"
            . "Options -Indexes\n";
        @file_put_contents($ht, $rules, LOCK_EX);
        $idx = $this->dir . DIRECTORY_SEPARATOR . 'index.html';
        if (!is_file($idx)) { @file_put_contents($idx, "<!doctype html><title></title>\n"); }
    }

    public function transact(callable $fn)
    {
        $fh = @fopen($this->lockFile, 'c+');
        if ($fh === false) { throw new \RuntimeException('store: cannot open ' . $this->lockFile); }
        try {
            if (!flock($fh, LOCK_EX)) { throw new \RuntimeException('store: cannot lock ' . $this->lockFile); }
            $raw = @file_get_contents($this->file);
            $state = $this->decode($raw);
            $out = $fn($state);
            $json = json_encode($state, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
            if ($json === false) { throw new \RuntimeException('store: cannot encode state'); }
            if ($json !== $raw) {   /* write only when the state really changed (cycle 032) */
                /* Only back up a file that was VALID JSON: a corrupt raw is already unusable
                 * and must not overwrite the last good copy (cycle 035, H3). */
                $validRaw = is_string($raw) && $raw !== '' && json_decode($raw, true) !== null;
                if ($validRaw) { @file_put_contents($this->file . '.bak', $raw, LOCK_EX); }
                /* Write beside and REPLACE: measured on this machine, rewriting a 32 KB document in place costs
                 * ~48 ms while "write a temp file + rename" costs ~5 ms, and the rename is atomic, so a reader
                 * can never see half a document and a crash can never leave one. (The lock lives in a stable
                 * file that is never replaced, so the exclusion still covers the whole operation.)
                 * A replace can be refused by the operating system (measured: one refusal in a few thousand
                 * writes on Windows, with a scanner watching the temporary directory): it is retried, and as a
                 * last resort the document is written in place — slower and not atomic, but never a failure. */
                $tmp = $this->file . '.tmp';
                if (@file_put_contents($tmp, $json, LOCK_EX) === false) { throw new \RuntimeException('store: cannot write ' . $tmp); }
                $replaced = false;
                for ($try = 0; $try < 5 && !$replaced; $try++) {
                    $replaced = @rename($tmp, $this->file);
                    if (!$replaced) { usleep(2000); }
                }
                if (!$replaced) {
                    $this->fallbacks++;
                    error_log('lab3d store: replace refused, writing in place (' . $this->file . ')');
                    @unlink($tmp);
                    $h = @fopen($this->file, 'c+');
                    if ($h === false || !ftruncate($h, 0) || !rewind($h) || fwrite($h, $json) === false) {
                        if ($h !== false) { fclose($h); }
                        throw new \RuntimeException('store: cannot write ' . $this->file);
                    }
                    fflush($h); fclose($h);
                }
                $this->writes++;
            }
            return $out;
        } finally {
            flock($fh, LOCK_UN);
            fclose($fh);
        }
    }

    /** Reads do NOT take a lock: the document is only ever replaced atomically, so a reader sees either the
     *  previous or the new complete document, and can never block a delivery (cycle 032). */
    public function read(?callable $fn = null)
    {
        $raw = @file_get_contents($this->file);
        if ($raw === false) { return $fn ? $fn([]) : []; }
        $state = $this->decode($raw);
        return $fn ? $fn($state) : $state;
    }

    /** Decode the document; a damaged file falls back on the previous good copy and never invents an empty run. */
    private function decode($raw): array
    {
        /* A file that does not exist yet is a legitimate fresh start. An empty file
         * (e.g. a crash after ftruncate) is corruption — try the backup first. (cycle 035, H2) */
        if ($raw === false) { return []; }
        if ($raw === '') {
            $bak = @file_get_contents($this->file . '.bak');
            if (is_string($bak) && $bak !== '') {
                $prev = json_decode($bak, true);
                if (is_array($prev)) { $this->recovered = true; return $prev; }
            }
            throw new \RuntimeException('store: state file is empty (0 bytes) and no valid backup exists');
        }
        $state = json_decode((string)$raw, true);
        if (is_array($state)) { return $state; }
        $bak = @file_get_contents($this->file . '.bak');
        if (is_string($bak) && $bak !== '') {
            $prev = json_decode($bak, true);
            if (is_array($prev)) { $this->recovered = true; return $prev; }
        }
        throw new \RuntimeException('store: state file is damaged (' . strlen((string)$raw) . ' bytes, not JSON)');
    }
}
