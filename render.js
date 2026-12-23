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
