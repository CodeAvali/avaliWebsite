const marbleParts = (() => {
    const activities = [
        ['Blender', '#ff9845','#ffdf72','#b04532'],
        ['Coding', '#44e4d2','#baffec','#20849e'],
        ['Uni/CW/Exams', '#b487ff','#edc9ff','#6643ae'],
        ['Web/Socials', '#fb628f','#ffbdcd','#a22860'],
        ['Gaming', '#4989ff','#9bdcff','#2c46aa'],
        ['Exercise', '#e3df47','#ffffac','#948221']
    ];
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
    function advance(balls,width,height,gap=0){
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
                if(b.slot == null && !b.escaped && gap>0 && b.y>=height-6 && Math.abs(b.x-width/2)+5<gap) b.escaped=true;
                if(!b.escaped && b.y>=height-6){
                    b.y=height-6;
                    b.vy=b.vy>.35?-b.vy*.54:0;
                    // Apply rolling resistance once per physics tick, not per solver pass.
                    if (!b.rolling) b.vx*=.87;
                    else if (pass===4) {
                        b.vx=Math.sign(b.vx)*Math.max(0,Math.abs(b.vx)-.014);
                    }
                }
            }
        }
    }
    return {activities,sprites,advance};
})();
