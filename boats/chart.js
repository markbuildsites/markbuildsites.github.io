/* The harbor chart. Shapes, depths and buoys are NOAA's; the water over the flats and
   the drifting lines follow the tide clock in tide.js. */
(() => {
  const {level}=Tide, calm=matchMedia('(prefers-reduced-motion: reduce)');
  const COL={land:'#f2dfa6',marsh:'#b9d097',d0:'#d2cf9d',d1:'#97cdea',d2:'#bfe1f4',d3:'#dceff9',d4:'#f4fafd',sea:'#f4fafd',ink:'#1c2b33',mag:'#c4186c'};
  const ll=(lon,lat)=>[(81.547-lon)*95750/6,(30.787-lat)*110850/6];
  const NAMES=[['w','Cumberland Sound',81.4903,30.7177,30,0,1],['w','Saint Marys Entrance',81.4300,30.7128,30],['w','Amelia River',81.4680,30.6955,20,-72,0,.5],['w','Bells River',81.4982,30.6846,20],['w','Tiger Basin',81.5080,30.6975,18],['w','Jolly River',81.5165,30.7100,18],['w','Lanceford Creek',81.5030,30.6640,18],['w','Saint Marys River',81.5235,30.7262,20],['w','Beach Creek',81.4672,30.7290,16],['w','Atlantic Ocean',81.4210,30.7350,40],['l','Cumberland Island',81.4585,30.7690,26],['l','Amelia Island',81.4470,30.6560,26],['l','Fernandina Beach',81.4540,30.6672,22],['l','Tiger Island',81.4800,30.6965,17],['l','Fort Clinch',81.4525,30.7022,18],['l','Dungeness',81.4615,30.7467,18]];
  const bitmap=async s=>createImageBitmap(await (await fetch(s)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  const data=im=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);return g.getImageData(0,0,c.width,c.height)};

  class Chart{
    constructor(el){ this.el=el; [this.base,this.wet,this.flow,this.top]=['base','wet','flow','over'].map(k=>{const c=document.createElement('canvas');c.className=k;el.append(c);return c});
      this.v={x:1200,y:1300,s:.4}; this.ft=3; this.cur=0; this.routes={}; this.trip=null; this.where=0; this.P=[]; this.live=false; }
    async load(){
      const [rec,fl,fw]=await Promise.all([fetch('chart.json').then(r=>r.json()),bitmap('img/flats.webp'),bitmap('img/flow.webp')]);
      this.shape={}; this.buoys=[];
      for(const r of rec){ if(r.k==='route') this.routes[r.n]=this.measure(r); else if(r.k==='buoy') this.buoys.push(r); else if(r.k==='soundings') this.deep=r.p;
        else { const q=this.shape[r.k]??=new Path2D(), p=r.p; q.moveTo(p[0],p[1]); for(let i=2;i<p.length;i+=2) q.lineTo(p[i],p[i+1]); q.closePath(); } }
      this.flats=data(fl); this.dir=data(fw); this.gl(this.flats); this.ready=true;
      new ResizeObserver(()=>this.fit()).observe(this.el); this.fit();
      new IntersectionObserver(e=>{this.live=e.some(x=>x.isIntersecting);this.live&&this.spin()},{rootMargin:'80px'}).observe(this.el);
    }
    measure(r){ const p=[]; for(let i=0;i<r.p.length;i+=2) p.push([r.p[i],r.p[i+1]]); for(let k=0;k<2;k++) for(let i=1;i<p.length-1;i++) p[i]=[(p[i-1][0]+2*p[i][0]+p[i+1][0])/4,(p[i-1][1]+2*p[i][1]+p[i+1][1])/4];
      const L=[0]; for(let i=1;i<p.length;i++) L.push(L[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])); return {p,L,km:r.km}; }
    along(R,f){ const d=f*R.L.at(-1); let i=1; while(i<R.L.length-1&&R.L[i]<d) i++; const a=(d-R.L[i-1])/(R.L[i]-R.L[i-1]||1), A=R.p[i-1], B=R.p[i]; return [A[0]+(B[0]-A[0])*a,A[1]+(B[1]-A[1])*a]; }
    fit(){ const r=this.el.getBoundingClientRect(); this.w=r.width; this.h=r.height; this.d=Math.min(devicePixelRatio||1,2); if(!this.w) return;
      for(const c of [this.base,this.wet,this.flow,this.top]){ c.width=Math.round(this.w*(c===this.flow?1:this.d)); c.height=Math.round(this.h*(c===this.flow?1:this.d)); }
      if(this.trip){ this.v=this.frame(this.trip); this.place(this.v); } this.seed(); this.draw(); }
    /* the view that shows a whole route, kept inside the chart's western edge */
    frame(k){ const R=this.routes[k]; let x0=1e9,x1=0,y0=1e9,y1=0; for(const [x,y] of R.p){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
      const n=this.w<700, foot=this.el.querySelector('.slide')?.offsetHeight||0, pad=n?[34,50,44,foot+30]:[90,90,80,foot+44], s=Math.min((this.w-pad[0]-pad[1])/(x1-x0),(this.h-pad[2]-pad[3])/(y1-y0),n?.62:.92);
      let x=(x0+x1)/2+(pad[1]-pad[0])/2/s, y=(y0+y1)/2+(pad[3]-pad[2])/2/s; x=Math.max(x,this.w/2/s); y=Math.min(Math.max(y,this.h/2/s),2771-this.h/2/s+pad[3]*.8/s); return {x,y,s}; }
    show(k,quick){ this.trip=k; if(!this.ready) return; const a={...this.v}, b=this.frame(k), t0=performance.now(); cancelAnimationFrame(this.mv); if(quick||calm.matches){this.v=b;this.place(b);this.seed();this.draw();return} this.place(b,true);
      const f=now=>{ const t=Math.min(1,(now-t0)/1000), e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2; this.v={x:a.x+(b.x-a.x)*e,y:a.y+(b.y-a.y)*e,s:Math.exp(Math.log(a.s)+(Math.log(b.s)-Math.log(a.s))*e)}; this.moving=t<1; this.draw(); if(t<1) this.mv=requestAnimationFrame(f); else {this.seed();} }; this.mv=requestAnimationFrame(f); }
    /* the clock and the small print each take the first corner that hides neither the route nor the dock */
    place(v,fade){ const R=this.routes[this.trip], q=k=>this.el.querySelector(k), sl=q('.slide'), n=this.w<700, m=n?12:18; this.low=this.h-(sl?sl.offsetHeight:0); this.keep=[]; if(!R) return;
      const pts=R.p.map(([x,y])=>[(x-v.x)*v.s+this.w/2,(y-v.y)*v.s+this.h/2]), D=this.dockBox(...pts[0]), hit=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1], X=(2300-v.x)*v.s+this.w/2; if(this.w-X>98&&this.low<620) this.keep.push([X,0,this.w,this.low]);   /* on a short screen the printed title needs the whole margin */
      for(const [e,order,w0,h0] of [[q('.read'),['tl','tr','br','bl'],176,88],[q('.legend'),['br','bl','tr','tl'],0,0]]){ if(!e||!e.offsetWidth) continue; const ew=e.offsetWidth, eh=e.offsetHeight, tries=[]; for(const [w,h] of [[Math.max(w0,ew),Math.max(h0,eh)],[ew,eh]]) for(const o of order) tries.push([o,w,h]);   /* roomy first, then snug */
        for(const [o,w,h] of tries){ const x=o[1]==='l'?m:this.w-m-w, y=o[0]==='t'?(n?26:34):this.low-m-h, b=[x-8,y-8,x+w+8,y+h+8]; if(hit(b,D)||this.keep.some(c=>hit(b,c))||pts.some(t=>hit(b,[t[0]-5,t[1]-5,t[0]+5,t[1]+5]))) continue;
          this.keep.push(b); if(e.dataset.at===o&&e.dataset.low===String(this.low)) break; const go=()=>{ e.style.left=o[1]==='l'?m+'px':'auto'; e.style.right=o[1]==='r'?m+'px':'auto'; e.style.top=o[0]==='t'?y+'px':'auto'; e.style.bottom=o[0]==='b'?this.h-this.low+m+'px':'auto'; e.style.opacity=1; };
          const first=!e.dataset.at; e.dataset.at=o; e.dataset.low=this.low; clearTimeout(e.hop); if(fade&&!first){ e.style.opacity=0; e.hop=setTimeout(go,380); } else go(); break; } } }
    dockBox(x,y){ return x+27+66<Math.min(this.w,this.px(2300,0)[0])-6?[x-30,y-32,x+93,y+22]:[x-93,y-32,x+30,y+22]; }
    tide(ms){ this.ft=level(ms); this.cur=-(level(ms+9e5)-level(ms-9e5))/.5/1.75; this.water(); }
    px(x,y){ return [(x-this.v.x)*this.v.s+this.w/2,(y-this.v.y)*this.v.s+this.h/2]; }
    draw(){ if(!this.ready||!this.w) return; const {x,y,s}=this.v, d=this.d, g=this.base.getContext('2d'); g.setTransform(1,0,0,1,0,0); g.fillStyle=COL.sea; g.fillRect(0,0,this.base.width,this.base.height);
      g.setTransform(s*d,0,0,s*d,(this.w/2-x*s)*d,(this.h/2-y*s)*d);
      g.fillStyle=COL.land; g.fillRect(-900,1200,1300,1700);
      for(const k of ['land','marsh','d0','d1','d2','d3','d4']){ g.fillStyle=COL[k]; g.fill(this.shape[k]); if(k==='land'||k==='marsh'){ g.strokeStyle='rgba(28,43,51,.42)'; g.lineWidth=.75/s; g.stroke(this.shape[k]); } else if(k!=='d0'){ g.strokeStyle='rgba(38,110,160,.30)'; g.lineWidth=.6/s; g.stroke(this.shape[k]); } }
      this.edge(g); this.water(); this.over(); }
    /* the printed border on the ocean side of the sheet */
    edge(g){ const X=this.px(2300,0)[0], d=this.d; if(X>this.w) return; g.setTransform(d,0,0,d,0,0); g.fillStyle='#fff'; g.fillRect(X,0,this.w-X,this.h); g.fillStyle=COL.ink; g.fillRect(X-.75,0,1.5,this.h); g.fillRect(X+11,0,3,this.h); g.fillRect(X+5.25,0,1,this.h); const t=110850/6/600; for(let i=0;i<470;i++){ const a=this.px(0,i*t)[1], b=this.px(0,(i+1)*t)[1]; if(b<0||a>this.h) continue; if(i%2) g.fillRect(X,a,5.5,b-a); if(Math.floor(i/10)%2) g.fillRect(X+5.5,a,6,b-a); }
      const room=this.w-X-14; if(room>84){ g.save(); const low=this.low||this.h; g.translate(X+14+Math.min(room/2,110),low/2); g.rotate(Math.PI/2); g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='#1d5c86'; g.font=`italic 500 ${Math.min(27,(low-40)/18.5)}px "Source Serif 4"`; g.fillText('Cumberland Sound to Fernandina Harbor',0,-13); g.fillStyle='rgba(28,58,82,.8)'; g.font='500 15px Overpass'; g.fillText('Depths in feet at low water',0,18); g.restore(); } }
    over(){ const g=this.top.getContext('2d'), {s}=this.v, d=this.d; g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,this.w,this.h); const see=(X,Y,m=20)=>X>-m&&Y>-m&&X<this.w+m&&Y<this.h+m;
      this.grid(g); this.rose(g);
      const route=this.routes[this.trip], taken=[...(this.keep||[])], edge=Math.min(this.w,this.px(2300,0)[0]), low=this.low||this.h; if(route) taken.push(this.dockBox(...this.px(...route.p[0]))); { const q=215*s*.72, [X,Y]=this.px(2010,640); if(q>32) taken.push([X-q,Y-q,X+q,Y+q]); }
      /* a name may slide a little to stay whole; if it still does not fit, it is left off */
      const put=(X,Y,w,h,give)=>{ const x=Math.min(Math.max(X,w/2+8),edge-w/2-8), y=Math.min(Math.max(Y,h/2+8),low-h/2-8), b=[x-w/2,y-h/2,x+w/2,y+h/2]; if(Math.abs(x-X)>give||Math.abs(y-Y)>give||taken.some(c=>b[0]<c[2]&&b[2]>c[0]&&b[1]<c[3]&&b[3]>c[1])) return; taken.push(b); return [x,y]; };
      /* soundings: as many as fit without touching */
      if(!this.moving){ const cell=this.w<700?40:46, seen=new Set(); g.font=`400 ${s>.6?12:11}px Overpass`; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='rgba(28,58,82,.72)'; for(let i=0;i<this.deep.length;i+=3){ const [X,Y]=this.px(this.deep[i],this.deep[i+1]); if(!see(X,Y,0)) continue; const a=Math.floor(X/cell),b=Math.floor(Y/cell*1.5); let hit=false; for(let q=-1;q<2;q++)for(let w=-1;w<2;w++) if(seen.has((a+q)*1e3+b+w)) hit=true; if(hit) continue; seen.add(a*1e3+b); g.fillText(this.deep[i+2],X,Y); } }
      for(const b of this.buoys){ const [X,Y]=this.px(...b.p); if(!see(X,Y)) continue; g.save(); g.translate(X,Y); g.fillStyle='rgba(196,24,108,.55)'; g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(9,1,12,11); g.quadraticCurveTo(2,8,0,0); g.fill(); g.fillStyle=b.c==='red'?'#d42a3c':b.c==='green'?'#13834d':'#f1c232'; g.strokeStyle=COL.ink; g.lineWidth=.8; g.beginPath(); g.moveTo(0,0); g.lineTo(3,-5); g.lineTo(0,-10); g.lineTo(-3,-5); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(0,1.5,1.7,0,7); g.fillStyle='#fff'; g.fill(); g.stroke(); g.restore(); }
      for(let [k,t,lon,lat,z,rot,two,min] of NAMES){ if(min&&s<min) continue; if(t==='Fernandina Beach'&&s<.5) lon-=.0085; const [X,Y]=this.px(...ll(lon,lat)), size=Math.min(z,Math.max(k==='w'?13.5:12.5,z*(.42+s*.62)))*(this.w<700?.86:1); if(!see(X,Y,80)||(s<.33&&z<18)) continue; g.font=k==='w'?`italic 500 ${size}px "Source Serif 4"`:`700 ${size*.86}px Overpass`; const L=two||(t.length>14&&k==='l')?t.split(' '):[t], tw=Math.max(...L.map(q=>g.measureText(q).width)), th=L.length*size*1.05, ra=Math.abs((rot||0)*Math.PI/180), spot=put(X,Y,tw*Math.cos(ra)+th*Math.sin(ra),tw*Math.sin(ra)+th*Math.cos(ra),k==='w'?72:26); if(!spot) continue; g.save(); g.translate(...spot); if(rot) g.rotate(rot*Math.PI/180); g.textAlign='center'; g.textBaseline='middle'; g.lineJoin='round'; g.lineWidth=4; g.strokeStyle=k==='w'?'rgba(238,247,252,.85)':'rgba(246,232,188,.8)'; L.forEach((q,i)=>{const o=(i-(L.length-1)/2)*size*1.02; g.strokeText(q,0,o); g.fillStyle=k==='w'?'#1d5c86':COL.ink; g.fillText(q,0,o)}); g.restore(); }
      this.path(g); }
    grid(g){ const {s}=this.v; g.strokeStyle='rgba(28,43,51,.16)'; g.lineWidth=1; g.fillStyle='rgba(28,43,51,.6)'; g.font='600 11px Overpass'; g.textBaseline='top'; const m2=s>.55?1:2;
      for(let m=40;m<=48;m+=m2){ const Y=this.px(0,(30.787-(30+m/60))*110850/6)[1]; if(Y<0||Y>this.h) continue; const E=Math.min(this.w,this.px(2300,0)[0]); g.beginPath(); g.moveTo(0,Y); g.lineTo(E,Y); g.stroke(); g.textAlign='right'; g.fillText(`30°${m}′N`,E-8,Y+4); }
      for(let m=22;m<=33;m+=m2){ const X=this.px((81.547-(81+m/60))*95750/6,0)[0]; if(X<0||X>Math.min(this.w,this.px(2300,0)[0])-70) continue; g.beginPath(); g.moveTo(X,0); g.lineTo(X,this.h); g.stroke(); g.textAlign='left'; g.fillText(`81°${m}′W`,X+5,8); } }
    rose(g){ const R=215*this.v.s, [X,Y]=this.px(2010,640); if(X-R>this.w||Y+R<0||R<44) return; g.save(); g.translate(X,Y); g.strokeStyle=COL.mag; g.fillStyle=COL.mag; g.globalAlpha=.8; g.lineWidth=1; for(let a=0;a<360;a+=R>90?2:5){ const q=a*Math.PI/180, i=a%30===0?R*.86:a%10===0?R*.91:R*.95; g.beginPath(); g.moveTo(Math.sin(q)*i,-Math.cos(q)*i); g.lineTo(Math.sin(q)*R,-Math.cos(q)*R); g.stroke(); }
      g.beginPath(); g.arc(0,0,R,0,7); g.stroke(); g.beginPath(); g.arc(0,0,R*.62,0,7); g.stroke(); g.font=`600 ${Math.max(10,R*.075)}px Overpass`; g.textAlign='center'; g.textBaseline='middle'; if(R>70) for(let a=0;a<360;a+=30){ const q=a*Math.PI/180; g.fillText(a,Math.sin(q)*R*.77,-Math.cos(q)*R*.77); }
      for(let k=0;k<4;k++){ g.rotate(Math.PI/2); g.beginPath(); g.moveTo(0,-R*.58); g.lineTo(R*.065,-R*.065); g.lineTo(0,0); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0,-R*.58); g.lineTo(-R*.065,-R*.065); g.lineTo(0,0); g.closePath(); g.stroke(); } g.restore(); }
    path(g){ const R=this.routes[this.trip]; if(!R) return; const draw=(a,b)=>{ g.beginPath(); let first=true; for(let i=0;i<R.p.length;i++){ const f=R.L[i]/R.L.at(-1); if(f<a-1e-6||f>b+1e-6) continue; const q=this.px(...R.p[i]); first?g.moveTo(...q):g.lineTo(...q); first=false; } };
      g.lineCap=g.lineJoin='round'; draw(0,1); g.strokeStyle='rgba(255,255,255,.92)'; g.lineWidth=8; g.stroke(); g.strokeStyle=COL.mag; g.lineWidth=3.4; g.setLineDash([1,8]); g.stroke(); g.setLineDash([]);
      const f=Math.abs(this.where); if(f>0){ draw(0,f); const e=this.px(...this.along(R,f)); g.lineTo(...e); g.lineWidth=3.6; g.stroke(); }
      const [ax,ay]=this.px(...R.p[0]); g.fillStyle=COL.mag; g.strokeStyle='#fff'; g.lineWidth=3; g.beginPath(); g.arc(ax,ay,8,0,7); g.fill(); g.stroke(); const rt=this.dockBox(ax,ay)[2]>ax+60, tx=ax+(rt?27:-27); g.font='700 14px Overpass'; g.textAlign=rt?'left':'right'; g.textBaseline='middle'; g.lineWidth=4; g.strokeStyle='rgba(255,255,255,.9)'; g.strokeText('Our dock',tx,ay+5); g.fillStyle=COL.mag; g.fillText('Our dock',tx,ay+5);
      /* the boat, seen from above */
      const p=this.along(R,f), q=this.along(R,Math.min(1,f+.012)), o=this.along(R,Math.max(0,f-.012)); let a=Math.atan2(q[1]-o[1],q[0]-o[0]); if(this.where<0) a+=Math.PI; const [bx,by]=this.px(...p); this.boatAt=[bx,by]; g.save(); g.translate(bx,by); g.rotate(a); const z=this.w<700?.8:1; g.scale(z,z);
      if(this.sprite){ g.shadowColor='rgba(20,40,60,.45)'; g.shadowBlur=8; g.shadowOffsetY=3; g.drawImage(this.sprite,-34,-34*this.sprite.height/this.sprite.width,68,68*this.sprite.height/this.sprite.width); }
      else { g.beginPath(); g.moveTo(24,0); g.quadraticCurveTo(12,-10,-6,-10); g.lineTo(-22,-8); g.lineTo(-22,8); g.lineTo(-6,10); g.quadraticCurveTo(12,10,24,0); g.closePath(); g.fillStyle='#fff'; g.fill(); g.strokeStyle=COL.mag; g.lineWidth=3; g.stroke(); g.fillStyle=COL.mag; g.fillRect(-16,-6,22,12); } g.restore(); }
    at(f){ this.where=f; if(this.ready) this.over(); }
    /* water creeping over the flats */
    gl(img){ const gl=this.G=this.wet.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:false}); if(!gl) return; this.wet.addEventListener('webglcontextlost',()=>this.again(),{once:true}); const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}, p=gl.createProgram();
      gl.attachShader(p,sh(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 u;uniform vec4 v;void main(){u=v.xy+(a*vec2(.5,-.5)+.5)*v.zw;gl_Position=vec4(a,0.,1.);}'));
      gl.attachShader(p,sh(gl.FRAGMENT_SHADER,`precision highp float;varying vec2 u;uniform sampler2D t;uniform float f;
        void main(){ if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) discard; vec4 c=texture2D(t,u); float m=smoothstep(.35,.65,c.g), e=c.r/max(c.g,.2);
          float w=smoothstep(-.018,.018,f-e)*m; float edge=smoothstep(.05,.0,abs(f-e))*m; vec3 k=mix(vec3(.592,.804,.918),vec3(.75,.88,.955),smoothstep(0.,.5,f-e)*0.);
          k=mix(k,vec3(1.),edge*.75); float al=max(w,edge*.55); gl_FragColor=vec4(k*al,al); }`)); gl.linkProgram(p); gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); const l=gl.getAttribLocation(p,'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img); for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v);
      this.U={v:gl.getUniformLocation(p,'v'),f:gl.getUniformLocation(p,'f')}; }
    /* a phone can take the graphics chip away when you switch apps: start again on a fresh canvas once the page is back */
    async again(n=1){ this.G=null; const c=this.wet.cloneNode(); this.wet.replaceWith(c); this.wet=c; if(document.hidden) await new Promise(r=>document.addEventListener('visibilitychange',r,{once:true}));
      await new Promise(r=>setTimeout(r,n*250)); try{ this.gl(this.flats); if(this.G) return this.fit(); }catch(e){ console.warn(e.message); } if(n<8) this.again(n+1); }
    water(){ const gl=this.G; if(!gl||!this.w) return; const {x,y,s}=this.v, W=2300,H=2772; gl.viewport(0,0,this.wet.width,this.wet.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform4f(this.U.v,(x-this.w/2/s)/W,(y-this.h/2/s)/H,this.w/s/W,this.h/s/H); gl.uniform1f(this.U.f,Math.max(-.1,this.ft/6.3)); gl.drawArrays(gl.TRIANGLES,0,3); }
    /* the current: drifting lines, seaward on the ebb and landward on the flood */
    dry(x,y){ const f=this.flats, i=((y/2|0)*f.width+(x/2|0))*4; return f.data[i+1]>128&&f.data[i]/255*6.3>this.ft; }
    seed(){ const n=calm.matches?0:Math.round(Math.min(1150,this.w*this.h/780)); this.P=Array.from({length:n},()=>this.born({})); const g=this.flow.getContext('2d'); g.clearRect(0,0,this.w,this.h); }
    born(p){ const {x,y,s}=this.v; for(let k=0;k<14;k++){ p.x=x+(Math.random()-.5)*this.w/s; p.y=y+(Math.random()-.5)*this.h/s; if(this.vel(p)) break; } p.a=Math.random()*90+20; return p; }
    vel(p){ const f=this.dir; if(!f||p.x<0||p.y<0||p.x>=2298||p.y>=2771) return null; const i=((p.y/4|0)*f.width+(p.x/4|0))*4, d=f.data; if(d[i+2]<150||this.dry(p.x,p.y)) return null; return [(d[i]-127.5)/127.5,(d[i+1]-127.5)/127.5]; }
    spin(){ if(this.going||calm.matches) return; this.going=true; const g=this.flow.getContext('2d'); const f=()=>{ if(!this.live){this.going=false;return} requestAnimationFrame(f); if(this.moving) { g.clearRect(0,0,this.w,this.h); return; }
        g.globalCompositeOperation='destination-out'; g.fillStyle='rgba(0,0,0,.055)'; g.fillRect(0,0,this.w,this.h); g.globalCompositeOperation='source-over'; g.strokeStyle='rgba(22,92,142,.62)'; g.lineWidth=1.15; g.beginPath(); const s=this.v.s, k=this.cur*1.9;
        for(const p of this.P){ const v=this.vel(p); if(!v||(p.a-=1)<0){ this.born(p); continue; } const [X,Y]=this.px(p.x,p.y); p.x+=v[0]*k/s; p.y+=v[1]*k/s; const [A,B]=this.px(p.x,p.y); if(Math.abs(A-X)+Math.abs(B-Y)>.08){ g.moveTo(X,Y); g.lineTo(A,B); } } g.stroke(); }; f(); }
  }
  window.Chart=Chart;
})();
