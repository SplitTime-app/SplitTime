'use strict';
/* Parti comuni a console e iPad: sezioni, icone, calcolo del tempo, collegamento. */

const COUNSEL_SEC = 60;
const SONG_SHOW = 90;             // dopo un minuto e mezzo di cantico compare la parte che segue, già pronta
const SONG_SEC = 300;             // cantico: sempre 5 minuti
const MEETING_SEC = 105 * 60;     // l'adunanza dura 1 ora e 45

const SECTIONS = {
  tesori:   { name: 'Tesori della Parola di Dio', icon: 'gem' },
  efficaci: { name: 'Efficaci nel ministero',     icon: 'wheat' },
  vita:     { name: 'Vita cristiana',             icon: 'sheep' },
};

/* Un solo stile per tutti i simboli: linea, estremità tonde, griglia 48x48. */
const line = d => '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" ' +
  `stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
/* Icone di SplitTime (griglia 80x80, tratti e movimenti invariati): occupano tutto il tassello.
   «shape» è una figura piena, «pen» un tratto a penna. Nello stesso stile: cantico, commenti e conto alla rovescia. */
const full = (name, d) => `<svg viewBox="0 0 80 80" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round" class="g f g-${name}">${d}</svg>`;
const shape = (move, d, more = '') => `<path class="s" transform="translate(40 40) ${move}" fill="currentColor" fill-rule="evenodd" d="${d}">${more}</path>`;
const pen = (move, d, cls = 'd') => `<path class="${cls}" pathLength="1" transform="translate(40 40) ${move}" d="${d}" stroke="currentColor" stroke-width="4.8"/>`;
const BOOK = 'scale(.75) translate(-46 -46)', CLOCK = 'scale(.74) translate(-48 -47)';
const ICONS = {
  gem: full('gem', shape('scale(.96729) translate(-39.585 -37.565)', 'M40.50,61.85 38.50,61.52 36.00,58.50 14.15,29.50 21.14,16.50 23.50,13.38 55.50,13.28 56.97,14.50 64.89,28.50 65.02,29.50 63.87,31.50 40.50,61.85ZM31.92,24.50 35.61,18.50 36.00,17.50 35.50,16.50 27.50,16.50 27.08,17.50 28.17,19.50 31.13,24.50 31.50,24.89 31.92,24.50ZM47.94,24.50 51.67,18.50 52.01,17.50 51.50,16.50 43.50,16.50 43.10,17.50 44.19,19.50 47.11,24.50 47.50,24.92 47.94,24.50ZM44.64,27.50 44.80,26.50 39.50,18.10 34.40,27.50 44.64,27.50ZM28.66,27.50 28.84,26.50 24.77,19.50 23.50,18.93 19.14,26.50 19.34,27.50 28.66,27.50ZM59.83,27.50 59.54,25.50 55.50,18.56 52.17,23.50 50.39,27.50 59.83,27.50ZM35.56,51.50 30.50,31.02 20.50,30.86 19.50,31.48 32.33,48.50 34.50,51.16 35.50,51.94 35.56,51.50ZM39.83,53.50 45.08,31.50 44.50,30.85 34.50,30.86 34.15,32.50 39.50,54.09 39.83,53.50ZM44.70,51.50 59.84,31.50 59.50,30.97 49.50,30.85 48.55,31.50 44.11,49.50 44.20,51.50 44.70,51.50Z') + '<path class="sparkle" d="M53 19Q54.6 30.4 66 32Q54.6 33.6 53 45Q51.4 33.6 40 32Q51.4 30.4 53 19Z" fill="currentColor" stroke="var(--tc)" stroke-width="2.8"/>'),
  wheat: full('wheat', '<g class="sway">' + shape('scale(.86265) translate(-39.695 -37.52)', 'M39.50,22.64 38.01,21.50 37.96,20.50 37.97,8.50 39.50,7.01 40.60,7.50 41.08,9.50 41.07,21.50 39.50,22.64ZM36.50,18.57 35.50,19.13 33.97,18.50 33.80,11.50 34.50,10.10 35.50,9.97 36.99,11.50 37.00,17.50 36.50,18.57ZM44.50,19.08 43.50,19.09 42.15,17.50 42.22,11.50 43.50,10.01 44.50,10.01 45.54,11.50 45.58,17.50 44.50,19.08ZM38.50,34.88 37.50,35.02 35.50,33.88 27.50,28.04 25.25,25.50 24.68,17.50 25.50,15.04 26.50,14.96 28.50,16.10 35.50,21.10 38.78,24.50 39.16,33.50 38.50,34.88ZM42.50,34.69 41.50,35.03 40.50,34.59 39.84,33.50 39.89,26.50 41.09,23.50 49.50,17.02 52.50,14.99 53.50,14.98 54.68,16.50 54.71,22.50 53.99,25.50 50.50,29.00 42.50,34.69ZM35.99,29.50 35.50,25.50 28.50,20.08 27.98,21.50 28.50,24.44 35.50,29.91 35.99,29.50ZM44.28,29.50 50.82,24.50 51.13,20.50 50.50,20.20 47.50,22.35 43.50,26.00 43.05,29.50 43.50,30.00 44.28,29.50ZM38.50,48.87 37.50,49.02 35.50,47.83 27.50,42.04 25.26,39.50 24.68,31.50 25.50,29.01 26.50,28.96 28.50,30.10 35.50,35.10 38.78,38.50 39.16,47.50 38.50,48.87ZM42.50,48.65 41.50,49.03 40.50,48.59 39.84,47.50 39.89,40.50 41.09,37.50 49.50,31.02 52.50,28.98 53.50,28.97 54.68,30.50 54.71,36.50 53.99,39.50 50.50,43.00 42.50,48.65ZM35.98,43.50 35.50,39.50 28.50,34.08 28.03,34.50 28.05,37.50 29.36,39.50 35.50,43.89 35.98,43.50ZM44.20,43.50 50.80,38.50 51.13,34.50 50.50,34.20 44.50,38.69 43.14,40.50 43.04,41.50 43.06,43.50 43.50,43.98 44.20,43.50ZM40.50,68.03 38.15,67.50 37.94,61.50 32.50,59.79 28.50,56.60 26.22,53.50 25.01,50.50 24.72,46.50 24.71,44.50 25.50,42.98 27.50,43.35 37.50,50.85 38.83,52.50 39.50,57.82 40.03,53.50 41.97,50.50 52.50,42.97 54.20,43.50 54.70,44.50 54.70,47.50 53.94,51.50 53.00,53.50 49.50,57.89 46.50,59.91 41.10,61.50 41.01,67.50 40.50,68.03ZM35.56,57.50 36.05,56.50 35.61,53.50 28.50,48.04 28.13,49.50 30.14,53.50 33.50,56.66 35.56,57.50ZM43.77,57.50 45.50,56.81 49.81,52.50 50.96,49.50 50.50,48.13 44.56,52.50 43.50,53.89 43.04,56.50 43.30,57.50 43.77,57.50Z') + '</g>'),
  sheep: full('sheep', shape('scale(.86162) translate(-39.52 -37.825)', 'M52.50,62.58 47.50,62.65 46.18,61.50 44.50,53.50 43.15,55.50 41.50,61.78 39.50,62.79 35.50,62.37 34.83,60.50 35.98,48.50 35.50,47.70 34.50,47.67 26.50,47.68 25.19,48.50 29.97,60.50 29.98,61.50 28.50,62.75 23.50,62.38 21.95,60.50 17.50,52.43 15.96,61.50 14.50,62.69 13.50,62.79 10.50,62.74 9.50,62.12 8.95,60.50 8.99,45.50 10.50,43.99 16.02,40.50 16.46,39.50 16.37,38.50 15.50,38.31 13.50,39.72 12.50,39.66 11.42,37.50 11.42,30.50 12.03,26.50 14.93,22.50 16.50,21.21 19.50,19.98 44.50,19.72 54.50,13.93 56.50,13.00 58.50,12.86 61.50,12.99 63.50,14.05 68.94,19.50 70.09,21.50 69.89,24.50 67.50,26.97 62.16,28.50 56.03,41.50 52.20,46.50 53.82,60.50 53.67,61.50 52.50,62.58ZM50.04,58.50 48.96,44.50 52.88,40.50 60.03,25.50 61.50,24.42 65.50,24.02 66.94,22.50 62.35,17.50 60.50,16.11 57.50,16.16 45.50,22.97 20.50,23.10 16.50,25.52 15.16,27.50 14.82,33.50 15.50,34.45 17.50,33.05 18.50,32.99 19.83,34.50 19.78,41.50 18.50,42.98 12.73,46.50 12.08,47.50 12.08,58.50 12.50,59.24 14.90,49.50 23.50,44.96 26.50,44.12 44.50,44.20 45.98,45.50 48.36,56.50 49.50,59.29 50.04,58.50ZM57.50,26.65 55.50,27.07 53.97,25.50 53.16,23.50 54.14,19.50 55.50,18.57 56.50,18.52 57.41,19.50 56.67,22.50 57.91,25.50 57.50,26.65ZM38.93,58.50 41.85,48.50 41.50,47.78 39.50,47.92 39.14,48.50 38.09,58.50 38.50,59.26 38.93,58.50ZM25.74,58.50 22.70,50.50 21.50,49.75 20.50,50.50 24.50,58.22 25.50,59.11 25.74,58.50Z', '<animate attributeName="d" begin="indefinite" restart="whenNotActive" dur="1.05s" values="M52.50,62.58 47.50,62.65 46.18,61.50 44.50,53.50 43.15,55.50 41.50,61.78 39.50,62.79 35.50,62.37 34.83,60.50 35.98,48.50 35.50,47.70 34.50,47.67 26.50,47.68 25.19,48.50 29.97,60.50 29.98,61.50 28.50,62.75 23.50,62.38 21.95,60.50 17.50,52.43 15.96,61.50 14.50,62.69 13.50,62.79 10.50,62.74 9.50,62.12 8.95,60.50 8.99,45.50 10.50,43.99 16.02,40.50 16.46,39.50 16.37,38.50 15.50,38.31 13.50,39.72 12.50,39.66 11.42,37.50 11.42,30.50 12.03,26.50 14.93,22.50 16.50,21.21 19.50,19.98 44.50,19.72 54.50,13.93 56.50,13.00 58.50,12.86 61.50,12.99 63.50,14.05 68.94,19.50 70.09,21.50 69.89,24.50 67.50,26.97 62.16,28.50 56.03,41.50 52.20,46.50 53.82,60.50 53.67,61.50 52.50,62.58ZM50.04,58.50 48.96,44.50 52.88,40.50 60.03,25.50 61.50,24.42 65.50,24.02 66.94,22.50 62.35,17.50 60.50,16.11 57.50,16.16 45.50,22.97 20.50,23.10 16.50,25.52 15.16,27.50 14.82,33.50 15.50,34.45 17.50,33.05 18.50,32.99 19.83,34.50 19.78,41.50 18.50,42.98 12.73,46.50 12.08,47.50 12.08,58.50 12.50,59.24 14.90,49.50 23.50,44.96 26.50,44.12 44.50,44.20 45.98,45.50 48.36,56.50 49.50,59.29 50.04,58.50ZM57.50,26.65 55.50,27.07 53.97,25.50 53.16,23.50 54.14,19.50 55.50,18.57 56.50,18.52 57.41,19.50 56.67,22.50 57.91,25.50 57.50,26.65ZM38.93,58.50 41.85,48.50 41.50,47.78 39.50,47.92 39.14,48.50 38.09,58.50 38.50,59.26 38.93,58.50ZM25.74,58.50 22.70,50.50 21.50,49.75 20.50,50.50 24.50,58.22 25.50,59.11 25.74,58.50Z;M52.50,62.58 47.50,62.65 46.18,61.50 44.50,53.50 43.15,55.50 41.50,61.78 39.50,62.79 35.50,62.37 34.83,60.50 35.98,48.50 35.50,47.70 34.50,47.67 26.50,47.68 25.19,48.50 29.97,60.50 29.98,61.50 28.50,62.75 23.50,62.38 21.95,60.50 17.50,52.43 15.96,61.50 14.50,62.69 13.50,62.79 10.50,62.74 9.50,62.12 8.95,60.50 8.99,45.50 10.50,43.99 16.02,40.50 16.46,39.50 16.37,38.50 15.50,38.31 13.50,39.72 12.50,39.66 11.42,37.50 11.42,30.50 12.03,26.50 14.93,22.50 16.50,21.21 19.50,19.98 45.06,19.44 61.21,16.00 63.41,15.81 65.34,16.36 68.11,17.51 69.63,19.19 72.88,26.17 73.27,28.44 72.06,31.19 68.97,32.70 63.43,32.31 55.81,41.62 52.20,46.50 53.82,60.50 53.67,61.50 52.50,62.58ZM50.04,58.50 48.96,44.50 52.53,40.54 62.45,28.76 64.20,28.25 68.10,29.24 69.97,28.30 67.37,22.03 66.11,20.10 63.27,19.12 46.31,22.53 20.50,23.10 16.50,25.52 15.16,27.50 14.82,33.50 15.50,34.45 17.50,33.05 18.50,32.99 19.83,34.50 19.78,41.50 18.50,42.98 12.73,46.50 12.08,47.50 12.08,58.50 12.50,59.24 14.90,49.50 23.50,44.96 26.50,44.12 44.50,44.20 45.98,45.50 48.36,56.50 49.50,59.29 50.04,58.50ZM59.68,28.97 57.66,28.69 56.76,26.69 56.63,24.51 58.97,21.11 60.57,20.70 61.52,20.99 62.04,22.22 60.32,24.79 60.46,28.03 59.68,28.97ZM38.93,58.50 41.85,48.50 41.50,47.78 39.50,47.92 39.14,48.50 38.09,58.50 38.50,59.26 38.93,58.50ZM25.74,58.50 22.70,50.50 21.50,49.75 20.50,50.50 24.50,58.22 25.50,59.11 25.74,58.50Z;M52.50,62.58 47.50,62.65 46.18,61.50 44.50,53.50 43.15,55.50 41.50,61.78 39.50,62.79 35.50,62.37 34.83,60.50 35.98,48.50 35.50,47.70 34.50,47.67 26.50,47.68 25.19,48.50 29.97,60.50 29.98,61.50 28.50,62.75 23.50,62.38 21.95,60.50 17.50,52.43 15.96,61.50 14.50,62.69 13.50,62.79 10.50,62.74 9.50,62.12 8.95,60.50 8.99,45.50 10.50,43.99 16.02,40.50 16.46,39.50 16.37,38.50 15.50,38.31 13.50,39.72 12.50,39.66 11.42,37.50 11.42,30.50 12.03,26.50 14.93,22.50 16.50,21.21 19.50,19.98 44.28,19.84 51.68,13.78 53.53,12.58 55.49,12.16 58.48,11.87 60.61,12.64 66.76,17.28 68.17,19.10 68.39,22.10 66.37,24.88 61.30,27.14 56.12,41.45 52.20,46.50 53.82,60.50 53.67,61.50 52.50,62.58ZM50.04,58.50 48.96,44.50 53.02,40.48 58.77,24.47 60.07,23.19 63.98,22.24 65.19,20.53 59.95,16.22 57.93,15.10 54.96,15.57 45.19,23.16 20.50,23.10 16.50,25.52 15.16,27.50 14.82,33.50 15.50,34.45 17.50,33.05 18.50,32.99 19.83,34.50 19.78,41.50 18.50,42.98 12.73,46.50 12.08,47.50 12.08,58.50 12.50,59.24 14.90,49.50 23.50,44.96 26.50,44.12 44.50,44.20 45.98,45.50 48.36,56.50 49.50,59.29 50.04,58.50ZM56.42,25.96 54.50,26.65 52.77,25.31 51.71,23.44 52.10,19.34 53.32,18.23 54.30,18.04 55.34,18.89 55.02,21.96 56.67,24.76 56.42,25.96ZM38.93,58.50 41.85,48.50 41.50,47.78 39.50,47.92 39.14,48.50 38.09,58.50 38.50,59.26 38.93,58.50ZM25.74,58.50 22.70,50.50 21.50,49.75 20.50,50.50 24.50,58.22 25.50,59.11 25.74,58.50Z;M52.50,62.58 47.50,62.65 46.18,61.50 44.50,53.50 43.15,55.50 41.50,61.78 39.50,62.79 35.50,62.37 34.83,60.50 35.98,48.50 35.50,47.70 34.50,47.67 26.50,47.68 25.19,48.50 29.97,60.50 29.98,61.50 28.50,62.75 23.50,62.38 21.95,60.50 17.50,52.43 15.96,61.50 14.50,62.69 13.50,62.79 10.50,62.74 9.50,62.12 8.95,60.50 8.99,45.50 10.50,43.99 16.02,40.50 16.46,39.50 16.37,38.50 15.50,38.31 13.50,39.72 12.50,39.66 11.42,37.50 11.42,30.50 12.03,26.50 14.93,22.50 16.50,21.21 19.50,19.98 44.50,19.72 54.50,13.93 56.50,13.00 58.50,12.86 61.50,12.99 63.50,14.05 68.94,19.50 70.09,21.50 69.89,24.50 67.50,26.97 62.16,28.50 56.03,41.50 52.20,46.50 53.82,60.50 53.67,61.50 52.50,62.58ZM50.04,58.50 48.96,44.50 52.88,40.50 60.03,25.50 61.50,24.42 65.50,24.02 66.94,22.50 62.35,17.50 60.50,16.11 57.50,16.16 45.50,22.97 20.50,23.10 16.50,25.52 15.16,27.50 14.82,33.50 15.50,34.45 17.50,33.05 18.50,32.99 19.83,34.50 19.78,41.50 18.50,42.98 12.73,46.50 12.08,47.50 12.08,58.50 12.50,59.24 14.90,49.50 23.50,44.96 26.50,44.12 44.50,44.20 45.98,45.50 48.36,56.50 49.50,59.29 50.04,58.50ZM57.50,26.65 55.50,27.07 53.97,25.50 53.16,23.50 54.14,19.50 55.50,18.57 56.50,18.52 57.41,19.50 56.67,22.50 57.91,25.50 57.50,26.65ZM38.93,58.50 41.85,48.50 41.50,47.78 39.50,47.92 39.14,48.50 38.09,58.50 38.50,59.26 38.93,58.50ZM25.74,58.50 22.70,50.50 21.50,49.75 20.50,50.50 24.50,58.22 25.50,59.11 25.74,58.50Z" keyTimes="0;0.38;0.68;1" calcMode="spline" keySplines=".4 0 .2 1;.4 0 .2 1;.4 0 .2 1" fill="remove"/>')),
  song: full('song', '<g class="bob">' + pen('scale(.75) translate(-46 -46)', 'M35 66V26L68 18V58M35 39L68 31') + pen('scale(.75) translate(-46 -46)', 'M35 66A9 9 0 1 1 17 66A9 9 0 0 1 35 66Z') + pen('scale(.75) translate(-46 -46)', 'M68 58A9 9 0 1 1 50 58A9 9 0 0 1 68 58Z') + '</g>'),
  talk: full('talk', pen('scale(.71) translate(-46 -47.25)', 'M26 58V49L42 41V37L36 29V20Q46 7 56 20V29L50 37V41L66 49V58M46 48V58M31 81L21 68H71L61 81') + '<g stroke="currentColor" stroke-width="2.5"><path class="voice" pathLength="1" d="M53 20Q59 25 53 30"/><path class="voice v2" pathLength="1" d="M59 16Q68 25 59 34"/></g>'),
  book: full('book', pen(BOOK, 'M14 20H35Q41 20 46 23Q51 20 57 20H78V69H57Q51 69 46 72Q41 69 35 69H14ZM46 23V72') + ['M23 33H37', 'M23 45H37', 'M23 57H32', 'M55 33H69', 'M55 45H69', 'M55 57H64'].map((d, i) => pen(BOOK, d, 'ink l' + i)).join('')),
  speech: full('speech', pen('scale(.75) translate(-46 -46)', 'M24 18H68Q77 18 77 27V54Q77 63 68 63H46L31 76V63H24Q15 63 15 54V27Q15 18 24 18Z') + '<g fill="currentColor">' + [28.75, 40, 51.25].map((x, i) => `<circle class="dt" style="--k:${i}" cx="${x}" cy="35.9" r="2.7"/>`).join('') + '</g>'),
  /* il sorvegliante in visita (disegno dell'utente): parla davanti all'uditorio */
  guest: full('guest', '<g stroke="currentColor"><path class="d" pathLength="1" transform="translate(40 27) scale(.54) translate(-46 -47.25)" stroke-width="5.7" d="M26 58V49L42 41V37L36 29V20Q46 7 56 20V29L50 37V41L66 49V58M46 48V58M31 81L21 68H71L61 81"/>' + [19, 40, 61].map((x, i) => `<g class="ear e${i}"><path class="d" pathLength="1" transform="translate(${x} 0)" stroke-width="3" d="M-5 57V54Q0 47 5 54V57L2 61V63L8 66V69M-5 57L-2 61V63L-8 66V69"/></g>`).join('') + '</g>'),
  timer: full('timer', pen(CLOCK, 'M39 9H57M48 9V20') + pen(CLOCK, 'M48 20A30 30 0 1 1 48 80A30 30 0 1 1 48 20Z', 'd ring') + pen(CLOCK, 'M48 50V34M48 50L56 55', 'd hands')),
  manual: full('manual', pen(CLOCK, 'M48 79L50 69L72 47L80 55L58 77ZM66 53L74 61') + pen(CLOCK, 'M40 77A30 30 0 1 1 76 40', 'd ring') + pen(CLOCK, 'M46 46V29M46 46L53 50', 'd hands')),
  play: line('<path d="M15 9l24 15-24 15z" fill="currentColor"/>'),
  stop: line('<rect x="12" y="12" width="24" height="24" rx="2" fill="currentColor"/>'),
  plus: line('<path d="M24 10v28M10 24h28"/>'),
  steps: full('steps', pen('scale(.75) translate(-46 -46)', 'M42 22H76') + pen('scale(.75) translate(-46 -46)', 'M42 46H76') + pen('scale(.75) translate(-46 -46)', 'M42 70H62') + pen('scale(.75) translate(-46 -46)', 'M16 22L21 27L30 16', 'tick t1') + pen('scale(.75) translate(-46 -46)', 'M16 46L21 51L30 40', 'tick t2') + pen('scale(.75) translate(-46 -46)', 'M16 70L21 75L30 64', 'tick t3')),
  grip: line('<path d="M12 18h24M12 30h24"/>'),
  close: line('<path d="M13 13l22 22M35 13L13 35"/>'),
  bin: line('<g class="lid"><path d="M8 13h32M18 13V8h12v5"/></g><path d="M12.500 13l2 27h19l2-27M20 21v11M28 21v11"/>'),
  undo: line('<path d="M17 9l-9 9 9 9M8 18h20a11 11 0 0 1 0 22h-8"/>'),
  edit: line('<path d="M8 40l3-10L32 9l7 7-21 21zM27 14l7 7"/>'),
  check: line('<path d="M9 25l10 10 20-22"/>'),
  prev: line('<path d="M30 9L15 24l15 15"/>'),
  next: line('<path d="M18 9l15 15-15 15"/>'),
  remote: full('remote', pen('scale(.75) translate(-46 -46)', 'M25 25H47Q54 25 54 32V75Q54 82 47 82H25Q18 82 18 75V32Q18 25 25 25ZM32 70H40') + pen('scale(.75) translate(-46 -46)', 'M62 29Q70 34 70 44', 'w1') + pen('scale(.75) translate(-46 -46)', 'M66 14Q84 23 84 44', 'w2')),
  gear: line('<path d="M36.8 20.9 L41.7 21.0 L41.7 27.0 L36.8 27.1 L35.3 30.8 L38.7 34.4 L34.4 38.7 L30.8 35.3 L27.1 36.8 L27.0 41.7 L21.0 41.7 L20.9 36.8 L17.2 35.3 L13.6 38.7 L9.3 34.4 L12.7 30.8 L11.2 27.1 L6.3 27.0 L6.3 21.0 L11.2 20.9 L12.7 17.2 L9.3 13.6 L13.6 9.3 L17.2 12.7 L20.9 11.2 L21.0 6.3 L27.0 6.3 L27.1 11.2 L30.8 12.7 L34.4 9.3 L38.7 13.6 L35.3 17.2Z"/><circle cx="24" cy="24" r="5.5"/>'),
  globe: line('<circle cx="24" cy="24" r="17"/><path d="M7 24h34M24 7c-5.5 5-7.5 11-7.5 17s2 12 7.5 17M24 7c5.5 5 7.5 11 7.5 17s-2 12-7.5 17"/>'),
  list: line('<path d="M18 13h22M18 24h22M18 35h22M8 13h.1M8 24h.1M8 35h.1"/>'),
  screen: full('screen', pen('scale(.75) translate(-46 -46)', 'M18 17H74Q81 17 81 24V57Q81 64 74 64H18Q11 64 11 57V24Q11 17 18 17Z') + pen('scale(.75) translate(-46 -46)', 'M46 64V77M32 77H60') + pen('scale(.75) translate(-46 -46)', 'M46 29V42L55 47', 'd hands')),
  split: full('split', pen('scale(.75) translate(-46 -46)', 'M18 17H74Q81 17 81 24V68Q81 75 74 75H18Q11 75 11 68V24Q11 17 18 17Z') + pen('scale(.75) translate(-46 -46)', 'M46 17V75', 'd s1') + pen('scale(.75) translate(-46 -46)', 'M46 46H81', 'd s2')),
  tablet: line('<rect x="10" y="5" width="28" height="38" rx="4"/><path d="M22 37h4"/>'),
};

