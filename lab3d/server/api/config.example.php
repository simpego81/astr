<?php
/* Lab3D server — example configuration. Copy this file to `config.php` ON THE HOST (and never commit it):
 *
 *   cp lab3d/server/api/config.example.php  <site>/api/config.php
 *
 * Without config.php the server runs with the defaults below: a public pool with the standard GA run.
 * The data directory is created automatically and is NOT part of the deploy (the deploy never touches it).
 */
return [
    /* Where the shared run lives. Must be writable by PHP; keep it OUT of the deployed files. */
    'data_dir' => __DIR__ . '/data',

    /* Optional gate. Leave null for a public pool; set a secret to require `Authorization: Bearer <token>`
     * on op=job, op=submit and op=reset. The token is a shared secret, not per-contributor. */
    'token' => null,

    /* Optional GA overrides (see lab3d/server/src/ga.php DEFAULTS). Empty = the standard run. */
    'run' => [
        // 'popSize' => 16,
        // 'budget' => 20000,
        // 'fidelity' => ['n' => 120, 't' => 20, 'seeds' => [11], 'minCycle' => 1],
        // 'validation' => ['n' => 200, 't' => 40, 'seeds' => [11, 22], 'minCycle' => 1],
    ],
];
