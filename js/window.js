(() => {
    const menu = document.getElementById("scene");
    const video = document.getElementById("background-video");
    const canvas = document.getElementById("window-view");
    const ctx = canvas.getContext("2d");

    let timer;

    // [1] Reuse the existing aurora video
    function drawFrame() {
        if (video.readyState >= 2) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        }
    }

    // [2] Reveal original image when canvas is hidden
    function changeView() {
        clearInterval(timer);

        canvas.hidden = menu.value !== "aurora";

        if (canvas.hidden) return;

        drawFrame();
        timer = setInterval(drawFrame, 1000 / 12);
    }

    // [3] Initialise window selection
    menu.addEventListener("change", changeView);
    changeView();
})();