// All GLSL. A picture lies in the plane z = 0 of its own space: in front of it (z > 0) is whoever looks, behind it (z < 0) what it shows.
// Every world keeps its own axes: the bank in metres, the carriage in metres, the library as the space of its own book (one metre = 22 units).
// main.js brings them together with uVP; uCut takes away what lies on the wrong side of a page.
export const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;
`;
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb2(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+17.1;a*=.5;}return s;}
float fb3(vec3 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*n3(p);p=p*2.03+11.7;a*=.5;}return s;}
`;
// the reading lamp, and the paper it falls on. Shared by both sides, so the printed picture and the page around it are one sheet
const LAMP = `
const vec4 RECT=vec4(-1.65,0.,1.65,4.4);
uniform vec3 uCam,uLamp,uLampC,uAx;uniform vec4 uCut;                 // uLamp: the light on the page of this space
vec3 lampE(vec3 P,vec3 n,float wr){vec3 L=uLamp-P;float d2=dot(L,L);L/=sqrt(d2);return uLampC*smoothstep(.26,.78,dot(-L,uAx))*max(0.,(dot(n,L)+wr)/(1.+wr))*95./(d2+8.);}
vec3 paper(vec2 c){float fi=n2(c*vec2(9.,41.))*.5+n2(c*vec2(47.,11.)+9.)*.5,mo=n2(c*.45)*.6+n2(c*1.3)*.35;return vec3(.86,.80,.675)*(.94+.08*fi)*(.95+.09*mo);}
bool inRect(vec2 p){return p.x>RECT.x&&p.y>RECT.y&&p.x<RECT.z&&p.y<RECT.w;}
bool gone(vec3 P){return dot(vec4(P,1.),uCut)<0.;}
// how much of a light in direction L is left at P by someone standing at me. y is measured from the floor
float standing(vec3 P,vec3 L,vec2 me,float soft){vec2 a=me-P.xz;float s=dot(a,L.xz)/dot(L.xz,L.xz);if(s<.0||s>1.)return 1.;
  float y=P.y+L.y*s,r=length(a-L.xz*s),e=.012+soft*s*length(L);
  float bw=y<.82?.15:mix(.24,.07,smoothstep(1.26,1.50,y)),b=smoothstep(bw+e,bw-e,r)*smoothstep(1.52+e,1.52-e,y);
  vec3 h=vec3(me.x,1.63,me.y)-P;float hs=dot(h,L)/dot(L,L);return 1.-max(b,smoothstep(.125+e,.125-e,length((h-L*hs)*vec3(1.,.82,1.))));}
`;
// uM: seen from outside, how far the print has come alive, pitch of the engraved lines, distance of the picture's own viewpoint
const SHAPE = NOISE + LAMP + `
uniform sampler2D uSky;uniform vec3 uE,uV0,uMe;uniform vec2 uStar;uniform vec4 uM,uTr;uniform float uT,uPix,uFar;
float pathx(float z){return .55*sin(z*.33+.35)*smoothstep(-1.2,-4.,z)-.10*smoothstep(-1.2,-4.,z);}
float gh(vec2 p){float b=smoothstep(-2.,-14.,p.y+2.4*(n2(vec2(p.x*.18,3.))-.5)),f=smoothstep(1.,4.,abs(p.x-pathx(p.y)));return -1.45*b+.30*(fb2(p*.23)-.47)*f*(1.-.4*b)+.16*(n2(p*.9)-.5)*b;}
`;
const PRINT = `
// lines cut by a burin: their width carries the tone. Too fine to see, they are the tone
float hatchw(float t,float c,float w){float r=abs(fract(c)-.5)*2.;return mix(clamp((t-r)/max(w*2.,.04)+.5,0.,1.),t,smoothstep(.24,.55,w));}
float hatch(float t,float c){return hatchw(t,c,fwidth(c));}
float hatchn(float t,float c,vec3 P){float w=fwidth(c),z=max(0.,log2(length(P-uV0)/max(length(P-uE),.05))),i=floor(z),k=exp2(i);return mix(hatchw(t,c*k,w*k),hatchw(t,c*k*2.,w*k*2.),smoothstep(.35,.75,z-i));}
float toneOf(vec3 c){float l=dot(c,vec3(.26,.60,.14));return smoothstep(.05,.78,l/(l+.062));}
// everything in a picture ends here: w is white paper left by the burin, real is the thing itself
vec3 press(vec3 real,float w,float t,vec3 d){if(uM.y>=1.)return real;
  float k=clamp(uM.y*1.75-.75*(.55*n2(vec2(atan(d.x,-d.z)*5.,asin(d.y)*7.))+.45*n2(vec2(atan(d.x,-d.z)*23.,asin(d.y)*31.)))-.02,0.,1.);if(k>=1.)return real;
  vec2 q=d.z<-.05?uV0.xy+d.xy*(uM.w/-d.z):vec2(0.,2.);q=clamp(q,vec2(-2.4,-.6),vec2(2.4,5.));
  vec3 ink=mix(vec3(.034,.030,.028),paper(q/.22),clamp(mix(w,t*.9,smoothstep(0.,.75,k)),0.,1.))*lampE(vec3(q,0.),vec3(0.,0.,1.),0.);
  return mix(ink,real,smoothstep(.10,1.,k));}
`;
export const WORLD = SHAPE + PRINT + `
// lamplight that falls through the page on to the bank, with the reader's own shadow in it
vec3 through(vec3 P,vec3 n,float wr){if(P.z>-.001||uM.y<=0.)return vec3(0.);vec3 L=uLamp-P;vec2 h=P.xy-L.xy*(P.z/L.z);float e=.02-.035*P.z;
  vec2 a=smoothstep(-e,e,vec2(1.65-abs(h.x),4.4-h.y));float m=a.x*a.y*step(-.3,h.y);return m<=0.?vec3(0.):lampE(P,n,wr)*m*(uMe.z>0.?1.-uMe.z*(1.-standing(P,L,vec2(uMe.x,uCam.z),.05)):1.)*uM.y;}
// the train by the water: what its windows throw on the bank, and its lamp ahead
// Every sixth window is the gap between two coaches. The engine is ahead, at -x
bool pane(float x){return x>-21.1&&x<5.4&&mod(floor(x/1.56+.5)+2.,6.)>.5;}
vec3 coach(vec3 P,vec3 n,float wr){if(uTr.w<=0.)return vec3(0.);vec3 p=P-uTr.xyz,c=vec3(0.);float dz=abs(p.z);if(p.x>-23.&&p.x<7.5&&dz>1.1&&dz<16.){float b=floor(p.x/1.56+.5);
  for(int i=-1;i<2;i++){vec3 l=vec3((b+float(i))*1.56,2.13,0.)-p,q=p+l*(dz-1.06)/dz;if(!pane(q.x))continue;float e=.01+.05*(dz-1.);vec2 w=smoothstep(-e,e,vec2(.475-abs(q.x-1.56*floor(q.x/1.56+.5)),.38-abs(q.y-1.22)));float d2=dot(l,l);c+=w.x*w.y*max((dot(n,l)/sqrt(d2)+wr)/(1.+wr),0.)/(d2+.4);}
  vec3 l=vec3(5.88,2.03,0.)-p;float d2=dot(l,l);c+=.55*max((dot(n,l)/sqrt(d2)+wr)/(1.+wr),0.)/(d2+.4)*smoothstep(-.3,.3,p.x-5.55+.25*dz);}
  vec3 h=p-vec3(-28.9,1.98,0.);float d=length(h),f=-h.x/d;c=vec3(1.,.62,.27)*c*3.4;if(f>.5)c+=vec3(1.,.80,.52)*(pow(f,26.)*30.+pow(f,5.)*.8)/(d*d+9.)*max(.35+.65*dot(n,-h/d),0.);return c*uTr.w;}
`;
export const QUAD_VS = HEAD + `out vec2 v;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;v=p*.5+.5;gl_Position=vec4(p,1.,1.);}`;

