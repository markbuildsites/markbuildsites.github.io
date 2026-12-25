{
const $=(q,r=document)=>r.querySelector(q), $$=(q,r=document)=>[...r.querySelectorAll(q)];
const {lin,calm,ease,bitmap}=paintBits, root=document.documentElement;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');

/* ---- colors ---- */
const WALLS=[['Sound Blue','#56767f'],['Marsh Sage','#8fa58b'],['Egret White','#f1eee4'],['Ferry Yellow','#e3bd5b'],['Shrimp Boat','#d98c72'],['Conch','#e0b3a6'],['Live Oak','#4a5a45'],['Low Tide','#8b8a7e'],['Harbor Gray','#9aa6ab'],['Night Heron','#2f3f4c'],['Fig','#6e4a55'],['Sea Island','#b9c9c4']];
const TRIMS=[['Egret White','#f3efe4'],['Bright White','#fbfbf7'],['Cream','#efe3c2'],['Shell Gray','#d3d2c9'],['Palmetto','#2f4a3f'],['Black Iron','#26292b']];
const DOORS=[['Brick Street','#8c2f2b'],['Palmetto','#2f4a3f'],['Rain Barrel','#28435c'],['Kumquat','#d9822b'],['Haint Blue','#a7cfcb'],['Black Iron','#26292b'],['Mulberry','#5c2f45']];
const ROOMS=[['Marsh Sage','#8fa58b'],['Butter Bean','#ecd59a'],['Shell Pink','#e6bfb0'],['Creek','#7d9ea6'],['Persimmon','#c66b47'],['Blue Crab','#3c5f7f'],['Oyster','#cfcabd'],['Cast Iron','#474f53']];
const SETS=[['Ferry Yellow','Bright White','Palmetto'],['Night Heron','Egret White','Kumquat'],['Conch','Bright White','Rain Barrel'],['Live Oak','Cream','Brick Street'],['Marsh Sage','Cream','Mulberry'],['Egret White','Palmetto','Palmetto'],['Shrimp Boat','Bright White','Haint Blue'],['Sound Blue','Egret White','Brick Street']];
const KEYS=['wall','trim','acc'], LISTS=[WALLS,TRIMS,DOORS], PART=['Walls','Trim','Door and shutters'];

const S={cols:[WALLS[0][1],TRIMS[0][1],DOORS[0][1]],names:[WALLS[0][0],TRIMS[0][0],DOORS[0][0]],tab:0,set:-1,room:0,light:'pm',
  parts:{Walls:true,Trim:true,'Door and shutters':false,'Porch floor':false,'Rooms inside':false},look:'Peeling in places',tall:'One and a half stories',when:'Afternoon',f:{}};

const lum=h=>{const c=lin(h);return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const on=h=>1.05/(lum(h)+.05)>=4.4?'#ffffff':'#111a1c';
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-t)+parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');
const pale=h=>lum(h)>.62;

/* a color dark enough to be read on white */
const readable=h=>{let t=0,c=h;while(1.05/(lum(c)+.05)<4.6&&t<1)c=mix(h,'#0c1416',t+=.06);return c};
function theme(){
  const [w,t,a]=S.cols, st=root.style;
  st.setProperty('--wall',w); st.setProperty('--on-wall',on(w)); st.setProperty('--acc',a); st.setProperty('--on-acc',on(a)); st.setProperty('--trim',t);
  st.setProperty('--wall-text',on(w)==='#ffffff'?readable(w):'#ffffff');
  st.setProperty('--paper',mix('#ffffff',w,lum(w)>.5?.12:.05)); st.setProperty('--ink',mix('#0d1517',w,.10)); st.setProperty('--soft',mix('#3f4b4e',w,.12)); st.setProperty('--rule',mix('#ffffff',mix(w,'#22302f',.35),.30));
}

/* ---- live pictures ---- */
const small=matchMedia('(max-width:940px)').matches, sfx=small?'-s':'', pics={};
/* the house has its own phone size and loads before the other pictures, so it is ready sooner on a slow connection */
const hs=matchMedia('(max-width:480px)').matches?'-p':sfx; let houseIn; const houseFirst=new Promise(ok=>houseIn=ok);
const near=(el,fn)=>new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)){o.disconnect();fn()}},{rootMargin:'120% 0px'}).observe(el);
const quiet=fn=>(...a)=>Promise.resolve().then(()=>fn(...a)).catch(e=>console.warn(e.message));
/* Phones paint every picture in a plain canvas. Bigger screens use the graphics chip, and change to the plain canvas if it is missing or gets taken away. */
const live=(id,build)=>quiet(async()=>{
  const flat=()=>{ const c=$(id), n=c.cloneNode(); n.classList.remove('up'); c.replaceWith(n); return build(Flat,n); };
  if(small) return build(Flat,$(id));
  try{ const p=await build(Paintable,$(id)); if(p.lost) await flat(); else p.cv.addEventListener('webglcontextlost',quiet(flat)); }catch(e){ await flat(); }
});

