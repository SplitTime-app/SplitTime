# Fotografa le schermate dell'installazione, per vederle senza un PC Windows.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
New-Item "$root\foto" -ItemType Directory -Force | Out-Null
$script:n = 0
function Foto {
  $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $i = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  [System.Drawing.Graphics]::FromImage($i).CopyFromScreen(0, 0, 0, 0, $i.Size)
  $script:n++
  $i.Save("$root\foto\$($script:n).png")
}
$shell = New-Object -ComObject WScript.Shell
$shell.SendKeys('^{ESC}'); Start-Sleep 1; $shell.SendKeys('{ESC}')
$shell = New-Object -ComObject Shell.Application; $shell.MinimizeAll()
Start-Process "$root\uscita\Installa Split Time.exe"
Start-Sleep 6
Foto
foreach ($x in 1, 2) { [System.Windows.Forms.SendKeys]::SendWait('{ENTER}'); Start-Sleep 2; Foto }
# senza la conferma del firewall, che qui nessuno può premere
[System.Windows.Forms.SendKeys]::SendWait('{ENTER}'); Start-Sleep -Milliseconds 500; Foto
Start-Sleep 15; Foto
[System.Windows.Forms.SendKeys]::SendWait('{ENTER}'); Start-Sleep 12; Foto
