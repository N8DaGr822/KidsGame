// Packaged whole words only. Only explicit selections/Listen play; no OS voice or runtime TTS dependency.
export function createWordAudio(makeAudio = src => new Audio(src)) {
    let current, generation = 0;
    function stop() { generation++; if (current) { current.pause(); current.currentTime = 0; current = undefined; } }
    return { stop, async play(word) {
        stop(); const own = generation;
        const clip = current = makeAudio(`audio/${word}.mp3`);
        try { await clip.play(); return own === generation ? true : null; }
        catch { if (own !== generation) return null; stop(); return false; }
    }};
}
