(()=>{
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
;
const VERT=`#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec2 uv;
layout(location=2) in vec3 normal;
layout(location=3) in float gloss;
uniform mat3 cam,hinge;
uniform vec3 pivot,eye;
uniform float scale;
uniform vec2 shift;
out vec2 st;
out vec3 N,view,world;
out float shine;
void main(){
 vec3 pos=cam*(hinge*(point-pivot)+pivot-eye);
 world=pos;N=cam*hinge*normal;view=vec3(0.,0.,2180.)-pos;st=uv;shine=gloss;
 float w=1.-pos.z/2180.;
 gl_Position=vec4((pos.xy+shift*w)*vec2(scale,1.8*scale),-pos.z/1150.,w);
}`;
const FRAG=`#version 300 es
precision highp float;
uniform sampler2D img;
uniform int material;
in vec2 st;
in vec3 N,view,world;
in float shine;
out vec4 color;
void main(){
 vec3 n=N/max(length(N),.001),dir=normalize(view);
 float face=abs(dot(n,dir));
 vec3 refl=reflect(-dir,n);
 float edge=pow(1.-min(face,1.),3.);
 // Fixed studio lighting. Each panel samples the reflected ray from its own location.
 vec3 r=normalize(refl+world*vec3(.00116,.00062,.0009));
 float height=r.y-.125*r.x;
 float fill=exp(-pow(abs((height-.62)*3.2),2.));
 float panel=exp(-pow(abs((height-.53)*10.),4.))*smoothstep(-.74,.22,-r.z);
 float strip=exp(-pow(abs((height-.28)*32.),2.))*smoothstep(.0,.69,abs(r.x));
 float rim=exp(-pow(abs((r.y+.23)*7.),2.));
 float top=exp(-pow(abs((r.y-.95)*10.),2.));
 float flank=exp(-pow(abs((r.x-.7)*9.),2.))*smoothstep(.12,.45,r.y);
 vec3 c=texture(img,st).rgb;
 if(material==1&&st.y>.535&&st.y<.627&&abs(st.x-.498)>.16&&abs(st.x-.498)<.281){
 float led=smoothstep(.55,.89,c.b);
 c+=vec3(.39,.46,.54)*led;
 }
 if(material==1&&abs(st.x-.498)>.279&&st.y>.64)c*=.56;
 if(material==0&&st.x<.18&&st.y>.45&&st.y<.57)c*=.74;
 if(material==0&&st.y>.52&&st.x>.125&&st.x<.873)c=mix(c,pow(c,vec3(.83)),.44);

 if(material<0)c=vec3(material==-1?.026:material==-2?.067:.049);
 bool wheel=material==0&&shine<.08;
 bool paint=material>=0&&material<=2&&!wheel;
 float visibility=smoothstep(-120.,60.,world.y);
 if(paint){
  // Subdue photographed light strips, leaving the LEDs, badges and trim intact.
  float side=material==0?smoothstep(.35,.46,st.y):0.;
  float neutral=1.-smoothstep(.16,.42,abs(c.r-c.b));
  float lamp=material==1&&st.y>.535&&st.y<.627&&abs(st.x-.498)>.16?1.:0.;
  float suppression=material==0?mix(.26,.64,side):.31;
  if(material==0&&st.x<.17)suppression=.9;
  c*=1.-suppression*neutral*smoothstep(.02,.23,c.g)*(1.-lamp);
  c*=vec3(.87,.90,.94);
  c+=vec3(.008,.010,.014)*visibility;
 }
 float clearcoat=paint?mix(.48,.92,smoothstep(.08,.28,shine)):.0;
 if(material==0&&shine>.6)clearcoat=.76;
 float spec=clearcoat*(.113*fill+.17*panel+.25*strip+.082*rim+.15*top+.14*flank+.093*edge);
 if(material==0&&st.y<.415&&shine<.17)spec*=.6;
 if(material==1&&st.y>.555)spec*=.37;
 if(material==2&&st.y>.45)spec*=.40;
 if(wheel)spec=.05*(fill+flank)+.12*top;
 if(material==-2&&shine>.3)spec=.12*fill+.24*panel+.12*top+.09*edge;
 if(material==-3)spec=.035*fill+.015*rim;
 color=vec4(c*(1.-edge*.13)+vec3(.88,.94,1.)*spec*(.5+.5*visibility),1.);
}`;
function camera(yaw,id,f){
 const {sin,cos}=Math,s=sin(yaw),c=cos(yaw),mix=(a,b)=>a+(b-a)*f;
 let target=[[385,109,0],[404,126,112],[722,121,0],[404,126,-112],[147,127,0]][id];
 const pitch=mix(.084,[.108,.04,.05,.04,.91][id]),cp=cos(pitch),sp=sin(pitch);
 return {cam:[c,s*sp,-s*cp,0,cp,sp,s,-c*sp,c*cp],
 eye:target.map((v,i)=>mix([385,111,0][i],v)),shift:[52*s*c*(1-f),-4*(1-f)],
 scale:mix(.00247*(1+.28*s**4),[.00247,.00523,.00765,.00523,.00524][id])}
}
function pose(m,id,opening){
 let [part,x,y,z,theta,axis]=m.joint,a=part===id?opening*theta:0,c=Math.cos(a),s=Math.sin(a);
 return {pivot:[x,y,z],hinge:axis===1?[c,0,s,0,1,0,-s,0,c]:[c,s,0,-s,c,0,0,0,1]}
}
function gpu(canvas,mesh,images){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true});
 if(!gl||!gl.getParameter(gl.DEPTH_BITS))throw Error('No depth buffer');
 const p=gl.createProgram();
 for(let [type,src] of [[gl.VERTEX_SHADER,VERT],[gl.FRAGMENT_SHADER,FRAG]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(p,shader)
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 gl.useProgram(p);gl.enable(gl.DEPTH_TEST);
 const textures=images.map(image=>{
  let t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  const aniso=gl.getExtension("EXT_texture_filter_anisotropic");
  if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  for(let mode of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,mode,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
  return t
 });
 for(let m of mesh){
  m.vao=gl.createVertexArray();gl.bindVertexArray(m.vao);
  for(let [kind,data] of [[gl.ARRAY_BUFFER,m.v],[gl.ELEMENT_ARRAY_BUFFER,m.ix]]){
   gl.bindBuffer(kind,gl.createBuffer());gl.bufferData(kind,data,gl.STATIC_DRAW)
  }
  for(let [i,n,start] of [[0,3,0],[1,2,3],[2,3,5],[3,1,8]]){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,36,start*4)
  }
 }
 const loc={};for(let k of ['eye','shift','cam','scale','pivot','hinge','material'])loc[k]=gl.getUniformLocation(p,k);
 return (a,id,open,f)=>{
  const {eye,cam,shift,scale}=camera(a,id,f);
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
  gl.uniformMatrix3fv(loc.cam,false,cam);gl.uniform3fv(loc.eye,eye);gl.uniform2fv(loc.shift,shift);gl.uniform1f(loc.scale,scale);
  for(let m of mesh){
   let {pivot,hinge}=pose(m,id,open);
   gl.uniformMatrix3fv(loc.hinge,false,hinge);gl.uniform3fv(loc.pivot,pivot);
   gl.bindTexture(gl.TEXTURE_2D,textures[Math.max(0,m.map)]);gl.uniform1i(loc.material,m.map);
   gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.ix.length,gl.UNSIGNED_INT,0)
  }
 }
}
// Depth-buffer fallback for browsers with hardware acceleration disabled.
function software(canvas,mesh,images){
 const ctx=canvas.getContext('2d');
 const tex=images.map(img=>[1,2,4,8].map(div=>{
  const c=document.createElement('canvas'),w=c.width=Math.floor(img.width/div),h=c.height=Math.floor(img.height/div);
  const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(img,0,0,w,h);return {w,h,data:new Uint32Array(g.getImageData(0,0,w,h).data.buffer)}
 }));
 // Apply the same base paint response to the CPU texture pyramid once at load.
 for(const [map,levels] of tex.entries()){
  if(map>2)break;
  for(const {data,w,h} of levels){
   const rgba=new Uint8ClampedArray(data.buffer);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const p=(j*w+i)*4,x=i/w,y=j/h,r=rgba[p],g=rgba[p+1],b=rgba[p+2];
    if(map===0&&Math.hypot(Math.min(Math.abs(768*x-160),Math.abs(768*x-605)),384*y-259)<54)continue;
    let lamp=map===1&&y>.535&&y<.627&&Math.abs(x-.498)>.16;
    let suppression=map===0?(x<.17?.9:.26+.38*Math.min(1,Math.max(0,(y-.35)/.11))):.31;
    const gain=lamp?1.38:1-suppression*Math.max(0,Math.min(1,(107-Math.abs(r-b))/66))*Math.max(0,Math.min(1,(g-5)/54));
    rgba[p]=r*gain*.87+2;rgba[p+1]=g*gain*.9+2;rgba[p+2]=b*gain*.94+3;
   }
  }
 }
 let pixels,buf,depth;
 return (a,id,open,f)=>{
  const {eye,cam:M,shift,scale}=camera(a,id,f),W=canvas.width,H=canvas.height;
  if(!pixels||pixels.width!==W||pixels.height!==H){
   pixels=ctx.createImageData(W,H);buf=new Uint32Array(pixels.data.buffer);depth=new Float32Array(W*H)
  }
  buf.fill(0);depth.fill(-2000);
  for(const m of mesh){
   const {pivot:P,hinge:R}=pose(m,id,open),v=m.v,ix=m.ix,o=m.out??=new Float32Array(v.length);
   const levels=tex[Math.max(0,m.map)],{w,h}=levels[0],solid=m.map===-1?0xff070707:m.map===-2?0xff111111:0xff0d0d0d;
   for(let i=0;i<v.length;i+=9){
    let x=v[i]-P[0],y=v[i+1]-P[1],z=v[i+2]-P[2];
    let X=R[0]*x+R[3]*y+R[6]*z+P[0]-eye[0],Y=R[1]*x+R[4]*y+R[7]*z+P[1]-eye[1],Z=R[2]*x+R[5]*y+R[8]*z+P[2]-eye[2];
    let d=M[2]*X+M[5]*Y+M[8]*Z,k=1/(1-d/2180);
    o[i]=W*.5*(1+scale*((M[0]*X+M[6]*Z)*k+shift[0]));
    o[i+1]=H*.5-W*.5*scale*((M[1]*X+M[4]*Y+M[7]*Z)*k+shift[1]);
    o[i+2]=d;o[i+3]=v[i+3]*(w-1);o[i+4]=v[i+4]*(h-1)
    if(m.map>=0&&m.map<=2&&v[i+8]>.08){
     // Per-vertex clear coat with a broad overhead panel and horizon fill.
     const nx=R[0]*v[i+5]+R[3]*v[i+6]+R[6]*v[i+7],ny=R[1]*v[i+5]+R[4]*v[i+6]+R[7]*v[i+7],nz=R[2]*v[i+5]+R[5]*v[i+6]+R[8]*v[i+7];
     const facing=M[2]*nx+M[5]*ny+M[8]*nz;
     const h=2*facing*(M[1]*nx+M[4]*ny+M[7]*nz-.125*(M[0]*nx+M[6]*nz));
     let key=(h-.56)*5,edge=(h+.23)*7;
     let light=48/(1+key*key)+16/(1+edge*edge)+13*(1-Math.abs(facing));
     o[i+5]=light*(m.map===0?(v[i+4]<.415?.43:.8):v[i+4]>.52?.24:.74);
    }

   }
   for(let j=0;j<ix.length;j+=3){
    let i=9*ix[j],b=9*ix[j+1],c=9*ix[j+2],x=o[i],y=o[i+1],dx=o[b]-x,dy=o[b+1]-y,ex=o[c]-x,ey=o[c+1]-y,det=dx*ey-dy*ex;
    if(Math.abs(det)<.001)continue;
    let x0=Math.max(0,Math.ceil(Math.min(x,o[b],o[c]))),x1=Math.min(W-1,Math.floor(Math.max(x,o[b],o[c]))),y0=Math.max(0,Math.ceil(Math.min(y,o[b+1],o[c+1]))),y1=Math.min(H-1,Math.floor(Math.max(y,o[b+1],o[c+1])));
    if(x1<x0||y1<y0)continue;
    const footprint=Math.abs(((o[b+3]-o[i+3])*(o[c+4]-o[i+4])-(o[b+4]-o[i+4])*(o[c+3]-o[i+3]))/det);
    const mip=footprint>62?3:footprint>14?2:footprint>3.5?1:0;
    const {w:tw,h:th,data}=levels[mip],su=(tw-1)/(w-1),sv=(th-1)/(h-1);
    for(let yy=y0;yy<=y1;yy++){
     let u=((x0-x)*ey-(yy-y)*ex)/det,t=((yy-y)*dx-(x0-x)*dy)/det;
     for(let xx=x0;xx<=x1;xx++,u+=ey/det,t-=dy/det){
      let r=1-u-t;if(u<-.00001||t<-.00001||r<-.00001)continue;
      let p=yy*W+xx,d=o[i+2]*r+o[b+2]*u+o[c+2]*t;
      if(d<=depth[p])continue;depth[p]=d;
      if(m.map<0)buf[p]=solid;
      else{
       let sx=o[i+3]*r+o[b+3]*u+o[c+3]*t,sy=o[i+4]*r+o[b+4]*u+o[c+4]*t;
       sx*=su;sy*=sv;
       const pos=(sy|0)*tw+(sx|0),fx=((sx-(sx|0))*16)|0,fy=((sy-(sy|0))*16)|0;
       const A=data[pos],B=data[pos+1],C=data[pos+tw],D=data[pos+tw+1],rb=0xff00ff,green=0xff00;
       const u0=(16-fx)*(16-fy),u1=fx*(16-fy),u2=(16-fx)*fy,u3=fx*fy;
       buf[p]=0xff000000|((((A&rb)*u0+(B&rb)*u1+(C&rb)*u2+(D&rb)*u3)>>>8)&rb)|((((A&green)*u0+(B&green)*u1+(C&green)*u2+(D&green)*u3)>>>8)&green)
       if(m.map<3){
        const l=(o[i+5]*r+o[b+5]*u+o[c+5]*t)|0;
        if(l>0){
         const q=buf[p];
         buf[p]=0xff000000|Math.min(255,(q&255)+l)|Math.min(255,((q>>8)&255)+l)<<8|Math.min(255,((q>>16)&255)+l)<<16;
        }
       }
      }
     }
    }
   }
  }
  ctx.putImageData(pixels,0,0)
 }
}
;
(()=>{
const $=q=>document.querySelector(q),dlg=$('#booking'),spin=$('#spin');
const studio=$('#studio'),exit=$('#leave'),shade=$('#shade').getContext('2d'),pi=Math.PI,tau=2*pi;
let canvas=$('#vehicle'),mesh,draw,accelerated=false;
const reduce=matchMedia('(prefers-reduced-motion: reduce)'),images=maps.map(name=>{let im=new Image;im.src=window.WERK_TEXTURES?.[name]||(name+'.webp');return im});
const cut=t=>Math.max(0,Math.min(1,t)),ease=t=>cut(t)**2*(3-2*cut(t)),mix=(a,b,t)=>a+(b-a)*t;
const axes=[0,0,-pi/2,pi,pi/2];
const near=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
const nearest=a=>[1,2,3,4].reduce((best,i)=>Math.cos(a-axes[i])>Math.cos(a-axes[best])?i:best,1);
let angle=pi/4,part=0,opened=0,zoom=0,drag=null,transition=null,ready=false,visible=true,frameId=0,paused=reduce.matches,previous=0,resumeAt=0,velocity=0;
function backdrop(ctx,a,f){
 const {cam:C,scale,shift,eye}=camera(a,0,0),w=ctx.canvas.width;
 ctx.save();ctx.scale(w/1080,w/1080);ctx.fillStyle='#0a0b0d';ctx.fillRect(0,0,1080,600);
 function spot(u,v,rx,ry,col,off='#0000'){
 ctx.save();ctx.translate(u,v);ctx.scale(rx,ry);let g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,off);ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 spot(540,335,715,424,'#acafb5','#111216');
 const floor=ctx.createLinearGradient(0,417,0,600);floor.addColorStop(0,'#26272a00');floor.addColorStop(.21,'#303134');floor.addColorStop(.5,'#292a2d');floor.addColorStop(1,'#0a0b0d');
 ctx.fillStyle=floor;ctx.fillRect(0,417,1080,185);spot(540,494,660,69,'#8e919888');
 ctx.globalAlpha=Math.max(0,1-f*2.7);
 function floorSpot(x,z,rx,ry,alpha){
 x-=eye[0];let y=-eye[1],k=scale*540/(1-(C[2]*x+C[5]*y+C[8]*z)/2180);
 let u=540+540*scale*shift[0]+(C[0]*x+C[6]*z)*k,v=300-540*scale*shift[1]-(C[1]*x+C[4]*y+C[7]*z)*k;
 spot(u,v-4,rx*k,ry*k,'rgba(0,0,0,'+alpha+')')
 }
 for(let x=91;x<710;x+=54)for(let z of [-85,0,85])floorSpot(x,z,124,24,.76);
 for(let x of [160,605])for(let z of [-128,128]){floorSpot(x,z,66,8,1);floorSpot(x,z,96,11,.77)}
 ctx.restore()
}

function shadow(){backdrop(shade,angle,zoom)}
function resize(){
 let width=Math.max(360,Math.min(accelerated?2304:936,Math.ceil(studio.clientWidth*(accelerated?Math.min(2.4,devicePixelRatio*1.8):1)/18)*18));
 if(width!==canvas.width){canvas.width=width;canvas.height=width*5/9}
}
let lastZoom=-1;
function paint(){
 if(zoom!==lastZoom){studio.parentElement.style.setProperty("--zoom",zoom.toFixed(5));lastZoom=zoom}
 shadow();draw(angle,part,opened,zoom);
}
function tick(t){
 frameId=0;
 if(!visible||!ready||document.hidden)return;
 const dt=previous?Math.min(64,t-previous):0;previous=t;
 if(transition){
  const m=transition,elapsed=reduce.matches?5000:t-m.time;
  if(m.inward){
   angle=m.start+(m.end-m.start)*ease(elapsed/m.turn);
   opened=ease((elapsed-m.turn*.7)/780);
   zoom=ease((elapsed-m.turn*.7-340)/1150);
   if(zoom===1)transition=null
  }else{
   zoom=m.zoom*(1-ease(elapsed/780));
   opened=m.open*(1-ease((elapsed-320*m.zoom)/620));
   if(!opened&&!zoom){part=0;transition=null;resumeAt=t+240}
  }
 }else if(!drag&&!part&&!paused){
  if(t>resumeAt)angle-=tau*dt/24000*ease((t-resumeAt)/700);
  if(velocity){angle+=velocity*dt;velocity*=Math.exp(-dt/145);if(Math.abs(velocity)<.00001)velocity=0}
 }
 paint();
 if(transition||(!part&&!drag&&!paused))schedule()
}
function schedule(){if(!frameId&&ready&&visible&&!document.hidden)frameId=requestAnimationFrame(tick)}
function state(inward){
 exit.hidden=!inward;studio.classList.toggle('detail',inward);
 studio.setAttribute('aria-label',inward?'Вернуться к вращению автомобиля':'Осмотреть автомобиль. Стрелки поворачивают, Enter или пробел открывает ближайшую часть.')
}
function inspect(id){
 if(!ready)return;
 velocity=0;part=id;
 const end=near(angle,axes[id]);
 transition={inward:true,start:angle,end,time:performance.now(),turn:Math.max(120,Math.sqrt(Math.abs(end-angle))*630)};
 state(true);schedule()
}
function leave(){
 if(!part||transition?.inward===false)return;
 transition={inward:false,time:performance.now(),zoom,open:opened};state(false);schedule()
}
// Choose the visible end or door by projecting the front and rear corners.
function selectAt(clientX){
 let rect=studio.getBoundingClientRect(),u=(clientX-rect.left)/rect.width*2-1;
 let s=Math.sin(angle),c=Math.cos(angle);
 if(Math.abs(u)<.12||Math.abs(c)<.3||Math.abs(s)<.26)return nearest(angle);
 let {scale,shift}=camera(angle,0,0);
 let x=-Math.sign(s)*277,z=Math.sign(c)*130;
 let seam=((x*c+z*s)/(1-(z*c-x*s)/2180)+shift[0])*scale;
 return (u-seam)*Math.sign(s*c)<0?(s>0?4:2):(c>0?1:3)
}
studio.onpointerdown=e=>{
 if(!ready||!e.isPrimary||e.button!==0||e.target===exit)return;
 studio.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,t:e.timeStamp,moving:false,from:angle};
 velocity=0
};
studio.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 let dx=e.clientX-drag.x;
 if(!drag.moving&&Math.abs(dx)<5)return;
 if(!drag.moving){drag.moving=true;drag.from=angle;
  if(part)leave();else transition=null;studio.classList.add('dragging')
 }
 let k=pi*1.43/studio.clientWidth;
 angle=drag.from+dx*k*(1-zoom);
 velocity=Math.max(-.004,Math.min(.004,(e.clientX-drag.last)*k/Math.max(8,e.timeStamp-drag.t)));
 drag.last=e.clientX;drag.t=e.timeStamp;schedule()
};
function release(e){
 if(!drag||drag.id!==e.pointerId)return;
 let old=drag;drag=null;studio.classList.remove('dragging');
 if(e.type==='pointerup'&&!old.moving&&Math.abs(e.clientY-old.y)<9){
  if(part)leave();else inspect(selectAt(e.clientX))
 }else{
  if(e.timeStamp-old.t>70||e.type!=='pointerup'||reduce.matches)velocity=0;
  resumeAt=performance.now()+950;schedule()
 }
}
studio.onpointerup=studio.onlostpointercapture=studio.onpointercancel=release;
exit.onclick=()=>{leave();studio.focus({preventScroll:true})};
document.addEventListener('keydown',e=>{
 if(!visible||!ready||dlg.open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'){leave();return}
 if(e.target!==studio&&e.target!==document.body)return;
 if(['ArrowRight','ArrowLeft'].includes(e.key)){
  e.preventDefault();if(part){leave();return}
  angle+=e.key==='ArrowRight'?-pi/16:pi/16;resumeAt=performance.now()+1300;schedule()
 }
 if(e.target===studio&&(e.key==='Enter'||e.key===' ')){
  e.preventDefault();if(part)leave();else inspect(nearest(angle))
 }
});
if(window.IntersectionObserver)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;previous=0;schedule()}).observe(studio);
document.addEventListener('visibilitychange',()=>{previous=0;schedule()});
window.addEventListener('resize',()=>{if(ready){resize();schedule()}});
reduce.addEventListener?.('change',()=>{paused=reduce.matches;schedule()});

