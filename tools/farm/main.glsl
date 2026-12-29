vec3 loc(vec3 p){ return uTurn==1?vec3(p.y,-p.x,p.z):uTurn==2?vec3(-p.x,-p.y,p.z):uTurn==3?vec3(-p.y,p.x,p.z):p; }
float map(vec3 p){ D=1e3; M=0; model(loc(p)); return D; }
vec3 nrm(vec3 p){ vec3 n=vec3(0); for(int i=min(0,uTurn);i<4;i++){ vec3 e=.5773*(2.*vec3(((i+3)>>1)&1,(i>>1)&1,i&1)-1.); n+=e*map(p+e*.006); } return normalize(n); }
float shadow(vec3 p,vec3 l){ float r=1.,t=.06; for(int i=0;i<40;i++){ float h=map(p+l*t); r=min(r,9.*h/t); t+=clamp(h*.85,.04,.5); if(r<.01||t>11.)break; } r=clamp(r,0.,1.); return r*r*(3.-2.*r); }
float ao(vec3 p,vec3 n){ float o=0.,s=1.; for(int i=0;i<5;i++){ float h=.03+.15*float(i); o+=(h-map(p+n*h))*s; s*=.72; } return clamp(1.-1.05*o,0.,1.); }
vec4 shade(vec2 s){
  vec3 R=vec3(.70711,-.70711,0),U=vec3(-.40825,-.40825,.8165),rd=-vec3(.57735),P=(R*s.x+U*s.y)/1.22474,ro=P+vec3(9.); if(uFlat==2){ rd=vec3(-1,0,0); ro=vec3(9.,-s.x,s.y+4.); } float t=0.,T=uFlat==2?18.:(ro.z+.4)/.57735; bool hit=false;
  for(int i=0;i<150;i++){ float d=map(ro+rd*t); if(d<.0022){hit=true;break;} t+=d*.82; if(t>T)break; }
  vec3 L=normalize(vec3(-.74,.13,1.12));
  vec3 g=ro+rd*(ro.z/.57735); if(uFlat==1&&!hit) return vec4(0);
  if(uFlat==2&&!hit) return vec4(0);
  if(!hit||(ro+rd*t).z<-.02){ float a=(1.-shadow(g+vec3(0,0,.01),L))*.42; float c=clamp(1.-map(g)/.45,0.,1.); a=max(a,c*c*.3); return vec4(vec3(.012,.035,.004),a); }
  vec3 p=ro+rd*t; map(p); int m=M; vec3 n=nrm(p); vec4 k=mat(m,loc(p),loc(n)); vec3 c=k.rgb;
  float sh=shadow(p+n*.02,L),o=ao(p,n),dl=clamp(dot(n,L)*.82+.18,0.,1.); vec3 H=normalize(L-rd);
  vec3 q=c*(vec3(1.55,1.38,1.08)*dl*mix(.12,1.,sh)+vec3(.62,.58,.5)*clamp(dot(n,vec3(.1,.92,.38)),0.,1.)*mix(.55,1.,o)+vec3(.40,.47,.62)*(.6+.4*n.z)*o+vec3(.24,.30,.10)*clamp(.5-.5*n.z,0.,1.)*o);
  q+=c*pow(1.-max(dot(n,-rd),0.),3.)*.35*o; q+=vec3(1.,.96,.85)*pow(max(dot(n,H),0.),mix(14.,70.,k.a))*k.a*.7*sh;
  if(m==40)q=c*1.3;
  q=q*(1.+q*.16)/(1.+q*.42); q=mix(vec3(dot(q,vec3(.3,.59,.11))),q,1.16);
  return vec4(max(q,0.),1.);
}
void main(){ vec4 a=vec4(0); for(int y=0;y<3;y++)for(int x=0;x<3;x++){ vec2 f=gl_FragCoord.xy+(vec2(x,y)-1.)/3.; vec4 c=shade((f+uOrg)/uK); a+=vec4(c.rgb*c.a,c.a); } a/=9.; O=vec4(pow(a.rgb/max(a.a,1e-4),vec3(1./2.2)),a.a); }