/* Scelta da attivare: in ogni stato dice a parole com'è. Usata da console e telefono. */
/* Il logo: due metà che si uniscono attorno al timer. In apertura si compone da solo (.open). */
const logo = (cls = '') => `<span class="tile logo ${cls}"><svg viewBox="0 0 140 140" aria-hidden="true" class="f"><g fill="#fff"><path class="left" d="M66 19H33Q19 19 19 33V107Q19 121 33 121H66V106A33.24 33.24 0 0 1 66 40V36H61A3.5 3.5 0 0 1 61 29H66Z"/><path class="right" d="M74 19H107Q121 19 121 33V107Q121 121 107 121H74V106A33.24 33.24 0 0 0 74 40V36H79A3.5 3.5 0 0 0 79 29H74Z"/><path class="pie" d="M70 50A23 23 0 1 1 47 73H70Z"/></g><circle class="sweep" cx="70" cy="73" r="12" pathLength="100"/></svg></span>`;
/* La pecora si muove cambiando forma: parte insieme ai gesti delle altre icone. */
document.addEventListener('animationstart', e => {
  if (e.animationName === 'pecora') { const a = e.target.querySelector('animate'); if (a && a.beginElement) a.beginElement(); }
});

/* Interruttore con la sua scritta, nel colore della sezione. Uguale su computer e telefono. */
const OPTIONS = { beside: ['Consigli', 'Consigli'], advice: ['Consigli, 1 minuto', 'Senza consigli'], flex: ['Si accorcia se c’è ritardo', 'Durata fissa'], open: ['Sì', 'No'] };
const optionHTML = (kind, on, section, attr = 'data-check') => `<button type="button" class="option" ${attr} aria-pressed="${!!on}" aria-label="${OPTIONS[kind][0]}" style="--on:var(--${section || 'vita'})"><span class="state"><span class="yes">${OPTIONS[kind][0]}</span><span class="no">${OPTIONS[kind][1]}</span></span><i></i></button>`;

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* Simbolo e nome di ogni elemento: gli stessi su console e iPad. */
function itemIcon(it) {
  if (it.kind === 'song') return 'song';
  if (it.section) return SECTIONS[it.section].icon;
  return ICONS[it.icon] ? it.icon : 'talk';
}
const tile = (it, cls = '') => `<span class="tile ${it.section || itemIcon(it)} ${cls}">${ICONS[itemIcon(it)]}</span>`;
function itemName(it) {
  if (it.kind === 'song') return `Cantico ${it.number || ''}`.trim();
  return it.num && !/^Parte \d+$/.test(it.title) ? `${it.num}. ${it.title}` : it.title;
}

