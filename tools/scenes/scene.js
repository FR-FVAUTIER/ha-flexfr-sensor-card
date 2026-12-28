// Capteurs en 3D. Mêmes matières et même rendu que la carte lumière.
// #strip-<k> : la pièce du bandeau ; #obj-<k> : l'objet de la pastille.
// Portes et fenêtres : N images de l'ouverture, l'une sous l'autre. Pièces floues : salon, chambre, bain, cuisine.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
const sc=new T.Scene();
const [mode,K]=location.hash.slice(1).split('-');const STRIP=mode=='strip',FOND=['salon','chambre','bain','cuisine'].includes(K),PIECE=STRIP||FOND;
const M=(c,o={})=>new T.MeshLambertMaterial({color:c,...o});
const m={mur:M('#efe9e1'),sol:M('#e2d8cb'),clair:M('#f7f3ed'),camel:M('#c79a6b'),assise:M('#d0a578'),bois:M('#d9bd97'),trait:M('#7a6c5d'),lin:M('#ebe3d8'),sauge:M('#a9b5a0'),wood:M('#d9bd97'),white:M('#f7f3ed'),dark:M('#7a6c5d'),brass:M('#c8a878')};
m.mur.color.set({door:'#b3c3c9',window:'#ecdcae',motion:'#bdbda0',salon:'#efe9e1',chambre:'#ecdcae',bain:'#efe9e1',cuisine:'#cfdad8'}[K]||'#fff');
const add=(g,mat,x,y,z,p=sc)=>{const o=new T.Mesh(g,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
const box=(w,h,d,mat,x,y,z,r=.06,p=sc)=>add(new RoundedBoxGeometry(w,h,d,6,Math.min(r,w/2.01,h/2.01,d/2.01)),mat,x,y+h/2,z,p);
const cyl=(a,b,h,mat,x,y,z,p=sc)=>add(new T.CylinderGeometry(a,b,h,72),mat,x,y+h/2,z,p);
const sph=(r,mat,x,y,z,p=sc)=>add(new T.SphereGeometry(r,48,32),mat,x,y,z,p);
const lathe=(pts,mat,x,y,z)=>add(new T.LatheGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p,0)),false,'centripetal').getPoints(60).map(p=>new T.Vector2(Math.max(0,p.x),p.y)),96),mat,x,y,z);
const glow=[];const lit=(c,k,o={})=>{const x=M(c,o);x.userData.k=k;glow.push(x);return x};
const abat=(a,b,h,x,y,z)=>add(new T.CylinderGeometry(a,b,h,96,1,true),lit('#fbf4e8',.72,{side:T.DoubleSide}),x,y+h/2,z);
let bulb,jit=.2,through=1.6,P=11,cy=2.4;
if(PIECE&&!['door','window','chambre','capteur'].includes(K)){box(60,20,.4,m.mur,0,-3,-1.7,.01);if(1)box(60,.4,20,m.sol,0,-.4,8.5,.01)}
const coussin=(w,h,t,mat,x,y,z,rx=0,rz=0)=>{const g=new T.BoxGeometry(w,h,1,28,28,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)*2/w,v=p.getY(i)*2/h,e=Math.max(0,(1-u**4)*(1-v**4))**.45,c=1-.05*(1-u*u*v*v);p.setXYZ(i,p.getX(i)*c,p.getY(i)*c,Math.sign(p.getZ(i))*(.03+t/2*e))}g.computeVertexNormals();const o=add(g,mat,x,y,z);o.rotation.set(rx,0,rz);return o};
const chene=()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),t=['#c79c6c','#d0a878','#bd9161','#cba070'];for(let k=0;k<4;k++)for(let q=-1;q<2;q++){x.fillStyle=t[(k*3+q*2+8)%4];x.fillRect(q*256+k*70,k*64,254,63)}const o=new T.CanvasTexture(c);o.colorSpace=T.SRGBColorSpace;o.wrapS=o.wrapT=T.RepeatWrapping;o.repeat.set(16,14);o.anisotropy=8;return o};
let leaf=()=>{},N=1;
const grp=(x,y,z,rx=0,ry=0,rz=0,p=sc)=>{const g=new T.Group();g.position.set(x,y,z);g.rotation.set(rx,ry,rz);p.add(g);return g};
const terre=M('#a9553a'),chene2=M('#d6b283'),noir=M('#2f2d2b'),blanc=M('#faf8f4'),sauge2=M('#93a287');
const verre=(o=.3,c='#e6efef')=>M(c,{transparent:true,opacity:o,depthWrite:false});
const feuilles=(x,y,z,n,s,mat)=>{let g=11;const h=()=>(g=(g*16807)%2147483647)/2147483647;for(let i=0;i<n;i++){const a=i*2.4,t=.35+.65*h(),L=s*(.7+.5*h()),b=new T.Vector3(x,y,z),e=new T.Vector3(x+Math.cos(a)*L*(1-t*.6),y+L*t*1.3,z+Math.sin(a)*L*(1-t*.6)*.7),c=b.clone().lerp(e,.6).add(new T.Vector3(0,L*.25,0));add(new T.TubeGeometry(new T.QuadraticBezierCurve3(b,c,e),10,.012,5),sauge2,0,0,0);const f=sph(.15*s,mat,e.x,e.y,e.z);f.scale.set(1,.18,.55);f.rotation.set(.5*h(),-a,-.5+h())}};
const parquet=(c='#fff')=>{const s=add(new T.PlaneGeometry(60,20),new T.MeshLambertMaterial({map:chene(),color:c}),0,.004,8.3);s.rotation.x=-Math.PI/2};
const plinthe=(a,b)=>box(b-a,.2,.06,blanc,(a+b)/2,0,-1.47,.01);

