<?php
$o = json_decode('{"score":1e999,"x":-0.0}', true);
var_dump($o['score'], is_finite($o['score']));
var_dump($o['x']);
$r = json_encode(['s'=>$o['score']]); var_dump($r); echo json_last_error_msg(), "\n";
echo "float repr: ", json_encode(1.0e25), " | var_export: ", var_export(1.0e25, true), " | (string): ", (string)1.0e25, "\n";
echo "json -0.0: ", json_encode(-0.0), "\n";
echo "int-valued float: ", json_encode(3.0), " vs JS JSON.stringify(3)=3\n";
$big = json_decode(str_repeat('[', 600) . str_repeat(']', 600), true); echo "depth 600 decode: ", var_export($big, true), " ", json_last_error_msg(), "\n";
echo "ini max_execution_time cli=", ini_get('max_execution_time'), " memory_limit=", ini_get('memory_limit'), "\n";
