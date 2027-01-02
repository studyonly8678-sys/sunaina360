// More landmarks on their real outlines: airport terminal, The Avenues, Exhibition World, the port, the cathedral, Beit Al Quran, the water park.
import{L}from'./layers.js';
import{flat,rect,prism,box,cyl,lathe,dome,wall,inset,area,rev}from'./geom.js';
import{panel,arch,loft,strut,ell}from'./landmarks.js';
const at=(b,ox,oz,x,z,r=14)=>Math.hypot(ox+b.x-x,oz+b.z-z)<r;
// multi-storey car parks as the open map marks them
const DECKS=[[-2281,2217],[-2592,2138],[-2131,-117],[3382,2274],[-3983,-7030],[1643,-7384],[1645,-7373],[303,-8722],[487,-8723],[2709,-8876],[3791,-10151],[2745,-10096],[5299,-11875],[4082,-9660],[3992,-9391],[5612,-7095],[4972,-6620],[2344,-7001],[2252,-6479],[2246,-6203],[2381,-5396],[6142,-10095],[6415,-10077],[7840,-12350],[9291,-16333]];
/** no palms here (x, z, radius): the steps of the amphitheatre; and the mangroves of Ras Sanad, low dark bushes at the water's edge */
export const CLEAR=[[-3251,13138,44]],MANGROVE=[[4330,1015,140]];
const TERM=[[8016,-12345],[7920,-12197],[8017,-12133],[8033,-12158],[8060,-12142],[8045,-12116],[8142,-12055]];
/** what single buildings of the map need before they are drawn */
export function edit(c,ox,oz){
  if(ox+512<-6000||ox>10500||oz<-17500||oz>15000)return;
  const add=[];for(const b of c.bld){const X=ox+b.x,Z=oz+b.z;
    if(b.t!==12&&DECKS.some(d=>Math.hypot(X-d[0],Z-d[1])<26)&&Math.abs(area(b.p))>500){b.look='deck';if(at(b,ox,oz,7840,-12350))b.h=15}
    else if(b.t===11&&at(b,ox,oz,8151,-12334,30)){ // terminal: the hall with the roof on one side, the long pier with its gates on the other
      const p=b.p,hall=[],pier=[];for(let k=0;k<p.length;k+=2){const q=TERM.some(t=>Math.hypot(ox+p[k]-t[0],oz+p[k+1]-t[1])<5);(q?hall:pier).push(p[k],p[k+1])}
      hall.push(8260-ox,-12236-oz,8037-ox,-12379-oz);const H=new Float32Array(hall);b.p=area(H)<0?rev(H):H;b.h=19;b.look='glass';const P=new Float32Array(pier);let x=0,z=0;for(let k=0;k<P.length;k+=2){x+=P[k]*2/P.length;z+=P[k+1]*2/P.length}add.push({t:11,h:12.5,p:area(P)<0?rev(P):P,x,z,look:'glass',bi:c.bld.length})}
    else if(b.t===11&&at(b,ox,oz,3440,-9877,40)){b.h=12.5;b.look='ave'}
    else if(X>-5470&&X<-4840&&Z>14150&&Z<14520&&b.t===11){const a=Math.abs(area(b.p)),f=at(b,ox,oz,-5236,14337,20)||at(b,ox,oz,-4951,14337,20);b.look=f?'glass':'expo';b.h=f?11.5:a>9000?16:12}
    else if(at(b,ox,oz,-473,8497)){b.look='stone';b.h=12.5}
    else if(at(b,ox,oz,4208,-9306,30)&&Math.abs(area(b.p))>1500){b.look='stone';b.h=11}
    else if(at(b,ox,oz,4994,-7176,20))b.look='stone';
    else if(at(b,ox,oz,1593,-8208,20)){b.look='market';b.h=9.5}
    else if(X>-3390&&X<-3160&&Z>13020&&Z<13185&&b.t===0){const a=Math.abs(area(b.p));b.look='rust';b.h=a>1800?X<-3320&&Z>13140?9.5:6.2:4.6}}
  c.bld.push(...add)}

