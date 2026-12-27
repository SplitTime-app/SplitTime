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
Name: "es"; MessagesFile: "compiler:Languages\Spanish.isl"
Name: "pt"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"
Name: "fr"; MessagesFile: "compiler:Languages\French.isl"
Name: "de"; MessagesFile: "compiler:Languages\German.isl"
; rumeno e albanese: Inno Setup non le ha, i tasti standard restano in inglese, i nostri testi no
Name: "ro"; MessagesFile: "compiler:Default.isl"
Name: "sq"; MessagesFile: "compiler:Default.isl"

[LangOptions]
DialogFontName=Segoe UI
DialogFontSize=9
WelcomeFontName=Segoe UI
WelcomeFontSize=15
ro.LanguageName=Română
ro.LanguageID=$0418
ro.LanguageCodePage=0
sq.LanguageName=Shqip
sq.LanguageID=$041C
sq.LanguageCodePage=0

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
es.ClickNext=
es.SetupWindowTitle=Instalación de %1
es.WelcomeLabel1=Bienvenido a SplitTime
es.WelcomeLabel2=Tiempos claros, reuniones puntuales.%n%nSplitTime muestra al orador cuánto tiempo le queda, en una tableta o en una segunda pantalla.
es.WizardSelectTasks=Últimas opciones
es.SelectTasksDesc=Te recomendamos dejar las dos.
es.SelectTasksLabel2=Las tabletas y los teléfonos solo se conectan desde la misma red que esta computadora.
es.WizardInstalling=Instalando SplitTime
es.InstallingLabel=Un momento.
es.FinishedHeadingLabel=SplitTime está listo
es.FinishedLabel=Todo listo. Abre SplitTime, elige la reunión y pulsa «Conectar pantalla» para la plataforma.%n%nDel resto se encarga él, también de las actualizaciones.
es.FinishedLabelNoIcons=Todo listo. Abre SplitTime, elige la reunión y pulsa «Conectar pantalla» para la plataforma.%n%nDel resto se encarga él, también de las actualizaciones.
es.ClickFinish=
pt.ClickNext=
pt.SetupWindowTitle=Instalação do %1
pt.WelcomeLabel1=Bem-vindo ao SplitTime
pt.WelcomeLabel2=Tempos claros, reuniões no horário.%n%nO SplitTime mostra ao orador quanto tempo falta, em um tablet ou em uma segunda tela.
pt.WizardSelectTasks=Últimas escolhas
pt.SelectTasksDesc=Recomendamos deixar as duas.
pt.SelectTasksLabel2=Tablets e celulares só se conectam pela mesma rede deste computador.
pt.WizardInstalling=Instalando o SplitTime
pt.InstallingLabel=Só um momento.
pt.FinishedHeadingLabel=O SplitTime está pronto
pt.FinishedLabel=Tudo pronto. Abra o SplitTime, escolha a reunião e aperte «Conectar tela» para a tribuna.%n%nDo resto ele cuida, até das atualizações.
pt.FinishedLabelNoIcons=Tudo pronto. Abra o SplitTime, escolha a reunião e aperte «Conectar tela» para a tribuna.%n%nDo resto ele cuida, até das atualizações.
pt.ClickFinish=
fr.ClickNext=
fr.SetupWindowTitle=Installation de %1
fr.WelcomeLabel1=Bienvenue dans SplitTime
fr.WelcomeLabel2=Des temps clairs, des réunions à l’heure.%n%nSplitTime montre à l’orateur combien de temps il reste, sur une tablette ou un deuxième écran.
fr.WizardSelectTasks=Derniers choix
fr.SelectTasksDesc=Nous te conseillons de garder les deux.
fr.SelectTasksLabel2=Les tablettes et les téléphones ne se connectent que depuis le même réseau que cet ordinateur.
fr.WizardInstalling=Installation de SplitTime
fr.InstallingLabel=Encore un instant.
fr.FinishedHeadingLabel=SplitTime est prêt
fr.FinishedLabel=Tout est prêt. Ouvre SplitTime, choisis la réunion et appuie sur « Connecter l’écran » pour l’estrade.%n%nIl s’occupe du reste, même des mises à jour.
fr.FinishedLabelNoIcons=Tout est prêt. Ouvre SplitTime, choisis la réunion et appuie sur « Connecter l’écran » pour l’estrade.%n%nIl s’occupe du reste, même des mises à jour.
fr.ClickFinish=
de.ClickNext=
de.SetupWindowTitle=%1 installieren
de.WelcomeLabel1=Willkommen bei SplitTime
de.WelcomeLabel2=Klare Zeiten, pünktliche Zusammenkünfte.%n%nSplitTime zeigt dem Redner, wie viel Zeit bleibt, auf einem Tablet oder einem zweiten Bildschirm.
de.WizardSelectTasks=Letzte Einstellungen
de.SelectTasksDesc=Wir empfehlen, beide zu behalten.
de.SelectTasksLabel2=Tablets und Handys verbinden sich nur aus dem gleichen Netzwerk wie dieser Computer.
de.WizardInstalling=SplitTime wird installiert
de.InstallingLabel=Einen Moment noch.
de.FinishedHeadingLabel=SplitTime ist bereit
de.FinishedLabel=Alles bereit. Öffne SplitTime, wähle die Zusammenkunft und drück für das Rednerpult auf „Bildschirm verbinden“.%n%nUm den Rest kümmert es sich selbst, auch um Updates.
de.FinishedLabelNoIcons=Alles bereit. Öffne SplitTime, wähle die Zusammenkunft und drück für das Rednerpult auf „Bildschirm verbinden“.%n%nUm den Rest kümmert es sich selbst, auch um Updates.
de.ClickFinish=
ro.ClickNext=
ro.SetupWindowTitle=Instalarea %1
ro.WelcomeLabel1=Bun venit în SplitTime
ro.WelcomeLabel2=Timpi clari, întruniri la timp.%n%nSplitTime îi arată vorbitorului cât timp mai are, pe o tabletă sau pe un al doilea ecran.
ro.WizardSelectTasks=Ultimele alegeri
ro.SelectTasksDesc=Îți recomandăm să le păstrezi pe amândouă.
ro.SelectTasksLabel2=Tabletele și telefoanele se conectează doar din aceeași rețea ca acest calculator.
ro.WizardInstalling=Se instalează SplitTime
ro.InstallingLabel=Încă o clipă.
ro.FinishedHeadingLabel=SplitTime este gata
ro.FinishedLabel=Totul e gata. Deschide SplitTime, alege întrunirea și apasă «Conectează ecranul» pentru podium.%n%nDe rest se ocupă el, chiar și de actualizări.
ro.FinishedLabelNoIcons=Totul e gata. Deschide SplitTime, alege întrunirea și apasă «Conectează ecranul» pentru podium.%n%nDe rest se ocupă el, chiar și de actualizări.
ro.ClickFinish=
sq.ClickNext=
sq.SetupWindowTitle=Instalimi i %1
sq.WelcomeLabel1=Mirë se vjen në SplitTime
sq.WelcomeLabel2=Kohë të qarta, mbledhje në orar.%n%nSplitTime i tregon folësit sa kohë i mbetet, në një tablet ose në një ekran të dytë.
sq.WizardSelectTasks=Zgjedhjet e fundit
sq.SelectTasksDesc=Të këshillojmë t’i lësh të dyja.
sq.SelectTasksLabel2=Tabletët dhe telefonat lidhen vetëm nga i njëjti rrjet me këtë kompjuter.
sq.WizardInstalling=Po instalohet SplitTime
sq.InstallingLabel=Edhe një çast.
sq.FinishedHeadingLabel=SplitTime është gati
sq.FinishedLabel=Gjithçka gati. Hap SplitTime, zgjidh mbledhjen dhe shtyp «Lidh ekranin» për podiumin.%n%nPër të tjerat kujdeset vetë, edhe për përditësimet.
sq.FinishedLabelNoIcons=Gjithçka gati. Hap SplitTime, zgjidh mbledhjen dhe shtyp «Lidh ekranin» për podiumin.%n%nPër të tjerat kujdeset vetë, edhe për përditësimet.
sq.ClickFinish=

