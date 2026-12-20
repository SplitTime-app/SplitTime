# Prova vera su Windows: installa, apre piu' volte come fosse la prima, controlla le pagine, disinstalla.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$app = "$env:LOCALAPPDATA\Programs\Split Time"
$data = "$env:LOCALAPPDATA\Split Time"
$setup = "$root\uscita\Installa Split Time.exe"

function Chiudi {
  $ErrorActionPreference = 'Continue'
  taskkill /F /T /IM 'Split Time.exe' 2>&1 | Out-Null
  taskkill /F /T /IM msedge.exe 2>&1 | Out-Null
  $global:LASTEXITCODE = 0
  Start-Sleep 3
}
function Installa {
  $p = Start-Process $setup '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART /TASKS="desktop"' -Wait -PassThru
  if ($p.ExitCode) { throw "Installazione non riuscita: $($p.ExitCode)" }
}

Installa
if (-not (Test-Path "$([Environment]::GetFolderPath('Desktop'))\Split Time.lnk")) { throw 'Manca l''icona sul Desktop' }
foreach ($n in 1..5) {
  Remove-Item $data -Recurse -Force -ErrorAction SilentlyContinue
  $start = Get-Date
  Start-Process "$([Environment]::GetFolderPath('Desktop'))\Split Time.lnk"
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
    Start-Process "$([Environment]::GetFolderPath('Desktop'))\Split Time.lnk"      # doppio clic di troppo
    Start-Sleep 8
    if (-not (Select-String -Path "$data\avvio.txt" -Pattern 'era gi' -Quiet)) { throw 'Il secondo doppio clic non e'' stato riconosciuto' }
  }
  if ($n -lt 5) { Chiudi }
}
Installa      # sopra, con il programma aperto
if (Get-Process 'Split Time' -ErrorAction SilentlyContinue) { throw 'La reinstallazione non ha chiuso il programma' }
Start-Process "$app\unins000.exe" '/VERYSILENT /SUPPRESSMSGBOXES /NORESTART' -Wait
Start-Sleep 5
Chiudi
if (Test-Path "$app\Split Time.exe") { throw 'La disinstallazione non ha tolto il programma' }
Write-Host 'Tutto a posto.'