// ---- the sky, baked once: longitude x latitude. rgb = light, a = star density
export const BAKE_FS = HEAD + NOISE + `
in vec2 v;out vec4 o;uniform vec3 uA,uB,uP;
void main(){
  float lo=(v.x-.5)*6.2831853,la=(v.y-.5)*3.14159265;vec3 d=vec3(cos(la)*sin(lo),sin(la),-cos(la)*cos(lo));
  float b=dot(d,uP),an=atan(dot(d,uB),dot(d,uA));vec3 q=d*2.3;
  vec3 w=vec3(fb3(q+1.),fb3(q+5.2),fb3(q+9.1))-.5,q2=q*2.1+w*2.6;
  float f=fb3(q2),g=fb3(q2*2.3+w*3.+4.),ri=1.-abs(2.*fb3(q2*1.9+31.)-1.),r2=1.-abs(2.*fb3(q2*4.3+g*1.7+57.)-1.);
  float core=exp(-pow(abs(an-.34)/.58,2.)),bb=b+w.x*.10;
  float band=exp(-pow(abs(bb)/(.120+.075*core),1.7)),wide=exp(-abs(bb)/.21);
  float line=bb+.010+w.y*.16+.03*sin(an*3.1);
  float D=exp(-pow(line/(.034+.030*core),2.))*smoothstep(.40,.60,f*.55+ri*.45)*2.6;
  D+=exp(-pow(line/.115,2.))*smoothstep(.74,.95,ri*.62+r2*.40)*1.5+exp(-pow(line/.15,2.))*smoothstep(.50,.72,g)*.75;
  vec3 tr=exp(-D*vec3(1.05,1.55,2.35));
  float cl=pow(smoothstep(.22,.80,g),1.4),den=(band*(.20+1.05*cl)+.16*wide*(.5+f))*(.34+1.30*core);
  vec3 c=mix(vec3(.50,.64,1.),vec3(1.08,.84,.62),clamp(core*band*1.05+.4*(f-.5),0.,1.))*den*.60*tr;
  c+=vec3(1.,.22,.34)*pow(smoothstep(.55,.82,fb3(q*3.9+60.)),2.)*band*tr*.42;
  c+=vec3(.16,.62,.74)*pow(smoothstep(.56,.84,fb3(q*3.1+90.)),2.)*wide*.12;
  float up=max(d.y,0.);den*=.35+.65*tr.y;
  c+=vec3(.0024,.0052,.0135)+vec3(.010,.042,.066)*exp(-up*10.)+vec3(.005,.014,.036)*exp(-up*2.4);
  o=vec4(c,clamp(den*1.15+wide*.02+.012,0.,1.));
}`;
export const SKY = `
vec4 galaxy(vec3 d){vec4 g=textureLod(uSky,vec2(atan(d.x,-d.z)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.14159265+.5),0.);float l=dot(g.rgb,vec3(.3,.6,.1));g.rgb*=.30+.42*smoothstep(.02,.55,l);return g;}
float grain(vec2 p,float K,float den,float sd,float dot0){vec2 g=p*K,i=floor(g);float h=h21(i+sd),on=step(1.-den,h);if(on<.5)return 0.;
  vec2 f=fract(g)-.5-(vec2(h21(i+sd+3.1),h21(i+sd+7.7))-.5)*.6;float m=h21(i+sd+11.3);
  if(dot0>0.)return smoothstep(1.,-1.,(length(f)/K-dot0*(.45+1.1*m*m))/uPix);
  float r=length(f)/(K*uPix*.5);return exp(-r*r*.62)*(.055+1.25*pow(m,7.))*(.85+.15*sin(uT*(1.+4.*h)+m*40.));}
vec3 stars(vec3 d,float a){vec2 p=d.xy/(1.+abs(d.z));float e=a*a;return vec3(.86,.93,1.1)*grain(p,uStar.x,min(.5,(1900.+24000.*e)/(uStar.x*uStar.x)),0.,0.)*1.3+vec3(1.,.92,.82)*grain(p+.37,uStar.y,min(.6,(3800.+60000.*e)/(uStar.y*uStar.y)),40.,0.)*.8;}
// the far shore: hills, the signs that shine among them, and the little train. li = what gives light
vec3 shore(vec3 d,vec3 c,out vec3 li){li=vec3(0.);
  float cs=abs(d.z)/max(length(d.xz),1e-4),iz=1./max(abs(d.z),.02),ua=d.x*iz,bs=d.z>0.?40.:0.,fd=smoothstep(.03,.30,cs),az=atan(d.x,-d.z);
  float hh=(.008+.026*n2(vec2(ua*5.+3.,1.+bs))*n2(vec2(ua*2.1,7.+bs))+fd*(.003*n2(vec2(ua*46.,2.+bs))+.0014*n2(vec2(ua*240.,5.+bs))))*mix(.4,1.,cs);
  c=mix(c,vec3(.0035,.0085,.0150)+c*.04,smoothstep(hh+uPix,hh-uPix,d.y));c+=vec3(.04,.12,.17)*exp(-abs(d.y-.002)*80.)*.5;
  if(d.y<.10&&cs>.2){float a=ua*5.5+.3,i=floor(a),h=h21(vec2(i,4.+bs));if(h>.30){float H=.015+.030*h21(vec2(i,9.+bs)),x=((fract(a)-.5)-(h21(vec2(i,2.))-.5)*.5)/5.5,y=d.y*iz-.004;
      float q=max(abs(x)*.88+y*.47-H*.47,-y),l=abs(q);vec3 t=h>.80?vec3(1.,.50,.16):h>.62?vec3(1.,.84,.42):vec3(.46,.80,1.10);
      li+=t*(1.5*smoothstep(.0011+uPix,.0004,l)+.16*exp(-l*230.)+.10*step(q,0.))*(.8+.2*sin(uT*(1.+h*2.)+h*40.));}}
  if(d.y<.07&&uFar>0.){float x=az-.02-uT*.0045,n=x/.044,i=floor(n);if(i>=0.&&i<6.){float f=fract(n),wi=fract(f*6.),y=d.y-.0072,on=step(.05,f)*step(f,.95)*smoothstep(.18,.26,wi)*smoothstep(.82,.74,wi);
      c=mix(c,vec3(.004,.006,.010),uFar*step(.03,f)*step(f,.97)*step(d.y,.0128)*step(.0014,d.y));li+=vec3(1.,.66,.26)*2.6*uFar*on*smoothstep(.0034,.0024,abs(y));}
    float e=max(max(-x,x-.264),0.);li+=vec3(1.,.55,.18)*.13*uFar*exp(-e*26.)*exp(-abs(d.y-.007)*95.);}
  return c;}
`;
export const SKY_FS = HEAD + WORLD + SKY + `
in vec2 v;out vec4 o;uniform vec3 uR,uU,uF;uniform vec2 uTan;
void main(){
  vec2 s=v*2.-1.;vec3 r=uF+uR*s.x*uTan.x+uU*s.y*uTan.y;if(uM.x>.5){if(r.z>=-1e-4)discard;r=uCam-r*(uCam.z/r.z)-uE;}
  vec3 d=normalize(r);vec4 G=galaxy(d);vec3 li,c=shore(d,G.rgb,li);float up=smoothstep(.018,.05,d.y);
  float az=atan(d.x,-d.z),la=asin(clamp(d.y,-1.,1.)),t=toneOf(c*1.15);
  float ln=(la+.030*(n2(vec2(az*3.3,la*4.1))-.5)+.008*(n2(vec2(az*13.,la*17.))-.5))/uM.z;t=clamp(t+(n2(vec2(az*70.,floor(ln)*3.7))-.5)*.20*t,0.,1.);
  float w=hatch(t,ln);if(uM.y<1.&&up>0.)w=max(w,grain(d.xy/(1.+abs(d.z)),150.,.045+G.a*G.a*.42,0.,.00085)*up);w=max(w,smoothstep(.16,.55,dot(li,vec3(.34,.5,.2))));
  vec3 real=c+li;if(uM.y>.55&&up>0.)real+=stars(d,G.a)*up*smoothstep(.55,1.,uM.y);
  o=vec4(press(real,w,max(t,smoothstep(0.,.8,li.g)),d),1.);
}`;