// petit capteur blanc posé sur un cadre
const puce=(x,y,z,p)=>{box(.1,.26,.06,blanc,x,y,z,.03,p)};
const D_W=1.6,D_H=3.3;
const porte=(x,y,z)=>{const g=grp(x,y,z);const F=.13;for(const s of[-1,1])box(F,D_H+F,.3,blanc,s*(D_W/2+F/2),0,0,.02,g);box(D_W+2*F,F,.3,blanc,0,D_H,0,.02,g);
 const l=grp(-D_W/2,0,.08,0,0,0,g),p=M('#c79c69'),q=M('#b98d5b');box(D_W-.02,D_H-.03,.09,p,D_W/2,.015,0,.02,l);
 for(const s of[-1,1]){for(let i=0;i<4;i++)box(D_W-.44,.6,.03,q,D_W/2,.24+i*.75,s*.042,.02,l)}
 for(const s of[-1,1]){const c=cyl(.05,.05,.06,noir,D_W-.16,1.58,s*.07,l);c.rotation.x=Math.PI/2;box(.3,.045,.04,noir,D_W-.27,1.59,s*.12,.02,l)}
 puce(D_W-.13,D_H-.42,.07,l);puce(D_W/2+.07,D_H-.42,.17,g);leaf=t=>l.rotation.y=-t*1.22;N=STRIP?5:7};
const W_W=2.2,W_H=2.1;
const fenetre=(x,y,z)=>{const g=grp(x,y,z);const F=.12;for(const s of[-1,1])box(F,W_H+2*F,.3,blanc,s*(W_W/2+F/2),-F,0,.02,g);for(const yy of[-F,W_H])box(W_W+2*F,F,.3,blanc,0,yy,0,.02,g);box(W_W+.6,.09,.5,chene2,0,-F-.09,.12,.02,g);
 const ls=[-1,1].map(s=>{const l=grp(s*W_W/2,0,.08,0,0,0,g),w=W_W/2-.01,c=-s*w/2;for(const q of[0,1])box(.1,W_H-.02,.08,blanc,-s*(q?w-.05:.05),.01,0,.015,l);for(const yy of[.01,W_H*.62,W_H-.11])box(w,yy==W_H*.62?.05:.1,.08,blanc,c,yy,0,.015,l);const v=box(w-.16,W_H-.18,.015,verre(.2,'#eef5f7'),c,.09,0,.005,l);v.castShadow=false;if(s>0){box(.035,.3,.06,noir,-w+.05,W_H*.42,.07,.015,l);puce(-w+.05,W_H-.45,.07,l)}else puce(w-.05,W_H-.45,.07,l);return[l,s]});
 leaf=t=>ls.forEach(([l,s])=>l.rotation.y=s*t*(s>0?1.12:.95));N=STRIP?5:7};