const houseUp=live('#house',async(Painter,cv)=>{
  const p=new Painter(cv,{colors:S.cols,focus:[.42,.5]});
  const [a,m]=await Promise.all([p.load('pm',`img/house-pm${hs}.webp`,true),p.load('mask',`img/house-mask${hs}.webp`)]);
  p.use.a=a; p.use.m=m; p.fit(); pics.house=p; p.colors(S.cols,1); soon();
  if(S.light!=='pm') light(S.light);
  return p;
});
const light=quiet(async l=>{
  S.light=l; $$('.light button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===l));
  const p=pics.house; if(!p) return soon();
  const t=await p.load(l,`img/house-${l}${hs}.webp`); if(S.light!==l) return;
  $('#top').classList.toggle('dusk',l==='dusk'); p.cross(t,l==='dusk'?1500:1000);
});
$$('.light button').forEach(b=>b.onclick=()=>light(b.dataset.l));
/* someone picked a color before the live house arrived: say so, and the house shows it as soon as it can */
let failed=false, soonT=0;
function soon(){ clearTimeout(soonT); const el=$('#soon'); if(pics.house){ el.classList.remove('on'); return; }
  soonT=setTimeout(()=>{ if(pics.house) return; el.textContent=failed?'The house did not load. Refresh to try again.':'Loading the house'; el.classList.add('on'); },250); }

/* ---- choosing colors ---- */
const wipe=$('#wipe'), coat=$('#coat'); let wiping=null, later=0;
function coatNow(hex){ wiping?.cancel(); wiping=null; coat.style.background=hex; }
function brushOver(hex){
  if(wiping){ wiping.cancel(); coat.style.background=wipe.style.background; }
  if(calm.matches){ coat.style.background=hex; return; }
  wipe.style.background=hex;
  wiping=wipe.animate([{transform:'translateX(-102%)'},{transform:'none'}],{duration:1150,easing:'cubic-bezier(.45,.05,.35,1)'});
  wiping.onfinish=()=>{ coat.style.background=hex; wiping=null; };
}
function apply(cols,names,fast){
  const wall=cols[0]!==S.cols[0]; S.cols=[...cols]; S.names=[...names];
  if(wall) fast?coatNow(cols[0]):brushOver(cols[0]);
  theme(); tabs(); swatches(); if(!pics.house) soon(); pics.house?.colors(cols,fast?1:1000,fast?0:(small?0:150)); pics.wall?.colors(cols,fast?1:700);
  clearTimeout(later); later=setTimeout(()=>{ pics.can?.colors(S.cols,1); pics.house2?.colors(S.cols,1); },1100);
  parts(); slip(); caption();
}
function pick(i,name,hex,fast){ const c=[...S.cols],n=[...S.names]; c[i]=hex; n[i]=name; apply(c,n,fast); }
function tabs(){ $('.tabs').innerHTML=PART.map((p,i)=>`<button type="button" role="tab" id="tab${i}" aria-controls="dabs" aria-selected="${i===S.tab}" style="--c:${S.cols[i]}"><small>${p==='Door and shutters'?'Door':p}</small><b>${esc(S.names[i])}</b></button>`).join('');
  $$('.tabs button').forEach((b,i)=>b.onclick=()=>{S.tab=i;tabs();swatches();$('#tab'+i).focus()}); }
const dab=([n,h],sel)=>`<button type="button" class="dab${pale(h)?' pale':''}" style="--c:${h}" aria-label="${n}" title="${n}" aria-pressed="${sel}" data-n="${n}" data-h="${h}"><i></i></button>`;
function swatches(){ const box=$('#dabs'), keep=box.dataset.tab===String(S.tab)&&box.children.length;
  if(!keep){ box.innerHTML=LISTS[S.tab].map(x=>dab(x,false)).join(''); box.dataset.tab=S.tab; $$('.dab',box).forEach(b=>b.onclick=()=>pick(S.tab,b.dataset.n,b.dataset.h)); }
  $$('.dab',box).forEach(b=>b.setAttribute('aria-pressed',b.dataset.h===S.cols[S.tab])); $('#own').value=S.cols[S.tab]; }
let own=0; const mine=(e,fast)=>{ cancelAnimationFrame(own); const v=e.target.value; own=requestAnimationFrame(()=>pick(S.tab,'Your '+v,v,fast)); };
$('#own').addEventListener('input',e=>mine(e,true)); $('#own').addEventListener('change',e=>mine(e,true));
$('#pair').onclick=()=>{ S.set=(S.set+1)%SETS.length; const s=SETS[S.set]; apply(s.map((n,i)=>LISTS[i].find(x=>x[0]===n)[1]),s); };

/* ---- the wall, stage by stage ---- */
const STEPS=[['As we found it','Years of sun and salt. The old paint has let go and the nails are bleeding rust.'],['Washed','The mildew and chalk come off first. Then we leave the wall alone until it is dry.'],['Scraped and repaired','Anything loose is scraped and sanded. The soft boards are cut out and replaced.'],['Primed','Bare wood gets primer, so the new coat has something to hold.'],['First coat','Brushed along the boards and up under every lap, where the weather gets in.'],['Done','']];
$('#steps').innerHTML=STEPS.map(([t,d],i)=>`<li><button type="button">${t}</button><div data-t="${t}"><p>${d}</p></div></li>`).join('');
const steps=$$('#steps li'), prep=$('#prep'); let stageNow=-1;
function caption(){ const n=S.names[0]; steps[5].querySelector('p').textContent=`Second coat, trim, shutters back up. In ${n.startsWith('Your ')?'your own color':n}, the color you picked.`; }
const SPAN=1/5.35;   // five changes, and a rest at the end
function progress(){ const r=prep.getBoundingClientRect(), s=Math.min(1,Math.max(0,-r.top/(r.height-innerHeight)))/SPAN; let i=Math.min(5,Math.floor(s)), k=i>=5?0:Math.min(1,Math.max(0,(s-i-.30)/.66)); return [i,k]; }
function wallDraw(){
  const [i,k]=progress(), now=k>.5?i+1:i;
  if(now!==stageNow){ stageNow=now; steps.forEach((l,j)=>{l.classList.toggle('now',j===now);l.classList.toggle('was',j<now);const b=l.firstElementChild;j===now?b.setAttribute('aria-current','step'):b.removeAttribute('aria-current')}); }
  const p=pics.wall; if(!p) return; const T=p.tex; let a=i,b=Math.min(5,i+1),kk=calm.matches?(k>.5?1:0):k;
  if(!T['s'+a]||!T['s'+b]) return;
  p.use.a=T['s'+a]; p.use.b=T['s'+b]; p.use.ma=a>=4?T['m'+a]:null; p.use.mb=b>=4?T['m'+b]:null; p.k=kk; p.wake();
}
steps.forEach((l,i)=>l.firstElementChild.onclick=()=>{ const r=prep.getBoundingClientRect(); scrollTo({top:scrollY+r.top+(r.height-innerHeight)*SPAN*(i===5?5.1:i+(i?.12:0)),behavior:calm.matches?'auto':'smooth'}); });
near(prep,()=>houseFirst.then(live('#wall',async(Painter,cv)=>{
  const p=new Painter(cv,{mode:'stages',colors:S.cols,focus:[small?.62:.55,.5]});
  await p.load('s0',`img/wall0${sfx}.webp`,true); p.use.a=p.tex.s0; pics.wall=p; p.fit();
  await Promise.all([...[1,2,3,4,5].map(i=>p.load('s'+i,`img/wall${i}${sfx}.webp`)),...[4,5].map(i=>p.load('m'+i,`img/wall${i}-mask${sfx}.webp`))]);
  p.colors(S.cols,1); wallDraw(); return p;
})));

/* ---- roll the bedroom wall ---- */
const CAM=[3.62,1.36,-0.3458746,5.95], CW=864, CH=394, PXM=CW/4.5, hit=$('#hit'), held=$('#held'), pole=$('#pole'), done=$('#done');
const cov=document.createElement('canvas'); cov.width=CW; cov.height=CH; const cx=cov.getContext('2d');
const tiny=document.createElement('canvas'); tiny.width=108; tiny.height=49; const tx=tiny.getContext('2d',{willReadFrequently:true});
const toWall=(u,v,asp)=>{const X=(u-.5)*1.3846154,Y=((.5-v)*asp-.035)*1.3846154,q=CAM[3]/(Math.cos(CAM[2])-X*Math.sin(CAM[2]));return[(CAM[0]+q*(Math.sin(CAM[2])+X*Math.cos(CAM[2])))/4.5,1-(CAM[1]+q*Y-.95)/2.05]};
const toPic=(s,t,asp)=>{const x=s*4.5-CAM[0],z=(1-t)*2.05+.95-CAM[1],f=x*Math.sin(CAM[2])+CAM[3]*Math.cos(CAM[2]),r=x*Math.cos(CAM[2])-CAM[3]*Math.sin(CAM[2]);return[r/f/1.3846154+.5,.5-(z/f/1.3846154+.035)/asp]};
const nap=(()=>{const c=document.createElement('canvas'),w=Math.round(.457*PXM),h=16;c.width=w;c.height=h;const g=c.getContext('2d'),d=g.createImageData(w,h);let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;const edge=[...Array(h)].map(()=>[rnd()*3,rnd()*3]);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const e=Math.min(x-edge[y][0],w-1-x-edge[y][1]),v=Math.min(1,Math.max(0,e/1.6))*Math.min(1,Math.min(y,h-1-y)/4+.2);const i=(y*w+x)*4;d.data[i]=255;d.data[i+1]=255;d.data[i+3]=255*v*(.55+.45*rnd())}g.putImageData(d,0,0);return c})();
let todo=null,last=null,wet=0,touched=false,shown=false,heldScale=1;
function clearWall(){ cx.globalCompositeOperation='source-over'; cx.globalAlpha=1; cx.fillStyle='#000'; cx.fillRect(0,0,CW,CH); pics.room?.clear?.(); last=null; wet=0; }
function stamp(s,t){ const x=s*CW,y=t*CH; cx.globalCompositeOperation='source-over'; cx.globalAlpha=.75;
  const put=(a,b)=>{ const l=a-nap.width/2+(Math.random()-.5)*1.5, u=b-nap.height/2; cx.drawImage(nap,l,u); pics.room?.stroke?.(nap,l,u); };
  if(last){const d=Math.hypot(x-last[0],y-last[1]),n=Math.max(1,Math.ceil(d/4));for(let i=1;i<=n;i++)put(last[0]+(x-last[0])*i/n,last[1]+(y-last[1])*i/n)}else put(x,y); last=[x,y]; wet=performance.now(); dry(); }
