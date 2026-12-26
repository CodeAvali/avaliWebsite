function setupMarbles() {
    const page = document.querySelector('#fall');
    if (!page) return;
    const activities = [
        ['Blender', '#ff9845','#ffdf72','#b04532'],
        ['Coding', '#44e4d2','#baffec','#20849e'],
        ['Uni/CW/Exams', '#b487ff','#edc9ff','#6643ae'],
        ['Web/Socials', '#fb628f','#ffbdcd','#a22860'],
        ['Gaming', '#4989ff','#9bdcff','#2c46aa'],
        ['Exercise', '#e3df47','#ffffac','#948221']
    ];
    const canvas=page.querySelector('canvas'), c=canvas.getContext('2d');
    const speedButton=page.querySelector('#speed');
    let multiplier=1;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let animatePour = !reduced.matches ||
    new URLSearchParams(location.search).get('pour') === 'on';
    let balls=[], days=[], day=0, tick=0, remaining=0, raf, last=0, elapsed=0;
    const sprites=activities.map(([,colour,light,dark])=>{
        const img=document.createElement('canvas');
        img.width=img.height=12;
        const g=img.getContext('2d');
        const palette=['transparent','#100f28',dark,colour,light,'#ffffee'];
        ['000011110000','001144331100','013453333210','013553333210','144333332221','143333322221','133333223321','133322233421','012222344210','012234442210','001122221100','000011110000'].forEach((row,y)=>{
            [...row].forEach((n,x)=>{g.fillStyle=palette[n];g.fillRect(x,y,1,1)});
        });
        return img;
    });
    let width=320;
    let height;
    function draw(){
        c.clearRect(0,0,width,height);
        for(const b of balls) c.drawImage(sprites[b.kind],Math.round(b.x)-6,Math.round(b.y)-6);
    }
    // [2] Fixed 120 Hz steps with gravity, wall impacts and marble collisions
    function step(){
        if (day < days.length) {
            const batch = days[day];
            if (tick === 0) {
                label.textContent = batch.date.toLocaleDateString('en-GB', { weekday:'short', day:'numeric', month:'short', timeZone:'UTC' });
                caption.textContent = batch.kinds.length ? '+' + batch.kinds.length + 'h' : '0h';
                batch.mark.className = 'now';
            }
            if (tick % 6 === 0 && tick / 6 < batch.kinds.length) {
                const kind = batch.kinds[tick / 6];
                balls.push({kind,x:7+Math.random()*(width-14),y:-6,vx:Math.random()*1.7-.85,vy:0.9});
                figures[kind].textContent = (++counts[kind]) + 'h';
            }
            if (++tick >= batch.duration) {
                batch.mark.className = batch.kinds.length ? 'done' : 'empty';
                tick = 0;
                if (++day === days.length) summary();
            }
        }
        for(const b of balls){b.vy+=.052;b.y+=b.vy;b.x+=b.vx;}
        for(let pass=0;pass<5;pass++){
            for(let i=0;i<balls.length;i++){
                const b=balls[i];
                for(let j=0;j<i;j++){
                    const a=balls[j], dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;
                    if(d2>=144 || !d2) continue;
                    const d=Math.sqrt(d2),nx=dx/d,ny=dy/d, overlap=(12-d)*.5;
                    a.x-=nx*overlap;a.y-=ny*overlap;b.x+=nx*overlap;b.y+=ny*overlap;
                    const speed=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;
                    if(speed<0){
                        const impulse=-speed*(speed < -0.45 ? 0.68 : 0.5);
                        a.vx-=nx*impulse;a.vy-=ny*impulse;b.vx+=nx*impulse;b.vy+=ny*impulse;
                    }
                }
                const left=6;
                if(b.x<left){b.x=left;b.vx=Math.abs(b.vx)*.5}
                if(b.x>width-left){b.x=width-left;b.vx=-Math.abs(b.vx)*.5}
                if(b.y>=height-6){b.y=height-6;b.vy=b.vy>.35?-b.vy*.54:0;b.vx*=.87}
            }
        }
        remaining--;
    }
    function animate(now){
        if(!page.offsetWidth) return;
        elapsed+=Math.min(60,Math.max(0,now-last))*multiplier;last=now;
        while(elapsed>=1000/120 && remaining>0){step();elapsed-=1000/120;}
        draw();
        if(remaining>0)raf=requestAnimationFrame(animate);
    }
    const label=page.querySelector('strong');
    const caption=page.querySelector('.day span');
    const counts=activities.map(()=>0);
    const figures=activities.map(([name],i)=>{
        const item=document.createElement('li');
        const icon=new Image();
        icon.src=sprites[i].toDataURL();
        icon.alt='';
        const figure=document.createElement('b');
        item.append(icon,name,figure);
        page.querySelector('ul').append(item);
        return figure;
    });
    function summary(){
        label.textContent='Total';
        caption.textContent=counts.reduce((a,b)=>a+b,0)+'h';
    }
    if (!animatePour) {
        speedButton.textContent = 'Play';
        speedButton.setAttribute('aria-label', 'Play marble animation');
    }

    speedButton.onclick = () => {
        if (!animatePour) {
            animatePour = true;
            multiplier = 1;
            pour();
        } else {
            multiplier = multiplier === 8 ? 1 : multiplier * 2;
            if (remaining <= 0) pour();
        }

        speedButton.textContent = '×' + multiplier;
        speedButton.setAttribute('aria-label', 'Pour speed, ' + multiplier + ' times');
    };
    function pour(){
        cancelAnimationFrame(raf);
        if (!days.length || !page.offsetWidth) return;
        // Increase capacity for busier months, keeping the same scale within each month.
        const capacity = days.reduce((n,d)=>n+d.kinds.length,0);
        const ratio = canvas.clientHeight / canvas.clientWidth;
        width = Math.max(320, Math.ceil(Math.sqrt(capacity * 210 / ratio)));
        canvas.width=width;
        height=canvas.height=Math.round(width*canvas.clientHeight/canvas.clientWidth);
        balls=[]; tick=day=elapsed=0; counts.fill(0);
        figures.forEach(f=>f.textContent='0h');
        remaining=240;
        for(const batch of days){
            remaining+=batch.duration;
            batch.mark.className='';
        }
        if (!animatePour) {
            // Show the monthly totals and a stationary pile.
            for(const batch of days){
                batch.mark.className=batch.kinds.length?'done':'empty';
                for(const kind of batch.kinds){
                    const n=balls.length,columns=Math.floor((width-12)/12),row=Math.floor(n/columns);
                    balls.push({kind,x:12+(n%25)*12+(row%2)*6,y:height-6-row*11});
                    figures[kind].textContent=(++counts[kind])+'h';
                }
            }
            summary();draw();return;
        }
        last=performance.now();
        raf=requestAnimationFrame(animate);
    }
    const panel=page.closest('.reader-page');
    panel.addEventListener('readeropen',pour);
    panel.addEventListener('readerclose',()=>cancelAnimationFrame(raf));
    new ResizeObserver(()=>{
        if(canvas.clientWidth && Math.round(width*canvas.clientHeight/canvas.clientWidth)!==height) pour();
    }).observe(canvas);
    const [previous,next]=page.querySelectorAll('.months button');
    const monthName=page.querySelector('.months output');
    async function loadMonth(){
        const response=await fetch('fluff/hours.json');
        if(!response.ok) throw Error('Could not load hours');
        const records=await response.json();
        const keys=Object.keys(records).sort();
        if (!keys.length) throw Error('No entries');
        for(const key of keys){
            if(new Date(key).toISOString().slice(0,10)!==key) throw Error('Use YYYY-MM-DD dates');
            if(Object.keys(records[key]).some(k=>!activities.some(([name])=>k===name))) throw Error('Unknown activity on '+key);
        }
        const months=[...new Set(keys.map(key=>key.slice(0,7)))].reverse();
        let index=0;
        function showMonth(i){
            if(i<0 || i>=months.length) return;
            index=i;
            const month=months[i];
            monthName.value=new Date(month+'-01').toLocaleDateString('en-GB',{month:'long',year:'numeric',timeZone:'UTC'});
            previous.disabled=i===months.length-1;
            next.disabled=i===0;
            selectMonth(records,month);
        }
        previous.onclick=()=>showMonth(index+1);
        next.onclick=()=>showMonth(index-1);
        showMonth(0);
    }
    function selectMonth(records,month){
        const [year,m]=month.split('-').map(Number);
        const length=new Date(Date.UTC(year,m,0)).getUTCDate();
        const today=new Date();
        const current=year===today.getFullYear() && m===today.getMonth()+1;
        const end=current?today.getDate():length;
        const batches=[];
        page.querySelector('.days').replaceChildren();
        for(let i=1;i<=length;i++){
            const date=new Date(Date.UTC(year,m-1,i));
            const record=records[date.toISOString().slice(0,10)] || {};
            const kinds=[];
            activities.forEach(([name],kind)=>{
                const hours=record[name]??0;
                if(!Number.isInteger(hours)||hours<0||hours>24) throw Error('Invalid hours for '+name);
                kinds.push(...Array(hours).fill(kind));
            });
            if(kinds.length>24) throw Error('Too many hours in a day');
            const mark=document.createElement('i');
            page.querySelector('.days').append(mark);
            if(i>end) continue;
            batches.push({date,kinds,mark,duration:kinds.length?100+kinds.length*6:86});
        }
        days=batches;
        label.textContent=''; caption.textContent='';
        pour();
    }
    loadMonth().catch(error=>{label.textContent='Check hours.json';console.error(error);});
}
