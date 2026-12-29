(() => {
    // [0] Temporary copy notification
    const notification = document.getElementById("copy-notification");
    let notificationTimer;

    function notify(message) {
        clearTimeout(notificationTimer);

        notification.textContent = message;
        notification.classList.add("visible");

        notificationTimer = setTimeout(() => {
            notification.classList.remove("visible");
        }, 2000);
    }
    // [1] Copy a sticker to the clipboard
    async function copySticker(button) {
        const image = button.querySelector("img");

        try {
            const data = fetch(button.dataset.copy || image.src).then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}`);
                }

                return response.blob();
            });

            await navigator.clipboard.write([
                new ClipboardItem({
                    "image/png": data
                })
            ]);

            if (button.dataset.copy) {
                const emotion = image.alt.replace(/^Copy Starfall: /, "");
                notify(`Starfall [${emotion}] copied as PNG!`);
            } else {
                notify("Christmas Rem is going home with you!");
            }
        } catch (error) {
            notify("Copy failed — try right-clicking or holding the image.");
        }
    }

    // [2] Bind all copyable stickers
    // [2] Bind all copyable stickers
    const stickers = document.querySelectorAll(".stickers .copyable");

    for (const sticker of stickers) {
        // [2a] Initialise optional sticker sound
        const sound = sticker.dataset.sound
            ? new Audio(sticker.dataset.sound)
            : null;

        if (sound) {
            sound.volume = 0.5;
        }

        // [2b] Play sound and copy sticker
        sticker.addEventListener("click", event => {
        // [2c] Download the animated GIF
            if (event.shiftKey && sticker.dataset.copy) {
                const download = document.createElement("a");

                download.href = sticker.querySelector("img").src;
                download.download = "";
                download.click();

                return;
            }
            if (sound) {
                const instance = sound.cloneNode();

                instance.volume = 0.3;

                instance.play().catch(error => {
                    console.warn("Sticker sound failed:", error);
                });
            }

            copySticker(sticker);
        });
    }
})();