let drying=0; function dry(){ if(drying) return; const f=()=>{ drying=0; const p=pics.room; if(!p) return; if(p.flat) return p.draw(); const age=performance.now()-wet;
    cx.globalAlpha=1; cx.globalCompositeOperation='multiply'; cx.fillStyle='rgb(255,250,255)'; cx.fillRect(0,0,CW,CH); p.feed('cov',cov); p.draw(); if(age<4200) drying=requestAnimationFrame(f); }; drying=requestAnimationFrame(f); }
let sayAt=0; function tally(force){ const now=performance.now(); if(!todo||(!force&&now-sayAt<140)) return; sayAt=now; tx.drawImage(cov,0,0,108,49); const d=tx.getImageData(0,0,108,49).data; let n=0; for(const i of todo) if(d[i*4]>96) n++; const pc=Math.round(n/todo.length*100), name=ROOMS[S.room][0];
  done.textContent=!touched?`${name}. The wall is waiting.`:pc>=96?`${name}, wall to wall. The ladder work is ours.`:pc>=80?`${pc}% covered. Check the corners.`:`${pc}% covered in ${name}.`; }
function place(u,v){ const p=pics.room; if(!p) return; const [x,y]=p.to(u,v), r=p.cv.getBoundingClientRect(); const c=p.crop(), pxm=.11889*r.width/c[2]; heldScale=pxm/366; const X=x*r.width, Y=y*r.height;
  held.style.transform=`translate(${X}px,${Y}px) scale(${heldScale}) translate(-50%,-22px)`;
  /* the pole runs back to whoever is holding it: below the picture, toward the middle, and thicker as it gets closer */
  const gy=Y+138*heldScale, bx=X+(r.width*.5-X)*.30, by=r.height+30, len=Math.hypot(bx-X,by-gy), w=30*heldScale; pole.style.cssText=`width:${w}px;height:${len}px;transform:translate(${X-w/2}px,${gy}px) rotate(${-Math.atan2(bx-X,by-gy)}rad)`; }