// ---- the river
export const WATER_VS = HEAD + `layout(location=0) in vec2 aP;uniform mat4 uVP;out vec3 P;void main(){P=vec3(aP.x,-.95,aP.y);gl_Position=uVP*vec4(P,1.);}`;
export const WATER_FS = HEAD + WORLD + SKY + `
in vec3 P;out vec4 o;uniform vec4 uSg;
void main(){
  if(gone(P))discard;vec3 V=P-uE;float t=length(V);V/=t;vec2 g=P.xz,s=g*.42,k=vec2(0.);float f=1./(1.+t*.022);
  for(int i=0;i<4;i++){float a=float(i)*1.9+.4;vec2 e=vec2(cos(a),sin(a));float ph=dot(s,e)+uT*(.34+.12*float(i))+2.3*n2(s*.6+float(i)*7.);k+=e*cos(ph)*.030;s*=1.72;}
  k+=(vec2(n2(g*2.3+uT*.32),n2(g*2.3+31.-uT*.28))-.5)*.05;
  vec3 n=normalize(vec3(k.x*f,1.,k.y*f*1.5)),r=reflect(V,n);r.y=abs(r.y)+.001;r=normalize(r);vec3 li,c=shore(r,galaxy(r).rgb,li);
  float fr=.045+.955*pow(1.-max(dot(-V,n),0.),4.6);if(uTr.w>0.&&P.z>uTr.z+1.1&&r.z<0.){vec3 q=P+r*(uTr.z+1.1-P.z)/r.z-uTr.xyz;if(q.x>-28.&&q.x<6.2&&q.y<2.3){vec2 w=pane(q.x)?smoothstep(-.03,.03,vec2(.475-abs(q.x-1.56*floor(q.x/1.56+.5)),.38-abs(q.y-1.22))):vec2(0.);c=mix(vec3(.004,.006,.009),vec3(1.,.62,.27)*1.6,w.x*w.y);li=vec3(0.);}}
  c=vec3(.0014,.0056,.0110)+(c+li*.8)*fr*1.15+coach(P,n,.2)*vec3(.03,.035,.04);
  float gl=pow(n2(g*1.6+k*22.+uT*.11)*n2(g*.7-uT*.07),4.);c+=(vec3(.10,.44,.62)*gl*.45+vec3(.26,.10,.52)*pow(n2(g*vec2(1.1,3.7)+uT*.2),6.)*.10)*f*smoothstep(4.,22.,t);
  vec3 d=normalize(P-uV0);float az=atan(d.x,-d.z),ln=(asin(d.y)+n.x*.006)/uM.z,T=clamp(toneOf(c*1.9)+(n2(vec2(az*46.,floor(ln)*7.1))-.55)*.62,0.,1.);
  o=vec4(press(c,hatchn(T,ln,P),T,d),1.);
}`;

// ---- the bank, and a path of clear pebbles
export const LAND_VS = HEAD + SHAPE + `layout(location=0) in vec2 aP;uniform mat4 uVP;out vec3 P;void main(){vec2 a=vec2(aP.x+4.*floor(uE.x/4.+.5),aP.y);P=vec3(a.x,gh(a),a.y);gl_Position=uVP*vec4(P,1.);}`;
export const LAND_FS = HEAD + WORLD + `
in vec3 P;out vec4 o;
void main(){
  if(gone(P))discard;vec2 g=P.xz;float e=.12,h0=gh(g),b=smoothstep(-.62,-.90,h0+.25*(fb2(g*1.3)-.5));vec3 n=normalize(vec3(h0-gh(g+vec2(e,0.)),e,h0-gh(g+vec2(0.,e))));
  float way=max(smoothstep(.95,.50,abs(g.x-pathx(g.y))+.45*(fb2(g*2.1)-.5))*smoothstep(1.,.2,g.y),b);
  vec2 u=g*8.5,ic=floor(u);float md=9.,id=0.;vec2 mo=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=ic+vec2(x,y),q=c+.5+(vec2(h21(c),h21(c+17.))-.5)*.7-u;float r=.30+.24*h21(c+5.),k=length(q*vec2(1.,1.15))/r;if(k<md){md=k;id=h21(c+31.);mo=q/r;}}
  float px=fwidth(u.x)+fwidth(u.y),far=smoothstep(1.2,.3,px),st=smoothstep(1.,.82-px*.4,md)*way*far;vec3 pn=normalize(vec3(-mo.x,1.05,-mo.y));
  vec3 G=vec3(.16,.23,.34),sd=normalize(vec3(-.15,.62,-.72));float gr=fb2(g*7.);
  vec3 c=vec3(.10,.16,.17)*(.35+.9*gr)*G*.30*(.4+.6*max(dot(n,sd),0.));
  vec3 peb=mix(vec3(.42,.52,.60),vec3(.66,.60,.50),id)*(.25+.95*pow(max(dot(pn,sd),0.),1.5));
  c=mix(c,mix(vec3(.24,.30,.34)*.55*(.7+.6*gr),peb,st)*G*.62,way);
  vec3 fire=fract(id*37.)>.90?(fract(id*91.)>.5?vec3(1.,.42,.12):vec3(.25,.62,1.)):vec3(0.);c+=fire*st*exp(-dot(mo,mo)*3.)*.55*(.65+.35*sin(uT*2.+id*90.));
  vec3 alb=mix(vec3(.10,.115,.07)*(.5+gr),mix(vec3(.19,.17,.14)*(.6+.7*gr),mix(vec3(.62,.60,.56),vec3(.70,.58,.42),id),st),way);
  c*=mix(.30,1.,smoothstep(-.96,-.80,P.y));{vec3 m=normalize(mix(n,pn,st*.7));c+=(through(P,m,.15)*1.5+coach(P,m,.15))*alb;}
  vec3 d=normalize(P-uV0);float az=atan(d.x,-d.z),T=way*mix(.16+.25*gr,.20+.75*pow(max(dot(pn,sd),0.),2.),st)+.10*gr*(1.-way),ln=(asin(d.y)*1.6+az*.32+gr*.004)/uM.z;
  float w=max(hatchn(T,ln,P),smoothstep(.55,.85,dot(pn,sd))*st*.9);
  o=vec4(press(c,w,T,d),1.);
}`;

// ---- silver grass, its leaves, and gentians
export const GRASS_VS = HEAD + SHAPE + `layout(location=0) in vec2 aQ;layout(location=1) in vec4 aI;uniform mat4 uVP;out vec2 q;out vec3 k;out vec3 P;
void main(){float s=aI.w,t=aQ.y,g=step(s,-.5),lf=step(1.,s);s=abs(s)-g-lf;vec2 r=aI.xy;r.x-=64.*floor((r.x-uE.x)/64.+.5);
  float gu=n2(vec2(r.x*.21+r.y*.17-uT*.55,r.y*.16+uT*.12)),b=.26+.85*gu*gu+.08*sin(uT*2.6+s*40.)*(.4+gu),h=aI.z;if(g>.5)b*=.25;if(lf>.5)b=(b*.8+.30+.5*s)*(fract(s*7.)>.30?1.:-.75);
  float dr=lf>.5?.42*abs(b):.20*b;P=vec3(r.x+b*h*t*t*.62*(.8+.4*s),gh(r)-.02+h*(t-dr*t*t),r.y+.24*h*t*t*(s-.5));
  float pl=(1.-lf)*step(.54005,t),wd=g>.5?.115:lf>.5?.0100*(.55+t)*pow(1.02-t,.6):mix(.003,.100,pl);
  vec3 v=normalize(uE-P),T=normalize(vec3(b*t*1.24,1.-2.*dr*t,0.)),S=normalize(cross(T,v));P+=S*aQ.x*wd*h;
  q=vec2(pl>0.&&S.x<0.?-aQ.x:aQ.x,t);if(g+lf<.5)P+=S*(S.x<0.?-.58:.58)*(wd-.003)*h;k=vec3(pl,g-lf,s);gl_Position=uVP*vec4(P,1.);}`;
