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
    const r = await fetch(src); if(!r.ok) throw new Error(src);
    const blob = await r.blob();
    try { return await createImageBitmap(blob,{colorSpaceConversion:'none',premultiplyAlpha:'none'}); }
    catch(e){ const i=new Image(); i.src=URL.createObjectURL(blob); await i.decode(); return i; }
  }

  const MODES = { lights:[LIGHTS,['a','b','m']], stages:[STAGES,['a','b','ma','mb']], roll:[ROLL,['a','m','sf','cov']] };

  class Paintable {
    constructor(canvas, o){
      this.cv=canvas; this.o=o; this.tex={}; this.size=[1,1]; this.focus=o.focus||[.5,.5]; this.zoom=o.zoom||1;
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
      this.c0=o.colors.map(lin); this.c1=o.colors.map(lin); this.go=[1,1,1]; this.on=[1,1,1]; this.hov=[0,0,0];
      this.k=0; this.use={}; this.run={}; this.blank=this.make(null); this.raf=0;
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
    fit(){ const c=this.cv, r=Math.min(devicePixelRatio||1, c.clientWidth>1500?1.5:2), w=Math.round(c.clientWidth*r), h=Math.round(c.clientHeight*r);
      if(!w||!h) return; if(c.width!==w||c.height!==h){c.width=w;c.height=h;} this.draw(); }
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
  Object.assign(window,{Paintable,paintBits:{lin,calm,ease,bitmap}});
})();
