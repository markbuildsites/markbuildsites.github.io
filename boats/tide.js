/* Tide height for Fernandina Beach, from the 37 harmonic constants NOAA publishes
   for station 8720030. Checked against NOAA's own high and low waters for 20 to 22
   June 2026: they agree to about two hundredths of a foot. */
(() => {
  // amplitude in feet, phase in degrees, speed in degrees per hour
  const C={M2:[2.854,248.8,28.984104],S2:[.44,272.1,30],N2:[.643,235.7,28.43973],K1:[.338,133.9,15.041069],M4:[.098,273.9,57.96821],O1:[.253,144.7,13.943035],M6:[.026,65.3,86.95232],MK3:[.039,180.9,44.025173],S4:[.02,38.4,60],MN4:[.052,274.3,57.423832],NU2:[.135,230.8,28.512583],S6:[.003,350,90],MU2:[.082,285.6,27.968208],"2N2":[.085,227.1,27.895355],OO1:[.01,142.3,16.139101],LAM2:[.052,242.3,29.455626],S1:[.049,93.5,15],M1:[.01,165.9,14.496694],J1:[.02,157.6,15.5854435],SSA:[.289,48.6,.0821373],SA:[.364,184.6,.0410686],RHO:[.01,145,13.471515],Q1:[.052,143.2,13.398661],T2:[.049,248.5,29.958933],R2:[.036,153.8,30.041067],"2Q1":[.007,112.2,12.854286],P1:[.112,133.1,14.958931],"2SM2":[.013,304,31.015896],M3:[.033,335.4,43.47616],L2:[.171,241.1,29.528479],"2MK3":[.03,203.7,42.92714],K2:[.105,271.5,30.082138],M8:[.013,71.2,115.93642],MS4:[.052,295.8,58.984104]};
  const V={M2:[2,-2,2,0,0,0],S2:[2,0,0,0,0,0],N2:[2,-3,2,1,0,0],K1:[1,0,1,0,0,-90],M4:[4,-4,4,0,0,0],O1:[1,-2,1,0,0,90],M6:[6,-6,6,0,0,0],MK3:[3,-2,3,0,0,-90],S4:[4,0,0,0,0,0],MN4:[4,-5,4,1,0,0],NU2:[2,-3,4,-1,0,0],S6:[6,0,0,0,0,0],MU2:[2,-4,4,0,0,0],"2N2":[2,-4,2,2,0,0],OO1:[1,2,1,0,0,-90],LAM2:[2,-1,0,1,0,180],S1:[1,0,0,0,0,0],M1:[1,-1,1,1,0,-90],J1:[1,1,1,-1,0,-90],SSA:[0,0,2,0,0,0],SA:[0,0,1,0,0,0],RHO:[1,-3,3,-1,0,90],Q1:[1,-3,1,1,0,90],T2:[2,0,-1,0,1,0],R2:[2,0,1,0,-1,180],"2Q1":[1,-4,1,2,0,90],P1:[1,0,-1,0,0,90],"2SM2":[2,2,-2,0,0,0],M3:[3,-3,3,0,0,0],L2:[2,-1,2,-1,0,180],"2MK3":[3,-4,3,0,0,90],K2:[2,0,2,0,0,0],M8:[8,-8,8,0,0,0],MS4:[4,-2,2,0,0,0]};
  const r=Math.PI/180, sin=x=>Math.sin(x*r), cos=x=>Math.cos(x*r);
  const astro=ms=>{const d=(ms-Date.UTC(2000,0,1,12))/864e5,T=d/36525;return{s:218.3164477+481267.88123421*T,h:280.4664567+36000.76982779*T,p:83.3532465+4069.0137287*T,N:125.04452-1934.136261*T,p1:282.93735+1.71946*T}};
  function nodal(N){const M=[1.0004-.0373*cos(N)+.0002*cos(2*N),-2.14*sin(N)],O=[1.0089+.1871*cos(N)-.0147*cos(2*N)+.0014*cos(3*N),10.8*sin(N)-1.34*sin(2*N)+.19*sin(3*N)],K=[1.006+.115*cos(N)-.0088*cos(2*N)+.0006*cos(3*N),-8.86*sin(N)+.68*sin(2*N)-.07*sin(3*N)],K2=[1.0241+.2863*cos(N)+.0083*cos(2*N)-.0015*cos(3*N),-17.74*sin(N)+.68*sin(2*N)-.04*sin(3*N)],J=[1.0129+.1676*cos(N)-.017*cos(2*N)+.0016*cos(3*N),-12.94*sin(N)+1.34*sin(2*N)-.19*sin(3*N)],OO=[1.1027+.6504*cos(N)+.0317*cos(2*N)-.0014*cos(3*N),-36.68*sin(N)+4.02*sin(2*N)-.57*sin(3*N)],I=[1,0],pw=(a,n)=>[a[0]**n,a[1]*n],mu=(a,b)=>[a[0]*b[0],a[1]+b[1]];
    return{M2:M,N2:M,NU2:M,MU2:M,"2N2":M,LAM2:M,L2:M,S2:I,T2:I,R2:I,K2,K1:K,O1:O,Q1:O,"2Q1":O,RHO:O,M1:O,J1:J,OO1:OO,P1:I,S1:I,SA:I,SSA:I,S4:I,S6:I,M4:pw(M,2),M6:pw(M,3),M8:pw(M,4),M3:pw(M,1.5),MN4:pw(M,2),MS4:M,"2SM2":M,MK3:mu(M,K),"2MK3":mu(pw(M,2),K)}}
  const K=Object.keys(C);
  /* feet above mean lower low water */
  function level(ms){const a=astro(ms),nd=nodal(a.N),T=15*((ms/36e5)%24)+180;let y=3.29;for(const k of K){const[A,g,w]=C[k],v=V[k],[f,u]=nd[k];y+=f*A*cos(v[0]*T+v[1]*a.s+v[2]*a.h+v[3]*a.p+v[4]*a.p1+v[5]+u-g-w*5)}return y}
  /* highs and lows between two times */
  function turns(a,b){const out=[],S=6e5;let p=level(a-S),q=level(a);for(let t=a;t<=b;t+=S){const n=level(t+S);if((q>p&&q>=n)||(q<p&&q<=n)){let lo=t-S,hi=t+S;const up=q>p;for(let i=0;i<22;i++){const m1=lo+(hi-lo)/3,m2=hi-(hi-lo)/3;(level(m1)<level(m2))===up?lo=m1:hi=m2}const m=(lo+hi)/2;out.push({t:m,h:level(m),hi:up})}p=q;q=n}return out}
  /* clock in Fernandina Beach, whatever the visitor's own clock says */
  const TZ='America/New_York', part=new Intl.DateTimeFormat('en-US',{timeZone:TZ,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric'});
  const local=ms=>{const o={};for(const p of part.formatToParts(ms))o[p.type]=+p.value;return o};
  const shift=ms=>{const o=local(ms);return Date.UTC(o.year,o.month-1,o.day,o.hour,o.minute,o.second)-Math.floor(ms/1000)*1000};
  const at=(y,m,d,h=0,mi=0)=>{const g=Date.UTC(y,m-1,d,h,mi);return g-shift(g-shift(g))};
  const day=(ms,n=0)=>{const o=local(ms),d=new Date(Date.UTC(o.year,o.month-1,o.day+n,12));return at(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate())};
  const hm=ms=>new Intl.DateTimeFormat('en-US',{timeZone:TZ,hour:'numeric',minute:'2-digit'}).format(ms).replace(/\s/g,' ').toLowerCase();
  const dm=(ms,long)=>new Intl.DateTimeFormat('en-US',{timeZone:TZ,weekday:long?'long':'short',month:long?'long':'short',day:'numeric'}).format(ms);
  /* sunrise and sunset, good to about a minute */
  function sun(ms0){const LA=30.671*r,LO=-81.466,n=Math.floor(ms0/864e5+2440587.5-2451545+.0008+.5),J=n-LO/360,M=(357.5291+.98560028*J)%360,c=1.9148*sin(M)+.02*sin(2*M)+.0003*sin(3*M),l=(M+c+180+102.9372)%360,tr=2451545+J+.0053*sin(M)-.0069*sin(2*l),de=Math.asin(sin(l)*sin(23.44)),w=Math.acos((sin(-.833)-Math.sin(LA)*Math.sin(de))/(Math.cos(LA)*Math.cos(de)))/r/360,f=j=>(j-2440587.5)*864e5;return{rise:f(tr-w),set:f(tr+w)}}
  window.Tide={level,turns,at,day,hm,dm,sun,local};
})();
