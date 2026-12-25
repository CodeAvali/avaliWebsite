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

    // [3]Navigate to a topic and optionally expand an article 
    function openTopic(topic, articleId = null) {
        const input = document.getElementById(topic);
        const reader = document.querySelector(".reader");

        if (!input) return;

        //[3a] Selecting the appropriate topic 
        input.checked = true; 

        const section = reader.querySelector("."+topic);

        // [3b] collapse previously opened articles 
        for (const article of section.querySelectorAll("details")) {
            article.open = false; 
        }

        section.scrollTop = 0; 

        //[3C] Expand a specific article if requested
        if (articleId) {
            const article = document.getElementById(articleId);

            if (article) {
                article.open = true; 
                
                section.scrollTop = article.getBoundingClientRect().top - section.getBoundingClientRect().top;
            }
        }

        //[3D] bring the reader into view on portrait displays:
        if (window.matchMedia("(orientation: portrait)").matches) {
            reader.scrollIntoView({behavior: "smooth", block: "start"});
        }

    }
    // [4] Bind room navigation buttons
    function initialiseNavigation() {
        const projects = document.getElementById("room-projects");
        const about = document.getElementById("room-about");
        const guestbook = document.getElementById("room-guestbook");

        // [4a] Laptop
        projects.addEventListener("click", () => {
            openTopic("projects");
        });

        // [4b] Starfall
        about.addEventListener("click", () => {
            openTopic("journal", "about-me");
        });

        // [4c] Guestbook
        guestbook.addEventListener("click", () => {
            document.getElementById("fluff").checked = true;
            document.querySelector(".book-link").click();
        });
    }

    // [5] Initialise guestbook navigation
    function initialiseGuestbook() {
        const reader = document.querySelector(".reader");
        const link = reader.querySelector(".book-link");
        const back = reader.querySelector("#back");
        const frame = reader.querySelector(".guestbook-frame");
        const external = reader.querySelector(".book-bar a");

        if (!link || !back || !frame || !external) return;

        // [5a] Open the guestbook
        link.addEventListener("click", () => {
            reader.classList.add("reading");

            if (!frame.hasAttribute("src")) {
                frame.src = external.href;
            }

            back.focus({ preventScroll: true });

            if (window.matchMedia("(orientation: portrait)").matches) {
                reader.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }
        });

        // [5b] Return to the Fluff listing
        back.addEventListener("click", () => {
            reader.classList.remove("reading");
            link.focus({ preventScroll: true });
        });
    }

    // [5] Initalise content and navigation 
    async function initialise() {
        const containers = document.querySelectorAll("[data-directory]");

        await Promise.all(Array.from(containers, loadDirectory));

        initialiseNavigation();
        initialiseGuestbook();
    }

    initialise();
})());