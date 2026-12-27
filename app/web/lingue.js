'use strict';
/* Lingue di SplitTime.
   Le scritte dell'app restano in italiano nel codice. lingue/frasi.js elenca le frasi italiane;
   ogni lingua (lingue/xx.js) dà le traduzioni nello stesso ordine, più le FORME delle frasi con dentro
   un numero o un nome («Avvia {1}» → «Start {1}»). Una frase che manca si mostra in inglese.
   Le pagine si traducono da sole mentre si disegnano: il resto del programma non se ne accorge. */
const LINGUE = { it: 'Italiano', en: 'English', es: 'Español', pt: 'Português', fr: 'Français', de: 'Deutsch', ro: 'Română', sq: 'Shqip' };
const DIZ = {};        // DIZ.en = { 'Avvia': 'Start', … }
const FORME = {};      // FORME.en = { avvia: 'Start {1}', … }
let LINGUA = 'it';
const MANCANTI = new Set();      // frasi senza traduzione, per chi prepara le lingue: console → [...MANCANTI]
const NOMI = new Set(['SplitTime', 'Split', 'Time', 'JW Library', 'Zoom', 'Windows', 'Edge', 'Chrome', 'OK']);      // restano uguali in tutte le lingue
let uscite = null;      // frasi già tradotte: ripassando non si traducono di nuovo

/* Una lingua: le traduzioni nell'ordine di FRASI e le forme. */
function lingua(k, tradotte, forme) {
  const d = DIZ[k] = {};
  FRASI.forEach((f, i) => { if (tradotte[i] != null && tradotte[i] !== '') d[f] = tradotte[i]; });
  FORME[k] = forme;
}

/* La lingua di questo dispositivo, se SplitTime la conosce; altrimenti l'italiano. */
function linguaDi(lista) {
  for (const l of lista || []) { const k = String(l).slice(0, 2).toLowerCase(); if (LINGUE[k]) return k; }
  return 'it';
}

/* Frasi con dentro un numero o un nome: [schema, forma, gruppi da tradurre]. */
const MODELLI = [
  [/^(\d+:\d+) su (\d+:\d+)$/, 'su'],
  [/^Durata (\S+) su (\S+)$/, 'durataSu'],
  [/^Precedente: (.+)$/, 'precedenteDi', [1]],
  [/^Successiva: (.+)$/, 'successivaDi', [1]],
  [/^(\S+), poi (\S+)$/, 'poi'],
  [/^1 minuto$/, 'unMinuto'],
  [/^(\d+) minuti$/, 'minuti'],
  [/^Timer (\d+)$/, 'timerN'],
  [/^Nome della parte (\d+), facoltativo$/, 'nomeParteN'],
  [/^Nome di (.+), facoltativo$/, 'nomeDi', [1]],
  [/^Nome: (.+)$/, 'nome', [1]],
  [/^Numero: (.+)$/, 'numero', [1]],
  [/^(?:la )?parte (\d+)$/, 'parteMin'],
  [/^Sposta (.+): trascina, oppure usa le frecce su e giù$/, 'sposta', [1]],
  [/^Cambia l’icona di (.+)$/, 'icona', [1]],
  [/^Chiusa alle (\S+)$/, 'chiusa'],
  [/^Oggi alle (\S+) · (.+)$/, 'oggi', [2]],
  [/^Avvia (\d.*)$/, 'avvia'],
  [/^Avvia (.+)$/, 'avvia', [1]],
  [/^Fine prevista alle (\S+) · (\d+) min di ritardo$/, m => F('finePrevista', [m[1]]) + ' · ' + F('ritardo', [m[2]])],
  [/^Fine prevista alle (\S+) · (\d+) min di anticipo$/, m => F('finePrevista', [m[1]]) + ' · ' + F('anticipo', [m[2]])],
  [/^Fine prevista alle (\S+)( ·)?$/, m => F('finePrevista', [m[1]]) + (m[2] || '')],
  [/^(\d+) min oltre l’orario$/, 'oltre'],
  [/^(\d+) min di ritardo$/, 'ritardo'],
  [/^(\d+) min di anticipo$/, 'anticipo'],
  [/^Poi (.+)$/, 'poiN'],
  [/^Cantico (\d*)$/, m => F('canticoN', [m[1]]).trim()],
  [/^Parte (\d+)$/, 'parteN'],
  [/^(\d+)\. (.+)$/, m => m[1] + '. ' + T(m[2])],
  [/^Lascia (\S+)$/, 'lascia'],
  [/^Alle (\S+)$/, 'alle'],
  [/^(\d) programmi$/, 'programmiN'],
  [/^Novità di SplitTime (.+)$/, 'novitaDi'],
  [/^Versione (.+)$/, 'versione'],
  [/^Fine alle (\S+)$/, 'fineAlle'],
  [/^In corso, restano (.+)$/, 'restano'],
  [/^In corso, (.+)$/, m => T('In corso') + ', ' + m[1]],
  [/^Riprendi: (.+)$/, m => T('Riprendi') + ': ' + m[1]],
  [/^(.+) · con il sorvegliante$/, m => T(m[1]) + ' · ' + T('con il sorvegliante')],
  [/^minuti di «(.+)»$/, 'minutiDi', [1]],
  [/^minuti della parte (\d+)$/, 'minutiParte'],
  [/^Minuti: (.+?)(?: \(anche con i secondi, come 8:30\))?$/, 'minutiCampo', [1]],
  [/^(.+) non è installato su questo computer\.$/, 'manca', [1]],
  [/^(.+) è chiuso: aprilo e premi di nuovo\.$/, 'chiuso', [1]],
  [/^(.+) ci mette tanto ad aprirsi: quando è pronto, premi di nuovo\.$/, 'lento', [1]],
  [/^(.+) è a schermo intero: non lo tocco\. Se lo vuoi in un posto, esci dallo schermo intero e premi di nuovo\.$/, 'intero', [1]],
  [/^(.+) è sull’altro schermo: lì non lo tocco\. Se lo vuoi qui, trascinalo su questo schermo e premi di nuovo\.$/, 'altro', [1]],
  [/^Cosa mettere: (.+)$/, 'cosa', [1]],
  [/^Giorno: (.+)$/, 'giorno', [1]],
  [/^Ora: (.+)$/, 'ora', [1]],
  [/^Togli (.+)$/, 'togli', [1]],
  [/^(\d+) min$/, 'minN'],
  [/^(accorciato a|invece di) (.+)$/, m => T(m[1]) + ' ' + T(m[2])],
];
/* Una forma con i suoi pezzi: {1}, {2}… Se la lingua non la ha, quella inglese. */
function F(chiave, pezzi) {
  const f = (FORME[LINGUA] || {})[chiave] ?? (FORME.en || {})[chiave];
  return f == null ? null : f.replace(/\{(\d)\}/g, (_, n) => pezzi[n - 1] ?? '');
}

