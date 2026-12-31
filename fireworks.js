(() => {
  const canvas = document.querySelector('#sky');
  const ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const random = (min, max) => min + Math.random() * (max - min);
  const tau = 2 * Math.PI;
  const palette = [
    ['#ffa845','#ffe08a','#ff8a49'], ['#ff4275','#ff789a','#ffbd5d'],
    ['#819dff','#6fe4ff','#dfc5ff'], ['#be82ff','#ff86ca','#ffbe83'],
    ['#ff774b','#ffbd62','#fff4ae']
  ];
  let w,h,portrait,water,frame,next,sequence=0;
  let blooms=[],stars=[];
  const sprites = new Map();
  function glow(x,y,size,color,alpha) {
    if (alpha <= 0) return;
    if (!sprites.has(color)) {
      const tile = document.createElement('canvas');
      tile.width=tile.height=96;
      const g=tile.getContext('2d'), light=g.createRadialGradient(48,48,0,48,48,48);
      light.addColorStop(0,'#fffceb');
      light.addColorStop(.13,color);
      light.addColorStop(.38,color+'55');
      light.addColorStop(1,color+'00');
      g.fillStyle=light;
      g.fillRect(0,0,96,96);
      sprites.set(color,tile);
    }
    ctx.globalAlpha=Math.min(1,alpha);
    ctx.drawImage(sprites.get(color),x-size/2,y-size/2,size,size);
  }

  // Decode local field recordings once, inside the first user gesture.
  let audio,mix,clips,previous,lastHit=-1,lastLift=-2,soundOn=false;
  const playing=new Set();
  const loadClips = async () => {
    const entries=await Promise.all(Object.entries(fireworkRecordings).map(async ([name,data])=>{
      const bytes=Uint8Array.from(atob(data),ch=>ch.charCodeAt(0));
      return [name,await audio.decodeAudioData(bytes.buffer)];
    }));
    return Object.fromEntries(entries);
  };
  function stopSounds(){
    for(const source of playing) source.stop();
    playing.clear();
    lastHit=lastLift=-2;
  }
  const sound=document.querySelector('#sound');
  if(!window.AudioContext) sound.hidden=true;
  sound.onclick=async () => {
    sound.disabled=true;
    try {
      if(!audio){
        audio=new AudioContext();
        mix=audio.createDynamicsCompressor();
        mix.threshold.value=-13;
        mix.ratio.value=5;
        mix.knee.value=7;
        mix.connect(audio.destination);
      }
      if(soundOn){
        soundOn=false;
        stopSounds();
        await audio.suspend();
      }else{
        await audio.resume();
        if(!clips) clips=await loadClips();
        soundOn=true;
        launch(.78*w,.28*h);
      }
      sound.ariaLabel=sound.title=soundOn?'关闭烟花音效':'开启烟花音效';
    }catch(error){
      soundOn=false;
      sound.ariaLabel=sound.title='音效未能播放，点击重试';
      console.warn('烟花音效未能播放',error);
    }finally{
      sound.setAttribute('aria-pressed',soundOn);
      sound.disabled=false;
    }
  };
  function playTake(name,x,level,speed){
    const source=audio.createBufferSource(),volume=audio.createGain();
    source.buffer=clips[name];
    source.playbackRate.value=speed;
    volume.gain.value=level;
    source.connect(volume);
    if(audio.createStereoPanner){
      const pan=audio.createStereoPanner();
      pan.pan.value=(x/w-.5)*.94;
      volume.connect(pan).connect(mix);
    }else volume.connect(mix);
    playing.add(source);
    source.onended=()=>playing.delete(source);
    source.start();
  }
  function lift(x,manual){
    if(!soundOn || document.hidden || audio.currentTime-lastLift<(manual?.5:2.2)) return;
    lastLift=audio.currentTime;
    const whistle=manual || Math.random()<.42;
    playTake(whistle?'lift':'whoosh',x,manual?.26:.16,whistle?1.19:1);
  }
  function boom(x,manual){
    if(!soundOn || document.hidden || audio.currentTime-lastHit<(manual?.1:.26))return;
    lastHit=audio.currentTime;
    const choices=(manual?['deep','willow','roll']:['deep','roll','echo','spark','willow'])
      .filter(name=>name!==previous);
    previous=choices[Math.floor(Math.random()*choices.length)];
    playTake(previous,x,manual?.73:random(.34,.55),random(.92,1.07));
  }

  function burst(x,y,radius,colors,age=0,manual=false){
    const rays=[], n=radius>110?182:95;
    for(let i=0;i<n;i++){
      // A spherical outer shell and a smaller, hotter inner starburst.
      const a=tau*i/n+random(-.055,.055);
      const depth=random(-1,1);
      const speed=(i%4===0?random(.32,.64):Math.sqrt(1-depth*depth))*random(.84,1.12);
      rays.push({vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,
        color:colors[i%4===0?2:i%2],life:random(1.46,2.72),
        size:random(.58,1.46),phase:random(0,tau)});
    }
    blooms.push({x,y,radius,rays,colors,start:performance.now()/1000-age,
      manual,lifted:age>=0,sounded:age>=0,offset:random(-.26,.26)*radius,fall:random(.057,.104)});
    if(blooms.length>12) blooms.shift();
  }
  function show(b,t){
    const {x,y,radius:r,colors,offset}=b;
    const s=Math.max(.65,Math.min(1.5,r/168));
    if(t<0){
      if(t<-.68) return;
      if(!b.lifted){lift(x,b.manual);b.lifted=true}
      for(let i=0;i<32;i++){
        const u=-t/.68+i*.008;
        if(u>1) break;
        const p=u*(.42+.58*u);
        glow(x+offset*p+Math.sin(i*57)*i*.06,y+(water-y)*p,i?5*s:16*s,'#ffb355',1-i/32);
      }
      return;
    }
    if(!b.sounded){boom(x,b.manual);b.sounded=true}
    const spread=1-Math.exp(-1.96*t);
    const flash=Math.exp(-5*t);
    glow(x,y,r*2.75,colors[0],.17*Math.exp(-t)+.34*flash);
    glow(x,y,r*.9,colors[1],flash);
    const count=12,dist=[],gravity=[];
    for(let k=0;k<=count;k++){
      const u=Math.max(0,t-k*Math.min(.082,.009+.069*t));
      dist[k]=r*(1-Math.exp(-1.96*u));
      gravity[k]=r*u*u*b.fall;
    }
    ctx.lineCap='round';
    for(const ray of b.rays){
      if(t>=ray.life)continue;
      const {vx,vy,color,life,size,phase}=ray;
      const intensity=Math.min(1,(life-t)*1.1);
      const px=x+vx*dist[0],py=y+vy*dist[0]+gravity[0];
      const shimmer=.73+.27*Math.cos(t*14+phase);
      ctx.strokeStyle=color;
      ctx.lineWidth=s*size*1.08;
      for(let k=0;k<count;k+=3){
        ctx.globalAlpha=(1-k/count)*.76*intensity*shimmer;
        ctx.beginPath();
        ctx.moveTo(x+vx*dist[k],y+vy*dist[k]+gravity[k]);
        ctx.lineTo(x+vx*dist[k+3],y+vy*dist[k+3]+gravity[k+3]);
        ctx.stroke();
      }
      glow(px,py,9*s*size,color,intensity*shimmer);
      ctx.fillStyle='#fffad8';
      ctx.globalAlpha=intensity*shimmer;
      ctx.fillRect(px-.75,py-.75,1.55*s*size,1.55*s*size);
      for(let k=1;k<=count;k++){
        const flicker=Math.sin(phase*17+k*12.1+5*t);
        if(flicker<-.3)continue;
        ctx.globalAlpha=intensity*(1-k/(count+2))*(.5+.45*flicker);
        ctx.fillStyle=k%2?color:'#ffebaf';
        ctx.fillRect(x+vx*dist[k]+k*flicker*.46,y+vy*dist[k]+gravity[k],s*1.25,s*1.25);
      }
    }
    // Broken reflections in the band of water beneath each burst.
    ctx.fillStyle=colors[0];
    for(let k=0;k<48;k++){
      ctx.globalAlpha=(.08+.16*flash)*Math.max(0,1-t/2.7);
      ctx.fillRect(x+r*.2*Math.sin(k*142.4+t),water+(h-water)*k/48,
        r*.14*(1+Math.sin(k*59+t*4))*spread,1.5);
    }
  }
  function autoBurst(age){
    const left=sequence%2===0,small=sequence%4>=2;
    const a=sequence++;
    const x=portrait?(left?random(.07,.22):random(.75,.93)):
      (left?(small?.085:random(.145,.19)):(small?.752:random(.806,.855)));
    const y=portrait?(small?random(.53,.625):random(.11,.16)):
      (small?(left?.43:random(.44,.51)):random(.235,.305));
    const r=portrait?w*(small?.21:.32):Math.min(w*.158,h*.263)*(small?.54:1);
    burst(x*w,y*h,r,[palette[0],palette[1],palette[3],palette[2],palette[4]][a%5],age);
  }
  function paint(ms){
    const now=ms/1000;
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation='lighter';
    for(const [x,y,size,phase] of stars)glow(x,y,size,'#ffe3aa',.46+.37*Math.sin(now*2+phase));
    if(!motion.matches && now>=next){autoBurst(-.67);next=now+random(.44,.79)}
    blooms=blooms.filter(b=>now-b.start<2.75);
    for(const b of blooms)show(b,Math.max(-4,now-b.start));
    if(!motion.matches)frame=requestAnimationFrame(paint);
  }
  function resize(){
    cancelAnimationFrame(frame);
    w=innerWidth;h=innerHeight;
    const scale=Math.min(devicePixelRatio,2);
    canvas.width=w*scale;canvas.height=h*scale;
    ctx.setTransform(scale,0,0,scale,0,0);
    portrait=w/h<=.8;
    water=h-document.querySelector('.river').offsetHeight*.15;
    stars=Array.from({length:Math.min(180,Math.floor(w*h/5300))},()=>[random(0,w),random(0,.71*h),random(2,7),random(0,tau)]);
    blooms=[];sequence=0;
    [.57,.34,1.42,.85].forEach(autoBurst);
    if(!motion.matches)autoBurst(-.74);
    next=performance.now()/1000+.61;
    paint(performance.now());
  }
  function launch(x,y){
    const color=palette[Math.floor(random(0,palette.length))];
    burst(x,y,Math.min(w*.26,h*.22),color,motion.matches?.85:-.68,true);
    if(motion.matches){boom(x,true);paint(performance.now())}
  }
  canvas.onclick=e=>launch(e.clientX,Math.min(e.clientY,water-h*.12));
  canvas.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();launch(w*random(.1,.9),h*random(.1,.56))}
  };
  window.addEventListener('celebrate',()=>{
    if(motion.matches)return;
    const positions = portrait
      ? [[.15,.14],[.83,.13],[.95,.57],[.04,.59],[.5,.09],[.8,.19],[.18,.18],[.5,.08]]
      : [[.14,.21],[.81,.26],[.24,.43],[.9,.46],[.28,.12],[.72,.14],[.11,.35],[.86,.34]];
    positions.forEach(([x,y],i)=>burst(w*x,h*y,Math.min(w*.23,h*.29),palette[i%5],-.12-i*.34));
    next=performance.now()/1000+2.25;
  });
  window.addEventListener('resize',resize);
  motion.addEventListener('change',resize);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(frame);stopSounds()}
    else resize();
  });
  resize();
})();
