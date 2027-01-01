/*! Cragwild. (c) 2026 D3stiny. All rights reserved. No license to copy, re-host or reuse. https://d3stiny334.github.io/cragwild/terms.html */
const t=`precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp sampler2DShadow; precision highp sampler3D;
#define PI 3.14159265
#define SEA 100.875
// explicit mip level: Windows browsers unroll every loop that samples without one, which makes shaders take minutes to build
#define TX(s,c) textureLod(s,c,0.)
uniform float uTime; uniform vec3 uCam; uniform vec3 uSun; uniform vec3 uL; uniform vec3 uLCol; uniform vec3 uAmbU; uniform vec3 uAmbH; uniform vec3 uAmbG; uniform float uWet; uniform float uRain; uniform float uCloud; uniform float uDim; uniform float uAby; uniform vec4 uStm; uniform vec4 uTide; uniform vec4 uIce; uniform vec4 uEcl; uniform vec4 uSea;
// dry rooms, as the shapes they really are. uBA: middle and kind (0 upright, 1 along z, 2 along x, 3 a dome). uBB: half sizes, and how far out the cut corners are
uniform int uBN; uniform vec4 uBA[12]; uniform vec4 uBB[12];
bool inB(vec3 p){for(int i=0;i<12;i++){if(i>=uBN)break;vec3 q=p-uBA[i].xyz,h=uBB[i].xyz;float k=uBA[i].w;if(k>2.5){vec3 e=q/h;if((k>3.5||q.y>=0.)&&dot(e,e)<1.)return true;continue;}vec3 a=abs(q);if(a.x<h.x&&a.y<h.y&&a.z<h.z&&(k<.5?a.x+a.z:k<1.5?a.x+a.y:a.y+a.z)*.7071<uBB[i].w)return true;}return false;}
void slabB(float q,float v,float h,inout float a,inout float b){float k=abs(v)<1e-5?1e-5:v,x=(-h-q)/k,y=(h-q)/k;a=max(a,min(x,y));b=min(b,max(x,y));}
// how much of a line of sight, out to D, runs through dry rooms
float lenB(vec3 o,vec3 v,float D){float s=0.;for(int i=0;i<12;i++){if(i>=uBN)break;vec3 q=o-uBA[i].xyz,h=uBB[i].xyz;float k=uBA[i].w,a=0.,b=D;if(k>2.5){vec3 O=q/h,V=v/h;float A=dot(V,V),B=dot(O,V),C=dot(O,O)-1.,E=B*B-A*C;if(E<=0.)continue;E=sqrt(E);a=max(a,(-B-E)/A);b=min(b,(-B+E)/A);if(k<3.5)slabB(q.y-h.y*.5,v.y,h.y*.5,a,b);}else{slabB(q.x,v.x,h.x,a,b);slabB(q.y,v.y,h.y,a,b);slabB(q.z,v.z,h.z,a,b);vec2 m=(k<.5?q.xz:k<1.5?q.xy:q.yz)*.7071,w=(k<.5?v.xz:k<1.5?v.xy:v.yz)*.7071;slabB(m.x+m.y,w.x+w.y,uBB[i].w,a,b);slabB(m.x-m.y,w.x-w.y,uBB[i].w,a,b);}s+=max(0.,b-a);}return s;}
// the tide and the swell, the same sum the game does for anything that floats
float swell(vec2 p){float t=uTide.z;return uTide.x+uTide.y*(sin(p.x*.113+p.y*.061+t*.83)+.6*sin(p.x*-.071+p.y*.137+t*1.13)+.32*sin(p.x*.23+p.y*.19+t*1.9));}
vec2 swelln(vec2 p){float t=uTide.z,a=cos(p.x*.113+p.y*.061+t*.83),b=.6*cos(p.x*-.071+p.y*.137+t*1.13),c=.32*cos(p.x*.23+p.y*.19+t*1.9);return uTide.y*vec2(a*.113-b*.071+c*.23,a*.061+b*.137+c*.19);}
// how much light gets through the lid of the Dead Zone between you and p
// murk0 and rip0 leave out the first check, for use inside a branch that has made it already. Asking twice sends the Windows shader compiler into an endless loop and takes the graphics down with it
float murk0(vec3 p){vec3 e=p-uCam;float d=length(e),a=min(uCam.y,p.y),b=max(uCam.y,p.y),o=max(0.,min(b,-256.)-max(a,-312.)),f=b-a>.5?o/(b-a):step(-312.,uCam.y)*step(uCam.y,-256.);return exp(-d*f*.12);}
float murk(vec3 p){return uAby<.5?1.:murk0(p);}
// a patch of real water around you: height, speed, foam, and whether there is water there at all. uRipC: centre x and z, width, surface height
uniform sampler2D uRip; uniform vec4 uRipC; uniform float uCau; uniform float uDet;
vec4 rip0(vec2 p){vec2 q=(p-uRipC.xy)/uRipC.z+.5;vec2 e=min(q,1.-q);float k=smoothstep(0.,.07,min(e.x,e.y));if(k<=0.)return vec4(0);return TX(uRip,q)*k;}
vec4 rip(vec2 p){if(uRipC.z<.5)return vec4(0);return rip0(p);}
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+vec2(1)),f.x),f.y);}
`,a=`uniform sampler2D uSky;
vec3 skyLut(vec3 d){float hz=smoothstep(.5,.0,abs(d.y))*smoothstep(.1,.42,uSun.y)*.86;float v=.5+.5*sign(d.y)*sqrt(abs(d.y));vec3 c=TX(uSky,vec2(atan(d.z,d.x)/(2.*PI)+.5,clamp(v,.01,.99))).rgb;return mix(c,dot(c,vec3(.3,.5,.2))*vec3(.66,.98,1.26),hz);}
vec3 sunB(){return normalize(uSun+vec3(.05,.13,.24)*(1.+.12*sin(uTime*.003)));}
// open water out past everything that is loaded, all the way to the horizon
vec3 farSea(vec3 d){float y=max(-d.y,.0008),t=max(uCam.y-SEA-uTide.x,1.)/y;vec2 q=uCam.xz+d.xz*t;float w=(sin(q.x*.11+q.y*.06+uTime*.8)+sin(q.x*-.07+q.y*.13+uTime*1.1))*.018*exp(-t*.004);float fr=.02+.98*pow(1.-min(1.,y+w+.03),5.);vec3 b=vec3(.012,.085,.105)*((uAmbU+uAmbH)*.8+uLCol*max(uL.y,0.)*.22);vec3 h=skyLut(normalize(vec3(d.x,.03,d.z)));return mix(h,mix(b,skyLut(normalize(vec3(d.x,y+.05+w,d.z))),fr),exp(-t*.0007));}
`,r=`uniform sampler2D uPano; uniform float uPanoOn;
vec3 pano(vec3 d,float l){vec3 c=textureLod(uPano,vec2(atan(d.z,d.x)/(2.*PI)+.5,asin(clamp(d.y,-1.,1.))/PI+.5),l).rgb;return c*c*4.*uPanoOn;}
vec3 meteor(vec3 d){float k=floor(uTime/6.),h=h11(k+3.1),t=fract(uTime/6.)*6.;if(h<.4||t>.9)return vec3(0);vec3 A=normalize(vec3(h11(k+1.7)-.5,.3+.4*h11(k+2.9),h11(k+5.3)-.5)),V=normalize(cross(A,vec3(h11(k+7.7)-.5,1.,h11(k+9.1)-.5))),e=d-normalize(A+V*t*.75);float x=dot(e,V);if(x>0.)return vec3(0);return vec3(1.2,1.4,1.8)*smoothstep(.0028,0.,length(e-V*x))*smoothstep(-.2,0.,x)*(1.-t/.9)*3.;}
`,b=`float ringA(float r){if(r<3.05||r>5.7)return 0.;float a=TX(uN3,vec3(r*.55,.31,.72)).r*.6+TX(uN3,vec3(r*2.1,.13,.42)).r*.4;return smoothstep(.36,.58,a)*smoothstep(3.05,3.3,r)*smoothstep(5.7,5.2,r)*(1.-.92*smoothstep(.1,.04,abs(r-4.35)))*.92;}
vec3 stars(vec3 d,float s,float th,float b){vec3 g=d*s,i=floor(g);float h=h13(i);if(h<th)return vec3(0);vec3 j=vec3(h13(i+3.3),h13(i+7.7),h13(i+11.1))-.5,f=fract(g)-.5-j*.55;float r2=dot(f,f),k=(h-th)/(1.-th),tw=.72+.28*sin(uTime*(1.2+k*3.)+h*400.);vec3 c=mix(vec3(1.,.72,.5),vec3(.62,.78,1.3),fract(h*631.));return c*b*tw*(smoothstep(.035,0.,r2)*1.4+.0016/(r2+.003))*(.25+k*k*2.4);}
vec3 driftSky(vec3 d){float an=uTime*.0016;vec3 q=d;q.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*q.xz;vec3 c=pano(q,0.);c+=stars(q,70.,.982,1.5)+stars(q,150.,.975,.7)+stars(q,290.,.965,.3)+meteor(d);
 float s=max(dot(d,uL),0.);c+=vec3(.85,.95,1.35)*(smoothstep(.99962,.9998,s)*42.+pow(s,1400.)*5.+pow(s,90.)*.16);
 const float R=2.35;vec3 C=normalize(vec3(-.58,.36,-.73))*10.,N=normalize(vec3(.3,.88,.36));float b=dot(d,C),k=b*b-100.+R*R,tp=1e9,mi=sqrt(max(100.-b*b,0.));
 if(b>0.)c+=vec3(.35,.55,1.25)*exp(-max(mi-R,0.)*6.)*.5*smoothstep(-.7,.7,dot(normalize(d*b-C),uL));
 if(k>0.&&b>0.){tp=b-sqrt(k);vec3 p=d*tp-C,n=p/R;float la=dot(n,N),w=TX(uN3,n*.42+vec3(uTime*.0007,0,0)).r-.5,w2=TX(uN3,n*1.3+w*.35).r-.5,bd=la*9.+w*1.5+w2*.55,f=TX(uN3,vec3(bd*.115,.5,.2)).r;
  vec3 a=mix(vec3(.62,.3,.24),vec3(.98,.8,.58),smoothstep(.3,.62,f));a=mix(a,vec3(.36,.24,.55),smoothstep(.56,.7,TX(uN3,vec3(bd*.07+.4,.1,.8)).r)*.75);a=mix(a,vec3(1.,.93,.84),smoothstep(.12,.3,w2)*.4);vec3 sp=normalize(vec3(.62,-.1,.78));a=mix(a,vec3(.85,.28,.2),smoothstep(.3,.18,length((n-sp)*vec3(1.,1.9,1.)))*.8);
  float nd=dot(n,uL),li=smoothstep(-.12,.9,nd)*1.25;float t=-dot(p,N)/dot(uL,N);if(t>0.)li*=1.-.8*ringA(length(p+uL*t));float ri=pow(1.-max(dot(n,-d),0.),3.2);vec3 pc=a*a*li*2.3+a*.012+vec3(.35,.55,1.2)*ri*smoothstep(-.25,.6,nd)*1.1;c=mix(c,pc,smoothstep(0.,.16,k));}
 float t=dot(C,N)/dot(d,N);if(t>0.&&t<tp){vec3 p=d*t-C;float r=length(p),a=ringA(r);if(a>0.){float e=dot(p,uL),g=e*e-dot(p,p)+R*R,sh=e<0.?1.-.95*smoothstep(-.15,.25,g):1.;vec3 rc=mix(vec3(.95,.76,.6),vec3(.62,.66,.98),TX(uN3,vec3(r*.23,.8,.1)).r*1.6-.3);c=mix(c,rc*sh*(.75+.9*pow(s,5.)),a);}}
 float st=uStm.x;vec3 M=normalize(vec3(.52,.5,-.69))*10.;b=dot(d,M);k=b*b-100.+.36;if(k>0.&&b>0.){vec3 n=(d*(b-sqrt(k))-M)/.6;float cr=TX(uN3,n*.6).r*.6+TX(uN3,n*1.7).r*.4;c=mix(c,vec3(.55,.72,.78)*(.35+cr)*smoothstep(-.06,.9,dot(n,uL))*1.7+.004,smoothstep(0.,.05,k));}
 if(st>.004){vec2 w=d.xz/(abs(d.y)+.42);float t=uTime*.045,n=TX(uN3,vec3(w*.17+vec2(t,t*.6),t*.35)).r,m=TX(uN3,vec3(w*.46-vec2(t*1.8,t*.4)+n*.45,.4+t*.3)).r,q=TX(uN3,vec3(w*1.3+m*.6,t)).r,cv=smoothstep(.98-st*.75,1.12-st*.62,n*.55+m*.35+.22);
  vec3 k=mix(vec3(.010,.007,.030),vec3(.17,.035,.16),smoothstep(.36,.68,m)*smoothstep(.2,.7,q));k=mix(k,vec3(.02,.16,.2),smoothstep(.55,.75,n)*.5);k+=vec3(.55,.42,1.5)*pow(1.-abs(m*2.-1.),16.)*(.22+uStm.y*3.);k+=vec3(.42,.46,1.05)*uStm.y*(.12+n*q*1.6);c=mix(c,k,cv*min(1.,st*1.3));
  vec3 P=normalize(vec3(-.34,.9,.28)),X=normalize(cross(P,vec3(0,0,1))),Y=cross(P,X);float a=atan(dot(d,X),dot(d,Y))/(2.*PI)*150.,i=floor(a),h=h11(i+3.),b2=acos(clamp(dot(d,P),-1.,1.)),y=fract(b2*(.35+.3*h)-uTime*(.55+.6*h)+h*7.),on=step(1.-.5*st,h11(i+91.));c+=mix(vec3(.55,.8,1.7),vec3(1.5,.7,1.4),step(.6,h11(i+17.)))*on*smoothstep(1.,.2,abs(fract(a)-.5)*sin(b2)*13.)*pow(y,11.)*smoothstep(1.,.985,y)*smoothstep(.1,.4,b2)*st*2.2;}
 c=mix(c,vec3(.0006,.0022,.0030)+c*vec3(.012,.03,.035),uStm.z);return c;}
`,m=`
#define HASN3
uniform sampler3D uN3;
float cloudD(vec3 p,bool fine){vec3 w=p+vec3(uTime*2.2,0,uTime*.9);float h=clamp((p.y-172.)/44.,0.,1.);
 float b=TX(uN3,w.xzy*vec3(.00115,.00115,.004)).r*.62+TX(uN3,w.zxy*vec3(.0037,.0037,.009)).r*.38;
 float cov=mix(.6,.4,uCloud);float d=smoothstep(cov,cov+.2,b)*smoothstep(0.,.18,h)*smoothstep(1.,.35,h);
 if(fine&&d>0.)d-=TX(uN3,w*.021).r*.35*(1.-d);return max(d,0.);}
float cloudShadow(vec3 p){if(uL.y<.06)return 1.;vec3 q=p+uL*((188.-p.y)/uL.y);return 1.-.62*smoothstep(0.,.5,cloudD(q,false));}
`,i=`uniform sampler2DShadow uSh0;
#if CSM>1
uniform sampler2DShadow uSh1;
#endif
#if CSM>2
uniform sampler2DShadow uSh2;
#endif
uniform mat4 uShM[3]; uniform vec3 uShR; uniform float uShFar;
float shTap(int c,vec3 q){
#if CSM>2
 if(c==2)return TX(uSh2,q);
#endif
#if CSM>1
 if(c==1)return TX(uSh1,q);
#endif
 return TX(uSh0,q);}
bool shIn(vec3 q){vec3 a=abs(q-.5);return max(a.x,a.y)<.485&&a.z<.5;}
float shadowOne(vec3 p){for(int c=0;c<CSM;c++){vec3 q=(uShM[c]*vec4(p,1)).xyz;if(shIn(q))return shTap(c,q-vec3(0,0,.0006));}return 1.;}
float shadowSoft(vec3 p,vec3 n,float dith){
 for(int c=0;c<CSM;c++){float tx=uShR[c];vec3 q=(uShM[c]*vec4(p+n*tx*2.2+uL*tx*.6,1)).xyz;if(!shIn(q))continue;
  float s=0.,a=dith*6.283,rad=(c==0?.055:c==1?.12:.28)/(tx*SHRES);
  for(int i=0;i<PCF;i++){float r=sqrt((float(i)+.5)/float(PCF)),t=float(i)*2.39996+a;s+=shTap(c,q+vec3(cos(t),sin(t),0.)*r*rad);}
  s/=float(PCF);
  if(c==CSM-1){vec2 e=abs(q.xy-.5);s=mix(s,1.,smoothstep(.4,.48,max(e.x,e.y)));}return s;}
 return 1.;}
`,v=`uniform sampler3D uVox; uniform vec2 uVoxLo; uniform float uRT;
bool trace(vec3 o,vec3 d,int n,out vec3 hp,out vec3 hn,out vec4 m){vec3 c=floor(o),s=sign(d),iv=1./max(abs(d),vec3(1e-5)),t=(s*(c-o)+s*.5+.5)*iv,k=vec3(0);m=vec4(0);hp=o;hn=vec3(0,1,0);
 for(int i=0;i<n;i++){k=t.x<t.y?(t.x<t.z?vec3(1,0,0):vec3(0,0,1)):(t.y<t.z?vec3(0,1,0):vec3(0,0,1));float q=dot(t,k);t+=k*iv;c+=k*s;vec2 l=c.xz-uVoxLo;if(c.y<0.||c.y>143.||min(l.x,l.y)<0.||max(l.x,l.y)>127.)return false;
  m=texelFetch(uVox,ivec3(int(c.x)&127,int(c.z)&127,int(c.y)),0);if(m.a>0.){hp=o+d*q;hn=-k*s;return true;}}return false;}
vec3 voxLit(vec3 p,vec3 n,vec4 m,float sky){vec3 a=m.rgb*m.rgb,c=a*(uLCol*max(dot(n,uL),0.)*shadowOne(p+n*.05)*smoothstep(.0,.25,sky)+(uAmbH*.55+uAmbU*.3)*sky*sky+vec3(.01,.012,.018));return m.a<.99?c+a*m.a*6.5:c;}
`,u=i+m+a+`
#ifdef DEFERRED
`+v+`
#endif
vec4 gGI=vec4(0);
uniform sampler3D uGrid; uniform vec4 uGridC;
// simulated bounce: rgb is sunlight thrown back by what is near, a how open the sky is from here, w (in k) how far to trust it
vec4 bounce(vec3 p,vec3 n,out float k){k=0.;if(uGridC.w<.01)return vec4(0);vec3 q=p+n*1.15,e=abs(q-uGridC.xyz)/vec3(30.,22.,30.);k=uGridC.w*(1.-smoothstep(.8,1.,max(e.x,max(e.y,e.z))));if(k<=0.)return vec4(0);vec4 g=TX(uGrid,vec3(q.x/64.,q.z/64.,q.y/48.));g.rgb*=g.rgb;return g;}
uniform vec4 uDynP[6]; uniform vec3 uDynC[6]; uniform float uUnder;
float cweb(vec2 p,float t,float k){vec2 w=vec2(TX(uN3,vec3(p*.09,t*.35)).r,TX(uN3,vec3(p.yx*.09+.37,t*.31)).r)-.5;float a=1.-abs(TX(uN3,vec3(p*.135+w*.42,t)).r*2.-1.),b=1.-abs(TX(uN3,vec3(p.yx*.171-w*.5+.61,t*1.23+.4)).r*2.-1.);return pow(max(a,b),k)*.75+pow(a*b,k*.55)*1.9;}
float caustic(vec2 p);
// light through moving water: a web of bright lines, sharp close under the surface and soft further down, that bends where the water is disturbed
vec3 caus(vec3 p,float dep){if(uCau<-.5)return vec3(1);vec2 q=(p.xz+uL.xz/max(uL.y,.3)*dep);if(uCau<.5)return vec3(caustic(p.xz+uL.xz*dep*.5)+.35);float k=mix(21.,6.,smoothstep(1.,18.,dep)),t=uTime*.085;vec3 c;if(uCau>1.5){float s=.016+dep*.007;vec2 z=q*1.55;c=vec3(cweb(z+s,t,k),cweb(z,t,k),cweb(z-s,t,k));}else c=vec3(cweb(q*1.55,t,k));
 if(uRipC.z>.5&&dep<9.){float e=uRipC.z*.012;float l=rip0(q+vec2(e,0)).r+rip0(q-vec2(e,0)).r+rip0(q+vec2(0,e)).r+rip0(q-vec2(0,e)).r-4.*rip0(q).r;c+=clamp(-l/(e*e)*min(dep,2.5)*.12,-.14,1.1);}
 return max(vec3(.34),.52+c*1.6);}
float caustic(vec2 p){float t=uTime*.9;vec2 q=p*.75;float c=1.;for(int i=0;i<3;i++){q+=vec2(sin(q.y*1.7+t*(.7+float(i)*.2)),cos(q.x*1.5-t*(.6+float(i)*.25)));c=min(c,abs(sin(q.x+q.y)*.5+.5*sin(q.x*.7-q.y*1.3)));}return pow(1.-c,4.)*2.6;}
vec3 shade(vec3 p,vec3 alb,vec3 n,float rough,float trans,float emis,float sky,vec3 bl,float ao,vec2 fc){
 vec3 V=normalize(uCam-p);float ndl=max(dot(n,uL),0.),d=distance(p,uCam);
 float gate=smoothstep(.04,.3,sky);float sh=0.;
 if(gate>0.&&(ndl>0.||trans>0.)){sh=shadowSoft(p,trans>0.?vec3(0,1,0)*.3+n*.4:n,ign(fc));sh*=mix(1.,smoothstep(.55,.95,sky),smoothstep(uShFar*.6,uShFar,d));sh*=gate*cloudShadow(p);}
 vec3 L=uLCol*sh;
 float dep=SEA+uTide.x-p.y;if(dep>0.&&sky>.02&&dep<40.){vec3 ab=exp(-dep*vec3(.24,.07,.05));L*=(uAby>.5?sqrt(ab):ab)*mix(vec3(1),uBN>0&&inB(p)?vec3(1):mix(vec3(1.),caus(p,dep),smoothstep(.15,.8,n.y)),smoothstep(-.35,2.1,dep)*exp(-dep*(uAby>.5?.03:.07)));}
 if(uAby>.5&&uCau>.5&&sky>.02&&dep>=38.&&dep<110.)L*=mix(vec3(1),caus(vec3(p.x*.45,p.y,p.z*.45),4.),exp(-dep*.02)*smoothstep(38.,50.,dep));
 vec3 dif=L*ndl;
 if(uCau>1.5&&uAby<.5&&dep<=0.&&dep>-4.5&&n.y<.7&&sky>.15&&uL.y>.05){vec2 w=p.xz+n.xz*.7;float m=rip(w).a;if(m>.05)dif+=uLCol*uL.y*m*exp(dep*.55)*min(cweb(w*1.3+vec2(p.y*.9,p.y*.7)+n.zx,uTime*.12,6.),2.)*.34*cloudShadow(p);}
 if(trans>0.)dif=L*(ndl*.65+trans*(.22+.9*pow(max(dot(-V,uL),0.),5.)));
 float sk=sky*sky*(.35+.65*sky);
 vec3 amb=(n.y>0.?mix(uAmbH,uAmbU,n.y):mix(uAmbH,uAmbG,-n.y))*sk;
 vec3 gen=uLCol*.045*sk*(1.-n.y*.5);float bk;vec4 bg=bounce(p,n,bk);amb=mix(amb+gen,amb*(.34+.92*bg.a)+uLCol*bg.rgb*1.45*max(sky,.12),bk);   // light bounced off what is around
 if(gGI.w>.5)amb=gGI.rgb;
 vec3 blk=bl*(.72+.28*n.y);
 vec3 c=alb*(dif+(amb+blk+vec3(.010,.012,.018))*ao);
 for(int i=0;i<6;i++){vec4 q=uDynP[i];if(q.w<=0.)continue;vec3 e=q.xyz-p;float r=length(e);if(r<q.w){float f=1.-r/q.w;c+=alb*uDynC[i]*f*f*(.35+.65*max(dot(n,e/r),0.));}}
 // specular: sun glint plus sky reflection on glossy or wet faces
 float a=max(rough*rough,.03);vec3 Hh=normalize(V+uL);float nh=max(dot(n,Hh),0.),nv=max(dot(n,V),.02),dd=nh*nh*(a*a-1.)+1.;
 float D=a*a/(PI*dd*dd),fr=.04+.96*pow(1.-max(dot(V,Hh),0.),5.);
 c+=L*ndl*min(D*fr*.25/max(nv,.1),8.);
 if(rough<.6){float fe=.04+.6*pow(1.-nv,5.);vec3 R=reflect(-V,n);R.y=abs(R.y);vec3 rr=skyLut(R)*sk;bool ib=inB(p);float hd=900.;
#ifdef DEFERRED
 if(uRT>.5&&rough<.45&&!ib){vec3 hp,hn;vec4 hm;if(trace(p+n*.05,reflect(-V,n),56,hp,hn,hm)){rr=voxLit(hp,hn,hm,max(sky,.1));hd=distance(hp,p);}fe=max(fe,.12);}
#endif
 // under water a shine shows water first: whatever it mirrors sinks into the same haze as everything else
 if((uAby>.5||uUnder>.5)&&!ib){float sh=smoothstep(38.,101.,p.y);sh*=sh;vec3 ww=mix(vec3(.002,.011,.015),(uAmbU*.62+uLCol*.06)*vec3(.16,.62,.74)*(.4+.6*sh),sh)*(.8+.5*R.y);rr=mix(ww,rr*exp(-hd*vec3(.06,.022,.017)),exp(-hd*.09));fe=min(fe,.1);}
 c+=rr*fe*(1.-rough*1.6)*ao;}
 return c+alb*emis*emis*5.5;}
`,c=`vec2 octE(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return e*.5+.5;}
vec3 octD(vec2 f){f=f*2.-1.;vec3 n=vec3(f,1.-abs(f.x)-abs(f.y));float t=max(-n.z,0.);n.xy+=vec2(n.x>=0.?-t:t,n.y>=0.?-t:t);return normalize(n);}
`,g=`
#ifdef DEFERRED
layout(location=0) out vec4 oA; layout(location=1) out vec4 oN; layout(location=2) out vec4 oL;
void finish(vec3 p,vec3 alb,vec3 n,float rough,float trans,float emis,float sky,vec3 bl,float ao){oA=vec4(alb,emis);oN=vec4(octE(n),rough,trans);oL=vec4(sqrt(clamp(bl*ao/2.4,0.,1.)),sky*mix(.55,1.,ao));}
#else
layout(location=0) out vec4 oC;
void finish(vec3 p,vec3 alb,vec3 n,float rough,float trans,float emis,float sky,vec3 bl,float ao){oC=vec4(shade(p,alb*alb,n,rough,trans,emis,sky,bl,ao,gl_FragCoord.xy),1.);}
#endif
`,l=`
#ifndef DEFERRED
`+u+`
#endif
`+c+g,s=`const vec3 LC[8]=vec3[8](vec3(1.,.6,.28),vec3(1.,.84,.58),vec3(.28,.85,1.),vec3(.68,.36,1.),vec3(.3,1.,.5),vec3(1.,.3,.09),vec3(1.),vec3(.4,.58,1.));
`,f=`uniform vec3 uFeet; uniform float uWind;
vec3 sway(vec3 p,uint f){if(f==0u)return p;float g=sin(uTime*1.1+p.x*.23+p.z*.17)*.5+.5;
 if(f==1u){p+=vec3(sin(uTime*1.7+p.x*1.3+p.y*.9),sin(uTime*1.3+p.z*1.7)*.5,cos(uTime*1.5+p.z*1.1+p.y))*(.022+.03*g)*uWind;return p;}
 p.xz+=vec2(sin(uTime*2.1+p.x*.9+p.z*.6),cos(uTime*1.8+p.z*.9))*(.04+.09*g)*uWind;
 vec2 d=p.xz-uFeet.xz;float l=length(d);if(l<1.3&&abs(p.y-uFeet.y-.5)<1.6)p.xz+=d/max(l,.05)*(1.3-l)*.45,p.y-=(1.3-l)*.25;return p;}
`,n=`// xy: how far the surface leans, z: how much water is there
vec3 drops(vec2 p,float wet){vec3 r=vec3(0);for(int k=0;k<2;k++){float s=k==0?1.:2.3;vec2 q=p*s;q.y+=k==0?0.:floor(q.x)*.37;vec2 c=floor(q),f=fract(q)-.5;float h=h12(c+float(k)*17.),h2=h12(c+31.7);if(h>wet)continue;
 float life=fract(uTime*(.05+.12*h2)+h*9.),run=k==0&&h2>.6?smoothstep(.55,1.,life):0.;vec2 o=vec2((h2-.5)*.55,(h*7.-floor(h*7.)-.5)*.5-run*.45+.2*run);vec2 d=f-o;d.y*=.8;float R=.1+.17*h2,m=smoothstep(R,R*.55,length(d))*smoothstep(1.,.92,life)*smoothstep(0.,.05,life);r+=vec3(d/R*m,m);
 if(run>0.){float t=smoothstep(.045,.02,abs(f.x-o.x))*step(o.y,f.y)*smoothstep(.5,.0,f.y-o.y)*(1.-life);r+=vec3((f.x-o.x)*12.*t,0,t*.6);}}return r;}
`,p=`// plants that are being drawn as real ones nearby: their flat picture folds away. uFlo: middle and reach. uFlL: which pictures have a real one
uniform vec4 uFlo; uniform float uFln; uniform uint uFlL[8];
bool grown(vec3 p,uint k,uint l,float r){if((uFlL[l>>5u]>>(l&31u)&1u)==0u)return false;vec3 c=floor(vec3(p.x,p.y-(k>1u?1.:0.)+.01,p.z))+.5;return length(c.xz-uFlo.xz)<r&&abs(c.y-uFlo.y)<uFlo.w*1.5;}
`,w=t+s+f+p+`in uvec2 aData; uniform mat4 modelMatrix,viewMatrix,projectionMatrix;
out vec3 vP; out vec2 vUV; out vec4 vLi; out float vSk; out float vAo; flat out uint vLay; flat out uint vFace; flat out uint vSw; flat out uint vCon; out vec2 vTl;
#ifdef TURN
out vec3 vL;
#endif
void main(){uint a=aData.x,b=aData.y;vec3 p=vec3(float(a&511u),float(a>>18u&4095u),float(a>>9u&511u))/16.;vec3 lp=p;
#ifdef TURN
 p=mat3(modelMatrix)*p;vL=lp;
#endif
 p+=modelMatrix[3].xyz;
 vFace=b>>8u&7u;vLay=b&255u;vSw=b>>26u&3u;vCon=b>>28u;vTl=vec2(float(vCon&1u)-float(vCon>>1u&1u),float(vCon>>2u&1u)-float(vCon>>3u&1u));uint k=b>>24u&3u;
 vUV=vFace==6u?vec2(k==1u||k==2u?1.:0.,k>1u?1.:0.):vFace<2u?lp.zy:vFace<4u?lp.xz:lp.xy;

#ifndef TURN
 if(vFace==6u&&uFlo.w>0.&&grown(p,k,vLay,uFlo.w)){gl_Position=vec4(2,2,2,1);return;}
#endif
 p=sway(p,vSw);vP=p;vSk=float(b>>11u&31u)/30.;float l=float(b>>16u&31u)/30.;vLi=vec4(LC[b>>21u&7u],l);vAo=float(a>>30u)/3.;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,x=`// a joined window: the frame is folded away on every side that carries on, and one long glint crosses several blocks
