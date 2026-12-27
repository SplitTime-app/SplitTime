'use strict';
/* Console audio/video: scelta dell'adunanza, programma da compilare, comandi in diretta. */

/* ================= MODELLI =================
   {song}   cantico
   {t, m, s, icon, counsel}   parte con i suoi minuti (s = sezione; counsel = 1 min di consigli dopo)
   {block}  parti che cambiano ogni settimana: i minuti si copiano dalla Guida
   flex:true = si accorcia da sola perché l'adunanza finisca in orario
   num:true = parte numerata nella Guida (la numerazione è continua, come sulla Guida)      */
const APERTURA = [
  { song: 'Cantico iniziale', g: 'apertura' },
  { t: 'Commenti introduttivi', m: 1, icon: 'speech', g: 'apertura' },
  { t: 'Discorso', s: 'tesori', m: 10, num: true },
  { t: 'Gemme spirituali', s: 'tesori', m: 10, num: true },
  { t: 'Lettura biblica', s: 'tesori', m: 4, counsel: true, num: true },
  { block: 'efficaci' },
  { song: 'Cantico centrale', g: 'vita' },
  { block: 'vita' },
];
const TEMPLATES = {
  infra: {
    name: 'Adunanza infrasettimanale', start: '19:00',
    items: [...APERTURA,
      { t: 'Studio biblico di congregazione', s: 'vita', m: 30, num: true, flex: true },
      { t: 'Commenti conclusivi', m: 3, icon: 'speech', g: 'chiusura' },
      { song: 'Cantico conclusivo', g: 'chiusura' }],
  },
  festivo: {
    name: 'Adunanza del fine settimana', start: '10:00',
    items: [
      { song: 'Cantico iniziale' },
      { t: 'Discorso pubblico', m: 30, icon: 'talk' },
      { song: 'Cantico centrale' },
      { t: 'Studio Torre di Guardia', m: 60, icon: 'book', flex: true },
      { song: 'Cantico conclusivo' }],
  },
  'infra-sorv': {
    name: 'Infrasettimanale con il sorvegliante', start: '19:00',
    items: [...APERTURA,
      { t: 'Commenti conclusivi', m: 3, icon: 'speech', g: 'chiusura' },
      { t: 'Discorso di servizio del sorvegliante', m: 30, icon: 'guest', g: 'chiusura' },
      { song: 'Cantico conclusivo', g: 'chiusura' }],
  },
  'festivo-sorv': {
    name: 'Fine settimana con il sorvegliante', start: '10:00', long: 110 * 60,      // un cantico in più: così il programma ci sta intero
    items: [
      { song: 'Cantico iniziale' },
      { t: 'Discorso pubblico', m: 30, icon: 'guest' },
      { song: 'Cantico centrale' },
      { t: 'Studio Torre di Guardia', m: 30, icon: 'book', flex: true },
      { song: 'Cantico prima del discorso' },
      { t: 'Discorso del sorvegliante', m: 30, icon: 'guest' },
      { song: 'Cantico conclusivo' }],
  },
};
/* Programma personalizzato: l'utente mette in fila i suoi timer. «own» = senza orario, parte quando si vuole. */
TEMPLATES.mio = { name: 'Programma personalizzato', own: true, items: [] };
const OWN_MAX = 30;
const ICON_NAMES = { timer: 'Timer', talk: 'Discorso', speech: 'Commenti', book: 'Studio', gem: 'Tesori', wheat: 'Ministero', sheep: 'Vita cristiana', guest: 'Sorvegliante', steps: 'Programma', manual: 'Timer manuale' };
const OWN_ICONS = ['timer', 'talk', 'speech', 'book', 'gem', 'wheat', 'sheep', 'guest', 'steps', 'manual'];
const ownPart = (min = null, name = '', icon = 'timer') => ({ kind: 'part', custom: true, generic: true, icon: OWN_ICONS.includes(icon) ? icon : 'timer', title: '', name, min });
const DEFAULT_PARTS = { efficaci: 3, vita: 2 };   // poi si tolgono o si aggiungono
const MAX_PARTS = 8;
const newPart = b => ({ kind: 'part', section: b, numbered: true, generic: true, title: '', min: null, counsel: b === 'efficaci' });

/* ================= STATO ================= */
let S = { meeting: null, run: null, rev: 0 };
let settings = {}, firstRun = false;
let screen = 'home';      // home | sheet | live
let visit = false;        // visita del sorvegliante
let D = null;             // programma in compilazione
let showList = false;      // finestre piccole: programma al posto del timer
const view = document.getElementById('view');
const prep = document.getElementById('prep');      // preparazione, in sovraimpressione
let openCard = null;      // scheda da cui si apre: { node, box, tiles }
const $ = id => document.getElementById(id);
const ui = name => `<span class="ui">${ICONS[name]}</span>`;

async function push() {
  const res = await Sync.send(S);
  if (res === 'ok' || !Sync.state) return;
  S = Sync.state;                     // il comando non è passato: si torna allo stato vero
  if (screen !== 'sheet') render();
  if (res !== 'superato') ask('Il programma timer non risponde', 'L’ultimo comando non è partito. Controlla che la finestra del programma sia ancora aperta, poi riprova.', 'Ho capito', null);
}
function saveSettings() {
  fetch('/api/settings', { method: 'POST', body: JSON.stringify(settings) }).catch(() => {});
}

/* ================= FINESTRE =================
   Interne al programma: quelle del browser possono essere bloccate. */
