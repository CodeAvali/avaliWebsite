(async () => {
    const icon = document.getElementById('tab-icon');
    const sheet = new Image();
    sheet.src = 'assets/icons/favicon-sheet.png';
    try {
        await sheet.decode();
    } catch {
        return;
    }

    // [1] Cache 32 Wink frames followed by 32 Asleep frames.
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 32;
    const ctx = canvas.getContext('2d');
    const frames = Array.from({length: 64}, (_, i) => {
        ctx.clearRect(0, 0, 32, 32);
        ctx.drawImage(sheet, i % 8 * 32, Math.floor(i / 8) * 32, 32, 32, 0, 0, 32, 32);
        return canvas.toDataURL();
    });

    // [2] Restart the appropriate loop when tab visibility changes.
    let timer;
    function changePose() {
        clearTimeout(timer);
        const offset = document.hidden ? 32 : 0;
        const start = performance.now();

        function play() {
            const elapsed = performance.now() - start;
            const url = frames[offset + Math.floor(elapsed / 125) % 32];
            if (icon.href !== url) icon.href = url;
            timer = setTimeout(play, Math.ceil(125 - elapsed % 125));
        }
        play();
    }

    document.addEventListener('visibilitychange', changePose);
    changePose();
})();
