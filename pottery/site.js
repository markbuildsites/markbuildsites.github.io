{
const $=(q,r=document)=>r.querySelector(q), $$=(q,r=document)=>[...r.querySelectorAll(q)], calm=matchMedia('(prefers-reduced-motion: reduce)').matches, G=Object.fromEntries(GLAZES.map(g=>[g.k,g]));
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, out=t=>1-Math.pow(1-t,3), cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
/* cameras: the same numbers the pictures were taken with */
const WIDE={loc:[0,-1.36,.44],to:[0,0,.085],lens:47,sx:-.175,sy:.058,w:2000,h:1125,fx:.72,fy:1}, TALL={loc:[0,-1.62,.50],to:[0,0,.09],lens:62,sx:0,sy:.16,w:1000,h:1600,fx:.5,fy:1};
const BENCH={loc:[0,-1.30,.36],to:[0,0,.095],lens:78,sx:0,sy:.085,w:1400,h:1400,fx:.5,fy:.68}, SHELF={loc:[0,-2.9,.30],to:[0,0,.150],lens:64,sx:0,sy:.020,w:2800,h:1000,fx:.5,fy:0};
const S={shape:null,touched:0,g:'harbor',fired:0,shelf:null,slot:1,n:1,name:'',how:''};
const clay=new Clay('start'), kept=new Clay('first'), scene=$('#scene'), hands=$('#hands'), hint=$('#hint');

/* ---------- throwing ---------- */
let grab=null, morph=null, busyHand=0;
const tallPic=matchMedia('(max-aspect-ratio:1/1)');
const wheel=new Pot(scene,{cam:()=>{ if(!tallPic.matches){ scene.style.removeProperty('--fy'); return WIDE; } const W=scene.clientWidth, crop=1600*Math.max(W/1000,scene.clientHeight/1600)-scene.clientHeight; TALL.fy=crop<1?1:1-Math.min(crop,W*.135)/crop; scene.style.setProperty('--fy',TALL.fy*100+'%'); return TALL; },clay,disc:.1625,ext:.165,reach:.166,tick});
wheel.speed=calm?0:5.4; wheel.m.slip=1;
const zone=document.createElement('div'); zone.className='touch'; zone.setAttribute('role','img'); zone.setAttribute('aria-label','Clay on the wheel. Drag its side to push it in or out, drag the top to pull it taller. The Bowl, Mug and Vase buttons shape it for you.'); scene.append(zone);
function place(){ if(!wheel.view) return; const c=wheel.px([0,0,0]), t=wheel.px([0,0,Math.min(.33,clay.H+.075)]), w=Math.abs(wheel.px([.135,0,.05])[0]-c[0]); zone.style.cssText=`left:${c[0]-w}px;top:${t[1]}px;width:${2*w}px;height:${c[1]-t[1]+26}px`; const h=wheel.px([0,0,clay.H]); hint.style.left=h[0]+'px'; hint.style.top=h[1]-22+'px'; }
function show(z,on,down){ const u=cl(z/clay.H), r=clay.radius(u)+.003, zz=Math.min(z,clay.H); [-1,1].forEach((s,i)=>{const p=wheel.px([s*r,0,zz]), b=scene.offsetTop; hands.children[i].style.left=p[0]+'px'; hands.children[i].style.top=p[1]+b+'px'}); hands.classList.toggle('show',on); hands.classList.toggle('down',!!down); }
const inch=(m,d)=>{ const q=Math.max(1,Math.round(m*39.37*d)), w=Math.floor(q/d); let n=q%d, e=d; while(n&&n%2===0){n/=2;e/=2} return (w?w+(n?' ':''):'')+(n?`${n}/${e}`:'')+' in'; };
let said=''; function measure(){ const w=clay.thin?'Any thinner and it folds':`Walls ${inch(clay.wall,16)}`, t=`<b>${inch(clay.H,4)} tall</b>${w}`; if(t!==said){ said=t; $('#meas').innerHTML=t; } }
function tick(dt){ if(!wheel.view) return;
  if(morph){ const k=cl((performance.now()-morph.t0)/morph.ms), e=ease(k); clay.blend(morph.a,morph.b,e); if(morph.hands) show(clay.H*(.25+.72*Math.sin(Math.min(1,k*1.05)*Math.PI/2)),k<.96,true); if(k>=1){ const f=morph.done; morph=null; hands.classList.remove('show','down'); f?.(); } place(); measure(); }
  else if(grab){ const k=1-Math.exp(-dt*8.5); if(grab.top){ const d=cl(grab.z-grab.dz-clay.H,-.012,.012)*Math.min(1,dt*13); if(d) clay.pull(d); clay.push(clay.H*.985,cl(grab.x-grab.off,.015,.14),k*.55); } else { const up=cl(grab.z-grab.z0,-.09,.13); const want=grab.H0*(1+up*1.25), d=cl(want-clay.H,-.01,.01)*Math.min(1,dt*7); if(Math.abs(d)>2e-5) clay.pull(d); clay.push(cl(grab.z,.004,clay.H*.97),cl(grab.x-grab.off,.015,.14),k); } const v=grab.v; grab.v*=.86; wheel.wob[0]+=(cl(v*.10,0,.0032)-wheel.wob[0])*.12; show(grab.top?clay.H:grab.z,true,true); place(); measure(); }
  else { wheel.wob[0]*=.95; }
  const goal=calm?0:grab||morph?7.4:5.0; wheel.speed+=(goal-wheel.speed)*Math.min(1,dt*2); }
zone.addEventListener('pointerdown',e=>{ if(!wheel.ready) return; e.preventDefault(); zone.setPointerCapture(e.pointerId); morph=null; const h=wheel.hit(e.clientX,e.clientY), x=Math.abs(h.x), top=h.z>clay.H*.86; grab={x,z:h.z,z0:h.z,H0:clay.H,dz:top?h.z-clay.H:0,off:cl(x-clay.radius(cl(h.z/clay.H)),-.05,.045),top,v:0,lx:x}; zone.classList.add('on'); hint.classList.remove('on'); S.touched=1; unfire(); });
zone.addEventListener('pointermove',e=>{ const h=wheel.view&&wheel.hit(e.clientX,e.clientY); if(!h) return; if(!grab){ if(e.pointerType==='mouse'&&!morph) show(cl(h.z,.004,clay.H),h.z<clay.H+.02&&Math.abs(h.x)<clay.radius(cl(h.z/clay.H))+.03); return; } const x=Math.abs(h.x); grab.v+=Math.abs(x-grab.lx)*5; grab.lx=x; grab.x=x; grab.z=h.z; });
const drop=()=>{ if(!grab) return; grab=null; zone.classList.remove('on'); hands.classList.remove('show','down'); keep(); }; zone.addEventListener('pointerup',drop); zone.addEventListener('pointercancel',drop); zone.addEventListener('pointerleave',()=>{ if(!grab&&!morph) hands.classList.remove('show'); });
function to(n,ms=1100,h=true,done){ const b=potShape(n); if(calm){ clay.set(b); clay.settle(); place(); measure(); wheel.draw?.(); done?.(); keep(); return; } morph={a:clay.copy(),b,t0:performance.now(),ms,hands:h,done:()=>{done?.();keep()}}; }
$$('.shape').forEach(b=>b.onclick=()=>{ hint.classList.remove('on'); S.touched=1; unfire(); to(b.dataset.s); });
$('#again').onclick=()=>{ hint.classList.remove('on'); unfire(); to('start',700,false,()=>hint.classList.add('on')); };
function keep(){ const c=clay.copy(); S.shape={R:[...c.R].map(v=>+v.toFixed(5)),H:+c.H.toFixed(5)}; }

/* ---------- glazing and firing ---------- */
const panel=$('#panel'), pot=new Pot(panel,{cam:BENCH,clay,disc:.108,ext:.150,reach:.150,tick:turn}); Object.assign(pot.m,{wet:0,glz:1,dip:1,slip:0,ridge:.00042,fired:0}); pot.speed=calm?0:.5;
let dip=null, fire=null; const kiln=$('.kiln',panel), temp=$('#temp');
$('#tiles').innerHTML=GLAZES.map(g=>`<button type="button" role="radio" data-k="${g.k}" aria-label="${g.n}"><img src="img/tile-${g.k}.webp" alt="" loading="lazy"></button>`).join('');
const tiles=$$('#tiles button'); tiles.forEach((b,i)=>{ b.onclick=()=>choose(b.dataset.k); b.onkeydown=e=>{ const d={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key]; if(d){ e.preventDefault(); const n=tiles[(i+d+tiles.length)%tiles.length]; n.focus(); n.click(); } }; });
function label(){ const g=G[S.g]; $('#gname').innerHTML=`<b>${g.n}</b>${S.fired?g.t:'That chalky coat is what it looks like going on. '+g.t}`; tiles.forEach(b=>{const on=b.dataset.k===S.g; b.setAttribute('aria-checked',on); b.tabIndex=on?0:-1}); const f=$('#fire'), s=$('#toshelf'); f.disabled=!!fire||!!S.fired; f.textContent=fire?'Firing':S.fired?'Fired':'Fire it'; s.hidden=!S.fired; }
function choose(k,quick){ if(fire) return; S.g=k; S.fired=0; pot.glaze(G[k]); pot.m.fired=0; if(quick||calm){ pot.m.dip=0; dip=null; } else { pot.m.dip=1; dip={t0:performance.now()}; } pot.dirty=true; pot.kick(); label(); }
function unfire(){ if(S.fired&&!fire){ S.fired=0; pot.m.fired=0; label(); } }
const SAY=[[0,'Door shut. The real one takes nineteen hours.'],[420,'Drying out the last of the water.'],[1063,'The sand in the clay shifts. Go slow here.'],[1500,'Hot enough to see by.'],[2020,'The glaze is melting.'],[2225,'Cone 6. Hold it there.']];
function turn(dt,now){
  if(dip){ const k=cl((now-dip.t0)/1100); pot.m.dip=1-ease(k); pot.dirty=true; if(k>=1) dip=null; }
  if(fire){ const t=(now-fire)/1000, up=cl((t-.7)/4.3), dn=cl((t-5.9)/2.1), T=dn?2232-2032*out(dn):70+2162*Math.pow(ease(up)*.35+up*.65,.92), h=cl((T-780)/1452), inn=cl(t/.7)*(1-cl((t-7.9)/.8)); kiln.style.opacity=inn; kiln.style.filter=`brightness(${(.015+1.0*Math.pow(h,1.7)).toFixed(3)}) saturate(${(1.35-.35*h).toFixed(2)})`; pot.m.heat=h; pot.m.gain=.02+.98*(1-inn); if(t>5.2) pot.m.fired=1; pot.dirty=true;
    temp.classList.toggle('on',t>.35&&t<8); $('b',temp).textContent=Math.round(T).toLocaleString('en-US')+'°'; const s=dn?'Cooling. No peeking.':SAY.filter(q=>T>=q[0]).at(-1)[1]; if($('span',temp).textContent!==s) $('span',temp).textContent=s;
    if(t>8.8) finish(); } }
function finish(){ fire=null; S.fired=1; kiln.style.opacity=0; temp.classList.remove('on'); Object.assign(pot.m,{heat:0,gain:1,fired:1,dip:0}); pot.dirty=true; pot.kick(); label(); stock(); }
$('#fire').onclick=()=>{ if(fire||S.fired) return; dip=null; pot.m.dip=0; if(calm) return finish(); fire=performance.now(); label(); if(innerWidth<941) panel.scrollIntoView({behavior:'smooth',block:'start'}); pot.kick(); };

/* ---------- the shelf ---------- */
const rack=$('#rack'), ITEMS=[[-.700,'Harbor mug','$38'],[-.530,'Salt bowl','$54'],[-.345,'Marsh pitcher','$86'],[-.190,'Red tumbler','$32'],null,[.190,'Tar vase','$74'],[.345,'Oyster mug','$38'],[.525,'Low tide jar','$68'],[.690,'Pink bottle','$72']];
const shown=new Pot(rack,{cam:SHELF,clay:kept,ext:.15,reach:.15,at:[0,0]}); Object.assign(shown.m,{wet:0,glz:1,dip:0,slip:0,fired:1,ridge:.00042}); shown.spin=.6;
rack.insertAdjacentHTML('beforeend',ITEMS.filter(Boolean).map(i=>`<p class="tag" data-x="${i[0]}"><b>${i[1]}</b>${i[2]}</p>`).join('')+'<p class="tag" data-x="0" id="mine"></p><a class="spot" href="#top" id="spot">This spot is yours. Go make something.</a>');
function tags(){ if(!shown.view) return; const W=rack.clientWidth,H=rack.clientHeight; $$('.tag',rack).forEach(t=>{const p=shown.px([+t.dataset.x*.985,-.155,-.0245]); t.style.left=p[0]/W*100+'%'; t.style.top=p[1]/H*100+'%'; t.style.translate='0 -50%'}); const a=shown.px([-.074,0,0]), b=shown.px([.074,0,.20]); $('#spot').style.cssText=`left:${(a[0]+b[0])/2}px;top:${a[1]-6}px;width:${b[0]-a[0]}px;height:${a[1]-b[1]}px`; }
function stock(){ kept.set(clay.copy()); S.shelf={R:[...kept.R].map(v=>+v.toFixed(5)),H:kept.H,g:S.g}; stockShow(); }
function stockShow(){ const on=!!S.shelf; rack.classList.toggle('has',on); $('#mine').innerHTML=on?'<b>Yours</b>Not for sale':''; $('#realone').hidden=!on; $('#shoptext').textContent=on?`That one in the middle is yours. To make a real one, book a first night. There are three a week, $${K.first[1]} a person.`:'Made by the people who teach here. Stop in, or call and we will wrap one up and hold it.'; if(on){ shown.glaze(G[S.shelf.g]); shown.m.speck=G[S.shelf.g].s; shown.dirty=true; shown.kick(); } }
$('#realone').addEventListener('click',()=>{ S.slot=1; form(); });
$('#toshelf').addEventListener('click',()=>{ const l=$('.ledge'); l.scrollTo({left:(l.scrollWidth-l.clientWidth)/2}); });

/* ---------- classes ---------- */
const K={first:['First night',58,'Two hours, two pounds of clay and eight beginners. You keep one pot, glazed and fired.'],six:['Six weeks',290,'The full course: center, pull, trim, make a handle, mix a glaze. Clay and firing are included.'],open:['Open studio',24,'Bring your own project and stay as long as you like. For anyone who has finished the six weeks.'],kids:['Kids at the table',32,'Hand building for ages six to twelve. Parents can stay or go find coffee.']};
const D=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'], WK=[[0,'six',18.5,2,'2 left'],[1,'first',18,2,'3 left'],[2,'six',10,2,'5 left'],[2,'open',14,3,''],[3,'first',18,2,'1 left'],[4,'open',14,4.5,''],[5,'kids',10,1.75,'4 left'],[5,'first',13,2,'6 left'],[6,'open',12,5,'']];
const tm=h=>`${(Math.floor(h)+11)%12+1}:${h%1?'30':'00'} ${h<12?'am':'pm'}`;
$('#week').innerHTML=D.map((d,i)=>`<div class="day"><h3>${d.slice(0,3)}</h3><div class="slots">${WK.map((w,j)=>w[0]===i?`<button type="button" class="slot k-${w[1]}" data-j="${j}" style="top:${(w[2]-10)/10.5*100}%;height:${w[3]/10.5*100}%"><b>${w[1]==='kids'?'Kids':K[w[1]][0]}</b><i>${tm(w[2])}</i><small>${w[4]}</small></button>`:'').join('')}</div></div>`).join('');
$$('.slot').forEach(b=>b.onclick=()=>{ S.slot=+b.dataset.j; form(); if(innerWidth<941) $('.form').scrollIntoView({behavior:'smooth',block:'nearest'}); });
function form(){ const w=WK[S.slot], k=K[w[1]]; $$('.slot').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.j===S.slot)); $('#c-name').textContent=k[0]; $('#c-what').textContent=k[2]; $('#tot').textContent=`${w[1]==='six'?D[w[0]]+'s':D[w[0]]} at ${tm(w[2])}, $${k[1]*S.n}`; $('#send').textContent=w[1]==='kids'?'Hold my seat':'Hold my wheel'; $('#sent').textContent=''; }
$('#f-n').onchange=e=>{ S.n=+e.target.value; form(); }; $('#f-name').oninput=e=>{S.name=e.target.value}; $('#f-how').oninput=e=>{S.how=e.target.value};
$('#send').onclick=()=>{ $('#sent').textContent='This is a sample, so nothing was sent or held. On a real site this lands in the studio inbox.'; };

