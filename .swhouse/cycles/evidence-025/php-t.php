<?php
$vals = [0.49999999999999994, 2.4999999999999996, 11.499999999999998, 0.5, 1.5, 2.5, -0.5, 11.5];
foreach ($vals as $v) { printf("%-24s PHP round()=%s  floor(v+0.5)=%s\n", var_export($v, true), var_export(round($v), true), var_export(floor($v + 0.5), true)); }
echo "PHP_VERSION=", PHP_VERSION, " PHP_INT_SIZE=", PHP_INT_SIZE, "\n";
echo "unpack/pack double roundtrip: ", bin2hex(pack('E', 0.1)), "\n";
echo "json_encode(1.0)=", json_encode(1.0), " json_encode(0.1+0.2)=", json_encode(0.1+0.2), " serialize_precision=", ini_get('serialize_precision'), "\n";
echo "intdiv/imul emu: ", ((0x7feb352d * 0x9e3779b1) & 0xFFFFFFFF), "\n";