const roller={};
function colorRoller(hex){ const {im,mk}=roller; if(!im) return; const w=im.width,c=held; let h=im.height; c.width=w; c.height=h=164; const g=c.getContext('2d'), d=new ImageData(im.data.slice(0,w*h*4),w,h), P=lin(hex);
  const enc=x=>{x=x<.62?x:.62+.38*(1-Math.exp(-(x-.62)/.38));return 255*(x<=.0031308?x*12.92:1.055*Math.pow(x,1/2.4)-.055)};
  for(let i=0;i<w*h;i++){ const m=mk.data[i*4]/255; if(!d.data[i*4+3]) continue; for(let j=0;j<3;j++){ let v=roller.lut[im.data[i*4+j]]; d.data[i*4+j]=enc(v*(1-m+m*P[j]/.8)); } }
  g.putImageData(d,0,0); c.classList.add('up'); pole.hidden=false; }
const pixels=im=>{const c=document.createElement('canvas');c.width=im.width>>1;c.height=im.height>>1;const g=c.getContext('2d');g.drawImage(im,0,0,c.width,c.height);return g.getImageData(0,0,c.width,c.height)};
function room(i,fast){ S.room=i; const [n,h]=ROOMS[i]; root.style.setProperty('--room',h); root.style.setProperty('--on-room',on(h)); $$('#rooms .dab').forEach((b,j)=>b.setAttribute('aria-pressed',j===i)); pics.room?.colors([h,'#f3efe4',S.cols[2]],fast?1:900); colorRoller(h); tally(true); }
$('#rooms').innerHTML=ROOMS.map((x,i)=>dab(x,i===0)).join(''); $$('#rooms .dab').forEach((b,i)=>b.onclick=()=>room(i));
function frame(){ const p=pics.room; if(!p) return; const asp=p.size[1]/p.size[0], pts=[[.27,.02],[.985,.02],[.27,.98],[.985,.98]].map(q=>p.to(...toPic(...q,asp))); const x0=Math.max(0,Math.min(...pts.map(q=>q[0]))),x1=Math.min(1,Math.max(...pts.map(q=>q[0]))),y0=Math.max(0,Math.min(...pts.map(q=>q[1]))),y1=Math.max(...pts.map(q=>q[1])); Object.assign(hit.style,{left:x0*100+'%',top:y0*100+'%',width:(x1-x0)*100+'%',height:(y1-y0)*100+'%'}); if(!shown) rest(); }
const rest=()=>{const p=pics.room,a=p.size[1]/p.size[0];place(...toPic(.40,.70,a))};
let downAt=null; const spot=e=>{const p=pics.room,[u,v]=p.at(e.clientX,e.clientY),a=p.size[1]/p.size[0];let [s,t]=toWall(u,v,a);return[Math.min(.985,Math.max(.03,s)),Math.min(.99,Math.max(.015,t))]};
const go=e=>{ if(!pics.room) return; const [s,t]=spot(e), a=pics.room.size[1]/pics.room.size[0]; place(...toPic(s,t,a)); if(downAt!==null){ stamp(s,t); tally(); } };
hit.addEventListener('pointerdown',e=>{ if(e.button) return; e.preventDefault(); shown=touched=true; stopDemo(); hit.setPointerCapture(e.pointerId); downAt=e.pointerId; last=null; go(e); });
hit.addEventListener('pointermove',e=>{ if(e.pointerType==='mouse'||downAt!==null){ shown=true; if(downAt!==null||!demo) go(e); } });
const lift=()=>{ downAt=null; last=null; tally(true); }; hit.addEventListener('pointerup',lift); hit.addEventListener('pointercancel',lift);
let demo=0; function stopDemo(){ cancelAnimationFrame(demo); demo=0; }
/* the first two passes happen on their own, so it is plain what to do */
function showHow(){ const p=pics.room,a=p.size[1]/p.size[0],t0=performance.now(); last=null; const path=t=>{ const seg=[[.355,.93],[.355,.12],[.445,.12],[.445,.93],[.40,.70]], d=[1.0,.28,1.0,.7]; let i=0; while(i<d.length&&t>d[i]){t-=d[i];i++} if(i>=d.length) return null; const k=ease(t/d[i]); return [seg[i][0]+(seg[i+1][0]-seg[i][0])*k,seg[i][1]+(seg[i+1][1]-seg[i][1])*k,i<3]; };
  if(calm.matches){ for(let t=0;t<2.28;t+=.02){const q=path(t);stamp(q[0],q[1])} last=null; rest(); return; }
  const f=()=>{ const q=path((performance.now()-t0)/1000); if(!q||touched){ demo=0; last=null; return; } place(...toPic(q[0],q[1],a)); if(q[2]) stamp(q[0],q[1]); else last=null; demo=requestAnimationFrame(f); }; demo=requestAnimationFrame(f); }