vec2 pane(vec2 uv,uint c,out float inside){vec2 f=fract(uv),b=floor(uv);const float w=.115;if((c&1u)!=0u&&f.x<w)f.x=2.*w-f.x;if((c&2u)!=0u&&f.x>1.-w)f.x=2.-2.*w-f.x;if((c&4u)!=0u&&f.y<w)f.y=2.*w-f.y;if((c&8u)!=0u&&f.y>1.-w)f.y=2.-2.*w-f.y;inside=min(min(f.x,1.-f.x),min(f.y,1.-f.y))>=w?1.:0.;return b+f;}
float glint(vec2 uv){float a=(uv.x+uv.y)*.17,k=floor(a),d=fract(a),h=fract(sin(k*41.3)*917.7),l=fract((uv.x-uv.y)*.13+h);return (step(abs(d-.4-h*.2),.011)+step(abs(d-.46-h*.2),.005))*step(l,.42+h*.2);}
`,z=t+n+l+x+`flat in uint vCon; in vec2 vTl; in vec3 vP; in vec2 vUV; in vec4 vLi; in float vSk; in float vAo; flat in uint vLay; flat in uint vFace; flat in uint vSw;
#ifdef TURN
in vec3 vL; uniform mat4 modelMatrix;
#endif
uniform sampler2DArray uAlb,uNrm; uniform vec4 uStep[8];
#ifndef HASN3
uniform sampler3D uN3;
#endif
// molten rock: a skin of dark crust riding on something very bright, pulled apart by what moves under it. x: heat, y: how high the crust stands
vec2 magma(vec2 q,float z){float a=TX(uN3,vec3(q*.052,z)).r;vec2 w=vec2(a,TX(uN3,vec3(q.yx*.052+.43,z+.3)).r)-.5;vec2 p=q+w*2.4;float b=TX(uN3,vec3(p*.123,z*1.7+.2)).r,c=TX(uN3,vec3(p*.31,z*2.3+.6)).r,d=TX(uN3,vec3(p*.83,z+.1)).r;
 float cr=(a-.5)*.9+(b-.5)*.9+(c-.5)*.45+(d-.5)*.22+.075;float pool=smoothstep(.06,-.34,cr),vein=pow(clamp(1.-abs(b-.5+(d-.5)*.10)*7.5,0.,1.),2.)*smoothstep(.42,.05,cr),fine=pow(clamp(1.-abs(c-.5)*9.,0.,1.),3.)*.35*smoothstep(.2,-.05,cr);
 return vec2(clamp(pool*.86+vein*.62+fine,0.,1.),cr+.5*d);}
// the same under water: the skin has set into plates that ride about, crack and pull apart, and only the gaps still shine. x: how far to the nearest gap, y: which plate, z: how far from its middle
vec3 crust(vec2 q,float t){vec2 g=floor(q),f=fract(q);float a=9.,b=9.,id=0.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 o=vec2(float(i),float(j));float h=h12(g+o);vec2 p=o+.5+.34*vec2(sin(t+h*41.),cos(t*.87+h*67.))-f;float d=dot(p,p);if(d<a){b=a;a=d;id=h;}else if(d<b)b=d;}return vec3(sqrt(b)-sqrt(a),id,sqrt(a));}
vec3 lavaC(float h){vec3 k=mix(vec3(.085,.055,.055),vec3(.42,.055,.02),smoothstep(.02,.30,h));k=mix(k,vec3(.95,.27,.035),smoothstep(.25,.62,h));return mix(k,vec3(1.,.66,.20),smoothstep(.76,1.,h));}
void main(){vec4 t;vec2 uv0=vUV;if(vLay==FALLL)uv0.y+=uTime*.7;
#ifdef CUT
 if(ISPANE){float ins;uv0=pane(vUV,vCon,ins);t=textureGrad(uAlb,vec3(uv0,float(vLay)),dFdx(vUV),dFdy(vUV));if(ins>.5){t.a=glint(vUV)>.5?1.:0.;t.rgb=mix(t.rgb,vec3(.86,.97,.98),.8);}}else
#endif
 t=texture(uAlb,vec3(uv0,float(vLay)));
#ifdef CUT
 vec2 dx=dFdx(vUV)*64.,dy=dFdy(vUV)*64.;float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));vec3 dw=vec3(0);if(uWet>.05&&vFace<6u&&vFace!=3u&&(vLay==GLASSL||vLay==GHOSTL)&&vSk>.6&&lod<3.)dw=drops(vFace<2u?vP.zy*4.2:vFace<4u?vP.xz*4.2:vP.xy*4.2,uWet*.75);if(t.a*(1.+lod*.32)<.5){if(dw.z<.45)discard;t.rgb=vec3(.7,.86,.92)*(.55+.45*dw.y+.3*dw.z);}
#endif
 vec4 m=textureGrad(uNrm,vec3(uv0,float(vLay)),dFdx(vUV),dFdy(vUV));vec3 N,T,B;
 if(vFace<2u){N=vec3(vFace==0u?1.:-1.,0,0);T=vec3(0,0,1);B=vec3(0,1,0);}else if(vFace<4u){N=vec3(0,vFace==2u?1.:-1.,0);T=vec3(1,0,0);B=vec3(0,0,1);}else if(vFace<6u){N=vec3(0,0,vFace==4u?1.:-1.);T=vec3(1,0,0);B=vec3(0,1,0);}
 else{N=vec3(0,1,0);T=vec3(1,0,0);B=vec3(0,0,1);}
 vec2 nn=m.xy*2.-1.;vec3 n=vFace==6u?N:normalize(N*sqrt(max(1.-dot(nn,nn),.05))+T*nn.x+B*nn.y);
 vec3 alb=t.rgb;float tl=abs(vTl.x)+abs(vTl.y);
#ifdef CUT
 if(ISPANE)tl=0.;
#endif
 if(tl>.001&&vFace<6u){n=normalize(N*max(1.-tl,0.)+T*vTl.x+B*vTl.y+(n-N)*.7);alb*=1.+.09*smoothstep(0.,.5,tl);}
#ifdef TURN
 vec3 id=floor(vL-N*.5);n=mat3(modelMatrix)*n;N=mat3(modelMatrix)*N;
#else
 vec3 id=floor(vP-N*.5);
