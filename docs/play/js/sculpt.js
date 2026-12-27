/*! Cragwild. (c) 2026 D3stiny. All rights reserved. No license to copy, re-host or reuse. https://d3stiny334.github.io/cragwild/terms.html */
import*as b from"three";import{S as T}from"./shaders.js?v=1f54662a";import{Boxes as R}from"./render.js?v=1f54662a";import{SC as k}from"./entities.js?v=1f54662a";import{ZOO as L}from"./zoo.js?v=1f54662a";import{loadSkins as _,dress as A}from"./skins.js?v=1f54662a";const N=T.BOXV.slice(0,T.BOXV.indexOf("in vec3 position")),Z=T.BOXF.slice(0,T.BOXF.indexOf("in vec3 vP,vN,vO")),E=`in vec4 bI,bW; uniform highp sampler2D uBn;
#ifdef RIG
#define ST 4
out vec4 vT;
#else
#define ST 3
#endif
mat4 bone(){mat4 m=mat4(0.);for(int k=0;k<3;k++){int b=int(bI[k]+.5)*ST;float w=bW[k];if(w<=0.)continue;vec4 a=texelFetch(uBn,ivec2(b,gl_InstanceID),0),c=texelFetch(uBn,ivec2(b+1,gl_InstanceID),0),d=texelFetch(uBn,ivec2(b+2,gl_InstanceID),0);
#ifdef RIG
 vT=(k==0?vec4(0.):vT)+w*texelFetch(uBn,ivec2(b+3,gl_InstanceID),0);
#endif
 m+=w*mat4(vec4(a.x,c.x,d.x,0),vec4(a.y,c.y,d.y,0),vec4(a.z,c.z,d.z,0),vec4(a.w,c.w,d.w,1));}return m;}`,Y=`in vec3 position; in vec2 uv; in vec4 iA,iB,iC,iD,iE; uniform mat4 viewMatrix,projectionMatrix; out vec3 vP,vO; out vec2 vU; out vec3 vX,vY,vZ; flat out vec4 vC,vL;
#ifdef BONES
 flat out vec2 vF;
${E}
#endif
void main(){vC=iD;vL=iE;vU=uv;vO=position;
#ifdef BONES
 vF=iB.xy;mat4 m=bone();vec3 p=(m*vec4(position,1.)).xyz;vX=m[0].xyz;vY=m[1].xyz;vZ=m[2].xyz;
#else
 mat3 m=mat3(iA.xyz,iB.xyz,iC.xyz);vec3 p=m*position+vec3(iA.w,iB.w,iC.w);vec3 s=vec3(dot(iA.xyz,vec3(1)),0.,0.);vec3 q=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))+1e-9;vX=m[0]/q.x*sqrt(q.x);vY=m[1]/q.y*sqrt(q.x);vZ=m[2]/q.z*sqrt(q.x);
 #ifdef SWAY
 float h=clamp(position.y+.5,0.,1.2);h*=h;float r=length(m[1])*SWAY;p.xz+=vec2(sin(uTime*1.1+iA.w*.7+position.y*2.),cos(uTime*.9+iC.w*.6+position.y*1.7))*h*r;
 #endif
#endif
 vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(vL.w>=500.)gl_Position.z=(gl_Position.z/gl_Position.w*.04-.95)*gl_Position.w;}`,G=`in vec3 vP,vO; in vec2 vU; in vec3 vX,vY,vZ; flat in vec4 vC,vL; uniform sampler2D uC,uN,uM; uniform vec3 uSc;
#ifdef BONES
flat in vec2 vF;
#endif
#ifdef RIG
in vec4 vT;
#endif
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
 em=m.z*.9;
 #ifdef RIG
 c=min(c*vT.rgb,vec3(1.));em*=vT.a;
 #endif
 em+=vC.a;c=mix(c,vec3(1.,c.gb*.4),clamp(vC.a*3.,0.,.8));
 #endif
#endif
#ifdef DYE
 float dd=distance(uCam,vP);if(dd<9.){float g=vn(vP.xz*31.+vP.y*27.)*.6+vn(vP.zy*67.+vP.x*51.)*.4;c*=mix(1.,.74+.52*g,smoothstep(9.,2.,dd));}
#endif
 #ifdef BONES
 if(vF.y>0.){float e=vF.x-vP.y,a=smoothstep(-.03,.03,e)*vF.y,l=smoothstep(.10,.0,abs(e)),g=smoothstep(.80,1.,abs(fract(vP.y*9.)*2.-1.))*.5+smoothstep(.86,1.,abs(fract((vP.x+vP.z)*6.)*2.-1.))*.35;c=mix(c,vec3(.18,.80,.92),a*(.30+.5*g)+l*.7);em=max(em,a*(.18+.6*g)+l);}
 #endif
 vec3 n=normalize(vX*q.x+vY*q.y+vZ*q.z);
 if(!gl_FrontFacing)n=-n;
 
 float ao=m.x;
#ifdef DYE
 ao=mix(.45,1.,ao);
#endif
 finish(vP,c*mix(.80,1.,ao),n,rough,tr,em,vL.x,LC[int(lz+.5)]*pow(vL.y,2.3)*2.3,ao);}`,X=`precision highp float; precision highp int; in vec3 position; in vec4 iE; uniform mat4 viewMatrix,projectionMatrix; ${E} void main(){gl_Position=projectionMatrix*viewMatrix*bone()*vec4(position,1.);}`,j="precision highp float; out vec4 o; void main(){o=vec4(1);}",P="?v=1f54662a",O=F=>({value:F});export class Cast{constructor(t,n,o,r={}){this.R=t,this.name=n,this.on=0;const s=this.b=new R(o,.04);s.re=null,s.still=r.still;const v=this.own={uC:O(null),uN:O(null),uM:O(null),uSc:O(new b.Vector3(1,1,1))},e={};if(r.bones){e.BONES=1,r.rig&&(e.RIG=1),r.rig||(this.B=new Float32Array(384*o)),r.rig&&(v.uBn=O(null));const a=r.rig?{}:this.bt=new b.DataTexture(this.B,96,o,b.RGBAFormat,b.FloatType);a.minFilter=a.magFilter=b.NearestFilter,r.rig||(v.uBn=O(a))}r.dye&&(e.DYE=1),r.metal&&(e.METAL=1),r.ore&&(e.ORE=1),r.sway&&(e.SWAY=r.sway.toFixed(3));const u=(a,c,i)=>{const d=new b.RawShaderMaterial({glslVersion:b.GLSL3,vertexShader:a,fragmentShader:c,uniforms:{...t.U,...v},side:r.both?b.DoubleSide:b.FrontSide});return d.userData.extra=i,d.defines={...t.M.box.defines,...i},t.mats.push(d),d};this.mat=u(N+Y,Z+G,e),this.sh=r.bones?u(X,j,e):t.M.sBox,this.o=r,this.cb=[],this.max=o,this.seen=0;const h=s.flush.bind(s);s.flush=()=>{this.on&&(this.m.visible=s.n>0,this.s.visible=s.n>0&&!r.held,this.bt&&s.n&&!this.nb&&(this.bt.needsUpdate=!0),h())},this.load()}async load(){try{const t=this.o.small??matchMedia("(pointer:coarse)").matches,n="art/"+this.name,o=!this.o.one&&t?"_s":"",r=async m=>{const g=await fetch(n+"_"+m+o+".webp"+P);if(!g.ok)throw 0;const S=await createImageBitmap(await g.blob(),{colorSpaceConversion:"none",premultiplyAlpha:"none"}),M=new b.Texture(S);return M.flipY=!1,M.generateMipmaps=!0,M.minFilter=b.LinearMipmapLinearFilter,M.magFilter=b.LinearFilter,M.anisotropy=t?2:6,M.needsUpdate=!0,M.onUpdate=()=>{S.close?.(),M.onUpdate=null},M},[s,v,e,u]=await Promise.all([fetch(n+".bin"+P).then(m=>{if(!m.ok)throw 0;return m.arrayBuffer()}),r("c"),r("n"),r("m")]),h=new DataView(s).getUint32(0,!0),a=JSON.parse(new TextDecoder().decode(new Uint8Array(s,4,h))),c=a.v;let i=4+h;const d=new Uint16Array(s,i,c*4);i+=c*8;const C=new Uint16Array(s,i,c*2);i+=c*4+c*4;const p=a.nb,B=p?new Uint16Array(s.slice(i,i+c*8)):new Uint8Array(s,i,c*4);i+=c*(p?8:4);const w=new Uint8Array(s,i,c*4);if(i+=c*4,p){this.nb=p,this.rest=new Float32Array(s.slice(i,i+p*48)),i+=p*48,this.sig=new Float32Array(s.slice(i,i+p*32)),i+=p*32,this.B=new Float32Array(p*16*this.max);const m=this.bt=new b.DataTexture(this.B,p*4,this.max,b.RGBAFormat,b.FloatType);m.minFilter=m.magFilter=b.NearestFilter,this.own.uBn.value=m}const y=c<65536?new Uint16Array(s.slice(i,i+a.i*2)):new Uint32Array(s.slice(i,i+a.i*4)),l=new Float32Array(c*3);for(let m=0;m<c;m++)for(let g=0;g<3;g++)l[m*3+g]=a.lo[g]+d[m*4+g]/65535*(a.hi[g]-a.lo[g]);const f=this.b.geo;f.deleteAttribute("normal"),f.deleteAttribute("aB"),f.setIndex(new b.BufferAttribute(y,1)),f.setAttribute("position",new b.BufferAttribute(l,3)),f.setAttribute("uv",new b.BufferAttribute(C,2,!0)),this.o.bones&&(f.setAttribute("bI",new b.BufferAttribute(B,4)),f.setAttribute("bW",new b.BufferAttribute(w,4,!0))),this.own.uC.value=v,this.own.uN.value=e,this.own.uM.value=u;const z=this.R;this.m=new b.Mesh(f,this.mat),this.s=new b.Mesh(f,this.sh),this.m.frustumCulled=this.s.frustumCulled=!1,this.m.visible=this.s.visible=!1,z.opaque.add(this.m),z.shadow.add(this.s),z.batches.push(this.b),this.on=1,this.b.dirty=1;for(const m of this.cb)m()}catch{this.bad=1}}pose(t,n,o,r,s){const{nb:v,rest:e,sig:u,B:h}=this;let a=0;for(;a<n-1&&t[a*20+16]+t[a*20+17]<=0;)a++;this.b.put(1,0,0,s?s[0]:0,s?s[1]:0,0,0,0,1,t[9],t[10],t[11],1,1,1,o,t[a*20+16],t[a*20+17],t[a*20+18],0);let c=(this.b.n-1)*v*16,i=0;this.bt.needsUpdate=!0;const d=(p,B)=>{const w=p*20,y=B*8;if(Math.abs(t[w+19]-u[y+3])>.02)return 0;const l=Math.hypot(t[w],t[w+1],t[w+2])*Math.hypot(t[w+3],t[w+4],t[w+5])*Math.hypot(t[w+6],t[w+7],t[w+8])/(u[y+5]+1e-9);return l>.9&&l<1.12||Math.abs(t[w+12]-u[y])+Math.abs(t[w+13]-u[y+1])+Math.abs(t[w+14]-u[y+2])<.24+o*3},C=n===v;for(let p=0;p<v;p++,c+=16){if(!C){let l=i<n&&d(i,p);if(!l){for(let f=1;f<9&&i+f<n;f++)if(d(i+f,p)){let z=1;for(let m=1;m<=f&&p+m<v;m++)d(i,p+m)&&(z=0);if(z||f<3){for(;f>0;f--)r?.(i++);l=!0}break}}if(!l){for(let f=0;f<12;f++)h[c+f]=0;h[c+3]=t[9],h[c+7]=t[10],h[c+11]=t[11],h[c+12]=h[c+13]=h[c+14]=h[c+15]=1;continue}}const B=i++*20,w=p*12;for(let l=0;l<3;l++){const f=t[B+l],z=t[B+3+l],m=t[B+6+l];for(let g=0;g<4;g++)h[c+l*4+g]=f*e[w+g]+z*e[w+4+g]+m*e[w+8+g];h[c+l*4+3]+=t[B+9+l]}const y=p*8;for(let l=0;l<3;l++)h[c+12+l]=Math.min(4,(t[B+12+l]+.05)/(u[y+l]+.05));h[c+15]=u[y+4]>.02?Math.min(3,Math.max(0,t[B+15]/u[y+4])):1}if(!C&&r)for(;i<n;)r(i++)}free(){if(!this.on)return;const t=this.R,n=this.b.geo;t.opaque.remove(this.m),t.shadow.remove(this.s);const o=t.batches.indexOf(this.b);o>=0&&t.batches.splice(o,1),n.dispose();for(const r of["uC","uN","uM"])this.own[r].value?.dispose(),this.own[r].value=null;this.bt?.dispose(),this.on=0}begin(t,n=0,o){this.b.put(1,0,0,o?o[0]:0,o?o[1]:0,0,0,0,1,0,0,0,1,1,1,n,t[0],t[1],t[2],0),this.i=this.b.n-1}set(t,n,o,r,s){const v=this.B,e=(this.i*96+t*3)*4,{X:u,Y:h,Z:a}=n,c=n.o;let i=0;for(const d of["x","y","z"])v[e+i]=u[d],v[e+i+1]=h[d],v[e+i+2]=a[d],v[e+i+3]=c[d]-u[d]*o-h[d]*r-a[d]*s,i+=4}}export const seven=F=>Math.round(F[0]*6)*49+Math.round(F[1]*6)*7+Math.round(F[2]*6);const W=["axe","spade","hoe","blade"];export class Sculpts{constructor(t){this.g=t,this.name="sculpt",this.C={},this.Z={},this.A=new Float32Array(1024*20);const n=t.R;_(n),this.C.fathomneck=new Cast(n,"fathomneck",6,{bones:1}),this.C.pick=new Cast(n,"pick",24,{metal:1}),this.C.ore=new Cast(n,"coral_ore",40,{ore:1,one:1}),this.C.ore2=new Cast(n,"coral_ore_far",60,{ore:1,one:1}),this.C.nugget=new Cast(n,"coral_nugget",60,{ore:1,one:1});const o=t.mobBox,r=o.reset.bind(o);o.reset=()=>{r();for(const s of Object.values(this.C))s.b.reset();for(const s in this.Z)this.Z[s].b.reset()},k.paint=(...s)=>this.paint(...s),k.get=(s,v)=>this.get(s,v)}update(){A(this.g);const t=this.g.time||0;if(!(t-(this.sw||0)<8&&t>=(this.sw||0))){this.sw=t;for(const n in this.Z){const o=this.Z[n];o?.on&&Math.abs(t-o.seen)>90&&(o.free(),delete this.Z[n])}}}paint(t,n,o,r,s,v){const e=k.DRAW[t],u=this.g.mobBox,h=L[t];if(!h||n.b!==u||t==="fathomneck")return e(n,o,r,s);let a=this.Z[t];if(a||(a=this.Z[t]=new Cast(this.g.R,"a_"+t,h,{bones:1,rig:1,one:h<0}),a.t0=performance.now()),a.seen=this.g.time||0,!a.on){a.bad||!(v>10)||performance.now()-a.t0>4e3?e(n,o,r,s):this.mute(n,o,r,s,e);return}if(a.b.n>=a.b.max)return e(n,o,r,s);const c=Object.hasOwn(u,"put")?this.g.scan?.fe:null,i=this.mute(n,o,r,s,e),d=this.A;i&&a.pose(d,i,Math.max(0,o.flash>0?Math.min(1,o.flash)*.5:0),C=>u.put(...d.subarray(C*20,C*20+20)),c)}mute(t,n,o,r,s){const v=this.g.mobBox,e=this.A,u=Object.hasOwn(v,"put")?v.put:null;let h=0;v.put=(a,c,i,d,C,p,B,w,y,l,f,z,m,g,S,M,D,U,q,I)=>{if(h>=1024)return;const x=h++*20;e[x]=a,e[x+1]=c,e[x+2]=i,e[x+3]=d,e[x+4]=C,e[x+5]=p,e[x+6]=B,e[x+7]=w,e[x+8]=y,e[x+9]=l,e[x+10]=f,e[x+11]=z,e[x+12]=m,e[x+13]=g,e[x+14]=S,e[x+15]=M,e[x+16]=D,e[x+17]=U,e[x+18]=q,e[x+19]=I};try{s(t,n,o,r)}finally{u?v.put=u:delete v.put}return h}get(t,n){!this.C[t]&&W.includes(t)&&(this.C[t]=new Cast(this.g.R,t,24,{metal:1}));const o=this.C[t];return o&&o.on&&(!n||n===this.g.mobBox)?o:null}}
