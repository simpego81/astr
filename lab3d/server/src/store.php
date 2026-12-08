<?php
/* Lab3D server — state store (cycle 031).
 *
 * A single JSON document, read/modified/written under an EXCLUSIVE file lock, so that two clients
 * asking for a job at the same time cannot interleave and lose a result. The document holds the
 * ORACLE (the results delivered by the contributors, keyed by genome+fidelity) plus leases and
 * counters; the GA run itself is NEVER persisted — it is rebuilt from the oracle on every request
 * (see coordinator.php), so there is no aliasing to lose across processes.
 *
 * Why a file and not MySQL: the local machine has NO PDO driver and no MySQL server, so a MySQL
 * backend could not be verified here; a file backend is testable locally AND deployable (shared
 * hosting gives PHP write access). MySQL is the documented next step, behind this same interface
 * (docs/lab3d/architettura-server.md, tappa 1). Data never enters the repository (deploy excludes it).
 */
declare(strict_types=1);

namespace Lab3d;

interface Store
{
    /** Runs $fn(array &$state) under an exclusive lock; mutation is persisted on return; returns $fn's value. */
    public function transact(callable $fn);
    public function read(): array;
}

final class FileStore implements Store
{
    private string $file;

    public function __construct(string $dir)
    {
        if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
            throw new \RuntimeException('store: cannot create ' . $dir);
        }
        if (!is_writable($dir)) {
            throw new \RuntimeException('store: not writable ' . $dir);
        }
        $this->file = rtrim($dir, '/\\') . DIRECTORY_SEPARATOR . 'state.json';
    }

    public function path(): string { return $this->file; }

    public function transact(callable $fn)
    {
        $fh = @fopen($this->file, 'c+');
        if ($fh === false) { throw new \RuntimeException('store: cannot open ' . $this->file); }
        try {
            if (!flock($fh, LOCK_EX)) { throw new \RuntimeException('store: cannot lock ' . $this->file); }
            $raw = stream_get_contents($fh);
            $state = ($raw !== false && $raw !== '') ? json_decode($raw, true) : null;
            if (!is_array($state)) { $state = []; }
            $out = $fn($state);
            $json = json_encode($state, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
            if ($json === false) { throw new \RuntimeException('store: cannot encode state'); }
            if (!ftruncate($fh, 0) || !rewind($fh) || fwrite($fh, $json) === false) {
                throw new \RuntimeException('store: cannot write state');
            }
            fflush($fh);
            return $out;
        } finally {
            flock($fh, LOCK_UN);
            fclose($fh);
        }
    }

    public function read(): array
    {
        return $this->transact(static function (array &$s) { return $s; });
    }
}
