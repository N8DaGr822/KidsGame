const listeners = new Map();
const active = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function notify() {
    const supported = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
    for (const ref of listeners.values()) ref.invokeMethodAsync('FullscreenChanged', active(), supported).catch(() => {});
}
export function watch(owner, reference) {
    if (!listeners.size) { document.addEventListener('fullscreenchange', notify); document.addEventListener('webkitfullscreenchange', notify); }
    listeners.set(owner, reference); notify();
}
export function unwatch(owner) {
    listeners.delete(owner);
    if (!listeners.size) { document.removeEventListener('fullscreenchange', notify); document.removeEventListener('webkitfullscreenchange', notify); }
}
export async function toggle() {
    try {
        if (active()) await (document.exitFullscreen?.() ?? document.webkitExitFullscreen?.());
        else { const el = document.documentElement; await (el.requestFullscreen?.() ?? el.webkitRequestFullscreen?.()); }
        notify(); return null;
    } catch { notify(); return 'Full screen could not start. You can keep playing here.'; }
}
