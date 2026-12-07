# Cycle 014 - launches core-scan.mjs over a grid of EXCL_CORE x dt x kscale on copies of lab/.
# usage: powershell -File run-scan.ps1 -Ec 0,2,6 -Dt 240,360 -Ks 1 -Seeds 1,7,42,3,5 -Tag sel [-Max 6]
param([string]$Ec = '0', [string]$Dt = '240', [string]$Ks = '1', [string]$Seeds = '1,7,42,3,5', [string]$Tag = 'sel', [int]$Max = 6)
$repo = 'C:\projects\astr'; $tmp = 'C:\Users\U422756\AppData\Local\Temp\opencode\scan014'; $evid = "$repo\.swhouse\cycles\evidence-014"
New-Item -ItemType Directory $tmp -Force | Out-Null
$EcL = @($Ec.Split(',') | ForEach-Object { [int]$_ }); $DtL = @($Dt.Split(',') | ForEach-Object { [int]$_ }); $KsL = @($Ks.Split(',') | ForEach-Object { [double]$_ })
$jobs = @()
foreach ($e in $EcL) {
  $root = "$tmp\ec$e"
  if (-not (Test-Path "$root\lab")) { New-Item -ItemType Directory $root -Force | Out-Null; Copy-Item "$repo\lab" "$root\lab" -Recurse }
  $p = "$root\lab\src\sim\forces.js"; $c = [IO.File]::ReadAllText($p)
  $c = [regex]::Replace($c, 'var EXCL_CORE = [0-9.]+;', "var EXCL_CORE = $e;"); [IO.File]::WriteAllText($p, $c)
  foreach ($d in $DtL) { foreach ($k in $KsL) { $jobs += [pscustomobject]@{ ec = $e; dt = $d; ks = $k; root = $root } } }
}
$running = @()
foreach ($j in $jobs) {
  while (@($running | Where-Object { -not $_.HasExited }).Count -ge $Max) { Start-Sleep -Seconds 2 }
  $name = "$Tag-ec$($j.ec)-dt$($j.dt)-ks$($j.ks)"
  $running += Start-Process node -ArgumentList "$evid\core-scan.mjs", '--root', $j.root, '--dt', $j.dt, '--kscale', $j.ks, '--seeds', $Seeds, '--label', $name -RedirectStandardOutput "$evid\scan-$name.out.txt" -RedirectStandardError "$tmp\$name.err.txt" -WindowStyle Hidden -PassThru
}
$running | ForEach-Object { $_.WaitForExit() }
Write-Host "done: $($jobs.Count) configs"
