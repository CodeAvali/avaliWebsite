// [0] Largest remainders fill the last places. Palette order breaks exact ties.
function marbleShares(totals, places) {
    const total = totals.reduce((sum,n) => sum+n, 0);
    if (total <= places) return totals.slice();
    const shares = totals.map(n => Math.floor(n*places/total));
    const order = totals.map((n,kind) => ({kind, remainder:n*places%total}));
    order.sort((a,b) => b.remainder-a.remainder);
    const left = places - shares.reduce((sum,n) => sum+n, 0);
    for (let i=0; i<left; i++) shares[order[i].kind]++;
    return shares;
}

function setupHourStickers() {
    const {sprites, activities, advance} = marbleParts;
    const colours = ['orange', 'mint', 'purple', 'pink', 'blue', 'yellow'];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const preview = new URLSearchParams(location.search).get('pour') === 'on';

    // [1] Turn inline article labels into keyboard-accessible buttons.
    for (const article of document.querySelectorAll('.reader-page > article')) {
        const buttons = [];
        for (const tag of article.querySelectorAll('span[data-marble]')) {
            const [colour, hours, extra] = tag.dataset.marble.trim().toLowerCase().split(/\s+/);
            const label = tag.textContent.trim();
            if (!label || !colours.includes(colour) || !/^[1-9]\d?$/.test(hours) || Number(hours) > 60 || extra) {
                console.warn('Expected a label, a marble colour and 1–60 whole hours.', tag);
                continue;
            }
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'hours';
            button.dataset.colour = colour;
            button.dataset.hours = hours;
            button.textContent = label;
            tag.replaceWith(button);
            buttons.push(button);
        }
        if (!buttons.length) continue;

        const page = article.closest('.reader-page');
        const canvas = document.createElement('canvas');
        canvas.className = 'hour-drop';
        canvas.setAttribute('aria-hidden', 'true');
        const reader = page.closest('.reader');
        const spill = document.createElement('div');
        spill.className = 'spill';
        spill.hidden = true;
        spill.append(canvas);
        document.body.append(spill);
        const ctx = canvas.getContext('2d');
        const balls = [];
        const seen = new Set();
        let frame, last, elapsed, rest;
        const pending = [];
        const width = 300;

        // [1a] Keep the overflow outside the scroll area and off the page layout.
        let floor = 0, gap = 0, hold = 0;
        function position() {
            const rect = article.getBoundingClientRect();
            const size = page.clientWidth / width;
            canvas.style.left = rect.left + 'px';
            canvas.style.top = rect.top + 'px';
            canvas.style.width = page.clientWidth + 'px';
            canvas.style.height = canvas.height * size + 'px';
        }
        function resize() {
            if (!page.offsetWidth) return;
            spill.hidden = false;
            const previous = floor;
            floor = Math.round((page.clientHeight - article.offsetTop) * width / page.clientWidth);
            canvas.width = width;
            canvas.height = floor + Math.ceil(innerHeight * width / page.clientWidth);
            for (const ball of balls) ball.y += floor - previous;
            position();
            draw();
        }
        function reset() {
            cancelAnimationFrame(frame);
            frame = gap = hold = 0;
            balls.length = pending.length = 0;
            ctx.clearRect(0,0,width,canvas.height);
            reader.classList.remove('unlatched');
            reader.style.removeProperty('--rail');
        }
        // [2] One row of 12px sprites in the 300px simulation.
        const rowCapacity = Math.floor(width / sprites[0].width);
        // [2a] Size each rail for the retained marbles and a one-pixel lip.
        const perSide = 5;
        const maxGap = width/2 - (13*perSide + 1);
        const totals = colours.map(() => 0);
        const counted = new Set();
        let shares = [], summarised = false;

        // [2b] Save matching colours first. Leave room for late arrivals.
        function catchMarbles() {
            const needed = shares.slice();
            const keep = [], spare = [];
            for (const b of balls) {
                if (b.escaped) continue;
                if (needed[b.kind] > 0) {
                    needed[b.kind]--;
                    keep.push(b);
                } else {
                    delete b.slot;
                    spare.push(b);
                }
            }
            keep.push(...spare.slice(0,2*perSide-keep.length));
            keep.sort((a,b) => a.x-b.x).forEach((ball,i) => {
                ball.slot = i < perSide ? 7 + 13*i : width-7-13*(keep.length-1-i);
            });
        }
        // [2c] The closing rails give each marble one inward impulse.
        function release() {
            const kept = balls.filter(b => b.slot != null).sort((a,b) => a.x-b.x);
            // Earlier drains may have removed a colour that now earns a place.
            const needed = shares.slice();
            const spare = [];
            for (const b of kept) {
                if (needed[b.kind]) needed[b.kind]--;
                else spare.push(b);
            }
            for (const [kind,count] of needed.entries()) {
                for (let i=0; i<count && spare.length; i++) spare.pop().kind = kind;
            }
            summarised = true;
            const kick = [.87 + Math.random()*.26, .87 + Math.random()*.26];
            for (const b of kept) {
                const left = b.slot < width/2;
                const leverage = Math.min(b.slot,width-b.slot) / (width/2-maxGap);
                const speed = (.12 + leverage*1.33 + Math.random()*.68) * kick[left ? 0 : 1];
                b.vx = (left ? 1 : -1)*speed;
                b.vy = -.12 - Math.random()*.46;
                b.rolling = true;
                b.landed = true;
                delete b.slot;
            }
            rest = Math.max(rest,300);
        }
        function gate() {
            // Count first contact with the floor or the pile, including survivors.
            if (!gap && balls.length >= rowCapacity) {
                let landed = 0;
                for (const b of balls) {
                    if (b.escaped) continue;
                    if (!b.landed && b.y >= floor-6.1) b.landed = true;
                    if (!b.landed && b.y > floor-90) {
                        b.landed = balls.some(a => a.landed && !a.escaped && a.y > b.y+2 &&
                            Math.hypot(a.x-b.x,a.y-b.y) <= 12.2);
                    }
                    if (b.landed && ++landed >= rowCapacity) {
                        hold = 100;
                        break;
                    }
                }
            }
            if (hold>0) {
                gap = Math.min(maxGap, gap+3.5);
                catchMarbles();
                // Roll the keepers to the corners and guide the rest into the opening.
                for (const b of balls) {
                    if (b.rolling) delete b.rolling;
                    if (b.slot != null && b.y>floor-48) {
                        const dx = b.slot - b.x;
                        b.vx = b.vx*.55 + Math.max(-1.1, Math.min(1.1, dx*.12));
                    } else if (!b.escaped && b.y>floor-32 && Math.abs(b.x-width/2)>maxGap-10) {
                        const direction = Math.sign(width/2-b.x);
                        b.vx = direction * Math.min(1.8, direction*b.vx + .18);
                        if (b.y >= floor-19 && Math.abs(b.vy)<.2) {
                            b.vy = -1.65;
                            b.vx = Math.sign(width/2-b.x)*1.6;
                        }
                    }
                }
                if (pending.length || balls.some(b=>b.slot == null && (!b.escaped || b.y<floor+10))) hold = Math.max(hold,36);
                hold--;
            } else if (gap) {
                gap = Math.max(0,gap-4);
                if (!gap) {
                    release();
                }
            }
        }
        function draw() {
            reader.classList.toggle('unlatched',gap>0);
            if (gap) reader.style.setProperty('--rail', (50-gap/width*100)+'%');
            else reader.style.removeProperty('--rail');
            ctx.clearRect(0,0,width,canvas.height);
            for (const b of balls) {
                ctx.globalAlpha = gap && !b.escaped && b.y<floor-18 ? .38 : 1;
                ctx.drawImage(sprites[b.kind], Math.round(b.x)-6,Math.round(b.y)-6);
            }
        }
        function animate(now) {
            elapsed += Math.min(now-last, 65);
            last = now;
            while (elapsed >= 1000/120) {
                elapsed -= 1000/120;
                if (pending.length && pending[0].time <= now) {
                    const {button,kind} = pending.shift();
                    const icon = button.querySelector('img').getBoundingClientRect();
                    const rect = canvas.getBoundingClientRect();
                    const x = (icon.left + icon.width/2 - rect.left)*width/rect.width;
                    const y = (icon.top + icon.height/2 - rect.top)*width/rect.width;
                    balls.push({kind, x, y:Math.max(-6,Math.min(y,floor-16)), vx:Math.random()*3.8-1.25, vy:-1.4});
                    rest = 440;
                }
                gate();
                advance(balls,width,floor,gap);
                for (let i=balls.length-1;i>=0;i--) {
                    if (balls[i].y>canvas.height+6) balls.splice(i,1);
                }
                rest--;
            }
            draw();
            frame = pending.length || rest>0 || gap || balls.some(b=>b.escaped) ? requestAnimationFrame(animate) : 0;
        }
        // [3] Stagger each batch so the individual hours are visible.
        function drop(button, manual) {
            if (manual && !summarised && !gap) reset();
            if (!counted.has(button)) {
                counted.add(button);
                totals[colours.indexOf(button.dataset.colour)] += Number(button.dataset.hours);
                shares = marbleShares(totals,2*perSide);
            }
            if (gap) hold = Math.max(hold,36);
            const time = performance.now();
            for (let i=0; i<Number(button.dataset.hours); i++) {
                pending.push({button,kind:colours.indexOf(button.dataset.colour),time:time+110*i});
            }
            pending.sort((a,b)=>a.time-b.time);
            if (!frame) {
                last=time;
                elapsed=0;
                frame=requestAnimationFrame(animate);
            }
        }
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (!entry.isIntersecting || entry.intersectionRatio < .85 || seen.has(entry.target) || !page.offsetWidth) continue;
                seen.add(entry.target);
                if (preview || !reduced.matches) drop(entry.target,false);
            }
        }, {threshold:.85});
        for (const button of buttons) {
            const kind = colours.indexOf(button.dataset.colour);
            const count = Number(button.dataset.hours);
            const icon = new Image();
            icon.src = sprites[kind].toDataURL();
            icon.alt = '';
            const amount = document.createElement('span');
            amount.textContent = count + (count === 1 ? ' hour' : ' hours');
            button.title = 'See wasted time in marble form!';
            button.style.setProperty('--ink',activities[kind][2]);
            button.prepend(icon);
            button.append(' ',amount);
            button.onclick = () => drop(button,true);
            observer.observe(button);
        }
        page.addEventListener('readeropen',resize);
        page.addEventListener('readerclose',()=>{reset();spill.hidden=true;seen.clear();
            counted.clear();totals.fill(0);summarised=false;});
        window.addEventListener('scroll',()=>{if (!spill.hidden) position()},{passive:true});
        window.addEventListener('resize',resize);
        // [2a] Expanding the reader changes the page size without resizing the window.
        new ResizeObserver(resize).observe(page);
    }
}