$('#again').onclick=()=>{ stopDemo(); clearWall(); touched=false; pics.room?.feed('cov',cov); pics.room?.draw(); tally(true); };
near($('#roompic'),live('#room',async(Painter,cv)=>{
  clearWall(); const p=new Painter(cv,{mode:'roll',cam:CAM,colors:[ROOMS[S.room][1],'#f3efe4',S.cols[2]],focus:[small?.60:.5,.30],zoom:small?1.12:1});
  const [a,m,sf,ri,rm]=await Promise.all([p.load('room',`img/room${sfx}.webp`,true),p.load('mask',`img/room-mask${sfx}.webp`),p.load('surf',`img/room-surf${sfx}.webp`),bitmap('img/roller.webp'),bitmap('img/roller-mask.webp')]);
  const lut=roller.lut=[...Array(256)].map((_,i)=>{const c=i/255;return 1.6*(c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4))}); roller.im=pixels(ri); roller.mk=pixels(rm);
  Object.assign(p.use,{a,m,sf}); p.feed('cov',cov); pics.room=p; p.fit(); new ResizeObserver(frame).observe($('#roompic')); frame(); room(S.room,true);
  /* which spots on the wall can be seen and still need paint */
  const grab=async s=>{const c=document.createElement('canvas');c.width=300;c.height=200;const g=c.getContext('2d');g.drawImage(await bitmap(s),0,0,300,200);return g.getImageData(0,0,300,200).data}; const [sd,md]=await Promise.all([grab('img/room-surf-s.webp'),grab('img/room-mask-s.webp')]), asp=p.size[1]/p.size[0]; todo=[];
  for(let y=0;y<49;y++)for(let x=0;x<108;x++){ const [u,v]=toPic((x+.5)/108,(y+.5)/49,asp); if(u<0||u>=1||v<0||v>=1) continue; const i=((v*200|0)*300+(u*300|0))*4; if(sd[i]>140&&md[i]<90) todo.push(y*108+x); }
  tally(true); new IntersectionObserver((e,o)=>{ if(e.some(x=>x.intersectionRatio>.5)){ o.disconnect(); if(!touched) showHow(); } },{threshold:.5}).observe($('#roompic'));
  return p;
}));