export const GRASS_FS = HEAD + WORLD + `in vec2 q;in vec3 k;in vec3 P;out vec4 o;uniform sampler2D uPlume;
void main(){if(gone(P))discard;float r=abs(q.x),a=1.,w=0.,T=0.;vec3 c=mix(vec3(.006,.016,.022),vec3(.020,.042,.054),q.y),al=vec3(.13,.15,.07);
  if(k.y>.5){float u=(q.y-.70)/.30,x=q.x,px=fwidth(q.x),py=fwidth(u);a=smoothstep(.07+px,.07,r)*smoothstep(0.,.2,q.y)*.8;c=vec3(.030,.065,.050);
    if(u>-.02){float wi=.17+.50*smoothstep(0.,.62,u)+.26*smoothstep(.62,1.,u),n=x/wi,rim=.78+.20*pow(abs(cos(n*4.71)),1.4)*(1.-.25*min(n*n,1.)),m=smoothstep(1.,1.-px/wi*1.5-.04,abs(n))*smoothstep(rim,rim-py*1.5-.02,u)*smoothstep(-.02,.05,u);
      vec3 vi=mix(vec3(.16,.09,.60),vec3(.44,.34,1.10),pow(max(1.-abs(n),0.),.8));vi*=.62+.38*abs(cos(n*4.71));vi=mix(vec3(.95,.74,.20),vi,smoothstep(.02,.34,u+.08*abs(n)));vi+=vec3(.55,.60,.95)*smoothstep(rim-.16,rim,u)*.30;
      c=mix(c,vi*.40,m);al=mix(al,vec3(.42,.34,.80),m);w=m*max(smoothstep(.55,.75,abs(cos(n*4.71)))*.9,smoothstep(rim-.12,rim-.04,u));T=m*.5;a=max(a*step(u,.1),m);}}
  else if(k.y<-.5){float px=fwidth(q.x);a=smoothstep(1.,1.-px*1.5,r)*smoothstep(0.,.12,q.y);c=mix(vec3(.004,.013,.016),vec3(.026,.052,.064),q.y*q.y)*(q.x>0.?1.25:.70)*(.7+.6*k.z);c+=vec3(.030,.048,.056)*smoothstep(.16+px,.02,r)*q.y+vec3(.06,.10,.14)*smoothstep(.62,1.,q.x)*q.y*q.y;
    w=smoothstep(.10-px,.30+px,q.x)*(.25+.75*step(.45,k.z))*smoothstep(.05,.4,q.y);T=w*.45;}
  else if(k.x>.01){float u=clamp((q.y-.58)/.42,0.,1.);vec2 g=vec2((floor(fract(k.z*37.)*4.)+q.x*.5+.5)*.125,.985-.97*u);float cv=texture(uPlume,g).r*step(.58,q.y),l=texture(uPlume,g+vec2(.5,0.)).r;
    float st=smoothstep(.06+fwidth(q.x),.02,abs(q.x+.58))*(1.-smoothstep(.58,.64,q.y));a=max(cv,st*.8);
    vec3 si=mix(vec3(.014,.026,.046),vec3(.265,.335,.430),l*l*l)*(.40+.80*u)*(.65+.7*k.z)+vec3(.075,.105,.150)*(1.-cv)*u;c=mix(c,si,cv);al=mix(al,vec3(.80,.74,.62)*(.35+.9*l*l),cv);w=max(cv*smoothstep(.42,.66,l),st*.9);T=cv*l*l*.95;}
  else{a=smoothstep(1.,1.-fwidth(q.x)*1.5,r)*smoothstep(0.,.25,q.y);w=.8;T=.2;}
  if(k.y<.5){float dk=smoothstep(.02,.55,q.y);c*=mix(.30,1.,dk);w*=mix(.2,1.,dk);T*=dk;}if(a<.05)discard;
  c+=(through(P,vec3(0.,.45,.89),.55)*1.15+coach(P,vec3(0.,.45,-.89),.55)*.9)*al;o=vec4(press(c,w,T,normalize(P-uV0)),a);}`;

// ---- one tall sign standing in the shallows
export const SIGN_VS = HEAD + `layout(location=0) in vec2 aQ;layout(location=1) in vec3 aA;layout(location=2) in vec3 aB;uniform mat4 uVP;uniform vec3 uE,uAt;uniform float uMir;out vec2 q;out float len;out vec3 P;
void main(){vec3 A=aA+uAt,B=aB+uAt;if(uMir>.5){A.y=-1.9-A.y;B.y=-1.9-B.y;}vec3 T=B-A;len=length(T);T/=len;P=mix(A,B,aQ.y);vec3 S=normalize(cross(T,uE-P));float w=.42;P+=S*aQ.x*w+T*(aQ.y*2.-1.)*w;q=vec2(aQ.x*w,aQ.y*(len+2.*w)-w);gl_Position=uVP*vec4(P,1.);}`;
export const SIGN_FS = HEAD + WORLD + `in vec2 q;in float len;in vec3 P;out vec4 o;uniform float uMir;
void main(){if(gone(P))discard;float x=q.x;if(uMir>.5)x+=.10*(n2(vec2(P.x*1.2,P.y*5.+uT*1.1))-.5);float d=length(vec2(x,q.y-clamp(q.y,0.,len))),px=fwidth(q.x)+fwidth(q.y)*.5,a=smoothstep(.030+px,.016,d);
  float br=(.75+.25*sin(uT*1.7+P.y*.5))*(uMir>.5?.17:1.),g=(exp(-d*13.)-.005)*.16;vec3 t=vec3(.50,.82,1.12);vec3 real=t*(a*1.0+g)*br;
  vec3 ink=press(vec3(0.),1.,1.,normalize(P-uV0))*a*(uMir>.5?.45:1.);o=vec4(mix(ink,real,smoothstep(.1,.8,uM.y)),a*(uMir>.5?0.:1.));}`;

// ---- the sheet itself, seen from behind once one is inside: lit through by the lamp, and torn away into the dark
export const SHEET_VS = HEAD + `layout(location=0) in vec2 aP;uniform mat4 uVP;out vec3 P;void main(){P=vec3(aP,0.);gl_Position=uVP*vec4(P,1.);}`;
export const SHEET_FS = HEAD + WORLD + `in vec3 P;out vec4 o;uniform sampler2D uPage;
void main(){vec2 p=P.xy,cm=p/.22;if(inRect(p))discard;float d=abs(p.x-2.002)/.22,cv=texture(uPage,vec2((p.x+2.002)/8.008,(4.854-p.y)/5.654)).r;
  vec2 b=max(vec2(abs(p.x)-1.65,abs(p.y-2.2)-2.2),0.);float q=length(b),fr=smoothstep(.011+fwidth(q),.011,q),ed=min(min(4.854-p.y,p.x+2.002),6.006-p.x)/.22;
  if(gone(P))discard;vec3 c=paper(cm)*(lampE(P,vec3(0.,0.,1.),.1)+.05*uLampC)*vec3(1.,.80,.55)*.21*(.72+.56*fb2(cm*.9));c*=(1.-.62*cv)*(1.-.7*fr)*(1.-.85*exp(-d/.35))*(.78+.22*smoothstep(0.,.8,ed));
  o=vec4(c+uLampC*.05*exp(-q*30.),1.);}`;
export const WIN_FS = HEAD + `out vec4 o;void main(){o=vec4(0.);}`;

