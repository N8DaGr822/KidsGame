import { families } from './families.js';

function shuffle(items, random) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
        const value = random();
        if (!Number.isFinite(value) || value < 0 || value >= 1) throw new RangeError('Random must return [0, 1).');
        const j = Math.floor(value * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

// UI-independent session. No timers, storage, audio, DOM, or network side effects.
// The view owns a stationary ending and animates only `first` when it changes.
export function createWorkshop({ random = Math.random } = {}) {
    let family = families[0], index = 0, phase = 'example', first = 'c', score = 0;
    let feedback = 'Keep the ending. Change the first letter to make a new word.';
    let choices = [];
    const target = () => family.words[index];
    function prepare() {
        phase = 'question'; feedback = 'Choose the first letter. The ending stays the same.';
        choices = shuffle(family.words.map(item => item.word[0]), random);
    }
    function view() {
        // No answer word in the visible question model. Clues and Listen are explicit.
        return Object.freeze({ ending: family.ending, first, phase, score,
            madeWord: first ? first + family.ending : null, total: family.words.length, choices: Object.freeze([...choices]), feedback,
            completedWord: phase === 'correct' || phase === 'complete' || phase === 'example' ? first + family.ending : null,
            canNext: phase === 'correct', canReplay: phase === 'complete' });
    }
    return Object.freeze({
        view,
        exampleSwap() {
            if (phase !== 'example') return view();
            first = 'm'; feedback = 'Cat becomes mat. Only the first letter changed. The ending stayed the same.';
            return view();
        },
        start() {
            if (phase === 'example') prepare();
            return view();
        },
        choose(letter) {
            if (phase !== 'question') return { result: 'inactive', view: view() };
            if (!choices.includes(letter)) return { result: 'invalid', view: view() };
            if (letter !== target().word[0]) {
                first = letter; feedback = `You made ${letter + family.ending}! Try another first letter to make the requested picture.`;
                return { result: 'retry', view: view() };
            }
            first = letter; score++;
            phase = index === family.words.length - 1 ? 'complete' : 'correct';
            feedback = `${target().word}! Same ending: -${family.ending}. You changed only the first letter.`;
            return { result: phase, view: view() };
        },
        next() {
            if (phase === 'correct') { index++; prepare(); }
            return view();
        },
        replay() { index = 0; score = 0; prepare(); return view(); },
        changeFamily(ending) {
            const next = families.find(item => item.ending === ending);
            if (!next) throw new RangeError('Unknown word family.');
            if (next === family) return view();
            family = next; index = 0; score = 0; first = ''; prepare(); return view();
        },
        request() { return Object.freeze({ ...target() }); },
        clue() {
            return phase === 'example' ? 'Change cat into mat.' : target().clue;
        },
        hint() {
            return phase === 'question' ? `Try the letter ${target().word[0]}.` : view().feedback;
        },
        listenText() {
            if (phase === 'example') return 'Cat. Change the first letter to make mat.';
            if (phase === 'question') return `${target().word}. Which letter comes first in ${target().word}?`;
            return `${target().word}. You kept the same ending.`;
        }
    });
}
