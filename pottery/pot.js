/* One live pot, drawn to sit inside a photograph.
   The camera and the light both come from the picture behind it, so the clay is lit by that room. */
(() => {
  const TAU=Math.PI*2, N=72, M=236, SEG=144;
  const lin=h=>[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});

  /* ---------- the clay: radii up a wall, a height, and a fixed amount of clay ---------- */
  const SHAPES={
    start:[[.050,0],[.0525,.010],[.0520,.035],[.0505,.062]],
    first:[[.044,0],[.049,.006],[.0565,.045],[.0560,.085],[.0520,.120],[.0545,.138]],
    bowl:[[.036,0],[.046,.007],[.071,.028],[.091,.056],[.101,.083]],
    mug:[[.040,0],[.0465,.005],[.0505,.028],[.0505,.062],[.0475,.092],[.0490,.112]],
    vase:[[.040,0],[.052,.007],[.0735,.048],[.0790,.088],[.0620,.136],[.0350,.172],[.0300,.192],[.0370,.212]]};
  const sample=c=>{ const H=c.at(-1)[1], R=new Float32Array(N); let i=0; for(let k=0;k<N;k++){ const z=k/(N-1)*H; while(i<c.length-2&&c[i+1][1]<z) i++; const a=c[Math.max(0,i-1)],b=c[i],d=c[i+1],e=c[Math.min(c.length-1,i+2)],u=(z-b[1])/(d[1]-b[1]||1),m1=(d[0]-a[0])/(d[1]-a[1]||1)*(d[1]-b[1]),m2=(e[0]-b[0])/(e[1]-b[1]||1)*(d[1]-b[1]); R[k]=(2*u**3-3*u*u+1)*b[0]+(u**3-2*u*u+u)*m1+(-2*u**3+3*u*u)*d[0]+(u**3-u*u)*m2; } return {R,H}; };
  class Clay{
    constructor(name='start'){ this.set(name); this.V=2.45e-4; this.rev=0; }
    set(n){ const s=typeof n==='string'?sample(SHAPES[n]):n; this.R=Float32Array.from(s.R); this.H=s.H; this.rev=(this.rev||0)+1; }
    area(){ let a=0; for(const r of this.R) a+=r; return a/N*this.H*TAU; }
    get wall(){ return Math.min(.0135,this.V/this.area()); }
    radius(u){ const f=Math.min(N-1.001,Math.max(0,u*(N-1))),i=f|0; return this.R[i]+(this.R[i+1]-this.R[i])*(f-i); }
    /* push the wall toward a radius at one height */
    push(z,x,k){ const u=z/this.H, s=.15+.02/this.H; for(let i=0;i<N;i++){ const v=i/(N-1), w=Math.exp(-(((v-u)/s)**2))*Math.min(1,.10+v*5.5); this.R[i]+=(x-this.R[i])*w*k; } this.settle(); }
    pull(dz){ const H0=this.H, R0=Float32Array.from(this.R); this.H=Math.min(.292,Math.max(.040,this.H+dz)); if(dz>0&&this.V/this.area()<.0029){ this.H=H0; this.thin=1; return false; } for(let i=0;i<N;i++) this.R[i]=R0[i]*(1-dz*.55*(i/(N-1))); this.settle(); return true; }
    settle(){ const R=this.R; this.thin=0; for(let q=0;q<3;q++){ let p=R[0]; for(let i=1;i<N-1;i++){ const c=R[i]; R[i]+=.30*((p+R[i+1])/2-c); p=c; } R[N-1]+=.10*(2*R[N-2]-R[N-3]-R[N-1]); } const lim=this.H/(N-1)*2.4; for(let i=1;i<N;i++) R[i]=Math.min(R[i-1]+lim,Math.max(R[i-1]-lim,R[i])); for(let i=0;i<N;i++) R[i]=Math.min(.142,Math.max(i<3?.026:.0165,R[i])); if(this.wall<.0029){ const k=Math.sqrt(this.wall/.0029); this.thin=1; for(let i=0;i<N;i++) R[i]=Math.max(.0165,R[i]*(1-(1-k)*.8)); } this.rev++; }
    blend(a,b,t){ for(let i=0;i<N;i++) this.R[i]=a.R[i]+(b.R[i]-a.R[i])*t; this.H=a.H+(b.H-a.H)*t; this.rev++; }
    copy(){ return {R:Float32Array.from(this.R),H:this.H}; }
    /* foot, outside, rim, inside, floor: radius, height, normal, how thin the glaze runs, how much sky it sees */
    table(){ const {H}=this, t=this.wall, P=[], add=(r,z,b,k)=>P.push([Math.max(0,r),z,b,k]); const rb=this.radius(0); add(0,.003,0,2); add(rb-.012,.003,0,2); add(rb-.009,.0003,0,2); add(rb-.003,0,0,2);
      const A=112; for(let i=0;i<A;i++){ const u=i/(A-1); add(this.radius(u),u*H,u>.965?(u-.965)/.035:0,0); }
      const th=u=>t*(1.42-.62*u)*(u>.93?1-(u-.93)*3.2:1), e=1e-3, nr=u=>{const d=(this.radius(Math.min(1,u+.01))-this.radius(Math.max(0,u-.01)))/((Math.min(1,u+.01)-Math.max(0,u-.01))*H);const l=Math.hypot(1,d);return [1/l,-d/l]};
      const inn=u=>{const n=nr(u),w=th(u);return [Math.max(.0004,this.radius(u)-n[0]*w),u*H-n[1]*w]}; const o=[this.radius(1),H], q=inn(1), c=[(o[0]+q[0])/2,(o[1]+q[1])/2], h=Math.hypot(o[0]-q[0],o[1]-q[1])/2, a0=Math.atan2(o[1]-c[1],o[0]-c[0]);
      for(let i=1;i<14;i++){ const a=a0+Math.PI*i/14; add(c[0]+h*Math.cos(a),c[1]+h*Math.sin(a),1,0); }
      const B=86, zf=Math.min(.012,.006+t*.5); let last=null; for(let i=0;i<B;i++){ const u=1-i/(B-1), p=inn(u); const z=Math.max(zf,p[1]); add(p[0],z,u>.96?(u-.96)/.04:0,1); last=[p[0],z]; }
      const F=M-P.length; for(let i=1;i<=F;i++){ const u=1-i/F; add(last[0]*u,zf+(last[1]-zf)*u**3,0,1); }
      const T=new Float32Array(M*8), rim=this.radius(1)-t*.8; for(let i=0;i<M;i++){ const a=P[Math.max(0,i-1)], b=P[Math.min(M-1,i+1)], p=P[i]; let tr=b[0]-a[0], tz=b[1]-a[1]; const l=Math.hypot(tr,tz)||1; tr/=l; tz/=l; let ao; if(p[3]===1){ const d=Math.max(0,H-p[1]), f=rim*rim/(rim*rim+d*d); ao=f/(1-.62*(1-f)); } else { ao=1-.46*Math.exp(-p[1]/.020); }
        T.set([p[0],p[1],tz,-tr],i*4); T.set([p[2],ao,p[3],0],(M+i)*4); }
      /* tucked-in places: a narrow neck under a wide shoulder loses some light */
      for(let i=4;i<4+A;i+=1){ let m=0; const r=T[i*4],z=T[i*4+1],nr_=T[i*4+2],nz=T[i*4+3]; for(let j=4;j<4+A;j+=5){ const dr=T[j*4]-r,dz=T[j*4+1]-z,l=Math.hypot(dr,dz); if(l<.006) continue; m=Math.max(m,(dr*nr_+dz*nz)/l*Math.min(1,.09/l)); } T[(M+i)*4+1]*=1-.55*Math.max(0,m); }
      return T; }
  }

  /* ---------- drawing ---------- */
  const COMMON=`#version 300 es
precision highp float; precision highp sampler2D;
const float PI=3.14159265;
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.55+n3(p*2.1+3.7)*.29+n3(p*4.3+9.1)*.16;}
vec3 tone(vec3 x){ vec3 y=mix(x,.62+.38*(1.-exp(-(x-.62)/.38)),step(.62,x)); return mix(12.92*y,1.055*pow(max(y,1e-6),vec3(1./2.4))-.055,step(.0031308,y)); }`;
  const VS=COMMON+`
layout(location=0) in vec2 g; uniform sampler2D prof; uniform mat4 pv; uniform vec4 wob; uniform vec2 at;
out vec3 P,Nn,Tt; out vec4 A; out float th,zz;
void main(){ vec4 p=texelFetch(prof,ivec2(int(g.x),0),0); A=texelFetch(prof,ivec2(int(g.x),1),0); th=g.y; float c=cos(th),s=sin(th); zz=p.y;
 P=vec3(p.x*c,p.x*s,p.y); Nn=vec3(p.z*c,p.z*s,p.w); Tt=vec3(-p.w*c,-p.w*s,p.z); vec3 w=P; w.xy+=wob.xy*pow(max(p.y,0.)/wob.w,2.); P=w; gl_Position=pv*vec4(w.xy+at,w.z,1.); }`;
  const FS=COMMON+`
in vec3 P,Nn,Tt; in vec4 A; in float th,zz; out vec4 o; uniform sampler2D env,irr; uniform vec3 eye; uniform float spin,wet,glz,fired,dip,H,heat,rough,speck,ridge,gain; uniform vec3 cc,cb,cd,cr; 
vec2 eq(vec3 d){ return vec2(atan(d.x,d.y)/(2.*PI)+.5,.5-asin(clamp(d.z,-1.,1.))/PI); }
vec3 spec(vec3 r,float ro){ return textureLod(env,eq(r),clamp(ro*5.,0.,5.)).rgb; }
void main(){ vec3 V=normalize(eye-P); vec3 N=normalize(Nn); if(!gl_FrontFacing) N=-N; float a=th-spin; float R=length(P.xy); vec3 q=vec3(R*cos(a),R*sin(a),zz); float in_=step(.5,A.z)*step(A.z,1.5), foot=step(1.5,A.z);
 /* throwing lines wind up the wall */
 float ph=zz/.0086*2.*PI+a; float amp=ridge*(.45+.9*n3(vec3(zz*38.,2.,7.)))*smoothstep(.0,.012,zz)*(1.-smoothstep(H-.010,H,zz))*(1.-foot); float dh=amp*cos(ph)*2.*PI/.0086*(in_>.5?-.7:1.); float crest=max(0.,sin(ph))*amp/.00045;
 float str=n3(vec3(q.xy*26.,zz*420.)), str2=n3(vec3(q.xy*60.,zz*900.)); 
 vec3 T=normalize(Tt); float sl=dh+wet*((str-.5)*.15+(str2-.5)*.07); vec3 Nb=normalize(N-T*sl);
 /* wet clay */
 float mott=fb(q*vec3(34.,34.,120.)); vec3 cw=mix(vec3(.60,.565,.505),vec3(.70,.67,.61),smoothstep(.30,.70,mott)); cw*=mix(1.,.93+.10*str,wet); float rw=mix(.86,.34+.12*str2,wet);
 /* glaze over biscuit */
 float big=fb(q*30.), fine=fb(q*110.); float brk=clamp(max(A.x,crest*.55)+(fine-.5)*.55,0.,1.); float e=smoothstep(.22,.92,brk); vec3 g1=mix(cc,cd,smoothstep(.36,.68,big)*.55*(1.-e)); g1=mix(g1,cb,e*.85);
 if(speck>.5){ vec3 k=q*330.; vec3 i=floor(k); float hh=h3(i); vec3 c=vec3(h3(i+1.3),h3(i+2.7),h3(i+5.1))*.6+.2; float d=length(fract(k)-c); g1=mix(g1,vec3(.15,.068,.03),step(.86,hh)*(1.-smoothstep(.12,.30,d))*.75); }
 vec3 raw=mix(cr,mix(cr,vec3(1.),.25),smoothstep(.35,.7,fine)*.6); vec3 gc=mix(raw,g1,fired); float gr=mix(.92,rough,fired);
 float line=mix(max(dip,.011),dip,step(.5,in_))+(n3(q*42.)-.5)*.0062; float m=glz*max(in_*step(dip,H*.98),smoothstep(-.0004,.0007,zz-line))*(1.-foot); vec3 bis=mix(vec3(.72,.55,.42),vec3(.585,.418,.258),fired)*(.88+.24*fine); vec3 base=mix(cw,bis,glz); vec3 al=mix(base,gc,m); float ro=mix(mix(rw,.86,glz),gr,m);
 float ao=A.y; if(in_>.5) ao=mix(ao,min(1.,ao*1.05),.5);
 vec3 I=texture(irr,eq(Nb)).rgb*ao; float nv=clamp(dot(Nb,V),.02,1.); vec3 L=reflect(-V,Nb); float so=clamp(pow(nv+ao,exp2(-7.*ro-1.))-1.+ao,0.,1.); if(in_<.5) so*=smoothstep(-.02,.05,zz+L.z*.04+.012);
 vec4 r4=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a4=min(r4.x*r4.x,exp2(-9.28*nv))*r4.x+r4.y; vec2 ab=vec2(-1.04,1.04)*a4+r4.zw; vec3 sp=spec(L,ro)*(.044*ab.x+ab.y)*so;
 float coat=mix(wet*.80*(1.-glz),fired*(rough<.3?.55:0.),m); vec3 Nc=normalize(mix(Nb,N,.35)); vec3 Lc=reflect(-V,Nc); float fc=.04+.96*pow(1.-clamp(dot(Nc,V),0.,1.),5.); sp+=spec(Lc,mix(.05,.13,wet))*fc*coat*so;
 vec3 c=(al*I*(1.-fc*coat)+sp)*gain;
 /* in the kiln everything glows the same colour as the bricks */
 if(heat>0.){ float h=heat; vec3 k=mix(vec3(1.,.05,.0),vec3(1.,.33,.055),smoothstep(.2,1.,h)); float glow=pow(h,2.6)*.62; float edge=.82+.34*pow(1.-nv,1.6)+.10*(crest-.3); if(in_>.5) edge*=1.18; c=c*pow(1.-h,1.5)+k*glow*edge; }
 o=vec4(tone(max(c,0.)),1.); }`;
  /* the shadow is worked out once per shape: how much of the room's light each spot under the pot still sees */
  const SV=COMMON+`
layout(location=0) in vec2 g; out vec2 u; void main(){u=g;gl_Position=vec4(g,0.,1.);}`;
  const SF=COMMON+`
in vec2 u; out vec4 o; uniform sampler2D rad; uniform vec3 D[28]; uniform float H,ext;
void main(){ vec2 p=u*ext; float r0=texelFetch(rad,ivec2(0,0),0).r; float v=0.; for(int i=0;i<28;i++){ float hit=0.; float tm=H/D[i].z; for(int k=1;k<=16;k++){ float t=tm*pow(float(k)/16.,1.5); vec2 q=p+D[i].xy*t; float z=D[i].z*t; int j=int(clamp(z/H*71.,0.,71.)); if(dot(q,q)<pow(texelFetch(rad,ivec2(j,0),0).r,2.)){hit=1.;break;} } v+=1.-hit; } o=vec4(1.-v/28.); }`;
  const DV=COMMON+`
layout(location=0) in vec2 g; uniform mat4 pv; uniform float ext,z0; uniform vec2 at; out vec2 u; void main(){u=g;gl_Position=pv*vec4(g*ext+at,z0,1.);}`;
  const DF=COMMON+`
in vec2 u; out vec4 o; uniform sampler2D sh; uniform float disc,ext,spin,slip,r0; void main(){ float r=length(u)*ext; float ed=disc>0.?1.-smoothstep(disc-.0025,disc,r):1.-smoothstep(.72,1.,length(u)); if(ed<=0.) discard; float s=texture(sh,u*.5+.5).r; float a=1.-pow(max(1.-s,0.),.5); vec4 c=vec4(0.,0.,0.,a*.94);
 if(slip>0.){ float t=atan(u.y,u.x)-spin; vec3 q=vec3(cos(t)*2.2,sin(t)*2.2,r*95.); float w=smoothstep(.52,.72,fb(q))*smoothstep(disc,disc*.45,r)*.62; w=max(w,(1.-smoothstep(r0+.004,r0+.012+.008*n3(vec3(cos(t)*3.,sin(t)*3.,2.)),r))*.75)*slip; vec3 k=tone(vec3(.42,.385,.33)*(.42+.75*n3(q*2.3)))*(1.-a*.8); c=vec4(k*w,w)+c*(1.-w); c.a=max(c.a,w); }
 o=c*ed; }`;

  class Pot{
    /* host holds the picture; cam is the camera that took it */
    constructor(host,o){ this.host=host; this.o=o; this.clay=o.clay; this.cv=document.createElement('canvas'); this.cv.className='live'; host.append(this.cv); this.spin=0; this.speed=0; this.wob=[0,0]; this.m={wet:1,glz:0,fired:0,dip:1,heat:0,rough:.3,speck:0,ridge:.00024,gain:1,slip:1}; this.col([.5,.5,.5],[.5,.5,.5],[.5,.5,.5],[.5,.5,.5]); this.on=false; }
    col(c,b,d,r){ this.c=[c,b,d,r]; }
    glaze(g){ this.col(lin(g.c),lin(g.b),lin(g.d),lin(g.raw)); this.m.rough=g.r; this.m.speck=g.s; this.dirty=true; }
    async load(light){ this.light=light; const gl=this.cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true}); if(!gl) return false; this.cv.addEventListener('webglcontextlost',()=>this.again(),{once:true}); const px=async s=>{const b=await createImageBitmap(await (await fetch(s)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=document.createElement('canvas');c.width=b.width;c.height=b.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);return g.getImageData(0,0,b.width,b.height)};
      const L=Pot.light??={}; const [a,e]=await (L[light]??=Promise.all([px(`img/light-${light}.webp`),px(`img/light-${light}-e.webp`)])); const W=a.width, cut=(x,y,w,h)=>{const f=new Float32Array(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=((y+j)*W+x+i)*4,s=2**(e.data[k]/8-20)/256,q=(j*w+i)*4;f[q]=(a.data[k]+.5)*s;f[q+1]=(a.data[k+1]+.5)*s;f[q+2]=(a.data[k+2]+.5)*s;f[q+3]=1}return f};
      const tex=(t,min,mag,ws)=>{gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,min],[gl.TEXTURE_MAG_FILTER,mag],[gl.TEXTURE_WRAP_S,ws||gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)}; this.T={};
      const env=this.T.env=gl.createTexture(); gl.activeTexture(gl.TEXTURE0); tex(env,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.REPEAT); const big=cut(0,0,512,256); [[big,512,256],[cut(0,256,256,128),256,128],[cut(256,256,128,64),128,64],[cut(256,320,64,32),64,32],[cut(256,352,32,16),32,16],[cut(256,368,16,8),16,8]].forEach(([d,w,h],i)=>gl.texImage2D(gl.TEXTURE_2D,i,gl.RGBA16F,w,h,0,gl.RGBA,gl.FLOAT,d)); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,5);
      const irr=this.T.irr=gl.createTexture(); tex(irr,gl.LINEAR,gl.LINEAR,gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,32,16,0,gl.RGBA,gl.FLOAT,cut(384,320,32,16));
      this.T.prof=gl.createTexture(); tex(this.T.prof,gl.NEAREST,gl.NEAREST); this.T.rad=gl.createTexture(); tex(this.T.rad,gl.NEAREST,gl.NEAREST); this.T.sh=gl.createTexture(); tex(this.T.sh,gl.LINEAR,gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,176,176,0,gl.RED,gl.UNSIGNED_BYTE,null); this.fb=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.T.sh,0); gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      /* 28 directions, picked where the room is bright */
      const cd=[]; let sum=0; for(let j=0;j<128;j+=2)for(let i=0;i<512;i+=2){ const k=(j*512+i)*4, el=(.5-(j+1)/256)*Math.PI, w=(big[k]+big[k+1]+big[k+2])*Math.sin(el)*Math.cos(el); sum+=w; cd.push([sum,i,j]); } const D=[]; for(let k=0;k<28;k++){ const v=(k+.5)/28*sum; let lo=0,hi=cd.length-1; while(lo<hi){const m=lo+hi>>1; cd[m][0]<v?lo=m+1:hi=m;} const [,i,j]=cd[lo], jj=(k*.618)%1*2-1, az=((i+1+jj*7)/512-.5)*TAU, el=Math.max(.10,(.5-(j+1+((k*.37)%1*2-1)*5)/256)*Math.PI); D.push(Math.sin(az)*Math.cos(el),Math.cos(az)*Math.cos(el),Math.sin(el)); } this.D=new Float32Array(D);
      const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}, prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name.replace('[0]','');u[n]=gl.getUniformLocation(p,n)}return {p,u}};
      this.P={pot:prog(VS,FS),shade:prog(SV,SF),disc:prog(DV,DF)}; const g=[], ix=[]; for(let i=0;i<M;i++)for(let j=0;j<=SEG;j++) g.push(i,j/SEG*TAU); for(let i=0;i<M-1;i++)for(let j=0;j<SEG;j++){ const a=i*(SEG+1)+j,b=a+SEG+1; ix.push(a,a+1,b+1,a,b+1,b); } this.n=ix.length;
      const vao=(d,i)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);if(i){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(i),gl.STATIC_DRAW)}return v}; this.A={pot:vao(g,ix),quad:vao([-1,-1,1,-1,-1,1,1,1])};
      this.gl=gl; this.rev=-1; this.fit(); if(!this.ready){ new ResizeObserver(()=>this.fit()).observe(this.host); new IntersectionObserver(e=>{this.on=e.at(-1).isIntersecting;this.kick()},{rootMargin:'60px'}).observe(this.host); } this.ready=true; this.kick(); return true; }
    /* a phone can take the graphics chip away when you switch apps: start again on a fresh canvas once the page is back */
    async again(n=1){ this.gl=null; cancelAnimationFrame(this.raf); this.raf=0; const c=document.createElement('canvas'); c.className='live'; this.cv.replaceWith(c); this.cv=c;
      if(document.hidden) await new Promise(r=>document.addEventListener('visibilitychange',r,{once:true})); await new Promise(r=>setTimeout(r,n*250));
      try{ if(await this.load(this.light)) return; }catch(e){ console.warn(e.message); } if(n<8) this.again(n+1); }
    cam(){ return typeof this.o.cam==='function'?this.o.cam():this.o.cam; }
    fit(){ const K=this.cam(), W=this.host.clientWidth, Hh=this.host.clientHeight; if(!W||!Hh) return; const s=Math.max(W/K.w,Hh/K.h), iw=K.w*s, ih=K.h*s, ox=(W-iw)*K.fx, oy=(Hh-ih)*K.fy; this.img={x:ox,y:oy,w:iw,h:ih};
      /* only cover the part of the picture the pot can reach */
      const f=norm(sub(K.to,K.loc)), r=norm(cross(f,[0,0,1])), u=cross(r,f), hw=18/K.lens, hh=hw*K.h/K.w; this.view={f,r,u,hw,hh,K}; const e=this.o.reach||.17, top=this.o.top||.31, A=this.o.at||[0,0]; let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; for(const [q,z] of[[e,-.004],[.148,top]])for(const x of[-q,q])for(const y of[-q,q]){ const p=this.px([x+A[0],y+A[1],z]); x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]); }
      x0=Math.max(0,Math.floor(x0)); y0=Math.max(0,Math.floor(y0)); x1=Math.min(W,Math.ceil(x1)); y1=Math.min(Hh,Math.ceil(y1)); const w=Math.max(2,x1-x0), h=Math.max(2,y1-y0), d=Math.min(devicePixelRatio||1,2); this.cv.style.cssText=`left:${x0}px;top:${y0}px;width:${w}px;height:${h}px`; this.cv.width=Math.round(w*d); this.cv.height=Math.round(h*d);
      const fx=x=>-hw+K.sx*2*hw+(x-ox)/iw*2*hw, fy=y=>hh+K.sy*2*hw-(y-oy)/ih*2*hh, l=fx(x0),R=fx(x0+w),t=fy(y0),b=fy(y0+h),n=.1,fa=12, e3=K.loc; const V=[r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,e3),-dot(u,e3),dot(f,e3),1], Pm=[2/(R-l),0,0,0,0,2/(t-b),0,0,(R+l)/(R-l),(t+b)/(t-b),-(fa+n)/(fa-n),-1,0,0,-2*fa*n/(fa-n),0]; this.pv=mul(Pm,V); this.dirty=true; this.kick(); }
    px(p){ const {f,r,u,hw,hh,K}=this.view, d=sub(p,K.loc), z=dot(d,f), X=dot(d,r)/z, Y=dot(d,u)/z; return [this.img.x+(X-K.sx*2*hw+hw)/(2*hw)*this.img.w, this.img.y+(hh+K.sy*2*hw-Y)/(2*hh)*this.img.h]; }
    /* a spot on the glass -> distance from the middle of the pot, and height */
    hit(cx,cy){ const b=this.host.getBoundingClientRect(), {f,r,u,hw,hh,K}=this.view, X=-hw+K.sx*2*hw+(cx-b.left-this.img.x)/this.img.w*2*hw, Y=hh+K.sy*2*hw-(cy-b.top-this.img.y)/this.img.h*2*hh; const d=[0,1,2].map(i=>f[i]+r[i]*X+u[i]*Y), A=this.o.at||[0,0], n=norm([f[0],f[1],0]), t=(dot(n,[A[0],A[1],0])-dot(n,K.loc))/dot(n,d); return {x:(K.loc[0]+d[0]*t-A[0])*r[0]+(K.loc[1]+d[1]*t-A[1])*r[1],z:K.loc[2]+d[2]*t}; }
    kick(){ if(this.raf||!this.on||!this.gl) return; let last=performance.now(); const f=n=>{ this.raf=0; if(!this.on) return; const dt=Math.min(.05,(n-last)/1000); last=n; this.spin=(this.spin+this.speed*dt)%TAU; this.o.tick?.(dt,n); if(this.speed||this.dirty||this.rev!==this.clay.rev) this.draw(); if(this.speed||this.busy||this.o.tick) this.raf=requestAnimationFrame(f); }; this.raf=requestAnimationFrame(f); }
    draw(){ const gl=this.gl, c=this.clay, m=this.m; if(!this.pv) return; this.dirty=false; const bind=(u,t,k,loc)=>{gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(loc,u)};
      if(this.rev!==c.rev){ this.rev=c.rev; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D,this.T.prof); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,M,2,0,gl.RGBA,gl.FLOAT,c.table()); const R=new Float32Array(288); for(let i=0;i<72;i++) R[i*4]=c.radius(i/71); gl.bindTexture(gl.TEXTURE_2D,this.T.rad); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,72,1,0,gl.RGBA,gl.FLOAT,R);
        gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb); gl.viewport(0,0,176,176); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); const s=this.P.shade; gl.useProgram(s.p); bind(6,this.T.rad,0,s.u.rad); gl.uniform3fv(s.u.D,this.D); gl.uniform1f(s.u.H,c.H); gl.uniform1f(s.u.ext,this.o.ext||.165); gl.bindVertexArray(this.A.quad); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); gl.bindFramebuffer(gl.FRAMEBUFFER,null); }
      const at=this.o.at||[0,0]; gl.viewport(0,0,this.cv.width,this.cv.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
      const d=this.P.disc; gl.useProgram(d.p); gl.uniformMatrix4fv(d.u.pv,false,this.pv); gl.uniform2fv(d.u.at,at); gl.uniform1f(d.u.ext,this.o.ext||.165); gl.uniform1f(d.u.z0,.0004); gl.uniform1f(d.u.disc,this.o.disc||0); gl.uniform1f(d.u.spin,this.spin); gl.uniform1f(d.u.slip,m.slip); gl.uniform1f(d.u.r0,c.radius(0)); bind(4,this.T.sh,0,d.u.sh); gl.bindVertexArray(this.A.quad); if(m.heat<.02) gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      gl.enable(gl.DEPTH_TEST); const p=this.P.pot, u=p.u; gl.useProgram(p.p); gl.uniformMatrix4fv(u.pv,false,this.pv); gl.uniform2fv(u.at,at); const K=this.view.K; gl.uniform3f(u.eye,K.loc[0]-at[0],K.loc[1]-at[1],K.loc[2]); gl.uniform4f(u.wob,this.wob[0]*Math.cos(this.spin)-this.wob[1]*Math.sin(this.spin),this.wob[0]*Math.sin(this.spin)+this.wob[1]*Math.cos(this.spin),0,c.H); bind(0,this.T.env,0,u.env); bind(1,this.T.irr,0,u.irr); bind(5,this.T.prof,0,u.prof); gl.uniform1f(u.spin,this.spin); gl.uniform1f(u.H,c.H); for(const k of ['wet','glz','fired','heat','rough','speck','ridge','gain']) gl.uniform1f(u[k],m[k]); gl.uniform1f(u.dip,m.dip*(c.H+.01)); ['cc','cb','cd','cr'].forEach((k,i)=>gl.uniform3fv(u[k],this.c[i])); gl.bindVertexArray(this.A.pot); gl.drawElements(gl.TRIANGLES,this.n,gl.UNSIGNED_INT,0); this.cv.classList.add('up'); }
  }
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)}, mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o};
  window.Clay=Clay; window.Pot=Pot; window.potShape=n=>sample(SHAPES[n]);
})();
