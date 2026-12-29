(() => {
    const canvas = document.getElementById("starfall");
    const ctx = canvas.getContext("2d");
    const sheet = new Image();

    //Animations 
    const frameMs = 1000 / 8; //8 fps

    sheet.onload = () => {
        ctx.imageSmoothingEnabled = false;

        const start = performance.now();

        function animate() {
            const elapsed = performance.now() - start;
            const frame = Math.floor(elapsed / frameMs) % 256;
            const column = frame % 16;
            const row = Math.floor(frame / 16);

            const frameWidth = sheet.naturalWidth / 16;
            const frameHeight = sheet.naturalHeight / 16;

            //Clear previous frame 
            ctx.clearRect(0, 0, 360, 360);

            //Draw current frame 
            ctx.drawImage(sheet, column * frameWidth, row * frameHeight, frameWidth, frameHeight, 113, 232 - frameHeight, frameWidth, frameHeight);

            setTimeout(animate, Math.ceil(frameMs - elapsed % frameMs));
        }

        animate();
    };

    sheet.onerror = () => console.error(`Failed to load spritesheet`);

    sheet.src = "assets/room/Starfall-256.webp";
})();


