; Programma di installazione di SplitTime (Inno Setup 6). Vale per tutti gli account del computer, quindi serve l'amministratore.
; Impostazioni e aggiornamenti restano separati, nella cartella personale di ogni account.
#ifndef Versione
  #define Versione "0.0.0"
#endif
#define Nome "SplitTime"
; nome usato fino alla 1.1.2: le cose vecchie si tolgono
#define Vecchio "Split Time"
; nome di gruppo nella barra: lo stesso che Edge dà alla finestra di SplitTime
; (Chromium: prefisso del browser . host_percorso . cartella dei dati.profilo), così si apre sull'icona cliccata
#define Gruppo "MSEdge.localhost_/.finestra.Default"
; le finestre di Edge o Chrome aperte da SplitTime: dopo «Aggiorna adesso» non sono più figlie del programma
#define ChiudiFinestre "-NoProfile -Command Get-CimInstance Win32_Process | Where-Object CommandLine -like *Time\finestra* | Invoke-CimMethod -MethodName Terminate"

[Setup]
AppId=SplitTime
AppName={#Nome}
AppVersion={#Versione}
AppVerName={#Nome} {#Versione}
AppPublisher={#Nome}
VersionInfoVersion={#Versione}
DefaultDirName={autopf}\{#Nome}
DisableDirPage=yes
UsePreviousAppDir=no
DisableProgramGroupPage=yes
PrivilegesRequired=admin
UsedUserAreasWarning=no
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0
OutputDir=..\uscita
OutputBaseFilename=Installa SplitTime
SetupIconFile=logo.ico
UninstallDisplayIcon={app}\logo.ico
UninstallDisplayName={#Nome}
WizardStyle=modern
WizardSizePercent=110,105
DisableWelcomePage=no
DisableReadyPage=yes
ShowLanguageDialog=no
WizardImageFile=immagini\lato-100.bmp,immagini\lato-150.bmp,immagini\lato-200.bmp
WizardSmallImageFile=immagini\logo-100.bmp,immagini\logo-150.bmp,immagini\logo-200.bmp
Compression=lzma2
SolidCompression=yes
CloseApplications=no

[Languages]
; la lingua si sceglie da sola, quella di Windows (se non c'è, l'italiano)
Name: "it"; MessagesFile: "compiler:Languages\Italian.isl"
Name: "en"; MessagesFile: "compiler:Default.isl"

[LangOptions]
DialogFontName=Segoe UI
DialogFontSize=9
WelcomeFontName=Segoe UI
WelcomeFontSize=15

[Messages]
it.ClickNext=
it.SetupWindowTitle=Installazione di %1
it.WelcomeLabel1=Benvenuto in SplitTime
it.WelcomeLabel2=Tempi chiari, adunanze puntuali.%n%nSplitTime mostra a chi parla quanto tempo resta, su un tablet o su un secondo schermo.
it.WizardSelectTasks=Ultime scelte
it.SelectTasksDesc=Ti consigliamo di lasciarle tutte e due.
it.SelectTasksLabel2=Tablet e telefono si collegano solo dalla stessa rete di questo computer.
it.WizardInstalling=Installo SplitTime
it.InstallingLabel=Ancora un attimo.
it.FinishedHeadingLabel=SplitTime è pronto
it.FinishedLabel=Tutto pronto. Apri SplitTime, scegli l'adunanza e premi «Collega schermo» per il podio.%n%nAl resto pensa lui: anche agli aggiornamenti.
it.FinishedLabelNoIcons=Tutto pronto. Apri SplitTime, scegli l'adunanza e premi «Collega schermo» per il podio.%n%nAl resto pensa lui: anche agli aggiornamenti.
it.ClickFinish=
en.ClickNext=
en.SetupWindowTitle=%1 Setup
en.WelcomeLabel1=Welcome to SplitTime
en.WelcomeLabel2=Clear times, meetings on time.%n%nSplitTime shows the speaker how much time is left, on a tablet or a second screen.
en.WizardSelectTasks=Last choices
en.SelectTasksDesc=We recommend keeping both.
en.SelectTasksLabel2=Tablets and phones can only connect from the same network as this computer.
en.WizardInstalling=Installing SplitTime
en.InstallingLabel=Just a moment.
en.FinishedHeadingLabel=SplitTime is ready
en.FinishedLabel=All set. Open SplitTime, choose the meeting and press “Connect screen” for the podium.%n%nIt takes care of the rest, updates included.
en.FinishedLabelNoIcons=All set. Open SplitTime, choose the meeting and press “Connect screen” for the podium.%n%nIt takes care of the rest, updates included.
en.ClickFinish=

[CustomMessages]
it.Desktop=Metti l'icona sul Desktop
en.Desktop=Put the icon on the Desktop
it.Rete=Permetti a tablet e telefono di collegarsi
en.Rete=Let tablets and phones connect
it.Commento=Timer per le adunanze
en.Commento=Timer for meetings
it.Apri=Apri SplitTime
en.Apri=Open SplitTime
it.ComeTitolo=Come funziona
en.ComeTitolo=How it works
it.ComeSotto=Bastano pochi secondi prima di ogni adunanza.
en.ComeSotto=It only takes a few seconds before each meeting.
it.R1t=Prepari il programma
en.R1t=Prepare the program
it.R1=Scegli l'adunanza e scrivi i minuti delle parti. Oppure usi un timer semplice, o un programma tutto tuo.
en.R1=Choose the meeting and type the minutes of the parts. Or use a simple timer, or a program of your own.
it.R2t=Colleghi lo schermo
en.R2t=Connect the screen
it.R2=Un tablet sulla stessa rete o un monitor con il cavo: mostra il tempo a chi parla.
en.R2=A tablet on the same network or a monitor with a cable: it shows the speaker the time.
it.R3t=Premi Avvia e vai avanti
en.R3t=Press Start and move on
it.R3=Verde, giallo, rosso: si capisce a colpo d'occhio. Se c'è ritardo, lo studio si accorcia da solo.
en.R3=Green, yellow, red: clear at a glance. If you're running late, the study shortens by itself.
it.R4t=Se vuoi, usi il telefono
en.R4t=If you like, use your phone
it.R4=Diventa un telecomando: avvii e fermi il tempo da dove sei.
en.R4=It becomes a remote: start and stop the time from where you are.
it.Aperto=%1 è aperto e va chiuso. Se c'è un'adunanza in corso, il timer si ferma.
en.Aperto=%1 is open and needs to be closed. If a meeting is in progress, the timer will stop.
it.Chiudo=Lo chiudo?
en.Chiudo=Close it?
it.Chiudilo=Chiudi %1 e poi riprova.
en.Chiudilo=Close %1 and try again.

[Tasks]
Name: "desktop"; Description: "{cm:Desktop}"
Name: "rete"; Description: "{cm:Rete}"

[InstallDelete]
Type: filesandordirs; Name: "{app}\app"

[Files]
Source: "immagini\*"; Excludes: "lato-*,logo-*"; Flags: dontcopy
Source: "..\programma\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\{#Nome}"; Filename: "{app}\{#Nome}.exe"; Parameters: """{app}\avvio.py"""; WorkingDir: "{app}"; IconFilename: "{app}\logo.ico"; Comment: "{cm:Commento}"; AppUserModelID: "{#Gruppo}"
Name: "{autodesktop}\{#Nome}"; Filename: "{app}\{#Nome}.exe"; Parameters: """{app}\avvio.py"""; WorkingDir: "{app}"; IconFilename: "{app}\logo.ico"; Comment: "{cm:Commento}"; AppUserModelID: "{#Gruppo}"; Tasks: desktop

[Run]
; prima si toglie la regola di prima, che vale solo per la cartella di prima
Filename: "{sys}\netsh.exe"; Parameters: "advfirewall firewall delete rule name=""{#Nome}"""; Flags: runhidden; Tasks: rete; StatusMsg: "Permetto a tablet e telefono di collegarsi..."
Filename: "{sys}\netsh.exe"; Parameters: "advfirewall firewall add rule name=""{#Nome}"" dir=in action=allow protocol=TCP localport=8080 remoteip=localsubnet profile=any program=""{app}\{#Nome}.exe"""; Flags: runhidden; Tasks: rete; StatusMsg: "Permetto a tablet e telefono di collegarsi..."
Filename: "{app}\{#Nome}.exe"; Parameters: """{app}\avvio.py"""; WorkingDir: "{app}"; Description: "{cm:Apri}"; Flags: postinstall nowait skipifsilent

[UninstallRun]
Filename: "{sys}\taskkill.exe"; Parameters: "/F /T /IM ""{#Nome}.exe"""; Flags: runhidden; RunOnceId: "chiudi"
Filename: "{sys}\WindowsPowerShell\v1.0\powershell.exe"; Parameters: "{#ChiudiFinestre}"; Flags: runhidden; RunOnceId: "finestre"

[UninstallDelete]
Type: filesandordirs; Name: "{app}\app"

[Code]
{ Una riga della pagina «Come funziona»: icona, titolo e spiegazione. }
procedure Riga(Pagina: TWizardPage; N: Integer; Icona, Titolo, Testo: String);
var
  Immagine: TBitmapImage;
  T, D: TNewStaticText;
  Su, Sinistra: Integer;
  Misura: String;
begin
  if ScaleX(100) >= 180 then Misura := '-200.bmp' else if ScaleX(100) >= 130 then Misura := '-150.bmp' else Misura := '-100.bmp';
  ExtractTemporaryFile(Icona + Misura);
  Su := ScaleY(4) + N * ScaleY(58);
  Sinistra := ScaleX(56);
  Immagine := TBitmapImage.Create(Pagina);
  Immagine.Parent := Pagina.Surface;
  Immagine.SetBounds(0, Su, ScaleX(40), ScaleX(40));
  Immagine.Stretch := True;
  Immagine.Bitmap.LoadFromFile(ExpandConstant('{tmp}\') + Icona + Misura);
  T := TNewStaticText.Create(Pagina);
  T.Parent := Pagina.Surface;
  T.Left := Sinistra; T.Top := Su;
  T.Font.Style := [fsBold];
  T.Caption := Titolo;
  D := TNewStaticText.Create(Pagina);
  D.Parent := Pagina.Surface;
  D.AutoSize := False; D.WordWrap := True;
  D.SetBounds(Sinistra, Su + ScaleY(17), Pagina.SurfaceWidth - Sinistra, ScaleY(34));
  D.Caption := Testo;
end;

procedure InitializeWizard;
var P: TWizardPage;
begin
  WizardForm.WelcomeLabel2.Font.Size := 10;
  WizardForm.FinishedLabel.Font.Size := 10;
  P := CreateCustomPage(wpWelcome, CustomMessage('ComeTitolo'), CustomMessage('ComeSotto'));
  Riga(P, 0, 'steps', CustomMessage('R1t'), CustomMessage('R1'));
  Riga(P, 1, 'screen', CustomMessage('R2t'), CustomMessage('R2'));
  Riga(P, 2, 'timer', CustomMessage('R3t'), CustomMessage('R3'));
  Riga(P, 3, 'remote', CustomMessage('R4t'), CustomMessage('R4'));
end;

function Esegui(Programma, Parametri: String): Integer;
var R: Integer;
begin
  if Exec(ExpandConstant('{sys}\') + Programma, Parametri, '', SW_HIDE, ewWaitUntilTerminated, R) then Result := R else Result := -1;
end;

{ Passa tutti gli account del computer. Vecchie = True toglie le copie che valevano per un solo account,
  lasciando le impostazioni; False toglie le impostazioni, quando si disinstalla. }
procedure PulisciAccount(Vecchie: Boolean);
var
  Account: TArrayOfString;
  I: Integer;
  Elenco, Casa, Voci: String;
begin
  Elenco := 'SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList';
  if not RegGetSubkeyNames(HKLM, Elenco, Account) then Exit;
  for I := 0 to GetArrayLength(Account) - 1 do begin
    if (Pos('S-1-5-21-', Account[I]) <> 1) and (Pos('S-1-12-1-', Account[I]) <> 1) then Continue;
    if not RegQueryStringValue(HKLM, Elenco + '\' + Account[I], 'ProfileImagePath', Casa) then Continue;
    StringChangeEx(Casa, '%SystemDrive%', ExpandConstant('{sd}'), True);
    if (Length(Casa) < 4) or not DirExists(Casa) then Continue;
    if Vecchie then begin
      DelTree(Casa + '\AppData\Local\Programs\Split Time', True, True, True);
      DeleteFile(Casa + '\Desktop\Split Time.lnk');
      DeleteFile(Casa + '\OneDrive\Desktop\Split Time.lnk');
      DeleteFile(Casa + '\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\Split Time.lnk');
      Voci := Account[I] + '\Software\Microsoft\Windows\CurrentVersion\Uninstall\SplitTime';
      RegDeleteKeyIncludingSubkeys(HKEY_USERS, Voci);
      RegDeleteKeyIncludingSubkeys(HKEY_USERS, Voci + '_is1');
      { impostazioni del vecchio nome: passano al nome nuovo }
      if DirExists(Casa + '\AppData\Local\{#Vecchio}') and not DirExists(Casa + '\AppData\Local\{#Nome}') then
        RenameFile(Casa + '\AppData\Local\{#Vecchio}', Casa + '\AppData\Local\{#Nome}');
    end else
    begin
      DelTree(Casa + '\AppData\Local\{#Nome}', True, True, True);
      DelTree(Casa + '\AppData\Local\{#Vecchio}', True, True, True);
    end;
  end;
end;

procedure CurStepChanged(Passo: TSetupStep);
begin
  if Passo = ssInstall then begin
    PulisciAccount(True);
    DeleteFile(ExpandConstant('{userdesktop}\{#Vecchio}.lnk'));
    DeleteFile(ExpandConstant('{commondesktop}\{#Vecchio}.lnk'));
    DeleteFile(ExpandConstant('{commonprograms}\{#Vecchio}.lnk'));
    DelTree(ExpandConstant('{commonpf64}\{#Vecchio}'), True, True, True);
    Esegui('netsh.exe', 'advfirewall firewall delete rule name="{#Vecchio}"');
  end;
end;

function Aperto: Boolean;
begin
  Result := (Esegui('cmd.exe', '/c tasklist /FI "IMAGENAME eq {#Nome}.exe" /NH | find /I "{#Nome}.exe"') = 0)
    or (Esegui('cmd.exe', '/c tasklist /FI "IMAGENAME eq {#Vecchio}.exe" /NH | find /I "{#Vecchio}.exe"') = 0);
end;

{ Dopo le scelte non c'è altro da confermare: il tasto dice già cosa succede. }
procedure CurPageChanged(Pagina: Integer);
begin
  if Pagina = wpSelectTasks then WizardForm.NextButton.Caption := SetupMessage(msgButtonInstall);
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  Result := '';
  if Aperto then begin
    if SuppressibleMsgBox(FmtMessage(CustomMessage('Aperto'), ['{#Nome}']) + #13#10#13#10 + CustomMessage('Chiudo'), mbConfirmation, MB_YESNO, IDYES) = IDYES then begin
      Esegui('taskkill.exe', '/F /T /IM "{#Nome}.exe"');
      Esegui('taskkill.exe', '/F /T /IM "{#Vecchio}.exe"');
      Esegui('WindowsPowerShell\v1.0\powershell.exe', '{#ChiudiFinestre}');
      Sleep(1500);
    end else
      Result := FmtMessage(CustomMessage('Chiudilo'), ['{#Nome}']);
  end;
end;

procedure CurUninstallStepChanged(Passo: TUninstallStep);
begin
  if Passo = usPostUninstall then begin
    Esegui('netsh.exe', 'advfirewall firewall delete rule name="{#Nome}"');
    PulisciAccount(False);
  end;
end;
