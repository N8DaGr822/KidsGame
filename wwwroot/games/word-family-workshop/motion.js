// Two real SVG layers overlap; cancellation settles the latest product immediately.
// No timers. The generation check prevents canceled animation promises touching a new round.
export function createOutputMotion(container, makeLayer, reduced = () => false) {
    let generation = 0, animations = [];
    function settle() {
        generation++;
        for (const animation of animations) animation.cancel();
        animations = [];
        const latest = container.lastElementChild;
        container.replaceChildren(...(latest ? [latest] : []));
    }
    function show(word, markup) {
        settle();
        const turn = generation;
        const outgoing = container.lastElementChild;
        if (!word) { container.replaceChildren(); return; }
        const incoming = makeLayer(word, markup);
        if (!outgoing || reduced() || typeof incoming.animate !== 'function') {
            container.replaceChildren(incoming); return;
        }
        container.append(incoming);
        animations = [
            outgoing.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.85)' }],
                { duration: 190, easing: 'ease-in', fill: 'both' }),
            incoming.animate([{ opacity: 0, transform: 'scale(.86) translateY(8px)' }, { opacity: 1, transform: 'scale(1) translateY(0)' }],
                { duration: 300, easing: 'ease-out', fill: 'both' })
        ];
        Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
            if (generation !== turn) return;
            settle();
        });
    }
    return Object.freeze({ show, settle });
}
