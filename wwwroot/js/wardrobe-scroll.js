// Dedicated touch-sized scrollbar for the wardrobe only. Native scrolling
// remains the source of truth; no page-wide touch/zoom or wheel interception.
const bindings = new WeakMap();
export function attach(root, content, rail) {
    detach(root);
    const thumb = rail.firstElementChild;
    let pointer, offset = 0, frame;
    const maximum = () => Math.max(0, content.scrollHeight - content.clientHeight);
    function sync() {
        const max = maximum(), visible = max > 1;
        root.dataset.scrollable = String(visible); rail.hidden = !visible;
        if (!visible) return;
        const height = rail.clientHeight;
        const size = Math.min(height, Math.max(48, height * content.clientHeight / content.scrollHeight));
        const fraction = Math.min(1, Math.max(0, content.scrollTop / maximum()));
        thumb.style.height = `${size}px`;
        thumb.style.transform = `translateY(${fraction * (height - size)}px)`;
        rail.setAttribute('aria-valuenow', String(Math.round(fraction * 100)));
        rail.setAttribute('aria-valuetext', `${Math.round(fraction * 100)}% through wardrobe`);
    }
    function schedule() { cancelAnimationFrame(frame); frame = requestAnimationFrame(sync); }
    function move(event) {
        if (pointer !== event.pointerId) return;
        event.preventDefault(); event.stopPropagation();
        const travel = rail.clientHeight - thumb.offsetHeight;
        if (travel > 0) content.scrollTop = Math.max(0, Math.min(1, (event.clientY - rail.getBoundingClientRect().top - offset) / travel)) * maximum();
        sync();
    }
    function down(event) {
        if (!event.isPrimary || event.button !== 0 || rail.hidden) return;
        event.preventDefault(); event.stopPropagation();
        pointer = event.pointerId;
        const box = thumb.getBoundingClientRect();
        offset = event.clientY >= box.top && event.clientY <= box.bottom ? event.clientY - box.top : box.height / 2;
        rail.setPointerCapture(pointer); rail.focus({preventScroll:true}); rail.classList.add('dragging'); move(event);
    }
    function end(event) {
        if (event?.pointerId !== undefined && event.pointerId !== pointer) return;
        if (pointer !== undefined && rail.hasPointerCapture(pointer)) rail.releasePointerCapture(pointer);
        pointer = undefined; rail.classList.remove('dragging');
    }
    function key(event) {
        const delta = {ArrowDown:48, ArrowUp:-48, PageDown:content.clientHeight*.8, PageUp:-content.clientHeight*.8};
        if (event.key === 'Home') content.scrollTop = 0;
        else if (event.key === 'End') content.scrollTop = maximum();
        else if (event.key in delta) content.scrollTop += delta[event.key];
        else return; // Tab/Shift+Tab and zoom keys keep their normal behavior.
        event.preventDefault(); event.stopPropagation(); sync();
    }
    rail.addEventListener('pointerdown', down); rail.addEventListener('pointermove', move);
    for (const name of ['pointerup','pointercancel','lostpointercapture']) rail.addEventListener(name,end);
    rail.addEventListener('blur',end); rail.addEventListener('keydown',key);
    content.addEventListener('scroll',schedule,{passive:true});
    const resize = new ResizeObserver(schedule); resize.observe(content); resize.observe(rail);
    // Blazor swaps categories/tabs and images finish loading independently.
    const mutation = new MutationObserver(schedule); mutation.observe(content,{subtree:true,childList:true});
    content.addEventListener('load',schedule,true); window.addEventListener('resize',schedule);
    bindings.set(root,()=>{end();cancelAnimationFrame(frame);resize.disconnect();mutation.disconnect();content.removeEventListener('scroll',schedule);content.removeEventListener('load',schedule,true);window.removeEventListener('resize',schedule);rail.removeEventListener('pointerdown',down);rail.removeEventListener('pointermove',move);for(const name of ['pointerup','pointercancel','lostpointercapture'])rail.removeEventListener(name,end);rail.removeEventListener('blur',end);rail.removeEventListener('keydown',key);});
    sync();
}
export function detach(root) { bindings.get(root)?.(); bindings.delete(root); }