#endif
 alb*=.94+.12*h13(id);
 if(vSw>0u||vLay==0u||vLay==1u&&vUV.y-floor(vUV.y)>.72){float q=vn(vP.xz*.045)*.65+vn(vP.xz*.17)*.35;alb*=mix(vec3(.84,.93,.88),vec3(1.13,1.06,.86),q);}
 float rough=m.z,ao=mix(.38,1.,vAo),tr=vSw>0u?.75:0.;
 if(uDet>.05&&vFace<6u&&vSw==0u&&m.w<.05){float D=distance(uCam,vP),K=uDet*smoothstep(11.,2.5,D)*smoothstep(.2,.55,rough);if(K>.01){float a1=TX(uN3,vP*.42).r,a2=TX(uN3,vP*1.13+.37).r,a3=uDet>.9?TX(uN3,vP*2.9+.71).r:.5,h=(a1-.5)*.5+(a2-.5)*.6+(a3-.5)*.5;alb*=1.+h*.62*K;rough=clamp(rough-h*.35*K,.05,1.);vec3 px=dFdx(vP),py=dFdy(vP),r1=cross(py,N),r2=cross(N,px);float dt=dot(px,r1);if(abs(dt)>1e-9){vec3 g=(dFdx(h)*r1+dFdy(h)*r2)*sign(dt)/abs(dt);float gl=length(g);n=normalize(n-g*min(1.,1.4/max(gl,.001))*.055*K);}}}
 if(uIce.x>.02&&uDim<.5&&vSk>.5&&vP.y>SEA-.6&&vFace!=3u){float n=vn(vP.xz*.6)*.6+vn(vP.xz*2.9)*.4,k=smoothstep(n-.15,n+.3,uIce.x*1.45-.12)*smoothstep(.55,.95,vSk)*(vFace==2u?.95:vFace==6u?.6:vCon==15u?.10:.16+.5*smoothstep(.55,1.,fract(vP.y-.001)));alb=mix(alb,vec3(.78,.86,.95)*(.93+.09*vn(vP.xz*9.)),k);rough=mix(rough,.5,k*.8);tr*=1.-k;}
 if(uWet>.01&&vFace!=3u&&vFace<6u){float w=uWet*smoothstep(.8,1.,vSk);float pud=vFace==2u?smoothstep(.5,.72,vn(vP.xz*.55)*.7+vn(vP.xz*1.9)*.3):0.;alb*=1.-.28*w;rough=mix(rough,mix(.38,.06,pud),w);n=normalize(mix(n,N,pud*w*.92));
  if(pud*w>.3){vec2 c=floor(vP.xz*3.),f=fract(vP.xz*3.)-.5;float ph=fract(uTime*1.4+h12(c)),r=length(f);n.xz+=normalize(f+.001)*sin((r-ph*.5)*50.)*smoothstep(.09,0.,abs(r-ph*.5))*(1.-ph)*.3*uRain;n=normalize(n);}}

 // in the dark the ground knows you are on it: threads in the moss light up under each step and pass it on
 float em=m.w;if(uEcl.w>.02&&uDim<.5&&vSk>.3&&uIce.x<.6){bool ms=ISMOSS,be=ISBEACH;if(ms&&vFace==2u||be&&vFace==2u&&vP.y<SEA+7.||vSw>0u){float D=distance(vP,uCam);if(D<44.){vec2 q=vP.xz;float hit=0.;for(int i=0;i<8;i++){vec4 s=uStep[i];if(s.z>5.)continue;float r=length(q-s.xy)+(vn(q*1.7)-.5)*.5;hit+=s.w*(smoothstep(.5,.0,abs(r-s.z*2.7))*exp(-s.z*1.15)+exp(-r*r*2.2)*exp(-s.z*.7)*1.15);}
   float w=vn(q*2.1+3.),v1=smoothstep(.075,.0,abs(w-.5)),v2=smoothstep(.06,.0,abs(vn(q*5.7+w*2.)-.5)),dots=smoothstep(.68,.84,vn(q*13.)),id2=pow(.5+.5*sin(vn(q*.07)*26.-uTime*.45),14.);
   float net=vSw>0u?.55:be?dots*1.2+.16:v1+.6*v2+dots*.8+.10,g=(min(hit,1.6)*1.0+(be?0.:id2*.22+.03))*net*uEcl.w*smoothstep(44.,26.,D);vec3 gc=mix(vec3(.015,.62,.50),vec3(.26,.06,.85),smoothstep(.38,.62,vn(q*.06+9.)));gc=be?vec3(.02,.30,.9):gc;float k=clamp(g,0.,1.);alb=mix(alb,sqrt(gc)*vec3(.9,.96,1.),min(k*1.6,1.));em=max(em,k*.33);}}}
 // rock with fire still in its cracks. The cracks run on from block to block, thin out, and breathe
 if(EMBERL&&vFace<6u){vec3 g=vP*.115;float a=TX(uN3,g).r,b=TX(uN3,g*2.6+a*.4).r,c=TX(uN3,g*6.1+.3).r,w=TX(uN3,vP*.021+vec3(0,uTime*.004,0)).r,on=smoothstep(ISVENT?.36:.47,ISVENT?.46:.60,w+(a-.5)*.25),px=fwidth(b)*1.2+.004,v=smoothstep(.020+px,.003,abs(b-.5+(c-.5)*.07))*on,v2=smoothstep(.026+px,.004,abs(c-.5+(b-.5)*.10))*on*.45*smoothstep(26.,9.,distance(vP,uCam));float k=clamp((max(v,v2))/(1.+px*26.),0.,1.)*(.72+.28*sin(uTime*.9+w*40.)),halo=smoothstep(.17,.0,abs(b-.5+(c-.5)*.07))*on;
  alb=mix(alb*(1.-.35*halo),lavaC(.34+.5*k),smoothstep(.05,.7,k));em=max(k*.62,halo*.0);rough=mix(rough,.6,k);n=normalize(mix(n,N,k*.7));}
 if(vLay==LAVAL){vec2 q;float z=uTime*.011,hp;vec2 m;
  if(vFace==2u||vFace==3u||vFace==6u){q=vP.xz;vec2 fl=(vec2(TX(uN3,vec3(q*.013,.2)).r,TX(uN3,vec3(q.yx*.013+.5,.7)).r)-.5)*9.;float ph=uTime*.055,a=fract(ph),b=fract(ph+.5),k=abs(a*2.-1.);m=mix(magma(q-fl*(a-.5),z),magma(q-fl*(b-.5)+.37,z),k);m.x=smoothstep(.0,.92,m.x);}
  else{float s=vFace<2u?vP.z:vP.x;q=vec2(s*1.25+sin(vP.y*.6+uTime*.3)*.12,vP.y*.34+uTime*.42);m=magma(q,z+vP.x*.013+vP.z*.011);m.x=clamp(m.x*.8+.24,0.,1.);}
  float D=distance(vP,uCam);hp=m.x*(.9+.1*sin(uTime*1.3+m.y*9.));float sea=step(.5,uAby)*step(vP.y,SEA-1.),pl=0.,rop=0.,fw=length(fwidth(q))*.34;
  if(sea>.5){vec2 s=vFace<2u||vFace>3u&&vFace<6u?vec2(q.x*.8,vP.y*.55+uTime*.05):q;float n1=TX(uN3,vec3(s*.105,.3)).r,n2=TX(uN3,vec3(s.yx*.105+.4,.8)).r,op=smoothstep(.34,.68,TX(uN3,vec3(s*.031,uTime*.0035)).r*.75+n1*.25);s+=(vec2(n1,n2)-.5)*2.6;vec3 A=crust(s*.40+uTime*vec2(.006,.004),uTime*.10),B2=crust(s*1.15+3.,uTime*.06);
   float w0=mix(.014,.17,op*op),w=w0+fw,gap=(1.-smoothstep(w*.30,w,A.x))*mix(1.,w0/w,.45),fi=(1.-smoothstep(.012,.05+fw*2.6,B2.x))*op*.62*(.05/(.05+fw*1.6))*smoothstep(46.,14.,D),nz=TX(uN3,vec3(s*.55,uTime*.02)).r;rop=sin(A.z*22.+n2*16.+nz*7.);pl=A.y;
   hp=max(gap*(.74+.40*nz),max(fi,exp(-A.x*8.)*(.10+.34*op)));hp*=.88+.12*sin(uTime*.7+A.y*40.);m.y=smoothstep(0.,.30,A.x)*.9+smoothstep(0.,.12,B2.x)*.20+rop*.09+nz*.30;}
  // blisters: they swell, shine at the rim, burst, and leave a ring
  if(vFace==2u&&D<26.&&sea<.5){vec2 g=q*.85,c=floor(g);float h0=h12(c),T=uTime*(.13+.12*h0)+h0*7.,h1=h12(c+floor(T)*13.7),lf=fract(T);if(h1>.62){vec2 o=c+.3+.4*vec2(h12(c+3.1+floor(T)),h12(c+7.7+floor(T)));vec2 e=(g-o)/.85;float R=.06+.34*(h1-.4)*smoothstep(0.,.72,lf),r=length(e);if(lf<.74){float in_=smoothstep(R,R*.86,r);hp=mix(hp,mix(.42,.95,smoothstep(.35,1.,r/R)),in_);N=normalize(N+vec3(e.x,0,e.y)/max(R,.01)*in_*1.3);}else{float u=(lf-.74)/.26,w=R+u*.55;hp=max(hp,smoothstep(.10,.0,abs(r-w))*(1.-u)+smoothstep(R,0.,r)*(1.-u));}}}
  hp=clamp(hp,0.,1.);float e=.02,cu=1.-smoothstep(.12,.45,hp);vec3 px=dFdx(vP),py=dFdy(vP),r1=cross(py,N),r2=cross(N,px);float dt=dot(px,r1);n=N;if(abs(dt)>1e-9){vec3 g=(dFdx(m.y)*r1+dFdy(m.y)*r2)*sign(dt)/abs(dt);float gl=length(g);n=normalize(N-g*min(1.,2.6/max(gl,.001))*.30*cu*smoothstep(40.,8.,D));}
  alb=lavaC(hp)*mix(1.,.75+.5*m.y,cu);em=mix(.13,.60,smoothstep(.10,.95,hp));if(sea>.5){alb=mix(mix(vec3(.13,.115,.12),vec3(.23,.205,.20),clamp(m.y*.75-.25+.25*rop,0.,1.))*(.60+.65*pl),alb,smoothstep(.10,.34,hp));em=.92*smoothstep(.12,.90,hp);}rough=mix(.42,.95,cu);tr=0.;ao=1.;}
 float l=vLi.w;vec3 bl=vLi.rgb*pow(l,2.3)*2.3;if(vLay==LAVAL)bl*=.35;
 finish(vP,alb,n,rough,tr,em,vSk,bl,ao);}`,T=t+`in vec3 position; in vec3 normal; in float aB; in vec4 iA,iB,iC,iD,iE; uniform mat4 viewMatrix,projectionMatrix; out vec3 vP,vN,vO,vOn; flat out vec4 vCol; flat out vec4 vLit; flat out float vHeld; flat out vec3 vSz; flat out float vBld;
void main(){vec3 s=vec3(length(iA.xyz),length(iB.xyz),length(iC.xyz));vSz=s;mat3 m=mat3(iA.xyz,iB.xyz,iC.xyz);// the cut along an edge is the same width on every side of a part, however long the part is, and there is none on what you hold
 vec3 q=position,nn=normal/(s*s+1e-6);if(aB>0.){float w=iE.w>=500.?0.:min(aB*.6*min(s.x,min(s.y,s.z)),.02);vec3 in_=step(abs(q),vec3(.4999));q=mix(q,sign(q)*(.5-min(w/(s+1e-6),vec3(.4))),in_);nn=normal/(s+1e-6);}
 vec3 p=m*q+vec3(iA.w,iB.w,iC.w);vO=q;vOn=normal;vN=normalize(m*nn);vP=p;vCol=iD;vLit=iE;vBld=1e6;if(iD.w>1e3){vBld=iD.w-3e3;vCol.w=0.;} // glow past a thousand: still being built, and how high it has got
 if(iE.w>5.91&&iE.w<5.93){float h=position.y+.5;h*=h;vP.xz+=vec2(sin(uTime*1.1+iA.w*.7+position.y*2.),cos(uTime*.9+iC.w*.6+position.y*1.7))*h*s.y*.075;p=vP;}
 vHeld=iE.w>=500.?1.:0.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(vHeld>.5)gl_Position.z=(gl_Position.z/gl_Position.w*.04-.95)*gl_Position.w;}`,k=`float seam(float d,float w,float px){return 1.-smoothstep(w,w+max(px,.003),d);}
