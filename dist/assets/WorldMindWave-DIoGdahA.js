import{k as t,j as e}from"./vendor-B4wE5ZuQ.js";import{aI as T,av as C,_ as P,B as U,u as p,a as W}from"./three-rry7KdHF.js";import{H as L}from"./HologramGuide-Ba_4PLo-.js";import{u as G}from"./index-DA7bsLoJ.js";import{dQ as B}from"./AskMayaConcierge-CBRLXrxg.js";import{T as M}from"./Text-BXJ27z9L.js";import"./Header-BvlmQQAl.js";import"./main-BOmcHow7.js";import"./preload-helper-CS1eXPs2.js";import"./index--c1jue3W.js";import"./shopping-bag-w7nENFdW.js";import"./tag-DF9T6Rgv.js";import"./wand-sparkles-B6rQHp3x.js";import"./circle-check-DEGb-Y_x.js";import"./user-check-DjrPmdSB.js";import"./plus-ldZeHbg_.js";import"./framer-motion-3YbzJ5vp.js";import"./constants-BZYSoTsx.js";const H=`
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
`,O=`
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
`,z=`
  varying vec2 vUv;
  uniform float uOpacity;
  void main() {
    vec3 topColor = vec3(0.1, 0.3, 0.5); // Brighter vibrant blue instead of dark black/blue
    vec3 bottomColor = vec3(0.376, 0.663, 1.0); // Bright MindWave blue horizon
    
    // Gradient sky
    vec3 color = mix(bottomColor, topColor, vUv.y);
    gl_FragColor = vec4(color, uOpacity);
  }
`,A=({position:a,visible:c})=>e.jsxs("group",{visible:c,position:a,children:[e.jsx(M,{font:"/fonts/Roboto.woff",fallbackFonts:[],position:[0,96,0],fontSize:56,color:"#ffffff",outlineWidth:1.8,outlineColor:"#0284c7",anchorX:"center",anchorY:"middle",children:"MINDWAVE"}),e.jsx(M,{font:"/fonts/Roboto.woff",fallbackFonts:[],position:[0,26,0],fontSize:44,color:"#202733",outlineWidth:1.2,outlineColor:"#ffffff",anchorX:"center",anchorY:"middle",children:"Intelligent Health & Wellness"})]}),se=({position:a,visible:c})=>{const r=G(),n=t.useRef(),v=t.useRef(),s=t.useRef(),l=t.useRef(),[h,j]=t.useState(null),[g,k]=t.useState(null),[_,x]=t.useState(!1),d=t.useRef({triggered:!1,timer:0});t.useEffect(()=>{let i=!1,u=null,f=null;return window.mindwaveLocked=!1,new T().load("/mindwave-lotus-clean.png",o=>{if(i){o.dispose();return}o.colorSpace=C,o.needsUpdate=!0,u=o,j(o)}),new T().load("/tribal-sun.png",o=>{if(i){o.dispose();return}o.colorSpace=C,f=o,k(o)}),()=>{i=!0,u?.dispose(),f?.dispose()}},[]);const b=a?a[2]:0,F=t.useMemo(()=>({uTime:{value:0},uScrollProgress:{value:0},uWorldFade:{value:1}}),[]),R=t.useMemo(()=>({uOpacity:{value:1}}),[]);return B((i,u)=>{if(!c)return;const f=r.offset;!window._isTransitActive&&!d.current.triggered&&f>=.075&&(d.current.triggered=!0,x(!0),window.mindwaveLocked=!0,r.el&&(r.el.style.overflow="hidden",r.el.scrollTop=.08*(r.el.scrollHeight-r.el.clientHeight))),window.mindwaveLocked&&(r.el&&(r.el.scrollTop=.08*(r.el.scrollHeight-r.el.clientHeight)),d.current.timer+=u,d.current.timer>1.5&&(window.mindwaveLocked=!1,x(!1),r.el&&(r.el.style.overflow="auto")));const o=i.clock.elapsedTime,w=P.smoothstep(-i.camera.position.z,510,740);if(v.current&&(v.current.uniforms.uOpacity.value=w),n.current){n.current.uniforms.uTime.value=o,n.current.uniforms.uWorldFade.value=w;const y=Math.abs(i.camera.position.z-b);let S=1;y>600&&(S=Math.max(0,1-(y-600)/400)),n.current.uniforms.uScrollProgress.value=S}const m=1+Math.sin(o*3)*.05;s.current&&(s.current.position.y=245+Math.sin(o*2)*2,s.current.position.x=0,s.current.scale.set(m,m,1),s.current.rotation.y=0),l.current&&(l.current.position.y=245+Math.sin(o*2)*2,l.current.rotation.z=o*.1,l.current.scale.set(m,m,1))}),e.jsxs("group",{visible:c,position:a,children:[e.jsxs("mesh",{rotation:[0,0,0],position:[0,0,0],renderOrder:-10,children:[e.jsx("cylinderGeometry",{args:[680,680,4e3,64,1,!0]}),e.jsx("shaderMaterial",{ref:v,vertexShader:"varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:z,uniforms:R,side:U,transparent:!0,depthWrite:!1})]}),e.jsxs("mesh",{rotation:[-Math.PI/2,0,0],position:[0,-50,-230],renderOrder:2,children:[e.jsx("planeGeometry",{args:[1600,1400,128,128]}),e.jsx("shaderMaterial",{ref:n,vertexShader:H,fragmentShader:O,uniforms:F,transparent:!0,side:p,wireframe:!1})]}),g&&e.jsxs("mesh",{ref:l,position:[0,245,-85],renderOrder:5,children:[e.jsx("planeGeometry",{args:[260,260]}),e.jsx("meshBasicMaterial",{map:g,transparent:!0,side:p,depthWrite:!1,blending:W,color:"#00ffff",opacity:.6})]}),h&&e.jsxs("mesh",{ref:s,position:[0,245,-80],renderOrder:10,children:[e.jsx("planeGeometry",{args:[143,143]}),e.jsx("meshBasicMaterial",{map:h,transparent:!0,side:p,depthWrite:!1,toneMapped:!1})]}),e.jsx(A,{position:[0,-5,-80],visible:!0}),e.jsx(L,{appId:"mindwave",position:[40,0,-40]})]})};export{se as default};
