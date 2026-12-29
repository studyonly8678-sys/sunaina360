import {Sculpt,lerp,ss,clamp,rnd,n3,hex} from './sculpt-core.mjs';
const mix=(a,b,t)=>a.map((v,i)=>i<3?lerp(v,b[i],t):v);
// قطط: أسد، لبؤة، نمر، فهد — نفس التشريح بنسب مختلفة
export function cat(name,o){
  const p={ky:1,kz:1,kx:1,kr:1,waist:1,chest:1,leg:1,paw:1,neck:[.185,.13],head:1,hy:1.08,hz:.87,col:'#b58c58',pale:'#dcc7a2',male:0,ear:1,muz:1,tail:1,tailR:1,belly:1,...o};
  const S=new Sculpt(name,{H:1.1*p.ky,k:.05*p.kr,cell:.0095*p.ky,cells:{jaw:.0045*p.head},soft:.045*p.kr,col:p.col,fur:.6,lods:p.lods||[7600,2200,640],share:{jaw:.13},aoR:.34*p.ky,wc:1.3});
  const kx=p.kx,ky=p.ky,kz=p.kz,r=p.kr,lg=p.leg,W=(x,y,z)=>[x*kx,y*ky,z*kz],hs=p.head,H0=[0,p.hy*ky,p.hz*kz],hp=(x,y,z)=>[x*hs,H0[1]+y*hs,H0[2]+z*hs*(z>.2?lerp(1,p.muz,clamp((z-.2)/.12)):1)];
  // الهيكل
  const J={body:W(0,.82,-.02),pelvis:W(0,.86,-.40),chest:W(0,.86,.22),neck1:[0,.93*ky,.54*kz],head:H0,t1:W(0,.89,-.77),t2:W(0,.70,-.93),t3:W(0,.50,-.985),t4:W(0,.32,-.965),te:W(0,.17,-.90)};
  J.neck2=[0,lerp(J.neck1[1],H0[1],.5)+.01,lerp(J.neck1[2],H0[2],.5)];
  S.bone('body',null,J.body).bone('pelvis','body',J.pelvis).bone('chest','body',J.chest).bone('neck1','chest',J.neck1).bone('neck2','neck1',J.neck2).bone('head','neck2',J.head).bone('jaw','head',hp(0,-.045,.085)).bone('earL','head',hp(.098,.112,.012)).bone('earR','head',hp(-.098,.112,.012))
   .bone('t1','pelvis',J.t1).bone('t2','t1',J.t2).bone('t3','t2',J.t3).bone('t4','t3',J.t4);
  S.chain('torso',['pelvis','body','chest'],[W(0,.86,-1),W(0,.86,-.26),W(0,.86,.10),W(0,.86,.9)],.42);
  S.chain('neck',['chest','neck1','neck2','head'],[[0,.88*ky,.34*kz],J.neck1,J.neck2,H0,[0,H0[1]+.02,H0[2]+.2]],.45);
  S.chain('tail',['pelvis','t1','t2','t3','t4'],[W(0,.88,-.62),J.t1,J.t2,J.t3,J.t4,J.te],.4);
  const tk=[.036,.028,.022,.0175,.013].map(v=>v*p.tailR);
  // الجذع
  const c=p.chest,w=p.waist;
  S.ell('torso',W(0,.80,.24),[.172*kx*c,.222*ky*c,.40*kz],{k:.07*r});
  S.ell('torso',W(0,.75,.49),[.13*kx*c,.18*ky*c,.17*kz],{k:.08*r});
  S.cap('torso',W(0,1.0,.36),W(0,.98,.02),.06*r,.052*r,{k:.09*r});
  S.cap('torso',W(0,.835,.05),W(0,.855,-.50),.165*r*w,.142*r*w,{s:[.86,1,1],k:.09*r});
  S.ell('torso',W(0,lerp(.79,.715,p.belly),-.08),[.13*kx*w,.12*ky,.34*kz],{k:.08*r});
  S.cap('torso',W(0,.965,.1),W(0,.955,-.52),.048*r,.048*r,{k:.08*r});
  S.ell('torso',W(0,.865,-.60),[.13*kx,.132*ky,.20*kz],{k:.08*r});
  S.both(s=>S.ell('torso',W(s*.065,.85,-.70),[.072*kx,.105*ky,.105*kz],{k:.06*r}));
  // الرقبة
  S.cap('neck',[0,.90*ky,.46*kz],[0,H0[1]-.005,H0[2]-.01],p.neck[0]*r,p.neck[1]*hs,{s:[.86,1,1],k:.09*r});
  S.cap('neck',[0,.80*ky,.54*kz],[0,H0[1]-.075*hs,H0[2]+.02],.115*r,.085*hs,{k:.08*r,s:[.9,1,1]});
  S.both((s,n)=>{ // الأرجل
    const F=[W(s*.135,.80,.50),W(s*.146,.575,.42),W(s*.131,.235,.49),W(s*.131,.075,.52)],Hh=[W(s*.10,.82,-.60),W(s*.135,.54,-.43),W(s*.121,.285,-.717),W(s*.121,.065,-.645)];
    ['u','l','f','p'].forEach((q,i)=>{S.bone('F'+n+q,i?'F'+n+'ulfp'[i-1]:'chest',F[i]);});['u','l','f','p'].forEach((q,i)=>S.bone('H'+n+q,i?'H'+n+'ulfp'[i-1]:'pelvis',Hh[i]));
    S.chain('F'+n,['chest','F'+n+'u','F'+n+'l','F'+n+'f','F'+n+'p'],[W(s*.10,1.02,.36),...F,W(s*.131,.03,.66)],.3);S.chain('H'+n,['pelvis','H'+n+'u','H'+n+'l','H'+n+'f','H'+n+'p'],[W(s*.07,.96,-.62),...Hh,W(s*.121,.03,-.50)],.3);
    const f='F'+n,h='H'+n,m=.05*r;
    S.ell(f,W(s*.118,.88,.43),[.052*kx,.165*ky,.105*kz],{rot:[-16,0,s*-5],k:.07*r});
    S.ell(f,W(s*.128,.765,.535),[.058*kx,.088*ky,.078*kz],{k:.06*r});
    S.cap(f,W(s*.138,.775,.52),W(s*.147,.585,.425),.084*r*lg,.062*r*lg,{k:m});
    S.cap(f,W(s*.134,.80,.35),W(s*.147,.605,.385),.07*r*lg,.043*r*lg,{k:m});
    S.cap(f,W(s*.147,.565,.43),W(s*.132,.245,.488),.061*r*lg,.040*r*lg,{k:.04*r});
    S.ell(f,W(s*.15,.475,.442),[.05*kx*lg,.105*ky,.056*kz*lg],{k:.04*r});
    S.ell(f,W(s*.131,.225,.494),[.040*r*lg,.046*ky,.042*r*lg],{k:.025*r});
    S.cap(f,W(s*.131,.22,.49),W(s*.131,.08,.52),.038*r*lg,.041*r*lg,{k:.025*r});
    const pw=p.paw*r,py=.044*pw,px=s*.131*kx,pz=.52*kz;
    S.ell(f,[px,py,pz+.045*pw],[.054*pw,.044*pw,.082*pw],{k:.03*r});
    for(const i of[-1.5,-.5,.5,1.5])S.ell(f,[px+i*.0265*pw,.034*pw,pz+(Math.abs(i)>1?.092:.112)*pw],[.0165*pw,.03*pw,.034*pw],{k:.009*r});
    S.ell(h,W(s*.112,.705,-.565),[.07*kx*lerp(1,lg,.6),.20*ky,.16*kz],{rot:[10,0,0],k:.07*r});
    S.cap(h,W(s*.105,.80,-.54),W(s*.135,.555,-.435),.10*r*lerp(1,lg,.7),.062*r*lg,{k:m});
    S.cap(h,W(s*.095,.78,-.735),W(s*.127,.475,-.60),.066*r*lg,.034*r*lg,{k:m});
    S.cap(h,W(s*.135,.545,-.44),W(s*.122,.31,-.69),.058*r*lg,.031*r*lg,{k:.035*r});
    S.ell(h,W(s*.131,.455,-.555),[.038*r*lg,.095*ky,.045*r*lg],{rot:[42,0,0],k:.04*r});
    S.ell(h,W(s*.121,.283,-.725),[.026*r*lg,.038*ky,.031*r*lg],{k:.02*r});
    S.cap(h,W(s*.121,.28,-.715),W(s*.121,.075,-.65),.029*r*lg,.033*r*lg,{k:.022*r});
    const qx=s*.121*kx,qz=-.645*kz;S.ell(h,[qx,.040*pw,qz+.04*pw],[.047*pw,.040*pw,.08*pw],{k:.028*r});
    for(const i of[-1.5,-.5,.5,1.5])S.ell(h,[qx+i*.0235*pw,.031*pw,qz+(Math.abs(i)>1?.088:.105)*pw],[.015*pw,.027*pw,.031*pw],{k:.009*r});
  });
  // الذيل
  const tl=[J.t1,J.t2,J.t3,J.t4,J.te];S.cap('tail',W(0,.89,-.66),J.t1,tk[0]*1.5,tk[0],{k:.04*r});for(let i=0;i<4;i++)S.cap('tail',tl[i],tl[i+1],tk[i],tk[i+1],{k:.02*r});
  // الرأس
  const K=hs*.05,ell=(c,q,x={})=>S.ell('head',hp(...c),q.map(v=>v*hs),{k:K,fur:.35,...x}),cap=(a,b,q,z,x={})=>S.cap('head',hp(...a),hp(...b),q*hs,z*hs,{k:K,fur:.35,...x}),pale=p.pale,cream='#e9dcc0',dk='#20140d';
  ell([0,.032,.075],[.108,.10,.135]);ell([0,.072,.145],[.08,.05,.085]);
  cap([0,.058,.19],[0,.028,.325],.050,.037,{k:.04*hs,s:[1.05,1,1]});
  S.both(s=>{cap([s*.036,-.014,.25],[s*.031,-.026,.327],.048,.041,{k:.025*hs,col:'#d8c39c',fur:.15,pk:.016*hs});
    ell([s*.078,-.018,.095],[.05,.072,.082],{k:.05*hs});cap([s*.053,-.052,.205],[s*.043,-.063,.316],.026,.027,{k:.028*hs,col:'#c9ab7c',fur:.15,pk:.014*hs});cap([s*.056,-.082,.20],[s*.040,-.092,.318],.006,.007,{k:.012*hs,col:'#2a1a14',fur:0,pk:.004*hs,cw:2});cap([s*.094,.018,.10],[s*.062,.018,.20],.030,.024,{k:.035*hs});
    cap([s*.032,.088,.205],[s*.082,.076,.18],.017,.013,{k:.022*hs});                                    // حاجب
    ell([s*.062,.050,.222],[.025,.0165,.03],{sub:1,k:.012*hs,col:dk,pk:.005*hs,fur:0,rot:[0,s*24,s*-12]});    // تجويف العين
    cap([s*.045,.030,.232],[s*.078,.034,.205],.0125,.011,{k:.012*hs,col:'#d9c39c',pk:.006*hs,fur:.1});         // جفن سفلي فاتح
    cap([s*.040,.0665,.232],[s*.080,.0685,.200],.0115,.010,{k:.012*hs,col:'#8a673e',pk:.006*hs,fur:.1});       // جفن علوي
    // الأذن
    const e=p.ear;S.ell('ear'+(s>0?'L':'R'),hp(s*.113,.136*lerp(1,e,.3),.004),[.037*hs*e,.043*hs*e,.019*hs],{rot:[-10,s*30,s*-34],k:.022*hs,col:p.earCol||p.col,fur:.35});
    S.ell('ear'+(s>0?'L':'R'),hp(s*.119,.139*lerp(1,e,.3),.026),[.026*hs*e,.031*hs*e,.020*hs],{rot:[-10,s*30,s*-34],sub:1,k:.010*hs,col:'#cbb189',pk:.006*hs,fur:.5});
    S.cap('ear'+(s>0?'L':'R'),hp(s*.080,.088,.0),hp(s*.108,.122,.002),.034*hs,.027*hs*e,{k:.03*hs,col:p.earCol||p.col,fur:.45});S.eye('head',hp(s*.0595,.0495,.2015),.0215*hs,[s*.42,.02,.9],p.eye||'#c08a2a')});
  ell([0,.006,.354],[.037,.024,.020],{k:.010*hs,col:'#3d2620',pk:.003*hs,fur:0,cw:9});cap([0,.019,.335],[0,.022,.312],.022,.018,{k:.014*hs,col:'#7a5238',pk:.006*hs,fur:.1});
  S.both(s=>ell([s*.019,-.001,.372],[.0095,.0075,.012],{sub:1,k:.006*hs,col:'#120a08',pk:.003*hs,fur:0,rot:[0,s*25,s*20]}));
  cap([0,-.012,.375],[0,-.060,.362],.0055,.0055,{sub:1,k:.008*hs,col:dk,pk:.0035*hs,fur:0,cw:3});
  // سقف الفم
  S.ell('head',hp(0,-.140,.245),[.060*hs,.078*hs,.150*hs],{sub:1,k:.012*hs,col:'#5b2a28',pk:.006*hs,fur:0});
  S.group('jaw',()=>{const q=(a,b,x,z,o={})=>S.cap('jaw',hp(...a),hp(...b),x*hs,z*hs,{k:.02*hs,fur:.25,...o});
    S.both(s=>{q([s*.058,-.055,.075],[s*.034,-.092,.20],.029,.025);q([s*.034,-.092,.20],[s*.014,-.094,.298],.024,.020,{col:'#d6c4a0'})});q([0,-.096,.18],[0,-.096,.295],.025,.020,{col:'#dccbaa'});
    S.ell('jaw',hp(0,-.096,.308),[.028*hs,.024*hs,.022*hs],{k:.02*hs,col:'#e9ddc4',fur:.3});
    S.ell('jaw',hp(0,-.022,.25),[.10*hs,.0525*hs,.2*hs],{sub:1,k:.01*hs,col:'#4a1f1f',pk:.004*hs,fur:0});
    S.ell('jaw',hp(0,-.071,.235),[.022*hs,.010*hs,.075*hs],{k:.006*hs,col:'#b5605c',pk:.004*hs,fur:0})});
  const iv='#efe6cf';S.both(s=>{S.cone('head',hp(s*.030,-.040,.330),hp(s*.030,-.092,.335),.0098*hs,iv,{bend:[0,0,-.008*hs]});S.cone('jaw',hp(s*.022,-.085,.314),hp(s*.022,-.046,.322),.008*hs,iv,{bend:[0,0,-.006*hs]});
    for(const i of[0,1])S.cone('head',hp(s*(.038+i*.008),-.050,.27-i*.045),hp(s*(.038+i*.008),-.074,.27-i*.045),.008*hs,iv);S.cone('head',hp(s*.007,-.046,.341),hp(s*.007,-.062,.342),.005*hs,iv);S.cone('head',hp(s*.017,-.046,.338),hp(s*.017,-.066,.339),.0055*hs,iv)});
  const pc=hex(pale),bk=hex(p.back||'#94703f');
  S.tint=(x,y,z,n,col)=>{const Y=y/ky,Z=z/kz;let c=col;const isH=z>H0[2]-.02*hs&&y>H0[1]-.16*hs;
    if(!isH){const un=ss(.15,-.75,n[1])*ss(.42,.60,Y)*(1-ss(.62,.8,Math.abs(Z-.05)));c=mix(c,pc,un*.75);
      const inr=ss(-.15,-.8,n[0]*Math.sign(x))*ss(.95,.6,Y);c=mix(c,pc,inr*.55);const top=ss(.45,.95,n[1])*ss(.86,.98,Y);c=mix(c,bk,top*.35);
      if(Y<.05&&n[1]<-.6)c=mix(c,hex('#3a2a22'),.85)}
    else{const lx=Math.abs(x)/hs,ly=(y-H0[1])/hs,lz=(z-H0[2])/hs;c=mix(c,hex(cream),ss(.036,.0,Math.hypot(lx-.056,(ly-.016)*1.5,lz-.222))*.6);c=mix(c,hex(p.brow||'#a87f4b'),ss(.055,.02,lx)*ss(.02,.06,ly)*ss(.13,.2,lz)*.5)}
    const nn=(n3(x*9,y*9,z*9)-.5)*.10+(n3(x*31,y*31,z*31)-.5)*.07;return[c[0]*(1+nn),c[1]*(1+nn),c[2]*(1+nn*1.1),c[3]]};
  // خصلة الذيل
  if(p.tuft!==0)S.hair(p.tuft||70,(x,y,z)=>{if(z>-.7*kz||y>.33*ky)return null;const t=ss(.33*ky,.17*ky,y);return{dir:[(rnd()-.5)*.5,-1,.35+(rnd()-.5)*.4],len:(.07+.08*rnd())*ky*(1.2-.3*t),wd:.022*ky,g:.2,col:mix(hex('#3a2517'),hex('#1d120b'),rnd()),ao:.8+.2*rnd()}});
  // اللبدة
  if(p.male){const A=hex('#b98b50'),B=hex('#7d5530'),C=hex('#3b2617'),Dk=hex('#1f140d');
    S.hair(p.maneN||2500,(x,y,z,n)=>{const lx=x/hs,ly=(y-H0[1])/hs,lz=(z-H0[2])/hs;if(Math.abs(x)>.24||z<.17)return null;
      // حدود الوجه: حلقة من الجبهة إلى الخدين إلى تحت الفك
      const ang=Math.atan2(Math.abs(lx),ly-.005),face=lz-(.058-.030*ss(.2,.9,ang)+.022*ss(.9,1.6,ang)+.055*ss(1.9,2.8,ang));const edge=face>0;if(face>.045||(edge&&rnd()<face/.05))return null;
      if(Math.hypot(Math.abs(lx)-.113,ly-.136,lz-.012)<.045)return null;            // الأذن تبقى ظاهرة
      const back=ss(.86,.30,z),low=ss(1.02,.60,y);const bottom=.47+.18*ss(.62,.42,z);if(y<bottom)return null;
      if(z<.42&&y<.80)return null;if(z<.30&&rnd()<ss(.30,.14,z))return null;
      const near=ss(-.11,0,face),rr=Math.hypot(lx,ly)||1,ro=[lx/rr,ly/rr],L=lerp(lerp(.145,.27,ss(0,.35,back))*lerp(1,1.22,low),lerp(.165,.235,ss(.3,1.4,ang)),near)*lerp(1,.6,ss(.40,.15,z))*(.75+.5*rnd());
      const out=lerp(.60,.40,back),dir=[n[0]*out+(rnd()-.5)*.28,n[1]*out*.7-lerp(.30,.85,low)-.12+(rnd()-.5)*.22,n[2]*out*.6-lerp(.55,.72,1-low)*lerp(.55,1,ss(.5,-.3,n[2]))+(rnd()-.5)*.25];
      if(edge)return{dir:[n[0]*.35+ro[0]*.25+(rnd()-.5)*.2,n[1]*.3-.18+ro[1]*.2,-.9],len:.055+.045*rnd(),wd:.022,g:.2,col:mix(A,hex(p.col),.3+.5*rnd()),ao:.95};
      const nd=[ro[0]*1.0+(rnd()-.5)*.22,ro[1]*.95-.22+(rnd()-.5)*.2,-.42+(rnd()-.5)*.2];for(let i=0;i<3;i++)dir[i]=lerp(dir[i],nd[i],near*.9);
      if(ly>.09&&lz>-.08){dir[1]+=.45;dir[2]-=.30}
      let t=clamp(back*.55+low*.55+(rnd()-.5)*.42),col=t<.4?mix(A,B,t/.4):t<.78?mix(B,C,(t-.4)/.38):mix(C,Dk,(t-.78)/.22);col=mix(col,A,near*.72);const v=.82+.36*rnd();
      return{dir,len:L,wd:lerp(.030,.044,rnd()),g:.30+.25*rnd(),col:col.map(q=>q*v),ao:lerp(.72,1,rnd())}})}
  S.info={head:hs,mouth:hp(0,-.075,.33).map(v=>+v.toFixed(3)),belly:+(.56*ky).toFixed(3),half:+(.17*kx).toFixed(3),H0:H0.map(v=>+v.toFixed(4)),kind:'cat'};
  return S}