/* ---------- tempo ---------- */
const pad = n => String(n).padStart(2, '0');

function fmtDur(totalSec) {
  const t = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/* Conto alla rovescia: "4:32"; tempo superato: "−0:35". */
function fmtRemaining(rem) {
  return rem > 0 ? fmtDur(Math.ceil(rem)) : '−' + fmtDur(Math.floor(-rem));
}

function fmtClock(ms) {
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function elapsedSec(run, now) {
  if (!run) return 0;
  return ((run.accum || 0) + (run.startedAt != null ? now - run.startedAt : 0)) / 1000;
}

/* Soglia del giallo: ultimo minuto per le parti fino a 10 minuti, ultimi 2 per le più lunghe. */
const warnFor = durSec => (durSec <= 600 ? 60 : 120);

const itemSec = it => (it.kind === 'song' ? SONG_SEC : it.sec + (it.counsel ? COUNSEL_SEC : 0));
const sumSec = items => items.reduce((t, it) => t + itemSec(it), 0);

/* Minuti della parte elastica (lo studio biblico) perché l'adunanza finisca in orario.
   startMs = quando inizia; mai più lunga del previsto. Al secondo: finisce proprio all’ora giusta. */
function flexSec(meeting, i, startMs) {
  const it = meeting.items[i];
  if (!it.flex || !meeting.targetAt) return it.sec;
  const room = (meeting.targetAt - startMs) / 1000 - sumSec(meeting.items.slice(i + 1));
  return Math.min(it.sec, Math.max(60, Math.floor(room)));
}

/* Come andrà l'adunanza da adesso in poi: ora di fine e durata dello studio biblico. */
function project(st, now) {
  const m = st.meeting, r = st.run;
  if (!m || !r || !m.startAt || r.phase === 'done') return null;
  const items = m.items, cur = items[r.index];
  let t, i = r.index + 1, flex = null;
  if (r.phase === 'ready') {
    const from = Math.max(r.index === 0 ? m.startAt : 0, r.readyAt || now);
    if (cur.kind === 'song') t = Math.max(now, from + SONG_SEC * 1000);
    else { t = r.index === 0 ? Math.max(now, m.startAt) : now; i = r.index; }
  } else {
    const counsel = r.phase === 'counsel';
    if (cur.flex && m.targetAt && !counsel) flex = cur.sec + (r.extra || 0);      // lo studio è in corso: la sua durata di adesso
    const left = (counsel ? COUNSEL_SEC : cur.sec) + (r.extra || 0) - elapsedSec(r, now);
    t = now + (Math.max(0, left) + (!counsel && cur.counsel ? COUNSEL_SEC : 0)) * 1000;
  }
  // scarto rispetto agli orari del programma: positivo = ritardo
  let drift = (t - m.startAt) / 1000 - sumSec(items.slice(0, i));
  for (; i < items.length; i++) {
    if (items[i].flex) { flex = flexSec(m, i, t); t += flex * 1000; } else t += itemSec(items[i]) * 1000;
  }
  /* dallo studio in poi il programma è già stato adattato: conta solo l'orario di fine */
  if (m.targetAt && !items.slice(r.index + (r.phase === 'ready' ? 0 : 1)).some(x => x.flex)) drift = (t - m.targetAt) / 1000;
  return { end: t, flex, drift };
}

/* Parte finita, consigli non ancora avviati: c'è il tempo per il cambio sul podio. */
const waitingCounsel = r => r.phase === 'counsel' && r.startedAt == null;

/* Da quando si canta: dalla fine della parte prima o, per il cantico iniziale, dall'orario di inizio. */
const songStart = (st, now) => Math.max(st.run.index === 0 ? st.meeting.startAt || 0 : 0, st.run.readyAt || now);
/* La parte che si vede: verso la fine del cantico è già quella dopo. */
function shownIndex(st, now = Sync.now()) {
  const v = deriveView(st, now);
  return st.run.index + (v.kind === 'ready' && v.song != null ? 1 : 0);
}
/* Il cantico si rimpicciolisce e vola dal centro alla sua etichetta in alto; la parte dopo entra al suo posto. */
function songFlies(from, label, entering) {
  if (!from || !from.height || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const to = label.getBoundingClientRect();
  if (!to.height) return;
  const x = from.left + from.width / 2 - to.left - to.width / 2, y = from.top + from.height / 2 - to.top - to.height / 2;
  label.animate([{ transform: `translate(${x}px, ${y}px) scale(${Math.min(from.height / to.height, 6)})` }, { transform: 'none' }], { duration: 1100, easing: 'cubic-bezier(.5, 0, .15, 1)' });
  for (const n of entering) n.animate([{ opacity: 0, transform: 'translateY(40px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 450, fill: 'backwards', easing: 'cubic-bezier(.22,.8,.24,1)' });
}

const isManual = st => !!(st && st.meeting && st.meeting.tpl === 'libero');

/* Da stato condiviso a "cosa mostrare". Usato sia dall'iPad sia dalla console. */
function deriveView(st, now) {
  const m = st && st.meeting, r = st && st.run;
  if (!m || !r) return { kind: 'clock' };
  if (r.phase === 'done') return { kind: 'done' };
  const items = m.items, it = items[r.index];
  if (!it) return { kind: 'clock' };

  if (isManual(st) && r.phase === 'ready') return { kind: 'manual', item: it, duration: it.up ? 0 : it.sec };      // sul podio resta l'orologio
  if (r.phase === 'ready') {
    if (r.index === 0 && m.startAt && now < m.startAt && !r.shown) {
      return { kind: 'precount', remaining: (m.startAt - now) / 1000 };
    }
    if (it.kind === 'song') {
      const next = items[r.index + 1], sung = (now - songStart(st, now)) / 1000;
      if (!next || next.kind === 'song' || sung < SONG_SHOW && !r.shown) return { kind: 'song', number: it.number };
      return { kind: 'ready', song: it.number || 0, item: next, duration: flexSec(m, r.index + 1, now) };
    }
    return { kind: 'ready', item: it, duration: flexSec(m, r.index, now) };
  }

  if (it.up) {        // timer manuale che conta in avanti: nessun limite, l'anello fa un giro al minuto
    const t = Math.max(0, elapsedSec(r, now));
    return { kind: 'timer', up: true, still: r.phase === 'stop', item: it, duration: 0, remaining: 1, color: 'green', text: fmtDur(t), left: t % 60 / 60 * 100 };
  }
  if (waitingCounsel(r)) return { kind: 'ready', counsel: true, item: it, duration: COUNSEL_SEC };
  const counsel = r.phase === 'counsel';
  const duration = (counsel ? COUNSEL_SEC : it.sec) + (r.extra || 0);
  const remaining = duration - elapsedSec(r, now);
  let color;
  if (remaining <= 0) color = 'red';
  else if (counsel) color = 'blue';
  else color = remaining <= warnFor(duration) ? 'yellow' : 'green';
  return {
    kind: 'timer', counsel, still: r.phase === 'stop', item: it, duration, remaining, color,
    text: fmtRemaining(remaining), left: remaining > 0 ? Math.min(100, remaining / duration * 100) : 100,
  };
}

const MAX_MIN = 180;
const clampMin = v => Math.max(1, Math.min(MAX_MIN, v));
const clampSec = v => Math.max(10, Math.min(MAX_MIN * 60, Math.round(v)));
/* Durata scritta a mano: «8», «8:30», «8.30» o «8,30» → secondi (0 se non si capisce).
   Una cifra dopo i due punti vale le decine: mentre scrivi «8:3» è già 8:30. */
function parseDur(v) {
  const m = String(v).trim().match(/^(\d{1,3})(?:[:.,](\d{0,2}))?$/);
  if (!m) return 0;
  const s = m[2] || '';
  return Number(m[1]) * 60 + Math.min(59, s.length === 1 ? Number(s) * 10 : Number(s || 0));
}
const editDur = sec => (sec ? (sec % 60 ? `${Math.floor(sec / 60)}:${pad(sec % 60)}` : String(sec / 60)) : '');
const durChars = v => v.replace(/[^\d:.,]/g, '').replace(/([:.,].*)[:.,]/, '$1');
const fmtMin = sec => (sec % 60 ? fmtDur(sec) : `${sec / 60} min`);

/* ---------- comandi ----------
   Gli stessi per il PC e per il telefono: cambiano lo stato, che poi va inviato con Sync.send(). */
const ME = Math.random().toString(36).slice(2);      // chi ha dato l'ultimo comando
const newRun = (phase, index, startedAt) => ({ phase, index, startedAt, accum: 0, extra: 0 });
const Live = {
  ready(st, i, now) {
    st.run = i >= st.meeting.items.length ? { phase: 'done', index: i } : { ...newRun('ready', i, null), readyAt: now };
  },
  /* Avvia una parte; lo studio biblico parte già con il tempo che resta. */
  start(st, i, now) {
    const it = st.meeting.items[i];
    delete it.timer;
    if (st.meeting.tpl === 'mio' && !st.meeting.begun) st.meeting.startAt = now - sumSec(st.meeting.items.slice(0, i)) * 1000;      // programma personalizzato: comincia adesso
    st.meeting.begun = true;
    st.run = newRun('item', i, now);
    st.run.extra = flexSec(st.meeting, i, now) - it.sec;
  },
  /* Studio già in corso e programma cambiato (per esempio più minuti ai commenti conclusivi): si rifà subito il conto. */
  refit(st) {
    const m = st.meeting, r = st.run, it = m.items[r.index];
    if (r.phase === 'item' && it && it.flex && m.targetAt) r.extra = flexSec(m, r.index, r.startedAt - (r.accum || 0)) - it.sec;
  },
  /* Ricorda il timer di una parte che si interrompe, per poterla riprendere. */
  keep(st, now) {
    const { phase, index, startedAt, accum, extra } = st.run;
    if (phase !== 'item') return;
    const it = st.meeting.items[index];
    it.timer = { startedAt, accum, extra };
    it.used = Math.round(elapsedSec(st.run, now)); it.limit = it.sec + (extra || 0);
  },
  /* Passa a una parte. Se era già partita riprende con il suo tempo, come se non si fosse mai fermata. */
  goTo(st, i, now, restart = false) {
    const items = st.meeting.items;
    this.keep(st, now);
    const timer = !restart && items[i] && items[i].timer;
    if (timer) { st.run = { phase: 'item', index: i, ...timer }; if (items[i].flex) this.refit(st); } else this.ready(st, i, now);
    items.forEach((x, j) => { x.done = j < i; if (j >= i) delete x.used; });
    if (items[i]) delete items[i].timer;
    st.by = { id: ME, at: now };
  },
  main(st, now) {
    if (isManual(st)) return Manual.main(st, now);
    const r = st.run, items = st.meeting.items, it = items[r.index];
    if (this.skips(st, now)) r.shown = true;      // durante il cantico: si mostra la parte dopo, ferma
    else if (r.phase === 'ready') {
      let i = r.index;
      if (it.kind === 'song') { it.done = true; i++; }
      if (i >= items.length) this.ready(st, i, now); else this.start(st, i, now);
    } else if (r.phase === 'item') {
      this.keep(st, now); it.done = true;
      if (it.counsel) st.run = newRun('counsel', r.index, null); else this.ready(st, r.index + 1, now);
    } else if (waitingCounsel(r)) r.startedAt = now;
    else this.ready(st, r.index + 1, now);
    st.by = { id: ME, at: now };
  },
  /* Si sta ancora cantando (o si aspetta l'inizio): il tasto principale non avvia niente, passa alla parte dopo. */
  skips(st, now) {
    const { run: r, meeting: m } = st, next = m.items[r.index + 1];
    return r.phase === 'ready' && m.items[r.index].kind === 'song' && !!next && next.kind !== 'song' && ['song', 'precount'].includes(deriveView(st, now).kind);
  },
  /* Primo avvio lontano dall'orario impostato (più di 10 minuti): risponde con l'inizio vero, stimato ai 5 minuti.
     Serve perché un orario sbagliato sembra un ritardo e accorcerebbe lo studio biblico senza motivo. */
  wrongStart(st, now) {
    const m = st.meeting, r = st.run;
    if (!m || !m.startAt || m.begun || !r || r.phase !== 'ready') return null;
    const i = r.index + (m.items[r.index].kind === 'song' ? 1 : 0);
    const real = now - sumSec(m.items.slice(0, i)) * 1000;
    return Math.abs(real - m.startAt) > 600000 ? Math.round(real / 300000) * 300000 : null;
  },
  setStart(st, ms) {
    const m = st.meeting, d = ms - m.startAt;
    m.startAt = ms;
    if (m.targetAt) m.targetAt += d;
    if (m.endAt) m.endAt += d;
    this.refit(st);
  },
  /* Cambia minuti (o numero del cantico) e interruttore di una parte, anche mentre è in corso. */
  edit(st, i, value, check) {
    const x = st.meeting.items[i], running = st.run.phase === 'item' && st.run.index === i, was = itemSec(x);
    if (x.kind === 'song') { if (value >= 0) x.number = value || null; }      // senza numero si vede solo il simbolo
    else if (value > 0 && clampSec(value * 60) !== this.sec(st, i)) {      // value in minuti, anche con i secondi (8.5 = 8:30)
      x.sec = clampSec(value * 60);
      if (x.timer) x.timer.extra = 0;
      if (running) st.run.extra = 0;
    }
    if (check != null) x[this.flexible(st, i) ? 'flex' : 'counsel'] = check;
    if (i > st.run.index && itemSec(x) !== was) this.refit(st);
  },
  sec(st, i) {
    const x = st.meeting.items[i], running = st.run.phase === 'item' && st.run.index === i;
    return Math.round(x.sec + ((running ? st.run.extra : x.timer && x.timer.extra) || 0));
  },
  value(st, i) {
    const x = st.meeting.items[i], running = st.run.phase === 'item' && st.run.index === i;
    return x.kind === 'song' ? x.number : Math.round((x.sec + ((running ? st.run.extra : x.timer && x.timer.extra) || 0)) / 60);
  },
  flexible: (st, i) => st.meeting.items[i].flex != null && !!st.meeting.targetAt,
  end(st, now) {
    if (!isManual(st)) st.last = st.run.phase === 'done' ? null : { meeting: st.meeting, run: st.run, at: now };
    st.meeting = st.run = null;
  },
  /* Dai consigli si torna alla parte a cui si riferiscono. */
  prev: st => (st.run.phase === 'counsel' ? st.run.index : shownIndex(st) - 1),
  next: st => (st.run.phase !== 'done' && shownIndex(st) + 1 < st.meeting.items.length ? shownIndex(st) + 1 : -1),
  /* PC e telefono premuti quasi insieme: conta solo il primo. */
  free: (st, now) => !st.by || st.by.id === ME || Math.abs(now - st.by.at) > 1500,
  info(st, now = Sync.now()) {
    if (isManual(st)) return { ready: { icon: 'play', label: 'Avvia' }, item: { icon: 'pause', label: 'Pausa' } }[st.run.phase] || { icon: 'play', label: 'Riprendi' };
    const r = st.run, items = st.meeting.items, it = items[r.index];
    if (r.phase === 'ready') {
      if (it.kind !== 'song') return { icon: 'play', label: 'Avvia' };
      const next = items[r.index + 1];
      if (!next) return { icon: 'end', label: 'Concludi' };
      return this.skips(st, now) || next.kind === 'song' ? { icon: 'skip', label: 'Parte successiva' } : { icon: 'play', label: `Avvia ${next.title}` };
    }
    // il tasto dice cosa succede dopo: «Termina» da solo sembrava la fine dell'adunanza
    if (r.phase === 'item') return it.counsel ? { icon: 'stop', label: 'Passa ai consigli' } : { icon: 'stop', label: 'Fine parte' };
    if (waitingCounsel(r)) return { icon: 'play', label: 'Avvia consigli' };
    return { icon: 'stop', label: 'Fine consigli' };
  },
  /* Mentre il tempo corre, «Successiva» farebbe come il tasto grande, ma saltando i consigli: si nasconde.
     Torna quando la parte è ferma, per saltarne una che non si fa. */
  running: st => !isManual(st) && !!st.run && (st.run.phase === 'item' || (st.run.phase === 'counsel' && st.run.startedAt != null)),
};

/* ---------- timer manuale ----------
   Fasi: ready (fermo, sull'iPad l'orologio) -> item (corre) -> stop (in pausa) -> item, oppure ready. */
const Manual = {
  open(st, { min = 5, up = false } = {}) {
    st.meeting = { tpl: 'libero', title: 'Timer manuale', startAt: null, targetAt: null, endAt: null,
      items: [{ kind: 'part', icon: 'timer', title: 'Timer', sec: clampMin(min) * 60, up: !!up }] };
    st.run = newRun('ready', 0, null);
  },
  main(st, now) {
    const r = st.run;
    if (r.phase === 'ready') st.run = newRun('item', 0, now);
    else if (r.phase === 'item') st.run = { ...newRun('stop', 0, null), accum: elapsedSec(r, now) * 1000 };
    else return this.resume(st, now);
    st.by = { id: ME, at: now };
  },
  /* Dalla pausa: si chiude questo timer, sul podio torna l'orologio e se ne può fare un altro. */
  finish(st, now) { if (st.run.phase !== 'stop') return; this.fresh(st); st.by = { id: ME, at: now }; },
  /* Un altro timer, con gli stessi minuti. */
  fresh(st) { this.take(st); st.run = newRun('ready', 0, null); },
  /* La durata preparata mentre il timer correva diventa quella vera. */
  take(st) { const it = st.meeting.items[0]; if (it.next) it.sec = it.next; delete it.next; },
  /* Chiude questo timer e fa partire subito il prossimo, già preparato. */
  startNext(st, now) { if (!this.waiting(st)) return; this.take(st); st.run = newRun('item', 0, now); st.by = { id: ME, at: now }; },
  waiting: st => (st.run.phase === 'item' && !st.meeting.items[0].up && st.meeting.items[0].next) || 0,
  resume(st, now) {
    if (st.run.phase !== 'stop') return;
    st.run = { ...newRun('item', 0, now), accum: st.run.accum };
    st.by = { id: ME, at: now };
  },
  /* Mentre corre non si tocca il tempo sullo schermo: si prepara il prossimo. */
  setMin(st, min) { this.setSec(st, min * 60); },
  setSec(st, sec) {
    const it = st.meeting.items[0];
    if (st.run.phase === 'item') { it.next = clampSec(sec); return; }
    if (st.run.phase === 'stop') this.fresh(st);
    it.sec = clampSec(sec);
  },
  setUp(st, up) { if (st.run.phase === 'stop') this.fresh(st); st.meeting.items[0].up = up; },
};

/* ---------- avviso di collegamento perso ----------
   Una pillola in basso, uguale su schermo e telecomando. Aspetta un attimo prima di comparire e, quando torna, lo dice. */
const Lost = {
  since: null, state: '',
  draw(node, now = Date.now()) {
    if (Sync.connected) this.since = null; else this.since = this.since || now;
    let want = this.since && now - this.since > 1500 ? 'lost' : '';
    if (!want && this.state === 'lost' && Sync.connected) this.back = now;
    if (!want && this.back && now - this.back < 2200) want = 'back';
    if (want === this.state) return;
    this.state = want;
    if (want) node.innerHTML = `<span class="dots">${want === 'back' ? ICONS.check : '<i></i><i></i><i></i>'}</span><span>${want === 'back' ? 'Di nuovo collegato' : 'Mi ricollego al computer'}</span>`;
    node.className = 'lost ' + (want ? 'on ' + want : '');
  },
};

/* ---------- collegamento al motore ---------- */
const Sync = {
  offset: 0,          // differenza tra orologio del PC e di questo dispositivo
  state: null,
  connected: false,
  listeners: [],
  now() { return Date.now() + this.offset; },
  async syncClock() {
    let best = Infinity;
    for (let i = 0; i < 5; i++) {
      try {
        const t0 = Date.now();
        const r = await fetch('/api/time', { cache: 'no-store' });
        const { now } = await r.json();
        const t1 = Date.now();
        if (t1 - t0 < best) { best = t1 - t0; this.offset = now - (t0 + t1) / 2; }
      } catch (e) { /* riprova più tardi */ }
    }
  },
  /* Invia lo stato, un comando alla volta. Risponde 'ok', oppure perché non è passato;
     in quel caso this.state contiene lo stato vero e i comandi già in coda si annullano. */
  queue: Promise.resolve(), epoch: 0,
  send(st) {
    st.rev = (st.rev || 0) + 1;
    const body = JSON.stringify(st), epoch = this.epoch;
    return this.queue = this.queue.then(async () => {
      if (epoch !== this.epoch) return 'superato';
      let out = 'errore';
      try {
        const r = await fetch('/api/state', { method: 'POST', body });
        if (r.ok) { this.raw = body; return 'ok'; }
        if (r.status === 409) { this.raw = await r.text(); out = 'superato'; }
        if (r.status === 401) out = 'scollegato';
      } catch (e) { /* motore non raggiungibile */ }
      this.epoch++;
      this.state = JSON.parse(this.raw || 'null');
      return out;
    });
  },
  open() {
    if (this.es) this.es.close();
    const es = this.es = new EventSource('/api/events?ruolo=' + (window.RUOLO || 'console'));
    es.onopen = () => { this.connected = true; this.syncClock(); if (this.onOpen) this.onOpen(); };
    es.onerror = () => { this.connected = false; };
    es.addEventListener('via', () => { es.close(); this.connected = false; if (this.onRemoved) this.onRemoved(); });
    es.onmessage = e => {
      this.connected = true;
      this.raw = e.data;
      this.state = JSON.parse(e.data);
      this.listeners.forEach(f => f(this.state));
    };
  },
  connect() {
    this.syncClock();
    setInterval(() => this.syncClock(), 60000);
    this.open();
  },
};
