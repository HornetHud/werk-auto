// The same mesh and UV layout are used from every angle.
// The coordinate system follows the side elevation. One unit = 6.9 mm.
const maps=['paint4','paint3','paint1','liner','engine','cargo','left','right'];
function buildCar(){
 const {sin,cos,sqrt,PI,abs,max,min}=Math;
 const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>max(0,min(1,x)),lerp=(p,q,t)=>p.slice(0,3).map((x,i)=>mix(x,q[i],t));
 function spline(a,x){
  let j=0;while(j<a.length-2&&x>a[j+1][0])j++;
  let [u,y]=a[j],[v,z]=a[j+1],p=a[max(0,j-1)],q=a[min(a.length-1,j+2)],k=clamp((x-u)/(v-u));
  return mix(y,z,k*k*(3-2*k))+k*(1-k)*(v-u)*((z-p[1])/(v-p[0])*(1-k)-(q[1]-y)/(q[0]-u)*k)
 }
 const parts=new Map(),fixed=[0,0,0,0,0,0];
 let joint=fixed;
 // grid vertices carry their own immutable texture coordinates
 function grid(map,n,m,point,shine=.12){
  let id=joint.join(':')+','+map;
  if(!parts.has(id))parts.set(id,{joint,map,v:[],ix:[]});
  let {v,ix}=parts.get(id),start=v.length/9;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   let u=i/n,t=j/m,[x,y,z,s=x,h=y]=point(u,t);
   let a=point(clamp(u+.0002),t),b=point(clamp(u-.0002),t),c=point(u,clamp(t+.0002)),d=point(u,clamp(t-.0002));
   let X=a[0]-b[0],Y=b[1]-a[1],Z=a[2]-b[2],I=c[0]-d[0],J=d[1]-c[1],K=c[2]-d[2];
   let A=Y*K-Z*J,B=Z*I-X*K,C=X*J-Y*I,r=Math.hypot(A,B,C)||1;
   v.push(x,314-y,z,s/768,h/([1,2,3,4].includes(map)?512:384),A/r,B/r,C/r,shine);
   let k=start+j*(n+1)+i;if(i&&j)ix.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
  }
 }
 function strip(map,fn,n=20){grid(map,n,1,fn,.04)}
 function line(fn,r,map=-2,n=28){
  grid(map,n,7,(u,v)=>{let [x,y,z]=fn(u),q=fn(clamp(u+.001)),p=fn(clamp(u-.001)),dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1;return [x+r*dy/l*cos(v*PI*2),y-r*dx/l*cos(v*PI*2),z+r*sin(v*PI*2)]},.4)
 }
 const top=x=>spline([[90,182],[120,169],[175,161],[249,155],[285,135],[336,107],[365,96],[405,91],[456,89],[502,91],[539,95],[568,104],[618,130],[666,146],[706,150],[728,153]],x);
 const belt=x=>spline([[25,206],[52,196],[79,180],[99,173],[131,164],[189,159],[254,155],[393,154],[534,153],[607,151],[682,151],[705,162],[725,165],[745,169]],x);
 const width=x=>spline([[26,112],[55,131],[128,142],[168,143],[242,140],[385,138],[512,140],[612,144],[695,140],[728,134],[745,119]],x);
 const bulge=y=>spline([[145,-6],[155,-2],[164,1],[176,1.8],[188,2],[193,1],[199,0],[214,1],[238,.6],[260,-1],[273,-5],[279,-8],[286,-5],[294,-10]],y);
 const sideZ=(x,y)=>{
  const r=Math.hypot(min(abs(x-160),abs(x-605)),max(0,259-y));
  return width(x)+bulge(y)+2.5*Math.exp(-(((r-65)/9)**2))*clamp((284-y)/26);
 };
 const rail=x=>max(0,belt(x)-top(x));
 const roofAt=(x,f)=>[x,top(x)+min(9.8,rail(x)*.16)*(.41*f*f+.59*f**14),f*(width(x)-3-.465*rail(x))];
 const windowAt=(x,v,s)=>{
  let p=lerp(roofAt(x,s),[x,belt(x),s*sideZ(x,belt(x))],v);p[2]+=s*3*sin(PI*v);
  let ty=mix(top(x)+3,belt(x)+2,v);
  // Exclude the mirror from the glass map. It has its own articulated housing.
  const mask=clamp((x-293)/8)*clamp((339-x)/6)*clamp((ty-133)/5);
  return [...p,mix(x,345+.15*(x-300),mask),ty];
 };
 // Nose and tail wrap around the corners rather than using flat end caps.
 function end(front,u,v){
  let a=abs(u),q=a*a;
  let y=front?mix(190-10*q,292-7*q,v):mix(163+1*q,286-8*q,v);
  let edge=front?spline([[0,132],[.16,135],[.38,137],[.59,135],[.85,132],[1,126]],v):spline([[0,128],[.3,136],[.6,141],[1,132]],v);
  edge=mix(edge,front?131:134,q*q*.54);
  let z=u*edge;
  let x=front?25+15*q+30*q**4+(1-.72*q)*spline([[0,10],[.22,7],[.35,8],[.53,1],[.72,4],[.88,5],[1,0]],v)
   :745-15*q-18*q**4+(1-.6*q)*spline([[0,-12],[.2,-11],[.44,-13],[.58,-4],[.68,0],[.82,-2],[1,-7]],v);
  const tx=front?382+u*(207+q*15):382-u*(217-11*q*q);
  const ty=front?mix(287-10*min(1,q*2)-7*q**5,441-7*q,v):mix(223+6*q,419-10*q,v);
  // Roll the upper lip into the deck, sink the air intakes.
  const roll=(1-clamp(v/.078))**3;
  x+=(front?1:-1)*roll*4.5;
  if(front)x+=3.8*clamp((.59-a)*10)*clamp((v-.04)*16)*clamp((.4-v)*12);
  return [x,y,z,tx,ty]
 }
 const trunkWidth=.69,split=.493;
 grid(1,128,56,(u,v)=>end(true,u*2-1,v));
 grid(2,100,34,(u,v)=>end(false,u*2-1,mix(split,1,v)));
 for(let s of [-1,1]){
  grid(2,34,32,(u,v)=>end(false,s*mix(trunkWidth,1,u),v*split));
  for(let front of [true,false]){
   let x1=front?99:666;
   grid(0,28,44,(u,v)=>{
    let a=end(front,s,v),x=mix(a[0],x1,u),y=mix(a[1],mix(belt(x1),front?289:285,v),u),z=mix(abs(a[2]),sideZ(x,y),1-(1-u)**1.85);
    let tx=front?mix(118,121,u):mix(719,666,u);
    let ty=front?mix(186,184,u)+v*108:mix(162,150,u)+v*128;
    if(front&&v>.24)tx=mix(tx,mix(83,99,u),clamp((v-.24)*6));
    if(!front && ty<166)ty=mix(166,ty,u);
    return [x,y,z*s,tx,max(ty,belt(tx)+5)]
   },.24)
  }
 }
 // Individual slats inside each kidney grille.
 for(let sign of [-1,1])for(let i=0;i<7;i++){
  grid(-2,10,12,(u,v)=>{
   let a=PI*2*u,f=sign*(.063+.078*i+.005*cos(a)),k=mix(.072,.35,v);
   let [x,y,z]=end(true,f,k);
   return [x-3.1-1.6*sin(a),y,z]
  },.36)
 }
 // Closed wheel arches, tyres and machined Y-spoke wheel faces.
 for(let x of [160,605])for(let s of [-1,1]){
  const wheel=(r,z,t)=>[x+r*cos(t),259+r*sin(t),s*z,x+r*cos(t),259+r*sin(t)];
  const band=(m,r,z,q,w)=>grid(m,112,1,(u,v)=>wheel(mix(r,q,v),mix(z,w,v),2*PI*u),.03);
  // Dished wheel centre, rounded alloy lip and tyre shoulders.
  grid(0,112,20,(u,v)=>wheel(.01+45*v,139+5*v*v+1.6*Math.cos(v*PI*2),2*PI*u),.065);
  band(0,45.01,145.6,47,145.2);
  band(0,47,145.2,48.5,143.5);
  band(0,48.5,143.5,51.5,142.8);
  grid(-3,112,10,(u,v)=>wheel(51.5+3.5*sin(PI*v*.5),136+6.8*cos(PI*v*.5),u*2*PI),.075);
  band(-3,55,136,55,107);band(-3,55,107,51,102);band(-1,51,102,0,102);
  for(let k=0;k<4;k++)band(-1,55.15,110+7*k,55.15,111+7*k);
  grid(-1,50,1,(u,v)=>wheel(60.5,mix(91,140,v),PI+u*PI),0)
 }
 function wall(x,y,s){return [x,y,s*sideZ(x,y),x>292&&x<337&&y<176?346+(x-300)*.1:x<132?mix(x,120+.34*(x-99),clamp((226-y)/12)):x,y]}
 function sidePanel(a,b,s,arch=null){
  let at=(u,v)=>{
   let x=mix(a,b,arch?.5-.5*cos(PI*u):u),bottom=joint!==fixed?281:arch?259-sqrt(max(0,61**2-(x-arch)**2)):mix(a===99?289:292,b===666?285:292,u);
   let y=mix(belt(x),bottom,v);
   return wall(x,y,s)
  };
  grid(0,arch?72:32,42,at,.21);
  strip(-1,(u,v)=>{let [x,y,z]=at(u,1);return [x,y,z-s*(joint===fixed?27:7)*v]});
  for(let end of [0,1])strip(-1,(u,v)=>{let [x,y,z]=at(end,u);return [x,y,z-s*8*v]})
 }
 for(let s of [1,-1]){
  sidePanel(99,221,s,160);sidePanel(221,261,s);sidePanel(544,666,s,605);
  grid(0,42,4,(u,v)=>[221+323*u,281+11*v,s*(130+4*sin(PI*v)),221+323*u,280+11*v]);
  grid(0,42,18,(u,v)=>windowAt(mix(544,666,u),v,s));
  grid(0,5,8,(u,v)=>windowAt(mix(249,261,u),v,s));
  // Complete the curved nose and rear shoulder over the bumper.
  for(let front of [true,false])grid(0,18,8,(u,v)=>{
   let e=end(front,s,0),x=mix(e[0],front?99:666,u),y=mix(e[1],belt(front?99:666),u);
   return [x,mix(y,belt(x),v),s*mix(lerp(e,[0,0,s*sideZ(x,y)],u)[2]*s,mix(abs(e[2]),width(x)-2,u),v),front?x:min(660,x),max(belt(x)+9,mix(y,belt(x),v))]
  });
 }
 grid(-1,1,1,(u,v)=>[80+608*u,284,250*v-125]);
 for(let s of [-1,1])for(let x of [99,221,544,666]){
  grid(-2,8,12,(u,v)=>[x,mix(257,x===99?289:x===666?285:292,v),s*mix(95,sideZ(x,257+30*v),u)],.02)
 }
 // Greenhouse, windshield and rear glass
 grid(1,96,44,(u,v)=>{
  let f=2*u-1,x=mix(249,364,v),[X,y,z]=roofAt(x,f);
  return [X,y,z,379+f*mix(171,109,v),mix(221,134,v)+4*f*f]
 },.16);
 grid(0,100,44,(u,v)=>{
  let x=mix(364,540,v),f=u*2-1;
  return [...roofAt(x,f),mix(387,515,v),99+.95*f]
 },.72);
 grid(2,96,44,(u,v)=>{
  let f=u*2-1;
  return [...roofAt(mix(540,666,v),f),382-f*mix(115,157,v),mix(139,210,v)+3*f*f]
 },.22);
 grid(0,40,20,(u,v)=>{
   const a=2*PI*u,t=sin(v*PI/2);
   return [542+11*t+16*(1-t)*cos(a),98-11*t,5*(1-t)*sin(a),555+9*cos(a),97-4*t]
 },.34);
 // Luggage lid and hood join the lamp and grille surrounds.
 function deck(front,f,v){
  let p=end(front,f,0),q=front?roofAt(249,f):roofAt(666,f);
  let [x,y,z]=lerp(p,q,v);
  y-=(front?12:5)*sin(v*PI)*(1-.15*f*f);
  y-=(front?4:2)*(1-clamp(v/.112))**3*(1-(1-v)**40);
  y+= (front?5:3)*(f**10-1)*sin(PI*v);
  if(front)y-=2.2*sin(PI*v)*Math.exp(-((abs(f)-.57)**2)*180);
  return [x,y,z,front?382+f*mix(222,172,v):382-f*mix(206,169,v),front?mix(287-10*min(1,f*f*2)-7*f**10,222,.75*v+.25*(1-(1-v)**13)):mix(223+6*f*f,217,v)]
 }
 for(let front of [true,false]){
  let f0=front?.82:trunkWidth;
  for(let s of [-1,1]){
   grid(front?1:2,22,44,(u,v)=>deck(front,s*mix(f0,1,u),v),.24);
   grid(0,44,12,(u,v)=>{
    let p=deck(front,s,u),x=p[0],y=belt(x);
    let z=sideZ(x,y),r=lerp(p,[x,y,s*z],v);
    return [...r,front?x:min(660,x),min(y+14,max(y+9,r[1]))]
   },.55)
  }
 }
 // The motor bay is below the bonnet, ahead of the windshield hinge.
 grid(4,44,32,(u,v)=>{
   let z=(u*2-1)*111,x=44+204*(1-v);
   return [x,172+28*v+3*Math.cos(PI*2*u)+3*sin(PI*v),z,u*768,v*512]
 },0);
 for(let s of [-1,1])strip(-1,(u,v)=>lerp(deck(true,s*.82,u),[45+203*u,204,s*110],v));
 strip(-1,(u,v)=>lerp(end(true,(u*2-1)*.84,0),[46,206,(u*2-1)*113],v));
 grid(5,38,16,(u,v)=>[719-4*sin(PI*u)*sin(PI*v),166+63*v,(1-2*u)*95,u*768,v*384],0);
 for(let s of [-1,1])strip(-2,(u,v)=>lerp(end(false,trunkWidth*s,u*split),[717,166+63*u,95*s],v));
 strip(-2,(u,v)=>lerp(end(false,(u*2-1)*trunkWidth,split),[717,229,(u*2-1)*95],v));
 strip(-1,(u,v)=>[717-59*u,169+3*u,192*v-96]);
 for(let s of [1,-1]){
  // Recessed cabin. The left-hand driving position is retained on both sides.
  grid(s>0?6:7,56,28,(u,v)=>{
   let x=261+283*u,y=mix(top(x)+13,282,v);
   let uvx=s>0?mix(.012,.98,u):mix(.98,.02,u);
   let uvy=clamp((y-91)/191);
   return [x,y,s*min(112,abs(windowAt(x,clamp((y-top(x))/max(1,rail(x))),s)[2])-6-4*sin(u*PI)*sin(v*PI)),uvx*768,uvy*384]
  },0);
  for(let x of [261,544])strip(-2,(u,v)=>[x,mix(top(x)+6,282,u),s*mix(95,min(sideZ(x,180)-5,abs(windowAt(x,clamp((mix(top(x),282,u)-top(x))/max(1,rail(x))),s)[2])-5),v)]);
  strip(-2,(u,v)=>[261+283*u,282,s*mix(95,134,v)]);
  strip(-2,(u,v)=>[419+12*v,102+179*u,s*mix(97,130,min(1,u*2.7))]);
  for(let rear of [false,true]){
   let a=rear?427.5:261,b=rear?544:426.8;
   joint=[s>0?1:3,a,314-170,s*137,s*(rear?1.37:1.4),1];
   sidePanel(a,b,s);
   grid(0,42,18,(u,v)=>windowAt(mix(a,b,u),v,s),.14);
   strip(-2,(u,v)=>{let x=mix(a,b,u);return [x,belt(x),s*(sideZ(x,belt(x))-v*8)]});
   grid(-2,12,10,(u,v)=>{let x=mix(a,b,u),y=mix(belt(x),281,v);return [x,y,s*(sideZ(x,y)-7)]},.06);
   line(t=>{let x=mix(a,b,t);return [x,belt(x),s*(sideZ(x,belt(x))+1)]},1.2,-2);
   // Polished handle with a recessed centre.
   grid(0,32,12,(u,v)=>{
    let x=(rear?548:402)+16*cos(u*PI),y=(rear?171:178)+3.6*sin(u*PI)*cos(v*PI*2);
    return [x,y,s*(sideZ(x,y)+1.4+3.1*sin(u*PI)*sin(v*PI*2)),x,y]
   },.25);
   if(!rear){
    line(t=>[297+t*8,158-11*t,s*(141+18*t)],3.6,-2);
    grid(1,48,20,(u,v)=>{let h=sin(v*PI),k=u*PI*2;return [304+13*h*cos(k),147+8*cos(v*PI),s*(158+17*h*sin(k)),380+s*(196+17*sin(k)),209+11*cos(v*PI)]},.22)
   }
  }
  joint=fixed
 }
 joint=[4,250,159,0,-1.065,2];
 grid(1,96,44,(u,v)=>deck(true,(2*u-1)*.82,v),.19);
 grid(3,96,44,(u,v)=>{
  let p=deck(true,(u*2-1)*.82,v);
  return [p[0],p[1]+2.5,p[2],mix(211,552,u),mix(64,185,v)]
 },.01);
 for(let s of [-1,1])strip(-2,(u,v)=>{let p=deck(true,s*.82,u);return [p[0],p[1]+v*2.5,p[2]]});
 joint=[2,666,167,0,1.64,2];
 grid(2,72,32,(u,v)=>deck(false,(2*u-1)*trunkWidth,v),.27);
 grid(2,84,32,(u,v)=>end(false,(2*u-1)*trunkWidth,v*split),.09);
 grid(-2,22,10,(u,v)=>{let p=end(false,(2*u-1)*trunkWidth,v*split);return [p[0]-3,p[1],p[2]]},.06);
 grid(-2,34,10,(u,v)=>{let p=deck(false,(2*u-1)*trunkWidth,v);return [p[0],p[1]+2,p[2]]},.18);
 return [...parts.values()].map(m=>({...m,v:new Float32Array(m.v),ix:new Uint32Array(m.ix)}))
}
