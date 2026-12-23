'use strict';
/* Pannello del timer manuale: verso e minuti. Lo stesso sulla console e sul telecomando. */
const QUICK = [1, 2, 3, 5, 10, 15, 20, 30, 45];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const ManualPanel = {
  /* apply(fn) esegue fn sullo stato e lo invia; start() preme il tasto principale.
     segHost: dove mettere la scelta del verso, se non sta nel pannello. */
  mount(host, apply, start, segHost) {
    host.innerHTML = `<div class="man">
      <div class="man-seg" role="group" aria-label="Come conta"><button data-up="">Alla rovescia</button><button data-up="1">In avanti</button></div>
      <p class="man-up">Parte da 0:00 e conta in avanti, senza limite.</p>
      <div class="man-fold"><div>
        <div class="man-quick" role="group" aria-label="Durate pronte">${QUICK.map(m => `<button data-set="${m}" aria-label="${m} ${m === 1 ? 'minuto' : 'minuti'}"><b>${m}</b><small>min</small></button>`).join('')}</div>
        <div class="man-other"><span class="man-name">Altra durata</span><div class="man-step"><button data-step="-1" aria-label="Un minuto in meno">${line('<path d="M12 24h24"/>')}</button>
          <label><input class="man-num" inputmode="decimal" maxlength="6" autocomplete="off" aria-label="Minuti (anche con i secondi, come 8:30)"><small>min</small></label>
          <button data-step="1" aria-label="Un minuto in più">${line('<path d="M24 12v24M12 24h24"/>')}</button></div></div>
      </div></div></div>`;
    this.seg = host.querySelector('.man-seg');
    if (segHost) segHost.replaceChildren(this.seg);
    const num = host.querySelector('.man-num');
    const seconds = () => { const it = this.state.meeting.items[0]; return this.state.run.phase === 'item' && it.next || it.sec; };
    host.onclick = this.seg.onclick = e => {
      const b = e.target.closest('button');
      if (!b || !isManual(this.state)) return;
      e.stopPropagation();      // il verso può stare dentro il pannello o fuori: un clic conta una volta
      if (b.dataset.up != null) apply(st => Manual.setUp(st, !!b.dataset.up));
      else if (b.dataset.set) apply(st => {
        if (b.classList.contains('on') && Manual.waiting(st)) delete st.meeting.items[0].next;      // toccata di nuovo: nessun timer preparato
        else Manual.setMin(st, Number(b.dataset.set));
      });
      else if (b.dataset.step) apply(st => Manual.setSec(st, Math.max(60, seconds() + 60 * Number(b.dataset.step))));
    };
    num.onfocus = num.onclick = () => num.select();      // scrivendo si sostituisce il numero; la selezione non si vede
    num.oninput = () => {        // mentre il tempo corre si applica solo alla fine, per non passare da «1» scrivendo «15»
      num.value = durChars(num.value);
      const v = parseDur(num.value);
      if (v && this.state.run.phase !== 'item') apply(st => Manual.setSec(st, v));
    };
    num.onchange = () => {
      const v = parseDur(num.value);
      if (isManual(this.state) && v && v !== seconds()) apply(st => Manual.setSec(st, v));
      if (isManual(this.state)) num.value = editDur(seconds());
    };
    host.onkeydown = e => {
      if (e.key !== 'Enter' || !e.target.matches('input')) return;
      e.preventDefault(); e.target.blur();
      if (isManual(this.state) && this.state.run.phase === 'ready') start();
    };
  },
  update(host, st) {
    this.state = st;
    const it = st.meeting.items[0], runs = st.run.phase === 'item', sec = runs && it.next || it.sec, m = editDur(sec), man = host.firstElementChild;
    const name = man.querySelector('.man-name'), label = runs ? 'Prossima durata' : 'Altra durata';
    if (name.textContent !== label) name.textContent = label;
    man.classList.toggle('up', !!it.up); this.seg.classList.toggle('up', !!it.up);
    this.seg.querySelectorAll('[data-up]').forEach(b => { const on = !!b.dataset.up === !!it.up; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    man.querySelectorAll('[data-set]').forEach(b => { const on = (runs ? !!it.next : st.run.phase !== 'stop') && Number(b.dataset.set) * 60 === sec;      // mentre corre o in pausa si sceglie il prossimo
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const num = man.querySelector('.man-num');
    if (document.activeElement !== num && num.value !== m) {
      const from = parseDur(num.value) || sec;
      num.value = m;
      if (!calm()) num.animate([{ transform: `translateY(${sec > from ? 40 : -40}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.22,.8,.24,1)' });
    }
  },
};

/* Cifre che scorrono: si muove solo quella che cambia. */
function rollDigits(node, text, soft) {
  const old = node.roll || '';
  if (old === text && node.childElementCount) return;
  const val = s => (/^−/.test(s) ? -1 : 1) * s.replace('−', '').split(':').reduce((t, x) => t * 60 + Number(x), 0), up = val(text) > val(old);
  node.roll = text;
  node.innerHTML = [...text].map(c => `<span class="dg">${c}</span>`).join('');
  if (!old || calm()) return;
  [...node.children].forEach((n, i) => {
    if (old[old.length - text.length + i] === text[i]) return;
    n.animate([{ transform: `translateY(${(up ? 1 : -1) * (soft ? 10 : 35)}%)`, opacity: soft ? .35 : 0 }, { transform: 'none', opacity: 1 }], { duration: soft ? 220 : 320, easing: 'cubic-bezier(.22,.8,.24,1)' });
  });
}