void rivet(vec2 q,float R,float f,inout vec2 b,inout vec3 c,float w){float l=length(q);if(l>R*2.)return;float m=smoothstep(R*1.08,R*.86,l)*f;b+=q/R*m*1.15*smoothstep(0.,R*.7,l);c*=1.-.42*f*smoothstep(R*2.,R*1.05,l)*(1.-m);c=mix(c,mix(c*1.1+.03,vec3(.56,.58,.60),w),m*.8);}
void mach(float q,inout vec3 c,inout vec3 n,inout float rough,inout float em){
 float st=floor(q+.001),sz=floor((q-st)*10.+.5);vec3 L=vO*vSz,a=abs(vOn),p1=dFdx(vP),p2=dFdy(vP),l1=dFdx(L),l2=dFdy(L);float sd=fract(dot(vCol.rgb,vec3(7.1,3.7,5.3))+dot(vSz,vec3(3.3,1.9,2.7)))*17.;
 bool rnd=st<30.5||st==33.||st==35.||st==37.||st==41.;vec2 t,t1,t2,D=vec2(9.),Z=vec2(9.),F=vec2(0.);float r=max(length(L.xy),.001),d;
 if(rnd&&(a.z<.94||st<30.5)){float g=atan(L.y,L.x);t=vec2(g*r,L.z);t1=vec2((L.x*l1.y-L.y*l1.x)/r,l1.z);t2=vec2((L.x*l2.y-L.y*l2.x)/r,l2.z);d=(.5-abs(vO.z))*vSz.z;}
 else{t=a.y>.6?L.xz:a.x>.6?L.zy:L.xy;t1=a.y>.6?l1.xz:a.x>.6?l1.zy:l1.xy;t2=a.y>.6?l2.xz:a.x>.6?l2.zy:l2.xy;Z=a.y>.6?vSz.xz:a.x>.6?vSz.zy:vSz.xy;F=a.y>.6?vO.xz:a.x>.6?vO.zy:vO.xy;if(rnd){float R=.5*min(vSz.x,vSz.y);d=max(0.,R-length(L.xy));Z=vec2(9.);F=vec2(0.);}else{D=(.5-abs(F))*Z;d=min(D.x,D.y);}}
 float px=max(length(t1),length(t2))+1e-5,ms=min(Z.x,Z.y),w1=vn(L.xy*7.+L.zx*5.+sd),w2=vn(vec2(L.x*1.1+L.z,L.y*.9-L.z*.4)*37.+sd),fine=smoothstep(.012,.004,px),up=clamp(vO.y+.5,0.,1.);vec2 b=vec2(0),sg=sign(F);bool pnt=st<34.5;float lift=0.,edge=0.;c*=.985+.03*w1;
 if(st<30.5){ // plates round a hull, in rows, with a line of rivets either side of every seam
  float h=.2+.1*sz,v=(L.z+vSz.z*.5)/h,row=floor(v),fy=fract(v)-.5,R0=.5*max(vSz.x,vSz.y),N=max(4.,floor(6.2832*R0/(h*1.7)*.5+.5)*2.),u=(atan(L.y,L.x)/6.28319+.5)*N+.5*mod(row,2.)+.5,col=mod(floor(u),N),fx=fract(u)-.5,w=6.28319*r/N,dx=(.5-abs(fx))*w,dy=(.5-abs(fy))*h,sx=sign(fx),sy=sign(fy),fw=smoothstep(.10,.22,w);if(fw<.01)dx=9.;d=min(dx,dy);
  float lp=smoothstep(.026,.004,dy),l2p=smoothstep(.026,.004,dx)*fw;b+=vec2(sx*l2p,sy*lp)*.42;float g=max(seam(dy,.0035,px),seam(dx,.0035,px)*fw);c*=(1.-.62*g*smoothstep(.03,.006,px))*(.945+.10*h12(vec2(col+3.,row*7.+2.)));
  float R=.0125,rf=smoothstep(.013,.004,px);if(rf>.01){float m=max(1.,floor(w/.088)),e=fract((fx+.5)*m)-.5;rivet(vec2(e*w/m,fy*h-sy*(h*.5-.036)),R,rf*step(.05,w),b,c,step(.78,w2));m=max(1.,floor(h/.088));e=fract((fy+.5)*m)-.5;if(dy>.055)rivet(vec2(fx*w-sx*(w*.5-.036),e*h/m),R,rf*fw,b,c,step(.78,w2));}
  float sk=vn(vec2(t.x*19.,L.y*1.6+sd));c*=1.-.13*smoothstep(.55,.9,sk)*(1.-a.y);rough=.27+.16*w1;}
 else if(st<32.5){ // a plate of armor: a raised border with rivets in it, a groove, and the field inside
  float in_=min(.052,ms*.17),R=in_*.24,big=step(.15,ms);if(st>31.5){float k=step(.5,fract((L.x+L.y+L.z*.6)*5.));c=mix(c,vec3(.05,.055,.07),k);}
  vec2 bv=smoothstep(min(.022,ms*.12),.0,D);b+=sg*bv*.62;edge=max(bv.x,bv.y);if(big>.5){float g=abs(d-in_),gw=min(.007,in_*.2);c*=1.-.62*seam(g,gw,px)*smoothstep(.05,.008,px);vec2 near=D.x<D.y?vec2(sg.x,0.):vec2(0.,sg.y);b-=near*smoothstep(gw*3.2,gw,g)*sign(d-in_)*.5*fine;c*=mix(1.,.965,step(in_,d));
   float rf=smoothstep(.012,.0035,px);if(rf>.01){bool ax=D.y<D.x;float len=ax?Z.x:Z.y,al=ax?t.x:t.y,ac=ax?F.y*Z.y:F.x*Z.x,sa=sign(ac),ln=len-in_,m=max(1.,floor(ln/.15)),e=fract(al/ln*m+.5*mod(m+1.,2.)+.0)-.5;if(abs(al)<ln*.5+R*1.5){float o=ac-sa*((ax?Z.y:Z.x)*.5-in_*.5);rivet(ax?vec2(e*ln/m,o):vec2(o,e*ln/m),R,rf,b,c,step(.7,w2));}}}
  rough=.30+.2*w1;}
 else if(st<34.5){if(!rnd){vec2 bv=smoothstep(min(.02,ms*.16),.0,D);b+=sg*bv*.6;edge=max(bv.x,bv.y);}else edge=smoothstep(min(.018,vSz.z*.12),.0,d);rough=.26+.18*w1;}
 else if(st<36.5){ // bare metal: turned if it is round, brushed along its length if it is flat
  vec2 e=rnd?t.yx:Z.x>Z.y?t:t.yx;float br=vn(vec2(e.x*3.+sd,e.y*230.)),b2=vn(vec2(e.x*1.3,e.y*61.+sd)),f=smoothstep(.006,.001,px);if(rnd){br=vn(vec2(t.y*260.,sd));b2=mix(.5,vn(vec2(t.y*70.,sd*3.)),f);}
  c*=.95+f*.16*(br-.5)+(rnd?.04:.10)*b2;c=mix(c,c*vec3(.74,.70,.66),smoothstep(.62,.95,w1*.75+w2*.3)*.45);if(!rnd){vec2 bv=smoothstep(min(.014,ms*.16),.0,D);b+=sg*bv*.55;edge=max(bv.x,bv.y);}else edge=smoothstep(min(.016,vSz.z*.16),.0,d);c=mix(c,min(c*1.28+.04,vec3(1.)),edge*.55);rough=clamp(.20+.16*b2+.22*smoothstep(.5,.9,w1),.1,.8);edge=0.;}
 else if(st<37.5){rough=.62+.2*w1;c*=.9+.2*w2;if(sz>.5){float h=.012*sz,f=fract(t.y/h)-.5,k=smoothstep(h*.6,h*.18,px);b.y+=f*1.9*k;c*=1.-.45*k*smoothstep(.30,.5,abs(f));}}
 else if(st<38.5){ // leather: a fine grain, padded channels, a stitched edge
  float g=vn(t*190.),g2=vn(t*61.+9.);float f=smoothstep(.006,.0015,px);c*=.90+.12*w1+f*.10*(g-.5)+.07*g2;b+=vec2(vn(t*110.+3.)-.5,vn(t*110.+23.)-.5)*.22*f;rough=.46+.18*g2;
  if(sz>.5&&a.y<2.){float h=.05+.02*sz,x=(Z.x<Z.y?t.x:t.y),y=(Z.x<Z.y?t.y:t.x),q=fract(x/h+.5)-.5;vec2 o=Z.x<Z.y?vec2(1,0):vec2(0,1);if(D.x>.02&&D.y>.02){b+=o*q*1.5*smoothstep(.02,.004,px);c*=1.-.5*seam((.5-abs(q))*h,.002,px);float s=abs((.5-abs(q))*h-.008);c=mix(c,min(c*1.7+.12,vec3(1.)),seam(s,.0012,px)*step(.35,fract(y/.014))*smoothstep(.006,.002,px));}}
  if(ms<8.){vec2 bv=smoothstep(min(.03,ms*.28),.0,D);b+=sg*bv*bv*.75;c*=1.-.18*seam(abs(d-.022),.002,px);if(ms>.12)c=mix(c,min(c*1.7+.12,vec3(1.)),seam(abs(d-.030),.0014,px)*step(.35,fract((D.x<D.y?t.y:t.x)/.015))*smoothstep(.006,.002,px));}}
 else if(st<39.5){ // a lens: flutes, a bright reflector behind them, the bulb in the middle
  vec2 u=vO.xy*2.;float l=length(u),g=atan(u.y,u.x),fl=.5+.5*cos(g*18.),rg=.5+.5*cos(l*26.),f=smoothstep(.03,.006,px),on=step(.3,em);b+=normalize(u+1e-4)*sin(l*26.)*.35*f+vec2(-u.y,u.x)*sin(g*18.)*.4*f*step(.3,l);
  c=mix(c*(.45+.3*l+.16*fl),mix(c,vec3(1.,.97,.88),.5),on);c*=1.-.35*smoothstep(.86,1.,l);em*=mix(1.,.34+.95*exp(-l*l*7.)+.22*fl*f*smoothstep(.2,.6,l)+.10*rg*f,on)*(1.-.45*smoothstep(.82,1.,l));rough=.07;}
 else if(st<41.5){ // planks under varnish
  bool lng=rnd||Z.x<Z.y;if(sz>8.5){lng=a.x<.6;sz=0.;if(lng)D.y=9.;else D.x=9.;}vec2 e=lng?t:t.yx;float h=.05+.03*sz,p=floor(e.x/h+.5),f=fract(e.x/h+.5)-.5,o=h12(vec2(p,floor(sd)))*9.;if(sz<.5){p=0.;f=0.;o=sd;}float wv=vn(vec2(e.x*5.+o,e.y*1.6))*1.6,gr=vn(vec2(e.x*58.+wv*7.,e.y*2.2+o)),g2=vn(vec2(e.x*190.+wv*9.,e.y*7.+o)),k=smoothstep(.55,.95,vn(vec2(e.x*7.+o*3.,e.y*2.7+o)));
  c*=(.84+.30*gr)*(.95+.10*g2)*(sz>.5?.93+.14*h12(vec2(p*3.1,o)):1.);c=mix(c,c*vec3(.72,.60,.50),smoothstep(.62,.9,gr)*.5+k*.25);if(sz>.5){float dd=(.5-abs(f))*h;c*=1.-.6*seam(dd,.0022,px)*smoothstep(.03,.006,px);b+=(lng?vec2(1,0):vec2(0,1))*sign(f)*smoothstep(.010,.002,dd)*.5*fine;}
  if(!rnd){vec2 bv=smoothstep(min(.02,ms*.2),.0,D);b+=sg*bv*.6;c=mix(c,min(c*1.25+.04,vec3(1.)),max(bv.x,bv.y)*.45);}rough=.28+.22*w1;}
 else if(st<42.5){float h=.028+.008*sz;bool lng=Z.x<Z.y;float x=lng?t.y:t.x,f=fract(x/h);if(d>.018){float k=smoothstep(h*.7,h*.2,px);b+=(lng?vec2(0,1):vec2(1,0))*(.55-f)*1.1*k;c*=mix(.62,mix(.22,1.05,smoothstep(.0,.5,f)),k);}else{b+=sg*smoothstep(.02,.0,D)*.5;}rough=.4;}
 else if(st<43.5){ // the face of a dial, printed: forty lines, a rim, a stretch in red
  float l=length(vO.xy)*2.,g=mod(3.93-atan(vO.y,vO.x)+6.28319,6.28319),u=g/4.712*32.,i=floor(u+.5),q=abs(u-i)*.147*l,mj=1.-step(.5,mod(i,4.)),on=step(g,4.76),px2=px/max(vSz.x,.001)*2.;vec3 ink=vec3(.09,.08,.10);
  c*=.96+.06*w1-.12*l*l;float tk=on*(1.-smoothstep(mix(.010,.022,mj),mix(.010,.022,mj)+px2,q))*step(mix(.74,.62,mj),l)*step(l,.86);c=mix(c,vec3(.86,.16,.10),on*step(27.6,u)*smoothstep(.87,.88,l)*smoothstep(.95,.94,l));c=mix(c,ink,tk);c=mix(c,ink,1.-smoothstep(.006,.006+px2,abs(l-.87)));c=mix(c,ink,(1.-smoothstep(.008,.008+px2,abs(l-.34)))*.5);rough=.10;}
 if(pnt){ // paint: thin scratches, and bare metal where it has been knocked off the edges
  float s=vn(vec2(dot(t,vec2(.8,.6))*120.,dot(t,vec2(-.6,.8))*2.6+sd)),sm=smoothstep(.84,.95,s)*smoothstep(.5,.75,vn(t*2.1+sd))*fine;c=mix(c,min(c*1.22+.07,vec3(1.)),sm*.55);
  float ch=(st<30.5?smoothstep(.030,.004,d)*smoothstep(.60,.74,w1*.55+w2*.50):edge*smoothstep(rnd?.60:.46,rnd?.74:.62,w1*.62+w2*.38))*smoothstep(.03,.008,px);c=mix(c,min(c*1.18+.05,vec3(1.)),edge*.55);c=mix(c,c*.42,smoothstep(.0,.5,ch)*.5);c=mix(c,vec3(.60,.62,.64),smoothstep(.45,.8,ch)*.9);rough=mix(rough,.24,ch);
  c*=mix(vec3(1.),vec3(.76,.77,.72),smoothstep(.34,.02,up)*(.35+.65*w1)*.6);}
 float dt=t1.x*t2.y-t2.x*t1.y;if(abs(dt)>1e-14){vec3 T=(p1*t2.y-p2*t1.y)*sign(dt),B=(p2*t1.x-p1*t2.x)*sign(dt);float lt=length(T),lb=length(B);if(lt>1e-9&&lb>1e-9)n=normalize(n+T/lt*b.x+B/lb*b.y);}
 if(st>34.5&&st<36.5){vec3 v=normalize(vP-uCam);float ry=reflect(v,n).y;c=min(c*(.50+.30*smoothstep(-.45,.35,ry)+.50*exp(-ry*ry*30.+ry*5.)),vec3(1.));}   // bare metal takes the sky above and the dark below
}
`,q=t+l+s+`in vec3 vP,vN,vO,vOn; flat in vec4 vCol; flat in vec4 vLit; flat in float vHeld; flat in vec3 vSz; flat in float vBld; uniform sampler2DArray uAlb,uNrm,uSkC,uSkN;
${k}
void main(){vec3 n=normalize(vN),c=vCol.rgb;float rough=.75,em=max(vCol.a,0.),k=vHeld>.5?vLit.w-500.:vLit.w,tr=0.,lz=vLit.z;
 vec3 o=vO+.5,a=abs(vOn);vec2 uv=a.y>.6?o.xz:a.x>.6?o.zy:o.xy;
 // what it is covered in: hide, fur, cloth, rot. Laid along each part, sharp up close, worn along the edges
 if(k>399.5)k=400.-k;
 if(k<-29.5)mach(-k,c,n,rough,em);
 else if(k<-.5){float q=-k,mt=floor(q+.001),si=floor((q-mt)*10.+.5),ts=si<4.5?si<.5?.2:si<1.5?.3:si<2.5?.45:si<3.5?.65:.9:si<5.5?1.3:si<6.5?1.9:si<7.5?2.8:si<8.5?4.5:8.;vec3 L=vO*vSz;vec2 w=a.y>.6?L.xz:a.x>.6?L.zy:L.xy,z=a.y>.6?vSz.xz:a.x>.6?vSz.zy:vSz.xy;bool sw=z.x>z.y*1.15;vec2 t=(sw?w.yx:w)*vec2(1.,-1.);float sd=fract(dot(vCol.rgb,vec3(7.1,3.7,5.3)));t=t/ts+vec2(sd,sd*5.3);
  vec3 tc=texture(uSkC,vec3(t,mt-1.)).rgb,tn=texture(uSkN,vec3(t,mt-1.)).rgb;float lf=vn(t*2.3+sd*9.)*.6+vn(t*5.1)*.4;c=c*tc*2.*(.84+.32*lf);rough=tn.z;
  vec3 p1=dFdx(vP),p2=dFdy(vP);vec2 t1=dFdx(t),t2=dFdy(t),nn=tn.xy*2.-1.;float dt=t1.x*t2.y-t2.x*t1.y;vec2 D=(.5-abs(uv-.5))*z,D2=sw?D.yx:D,sg=sign(uv-.5);if(sw)sg=sg.yx;sg*=vec2(1.,-1.);float bw=clamp(min(vSz.x,min(vSz.y,vSz.z))*.14,.002,.05);vec2 bv=clamp(1.-D2/bw,0.,1.);bv*=bv;
  if(abs(dt)>1e-14){vec3 T=(p1*t2.y-p2*t1.y)*sign(dt),B=(p2*t1.x-p1*t2.x)*sign(dt);float lt=length(T),lb=length(B);if(lt>1e-9&&lb>1e-9){T/=lt;B/=lb;n=normalize(n*sqrt(max(1.-dot(nn,nn),.05))+T*(nn.x+sg.x*bv.x*.7)+B*(nn.y+sg.y*bv.y*.7));}}
  float ed=max(bv.x,bv.y)*smoothstep(.30,.65,lf+.25*tn.x);c=mix(c,min(c*1.45+.045,vec3(1.)),ed*.55);c*=mix(.84,1.05,clamp(vO.y+.5,0.,1.));if(mt==6.)tr=.12;if(mt==14.)tr=.4;}
 else if(k>=9.5){float ly=floor(k-10.+.001),cr=floor(fract(k-10.+.001)*128.);
  // a chip off a block: cr says which part of the block it was, so every face carries on that block's own picture, ends and all
  if(cr>.5){cr-=1.;lz=0.;float z=vLit.z-64.,tp=floor(z/8.),fl=z-tp*8.,q=mod(fl,4.)>.5?3.:4.;vec3 w=(o+vec3(mod(cr,q),mod(floor(cr/q),q),floor(cr/(q*q))))/q;uv=a.y>.6?w.xz:a.x>.6?w.zy:w.xy;if(a.y>.6)ly=tp;
   vec4 t=texture(uAlb,vec3(uv,ly));c=t.rgb*mix(.55,1.,step(.4,t.a))*vCol.rgb;vec4 m=texture(uNrm,vec3(uv,ly));rough=m.z;em=max(em,m.w);if(fl>3.5||ly<.5){float g=vn(vP.xz*.045)*.65+vn(vP.xz*.17)*.35;c*=mix(vec3(.84,.93,.88),vec3(1.13,1.06,.86),g);if(fl>3.5)tr=.75;}
   vec3 p1=dFdx(vP),p2=dFdy(vP);vec2 t1=dFdx(uv),t2=dFdy(uv),nn=m.xy*2.-1.;float dt=t1.x*t2.y-t2.x*t1.y;if(abs(dt)>1e-12){vec3 T=(p1*t2.y-p2*t1.y)*sign(dt),B=(p2*t1.x-p1*t2.x)*sign(dt);float lt=length(T),lb=length(B);if(lt>1e-9&&lb>1e-9)n=normalize(n*sqrt(max(1.-dot(nn,nn),.05))+T/lt*nn.x+B/lb*nn.y);}}
  else{vec4 t=texture(uAlb,vec3(uv,ly));if(t.a<.5)discard;c=t.rgb*vCol.rgb;vec4 m=texture(uNrm,vec3(uv,ly));rough=m.z;em=max(em,m.w);}}
 else if(k<.5){rough=.55;if(em>.03&&em<1.05){vec2 q=abs(uv-.5)*2.;float r=max(q.x,q.y),f=vn(vec2(atan(uv.y-.5,uv.x-.5)*6.+c.r*9.,length(uv-.5)*5.));c*=mix(1.16,.58,smoothstep(.45,1.,r))*(.80+.40*f);em*=mix(1.1,.7,smoothstep(.5,1.,r));rough=.12;}}
 else if(k>6.15&&k<6.29){vec3 D=(.5-abs(vO))*vSz;vec2 e=a.y>.6?D.xz:a.x>.6?D.zy:D.xy;float d=min(e.x,e.y),flt=step(.93,max(a.x,max(a.y,a.z))),big=step(.3,min(vSz.x+vSz.y,vSz.y+vSz.z)-.2);c*=.97+.05*vn(uv*3.+vCol.rg*9.);c*=1.-.2*flt*big*smoothstep(.016,.004,abs(d-.07));c=mix(c,min(c*1.18+.05,vec3(1.)),smoothstep(.035,.0,d)*flt*.7);c*=1.-.12*smoothstep(.1,-.5,vO.y);rough=k>6.225?.16:.36;}
 else if(k>6.1&&k<6.9){vec3 L=vO*vSz,D=(.5-abs(vO))*vSz;float flt=step(.93,max(a.x,max(a.y,a.z)));vec2 e=a.y>.6?D.xz:a.x>.6?D.zy:D.xy;float d=min(e.x,e.y),sd=dot(vCol.rgb,vec3(17.,31.,53.))+dot(vSz,vec3(3.1,7.7,5.3)),w1=vn(L.xy*21.+L.zx*17.+sd),w2=vn(L.zy*7.+L.x*5.+sd);
  if(k>6.5){float st=step(.5,fract((L.x+L.y+L.z*.6)*5.));c=mix(c,vec3(.035,.04,.055),st);}
  c*=.86+.2*w2;rough=.3+.22*w1;if(vHeld>.5)flt=0.;float gr=flt*smoothstep(.012,.004,abs(d-.045))*step(.16,min(vSz.x+vSz.y,vSz.y+vSz.z));c*=1.-.62*gr;                          // groove round the plate
  float rv=length(e-vec2(.09));if(flt>.5&&min(e.x+d,e.y+d)<.5&&max(vSz.x,vSz.z)>.4){c=mix(c,vec3(.62,.66,.7),smoothstep(.024,.018,rv));c*=1.-.6*smoothstep(.034,.028,rv)*smoothstep(.02,.026,rv);if(rv<.02)rough=.2;}   // bolt in each corner
  float m0=min(D.x,min(D.y,D.z)),m2=D.x+D.y+D.z-m0-max(D.x,max(D.y,D.z));float ch=max((1.-flt)*smoothstep(.1,.04,m2),smoothstep(.03,.0,d)*flt)*smoothstep(.42,.62,w1)+smoothstep(.89,.93,vn(L.xz*13.+L.y*9.+sd))*.5;c=mix(c,vec3(.55,.58,.62)*(.7+.5*w1),min(ch,1.)*.85);rough=mix(rough,.22,min(ch,1.));       // paint knocked off the edges
  c*=1.-.34*smoothstep(.25,-.5,vO.y)*(.4+.6*w2);}

 // glacier ice: pale and frosted at the skin, blue where you see into it, old layers, long white cracks, snow on whatever faces up

 // coral: deep colour at the foot, pale at the growing tips, covered in tiny mouths, and lit from inside where it is dark
 else if(k>5.85&&k<5.99){float q=floor(vLit.z+.5);vec3 tp=vec3(floor(q/4096.),mod(floor(q/64.),64.),mod(q,64.))/63.,L=vO*vSz;lz=2.;bool tube=k>5.95;c=pow(c,vec3(.72));tp=pow(tp,vec3(.85));float h=tube?clamp(.5+.5*sin(vO.x*42.+vO.z*30.),0.,1.)*.45:clamp(vO.y+.5,0.,1.),nz=vn(L.xz*2.3+L.yy*1.9)*.6+vn(L.xy*6.1+L.zz*4.)*.4,r=length(vO.xz);
  if(k>5.93&&k<5.95){float a=vn(L.xz*2.1+L.y*1.4),mz=abs(sin((vn(L.xz*1.7+L.yy*1.3)*9.+vn(L.zy*2.6+L.xx)*7.+a*3.)));h=.30+smoothstep(.2,.7,mz)*.24;c*=.70+.40*smoothstep(.0,.55,mz);}
  else{vec3 g=L*(tube?3.4:7.),i=floor(g),f=fract(g)-.5;float d=length(f+(vec3(h12(i.xy+i.z*7.),h12(i.yz+i.x*5.),h12(i.zx+i.y*3.))-.5)*.4),pl=smoothstep(.30,.16,d)*step(.35,h12(i.xz+i.y*11.));c*=.80+.35*nz;c=mix(c,tp,pl*(tube?.75:.35));if(tube)em*=.25+pl*1.1;}
  c=mix(c*(.62+.5*smoothstep(0.,.5,h)),tp,smoothstep(.45,1.,h+(nz-.5)*.35)*.85);float dk=max(uEcl.w*.85,smoothstep(.62,.12,vLit.x));em*=(tube?.55+.45*dk:dk*(.12+.88*smoothstep(.35,1.,h)));em=max(em,.31*smoothstep(0.,.35,vLit.x+dk*.4));tr=.45;rough=.55+.25*nz;n=normalize(n+(vec3(vn(L.yz*9.),vn(L.zx*9.+5.),vn(L.xy*9.+9.))-.5)*.35);}
 else if(k>5.5&&k<5.85){vec3 L=vO*vSz+vCol.gbr*37.,V=normalize(uCam-vP);float nv=clamp(dot(n,V),0.,1.),w=vn(L.xz*.33+L.y*.21),w2=vn(L.xy*.9+L.zz*.7),st=vn(vec2(L.y*2.3+w*1.6,3.));vec3 q=L+n*0.-V*.55;float cr=smoothstep(.045,.0,abs(vn(L.xy*.42+L.zx*.27+9.)-.5))+.6*smoothstep(.05,.0,abs(vn(q.zy*.37+q.xz*.31+4.)-.5)),fr=smoothstep(.55,.9,w2*.6+vn(L.xy*5.+L.zz*4.)*.4);
  c=mix(vec3(.80,.92,.98),mix(vec3(.38,.71,.84),vec3(.20,.54,.74),w),smoothstep(.15,.95,nv)*.85);c*=.90+.2*st;c=mix(c,vec3(.93,.98,1.),min(cr,1.)*.55);c=mix(c,vec3(.88,.94,.97),fr*.4);float sn=smoothstep(.42,.72,vOn.y+(vn(L.xz*1.3)-.5)*.3);c=mix(c,vec3(.95,.97,1.),sn);rough=mix(mix(.10,.42,fr),.85,sn);tr=.55*(1.-sn);n=normalize(n+(vec3(vn(L.yz*2.1),vn(L.zx*2.1+5.),vn(L.xy*2.1+9.))-.5)*.16);em=max(em,.0);}
 else if(k<1.5){c*=.82+.3*vn(uv*vec2(9.,22.)+vCol.rg*40.);}                         // fur
 else if(k<2.5){vec2 q=uv*6.;q.x+=mod(floor(q.y),2.)*.5;vec2 f=fract(q)-vec2(.5,.2);c*=.72+.4*smoothstep(.55,.2,length(f));rough=.45;}   // plates
 else if(k<3.5){float q=vn(uv*7.+vCol.rg*30.);c*=.6+.7*q;rough=.9;}                   // stone and root
 else if(k<4.5){float q=abs(fract((uv.x+uv.y)*3.)-.5);c=mix(c,vec3(1),q*.5);rough=.12;} // crystal
 else if(k<5.5){float q=smoothstep(.1,.0,abs(fract(uv.x*3.+sin(uv.y*9.)*.2)-.5)-.12);em*=.25+.9*q;tr=.6;}   // wing
 else if(k<6.5){float q=vn(vO.xy*9.+vO.zx*7.),w=vn(vO.zy*31.+vO.x*17.);c*=.9+.16*q;c=mix(c,vec3(.5,.47,.44),smoothstep(.86,.97,w)*.5);rough=.34+.2*q;}   // painted metal
 else if(k<7.5){float q=vn(vO.xz*23.+vO.y*11.);c*=.82+.3*q;rough=.2;}                 // bare metal
 else if(k<8.5){rough=.6;c*=.9+.2*vn(uv*40.);}                                          // rubber
 else if(k<8.9){vec2 q=abs(uv-.5);float d=max(q.x,q.y);c*=d>.36?1.12:d>.27?(fract((uv.x+uv.y)*8.)<.5?1.25:.35):d>.12?.42:.16;rough=.3;}                  // sucker: rim, teeth, cup
 else if(k<9.5){float z=vLit.z+.5,s=floor((z-floor(z))*97.);vec2 q=floor(uv*6.);float h=h12(q+s*7.3),g=h12(q*1.7+s*3.1+4.),w=smoothstep(.5,.8,(.5+.5*sin(uTime*(1.1+2.6*h)+g*44.))*step(.52,g));c*=.72+.5*h;float l=w*min(1.,em*2.2);c=mix(c,LC[int(z)],l);em*=w;rough=.42;}   // skin whose pixels light up
 // being built: below the line it is real, above it there is only a lattice of light
 if(vBld<9e5){float b=vP.y-vBld;if(b>0.){vec3 g=vP*2.6,q=abs(fract(g+.5)-.5)/(fwidth(g)+1e-4)+step(vec3(.88),abs(n))*99.,e=(.5-abs(vO))*vSz/(fwidth(vO*vSz)+1e-4)+step(vec3(.88),abs(vOn))*99.;if(min(min(min(q.x,q.y),q.z),min(min(e.x,e.y),e.z)*.8)>.95)discard;c=vec3(.10,.55,.95);em=1.25+.5*sin(vP.y*9.-uTime*7.);tr=0.;rough=.9;}else{float h=smoothstep(-.22,0.,b);c=mix(c,vec3(.45,1.,.95),h);em=max(em,h*2.);}}
 float l=vLit.y;finish(vP,c,n,rough,tr,em,vLit.x,LC[int(lz+.5)]*pow(l,2.3)*2.3,1.);}`,F=t+f+p+`in uvec2 aData; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec2 vUV; flat out uint vLay; flat out uint vCon;
