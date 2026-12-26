import{k as c,j as r}from"./vendor-B4wE5ZuQ.js";import{j as q,W as M,n as y,i as Y,F as N,a as P,s as H}from"./three-I3CDE_ku.js";import{dx as J}from"./AskMayaConcierge-BPwqdQ91.js";import"./preload-helper-CS1eXPs2.js";const K=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,Q=`
  varying vec2 vUv;
  uniform float uTime;
  uniform float uFade;
  uniform float uLengthScale;

  float rand(vec2 co) {
    return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
  }

  void main() {
    float angle = vUv.x * 6.2831853;

    // Counter-rotating helical neural plasma ribbons spiraling down the funnel
    float helixA = sin(angle * 6.0 + vUv.y * 22.0 * uLengthScale - uTime * 5.0) * 0.5 + 0.5;
    float helixB = sin(angle * 4.0 - vUv.y * 18.0 * uLengthScale - uTime * 4.0) * 0.5 + 0.5;
    float plasmaRibbons = pow(helixA, 2.2) * 0.75 + pow(helixB, 2.6) * 0.65;

    // Pulsing longitudinal harmonic waves rushing from toroidal throat into MindWave
    float waveRings = pow(sin(vUv.y * 42.0 * uLengthScale - uTime * 9.0) * 0.5 + 0.5, 4.0);

    // High-speed EEG frequency streaks
    float numStreaks = 180.0;
    float streakId = floor(vUv.x * numStreaks);
    float offset = rand(vec2(streakId, 1.0)) * 50.0;
    float speed = 16.0 + rand(vec2(streakId, 2.0)) * 22.0;
    float waveOsc = sin(vUv.x * 24.0 + uTime * 4.0) * (0.04 / max(1.0, uLengthScale));
    float y = fract((vUv.y + waveOsc) * 5.0 * uLengthScale + uTime * speed + offset);
    float streakIntensity = smoothstep(0.80, 0.96, y) * (1.0 - smoothstep(0.96, 1.0, y));
    streakIntensity *= step(0.32, rand(vec2(streakId, 3.0)));

    // Toroidal Cyan/Gold at entry (+Y, vUv.y -> 1.0) shifting to MindWave Theta Violet & Magenta (-Y, vUv.y -> 0.0)
    vec3 deepTheta = vec3(0.03, 0.015, 0.10);
    vec3 cyanPulse = vec3(0.0, 0.94, 1.0);       // #00f0ff
    vec3 solarGold = vec3(0.98, 0.75, 0.14);     // #fbbf24
    vec3 violetGlow = vec3(0.66, 0.33, 0.97);    // #a855f7
    vec3 magentaPulse = vec3(0.95, 0.15, 0.85);  // #f426d9

    vec3 throatColor = mix(cyanPulse, solarGold, helixB * 0.45);
    vec3 mindwaveColor = mix(violetGlow, magentaPulse, sin(uTime * 2.0 + vUv.x * 6.2831853) * 0.5 + 0.5);
    vec3 baseGrad = mix(mindwaveColor, throatColor, smoothstep(0.15, 0.92, vUv.y));

    vec3 finalColor = deepTheta
      + baseGrad * (plasmaRibbons * 1.15 + waveRings * 0.85)
      + mix(cyanPulse, magentaPulse, 1.0 - vUv.y) * streakIntensity * 3.0;

    float exitMargin = 0.10 / max(1.0, uLengthScale * 0.65);
    float entryMargin = 0.12 / max(1.0, uLengthScale * 0.65);
    float mouthMask = smoothstep(0.0, exitMargin, vUv.y) * (1.0 - smoothstep(1.0 - entryMargin, 1.0, vUv.y));
    float energyDensity = clamp(0.18 + plasmaRibbons * 0.42 + waveRings * 0.30 + streakIntensity * 0.75, 0.0, 1.0);
    gl_FragColor = vec4(finalColor, mouthMask * energyDensity * uFade);
  }
`,te=({position:z=[0,4,-130],rotation:D=[Math.PI/2,0,0],length:p=1480,radius:a=185,visible:L=!0})=>{const u=Math.max(1,p/370),w=c.useRef(),R=c.useRef(),C=c.useRef(),W=c.useRef([]),j=c.useRef(),U=c.useRef(),T=c.useRef(),V=c.useMemo(()=>({uTime:{value:0},uFade:{value:1},uLengthScale:{value:u}}),[]),A=c.useMemo(()=>{if(typeof document>"u")return null;const t=document.createElement("canvas");t.width=64,t.height=64;const o=t.getContext("2d");if(!o)return null;const e=o.createRadialGradient(32,32,0,32,32,32);e.addColorStop(0,"rgba(255, 255, 255, 1.0)"),e.addColorStop(.35,"rgba(255, 255, 255, 0.72)"),e.addColorStop(.7,"rgba(255, 255, 255, 0.22)"),e.addColorStop(1,"rgba(255, 255, 255, 0.0)"),o.fillStyle=e,o.fillRect(0,0,64,64);const i=new q(t);return i.needsUpdate=!0,i},[]),O=c.useMemo(()=>{const t=Math.max(12,Math.round(12*u*.5)),o=[];for(let e=0;e<t;e++){const i=e/(t-1),g=(-.46+i*.92)*p,n=M.lerp(a*1.12,a*.54,i)*.95,v=e%3===0?["#38bdf8","#0284c7"]:e%3===1?["#a855f7","#7e22ce"]:["#fbbf24","#d97706"];o.push({yPos:g,r:n,tube:Math.max(1.2,n*.013),color:v[0],emissive:v[1]})}return o},[p,a,u]),I=c.useMemo(()=>{const o=Math.max(48,Math.round(48*u)),e=[],i=[],g=new y("#00f0ff"),n=new y("#fbbf24"),v=new y("#a855f7");for(let d=0;d<6;d++){const m=d/6*Math.PI*2;for(let h=0;h<o;h++){const l=h/o,s=(h+1)/o,S=(-.48+l*.96)*p,k=(-.48+s*.96)*p,b=M.lerp(a*1.1,a*.52,l)*.9,E=M.lerp(a*1.1,a*.52,s)*.9,B=m+l*Math.PI*5*u,_=m+s*Math.PI*5*u;e.push(b*Math.cos(B),S,b*Math.sin(B),E*Math.cos(_),k,E*Math.sin(_));const G=new y().lerpColors(d%2===0?v:g,n,l*.65),F=new y().lerpColors(d%2===0?v:g,n,s*.65);i.push(G.r,G.g,G.b,F.r,F.g,F.b)}}const f=new Y;return f.setAttribute("position",new N(e,3)),f.setAttribute("color",new N(i,3)),f},[p,a,u]),x=c.useMemo(()=>{const t=Math.min(600,Math.round(220*Math.sqrt(u)*1.2)),o=[],e=new Float32Array(t*3),i=new Float32Array(t*3),g=[new y("#00f0ff"),new y("#a855f7"),new y("#f426d9"),new y("#fbbf24")];for(let n=0;n<t;n++){const v=Math.random(),f=Math.random()*Math.PI*2,d=.62+Math.random()*.3,m=.35+Math.random()*.65;o.push({tNorm:v,baseAngle:f,radFactor:d,speed:m});const h=M.lerp(a*1.05,a*.5,v)*d,l=(v-.5)*p;e[n*3]=h*Math.cos(f),e[n*3+1]=l,e[n*3+2]=h*Math.sin(f);const s=g[n%g.length];i[n*3]=s.r,i[n*3+1]=s.g,i[n*3+2]=s.b}return{count:t,seeds:o,initPositions:e,colors:i}},[p,a,u]);return c.useEffect(()=>()=>{I.dispose()},[I]),c.useEffect(()=>()=>{A?.dispose?.()},[A]),J((t,o)=>{if(!L)return;const e=t.clock.getElapsedTime(),i=Math.min(o,.05),g=typeof window<"u"&&window._isTransitActive&&window._warpProgress!==void 0?window._warpProgress:typeof window<"u"&&window._currentProgress!==void 0?window._currentProgress:.024,n=M.smoothstep(g,.0172,.0202),v=1-M.smoothstep(g,.0305,.0332),f=n*v;w.current&&(w.current.uniforms.uTime.value=e,w.current.uniforms.uFade.value=f,w.current.uniforms.uLengthScale.value=u),R.current&&(R.current.opacity=.85*f),C.current&&(C.current.opacity=.9*f);const d=W.current;for(let m=0;m<d.length;m++)d[m]&&(d[m].opacity=.58*f);if(j.current&&(j.current.rotation.y=e*.85),U.current&&(U.current.rotation.y=-e*.7),T.current){const m=T.current.geometry.attributes.position,h=m.array;for(let l=0;l<x.count;l++){const s=x.seeds[l];s.tNorm=(s.tNorm+i*s.speed/u)%1;const S=M.lerp(a*1.05,a*.5,s.tNorm)*s.radFactor,k=(s.tNorm-.5)*p,b=s.baseAngle+s.tNorm*8*u+e*1.5;h[l*3]=S*Math.cos(b),h[l*3+1]=k,h[l*3+2]=S*Math.sin(b)}m.needsUpdate=!0}}),r.jsxs("group",{position:z,rotation:D,visible:L,children:[r.jsxs("mesh",{children:[r.jsx("cylinderGeometry",{args:[a*.55,a*1.15,p,64,64,!0]}),r.jsx("shaderMaterial",{ref:w,vertexShader:K,fragmentShader:Q,uniforms:V,side:H,transparent:!0,depthWrite:!1,blending:P})]}),r.jsx("group",{ref:U,children:r.jsx("lineSegments",{geometry:I,children:r.jsx("lineBasicMaterial",{ref:R,vertexColors:!0,transparent:!0,opacity:.85,blending:P,depthWrite:!1})})}),r.jsx("group",{ref:j,children:O.map((t,o)=>r.jsxs("mesh",{position:[0,t.yPos,0],rotation:[Math.PI/2,0,0],children:[r.jsx("torusGeometry",{args:[t.r,t.tube,14,56]}),r.jsx("meshStandardMaterial",{ref:e=>{W.current[o]=e},color:t.color,emissive:t.emissive,emissiveIntensity:1.65,roughness:.08,metalness:.94,transparent:!0,opacity:.58,blending:P,depthWrite:!1})]},o))}),r.jsxs("points",{ref:T,children:[r.jsxs("bufferGeometry",{children:[r.jsx("bufferAttribute",{attach:"attributes-position",count:x.count,array:x.initPositions,itemSize:3}),r.jsx("bufferAttribute",{attach:"attributes-color",count:x.count,array:x.colors,itemSize:3})]},x.count),r.jsx("pointsMaterial",{ref:C,map:A,alphaTest:.01,size:9.5,vertexColors:!0,transparent:!0,opacity:.9,blending:P,depthWrite:!1,sizeAttenuation:!0})]})]})};export{te as default};
