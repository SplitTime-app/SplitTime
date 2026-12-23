# Prova vera su Windows: installa, apre piu' volte come fosse la prima, controlla le pagine, disinstalla.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$app = "$env:ProgramFiles\SplitTime"
$prima = "$env:ProgramFiles\Split Time"      # 1.1.2, col nome staccato
$vecchia = "$env:LOCALAPPDATA\Programs\Split Time"      # dove stava fino alla 1.1.1
$icona = "$([Environment]::GetFolderPath('CommonDesktopDirectory'))\SplitTime.lnk"
$iconaPrima = "$([Environment]::GetFolderPath('CommonDesktopDirectory'))\Split Time.lnk"
$data = "$env:LOCALAPPDATA\SplitTime"
$dataPrima = "$env:LOCALAPPDATA\Split Time"
$setup = "$root\uscita\Installa SplitTime.exe"

function Chiudi {
  $ErrorActionPreference = 'Continue'
  taskkill /F /T /IM 'SplitTime.exe' 2>&1 | Out-Null
  taskkill /F /T /IM msedge.exe 2>&1 | Out-Null
  $global:LASTEXITCODE = 0
  Start-Sleep 3
}
function Installa {
  $p = Start-Process $setup '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /TASKS="desktop,rete"' -Wait -PassThru
  if ($p.ExitCode) { throw "Installazione non riuscita: $($p.ExitCode)" }
}

function Finestre {
  $out = "$env:TEMP\finestre.json"
  Remove-Item $out -ErrorAction SilentlyContinue
  Start-Process "$app\SplitTime.exe" "`"$root\windows\finestre.py`" `"$app\app`" `"$out`"" -Wait
  return @(Get-Content $out -Raw | ConvertFrom-Json)
}
function UnaFinestra($quando) {
  Start-Sleep 4
  $f = Finestre
  if ($f.Count -ne 1) { throw "${quando}: finestre aperte $($f.Count), ne serve una" }
  if ($f[0].gruppo -ne 'MSEdge.localhost_/.finestra.Default') { throw "${quando}: la finestra ha il gruppo '$($f[0].gruppo)', l'icona no" }
  Write-Host "${quando}: una finestra, nel gruppo dell'icona"
}
function Aspetta($file, $testo, $secondi) {
  foreach ($i in 1..($secondi * 2)) {
    if ((Test-Path $file) -and (Select-String -Path $file -Pattern $testo -Quiet)) { return $true }
    Start-Sleep -Milliseconds 500
  }
  return $false
}

# Una copia vecchia, di un solo account: deve sparire, ma le impostazioni restano.
$mia = "$([Environment]::GetFolderPath('Desktop'))\Split Time.lnk"
$voce = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\SplitTime_is1'
# E una 1.1.2, col nome staccato: le impostazioni passano al nome nuovo.
New-Item $vecchia, $dataPrima, $prima -ItemType Directory -Force | Out-Null
'x' | Set-Content "$vecchia\Split Time.exe"; 'x' | Set-Content $mia; 'x' | Set-Content "$dataPrima\resta.txt"
'x' | Set-Content "$prima\Split Time.exe"; 'x' | Set-Content $iconaPrima
New-NetFirewallRule -DisplayName 'Split Time' -Direction Inbound -Action Allow -Program "$prima\Split Time.exe" | Out-Null
New-Item $voce -Force | Out-Null
Installa
if (Get-NetFirewallRule -DisplayName 'Split Time' -ErrorAction SilentlyContinue) { throw 'E'' rimasta la regola di rete col nome vecchio' }
foreach ($x in $vecchia, $mia, $voce, $prima, $iconaPrima, $dataPrima) { if (Test-Path $x) { throw "La copia vecchia e' rimasta: $x" } }
if (-not (Test-Path "$data\resta.txt")) { throw 'Le impostazioni sono andate perse' }
if (-not (Test-Path $icona)) { throw 'Manca l''icona sul Desktop di tutti' }
if (-not (Test-Path "$([Environment]::GetFolderPath('CommonPrograms'))\SplitTime.lnk")) { throw 'Manca nel menu Start di tutti' }
# Il nome di gruppo dell'icona deve partire da quello di Edge
$edge = Get-StartApps | Where-Object Name -eq 'Microsoft Edge' | Select-Object -First 1
$cartella = (New-Object -ComObject Shell.Application).Namespace([Environment]::GetFolderPath('CommonPrograms'))
$mio = $cartella.ParseName('SplitTime.lnk').ExtendedProperty('System.AppUserModel.ID')
Write-Host "Gruppi: Edge $($edge.AppID), SplitTime $mio"
if ($edge -and $edge.AppID -ne 'MSEdge') { throw "Edge usa un altro nome di gruppo: $($edge.AppID)" }
if ($mio -ne 'MSEdge.localhost_/.finestra.Default') { throw "L'icona di SplitTime ha un altro nome di gruppo: $mio" }
$regola = Get-NetFirewallRule -DisplayName 'SplitTime' | Get-NetFirewallApplicationFilter
if (@($regola).Count -ne 1 -or $regola.Program -ne "$app\SplitTime.exe") { throw "Regola di rete sbagliata: $($regola.Program)" }

