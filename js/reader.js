((() => {
    // [1]Retrive a file and check the HTTP response 
    async function loadFile(path) {
        const response = await fetch(path);

        if (!response.ok) {
            throw new Error(`${path}: HTTP ${response.status}`);
        }
        return response; 
    }

    //[2] Load an individual content directory
    async function loadDirectory(container) {
        const directory = container.dataset.directory;

        try {
            //[2A] Retrive the list of articles
            const response = await loadFile(`${directory}/index.json`);
            const files = await response.json();

            //[2B] Loading each article
            for (const file of files) {
                try {
                    const article = await loadFile(`${directory}/${file}`);
                    const content = await article.text();   
                    container.insertAdjacentHTML('beforeend', content);
                } catch (error) {
                    console.error(error);
                }
            }   
        } catch (error) {
            console.error(error);
            container.textContent = "Unable to load this section";
        }
    }

    // [3] Keep one page open across all three tabs.
    const reader = document.querySelector(".reader");
    let current = null;

    function closePage(restoreFocus = true) {
        if (!current) return;

        const { section, page, link, scroll } = current;
        if (section.classList.contains("journal") && location.hash === "#journal/" + link.id) {
            history.replaceState(null, "", location.pathname + location.search);
        }
        page.classList.remove("active-page");
        page.dispatchEvent(new Event("readerclose"));
        section.classList.remove("reading-page");
        section.scrollTop = scroll;
        if (restoreFocus) link.focus({ preventScroll: true });
        current = null;
    }

    function bindPage(link, page) {
        const section = link.closest("section");
        const back = page.querySelector(".book-bar button");
        const frame = page.querySelector(".guestbook-frame");
        page.classList.add("reader-page");

        // [3a] Reuse the listing thumbnail, including CSS sprites.
        const heading = page.querySelector(".book-bar strong, .book-bar a");
        if (frame) {
            heading.textContent = "Guestbook ↗";
            heading.title = "Open Guestbook in a new tab";
            heading.setAttribute("aria-label", heading.title);
        }
        const icon = link.querySelector(".thumb")?.cloneNode(false);
        if (icon) {
            icon.setAttribute("aria-hidden", "true");
            heading.before(icon);
        }

        link.addEventListener("click", () => {
            closePage(false);
            current = { section, page, link, scroll: section.scrollTop };
            if (section.classList.contains("journal") && link.id) {
                const hash = "#journal/" + link.id;
                if (location.hash !== hash) history.pushState(null, "", hash);
            }
            section.classList.add("reading-page");
            page.classList.add("active-page");
            section.scrollTop = 0;
            page.lastElementChild.scrollTop = 0;

            if (frame && !frame.hasAttribute("src")) {
                frame.src = page.querySelector(".book-bar a").href;
            }
            back.focus({ preventScroll: true });
            showReader();
            page.dispatchEvent(new Event("readeropen"));
        });

        back.addEventListener("click", () => closePage());
    }

    // [4] Reuse the existing summaries and articles from each directory.
    function prepareArticle(details) {
        const summary = details.querySelector(":scope > summary");
        const article = details.querySelector(":scope > article");
        if (!summary || !article) return;

        const topic = details.closest("section").getAttribute("aria-label");
        const title = summary.querySelector("span:last-child")?.firstChild?.textContent.trim() || topic;
        const link = document.createElement("button");
        link.type = "button";
        link.className = "book-link";
        if (details.id) link.id = details.id;
        link.append(...summary.childNodes);

        const page = document.createElement("div");
        page.innerHTML = '<div class="book-bar"><button type="button"></button><strong></strong></div>';
        page.querySelector("button").textContent = "↩ Back to " + topic;
        page.querySelector("strong").textContent = title;
        page.append(article);
        details.replaceWith(link, page);
        bindPage(link, page);
    }

    // [5] Keep desk shortcuts and tabs in sync.
    function showReader() {
        if (window.matchMedia("(orientation: portrait)").matches) {
            reader.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }

    function openTopic(topic, selector) {
        closePage(false);
        document.getElementById(topic).checked = true;
        const section = reader.querySelector("." + topic);
        section.scrollTop = 0;
        const link = selector && section.querySelector(selector);
        if (link) link.click();
        else showReader();
    }

    // [5a] Resolve shared links after the journal entries have loaded.
    function routeJournal() {
        const prefix = "#journal/";
        if (!location.hash.startsWith(prefix)) {
            if (current?.section.classList.contains("journal")) closePage(false);
            return;
        }

        const id = location.hash.slice(prefix.length);
        const link = document.getElementById(id);
        if (!link?.matches(".reader .journal .book-link")) {
            openTopic("journal");
            return;
        }
        if (current?.link !== link) openTopic("journal", "#" + CSS.escape(id));
    }

    async function initialise() {
        const containers = reader.querySelectorAll("[data-directory]");
        await Promise.all(Array.from(containers, loadDirectory));

        const guestbook = reader.querySelector("#guestbook");
        const link = reader.querySelector('[aria-controls="guestbook"]');
        if (guestbook && link) bindPage(link, guestbook);

        reader.querySelectorAll("[data-directory] > details").forEach(prepareArticle);
        reader.querySelector(".topics").addEventListener("change", () => closePage(false));
        document.getElementById("room-projects").onclick = () => openTopic("projects");
        document.getElementById("room-about").onclick = () => openTopic("journal", "#about-me");
        document.getElementById("room-guestbook").onclick = () => openTopic("fluff", '[aria-controls="guestbook"]');
    

        initialiseNeighbours();
        setupMarbles();
        setupHourStickers(); 
        initialiseArchive(reader, openTopic, closePage);
        window.addEventListener("hashchange", routeJournal);
        routeJournal();

        if (location.hash === "#marbles") {
            openTopic("fluff", "#marbles");
        }

        if (location.hash === "#neighbours") {
            openTopic("fluff", "#neighbours");
        }
    }

    // [6] Link to CodeAvali and swap buttons
    function initialiseNeighbours() {
        document.getElementById("share-site").onclick = () => {
            openTopic("fluff", "#neighbours");
        };

        const article = reader.querySelector(".neighbourhood");

        if (!article) return;

        // [6a] Guestbook shortcut
        article.querySelector("#swap").onclick = () => {
            openTopic("fluff", '[aria-controls="guestbook"]');
        };

        const fallback = article.querySelector("textarea");

        // [6b] Generate website button HTML
        for (const button of article.querySelectorAll(".badges button")) {
            const file = button.parentElement.querySelector("a").getAttribute("href").split("/").pop();

            const code = `<a href="https://codeavali.neocities.org/"><img src="${file}" width="88" height="31" alt="CodeAvali"></a>`;

            let timer;

            button.onclick = async () => {
                try {
                    await navigator.clipboard.writeText(code);

                    button.textContent = "Copied!";

                    clearTimeout(timer);

                    timer = setTimeout(() => {
                        button.textContent = "Copy HTML";
                    }, 1800);

                } catch {
                    fallback.hidden = false;
                    fallback.value = code;
                    fallback.focus();
                    fallback.select();
                }
            };
        }
    }

    initialise();
})());
