'use strict';
/* Lingue di SplitTime.
   Le scritte dell'app restano in italiano nel codice; ogni lingua ha un dizionario (frase italiana → traduzione)
   in lingue/xx.js, più qualche schema per le frasi con dentro un numero o un nome.
   Le pagine si traducono da sole mentre si disegnano: il resto del programma non se ne accorge. */
const LINGUE = { it: 'Italiano', en: 'English' };
const DIZ = {};        // DIZ.en = { 'Avvia': 'Start', … }
const SCHEMI = {};     // SCHEMI.en = [[/^Avvia (.+)$/, m => 'Start ' + T(m[1])], …]
let LINGUA = 'it';
const MANCANTI = new Set();      // frasi senza traduzione, per chi prepara le lingue: console → [...MANCANTI]
const NOMI = new Set(['SplitTime', 'Split', 'Time', 'JW Library', 'Zoom', 'Windows', 'Edge', 'Chrome', 'OK']);      // restano uguali in tutte le lingue
let uscite = null;      // frasi già tradotte: ripassando non si traducono di nuovo

/* La lingua di questo dispositivo, se SplitTime la conosce; altrimenti l'italiano. */
function linguaDi(lista) {
  for (const l of lista || []) { const k = String(l).slice(0, 2).toLowerCase(); if (LINGUE[k]) return k; }
  return 'it';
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
  for (const [re, fa] of SCHEMI[LINGUA] || []) { const m = testo.match(re); if (m) { fuori = fa(m); break; } }
  if (fuori == null) { fuori = testo; if (/[a-zàèéìòù]{2}/.test(testo) && !/^[\d\s:.,·+−-]+$/.test(testo)) MANCANTI.add(testo); }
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