const dehors=(x,y,w,h)=>{box(w,h,.1,M('#c4dbe4'),x,y,-4.6,.01).receiveShadow=false;const v=[M('#8ea57f'),M('#a3b690'),M('#7f9873')];for(let i=0;i<9;i++){const b=sph(.55+.2*((i*7)%3),v[i%3],x-w/2+i*w/8,y+.15+.18*((i*5)%3),-3.6-.2*(i%2));b.scale.y=.95;b.receiveShadow=false}};
// mur percé : x centre, a largeur, y0..y1 hauteur du trou
const mur=(x,a,y0,y1)=>{box(30,20,.3,m.mur,x-a/2-15,-3,-1.6,.001);box(30,20,.3,m.mur,x+a/2+15,-3,-1.6,.001);box(a+.02,10,.3,m.mur,x,y1,-1.6,.001);if(y0>0)box(a+.02,y0+3,.3,m.mur,x,-3,-1.6,.001);box(60,.4,10,m.sol,0,-.4,3.55,.01)};
// détecteur de mouvement : coque ronde, lentille à facettes
const pir=(x,y,z,s,g0=sc)=>{const g=grp(x,y,z,.12,-.3,0,g0);g.scale.setScalar(s);const c=add(new T.CylinderGeometry(.5,.54,.34,96),blanc,0,0,0,g);c.rotation.x=Math.PI/2;const t=add(new T.TorusGeometry(.4,.03,16,96),M('#d9d5cd'),0,0,.17,g);
 const l=add(new T.IcosahedronGeometry(.38,4),new T.MeshPhongMaterial({color:'#f1efe9',flatShading:true,shininess:60,specular:'#555'}),0,0,.17,g);l.scale.z=.72;return g};

const salon=()=>{const terre=M('#a44e35'),terre2=M('#ae5a40'),noir=M('#2b2a29'),ecran=M('#1b1b1e'),paille=M('#cfab7a'),blanc=M('#fbfaf7');
 const sol=add(new T.PlaneGeometry(60,20),new T.MeshLambertMaterial({map:chene()}),0,.004,8.3);sol.rotation.x=-Math.PI/2;box(60,.2,.06,M('#b08a62'),0,0,-1.48,.01);
 // canapé housse, tombant jusqu'au sol
 const X=1.95;box(4.2,.72,1.9,terre,X,.06,.25,.1);box(4.2,1.5,.42,terre,X,.06,-.75,.16);for(const s of[-1,1])box(.42,1.22,1.95,terre,X+s*2.02,.06,.27,.15);
 for(const s of[-1,1])box(1.8,.34,1.6,terre2,X+s*.9,.7,.42,.15);
 for(const[x,z,a]of[[-1.2,-.3,.05],[0,-.26,-.03],[1.2,-.3,-.05]])coussin(1.3,1.12,.5,terre2,X+x,1.52,z,-.2,a);coussin(.95,.85,.42,m.clair,X-1.05,1.4,.22,-.28,.2);
 // baie coulissante, volet roulant baissé
 const F=2.75,G=2.32;box(3.1,1.62,.1,blanc,F,G,-1.47,.03);for(const s of[-1,1]){box(1.42,1.36,.05,M('#8f948f'),F+s*.74,G+.13,-1.42,.01);for(let i=0;i<11;i++)box(1.3,.105,.04,M('#d3d4ce'),F+s*.74,G+.16+i*.118,-1.385,.02);for(const q of[-1,1])box(.08,1.46,.07,blanc,F+s*.74+q*.7,G+.08,-1.37,.02)}
 // table basse
 box(2.1,.12,1.1,M('#dcb988'),5.15,.78,1.3,.02);for(const x of[4.16,6.14]){for(const z of[.82,1.78])box(.05,.78,.05,noir,x,0,z,.01);box(.05,.05,1,noir,x,.0,1.3,.01)}for(const z of[.82,1.78])box(2,.05,.05,noir,5.15,.73,z,.01);
 // malle tressée
 box(1.25,.72,.7,paille,5.0,0,-1,.06);box(1.31,.14,.76,M('#d9b98b'),5.0,.7,-1,.05);for(let i=1;i<7;i++)box(1.27,.02,.72,M('#b58f5e'),5.0,i*.1,-1,.01);
 // pampas dans un grand vase ambré
 const vx=6.75,vz=-.85;lathe([[0,0],[.3,.01],[.33,.2],[.33,.85],[.27,1],[.19,1.08],[.21,1.16]],M('#a87f45',{transparent:true,opacity:.72}),vx,0,vz);
 const tiges=[],plumes=[];let g=7;const h=()=>(g=(g*16807)%2147483647)/2147483647;
 for(let i=0;i<15;i++){const a=i*2.4,e=.16+.44*h(),H=2.2+.65*h(),q=t=>new T.Vector3(vx+Math.cos(a)*e*t*t*1.25,.3+(H-.3)*t,vz+Math.sin(a)*e*t*t*.5);tiges.push(new T.TubeGeometry(new T.CatmullRomCurve3([0,.3,.6,1].map(q)),16,.009,5));
  for(let k=0;k<85;k++){const t=.55+.45*k/85,b=q(t),w=h()*6.28,l=.2*Math.sin(Math.PI*Math.min(1,(1.06-t)/.51))+.05,d=new T.Vector3(Math.cos(w)*l*.62,l*1.15,Math.sin(w)*l*.62);plumes.push(new T.TubeGeometry(new T.QuadraticBezierCurve3(b,b.clone().addScaledVector(d,.6),b.clone().add(d).add(new T.Vector3(0,-.05,0))),4,.008,3))}}
 add(mergeGeometries(tiges),M('#c2a06d'),0,0,0);add(mergeGeometries(plumes),M('#e3c49a'),0,0,0);
 // meuble télé à casiers, téléviseur
 const u=8.75;box(2.9,.07,.8,blanc,u,.72,-.95,.01);box(2.9,.07,.8,blanc,u,.04,-.95,.01);box(2.9,.7,.04,m.lin,u,.06,-1.33,.01);for(let i=0;i<4;i++)box(.07,.7,.8,blanc,u-1.415+i*.943,.06,-.95,.01);for(const i of[0,1])box(.62,.38,.5,paille,u-.943+i*.943,.11,-.9,.07);
 box(2.5,1.42,.07,ecran,u+.1,.92,-1,.03);for(const q of[-.8,.8])box(.05,.14,.4,noir,u+.1+q,.79,-1,.01);
 // enceinte Devialet sur son bras mural : coque ovoïde, grand haut-parleur latéral bombé, petit disque à l'avant
 const D=new T.Group(),gris=M('#8d8b88'),clair=M('#c9c7c3');D.position.set(7.6,3.12,-.8);D.rotation.y=.62;D.scale.setScalar(1.22);sc.add(D);
 const coque=sph(.33,blanc,0,0,0,D);coque.scale.set(1.32,1,.98);
 const rond=(r,e,mat,x,z,face)=>{const o=add(new T.CylinderGeometry(r,r,e,64),mat,x,0,z,D);face?o.rotation.z=Math.PI/2:o.rotation.x=Math.PI/2;return o};
 rond(.245,.09,clair,.07,.3);rond(.215,.092,gris,.07,.303);const dome=sph(.2,M('#aeaca8'),.07,0,.315,D);dome.scale.set(1,1,.3);
 rond(.15,.04,clair,-.41,0,1);rond(.115,.044,gris,-.42,0,1);const tw=sph(.05,blanc,-.445,0,0,D);tw.scale.set(.5,1,1);
 const br=box(.1,.62,.08,blanc,8.0,2.72,-1.4,.03);br.rotation.z=-.25;box(.5,.07,.1,blanc,7.85,2.72,-1.15,.03)};
