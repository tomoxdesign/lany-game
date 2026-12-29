#version 300 es
precision highp float; precision highp int;
out vec4 O; uniform vec2 uOrg; uniform float uK; uniform int uTurn; uniform float uF; uniform float uEat; uniform int uFlat; float V=0.;
float D; int M;
void add(float d,int m){ if(d<D){D=d;M=m;} }
float smin(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
float hash(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
mat2 rot(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float rb(vec3 p,vec3 c,vec3 h,float r){ vec3 q=abs(p-c)-h+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float sp(vec3 p,vec3 c,float r){ return length(p-c)-r; }
float el(vec3 p,vec3 c,vec3 r){ p-=c; float a=length(p/r),b=length(p/(r*r)); return a*(a-1.)/max(b,1e-4); }
float cp(vec3 p,vec3 a,vec3 b,float r,float R){ vec3 q=p-a,e=b-a; float h=clamp(dot(q,e)/dot(e,e),0.,1.); return length(q-e*h)-mix(r,R,h); }
float cp(vec3 p,vec3 a,vec3 b,float r){ return cp(p,a,b,r,r); }
float cy(vec3 p,vec3 c,float r,float h,float e){ p-=c; p.z-=h*.5; vec2 d=vec2(length(p.xy)-r+e,abs(p.z)-h*.5+e); return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
float tc(vec3 p,vec3 c,float r,float R,float h,float e){ p-=c; float k=clamp(p.z/h,0.,1.); p.z-=h*.5; vec2 d=vec2((length(p.xy)-mix(r,R,k)+e)*.88,abs(p.z)-h*.5+e); return min(max(d.x,d.y),0.)+length(max(d,0.))-e; }
float tor(vec3 p,vec3 c,float R,float r){ p-=c; return length(vec2(length(p.xy)-R,p.z))-r; }
/* střecha: pás mezi body a, b v rovině |y|, z */
float rf(vec3 p,float hl,vec2 a,vec2 b,float t){ vec2 q=vec2(abs(p.y),p.z)-a,e=b-a; float h=clamp(dot(q,e)/dot(e,e),0.,1.); float d=length(q-e*h)-t; vec2 w=vec2(d,abs(p.x)-hl); return min(max(w.x,w.y),0.)+length(max(w,0.))-.03; }
float gf(vec3 p,float hl,vec2 a,vec2 b,float z0){ vec2 e=normalize(b-a),n=vec2(e.y,-e.x); if(n.y<0.)n=-n; return max(max(dot(vec2(abs(p.y),p.z)-a,n),z0-p.z),abs(p.x)-hl); }
vec3 ring(vec3 p,float n){ float a=atan(p.y,p.x),s=6.28318/n,k=floor(a/s+.5); p.xy=mat2(cos(k*s),-sin(k*s),sin(k*s),cos(k*s))*p.xy; return p; }
/* okno na stěně kolmé k y (|y|=c.y) nebo k x */
void winY(vec3 p,vec3 c,float w,float h){ p.y=abs(p.y); vec3 q=p-c; add(rb(q,vec3(0),vec3(w,.09,h),.05),3); add(rb(q,vec3(0,.05,0),vec3(w-.13,.07,h-.13),.02),10); add(rb(q,vec3(0,.09,0),vec3(.035,.06,h-.1),.02),3); add(rb(q,vec3(0,.09,.05),vec3(w-.1,.06,.035),.02),3); add(rb(q,vec3(0,.1,-h-.03),vec3(w+.1,.14,.07),.04),3); }
void winX(vec3 p,vec3 c,float w,float h){ winY(vec3(p.y-c.y,p.x,p.z),vec3(0,c.x,c.z),w,h); }
void box8(vec3 q,int m){ add(rb(q,vec3(0,0,.0),vec3(.62,.2,.16),.06),8); for(int i=0;i<4;i++){ vec3 c=vec3(-.45+float(i)*.3,.03,.24); add(sp(q,c,.17),11); add(sp(q,c+vec3(0,.09,.12),.1),i%2==0?m:22); } }
vec3 h3(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
void leaves(vec3 p,float d,float f,float a,int m){ if(d>.4){ add(d-a,m); return; } vec3 q=p*f,i=floor(q-.5); float b=9.,id=0.; for(int k=0;k<8;k++){ vec3 c=i+vec3(k&1,(k>>1)&1,(k>>2)&1),h=h3(c); float e=length((q-c-.5-.55*(h-.5))*vec3(1.,1.,1.25)); if(e<b){b=e;id=h.x;} } float e=(d-a*(1.-smoothstep(.05,.78,b)))*.62; if(e<D){D=e;M=m;V=id;} }
vec3 wob(vec3 p,float s){ return p+.16*sin(p.yzx*1.9+s)+.07*sin(p.zxy*3.7+s*2.); }
void lush(vec3 p0,float R,float H,float z,float s,int m){ vec3 p=wob(p0,s),q=p-vec3(0,0,z); float d=el(q,vec3(0),vec3(R*.74,R*.74,H*.78)); vec3 v=ring(q,5.); d=min(d,sp(v,vec3(R*.62,0,-H*.36),R*.45)); vec3 w=q; w.xy=rot(.63)*w.xy; v=ring(w,5.); d=min(d,sp(v,vec3(R*.6,0,H*.12),R*.44)); w.xy=rot(.4)*w.xy; v=ring(w,4.); d=min(d,sp(v,vec3(R*.36,0,H*.55),R*.4)); d=min(d,sp(q,vec3(0,0,H*.82),R*.36)); leaves(p0,d,3.4,.17,m); }
void stem(vec3 p,float h,float r,int m){ vec3 q=p; q.x-=.07*sin(p.z*1.6); float d=cp(q,vec3(0),vec3(0,0,h),r,r*.62); vec3 v=ring(p,5.); d=smin(d,cp(v,vec3(r*.5,0,.25),vec3(r*2.1,0,-.03),r*.5,.04),.16); d=smin(d,cp(q,vec3(0,0,h*.62),vec3(.55,.35,h*1.05),r*.42,.06),.1); d=smin(d,cp(q,vec3(0,0,h*.7),vec3(-.5,.3,h*1.1),r*.4,.06),.1); add((d-.02*sin(atan(p.y,p.x)*9.+p.z*2.))*.8,m); }
float leafy(vec3 p,float d){ return d-.075*(sin(p.x*6.+1.)*sin(p.y*6.3)*sin(p.z*6.6+2.)+.5*sin(p.x*13.)*sin(p.y*12.+1.)*sin(p.z*12.5)); }
void crown(vec3 p,float s,int m){ float d=sp(p,vec3(0,0,2.75)*s,1.05*s); d=smin(d,sp(p,vec3(.75,.1,2.3)*s,.78*s),.25); d=smin(d,sp(p,vec3(-.6,.55,2.25)*s,.8*s),.25); d=smin(d,sp(p,vec3(-.3,-.7,2.35)*s,.78*s),.25); d=smin(d,sp(p,vec3(.35,.75,2.2)*s,.65*s),.25); d=smin(d,sp(p,vec3(-.1,.1,3.45)*s,.68*s),.3); add(leafy(p,d)*.8,m); }
void trunk(vec3 p,float s){ float d=cp(p,vec3(0),vec3(.05,0,1.7)*s,.27*s,.17*s); vec3 q=ring(p,5.); d=smin(d,cp(q,vec3(.15,0,.12),vec3(.45,0,-.02),.12*s,.05),.18); d=smin(d,cp(p,vec3(0,0,1.2)*s,vec3(.5,.3,1.9)*s,.1*s),.1); add(d*.9,8); }
void eye(vec3 q,float r){ add(sp(q,vec3(0),r),20); add(sp(q,vec3(.35,.45,.55)*r,r*.62),40+5); }
void hen(vec3 p,int m){ float d=el(p,vec3(0,0,.55),vec3(.5,.38,.38)); d=smin(d,cp(p,vec3(.3,0,.7),vec3(.42,0,1.08),.22,.19),.2); d=smin(d,cp(p,vec3(-.35,0,.7),vec3(-.65,0,1.02),.2,.09),.2); add(d,m); add(el(p,vec3(-.05,sign(p.y)*.34,.58),vec3(.3,.1,.2)),m==32?46:32); add(cp(p,vec3(.6,0,1.08),vec3(.76,0,1.03),.075,.02),21); for(int i=0;i<3;i++) add(sp(p,vec3(.3+float(i)*.11,0,1.31-abs(float(i)-1.)*.04),.085),23); add(sp(p,vec3(.6,0,.93),.07),23); add(sp(vec3(p.x,abs(p.y),p.z),vec3(.54,.13,1.13),.045),20); add(cp(vec3(p.x,abs(p.y),p.z),vec3(0,.13,.25),vec3(.02,.14,0),.04),21); }
void duck(vec3 p){ float d=el(p,vec3(0,0,.18),vec3(.52,.36,.28)); d=smin(d,cp(p,vec3(-.4,0,.3),vec3(-.62,0,.5),.14,.05),.15); d=smin(d,sp(p,vec3(.36,0,.66),.25),.12); add(d,45); add(el(p,vec3(-.05,sign(p.y)*.3,.26),vec3(.3,.1,.16)),1); add(el(p,vec3(.63,0,.6),vec3(.17,.12,.055)),21); add(sp(vec3(p.x,abs(p.y),p.z),vec3(.5,.17,.72),.045),20); }
/* zvířata hledí ve směru x */
void legs(vec3 p,float x,float X,float y,float h,float r,int m,int hoof){ for(int i=0;i<4;i++){ float a=i<2?x:X,b=(i&1)==1?y:-y,t=uF+((i==0||i==3)?0.:3.14159),dx=uF<0.?0.:.27*sin(t),up=uF<0.?0.:.16*max(cos(t),0.); add(cp(p,vec3(a,b,h),vec3(a+dx,b,.16+up),r*1.05,r),m); add(cy(p,vec3(a+dx,b,up),r*1.12,.2,.05),hoof); } }
vec3 nod(vec3 p,vec2 c,float a){ vec2 q=p.xz-c; q=rot(-a*uEat)*q; return vec3(q.x+c.x,p.y,q.y+c.y); }
void wheel(vec3 p,vec3 c,float R,float w,int hub){ p.y=abs(p.y); vec3 q=p-c; float r=length(q.xz),a=atan(q.z,q.x)+max(uF,0.); vec2 d=vec2(r-R+.12,abs(q.y)-w+.1); float e=min(max(d.x,d.y),0.)+length(max(d,0.))-.1; e-=.04*smoothstep(-.1,.5,sin(a*15.+(q.y>0.?1.6:0.)))*smoothstep(R*.75,R*.95,r); add(e*.75,19); add(max(r-R*.56,abs(q.y)-w-.02)-.02,hub); add(max(r-R*.18,abs(q.y)-w-.07)-.02,29); float s=6.28318/5.,k=floor(a/s+.5),b=k*s-max(uF,0.); add(length(vec3(q.x-cos(b)*R*.36,(abs(q.y)-w-.03),q.z-sin(b)*R*.36))-R*.085,19); }
void tractor(vec3 p,int m,int hub){
 wheel(p,vec3(-.85,1.05,1.),1.,.3,hub); wheel(p,vec3(1.3,.9,.6),.6,.2,hub);
 vec3 s=vec3(p.x,abs(p.y),p.z);
 add(rb(p,vec3(1.05,0,1.5),vec3(.95,.5,.5),.2),m); add(rb(p,vec3(1.98,0,1.45),vec3(.08,.38,.4),.06),19); { vec3 q=s; q.z=mod(p.z,.16)-.08; if(abs(p.z-1.45)<.36) add(rb(q,vec3(2.05,0,0),vec3(.03,.34,.03),.01),29); } add(sp(s,vec3(1.98,.36,1.82),.13),40); add(rb(s,vec3(1.05,.5,1.55),vec3(.7,.03,.1),.02),3);
 add(rb(p,vec3(.3,0,.95),vec3(1.7,.42,.3),.08),19); add(rb(p,vec3(-.65,0,1.45),vec3(.85,.7,.5),.12),m);
 { vec3 q=s-vec3(-.85,1.05,1.); float r=length(q.xz); add(max(max(abs(r-1.16)-.06,abs(q.y)-.36),-q.z+.25)-.03,m); }
 add(rb(p,vec3(-.65,0,2.45),vec3(.74,.62,.62),.08),10); add(rb(p,vec3(-.65,0,3.13),vec3(.95,.82,.12),.1),m); { vec3 q=vec3(abs(p.x+.65),s.y,p.z); add(cp(q,vec3(.74,.62,1.8),vec3(.72,.6,3.1),.07),19); }
 add(cp(p,vec3(1.1,.28,1.9),vec3(1.1,.28,2.75),.07),19); add(cp(p,vec3(1.1,.28,2.2),vec3(1.1,.28,2.5),.11),29); add(sp(p,vec3(-.65,0,3.32),.12),21); add(rb(p,vec3(-1.95,0,.85),vec3(.35,.12,.08),.04),19); add(sp(s,vec3(-1.5,.55,1.7),.09),23);
}