document.querySelectorAll('[data-zone]').forEach(btn=>btn.addEventListener('click',e=>{
 if(!ready)return;
 e.preventDefault();if(!part)inspect(+btn.dataset.zone)
}));
function restoreVideo(){
 ready=false;studio.classList.remove('loaded');state(false);
 spin.currentTime=((pi/4-angle)/tau%1+1)%1*24;
 spin.play().catch(()=>{});
}
function init(){
 try{draw=gpu(canvas,mesh,images);accelerated=true}
 catch(error){
  const fresh=canvas.cloneNode();canvas.replaceWith(fresh);canvas=fresh;
  draw=software(canvas,mesh,images);accelerated=false
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();restoreVideo()});
 canvas.addEventListener('webglcontextrestored',init);
 angle=pi/4-spin.currentTime*tau/24;
 resize();paint();ready=true;studio.classList.add('loaded');spin.pause();schedule()
}
async function loadGeometry(){
 try{
  if(window.WERK_TEXTURES)return buildCar();
  const res=await fetch('f90.bin');
  if(!res.ok)throw Error('Missing geometry');
  let stream=res.body.pipeThrough(new DecompressionStream('gzip'));
  const bytes=await new Response(stream).arrayBuffer(),data=new Float32Array(bytes);
  let p=1,parts=[];
  for(let i=0;i<data[0];i++){
   const joint=Array.from(data.subarray(p,p+6));p+=6;
   const map=data[p++],nv=data[p++],ni=data[p++];
   const v=data.subarray(p,p+nv);p+=nv;
   const ix=new Uint32Array(bytes,p*4,ni);p+=ni;
   parts.push({v,ix,joint,map})
  }
  if(p!==data.length||!parts.length)throw Error('Incomplete geometry');
  return parts
 }catch{return buildCar()}
}
Promise.all([loadGeometry(),...images.map(im=>im.decode())]).then(([model])=>{mesh=model;init()}).catch(error=>{console.error(error);studio.classList.add('unavailable')})
})();
;
})();
