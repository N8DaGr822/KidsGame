import { families } from './families.js';
import { createWorkshop } from './round.js';
import { picture } from './art.js';
import { createOutputMotion } from './motion.js';
import { speak, stopSpeaking } from '../../js/interop.js';
const $ = id => document.getElementById(id);
const session = createWorkshop();
let muted = true, previousWord;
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
    const example = state.phase === 'example';
    const request = session.request();
    $('request-title').textContent = example ? 'Watch the machine!' : 'Can you make this?';
    $('clue').textContent = example ? 'Cat → mat. Change just the first letter.' : request.clue;
    $('clue-picture').innerHTML = picture(example ? 'mat' : request.word);
    $('clue-picture').setAttribute('role', 'img');
    $('clue-picture').setAttribute('aria-label', example ? 'Mat' : request.clue);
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
            button.onclick = () => { const result = session.choose(letter); render(); if (!muted && result.result !== 'inactive') speak(`You made ${result.view.madeWord}. ${result.result === 'retry' ? 'Try another first letter to match the request.' : 'You kept the same ending!'}`); };
            $('choices').append(button);
        }
        $('choices').dataset.key = choiceKey;
    }
    for (const b of $('choices').children) b.disabled = state.phase !== 'question';
    $('example-controls').hidden = !example;
    $('swap').hidden = state.first === 'm'; $('start').hidden = state.first !== 'm';
    $('hint').hidden = state.phase !== 'question';
    $('next').hidden = !state.canNext; $('replay').hidden = !state.canReplay;
    $('feedback').textContent = state.phase === 'complete' ? state.feedback + ' Family complete!' : state.feedback;
    $('progress').textContent = example ? '' : `${state.score} / ${state.total} requests`;
    document.querySelectorAll('[data-family]').forEach(b => b.setAttribute('aria-pressed', b.dataset.family === state.ending));
}
for (const family of families) {
    const button = document.createElement('button'); button.textContent = `-${family.ending}`;
    button.dataset.family = family.ending; button.setAttribute('aria-label', `${family.ending} word family`);
    button.onclick = () => { stopSpeaking(); outputMotion.settle(); session.changeFamily(family.ending); render(); };
    document.querySelector('nav').append(button);
}
$('swap').onclick = () => { session.exampleSwap(); render(); $('start').focus(); };
$('start').onclick = () => { outputMotion.settle(); session.start(); render(); $('choices').firstElementChild?.focus(); };
$('next').onclick = () => { stopSpeaking(); outputMotion.settle(); session.next(); render(); $('choices').firstElementChild?.focus(); };
$('replay').onclick = () => { stopSpeaking(); outputMotion.settle(); session.replay(); render(); $('choices').firstElementChild?.focus(); };
$('hint').onclick = () => { $('feedback').textContent = session.hint(); if (!muted) speak(session.hint()); };
$('listen').onclick = () => { muted = false; $('mute').textContent = 'Sound on'; $('mute').setAttribute('aria-pressed', 'false'); speak(session.listenText()); };
$('mute').onclick = () => { muted = !muted; stopSpeaking(); $('mute').textContent = muted ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', String(muted)); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { stopSpeaking(); outputMotion.settle(); } });
window.addEventListener('pagehide', () => { stopSpeaking(); outputMotion.settle(); });
render();
