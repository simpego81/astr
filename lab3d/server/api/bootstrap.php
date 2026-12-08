<?php
/* Lab3D server — API bootstrap. Requires the pure GA core (cycle 028) and the cycle-031 store/coordinator.
 * No framework, no dependency: it runs on plain PHP >= 8.1 (shared hosting included). */
declare(strict_types=1);

require_once __DIR__ . '/../src/rng.php';
require_once __DIR__ . '/../src/genome.php';
require_once __DIR__ . '/../src/fitness.php';
require_once __DIR__ . '/../src/ga.php';
require_once __DIR__ . '/../src/store.php';
require_once __DIR__ . '/../src/coordinator.php';