// ---- the library
const ROOM = NOISE + LAMP + `
uniform vec3 uE,uV0,uRL,uRC,uRA;uniform vec4 uM,uBk;uniform sampler2DShadow uSh;uniform mat4 uShM,uS;uniform mat3 uRm;uniform float uLit;
` + PRINT + `
vec3 lampR(vec3 P,vec3 n){vec3 L=uRL-P;float d2=dot(L,L);L/=sqrt(d2);return uRC*smoothstep(.26,.78,dot(-L,uRA))*max(0.,dot(n,L))*95./(d2+8.);}
float shade(vec3 P,vec3 n){vec4 q=uShM*vec4(P+n*.06,1.);if(q.w<=0.)return 0.;vec3 s=q.xyz/q.w*.5+.5;float a=0.;for(int i=0;i<9;i++)a+=texture(uSh,vec3(s.xy+(vec2(i%3,i/3)-1.)*.0011,s.z-.0006));return a/9.;}
// a pale light from behind the reader, through a page as tall as the room; somebody stands in it
float me=1.;                                                                         // what the one who stands there leaves of it
vec3 behind(vec3 P,vec3 n){if(uBk.w<=0.)return vec3(0.);vec3 r=(P-vec3(0.,2.2,0.))*uRm/22.,L=vec3(uBk.z,2.45,5.2)-r,m=n*uRm;float d2=dot(L,L);vec3 q=r+L*(3.2-r.z)/L.z;if(r.z>3.19)return vec3(0.);me=standing(r+vec3(0.,.87,0.),L,uBk.xy,.022);
  vec2 e=smoothstep(-.12,.12,vec2(1.65-abs(q.x),3.53-q.y));return vec3(.58,.74,1.)*uBk.w*mix(.25,1.,uM.y)*e.x*e.y*max(dot(m,L)/sqrt(d2)*.86+.14,0.)*me*15./(d2+4.);}
vec3 lit(vec3 P,vec3 n){if(uLit>.5)return lampE(P,n,.15)+uLampC*.004*(1.+.5*n.y);
  vec3 bk=behind(P,n),c=lampR(P,n);if(c.x>0.)c*=shade(P,n)*mix(.30,1.,me);c+=bk;
  vec3 L=vec3(2.,2.,1.5)-P;float d2=dot(L,L);c+=uRC*vec3(1.,.76,.52)*max(0.,dot(n,L/sqrt(d2))*.6+.4)*8./(sqrt(d2)+24.);      // what the open book gives back
  L=uRL-P;d2=dot(L,L);c+=vec3(1.,.62,.30)*max(0.,dot(n,L/sqrt(d2))*.7+.3)*3.4/(d2+40.);                             // what leaks from the shade
  return c+vec3(.0050,.0072,.0125)*(.6+.4*n.y);}
// the library as a print
vec3 engrave(vec3 c,vec3 P,vec3 n,float bend){if(uM.y>=1.)return c;vec3 S=(uS*vec4(P,1.)).xyz,d=normalize(S-uV0),m=n*uRm,a=abs(m);float az=atan(d.x,-d.z),el=asin(d.y),l=dot(c,vec3(.30,.56,.14)),T=min(pow(l/(l+.13),1.10)*1.65,.97);
  float ln=(bend>0.?el+.35*az-.005*m.y:a.y>.6?atan(d.y,max(-d.z,.05)):a.x>.6?atan(d.y,abs(d.x))*.62:el*.72+az*.66)/uM.z;return press(c,hatchn(T,ln,S),T,d);}
`;
export const VOID_FS = HEAD + ROOM + `in vec2 v;out vec4 o;uniform vec3 uR,uU,uF,uC;uniform vec2 uTan;
void main(){vec2 s=v*2.-1.;vec3 r=uF+uR*s.x*uTan.x+uU*s.y*uTan.y,c=vec3(.0022,.0024,.0034);if(uM.y<1.){if(uM.x>.5){if(r.z>=-1e-4)discard;r=uC-r*(uC.z/r.z)-uE;}c=press(c,0.,0.,normalize(r));}o=vec4(c,1.);}`;
export const BOX_VS = HEAD + `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in vec3 aH;layout(location=4) in vec4 aD;
uniform mat4 uVP;uniform mat3 uRm;out vec3 P,n,l;out vec3 hs;flat out vec4 dt;
void main(){l=aP*aH;hs=aH;dt=aD;vec3 p=l,m=aN;if(aC.w<90.){float c=cos(aC.w),s=sin(aC.w);p=vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x)+aC.xyz;m=vec3(c*m.x+s*m.z,m.y,c*m.z-s*m.x);p=uRm*p;m=uRm*m;}else p+=aC.xyz;
  P=p*22.+vec3(0.,2.2,0.);n=m;gl_Position=uVP*vec4(P,1.);}`;
export const BOX_FS = HEAD + ROOM + `in vec3 P,n,l;in vec3 hs;flat in vec4 dt;out vec4 o;uniform sampler2D uSpine;
void main(){if(gone(P))discard;vec3 a=dt.rgb,m=normalize(n);float k=floor(dt.a),s=fract(dt.a);
  if(k<.5){float gr=fb2(vec2(l.x*3.+s*9.,(l.y+l.z)*46.)+fb2(l.xz*5.)*1.5);a*=.62+.75*gr;}
  else if(k<1.5){vec2 u=l.xy/hs.xy;float bd=smoothstep(.03,.0,abs(abs(u.y)-.72+.2*s))+smoothstep(.02,.0,abs(u.y-.30-.3*s)),r=smoothstep(1.,.55,abs(u.x));a*=(.45+.65*r)*(.85+.3*n2(l.xy*vec2(900.,160.)+s*50.));a=mix(a,vec3(.42,.30,.12),clamp(bd,0.,1.)*step(.35,s)*r);}
  else if(k<2.5){vec2 w=vec2(l.x*2.1,l.z*26.);float gr=fb2(w*vec2(1.,2.)+fb2(l.xz*5.)*2.2),fi=n2(vec2(l.x*11.,l.z*290.));a=mix(vec3(.075,.038,.020),vec3(.215,.115,.058),gr)*(.80+.3*fi);}
  else if(k<3.5){float f=.55+.45*n2(vec2(l.x*30.,l.z*2600.));a*=f;}
  else{                                                                                            // rows too high to be reached: the same kinds of books, painted on a board
    float g=(l.x+.43)/.0307,wb=g+.22*sin(g*2.1+a.r*40.),i=floor(wb),f=wb-i-.5,W=.0307/(1.+.462*cos(g*2.1+a.r*40.)),h=h21(vec2(i,a.r*91.+a.g*17.)),e=h21(vec2(i+3.,a.b*57.)),H=.25*(.70+.28*h21(vec2(i,a.b*31.+s*9.))),y=l.y+hs.y,z=h21(vec2(i+11.,a.g*73.));
    vec2 dx=dFdx(l.xy),dy=dFdy(l.xy);float py=max(abs(dx.y)+abs(dy.y),1e-6),u=abs(f)*2.;bool pale=h>.80&&h<.88,hide=!pale&&z>.70;
    vec3 b=h<.22?vec3(.20,.045,.035):h<.38?vec3(.055,.090,.060):h<.52?vec3(.050,.062,.115):h<.66?vec3(.24,.155,.070):h<.80?vec3(.13,.070,.045):pale?vec3(.34,.29,.20):vec3(.075,.10,.105);b*=.7+.6*e;
    float tw=min(min(.725*W,.021),.074*H),th=tw*12.,y1=H-(H-th)*.42,G=0.,ink=0.;vec2 sc=vec2(1./(tw*64.),-1./th),tc=vec2(f*W/tw+.5,(y1-y)/th);
    if(hide){float yb=(y/H-.06)/.88*5.,nb=floor(yb+.5),fb=abs(fract(yb+.5)-.5)*.176*H,on=step(.5,nb)*step(nb,4.5);b*=.80+.45*smoothstep(.0036,.0008,fb)*on;b=mix(b,vec3(.10,.018,.014),step(3.,yb)*step(yb,4.)*.9);G=clamp((.0006-abs(fb-.0062))/py+.5,0.,1.)*min(1.,.0012/py);}
    else{if(tc.x>0.&&tc.x<1.&&tc.y>0.&&tc.y<1.)ink=1.-pow(1.-textureGrad(uSpine,vec2((floor(z*91.4)+clamp(tc.x,.02,.98))/64.,tc.y),dx*sc*.7,dy*sc*.7).r,1.7);if(!pale)G=clamp((.0008-min(abs(y-.055*H),abs(y-.945*H)))/py+.5,0.,1.)*min(1.,.0016/py);}
    b=pale?mix(b,vec3(.045,.036,.032),ink*.88):mix(b,vec3(.42,.30,.12),max(ink,G)*.8);
    a=b*mix(.22,1.,smoothstep(1.,.60,u))*clamp((H-y)/py+.5,0.,1.)*step(.03,h);}
  vec3 c=a*lit(P,m);if(k>1.5&&k<2.5){vec3 v=normalize(uCam-P),h=normalize(normalize(uRL-P)+v);c+=uRC*.028*pow(max(dot(m,h),0.),60.)*shade(P,m)*smoothstep(.26,.78,dot(normalize(P-uRL),uRA));}
  o=vec4(engrave(c,P,m,0.),1.);
}`;
export const BOOK_VS = HEAD + `layout(location=0) in vec3 aP;layout(location=1) in vec4 aC;layout(location=2) in vec4 aH;layout(location=3) in vec4 aD;layout(location=4) in vec2 aT;
uniform mat4 uVP;uniform mat3 uRm;out vec3 P,n,l,ln;flat out vec3 hs,bk;flat out vec4 dt;flat out vec2 tl;out float part;
void main(){float w=aH.x,h=aH.y,d=aH.z,q=fract(aD.a),b=min(w*(q<.22?.10:.62),.0095),t=min(.0024,w*.24);int k=int(aP.x+.5),e=int(aP.y+.5);float up=aP.z;vec2 c,m;
  // the outline seen from above: 0..6 round the back, 7 8 9 down one side, 10 11 12 the other
  if(k<7){float a=(float(k)/6.-.5)*3.14159;c=vec2(sin(a)*(w-.0004),d-b+b*cos(a));m=normalize(vec2(sin(a)/w,cos(a)/b+.02));}
  else{int j=(k-7)%3;float s=k<10?1.:-1.;c=j==0?vec2(s*(w-min(.0015,w*.18)),d-b-.0028):j==1?vec2(s*w,d-b-.0075):vec2(s*w,-d);m=vec2(s,j==0?-.45:j==1?.25:0.);m=normalize(m);}
  vec3 p=vec3(c.x,h*up,c.y),N=vec3(m.x,0.,m.y);part=0.;
  vec2 in2=vec2(sign(c.x)*max(abs(c.x)-t,0.),c.y>d-b-.001?c.y-t:c.y);if(k==9||k==12)in2.y=-d+.0035;
  if(e==1||e==2){N=vec3(0.,up,0.);part=1.;if(e==2)p.xz=in2;}                                  // the cut of the boards
  else if(e==3||e==4){p.xz=in2;if(e==4)p.y-=up*.0035;N=vec3(-m.x,0.,-m.y);part=2.;}               // down to the leaves
  else if(e==5){p=vec3(in2.x,h*up-up*.0035,in2.y);N=vec3(0.,up,0.);part=3.;}                     // head and tail of the leaves
  else if(e==6){p=vec3(in2.x,(h-.0035)*up,in2.y);N=vec3(0.,0.,-1.);part=4.;}                    // their front
  else if(e==7||e==8){p=vec3(e==7?c.x:in2.x,h*up,-d);N=vec3(0.,0.,-1.);part=1.;}                  // the front of the boards
  else if(e==9||e==10){p=vec3(in2.x,h*up,e==9?-d:-d+.0035);N=vec3(-sign(c.x),0.,0.);part=2.;}
  l=p;ln=N;hs=vec3(w,h,d);dt=aD;tl=aT;float r=aH.w,cr=cos(r),sr=sin(r);p.xy=vec2(cr*p.x-sr*p.y,sr*p.x+cr*p.y);N.xy=vec2(cr*N.x-sr*N.y,sr*N.x+cr*N.y);
  float cy=cos(aC.w),sy=sin(aC.w);p=vec3(cy*p.x+sy*p.z,p.y,cy*p.z-sy*p.x)+aC.xyz;N=vec3(cy*N.x+sy*N.z,N.y,cy*N.z-sy*N.x);
  bk=uRm*vec3(sy,0.,cy);P=uRm*p*22.+vec3(0.,2.2,0.);n=uRm*N;gl_Position=uVP*vec4(P,1.);}`;