/* ---- job ticket ---- */
const colOf=p=>({Walls:0,Trim:1,'Door and shutters':2})[p];
function parts(){ $('#parts').innerHTML=Object.keys(S.parts).map((p,i)=>`<label><input type="checkbox" id="p${i}" data-p="${p}" ${S.parts[p]?'checked':''}>${colOf(p)!==undefined?`<i style="--c:${S.cols[colOf(p)]}"></i>`:''}${p}</label>`).join(''); $$('#parts input').forEach(c=>c.onchange=()=>{S.parts[c.dataset.p]=c.checked;lit();slip()}); }
const lit=()=>pics.house2?.ease3('on',PART.map(p=>S.parts[p]?1:0),420);
const radio=(box,name,list,html)=>{ $(box).innerHTML=list.map((o,i)=>`<label><input type="radio" name="${name}" id="${name}${i}" value="${o}" ${S[name]===o?'checked':''}>${html?html(o,i):o}</label>`).join(''); $$(box+' input').forEach(r=>r.onchange=()=>{S[name]=r.value;slip()}); };
function forms(){ parts(); radio('#look','look',['Faded but sound','Peeling in places','Down to bare wood'],(o,i)=>`<img src="img/look${i}.webp" alt="" loading="lazy">${o}`); radio('#tall','tall',['One story','One and a half stories','Two or more']); radio('#when','when',['Morning','Afternoon','Evening']);
  ['name','phone','where','note'].forEach(k=>{ const e=$('#f-'+k); e.value=S.f[k]||''; e.oninput=()=>{S.f[k]=e.value;slip()}; }); }
