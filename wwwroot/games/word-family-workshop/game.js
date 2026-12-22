import { families } from './families.js';
import { createMachine } from './round.js';
import { picture } from './art.js';
import { createOutputMotion } from './motion.js';
import { createWordAudio } from './audio.js';
const audio = createWordAudio();
const stopSpeaking = () => audio.stop();
const $ = id => document.getElementById(id);
const session = createMachine();
let muted = false, previousWord;
function changeWord(action) {
    const before = session.view().madeWord;
    stopSpeaking();
    action();
    render();
    const word = session.view().madeWord;
    if (!muted && word && word !== before) void audio.play(word);
}
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const outputMotion = createOutputMotion($('output'), (word, markup) => {
    const layer = document.createElement('div');
    layer.className = 'output-art'; layer.setAttribute('aria-hidden', 'true'); layer.dataset.word = word; layer.innerHTML = markup;
    return layer;
}, () => motionPreference.matches);
motionPreference.addEventListener('change', () => { if (motionPreference.matches) outputMotion.settle(); });
function render() {
    const state = session.view();
    $('first').textContent = state.first || '?';
    // Do not replace or animate this node: the suffix stays physically locked.
    if ($('ending').textContent !== state.ending) $('ending').textContent = state.ending;
    const explore = state.mode === 'explore';
    document.querySelector('.request').hidden = explore;
    $('explore').setAttribute('aria-pressed', String(explore));
    $('challenge').setAttribute('aria-pressed', String(!explore));
    document.body.dataset.mode = state.mode;
    const request = session.request();
    $('request-title').textContent = 'Can you make this?';
    $('clue').textContent = request.clue;
    $('clue-picture').innerHTML = picture(request.word);
    $('clue-picture').setAttribute('role', 'img');
    $('clue-picture').setAttribute('aria-label', request.clue);
    if (previousWord !== state.madeWord) {
        outputMotion.show(state.madeWord, state.madeWord ? picture(state.madeWord) : '');
        $('output').setAttribute('aria-label', state.madeWord || 'Ready for a word');
        $('first').classList.remove('snap');
        void $('output').offsetWidth;
        $('first').classList.add('snap');
        previousWord = state.madeWord;
    }
    $('made-word').textContent = state.madeWord || '• • •';
    const choiceKey = `${state.ending}:${state.choices.join('')}`;
    if ($('choices').dataset.key !== choiceKey) {
        $('choices').replaceChildren();
        for (const letter of state.choices) {
            const button = document.createElement('button'); button.textContent = letter;
            button.setAttribute('aria-label', `First letter ${letter}`);
            button.onclick = () => { changeWord(() => session.choose(letter)); };
            $('choices').append(button);
        }
        $('choices').dataset.key = choiceKey;
    }
    for (const b of $('choices').children) b.disabled = !explore && state.phase !== 'question';
    $('hint').hidden = state.phase !== 'question';
    $('next').hidden = !state.canNext; $('replay').hidden = !state.canReplay;
    $('feedback').textContent = state.phase === 'complete' ? state.feedback + ' Family complete!' : state.feedback;
    $('progress').textContent = explore ? '' : `${state.score} / ${state.total} requests`;
    document.querySelectorAll('[data-family]').forEach(b => b.setAttribute('aria-pressed', b.dataset.family === state.ending));
}
for (const family of families) {
    const button = document.createElement('button'); button.textContent = `-${family.ending}`;
    button.dataset.family = family.ending; button.setAttribute('aria-label', `${family.ending} word family`);
    button.onclick = () => { outputMotion.settle(); changeWord(() => session.changeFamily(family.ending)); };
    document.querySelector('nav').append(button);
}
for (const [id,mode] of [['explore','explore'],['challenge','challenge']]) $(id).onclick = () => { stopSpeaking(); outputMotion.settle(); session.changeMode(mode); render(); };
$('next').onclick = () => { stopSpeaking(); outputMotion.settle(); session.next(); render(); $('choices').firstElementChild?.focus(); };
$('replay').onclick = () => { stopSpeaking(); outputMotion.settle(); session.replay(); render(); $('choices').firstElementChild?.focus(); };
$('hint').onclick = () => { $('feedback').textContent = session.hint(); };
$('listen').onclick = async () => { muted = false; $('mute').textContent = 'Sound on'; $('mute').setAttribute('aria-pressed','false'); if (await audio.play(session.listenWord()) === false) $('feedback').textContent = 'Tap Listen to try the word again.'; };
$('mute').onclick = () => { muted = !muted; stopSpeaking(); $('mute').textContent = muted ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', String(muted)); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { stopSpeaking(); outputMotion.settle(); } });
window.addEventListener('pagehide', () => { stopSpeaking(); outputMotion.settle(); });
$('mute').textContent = 'Sound on';
$('mute').setAttribute('aria-pressed', 'false');
render();
