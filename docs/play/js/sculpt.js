/*! Cragwild. (c) 2026 D3stiny. All rights reserved. No license to copy, re-host or reuse. https://d3stiny334.github.io/cragwild/terms.html */
import*as b from"three";import{S}from"./shaders.js?v=bd21f4a2";import{Boxes as L}from"./render.js?v=bd21f4a2";import{SC as P}from"./entities.js?v=bd21f4a2";import{ZOO as A}from"./zoo.js?v=bd21f4a2";import{loadSkins as N,dress as _}from"./skins.js?v=bd21f4a2";const Y=S.BOXV.slice(0,S.BOXV.indexOf("in vec3 position")),Z=S.BOXF.slice(0,S.BOXF.indexOf("in vec3 vP,vN,vO")),T=`in vec4 bI,bW; uniform highp sampler2D uBn;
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
 m+=w*mat4(vec4(a.x,c.x,d.x,0),vec4(a.y,c.y,d.y,0),vec4(a.z,c.z,d.z,0),vec4(a.w,c.w,d.w,1));}return m;}`,G=`in vec3 position; in vec2 uv; in vec4 iA,iB,iC,iD,iE; uniform mat4 viewMatrix,projectionMatrix; out vec3 vP,vO; out vec2 vU; out vec3 vX,vY,vZ; flat out vec4 vC,vL;
#ifdef BONES
 flat out vec2 vF;
${T}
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
 vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(vL.w>=500.)gl_Position.z=(gl_Position.z/gl_Position.w*.04-.95)*gl_Position.w;}`,X=`in vec3 vP,vO; in vec2 vU; in vec3 vX,vY,vZ; flat in vec4 vC,vL; uniform sampler2D uC,uN,uM; uniform vec3 uSc;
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
#if defined(DYE)||defined(GRIT)
 float dd=distance(uCam,vP);if(dd<9.){float g=vn(vP.xz*31.+vP.y*27.)*.6+vn(vP.zy*67.+vP.x*51.)*.4;c*=mix(1.,.74+.52*g,smoothstep(9.,2.,dd));}
#endif
 #ifdef BONES
 if(vF.y>0.){float e=vF.x-vP.y,a=smoothstep(-.03,.03,e)*vF.y,l=smoothstep(.10,.0,abs(e)),g=smoothstep(.80,1.,abs(fract(vP.y*9.)*2.-1.))*.5+smoothstep(.86,1.,abs(fract((vP.x+vP.z)*6.)*2.-1.))*.35;c=mix(c,vec3(.18,.80,.92),a*(.30+.5*g)+l*.7);em=max(em,a*(.18+.6*g)+l);}
 #endif
 vec3 n=normalize(vX*q.x+vY*q.y+vZ*q.z);
 if(!gl_FrontFacing)n=-n;
#ifdef ICY
 {vec3 Vi=normalize(uCam-vP);float nv=clamp(dot(n,Vi),0.,1.),w=vn(vP.xz*.21+vP.y*.13),fr=smoothstep(.70,.95,dot(c,vec3(.33)));vec3 dp=mix(vec3(.10,.36,.56),vec3(.30,.66,.82),w);c=c*1.12+.025;c=mix(c,c*mix(vec3(1.),dp*1.75,.34),smoothstep(.25,.95,nv)*(1.-fr));c=mix(c,vec3(.86,.95,1.),pow(1.-nv,4.)*.45);tr=.55*(1.-fr*.6);}
#endif
 
 float ao=m.x;
#ifdef DYE
 ao=mix(.45,1.,ao);
#endif
 finish(vP,c*mix(.80,1.,ao),n,rough,tr,em,vL.x,LC[int(lz+.5)]*pow(vL.y,2.3)*2.3,ao);}`,j=`precision highp float; precision highp int; in vec3 position; in vec4 iE; uniform mat4 viewMatrix,projectionMatrix; ${T} void main(){gl_Position=projectionMatrix*viewMatrix*bone()*vec4(position,1.);}`,V="precision highp float; out vec4 o; void main(){o=vec4(1);}",I="?v=bd21f4a2",O=F=>({value:F});export class Cast{constructor(t,a,n,i={}){this.R=t,this.name=a,this.on=0;const o=this.b=new L(n,.04);o.re=null,o.fix=i.bones?1:0,o.still=i.still;const v=this.own={uC:O(null),uN:O(null),uM:O(null),uSc:O(new b.Vector3(1,1,1))},e={};if(i.bones){e.BONES=1,i.rig&&(e.RIG=1),i.rig||(this.B=new Float32Array(384*n)),i.rig&&(v.uBn=O(null));const r=i.rig?{}:this.bt=new b.DataTexture(this.B,96,n,b.RGBAFormat,b.FloatType);r.minFilter=r.magFilter=b.NearestFilter,i.rig||(v.uBn=O(r))}i.dye&&(e.DYE=1),i.metal&&(e.METAL=1),i.ore&&(e.ORE=1),i.grit&&(e.GRIT=1),i.icy&&(e.ICY=1),i.sway&&(e.SWAY=i.sway.toFixed(3));const u=(r,c,s)=>{const d=new b.RawShaderMaterial({glslVersion:b.GLSL3,vertexShader:r,fragmentShader:c,uniforms:{...t.U,...v},side:i.both?b.DoubleSide:b.FrontSide});return d.userData.extra=s,d.defines={...t.M.box.defines,...s},t.mats.push(d),d};this.mat=u(Y+G,Z+X,e),this.sh=i.bones?u(j,V,e):t.M.sBox,this.o=i,this.cb=[],this.max=n,this.seen=0;const h=o.flush.bind(o);o.flush=()=>{if(!this.on)return;const r=o.n>0&&t.has(this.mat)&&(i.held||!i.bones||t.has(this.sh));this.m.visible=r,this.s.visible=r&&!i.held,this.bt&&o.n&&!this.nb&&(this.bt.needsUpdate=!0),h()},this.load()}async load(){try{const t=this.o.small??matchMedia("(pointer:coarse)").matches,a="art/"+this.name,n=!this.o.one&&t?"_s":"",i=async m=>{const g=await fetch(a+"_"+m+n+".webp"+I);if(!g.ok)throw 0;const k=await createImageBitmap(await g.blob(),{colorSpaceConversion:"none",premultiplyAlpha:"none"}),C=new b.Texture(k);return C.flipY=!1,C.generateMipmaps=!0,C.minFilter=b.LinearMipmapLinearFilter,C.magFilter=b.LinearFilter,C.anisotropy=t?2:6,C.needsUpdate=!0,C.onUpdate=()=>{k.close?.(),C.onUpdate=null},C},[o,v,e,u]=await Promise.all([fetch(a+".bin"+I).then(m=>{if(!m.ok)throw 0;return m.arrayBuffer()}),i("c"),i("n"),i("m")]),h=new DataView(o).getUint32(0,!0),r=JSON.parse(new TextDecoder().decode(new Uint8Array(o,4,h))),c=r.v;let s=4+h;const d=new Uint16Array(o,s,c*4);s+=c*8;const M=new Uint16Array(o,s,c*2);s+=c*4+c*4;const p=r.nb,B=p?new Uint16Array(o.slice(s,s+c*8)):new Uint8Array(o,s,c*4);s+=c*(p?8:4);const w=new Uint8Array(o,s,c*4);if(s+=c*4,p){this.nb=p,this.rest=new Float32Array(o.slice(s,s+p*48)),s+=p*48,this.sig=new Float32Array(o.slice(s,s+p*32)),s+=p*32,this.B=new Float32Array(p*16*this.max);const m=this.bt=new b.DataTexture(this.B,p*4,this.max,b.RGBAFormat,b.FloatType);m.minFilter=m.magFilter=b.NearestFilter,this.own.uBn.value=m}const y=c<65536?new Uint16Array(o.slice(s,s+r.i*2)):new Uint32Array(o.slice(s,s+r.i*4)),f=new Float32Array(c*3);for(let m=0;m<c;m++)for(let g=0;g<3;g++)f[m*3+g]=r.lo[g]+d[m*4+g]/65535*(r.hi[g]-r.lo[g]);const l=this.b.geo;l.deleteAttribute("normal"),l.deleteAttribute("aB"),l.setIndex(new b.BufferAttribute(y,1)),l.setAttribute("position",new b.BufferAttribute(f,3)),l.setAttribute("uv",new b.BufferAttribute(M,2,!0)),this.o.bones&&(l.setAttribute("bI",new b.BufferAttribute(B,4)),l.setAttribute("bW",new b.BufferAttribute(w,4,!0))),this.own.uC.value=v,this.own.uN.value=e,this.own.uM.value=u;const z=this.R;this.m=new b.Mesh(l,this.mat),this.s=new b.Mesh(l,this.sh),this.m.frustumCulled=this.s.frustumCulled=!1,this.m.visible=this.s.visible=!1,z.opaque.add(this.m),z.shadow.add(this.s),z.batches.push(this.b),this.on=1,this.b.dirty=1;for(const m of this.cb)m()}catch{this.bad=1}}pose(t,a,n,i,o){const{nb:v,rest:e,sig:u,B:h}=this;let r=0;for(;r<a-1&&t[r*20+16]+t[r*20+17]<=0;)r++;this.b.put(1,0,0,o?o[0]:0,o?o[1]:0,0,0,0,1,t[9],t[10],t[11],1,1,1,n,t[r*20+16],t[r*20+17],t[r*20+18],0);let c=(this.b.n-1)*v*16,s=0;this.bt.needsUpdate=!0;const d=(p,B)=>{const w=p*20,y=B*8;if(Math.abs(t[w+19]-u[y+3])>.02)return 0;const f=Math.hypot(t[w],t[w+1],t[w+2])*Math.hypot(t[w+3],t[w+4],t[w+5])*Math.hypot(t[w+6],t[w+7],t[w+8])/(u[y+5]+1e-9);return f>.9&&f<1.12||Math.abs(t[w+12]-u[y])+Math.abs(t[w+13]-u[y+1])+Math.abs(t[w+14]-u[y+2])<.24+n*3},M=a===v;for(let p=0;p<v;p++,c+=16){if(!M){let f=s<a&&d(s,p);if(!f){for(let l=1;l<9&&s+l<a;l++)if(d(s+l,p)){let z=1;for(let m=1;m<=l&&p+m<v;m++)d(s,p+m)&&(z=0);if(z||l<3){for(;l>0;l--)i?.(s++);f=!0}break}}if(!f){for(let l=0;l<12;l++)h[c+l]=0;h[c+3]=t[9],h[c+7]=t[10],h[c+11]=t[11],h[c+12]=h[c+13]=h[c+14]=h[c+15]=1;continue}}const B=s++*20,w=p*12;for(let f=0;f<3;f++){const l=t[B+f],z=t[B+3+f],m=t[B+6+f];for(let g=0;g<4;g++)h[c+f*4+g]=l*e[w+g]+z*e[w+4+g]+m*e[w+8+g];h[c+f*4+3]+=t[B+9+f]}const y=p*8;for(let f=0;f<3;f++)h[c+12+f]=Math.min(4,(t[B+12+f]+.05)/(u[y+f]+.05));h[c+15]=u[y+4]>.02?Math.min(3,Math.max(0,t[B+15]/u[y+4])):1}if(!M&&i)for(;s<a;)i(s++)}free(){if(!this.on)return;const t=this.R,a=this.b.geo;t.opaque.remove(this.m),t.shadow.remove(this.s);const n=t.batches.indexOf(this.b);n>=0&&t.batches.splice(n,1),a.dispose();for(const i of["uC","uN","uM"])this.own[i].value?.dispose(),this.own[i].value=null;this.bt?.dispose(),this.on=0}begin(t,a=0,n){this.b.put(1,0,0,n?n[0]:0,n?n[1]:0,0,0,0,1,0,0,0,1,1,1,a,t[0],t[1],t[2],0),this.i=this.b.n-1}set(t,a,n,i,o){const v=this.B,e=(this.i*96+t*3)*4,{X:u,Y:h,Z:r}=a,c=a.o;let s=0;for(const d of["x","y","z"])v[e+s]=u[d],v[e+s+1]=h[d],v[e+s+2]=r[d],v[e+s+3]=c[d]-u[d]*n-h[d]*i-r[d]*o,s+=4}}export const seven=F=>Math.round(F[0]*6)*49+Math.round(F[1]*6)*7+Math.round(F[2]*6);const W=["axe","spade","hoe","blade","torchkit","rodgrip","rodcrank","rodseg","rodring"],E={torchkit:8,rodgrip:8,rodcrank:8,rodseg:60,rodring:40};export class Sculpts{constructor(t){this.g=t,this.name="sculpt",this.C={},this.Z={},this.A=new Float32Array(1024*20);const a=t.R;N(a),this.C.fathomneck=new Cast(a,"fathomneck",6,{bones:1}),this.C.pick=new Cast(a,"pick",24,{metal:1}),this.C.ore=new Cast(a,"coral_ore",40,{ore:1,one:1}),this.C.ore2=new Cast(a,"coral_ore_far",60,{ore:1,one:1}),this.C.nugget=new Cast(a,"coral_nugget",60,{ore:1,one:1});const n=t.mobBox,i=n.reset.bind(n);n.reset=()=>{i();for(const o of Object.values(this.C))o.b.reset();for(const o in this.Z)this.Z[o].b.reset()},P.paint=(...o)=>this.paint(...o),P.get=(o,v)=>this.get(o,v)}update(){_(this.g);const t=this.g.time||0;if(!(t-(this.sw||0)<8&&t>=(this.sw||0))){this.sw=t;for(const a in this.Z){const n=this.Z[a];n?.on&&Math.abs(t-n.seen)>90&&(n.free(),delete this.Z[a])}}}paint(t,a,n,i,o,v){const e=P.DRAW[t],u=this.g.mobBox,h=A[t];if(!h||a.b!==u||t==="fathomneck")return e(a,n,i,o);let r=this.Z[t];if(r||(r=this.Z[t]=new Cast(this.g.R,"a_"+t,h,{bones:1,rig:1,one:h<0}),r.t0=performance.now()),r.seen=this.g.time||0,!r.on){r.bad||!(v>10)||performance.now()-r.t0>4e3?e(a,n,i,o):this.mute(a,n,i,o,e);return}if(r.b.n>=r.b.max)return e(a,n,i,o);const c=Object.hasOwn(u,"put")?this.g.scan?.fe:null,s=this.mute(a,n,i,o,e),d=this.A;s&&r.pose(d,s,Math.max(0,n.flash>0?Math.min(1,n.flash)*.5:0),M=>u.put(...d.subarray(M*20,M*20+20)),c)}mute(t,a,n,i,o){const v=this.g.mobBox,e=this.A,u=Object.hasOwn(v,"put")?v.put:null;let h=0;v.put=(r,c,s,d,M,p,B,w,y,f,l,z,m,g,k,C,D,R,U,q)=>{if(h>=1024)return;const x=h++*20;e[x]=r,e[x+1]=c,e[x+2]=s,e[x+3]=d,e[x+4]=M,e[x+5]=p,e[x+6]=B,e[x+7]=w,e[x+8]=y,e[x+9]=f,e[x+10]=l,e[x+11]=z,e[x+12]=m,e[x+13]=g,e[x+14]=k,e[x+15]=C,e[x+16]=D,e[x+17]=R,e[x+18]=U,e[x+19]=q};try{o(t,a,n,i)}finally{u?v.put=u:delete v.put}return h}get(t,a){!this.C[t]&&W.includes(t)&&(this.C[t]=new Cast(this.g.R,t,E[t]||24,E[t]?{}:{metal:1}));const n=this.C[t];return n&&n.on&&(!a||a===this.g.mobBox)&&this.g.R.has(n.mat)?n:null}}
