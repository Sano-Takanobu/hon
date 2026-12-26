// The train: outside in one mesh, inside from car.js. Car axes, metres: x along the train (it travels towards -x), y up from the floor.
// The last coach ends in an open platform at x > X1; two more coaches and the engine run ahead of it.
import { BAY, GLASS, WIN, LAMP, X0, X1, ceil } from './car.js';
import { HEAD, WORLD, SKY } from './shaders.js';
export const PITCH = 6 * BAY, DECK = X1 + .42, FRONT = X0 - 2 * PITCH - 7.2;
const PAINT = 0, IRON = 1, BRASS = 2, ROOF = 3, WOOD = 4, INSIDE = 5, GLOW = 6;

export function train() {
  const o = [], nrm = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };
  const quad = (a, b, c, d, na, nb, nc, nd, k) => { for (const [p, n] of [[a, na], [b, nb], [c, nc], [a, na], [c, nc], [d, nd]]) o.push(...p, ...n, k); };
  const box = (x0, x1, y0, y1, z0, z1, k) => { const lo = [x0, y0, z0], hi = [x1, y1, z1]; for (let a = 0; a < 3; a++) for (const s of [0, 1]) { const u = (a + 1) % 3, v = (a + 2) % 3, n = [0, 0, 0], at = (i, j) => { const p = [0, 0, 0]; p[a] = s ? hi[a] : lo[a]; p[u] = i ? hi[u] : lo[u]; p[v] = j ? hi[v] : lo[v]; return p; }; n[a] = s ? 1 : -1; quad(at(0, 0), at(1, 0), at(1, 1), at(0, 1), n, n, n, n, k); } };
  const both = (x0, x1, y0, y1, z0, z1, k) => { box(x0, x1, y0, y1, z0, z1, k); box(x0, x1, y0, y1, -z1, -z0, k); };
  // a turned piece along axis ax: prof = [radius, height]
  const turn = (c, ax, prof, k, seg = 20) => { const u = (ax + 1) % 3, v = (ax + 2) % 3, at = (r, h, a) => { const p = [...c]; p[ax] += h; p[u] += r * Math.cos(a); p[v] += r * Math.sin(a); return p; };
    for (let i = 0; i + 1 < prof.length; i++) { const [r0, h0] = prof[i], [r1, h1] = prof[i + 1], nm = a => { const n = [0, 0, 0]; n[ax] = r0 - r1; n[u] = (h1 - h0) * Math.cos(a); n[v] = (h1 - h0) * Math.sin(a); return nrm(n); }; for (let j = 0; j < seg; j++) { const a = j / seg * 2 * Math.PI, b = (j + 1) / seg * 2 * Math.PI; quad(at(r0, h0, a), at(r0, h0, b), at(r1, h1, b), at(r1, h1, a), nm(a), nm(b), nm(b), nm(a), k); } } };
  const rod = (c, ax, len, r, k, seg = 8) => turn(c, ax, [[r, 0], [r, len]], k, seg), wheel = (x, y, r) => { for (const z of [-.55, .55]) { turn([x, y, z - .05], 2, [[0, 0], [r, 0], [r, .10], [0, .10]], IRON, 22); turn([x, y, z + (z > 0 ? .05 : -.075)], 2, [[.07, 0], [.07, .025], [0, .025]], BRASS, 12); } };
  const roof = (x0, x1) => { const N = 14, zs = Array.from({ length: N + 1 }, (_, i) => (i / N * 2 - 1) * 1.20), y = z => ceil(z) + .085, n = z => nrm([0, 1, .4 * z]); for (let i = 0; i < N; i++) { const a = zs[i], b = zs[i + 1]; quad([x0, y(a), a], [x1, y(a), a], [x1, y(b), b], [x0, y(b), b], n(a), n(a), n(b), n(b), ROOF); const d = n(a).map(v => -v), e = n(b).map(v => -v); quad([x0, y(a) - .06, a], [x1, y(a) - .06, a], [x1, y(b) - .06, b], [x0, y(b) - .06, b], d, d, e, e, WOOD); for (const [x, s] of [[x0, -1], [x1, 1]]) quad([x, y(a) - .06, a], [x, y(a), a], [x, y(b), b], [x, y(b) - .06, b], [s, 0, 0], [s, 0, 0], [s, 0, 0], [s, 0, 0], IRON); }
    for (const s of [-1, 1]) box(x0, x1, y(1.2) - .06, y(1.2), Math.min(s * 1.2, s * 1.21), Math.max(s * 1.2, s * 1.21), IRON); };
  for (let i = 0; i < 3; i++) { const o0 = -PITCH * i, a = X0 + o0, b = X1 + o0;
    both(a - .099, b + .099, -.10, .79, 1.095, 1.12, PAINT); both(a - .099, b + .099, 1.655, 2.17, 1.095, 1.12, PAINT); both(a - .099, b + .099, .775, .80, 1.12, 1.132, BRASS); both(a - .099, b + .099, 1.655, 1.672, 1.12, 1.130, BRASS); both(a - .099, b + .099, .10, .112, 1.12, 1.126, BRASS);
    for (let k = -1; k <= 4; k++) { const x = k * BAY + o0 - BAY / 2; both(k < 0 ? a - .099 : x - BAY / 2 + .475 + .03, k > 3 ? b + .099 : x + BAY / 2 - .475 - .03, .79, 1.655, 1.095, 1.12, PAINT); }
    if (i) for (let k = -1; k <= 3; k++) for (const s of [-1, 1]) { const x = k * BAY + o0, n = [0, 0, s]; quad([x - .52, .79, s * 1.06], [x + .52, .79, s * 1.06], [x + .52, 1.66, s * 1.06], [x - .52, 1.66, s * 1.06], n, n, n, n, INSIDE); }
    roof(a - .74, b + .74);
    for (const [x, s] of [[a, -1], [b, 1]]) { const e = (p, q) => [Math.min(x + s * p, x + s * q), Math.max(x + s * p, x + s * q)], f = e(-.04, .10), g = e(0, .10), d = e(.0, .74), r = e(.70, .72);
      both(...e(.07, .10), 0, 2.2, .335, 1.11, PAINT); box(...e(.07, .10), 1.95, 2.33, -.36, .36, PAINT); both(...f, 0, 1.96, .298, .345, WOOD); box(...f, 1.92, 1.965, -.345, .345, WOOD);
      if (i || s < 0) { box(...e(.04, .07), 0, 1.95, -.30, .30, WOOD); box(...e(.07, .075), 1.1, 1.62, -.18, .18, INSIDE); } else { box(...e(.105, .135), .01, 1.93, -.945, -.35, WOOD); box(...e(.135, .14), 1.1, 1.62, -.83, -.47, IRON); rod([x + .17, 1.02, -.88], 1, .10, .010, BRASS); }
      box(...d, -.07, 0, -1.05, 1.05, WOOD); both(...e(.02, .74), -.20, -.07, 1.0, 1.05, IRON);
      for (const z of [-1, 1]) { rod([x + s * .71, 0, z * 1.0], 1, 2.2, .021, IRON, 10); for (const [y, w] of [[-.28, .30], [-.50, .42]]) { box(...e(.12, .70), y, y + .03, Math.min(z * 1.0, z * (1.0 + w)), Math.max(z * 1.0, z * (1.0 + w)), WOOD); for (const q of [.10, .70]) box(...e(q, q + .02), y - .02, y + .06, Math.min(z * 1.0, z * (1.0 + w)), Math.max(z * 1.0, z * (1.0 + w)), IRON); } rod([x + s * .135, .75, z * 1.09], 1, .75, .011, BRASS); }
      box(...r, .98, 1.01, -1.0, 1.0, BRASS); box(...r, .10, .12, -1.0, 1.0, IRON); for (let q = -9; q <= 9; q++) rod([x + s * .71, .11, q * .10], 1, .88, .006, IRON, 6);
      turn([x + s * .42, 2.10, 0], 1, [[0, -.075], [.034, -.062], [.050, -.030], [.050, 0], [.034, .02]], GLOW, 16); turn([x + s * .42, 2.12, 0], 1, [[.09, 0], [.03, .05], [.012, .20]], BRASS, 16); }
    both(a - .6, b + .6, -.24, -.10, .86, .94, IRON); box(a + .4, b - .4, -.34, -.12, -.45, .45, IRON); for (const x of [a + 1.0, a + 2.1, b - 2.1, b - 1.0]) wheel(x, -.32, .30); for (const x of [a + 1.55, b - 1.55]) both(x - .95, x + .95, -.36, -.26, .66, .74, IRON); }
  // the engine: it burns no coal, so there is no smoke
  const e = X0 - 2 * PITCH - 1.0; box(e - 2.0, e, -.12, 1.15, -.95, .95, PAINT); both(e - 2.0, e, 1.12, 1.15, .95, .965, BRASS); box(e - 3.3, e - 2.15, -.12, 1.10, -1.0, 1.0, PAINT); both(e - 3.3, e - 3.22, 1.1, 2.12, .92, 1.0, PAINT); both(e - 2.23, e - 2.15, 1.1, 2.12, .92, 1.0, PAINT); box(e - 3.34, e - 3.26, 1.1, 2.12, -.95, .95, PAINT); roof(e - 3.55, e - 1.95); turn([e - 2.7, 2.02, 0], 1, [[0, -.05], [.04, 0], [.03, .05]], GLOW, 12);
  turn([e - 3.3, 1.18, 0], 0, [[.62, 0], [.62, -2.35], [.60, -2.36], [.60, -2.9], [.55, -2.96], [0, -2.98]], PAINT, 30); for (const h of [.35, 1.1, 1.85, 2.34]) turn([e - 3.3 - h, 1.18, 0], 0, [[.632, 0], [.632, -.05]], BRASS, 30);
  turn([e - 5.9, 1.7, 0], 1, [[.13, 0], [.13, .62], [.19, .78], [.19, .84], [.12, .84]], IRON, 20); turn([e - 4.6, 1.72, 0], 1, [[.24, 0], [.24, .20], [.17, .34], [0, .40]], BRASS, 20); turn([e - 6.30, 1.98, 0], 0, [[0, 0], [.15, 0], [.17, -.16], [.15, -.18]], IRON, 20); turn([e - 6.47, 1.98, 0], 0, [[.145, 0], [.12, -.03], [0, -.05]], GLOW, 20);
  box(e - 6.3, e - 3.2, .22, .34, -.62, .62, IRON); both(e - 6.35, e - .1, -.02, .06, .62, 1.0, IRON); box(e - 6.55, e - 6.42, -.25, .10, -1.0, 1.0, IRON); for (const x of [-4.0, -4.95]) wheel(e + x, -.12, .50); for (const x of [-5.85, -.6, -1.5, -2.6]) wheel(e + x, -.32, .30); both(e - 5.2, e - 3.8, -.18, -.10, .68, .72, BRASS); both(e - 6.3, e - 5.7, -.22, .18, .66, .98, IRON);
  return new Float32Array(o);
}