const X=5.7;let view;
if(K=='bain'){
  // salle de bain : zelliges sauge, plan en chêne, vasque, miroir rond, serviette
  const t=[M('#b3beab'),M('#a9b6a1'),M('#bac4b2')],tg=[[],[],[]];for(let i=0;i<72;i++)for(let j=0;j<7;j++)tg[(i*7+j*5+((i*j)%4))%3].push(new RoundedBoxGeometry(.24,.24,.05,2,.02).translate(-9.2+i*.26,1.28+j*.26,-1.48));tg.forEach((q,i)=>add(mergeGeometries(q),t[i],0,0,0));
  box(7.4,.14,1.5,chene2,6.1,1.08,-.72,.03);box(7.1,.95,1.3,M('#c9a273'),6.1,.12,-.8,.02);for(let i=0;i<4;i++){box(1.7,.74,.04,M('#cfa97b'),3.45+i*1.77,.24,-.13,.02);box(.4,.035,.05,noir,3.45+i*1.77,.84,-.09,.01)}
  lathe([[0,0],[.3,.01],[.62,.22],[.74,.44],[.7,.44],[.56,.24],[0,.08]],blanc,7.3,1.22,-.65);cyl(.04,.04,.95,noir,7.3,1.22,-1.25);box(.07,.06,.5,noir,7.3,2.12,-1.05,.02);
  const mi=add(new T.CylinderGeometry(.82,.82,.05,96),M('#dfe8ea'),7.3,3.12,-1.42);mi.rotation.x=Math.PI/2;add(new T.TorusGeometry(.83,.035,16,120),noir,7.3,3.12,-1.4);
  lathe([[0,0],[.19,.01],[.2,.3],[.17,.36],[.1,.38]],M('#c98a5e'),6.15,1.22,-.35);cyl(.02,.02,.16,noir,6.15,1.58,-.35);
  lathe([[0,0],[.24,.01],[.3,.25],[.27,.5],[.23,.5]],terre,8.5,1.22,-.6);feuilles(8.5,1.7,-.6,22,1,M('#7f9673'));
  box(1.9,.05,.05,noir,2.0,3.05,-1.25,.02);const s1=box(1.1,1.75,.12,terre,1.85,1.33,-1.2,.05);box(1.12,.07,.13,M('#c47a5c'),1.85,1.55,-1.19,.02);
 }
