import{k as r,j as e}from"./vendor-B4wE5ZuQ.js";import{aK as g,ax as x,_ as b,B as F,u as f,a as T}from"./three-Go-iQnqx.js";import{H as k}from"./HologramGuide-Ba_4PLo-.js";import{fq as P}from"./AskMayaConcierge-D-i8x0ig.js";import{T as y}from"./Text-BTiqFaUo.js";import"./preload-helper-CS1eXPs2.js";const U=`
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
`,W=`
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
`,R=`
  varying vec2 vUv;
  uniform float uOpacity;
  void main() {
    vec3 topColor = vec3(0.1, 0.3, 0.5); // Brighter vibrant blue instead of dark black/blue
    vec3 bottomColor = vec3(0.376, 0.663, 1.0); // Bright MindWave blue horizon
    
    // Gradient sky
    vec3 color = mix(bottomColor, topColor, vUv.y);
    gl_FragColor = vec4(color, uOpacity);
  }
`,G=({position:s,visible:u})=>e.jsxs("group",{visible:u,position:s,children:[e.jsx(y,{font:"/fonts/Roboto.woff",fallbackFonts:[],position:[0,96,0],fontSize:56,color:"#ffffff",outlineWidth:1.8,outlineColor:"#0284c7",anchorX:"center",anchorY:"middle",children:"MINDWAVE"}),e.jsx(y,{font:"/fonts/Roboto.woff",fallbackFonts:[],position:[0,26,0],fontSize:44,color:"#202733",outlineWidth:1.2,outlineColor:"#ffffff",anchorX:"center",anchorY:"middle",children:"Intelligent Health & Wellness"})]}),H=({position:s,visible:u})=>{const n=r.useRef(),d=r.useRef(),i=r.useRef(),l=r.useRef(),[m,S]=r.useState(null),[v,w]=r.useState(null);r.useEffect(()=>{let a=!1,t=null,c=null;return new g().load("/mindwave-lotus-clean.png",o=>{if(a){o.dispose();return}o.colorSpace=x,o.needsUpdate=!0,t=o,S(o)}),new g().load("/tribal-sun.png",o=>{if(a){o.dispose();return}o.colorSpace=x,c=o,w(o)}),()=>{a=!0,t?.dispose(),c?.dispose()}},[]);const C=s?s[2]:0,M=r.useMemo(()=>({uTime:{value:0},uScrollProgress:{value:0},uWorldFade:{value:1}}),[]),j=r.useMemo(()=>({uOpacity:{value:1}}),[]);return P(a=>{if(!u)return;const t=a.clock.elapsedTime,c=b.smoothstep(-a.camera.position.z,510,740);if(d.current&&(d.current.uniforms.uOpacity.value=c),n.current){n.current.uniforms.uTime.value=t,n.current.uniforms.uWorldFade.value=c;const p=Math.abs(a.camera.position.z-C);let h=1;p>600&&(h=Math.max(0,1-(p-600)/400)),n.current.uniforms.uScrollProgress.value=h}const o=1+Math.sin(t*3)*.05;i.current&&(i.current.position.y=245+Math.sin(t*2)*2,i.current.position.x=0,i.current.scale.set(o,o,1),i.current.rotation.y=0),l.current&&(l.current.position.y=245+Math.sin(t*2)*2,l.current.rotation.z=t*.1,l.current.scale.set(o,o,1))}),e.jsxs("group",{visible:u,position:s,children:[e.jsxs("mesh",{rotation:[0,0,0],position:[0,0,0],renderOrder:-10,children:[e.jsx("cylinderGeometry",{args:[680,680,4e3,64,1,!0]}),e.jsx("shaderMaterial",{ref:d,vertexShader:"varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",fragmentShader:R,uniforms:j,side:F,transparent:!0,depthWrite:!1})]}),e.jsxs("mesh",{rotation:[-Math.PI/2,0,0],position:[0,-50,-230],renderOrder:2,children:[e.jsx("planeGeometry",{args:[1600,1400,128,128]}),e.jsx("shaderMaterial",{ref:n,vertexShader:U,fragmentShader:W,uniforms:M,transparent:!0,side:f,wireframe:!1})]}),v&&e.jsxs("mesh",{ref:l,position:[0,245,-85],renderOrder:5,children:[e.jsx("planeGeometry",{args:[260,260]}),e.jsx("meshBasicMaterial",{map:v,transparent:!0,side:f,depthWrite:!1,blending:T,color:"#00ffff",opacity:.6})]}),m&&e.jsxs("mesh",{ref:i,position:[0,245,-80],renderOrder:10,children:[e.jsx("planeGeometry",{args:[143,143]}),e.jsx("meshBasicMaterial",{map:m,transparent:!0,side:f,depthWrite:!1,toneMapped:!1})]}),e.jsx(G,{position:[0,-5,-80],visible:!0}),e.jsx(k,{appId:"mindwave",position:[40,0,-40]})]})};export{H as default};