function slip(){ const want=Object.keys(S.parts).filter(p=>S.parts[p]), row=(t,v,none)=>`<dt>${t}</dt>${v?`<dd>${v}</dd>`:`<dd class="no">${none}</dd>`}`; const f=k=>esc((S.f[k]||'').trim());
  $('#slip').innerHTML=row('Paint',want.join(', ').replace(/, ([^,]*)$/,' and $1').toLowerCase().replace(/^./,c=>c.toUpperCase()),'Nothing chosen yet')
   +row('Colors',`<div class="sw">${PART.map((p,i)=>S.parts[p]?`<span><i style="--c:${S.cols[i]}"></i>${esc(S.names[i])}</span>`:'').join('')||'To be decided'}</div>`)
   +row('House',`${S.tall}, ${S.look.toLowerCase()}`)+row('Name',f('name'),'Not filled in yet')+row('Call',f('phone')&&`${f('phone')}, ${S.when.toLowerCase()}`,`Not filled in yet, ${S.when.toLowerCase()}`)+row('Where',f('where'),'Not filled in yet')+(f('note')?row('Note',f('note')):''); $('#sent').textContent=''; }
$('#send').onclick=()=>{ $('#sent').textContent='This is a sample, so nothing was sent. On a real site, this ticket goes straight to the painter.'; };
$('#form').onsubmit=e=>e.preventDefault();
near($('#house2'),live('#house2',async(Painter,cv)=>{
  const p=new Painter(cv,{colors:S.cols}); const [a,m]=await Promise.all([p.load('pm',`img/house-pm${hs||'-s'}.webp`,true),p.load('mask',`img/house-mask${hs||'-s'}.webp`)]); p.use.a=a; p.use.m=m; p.on=PART.map(x=>S.parts[x]?1:0); pics.house2=p; p.fit(); p.colors(S.cols,1);
  const c=document.createElement('canvas'); c.width=600; c.height=540; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(await bitmap(`img/house-mask${hs||'-s'}.webp`),0,0,600,540); const d=g.getImageData(0,0,600,540).data;
  const under=(e,R=5)=>{ const [u,v]=p.at(e.clientX,e.clientY), n=[0,0,0]; for(let y=-R;y<=R;y+=1)for(let x=-R;x<=R;x+=1){const X=Math.round(u*600)+x,Y=Math.round(v*540)+y;if(X<0||Y<0||X>=600||Y>=540)continue;const i=(Y*600+X)*4,w=1/(1+x*x+y*y);n[0]+=d[i]*w;n[1]+=d[i+1]*w*.9;n[2]+=d[i+2]*w*1.2} const m=Math.max(...n); return m>260?n.indexOf(m):-1; };
  let h=-1; cv.onpointermove=e=>{ if(e.pointerType!=='mouse') return; const i=under(e); if(i!==h){h=i;p.ease3('hov',[0,1,2].map(j=>j===i?1:0),160);cv.title=i<0?'':PART[i]} }; cv.onpointerleave=()=>{h=-1;p.ease3('hov',[0,0,0],200)};
  cv.onclick=e=>{ let i=under(e); if(i<0) i=under(e,16); if(i<0) return; S.parts[PART[i]]=!S.parts[PART[i]]; parts(); lit(); slip(); };
  return p;
}));
near($('#can'),live('#can',async(Painter,cv)=>{ const p=new Painter(cv,{colors:S.cols,focus:[.5,.62]}); const s=small?'-s':''; const [a,m]=await Promise.all([p.load('can',`img/can${s}.webp`,true),p.load('mask',`img/can-mask${s}.webp`)]); p.use.a=a; p.use.m=m; pics.can=p; p.fit(); p.colors(S.cols,1); return p; }));

/* ---- page ---- */
let tick=0; const scrolled=()=>{ if(tick) return; tick=requestAnimationFrame(()=>{ tick=0; const r=prep.getBoundingClientRect(); if(r.top<innerHeight*1.2&&r.bottom>-200) wallDraw(); const q=$('#ticket').getBoundingClientRect(); $('#bar').classList.toggle('on',scrollY>innerHeight*.9&&!(q.top<innerHeight*.5&&q.bottom>innerHeight*.4)); }); };
addEventListener('scroll',scrolled,{passive:true}); addEventListener('resize',scrolled);
function start(d){ if(d&&d.cols) Object.assign(S,d); coat.style.background=S.cols[0]; theme(); tabs(); swatches(); caption(); forms(); slip(); room(S.room,true); wallDraw(); scrolled(); houseUp().then(()=>{ if(!pics.house){ failed=true; if($('#soon').classList.contains('on')) soon(); } houseIn(); }); setTimeout(houseIn,9000); }
start();
}
