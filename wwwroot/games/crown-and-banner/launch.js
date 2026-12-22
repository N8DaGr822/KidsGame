// Adapter for this repository's prebuilt local game. Only an explicit host
// Play/Play again opts in; direct visits and Game choices retain faction setup.
// Disconnect before clicking, and leave an already-restored realm alone.
if (new URLSearchParams(location.search).get('quickstart') === '1') {
    const observer = new MutationObserver(startWhenReady);
    function startWhenReady() {
        const start = document.querySelector('button.start-button');
        if (start && !start.disabled) { observer.disconnect(); start.click(); }
        else if (document.querySelector('button.end-turn-button:not(.start-button)')) observer.disconnect();
    }
    observer.observe(document.getElementById('root'), {childList:true, subtree:true});
    startWhenReady();
    window.addEventListener('pagehide', () => observer.disconnect(), {once:true});
}
