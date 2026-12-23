# SplitTime

Un timer semplice per le adunanze: si comanda dal computer e si vede su un tablet o su un secondo schermo. Funziona senza internet.

**Windows 10 e 11:** scarica `Installa-SplitTime.exe` dalla [versione più recente](../../releases/latest) e aprilo. Gli aggiornamenti arrivano da soli.

Progetto personale, non ufficiale. Licenza [MIT](LICENSE).

## Cosa fa

- Il computer comanda un conto alla rovescia per ogni parte dell'adunanza.
- Il conto alla rovescia si vede su un tablet o un telefono nella stessa rete (pagina `/timer`) o su un secondo schermo collegato al computer.
- Un telefono può fare da telecomando (pagina `/tel`).
- Tutto resta nel computer e nella rete locale: niente account, niente servizi esterni.

## Cosa cambia nel computer

L'installazione mette SplitTime in `Programmi`, crea i collegamenti nel menu Start e sul desktop e aggiunge una regola del firewall di Windows («SplitTime», porta 8080) perché tablet e telefoni nella rete locale possano vedere il timer. La disinstallazione toglie tutto, regola compresa.

## Privacy

SplitTime non raccoglie e non invia dati personali. L'unico collegamento a internet è il controllo degli aggiornamenti: il programma scarica da `github.com/SplitTime-app/SplitTime` un piccolo file con il numero dell'ultima versione e, se ce n'è una nuova, il pacchetto firmato. Non invia nulla di suo. Senza internet funziona lo stesso.

## Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).

- Committers and reviewers: [SplitTime-app](https://github.com/SplitTime-app)
- Approvers: [SplitTime-app](https://github.com/SplitTime-app)

Every release is built from this repository by GitHub Actions ([`pubblica.yml`](.github/workflows/pubblica.yml)) and each signing request is approved manually.

Privacy: this program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it, except for the automatic update check described above, which only downloads the version file and the signed update package from GitHub and sends no user data.

---

### English

SplitTime is a simple countdown timer for congregation meetings: it is controlled from a Windows PC and shown on a tablet, a phone or a second screen over the local network. It works offline. The installer adds a Windows Firewall rule for port 8080 and removes it on uninstall. Licensed under MIT.
