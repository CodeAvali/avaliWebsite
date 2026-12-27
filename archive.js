// [1] Keep the archive index and its lists in the same reader.
function initialiseArchive(reader, openTopic, closePage) {
    const archive = reader.querySelector(".archive");
    if (!archive) return;
    const page = archive.closest(".reader-page");
    const menu = archive.querySelector("nav");
    const back = page.querySelector(".book-bar button");
    const title = page.querySelector(".book-bar strong");
    const original = back.textContent;
    let selected;

    function showList() {
        if (!page.classList.contains("active-page")) return;
        const previous = selected;
        selected = Array.from(menu.querySelectorAll("a")).find(a => a.hash === location.hash);
        menu.hidden = !!selected;
        for (const list of archive.querySelectorAll("[data-archive]")) {
            list.hidden = selected?.hash !== "#archive/" + list.dataset.archive;
        }
        title.textContent = selected ? selected.textContent : "Archive";
        back.textContent = selected ? "↩ Back to Archive" : original;
        archive.scrollTop = 0;
        (selected ? back : previous || back).focus({ preventScroll: true });
    }

    function route() {
        if (!/^#archive(?:\/|$)/.test(location.hash)) {
            if (page.classList.contains("active-page")) closePage();
            return;
        }
        if (!page.classList.contains("active-page")) openTopic("fluff", "#archive");
        else showList();
    }
    page.addEventListener("readeropen", () => {
        if (!location.hash.startsWith("#archive")) history.replaceState(null, "", "#archive");
        showList();
    });
    page.addEventListener("readerclose", () => {
        selected = null;
        if (location.hash.startsWith("#archive")) history.replaceState(null, "", location.pathname + location.search);
    });
    back.addEventListener("click", event => {
        if (!selected) return;
        event.stopImmediatePropagation();
        history.replaceState(null, "", "#archive");
        showList();
    }, true);
    window.addEventListener("hashchange", route);
    route();
}