function openDialog(html, onClick, onOpen) {
  document.querySelectorAll('dialog').forEach(d => d.close());
  return new Promise(resolve => {
    const d = document.createElement('dialog');
    d.innerHTML = html;
    d.classList.add('quiet');      // il tasto già scelto non ha l'anello blu: compare solo se si usa la tastiera
    d.addEventListener('keydown', e => { if (e.key === 'Tab' || e.key.startsWith('Arrow')) d.classList.remove('quiet'); });
    d.addEventListener('click', e => {
      const r = e.target.closest('[data-r]');
      if (r) d.close(r.dataset.r); else if (onClick) onClick(e, d);
    });
    /* L'evento 'close' del browser può tardare se la finestra è in secondo piano: si risponde subito, da qui.
       L'evento resta per il tasto Esc. */
    const end = () => { d.remove(); resolve(d.returnValue); }, close = d.close.bind(d);
    d.close = v => { if (d.open) close(v); end(); };
    d.addEventListener('close', end);
    document.body.appendChild(d);
    if (onOpen) onOpen(d);
    d.showModal();
  });
}
async function ask(title, text, yes, no = 'Annulla') {
  return await openDialog(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="dlg-foot">
    ${no ? `<button class="btn" data-r="no">${esc(no)}</button>` : ''}
    <button class="btn main" data-r="yes" autofocus>${esc(yes)}</button></div>`, null, d => d.classList.add('ask')) === 'yes';
}

/* ================= DURATE E ORARI ================= */
function todayAt(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(Sync.now());
  d.setHours(h, m, 0, 0);
  return d.getTime();
}
/* ================= SCELTA DELL'ADUNANZA ================= */
function renderHome() {
  if (S.last && Sync.now() - S.last.at > 3 * 3600000) { S.last = null; push(); }      // chiusa per sbaglio? Si può riprendere per tre ore, poi sparisce
  const last = S.last, was = last && last.meeting.items[last.run.index];
  const t = x => tile(x, 'draw'), guest = tile({ icon: 'guest' }, 'visitor');      // il sorvegliante: nel fine settimana prende il posto del microfono, perché il discorso lo fa lui; si affaccia solo con la visita
  const h = new Date(Sync.now()).getHours();
  const hello = h >= 5 && h < 13 ? 'Buongiorno' : h >= 13 && h < 18 ? 'Buon pomeriggio' : 'Buonasera';
  view.innerHTML = `<div class="page home">
    ${last ? `<div class="wide last rise">${tile(was || { icon: 'timer' })}<span class="txt"><b>${esc(last.meeting.title)}</b><small>Chiusa alle ${fmtClock(last.at)}</small></span>
      <button class="btn main" data-act="resume">${ui('undo')}Riprendi</button><button class="away" data-act="forget" aria-label="Elimina definitivamente" title="Elimina definitivamente">${ICONS.close}</button></div>` : ''}
    <div class="hello rise"><h1>${hello}</h1><p id="helloTxt"></p></div>
    <div id="today"></div>
    <div class="seg rise" id="seg" style="--i:1" role="group" aria-label="Tipo di settimana">
      <button data-act="visit" data-v="">Settimana normale</button><button data-act="visit" data-v="1">Visita del sorvegliante</button></div>
    <div class="cards">
      <button class="card rise" style="--i:2" data-act="pick" data-id="infra"><span class="art">${t({ section: 'tesori' })}${t({ section: 'efficaci' })}${t({ section: 'vita' })}${guest}</span>
        <span class="txt"><b>Infrasettimanale</b><small data-sub="Vita cristiana e ministero" data-sub-visit="Con il discorso di servizio"></small></span></button>
      <button class="card rise" style="--i:3" data-act="pick" data-id="festivo"><span class="art due">${t({ icon: 'talk' })}${guest}${t({ icon: 'book' })}</span>
        <span class="txt"><b>Fine settimana</b><small data-sub="Discorso pubblico e studio Torre di Guardia" data-sub-visit="Con il discorso del sorvegliante"></small></span></button>
    </div>
    <div class="wides"><button class="wide rise" style="--i:4" data-act="manual">${t({ icon: 'manual' })}<span class="txt"><b>Timer manuale</b></span>${ui('next')}</button>
    <button class="wide rise" style="--i:5" data-act="own">${t({ icon: 'steps' })}<span class="txt"><b>Programma personalizzato</b></span>${ui('next')}</button></div>
    <button class="version" id="version" data-act="version" hidden></button>
  </div>`;
  drawVersion();
  setVisit();
}
/* Cambia il tipo di settimana senza ridisegnare, così la linguetta scorre. */
function setVisit() {
  $('seg').dataset.v = visit ? '1' : '';
  $('seg').querySelectorAll('button').forEach(b => { const on = !!b.dataset.v === visit; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  view.querySelectorAll('[data-sub]').forEach(n => { n.textContent = visit ? n.dataset.subVisit : n.dataset.sub; });
  view.querySelector('.home').classList.toggle('visit', visit);
  drawToday();
  const hi = $('helloTxt'), txt = visit ? 'Il sorvegliante è con noi! Quale adunanza prepariamo?' : 'Quale adunanza prepariamo?';
  if (hi._t !== txt) {
    const first = !hi.textContent; scrivi(hi, txt);
    if (!first && !calm()) hi.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.22,.8,.24,1)' });
  }
}
/* Gesto fatto da solo: poi l'icona torna pronta, così il passaggio del mouse la fa muovere di nuovo. */
function playOnce(n) {
  n.classList.remove('draw', 'play'); void n.offsetWidth; n.classList.add('play');
  clearTimeout(n.playDone); n.playDone = setTimeout(() => n.classList.remove('play'), 2200);
}
/* Ogni tanto le icone fanno il loro gesto, una dopo l'altra come un'onda. */
setInterval(() => {
  if (screen !== 'home' || document.hidden) return;
  view.querySelectorAll('.card .tile, .wide .tile').forEach((n, i) => setTimeout(() => {
    playOnce(n);
  }, i * 260));
}, 9000);

/* ================= PROGRAMMA DA COMPILARE ================= */
/* Orario proposto: l'ultimo usato, se non è già passato; poi quello abituale; altrimenti il prossimo quarto d'ora. */
function proposedStart(id, usual) {
  if (!usual) return null;
  const now = Sync.now(), good = t => t && todayAt(t) > now - 5 * 60000;
  const last = (settings.starts || {})[id], q = 15 * 60000;
  return good(last) ? last : good(usual) ? usual : fmtClock(Math.ceil((now + 5 * 60000) / q) * q);
}
function openSheet(id, from = null) {
  const tpl = TEMPLATES[id], proposed = from ? from.start : proposedStart(id, tpl.start), kept = tpl.own && Array.isArray(settings.mio) ? settings.mio : [];
  D = {
    id, tpl, start: proposed, proposed, cong: from && from.cong, showMissing: false,
    items: tpl.own ? (kept.length ? kept.map(x => (x.song ? { kind: 'song', label: 'Cantico', custom: true, number: x.number || null } : ownPart(x.min, x.name, x.icon))) : [ownPart(), ownPart()]) : tpl.items.map(x => x.block ? { block: x.block, parts: Array.from({ length: DEFAULT_PARTS[x.block] }, () => newPart(x.block)) }
      : x.song ? { kind: 'song', label: x.song, g: x.g, number: null }
      : { kind: 'part', title: x.t, section: x.s || null, icon: x.icon, g: x.g || x.s, numbered: x.num, free: x.free, flex: x.flex, counsel: !!x.counsel, asks: !!x.counsel, min: x.m }),
  };
  screen = 'sheet';
  render();
}


/* Elenco piatto, con la numerazione continua della Guida. */
function sheetItems() {
  let n = 0, own = 0;
  return D.items.flatMap(x => x.block ? x.parts : [x]).map(it => {
    if (it.custom && it.kind !== 'song') { it.auto = 'Timer ' + ++own; it.title = (it.name || '').trim() || it.auto; }
    if (it.numbered) { it.num = ++n; if (it.generic) it.title = (it.name || '').trim() || 'Parte ' + n; }
    return it;
  });
}

/* Cosa manca, nell'ordine in cui appare sullo schermo: [chiave, descrizione]. */
function missing() {
  const out = [], all = sheetItems();
  if (D.start !== null && !/^\d\d:\d\d$/.test(D.start)) out.push(['start', 'orario di inizio']);
  if (D.tpl.own && !all.some(x => x.kind === 'part')) out.push(['add', 'almeno un timer']);
  for (const x of D.items) {
    if (x.block) {
      x.parts.forEach(p => { if (!p.min) out.push(['i' + all.indexOf(p), `minuti della parte ${p.num}`]); });
    } else if (x.kind === 'song') {
      continue;      // il numero è facoltativo: senza, si vede il simbolo
    } else if (!x.min) out.push(['i' + all.indexOf(x), x.title ? `minuti di «${x.title}»` : 'minuti']);
  }
  return out;
}

const minutesHTML = (val, name) => `<span class="mins"><input class="field" data-min inputmode="decimal" maxlength="6" value="${editDur(Math.round((val || 0) * 60))}" aria-label="Minuti: ${esc(name)} (anche con i secondi, come 8:30)"><span class="unit">min</span></span>`;
const hasAdvice = it => it.section === 'efficaci' || !!it.asks;

/* Riga del programma personalizzato: si trascina dalle due lineette, si toglie con la X. */
function ownHTML(it, i) {
  const song = it.kind === 'song', what = song ? 'cantico' : it.title;
  return `<div class="row mine" data-k="i${i}" data-i="${i}"><button class="grip" data-grip aria-label="Sposta ${esc(what)}: trascina, oppure usa le frecce su e giù" title="Trascina per spostare">${ICONS.grip}</button>${song ? tile(it) : `<button class="pickicon" data-act="icon" data-i="${i}" aria-label="Cambia l’icona di ${esc(what)}" title="Cambia icona">${tile(it)}</button>`}
    <span class="name">${song ? 'Cantico' : `<input class="field text" data-name value="${esc(it.name || '')}" placeholder="${esc(it.auto)}" maxlength="60" autocomplete="off" aria-label="Nome di ${esc(it.auto)}, facoltativo">`}</span>
    ${song ? `<span class="mins"><input class="field" data-song placeholder="n." inputmode="numeric" maxlength="3" value="${it.number || ''}" aria-label="Numero del cantico, facoltativo"></span>` : minutesHTML(it.min, it.title)}
    <button class="away" data-act="dropown" data-i="${i}" aria-label="Togli ${esc(what)}" title="Togli">${ICONS.close}</button></div>`;
}
function lineHTML(it, i) {
  if (it.custom) return ownHTML(it, i);
  const inSection = !!(it.section || it.g === 'vita');
  const head = inSection && it.kind !== 'song' ? '' : tile(it);
  if (it.kind === 'song') return `<div class="row" data-k="i${i}" data-i="${i}">${head}<span class="name">${it.label}</span>
    <span class="mins"><input class="field" data-song placeholder="n." inputmode="numeric" maxlength="3" value="${it.number || ''}" aria-label="Numero del ${it.label.toLowerCase()}"></span></div>`;
  const name = it.generic ? `<span class="own"><span>${it.num}.</span><input class="field text" data-name value="${esc(it.name || '')}" placeholder="Nome della parte" maxlength="60" autocomplete="off" aria-label="Nome della parte ${it.num}, facoltativo"></span>` : esc(itemName(it));
  return `<div class="row ${hasAdvice(it) ? 'advised' : ''}" data-k="i${i}" data-i="${i}">${head}<span class="name">${name}${it.flex ? '<small id="studyNote"></small>' : ''}</span>
    ${hasAdvice(it) ? optionHTML('beside', it.counsel, it.section) : ''}${minutesHTML(it.min, it.title)}</div>`;
}

function renderSheet() {
  const all = sheetItems();
  const groups = [];
  const add = (g, html) => {
    const last = groups[groups.length - 1];
    if (last && last.g === g) last.html += html; else groups.push({ g, html });
  };
  for (const x of D.items) {
    if (x.block) {
      const b = x.block;
      x.parts.forEach(p => add(b, lineHTML(p, all.indexOf(p))));
      const last = x.parts[x.parts.length - 1];
      add(b, `<div class="row parts">${x.parts.length < MAX_PARTS ? `<button class="addpart" data-act="addpart" data-b="${b}">${ui('plus')}Aggiungi una parte</button>` : ''}${last ? `<button class="delpart" data-act="delpart" data-i="${all.indexOf(last)}">${ui('bin')}Togli la parte ${last.num}</button>` : ''}</div>`);
    } else add(x.g || 'unico', lineHTML(x, all.indexOf(x)));
  }
  if (D.tpl.own) groups.push({ g: 'aggiungi', html: `<div class="row parts own-add" data-k="add"><button class="addpart" data-act="addown">${ui('plus')}Aggiungi timer</button><button class="addpart" data-act="addown" data-v="song">${ui('plus')}Aggiungi cantico</button>${all.length > 2 || all.some(x => x.min || x.name) ? `<button class="delpart" data-act="clearown">${ui('bin')}Svuota</button>` : ''}</div>` });
  if (prep.hidden || prep.classList.contains('out')) {      // la finestra nasce dalla scheda scelta
    clearTimeout(prep.t);
    prep.className = (D.tpl.items.some(x => x.block) ? 'enter' : 'enter slim') + (D.tpl.own ? ' own-prog' : '');
    prep.innerHTML = `<section class="prep" role="dialog" aria-modal="true" aria-labelledby="prepT" tabindex="-1">
      <header class="prep-top"><div class="prep-head"><button class="back" data-act="cancel" aria-label="Torna all’inizio" title="Torna all’inizio">${ICONS.prev}</button><h2 id="prepT">${esc(D.tpl.name)}</h2><div class="prep-tiles" aria-hidden="true">${openCard ? openCard.tiles.map(t => t.html).join('') : ''}</div></div>
        <div class="prep-when">${D.tpl.own ? '' : `<label class="when" data-k="start"><small>Inizio</small><input class="hero-time" type="time" id="start" value="${D.start}" aria-label="Orario di inizio"></label>`}
          <div class="line-up" id="lineUp" aria-hidden="true"></div><div class="when end" id="endBox"><small>${D.tpl.own ? 'In tutto' : 'Fine'}</small><b id="sheetEnd"></b></div></div></header>
      <div class="prep-body"></div>
      <div class="foot"><div class="info" id="sheetInfo" aria-live="polite"></div><button class="btn main" data-act="prepare">${D.tpl.own ? 'Prepara il programma' : 'Prepara l’adunanza'}</button></div></section>`;
    prep.hidden = false;
    document.querySelector('.top').inert = view.inert = true;
    prep.fresh = true;
    prep.t = setTimeout(() => prep.classList.remove('enter'), 1500);
    prep.firstElementChild.focus({ preventScroll: true });
  }
  const body = prep.querySelector('.prep-body'), scroll = body.scrollTop;
  body.innerHTML = `<div class="sheet">
    ${D.tpl.items.some(x => x.block) ? '<p class="page-head rise">Copia i minuti dalla Guida per l’adunanza. Nomi delle parti e numeri dei cantici sono facoltativi.</p>' : D.tpl.own ? '<p class="page-head rise">Metti in fila i tuoi timer: durante l’adunanza si va avanti uno dopo l’altro. Resta salvato per la prossima volta.</p>' : ''}
    ${groups.map(({ g, html }, i) => SECTIONS[g]
      ? `<section class="group sec rise" style="--i:${i + 1}"><div class="group-head draw ${g}">${ui(SECTIONS[g].icon)}<span>${SECTIONS[g].name}</span></div>${html}</section>`
      : `<section class="group rise" style="--i:${i + 1}">${html}</section>`).join('')}
  </div>`;
  body.scrollTop = scroll;
  refreshSheet();
  if (prep.fresh) { prep.fresh = false; morphPrep(true); }
}
/* Posizione della scheda e dei suoi simboli, per far nascere da lì la finestra. */
function cardPose(node) {
  const tiles = [...node.querySelectorAll('.art .tile')].filter(n => n.offsetWidth > 9).map(n => {
    const r = n.getBoundingClientRect(), copy = n.cloneNode(true);
    copy.classList.remove('draw', 'play', 'visitor');
    return { html: copy.outerHTML, x: r.left + r.width / 2, y: r.top + r.height / 2, w: n.offsetWidth };
  });
  return { node, box: node.getBoundingClientRect(), tiles, win: innerWidth + 'x' + innerHeight };
}
const px = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
/* La scheda diventa la finestra (o la finestra torna scheda), con i simboli che vanno al loro posto. */
function morphPrep(open) {
  const c = openCard, box = prep.firstElementChild;
  if (!c || !c.node.isConnected || c.win !== innerWidth + 'x' + innerHeight || calm()) return 0;
  box.querySelectorAll('.card-txt').forEach(n => n.remove());
  prep.querySelectorAll('.prep, .prep-top, .prep-tiles .tile, .prep-body, .foot').forEach(n => n.getAnimations().forEach(a => a.cancel()));
  box.classList.remove('morph');
  const z = box.getBoundingClientRect(), time = { duration: open ? 520 : 400, easing: 'cubic-bezier(.32,.72,0,1)', fill: 'both' };
  const way = (from, to) => (open ? [from, to] : [to, from]);      // dalla scheda alla finestra, o al contrario
  box.style.setProperty('--pw', z.width + 'px'); box.classList.add('morph');
  const an = box.animate(way({ ...px(c.box), borderRadius: '24px' }, { ...px(z), borderRadius: '32px' }), time);
  an.pause(); an.currentTime = open ? 0 : time.duration - .01;
  const poses = [...box.querySelectorAll('.prep-tiles .tile')].map((n, i) => {
    const r = n.getBoundingClientRect(), t = c.tiles[i];
    return [n, { translate: `${t.x - r.left - r.width / 2}px ${t.y - r.top - r.height / 2}px`, scale: `${t.w / n.offsetWidth}` }];
  });
  an.currentTime = 0; an.play();
  poses.forEach(([n, far]) => n.animate(way(far, { translate: '0px 0px', scale: '1' }), time));
  /* prima se ne vanno le scritte della scheda, poi arrivano quelle della finestra: mai sovrapposte */
  box.querySelectorAll('.back, h2, .prep-when, .prep-body, .foot').forEach(n => n.animate(way({ opacity: 0 }, { opacity: 1 }), { duration: open ? 200 : 90, delay: open ? 190 : 0, fill: 'both' }));
  const label = c.node.querySelector('.txt').cloneNode(true);
  label.classList.add('card-txt'); label.style.width = c.box.width + 'px'; label.style.top = c.node.querySelector('.art').offsetHeight + 'px';
  box.append(label);
  label.animate(open ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], { duration: open ? 110 : 160, delay: open ? 0 : 230, fill: 'both' }).onfinish = () => { if (open) label.remove(); };
  c.node.style.opacity = 0;
  if (open) an.onfinish = () => { an.cancel(); box.classList.remove('morph'); };
  return time.duration;
}
/* Annullata: torna nella scheda. Confermata: vola al suo posto e diventa il programma a fianco del timer. */
function closePrep(fly) {
  if (prep.hidden || /out|fly/.test(prep.className)) return;
  clearTimeout(prep.t);
  document.querySelector('.top').inert = view.inert = false;
  const box = prep.firstElementChild, gone = () => { prep.hidden = true; prep.className = ''; prep.innerHTML = ''; if (openCard) openCard.node.style.opacity = ''; };
  if (calm()) return gone();
  const slim = prep.classList.contains('slim') ? ' slim' : '';      // la misura non cambia mentre si chiude
  if (!fly) {
    prep.className = 'out' + slim;
    const ms = morphPrep(false);
    if (!ms) box.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.95) translateY(10px)' }], { duration: 240, fill: 'both' });
    prep.t = setTimeout(gone, ms || 240);
    return;
  }
  box.getAnimations().forEach(a => a.cancel()); box.classList.remove('morph');
  const a = box.getBoundingClientRect(), prog = view.querySelector('.prog'), place = prog.offsetWidth ? prog : $('stage'), z = place.getBoundingClientRect();
  const easing = 'cubic-bezier(.5,.05,.15,1)';
  box.style.setProperty('--pw', a.width + 'px');
  prep.className = 'fly' + slim;
  [...box.children].forEach(n => n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }));
  box.animate([px(a), px(z)], { duration: 640, easing, fill: 'both' });
  box.animate([{ opacity: 1 }, { opacity: 1, offset: .72 }, { opacity: 0 }], { duration: 900, fill: 'forwards' });
  place.animate([{ opacity: 0 }, { opacity: 0, offset: .68 }, { opacity: 1, offset: .74 }, { opacity: 1 }], { duration: 900 });
  if (place === prog) $('pList').querySelectorAll('.item').forEach((n, i) => n.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: 560 + i * 35, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'backwards' }));
  prep.t = setTimeout(gone, 900);
}

function refreshSheet() {
  const miss = missing(), keys = new Set(miss.map(x => x[0]));
  prep.querySelectorAll('[data-k]').forEach(n => n.classList.toggle('missing', D.showMissing && keys.has(n.dataset.k)));
  let info = '', end = '', note = 'Si accorcia da solo se serve';
  if (miss.length) info = D.showMissing ? `Da inserire: ${miss[0][1]}` : '';
  else if (D.start !== null) {
    const m = newMeeting(), p = project({ meeting: m, run: newRun('ready', 0, null) }, m.startAt);
    const study = m.items.find(x => x.flex);
    end = fmtClock(p.end);
    if (study && p.flex < study.sec) note = `Durerà <b>${fmtMin(p.flex)}</b> per finire in orario`;
  }
  if (D.tpl.own) { const sec = sheetItems().reduce((t, x) => t + (x.kind === 'song' ? SONG_SEC : Math.round((x.min || 0) * 60)), 0); end = sec ? (sec >= 3600 ? `${Math.floor(sec / 3600)}h ${pad(Math.floor(sec % 3600 / 60))}` : fmtMin(sec)) : ''; }
  $('sheetInfo').innerHTML = info;
  if (D.tpl.own) $('sheetEnd').textContent = end || '0 min'; else rollDigits($('sheetEnd'), end || '--:--');
  $('endBox').classList.toggle('wait', !end);
  /* ogni parte occupa la riga quanto dura; quelle senza minuti restano sbiadite */
  const bar = $('lineUp'), all = sheetItems();
  while (bar.childElementCount > all.length) bar.lastChild.remove();
  while (bar.childElementCount < all.length) { const n = document.createElement('i'); n.style.setProperty('--i', bar.childElementCount); n.style.flexGrow = 0; bar.append(n); }
  void bar.offsetWidth;
  all.forEach((it, i) => {
    const n = bar.children[i], song = it.kind === 'song', min = song ? 3 : (it.min || 0) + (it.counsel && it.min ? 1 : 0);
    n.className = `tile ${it.section || itemIcon(it)} ${song || min ? '' : 'empty'}`;
    n.style.flexGrow = min || 3;
  });
  if ($('studyNote')) $('studyNote').innerHTML = note;
}
/* Una riga si apre quando si aggiunge e si chiude quando si toglie. */
function grow(row, close) {
  if (!row || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const shut = { height: 0, minHeight: 0, paddingTop: 0, paddingBottom: 0, opacity: 0, overflow: 'hidden' };
  const open = { height: row.offsetHeight + 'px', minHeight: 0, opacity: 1, overflow: 'hidden' };
  row.animate(close ? [open, shut] : [shut, open], { duration: close ? 210 : 320, easing: 'cubic-bezier(.22,.8,.24,1)', fill: close ? 'forwards' : 'none' });
}
function focusKey(key) {
  const n = prep.querySelector(`[data-k="${key}"]`);
  if (!n) return;
  n.scrollIntoView({ block: 'center' });
  const f = n.querySelector('.mins .field, .hero-time') || n.querySelector('.field') || n.querySelector('button');
  if (f) { f.focus(); if (f.select) f.select(); }
}

function finalItems() {
  return sheetItems().map(it => it.kind === 'song'
    ? { kind: 'song', label: it.label, number: it.number, custom: it.custom }
    : { kind: 'part', section: it.section, icon: it.icon, num: it.num, title: it.title.trim() || 'Timer', auto: it.auto, generic: it.generic, sec: Math.round(it.min * 60), counsel: it.counsel, asks: it.asks, flex: it.flex });
}

function newMeeting() {
  const items = finalItems(), startAt = D.start !== null ? todayAt(D.start) : null;
  const elastic = items.some(x => x.flex), whole = D.tpl.long || MEETING_SEC;
  return {
    tpl: D.id, title: D.tpl.name, startAt, items,
    targetAt: startAt && elastic ? startAt + whole * 1000 : null,
    endAt: startAt && startAt + (elastic ? whole : sumSec(items)) * 1000,
  };
}

/* La scaletta resta com'è per la prossima volta, anche se si torna indietro. */
function keepOwn() { settings.mio = sheetItems().map(x => (x.kind === 'song' ? { song: true, number: x.number } : { name: x.name || '', min: x.min, icon: x.icon })); }

function prepare() {
  const miss = missing();
  if (miss.length) { D.showMissing = true; refreshSheet(); focusKey(miss[0][0]); return; }
  if (D.start !== null && D.start !== D.proposed && !D.cong) {
    settings.starts = { ...settings.starts, [D.id]: D.start };
    saveSettings();
  }
  if (D.tpl.own) { keepOwn(); saveSettings(); }
  S.meeting = newMeeting();
  S.last = null;
  goReady(0);
  D = null; screen = 'live';
  push(); render();
  if (canArrange && screenSet().conPrepara) arrangeScreen(true, true);      // solo se l'ha acceso chi usa questo computer
}

/* Chiude l'adunanza: l'iPad torna all'orologio. Si può ancora riprendere, se è stato uno sbaglio. */
const isTimer = () => isManual(S);
async function endMeeting() {
  if ((isTimer() ? S.run.phase === 'item' : S.run.phase !== 'done') && !await askClose()) return;
  if (!S.run) return;                 // già terminata dal telefono
  Live.end(S, Sync.now());
  screen = 'home';
  push(); render();
}
/* Conferma di chiusura: lo schermo del podio, dal tempo che corre all'orologio. */
async function askClose() {
  const t = $('stTime');
  return await openDialog(`<div class="podio" data-c="${$('stage').dataset.c || ''}" aria-hidden="true"><b>${t.querySelector('svg') ? ICONS.song : esc(t.textContent)}</b><b>${fmtClock(Sync.now())}</b></div>
    <h2>${isTimer() ? 'Chiudere il timer?' : 'Chiudere l’adunanza?'}</h2><p>Sul podio torna l’orologio.</p>
    <div class="dlg-foot"><button class="btn" data-r="no">Annulla</button><button class="btn danger" data-r="yes" autofocus>Chiudi</button></div>`, null, d => d.classList.add('ask')) === 'yes';
}
function resumeLast() {
  S.meeting = S.last.meeting; S.run = S.last.run; S.last = null;
  screen = 'live';
  push(); render();
}

const digits = v => v.replace(/\D/g, '');

/* ================= COMANDI DURANTE L'ADUNANZA ================= */
const goReady = i => Live.ready(S, i, Sync.now());
const mainInfo = () => Live.info(S);
const prevIndex = () => Live.prev(S), nextIndex = () => Live.next(S);
function goTo(i, restart = false) {
  if (!Live.free(S, Sync.now())) return;
  Live.goTo(S, i, Sync.now(), restart);
  push(); render();
}
let lastPress = 0;
function mainAction() {
  if (S.run.phase === 'done' || Date.now() - lastPress < 700 || !Live.free(S, Sync.now())) return;   // evita il doppio clic
  lastPress = Date.now();
  if (!Live.skips(S, Sync.now()) && Live.wrongStart(S, Sync.now())) { askStart(); return; }
  Live.main(S, Sync.now());
  push(); render();
}
async function askStart() {
  const real = Live.wrongStart(S, Sync.now()), set = fmtClock(S.meeting.startAt);
  const res = await openDialog(`<h2>${tile({ icon: 'timer' }, 'draw play')}A che ora è iniziata?</h2>
    <p>L’inizio era impostato alle <b>${set}</b>, ma sembra iniziata verso le <b>${fmtClock(real)}</b>. Da questo orario il programma calcola il ritardo e l’ora di fine.</p>
    <div class="dlg-foot"><button class="btn left" data-r="no" autofocus>Annulla</button><button class="btn" data-r="keep">Lascia ${set}</button><button class="btn main" data-r="fix">Alle ${fmtClock(real)}</button></div>`);
  if (!['fix', 'keep'].includes(res) || !Live.wrongStart(S, Sync.now())) return;      // annullato, o già avviata dal telefono
  if (res === 'fix') Live.setStart(S, real);
  Live.main(S, Sync.now());
  push(); render();
}

/* ---------- programma a destra ----------
   Minuti e numeri si cambiano nella riga. Un clic sul nome apre, lì sotto, il resto: nome, consigli, passa a questa parte. */
let openRow = null;
const isRunning = i => S.run.phase === 'item' && S.run.index === i;
const canAdvise = it => it.kind !== 'song' && (it.section === 'efficaci' || it.asks || it.counsel);
function moreHTML(it, i, at) {
  const own = it.generic ? `<input class="field text" data-f="name${i}" placeholder="Nome della parte" maxlength="60" autocomplete="off" aria-label="Nome: ${esc(it.auto || 'parte ' + it.num)}">` : '';
  const check = isRunning(i) && it.flex != null || it.used != null && it.done ? '' : canAdvise(it) ? optionHTML('advice', it.counsel, it.section) : it.flex != null && S.meeting.targetAt ? optionHTML('flex', it.flex, it.section || it.icon) : '';
  const go = isRunning(i) ? '' : it.timer
    ? `<button class="btn small" data-act="part" data-i="${i}" data-v="resume">${ui('undo')}Riprendi<span data-left></span></button><button class="btn small" data-act="part" data-i="${i}" data-v="go">Ricomincia</button>`
    : i === at ? '' : `<button class="btn small" data-act="part" data-i="${i}" data-v="go">${it.kind === 'song' ? 'Vai al cantico' : 'Vai a questa parte'}${ui('next')}</button>`;
  return own + check + (go && `<div class="go-part">${go}</div>`);
}
/* Sotto il nome: i consigli, o di quanto si è accorciato lo studio. */
function subText(it, i, p) {
  if (it.done || it.kind === 'song') return '';
  if (it.flex && p && p.flex && p.flex < it.sec) return isRunning(i) ? `<b>invece di ${fmtMin(it.sec)}</b>` : `<b>accorciato a ${fmtMin(p.flex)}</b>`;
  return '';      // i consigli hanno la loro riga, sotto
}
function fieldValue(n) {
  const f = n.dataset.f, i = Number(f.replace(/\D/g, '')), it = S.meeting.items[i];
  if (f === 'start') return fmtClock(S.meeting.startAt);
  if (f.startsWith('name')) return /^(Parte|Timer) \d+$/.test(it.title) ? '' : it.title;
  return it.kind === 'song' ? String(Live.value(S, i) || '') : editDur(Live.sec(S, i));
}
/* Si ridisegna solo se cambia, senza disturbare chi sta scrivendo. */
function fillList(html) {
  const list = $('pList'), f = document.activeElement, typing = list.contains(f) && f.matches('input') ? { f: f.dataset.f, v: f.value } : null;
  if (!list.firstChild || fillList.html !== html) {
    fillList.html = html; list.innerHTML = html;
    const n = typing && list.querySelector(`[data-f="${typing.f}"]`);
    if (n) { n.focus(); n.value = typing.v; if (n.type !== 'time') n.setSelectionRange(99, 99); }
  }
  syncList();
}
function syncList() {
  const list = $('pList'), p = project(S, Sync.now());
  list.querySelectorAll('input').forEach(n => { if (n !== document.activeElement && n.value !== fieldValue(n)) n.value = fieldValue(n); });
  list.querySelectorAll('[data-sub-of]').forEach(n => {
    const i = Number(n.dataset.subOf), t = subText(S.meeting.items[i], i, p);
    if (n.h !== t) { n.h = t; n.innerHTML = t; }
  });
  const c = list.querySelector('.more [data-check]'), it = S.meeting.items[openRow];
  if (c && it) c.setAttribute('aria-pressed', !!(canAdvise(it) ? it.counsel : it.flex));
  const left = list.querySelector('[data-left]');
  if (left && it && it.timer) left.textContent = ' · ' + fmtRemaining(it.sec + (it.timer.extra || 0) - elapsedSec(it.timer, Sync.now()));
}
/* Mentre una riga si apre o si chiude, l'evidenziazione resta attaccata alla parte in corso. */
function holdGlow() {
  const end = performance.now() + 420, g = $('pGlow');
  g.style.transition = 'none';
  const step = () => { if (!g.isConnected) return; placeGlow(); if (performance.now() < end) requestAnimationFrame(step); else g.style.transition = ''; };
  step();
}
/* Apre o chiude il resto di una parte, sotto la sua riga. */
function toggleRow(i) {
  const old = $('pList').querySelector('.more');
  if (openRow === i || !$('pList').querySelector(`.item [data-i="${i}"]`)) {
    openRow = null;
    if (!old) return;
    grow(old, true); old.parentNode.classList.remove('open'); holdGlow();
    setTimeout(() => { if (screen === 'live') render(); }, calm() ? 0 : 200);
    return;
  }
  openRow = i; render();
  const more = $('pList').querySelector('.more');
  if (!more) return;
  grow(more); holdGlow();
  setTimeout(() => more.isConnected && more.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 330);
}
/* Quello che si scrive nel programma vale dopo un attimo, o subito con Invio e uscendo dalla casella. */
function saveField(t) {
  clearTimeout(saveField.t);
  if (!t.isConnected || !S.meeting || isTimer()) return;
  const f = t.dataset.f, i = Number(f.replace(/\D/g, '')), it = S.meeting.items[i], v = t.value.trim();
  if (v === fieldValue(t)) return;
  if (f === 'start') {
    if (!/^\d\d:\d\d$/.test(v)) return;
    Live.setStart(S, todayAt(v));
    settings.starts = { ...settings.starts, [S.meeting.tpl]: v };
    saveSettings();
  } else if (f.startsWith('name')) it.title = v || it.auto || 'Parte ' + it.num;
  else if (it.kind !== 'song' && !parseDur(v)) return;      // senza minuti resta quello di prima
  else Live.edit(S, i, it.kind === 'song' ? Number(v) : parseDur(v) / 60);
  push(); render();
}
/* Finito il cantico il tasto si trasforma: da «Parte successiva» ad «Avvia». */
function becomesStart(go, width) {
  lastPress = Date.now();      // chi stava premendo «Parte successiva» non deve avviare per sbaglio
  if (calm() || !go.offsetWidth) return;
  go.animate([{ width: width + 'px' }, { width: go.offsetWidth + 'px' }], { duration: 650, easing: 'cubic-bezier(.22,.8,.24,1)' });
  go.animate([{ transform: 'none' }, { transform: 'scale(1.09)', offset: .55 }, { transform: 'none' }], { duration: 750, delay: 350, easing: 'ease-in-out' });
  go.lastChild.animate([{ opacity: 0, transform: 'translateY(90%)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: 150, fill: 'backwards', easing: 'cubic-bezier(.22,.8,.24,1)' });
}
function renderLive() {
  const solo = isTimer();
  if (!$('stage') || renderLive.solo !== solo) {
    renderLive.key = null; renderLive.solo = solo;
    const side = (act, label) => `<button class="key ${act}" data-act="${act}">${ui(act)}<span><small>${label}</small><b></b></span></button>`;
    view.innerHTML = `<div class="live"><section class="stage rise" id="stage">
        <div class="stage-head" id="stHead"></div>
        <div class="dial"><div class="ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="track" cx="100" cy="100" r="94"/><circle class="arc" id="arc" cx="100" cy="100" r="94" pathLength="100"/>${solo ? '<g class="knob" id="knob"><circle cx="194" cy="100" r="8"/></g>' : ''}</svg>
          <div class="dial-in" id="dialIn"><div class="song-tag" id="stSong"></div><div class="stage-time" id="stTime"></div><div class="stage-info" id="stInfo"></div></div></div></div>
        <div class="bar" id="bar">${solo ? '' : side('prev', 'Precedente')}<button class="go" id="go"><i></i><span></span></button>${solo ? '<button class="go end" data-act="finish"><i></i><span>Termina</span></button>' : side('next', 'Successiva')}</div></section>
      <section class="prog rise" style="--i:2"><div class="prog-head"><b id="pTitle"></b><span id="pEnd"></span></div>${solo ? '<div class="prog-list" id="manual"></div>' : '<div class="prog-list"><div id="pGlow"></div><div id="pList"></div></div>'}</section></div>`;
    if (solo) { ManualPanel.mount($('manual'), tweak, mainAction, $('stHead')); dragRing(); }
  }
  const r = S.run, items = S.meeting.items, done = r.phase === 'done';
  const mi = done ? null : mainInfo();
  const side = (act, i) => {
    const b = $('bar').querySelector('.' + act), it = items[i];
    b.disabled = !it;
    b.title = it ? (it.kind === 'song' ? itemName(it) : it.title) : '';
    b.querySelector('b').textContent = it ? (it.kind === 'song' ? itemName(it) : it.title) : '–';
  };
  if (!solo) { side('prev', prevIndex()); side('next', nextIndex()); }
  const go = $('go'), was = go.textContent && go.offsetWidth, wasIcon = go.dataset.icon;
  $('bar').classList.toggle('singing', !!mi && mi.icon === 'skip' || Live.running(S));      // la parte dopo è già nel tasto al centro; mentre corre c'è solo il tasto grande
  go.dataset.icon = mi ? mi.icon : 'end';
  $('go').dataset.act = mi ? 'main' : 'home';
  $('go').classList.toggle('stop', !!mi && mi.icon === 'stop'); $('go').classList.toggle('pause', !!mi && mi.icon === 'pause');
  const label = mi ? mi.label : 'Chiudi';      // nelle finestre strette resta solo il verbo
  $('go').lastChild.innerHTML = `<span class="full">${esc(label)}</span><span class="short">${esc(/^Avvia (?!consigli)/.test(label) ? 'Avvia' : label)}</span>`;
  if (wasIcon === 'skip' && go.dataset.icon === 'play') becomesStart(go, was);
  if (!solo) $('pTitle').textContent = 'Programma';
  if (solo) return renderTimer();
  const at = done ? -1 : shownIndex(S), early = at > r.index;      // durante il cantico, ma con la parte dopo già in vista
  if (openRow != null && !items[openRow]) openRow = null;
  const startRow = S.meeting.startAt && !S.meeting.begun ? `<label class="item">${tile({ icon: 'timer' })}<span class="name">Inizio</span><input class="field time" type="time" data-f="start" aria-label="Orario di inizio"></label>` : '';
  fillList(startRow + items.map((it, i) => {
    const inCounsel = r.phase === 'counsel' && r.index === i, cur = i === at && !inCounsel, song = it.kind === 'song', name = song ? it.label || 'Cantico' : itemName(it), past = it.done && it.used != null;
    const right = song ? `<span class="mins"><input class="field" data-song data-f="no${i}" placeholder="n." inputmode="numeric" maxlength="3" autocomplete="off" aria-label="Numero: ${esc(name)}"></span>`
      : past ? `<span class="dur ${it.used > it.limit ? 'over' : ''}">${fmtDur(it.used)} su ${fmtDur(it.limit)}</span>`
      : `<label class="mins"><input class="field" data-min data-f="min${i}" inputmode="decimal" maxlength="6" autocomplete="off" aria-label="Minuti: ${esc(name)} (anche con i secondi, come 8:30)"><span class="unit">min</span></label>`;
    const more = openRow === i ? moreHTML(it, i, at) : '';
    return `<div class="part ${more ? 'open' : ''}"><div class="item ${cur ? 'cur' : it.done || i < at ? 'done' : ''}" ${cur ? 'aria-current="step"' : ''}>
      <button class="open-row" data-act="edit" data-i="${i}" aria-expanded="${!!more}">${tile(it)}<span class="name">${esc(name)}${song ? '' : `<small data-sub-of="${i}"></small>`}</span></button>${right}</div>${more ? `<div class="more">${more}</div>` : ''}</div>`
      // i consigli sono una tappa: si vedono nel programma e «Successiva» non li salta
      + (it.counsel && !song ? `<div class="part step-counsel"><div class="item ${inCounsel && !early ? 'cur' : (r.index > i || done) ? 'done' : ''}" ${inCounsel && !early ? 'aria-current="step"' : ''}><span class="open-row">${tile(it, 'mini')}<span class="name">Consigli</span></span><span class="dur">1 min</span></div></div>` : '');
  }).join(''));
  const key = r.phase + r.index + waitingCounsel(r) + early, before = renderLive.key;
  let song = null;
  if (before !== key) {
    renderLive.key = key;
    if (early && before === r.phase + r.index + waitingCounsel(r) + false) song = $('stTime').getBoundingClientRect();
    const c = $('pList').querySelector('.cur');
    if (c) {
      c.scrollIntoView({ block: 'nearest' });
      playOnce(c.querySelector('.tile'));
    }
    if (!song) $('dialIn').animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.22,.8,.24,1)' });
  }
  renderLive.early = early;
  tickLive();
  if (song) songFlies(song, $('stSong').firstChild, [$('stTime'), $('stInfo'), $('stHead')]);
}
/* ================= TIMER MANUALE =================
   Una schermata sola: a sinistra l'anello, a destra i minuti. In avanti i minuti non servono: il pannello esce e il timer prende tutto lo spazio. */
function tweak(fn, send = true) {
  if (!isTimer()) return;
  fn(S);
  if (send) push();
  render();
}
function renderTimer() {
  const phase = S.run.phase, it = S.meeting.items[0], stop = phase === 'stop';
  ManualPanel.update($('manual'), S);
  $('pTitle').textContent = phase === 'item' ? 'Prossimo timer' : 'Durata';
  $('stage').classList.toggle('running', phase === 'item');
  const next = Manual.waiting(S), end = $('bar').querySelector('.end'), say = next ? 'Avvia ' + fmtMin(next) : 'Termina';
  $('bar').classList.toggle('stopped', stop || !!next); end.classList.toggle('then', !!next);      // timer già preparato: un tasto lo fa partire
  scrivi(end.lastChild, say);
  const ready = phase === 'ready' && !it.up;
  $('knob').style.transform = `rotate(${Math.min(60, it.sec / 60) * 6}deg)`;
  $('stage').classList.toggle('ready', phase === 'ready'); $('stage').classList.toggle('set', ready); $('stage').classList.toggle('still', stop);
  if (renderLive.key && renderLive.key !== phase && !calm()) {
    const spring = { duration: 600, easing: 'cubic-bezier(.3, 1.45, .5, 1)' };
    if (phase === 'item') {      // parte: un'onda esce dall'anello
      $('stTime').animate([{ transform: 'scale(.9)' }, { transform: 'none' }], spring);
      const w = document.createElement('i'); w.className = 'wave'; $('arc').closest('.ring').prepend(w);
      w.onanimationend = () => w.remove();
    } else $('stTime').animate([{ transform: stop ? 'scale(1.08)' : 'translateY(14px)', opacity: stop ? 1 : 0 }, { transform: 'none', opacity: 1 }], spring);
    $('go').animate([{ transform: 'scale(.92)' }, { transform: 'none' }], spring);
  }
  renderLive.key = phase;
  const m = { min: Math.round(it.sec / 60), up: !!it.up };
  if (JSON.stringify(m) !== JSON.stringify(settings.manual)) { settings.manual = m; clearTimeout(renderTimer.t); renderTimer.t = setTimeout(saveSettings, 600); }
  tickLive();
}
/* Da fermo, i minuti si scelgono anche trascinando il pallino lungo l'anello: un giro = 60 minuti. */
function dragRing() {
  const ring = $('arc').closest('.ring');
  const at = e => {
    const b = ring.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2;
    return { far: Math.hypot(x, y) / (b.width / 2), min: Math.round((Math.atan2(x, -y) * 30 / Math.PI + 60) % 60) };
  };
  const can = () => isTimer() && S.run.phase === 'ready' && !S.meeting.items[0].up;
  let on = false;
  ring.onpointerdown = e => {
    const p = at(e);
    if (!can() || p.far < .78 || p.far > 1.14) return;
    on = true; ring.setPointerCapture(e.pointerId); $('stage').classList.add('drag'); move(e, true);
  };
  const move = (e, first) => {
    if (!on || !can()) return;
    const now = S.meeting.items[0].sec / 60;
    let { min } = at(e);
    if (!first) { if (now > 45 && min < 15) min = 60; else if (now < 15 && min > 45) min = 1; }      // non salta da 60 a 1
    min = min || (now > 30 ? 60 : 1);
    if (min !== now) tweak(st => Manual.setMin(st, min), false);
  };
  ring.onpointermove = e => { ring.classList.toggle('grab', can() && Math.abs(at(e).far - .96) < .18); move(e); };
  ring.onpointerup = ring.onpointercancel = () => { if (!on) return; on = false; $('stage').classList.remove('drag'); push(); };
}

/* L'evidenziazione scorre fino alla parte in corso. */
function placeGlow() {
  if (!$('pGlow')) return;
  const c = $('pList').querySelector('.cur'), g = $('pGlow').style;
  g.opacity = c ? 1 : 0;
  if (c) { g.transform = `translateY(${c.offsetTop}px)`; g.height = c.offsetHeight + 'px'; }
}

/* Aggiornamento continuo, senza ridisegnare tutto. */
function tickLive() {
  if (screen !== 'live' || !$('stage')) return;
  const v = deriveView(S, Sync.now());
  if (!isTimer() && S.run.phase !== 'done' && renderLive.early !== shownIndex(S) > S.run.index) return renderLive();      // il cantico cede il posto alla parte dopo
  const set = (id, html) => { const n = $(id); if (n.dataset.h !== html) { n.dataset.h = html; n.innerHTML = html; } };
  const head = (it, name = itemName(it)) => `<div class="swap">${tile(it, 'draw play')}<span>${esc(name)}</span></div>`;
  let left = 100;      // quanto resta dell'anello
  let h = '', time = '', info = '', color = '';
  switch (v.kind) {
    case 'precount':
      h = head({ icon: 'timer' }, 'L’adunanza inizia tra'); time = fmtDur(Math.ceil(v.remaining)); break;
    case 'song': left = 0; if (v.number) h = head({ kind: 'song' }, 'Cantico'); time = v.number ? String(v.number) : `<span class="solo-song">${ICONS.song}</span>`; break;
    case 'ready': h = v.counsel ? head(v.item, 'Consigli') : head(v.item); time = fmtDur(v.duration); info = v.song != null ? 'Prossima parte' : 'Pronto a partire'; break;
    case 'manual':
      time = fmtDur(v.duration); info = v.item.up ? 'Senza limite di tempo' : 'Scegli la durata';
      left = v.item.up ? 0 : Math.min(100, v.duration / 36); break;
    case 'timer':
      h = v.counsel ? head(v.item, 'Consigli') : head(v.item);
      left = v.left; time = v.text; color = v.color;
      info = v.still ? 'In pausa' : isTimer() && Manual.waiting(S) ? 'Poi ' + fmtMin(Manual.waiting(S)) : v.remaining <= 0 ? 'Tempo superato' : v.item.flex && v.duration < v.item.sec ? 'Accorciato per finire in orario' : ''; break;
    case 'done': h = head({ icon: 'timer' }, 'Adunanza conclusa'); time = fmtClock(Sync.now()); break;
  }
  set('stSong', v.kind === 'ready' && v.song != null ? `<span>${ICONS.song}Cantico ${v.song || ''}</span>` : '');
  if (!isTimer()) set('stHead', h); if (isTimer()) rollDigits($('stTime'), time, S.run.phase === 'item'); else set('stTime', time); $('stTime').style.setProperty('--n', time[0] === '<' ? 4 : Math.max(4, time.length)); set('stInfo', info);
  $('stage').classList.toggle('song', v.kind === 'song');
  $('arc').style.strokeDasharray = left + ' 200';
  $('arc').style.opacity = left ? 1 : 0;
  if ($('stage').dataset.c !== color) $('stage').dataset.c = color;
  const p = project(S, Sync.now());
  let txt = '';
  if (p) {
    const min = Live.wrongStart(S, Sync.now()) ? 0 : Math.round(Math.abs(p.drift) / 60);      // orario non ancora sistemato: non è un ritardo
    const over = S.meeting.targetAt && !Live.wrongStart(S, Sync.now()) ? Math.round((p.end - S.meeting.targetAt) / 60000) : 0;      // lo studio non basta più a recuperare
    txt = `Fine prevista alle ${fmtClock(p.end)}` + (over > 0 ? ` · <span class="late">${over} min oltre l’orario</span>` : min ? ` · <span class="${p.drift > 0 ? 'late' : ''}">${min} min di ${p.drift > 0 ? 'ritardo' : 'anticipo'}</span>` : '');
  }
  if (isTimer()) txt = ''; else syncList();
  set('pEnd', txt);
  placeGlow();
}
setInterval(tickLive, 200);

/* ================= DISEGNO E EVENTI ================= */
function render() {
  const from = render.screen, up = screen === 'live' && isTimer() && !!S.meeting.items[0].up;
  if (up) showList = false;
  if (screen === 'live' && !(S.meeting && S.run)) screen = 'home';
  document.body.dataset.screen = screen === 'live' ? 'live' : 'home';      // la preparazione sta sopra la schermata iniziale
  document.body.classList.toggle('show-list', showList);
  document.body.classList.toggle('solo', screen === 'live' && isTimer());
  document.body.classList.toggle('up', up);
  if (screen === 'sheet' && D) { if (!view.querySelector('.home')) renderHome(); renderSheet(); }
  else if (screen === 'live') renderLive();
  else { screen = 'home'; if (from !== 'sheet' || !view.querySelector('.home')) renderHome(); }
  if (screen !== 'sheet' && (screen === 'live' || !prep.classList.contains('settings'))) closePrep(screen === 'live');      // le impostazioni restano aperte
  if (from !== screen) {            // schermata nuova: ingresso animato
    render.screen = screen;
    if (screen === 'live' || (screen === 'home' && from !== 'sheet')) {
      view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
      clearTimeout(render.t); render.t = setTimeout(() => view.classList.remove('enter'), 1400);
      if (screen === 'home') view.scrollTop = 0;
    }
  }
  $('btnHome').dataset.act = 'home';      // sempre in alto a sinistra
  $('btnHome').title = isTimer() ? 'Chiudi il timer e torna all’inizio' : 'Chiudi l’adunanza e torna all’inizio';
  $('btnHome').setAttribute('aria-label', $('btnHome').title);
  const name = screen === 'live' ? S.meeting.title : '';
  const brand = name ? `<span>${esc(name)}</span>` : logo() + '<span class="word">SplitTime</span>';
  if (render.brand !== brand) { render.brand = brand; $('brand').innerHTML = brand; }
  $('listTxt').textContent = showList ? 'Timer' : isTimer() ? 'Minuti' : 'Programma';
}

document.addEventListener('click', async e => {
  if (e.target.closest('dialog')) return;
  if (screen === 'sheet') {
    const check = e.target.closest('[data-check]');
    if (check) {
      const it = sheetItems()[check.closest('[data-i]').dataset.i];
      it.counsel = !it.counsel; check.setAttribute('aria-pressed', it.counsel); refreshSheet(); return;
    }
  }
  if (screen === 'live' && openRow != null && e.target.closest('.more [data-check]')) {
    const it = S.meeting.items[openRow];
    Live.edit(S, openRow, null, !(canAdvise(it) ? it.counsel : it.flex));
    push(); render(); return;
  }
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const v = b.dataset.v;
  switch (b.dataset.act) {
    case 'ipad': showAddress(); break;
    case 'phone': showPhones(); break;
    case 'list': showList = !showList; render(); break;
    case 'home': endMeeting(); break;
    case 'visit': visit = !!v; setVisit(); break;
    case 'resume': resumeLast(); break;
    case 'forget': {
      const row = b.closest('.last');
      S.last = null; push();
      row.classList.add('gone'); grow(row, true);
      setTimeout(() => row.remove(), calm() ? 0 : 230); break;
    }
    case 'manual':
      Manual.open(S, settings.manual);      // si riparte dall'ultima scelta
      screen = 'live'; push(); render(); break;
    case 'pick': if (openCard) openCard.node.style.opacity = ''; openCard = cardPose(b); openSheet(b.dataset.id + (visit ? '-sorv' : '')); break;
    case 'own': openCard = null; openSheet('mio'); break;
    case 'today': { const m = todayMeeting(); if (!m) { drawToday(); break; } openCard = null; openSheet(m.kind + (visit ? '-sorv' : ''), { start: m.time, cong: m.cong }); break; }
    case 'cong': showSettings(); break;
    case 'setclose': closeSettings(); break;
    case 'arrange': arrangeScreen(); break;
    case 'addcong': if (congList.length < CONG_MAX) { congList.push({ name: '', infra: { day: 3, time: '19:00' }, festivo: { day: 0, time: '10:00' } }); saveCongs(); drawSettings(); prep.querySelectorAll('.cong-name')[congList.length - 1].focus(); } break;
    case 'delcong': congList.splice(+b.dataset.c, 1); saveCongs(); drawSettings(); break;
    case 'version': showVersion(); break;
    case 'addown': {
      if (D.items.length >= OWN_MAX) break;
      const p = v === 'song' ? { kind: 'song', label: 'Cantico', custom: true, number: null } : ownPart();
      D.items.push(p); render();
      const key = 'i' + sheetItems().indexOf(p);
      grow(prep.querySelector(`[data-k="${key}"]`)); focusKey(key); break;
    }
    case 'icon': {
      const p = sheetItems()[b.dataset.i];
      const pick = await openDialog(`<h2>Scegli l’icona</h2><div class="icons">${OWN_ICONS.map(k => `<button class="${k === p.icon ? 'sel' : ''}" data-r="${k}" aria-label="${ICON_NAMES[k]}" aria-pressed="${k === p.icon}" title="${ICON_NAMES[k]}">${tile({ icon: k })}</button>`).join('')}</div>
        <div class="dlg-foot"><button class="btn" data-r="">Annulla</button></div>`, null, d => { d.classList.add('ask', 'iconpick'); const s = d.querySelector('.sel'); if (s) s.focus(); });
      if (pick && D && OWN_ICONS.includes(pick)) { p.icon = pick; keepOwn(); saveSettings(); render(); const t = prep.querySelector(`.row[data-i="${b.dataset.i}"] .pickicon`); if (t) { t.focus(); playOnce(t.querySelector('.tile')); } }
      break;
    }
    case 'dropown': {
      const p = sheetItems()[b.dataset.i], row = b.closest('.row');
      b.disabled = true; row.classList.add('gone'); grow(row, true);
      setTimeout(() => { if (D) { D.items = D.items.filter(x => x !== p); render(); } }, calm() ? 0 : 210); break;
    }
    case 'clearown': D.items = [ownPart(), ownPart()]; render(); focusKey('i0'); break;
    case 'cancel': if (D && D.tpl.own) { keepOwn(); saveSettings(); } D = null; screen = 'home'; render(); break;
    case 'addpart': {
      const blk = D.items.find(x => x.block === b.dataset.b), p = newPart(blk.block);
      blk.parts.push(p); render();
      const key = 'i' + sheetItems().indexOf(p);
      grow(prep.querySelector(`[data-k="${key}"]`)); focusKey(key); break;
    }
    case 'delpart': {
      const p = sheetItems()[b.dataset.i];
      b.disabled = true;
      const row = prep.querySelector(`.row[data-i="${b.dataset.i}"]`);
      row.classList.add('gone');
      setTimeout(() => grow(row, true), calm() ? 0 : 140);
      setTimeout(() => {
        if (!D) return;
        D.items.forEach(x => { if (x.block) x.parts = x.parts.filter(o => o !== p); });
        render();
      }, calm() ? 0 : 340);
      break;
    }
    case 'prepare': prepare(); break;
    case 'main': mainAction(); break;
    case 'finish': if (Live.free(S, Sync.now())) { Manual[Manual.waiting(S) ? 'startNext' : 'finish'](S, Sync.now()); push(); render(); } break;
    case 'prev': goTo(prevIndex()); break;
    case 'next': if (!Live.running(S)) goTo(nextIndex()); break;
    case 'edit': toggleRow(Number(b.dataset.i)); break;
    case 'part': openRow = null; goTo(Number(b.dataset.i), v === 'go'); break;
  }
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.matches('[data-song]')) t.value = digits(t.value);
  if (t.matches('[data-min]')) t.value = durChars(t.value);
  if (t.closest('#pList')) { clearTimeout(saveField.t); saveField.t = setTimeout(saveField, t.matches('[data-song]') ? 500 : 1200, t); return; }
  if (!D || t.closest('dialog')) return;
  if (t.id === 'start') D.start = t.value;
  else {
    const row = t.closest('[data-i]');
    if (!row) return;
    const it = sheetItems()[row.dataset.i];
    if (t.matches('[data-title]')) it.title = t.value;
    else if (t.matches('[data-name]')) it.name = /^\s*(Parte \d+)?\s*$/.test(t.value) ? '' : t.value;
    else if (t.matches('[data-song]')) it.number = Number(t.value) || null;
    else { const s = parseDur(t.value); it.min = s ? Math.min(MAX_MIN * 60, s) / 60 : null; }
  }
  refreshSheet();
});
document.addEventListener('focusout', e => { if (e.target.matches('#pList input')) saveField(e.target); });
document.addEventListener('focusin', e => { if (e.target.matches('[data-min], [data-song]')) e.target.select(); });
document.addEventListener('keydown', e => {
  const dlg = document.querySelector('dialog');
  if (dlg) return;
  if (prep.classList.contains('settings') && e.key === 'Escape' && !document.querySelector('dialog')) { closeSettings(); return; }
  if (screen === 'sheet' && e.key === 'Escape') { if (D.tpl.own) { keepOwn(); saveSettings(); } D = null; screen = 'home'; render(); return; }
  if (screen === 'sheet' && e.key === 'Enter' && e.target.matches('input')) {   // Invio = campo successivo
    e.preventDefault();
    const f = [...prep.querySelectorAll('.sheet input, [data-act=prepare]')].filter(x => x === e.target || !x.matches('[data-name]'));
    const n = f[f.indexOf(e.target) + 1];
    if (n) n.focus();
  }
  if (screen === 'live' && e.target.matches('#pList input')) {
    const t = e.target;
    if (e.key === 'Enter') {      // Invio conferma; dopo il numero di un cantico passa al cantico successivo
      e.preventDefault(); saveField(t);
      const f = [...$('pList').querySelectorAll('[data-song]')], n = t.matches('[data-song]') && f[f.findIndex(x => x.dataset.f === t.dataset.f) + 1];
      if (n) n.focus(); else document.activeElement.blur();
    } else if (e.key === 'Escape') { t.value = fieldValue(t); t.blur(); }
    else if (t.matches('[data-min]') && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      t.value = editDur(clampSec(Math.max(60, parseDur(t.value) + (e.key === 'ArrowUp' ? 60 : -60))));
      t.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return;
  }
  if (screen === 'live' && e.key === 'Escape' && openRow != null) { toggleRow(openRow); return; }
  if (screen === 'live' && e.code === 'Space') {
    e.preventDefault();
    if (document.activeElement) document.activeElement.blur();
    if (!e.repeat) mainAction();
  }
});

/* ---------- spostare un timer nella scaletta ----------
   Si prende dalle lineette: la riga segue il dito e le altre si fanno da parte. Con la tastiera: frecce su e giù. */
function moveOwn(from, to) {
  if (to < 0 || to >= D.items.length || from === to) return;
  D.items.splice(to, 0, ...D.items.splice(from, 1)); render();
}
prep.addEventListener('keydown', e => {
  const g = e.target.closest('[data-grip]'), by = { ArrowUp: -1, ArrowDown: 1 }[e.key];
  if (!g || !by) return;
  e.preventDefault();
  const i = Number(g.closest('.row').dataset.i), to = Math.max(0, Math.min(D.items.length - 1, i + by));
  moveOwn(i, to); prep.querySelector(`.mine[data-i="${to}"] .grip`).focus();
});
prep.addEventListener('pointerdown', e => {
  const g = e.target.closest('[data-grip]');
  if (!g || e.button) return;
  e.preventDefault();
  const row = g.closest('.row'), rows = [...prep.querySelectorAll('.mine')], from = rows.indexOf(row), box = prep.querySelector('.prep-body'), y0 = e.clientY, s0 = box.scrollTop;
  const mid = rows.map(n => n.offsetTop + n.offsetHeight / 2), h = row.offsetHeight;
  let to = from, y = y0, live = true;
  row.classList.add('held'); g.setPointerCapture(e.pointerId);
  const place = () => {
    const d = y - y0 + box.scrollTop - s0, at = mid[from] + d;
    row.style.transform = `translateY(${d}px)`;
    to = mid.filter((m, i) => i !== from && m < at).length;
    rows.forEach((n, i) => { if (i !== from) n.style.transform = i > from && i <= to ? `translateY(${-h}px)` : i < from && i >= to ? `translateY(${h}px)` : ''; });
  };
  const roll = () => {      // vicino ai bordi l'elenco scorre
    if (!live) return;
    const b = box.getBoundingClientRect(), v = y < b.top + 40 ? -6 : y > b.bottom - 40 ? 6 : 0;
    if (v) { box.scrollTop += v; place(); }
    requestAnimationFrame(roll);
  };
  g.onpointermove = ev => { y = ev.clientY; place(); };
  g.onpointerup = g.onpointercancel = () => { live = false; g.onpointermove = g.onpointerup = g.onpointercancel = null; if (to !== from) moveOwn(from, to); else { rows.forEach(n => { n.style.transform = ''; }); row.classList.remove('held'); } };
  roll();
});

/* ================= CONGREGAZIONI =================
   Nome, giorno e ora delle due adunanze. All'apertura si propone quella di oggi:
   la prima che non è iniziata da più di mezz'ora. Il nome si vede solo qui, mai sul podio. */
const DAYS = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const KINDS = { infra: 'Infrasettimanale', festivo: 'Fine settimana' };
const CONG_MAX = 4;
const congs = () => (Array.isArray(settings.cong) ? settings.cong : []).filter(c => c && c.infra && c.festivo);
function todayMeeting() {
  const now = Sync.now(), day = new Date(now).getDay(), all = [];
  congs().forEach((c, i) => Object.keys(KINDS).forEach(k => {
    const m = c[k];
    if (+m.day === day && /^\d\d:\d\d$/.test(m.time || '')) all.push({ cong: (c.name || '').trim() || 'Congregazione ' + (i + 1), kind: k, time: m.time, at: todayAt(m.time) });
  }));
  return all.filter(m => now < m.at + 30 * 60000).sort((a, b) => a.at - b.at)[0] || null;
}
function drawToday() {
  const box = $('today');
  if (!box) return;
  const m = todayMeeting(), key = m ? [m.cong, m.kind, m.time, visit].join('|') : '';
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  if (!m) { box.innerHTML = ''; return; }
  const t = x => tile(x, 'draw'), icons = m.kind === 'infra' ? [t({ section: 'tesori' }), t({ section: 'efficaci' }), t({ section: 'vita' }), ...(visit ? [t({ icon: 'guest' })] : [])]
    : [t({ icon: visit ? 'guest' : 'talk' }), t({ icon: 'book' })];
  const art = `<span class="today-art">${icons.join('')}</span>`;
  box.innerHTML = `<button class="wide today rise" data-act="today">${art}<span class="txt"><b>Oggi alle ${esc(m.time)} · ${KINDS[m.kind]}</b><small>${esc(m.cong)}${visit ? ' · con il sorvegliante' : ''}</small></span><span class="btn main">Prepara</span></button>`;
}
setInterval(() => { if (screen === 'home' && prep.hidden) drawToday(); }, 30000);

/* ================= IMPOSTAZIONI =================
   Pannello come la preparazione dell'adunanza: Schermo e Congregazioni. */
const dayHTML = (i, k, v) => `<select class="field pick" data-c="${i}" data-k="${k}" data-p="day" aria-label="Giorno: ${KINDS[k]}">${DAYS.map((d, n) => `<option value="${n}"${+v === n ? ' selected' : ''}>${d}</option>`).join('')}</select>`;

/* ---------- Sistema lo schermo ----------
   Forma (dove stanno i posti) e cosa c'è in ogni posto. Zoom = la finestra della riunione. */
const Q = [[0, 0, 50, 50], [50, 0, 50, 50], [0, 50, 50, 50], [50, 50, 50, 50]];
const FORMS = {
  due: { n: 2, name: 'Metà e metà', spots: [[0, 0, 50, 100], [50, 0, 50, 100]], where: ['A sinistra', 'A destra'] },
  'due-grande': { n: 2, name: 'Uno più largo', spots: [[0, 0, 66.67, 100], [66.67, 0, 33.33, 100]], where: ['Largo, a sinistra', 'Stretto, a destra'] },
  'due-righe': { n: 2, name: 'Sopra e sotto', spots: [[0, 0, 100, 50], [0, 50, 100, 50]], where: ['Sopra', 'Sotto'] },
  grande: { n: 3, name: 'Grande a sinistra', spots: [[0, 0, 50, 100], [50, 0, 50, 50], [50, 50, 50, 50]], where: ['Grande, a sinistra', 'In alto a destra', 'In basso a destra'] },
  'grande-destra': { n: 3, name: 'Grande a destra', spots: [[50, 0, 50, 100], [0, 0, 50, 50], [0, 50, 50, 50]], where: ['Grande, a destra', 'In alto a sinistra', 'In basso a sinistra'] },
  colonne: { n: 3, name: 'Tre colonne', spots: [[0, 0, 33.33, 100], [33.33, 0, 33.34, 100], [66.67, 0, 33.33, 100]], where: ['A sinistra', 'Al centro', 'A destra'] },
  quattro: { n: 4, name: 'Quattro quarti', spots: Q, where: ['In alto a sinistra', 'In alto a destra', 'In basso a sinistra', 'In basso a destra'] },
};
const FEWER = { 1: [[0, 0, 100, 100]], 2: FORMS.due.spots, 3: FORMS.grande.spots };
const formsOf = n => Object.keys(FORMS).filter(f => FORMS[f].n === n);
const APPS = { zoom: 'Riunione Zoom', jw: 'JW Library', splittime: 'SplitTime' };
const OLD_LAYOUTS = { jw: ['jw', 'zoom', 'splittime'], zoom: ['zoom', 'jw', 'splittime'], splittime: ['splittime', 'zoom', 'jw'], colonne: ['zoom', 'jw', 'splittime'] };
function screenSet() {
  const c = { forma: 'grande', posti: ['jw', 'zoom', 'splittime'], apri: true, conPrepara: false, altri: {}, ...(settings.schermo || {}) };
  if (!settings.schermo || !settings.schermo.posti) {      // impostazione della 1.1.7: solo la disposizione
    const old = (settings.schermo || {}).layout;
    if (OLD_LAYOUTS[old]) { c.posti = OLD_LAYOUTS[old].slice(); c.forma = old === 'colonne' ? 'colonne' : 'grande'; }
  }
  delete c.layout;
  if (!FORMS[c.forma]) c.forma = 'grande';
  c.posti = c.posti.slice(0, FORMS[c.forma].n);
  while (c.posti.length < FORMS[c.forma].n) c.posti.push('');
  return c;
}
const saveScreen = c => { settings.schermo = c; saveSettings(); };
const appName = (c, id) => APPS[id] || c.altri[id] || '';
const shortName = (c, id) => id === 'splittime' ? 'Split<wbr>Time' : id === 'zoom' ? 'Riunione<wbr> Zoom' : esc(appName(c, id));
/* Dove va davvero ogni programma: un posto vuoto non lascia un buco, chi resta si allarga (come fa il motore). */
function realSpots(form, posti) {
  let places = FORMS[form].spots;
  const chosen = [...new Set(posti.slice(0, places.length).filter(Boolean))];
  if (chosen.length < places.length) places = FEWER[chosen.length] || [];
  return chosen.map((p, i) => [p, places[i]]);
}
function layHTML(c, form, mark = -1) {
  const box = ([x, y, w, h]) => `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
  if (mark >= 0) return `<span class="lay">${FORMS[form].spots.map((r, i) => `<i class="${i === mark ? 'mark' : ''}" style="${box(r)}"></i>`).join('')}</span>`;
  const posti = form === c.forma ? c.posti : realSpots(c.forma, c.posti).map(([id]) => id);      // le altre forme: con i programmi di adesso
  return `<span class="lay">${FORMS[form].spots.map((r, i) => { const id = posti[i]; return `<i class="${!id ? 'empty' : APPS[id] ? id : 'other'}" style="${box(r)}">${id ? `<b>${shortName(c, id)}</b>` : ''}</i>`; }).join('')}</span>`;
}
function spotHTML(c, i) {
  const id = c.posti[i], known = Object.keys(APPS).concat(Object.keys(c.altri));
  return `<div class="row spot">${layHTML(c, c.forma, i)}<span class="name">${FORMS[c.forma].where[i]}</span>
    <select class="field pick" data-spot="${i}" aria-label="Cosa mettere: ${FORMS[c.forma].where[i]}">
      ${known.map(k => `<option value="${esc(k)}"${k === id ? ' selected' : ''}>${esc(appName(c, k))}</option>`).join('')}
      <option value=""${!id ? ' selected' : ''}>Niente</option>
      <option value="+">Altro programma aperto…</option>
    </select></div>`;
}
function screenGroup(c) {
  return `<section class="group sec rise" style="--i:1"><div class="group-head set-screen">${ui('screen')}<span>Schermo</span></div>
    <p class="set-note">Scegli dove mettere i programmi. Poi basta premere «Sistema schermo», in alto.</p>
    <div class="seg count" role="radiogroup" aria-label="Quanti programmi" data-v="${FORMS[c.forma].n - 2}">${[2, 3, 4].map(n => `<button type="button" role="radio" data-count="${n}" aria-checked="${FORMS[c.forma].n === n}" class="${FORMS[c.forma].n === n ? 'on' : ''}">${n} programmi</button>`).join('')}</div>
    <div class="forms" role="radiogroup" aria-label="Disposizione">${formsOf(FORMS[c.forma].n).map(f => `<button type="button" role="radio" data-form="${f}" aria-checked="${c.forma === f}">${layHTML(c, f)}<span class="lname">${FORMS[f].name}</span></button>`).join('')}</div>
    <div class="spots">${FORMS[c.forma].spots.map((_, i) => spotHTML(c, i)).join('')}</div>
    <div class="row"><span class="tile-gap"></span><span class="name">Apri Zoom e JW Library se sono chiusi<small>Di Zoom si sistema solo la riunione: quando ci entri, va al suo posto da sola.</small></span>${optionHTML('open', c.apri, 'tesori', 'data-open')}</div>
    <div class="row"><span class="tile-gap"></span><span class="name">Sistema lo schermo anche con «Prepara»<small>Quando prepari l’adunanza, lo schermo si sistema da solo. Vale solo per questo computer.</small></span>${optionHTML('open', c.conPrepara, 'tesori', 'data-withprep')}</div>
  </section>`;
}
const SAY = {
  manca: n => `${n} non è installato su questo computer.`,
  chiuso: n => `${n} è chiuso: aprilo e premi di nuovo.`,
  lento: n => `${n} ci mette tanto ad aprirsi: quando è pronto, premi di nuovo.`,
  intero: n => `${n} è a schermo intero: non lo tocco. Se lo vuoi in un posto, esci dallo schermo intero e premi di nuovo.`,
  riunione: () => 'Quando entri nella riunione di Zoom, la sistemo da sola.',
  altro: n => `${n} è sull’altro schermo: lì non lo tocco. Se lo vuoi qui, trascinalo su questo schermo e premi di nuovo.`,
};
/* Zoom aperto ma senza riunione: si aspetta la riunione (fino a 5 minuti) e poi si sistema tutto una volta sola. */
let meetingWait = null;
function waitMeeting() {
  clearInterval(meetingWait);
  const end = Date.now() + 5 * 60000;
  meetingWait = setInterval(async () => {
    if (Date.now() > end) return clearInterval(meetingWait);
    try {
      const r = await (await fetch('/api/sistema', { method: 'POST', body: '{"controlla":true}' })).json();
      if (r.riunione) { clearInterval(meetingWait); arrangeScreen(false); }
    } catch (e) {}
  }, 3000);
}
function setInfo(t) { const n = $('setInfo'); if (n) n.textContent = t; }
/* Dal tasto in alto: la scritta del tasto dice a che punto è; se serve fare qualcosa, una finestra lo spiega. */
function arrangeLabel(t) { const n = $('btnArrange'); if (n) { n.querySelector('.txt').textContent = t; n.classList.toggle('busy', t !== 'Sistema schermo'); } }
async function arrangeScreen(open = true, quiet = false) {
  const b = $('setGo'), c = screenSet();
  if (b) b.disabled = true;
  const top = !prep.classList.contains('settings');
  if (top) { arrangeLabel('Sistemo…'); $('btnArrange').disabled = true; }
  setInfo(c.apri && open ? 'Sistemo lo schermo… se devo aprire Zoom ci vuole qualche secondo.' : 'Sistemo lo schermo…');
  let r = {};
  try { r = await (await fetch('/api/sistema', { method: 'POST', body: JSON.stringify({ forma: c.forma, posti: c.posti, apri: c.apri && open }) })).json(); } catch (e) { r = { error: 'errore' }; }
  if (b) b.disabled = false;
  const notes = r.error ? [r.error === 'windows' ? 'Funziona sui computer con Windows.' : 'Non è riuscito: riprova.']
    : c.posti.filter(id => id && r[id] && r[id] !== 'ok').map(id => SAY[r[id]] && SAY[r[id]](appName(c, id))).filter(Boolean);
  setInfo(notes.length ? notes.join(' ') : 'Fatto: tutto al suo posto.');
  if (top) {
    $('btnArrange').disabled = false;
    arrangeLabel(notes.length ? 'Sistema schermo' : 'Sistemato');
    clearTimeout(arrangeLabel.t); arrangeLabel.t = setTimeout(() => arrangeLabel('Sistema schermo'), 2500);
    if (notes.length && open && !quiet) openDialog(`<h2>${tile({ icon: 'split' })}Sistema schermo</h2><p>${notes.map(esc).join('<br>')}</p><div class="dlg-foot"><button class="btn main" data-r="yes" autofocus>Ho capito</button></div>`, null, d => d.classList.add('ask'));
  }
  if (r.error) return;
  if (r.zoom === 'riunione') waitMeeting();
}
/* Un programma qualsiasi, scelto fra quelli aperti in questo momento. */
async function pickOther(i) {
  let list = [];
  try { list = (await (await fetch('/api/sistema', { method: 'POST', body: '{"elenco":true}' })).json()).programmi || []; } catch (e) {}
  const c = screenSet();
  const got = await openDialog(`<h2>Altro programma</h2>
    <p>${list.length ? 'Scegli fra i programmi aperti adesso. La prossima volta SplitTime lo riconosce da solo.' : 'Apri prima il programma che vuoi, poi torna qui.'}</p>
    <div class="others">${list.map(p => `<button type="button" class="other-app" data-r="${esc(p.id)}"><b>${esc(p.nome)}</b><small>${esc(p.file)}</small></button>`).join('')}</div>
    <div class="dlg-foot"><button class="btn" data-r="no" autofocus>Annulla</button></div>`, null, d => d.classList.add('ask', 'otherbox'));
  const p = list.find(x => x.id === got);
  if (p) { c.altri[p.id] = p.nome; setSpot(c, i, p.id); }
  drawSettings();
}
function setSpot(c, i, id) {
  const j = c.posti.indexOf(id);
  if (id && j >= 0 && j !== i) c.posti[j] = c.posti[i];      // già in un altro posto: si scambiano
  c.posti[i] = id;
  saveScreen(c);
}

/* ---------- Congregazioni ---------- */
function congHTML(c, i) {
  const name = c.name || 'questa congregazione';
  return `<div class="cong" data-cong="${i}">
    <div class="row cong-head">${tile({ icon: 'steps' }, 'cong-tile')}<span class="name"><input class="field text cong-name" data-c="${i}" data-p="name" maxlength="40" placeholder="Nome della congregazione" value="${esc(c.name || '')}" autocomplete="off" aria-label="Nome della congregazione"></span>
      <button class="away" data-act="delcong" data-c="${i}" aria-label="Togli ${esc(name)}" title="Togli">${ICONS.close}</button></div>
    ${Object.keys(KINDS).map(k => `<div class="row">${k === 'infra' ? tile({ section: 'tesori' }) : tile({ icon: 'talk' })}<span class="name">${KINDS[k]}</span>${dayHTML(i, k, c[k].day)}<input class="field time" type="time" data-c="${i}" data-k="${k}" data-p="time" value="${esc(c[k].time || '')}" aria-label="Ora: ${KINDS[k]}"></div>`).join('')}
  </div>`;
}
let congList = [];
/* Lingua: i nomi restano scritti nella loro lingua, così ognuno trova la sua. */
function langGroup() {
  return `<section class="group sec rise" style="--i:3"><div class="group-head set-lang">${ui('globe')}<span>Lingua</span></div>
    <p class="set-note">La lingua di SplitTime su questo computer, sul podio e sul telecomando.</p>
    <div class="langs" role="radiogroup" aria-label="Lingua">${Object.entries(LINGUE).map(([k, n]) => `<button type="button" class="lang" role="radio" data-lang="${k}" aria-checked="${k === LINGUA}" lang="${k}"><span data-tal-quale>${n}</span>${ui('check')}</button>`).join('')}</div>
  </section>`;
}
function congGroup() {
  const head = `<div class="group-head set-cong">${ui('steps')}<span>Congregazioni</span></div>`;
  if (!congList.length) return `<section class="group sec rise" style="--i:2">${head}
    <button class="cong-empty" data-act="addcong">${tile({ icon: 'steps' }, 'cong-tile')}<span class="txt"><b>Aggiungi la tua congregazione</b><small>Con giorno e ora delle adunanze, all’apertura SplitTime propone da solo quella di oggi.</small></span><span class="plus">${ui('plus')}</span></button>
  </section>`;
  return `<section class="group sec rise" style="--i:2">${head}
    <p class="set-note">All’apertura SplitTime propone da solo l’adunanza di oggi. Il nome si vede solo su questo computer.</p>
    <div class="congs">${congList.map(congHTML).join('')}</div>
    ${congList.length < CONG_MAX ? `<div class="row parts own-add"><button class="addpart" data-act="addcong">${ui('plus')}Aggiungi congregazione</button></div>` : ''}
  </section>`;
}
const saveCongs = () => { if (congList.length) settings.cong = congList; else delete settings.cong; saveSettings(); drawToday(); };

/* ---------- Pannello ---------- */
function drawSettings() {
  const body = prep.querySelector('.set-body');
  if (!body) return;
  const scroll = body.scrollTop;
  body.innerHTML = `<div class="sheet">${screenGroup(screenSet())}${congGroup()}${langGroup()}</div>`;
  if (scroll) body.scrollTop = scroll;      // toccarlo quando è in cima fa lampeggiare la barra
}
function showSettings() {
  if (!prep.hidden) return;
  congList = congs().map(c => JSON.parse(JSON.stringify(c)));
  openCard = null;
  clearTimeout(prep.t);
  prep.className = 'enter slim settings';
  prep.innerHTML = `<section class="prep" role="dialog" aria-modal="true" aria-labelledby="setT" tabindex="-1">
    <header class="prep-top"><div class="prep-head"><button class="back" data-act="setclose" aria-label="Chiudi le impostazioni" title="Chiudi">${ICONS.prev}</button><h2 id="setT">Impostazioni</h2>
      <div class="prep-tiles" aria-hidden="true">${tile({ icon: 'screen' })}${tile({ icon: 'steps' })}</div></div></header>
    <div class="prep-body set-body"></div>
    <div class="foot"><div class="info" id="setInfo" aria-live="polite"></div><button class="btn main" data-act="setclose">Fatto</button></div></section>`;
  prep.hidden = false;
  document.querySelector('.top').inert = view.inert = true;
  drawSettings();
  prep.t = setTimeout(() => prep.classList.remove('enter'), 1500);
  prep.firstElementChild.focus({ preventScroll: true });
  prep.firstElementChild.animate([{ opacity: 0, transform: 'scale(.96) translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: calm() ? 0 : 380, easing: 'cubic-bezier(.32,.72,0,1)' });
}
const closeSettings = () => { if (prep.classList.contains('settings')) closePrep(false); };
prep.addEventListener('click', e => {
  if (!prep.classList.contains('settings')) return;
  const f = e.target.closest('[data-form]'), o = e.target.closest('[data-open]');
  if (f) { const c = screenSet(); c.forma = f.dataset.form; saveScreen(c); drawSettings(); return; }
  const l = e.target.closest('[data-lang]');
  if (l) {
    if (l.dataset.lang === LINGUA) return;
    settings.lingua = l.dataset.lang;
    fetch('/api/settings', { method: 'POST', body: JSON.stringify(settings) }).finally(() => location.reload());      // telefono e tablet seguono da soli
    return;
  }
  const k = e.target.closest('[data-count]');
  if (k) {
    const c = screenSet(), n = +k.dataset.count;
    if (n === FORMS[c.forma].n) return;
    // si tengono i programmi scelti; se ne servono di più, si aggiungono quelli che SplitTime conosce
    const have = c.posti.filter(Boolean), more = ['jw', 'zoom', 'splittime', ...Object.keys(c.altri)].filter(x => !have.includes(x));
    c.forma = formsOf(n)[0];
    c.posti = have.concat(more).slice(0, n);
    while (c.posti.length < n) c.posti.push('');
    saveScreen(c); drawSettings(); return;
  }
  if (o) { const c = screenSet(); c.apri = !c.apri; saveScreen(c); o.setAttribute('aria-pressed', c.apri); return; }
  const w = e.target.closest('[data-withprep]');
  if (w) { const c = screenSet(); c.conPrepara = !c.conPrepara; saveScreen(c); w.setAttribute('aria-pressed', c.conPrepara); return; }
});
prep.addEventListener('change', e => {
  if (!prep.classList.contains('settings')) return;
  const s = e.target.closest('[data-spot]');
  if (s) {
    const i = +s.dataset.spot;
    if (s.value === '+') return pickOther(i);
    setSpot(screenSet(), i, s.value); drawSettings(); return;
  }
  const f = e.target.closest('[data-p]');
  if (!f) return;
  const c = congList[+f.dataset.c];
  if (f.dataset.p === 'name') c.name = f.value.trim();
  else c[f.dataset.k][f.dataset.p] = f.dataset.p === 'day' ? +f.value : f.value;
  saveCongs();
});

/* ================= VERSIONE E AGGIORNAMENTI =================
   Fa tutto da solo: si scarica in sottofondo e vale dalla prossima apertura. Qui si vede solo a che punto è. */
let release = null;
const RELEASE = {
  '': '', cerco: 'Controllo se c’è una versione nuova…', aggiornato: 'È la versione più recente.',
  assente: 'Senza internet non si può controllare. Il programma funziona lo stesso.', errore: 'Il controllo non è riuscito: riprova più tardi.',
  manuale: 'C’è una versione nuova, ma questa volta va installata dal sito.',
};
function drawVersion() {
  const n = $('version');
  if (!n || !release || !release.versione) return;
  n.hidden = false; n.classList.toggle('new', release.stato === 'pronto');
  n.textContent = release.stato === 'pronto' ? 'Nuova versione pronta · Tocca per aggiornare' : 'Versione ' + release.versione;
}
let loadedVersion = null;      // la versione con cui si è aperta questa pagina
async function readVersion() {
  try { release = await (await fetch('/api/versione', { cache: 'no-store' })).json(); } catch (e) { return; }
  if (loadedVersion && release.versione && release.versione !== loadedVersion) return location.reload();      // il motore è stato aggiornato
  loadedVersion = loadedVersion || release.versione;
  drawVersion();
  showNews();
  lookAtOpening();
}
/* A ogni apertura: si controlla subito e, se c'è una versione nuova, si propone. Così nessuno resta indietro.
   Mai con un'adunanza in corso, e una volta sola per apertura. */
const meetingOn = () => !!(S.meeting && S.run && S.run.phase !== 'done');
async function lookAtOpening() {
  if (lookAtOpening.done || !release || meetingOn()) return;
  lookAtOpening.done = true;
  if (release.stato !== 'pronto' && release.stato !== 'cerco') {
    try { release = await (await fetch('/api/aggiorna', { method: 'POST', body: '{}' })).json(); } catch (e) { return; }
    drawVersion();
  }
  offerUpdate();
}
function offerUpdate() {
  if (release.stato !== 'pronto' || offerUpdate.done) return;
  if (meetingOn() || screen !== 'home' || document.querySelector('dialog') || !prep.hidden) return setTimeout(offerUpdate, 5000);      // appena è libero
  offerUpdate.done = true;
  showVersion();
}
const newsHTML = () => `<ul class="news">${release.novita.map((t, i) => `<li style="--i:${i}">${ICONS.check}<span>${esc(t)}</span></li>`).join('')}</ul>`;
/* Dopo un aggiornamento, una volta sola: cosa è cambiato. Mai a metà di qualcosa: solo appena aperto, dalla pagina iniziale. */
async function showNews() {
  if (!release.versione || settings.visto === release.versione || showNews.busy) return;
  const fresh = firstRun;      // appena installato: niente da raccontare
  if (fresh || !(release.novita || []).length) { settings.visto = release.versione; saveSettings(); return; }
  if (screen !== 'home' || document.querySelector('dialog') || !prep.hidden || performance.now() > 180000) return;
  showNews.busy = true;
  settings.visto = release.versione; saveSettings();
  await openDialog(`<h2>${logo('open')}Novità di SplitTime ${esc(release.versione)}</h2>${newsHTML()}
    <div class="dlg-foot"><button class="btn main" data-r="yes" autofocus>Ho capito</button></div>`, null, d => d.classList.add('ask', 'newsbox'));
  showNews.busy = false;
}
/* Riparte subito con la versione nuova: la finestra aspetta il motore nuovo e si ricarica. */
async function updateNow(d, draw) {
  const say = t => { d.say = t; draw(d); };
  d.going = true; say('Aggiorno… ci vogliono pochi secondi.');
  let r = {};
  try { r = await (await fetch('/api/riavvia', { method: 'POST', body: '{}' })).json(); } catch (e) {}
  if (r.error) { d.going = false; return say(r.error === 'adunanza' ? 'C’è un timer in corso. Aggiorniamo quando hai finito, così il podio non si ferma.' : 'Non è riuscito: chiudi SplitTime e riaprilo.'); }
  const want = release.nuova, end = Date.now() + 45000;
  while (Date.now() < end) {
    await new Promise(ok => setTimeout(ok, 800));
    try { const v = await (await fetch('/api/versione', { cache: 'no-store' })).json(); if (v.versione === want) return location.reload(); } catch (e) {}
  }
  d.going = false; say('Ci sta mettendo troppo: chiudi SplitTime e riaprilo.');
}
async function showVersion() {
  const draw = d => {
    const ready = release.stato === 'pronto', look = d.querySelector('[data-look]');
    d.querySelector('.state').textContent = d.say || (ready ? 'Bastano pochi secondi: la finestra si ricarica da sola e ritrovi tutto com’era.' : RELEASE[release.stato] || 'Gli aggiornamenti arrivano da soli, quando c’è internet.');
    d.querySelector('.title').textContent = ready ? 'C’è un aggiornamento' : 'SplitTime ' + release.versione;
    const done = d.querySelector('[data-r]');
    done.textContent = ready ? 'Non ora' : 'Fatto'; done.classList.toggle('main', !ready);
    look.textContent = ready ? 'Aggiorna adesso' : 'Controlla adesso';
    look.classList.toggle('now', ready);
    look.disabled = release.stato === 'cerco' || !!d.going;
  };
  await openDialog(`<h2>${logo()}<span class="title"></span></h2><p class="state" aria-live="polite"></p>
    ${(release.novita || []).length ? `<details class="whatsnew"><summary>Novità di questa versione</summary>${newsHTML()}</details>` : ''}
    <button type="button" class="trial" data-trial aria-pressed="${settings.canale === 'prova'}"><span>Ricevi prima le versioni di prova<small>Solo per chi vuole provarle: lascia spento sul computer della sala.</small></span><i></i></button>
    <div class="dlg-foot"><button class="btn" data-look>Controlla adesso</button><button class="btn main" data-r="yes" autofocus>Fatto</button></div>`,
  async (e, d) => {
    const b = e.target.closest('[data-trial]');
    if (b) { const on = settings.canale !== 'prova'; if (on) settings.canale = 'prova'; else delete settings.canale; b.setAttribute('aria-pressed', on); saveSettings(); return; }
    if (!e.target.closest('[data-look]')) return;
    if (release.stato === 'pronto') return updateNow(d, draw);
    release.stato = 'cerco'; draw(d);
    try { release = await (await fetch('/api/aggiorna', { method: 'POST', body: '{}' })).json(); } catch (x) { release.stato = 'errore'; }
    if (d.isConnected) draw(d);
    drawVersion();
  }, d => { d.classList.add('ask'); draw(d); });
}

/* ================= DOVE SI VEDE IL TIMER =================
   Sull'iPad (indirizzo nella rete) oppure su un secondo schermo collegato con un cavo a questo computer. */
let urls = [], qrTablet = '', canArrange = false, monitor = null, seen = { collegati: 0, schermi: 0 };
/* Senza Chrome né Edge: finestra da spostare a mano sull'altro schermo. */
function openWindow(say) {
  monitor = window.open('/timer?schermo', 'timer-schermo', 'popup,width=960,height=540');
  say(monitor ? 'Trascina la finestra sull’altro schermo, poi fai un clic lì sopra: va a schermo intero.' : 'Il browser ha bloccato la finestra: consenti i popup per questa pagina e premi di nuovo.');
}
/* Gli schermi collegati al computer: un tocco apre il timer, un altro lo toglie. */
let monitors = null;      // ultimo elenco letto: la finestra si apre già completa
const readMonitors = async () => { try { monitors = (await (await fetch('/api/schermi')).json()).schermi; } catch (e) { monitors = null; } return monitors; };
const CHOOSE = 'Tocca lo schermo che vuoi usare: resterà impostato.';
const monText = x => x.principale ? 'Questo computer' : x.aperto ? 'Attivo · tocca per togliere' : x.fisso ? 'Impostato · tocca per riaprire' : `${x.larghezza} × ${x.altezza}`;
function screensHTML(list) {
  return `<p class="ask-screen">Su quale schermo?</p><div class="mons n${Math.min(list.length, 6)}">${list.map(x =>
    `<button class="mon" data-screen-id="${esc(x.id)}" ${x.principale ? 'disabled' : ''}>
      <span class="thumb">${x.principale ? ui('screen') : `<span class="num">${x.numero}</span><span class="mini"></span>`}<span class="done">${ICONS.check}</span></span>
      <b>${esc(x.nome)}</b><small></small></button>`).join('')}</div><p class="say" aria-live="polite"></p>`;
}
/* Cambia solo quello che è cambiato: le schede restano ferme e il passaggio si anima. */
function markScreens(box, list) {
  for (const x of list) {
    const b = box.querySelector(`[data-screen-id="${CSS.escape(x.id)}"]`), text = monText(x);
    b.classList.toggle('on', x.aperto);
    if (!x.principale) b.setAttribute('aria-pressed', x.aperto);
    scrivi(b.lastElementChild, text);
  }
  const say = box.querySelector('.say'), text = list.some(x => x.aperto) ? 'Resta impostato: la prossima volta il timer ci torna da solo.' : CHOOSE;
  if (!say.textContent || say.auto) { say.auto = true; scrivi(say, text); }
}

/* Disegni dei collegamenti: il computer a sinistra, a destra il dispositivo con dentro il tempo vero. */
const LAPTOP = '<g class="pc"><rect x="18" y="46" width="62" height="42" rx="5"/><path d="M10 94h78"/><circle cx="49" cy="67" r="9"/><path d="M49 67v-5"/></g>';
const WAVES = '<g class="waves"><path d="M98 62q6 8 0 16"/><path d="M106 56q10 14 0 28"/><path d="M114 50q14 20 0 40"/></g>';
const screenText = (x, y, size) => `<text class="mini" x="${x}" y="${y}" font-size="${size}" text-anchor="middle"></text>`;
const SCENES = {
  tablet: `${WAVES}${LAPTOP}<g class="dev"><rect class="scr" x="134" y="20" width="60" height="86" rx="9"/>${screenText(164, 69, 18)}</g>`,
  monitor: `<path class="cable" d="M80 72C112 72 88 117 118 117H168Q188 117 188 99V80"/><path class="flow" pathLength="100" d="M80 72C112 72 88 117 118 117H168Q188 117 188 99V80"/>${LAPTOP}<g class="dev"><path class="stand" d="M160 84v14M144 98h32"/><rect class="scr" x="112" y="24" width="96" height="60" rx="7"/>${screenText(160, 63, 26)}</g>`,
  remote: `${WAVES}${LAPTOP}<g class="dev"><rect class="scr" x="138" y="18" width="46" height="90" rx="10"/>${screenText(161, 56, 14)}<rect class="press" x="146" y="82" width="30" height="13" rx="6.5"/><circle class="tap" cx="161" cy="88" r="9"/></g>`,
};
const scene = kind => `<span class="scene ${kind}"><svg viewBox="0 0 216 128" aria-hidden="true">${SCENES[kind]}</svg><span class="done">${ICONS.check}</span></span>`;
/* Quello che si vede adesso sul podio, in piccolo. */
function podium() {
  const now = Sync.now(), v = deriveView(S, now);
  const text = { song: '♪ ' + (v.number || ''), ready: fmtDur(v.duration || 0), timer: v.text, precount: fmtDur(Math.ceil(v.remaining || 0)) }[v.kind] || fmtClock(now);
  return { text, color: v.color || '' };
}
function drawScenes(d) {
  const p = podium();
  d.querySelectorAll('.mini').forEach(n => { if (n.textContent !== p.text) n.textContent = p.text; });
  d.querySelectorAll('.scene, .mon').forEach(n => { if (n.dataset.c !== p.color) n.dataset.c = p.color; });
}
/* Ripete fn finché la finestra è aperta. */
function whileOpen(d, ms, fn) {
  const t = setInterval(() => { if (d.isConnected) fn(); else clearInterval(t); }, ms);
  fn();
}

async function showAddress() {
  await Promise.race([readMonitors(), new Promise(r => setTimeout(r, 600))]);      // un attimo, così si apre già completa
  if (document.querySelector('dialog[open]')) return;
  let where = settings.where || (seen.schermi && !seen.collegati ? 'monitor' : 'tablet');
  const pick = (id, name) => `<button class="pick" data-where="${id}">${scene(id)}<b>${name}</b><small></small></button>`;
  openDialog(`<h2>Dove vuoi vedere il timer?</h2>
    <div class="connect-body"><div class="picks">${pick('tablet', 'Tablet o computer')}${pick('monitor', 'Secondo schermo')}</div>
    <div class="how" id="how"></div></div>
    <div class="dlg-foot"><button class="btn main" data-r="yes" autofocus>Fatto</button></div>`,
  (e, d) => {
    const w = e.target.closest('[data-where]'), b = e.target.closest('[data-screen-id]'), say = t => { const n = d.querySelector('.say'); if (n) { n.textContent = t; n.auto = !t; } };
    if (w && w.dataset.where !== where) { where = w.dataset.where; settings.where = where; saveSettings(); d.how(); d.state(); return; }
    if (e.target.closest('[data-window]')) return openWindow(say);
    if (b && !d.busy) d.toggle(b.dataset.screenId, say);
  }, d => {
    d.classList.add('connect');
    d.how = () => {
      const box = d.querySelector('#how'), from = box.offsetHeight;
      box.innerHTML = where === 'tablet'
        ? `<div class="qr scan">${qrTablet}</div><ol class="steps"><li><span>Collega il dispositivo alla <b>stessa rete</b> di questo computer.</span></li><li><span>Inquadra il QR con la fotocamera.</span></li><li><span>Oppure scrivi nel browser, con <b>http://</b> davanti:<b class="url">${esc(urls[1] || '')}</b></span></li></ol><p class="reach" id="reach" aria-live="polite"></p>`
        : '<div id="mons"></div>';
      box.dataset.where = where;
      if (where === 'monitor') d.paint();
      d.grow(from);
    };
    /* La finestra cambia altezza con dolcezza, mai di scatto. */
    d.grow = from => {
      const box = d.querySelector('#how'), to = box.offsetHeight;
      if (from && from !== to && !calm()) box.animate([{ height: from + 'px', overflow: 'hidden' }, { height: to + 'px', overflow: 'hidden' }], { duration: 420, easing: 'cubic-bezier(.32,.72,0,1)' });
    };
    d.state = () => {
      const reach = d.querySelector('#reach'), v = seen.visita || {}, ago = Sync.now() - (v.ora || 0);
      if (reach) {
        const text = seen.collegati ? '' : ago < 120000 && v.https ? 'Un dispositivo ha provato con https: riscrivi l’indirizzo con <b>http://</b> davanti.'
          : ago < 120000 ? 'Un dispositivo è arrivato al programma: apri la pagina <b>/timer</b>.'
          : `In attesa del dispositivo. Se la pagina non si apre, controlla che sia sulla stessa rete di questo computer${urls[0] ? `, oppure prova <b>${esc(urls[0])}</b>` : ''}.`;
        if (reach.h !== text) { reach.h = text; reach.innerHTML = text; }
      }
      for (const b of d.querySelectorAll('.pick')) {
        const on = !!(b.dataset.where === 'tablet' ? seen.collegati : seen.schermi), sel = b.dataset.where === where;
        b.classList.toggle('sel', sel); b.setAttribute('aria-pressed', sel); b.classList.toggle('ok', on);
        b.querySelector('small').textContent = on ? (b.dataset.where === 'tablet' && seen.collegati > 1 ? seen.collegati + ' collegati' : 'Collegato') : b.dataset.where === 'tablet' ? 'Sulla stessa rete' : 'Con il cavo HDMI';
      }
    };
    /* Elenco degli schermi, aggiornato da solo quando si collega un cavo. */
    d.screens = async () => {
      if (d.busy) return;
      const box = d.querySelector('#how'), was = box.offsetHeight;
      await readMonitors();
      if (where === 'monitor' && !d.busy && d.isConnected && d.paint()) d.grow(was);
    };
    /* Ridisegna le schede solo se gli schermi sono cambiati: allora dice di sì. */
    d.paint = () => {
      const box = d.querySelector('#mons'), list = monitors;
      if (!box) return false;
      const html = !list ? '<div class="two"><button class="btn" data-window>Apri una finestra</button></div><p class="say" aria-live="polite"></p>'
        : list.length > 1 ? screensHTML(list)
        : '<ol class="steps alone"><li><span>Collega lo schermo al computer con il <b>cavo HDMI</b>.</span></li><li><span>Scegli <b>Estendi</b>, non «Duplica» (su Windows: tasto Windows + P).</span></li><li><span>Lo schermo comparirà qui da solo.</span></li></ol>';
      const fresh = box.h !== html;
      if (fresh) { box.h = html; box.innerHTML = html; }
      if (list && list.length > 1) markScreens(box, list);
      drawScenes(d);
      return fresh;
    };
    d.toggle = async (id, say) => {
      const x = monitors.find(y => y.id === id), open = !x.aperto, b = d.querySelector(`[data-screen-id="${CSS.escape(id)}"]`);
      d.busy = true;
      b.classList.add('wait'); b.lastElementChild.textContent = open ? 'Apro il timer…' : 'Tolgo il timer…';
      let error = '';
      try { error = (await (await fetch('/api/schermo', { method: 'POST', body: JSON.stringify({ apri: open, id }) })).json()).error; } catch (e) { error = 'motore'; }
      await readMonitors();
      for (let i = 0; open && !error && i < 16 && d.isConnected; i++) {      // la finestra impiega qualche secondo
        if (!monitors || (monitors.find(y => y.id === id) || { aperto: true }).aperto) break;
        await new Promise(r => setTimeout(r, 400)); await readMonitors();
      }
      d.busy = false;
      if (!d.isConnected) return;
      b.classList.remove('wait');
      if (error === 'browser') monitors = null;
      const was = d.querySelector('#how').offsetHeight;
      if (where === 'monitor') d.paint();
      say({ schermo: 'Questo schermo non è più collegato: controlla il cavo.', motore: 'Il programma non risponde.', browser: 'Serve Chrome o Edge. In alternativa apri una finestra e spostala a mano.' }[error] || '');
      if (where === 'monitor' && monitors) d.paint();
      d.grow(was); checkIpad();
    };
    d.how();
    whileOpen(d, 1000, () => { d.state(); checkIpad().then(() => { if (d.isConnected) d.state(); }); });
    whileOpen(d, 250, () => drawScenes(d));
    whileOpen(d, 2500, () => d.screens());
  });
}
/* Telecomando, da qualsiasi dispositivo: QR, indirizzo, codice e dispositivi già abbinati. */
async function showPhones() {
  const post = (path, data = {}) => fetch(path, { method: 'POST', body: JSON.stringify(data) }).catch(() => {});
  let known = null;
  const fill = async d => {
    let info;
    try { info = await (await fetch('/api/telefoni')).json(); } catch (e) { return; }
    const set = (sel, html) => { const n = d.querySelector(sel); if (n && n.dataset.h !== html) { n.dataset.h = html; n.innerHTML = html; } };
    set('.qr', info.qr); set('.code', [...info.codice].map((x, i) => `<i style="--i:${i}">${x}</i>`).join('')); set('.url', esc(info.indirizzo.replace(/\/tel$/, '')));
    set('.phones', info.telefoni.map(t => `<div class="line ${known && !known.includes(t.id) ? 'fresh' : ''}"><span class="name">${esc(t.nome)}<small>${t.attivo ? '<em></em>Collegato ora' : 'Non attivo'}</small></span>
      <button class="btn small" data-off="${esc(t.id)}">Scollega</button></div>`).join(''));
    d.querySelector('.hero').classList.toggle('ok', info.telefoni.some(t => t.attivo));
    known = info.telefoni.map(t => t.id);
  };
  await openDialog(`<h2>Collega un telecomando</h2><div class="connect-body"><div class="hero">${scene('remote')}</div>
    <p>Telefono, tablet o un altro computer, sulla stessa rete.</p>
    <div class="how"><div class="qr scan"></div><ol class="steps"><li><span>Inquadra il QR, oppure scrivi nel browser:<b class="url"></b></span></li><li><span>Poi scrivi questo codice:</span><div class="code" aria-label="Codice"></div></li></ol></div>
    <div class="phones"></div></div>
    <div class="dlg-foot"><button class="btn main" data-r="yes" autofocus>Fatto</button></div>`,
  async (e, d) => {
    const b = e.target.closest('[data-off]');
    if (b) { b.disabled = true; await post('/api/telefoni/togli', { id: b.dataset.off }); fill(d); checkIpad(); }
  }, async d => {
    d.classList.add('connect');
    whileOpen(d, 250, () => drawScenes(d));
    await post('/api/telefoni/nuovo');
    if (d.isConnected) whileOpen(d, 1500, () => fill(d));
  });
}
async function checkIpad() {
  const set = (id, off, txt) => {
    if ($(id).getAttribute('aria-label') !== txt) { if (id === 'ipad') $(id).title = txt; $(id).setAttribute('aria-label', txt); $(id).querySelector('.txt').textContent = txt; }
    $(id).classList.toggle('off', off);
  };
  try {
    seen = await (await fetch('/api/ipad')).json();
    const { collegati, telefoni, schermi } = seen;
    set('ipad', !collegati && !schermi, collegati + schermi > 1 ? 'Schermi collegati' : collegati || schermi ? 'Schermo collegato' : 'Collega schermo');
    set('phone', !telefoni, telefoni ? (telefoni > 1 ? telefoni + ' telecomandi' : 'Telecomando collegato') : 'Collega telecomando');
  } catch (e) { set('ipad', true, 'Schermo non collegato'); set('phone', true, 'Telecomando non collegato'); }
}

/* ================= AVVIO ================= */
let started = false;
/* Apertura: breve, e saltata del tutto se c'è un'adunanza in corso. */
const opened = Date.now();
function reveal(now) {
  const sp = $('splash');
  if (!sp || sp.going) return;
  sp.going = true;
  const still = now || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still) { sp.remove(); return; }
  setTimeout(() => {
    sp.classList.add('out');
    render.screen = null; render();
    setTimeout(() => sp.remove(), 500);
  }, Math.max(0, 1800 - (Date.now() - opened)));
}
Sync.listeners.push(st => {
  if ((st.rev || 0) < (S.rev || 0)) return;   // ignora echi vecchi
  const same = started && st.rev === S.rev, ended = S.meeting && !st.meeting;
  S = st;
  if (ended) document.querySelectorAll('dialog').forEach(d => d.close());      // terminata dal telefono
  if (!started && st.meeting && st.run && st.run.phase !== 'done' && screen === 'home') screen = 'live';
  if (S.run && S.run.paused) { S.run.paused = false; S.run.startedAt = Sync.now(); push(); }   // pausa rimasta da una versione precedente
  if (!started && isTimer() && !S.meeting.items[S.run.index]) { S.meeting = S.run = null; screen = 'home'; push(); }      // rimasto da una versione precedente
  if (!started && S.meeting && S.meeting.draft) { S.meeting = S.run = null; screen = 'home'; push(); }      // bozza di una versione precedente
  started = true;
  if (!same && screen !== 'sheet') render();
  reveal(screen === 'live');
});

(async function init() {
  $('ipadIcon').innerHTML = tile({ icon: 'screen' }, 'draw'); $('listIcon').innerHTML = ICONS.list; $('gearIcon').innerHTML = ICONS.gear; $('arrangeIcon').innerHTML = tile({ icon: 'split' }, 'draw'); $('btnHome').innerHTML = ICONS.prev; $('phoneIcon').innerHTML = tile({ icon: 'remote' }, 'draw');
  $('splashIcon').innerHTML = logo('open');
  setTimeout(() => reveal(), 2500);      // anche se il motore non risponde
  try { settings = await (await fetch('/api/settings')).json() || {}; } catch (e) {}
  firstRun = !Object.keys(settings).length;
  if (!settings.lingua) { settings.lingua = linguaDi(navigator.languages); saveSettings(); }      // la prima volta: quella di Windows
  avviaLingua(settings.lingua);
  try { ({ urls, qr: qrTablet, schermo: canArrange } = await (await fetch('/api/info')).json()); } catch (e) {}
  render();
  Sync.connect();
  checkIpad(); readVersion(); Sync.onOpen = readVersion;
  setInterval(checkIpad, 3000); setInterval(readVersion, 60000);
})();
