// Regular short-vowel CVC families. Full-word speech avoids isolated-rime TTS.
// Clues are also available to a nonvisual presentation; art will be theme-specific.
export const families = Object.freeze([
    { ending: 'at', words: [
        { word: 'hat', clue: 'Something you wear on your head.' },
        { word: 'cat', clue: 'An animal that says meow.' },
        { word: 'mat', clue: 'A small covering on the floor where you wipe your feet.' }
    ] },
    { ending: 'an', words: [
        { word: 'fan', clue: 'Something with spinning blades that blows cool air.' },
        { word: 'pan', clue: 'A shallow cooking dish with a handle.' },
        { word: 'can', clue: 'A metal container for food.' }
    ] },
    { ending: 'et', words: [
        { word: 'net', clue: 'A mesh tool used to catch a fish.' },
        { word: 'jet', clue: 'A fast airplane with jet engines.' },
        { word: 'wet', clue: 'How a cloth feels after it is dipped in water.' }
    ] },
    { ending: 'in', words: [
        { word: 'pin', clue: 'A small sharp fastener with a round head.' },
        { word: 'fin', clue: 'The part on a fish that helps it swim.' },
        { word: 'bin', clue: 'An open container for putting things away.' }
    ] },
    { ending: 'op', words: [
        { word: 'mop', clue: 'A long-handled tool for cleaning a wet floor.' },
        { word: 'top', clue: 'A small toy that spins on its point.' },
        { word: 'hop', clue: 'To jump on one foot.' }
    ] },
    { ending: 'ug', words: [
        { word: 'rug', clue: 'A soft covering for part of a floor.' },
        { word: 'bug', clue: 'A little insect.' },
        { word: 'mug', clue: 'A drinking cup with a handle.' }
    ] }
].map(family => Object.freeze({ ...family, words: Object.freeze(family.words.map(Object.freeze)) })));