const giaFatte = new Map();
function T(testo) {
  if (LINGUA === 'it' || !testo) return testo;
  const d = DIZ[LINGUA] || {};
  if (Object.prototype.hasOwnProperty.call(d, testo)) return d[testo];
  if (giaFatte.has(testo)) return giaFatte.get(testo);
  if (!uscite || uscite.l !== LINGUA) { uscite = new Set(Object.values(d)); uscite.l = LINGUA; }
  if (uscite.has(testo) || NOMI.has(testo)) return testo;
  let fuori = null;
  for (const [re, forma, da] of MODELLI) {
    const m = testo.match(re);
    if (!m) continue;
    fuori = typeof forma === 'function' ? forma(m) : F(forma, m.slice(1).map((x, i) => (da || []).includes(i + 1) ? T(x) : x));
    break;
  }
  if (fuori == null && DIZ.en && Object.prototype.hasOwnProperty.call(DIZ.en, testo)) fuori = DIZ.en[testo];      // manca in questa lingua: in inglese
  if (fuori == null) { fuori = testo; if (/[a-zàèéìòù]{2}/.test(testo) && !/^[\d\s:.,·+−-]+$/.test(testo) && !/^https?:/.test(testo)) MANCANTI.add(testo); }
  if (giaFatte.size > 3000) giaFatte.clear();
  giaFatte.set(testo, fuori);
  if (fuori !== testo) { giaFatte.set(fuori, fuori); uscite.add(fuori); }
  return fuori;
}

/* Un pezzo di testo della pagina: si traduce il cuore, gli spazi intorno restano. */
function traduciTesto(s) {
  const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!m[2] || !/[A-Za-zÀ-ÿ]/.test(m[2])) return s;
  const t = T(m[2]);
  return t === m[2] ? s : m[1] + t + m[3];
}
const ATTRIBUTI = ['aria-label', 'title', 'placeholder'];
function traduciNodo(n) {
  if (n.nodeType === 3) {
    const p = n.parentNode;
    if (!p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || p.closest && p.closest('[data-tal-quale]')) return;
    const t = traduciTesto(n.data);
    if (t !== n.data) n.data = t;
    return;
  }
  if (n.nodeType !== 1 || n.nodeName === 'SCRIPT' || n.nodeName === 'STYLE' || n.hasAttribute('data-tal-quale')) return;
  for (const a of ATTRIBUTI) if (n.hasAttribute(a)) { const v = n.getAttribute(a), t = traduciTesto(v); if (t !== v) n.setAttribute(a, t); }
  for (let c = n.firstChild; c; c = c.nextSibling) traduciNodo(c);
}
function avviaLingua(l) {
  LINGUA = LINGUE[l] ? l : 'it';
  document.documentElement.lang = LINGUA;
  if (LINGUA === 'it') return;
  document.title = T(document.title);
  traduciNodo(document.body);
  new MutationObserver(list => {
    for (const r of list) {
      if (r.type === 'childList') r.addedNodes.forEach(traduciNodo);
      else if (r.type === 'characterData') traduciNodo(r.target);
      else { const v = r.target.getAttribute(r.attributeName); if (v) { const t = traduciTesto(v); if (t !== v) r.target.setAttribute(r.attributeName, t); } }
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTI });
}

/* Per chi confronta il testo di un elemento: si guarda quello scritto da noi, non la traduzione. */
function scrivi(el, testo) {
  if (el._t === testo) return false;
  el._t = testo; el.textContent = testo;
  return true;
}