// ---- outside, at night
export const HULL_VS = HEAD + `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aK;uniform mat4 uVP;uniform vec4 uTr;out vec3 P,n,l;flat out float k;void main(){l=aP;n=aN;k=aK;P=aP+uTr.xyz;gl_Position=uVP*vec4(P,1.);}`;
export const HULL_FS = HEAD + WORLD + SKY + `in vec3 P,n,l;flat in float k;out vec4 o;
vec3 inside(vec3 p,vec3 d){d+=vec3(1e-4);float b=1.56*floor(p.x/1.56+.5);vec3 q=vec3(p.x-b,p.yz),h=vec3(d.x>0.?.78:-.78,d.y>0.?2.22:0.,d.z>0.?1.:-1.),t=(h-q)/d,r,c;float s;
  for(int i=0;i<4;i++){s=min(t.x,min(t.y,t.z));r=q+d*s;if(s<t.x||r.y<1.18&&abs(r.z)>.25)break;q.x-=2.*h.x;t.x=(h.x-q.x)/d.x;}        // over the backs of the seats one sees on into the next bay
  if(s==t.z){vec2 w=vec2(abs(r.x)-.475,abs(r.y-1.22)-.38);float e=max(w.x,w.y);c=e<0.?vec3(.004,.008,.016):e<.05?vec3(.13,.060,.026):vec3(.17,.20,.24)*(.6+.4*step(.8,r.y));if(abs(r.y-1.81)<.012)c=vec3(.5,.34,.14);if(abs(r.y-.815)<.025)c=vec3(.13,.06,.026);}else if(s==t.x)c=r.y>1.13?vec3(.15,.07,.03):vec3(.018,.042,.150);else c=r.y>1.?vec3(.62,.54,.40):vec3(.10,.065,.04);
  vec3 a=r-vec3(0.,2.13,0.);return c*vec3(1.,.66,.33)*(.26+1.05/(dot(a,a)+.35))+vec3(1.,.66,.28)*3.*exp(-max(0.,dot(cross(q-vec3(0.,2.13,0.),d),cross(q-vec3(0.,2.13,0.),d)))/.0040);}
void main(){vec3 m=normalize(n),V=P-uE,v=-normalize(V);if(dot(m,v)<0.)m=-m;vec3 c;
  if(k>5.5){o=vec4(vec3(1.,.72,.36)*(l.x<-28.?60.*smoothstep(.0,.5,-dot(V,vec3(-1.,0.,0.))/length(V))+4.:7.),1.);return;}
  if(k>4.5){vec3 r=reflect(-v,m);r.y=abs(r.y);float f=.05+.95*pow(1.-abs(dot(m,v)),5.);o=vec4(inside(l,-v)*1.15+galaxy(r).rgb*f,1.);return;}
  vec3 a=k<.5?vec3(.030,.062,.080):k<1.5?vec3(.030,.030,.034):k<2.5?vec3(.52,.36,.15):k<3.5?vec3(.055,.060,.070):mix(vec3(.10,.050,.026),vec3(.20,.11,.055),fb2(vec2(l.x*3.+l.z*2.,l.y*30.+l.z*34.)));
  if(k<.5&&abs(m.x)>.6){float g=abs(fract(l.z/.12)-.5);a*=1.-.7*smoothstep(.44,.48,g);}
  float fr=.045+.955*pow(1.-max(dot(m,v),0.),5.);vec3 r=reflect(-v,m),g=galaxy(vec3(r.x,abs(r.y),r.z)).rgb*(r.y<0.?.4:1.);
  c=a*(vec3(.060,.095,.150)*(.7+.5*m.y)+vec3(.12,.17,.26)*max(dot(m,normalize(vec3(-.2,.6,-.75))),0.))+g*(k<.5?fr*(abs(m.x)>.6?.05:1.2):k<1.5?fr*.3:k<2.5?.5:.12*fr)*(k==2.?a:vec3(1.));
  c+=through(P,m,.1)*a*1.2;                                                                                   // light of the library, from the page on the bank
  float X=l.x-9.36*floor((l.x+2.34+.78)/9.36);vec3 L=vec3(X>1.56?5.88:-2.76,2.03,0.)-vec3(X,l.yz);float d2=dot(L,L);if(l.x>-23.)c+=a*vec3(1.,.70,.38)*1.15*max(dot(m,L)/sqrt(d2)*.85+.15,0.)/(d2+.08)*step(abs(l.z),1.7)*(X>5.5||X<-2.4?1.:0.);
  o=vec4(c,1.);}`;