export const CATS={
  lion:()=>cat('lion',{male:1,lods:[9000,2400,700],earCol:'#7d5e3a',head:1.07,hy:1.10,hz:.86,chest:1.07,leg:1.12,paw:1.12,kr:1.03,maneN:3500}),
  lioness:()=>cat('lioness',{ky:.94,kz:.95,kx:.90,kr:.90,neck:[.150,.112],head:.90,hy:1.10,hz:.90,col:'#bb925e',earCol:'#8a6841',lods:[7600,2200,640],paw:.95}),
  leopard:()=>cat('leopard',{ky:.62,kz:.72,kx:.66,kr:.64,neck:[.150,.112],head:.66,hy:1.12,hz:.86,col:'#c79a56',pale:'#efe4cd',back:'#b07d38',muz:.86,lods:[4600,1300,420],tuft:0,tailR:1.25,eye:'#b5a03a',brow:'#c0914c',belly:.7}),
  cheetah:()=>cat('cheetah',{ky:.74,kz:.70,kx:.56,kr:.56,waist:.82,chest:1.02,leg:.80,paw:.86,neck:[.140,.110],head:.60,hy:1.17,hz:.83,col:'#cfa362',pale:'#f0e6d2',back:'#bd8c48',muz:.74,ear:.9,lods:[4600,1300,420],tuft:0,tailR:1.2,eye:'#b9772a',brow:'#c99b57',belly:.1})
};
