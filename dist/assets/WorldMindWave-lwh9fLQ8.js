import{r as t,j as e}from"./vendor-BzLdAYPj.js";import{al as y,ae as S,M as P,i as U,D as m,aH as W}from"./three-mXXABX5s.js";import{H as G}from"./HologramGuide-Zo6ikE0I.js";import{u as H}from"./index-BG8_fE4w.js";import{aJ as L}from"./AskMayaConcierge-Di7YdlzK.js";import{T}from"./Text-rdM2U4fC.js";import"./Header-wGvCnJV2.js";import"./main-C0-HXgK7.js";import"./preload-helper-CS1eXPs2.js";import"./index-DuBdSfit.js";import"./shopping-bag-C5Q4exw_.js";import"./tag-Dq5Q-FB-.js";import"./wand-sparkles-417GsnQZ.js";import"./circle-check-BL_NMt0a.js";import"./user-check-CNuzvenn.js";import"./plus-Beso26xS.js";import"./framer-motion-s59NLcP5.js";import"./constants-Dxvcx2P5.js";const z=`
  varying vec2 vUv;
  varying vec3 vPosition;
  uniform float uTime;
  uniform float uScrollProgress; // 0 to 1 based on how close to center we are
  
  void main() {
    vUv = uv;
    
    // Distance from center of the plane
    vec2 center = vec2(0.5, 0.5);
    float dist = distance(vUv, center);
    vec2 offset = vUv - center;
    
    // Create cymatic standing waves that intensify as user approaches center
    float wave1 = sin(dist * 100.0 - uTime * 2.0) * 0.5;
    float wave2 = sin(dist * 50.0 + uTime * 4.0) * 0.5;
    float angular = sin(atan(offset.y, offset.x + 0.000001) * 8.0 + uTime);
    
    // Combine waves for a geometric mandala-like ripple
    float elevation = (wave1 + wave2) * angular * uScrollProgress;
    
    vec3 pos = position;
    pos.z += elevation * 15.0; // Z is up because plane is rotated
    
    vPosition = pos;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`,B=`
  varying vec2 vUv;
  varying vec3 vPosition;
  uniform float uTime;
  uniform float uScrollProgress;
  uniform float uWorldFade;
  
  void main() {
    vec2 center = vec2(0.5, 0.5);
    float dist = distance(vUv, center);
    
    // Colors
    vec3 baseColor = vec3(0.125, 0.153, 0.2); // #202733
    vec3 highlightColor = vec3(0.376, 0.663, 1.0); // #60a9ff
    
    // Rings
    float rings = sin(dist * 100.0 - uTime * 2.0);
    vec2 offset = vUv - center;
    float angular = sin(atan(offset.y, offset.x + 0.000001) * 8.0 + uTime);
    
    float intensity = max(0.0, rings * angular) * uScrollProgress;
    
    // Sinkhole at the center
    // vPosition.xy gives us local plane coordinates
    float distFromCenter = length(vPosition.xy);
    
    if (distFromCenter < 80.0) {
      discard; // The physical hole
    }
    
    // Fade out edges into the center sinkhole and outer circular basin perimeter
    float holeAlpha = smoothstep(80.0, 180.0, distFromCenter);
    float outerFade = 1.0 - smoothstep(560.0, 700.0, distFromCenter);
    if (outerFade <= 0.005) {
      discard;
    }
    
    vec3 color = mix(baseColor, highlightColor, intensity);
    
    // Add a glowing rim around the sinkhole
    float rimGlow = smoothstep(150.0, 80.0, distFromCenter);
    color += highlightColor * rimGlow * 1.5;
    
    gl_FragColor = vec4(color, holeAlpha * outerFade * uWorldFade);
  }
`,A=`
  varying vec2 vUv;
  uniform float uOpacity;
  void main() {
    vec3 topColor = vec3(0.1, 0.3, 0.5); // Brighter vibrant blue instead of dark black/blue
    vec3 bottomColor = vec3(0.376, 0.663, 1.0); // Bright MindWave blue horizon
    
    // Gradient sky
    vec3 color = mix(bottomColor, topColor, vUv.y);
    gl_FragColor = vec4(color, uOpacity);
  }
`,_=({position:a,visible:c})=>e.jsxs("group",{visible:c,position:a,children:[e.jsx(T,{font:"/fonts/Roboto.woff",fallbackFonts:[],position:[0,96,0],fontSize:56,color:"#ffffff",outlineWidth:1.8,outlineColor:"#0284c7",anchorX:"center",anchorY:"middle",children:"MINDWAVE"}),e.jsx(T,{font:"/fonts/Roboto.woff",fallbackFonts:[],position:[0,26,0],fontSize:44,color:"#202733",outlineWidth:1.2,outlineColor:"#ffffff",anchorX:"center",anchorY:"middle",children:"Intelligent Health & Wellness"})]}),ae=({position:a,visible:c})=>{const o=H(),s=t.useRef(),d=t.useRef(),i=t.useRef(),n=t.useRef(),[v,C]=t.useState(null),[p,M]=t.useState(null),[D,h]=t.useState(!1),f=t.useRef({triggered:!1,timer:0});t.useEffect(()=>{window.mindwaveLocked=!1,new y().load("/mindwave-lotus-clean.png",r=>{r.colorSpace=S,r.needsUpdate=!0,C(r)}),new y().load("/tribal-sun.png",r=>{r.colorSpace=S,M(r)})},[]);const j=a?a[2]:0,b=t.useMemo(()=>({uTime:{value:0},uScrollProgress:{value:0},uWorldFade:{value:1}}),[]),k=t.useMemo(()=>({uOpacity:{value:1}}),[]);return L((r,F)=>{if(!c)return;const R=o.offset;!window._isTransitActive&&!f.current.triggered&&R>=.075&&(f.current.triggered=!0,h(!0),window.mindwaveLocked=!0,o.el&&(o.el.style.overflow="hidden",o.el.scrollTop=.08*(o.el.scrollHeight-o.el.clientHeight))),window.mindwaveLocked&&(o.el&&(o.el.scrollTop=.08*(o.el.scrollHeight-o.el.clientHeight)),f.current.timer+=F,f.current.timer>1.5&&(window.mindwaveLocked=!1,h(!1),o.el&&(o.el.style.overflow="auto")));const l=r.clock.elapsedTime,g=P.smoothstep(-r.camera.position.z,510,740);if(d.current&&(d.current.uniforms.uOpacity.value=g),s.current){s.current.uniforms.uTime.value=l,s.current.uniforms.uWorldFade.value=g;const x=Math.abs(r.camera.position.z-j);let w=1;x>600&&(w=Math.max(0,1-(x-600)/400)),s.current.uniforms.uScrollProgress.value=w}const u=1+Math.sin(l*3)*.05;i.current&&(i.current.position.y=245+Math.sin(l*2)*2,i.current.position.x=0,i.current.scale.set(u,u,1),i.current.rotation.y=0),n.current&&(n.current.position.y=245+Math.sin(l*2)*2,n.current.rotation.z=l*.1,n.current.scale.set(u,u,1))}),e.jsxs("group",{visible:c,position:a,children:[e.jsxs("mesh",{rotation:[0,0,0],position:[0,0,0],children:[e.jsx("cylinderGeometry",{args:[680,680,4e3,64,1,!0]}),e.jsx("shaderMaterial",{ref:d,vertexShader:"varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:A,uniforms:k,side:U,transparent:!0,depthWrite:!1})]}),e.jsxs("mesh",{rotation:[-Math.PI/2,0,0],position:[0,-50,-230],children:[e.jsx("planeGeometry",{args:[1600,1400,128,128]}),e.jsx("shaderMaterial",{ref:s,vertexShader:z,fragmentShader:B,uniforms:b,transparent:!0,side:m,wireframe:!1})]}),p&&e.jsxs("mesh",{ref:n,position:[0,245,-85],children:[e.jsx("planeGeometry",{args:[260,260]}),e.jsx("meshBasicMaterial",{map:p,transparent:!0,side:m,depthWrite:!1,blending:W,color:"#00ffff",opacity:.6})]}),v&&e.jsxs("mesh",{ref:i,position:[0,245,-80],children:[e.jsx("planeGeometry",{args:[143,143]}),e.jsx("meshBasicMaterial",{map:v,transparent:!0,side:m,depthWrite:!1})]}),e.jsx(_,{position:[0,-5,-80],visible:!0}),e.jsx(G,{appId:"mindwave",position:[40,0,-40]})]})};export{ae as default};