export const BOOK_FS = HEAD + ROOM + `in vec3 P,n,l,ln;flat in vec3 hs,bk;flat in vec4 dt;flat in vec2 tl;in float part;out vec4 o;uniform sampler2D uSpine;
float line(float x,float w){float f=fwidth(x)*.7;return smoothstep(w+f,max(w-f,0.),abs(x))*min(1.,w/max(f,1e-6));}
void main(){if(gone(P))discard;vec3 m=normalize(n),q=normalize(ln),a=dt.rgb,v=normalize(uCam-P);float s=fract(dt.a),k=floor(dt.a),px=max(length(dFdx(l)),length(dFdy(l))),r1=h21(vec2(s*91.7,tl.x)),r2=h21(vec2(s*37.1,tl.x+7.)),gold=0.,ao=1.,gl=.0;vec2 u=l.xy/hs.xy;
  vec2 g=q.z>.5?vec2(l.x,l.y):abs(q.x)>.5?vec2(l.z,l.y):l.xz;                                        // on the cloth
  if(part<.5){float fn=smoothstep(.0009,.0003,px),fd=smoothstep(.0030,.0016,px);bool nr=fd>0.;            // what is too fine to be seen is left out
    if(k<.5||k>2.5){float wv=sin(g.x*7400.)*sin(g.y*7400.);a*=1.03+(nr?fd*(.16*n2(g*vec2(900.,240.)+s*50.)+.10*n2(g*vec2(240.,900.)+s*20.)-.13):0.)+.10*wv*fn;gl=.10;}      // cloth
    else if(k<1.5){float gr=nr?mix(.5,n2(g*620.+s*40.),fd):.5,c2=n2(g*95.+s*70.);a*=.62+.34*c2+.30*gr;m=normalize(m+uRm*vec3(0.)+(gr-.5)*.22*fn*vec3(1.,1.,0.));gl=.55;}       // leather
    else{a*=.98+(nr?fd*.10*(n2(g*vec2(300.,1200.)+s*9.)-.5):0.);gl=.05;}                                               // paper
    bool back=l.z>hs.z-min(hs.x*.62,.0095)-.0015;
    if(back){float y=l.y+hs.y,H=2.*hs.y,W=hs.x,ax=abs(u.x),in1=smoothstep(.93,.86,ax);
      ao=mix(.34,1.,smoothstep(1.02,.60,ax));
      // a title from the sheet of titles: as wide as the back allows, never taller than it
      float tw=min(min(1.45*W,.021),.074*H),th=tw*12.,y1=H-(H-th)*.42;vec2 tc=vec2(l.x/tw+.5,(y1-y)/th);float ink=0.;vec2 tv=vec2((floor(tl.x)+clamp(tc.x,.02,.98))/64.,tc.y),gx=dFdx(l.xy)*vec2(1./(tw*64.),-1./th),gy=dFdy(l.xy)*vec2(1./(tw*64.),-1./th);
      if(tc.x>0.&&tc.x<1.&&tc.y>0.&&tc.y<1.&&W>.0055)ink=1.-pow(1.-textureGrad(uSpine,tv,gx*.7,gy*.7).r,1.7);
      if(k<.5){gold=max(ink,max(line(y-.055*H,.0007),line(y-.945*H,.0007))*in1);if(r1>.5)gold=max(gold,max(line(y-.068*H,.0004),line(y-.932*H,.0004))*in1);if(r1<.25)gold=max(gold,(line(y-.055*H-.008,.0011)+line(y-.945*H+.008,.0011))*in1);}
      else if(k<1.5){float c5=5.,yb=(y/H-.06)/.88*c5,fb=abs(fract(yb+.5)-.5)/c5*.88*H,nb=floor(yb+.5),on=step(.5,nb)*step(nb,c5-.5),rb=smoothstep(.0036,.0008,fb)*on;                   // raised bands
        m=normalize(m+uRm*vec3(0.,(fract(yb+.5)-.5)*2.*smoothstep(.0045,.0022,fb)*smoothstep(.0,.0012,fb)*on*9.,0.));a*=1.+.35*rb-.35*smoothstep(.0068,.0036,fb)*(1.-rb)*on;
        float lb=step(3.,yb)*step(yb,4.)*in1;a=mix(a,(r2<.5?vec3(.105,.018,.014):vec3(.020,.030,.024))*(.8+.4*n2(g*300.)),lb*.92);
        float t2=.70*.88*H/c5,w2=min(t2/5.4,1.3*W);ink=0.;vec2 c3=vec2(l.x/w2+.5,(.06*H+.88*H*(4./c5)-.14*.88*H/c5-y)/(w2*6.4));if(c3.x>0.&&c3.x<1.&&c3.y>0.&&c3.y<1.)ink=1.-pow(1.-textureGrad(uSpine,vec2((floor(tl.x)+c3.x)/64.,c3.y*.56),dFdx(l.xy)*vec2(1./(w2*64.),-.56/(w2*6.4))*.7,dFdy(l.xy)*vec2(1./(w2*64.),-.56/(w2*6.4))*.7).r,1.7);
        gold=max(ink,line(fb-.0062,.0004)*in1);gold=max(gold,max(line(y-.030*H,.0006),line(y-.970*H,.0006))*in1);}
      else if(k<2.5){a=mix(a,vec3(.045,.036,.032),ink*.88);a=mix(a,r2<.5?vec3(.30,.05,.04):vec3(.05,.09,.13),smoothstep(.0008,.0,abs(y-.06*H)-.0035)*.8*step(.4,r1));}
      else{float lw=smoothstep(.0006,-.0006,abs(l.x)-min(.78*W,tw*.60))*smoothstep(.0006,-.0006,abs(y1-th*.5-y)-th*.53);a=mix(a,vec3(.46,.385,.265)*(.85+.2*n2(g*700.))*(.8+.35*r1),lw);a=mix(a,vec3(.05,.040,.035),ink*lw*.9);}
      a*=1.-.35*smoothstep(.10,.0,y/.02)-.0;float rb0=smoothstep(.004,.0,min(y,H-y));if(rb0>0.)a=mix(a,a*1.35+.012,rb0*(.4+.6*n2(vec2(l.x*700.,s*9.)))*.7);}          // rubbed at head and tail
    else{float hz=hs.z-l.z;a*=1.-.45*exp(-pow((hz-min(hs.x*.62,.0095)-.0030)/.0016,2.));float e=min(min(hs.y-abs(l.y),l.z+hs.z),1.);if(e<.003)a=mix(a,a*1.3+.01,smoothstep(.003,.0,e)*.6*n2(g*400.));if(k<2.5&&r1>.4)gold=line(min(min(hs.y-abs(l.y),l.z+hs.z),hz-.016)-.006,.0004)*.8;}
  }else if(part<1.5)a*=.85;
  else if(part<2.5){float hb=smoothstep(.006,.004,hs.z-min(hs.x*.62,.0095)-l.z);a=mix(a*.4,mix(vec3(.55,.48,.36),vec3(.30,.05,.04),step(.5,fract(l.x*420.))),hb*.8);ao=.6;}
  else{float c=part>3.5?l.x*1500.:l.x*1500.+.6*sin(l.z*40.+s*9.),f=smoothstep(1.2,.35,fwidth(c));a=vec3(.60,.52,.385)*(.86+.14*r2)*(.86+.22*n2(vec2(c,(part>3.5?l.y:l.z)*22.))*f+.10*n2(vec2(l.x*160.,s*31.)))*(part>3.5?1.:.86);
    ao=mix(.45,1.,smoothstep(0.,.004,hs.x-.0024-abs(l.x)));}
  vec3 e=lit(P,m)*ao,c=a*e*(1.-gold*.9);vec3 L=normalize(uRL-P),hv=normalize(L+v);float sh=smoothstep(.26,.78,dot(-L,uRA));if(sh>0.&&part<.5)sh*=shade(P,m);
  if(gold>.004)c+=gold*vec3(1.,.68,.30)*(.38*e+uRC*.8*pow(max(dot(m,hv),0.),18.)*sh+.020*pow(max(1.-abs(dot(m,v)),0.),2.))*(.62+.5*n2(l.xy*1300.)*1.);
  if(part<.5)c+=uRC*gl*.10*pow(max(dot(m,hv),0.),k>.5&&k<1.5?34.:9.)*sh*ao;
  o=vec4(engrave(c,P,part<.5&&l.z>hs.z-min(hs.x*.62,.0095)-.0015?bk:normalize(n),0.),1.);}`;                  // in print the lines run straight over a round back
