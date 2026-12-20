; Programma di installazione di Split Time (Inno Setup 6). Non serve essere amministratori.
#ifndef Versione
  #define Versione "0.0.0"
#endif
#define Nome "Split Time"

[Setup]
AppId=SplitTime
AppName={#Nome}
AppVersion={#Versione}
AppVerName={#Nome} {#Versione}
AppPublisher={#Nome}
VersionInfoVersion={#Versione}
DefaultDirName={localappdata}\Programs\{#Nome}
DisableDirPage=yes
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
MinVersion=10.0
OutputDir=..\uscita
OutputBaseFilename=Installa Split Time
SetupIconFile=logo.ico
UninstallDisplayIcon={app}\logo.ico
UninstallDisplayName={#Nome}
WizardStyle=modern
Compression=lzma2
SolidCompression=yes
CloseApplications=no

[Languages]
Name: "it"; MessagesFile: "compiler:Languages\Italian.isl"

[Tasks]
Name: "desktop"; Description: "Metti l'icona sul Desktop"
Name: "rete"; Description: "Permetti a tablet e telefono di collegarsi (Windows chiederà una conferma)"; Check: MancaRegola

[InstallDelete]
Type: filesandordirs; Name: "{app}\_internal"
Type: filesandordirs; Name: "{app}\app"

[Files]
Source: "..\programma\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\{#Nome}"; Filename: "{app}\{#Nome}.exe"; Parameters: """{app}\avvio.py"""; WorkingDir: "{app}"; IconFilename: "{app}\logo.ico"; Comment: "Timer per le adunanze"
Name: "{autodesktop}\{#Nome}"; Filename: "{app}\{#Nome}.exe"; Parameters: """{app}\avvio.py"""; WorkingDir: "{app}"; IconFilename: "{app}\logo.ico"; Comment: "Timer per le adunanze"; Tasks: desktop

[Registry]
; voce lasciata dalla versione 1.0
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Uninstall\SplitTime"; Flags: deletekey dontcreatekey

[Run]
Filename: "{sys}\netsh.exe"; Parameters: "advfirewall firewall add rule name=""{#Nome}"" dir=in action=allow protocol=TCP localport=8080 remoteip=localsubnet profile=any program=""{app}\{#Nome}.exe"""; Verb: runas; Flags: shellexec waituntilterminated runhidden; Tasks: rete; StatusMsg: "Permetto a tablet e telefono di collegarsi..."
Filename: "{app}\{#Nome}.exe"; Parameters: """{app}\avvio.py"""; WorkingDir: "{app}"; Description: "Apri Split Time"; Flags: postinstall nowait skipifsilent

[UninstallRun]
Filename: "{sys}\taskkill.exe"; Parameters: "/F /T /IM ""{#Nome}.exe"""; Flags: runhidden; RunOnceId: "chiudi"

[UninstallDelete]
Type: filesandordirs; Name: "{app}\app"
Type: filesandordirs; Name: "{localappdata}\{#Nome}"

[Code]
function Esegui(Programma, Parametri: String): Integer;
var R: Integer;
begin
  if Exec(ExpandConstant('{sys}\') + Programma, Parametri, '', SW_HIDE, ewWaitUntilTerminated, R) then Result := R else Result := -1;
end;

function MancaRegola: Boolean;
begin
  Result := Esegui('netsh.exe', 'advfirewall firewall show rule name="Split Time"') <> 0;
end;

function Aperto: Boolean;
begin
  Result := Esegui('cmd.exe', '/c tasklist /FI "IMAGENAME eq Split Time.exe" /NH | find /I "Split Time.exe"') = 0;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  Result := '';
  if Aperto then begin
    if SuppressibleMsgBox('Split Time è aperto e va chiuso. Se c''è un''adunanza in corso, il timer si ferma.' + #13#10#13#10 + 'Lo chiudo?', mbConfirmation, MB_YESNO, IDYES) = IDYES then begin
      Esegui('taskkill.exe', '/F /T /IM "Split Time.exe"');
      Sleep(1500);
    end else
      Result := 'Chiudi Split Time e poi riprova.';
  end;
end;

procedure CurUninstallStepChanged(Passo: TUninstallStep);
var R: Integer;
begin
  if (Passo = usPostUninstall) and not UninstallSilent and not MancaRegola then
    ShellExec('runas', ExpandConstant('{sys}\netsh.exe'), 'advfirewall firewall delete rule name="Split Time"', '', SW_HIDE, ewWaitUntilTerminated, R);
end;
