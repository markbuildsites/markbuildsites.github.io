/* Paintable pictures.
   Every picture is a render lit with neutral paint. Its mask says which pixels are
   walls (red), trim (green) and door or shutters (blue), so any color can be put on
   in linear light and still keep the sun, shade and gloss of the picture. */
(() => {
  const VS = `#version 300 es
  in vec2 p; out vec2 uv; uniform vec4 crop;
  void main(){ uv = crop.xy + (p*.5+.5)*crop.zw; uv.y = 1.-uv.y; gl_Position = vec4(p,0.,1.); }`;

  const COMMON = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o;
  uniform vec3 col0[3]; uniform vec3 col1[3]; uniform vec3 go; uniform vec3 on; uniform vec3 hov;
  float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
  float ns(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
  float h2(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
  float n2(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f);
    return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  vec3 dec(vec3 c){ return 1.6*mix(c/12.92, pow((c+.055)/1.055, vec3(2.4)), step(.04045,c)); }
  vec3 enc(vec3 x){ vec3 s = mix(x, .62+.38*(1.-exp(-(x-.62)/.38)), step(.62,x));
    return mix(s*12.92, 1.055*pow(max(s,vec3(1e-6)), vec3(1./2.4))-.055, step(.0031308,s)); }
  /* a wide brush pulled left to right: ragged leading edge, streaky bristles */
  float brush(float t, float seed){
    float r = .11*h1(floor(uv.y*9.+seed)) + .05*ns(uv.y*46.+seed*3.) + .035*n2(vec2(uv.x*22.,uv.y*260.+seed));
    return smoothstep(-.006,.02, t*1.24-r-uv.x);
  }
  vec3 tint(int i){ return mix(col0[i], col1[i], brush(i==0?go.x:(i==1?go.y:go.z), float(i)*7.3)); }
  /* where two painted parts meet, the mask is a blend: share the pixel out so no bare edge shows between them */
  vec3 coat(vec3 light, vec3 m, vec3 live){
    float s = m.r+m.g+m.b; m *= smoothstep(0.,.5,s)/max(s,1e-4); s = m.r+m.g+m.b;
    vec3 f = vec3(1.-s);
    for(int i=0;i<3;i++) f += m[i]*mix(vec3(.60), tint(i), live[i])/.8*(1.+.22*hov[i]);
    return light*f + light*s*.012;
  }`;

  const LIGHTS = COMMON + `
  uniform sampler2D a, b, m; uniform float k;
  void main(){ vec3 L = mix(dec(texture(a,uv).rgb), dec(texture(b,uv).rgb), k);
    o = vec4(enc(coat(L, texture(m,uv).rgb, on)),1.); }`;

  const STAGES = COMMON + `
  uniform sampler2D a, b, ma, mb; uniform float k; uniform vec2 use;
  /* boards are finished one at a time, from the top down */
  void main(){
    float row = floor((uv.y + .012*(uv.x-.5))*13.5);
    float t = clamp(k*(1.+13.5*.075) - row*.075, 0., 1.);
    float r = .07*ns(uv.y*60.) + .05*n2(vec2(uv.x*18.,uv.y*330.)) + .03*h1(row);
    float w = smoothstep(-.008,.022, t*1.17-r-uv.x);
    vec3 A = coat(dec(texture(a,uv).rgb), texture(ma,uv).rgb*use.x, vec3(1.));
    vec3 B = coat(dec(texture(b,uv).rgb), texture(mb,uv).rgb*use.y, vec3(1.));
    float wet = smoothstep(0.,.03,t*1.17-r-uv.x)*(1.-smoothstep(.03,.12,t*1.17-r-uv.x))*step(.001,k)*step(k,.999);
    o = vec4(enc(mix(A,B,w)*(1.-.10*wet)),1.); }`;

  /* the bedroom: strokes are kept flat on the wall itself, so they follow its perspective */
  const ROLL = COMMON + `
  uniform sampler2D a, m, sf, cov; uniform float asp; uniform vec4 cam;
  void main(){
    vec3 L = dec(texture(a,uv).rgb), M = texture(m,uv).rgb; float S = texture(sf,uv).r;
    float X = (uv.x-.5)*1.3846154, Y = ((.5-uv.y)*asp-.035)*1.3846154, q = cam.w/(cos(cam.z)-X*sin(cam.z));
    vec2 w = vec2((cam.x + q*(sin(cam.z)+X*cos(cam.z)))/4.5, 1.-(cam.y + q*Y - .95)/2.05);
    vec4 c = texture(cov,w); float k = smoothstep(.22,.70,c.r)*S;
    vec3 plain = coat(L,M,on), rolled = L*tint(0)/mix(vec3(.7305,.7157,.6654),vec3(.8),M.r);
    rolled = rolled*(1.-.13*c.g) + L*(.012+.030*c.g);
    o = vec4(enc(mix(plain,rolled,k)),1.); }`;

  const lin = h => [1,3,5].map(i=>parseInt(h.substr(i,2),16)/255).map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = t => t<.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;

  async function bitmap(src){
    let blob;
    for(let n=1;!blob;n++) try{ const r = await fetch(src); if(!r.ok) throw new Error(src); blob = await r.blob(); }
      catch(e){ if(n>3) throw e; await new Promise(ok=>setTimeout(ok,700*n)); }
    try { return await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'}); }
    catch(e){ const i=new Image(); i.src=URL.createObjectURL(blob); await i.decode(); return i; }
  }

  const MODES = { lights:[LIGHTS,['a','b','m']], stages:[STAGES,['a','b','ma','mb']], roll:[ROLL,['a','m','sf','cov']] };

  /* what both painters share: how the picture is cropped, and the clock */
  class Picture {
    constructor(canvas, o){ this.cv=canvas; this.o=o; this.tex={}; this.size=[1,1]; this.focus=o.focus||[.5,.5]; this.zoom=o.zoom||1;
      this.c1=o.colors.map(lin); this.on=[1,1,1]; this.hov=[0,0,0]; this.k=0; this.use={}; this.run={}; this.raf=0; }
    span(){ const c=this.cv, r=Math.min(devicePixelRatio||1, c.clientWidth>1500?1.5:2); return [Math.round(c.clientWidth*r),Math.round(c.clientHeight*r)]; }
    crop(){ const a=this.cv.width/this.cv.height, b=this.size[0]/this.size[1]; let w=1,h=1; if(a>b) h=b/a; else w=a/b; w/=this.zoom; h/=this.zoom;
      return [(1-w)*this.focus[0],(1-h)*(1-this.focus[1]),w,h]; }
    /* picture coordinates (0..1, from the top left) under a point in the page */
    at(x,y){ const r=this.cv.getBoundingClientRect(), c=this.crop(); return [c[0]+(x-r.left)/r.width*c[2], 1-(c[1]+(1-(y-r.top)/r.height)*c[3])]; }
    /* and back: where a picture point sits inside the canvas, 0..1 */
    to(u,v){ const c=this.crop(); return [(u-c[0])/c[2], 1-((1-v)-c[1])/c[3]]; }
    tween(key,ms,step,done){ if(calm.matches) ms=1; this.run[key]={t0:performance.now(),ms,step,done}; this.wake(); }
    wake(){ if(this.raf) return; const loop=now=>{ this.raf=0;
        for(const k in this.run){ const r=this.run[k], t=Math.min(1,Math.max(0,(now-r.t0)/r.ms)); r.step(t); if(t>=1){ delete this.run[k]; r.done?.(); } }
        this.draw(); if(Object.keys(this.run).length) this.wake(); };
      this.raf=requestAnimationFrame(loop); }
  }

  /* ---- painted by the graphics chip ---- */
  class Paintable extends Picture {
    constructor(canvas, o){
      super(canvas,o);
      const gl=this.gl=canvas.getContext('webgl2',{antialias:false,alpha:false});
      if(!gl) throw new Error('no webgl2');
      const [fs,names]=MODES[o.mode||'lights']; this.names=names;
      const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);
        if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x;};
      const pr=gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs)); gl.linkProgram(pr);
      if(!gl.getProgramParameter(pr,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      const l=gl.getAttribLocation(pr,'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
      const loc={}; this.u=n=>loc[n]??=gl.getUniformLocation(pr,n);
      this.c0=o.colors.map(lin); this.go=[1,1,1]; this.blank=this.make(null);
      canvas.addEventListener('webglcontextlost',()=>{canvas.classList.remove('up'); this.lost=true;});
      new ResizeObserver(()=>this.fit()).observe(canvas);
    }
    make(img){ const gl=this.gl,t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t);
      if(img){ gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); }
      else { gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); }
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      return t; }
    /* a small canvas that changes while you paint */
    feed(name,cv){ const gl=this.gl; if(!this.tex[name]) this.tex[name]=this.make(null);
      gl.bindTexture(gl.TEXTURE_2D,this.tex[name]); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv); this.use[name]=this.tex[name]; }
    load(name,src,sized){ return this['~'+name]??=(async()=>{ const im=await bitmap(src); if(sized) this.size=[im.width,im.height];
      this.tex[name]=this.make(im); im.close?.(); return this.tex[name]; })(); }
    fit(){ const c=this.cv, [w,h]=this.span(); if(!w||!h) return; if(c.width!==w||c.height!==h){c.width=w;c.height=h;} this.draw(); }
    color(i,hex,ms=950,wait=0){ this.c0[i]=this.go[i]>.5?this.c1[i]:this.c0[i]; this.c1[i]=lin(hex); this.go[i]=0; const full=ms+wait;
      this.tween('c'+i,full,t=>{this.go[i]=ease(Math.max(0,(t*full-wait)/ms))}); }
    colors(list,ms,wait){ list.forEach((h,i)=>{ if(lin(h).join()!==this.c1[i].join()) this.color(i,h,ms,wait); }); }
    ease3(key,list,ms){ const from=[...this[key]]; this.tween(key,ms,t=>{ this[key]=from.map((f,i)=>f+(list[i]-f)*ease(t)); }); }
    cross(tex,ms=900){ this.use.b=tex; this.tween('k',ms,t=>{this.k=ease(t)},()=>{this.use.a=tex;this.k=0;}); }
    draw(){ const gl=this.gl; if(!this.use.a||this.lost) return;
      gl.viewport(0,0,this.cv.width,this.cv.height); gl.uniform4fv(this.u('crop'),this.crop());
      this.names.forEach((n,i)=>{ gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,this.use[n]||(n==='b'?this.use.a:this.blank)); gl.uniform1i(this.u(n),i); });
      gl.activeTexture(gl.TEXTURE0+7);
      gl.uniform3fv(this.u('col0'),this.c0.flat()); gl.uniform3fv(this.u('col1'),this.c1.flat());
      gl.uniform3fv(this.u('go'),this.go); gl.uniform3fv(this.u('on'),this.on); gl.uniform3fv(this.u('hov'),this.hov); gl.uniform1f(this.u('k'),this.k);
      if(this.o.mode==='stages') gl.uniform2f(this.u('use'),this.use.ma?1:0,this.use.mb?1:0);
      if(this.o.mode==='roll'){ gl.uniform1f(this.u('asp'),this.size[1]/this.size[0]); gl.uniform4fv(this.u('cam'),this.o.cam); }
      gl.drawArrays(gl.TRIANGLES,0,3); this.cv.classList.add('up'); }
  }

  /* ---- painted in a plain canvas ----
     Phones use this one. An iPhone can take the graphics chip away from a page when you switch apps, and the pictures then
     stop changing for good. Here the light and the mask are kept as ordinary pixels in memory. Each new look is worked out
     once, with the same sums as above, and then brushed or faded in. */
  const DEC = Float32Array.from({length:256},(_,i)=>{ const c=i/255; return 1.6*(c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4)); });
  const FINE = 4000, ENC = Uint8ClampedArray.from({length:FINE*2.6},(_,i)=>{ let x=(i+.5)/FINE; if(x>.62) x=.62+.38*(1-Math.exp(-(x-.62)/.38));
    return 255*(x<=.0031308?x*12.92:1.055*Math.pow(x,1/2.4)-.055); });
  const BARE = DEC.map(x=>ENC[x*FINE|0]);
  const h1 = n => { const x=Math.sin(n*127.1)*43758.5453; return x-Math.floor(x); };
  const ns = x => { const i=Math.floor(x); let f=x-i; f=f*f*(3-2*f); return h1(i)*(1-f)+h1(i+1)*f; };
  const sheet = (w=1,h=1,o) => { const c=document.createElement('canvas'); c.width=w; c.height=h; c.g=c.getContext('2d',o); return c; };
  const table = sheet(1,1,{willReadFrequently:true}), flats = [];
  /* a picture, asked for again if a weak signal drops it */
  const photo = async src => { for(let n=1;;n++) try{ const im=new Image(); await new Promise((ok,no)=>{ im.onload=ok; im.onerror=()=>no(new Error(src)); im.src=src; }); await im.decode?.().catch(()=>{}); return im; }
    catch(e){ if(n>4) throw e; await new Promise(r=>setTimeout(r,n*900)); } };

  class Flat extends Picture {
    constructor(canvas, o){
      super(canvas,o); this.flat=true; this.mode=o.mode||'lights'; this.g=canvas.getContext('2d');
      this.src={}; this.px={}; this.looks={}; this.old=sheet(); this.t=1; this.sized=0; this.paint=0; this.W=this.H=0;
      if(this.mode==='roll'){ this.strokes=sheet(864,394); this.film=sheet(); this.mask=sheet(); this.wet=[0,864]; }
      flats.push(this); new ResizeObserver(()=>this.fit()).observe(canvas);
    }
    load(name,src,sized){ return this['~'+name]??=(async()=>{ const im=await photo(src); if(sized) this.size=[im.naturalWidth,im.naturalHeight];
      this.src[name]=im; return this.tex[name]=name; })(); }
    fit(){ const c=this.cv, [w,h]=this.span(); if(!w||!h) return;
      if(w!==this.W||h!==this.H){ this.W=c.width=w; this.H=c.height=h; this.px={}; this.redo(); } else this.draw(); }
    /* the page was away, or changed size: work everything out again from the pixels in memory */
    redo(){ this.sized++; delete this.run.turn; this.t=1; this.last=''; this.wet=[0,864]; this.draw(); }
    /* a picture's pixels, cropped to the canvas */
    pixels(name){ return this.px[name]??=(()=>{ const {W,H}=this, i=this.src[name], w=i.naturalWidth, h=i.naturalHeight, c=this.crop(); table.width=W; table.height=H;
      table.g.imageSmoothingQuality='high'; table.g.drawImage(i,c[0]*w,(1-c[1]-c[3])*h,c[2]*w,c[3]*h,0,0,W,H); return table.g.getImageData(0,0,W,H).data; })(); }
    /* one finished picture in today's colors, made again only when something changed */
    look(key,light,mask,rolled){
      const {W,H}=this, now=[this.sized,light,mask?this.paint:''].join(), l=this.looks[key]??=sheet(); if(l.made===now) return l;
      if(l.width!==W||l.height!==H){ l.width=W; l.height=H; }
      const im=l.g.createImageData(W,H), d=im.data, L=this.pixels(light), n=d.length;
      if(!mask){ for(let i=0;i<n;i+=4){ d[i]=BARE[L[i]]; d[i+1]=BARE[L[i+1]]; d[i+2]=BARE[L[i+2]]; d[i+3]=255; } delete this.px[light]; }
      else if(rolled){ const M=this.pixels(mask), S=this.pixels(rolled), [r,g,b]=this.c1[0];   /* the wall with a full coat on; what stands in front of it stays clear */
        for(let i=0;i<n;i+=4){ if(!S[i]) continue; const m=M[i]/255;
          d[i]=ENC[DEC[L[i]]*(r/(.7305+.0695*m)+.012)*FINE|0]; d[i+1]=ENC[DEC[L[i+1]]*(g/(.7157+.0843*m)+.012)*FINE|0]; d[i+2]=ENC[DEC[L[i+2]]*(b/(.6654+.1346*m)+.012)*FINE|0]; d[i+3]=S[i]; } }
      else { const M=this.pixels(mask), [[a0,a1,a2],[b0,b1,b2],[c0,c1,c2]]=this.c1.map((c,i)=>c.map(x=>(.6+(x-.6)*this.on[i])/.8*(1+.22*this.hov[i])));
        for(let i=0;i<n;i+=4){ const x=M[i], y=M[i+1], z=M[i+2], s=x+y+z; d[i+3]=255;
          if(s<3){ d[i]=BARE[L[i]]; d[i+1]=BARE[L[i+1]]; d[i+2]=BARE[L[i+2]]; continue; }
          let k=1; if(s<127.5){ k=s/127.5; k=k*k*(3-2*k); } const w=k/s, p=x*w, q=y*w, r=z*w, o=1-k+.012*k;
          d[i]=ENC[DEC[L[i]]*(o+p*a0+q*b0+r*c0)*FINE|0]; d[i+1]=ENC[DEC[L[i+1]]*(o+p*a1+q*b1+r*c1)*FINE|0]; d[i+2]=ENC[DEC[L[i+2]]*(o+p*a2+q*b2+r*c2)*FINE|0]; } }
      l.g.putImageData(im,0,0); l.made=now; return l; }
    /* keep what is on screen now, make the change, then bring the new look in over it */
    turn(how,ms,wait,change){ const {W,H,old}=this, seen=this.cv.classList.contains('up')&&W;
      if(seen&&ms>1){ if(old.width!==W||old.height!==H){ old.width=W; old.height=H; } old.g.drawImage(this.cv,0,0); }
      change(); this.paint++; this.how=how; this.seed=Math.random()*90; const all=ms+wait;
      if(!seen||ms<=1){ delete this.run.turn; this.t=1; this.wake(); return; }
      this.t=0; this.tween('turn',all,t=>{ this.t=t>=1?1:ease(Math.max(0,(t*all-wait)/ms)); }); }
    colors(list,ms=950,wait=0){ const next=list.map(lin); if(next.join()===this.c1.join()) return;
      if(this.mode==='stages'){ this.c1=next; this.paint++; this.wake(); } else this.turn('brush',ms,wait,()=>{ this.c1=next; }); }
    ease3(key,list,ms){ this.turn('fade',ms,0,()=>{ this[key]=[...list]; }); }
    cross(tex,ms=900){ this.turn('fade',ms,0,()=>{ this.use.a=tex; }); }
    feed(){}
    stroke(im,x,y){ const g=this.strokes.g; g.globalAlpha=.75; g.drawImage(im,x,y); this.wet=[Math.min(this.wet[0],x),Math.max(this.wet[1],x+im.width)]; }
    clear(){ this.strokes.g.clearRect(0,0,864,394); this.wet=[0,864]; }
    /* strokes are kept flat on the wall, and set into the picture one upright strip at a time so they follow its perspective */
    lay(){ const {W,H,mask,wet:[lo,hi]}=this; if(mask.width!==W||mask.height!==H){ mask.width=W; mask.height=H; } if(lo>hi) return;
      const [cx,cy,yaw,f]=this.o.cam, sn=Math.sin(yaw), cs=Math.cos(yaw), asp=this.size[1]/this.size[0], c=this.crop(), g=mask.g;
      const far=x=>{ const X=(c[0]+x/W*c[2]-.5)*1.3846154; return [f/(cs-X*sn),X]; }, across=x=>{ const [q,X]=far(x); return Math.min(864,Math.max(0,(cx+q*(sn+X*cs))*192)); };
      const down=(z,q)=>(1-(.5+((z-cy)/q/1.3846154+.035)/asp-c[1])/c[3])*H;
      for(let x=0;x<W;x+=2){ const a=across(x), b=across(x+2); if(b-a<.01||b<lo||a>hi) continue; const [q]=far(x+1), y=down(3,q), h=down(.95,q)-y;
        g.clearRect(x,0,2,H); g.drawImage(this.strokes,a,0,b-a,394,x,y,2,h); g.drawImage(this.strokes,a,390,b-a,4,x,y+h-1,2,h*.03); g.drawImage(this.strokes,a,0,b-a,4,x,y-h*.03,2,h*.03+1); }
      this.wet=[864,0]; }
    /* boards are finished one at a time, from the top down */
    boards(k){ const {g,W,H}=this, B=13.5, rows=[]; g.beginPath();
      for(let i=0;i<B;i++){ const t=Math.min(1,Math.max(0,k*(1+B*.075)-i*.075)); if(t<=0) break;
        const y=(v,x)=>(v-.012*(x/W-.5))*H, edge=v=>(t*1.17-.07*ns(v*60)-.05*h1(Math.floor(v*165)+.5)-.03*h1(i))*W, a=i/B, b=(i+1)/B; let x=edge(a);
        g.moveTo(-4,y(a,0)); g.lineTo(x,y(a,x)); for(let j=0;j<=12;j++){ const v=a+(b-a)*j/12; x=edge(v); g.lineTo(x,y(v,x)); } g.lineTo(x,y(b,x)+1); g.lineTo(-4,y(b,0)+1); g.closePath();
        if(t<1) rows.push([x,y(a,x),H/B+1]); }
      return rows; }
    base(){ const {g,W,H,use:u,k}=this;
      if(this.mode==='lights') g.drawImage(this.look('now',u.a,u.m),0,0);
      else if(this.mode==='stages'){ g.drawImage(this.look(u.a,u.a,u.ma),0,0); if(k<=0||!u.b||u.b===u.a) return;
        g.save(); const rows=this.boards(k); g.clip(); g.drawImage(this.look(u.b,u.b,u.mb),0,0);
        for(const [x,y,h] of rows){ const s=g.createLinearGradient(x-.12*W,0,x,0); [0,.1,.1,0].forEach((a,i)=>s.addColorStop(i/3,`rgba(0,0,0,${a})`)); g.fillStyle=s; g.fillRect(x-.12*W,y,.12*W,h); } g.restore(); }
      else { this.lay(); const f=this.film; if(f.width!==W||f.height!==H){ f.width=W; f.height=H; } else f.g.clearRect(0,0,W,H);
        f.g.globalCompositeOperation='source-over'; f.g.drawImage(this.mask,0,0); f.g.globalCompositeOperation='source-in'; f.g.drawImage(this.look('coat',u.a,u.m,u.sf),0,0);
        g.drawImage(this.look('now',u.a,u.m),0,0); g.drawImage(f,0,0); } }
    draw(){ const {g,W,H,t,use:u}=this; if(!u.a||!W) return;
      if(this.mode==='stages'){ const now=[u.a,u.b,this.k.toFixed(4),this.paint,this.sized].join(); if(now===this.last) return; this.last=now; }
      g.globalAlpha=1; this.base();
      if(t<1){ if(this.how==='fade'){ g.globalAlpha=1-t; g.drawImage(this.old,0,0); g.globalAlpha=1; }
        else for(const [lag,a] of [[.016,.5],[0,1]]){ g.save(); g.beginPath(); g.moveTo(W+9,-9);   /* the old color, still ahead of a wide brush */
          for(let y=0;y<=H+4;y+=4){ const v=y/H; g.lineTo((t*1.24-lag-.11*h1(Math.floor(v*9+this.seed))-.05*ns(v*46+this.seed*3)-.035*h1(Math.floor(v*150)+this.seed))*W,y); }
          g.lineTo(W+9,H+9); g.closePath(); g.clip(); g.globalAlpha=a; g.drawImage(this.old,0,0); g.restore(); } }
      this.cv.classList.add('up'); }
  }
  const back=()=>{ if(!document.hidden) flats.forEach(p=>p.redo()); };
  document.addEventListener('visibilitychange',back); addEventListener('pageshow',e=>{ if(e.persisted) back(); });

  Object.assign(window,{Paintable,Flat,paintBits:{lin,calm,ease,bitmap}});
})();