export const MESH_VS = HEAD + `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aK;uniform mat4 uVP;uniform mat3 uRm;out vec3 P,n,l;out float k;
void main(){l=aP;P=uRm*aP*22.+vec3(0.,2.2,0.);n=uRm*aN;k=aK;gl_Position=uVP*vec4(P,1.);}`;
export const MESH_FS = HEAD + ROOM + `in vec3 P,n,l;in float k;out vec4 o;
void main(){if(gone(P))discard;vec3 m=normalize(n),v=normalize(uCam-P);if(dot(m,v)<0.)m=-m;vec3 c;float sp=pow(max(dot(m,normalize(normalize(vec3(6.,16.,14.)-P)+v)),0.),40.);
  if(k>2.5)c=vec3(1.,.80,.52)*5.;                                                       // the bulb
  else if(k>1.5){vec3 L=uRL-P;c=vec3(1.,.70,.38)*(.05+1.1*max(0.,dot(normalize(L),m))/(dot(L,L)+.6));}          // inside of the shade
  else if(k>.5)c=vec3(.020,.075,.052)*lit(P,m)+vec3(.02,.05,.036)*.5*pow(1.-max(dot(m,v),0.),2.)+vec3(.05,.06,.055)*sp;
  else c=vec3(.40,.25,.10)*lit(P,m)+vec3(.30,.20,.09)*(sp+.10*pow(1.-max(dot(m,v),0.),2.));
  o=vec4(engrave(c,P,m,1.),1.);}`;
// the one who reads
export const FIG_VS = HEAD + `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aK;uniform mat4 uVP;uniform mat3 uRm;centroid out vec3 P,n,l;centroid out float k,q;
void main(){l=aP;P=uRm*aP*22.+vec3(0.,2.2,0.);n=uRm*aN;k=aK.x;q=aK.y;gl_Position=uVP*vec4(P,1.);}`;
export const FIG_FS = HEAD + ROOM + `centroid in vec3 P,n,l;centroid in float k,q;out vec4 o;                   // k: what it is, q: how open to the light; of a strand n is the way it runs
void main(){if(gone(P))discard;vec3 m=normalize(n),v=normalize(uCam-P),T=m,c;
  if(k<.5)m=mix(m,uRm*normalize((l-vec3(.091,.485,1.003))/vec3(.0081,.0125,.0100)),k<-.5?1.:.6);m=normalize(m);
  vec3 e=lit(P,m),L=normalize(uRL-P);float f=pow(1.-max(dot(m,v),0.),3.);
  if(k<-.5){float r=-k-1.;vec3 K=lampR(P,L);if(K.x>0.)K*=shade(P,m);vec3 B=behind(P,normalize(m+vec3(0.,0.,.6))),S=normalize(uRm*(vec3(uBk.z,2.45,5.2)-l));vec3 t1=normalize(T+m*(.10+.16*(r-.5))),t2=normalize(T-m*(.12+.20*(r-.5)));
    vec2 a=vec2(dot(t1,normalize(L+v)),dot(t1,normalize(S+v))),b=vec2(dot(t2,normalize(L+v)),dot(t2,normalize(S+v)));a=pow(max(1.-a*a,0.),vec2(60.));b=pow(max(1.-b*b,0.),vec2(9.));vec3 W=vec3(2.,2.,1.5)-P;float w=length(W);W/=w;
    c=vec3(.034,.021,.014)*(.45+1.1*r)*e*q+q*(K*(vec3(.050,.042,.034)*a.x+vec3(.060,.030,.014)*b.x+vec3(.10,.045,.018)*f*.5)+B*(.050*a.y+vec3(.052,.038,.029)*b.y)+uRC*vec3(1.,.72,.46)*8./(w+24.)*f*smoothstep(-.35,.5,dot(m,W))*(.4+.6*max(0.,-dot(v,W)))*.30);}               // and what shines through at the edge
  else if(k<.5)c=vec3(.010,.0065,.0045)*e;
  else if(k<1.5)c=vec3(.52,.32,.22)*e*q*(.92+.16*n2(l.xy*160.));
  else if(k<2.5){float w=sin(l.y*640.+sin((l.x+l.z)*420.)*.9)*.5+.5,r=sin((l.x*1.+l.z*.6)*520.)*.5+.5;c=vec3(.150,.134,.112)*(.66+.34*w*r+.25*n2(l.xy*40.))*e*q+vec3(.10,.09,.08)*f*(e*.6+.01);}
  else if(k<3.3)c=vec3(.045,.040,.040)*(.8+.4*n2(l.yz*260.))*e;
  else{float nail=smoothstep(4.2,4.7,k),red=clamp((4.-k)*2.5,0.,1.),h=max(dot(m,normalize(L+v)),0.),d=dot(m,L);vec3 K=lampR(P,L)*shade(P,m);                                    // the hands
    c=mix(mix(vec3(.52,.32,.22),vec3(.54,.25,.17),red*.8),vec3(.62,.37,.29),nail)*(.95+.10*n2(l.xz*300.+l.y*190.))*e*mix(vec3(1.,.62,.48)*q,vec3(1.),q)*q+vec3(.16,.045,.020)*K*smoothstep(-.35,.1,d)*smoothstep(.45,.05,d)*q+K*((.022*pow(h,18.)+nail*(.04*pow(h,12.)+.10*pow(h,60.)))*q+vec3(.040,.015,.006)*smoothstep(.1,-.8,d));}                  // d < 0: what the desk gives back
  if(uM.y<1.)c+=(k<.5?.035:.20)*f*(1.-uM.y);                                   // in print the edge of the figure is left white
  if(uM.y<1.&&k<.5){vec3 z=(uS*vec4(P,1.)).xyz;float g=dot(c,vec3(.30,.56,.14)),t=min(pow(g/(g+.13),1.10)*1.45+.03,.97);c=press(c,hatchn(t,(atan(l.x-.100,l.z-1.024)*.018+(k<-.5?fract(-k)-.5:0.)*.0008)/uM.z,z),t,normalize(z-uV0));}      // and the lines run with the hair
  else c=engrave(c,P,m,1.);
  o=vec4(c,1.);}`;

