(() => {
    const reader = document.querySelector('.reader');
    const toggle = document.querySelector('#expand-reader');
    const outside = document.querySelectorAll('.layout > :not(.reader), #player');
    let pageY = 0;
    let original = null;

    // [1] Anchor to the first visible paragraph or list item across text reflow.
    function scrollBox() {
        return reader.querySelector('.active-page > article') ||
            [...reader.querySelectorAll(':scope > section')].find(el => el.clientHeight);
    }

    function bookmark(box) {
        if (!box) return () => {};
        if (!box.scrollTop) return () => { box.scrollTop = 0; };
        const top = box.getBoundingClientRect().top;
        const anchor = [...box.querySelectorAll('li,p,h3,img,iframe,.book-link,dt')].find(el =>
            el.clientHeight && el.getBoundingClientRect().bottom > top);
        const offset = anchor && anchor.getBoundingClientRect().top - top;
        const fraction = box.scrollTop / (box.scrollHeight - box.clientHeight);
        return () => {
            if (anchor) box.scrollTop += anchor.getBoundingClientRect().top - box.getBoundingClientRect().top - offset;
            else box.scrollTop = fraction * (box.scrollHeight - box.clientHeight);
        };
    }

    // [2] Resize in place so embedded players, article state and URLs survive.
    function changeView(expanded) {
        const box = scrollBox();
        const restore = bookmark(box);
        if (expanded && box) original = { box, top: box.scrollTop, width: box.clientWidth };
        const unchanged = !expanded && box && original?.box === box && original.expandedTop === box.scrollTop;
        if (expanded) pageY = window.scrollY;
        reader.classList.toggle('expanded', expanded);
        toggle.setAttribute('aria-expanded', String(expanded));
        toggle.title = expanded ? 'Restore boxed view (Esc)' : 'Expand reader';
        toggle.setAttribute('aria-label', toggle.title);
        outside.forEach(el => el.inert = expanded);
        toggle.focus({ preventScroll: true });
        if (!expanded) window.scrollTo({ top: pageY, behavior: 'instant' });
        if (unchanged && original.width === box.clientWidth) box.scrollTop = original.top;
        else restore();
        if (expanded && box) original.expandedTop = box.scrollTop;
        else original = null;
    }
    toggle.onclick = () => changeView(!reader.classList.contains('expanded'));
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && reader.classList.contains('expanded')) changeView(false);
    });
})();
