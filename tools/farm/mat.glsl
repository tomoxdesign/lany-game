vec3 hx(int h){ return pow(vec3((h>>16)&255,(h>>8)&255,h&255)/255.,vec3(2.2)); }
float planks(float u,float w){ float f=abs(fract(u/w)-.5); return smoothstep(.5,.42,f); }
vec3 tiles(vec3 p,vec3 n,vec3 c){ float side=abs(n.y)>abs(n.x)?p.x:p.y; if(abs(n.x)>.8)side=p.y; float v=p.z/.42,r=floor(v),u=side/.5+.5*mod(r,2.),f=fract(v),g=abs(fract(u)-.5); float h=hash(vec3(floor(u),r,3.)); float edge=smoothstep(.0,.22,f-.22*pow(g*2.,2.)); return c*(.8+.35*h)*mix(.55,1.,edge)*mix(.75,1.,smoothstep(.5,.42,g)); }
vec3 wood(vec3 p,vec3 c){ return c*(.82+.3*noise(p*vec3(3.,3.,14.)+4.)); }
vec4 mat(int m,vec3 p,vec3 n){ // barva a lesk
  vec3 w=abs(n); float up=w.x>w.y?p.y:p.x;
  if(m==1) return vec4(hx(0xfff3dc)*(.92+.12*noise(p*3.)),.05);
  if(m==2){ float k=planks(up,.42); return vec4(hx(0xd93a26)*(.85+.25*hash(vec3(floor(up/.42),1.,2.)))*mix(.5,1.,k),.12); }
  if(m==3) return vec4(hx(0xfffaf0),.2);
  if(m==4) return vec4(tiles(p,n,hx(0xff9a2e)),.18);
  if(m==5) return vec4(tiles(p,n,hx(0xe8442c)),.18);
  if(m==6) return vec4(tiles(p,n,hx(0x7f97ad)),.18);
  if(m==7) return vec4(wood(p,hx(0x7a4a26)),.08);
  if(m==8) return vec4(wood(p,hx(0xb87a42)),.1);
  if(m==9){ vec3 q=p*vec3(1.6,1.6,2.4); float r=floor(q.z); float u=(up*1.5+.5*mod(r,2.)); float g=min(smoothstep(.0,.12,.5-abs(fract(u)-.5)),smoothstep(0.,.16,.5-abs(fract(q.z)-.5))); return vec4(mix(hx(0x8d8a80),hx(0xc9c6ba)*(.8+.35*hash(vec3(floor(u),r,1.))),g),.08); }
  if(m==10) return vec4(mix(hx(0x4aa9e0),hx(0xc6f0ff),smoothstep(-.2,.3,sin((p.x+p.y+p.z)*3.5))),.9);
  if(m==11) return vec4(mix(hx(0x4c9a1c),hx(0x9ad63a),clamp(noise(p*4.5)*.8+n.z*.35,0.,1.)),.12);
  if(m==12) return vec4(mix(hx(0x3b7f1c),hx(0x74b52c),clamp(noise(p*5.)*.8+n.z*.3,0.,1.)),.1);
  if(m==13) return vec4(hx(0x8ecb3a),.05);
  if(m==14) return vec4(mix(hx(0x6d3f20),hx(0xa4683a),clamp(noise(p*7.)*.9+n.z*.25,0.,1.)),.03);
  if(m==15) return vec4(mix(hx(0xe59a10),hx(0xffd84a),clamp(.4+n.z*.4+.5*noise(p*12.),0.,1.)),.15);
  if(m==16){ float s=smoothstep(.56,.6,noise(p*vec3(1.35,1.5,1.5)+vec3(7.3,1.7,.4))); return vec4(mix(hx(0xffffff),hx(0x3d3230),s),.18); }
  if(m==17) return vec4(hx(0xffa9a8)*(.95+.1*noise(p*3.)),.25);
  if(m==18) return vec4(hx(0xfffaf0)*(.86+.16*noise(p*6.)),.03);
  if(m==19) return vec4(hx(0x4b3c3a),.2);
  if(m==20) return vec4(hx(0x1d1512),1.);
  if(m==21) return vec4(hx(0xff9417),.3);
  if(m==22) return vec4(hx(0xffd02e),.2);
  if(m==23) return vec4(hx(0xf0342a),.5);
  if(m==24) return vec4(hx(0xc97a3a)*(.92+.14*noise(p*3.)),.25);
  if(m==25) return vec4(hx(0x5a331d)*(.8+.4*noise(p*vec3(9.,9.,2.))),.2);
  if(m==26){ float r=length(p.xy); float k=smoothstep(.55,.62,noise(vec3(p.xy*2.2,1.))); return vec4(mix(hx(0x2f9fe0),hx(0x8fe0fa),k*.6+.15),.7); }
  if(m==27) return vec4(hx(0xf0d59a)*(.88+.2*noise(p*6.)),.03);
  if(m==28) return vec4(mix(hx(0x7d4fd0),hx(0xb58cf5),noise(p*12.)),.1);
  if(m==29) return vec4(hx(0xc3ccd4),.5);
  if(m==30) return vec4(mix(hx(0xf47a12),hx(0xffa338),clamp(n.z*.5+.4,0.,1.)),.4);
  if(m==31) return vec4(mix(hx(0xd99a1e),hx(0xffe07a),noise(p*vec3(5.,16.,16.))),.04);
  if(m==32) return vec4(mix(hx(0xb8622c),hx(0xe08a48),noise(p*8.)),.12);
  if(m==33) return vec4(mix(hx(0xc98f2a),hx(0xffd76a),noise(vec3(p.x*9.,p.y*9.,p.z*2.)))*mix(.7,1.,smoothstep(0.,.2,fract(p.z/.55))),.04);
  if(m==34) return vec4(hx(0xff6fae),.25);
  if(m==35) return vec4(mix(hx(0x1f6b45),hx(0x55b06a),clamp(noise(p*6.)*.8+n.z*.35,0.,1.)),.08);
  if(m==36){ float k=planks(up,.38); return vec4(hx(0x4fb0ea)*mix(.6,1.,k),.15); }
  if(m==37) return vec4(hx(0xf3e3bd),.3);
  if(m==38){ float g=smoothstep(.35,.7,noise(p*2.2))*smoothstep(2.,.9,p.z); return vec4(mix(mix(hx(0x9fdcec),hx(0xe4fbff),smoothstep(-.2,.3,sin((p.x+p.y+p.z)*2.))),hx(0x64b84a),g*.75),.9); }
  if(m==39) return vec4(mod(floor(p.x/.72+.5),2.)<.5?hx(0xf2402f):hx(0xfffaf0),.1);
  if(m==40) return vec4(hx(0xffe27a)*1.6,.3);
  if(m==41) return vec4(hx(0xeebc52)*(.8+.3*noise(p*vec3(14.,14.,5.))),.05);
  if(m==42) return vec4(mix(hx(0xd6d63a),hx(0xf7ec5a),noise(p*3.)),.4);
  if(m==43) return vec4(hx(0x7a46c4),.5);
  if(m==44) return vec4(mix(hx(0x6fbf34),hx(0xd3f29a),clamp(noise(p*7.)*.7+n.z*.3,0.,1.)),.15);
  if(m==45) return vec4(hx(0xffffff),.35);
  if(m==46) return vec4(hx(0xfff1d8),.12);
  if(m==47) return vec4(hx(0x3f7fe0)*(.9+.15*noise(p*7.)),.08);
  if(m==48){ float c=.75+.35*hash(floor(vec3(p.x/.75,p.y/.75,0.))+3.); return vec4(hx(0xc9ccd0)*c,.08); }
  if(m==49) return vec4(hx(0x54a838),.12);
  float k=clamp(V*.62+n.z*.28+.12*noise(p*2.),0.,1.);
  if(m==50) return vec4(mix(hx(0x3f8f1a),hx(0xa6dc3c),k),.1);
  if(m==51) return vec4(mix(hx(0x2c7520),hx(0x72bb35),k),.1);
  if(m==52) return vec4(mix(hx(0x5a9c1e),hx(0xc6e04a),k),.1);
  if(m==53) return vec4(mix(hx(0x4a2342),hx(0x9a4a78),k),.12);
  if(m==54) return vec4(mix(hx(0x67a82a),hx(0xd2ea62),k),.1);
  if(m==55) return vec4(mix(hx(0x226b45),hx(0x5cbf74),k),.06);
  if(m==56) return vec4(mix(hx(0x2f6b34),hx(0x7fb74c),k),.06);
  if(m==57) return vec4(mix(hx(0xf07aa8),hx(0xffd3e4),k),.08);
  if(m==58) return vec4(mix(hx(0x5e3a20),hx(0xa8744a),noise(vec3(atan(p.y,p.x)*4.,p.z*1.6,1.))),.05);
  if(m==59) return vec4(mix(hx(0xf4f1e8),hx(0x3c3835),smoothstep(.62,.7,noise(vec3(atan(p.y,p.x)*1.3,p.z*5.,2.)))),.1);
  if(m==60) return vec4(hx(0x9a6438)*(.8+.4*noise(p*5.)),.02);
  if(m==61) return vec4(mix(hx(0xa9a59c),hx(0xe0dcd0),hash(floor(p*vec3(7.,7.,1.))+2.)),.05);
  if(m==62) return vec4(hx(0xc9543a)*(.78+.4*V),.06);
  if(m==63) return vec4(mix(hx(0x8f9298),hx(0xc4c2bb),V),.12);
  if(m==64) return vec4(wood(p.yxz,hx(0xb98046))*(.8+.35*V),.08);
  if(m==65) return vec4(mix(hx(0xe9d9b8),hx(0xfff6e2),V),.15);
  if(m==66) return vec4(hx(0xe5301f),.75);
  if(m==67) return vec4(hx(0xffc21a),.7);
  if(m==68) return vec4(hx(0x2fb6b4),.75);
  if(m==69) return vec4(hx(0x3f9e34),.7);
  return vec4(1,0,1,0);
}
