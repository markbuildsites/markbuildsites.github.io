{
const $=(q,r=document)=>r.querySelector(q), $$=(q,r=document)=>[...r.querySelectorAll(q)], calm=matchMedia('(prefers-reduced-motion: reduce)');
const {level,turns,day,hm,dm,sun}=Tide, H=36e5, M=6e4, esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const ft=v=>(Math.round(v*10)/10+0).toFixed(1).replace(/^-0\.0$/,'0.0')+' ft';

/* ---- trips: each one leaves by the tide, not by the clock ---- */
const TRIPS={
 sound:{name:'Horses and the sound',price:68,hi:true,lead:75,far:'Dungeness, where the horses come down',side:'The horses are on the right going out, and on the left coming home.',about:'Up Cumberland Sound to Dungeness, where wild horses walk down to the marsh. The rising tide carries us up and the falling tide brings us home.'},
 fort:{name:'Fort and the inlet',price:62,hi:false,lead:60,far:'The inlet, past the fort',side:'Fort Clinch is on the right going out, and on the left coming home.',about:'Out past Fort Clinch to the mouth of the inlet. We go at low water, when the sandbars are showing and the birds are on them.'},
 creeks:{name:'Into the creeks',price:58,hi:true,lead:60,far:'Tiger Basin',side:'Birds on both sides here, so any seat is a good one.',about:'Bells River and Tiger Basin, close enough to touch the grass. Half of this route is mud at low water, so it only runs on top of the tide.'}};
const LAST=2*H, S={trip:'sound',day:0,pick:0,t:0,seats:[3,4],name:'',phone:''};
const now0=Date.now(), today=day(now0);
const dayMs=n=>day(now0,n);
function times(k,n){ const d=dayMs(n), s=sun(d+12*H), T=TRIPS[k]; return turns(d,d+24*H).filter(x=>x.hi===T.hi).map(x=>({dep:Math.round((x.t-T.lead*M)/(5*M))*5*M,turn:x})).filter(x=>x.dep>=s.rise-10*M&&x.dep+LAST<=s.set+35*M&&x.dep>now0+20*M); }
function nextFor(k,from){ for(let n=from;n<from+20;n++){ const a=times(k,n); if(a.length) return {n,...a[0]}; } return null; }
const plan=()=>times(S.trip,S.day)[S.pick]||null;

/* ---- hero: today's tide is the water line ---- */
function curve(x0,x1,t0,t1,y){ let d=''; for(let i=0;i<=120;i++){ const t=t0+(t1-t0)*i/120; d+=(i?'L':'M')+(x0+(x1-x0)*i/120).toFixed(1)+' '+y(level(t)).toFixed(1); } return d; }
function drawNow(){ const el=$('#now'), w=el.clientWidth,h=el.clientHeight; if(!w) return; const t=Date.now(), a=today+4*H, b=today+22*H, L=turns(a,b), small=w<700, y=v=>h*.60-(v+.8)/8.4*h*.52, x=q=>(q-a)/(b-a)*w, s=sun(today+12*H);
  const mark=L.map(p=>{const X=Math.min(w-(small?46:70),Math.max(small?46:70,x(p.t))); return `<text x="${X}" y="${y(p.h)+(26)}" text-anchor="middle">${p.hi?'High':'Low'} ${ft(p.h)}</text><text class="t" x="${X}" y="${y(p.h)+45}" text-anchor="middle">${hm(p.t)}</text>`}).join('');
  const c=Math.min(b,Math.max(a,t)), X=x(c), Y=y(level(c)), up=level(t+6e5)>level(t), end=X>w*.72, near=L.some(p=>Math.abs(x(p.t)-X)<(small?70:120));
  el.innerHTML=`<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${curve(0,w,a,b,y)}L${w} ${h+4}L0 ${h+4}Z" fill="#fff"/>${mark}<circle cx="${X}" cy="${Y}" r="9" fill="#c4186c" stroke="#fff" stroke-width="3.500"/><text class="you" style="paint-order:stroke;stroke:#fff;stroke-width:0" x="${X}" y="${Y-20}" text-anchor="${end?'end':X<w*.2?'start':'middle'}"></text></svg>`;
  const tag=w<440?`${ft(level(t))}, ${up?'rising':'falling'}`:`Now ${ft(level(t))} and ${up?'rising':'falling'}`; const g=document.createElement('div'); g.textContent=tag; g.style.cssText=`position:absolute;left:${X}px;top:${Y-52}px;transform:translateX(${end?'-92%':X<w*.2?'-8%':'-50%'});background:#c4186c;color:#fff;font-weight:800;font-size:${small?15:17}px;line-height:1;padding:10px 14px 7px;border-radius:18px;white-space:nowrap`; el.append(g);
  el.setAttribute('aria-label',`Tide at Fernandina Beach today: ${L.map(p=>(p.hi?'high ':'low ')+ft(p.h)+' at '+hm(p.t)).join(', ')}. ${tag}.`); }

/* ---- hero: moving water ---- */
async function marsh(){
  if(document.hidden) return document.addEventListener('visibilitychange',marsh,{once:true}); const cv=$('#marsh'), img=$('.hero picture img'); if(calm.matches) return; await img.decode().catch(()=>{}); const tall=/tall/.test(img.currentSrc);
  const gl=cv.getContext('webgl',{antialias:false,alpha:false}); if(!gl) return; const bm=async s=>createImageBitmap(await (await fetch(s)).blob());
  const [a,m]=await Promise.all([bm(img.currentSrc),bm(tall?'img/marsh-tall-mask.webp':'img/marsh-mask.webp')]);
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x},p=gl.createProgram();
  gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 u;uniform vec4 c;void main(){u=c.xy+(a*vec2(.5,-.5)+.5)*c.zw;gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision highp float;varying vec2 u;uniform sampler2D i,m;uniform float t,hz,asp;
   float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
   float n(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(a),h(a+vec2(1,0)),f.x),mix(h(a+vec2(0,1)),h(a+vec2(1,1)),f.x),f.y);}
   void main(){ float w=texture2D(m,u).r; vec3 c=texture2D(i,u).rgb; float d=clamp((u.y-hz)/(1.-hz),0.,1.);
    if(w>.02&&d>0.){ float z=1./(d*.90+.17), fz=smoothstep(.06,.32,d); vec2 q=vec2((u.x-.5)*asp*z*5.,z*9.);
      float a=n(q*vec2(1.,1.)+vec2(t*.22,t*.55))-.5, b=n(q*vec2(2.3,2.1)+vec2(-t*.31,t*.9)+7.)-.5, e=(n(q*vec2(4.6,3.9)+vec2(t*.5,t*1.4))-.5)*fz;
      vec2 o=vec2(a*.8+b*.5+e*.25,(a+b*.7+e*.4)*.9)*mix(.0012,.0135,pow(d,.8))*vec2(.72,1.);
      vec2 k=u+o*w; if(texture2D(m,k).r<.6) k=u; vec3 s=texture2D(i,k).rgb; c=mix(c,s,w);
      float g=smoothstep(.60,.92,dot(s,vec3(.3,.5,.2))); c+=s*g*(.13*sin(t*1.9+a*15.+b*9.)+.02)*w; }
    gl_FragColor=vec4(c,1.); }`)); gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); const l=gl.getAttribLocation(p,'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
  [a,m].forEach((b,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,b);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)});
  const U=n=>gl.getUniformLocation(p,n); gl.uniform1i(U('i'),0); gl.uniform1i(U('m'),1); gl.uniform1f(U('hz'),HORIZON[tall?1:0]); gl.uniform1f(U('asp'),a.width/a.height); const uc=U('c'),ut=U('t'), fx=tall?.5:.62;
  /* if the phone takes the graphics chip away, show the photo and start the water again */
  cv.addEventListener('webglcontextlost',()=>{ on=false; const n=cv.cloneNode(); n.classList.remove('up'); cv.replaceWith(n); setTimeout(()=>marsh().catch(e=>console.warn(e.message)),600); },{once:true});
  let on=true; new IntersectionObserver(e=>{const w=on;on=e[0].isIntersecting;if(on&&!w)f()}).observe(cv); const size=()=>{const d=Math.min(devicePixelRatio||1,cv.clientWidth>1300?1.25:1.75);cv.width=cv.clientWidth*d;cv.height=cv.clientHeight*d;const q=cv.width/cv.height,r=a.width/a.height;let w=1,h=1;q>r?h=r/q:w=q/r;gl.viewport(0,0,cv.width,cv.height);gl.uniform4f(uc,(1-w)*fx,1-h,w,h)}; size(); addEventListener('resize',size);
  const f=()=>{ if(!on) return; gl.uniform1f(ut,performance.now()/1000%3600); gl.drawArrays(gl.TRIANGLES,0,3); cv.classList.add('up'); requestAnimationFrame(f); }; f();
}
const HORIZON=[.598,.628];

/* ---- chart, clock and plan ---- */
const chart=new Chart($('#map')); const A=4*H, B=22*H; let playing=0;
$('#map').append($('#read'),$('.legend'),$('#slide'));
$('#trips').innerHTML=Object.entries(TRIPS).map(([k,t])=>`<button type="button" data-k="${k}"><b>${t.name}</b><span>$${t.price} a seat</span></button>`).join('');
function setTrip(k,jump){ S.trip=k; S.pick=0; if(jump!==false){ if(!times(k,S.day).length){ const n=nextFor(k,Math.max(0,S.day)); if(n) S.day=n.n; } } const p=plan(); S.t=p?p.dep:dayMs(S.day)+12*H; chart.show(k); all(); }
$$('#trips button').forEach(b=>b.onclick=()=>{stop();setTrip(b.dataset.k)});
$('#prev').onclick=()=>step(-1); $('#next').onclick=()=>step(1);
function step(n){ stop(); S.day=Math.max(0,S.day+n); S.pick=0; const p=plan(); S.t=p?p.dep:dayMs(S.day)+12*H; all(); }
function planBox(){ const T=TRIPS[S.trip]; $$('#trips button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===S.trip)); $('#about').textContent=T.about; $('#day').textContent=(S.day===0?'Today, ':S.day===1?'Tomorrow, ':'')+dm(dayMs(S.day)+12*H); $('#prev').disabled=S.day===0;
  const a=times(S.trip,S.day), p=a[S.pick]; let h='';
  if(p){ const s=sun(dayMs(S.day)+12*H), set=p.dep+LAST>s.set-25*M; h=`Leaves<b>${hm(p.dep)}</b>${a.length>1?`<span class="times">${a.map((q,i)=>`<button type="button" data-i="${i}" aria-pressed="${i===S.pick}">${hm(q.dep)}</button>`).join('')}</span>`:''}Back by ${hm(p.dep+LAST)}. ${p.turn.hi?'High':'Low'} water is at ${hm(p.turn.t)}${set?`, and the sun sets at ${hm(s.set)} on the way home`:''}.`; }
  else { const n=nextFor(S.trip,S.day+1); h=`<b style="font-size:26px">No boat this day</b>The right tide for this trip falls in the dark. ${n?`<span class="times"><button type="button" data-n="${n.n}">Next: ${dm(dayMs(n.n)+12*H)}, ${hm(n.dep)}</button></span>`:''}`; }
  $('#leave').innerHTML=h; $$('#leave button').forEach(b=>b.onclick=()=>{ stop(); if(b.dataset.n) S.day=+b.dataset.n, S.pick=0; else S.pick=+b.dataset.i; S.t=plan().dep; all(); }); $('#run').disabled=!p; $('#run').style.opacity=p?1:.4; }
/* where the boat is: out, a quarter hour at the far end, and back */
function spot(){ const p=plan(); if(!p) return 0; const k=(S.t-p.dep)/LAST; if(k<=0||k>=1) return 0; const e=x=>x*x*(3-2*x)*.25+x*.75; return k<.44?e(k/.44):k<.56?1:-e((1-k)/.44); }
function clock(){ chart.tide(S.t); chart.at(spot()); const v=level(S.t), r=level(S.t+9e5)-level(S.t-9e5), p=plan(), on=p&&S.t>=p.dep&&S.t<=p.dep+LAST;
  $('#read').innerHTML=`<b>${hm(S.t)}</b>${ft(v)}, ${Math.abs(r)<.09?'slack water':r>0?'rising':'falling'}${on&&Math.abs(spot())===1?`<br>${TRIPS[S.trip].far}`:''}`; $('#clock').value=Math.round((S.t-dayMs(S.day)-A)/M); $('#clock').setAttribute('aria-valuetext',`${hm(S.t)}, tide ${ft(v)}`);
  const k=$('#knob'); if(k){ const w=$('#slide').clientWidth,h=$('#slide').clientHeight, X=(S.t-dayMs(S.day)-A)/(B-A)*w; k.setAttribute('transform',`translate(${X} 0)`); $('circle',k).setAttribute('cy',yy(v,h)); $$('.hl',el0()).forEach(t=>t.style.opacity=Math.abs(t.dataset.x-X)<58?0:1); } }
const el0=()=>$('#slide');
const yy=(v,h)=>h*.75-(v+1)/8.6*h*.53;
function slide(){ const el=$('#slide'), w=el.clientWidth,h=el.clientHeight; if(!w) return; const d=dayMs(S.day), a=d+A,b=d+B, x=t=>(t-a)/(b-a)*w, y=v=>yy(v,h), s=sun(d+12*H), L=turns(a,b), p=plan(), sm=w<700; let hrs=''; for(let q=6;q<=21;q+=sm?5:3){ const X=x(d+q*H); hrs+=`<text class="t" x="${X}" y="${h-10}" text-anchor="middle">${hm(d+q*H).replace(':00','')}</text>`; }
  const band=p?`<clipPath id="tw"><rect x="${x(p.dep)}" y="0" width="${x(p.dep+LAST)-x(p.dep)}" height="${h-30}"/></clipPath>`:'';
  $('svg',el).setAttribute('viewBox',`0 0 ${w} ${h}`); const c=curve(0,w,a,b,y);
  $('svg',el).innerHTML=`${band}<rect width="${Math.max(0,x(s.rise))}" height="${h}" fill="#1c2b33" opacity=".10"/><rect x="${x(s.set)}" width="${Math.max(0,w-x(s.set))}" height="${h}" fill="#1c2b33" opacity=".10"/><path d="${c}L${w} ${h-28}L0 ${h-28}Z" fill="#97cdea"/>${p?`<path d="${c}L${w} ${h-28}L0 ${h-28}Z" fill="#c4186c" clip-path="url(#tw)"/>`:''}${L.map(q=>{const X=x(q.t); if(X<34||X>w-34) return ''; return `<text class="hl" data-x="${X}" x="${X}" y="${y(q.h)-10}" text-anchor="middle">${q.hi?'High':'Low'} ${ft(q.h)}</text>`}).join('')}${hrs}<g id="knob"><line y1="0" y2="${h-28}" stroke="#1c2b33" stroke-width="2.500"/><circle r="12" fill="#fff" stroke="#1c2b33" stroke-width="4"/></g>`; clock(); }
const sl=$('#slide'); let drag=false; const mv=e=>{ const r=sl.getBoundingClientRect(), k=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)); S.t=dayMs(S.day)+A+k*(B-A); clock(); };
sl.addEventListener('pointerdown',e=>{stop();drag=true;sl.setPointerCapture(e.pointerId);mv(e)}); sl.addEventListener('pointermove',e=>drag&&mv(e)); ['pointerup','pointercancel'].forEach(k=>sl.addEventListener(k,()=>drag=false));
$('#clock').oninput=e=>{stop();S.t=dayMs(S.day)+A+e.target.value*M;clock()};
function stop(){ cancelAnimationFrame(playing); playing=0; $('#run').textContent='Run the trip'; }
$('#run').onclick=()=>{ if(playing) return stop(); const p=plan(); if(!p) return; const a=p.dep-6*M,b=p.dep+LAST+3*M,t0=performance.now(),D=calm.matches?1:15000; $('#run').textContent='Stop'; if(innerWidth<941) $('#map').scrollIntoView({behavior:'smooth',block:'center'}); const f=n=>{ const k=Math.min(1,(n-t0)/D); S.t=a+(b-a)*k; clock(); if(k<1) playing=requestAnimationFrame(f); else stop(); }; playing=requestAnimationFrame(f); };

/* ---- the boat: 36 pictures, and a map of which cushion is where ---- */
const N=36, boat=$('#boat'), bx=boat.getContext('2d'), F=[], ID=[]; let ang=4, shown=-1, vel=0, hover=0;
const wrapN=v=>((v%N)+N)%N;
const list=()=>[...S.seats].sort((a,b)=>a-b);
function paintBoat(force){ const i=Math.round(wrapN(ang))%N; if((i===shown&&!force)||!F[i]) return; shown=i; const w=boat.width,h=boat.height; bx.clearRect(0,0,w,h); bx.drawImage(F[i],0,0,w,h); const m=ID[i]; if(!m) return;
  const on=new Uint8Array(16); S.seats.forEach(q=>on[q]=1); if(hover&&!on[hover]) on[hover]=2; if(!on.some(Boolean)) return;
  tint.width=m.w; tint.height=m.h; const g=tint.getContext('2d'), o=g.createImageData(m.w,m.h), d=o.data; for(let k=0,j=0;k<m.id.length;k++,j+=4){ const q=on[m.id[k]]; if(!q) continue; d[j]=q===1?196:232; d[j+1]=q===1?24:150; d[j+2]=q===1?108:188; d[j+3]=m.cov[k]; } g.putImageData(o,0,0);
  bx.globalCompositeOperation='multiply'; bx.drawImage(tint,m.x/m.W*w,m.y/m.H*h,m.w/m.W*w,m.h/m.H*h); bx.globalCompositeOperation='source-over'; }
const tint=document.createElement('canvas');
function seatAt(e){ const r=boat.getBoundingClientRect(), m=ID[shown]; if(!m) return 0; const X=Math.round((e.clientX-r.left)/r.width*m.W)-m.x, Y=Math.round((e.clientY-r.top)/r.height*m.H)-m.y, R=e.pointerType==='touch'?14:7; const n={}; for(let y=-R;y<=R;y+=1)for(let x=-R;x<=R;x+=1){ const a=X+x,b=Y+y; if(a<0||b<0||a>=m.w||b>=m.h) continue; const q=m.id[b*m.w+a]; if(q) n[q]=(n[q]||0)+1/(1+x*x+y*y); } const k=Object.entries(n).sort((a,b)=>b[1]-a[1])[0]; return k?+k[0]:0; }
/* keep only the part of each cushion map that has cushions in it */
function seatMap(im){ const c=document.createElement('canvas'), W=c.width=im.width, H=c.height=im.height, g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(im,0,0); im.close?.(); const d=g.getImageData(0,0,W,H).data; let x0=W,y0=H,x1=0,y1=0; for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k+=4) if(d[k]>8){ if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; }
  const w=x1-x0+1,h=y1-y0+1,id=new Uint8Array(w*h),cov=new Uint8Array(w*h); for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){ const j=((y+y0)*W+x+x0)*4; id[k]=Math.round(d[j]/18); cov[k]=d[j+1]; } return {W,H,x:x0,y:y0,w,h,id,cov}; }
function take(s){ S.seats=S.seats.includes(s)?S.seats.filter(x=>x!==s):[...S.seats,s]; paintBoat(true); seatsBox(); cardBox(); }
const sp=$('#spin'); let sd=null; sp.addEventListener('pointerdown',e=>{ sd={x:e.clientX,a:ang,m:0,id:e.pointerId,t:e.timeStamp,lx:e.clientX}; vel=0; $('#hint').style.opacity=0; });
sp.addEventListener('pointermove',e=>{ if(!sd){ if(e.pointerType==='mouse'){ const h=seatAt(e); sp.classList.toggle('hot',!!h); if(h!==hover){hover=h;paintBoat(true)} } return; } const d=e.clientX-sd.x; if(Math.abs(d)>6&&!sd.c){ sd.c=true; sp.setPointerCapture(sd.id); } if(sd.c){ vel=(e.clientX-sd.lx)/Math.max(1,e.timeStamp-sd.t)*.6; sd.lx=e.clientX; sd.t=e.timeStamp; ang=sd.a+d/sp.clientWidth*N*.8; paintBoat(); } });
const end=e=>{ if(!sd) return; if(!sd.c&&e.type==='pointerup'){ const s=seatAt(e); if(s) take(s); } sd=null; coast(); }; sp.addEventListener('pointerup',end); sp.addEventListener('pointercancel',end); sp.addEventListener('pointerleave',()=>{if(hover){hover=0;paintBoat(true)}});
function coast(){ if(Math.abs(vel)<.02||calm.matches) return; const f=()=>{ if(sd) return; ang+=vel; vel*=.93; paintBoat(); if(Math.abs(vel)>.02) requestAnimationFrame(f); }; f(); }
$('#nums').innerHTML=Array.from({length:12},(_,i)=>`<button type="button" aria-label="Seat ${i+1}">${i+1}</button>`).join('')+'<small>1 to 6 are on the left going out, 7 to 12 on the right.</small>'; $$('#nums button').forEach((b,i)=>b.onclick=()=>take(i+1));
const words=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a.at(-1);
function seatsBox(){ const L=list(), n=L.length, T=TRIPS[S.trip]; $$('#nums button').forEach((b,i)=>b.setAttribute('aria-pressed',S.seats.includes(i+1))); $('#side').textContent=T.side; $('#sum').textContent=n?`Seat${n>1?'s':''} ${words(L)}. ${n===12?'The whole boat is yours: ':''}$${n*T.price} for ${n===1?'one':n}.`:'No seats yet. Tap a cushion.'; }
async function loadBoat(){ const big=Math.min(1320,Math.max(720,Math.round(boat.clientWidth*Math.min(2,devicePixelRatio)))); boat.width=big; boat.height=Math.round(big*826/1320); const lite=big<=960?'p/':''; const blob=async s=>(await fetch(s)).blob(); const one=async i=>{ const n=String(i).padStart(2,'0'); [F[i],ID[i]]=await Promise.all([blob(`img/spin/${lite}b${n}.webp`).then(b=>big<1200?createImageBitmap(b,{resizeWidth:big,resizeQuality:'high'}):createImageBitmap(b)),blob(`img/spin/s${n}.webp`).then(b=>createImageBitmap(b)).then(seatMap)]); if(i===Math.round(wrapN(ang))) paintBoat(true); };
  await one(4); const rest=[...Array(N).keys()].filter(i=>i!==4).sort((a,b)=>Math.abs(a-4)-Math.abs(b-4)); const q=async()=>{while(rest.length) await one(rest.shift())}; await Promise.all([q(),q(),q(),q()]); if(!calm.matches&&!sd){ const t0=performance.now(); const f=n=>{ const k=Math.min(1,(n-t0)/2600); if(sd) return; ang=4+N*(1-Math.pow(1-k,3)); paintBoat(); if(k<1) requestAnimationFrame(f); }; requestAnimationFrame(f); } }
new IntersectionObserver((e,o)=>{ if(e.some(x=>x.isIntersecting)){o.disconnect();loadBoat().catch(e=>console.warn(e.message))} },{rootMargin:'60% 0px'}).observe(sp);

/* ---- boarding card ---- */
function cardBox(){ const T=TRIPS[S.trip], p=plan(), L=list(), n=L.length; $('#c-trip').textContent=T.name; const d=dayMs(S.day), row=(a,b)=>`<div><dt>${a}</dt><dd>${b}</dd></div>`; $('#facts').innerHTML=row('Day',dm(d+12*H))+row('Leaves',p?hm(p.dep):'No boat')+row('Back by',p?hm(p.dep+LAST):'No boat')+row('Tide then',p?ft(level(p.dep)):ft(level(d+12*H)))+row('Seats',n?words(L):'None yet')+row('Sunset',hm(sun(d+12*H).set)); $('#c-seats').textContent=n?`${n} seat${n>1?'s':''}`:'No seats yet'; $('#c-cost').textContent='$'+n*T.price; $('#sent').textContent='';
  const el=$('#mini'), w=el.clientWidth||600,h=96,a=d+A,b=d+B,y=v=>70-(v+1)/8.6*56,x=t=>(t-a)/(b-a)*w,c=curve(0,w,a,b,y); el.setAttribute('viewBox',`0 0 ${w} ${h}`); el.innerHTML=`${p?`<clipPath id="mw"><rect x="${x(p.dep)}" width="${x(p.dep+LAST)-x(p.dep)}" height="80"/></clipPath>`:''}<path d="${c}L${w} 78L0 78Z" fill="#bfe1f4"/>${p?`<path d="${c}L${w} 78L0 78Z" fill="#c4186c" clip-path="url(#mw)"/>`:''}${[6,12,18].map(q=>`<text x="${x(d+q*H)}" y="95" text-anchor="middle">${q===12?'noon':hm(d+q*H).replace(':00','')}</text>`).join('')}`; }
$('#send').onclick=()=>{ $('#sent').textContent=S.seats.length?'This is a sample, so nothing was sent or held. On a real site this card goes straight to the captain.':'Pick a seat first, then send the card.'; };
['name','phone'].forEach(k=>{ $('#f-'+k).oninput=e=>{S[k]=e.target.value}; });

function all(){ planBox(); slide(); seatsBox(); cardBox(); }
let tick=0; const scrolled=()=>{ if(tick) return; tick=requestAnimationFrame(()=>{tick=0; const q=$('#book').getBoundingClientRect(); $('#bar').classList.toggle('on',scrollY>innerHeight*.8&&!(q.top<innerHeight*.5&&q.bottom>innerHeight*.3))}); }; addEventListener('scroll',scrolled,{passive:true});
new ResizeObserver(()=>{drawNow();slide();cardBox()}).observe(document.body); setInterval(drawNow,60000);
/* plain canvases can come back empty after a phone has been away: draw them again, and fetch the boat again if its pictures are gone */
document.addEventListener('visibilitychange',()=>{ if(document.hidden) return; if(chart.ready) chart.fit(); if(!F.some(Boolean)) return; paintBoat(true); if(!bx.getImageData(boat.width>>1,boat.height*.6|0,1,1).data[3]) loadBoat().catch(e=>console.warn(e.message)); });
function start(d){ const fresh=!(d&&d.trip); if(!fresh) Object.assign(S,d); ['name','phone'].forEach(k=>$('#f-'+k).value=S[k]); drawNow();
  if(fresh){ const first=Object.keys(TRIPS).map(k=>({k,...nextFor(k,0)})).filter(x=>x.dep).sort((a,b)=>a.dep-b.dep)[0]; S.trip=first.k; S.day=first.n; S.t=first.dep; } chart.trip=S.trip; all(); chart.load().then(()=>{chart.show(S.trip,true);clock();document.fonts.ready.then(()=>chart.over())}).catch(e=>console.warn(e.message)); marsh().catch(e=>console.warn(e.message)); }
start();
}
