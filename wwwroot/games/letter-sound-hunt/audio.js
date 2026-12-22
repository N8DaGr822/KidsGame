// Local recordings only; one cancelable sequence owns all feedback audio.
export function createHuntAudio(makeAudio = src => new Audio(src)) {
    let generation = 0, current, finish, context, oscillator;
    function stop() {
        generation++;
        if (current) { current.pause(); current.currentTime = 0; current = undefined; }
        finish?.(); finish = undefined;
        if (oscillator) { try { oscillator.stop(); } catch {} oscillator = undefined; }
    }
    async function play(names, buzz = false) {
        stop(); const own = generation;
        try {
            if (buzz) {
                context ??= new AudioContext(); await context.resume();
                if (own !== generation) return;
                const gain = context.createGain(); oscillator = context.createOscillator();
                oscillator.type = 'sine'; oscillator.frequency.value = 150;
                gain.gain.setValueAtTime(.035, context.currentTime);
                gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + .1);
                oscillator.connect(gain).connect(context.destination);
                const tone = oscillator;
                await new Promise(resolve => { tone.onended = resolve; tone.start(); tone.stop(context.currentTime + .11); });
                if (oscillator === tone) oscillator = undefined;
            }
            for (const name of names) {
                if (own !== generation) return;
                const clip = current = makeAudio(`audio/${name}.mp3`);
                const ended = new Promise(resolve => { finish = resolve; clip.onended = resolve; clip.onerror = resolve; });
                await clip.play(); await ended;
            }
        } catch { /* Visual coaching remains available when audio is unavailable. */ }
        finally { if (own === generation) { current = undefined; finish = undefined; } }
    }
    return { play, stop };
}