[CustomMessages]
it.Desktop=Metti l'icona sul Desktop
en.Desktop=Put the icon on the Desktop
es.Desktop=Poner el icono en el escritorio
pt.Desktop=Colocar o ícone na área de trabalho
fr.Desktop=Mettre l’icône sur le Bureau
de.Desktop=Symbol auf den Desktop legen
ro.Desktop=Pune pictograma pe desktop
sq.Desktop=Vendos ikonën në desktop
it.Rete=Permetti a tablet e telefono di collegarsi
en.Rete=Let tablets and phones connect
es.Rete=Permitir que tabletas y teléfonos se conecten
pt.Rete=Permitir que tablets e celulares se conectem
fr.Rete=Autoriser les tablettes et téléphones à se connecter
de.Rete=Tablets und Handys verbinden lassen
ro.Rete=Permite tabletelor și telefoanelor să se conecteze
sq.Rete=Lejo tabletët dhe telefonat të lidhen
it.Commento=Timer per le adunanze
en.Commento=Timer for meetings
es.Commento=Temporizador para las reuniones
pt.Commento=Cronômetro para as reuniões
fr.Commento=Minuteur pour les réunions
de.Commento=Timer für die Zusammenkünfte
ro.Commento=Cronometru pentru întruniri
sq.Commento=Kohëmatës për mbledhjet
it.Apri=Apri SplitTime
en.Apri=Open SplitTime
es.Apri=Abrir SplitTime
pt.Apri=Abrir o SplitTime
fr.Apri=Ouvrir SplitTime
de.Apri=SplitTime öffnen
ro.Apri=Deschide SplitTime
sq.Apri=Hap SplitTime
it.ComeTitolo=Come funziona
en.ComeTitolo=How it works
es.ComeTitolo=Cómo funciona
pt.ComeTitolo=Como funciona
fr.ComeTitolo=Comment ça marche
de.ComeTitolo=So funktioniert es
ro.ComeTitolo=Cum funcționează
sq.ComeTitolo=Si funksionon
it.ComeSotto=Bastano pochi secondi prima di ogni adunanza.
en.ComeSotto=It only takes a few seconds before each meeting.
es.ComeSotto=Bastan unos segundos antes de cada reunión.
pt.ComeSotto=Bastam alguns segundos antes de cada reunião.
fr.ComeSotto=Quelques secondes suffisent avant chaque réunion.
de.ComeSotto=Vor jeder Zusammenkunft genügen ein paar Sekunden.
ro.ComeSotto=Sunt suficiente câteva secunde înainte de fiecare întrunire.
sq.ComeSotto=Mjaftojnë pak sekonda para çdo mbledhjeje.
it.R1t=Prepari il programma
en.R1t=Prepare the program
es.R1t=Preparas el programa
pt.R1t=Você prepara o programa
fr.R1t=Tu prépares le programme
de.R1t=Du bereitest das Programm vor
ro.R1t=Pregătești programul
sq.R1t=Përgatit programin
it.R1=Scegli l'adunanza e scrivi i minuti delle parti. Oppure usi un timer semplice, o un programma tutto tuo.
en.R1=Choose the meeting and type the minutes of the parts. Or use a simple timer, or a program of your own.
es.R1=Elige la reunión y escribe los minutos de las partes. O usa un temporizador simple, o un programa propio.
pt.R1=Escolha a reunião e escreva os minutos das partes. Ou use um cronômetro simples, ou um programa só seu.
fr.R1=Choisis la réunion et écris les minutes des parties. Ou utilise un minuteur simple, ou ton propre programme.
de.R1=Wähle die Zusammenkunft und gib die Minuten der Programmpunkte ein. Oder nutze einen einfachen Timer oder ein eigenes Programm.
ro.R1=Alege întrunirea și scrie minutele părților. Sau folosește un cronometru simplu, ori un program al tău.
sq.R1=Zgjidh mbledhjen dhe shkruaj minutat e pjesëve. Ose përdor një kohëmatës të thjeshtë, ose një program tëndin.
it.R2t=Colleghi lo schermo
en.R2t=Connect the screen
es.R2t=Conectas la pantalla
pt.R2t=Você conecta a tela
fr.R2t=Tu connectes l’écran
de.R2t=Du verbindest den Bildschirm
ro.R2t=Conectezi ecranul
sq.R2t=Lidh ekranin
it.R2=Un tablet sulla stessa rete o un monitor con il cavo: mostra il tempo a chi parla.
en.R2=A tablet on the same network or a monitor with a cable: it shows the speaker the time.
es.R2=Una tableta en la misma red o un monitor con cable: muestra el tiempo al orador.
pt.R2=Um tablet na mesma rede ou um monitor com cabo: mostra o tempo ao orador.
fr.R2=Une tablette sur le même réseau ou un moniteur avec câble : il montre le temps à l’orateur.
de.R2=Ein Tablet im gleichen Netzwerk oder ein Monitor per Kabel: Er zeigt dem Redner die Zeit.
ro.R2=O tabletă în aceeași rețea sau un monitor cu cablu: îi arată vorbitorului timpul.
sq.R2=Një tablet në të njëjtin rrjet ose një monitor me kabllo: i tregon kohën folësit.
it.R3t=Premi Avvia e vai avanti
en.R3t=Press Start and move on
es.R3t=Pulsa Iniciar y sigue adelante
pt.R3t=Aperte Iniciar e siga em frente
fr.R3t=Appuie sur Démarrer et avance
de.R3t=Drück auf Starten und mach weiter
ro.R3t=Apasă Pornește și mergi mai departe
sq.R3t=Shtyp Nis dhe vazhdo
it.R3=Verde, giallo, rosso: si capisce a colpo d'occhio. Se c'è ritardo, lo studio si accorcia da solo.
en.R3=Green, yellow, red: clear at a glance. If you're running late, the study shortens by itself.
es.R3=Verde, amarillo, rojo: se entiende de un vistazo. Si hay retraso, el estudio se acorta solo.
pt.R3=Verde, amarelo, vermelho: dá para entender num relance. Se houver atraso, o estudo diminui sozinho.
fr.R3=Vert, jaune, rouge : on comprend d’un coup d’œil. En cas de retard, l’étude se raccourcit toute seule.
de.R3=Grün, Gelb, Rot: auf einen Blick klar. Bei Verspätung kürzt sich das Studium von selbst.
ro.R3=Verde, galben, roșu: se înțelege dintr-o privire. Dacă e întârziere, studiul se scurtează singur.
sq.R3=E gjelbër, e verdhë, e kuqe: kuptohet me një shikim. Nëse ka vonesë, studimi shkurtohet vetë.
it.R4t=Se vuoi, usi il telefono
en.R4t=If you like, use your phone
es.R4t=Si quieres, usas el teléfono
pt.R4t=Se quiser, use o celular
fr.R4t=Si tu veux, utilise ton téléphone
de.R4t=Wenn du willst, nimm dein Handy
ro.R4t=Dacă vrei, folosești telefonul
sq.R4t=Nëse do, përdor telefonin
it.R4=Diventa un telecomando: avvii e fermi il tempo da dove sei.
en.R4=It becomes a remote: start and stop the time from where you are.
es.R4=Se convierte en un control remoto: inicias y detienes el tiempo desde donde estés.
pt.R4=Ele vira um controle remoto: você inicia e para o tempo de onde estiver.
fr.R4=Il devient une télécommande : tu démarres et arrêtes le temps d’où tu es.
de.R4=Es wird zur Fernbedienung: Du startest und stoppst die Zeit von deinem Platz aus.
ro.R4=Devine o telecomandă: pornești și oprești timpul de unde ești.
sq.R4=Bëhet telekomandë: nis dhe ndal kohën nga aty ku je.
it.Aperto=%1 è aperto e va chiuso. Se c'è un'adunanza in corso, il timer si ferma.
en.Aperto=%1 is open and needs to be closed. If a meeting is in progress, the timer will stop.
es.Aperto=%1 está abierto y hay que cerrarlo. Si hay una reunión en curso, el temporizador se detiene.
pt.Aperto=O %1 está aberto e precisa ser fechado. Se houver uma reunião em andamento, o cronômetro para.
fr.Aperto=%1 est ouvert et doit être fermé. Si une réunion est en cours, le minuteur s’arrête.
de.Aperto=%1 ist geöffnet und muss geschlossen werden. Wenn eine Zusammenkunft läuft, stoppt der Timer.
ro.Aperto=%1 este deschis și trebuie închis. Dacă o întrunire este în desfășurare, cronometrul se oprește.
sq.Aperto=%1 është i hapur dhe duhet mbyllur. Nëse ka një mbledhje në vazhdim, kohëmatësi ndalet.
it.Chiudo=Lo chiudo?
en.Chiudo=Close it?
es.Chiudo=¿Lo cierro?
pt.Chiudo=Posso fechar?
fr.Chiudo=Je le ferme ?
de.Chiudo=Soll ich es schließen?
ro.Chiudo=Îl închid?
sq.Chiudo=Ta mbyll?
it.Chiudilo=Chiudi %1 e poi riprova.
en.Chiudilo=Close %1 and try again.
es.Chiudilo=Cierra %1 y vuelve a intentarlo.
pt.Chiudilo=Feche o %1 e tente de novo.
fr.Chiudilo=Ferme %1 puis réessaie.
de.Chiudilo=Schließ %1 und versuch es noch einmal.
ro.Chiudilo=Închide %1 și încearcă din nou.
sq.Chiudilo=Mbyll %1 dhe provo përsëri.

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