let tk=0; addEventListener('scroll',()=>{ if(tk) return; tk=requestAnimationFrame(()=>{tk=0; const q=$('#classes').getBoundingClientRect(); $('#bar').classList.toggle('on',scrollY>innerHeight*.8&&!(q.top<innerHeight*.5&&q.bottom>innerHeight*.3))}); },{passive:true});
new ResizeObserver(()=>{ place(); tags(); if(S.touched||!morph) measure(); }).observe(document.body);
async function start(d){ const old=!!(d&&d.g); if(old) Object.assign(S,d); $('#f-n').value=S.n; $('#f-name').value=S.name; $('#f-how').value=S.how; form(); measure();
  if(S.shape) clay.set({R:S.shape.R,H:S.shape.H}); else if(calm) clay.set('first'); if(S.shelf) kept.set({R:S.shelf.R,H:S.shelf.H}); label();
  try{ if(!await wheel.load('studio')) return; place(); measure(); const io=new IntersectionObserver(async(e,o)=>{ for(const x of e) if(x.isIntersecting){ o.unobserve(x.target); if(x.target===panel){ await pot.load('bench'); choose(S.g,old); if(old&&S.shelf&&d.fired){ S.fired=1; pot.m.fired=1; label(); } } else { await shown.load('shelf'); tags(); stockShow(); } } },{rootMargin:'50% 0px'}); io.observe(panel); io.observe(rack);
    if(!S.shape&&!calm) setTimeout(()=>{ if(!S.touched) to('first',2600,true,()=>{ if(!S.touched) hint.classList.add('on'); }); },700); else if(!S.touched) hint.classList.add('on'); }catch(e){ console.warn(e.message); } }
start();
}
