// Réglages du joueur (gardés sur l'appareil) et niveaux de qualité graphique.
export const ld = (k, d) => { try { const v = localStorage.getItem('blokshot-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
export const sv = (k, v) => { try { localStorage.setItem('blokshot-' + k, JSON.stringify(v)); } catch (e) { } if (k === 'prof' || k === 'prim' || k === 'sec') dispatchEvent(new Event('blokshot-save')); };
export const TOUCH = matchMedia('(pointer:coarse)').matches && 'ontouchstart' in window;

// Niveaux de qualité. pr = résolution max (densité de pixels), shadow = taille de la carte d'ombres (0 = sans),
// dyn = les personnages projettent une vraie ombre (sinon une tache sous les pieds), fx = quantité de particules.
export const QUALITY = {
  low: { name: 'Basse', pr: 0.85, shadow: 0, dyn: false, fx: 0.5, clouds: false },
  med: { name: 'Moyenne', pr: 1.25, shadow: 1024, dyn: false, fx: 0.8, clouds: true },
  high: { name: 'Haute', pr: 1.5, shadow: 2048, dyn: true, fx: 1, clouds: true },
  ultra: { name: 'Ultra', pr: 2, shadow: 4096, dyn: true, fx: 1.4, clouds: true }
};

// Actions qu'on peut changer de touche. code = KeyboardEvent.code (position de la touche, marche en AZERTY).
export const ACTIONS = [
  ['fwd', 'Avancer', 'KeyW'], ['back', 'Reculer', 'KeyS'], ['left', 'Aller à gauche', 'KeyA'], ['right', 'Aller à droite', 'KeyD'],
  ['jump', 'Sauter', 'Space'], ['crouch', 'S\'accroupir / glisser', 'KeyC'], ['reload', 'Recharger', 'KeyR'],
  ['nade', 'Lancer une grenade', 'KeyG'], ['board', 'Classement', 'Tab'], ['melee', 'Couteau', 'KeyV'], ['emote', 'Émotes', 'KeyB']
];

export const DEFAULTS = {
  sens: 1, adsSens: 0.8, invY: false, hfov: 100, vol: 0.6, auto: true, assist: true,
  quality: TOUCH ? 'med' : 'high', res: 1, fps: false, bob: true,
  xhStyle: 'cross', xhColor: '#ffffff', xhSize: 1, minimap: true, dmgNum: true, hudScale: 1,
  touchSize: 1, touchOp: 0.55, binds: {}
};

export const SET = Object.assign({}, DEFAULTS, ld('set', {}));
if (!QUALITY[SET.quality]) SET.quality = DEFAULTS.quality;
// Tir automatique activé par défaut partout (une fois, même pour ceux qui l'avaient déjà réglé).
if (!SET.autoV2) { SET.auto = true; SET.autoV2 = 1; }
export const saveSet = () => sv('set', SET);
saveSet();
export const Q = () => QUALITY[SET.quality] || QUALITY.med;

// Touche d'une action (avec les touches de secours historiques).
export const bindOf = a => SET.binds[a] || (ACTIONS.find(x => x[0] === a) || [])[2];
const EXTRA = { fwd: ['ArrowUp'], back: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], crouch: ['ShiftLeft', 'ShiftRight'] };
export function isDown(keys, a) {
  if (keys[bindOf(a)]) return true;
  if (!SET.binds[a] && EXTRA[a]) for (const k of EXTRA[a]) if (keys[k]) return true;
  return false;
}
export function actionOf(code) {
  for (const [a] of ACTIONS) if (bindOf(a) === code) return a;
  for (const a in EXTRA) if (!SET.binds[a] && EXTRA[a].includes(code)) return a;
  return null;
}

// Nom lisible d'une touche (suit la disposition du clavier quand le navigateur la donne).
let LAYOUT = null;
try { if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then(m => { LAYOUT = m; }).catch(() => { }); } catch (e) { }
const NAMES = { Space: 'Espace', Tab: 'Tab', ShiftLeft: 'Maj', ShiftRight: 'Maj droite', ControlLeft: 'Ctrl', ControlRight: 'Ctrl droit', AltLeft: 'Alt', CapsLock: 'Verr. maj', Enter: 'Entrée', Backspace: 'Retour', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Backquote: '²' };
export function keyName(code) {
  if (!code) return '—';
  if (LAYOUT && LAYOUT.get(code)) return LAYOUT.get(code).toUpperCase();
  if (NAMES[code]) return NAMES[code];
  if (/^Key/.test(code)) return code.slice(3);
  if (/^Digit/.test(code)) return code.slice(5);
  if (/^Numpad/.test(code)) return 'Pavé ' + code.slice(6);
  return code;
}