if(K=='door'){if(STRIP){const x=6.1;mur(x,D_W+.2,0,D_H+.1);dehors(x,0,5,5);{const A=[],B=[];for(let i=0;i<46;i++)for(let j=0;j<12;j++)((i+j)%2?A:B).push(new T.BoxGeometry(.485,.02,.485).translate(-11+i*.5,0,-1.25+j*.5));add(mergeGeometries(A),M('#f1ede4'),0,0,0);add(mergeGeometries(B),M('#7e8f95'),0,0,0)}
  for(const[a,b]of[[-9,x-1],[x+1,12]]){box(b-a,1.35,.05,M('#eceeea'),(a+b)/2,0,-1.46,.01);box(b-a,.07,.1,blanc,(a+b)/2,1.35,-1.44,.02);const n=Math.floor((b-a)/.32);for(let i=1;i<n;i++)box(.015,1.12,.02,M('#c9cfcd'),b-i*.32,.18,-1.43,.002)}plinthe(-9,x-1);plinthe(x+1,12);porte(x,0,-1.5);
  box(1.5,.03,.95,M('#8d7f6d'),x,.01,-.2,.01);
  box(2,.1,.6,chene2,3.35,.72,-1.05,.03);for(const s of[-1,1])box(.06,.72,.5,noir,3.35+s*.85,0,-1.05,.01);box(.5,.4,.42,M('#cfab7a'),2.85,.02,-1.02,.06);for(const s of[0,1]){const b=box(.17,.13,.42,terre,3.6+s*.24,.0,-.9,.06)}
  box(2.1,.13,.07,chene2,3.35,3.02,-1.4,.02);for(let i=0;i<4;i++){const c=cyl(.03,.03,.16,noir,2.6+i*.5,2.98,-1.3);c.rotation.x=Math.PI/2}
  const mt=(x,c,L,w)=>{const a=lathe([[0,0],[w,.01],[w*.93,L*.45],[w*.8,L*.8],[w*.55,L*.94],[.06,L]],c,x,2.92-L,-1.22);a.scale.z=.34;for(const s of[-1,1]){const m=add(new T.CapsuleGeometry(.085,L*.62,8,24),c,x+s*w*.86,2.92-L*.56,-1.16);m.rotation.z=s*.1}for(let i=0;i<4;i++)sph(.02,noir,x,2.92-L*(.3+i*.16),-1.22+w*.33)};mt(3.62,sauge2,1.7,.4);const ec=box(.2,1.25,.07,terre,2.62,1.7,-1.22,.03);for(const y of[1.78,1.9])box(.205,.05,.075,m.clair,2.62,y,-1.219,.01);
  lathe([[0,0],[.28,.01],[.36,.3],[.32,.62],[.27,.62]],M('#e4dccf'),8.1,0,-.8);feuilles(8.1,.6,-.8,30,1.55,M('#7f9673'));
 }else{box(2.5,.06,1.1,M('#e2d8cb'),0,-.06,.2,.03);porte(0,0,0)}view={U:1.95,cy:1.7}}
if(K=='window'||K=='chambre'){if(PIECE){const x=6,y=1.45;mur(x,W_W+.2,y-.1,y+W_H+.1);dehors(x,.4,7,6);parquet('#fff3e2');plinthe(-9,12);fenetre(x,y,-1.5);
  box(4.6,.05,.05,noir,x,3.86,-1.05,.02);const ri=(cx,w)=>{const g=new T.PlaneGeometry(w,3.6,90,1),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.09*Math.sin(p.getX(i)*24)+.03*Math.sin(p.getX(i)*9));g.computeVertexNormals();add(g,M('#e9dccb',{side:T.DoubleSide}),cx,2.06,-1.05)};ri(x-1.85,.85);ri(x+1.85,.85);
  box(4.5,.26,2.5,chene2,1.8,.14,.35,.05);for(const z of[-.7,1.4])box(.12,.16,.12,noir,-.2,0,z,.02);box(4.3,.34,2.4,m.clair,1.85,.38,.35,.14);box(3.1,.3,2.62,M('#5f7f92'),1.05,.5,.38,.14);box(.55,.33,2.64,m.lin,2.55,.5,.38,.14);box(.2,1.75,2.7,chene2,4.12,.1,.35,.06);for(const z of[-.1])coussin(.95,.8,.4,m.clair,3.55,1.08,z+.3,-.5,.1);
  lathe([[0,0],[.12,.01],[.17,.18],[.1,.36],[.07,.44]],M('#c98a5e'),6.75,1.33,-1.2);
 }else{fenetre(0,.2,0)}view={U:1.5,cy:1.23}}