# Un secondo account, senza essere amministratore.
$parola = ConvertTo-SecureString "Aa1!$([guid]::NewGuid())" -AsPlainText -Force
New-LocalUser 'sala' -Password $parola | Out-Null
Add-LocalGroupMember -SID 'S-1-5-32-545' -Member 'sala' -ErrorAction SilentlyContinue
$chi = New-Object System.Management.Automation.PSCredential 'sala', $parola
Start-Process "$app\SplitTime.exe" "`"$app\avvio.py`"" -WorkingDirectory $app -Credential $chi -LoadUserProfile -UseNewEnvironment
$suo = 'C:\Users\sala\AppData\Local\SplitTime'
$ok = Aspetta "$suo\avvio.txt" 'finestra aperta' 90
if (Test-Path "$suo\avvio.txt") { Get-Content "$suo\avvio.txt" }
if (-not $ok) { throw 'Nel secondo account il programma non si apre' }
Write-Host 'Secondo account: si apre'
Start-Process $icona      # e intanto lo apre anche il primo
if (-not (Aspetta "$data\avvio.txt" 'aperto in un altro account' 30)) { throw 'Non avvisa che e'' aperto in un altro account' }
Write-Host 'Due account insieme: avvisa'
Chiudi

foreach ($n in 1..5) {
  Remove-Item $data -Recurse -Force -ErrorAction SilentlyContinue
  $start = Get-Date
  Start-Process $icona
  $ok = $false
  foreach ($i in 1..180) {
    if ((Test-Path "$data\avvio.txt") -and (Select-String -Path "$data\avvio.txt" -Pattern 'finestra aperta' -Quiet)) { $ok = $true; break }
    Start-Sleep -Milliseconds 500
  }
  if (Test-Path "$data\avvio.txt") { Get-Content "$data\avvio.txt" }
  if (-not $ok) { throw "Primo avvio numero ${n}: la finestra non si e' collegata" }
  Write-Host "Primo avvio ${n}: $([int]((Get-Date) - $start).TotalSeconds) secondi"
  if ($n -eq 1) {
    foreach ($page in '', 'timer', 'tel', 'console.js', 'theme.css', 'logo.svg', 'api/schermi', 'api/versione') {
      $r = Invoke-WebRequest "http://localhost:8080/$page" -UseBasicParsing -TimeoutSec 15
      if ($r.StatusCode -ne 200 -or $r.RawContentLength -lt 20) { throw "Pagina non valida: /$page" }
    }
    Write-Host (Invoke-WebRequest 'http://localhost:8080/api/schermi' -UseBasicParsing).Content
    Write-Host (Invoke-WebRequest 'http://localhost:8080/api/versione' -UseBasicParsing).Content
    UnaFinestra 'Primo avvio'
    # Sistema lo schermo: Zoom e JW Library qui non ci sono, SplitTime va in basso a destra
    $r = Invoke-RestMethod 'http://localhost:8080/api/sistema' -Method Post -Body '{"forma":"grande","posti":["jw","zoom","splittime"],"apri":false}' -ContentType 'application/json'
    Write-Host "Sistema lo schermo: $($r | ConvertTo-Json -Compress)"
    if ($r.splittime -ne 'ok' -or $r.zoom -ne 'chiuso' -or $r.jw -ne 'chiuso') { throw 'Sistema lo schermo: risposta sbagliata' }
    $f = (Finestre)[0]
    $w = $f.schermo; $v = $f.vista
    $x = $w[0] + ($w[2] - $w[0]) / 2; $y = $w[1] + ($w[3] - $w[1]) / 2
    if ([math]::Abs($v[0] - $x) -gt 12 -or [math]::Abs($v[1] - $y) -gt 12 -or [math]::Abs($v[2] - $w[2]) -gt 12 -or [math]::Abs($v[3] - $w[3]) -gt 12) { throw "Sistema lo schermo: SplitTime e' in $($v -join ','), schermo $($w -join ',')" }
    $p = Invoke-RestMethod 'http://localhost:8080/api/sistema' -Method Post -Body '{"elenco":true}' -ContentType 'application/json'
    Write-Host "Programmi aperti: $(($p.programmi | ForEach-Object { $_.file }) -join ', ')"
    $r = Invoke-RestMethod 'http://localhost:8080/api/sistema' -Method Post -Body '{"layout":"colonne","apri":true}' -ContentType 'application/json' -TimeoutSec 60
    Write-Host "Sistema lo schermo, aprendo: $($r | ConvertTo-Json -Compress)"
    if ($r.splittime -ne 'ok' -or $r.zoom -ne 'manca' -or $r.jw -ne 'manca') { throw 'Sistema lo schermo: Zoom e JW Library dovrebbero mancare' }
    # Un altro programma qualsiasi in un posto: il Blocco note
    $np = Start-Process notepad -PassThru; Start-Sleep 3
    $r = Invoke-RestMethod 'http://localhost:8080/api/sistema' -Method Post -Body '{"forma":"due","posti":["exe:notepad.exe","splittime"],"apri":false}' -ContentType 'application/json'
    Write-Host "Sistema lo schermo, con il Blocco note: $($r | ConvertTo-Json -Compress)"
    if ($r.'exe:notepad.exe' -ne 'ok' -or $r.splittime -ne 'ok') { throw 'Sistema lo schermo: il Blocco note non e'' andato al suo posto' }
    Stop-Process -Id $np.Id -Force -ErrorAction SilentlyContinue
    Write-Host 'Sistema lo schermo: riuscito'
    Start-Process $icona      # doppio clic di troppo
    Start-Sleep 8
    if (-not (Select-String -Path "$data\avvio.txt" -Pattern 'era gi' -Quiet)) { throw 'Il secondo doppio clic non e'' stato riconosciuto' }
    UnaFinestra 'Doppio clic di troppo'
  }
  if ($n -lt 5) { Chiudi }
}
# «Aggiorna adesso»: riparte subito con la versione già scaricata, senza chiudere la finestra.
$nuova = "$data\aggiornamenti\9.9.9"
Copy-Item "$app\app" $nuova -Recurse
'VERSIONE = "9.9.9"' | Set-Content "$nuova\versione.py"; '9.9.9' | Set-Content "$nuova\pronto"
$r = Invoke-RestMethod 'http://localhost:8080/api/riavvia' -Method Post -Body '{}' -ContentType 'application/json'
if (-not $r.ok) { throw "Aggiorna adesso rifiutato: $($r | ConvertTo-Json -Compress)" }
$ok = $false
foreach ($i in 1..60) {
  Start-Sleep 1
  try { if ((Invoke-RestMethod 'http://localhost:8080/api/versione' -TimeoutSec 3).versione -eq '9.9.9') { $ok = $true; break } } catch {}
}
Get-Content "$data\avvio.txt" -Tail 4
if (-not $ok) { throw 'Aggiorna adesso: la versione nuova non e'' partita' }
Write-Host 'Aggiorna adesso: riuscito'
UnaFinestra 'Dopo Aggiorna adesso'

# Riaperto con la finestra ancora aperta e una versione nuova pronta: si aggiorna, senza una seconda finestra.
$nuova = "$data\aggiornamenti\9.9.10"
Copy-Item "$app\app" $nuova -Recurse
'VERSIONE = "9.9.10"' | Set-Content "$nuova\versione.py"; '9.9.10' | Set-Content "$nuova\pronto"
Start-Process $icona
$ok = $false
foreach ($i in 1..60) {
  Start-Sleep 1
  try { if ((Invoke-RestMethod 'http://localhost:8080/api/versione' -TimeoutSec 3).versione -eq '9.9.10') { $ok = $true; break } } catch {}
}
Get-Content "$data\avvio.txt" -Tail 5
if (-not $ok) { throw 'Riaprendo, la versione nuova non e'' partita' }
UnaFinestra 'Riaperto con un aggiornamento pronto'
Installa      # sopra, con il programma aperto
if (Get-Process 'SplitTime' -ErrorAction SilentlyContinue) { throw 'La reinstallazione non ha chiuso il programma' }
Start-Process "$app\unins000.exe" '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART' -Wait
Start-Sleep 5
Chiudi
if (Test-Path "$app\SplitTime.exe") { throw 'La disinstallazione non ha tolto il programma' }
if (Test-Path $icona) { throw 'E'' rimasta l''icona sul Desktop' }
foreach ($x in $data, $suo) { if (Test-Path $x) { throw "Sono rimaste le impostazioni: $x" } }
if (Get-NetFirewallRule -DisplayName 'SplitTime' -ErrorAction SilentlyContinue) { throw 'E'' rimasta la regola di rete' }
Write-Host 'Tutto a posto.'