// ---- inside
const CAR = `
const float BAY=${BAY.toFixed(4)},GL=${GLASS.toFixed(4)},WX=${WIN.x.toFixed(4)},W0=${WIN.y0.toFixed(4)},W1=${WIN.y1.toFixed(4)},LY=${LAMP.y.toFixed(4)},X0=${X0.toFixed(4)},X1=${X1.toFixed(4)};
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb2(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+17.1;a*=.5;}return s;}
float bay(float x){return x-BAY*floor(x/BAY+.5);}
uniform vec4 uS[2];uniform vec3 uEye;
// light of a sign outside, let in by the windows: it slides along the walls as the train passes
vec3 sweep(vec3 p,vec3 n){vec3 c=vec3(0.);for(int i=0;i<2;i++){vec3 l=uS[i].xyz-p;float d=length(l),t=(-1.-p.z)/(uS[i].z-p.z);if(uS[i].w<=0.||t<=0.||t>=1.)continue;vec3 q=p+l*t;float s=.004+.05*(p.z+1.),x=abs(bay(q.x));
  c+=vec3(.55,.82,1.15)*uS[i].w*max(dot(n,l/d)*.9+.1,0.)/(d*d)*smoothstep(WX+s,WX-s,x)*smoothstep(W0-s,W0+s,q.y)*smoothstep(W1+s,W1-s,q.y);}return c;}
vec3 lampsIn(vec3 p,vec3 r,float ro){float w=.0030+ro*ro*.22;vec3 c=vec3(0.);for(int i=-1;i<4;i++){vec3 l=vec3(BAY*float(i),LY,0.)-p;float t=max(dot(l,r),0.);vec3 q=l-r*t;c+=vec3(1.,.66,.28)*exp(-dot(q,q)/w);}return c*7.*.0030/w;}
vec3 room(vec3 p,vec3 r,float ro){                                          // what a polished surface sees of the carriage
  r+=vec3(1e-4);vec3 b=vec3(r.x>0.?X1:X0,r.y>0.?2.25:0.,r.z>0.?1.:-1.),t=(b-p)/r;float k=min(t.x,min(t.y,t.z));vec3 h=p+r*k,c;float s=.015+ro*.30,l=exp(-pow(bay(h.x),2.)*1.4);
  if(k==t.z){float i=smoothstep(WX+s,WX-s,abs(bay(h.x)))*smoothstep(W0-s,W0+s,h.y)*smoothstep(W1+s,W1-s,h.y);c=mix(vec3(.078,.066,.052)*(.35+.65*h.y*.5),vec3(.035,.060,.115),i);}
  else if(k==t.y)c=(r.y>0.?vec3(.36,.24,.12)*(.25+.75*l*exp(-h.z*h.z*1.2)):vec3(.018,.012,.007));else c=vec3(.048,.040,.032);
  return c+lampsIn(p,r,ro);}
`;
export const CAR_VS = HEAD + `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in float aM;layout(location=3) in vec4 aL;uniform mat4 uVP;out vec3 w,n;out vec4 li;flat out int m;
void main(){w=aP;n=aN;m=int(aM+.5);li=aL;gl_Position=uVP*vec4(aP,1.);}`;
export const CAR_FS = HEAD + CAR + `in vec3 w,n;in vec4 li;flat in int m;out vec4 o;uniform vec4 uCut;uniform mat4 uBook;
float ggx(float c,float a){float d=c*c*(a*a-1.)+1.;return a*a/(3.1416*d*d);}
void main(){if(dot(vec4(w,1.),uCut)<0.||w.y>2.35-.20*w.z*w.z||(w.x>5.3&&abs(w.z)<.30&&w.y<1.925&&w.y>.012))discard;
  vec3 N=normalize(n),v=normalize(uEye-w);if(dot(N,v)<0.&&m!=6)N=normalize(N-v*dot(N,v)*1.02);
  vec3 lamp=li.rgb*li.rgb*1.35,sk=li.a*li.a*vec3(.075,.120,.235),a=vec3(.3);float ro=.3,f0=.045,metal=0.,sheen=0.;
  {vec3 s=(uBook*vec4(w,1.)).xyz-vec3(2.,2.03,-.4),q=max(abs(s)-vec3(4.,2.83,.5),0.);float d=length(q);lamp*=mix(.22,1.,smoothstep(0.,2.6,d));}        // the open book on the seat keeps the lamplight from the velvet
  vec2 q=abs(N.x)>.6?w.zy:abs(N.y)>.6?w.xz:w.xy;
  if(m==0){a=vec3(.172,.228,.315)*(.90+.14*fb2(q*vec2(7.,1.6)))*(1.-.10*fb2(q*2.3+9.));if(w.y<.785){float g=fract(q.x/.0945)-.5,l=smoothstep(.455,.49,abs(g));a*=1.-.62*l;vec3 T=abs(N.x)>.6?vec3(0,0,1):vec3(1,0,0);N=normalize(N+T*sign(g)*smoothstep(.40,.47,abs(g))*.55);}
    a*=mix(.62,1.,smoothstep(.02,.34,w.y));ro=.21+.10*n2(q*9.);N=normalize(N+vec3(n2(q*21.)-.5,n2(q*19.+7.)-.5,n2(q*23.+3.)-.5)*.022);}
  else if(m==1||m>7){float u=m==1?w.x:m==8?w.y:w.z,b=m==1?w.y+w.z*.7:m==8?w.x+w.z:w.x+w.y*.8,g=fb2(vec2(u*1.5,b*36.)+fb2(vec2(u*1.3+3.,b*5.))*2.4);a=mix(vec3(.056,.025,.012),vec3(.190,.092,.040),g);ro=.19+.12*g;f0=.05;}
  else if(m==2){float nap=fb2(q*vec2(6.,9.)+3.),st=abs(fract((abs(N.y)>.6?w.x:w.z)/.118)-.5);float pl=smoothstep(.44,.5,st);a=vec3(.012,.036,.135)*(.75+.7*nap)*(1.-.55*pl);ro=.75;f0=.02;sheen=.55+.9*nap;}
  else if(m==3){a=vec3(.95,.66,.28);metal=1.;ro=.15+.16*n2(w.xy*40.+w.z*31.);a*=.72+.28*n2(w.xy*13.+w.z*9.);}
  else if(m==4){float l=smoothstep(.47,.5,abs(fract(w.z/.145)-.5));a=vec3(.60,.545,.435)*(1.-.5*l)*(.92+.12*fb2(w.xz*vec2(1.5,9.)));ro=.38;}
  else if(m==5){float g=w.z/.13,l=smoothstep(.465,.5,abs(fract(g)-.5)),id=floor(g);a=vec3(.135,.088,.052)*(.55+.8*fb2(vec2(w.x*2.+id*7.,w.z*46.)))*(1.-.8*l);ro=.36;f0=.04;}
  else if(m==6){float c=max(dot(N,v),0.);o=vec4(mix(vec3(1.,.42,.09)*1.3,vec3(1.,.74,.36)*7.5,pow(c,1.7))+vec3(1.,.9,.7)*6.*pow(c,12.),1.);return;}
  else{a=vec3(.006,.008,.012);ro=.06;f0=.07;}
  float nv=max(dot(N,v),0.),fr=f0+(1.-f0)*pow(1.-nv,5.)*(1.-ro);vec3 E=lamp+sk+sweep(w,N),c=a*E*(1.-metal),sp=vec3(0.);
  for(int i=-1;i<4;i++){vec3 l=vec3(BAY*float(i),LY,0.)-w;float d2=dot(l,l);l/=sqrt(d2);vec3 h=normalize(l+v);sp+=vec3(1.,.68,.34)*ggx(max(dot(N,h),0.),ro*ro+.02)*max(dot(N,l),0.)/(d2+.05)*.10;}
  float oc=smoothstep(.02,.42,lamp.r);vec3 R=reflect(-v,N),rm=room(w+N*.01,R,ro);
  if(metal>.5)c=a*(rm*(.35+.65*oc)*1.25+sp*oc*1.3+E*.10);
  else{c+=rm*fr*(.25+.75*oc)*(m==2?0.:1.)+sp*oc*f0*7.*(1.-.8*step(1.5,float(m))*step(float(m),2.5));
    if(sheen>0.){float r=pow(1.-nv,2.6);c+=(vec3(.075,.150,.420)*lamp+vec3(.09,.16,.34)*sk*3.)*r*sheen+vec3(.018,.050,.170)*E*pow(max(N.y*.5+.5,0.),2.)*.25;}}
  o=vec4(c,1.);
}`;
// ---- the panes: the lit carriage in them from inside
export const GLASS_VS = HEAD + `uniform mat4 uVP;out vec3 w;void main(){int i=gl_InstanceID,b=i/2,v=gl_VertexID;w=vec3((float(b-1)+(float(v&1)-.5)*.64)*1.56,mix(.80,1.64,float(v>>1)),(i&1)==0?-1.03:1.03);gl_Position=uVP*vec4(w,1.);}`;
export const GLASS_FS = HEAD + CAR + `in vec3 w;out vec4 o;void main(){vec3 d=normalize(w-uEye);float c=abs(d.z),f=.045+.955*pow(1.-c,5.);bool in0=abs(uEye.z)<1.03;o=vec4(in0?room(w,vec3(d.xy,-d.z),.02)*f*.8:vec3(.02,.035,.06)*f,0.);}`;
