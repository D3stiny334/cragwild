/*! Cragwild. (c) 2026 D3stiny. All rights reserved. No license to copy, re-host or reuse. https://d3stiny334.github.io/cragwild/terms.html */
import*as n from"three";import{S as g}from"./shaders.js?v=347a774a";import{Boxes as F}from"./render.js?v=347a774a";import{SC as k}from"./entities.js?v=347a774a";const O=g.BOXV.slice(0,g.BOXV.indexOf("in vec3 position")),U=g.BOXF.slice(0,g.BOXF.indexOf("in vec3 vP,vN,vO")),B="in vec4 bI,bW; uniform highp sampler2D uBn; mat4 bone(){mat4 m=mat4(0.);for(int k=0;k<3;k++){int b=int(bI[k]+.5)*3;float w=bW[k];if(w<=0.)continue;vec4 a=texelFetch(uBn,ivec2(b,gl_InstanceID),0),c=texelFetch(uBn,ivec2(b+1,gl_InstanceID),0),d=texelFetch(uBn,ivec2(b+2,gl_InstanceID),0);m+=w*mat4(vec4(a.x,c.x,d.x,0),vec4(a.y,c.y,d.y,0),vec4(a.z,c.z,d.z,0),vec4(a.w,c.w,d.w,1));}return m;}",D=`in vec3 position; in vec2 uv; in vec4 iA,iB,iC,iD,iE; uniform mat4 viewMatrix,projectionMatrix; out vec3 vP,vO; out vec2 vU; out vec3 vX,vY,vZ; flat out vec4 vC,vL;
#ifdef BONES
${B}
#endif
void main(){vC=iD;vL=iE;vU=uv;vO=position;
#ifdef BONES
 mat4 m=bone();vec3 p=(m*vec4(position,1.)).xyz;vX=m[0].xyz;vY=m[1].xyz;vZ=m[2].xyz;
#else
 mat3 m=mat3(iA.xyz,iB.xyz,iC.xyz);vec3 p=m*position+vec3(iA.w,iB.w,iC.w);vec3 s=vec3(dot(iA.xyz,vec3(1)),0.,0.);vec3 q=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))+1e-9;vX=m[0]/q.x*sqrt(q.x);vY=m[1]/q.y*sqrt(q.x);vZ=m[2]/q.z*sqrt(q.x);
 #ifdef SWAY
 float h=clamp(position.y+.5,0.,1.2);h*=h;float r=length(m[1])*SWAY;p.xz+=vec2(sin(uTime*1.1+iA.w*.7+position.y*2.),cos(uTime*.9+iC.w*.6+position.y*1.7))*h*r;
 #endif
#endif
 vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(vL.w>=500.)gl_Position.z=(gl_Position.z/gl_Position.w*.04-.95)*gl_Position.w;}`,L=`in vec3 vP,vO; in vec2 vU; in vec3 vX,vY,vZ; flat in vec4 vC,vL; uniform sampler2D uC,uN,uM; uniform vec3 uSc;
void main(){vec3 c=texture(uC,vU).rgb,m=texture(uM,vU).rgb,q=texture(uN,vU).xyz*2.-1.;float lz=vL.z,tr=0.,em=0.,rough=clamp(m.y,.05,1.);
#ifdef DYE
 if(c.b<.1)discard;float cd=floor(vL.z+.5);vec3 tp=pow(vec3(floor(cd/4096.),mod(floor(cd/64.),64.),mod(cd,64.))/63.,vec3(.85)),b=pow(vC.rgb,vec3(.8));lz=2.;float t=c.r,po=smoothstep(.45,1.,c.b);
 float v=vn(vP.xz*.9+vP.y)*.6+vn(vP.zx*3.1+vP.y*2.)*.4;b=mix(b,b.gbr*.55+b*.6,(v-.5)*.35);vec3 k=mix(b*.92,tp,t)*(.40+1.40*c.g);k=mix(k,min(tp*1.12+.08,vec3(1.)),po*.55);
 float dk=max(uEcl.w*.85,smoothstep(.62,.12,vL.x));em=max(vC.a*dk*(.10+.75*smoothstep(.35,1.,t)+.5*po+m.z),.26*(.35+c.g)*smoothstep(0.,.35,vL.x+dk*.4));tr=.45;c=min(k,vec3(1.));
#else
 #ifdef ORE
 float cd=floor(vL.w+.5);vec3 mt=vec3(floor(cd/49.),mod(floor(cd/7.),7.),mod(cd,7.))/6.;c=min(mix(c*vC.rgb*1.2,c*(mt*1.15+.06),m.z),vec3(1.));em=vC.a*m.z;
 #elif defined(METAL)
 c=min(c*1.22*mix(vec3(1.),vC.rgb*1.35,m.z),vec3(1.));rough=mix(rough,max(rough,.40),m.z);em=vC.a;
 #else
 em=m.z*.9+vC.a;c=mix(c,vec3(1.,c.gb*.4),clamp(vC.a*3.,0.,.8));
 #endif
#endif
#ifdef DYE
 float dd=distance(uCam,vP);if(dd<9.){float g=vn(vP.xz*31.+vP.y*27.)*.6+vn(vP.zy*67.+vP.x*51.)*.4;c*=mix(1.,.74+.52*g,smoothstep(9.,2.,dd));}
#endif
 vec3 n=normalize(vX*q.x+vY*q.y+vZ*q.z);
 if(!gl_FrontFacing)n=-n;
 
 float ao=m.x;
#ifdef DYE
 ao=mix(.45,1.,ao);
#endif
 finish(vP,c*mix(.80,1.,ao),n,rough,tr,em,vL.x,LC[int(lz+.5)]*pow(vL.y,2.3)*2.3,ao);}`,q=`precision highp float; precision highp int; in vec3 position; in vec4 iE; uniform mat4 viewMatrix,projectionMatrix; ${B} void main(){gl_Position=projectionMatrix*viewMatrix*bone()*vec4(position,1.);}`,_="precision highp float; out vec4 o; void main(){o=vec4(1);}",C="?v=347a774a",w=p=>({value:p});export class Cast{constructor(e,s,c,o={}){this.R=e,this.name=s,this.on=0;const t=this.b=new F(c,.04);t.still=o.still;const l=this.own={uC:w(null),uN:w(null),uM:w(null),uSc:w(new n.Vector3(1,1,1))},v={};if(o.bones){v.BONES=1,this.B=new Float32Array(384*c);const a=this.bt=new n.DataTexture(this.B,96,c,n.RGBAFormat,n.FloatType);a.minFilter=a.magFilter=n.NearestFilter,l.uBn=w(a)}o.dye&&(v.DYE=1),o.metal&&(v.METAL=1),o.ore&&(v.ORE=1),o.sway&&(v.SWAY=o.sway.toFixed(3));const b=(a,r,i)=>{const m=new n.RawShaderMaterial({glslVersion:n.GLSL3,vertexShader:a,fragmentShader:r,uniforms:{...e.U,...l},side:o.both?n.DoubleSide:n.FrontSide});return m.userData.extra=i,m.defines={...e.M.box.defines,...i},e.mats.push(m),m};this.mat=b(O+D,U+L,v),this.sh=o.bones?b(q,_,v):e.M.sBox,this.o=o,this.cb=[];const x=t.flush.bind(t);t.flush=()=>{this.on&&(this.m.visible=t.n>0,this.s.visible=t.n>0&&!o.held,this.bt&&t.n&&(this.bt.needsUpdate=!0),x())},this.load()}async load(){try{const e=this.o.small??matchMedia("(pointer:coarse)").matches,s="art/"+this.name,c=!this.o.one&&e?"_s":"",o=async h=>{const u=await fetch(s+"_"+h+c+".webp"+C);if(!u.ok)throw 0;const A=await createImageBitmap(await u.blob(),{colorSpaceConversion:"none",premultiplyAlpha:"none"}),d=new n.Texture(A);return d.flipY=!1,d.generateMipmaps=!0,d.minFilter=n.LinearMipmapLinearFilter,d.magFilter=n.LinearFilter,d.anisotropy=e?2:6,d.needsUpdate=!0,d.onUpdate=()=>{A.close?.(),d.onUpdate=null},d},[t,l,v,b]=await Promise.all([fetch(s+".bin"+C).then(h=>{if(!h.ok)throw 0;return h.arrayBuffer()}),o("c"),o("n"),o("m")]),x=new DataView(t).getUint32(0,!0),a=JSON.parse(new TextDecoder().decode(new Uint8Array(t,4,x))),r=a.v;let i=4+x;const m=new Uint16Array(t,i,r*4);i+=r*8;const M=new Uint16Array(t,i,r*2);i+=r*4+r*4;const P=new Uint8Array(t,i,r*4);i+=r*4;const E=new Uint8Array(t,i,r*4);i+=r*4;const S=r<65536?new Uint16Array(t.slice(i,i+a.i*2)):new Uint32Array(t.slice(i,i+a.i*4)),z=new Float32Array(r*3);for(let h=0;h<r;h++)for(let u=0;u<3;u++)z[h*3+u]=a.lo[u]+m[h*4+u]/65535*(a.hi[u]-a.lo[u]);const f=this.b.geo;f.deleteAttribute("normal"),f.deleteAttribute("aB"),f.setIndex(new n.BufferAttribute(S,1)),f.setAttribute("position",new n.BufferAttribute(z,3)),f.setAttribute("uv",new n.BufferAttribute(M,2,!0)),this.o.bones&&(f.setAttribute("bI",new n.BufferAttribute(P,4)),f.setAttribute("bW",new n.BufferAttribute(E,4,!0))),this.own.uC.value=l,this.own.uN.value=v,this.own.uM.value=b;const y=this.R;this.m=new n.Mesh(f,this.mat),this.s=new n.Mesh(f,this.sh),this.m.frustumCulled=this.s.frustumCulled=!1,this.m.visible=this.s.visible=!1,y.opaque.add(this.m),y.shadow.add(this.s),y.batches.push(this.b),this.on=1,this.b.dirty=1;for(const h of this.cb)h()}catch{this.bad=1}}begin(e,s=0){this.b.put(1,0,0,0,1,0,0,0,1,0,0,0,1,1,1,s,e[0],e[1],e[2],0),this.i=this.b.n-1}set(e,s,c,o,t){const l=this.B,v=(this.i*96+e*3)*4,{X:b,Y:x,Z:a}=s,r=s.o;let i=0;for(const m of["x","y","z"])l[v+i]=b[m],l[v+i+1]=x[m],l[v+i+2]=a[m],l[v+i+3]=r[m]-b[m]*c-x[m]*o-a[m]*t,i+=4}}export const seven=p=>Math.round(p[0]*6)*49+Math.round(p[1]*6)*7+Math.round(p[2]*6);export class Sculpts{constructor(e){this.g=e,this.name="sculpt",this.C={};const s=e.R;this.C.fathomneck=new Cast(s,"fathomneck",6,{bones:1}),this.C.pick=new Cast(s,"pick",24,{metal:1}),this.C.ore=new Cast(s,"coral_ore",40,{ore:1,one:1}),this.C.ore2=new Cast(s,"coral_ore_far",60,{ore:1,one:1}),this.C.nugget=new Cast(s,"coral_nugget",60,{ore:1,one:1});const c=e.mobBox,o=c.reset.bind(c);c.reset=()=>{o();for(const t of Object.values(this.C))t.b.reset()},k.get=(t,l)=>this.get(t,l)}get(e,s){const c=this.C[e];return c&&c.on&&(!s||s===this.g.mobBox)?c:null}}