if(K=='motion'){if(STRIP){parquet('#e6d3bd');plinthe(-9,12);pir(5.35,3.3,-1.2,.62);
  const n=8,dx=.52,dy=.36,x0=5.35;for(let i=0;i<n;i++){const w=12-(x0+i*dx);box(w,dy,1.5,blanc,x0+i*dx+w/2,i*dy,-.72,.005);box(dx+.09,.06,1.6,chene2,x0+i*dx+dx/2-.03,(i+1)*dy-.04,-.7,.02)}
  const pente=Math.atan2(dy,dx),L=n*Math.hypot(dx,dy);const mc=box(L,.09,.1,chene2,x0+n*dx/2+.1,n*dy/2+1.32,-1.32,.04);mc.rotation.z=pente;for(const i of[1,4,7]){const c=cyl(.02,.02,.14,noir,x0+i*dx+.1,(i*dy)+1.22,-1.36)}
  const cad=(x,y,w,h,c)=>{box(w,h,.05,chene2,x,y,-1.45,.01);box(w-.1,h-.1,.055,m.clair,x,y+.05,-1.447,.005);const r=add(new T.CylinderGeometry(w*.24,w*.24,.06,64),c,x,y+h/2,-1.444);r.rotation.x=Math.PI/2};cad(3.3,2.05,.75,1,terre);cad(4.2,2.25,.62,.8,M('#6f8a92'));
  cyl(.26,.2,.62,M('#cfab7a'),4.55,0,-1);cyl(.02,.02,1.25,noir,4.5,.05,-1).rotation.z=.1;cyl(.045,.02,.8,terre,4.65,.45,-1).rotation.z=-.12;
  // le chat : ce qui passe dans le couloir
  const c=M('#5b534b'),g=grp(6.72,1.1,-.55,0,-.3,0);g.scale.setScalar(.95);const co=lathe([[0,0],[.3,.02],[.36,.22],[.28,.55],[.17,.82],[.05,.9]],c,0,0,0);g.add(co);const te=sph(.21,c,0,.98,.1,g);te.scale.set(1.05,.9,.95);for(const s of[-1,1]){const o=add(new T.ConeGeometry(.075,.17,24),c,s*.12,1.17,.08,g);o.rotation.z=-s*.2;sph(.075,c,s*.1,.06,.3,g)}const q=add(new T.TubeGeometry(new T.CatmullRomCurve3([[.2,.06,-.2],[.5,.05,-.1],[.58,.06,.2],[.4,.06,.38]].map(p=>new T.Vector3(...p))),40,.055,12),c,0,0,0,g);sph(.055,c,.4,.06,.38,g);
 }else pir(0,0,0,1.25);view={U:.95,cy:0}}
if(K=='salon')salon();
if(K=='cuisine'){parquet('#f0e2d0');plinthe(-9,12);const t=[M('#f4f1ea'),M('#ebe7de')],tg=[[],[]];for(let i=0;i<44;i++)for(let j=0;j<4;j++)tg[(i*5+j*3)%2].push(new RoundedBoxGeometry(.44,.2,.05,2,.02).translate(-1.5+i*.46+(j%2)*.23,1.72+j*.22,-1.48));tg.forEach((q,i)=>add(mergeGeometries(q),t[i],0,0,0));
 const f=M('#6f8f8c');box(9.2,1.3,1.2,f,5,.15,-.85,.02);box(9.4,.12,1.35,chene2,5,1.45,-.8,.03);for(let i=0;i<6;i++){box(1.4,1.12,.04,M('#7b9b97'),1.2+i*1.52,.24,-.23,.02);box(.4,.04,.06,M('#c8a878'),1.2+i*1.52,1.16,-.19,.01)}
 box(4.4,.09,.6,chene2,2.6,3.05,-1.15,.02);for(let i=0;i<6;i++)cyl(.17,.15,.3+.12*(i%3),[blanc,terre,M('#d9bd97')][i%3],.9+i*.62,3.14,-1.15);
 lathe([[.05,0],[.75,.05],[.7,.2],[.25,.75],[.22,1.7]],blanc,7.2,3.0,-.95);box(1.5,.05,1,noir,7.2,1.57,-.8,.02);cyl(.42,.4,.5,terre,7,1.62,-.75);cyl(.44,.44,.05,terre,7,2.12,-.75);sph(.06,noir,7,2.22,-.75);
 lathe([[0,0],[.3,.02],[.6,.26],[.68,.4],[.6,.38],[0,.1]],m.lin,3.4,1.57,-.7);for(const[x,z]of[[-.2,-.7],[.2,-.8],[.02,-.5]])sph(.2,M('#d98f3e'),3.4+x,1.98,z);feuilles(9,1.9,-.8,20,1,M('#7f9673'));lathe([[0,0],[.24,.01],[.3,.25],[.27,.45]],blanc,9,1.57,-.8);
 cyl(.02,.02,3,noir,1.2,3.9,.4)}