export function more(mk,T){
  const D=a=>[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)];
  /** a curved roof plate over a rectangle: P(u,v) in metres to ground coordinates, Y(a,b) height for a,b in -1…1 */
  const plate=(B,P,hu,hv,Y,nu,nv,th,l,t,under=14)=>{const g=(i,j)=>{const a=i/nu*2-1,b=j/nv*2-1,q=P(a*hu,b*hv);return[q[0],Y(a,b),q[1]]},nrm=(A,C,E)=>{const e=C.map((v,k)=>v-A[k]),f=E.map((v,k)=>v-A[k]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],w=Math.hypot(...n)||1,s=n[1]<0?-1/w:1/w;return n.map(v=>v*s)};
    const face=(Q,n,tt,ao,uv)=>{const i=B.n,e=Q[1].map((v,k)=>v-Q[0][k]),f=Q[2].map((v,k)=>v-Q[0][k]),c=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],d=c[0]*n[0]+c[1]*n[1]+c[2]*n[2];Q.forEach((p,k)=>B.v(...p,...n,...uv[k],l,tt,3,1,ao));if(d>0)B.quad(i,i+1,i+2,i+3);else B.quad(i,i+3,i+2,i+1)};
    for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const Q=[g(i,j),g(i+1,j),g(i+1,j+1),g(i,j+1)],n=nrm(Q[0],Q[1],Q[3]),w=hu*2/nu/4,h=hv*2/nv/4,uv=[[i*w,j*h],[i*w+w,j*h],[i*w+w,j*h+h],[i*w,j*h+h]];face(Q,n,t,1,uv);face(Q.map(p=>[p[0],p[1]-th,p[2]]),n.map(v=>-v),under,.62,uv)}
    const rim=(A,C)=>{const i=B.n,dx=C[0]-A[0],dz=C[2]-A[2],w=Math.hypot(dx,dz)||1,m=P(0,0),cx=(A[0]+C[0])/2-m[0],cz=(A[2]+C[2])/2-m[1];let n=[dz/w,0,-dx/w];if(n[0]*cx+n[2]*cz<0)n=n.map(v=>-v);face([A,C,[C[0],C[1]-th,C[2]],[A[0],A[1]-th,A[2]]],n,0,1,[[0,.2],[w/4,.2],[w/4,0],[0,0]])};
    for(let i=0;i<nu;i++){rim(g(i,0),g(i+1,0));rim(g(i,nv),g(i+1,nv))}for(let j=0;j<nv;j++){rim(g(0,j),g(0,j+1));rim(g(nu,j),g(nu,j+1))}};

  // Bahrain International Airport: one long roof, lifted at its ends like the hull of a dhow, over the departures hall
  {const ax=7920,az=-12197,bx=8142,bz=-12055,dx=8037,dz=-12379,cx=(bx+dx)/2,cz=(bz+dz)/2;mk('airport',cx,cz,16000,(B,y)=>{const l=Math.hypot(bx-ax,bz-az),u=[(bx-ax)/l,(bz-az)/l],m=Math.hypot(dx-ax,dz-az),v=[(ax-dx)/m,(az-dz)/m],P=(a,b)=>[u[0]*a+v[0]*b,u[1]*a+v[1]*b],hu=l/2+9,hv=m/2+13; // b>0 is the town side
      const Y=(a,b)=>y+23.5+6.5*a*a+3.6*Math.max(0,b)**2-1.6*Math.max(0,-b);plate(B,(a,b)=>P(a,b+4),hu,hv,Y,18,9,1.1,L.crown,0,25);
      // glass between the walls and the roof
      const e=[[-1,1,1,1],[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1]];for(const[a0,b0,a1,b1]of e)for(let k=0;k<9;k++){const q=s=>[a0+(a1-a0)*s,b0+(b1-b0)*s],f=q(k/9),g=q((k+1)/9),A=P(f[0]*l/2,f[1]*m/2),C=P(g[0]*l/2,g[1]*m/2),yt=Math.min(Y(f[0]*l/2/hu,(f[1]*m/2-4)/hv),Y(g[0]*l/2/hu,(g[1]*m/2-4)/hv))-.9;wall(B,...A,...C,y+20,yt,0,Math.hypot(C[0]-A[0],C[1]-A[1])/12,0,(yt-y-20)/7.6,L.gA,0,3,0);wall(B,...C,...A,y+20,yt,0,2,0,.6,L.plain,31,3,1)}
      for(let k=-5;k<=5;k++){const c=P(k*(l/11),m/2+12),d=P(k*(l/11),m/2+1);cyl(B,c[0],c[1],y-1,y+19,.55,.42,9,L.crown,0,3,1,false);for(const g of[-1,1]){const h=P(k*(l/11)+g*6,m/2+12);strut(B,[c[0],y+17,c[1]],[h[0],Y((k*(l/11)+g*6)/hu,1)-1.2,h[1]],.24,L.crown,0)}strut(B,[c[0],y+18.5,c[1]],[d[0],y+18.5,d[1]],.22,L.crown,0)}
      // rooflights
      for(let k=-4;k<=4;k++)for(const g of[-.45,.25]){const c=P(k*26,g*m/2+4);box(B,c[0],c[1],...v,15,2.1,Y(k*26/hu,g*m/2/hv)-.2,Y(k*26/hu,g*m/2/hv)+.75,L.gA,0,3,0)}
      // gates: jet bridges on the pier
      for(const[x,z,a]of[[8530,-12111,58],[8450,-12163,58],[8359,-12222,58],[8288,-12267,58],[8219,-12317,58],[8148,-12362,58],[8077,-12408,58],[8005,-12449,58],[7924,-12502,58],[7852,-12548,58],[7782,-12593,58]]){const[p,q]=D(-120),X=x-cx+11,Z=z-cz-17,g=T.h(x+11,z-17)-T.h(cx,cz);box(B,X+p*13,Z+q*13,p,q,15,1.7,y+g+4.2,y+g+7,L.crown,0,3,1,true);const r=[X+p*27,Z+q*27];cyl(B,r[0],r[1],y+g+3.8,y+g+7.3,2.3,2.3,10,L.crown,17,3,1);cyl(B,X+p*22,Z+q*22,y+g-.5,y+g+4.2,.5,.5,7,L.crown,24,3,1,false)}
      return{}})}

  // The Avenues: one shopping floor along the bay under a light, arched roof
  {const C=[[3652,-10268,90],[3637,-10205,96],[3626,-10140,86],[3618,-10065,84],[3603,-10004,72],[3570,-9955,54],[3536,-9896,62],[3497,-9856,62],[3446,-9818,48],[3402,-9795,56],[3354,-9762,90],[3290,-9719,104],[3222,-9676,104],[3148,-9629,104],[3082,-9590,108],[3020,-9552,106],[2975,-9514,70]],cx=3440,cz=-9877;mk('avenues',cx,cz,9000,(B,y)=>{const y0=y+12.2,N=C.length,n=9;for(let k=0;k<N;k++){C[k][3]=Math.min(17,C[k][2]*.30);const a=C[Math.max(0,k-1)],b=C[Math.min(N-1,k+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]);C[k][4]=-(b[1]-a[1])/l;C[k][5]=(b[0]-a[0])/l}
      const at=(k,s)=>{const i=Math.min(N-2,Math.floor(k)),f=k-i,a=C[i],b=C[i+1],m=j=>a[j]+(b[j]-a[j])*f,w=m(3),t=s/n*Math.PI,c=-Math.cos(t),h=Math.sin(t);return{p:[m(0)-cx+m(4)*c*w,y0+2.2+Math.pow(h,.9)*w*.52,m(1)-cz+m(5)*c*w],n:[m(4)*c*.75,.35+h*.65,m(5)*c*.75]}};
      const S=3;let L0=0;for(let k=0;k<(N-1)*S;k++){const len=Math.hypot(C[Math.floor(k/S)+1][0]-C[Math.floor(k/S)][0],C[Math.floor(k/S)+1][1]-C[Math.floor(k/S)][1])/S;for(let s=0;s<n;s++){const q=[at(k/S,s),at((k+1)/S,s),at((k+1)/S,s+1),at(k/S,s+1)],i=B.n;q.forEach((v,j)=>B.v(...v.p,...v.n,(L0+(j===1||j===2?len:0))/4,(s+(j>1?1:0))*1.1,L.crown,0,3,1,1));B.quad(i,i+3,i+2,i+1)}
        // ribs and the glass strip it stands on
        for(let s=0;s<n;s++){const a=at(k/S,s).p,b=at(k/S,s+1).p;strut(B,a,b,.2,L.crown,17)}for(const s of[0,n]){const a=at(k/S,s).p,b=at((k+1)/S,s).p,o=s?[b,a]:[a,b];wall(B,o[1][0],o[1][2],o[0][0],o[0][2],y0,y0+2.3,0,len/12,0,.3,L.gA,0,3,0);wall(B,o[0][0],o[0][2],o[1][0],o[1][2],y0,y0+2.3,0,len/12,0,.3,L.gA,0,3,0)}L0+=len}
      for(const[k,g]of[[0,1],[(N-1)*S,-1]]){const P=[];for(let s=0;s<=n;s++)P.push(at(k/S,s).p);const m=at(k/S,n/2).p,b=P.reduce((a,p)=>[a[0]+p[0]/(n+1),0,a[2]+p[2]/(n+1)],[0,0,0]);for(let s=0;s<n;s++){const i=B.n,o=[C[k?N-1:0][5]*(g>0?-1:1),0,-C[k?N-1:0][4]*(g>0?-1:1)];for(const p of[P[s],P[s+1],[b[0],y0+2.2,b[2]]])B.v(...p,...o,(p[0]+p[2])/12,(p[1]-y0)/7.6,L.gA,0,3,0);B.tri(i,i+1,i+2);B.tri(i,i+2,i+1)}}
      return{}})}

  // Khalifa Bin Salman Port: quay cranes, rows of boxes and a ship alongside
  {const q=[15697,-4455],t=[.45097,.89254],n=[.89254,-.45097],O=[q[0]+t[0]*1120,q[1]+t[1]*1120];mk('port',O[0],O[1],22000,(B,y,S,Y)=>{const P=(s,o)=>[t[0]*s+n[0]*o,t[1]*s+n[1]*o],ht=(s,o)=>T.h(O[0]+P(s,o)[0],O[1]+P(s,o)[1])-Y; // s along the quay, o inland
      const bar=(s0,o0,y0,s1,o1,y1,r,c)=>{const a=P(s0,o0),b=P(s1,o1);strut(B,[a[0],y+y0,a[1]],[b[0],y+y1,b[1]],r,L.crown,c)},bx=(s,o,hs,ho,y0,y1,c,l=L.crown)=>{const a=P(s,o);box(B,a[0],a[1],t[0],t[1],hs,ho,y+y0,y+y1,l,c,3,1,true)};
      for(const[s,up]of[[-300,0],[-120,0],[40,0],[215,1]]){const c=28,g=ht(s,18);for(const a of[-9,9])for(const o of[4,34]){bx(s+a,o,.8,.8,g-1,41,c);S(rect(...P(s+a,o),...t,1,1),-1,40)}for(const o of[4,34]){bx(s,o,9,.7,g+.6,g+2.2,c);bx(s,o,9,.7,38,40.4,c)}for(const a of[-9,9]){bx(s+a,19,.7,15,12,13.6,c);bx(s+a,19,.7,15,38.6,41,c);bar(s+a,4,13,s+a,34,38,.45,c)}
        for(const a of[-3.4,3.4]){bx(s+a,26,.55,22,41,43.6,0);if(!up)bx(s+a,-22,.55,26,41,43.6,0);else bar(s+a,4,42,s+a,-6,92,.75,0);bar(s+a,4,41,s+a*.5,8,66,.6,c);bar(s+a,34,41,s+a*.5,8,66,.4,c);if(!up){bar(s+a*.5,8,66,s+a,-26,44,.2,0);bar(s+a*.5,8,66,s+a,-46,44,.2,0)}bar(s+a*.5,8,66,s+a,46,44,.2,0)}
        bx(s,40,4.6,6.5,43.6,49,0);if(!up){bx(s,-14,2.2,1.6,36.5,39.4,17);bx(s,-20,3.2,1.2,40,41,31)}}
      // boxes in the yard, between the lanes
      const r=(a,b)=>((Math.sin(a*12.98+b*78.23)*43758.5)%1+1)%1,CL=[28,29,26,27,0,21,20,13,25,31];for(const[o0,rows]of[[122,6],[182,6],[242,6]])for(let b=0;b<24;b++)for(let w=0;w<rows;w++){const s=78+b*13.4,o=o0+w*5.6+1.4,h=Math.floor(r(b*7+o0,w)*4.6);if(!h)continue;const g=ht(s,o),c=P(s,o);for(let k=0;k<h;k++)box(B,c[0],c[1],t[0],t[1],6.05,1.22,y+g+k*2.6,y+g+k*2.6+2.56,L.roofm,CL[Math.floor(r(b+k*31,w+o0)*CL.length)],3,1);S(rect(c[0],c[1],t[0],t[1],6.1,1.25),-3,g+h*2.6)}
      // the ship, waterline at sea level
      const w=-Y,sh=(s,o)=>P(-160+s,-18.5+o),hull=(k,y0)=>{const o=[];for(const[s,b]of[[-98,8],[-98,-8],[-90,-14],[60,-14],[84,-9],[100*(.94+.06*k),0],[84,9],[60,14],[-90,14]])o.push(...sh(s*(.95+.05*k),b*(.86+.14*k)));const R=new Float32Array(o);return[y+w+y0,area(R)<0?rev(R):R]},hh=[hull(0,-3),hull(.5,1.2),hull(1,9.5)];loft(B,hh.slice(0,2),L.crown,29,3,1);loft(B,hh.slice(1),L.crown,28,3,1,{cap:L.concrete});S(hh[2][1],-Y-3,-Y+10);
      for(let b=0;b<12;b++)for(let a=-5;a<=5;a++){const h=2+Math.floor(r(b,a)*4),c=sh(-52+b*12.9,a*2.5);if(b===11&&Math.abs(a)>3)continue;for(let k=0;k<h;k++)if(k===h-1||Math.abs(a)===5||b%11===0||k>=h-2)box(B,c[0],c[1],t[0],t[1],6.05,1.22,y+w+9.5+k*2.6,y+w+12.06+k*2.6,L.roofm,CL[Math.floor(r(b*3+k,a+9)*CL.length)],3,1)}
      const c=sh(-78,0);box(B,c[0],c[1],t[0],t[1],7,13,y+w+9.5,y+w+33,L.hos,0,3,0,false,L.crown);box(B,c[0],c[1],t[0],t[1],5,15.5,y+w+33,y+w+36.5,L.gA,0,3,0,false,L.crown);const f=sh(-88,0);box(B,f[0],f[1],t[0],t[1],2.6,3.4,y+w+33,y+w+42,L.crown,28,3,1);return{beacons:[[...P(-300,8),66],[...P(40,8),66]]}})}

  // Cathedral of Our Lady of Arabia: an eight-sided roof like a tent, a lantern on top
  mk('cathedral',-473,8497,6000,(B,y)=>{const ring=(r,h,a0=-19)=>{const o=[];for(let k=0;k<8;k++){const a=(a0+22.5+k*45)*Math.PI/180;o.push(Math.cos(a)*r,Math.sin(a)*r)}const R=new Float32Array(o);return[y+h,area(R)<0?rev(R):R]};
    loft(B,[ring(20.5,12),ring(20.5,15.2)],L.plain,2,3,1);loft(B,[ring(21.4,15.2),ring(20.2,16)],L.crown,0,3,1);loft(B,[ring(20.2,16),ring(12.5,21.5),ring(6.6,27.5)],L.crown,2,3,1);loft(B,[ring(5.4,27),ring(5.4,31)],L.gA,2,3,0);loft(B,[ring(6.4,31),ring(5.4,32.2),ring(2.6,35.6),ring(.3,38)],L.crown,2,3,1);
    const A=ring(20.3,16)[1],C=ring(6.7,27.6)[1];for(let k=0;k<8;k++){const m=ring(12.6,21.6)[1];strut(B,[A[k*2],y+16.1,A[k*2+1]],[m[k*2],y+21.6,m[k*2+1]],.32,L.crown,0);strut(B,[m[k*2],y+21.6,m[k*2+1]],[C[k*2],y+27.6,C[k*2+1]],.32,L.crown,0)}
    box(B,0,0,1,0,.14,.14,y+37.6,y+41.4,L.crown,27,3,1);box(B,0,0,...D(-19),.95,.14,y+39.7,y+40,L.crown,27,3,1,true);return{}},true);

  // Beit Al Quran: carved bands round the stone walls, one minaret and the dome of its mosque
  mk('quran',4208,-9305,3500,(B,y,S)=>{const R=[[4232,-9284],[4233,-9288],[4242,-9294],[4243,-9296],[4217,-9333],[4215,-9333],[4180,-9310],[4177,-9306]].flatMap(([a,b])=>[a-4208,b+9305]);let P=new Float32Array(R);if(area(P)<0)P=rev(P);const Q=inset(P,-.16),n=Q.length;
    for(let k=0;k<n;k+=2){const m=(k+2)%n,l=Math.hypot(Q[m]-Q[k],Q[m+1]-Q[k+1]);if(l<1.5)continue;const u=(Q[m]-Q[k])/l,w=(Q[m+1]-Q[k+1])/l;wall(B,Q[k],Q[k+1],Q[m],Q[m+1],y+8.1,y+10.4,0,l/4,0,.58,L.msq,2,3,1);for(const h of[7.95,10.4])box(B,(Q[k]+Q[m])/2,(Q[k+1]+Q[m+1])/2,u,w,l/2,.16,y+h,y+h+.18,L.plain,1,3,1,true);const c=Math.floor(l/5.2);for(let i=0;i<c;i++){const s=(i+.5)*l/c;panel(B,Q[k]+u*(s-.9),Q[k+1]+w*(s-.9),u,w,arch(.9,1.8,y+1.1,5.4,10),null,L.msq,1,3,1)}}
    const[u,w]=D(34),c=[13,8];prism(B,rect(c[0],c[1],u,w,6,6),y+11,y+14,L.msq,L.roof,2,3,1);cyl(B,c[0],c[1],y+14,y+16.4,5,5,20,L.msq,2,3,1,false);dome(B,c[0],c[1],y+16.4,4.9,24,9,L.crown,26,3,1,.14);cyl(B,c[0],c[1],y+21.2,y+23.4,.16,.05,5,L.crown,27,3,1,false);
    const m=[-22,1];prism(B,rect(m[0],m[1],u,w,1.9,1.9),y+10,y+17,L.msq,L.plain,2,3,1);cyl(B,m[0],m[1],y+17,y+27,1.45,1.3,14,L.plain,2,3,1,false);lathe(B,m[0],m[1],[[1.3,y+26.4],[2.2,y+27.6],[2.2,y+28.6]],14,L.crown,1,3,1);cyl(B,m[0],m[1],y+27.6,y+32.5,1,.9,12,L.msq,2,3,1,false);lathe(B,m[0],m[1],[[.9,y+32.4],[1.35,y+33.3],[1.1,y+34.6],[.45,y+36.2],[.06,y+37.8]],12,L.crown,26,3,1);return{}},true);

  // Al Dana amphitheatre: the stage on the straight side of the bowl, rows of steps in an arc round it
  mk('dana',-3264.5,13117,5200,(B,y,S)=>{const f=[.543,.84],u=[.84,-.543],P=(a,b)=>[u[0]*a+f[0]*b,u[1]*a+f[1]*b],R=29; // a along the stage, b towards the audience
    const bx=(a,b,ha,hb,y0,y1,l,t,top)=>{const c=P(a,b);box(B,c[0],c[1],u[0],u[1],ha,hb,y+y0,y+y1,l,t,3,1,false,top)};
    bx(0,-9,19,7.5,-1,1.5,L.plain,31,L.wood);S(rect(...P(0,-9),...u,19,7.5),-1,1.5);
    // side and back walls of ribbed steel, the slanted roof over the stage that reaches out to the public
    const wallS=(a,b,ha,hb,h)=>{bx(a,b,ha,hb,-1,h,L.roofm,R,L.roof);S(rect(...P(a,b),...u,ha,hb),-1,h)};wallS(0,-18,23,1.2,16);wallS(-21.5,-10,1.5,8,14);wallS(21.5,-10,1.5,8,14);
    plate(B,(a,b)=>P(a,b-3),26,17,(a,b)=>y+15+2.2*Math.abs(a)+3.4*Math.max(0,b)+.8*Math.max(0,-b),8,6,1.3,L.roofm,R,31);
    for(const a of[-23.5,23.5])for(const b of[-16,10]){const c=P(a,b),e=P(a*.86,b*.7);strut(B,[c[0],y-.5,c[1]],[e[0],y+17,e[1]],.42,L.crown,R);S(rect(c[0],c[1],...u,.6,.6),-1,6)}
    for(const b of[-12,-7,-2])for(const h of[12.6,13.6]){const c=P(-19,b),e=P(19,b);strut(B,[c[0],y+h,c[1]],[e[0],y+h,e[1]],.09,L.crown,30)}for(const b of[-12,-7,-2])for(let a=-18;a<=18;a+=3)bx(a,b,.22,.22,12,12.5,L.crown,30);
    bx(0,-16.4,9,.15,3.4,11.6,L.crown,31);for(const g of[-1,1]){bx(g*16,-3,2.6,.2,4,11.5,L.crown,31);bx(g*12.6,-2.2,.7,.5,3.5,11.5,L.plain,31)}
    // the steps
    const N=13,W=10,A=1.24;for(let r=0;r<N;r++){const r0=15+r*2.05,r1=r0+2.05,h0=r*.3,h1=(r+1)*.3;for(let k=0;k<W;k++){const a0=-A+k/W*2*A,a1=-A+(k+1)/W*2*A,q=(a,d)=>P(Math.sin(a)*d,Math.cos(a)*d),aisle=k===3||k===7,p0=q(a0,r0),p1=q(a1,r0),p2=q(a1,r1),p3=q(a0,r1),l=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);
        let Q=new Float32Array([...p0,...p1,...p2,...p3]);if(area(Q)<0)Q=rev(Q);flat(B,Q,y+h1,L.concrete,2,3,1);S(Q,-1,h1);const seat=r>3&&!aisle&&r<12;wall(B,p1[0],p1[1],p0[0],p0[1],y+h0-(r?0:1),y+h1,0,l/4,0,.07,seat?L.seat:L.plain,seat?0:3,3,1);wall(B,p0[0],p0[1],p1[0],p1[1],y+h0-(r?0:1),y+h1,0,l/4,0,.07,seat?L.seat:L.plain,seat?0:3,3,1);
        if(r===N-1){wall(B,p3[0],p3[1],p2[0],p2[1],y-1,y+h1+1,0,l/4,0,1.2,L.roofm,R,3,1);wall(B,p2[0],p2[1],p3[0],p3[1],y+h1,y+h1+1,0,l/4,0,.3,L.roofm,R,3,1)}}
      for(const g of[-1,1]){const a=g*A,p=P(Math.sin(a)*r0,Math.cos(a)*r0),q=P(Math.sin(a)*r1,Math.cos(a)*r1),o=g>0?[p,q]:[q,p];wall(B,...o[0],...o[1],y-1,y+h1,0,.5,0,1,L.plain,3,3,1);wall(B,...o[1],...o[0],y-1,y+h1,0,.5,0,1,L.plain,3,3,1)}}
    // lamps on two masts behind the last row
    for(const a of[-.8,.8]){const c=P(Math.sin(a)*43.4,Math.cos(a)*43.4);cyl(B,c[0],c[1],y-.5,y+19,.34,.2,8,L.crown,R,3,1,false);for(let k=-2;k<=2;k++){const d=[c[0]+u[0]*k*.8,c[1]+u[1]*k*.8];box(B,d[0]-f[0]*.3,d[1]-f[1]*.3,u[0],u[1],.34,.14,y+17.6,y+18.5,L.crown,30,3,1)}S(rect(c[0],c[1],...u,.4,.4),-1,19)}
    return{}},true);

  // Lost Paradise of Dilmun: the towers and slides of the water park
  mk('dilmun',-4010,15655,3500,(B,y,S)=>{const SL=[[0,0,14,28],[9,-3,16,27],[-7,6,11,26]];for(const[x,z,h,c]of SL){for(const[a,b]of[[-2,-2],[2,-2],[2,2],[-2,2]]){box(B,x+a,z+b,1,0,.2,.2,y-.5,y+h+2.8,L.wood,0,3,1)}box(B,x,z,1,0,2.4,2.4,y+h-.3,y+h,L.wood,0,3,1,true);lathe(B,x,z,[[3.6,y+h+2.6],[1.8,y+h+3.9],[.1,y+h+4.9]],4,L.wood,23,3,1);S(rect(x,z,1,0,2.2,2.2),-1,h+3);for(let k=0;k<h*2.2;k++)box(B,x+3.1,z-2+k/(h*2.2)*4,0,1,.14,.9,y+k/2.2,y+k/2.2+.12,L.wood,0,3,1);
        let p=null;const turns=1.6,n=30;for(let k=0;k<=n;k++){const t=k/n,a=t*turns*6.283+x,r=6.5+t*3,q=[x-8+Math.cos(a)*r*(t<.06?t/.06:1)+(t<.06?8*(1-t/.06):0),y+h-.2-(h-1)*t,z-4+Math.sin(a)*r*(t<.06?t/.06:1)+(t<.06?4*(1-t/.06):0)];if(p)strut(B,p,q,.85,L.crown,c);if(k%5===2)cyl(B,q[0],q[2],y-.5,q[1]-.6,.16,.16,6,L.crown,0,3,1,false);p=q}}return{}},true);
}