void main(){uint a=aData.x,b=aData.y;vCon=b>>28u;vec3 p=vec3(float(a&511u),float(a>>18u&4095u),float(a>>9u&511u))/16.+modelMatrix[3].xyz;uint f=b>>8u&7u,k=b>>24u&3u;vLay=b&255u;vUV=f==6u?vec2(k==1u||k==2u?1.:0.,k>1u?1.:0.):f<2u?p.zy:f<4u?p.xz:p.xy;if(f==6u&&uFlo.w>0.&&grown(p,k,vLay,uFln)){gl_Position=vec4(2,2,2,1);return;}p=sway(p,b>>26u&3u);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,L=`precision highp float; precision highp sampler2DArray; in vec2 vUV; flat in uint vLay; flat in uint vCon; uniform sampler2DArray uAlb; out vec4 o; ${x} void main(){
#ifdef CUT
 vec2 uv0=vUV;if(ISPANE){float ins;uv0=pane(vUV,vCon,ins);if(ins>.5)discard;}if(textureLod(uAlb,vec3(uv0,float(vLay)),1.).a<.45)discard;
#endif
 o=vec4(1);}`,C="precision highp float; in vec3 position; in vec4 iA,iB,iC,iE; uniform mat4 viewMatrix,projectionMatrix; void main(){vec3 p=mat3(iA.xyz,iB.xyz,iC.xyz)*position+vec3(iA.w,iB.w,iC.w);gl_Position=iE.w>=500.?vec4(9,9,9,1):projectionMatrix*viewMatrix*vec4(p,1.);}",D="precision highp float; in vec3 position; out vec2 vT; void main(){vT=position.xy*.5+.5;gl_Position=vec4(position.xy,1.,1.);}",o=`uniform mat4 uIVP; uniform mat4 uVP; uniform sampler2D uDepth;
vec3 rpos(vec2 t,float z){vec4 p=uIVP*vec4(vec3(t,z)*2.-1.,1.);return p.xyz/p.w;}
vec3 wpos(vec2 t,float z){return rpos(t,z)+uCam;}
vec3 rayD(vec2 t){return normalize(rpos(t,.9));}
`,e=t+`in vec2 vT; layout(location=0) out vec4 o;
`,N=e+r+`uniform float uNight;
vec3 atmos(vec3 rd,vec3 sd,float I){const float R=6360.,A=6440.;vec3 q=vec3(0,R+.4,0);rd.y=max(rd.y,.002);rd=normalize(rd);float b=dot(q,rd),t=-b+sqrt(b*b-dot(q,q)+A*A),ds=t/14.;
 vec3 bR=vec3(.0058,.0135,.0331),oz=vec3(.00065,.0019,.00009)*6.;float bM=.0042,mu=dot(rd,sd),pR=.0597*(1.+mu*mu),g=.77,pM=.0796*(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);
 float oR=0.,oM=0.;vec3 sR=vec3(0),sM=vec3(0);
 for(int i=0;i<14;i++){vec3 p=q+rd*(float(i)+.5)*ds;float h=length(p)-R,eR=exp(-h/8.)*ds,eM=exp(-h/1.2)*ds;oR+=eR;oM+=eM;float cz=dot(normalize(p),sd),zd=min(degrees(acos(clamp(cz,-1.,1.))),93.),am=1./(max(cz,0.)+.15*pow(93.885-zd,-1.253));
  vec3 at=exp(-(bR*(oR+8.*exp(-h/8.)*am)+bM*1.1*(oM+1.2*exp(-h/1.2)*am)+oz*min(am,24.)))*smoothstep(-.16,.03,cz);sR+=at*eR;sM+=at*eM;}
 return I*(sR*bR*pR+sM*bM*pM);}
void main(){float v=vT.y*2.-1.,y=sign(v)*v*v,a=(vT.x-.5)*2.*PI;vec3 d=vec3(cos(a)*sqrt(1.-y*y),y,sin(a)*sqrt(1.-y*y));
 if(uAby>.5){o=vec4(mix(mix(vec3(.001,.005,.008),vec3(.03,.12,.15),smoothstep(-.4,1.,d.y)),vec3(.0003,.0012,.002),clamp(uAby*1.6-1.6,0.,1.)),1.);return;}
 if(uDim>.5){vec3 c=mix(pano(d,5.)*.8+vec3(.012,.009,.035),vec3(.045,.022,.078)+vec3(.2,.22,.5)*uStm.y,uStm.x*.88);o=vec4(mix(c,vec3(.0015,.006,.008),uStm.z*.96),1.);return;}
 vec3 c=atmos(d,uSun,22.)*(1.-.955*uEcl.x)+uEcl.x*(mix(vec3(.95,.34,.13),vec3(.10,.17,.34),smoothstep(0.,.42,abs(d.y)))*exp(-abs(d.y)*3.2)*.32+vec3(.012,.02,.045));c+=atmos(d,normalize(vec3(-uSun.x,max(-uSun.y,.05),-uSun.z)),.16)*vec3(.8,.95,1.25)*smoothstep(.05,-.15,uSun.y);
 c+=mix(vec3(.010,.014,.026),vec3(.004,.006,.014),clamp(d.y*1.6,0.,1.))*smoothstep(.1,-.12,uSun.y);
 float g=dot(c,vec3(.25,.6,.15));c=mix(c,vec3(.86,.94,1.05)*g*.62,uRain*.85);if(y<0.)c*=mix(1.,.45,smoothstep(0.,-.4,y));o=vec4(c,1.);}`,P=e+`uniform sampler3D uN3;
float f3(vec3 p){float s=0.,a=.5;for(int i=0;i<7;i++){s+=a*TX(uN3,p).r;p=p.yzx*2.03+vec3(.13,.37,.21);a*=.52;}return s;}
vec3 gal(vec3 d,vec3 c,float ro,float ti,float sz,vec3 warm,vec3 cool,float seed){c=normalize(c);float z=dot(d,c);if(z<.25)return vec3(0);vec3 X=normalize(cross(vec3(0,1,0),c)),Y=cross(c,X);vec2 p=vec2(dot(d,X),dot(d,Y))/z/sz;p=mat2(cos(ro),-sin(ro),sin(ro),cos(ro))*p;float rb=length(vec2(p.x,p.y*1.35));p.y/=ti;float r=length(p);if(r>1.7)return vec3(0);
 float n=f3(vec3(p*.42,seed)),n2=f3(vec3(p*1.25+n*.3,seed+.4)),th=atan(p.y,p.x),sp=th*2.-log(r+.03)*5.6+(n-.5)*7.,ar=pow(.5+.5*cos(sp),1.8),du=pow(.5+.5*cos(sp+1.15),5.)*smoothstep(.06,.25,r)*(.4+n2);float di=exp(-r*2.9)*smoothstep(1.7,.6,r);
 vec3 a=mix(warm,cool,smoothstep(.08,.55,r))*di*(.12+ar*1.9)*(.35+n2*1.5);a+=vec3(1.4,.25,.55)*smoothstep(.6,.72,n2)*ar*di*1.6;a+=vec3(.8,.95,1.5)*smoothstep(.62,.9,h13(floor(vec3(p*230.,seed))))*ar*di*.5;a*=1.-.85*clamp(du,0.,1.);return a+warm*(exp(-rb*rb*150.)*5.+exp(-rb*15.)*1.5);}
void main(){float a=(vT.x-.5)*2.*PI,e=(vT.y-.5)*PI;vec3 d=vec3(cos(a)*cos(e),sin(e),sin(a)*cos(e)),w=vec3(f3(d*.17+.1),f3(d*.17+.43),f3(d*.17+.77))-.5;
 float n1=f3(d*.21+w*.6+.2),n2=f3(d*.36+w*.9+.55),n3=f3(d*.12+w*.35+.9),A=smoothstep(.47,.7,n1),B=smoothstep(.49,.7,n2);
 vec3 c=vec3(.005,.006,.017)+mix(vec3(.72,.1,.42),vec3(.13,.2,.86),smoothstep(.43,.6,n3))*A*A*.62+vec3(.04,.5,.58)*B*B*.34*(1.-A*.5);c+=vec3(1.1,.55,.7)*pow(max(1.-abs(n1-.56)*13.,0.),3.)*A*.4;c+=vec3(1.,.62,.28)*pow(smoothstep(.6,.8,n1),2.)*.7;
 vec3 g=normalize(vec3(.42,.62,.66));float b=dot(d,g)+(n2-.5)*.16,band=exp(-b*b*15.);c=pow(max(c,0.),vec3(1.12))*1.25;c+=(vec3(.42,.4,.95)*smoothstep(.4,.7,n2)+vec3(1.,.45,.5)*A*.5)*band*.2;c*=1.-.8*smoothstep(.09,.0,abs(b+.03+(n1-.5)*.35))*smoothstep(.42,.62,f3(d*.62+w));c*=1.-.62*smoothstep(.52,.68,f3(d*.5+w*1.2+.33));
 float G0=max(dot(d,normalize(vec3(.35,.5,-.79))),0.);c*=1.-.8*smoothstep(.72,.95,G0);c+=gal(d,vec3(.35,.5,-.79),.55,.5,.6,vec3(1.,.74,.42),vec3(.3,.55,1.6),.31)*2.6;c+=gal(d,vec3(-.9,.3,.35),-.7,.3,.17,vec3(1.,.7,.55),vec3(.8,.5,1.1),.62)*1.6;c+=gal(d,vec3(.75,-.3,.6),.3,.75,.2,vec3(1.,.86,.62),vec3(.4,.95,1.),.17)*1.5;c+=gal(d,vec3(-.2,.86,.47),1.2,.22,.12,vec3(1.,.8,.7),vec3(.6,.7,1.3),.85)*1.5;
 float l=dot(c,vec3(.3,.5,.2));c=max(mix(vec3(l),c,1.45)-.006,0.);
 float h=h13(floor(d*520.)),h2=h13(floor(d*900.)+7.);c+=vec3(.9,.92,1.1)*(pow(h,260.)*.6+pow(h2,200.)*.3)*(.3+band*1.4+A*.4);
 o=vec4(sqrt(clamp(c/4.,0.,1.))+(h12(gl_FragCoord.xy)-.5)/255.,1.);}`,R=e+o+a+m+`
void main(){vec3 d=rayD(vT);if(d.y<.015){o=vec4(0,0,0,1);return;}float t0=(172.-uCam.y)/d.y,t1=(216.-uCam.y)/d.y;if(t0<0.)t0=0.;if(t1<=0.||t0>5200.){o=vec4(0,0,0,1);return;}
 t1=min(t1,t0+900.);float ds=(t1-t0)/float(CSTEPS),t=t0+ds*ign(gl_FragCoord.xy+fract(uTime*7.)*40.),T=1.;vec3 S=vec3(0);float mu=dot(d,uL),ph=.32+.9*pow(max(mu,0.),9.)*1.4+.25*pow(max(mu,0.),40.)*4.;
 vec3 amb=(uAmbU*.8+uAmbH*.5);for(int i=0;i<CSTEPS;i++){vec3 p=uCam+d*t;float q=cloudD(p,true);if(q>.01){float l=cloudD(p+uL*9.,false)+cloudD(p+uL*24.,false)*1.4;float li=exp(-l*1.5)*(1.-exp(-q*7.)*.55);vec3 c=uLCol*li*ph*.95+amb*(.45+.55*clamp((p.y-172.)/44.,0.,1.));float a=1.-exp(-q*ds*.045);S+=c*a*T;T*=1.-a;if(T<.03)break;}t+=ds;}
 float f=exp(-t0*.00042);vec3 h=skyLut(normalize(vec3(d.x,max(d.y,.03),d.z)));S=mix(h*(1.-T),S,f);o=vec4(S,T);}`,h=a+`uniform sampler2D uClouds; uniform float uAurora; uniform sampler3D uN3;
`+r+`
#ifdef DIM
`+b+`vec3 skyPx(vec3 d,vec2 t,vec2 fc){return driftSky(d);}
#else
// the giant that hangs over the sea: a banded, storming world with broken rings and two moons. Pale by day, lit from the suns' side by night
float ringB(float r){if(r<1.32||r>2.5)return 0.;float a=TX(uN3,vec3(r*1.7,.31,.72)).r*.6+TX(uN3,vec3(r*7.,.13,.42)).r*.4;return smoothstep(.34,.6,a)*smoothstep(1.32,1.42,r)*smoothstep(2.5,2.2,r)*(1.-.93*smoothstep(.05,.02,abs(r-1.86)));}
vec3 giant(vec3 d,vec3 c,float nt,float up){
 const float R=.285;vec3 C=normalize(vec3(-.62,.3,-.74));float b=dot(d,C);if(b<.55)return c;vec3 N=normalize(vec3(.34,.86,.38));float hb=b*b-1.+R*R,mi=sqrt(max(1.-b*b,0.)),k=up*(1.-uRain*.88),tp=1e9,dl=dot(c,vec3(.3,.5,.2));vec3 day=vec3(dl);
 c+=mix(vec3(.5,.75,.9)*dl*.16,vec3(.10,.34,.44)*.5,nt)*exp(-max(mi-R,0.)*26.)*smoothstep(-.6,.6,dot(normalize(d*b-C),uSun))*k;
 if(hb>0.){tp=b-sqrt(hb);vec3 p=d*tp-C,n=p/R;float la=dot(n,N),tw=uTime*.0012;vec3 q=n+vec3(tw,0.,tw*.7);float w=TX(uN3,q*.45).r-.5,w2=TX(uN3,q*1.4+w*.5).r-.5,w3=TX(uN3,q*4.1+w2*.6).r-.5,bd=la*8.+w*1.8+w2*.7+w3*.22,f=TX(uN3,vec3(bd*.12,.5,.2)).r,g=TX(uN3,vec3(bd*.31+.2,.7,.1)).r;
  vec3 a=mix(vec3(.06,.25,.36),vec3(.55,.80,.80),smoothstep(.3,.64,f));a=mix(a,vec3(.93,.9,.78),smoothstep(.55,.72,g)*.7);a=mix(a,vec3(.36,.2,.52),smoothstep(.54,.7,TX(uN3,vec3(bd*.08+.4,.1,.8)).r)*.8);a=mix(a,vec3(.95,.97,.95),smoothstep(.1,.32,w3+w2*.4)*.35);
  vec3 sp=normalize(vec3(.35,-.12,.93));float sd=length((n-sp)*vec3(1.,2.,1.)),sw=TX(uN3,vec3(atan(n.y-sp.y,n.x-sp.x)*.3+sd*3.,sd*2.,.3)).r;a=mix(a,mix(vec3(.9,.42,.26),vec3(1.,.82,.6),sw),smoothstep(.36,.2,sd)*.9);
  float nd=dot(n,uSun),li=smoothstep(-.1,.85,nd)*1.25,t=-dot(p,N)/(dot(uSun,N)+1e-4);if(t>0.)li*=1.-.75*ringB(length(p+uSun*t)/R);float ri=pow(1.-max(dot(n,-d),0.),3.);
  vec3 au=vec3(.15,1.,.6)*smoothstep(.82,.9,abs(la)+w*.14)*smoothstep(.2,-.3,nd)*.35;
  vec3 dc=c*(1.-.34*li)+a*day*li*.62+vec3(.5,.8,1.)*ri*dl*.12,nc=a*a*li*1.25+a*.006+au+vec3(.16,.5,.62)*ri*smoothstep(-.25,.6,nd)*.6;c=mix(c,mix(dc,nc,nt),smoothstep(0.,.0035,hb)*k);}
 float t=dot(C,N)/dot(d,N);if(t>0.&&t<tp){vec3 p=d*t-C;float r=length(p)/R,a=ringB(r);if(a>0.){float e=dot(p,uSun),g=e*e-dot(p,p)+R*R,sh=e<0.?1.-.95*smoothstep(-.003,.006,g):1.;vec3 rc=mix(vec3(.95,.84,.7),vec3(.62,.78,.86),TX(uN3,vec3(r*.7,.8,.1)).r*1.6-.3);c=mix(c,mix(c+rc*day*.3*sh,rc*rc*sh*.2,nt),a*k*mix(.75,1.,nt));}}
 for(int i=0;i<2;i++){vec3 M=i==0?normalize(vec3(-.30,.40,-.86)):normalize(vec3(-.86,.2,-.46));float mr=i==0?.034:.017,mb=dot(d,M),h=mb*mb-1.+mr*mr;if(h>0.&&mb>0.){vec3 n=(d*(mb-sqrt(h))-M)/mr;float cr=TX(uN3,n*.55).r*.6+TX(uN3,n*1.7).r*.4,li=smoothstep(-.06,.9,dot(n,uSun));vec3 mc=i==0?vec3(.86,.7,.56):vec3(.6,.78,.9);c=mix(c,mix(c*.8+mc*day*li*.7*(.6+cr*.6),mc*(.35+cr)*li*1.1+.004,nt),smoothstep(0.,.0004,h)*k);}}
 return c;}
vec3 skyPx(vec3 d,vec2 t,vec2 fc){if(d.y<0.&&uTide.y>0.)return farSea(d);vec3 c=skyLut(d);float up=smoothstep(-.02,.06,d.y),nt=smoothstep(.02,-.14,uSun.y);
 float s=dot(d,uSun);c+=vec3(1.,.82,.6)*(smoothstep(.99955,.99975,s)*46.+pow(max(s,0.),900.)*3.)*up*(1.-uRain)*smoothstep(-.06,0.,uSun.y);
 if(uTide.y>0.){vec3 B=sunB();float q=dot(d,B);c+=vec3(1.,.36,.16)*(smoothstep(.99982,.9999,q)*22.+pow(max(q,0.),2200.)*2.2+pow(max(q,0.),120.)*.10)*up*(1.-uRain)*(1.-.97*uEcl.x)*smoothstep(-.05,.02,B.y);}

 // a black moon that crosses both suns: the hole in the sky, a thread of fire round it, and long soft plumes
 if(uTide.y>0.&&uEcl.z>.5&&dot(d,uSun)>.8){vec3 X=normalize(cross(uSun,vec3(0,1,0))),Y=cross(X,uSun);vec2 m=vec2(dot(d,X),dot(d,Y))-vec2(uEcl.y*.26,uEcl.y*.07);const float R=.066;float r=length(m),ex=uEcl.x;vec2 u=m/max(r,.001);
  float pl=TX(uN3,vec3(u*.55,uTime*.006)).r*.6+TX(uN3,vec3(u*1.7,.4-uTime*.01)).r*.4,o1=max(r-R,0.),co=exp(-o1*mix(46.,9.,smoothstep(.36,.7,pl)))*smoothstep(.25,.0,o1);float cv=1.-uRain;
  c+=(mix(vec3(1.,.93,.82),vec3(.42,.80,.95),smoothstep(0.,.09,o1))*co*1.15+vec3(1.,.55,.32)*exp(-o1*420.)*7.*(.55+.9*pl))*ex*ex*cv;
  float in1=smoothstep(R+.0012,R-.0012,r);vec3 n=vec3(m/R,sqrt(max(1.-r*r/(R*R),0.)));float sur=TX(uN3,n*.7).r*.6+TX(uN3,n*2.1).r*.4;vec3 mo=mix(c*.72,vec3(.004,.010,.014)*(.3+sur*1.6)+vec3(.01,.07,.09)*pow(1.-n.z,3.),smoothstep(.0,.35,ex));c=mix(c,mo,in1*cv*up);}
 nt=max(nt,uEcl.x*.8);
 if(nt>0.){ // stars turn with the sun; one ringed moon opposite it
  vec3 ax=normalize(vec3(.2,.5,.84));vec3 q=d;float a=atan(uSun.y,uSun.x);q.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xy;vec3 g=q*150.,i=floor(g);float h=h13(i);if(h>.9965){vec3 f=fract(g)-.5;float r=length(f);c+=mix(vec3(.7,.8,1.),vec3(1.,.85,.7),fract(h*917.))*smoothstep(.42,.0,r)*(.35+.65*sin(uTime*2.+h*900.)*.5+.3)*nt*up*(h-.9965)*380.*(1.-uRain);}
  c+=(pano(q,0.)*.16+meteor(d)*.6)*nt*up*(1.-uRain);
  vec3 m=normalize(vec3(-uSun.x,-uSun.y,-uSun.z));float md=dot(d,m);if(md>.985&&uTide.y<=0.){vec3 X=normalize(cross(m,vec3(.3,1,.2))),Y=cross(X,m);vec2 e=vec2(dot(d,X),dot(d,Y))/.052;float r=length(e);if(r<1.){float z=sqrt(1.-r*r);float cr=vn(e*4.+3.)*.5+vn(e*9.)*.3;c=mix(c,vec3(.72,.86,.95)*(.35+.65*max(dot(vec3(e,z),normalize(vec3(.6,.3,.7))),0.))*(.62+cr*.5)*1.1,smoothstep(1.,.96,r)*nt*up);}
   vec2 w=vec2(e.x*.94+e.y*.34,(-e.x*.34+e.y*.94)*3.6);float R=length(w);if(uTide.y<=0.&&!(r<1.&&w.y>0.))c+=vec3(.95,.8,.62)*smoothstep(1.28,1.36,R)*smoothstep(1.95,1.85,R)*(.55+.45*sin(R*36.))*.5*nt*up;}
  if(uAurora>.01&&d.y>.05){vec3 au=vec3(0);for(int i=0;i<ASTEPS;i++){float k=float(i)/float(ASTEPS)+ign(fc)/float(ASTEPS),H=130.+k*120.;vec2 p=d.xz/d.y*H*.0016;float w=TX(uN3,vec3(p*.55,uTime*.004)).r,b=pow(1.-abs(TX(uN3,vec3(p.x*.9+w*.7,p.y*.32+w*.5,uTime*.007+.4)).r*2.-1.),13.);au+=mix(vec3(.12,1.,.5),vec3(.55,.2,1.),k)*b*(1.-k)*exp(-k*1.4);}c+=au/float(ASTEPS)*uAurora*nt*2.4*smoothstep(.05,.3,d.y);}}
 if(uTide.y>0.)c=giant(d,c,nt,up);
 vec4 cl=TX(uClouds,t);return c*cl.a+cl.rgb;}
#endif
`,A=e+o+h+"void main(){o=vec4(min(skyPx(rayD(vT),vT,gl_FragCoord.xy),vec3(60)),1.);}",X=e+o+u.replace(a,"").replace("uniform vec4 uDynP",h.replace("uniform sampler3D uN3;","")+"uniform vec4 uDynP")+c+`uniform sampler2D uGA,uGN,uGL,uAO,uGI; uniform float uAOon;
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);float z=texelFetch(uDepth,ip,0).r;if(z>=1.){o=vec4(min(skyPx(rayD(vT),vT,gl_FragCoord.xy),vec3(60)),1.);return;}
 vec4 A=texelFetch(uGA,ip,0),N=texelFetch(uGN,ip,0),L=texelFetch(uGL,ip,0);vec3 p=wpos(vT,z);float ao=1.;
 if(uAOon>.5){vec2 s=1./vec2(textureSize(uAO,0));float w=0.;ao=0.;for(int j=-1;j<3;j++)for(int i=-1;i<3;i++){ao+=TX(uAO,vT+(vec2(i,j)-.5)*s).r;w+=1.;}ao/=w;}
 if(uRT>.5&&z>.06){vec2 gs=vec2(textureSize(uGI,0)),g=vT*gs-.5,f=fract(g);ivec2 b=ivec2(floor(g));float d=distance(p,uCam),w=1e-4;vec3 s=TX(uGI,vT).rgb*1e-4;for(int i=0;i<4;i++){ivec2 q=ivec2(i&1,i>>1);vec4 h=texelFetch(uGI,clamp(b+q,ivec2(0),ivec2(gs)-1),0);float k=(q.x==1?f.x:1.-f.x)*(q.y==1?f.y:1.-f.y)*exp(-abs(h.a-d)*8./(d*.12+.4))+1e-5;s+=h.rgb*k;w+=k;}gGI=vec4(s/w,1.);ao=mix(1.,ao,.5);}
 o=vec4(min(shade(p,A.rgb*A.rgb,octD(N.xy),N.z,N.w,A.a,L.a,L.rgb*L.rgb*2.4,ao,gl_FragCoord.xy),vec3(60)),1.);}`,B=e+o+i+a+c+v+`uniform sampler2D uGN,uGL,uHist; uniform mat4 uPVP; uniform float uFrame; uniform vec3 uPCam;
void main(){ivec2 ds=textureSize(uDepth,0),ip=min(ivec2(vT*vec2(ds)),ds-1);float z=texelFetch(uDepth,ip,0).r;if(z>=1.||z<.06){o=vec4(0,0,0,1e4);return;}
 vec2 t2=(vec2(ip)+.5)/vec2(ds);vec3 p=wpos(t2,z),n=octD(texelFetch(uGN,ip,0).xy);float d=distance(p,uCam),sky=texelFetch(uGL,ip,0).a;vec4 q=uPVP*vec4(p,1.);vec2 pt=q.xy/q.w*.5+.5;vec4 h=TX(uHist,pt);float pd=distance(p,uPCam);
 bool ok=q.w>0.&&all(greaterThan(pt,vec2(0)))&&all(lessThan(pt,vec2(1)))&&abs(h.a-pd)<.05*pd+.12;int N=ok?GIN:GIN*4;vec3 c=vec3(0),t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,t);
 for(int i=0;i<N;i++){vec3 s=vec3(gl_FragCoord.xy,mod(uFrame,509.)*7.13+float(i)*3.7);float r1=h13(s),r2=h13(s.zxy+17.3)*6.2832,r=sqrt(r1);vec3 v=normalize(t*cos(r2)*r+b*sin(r2)*r+n*sqrt(1.-r1)),hp,hn;vec4 m;if(trace(p+n*.06,v,GIS,hp,hn,m))c+=min(voxLit(hp,hn,m,max(sky,.04)),vec3(5.));else c+=(v.y>0.?skyLut(v):uAmbG)*smoothstep(.03,.45,sky);}
 c/=float(N);if(!(c.r>=0.&&c.r<1e3))c=vec3(0);o=vec4(ok?mix(h.rgb,c,.075):c,d);}`,E=e+c+`uniform sampler2D uTex,uGN; uniform float uStep; void main(){ivec2 S=textureSize(uTex,0),G=textureSize(uGN,0),ip=ivec2(gl_FragCoord.xy);vec4 c=texelFetch(uTex,ip,0);if(c.a>9e3){o=c;return;}vec3 n=octD(texelFetch(uGN,min(ivec2((vec2(ip)+.5)/vec2(S)*vec2(G)),G-1),0).xy),s=c.rgb;float w=1.;
 for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){if(i==0&&j==0)continue;ivec2 q=ip+ivec2(i,j)*int(uStep);if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,S)))continue;vec4 h=texelFetch(uTex,q,0);vec3 m=octD(texelFetch(uGN,min(ivec2((vec2(q)+.5)/vec2(S)*vec2(G)),G-1),0).xy);float k=(i==0||j==0?.75:.55)*exp(-abs(h.a-c.a)*5./(c.a*.06*uStep+.25))*pow(max(dot(n,m),0.),10.);s+=h.rgb*k;w+=k;}o=vec4(s/w,c.a);}`,O=e+o+c+`uniform sampler2D uGN; uniform mat4 uV; uniform mat4 uP;
void main(){float z=TX(uDepth,vT).r;if(z>=1.||z<.05){o=vec4(1);return;}vec3 p=wpos(vT,z),n=octD(TX(uGN,vT).xy);float d=distance(p,uCam);if(d>70.){o=vec4(1);return;}
 float a=ign(gl_FragCoord.xy)*6.283,occ=0.,R=.85;vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0,1,0)):cross(n,vec3(1,0,0))),b=cross(n,t);p+=n*.03;
 for(int i=0;i<AOS;i++){float f=(float(i)+.5)/float(AOS),r=sqrt(f),g=float(i)*2.4+a;vec3 s=p+(t*cos(g)*r+b*sin(g)*r+n*sqrt(1.-f))*R*(.2+.8*f*f);vec4 c=uVP*vec4(s,1.);vec2 q=c.xy/c.w*.5+.5;float sz=TX(uDepth,q).r;vec3 w=wpos(q,sz);float sd=distance(w,uCam),pd=distance(s,uCam);occ+=step(sd,pd-.03)*smoothstep(R*2.2,R*.6,pd-sd);}
 o=vec4(mix(pow(max(1.-occ/float(AOS),0.),1.5),1.,smoothstep(45.,70.,d)));}`,d=`uniform float uFar; uniform float uEye; uniform float uUnderF; uniform float uDry; uniform float uHot;
vec3 fogIt(vec3 c,vec3 p){vec3 e=p-uCam;float d=length(e);vec3 v=e/d;if(uAby>.5){d=max(0.,d-(uBN>0?lenB(uCam,v,d):uDry));float yy=uCam.y+v.y*min(d,40.),h=max(smoothstep(14.,128.,yy),.5*smoothstep(-250.,20.,yy));vec3 w=mix(vec3(.0003,.0016,.0032),vec3(.012,.055,.07),h*h*h);float in_=smoothstep(-296.,-322.,uCam.y),mk=murk0(p),sh=smoothstep(38.,101.,yy);sh*=sh;w=mix(w*uSea.rgb,(uAmbU*.62+uLCol*.06)*vec3(.16,.62,.74)*uSea.rgb*(.4+.6*sh)+vec3(.0015,.006,.01),sh);w=mix(w,mix(vec3(.030,.010,.007),vec3(.175,.044,.009),smoothstep(.55,-.45,v.y))*(.72+.38*vn(p.xz*.05+uTime*.1)),uHot*.9);c=mix(w,c*exp(-d*mix(mix(vec3(.052,.017,.013),vec3(.024,.009,.007),in_),vec3(.006,.013,.022),uHot)*mix(1.,.62,sh)),exp(-d*mix(mix(mix(.034,.0165,min(1.,h*1.7)),.0125,in_),.0185,sh)*uSea.w));if(mk>.997)return c;float ty=uCam.y>-256.?-256.:-312.,tt=abs(v.y)>.001?clamp((ty-uCam.y)/v.y,0.,900.):0.;if(uCam.y>-256.)mk=mix(mk,1.,smoothstep(110.,430.,tt));if(uCam.y<-256.&&uCam.y>-312.)tt=6.;vec2 q=(uCam+v*tt).xz*.045;float n=.55+.6*vn(q+uTime*.05)+.35*vn(q*2.7-uTime*.08);return mix(mix(vec3(.005,.018,.019),vec3(.0012,.0055,.0062),in_)*n*exp(-tt*.006),c,mk);}if(uUnderF>.5){vec3 w=(uAmbU*.55+uLCol*.05)*vec3(.12,.5,.62)*(.25+.75*uEye)+vec3(.0015,.006,.01);return mix(w,c*exp(-d*vec3(.09,.03,.024)),exp(-d*.055));}
 float hz=(1.-.9*uDim+uDim*(uStm.x*9.+uStm.z*5.))*(.0010+.0050*uRain)*exp(-max(p.y-62.,0.)*.018),f=1.-exp(-d*hz);float ff=smoothstep(.62,.97,length(e.xz)/uFar);vec3 k=skyLut(normalize(vec3(v.x,max(v.y,.03),v.z)));if(uTide.y>0.&&v.y<0.)k=mix(k,farSea(v),smoothstep(0.,.5,ff));f=max(f,ff);return mix(c,k*uEye+vec3(.002,.0025,.004)*(1.-uEye),f);}
`,M=e+o+a+d+"uniform sampler2D uTex; void main(){vec3 c=TX(uTex,vT).rgb;float z=TX(uDepth,vT).r;if(z<1.||uUnderF>.5||uAby>.5)c=fogIt(c,wpos(vT,min(z,.99999)));o=vec4(c,1.);}",V=t+s+`in uvec2 aData; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec3 vP; out float vSk; out vec3 vBl; flat out uint vFace;
void main(){uint a=aData.x,b=aData.y;vec3 p=vec3(float(a&511u),float(a>>18u&4095u),float(a>>9u&511u))/16.+modelMatrix[3].xyz;vFace=b>>8u&7u;bool hi=vFace==2u&&abs(p.y-SEA+.0625)<.01;if(vFace==2u&&(hi||abs(p.y-SEA)<.01))p.y=SEA+swell(p.xz);vP=p;vSk=float(b>>11u&31u)/30.;vBl=LC[b>>21u&7u]*pow(float(b>>16u&31u)/30.,2.3)*2.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(hi&&uTide.x<2.3)gl_Position=vec4(2.,2.,2.,1.);}`,U=e+`uniform sampler2D uRS,uRM; uniform vec2 uRO; uniform vec4 uRD[14]; uniform float uRF[14]; uniform vec3 uRK;
float wet(vec2 q){return TX(uRM,((q-.5)*uRipC.z+uRipC.xy)/64.).r;}
void main(){float s=1./float(textureSize(uRS,0).x);if(wet(vT)<.5){o=vec4(0);return;}vec2 b=vT+uRO;vec4 c=TX(uRS,b);if(min(min(b.x,b.y),min(1.-b.x,1.-b.y))<0.)c=vec4(0);
 float a=0.;for(int i=0;i<4;i++){vec2 d=i==0?vec2(s,0):i==1?vec2(-s,0):i==2?vec2(0,s):vec2(0,-s);a+=wet(vT+d)<.5?c.r:TX(uRS,b+d).r;}
 float v=(c.g+(a*.25-c.r)*uRK.x)*uRK.y,h=(c.r+v)*.9985,f=c.b*uRK.z;vec2 p=(vT-.5)*uRipC.z+uRipC.xy;
 for(int i=0;i<14;i++){vec4 q=uRD[i];if(q.z<=0.)break;vec2 e=p-q.xy;float g=exp(-dot(e,e)/(q.z*q.z));h+=q.w*g;f=max(f,min(1.,uRF[i])*smoothstep(.4,.95,g));}
 vec2 e=min(vT,1.-vT);float k=smoothstep(0.,.05,min(e.x,e.y));o=vec4(clamp(h,-.55,.55)*mix(.9,1.,k),v*mix(.9,1.,k),f,1.);}`,I=t+i+`
#ifdef DEFERRED
`+v+`
#endif
`+a+o+d+`uniform float uRefl; in vec3 vP; in float vSk; in vec3 vBl; flat in uint vFace; layout(location=0) out vec4 o; uniform sampler2D uTex; uniform vec2 uRes; uniform vec3 uHole[8];
// how far outside every hole a spot on the ice is, and the colour of a wall cut through it
float hd(vec2 p){float h=99.;for(int i=0;i<8;i++){if(uHole[i].z<0.)continue;h=min(h,length(p-uHole[i].xy)-uHole[i].z);}return h>4.?h:h+(vn(p*2.7)-.5)*.7+(vn(p*8.)-.5)*.1;}
vec3 iw(vec2 p,float k){float s=vn(vec2(dot(p,vec2(3.7,-2.9)),k*3.5)),l=vn(vec2(dot(p,vec2(1.1,1.3)),k*11.));return mix(vec3(.84,.94,1.),mix(vec3(.38,.72,.86),vec3(.10,.36,.52),smoothstep(.35,1.,k)),smoothstep(.04,.42,k))*(.78+.4*s)+vec3(.16,.22,.24)*smoothstep(.62,.8,l);}
float wh(vec2 p){float t=uTime,h=0.,a=.5;vec2 d=vec2(.8,.6);for(int i=0;i<WOCT;i++){float x=dot(p,d)*1.1+t*(1.+float(i)*.35);h+=a*(1.-abs(sin(x+vn(p*.6+float(i))*2.)));d=mat2(.36,.93,-.93,.36)*d;p*=1.75;a*=.48;}return h;}
void main(){vec2 t=gl_FragCoord.xy/uRes;float z=TX(uDepth,t).r;if(gl_FragCoord.z>z)discard;if(uBN>0&&vFace==2u&&inB(vP))discard;vec3 e=vP-uCam;float d=length(e);vec3 v=e/d;bool back=!gl_FrontFacing;
 vec3 n=vFace<2u?vec3(vFace==0u?1.:-1.,0,0):vFace<4u?vec3(0,1,0):vec3(0,0,vFace==4u?1.:-1.);vec4 rp=vec4(0);vec2 rq=vP.xz;
 if(vFace==2u&&uRipC.z>.5&&abs(vP.y-uRipC.w)<2.2){if(uCau>1.5&&!back)for(int i=0;i<3;i++)rq=vP.xz-v.xz*rip0(rq).r/max(-v.y,.18);rp=rip0(rq);}
 if(vFace==2u){vec2 q=rq;float k=.07,a=wh(q),fl=smoothstep(90.,10.,d)*(.11+.1*uRain);n=normalize(vec3((a-wh(q+vec2(k,0)))/k*fl,1.,(a-wh(q+vec2(0,k)))/k*fl));if(uDim<.5&&abs(vP.y-SEA-uTide.x)<5.)n=normalize(n-vec3(swelln(vP.xz),0.).xzy);
  if(uRain>.05&&d<30.){vec2 c=floor(q*2.),f=fract(q*2.)-.5;float ph=fract(uTime*1.3+h12(c)),r=length(f);n.xz+=f*sin((r-ph*.5)*45.)*smoothstep(.1,0.,abs(r-ph*.5))*(1.-ph)*.8*uRain;n=normalize(n);}}
 vec2 rg=vec2(0);if(rp.a>0.){float e=uRipC.z*.0065;vec2 g=vec2(rip(rq+vec2(e,0)).r-rip(rq-vec2(e,0)).r,rip(rq+vec2(0,e)).r-rip(rq-vec2(0,e)).r)/(2.*e);rg=g;n=normalize(vec3(n.x-g.x*2.7,n.y,n.z-g.y*2.7));}
 if(back)n=-n;
 vec2 off=(uVP*vec4(n.x,0.,n.z,0.)).xy*.055*clamp(6./d,.15,1.);vec2 rt=clamp(t+off,.002,.998);float rz=TX(uDepth,rt).r;if(rz<gl_FragCoord.z){rt=t;rz=z;}
 vec3 bed=TX(uTex,rt).rgb;float thick=back?0.:distance(wpos(rt,min(rz,.99999)),vP),raw=back?9.:distance(wpos(t,min(z,.99999)),vP);
 vec3 amb=(uAmbU+uAmbH)*.5*vSk*vSk+vBl*.35;vec3 deep=vec3(.012,.085,.105)*mix(vec3(1),uSea.rgb,.6)*(amb*1.6+uLCol*max(uL.y,0.)*.22*vSk);
 vec3 body=back?bed:mix(deep,bed*exp(-thick*vec3(.30,.085,.062)),exp(-thick*.13));
 float nv=max(dot(-v,n),0.),fr=back?smoothstep(.72,.5,nv)*.9:.02+.98*pow(1.-nv,5.);
 vec3 R=reflect(v,n);if(!back)R.y=abs(R.y);vec3 rc=back?deep:skyLut(R)*vSk*vSk;
bool hit=false;
#if SSR>0
 if(uRefl>.5&&!back&&vFace==2u){float st=max(.35,d*.05),l=st*(.3+ign(gl_FragCoord.xy));vec3 p=vP;for(int i=0;i<SSR;i++){vec3 q=vP+R*l;vec4 c=uVP*vec4(q,1.);if(c.w<=0.)break;vec2 s=c.xy/c.w*.5+.5;if(any(lessThan(s,vec2(.0)))||any(greaterThan(s,vec2(1.))))break;float sz=TX(uDepth,s).r,qz=c.z/c.w*.5+.5;
   if(sz<qz){float a=l-st,b=l;for(int j=0;j<4;j++){float m=(a+b)*.5;c=uVP*vec4(vP+R*m,1.);s=c.xy/c.w*.5+.5;if(TX(uDepth,s).r<c.z/c.w*.5+.5)b=m;else a=m;}
    if(distance(wpos(s,TX(uDepth,s).r),vP+R*b)<st*2.5){vec2 g=smoothstep(vec2(0),vec2(.12),s)*smoothstep(vec2(1),vec2(.88),s);rc=mix(rc,TX(uTex,s).rgb,g.x*g.y);hit=g.x*g.y>.6;}break;}l+=st;st*=1.16;}}
#endif

#ifdef DEFERRED
 if(uRT>.5&&!hit&&!back&&fr>.03){vec3 hp,hn;vec4 hm;if(trace(vP+vec3(0,.02,0),R,80,hp,hn,hm))rc=mix(voxLit(hp,hn,hm,max(vSk,.15)),skyLut(R)*vSk*vSk,smoothstep(40.,64.,distance(hp,vP)));}
#endif
 vec3 c=mix(body,rc,fr);float sh=vSk>.3?shadowOne(vP):0.;
 if(!back){vec3 H=normalize(uL-v);float s=pow(max(dot(n,H),0.),420.)*18.+pow(max(dot(n,H),0.),60.)*.35;c+=uLCol*s*sh*(.2+fr);if(uTide.y>0.&&uAby<.5){vec3 B=sunB();if(B.y>0.){vec3 H2=normalize(B-v);c+=vec3(1.5,.5,.2)*(pow(max(dot(n,H2),0.),700.)*9.+pow(max(dot(n,H2),0.),90.)*.12)*sh*(.2+fr)*(1.-uRain)*smoothstep(0.,.1,B.y);}}
  if(vFace==2u){float fm=smoothstep(.75,.0,raw)*(.45+.55*vn(vP.xz*5.+uTime*.7))*smoothstep(.35,.75,vn(vP.xz*2.6-uTime*.35)+smoothstep(.35,.0,raw)*.6);c=mix(c,(amb*.9+uLCol*.55*sh)*.9,fm*.85);if(rp.b>.02){float nz=vn(rq*7.+uTime*.25)*.6+vn(rq*17.-uTime*.4)*.4,w=smoothstep(.62,.18,nz-rp.b*.62+.12)*smoothstep(.03,.3,rp.b);c=mix(c,(amb+uLCol*.6*sh)*.92,w*.8);}{float nt=smoothstep(.06,-.1,uSun.y)*step(uDim,.5);if(nt>.01){float wv=clamp(abs(rp.g)*26.+length(rg)*1.5,0.,1.),fk=smoothstep(.62,.8,vn(rq*9.+uTime*.3))*smoothstep(.3,.7,vn(rq*.35+uTime*.05)),g2=smoothstep(.04,.5,rp.b)*(.45+.8*vn(rq*11.-uTime*.6))+wv*wv*(.35+.9*fk)+fk*.035;c+=vec3(.03,.62,.86)*g2*nt*.92+vec3(.1,.9,.75)*pow(clamp(rp.b,0.,1.),3.)*nt*.8;}}c*=1.+clamp(rp.r*1.6,-.35,.5);{float sl=dot(rg,normalize(uL.xz+vec2(.001,.4)));c=c*(1.+clamp(-sl*2.1,-.45,.6))+(amb*.8+uLCol*.5*sh)*smoothstep(.12,.55,-sl)*.42;}}}
 // the sea with a lid on it: it closes in patches, snow lies on it, and cracks run a long way
 if(uIce.x>.02&&uDim<.5&&vFace==2u&&abs(vP.y-SEA)<3.){vec2 p=vP.xz;float g0=vn(p*.075)*.65+vn(p*.45)*.35,m=smoothstep(g0-.06,g0+.05,uIce.x*1.5-.12),q=hd(p),rim=smoothstep(.55,.04,q)*step(0.,q),T=.95*smoothstep(.3,.95,uIce.x);m*=smoothstep(-.02,.03,q);
  vec2 w=p+vec2(vn(p*.6),vn(p*.6+9.))*1.6;float k1=abs(vn(w*.17)-.5),k2=abs(vn(w*.52+31.)-.5),cr=smoothstep(.022,.0,k1)+.6*smoothstep(.03,.0,k2),sn=smoothstep(.42,.75,vn(p*.12+3.)*.6+vn(p*.9)*.4);
  if(back){vec3 u=vec3(.30,.55,.66)*(amb*1.3+uLCol*.10*vSk)*(.7+.5*vn(p*.3))+vec3(.5,.8,.9)*cr*amb*.5;c=mix(c,u,m*.93);
   if(q<3.&&T>.05){float st=min(T/max(v.y,.08),min(d-.1,8.));for(int i=0;i<=12;i++){float l=st*float(12-i)/12.;vec2 a=p-v.xz*l;if(hd(a)>0.){c=i==0?u:iw(a,clamp(v.y*l/T,0.,1.))*vec3(.5,.8,.9)*(amb*1.2+uLCol*.16*vSk);break;}}}}
  else{vec3 N=normalize(vec3((vn(p*3.)-.5)*.10,1.,(vn(p*3.+7.)-.5)*.10)),H=normalize(uL-v);float f2=.03+.6*pow(1.-max(dot(-v,N),0.),4.);vec3 al=mix(mix(vec3(.20,.40,.50),vec3(.36,.58,.68),vn(p*.35)),vec3(.80,.87,.95),max(sn,rim*.8));al=mix(al,vec3(.86,.95,1.),cr*.55);
   if(d<46.){vec2 px=v.xz/max(-v.y,.22);float dk=0.;for(int i=1;i<5;i++){float y=float(i)*.17;dk=max(dk,smoothstep(.026,.0,abs(vn((w+px*y)*.17)-.5))*(1.-float(i)*.17));}vec2 bb=(p+px*.34)*4.2,bc=floor(bb);float bh=h12(bc),bf=length(fract(bb)-.5-(vec2(h12(bc+7.),h12(bc+13.))-.5)*.5),bu=smoothstep(.03+.13*bh,.01+.09*bh,bf)*step(.45,bh)*smoothstep(.45,.7,vn(p*.4+5.));float ft=smoothstep(46.,20.,d)*(1.-sn*.85);al=mix(al,vec3(.55,.82,.93),dk*.5*ft);al=mix(al,vec3(.82,.94,1.),bu*.45*ft);}vec3 ic=al*(amb*1.55+uLCol*max(uL.y,0.)*.34*sh);ic=mix(ic,bed*vec3(.45,.75,.85),.18*(1.-sn)*exp(-thick*.2));vec3 r2=reflect(v,N);r2.y=abs(r2.y);ic=mix(ic,skyLut(r2)*vSk*vSk,f2*(1.-sn*.8));ic+=uLCol*pow(max(dot(N,H),0.),140.)*1.6*sh*(1.-sn);c=mix(c,ic,m);
   if(q<.03&&T>.05){vec3 li=amb*1.5+uLCol*(.10+max(uL.y,0.)*.24)*max(sh,.35);float st=min(T/max(-v.y,.07),min(raw+.3,7.)),l0=0.;for(int i=1;i<=14;i++){float l=st*float(i)/14.;if(hd(p+v.xz*l)>0.){float a=l0,b=l;for(int j=0;j<4;j++){float h=(a+b)*.5;if(hd(p+v.xz*h)>0.)b=h;else a=h;}float dp=-v.y*b/T;vec3 g=iw(p+v.xz*b,dp)*li;float wl=smoothstep(.27,.31,dp);g=mix(g,mix(g*vec3(.42,.78,.84),c,.22+fr*.7),wl);g+=li*.35*smoothstep(.035,.0,abs(dp-.29));c=mix(g,c,m);break;}l0=l;}}
   c=mix(c,(amb*1.6+uLCol*.45*sh)*.95,smoothstep(.07,.0,abs(q-.035))*.75*step(.05,T));}}
 o=vec4(uUnderF>.5?back&&uAby>.5?mix(c,fogIt(c,vP),smoothstep(18.,60.,d)):c:fogIt(c,vP),1.);}`,_=e+o+`uniform float uUnderF;
void main(){vec4 s=uVP*vec4(uCam+uL*100.,1.);if(s.w<=0.){o=vec4(0);return;}vec2 c=s.xy/s.w*.5+.5,d=(c-vT);float ln=length(d);d*=min(1.,.75/max(ln,.001))/18.;vec2 q=vT+d*ign(gl_FragCoord.xy);float a=0.,w=1.,m=0.;for(int i=0;i<18;i++){if(all(greaterThan(q,vec2(0)))&&all(lessThan(q,vec2(1))))a+=step(.99999,TX(uDepth,q).r)*w;m+=w;w*=.94;q+=d;}
 float f=smoothstep(1.25,.0,ln)*smoothstep(1.6,.8,max(abs(c.x-.5),abs(c.y-.5)));o=vec4(uLCol*(a/m)*f*f*(uUnderF>.5?.05:.085+.05*uRain),1.);}`,H=`uniform vec4 uDynP[6]; uniform vec3 uDynC[6];
vec3 halo(vec3 v,float d){vec3 c=vec3(0);for(int i=0;i<6;i++){vec4 q=uDynP[i];if(q.w<=0.)continue;vec3 e=uCam-q.xyz;float b=dot(e,v),h=sqrt(max(dot(e,e)-b*b,.12)),s=(atan((d+b)/h)-atan(b/h))/h;c+=uDynC[i]*s*smoothstep(q.w*1.1,q.w*.15,h);}return c;}
`,G=e+o+i+H+`uniform sampler3D uN3; uniform float uFar,uEye,uUnderF;
float shaft(vec3 q){if(uCau<.5||uUnderF<.5)return 1.;float s=SEA+uTide.x,k=1.;vec2 p=(q.xz+uL.xz/max(uL.y,.3)*(s-q.y))*k;float a=1.-abs(TX(uN3,vec3(p*.135,uTime*.07)).r*2.-1.),b=1.-abs(TX(uN3,vec3(p.yx*.171+.61,uTime*.09)).r*2.-1.);return .12+1.5*pow(max(a,b),9.);}

void main(){float z=TX(uDepth,vT).r;vec3 p=wpos(vT,min(z,.99999)),e=p-uCam;float d=min(length(e),VLR);vec3 v=normalize(e);float ds=d/float(VLS),t=ds*ign(gl_FragCoord.xy+fract(uTime*11.)*37.),a=0.;
 for(int i=0;i<VLS;i++){vec3 q=uCam+v*t;a+=shadowOne(q)*shaft(q)*(uAby>.5?exp(-max(132.-q.y,0.)*.017)*exp(-t*.02)*.8:uUnderF>.5?exp(-max(56.9-q.y,0.)*.12)*exp(-t*.05):exp(-max(q.y-60.,0.)*.025));t+=ds;}
 float mu=max(dot(v,uL),0.),ph=.09+.62*pow(mu,3.)+1.35*pow(mu,14.);if(uAby<.5&&uUnderF<.5)a*=.62+.76*TX(uN3,(uCam+v*min(d,9.))*.05+vec3(uTime*.008,0,0)).r;o=vec4(uLCol*a*ds*ph*(uUnderF>.5?vec3(.018,.042,.05):vec3(.0056+.007*uRain))+halo(v,d)*.0062*(1.+uRain*.6+uUnderF*1.4),1.);}`,j=e+"uniform sampler2D uTex; uniform float uFirst; void main(){vec2 s=1./vec2(textureSize(uTex,0));vec3 c=TX(uTex,vT).rgb*4.;c+=TX(uTex,vT+s*vec2(1,1)).rgb+TX(uTex,vT+s*vec2(-1,1)).rgb+TX(uTex,vT+s*vec2(1,-1)).rgb+TX(uTex,vT+s*vec2(-1,-1)).rgb;c/=8.;if(!(c.r<1e4))c=vec3(0);if(uFirst>.5)c/=1.+max(c.r,max(c.g,c.b))*.03;o=vec4(max(c,0.),1.);}",Z=e+"uniform sampler2D uTex; uniform float uAmt; void main(){vec2 s=.75/vec2(textureSize(uTex,0));vec3 c=vec3(0);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++)c+=TX(uTex,vT+s*vec2(i,j)).rgb*(i==0?2.:1.)*(j==0?2.:1.);o=vec4(c/16.,uAmt);}",Y=e+"uniform sampler2D uTex,uPrev; uniform float uRate,uCap; void main(){float l=0.,w=0.;for(int j=0;j<8;j++)for(int i=0;i<8;i++){vec2 q=(vec2(i,j)+.5)/8.;float k=1.5-length(q-.5);vec3 c=TX(uTex,q).rgb;l+=log(max(dot(c,vec3(.25,.65,.1)),.0004))*k;w+=k;}l=exp(l/w);float e=clamp(.155/l,.2,5.5);e=mix(e,1.,.18);if(uAby>1.5)e=2.1;e=min(e,uCap);e*=1.-.74*uEcl.x;float p=texelFetch(uPrev,ivec2(0),0).r;if(!(p>.01&&p<50.))p=e;o=vec4(mix(p,e,uRate),0,0,1);}",K=e+o+`uniform sampler2D uTex; uniform float uFocus; void main(){vec2 s=1./vec2(textureSize(uTex,0));float z=TX(uDepth,vT).r,d=distance(wpos(vT,min(z,.9999)),uCam),co=z<.06?0.:clamp((d-uFocus*1.4-3.)/(uFocus*2.+26.),0.,1.);vec3 c=TX(uTex,vT).rgb;float w=1.;
 if(co>.02)for(int i=0;i<20;i++){float r=sqrt((float(i)+.5)/20.),a=float(i)*2.39996;vec2 q=vT+vec2(cos(a),sin(a))*r*co*7.*s*(textureSize(uTex,0).y>900?1.6:1.0);float zz=distance(wpos(q,min(TX(uDepth,q).r,.9999)),uCam),k=smoothstep(uFocus*1.2,uFocus*1.5+4.,zz)+.02;c+=min(TX(uTex,q).rgb,vec3(20.))*k;w+=k;}o=vec4(c/w,1.);}`,W=e+o+"uniform sampler2D uTex; uniform mat4 uPVP; void main(){float z=TX(uDepth,vT).r;vec4 q=uPVP*vec4(wpos(vT,min(z,.99999)),1.);vec2 v=z<.06?vec2(0):(vT-(q.xy/q.w*.5+.5))*.45;v*=min(1.,.035/max(length(v),1e-5));vec3 c=vec3(0);for(int i=0;i<8;i++)c+=TX(uTex,vT-v*(float(i)+ign(gl_FragCoord.xy))/8.).rgb;o=vec4(c/8.,1.);}",Q=e+n+`uniform float uLens; uniform sampler2D uTex,uBloom,uExp,uVL; uniform float uHurt,uVLon,uUnderF,uBloomOn,uBright,uSat; uniform vec4 uFire,uDip,uPane; uniform float uPaneK; uniform mat3 uPaneM; uniform sampler3D uN3;
vec3 tone(vec3 x){x*=mat3(.842,.078,.078,.042,.878,.079,.042,.078,.879);x=clamp((log2(max(x,1e-6))+10.2)/13.2,0.,1.);vec3 a=x*x,b=a*a;x=15.5*b*a-40.14*b*x+31.96*b-6.868*a*x+.4298*a+.1191*x-.00232;x=max(x*mat3(1.196,-.0980,-.0990,-.0529,1.1519,-.0989,-.0529,-.0980,1.1510),0.);return x;}
void main(){vec2 t=vT;if(uUnderF>.5)t+=vec2(sin(t.y*18.+uTime*1.6),cos(t.x*15.+uTime*1.3))*.0022;vec2 asp=vec2(textureSize(uTex,0));asp=vec2(asp.x/asp.y,1.);float film=0.;
 if(uFire.z>.01){vec2 h=vT*asp*vec2(5.,3.)-vec2(0,uTime*.55);t+=(vec2(TX(uN3,vec3(h*.31,uTime*.09)).r,TX(uN3,vec3(h.yx*.29+.4,uTime*.08)).r)-.5)*uFire.z*.011*smoothstep(1.05,.15,vT.y);}
 if(uFire.w>.01){float w=uFire.w,age=1.-w;vec2 h=vec2(vT.x*asp.x*.9,vT.y*.23+uTime*.42);float a=TX(uN3,vec3(h,.3)).r,b=TX(uN3,vec3(h*vec2(2.7,2.)+a*.3,.7)).r,e=1.12-age*1.9+(a-.5)*.75;film=smoothstep(e+.05,e-.20,1.-vT.y+(b-.5)*.10)*smoothstep(0.,.25,w);film=1.-film;film*=smoothstep(0.,.18,w);
  float x1=TX(uN3,vec3((h+vec2(.012,0.))*vec2(2.7,2.)+a*.3,.7)).r,y1=TX(uN3,vec3((h+vec2(0.,.012))*vec2(2.7,2.)+a*.3,.7)).r;t+=vec2(b-x1,b-y1)*film*.14;}
 if(uDip.x>.01)t+=(vec2(TX(uN3,vec3(vT*asp*1.3-vec2(0,uTime*.5),.2)).r,TX(uN3,vec3(vT.yx*1.3,uTime*.4)).r)-.5)*.05*uDip.x*uDip.x;
 t=clamp(mix(t,vT,uPaneK),vec2(.001),vec2(.999));vec3 dr=vec3(0);if(uLens>.01){vec2 as=vec2(textureSize(uTex,0));dr=drops(vT*vec2(as.x/as.y,1.)*7.5,uLens*.42*(1.-uPaneK));t-=dr.xy*.018;}vec3 c=TX(uTex,t).rgb*(1.+dr.z*.12);if(uVLon>.5){vec2 s=1./vec2(textureSize(uVL,0));vec3 r=vec3(0);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++)r+=TX(uVL,t+vec2(i,j)*s*1.3).rgb;c+=r/9.;}
 // through the glass of the slate: soft, cool and a little darker
 float pn=0.;if(uPaneK>.01){vec3 gh=uPaneM*vec3(vT,1.);vec2 e=abs(gh.xy/gh.z)-uPane.xy+uPane.z;float gs=length(max(e,0.))+min(max(e.x,e.y),0.)-uPane.z;pn=smoothstep(1.,-1.,gs)*uPaneK;if(pn>.01){vec3 b=vec3(0);float w=0.;for(int i=0;i<14;i++){float a=float(i)*2.39996+ign(gl_FragCoord.xy)*1.2,r=sqrt((float(i)+.5)/14.)*.020*clamp(-gs/max(uPane.w,1.),.1,1.);vec2 u=t+vec2(cos(a),sin(a))*r/asp;b+=min(TX(uTex,u).rgb,vec3(6.));w+=1.;}b/=w;if(uBloomOn>.5)b=mix(b,TX(uBloom,t).rgb,.35*clamp(-gs/max(uPane.w*3.,1.),0.,1.));c=mix(c,b*vec3(.40,.66,.80),pn);}}
 if(uBloomOn>.5)c=mix(c,TX(uBloom,t).rgb,.085);c*=texelFetch(uExp,ivec2(0),0).r*uBright;c=tone(c*1.15);
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.16*uSat);c=pow(c,vec3(1.04,1.,.97));c=mix(c,c*c*(3.-2.*c),.22);
 float lum0=clamp(dot(c,vec3(.3,.59,.11))*1.6,0.,1.);vec2 q=vT-.5;c*=1.-dot(q,q)*.42;c+=film*vec3(.030,.045,.05);
 // the rush of bubbles as you go in
 if(uDip.x>.01){float k=uDip.x,f=0.;vec2 g=vT*asp;for(int i=0;i<3;i++){float s=3.2+float(i)*4.6;vec2 p=g*s-vec2(sin(uTime*1.7+float(i))*.3,uTime*(1.6+float(i)*.7));vec2 c0=floor(p);float h=h12(c0+float(i)*19.3);vec2 e=fract(p)-.5-(vec2(h,fract(h*17.))-.5)*.5;float R=.05+.27*pow(fract(h*7.3),2.2),r=length(e),cl=TX(uN3,vec3((c0/s)*.55-vec2(0,uTime*.2),float(i)*.31)).r;if(h<(cl-.42)*3.2*k)f+=(smoothstep(R,R*.86,r)-smoothstep(R*.86,R*.35,r)*.72+smoothstep(R*.3,.0,length(e-vec2(-R,R)*.38))*.8)*.42;}
  float fr=smoothstep(.62-.5*k,.95-.35*k,TX(uN3,vec3(g*vec2(.9,.7)-vec2(0,uTime*.45),uTime*.12)).r*.7+TX(uN3,vec3(g*2.6-vec2(0,uTime*.9),.4)).r*.4);c=mix(c,vec3(.66,.88,.92)*(.55+.45*lum0),clamp((f*.9+fr*.82)*min(1.,k*1.5),0.,.94));}
 // on fire: it licks in from the edges
 if(uFire.y>.01){vec2 g=vT*asp;float a=TX(uN3,vec3(g*vec2(.9,.5)-vec2(0,uTime*.62),uTime*.16)).r,b=TX(uN3,vec3(g*vec2(2.4,1.3)-vec2(0,uTime*1.15)+a*.3,.6)).r,e=max(abs(q.x)*1.85,max(-q.y*2.05,q.y*1.55)),k=smoothstep(.98,1.75,e+(a*.7+b*.5)*.95*uFire.y+.18*uFire.y-.12);c=mix(c,mix(mix(vec3(.45,.04,.0),vec3(1.,.36,.04),smoothstep(.1,.6,k)),vec3(1.,.83,.40),smoothstep(.65,1.,k)),k*.92*min(1.,uFire.y*1.6));c=mix(c,c*vec3(1.12,.80,.62),uFire.y*.55);}
 // inside it there is nothing to see but itself
 if(uFire.x>.002){vec2 g=q*asp*1.5+vec2(-uDip.y*1.1,-uDip.z*1.1);float z=uTime*.035,a=TX(uN3,vec3(g*.26+vec2(0,-uTime*.03),z)).r,b=TX(uN3,vec3(g*.55+a*.55+vec2(uTime*.02,-uTime*.05),z*1.6+.3)).r,d=TX(uN3,vec3(g*1.5+b*.4-vec2(0,uTime*.09),z*2.+.6)).r,k=(a-.5)*1.1+(b-.5)*1.+(d-.5)*.4+.5;vec3 m=mix(vec3(.30,.012,.0),vec3(.82,.10,.008),smoothstep(.22,.52,k));m=mix(m,vec3(1.,.38,.035),smoothstep(.50,.72,k));m=mix(m,vec3(1.,.72,.22),smoothstep(.74,.95,k)*.8);m*=1.12-1.35*dot(q,q)+.06*sin(uTime*2.1);m=mix(m,m*vec3(1.,.55,.4),smoothstep(.2,.7,length(q)));c=mix(c,m,clamp(uFire.x*1.02,0.,1.)*.985);}
 c=mix(c,vec3(.62,.03,.02),uHurt*(1.-uFire.x)*smoothstep(.25,.75,length(q)));c=clamp(c,0.,1.);o=vec4(c,dot(c,vec3(.3,.59,.11)));}`,$=e+`uniform sampler2D uTex; uniform float uSharp; void main(){vec2 s=1./vec2(textureSize(uTex,0));vec4 m=TX(uTex,vT);float n=TX(uTex,vT+vec2(0,s.y)).a,u=TX(uTex,vT-vec2(0,s.y)).a,e=TX(uTex,vT+vec2(s.x,0)).a,w=TX(uTex,vT-vec2(s.x,0)).a;float mx=max(m.a,max(max(n,u),max(e,w))),mn=min(m.a,min(min(n,u),min(e,w))),r=mx-mn;vec3 c=m.rgb;
 if(r>max(.035,mx*.13)){vec2 g=vec2(-(n-u),(e-w));float l=max(length(g),1e-4);g=g/l*s;vec3 a=.5*(TX(uTex,vT+g*.5).rgb+TX(uTex,vT-g*.5).rgb),b=a*.5+.25*(TX(uTex,vT+g*1.5).rgb+TX(uTex,vT-g*1.5).rgb);float lb=dot(b,vec3(.3,.59,.11));c=lb<mn||lb>mx?a:b;}
 else{vec3 bl=(TX(uTex,vT+vec2(s.x,s.y)).rgb+TX(uTex,vT-vec2(s.x,s.y)).rgb+TX(uTex,vT+vec2(-s.x,s.y)).rgb+TX(uTex,vT+vec2(s.x,-s.y)).rgb)*.25;c=clamp(c+(c-bl)*uSharp,0.,1.);}
 o=vec4(c+(ign(gl_FragCoord.xy)-.5)/255.,1.);}`,J="precision highp float; in vec3 position; uniform mat4 modelMatrix,viewMatrix,projectionMatrix; out vec3 vO; out float vZ; void main(){vO=position+.5;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}",ee=t+`in vec3 vO; out vec4 o; uniform sampler2D uDepth; uniform vec2 uRes; uniform float uCrack; uniform float uExpo;
void main(){float z=TX(uDepth,gl_FragCoord.xy/uRes).r;if(gl_FragCoord.z>z+.00002)discard;vec3 a=abs(vO-.5);float m=max(a.x,max(a.y,a.z)),s=a.x+a.y+a.z-m-min(a.x,min(a.y,a.z));float e=smoothstep(.478,.49,s);
 vec2 uv=a.y>=m-.0001?vO.xz:a.x>=m-.0001?vO.zy:vO.xy;float k=0.;if(uCrack>0.){vec2 q=uv*5.+vn(uv*9.)*.6,i=floor(q);float d1=9.,d2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=i+vec2(x,y),c=g+vec2(h12(g),h12(g+9.))-q;float d=dot(c,c);if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}k=smoothstep(.13,.02,sqrt(d2)-sqrt(d1))*smoothstep(uCrack*.95,uCrack*.95-.2,length(uv-.5));}
 if(e+k<.02)discard;o=vec4(mix(vec3(.9,.86,.7)*.3,vec3(.004),k),max(e*.75,k*.85));}`,te=t+`in vec3 position; in float iId; uniform mat4 viewMatrix,projectionMatrix; uniform sampler2D uHm; uniform vec2 uHo; uniform float uSnow; out float vA; out vec2 vQ; out float vI;
void main(){vec3 r=vec3(h11(iId),h11(iId+71.3),h11(iId+191.7));vI=fract(iId*.377);float fall=uAby>.5?.22:uDim>.5?-.45:uSnow>1.5?24.:mix(19.,2.6,uSnow);float gl=uDim>.5?uStm.w:uTime*fall;vec3 c=vec3(r.x*32.,r.y*26.-gl*(.85+r.z*.3),r.z*32.),ax=vec3(0,1,0);if(uDim>.5){vec2 sl=vec2(.42,-.3)*uStm.x;ax=normalize(vec3(sl.x,1.,sl.y));}if(uSnow>.5&&uSnow<1.5)c.xz+=vec2(sin(uTime+r.x*40.),cos(uTime*.8+r.z*40.))*.8;vec3 b=floor(uCam)-vec3(16,10,16);c=mod(c-b,vec3(32,26,32))+b;
 float gy=texelFetch(uHm,ivec2(mod(floor(c.xz)-uHo,32.)),0).r*255.;vec3 v=normalize(vec3(c.x-uCam.x,0,c.z-uCam.z)+.0001),s=vec3(-v.z,0,v.x);vec2 z=uAby>.5?vec2(.012+.014*r.x):uDim>.5?vec2(.022+.02*r.x):uSnow>1.5?vec2(.02+.05*r.x*r.x):uSnow>.5?vec2(.05,.05):vec2(.012,.55);if(uDim>.5&&uStm.x>.01){z=mix(z,vec2(.011+.012*r.x,.7+1.1*r.z),smoothstep(.0,.6,uStm.x));if(uStm.x>.15)s=normalize(cross(ax,normalize(c-uCam)));}vec3 p=c+s*position.x*z.x+ax*position.y*z.y;vA=c.y<gy+1.||uBN>0&&inB(c)?0.:1.;vQ=position.xy;gl_Position=vA<.5?vec4(9,9,9,1):projectionMatrix*viewMatrix*vec4(p,1.);}`,oe=t+"in float vA; in vec2 vQ; in float vI; out vec4 o; uniform sampler2D uDepth; uniform vec2 uRes; uniform float uSnow; void main(){if(gl_FragCoord.z>TX(uDepth,gl_FragCoord.xy/uRes).r)discard;if(uSnow>.5&&length(vQ)>1.)discard;if(uAby>.5){o=vec4(vec3(.16,.3,.32)*(vI>.93?4.:1.)*(1.7-.7*uAby),.5*(1.-dot(vQ,vQ)));return;}if(uDim>.5){o=vec4(mix(vec3(.35,.9,1.3),vec3(1.3,.5,1.2),step(.55,vI))*(1.2+sin(uTime*2.+vI*60.))*mix(1.6,1.1+uStm.y*2.,uStm.x),.85*(1.-dot(vQ,vQ)));return;}o=vec4((uAmbU+uAmbH)*.8+uLCol*.12,uSnow>1.5?.95:uSnow>.5?.85:.32);}",ae=t+`in vec3 position; in vec3 normal; in vec4 iA,iB,iC,iD,iE; uniform mat4 viewMatrix,projectionMatrix; out vec3 vP,vN,vQ,vO; flat out vec4 vC; flat out vec4 vE;
void main(){vec3 s=vec3(length(iA.xyz),length(iB.xyz),length(iC.xyz));mat3 m=mat3(iA.xyz,iB.xyz,iC.xyz);vO=position;vQ=position*s;vN=normalize(m*(normal/(s*s+1e-6)));vP=m*position+vec3(iA.w,iB.w,iC.w);vC=iD;vE=iE;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,ce=t+`in vec3 vP,vN,vQ,vO; flat in vec4 vC; flat in vec4 vE; out vec4 o; uniform sampler2D uDepth; uniform vec2 uRes; uniform sampler3D uN3;
void main(){if(gl_FragCoord.z>TX(uDepth,gl_FragCoord.xy/uRes).r)discard;vec3 e=uCam-vP;float d=length(e);vec3 v=e/d,n=normalize(vN);float nv=clamp(dot(n,v),0.,1.),rim=pow(1.-nv,2.4),df=pow(max(dot(n,normalize(v+vec3(0,-.75,0))),0.),1.5),ph=vE.x,em=vC.a,p=vE.w;
 vec3 q=vQ+vec3(ph*.73,ph*.31,ph*.17),c=vC.rgb,att=exp(-d*vec3(.0082,.0030,.0040));float a3=TX(uN3,q*1.1).r,a1=TX(uN3,q*.055).r,a2=TX(uN3,q*.19+a1*.2).r,pu=pow(max(0.,sin(uTime*1.7-ph*.09)),22.),run=pow(.5+.5*sin(uTime*5.-ph*.9),9.);
#ifdef SKIN
 float vein=pow(1.-abs(TX(uN3,q*.045+vec3(0,uTime*.004,0)).r*2.-1.),13.),fine=pow(1.-abs(a2*2.-1.),9.),nr=smoothstep(.7,4.5,d);
 if(p<2.5)c*=em*.2+rim*.2+vein*(.3+.5*run)+fine*.05+pu*.2;
 else if(p<3.5)c*=em*.34+rim*.12+.3*pow(.5+.5*sin(vO.x*9.+ph*.7),7.)*(.4+a1)+vein*.4+pu*.3;
 else c*=em*(.35+1.6*run);
 o=vec4(c*att*vE.y*nr,1.);
#else
 if(p>7.5){vec3 a=abs(vO),f=abs(fract(vQ*8.)-.5),w=fwidth(vQ)*8.+.02;float hi=max(a.x,max(a.y,a.z));vec3 l=smoothstep(.5-w-.05,vec3(.5),f)*step(a,vec3(hi-.02));float gr=max(l.x,max(l.y,l.z)),lo=min(a.x,min(a.y,a.z)),m=a.x+a.y+a.z-hi-lo,ed=smoothstep(.07,0.,.5-m),sc=pow(.5+.5*sin(vP.y*26.-uTime*7.),6.);o=vec4(c*(.42+gr*.75+ed*1.1+sc*.45+rim*.5+em),clamp(.26+gr*.4+ed*.5+sc*.18+rim*.3+em*.2,0.,1.)*vE.y);return;}
 if(p>6.5){vec3 a=abs(vO);float hi=max(a.x,max(a.y,a.z)),lo=min(a.x,min(a.y,a.z)),m=a.x+a.y+a.z-hi-lo,w=fwidth(m)*1.6+.0004,ed=smoothstep(w,0.,.5-m),sc=pow(.5+.5*sin(vP.y*5.-uTime*6.),12.);o=vec4(c*(ed*(1.1+em)+.14+sc*.8+rim*.35),clamp(ed*.85+.07+sc*.3+rim*.12,0.,1.)*vE.y*smoothstep(.5,2.,d));return;}
 if(p<.5)c*=.15+em;
 else if(p<1.5){float pit=smoothstep(.34,.5,a2),cr=smoothstep(.035,.0,abs(a1-.5));c*=(.04+em*.36)*(.2+.8*pit)*(.45+1.*a3)*(1.-.7*cr)*(.12+.88*df)+rim*.12;c+=vec3(.3,1.,.88)*(pu*(.3+.4*a2)+cr*.03);}
 else if(p<4.5)c*=em*(.7+2.2*run);
 else if(p<5.5){float f=pow(1.-abs(a2*2.-1.),6.);c*=.12+em*(.5+1.5*f)+rim*.4;}
 else{float cr=smoothstep(.03,.0,abs(a1-.5))+.5*smoothstep(.02,.0,abs(a2-.5));float bl=pow(1.-abs(TX(uN3,vP*.0+q*.03).r*2.-1.),12.),k=dot(vC.rgb,vec3(.33));c*=(.03+em*.3+.62*df)*(.55+.6*a2);c*=1.-.75*min(cr,1.);c=mix(c,vec3(.04,.2,.24)*(.2+df),bl*.6*k);c+=vec3(.1,.7,.66)*(rim*.16+cr*.04)*k;}
 o=vec4(c*att,clamp(vE.y,0.,1.)*smoothstep(.8,3.2,d));
#endif
}`,ie=t+a+n+`in vec3 vP,vN,vQ,vO; flat in vec4 vC; flat in vec4 vE; out vec4 o; uniform sampler2D uDepth; uniform vec2 uRes; uniform float uWetG; uniform sampler3D uN3;
vec2 cracksAt(vec3 q,float n){float a=0.,b=0.;for(int i=0;i<8;i++){if(float(i)>=n)break;float h=float(i)*2.399+.6;vec3 c=normalize(vec3(sin(h)*.62,.42-.23*float(i%4),.75+.1*cos(h)));vec3 d=q-c;float l=length(d);if(l>.62)continue;vec3 t=normalize(cross(c,vec3(0,1,0))),u=cross(t,c);float an=atan(dot(d,u),dot(d,t))+(TX(uN3,q*.9).r-.5)*.3+(h12(vec2(floor(l*11.),h+floor(atan(dot(d,u),dot(d,t))*2.)))-.5)*.16,m=9.+mod(h*7.,5.),f=abs(fract(an/6.2832*m)-.5)/m*6.2832*l,w=.0014+.0026*(1.-l/.62);float s=smoothstep(w,w*.35,f)*smoothstep(.62,.12+.3*h12(vec2(floor(an/6.2832*m),h)),l);float rg=smoothstep(.0045,.0012,abs(l-.09-.1*floor(l*7.)/7.-.03*TX(uN3,q*3.).r))*step(l,.34)*.7;a=max(a,max(s,rg));b=max(b,smoothstep(.055,.0,l));}return vec2(a,b);}
void main(){float z=TX(uDepth,gl_FragCoord.xy/uRes).r;if(gl_FragCoord.z>z)discard;vec3 e=uCam-vP;float d=length(e);vec3 v=e/d,n=normalize(vN);if(dot(n,v)<0.)n=-n;float nv=clamp(dot(n,v),0.,1.);
 if(vE.w>.5&&vE.w<1.5){float l=clamp(vO.z+.5,0.,1.);float a=pow(1.-l,2.2)*pow(nv,1.6)*vC.a*smoothstep(.0,.06,l)*smoothstep(.4,2.5,d)*(uAby>.5?.34:.12);o=vec4(vC.rgb*1.6,a);return;}
 if(vE.w>2.5){vec2 u=(abs(vN.y)>.75?vP.xz:abs(vN.x)>abs(vN.z)?vP.zy:vP.xy);float q=TX(uN3,vec3(u*.42,uTime*.05)).r,q2=TX(uN3,vec3(u*.6+4.7,.5-uTime*.07)).r,q3=TX(uN3,vec3(u*1.1+2.1,uTime*.09)).r,l=smoothstep(.04,.0,abs(q-q2))*.7+smoothstep(.03,.0,abs(q2-q3))*.4,f=pow(1.-nv,2.5),w=.5+.5*sin((u.x+u.y)*2.2+uTime*1.6+q*9.);o=vec4(mix(vec3(.03,.26,.34),vec3(.42,.95,1.),clamp(l*.75+f*.6+w*.1,0.,1.)),clamp(.34+.1*w+.45*l+.3*f,0.,.9)*vC.a);return;}
 if(vE.w>1.5){vec3 r=reflect(-v,n);float q=TX(uN3,vec3(vP.xz*.35,uTime*.09)).r;o=vec4(mix(vec3(.02,.13,.16),vec3(.35,.75,.78),pow(1.-nv,3.))*(.5+q),.8*vC.a);return;}
 vec2 uv=abs(vN.y)>.75?vP.xz:abs(vN.x)>abs(vN.z)?vP.zy:vP.xy;vec3 w=uWetG>.01?drops(vec2(atan(vO.x,vO.z)*2.,vO.y*3.2)*2.6*(vE.w>.2?1.:1.),uWetG):vec3(0);n=normalize(n+cross(n,vec3(0,1,0))*w.x*.55+vec3(0,1,0)*w.y*.55);nv=clamp(dot(n,v),0.,1.);
 vec3 r=reflect(-v,n);float fr=.045+.955*pow(1.-nv,4.);vec3 sky=uAby>.5?vec3(.02,.09,.11)*(.4+.6*max(r.y,0.)):skyLut(r)*(.35+.65*smoothstep(-.3,.3,r.y));vec3 c=sky*fr*1.15+uLCol*pow(max(dot(r,uL),0.),420.)*2.2*step(uAby,.5)+w.z*(sky*.22+.03);
 float a=clamp(fr*.8+.05+w.z*.18,0.,.92);if(vE.z>.5&&vE.w<.5){vec2 k=cracksAt(normalize(vO),vE.z);float q=max(k.x*.85,k.y*.8);c=mix(c,uAby>.5?vec3(.55,.8,.82):vec3(.95),q);a=max(a,q*.85);}o=vec4(c/max(a,.05),a*vC.a);o.a*=murk(vP);}`,y=`uniform vec3 uFO,uFX,uFY,uFZ; uniform vec4 uFp;
float gs(float x,float w){return exp(-x*x/(w*w));}
float lip(float u){return -.47+(.1+uFp.y*.12)*u*u;}
float wid(float y){return(y>.15?sqrt(max(0.,1.-pow((y-.15)/.87,2.6))):1.-.56*pow((.15-y)/1.15,1.25))*sqrt(max(0.,1.-pow(max(0.,-y),9.)));}
float sock(float u,float y){return smoothstep(0.,1.,1.45-length(vec2((u-.47+(y-.16)*.22)/.31,(y-.15)/(y>.15?.155:.27)))*1.3);}
float hole(float u,float y){return smoothstep(1.,.62,abs(y-lip(u))/(.021*(1.05-u*u*.5)))*smoothstep(.0,-.05,u-(.72+uFp.y*.2));}
float dome(float u,float y){return 2.3*sqrt(max(.02,1.-u*u*.9))*(1.-.3*y*y);}
float hz(float u,float y){return dome(u,y)+.42*gs(y-.36,.15)*(1.-u*.5)+.75*gs(u,.13)*gs(y-.06,.2)-.9*gs(u-.1,.055)*gs(y+.13,.045)+.7*gs(u-.66,.16)*gs(y+.09,.08)-1.25*gs(u-.62,.2)*gs(y+.36,.15)+.4*gs(u,.3)*gs(y+.86,.12)-2.7*sock(u,y)-1.5*hole(u,y)-.35*gs(u-.86,.16)*gs(y-.42,.16);}
`,ve=t+y+`in vec3 position; uniform mat4 viewMatrix,projectionMatrix; out vec2 vU; out vec3 vP; flat out float vS;
void main(){float u=position.x,y=position.y,s=position.z,z=hz(u,y),l=lip(u),d=smoothstep(l+.02,l-.02,y)*uFp.y*2.1*(1.-u*u*.75),rx=u*wid(y)*4.1-4.1,c=cos(uFp.x),q=sin(uFp.x);
 vec3 p=vec3(s*(4.1+rx*c+z*q+uFp.y*.1),y*6.4-d,z*c-rx*q);vU=vec2(u,y);vS=s;p*=uFp.w;vP=uFO+uFX*p.x+uFY*p.y+uFZ*p.z;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,se=t+y+`in vec2 vU; in vec3 vP; flat in float vS; out vec4 o; uniform sampler2D uDepth; uniform vec2 uRes; uniform sampler3D uN3;
float bump(vec2 p){vec3 q=vec3(p.x*4.1*vS+9.,p.y*6.4,.3);return TX(uN3,q*vec3(.06,.022,.1)).r*.9+TX(uN3,q*.17).r*.35+TX(uN3,q*.6).r*.08;}
void main(){if(gl_FragCoord.z>TX(uDepth,gl_FragCoord.xy/uRes).r)discard;float u=vU.x,y=vU.y,w=max(wid(y),.12),e=.008,z=hz(u,y);vec3 E=uCam-vP;float d=length(E);vec3 v=E/d;
 float b0=bump(vU),gx=((hz(u+e,y)-hz(abs(u-e),y))/(2.*e)+(bump(vec2(u+e,y))-b0)/e*.55)/(w*4.1),gy=((hz(u,y+e)-hz(u,y-e))/(2.*e)+(bump(vec2(u,y+e))-b0)/e*.55)/6.4,c0=cos(uFp.x),s0=sin(uFp.x);
 vec3 m=normalize(vec3(-gx,-gy,1.)),n=normalize(uFX*vS*(m.x*c0+m.z*s0)+uFY*m.y+uFZ*(m.z*c0-m.x*s0));bool inside=dot(uFZ*c0+uFX*vS*s0,v)<-.05;if(inside)n=-n;
 vec3 l=normalize(v*1.05-uFY*.7+uFX*.25);float df=max(dot(n,l),0.),nv=clamp(dot(n,v),0.,1.),rim=pow(1.-nv,3.),ao=exp(-max(dome(u,y)+.25-z,0.)*1.05),h=hole(u,y),k=sock(u,y);
 vec3 q=vec3(u*4.1*vS+30.,y*6.4,2.);float t=TX(uN3,q*.11).r,vn=pow(1.-abs(TX(uN3,q*.05+t*.05).r*2.-1.),16.)+.6*pow(1.-abs(TX(uN3,q*.12).r*2.-1.),18.);
 vec3 c=mix(vec3(.5,.62,.6),vec3(.72,.76,.68),t)*(.55+.75*t);c=mix(c,vec3(.06,.2,.27),min(vn,1.)*.75);c*=(.025+.95*df*df)*ao;c+=vec3(.55,.8,.8)*pow(max(dot(reflect(-l,n),v),0.),28.)*.3*ao;c+=vec3(.08,.6,.56)*rim*.4*ao+vec3(.05,.5,.48)*vn*.07*ao;
 c*=1.-.985*max(h,k*k);if(inside)c=vec3(.24,.012,.03)*(.1+df)*(.4+t);c+=vec3(.25,1.,.9)*smoothstep(.035,.0,u)*uFp.y*(.35+.4*sin(uTime*9.+y*14.));
 o=vec4(c*exp(-d*vec3(.0082,.0030,.0040)),clamp(uFp.z,0.,1.)*murk(vP));}`;export const S={SHAFTF:_,SIMF:U,GLASSF:ie,GHV:ae,GHF:ce,FACEV:ve,FACEF:se,PANOF:P,TERV:w,TERF:z,BOXV:T,BOXF:q,SHTV:F,SHTF:L,SHBV:C,FSV:D,SKYF:N,CLOUDF:R,SKYBG:A,LIGHTF:X,GIF:B,DNF:E,AOF:O,COPYF:M,WATV:V,WATF:I,VLF:G,DOWNF:j,UPF:Z,EXPF:Y,DOFF:K,MBF:W,FINF:Q,FXF:$,SELV:J,SELF:ee,RAINV:te,RAINF:oe};