// capteur d'air, d'après la photo de FVA : boîtier blanc de trois quarts, façade vitrée, bouton, ouïes. Pas de marque. L'écran reste vide, la carte y écrit.
let ecran=null,flou=0,cx=0;
if(K=='capteur'){const x=STRIP?4.35:.05,g=grp(x,.02,.35,0,-.44,0),bl=M('#fdfcf9');g.scale.setScalar(STRIP?1.04:1);
 const rr=(w,h,d,ra,be,mat,X,y,z)=>{const a=w/2-be,b=h/2-be,q=Math.max(.01,ra-be),S=new T.Shape();S.moveTo(-a+q,-b);S.lineTo(a-q,-b);S.absarc(a-q,-b+q,q,-Math.PI/2,0);S.lineTo(a,b-q);S.absarc(a-q,b-q,q,0,Math.PI/2);S.lineTo(-a+q,b);S.absarc(-a+q,b-q,q,Math.PI/2,Math.PI);S.lineTo(-a,-b+q);S.absarc(-a+q,-b+q,q,Math.PI,Math.PI*1.5);return add(new T.ExtrudeGeometry(S,{depth:Math.max(.001,d-2*be),bevelEnabled:be>0,bevelSize:be,bevelThickness:be,bevelSegments:8,curveSegments:24}),mat,X,y+h/2,z+be,g)};
 box(60,.6,4.4,M('#d9b88d'),0,-.6,.2,.05);
 rr(5.0,2.75,.2,.26,.05,M('#e6e4de'),0,.06,-.62);rr(5.2,2.9,.78,.34,.07,bl,0,0,-.5);rr(5.02,2.72,.03,.27,.01,M('#ffffff'),0,.09,.275);
 rr(3.5,1.94,.012,.05,0,M('#8d8f8c'),0,.6,.302);ecran=rr(3.44,1.9,.012,.03,0,M('#dcdedb'),0,.62,.31);
 const b=cyl(.36,.36,.05,M('#f1efea'),0,2.885,-.1,g);b.scale.z=.55;const b2=cyl(.32,.32,.055,bl,0,2.885,-.1,g);b2.scale.z=.52;
 for(const y of[.38,.62]){const v=box(.02,.1,.34,M('#6e6f6d'),2.6,y,-.08,.01,g)}
 view={W:900,H:420,U:4.15,cy:1.6}}