// uPg: is the left page an open picture, how far a leaf has turned over it, is anything printed under the frame
const FOLD = `
float zp(float x){float d=(x-2.002)/.22;return -.22*(.85*exp(-abs(d)/.55)-(d>0.?.42*(1.-exp(-d/1.6))*exp(-d/9.):0.));}
`;
const SHEETS = `
uniform sampler2D uPage,uLeft;uniform vec2 uPg;
float ink(sampler2D t,vec2 uv,vec2 dx,vec2 dy){const vec2 Z=vec2(2621.,1850.);float tx=max(length(dx*Z),length(dy*Z)),cv=0.,k=clamp(.42*tx,.10,.5);vec2 a=dx*.55,b=dy*.55;
  if(tx<.8)cv=textureGrad(t,uv,dx,dy).r;else{cv=textureGrad(t,uv+.375*dx+.125*dy,a,b).r+textureGrad(t,uv-.125*dx+.375*dy,a,b).r+textureGrad(t,uv-.375*dx-.125*dy,a,b).r+textureGrad(t,uv+.125*dx-.375*dy,a,b).r;cv*=.25;}
  return mix(smoothstep(.5-k,.5+k,cv),1.-pow(1.-min(cv*1.04,1.),2.1),smoothstep(.7,1.5,tx));}
vec3 aged(vec2 p){vec2 cm=p/.22;float ed=min(min(p.y+.80,4.854-p.y),min(p.x+2.002,6.006-p.x))/.22;return paper(cm)*mix(vec3(.90,.82,.68),vec3(1.),smoothstep(0.,1.4,ed+.5*n2(cm*.8)));}
`;
export const PAGE_VS = HEAD + FOLD + `layout(location=0) in vec2 aP;uniform mat4 uVP;out vec3 P,n;
void main(){float e=.02;P=vec3(aP.x,aP.y,zp(aP.x));n=normalize(vec3((zp(aP.x-e)-zp(aP.x+e))/(2.*e),0.,1.));gl_Position=uVP*vec4(P,1.);}`;
export const PAGE_FS = HEAD + ROOM + SHEETS + `in vec3 P,n;out vec4 o;
void main(){if(gone(P))discard;vec3 m=normalize(n);float d=abs(P.x-2.002)/.22;vec3 a=aged(P.xy);
  vec2 uv=vec2((P.x+2.002)/8.008,(4.854-P.y)/5.654),dx=dFdx(uv),dy=dFdy(uv);float cl=ink(uLeft,uv,dx,dy),cr=ink(uPage,uv,dx,dy),cv=P.x<2.002?cl:cr,al=1.;
  if(uPg.x>.5){vec2 b=max(vec2(abs(P.x)-1.65,abs(P.y-2.2)-2.2),-1.);float q=max(b.x,b.y),px=max(fwidth(q),1e-5);cv=max(cv,smoothstep(.011+px,.011,q)*1.07);al=smoothstep(-px,0.,q);}
  a=mix(a,vec3(.034,.030,.028),min(cv*.93,1.));vec3 e=lit(P,m)*(1.-.78*exp(-d/.30)-.14*exp(-d/2.));
  if(uPg.y>0.&&uPg.y<1.){float th=3.14159*uPg.y,X=P.x-2.002;vec3 L=uRL-P;float t=-X/(L.x+L.z*cos(th)/sin(th)),r=L.z*t/sin(th);if(t>0.)e*=1.-.62*smoothstep(4.4,3.4,r);}
  o=vec4(engrave(a*e,P,m,0.)*al,al);}`;
// a leaf on its way over: the outer edge goes first. aP: from the spine outwards, from the foot upwards
export const LEAF_VS = HEAD + `layout(location=0) in vec2 aP;uniform mat4 uVP;uniform vec2 uPg;out vec3 P,n;out vec2 q;
float ang(float s){float lag=.55;return 3.14159*smoothstep(0.,1.,clamp(uPg.y*(1.+lag)-lag*(1.-s)-.10*aP.y*(1.-uPg.y),0.,1.));}
void main(){float x=0.,z=0.;const int N=32;float ds=aP.x/float(N);for(int i=0;i<N;i++){float a=ang((float(i)+.5)*ds);x-=cos(a)*ds;z+=sin(a)*ds;}
  float a=ang(aP.x),X=x*4.004,d=abs(X)/.22,ca=cos(a);z=z*4.004+.004+.012*exp(-d/2.)+(X>0.?.22*.42*(1.-exp(-d/1.6))*exp(-d/9.):0.)-.22*.85*exp(-d/.55)*abs(ca);
  float sl=.85*exp(-d/.55)/.55*abs(ca)*sign(X)+(X>0.?.42*(exp(-d/1.6)/1.6-(1.-exp(-d/1.6))/9.)*exp(-d/9.):0.);
  P=vec3(2.002+X,-.80+aP.y*5.654,z);n=vec3(sin(a)-sl*ca,0.,ca);q=aP;gl_Position=uVP*vec4(P,1.);}`;
export const LEAF_FS = HEAD + ROOM + SHEETS + `in vec3 P,n;in vec2 q;out vec4 o;
void main(){vec3 m=normalize(n),v=uCam-P;bool f=dot(m,v)>0.;vec2 p=vec2(2.002+(f?-1.:1.)*q.x*4.004,-.80+q.y*5.654),uv=vec2((p.x+2.002)/8.008,(4.854-p.y)/5.654);vec2 e0=vec2((f?-.5:.5),-1.),dx=dFdx(q)*e0,dy=dFdy(q)*e0;float cl=ink(uLeft,uv,dx,dy),cr=ink(uPage,uv,dx,dy),cv=f?cl:cr;if(!f)m=-m;
  vec3 a=mix(aged(p),vec3(.034,.030,.028),cv*.93),e=lit(P,m)+lampR(P,-m)*shade(P,-m)*vec3(1.,.80,.55)*.22;o=vec4(a*e*(1.-.78*exp(-q.x*18.2/.30)-.14*exp(-q.x*18.2/2.)),1.);}`;
export const DEPTH_FS = HEAD + `void main(){}`;

export const DOWN_FS = HEAD + `in vec2 v;out vec4 o;uniform sampler2D uX;uniform vec2 uPx;
void main(){vec3 c=texture(uX,v).rgb*4.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(uX,v+d*uPx).rgb;}o=vec4(min(c/8.,vec3(40.)),1.);}`;
export const UP_FS = HEAD + `in vec2 v;out vec4 o;uniform sampler2D uX;uniform vec2 uPx;uniform float uK;
void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;c+=texture(uX,v+d*uPx*.5).rgb*2.;}
  c+=texture(uX,v+vec2(uPx.x,0.)).rgb+texture(uX,v-vec2(uPx.x,0.)).rgb+texture(uX,v+vec2(0.,uPx.y)).rgb+texture(uX,v-vec2(0.,uPx.y)).rgb;o=vec4(c/12.*uK,1.);}`;
export const OUT_FS = HEAD + NOISE + `in vec2 v;out vec4 o;uniform sampler2D uX,uBl;uniform float uT,uExp,uBloom,uAsp,uLid;
void main(){vec3 c=texture(uX,v).rgb+texture(uBl,v).rgb*uBloom;vec2 q=v-.5;q.x*=mix(1.,uAsp,.45);c*=uExp*(1.-.50*smoothstep(.20,.95,length(q)*1.12));
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));float n=h21(gl_FragCoord.xy+fract(uT)*113.)+h21(gl_FragCoord.yx+fract(uT*1.7)*71.)-1.;float x=(v.x-.5)*2.,y=abs(v.y-.5+.10*(1.-uLid)*(1.-x*x))*2.,h=uLid*1.5*(1.-.34*x*x*(1.-uLid)),l=uLid>=1.?1.:smoothstep(h,h-.10-.42*uLid,y)*smoothstep(0.,.10,uLid);o=vec4(c*l+n*.009,1.);}`;
