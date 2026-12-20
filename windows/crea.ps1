# Crea «Installa Split Time.exe»: Python originale (firmato da python.org) piu' i file di Split Time.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$python = '3.12.10'
$version = (Select-String -Path "$root\app\versione.py" -Pattern '"(.+)"').Matches[0].Groups[1].Value
Remove-Item "$root\programma", "$root\uscita" -Recurse -Force -ErrorAction SilentlyContinue
New-Item "$root\programma" -ItemType Directory | Out-Null

$zip = "$env:TEMP\python-embed.zip"
Invoke-WebRequest "https://www.python.org/ftp/python/$python/python-$python-embed-amd64.zip" -OutFile $zip
Expand-Archive $zip "$root\programma"
$signature = Get-AuthenticodeSignature "$root\programma\pythonw.exe"
if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'Python Software Foundation') { throw 'Python non ha la firma attesa' }
Rename-Item "$root\programma\pythonw.exe" 'Split Time.exe'
Remove-Item "$root\programma\python.exe"
Copy-Item "$root\avvio.py", "$root\windows\logo.ico" "$root\programma"
Copy-Item "$root\app" "$root\programma\app" -Recurse
Get-ChildItem "$root\programma" -Recurse -Directory -Filter '__pycache__' | Remove-Item -Recurse -Force

$iscc = "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe"
if (-not (Test-Path $iscc)) { choco install innosetup -y --no-progress; if (-not (Test-Path $iscc)) { throw 'Inno Setup non trovato' } }
& $iscc /Qp "/DVersione=$version" "$root\windows\installa.iss"
if ($LASTEXITCODE) { throw 'La creazione del programma di installazione non e'' riuscita' }
Write-Host "Creato Split Time $version"