if(FOND){N=1;flou=.02;cx=STRIP?3.6:K=='chambre'?3.5:4.7;view={W:450,H:210,U:5.2,cy:2}}
if(STRIP)view={W:FOND?750:1500,H:FOND?185:370,U:9,cy:1.95};
const W=view.W??96,Hh=view.H??96,U=view.U,V=U*Hh/W;cy=view.cy;const el=K=='capteur'?.17:PIECE?.13:.06;
const cam=new T.OrthographicCamera(-U,U,V,-V,.1,200);const dir=new T.Vector3(K=='capteur'?0:PIECE?.12:K=='door'||K=='window'?.1:0,Math.sin(el),Math.cos(el));
cam.position.copy(dir).multiplyScalar(60).add(new T.Vector3(cx,cy,0));cam.lookAt(cx,cy,0);
const r=new T.WebGLRenderer({antialias:false});r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.setSize(W,Hh);r.outputColorSpace=T.LinearSRGBColorSpace;r.setClearColor(0,0);
const rt=new T.WebGLRenderTarget(W,Hh,{type:T.FloatType});
const l=new T.DirectionalLight('#fff',Math.PI);l.castShadow=true;l.shadow.mapSize.set(2048,2048);Object.assign(l.shadow.camera,{left:-13,right:13,top:12,bottom:-12,near:1,far:160});l.shadow.normalBias=.03;l.shadow.bias=-.0005;sc.add(l,l.target);
const buf=new Float32Array(W*Hh*4);
const foyer=new T.Vector3(cx,cy,0).addScaledVector(dir,8);
const pass=(n,fn)=>{const a=new Float32Array(W*Hh*4);for(let i=0;i<n;i++){fn(i,n);if(flou){const t=i*2.39996,q=Math.sqrt((i+.5)/n)*flou;cam.position.copy(dir).add(new T.Vector3(Math.cos(t)*q,Math.sin(t)*q,0)).multiplyScalar(60).add(foyer);cam.lookAt(foyer)}cam.setViewOffset(W,Hh,((i*.7548)%1)-.5,((i*.5698)%1)-.5,W,Hh);r.setRenderTarget(rt);r.clear();r.render(sc,cam);r.readRenderTargetPixels(rt,0,0,W,Hh,buf);for(let k=0;k<a.length;k++)a[k]+=buf[k]/n}return a};
const at=(x,y,z)=>l.position.set(x,y,z).normalize().multiplyScalar(70);
const enc=x=>{x=Math.max(0,x);x=x<.8?x:.8+.2*(1-Math.exp(-(x-.8)/.2));return x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055};
const NF=N;
const sheet=fr=>{const c=document.createElement('canvas');c.width=W;c.height=Hh*fr.length;const x=c.getContext('2d');fr.forEach((px,f)=>{const d=x.createImageData(W,Hh);for(let y=0;y<Hh;y++)for(let i=0;i<W;i++){const s=((Hh-1-y)*W+i)*4,o=(y*W+i)*4;for(let j=0;j<4;j++)d.data[o+j]=255*(j==3&&PIECE&&K!='capteur'?1:px[s+j])}x.putImageData(d,0,f*Hh)});if(FOND){const e=document.createElement('canvas');e.width=W;e.height=Hh;const y=e.getContext('2d');y.filter='blur(2px)';y.drawImage(c,-4,-4,W+8,Hh+8);return e.toDataURL('image/webp',.86)}return c.toDataURL('image/webp',.88)};
const shot=()=>{const q=N>1?.7:1,a=Math.round(48*q),b=Math.round(80*q);
 const sun=pass(a,i=>{const t=i*2.4,q=Math.sqrt((i+.5)/a)*.42;at(-.45+Math.cos(t)*q,.85+Math.sin(t)*q*.6,1.05)});
 const dome=pass(b,(i,n)=>{const u=(i+.5)/n,ph=i*2.39996,s=Math.sqrt(u);at(Math.cos(ph)*s,Math.sqrt(1-u)+.03,Math.sin(ph)*s)});
 const mix=(a,b)=>{const o=new Float32Array(sun.length);for(let k=0;k<o.length;k+=4){const al=Math.max(dome[k+3],.001);for(let j=0;j<3;j++)o[k+j]=enc((sun[k+j]*a[j]+dome[k+j]*b[j])/al);o[k+3]=dome[k+3]}return o};
 return{day:mix(K=='capteur'?[.8,.77,.73]:PIECE?[.69,.65,.6]:[.5,.475,.43],(PIECE||K=='capteur')?[1.16,1.14,1.1]:[.88,.89,.9]),...((PIECE||K=='capteur')&&{night:mix([.02,.026,.042],[.075,.09,.15])})}};
window.go=()=>{const out={},put=(n,fr)=>{for(const k in fr[0])out[n+k]=sheet(fr.map(f=>f[k]))};
 if(N>1){const fr=[];for(let i=0;i<N;i++){leaf(i/(N-1));fr.push(shot())}put('',fr)}
 else put('',[shot()]);
 if(ecran){cam.clearViewOffset();cam.updateMatrixWorld();cam.updateProjectionMatrix();ecran.geometry.computeBoundingBox();ecran.updateWorldMatrix(true,false);const b=ecran.geometry.boundingBox,f=(x,y)=>{const p=new T.Vector3(x,y,b.max.z).applyMatrix4(ecran.matrixWorld).project(cam);return[(p.x+1)*W/2,(1-p.y)*Hh/2]},o=f(b.min.x,b.max.y),u=f(b.max.x,b.max.y),v=f(b.min.x,b.min.y);console.log(mode,'matrice',[(u[0]-o[0])/362,(u[1]-o[1])/362,(v[0]-o[0])/200,(v[1]-o[1])/200,...o].map(q=>q.toFixed(4)).join(' '))}
 return out};
