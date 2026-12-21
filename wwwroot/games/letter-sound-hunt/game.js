import { scenes, select, backgrounds } from './scenes.js';
import { detectiveScenes } from './detective.js';
import { speak, stopSpeaking } from '../../js/interop.js';

let current = 0;
let found = new Set();
let muted = false;
let mode = 'easy';
const rounds = { easy: { current: 0, found: new Set() }, detective: { current: 0, found: new Set() } };
const activeScenes = () => mode === 'easy' ? scenes : detectiveScenes;
const $ = id => document.getElementById(id);
const say = text => { if (!muted) speak(text); };
function prompt() {
    const s = activeScenes()[current];
    return `Find five things that start with the first sound in ${s.example}. ${s.sound}`;
}
function setMuted(value) {
    muted = value;
    stopSpeaking();
    $('mute').textContent = muted ? 'Sound off' : 'Sound on';
    $('mute').setAttribute('aria-pressed', muted);
}
function count() {
    $('count').textContent = `${found.size} of 5 found`;
    $('tokens').innerHTML = Array.from({ length: 5 }, (_, i) =>
        `<span class="${i < found.size ? 'earned' : ''}">${i < found.size ? '✓' : '○'}</span>`).join('');
    $('completion').hidden = found.size !== 5;
}
function render(reset = true) {
    const s = activeScenes()[current];
    if (reset) found = new Set();
    stopSpeaking();
    $('easy-mode').setAttribute('aria-pressed', mode === 'easy');
    $('detective-mode').setAttribute('aria-pressed', mode === 'detective');
    $('scene').setAttribute('data-mode', mode);
    $('prompt').textContent = `${s.letter} ${s.letter.toLowerCase()} · ${s.title}`;
    $('sound').textContent = prompt();
    $('feedback').textContent = found.size === 5 ? 'You found all five! Next picture, or play this one again.' : mode === 'easy' ? 'Tap a picture object. Listen to its first sound.' : 'Picture Detective: look on, under, and beside things. Tap the objects themselves.';
    $('feedback').setAttribute('data-kind', 'start');
    document.querySelectorAll('[data-scene]').forEach(b =>
        b.setAttribute('aria-pressed', Number(b.dataset.scene) === current));
    const decor = mode === 'easy' ? backgrounds[current] : s.background;
    $('scene').innerHTML = `<title>${s.title}: find the ${s.letter} sound</title><rect width="600" height="500" fill="${s.sky}"/><path d="M0 250Q300 200 600 260V500H0Z" fill="${s.ground}"/>${decor}`;
    for (const o of s.objects) {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.setAttribute('transform', `translate(${o.x} ${o.y})`);
        g.setAttribute('role', 'button');
        g.setAttribute('tabindex', '0');
        g.setAttribute('aria-label', o.name);
        g.setAttribute('aria-pressed', 'false');
        const art = mode === 'easy' ? o.art : `<g transform="translate(${(100-100*o.scale)/2} ${100-o.foot*o.scale}) scale(${o.scale})">${o.art}</g>`;
        g.innerHTML = `<rect class="focus-ring" x="-5" y="-5" width="110" height="110" rx="18"/><g stroke="#3c4b50" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${art}</g><g class="tick"><circle cx="88" cy="7" r="14" fill="#245d43"/><path d="m81 7 5 5 9-11" fill="none" stroke="white" stroke-width="3"/></g>`;
        if (found.has(o.name)) { g.classList.add('found'); g.setAttribute('aria-pressed', 'true'); }
        const pick = () => {
            // Keep the completed picture and coaching stable until an explicit action.
            if (found.size === 5) return;
            $('scene').querySelectorAll('.trying').forEach(el => el.classList.remove('trying'));
            const result = select(s, found, o.name);
            const name = o.name[0].toUpperCase() + o.name.slice(1);
            let text = result === 'wrong'
                ? `${name}. A different first sound. Listen, then try another picture.`
                : result === 'duplicate'
                    ? `You already found ${o.name}. Look for another one.`
                    : `${name} starts like ${s.example}!`;
            if (result === 'wrong') g.classList.add('trying');
            if (result === 'correct' || result === 'complete') {
                g.classList.add('found');
                g.setAttribute('aria-pressed', 'true');
            }
            if (result === 'complete') text = 'You found all five! Next picture, or play this one again.';
            $('feedback').textContent = text;
            $('feedback').setAttribute('data-kind', result);
            count();
            say(text);
        };
        g.addEventListener('click', pick);
        g.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); }
        });
        $('scene').append(g);
    }
    count();
}
function startPicture(index, focus = false) {
    current = index;
    render();
    if (focus) $('listen').focus();
    say(prompt());
}
document.querySelectorAll('[data-scene]').forEach(b => b.onclick = () => {
    const index = Number(b.dataset.scene);
    if (index !== current) startPicture(index);
});
function switchMode(nextMode) {
    if (mode === nextMode) return;
    rounds[mode] = { current, found: new Set(found) };
    mode = nextMode;
    current = rounds[mode].current;
    found = new Set(rounds[mode].found);
    render(false);
    say(`${mode === 'easy' ? 'Easy' : 'Picture Detective'}. ${found.size === 5 ? 'You found them all. Choose Next Picture or Replay.' : prompt()}`);
}
$('easy-mode').onclick = () => switchMode('easy');
$('detective-mode').onclick = () => switchMode('detective');
$('replay').onclick = () => startPicture(current, true);
$('next').onclick = () => { if (found.size === 5) startPicture((current + 1) % scenes.length, true); };
$('listen').onclick = () => {
    setMuted(false);
    speak(found.size === 5 ? 'You found all five! Next picture, or play this one again.' : prompt());
};
$('mute').onclick = () => setMuted(!muted);
document.addEventListener('visibilitychange', () => { if (document.hidden) stopSpeaking(); });
window.addEventListener('pagehide', stopSpeaking);
render();
