import{r as a,j as e}from"./vendor-BzLdAYPj.js";import{al as j,ae as S,as as u,aH as v,D as y,a5 as w}from"./three-mXXABX5s.js";import{aL as I,aJ as M}from"./AskMayaConcierge-Di7YdlzK.js";import{F as R}from"./Float-DQc94JY3.js";import{T as G}from"./Text-rdM2U4fC.js";import"./preload-helper-CS1eXPs2.js";const U=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,P=`
  varying vec2 vUv;
  uniform float uTime;
  uniform float uSpeed;
  uniform float uCols;
  uniform float uRows;
  uniform sampler2D uAtlas;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    float cols = uCols;
    float rows = uRows;
    
    float colId = floor(vUv.x * cols);
    float rowId = floor(vUv.y * rows);
    
    float colHash = hash(vec2(colId, 37.19));
    float speed = (0.75 + colHash * 0.65) * uSpeed;
    
    // Genuine Downward Streaming Motion:
    // As uTime increases, characters physically flow downward from top (vUv.y = 1.0) to bottom (vUv.y = 0.0)
    float flow = uTime * speed * 6.0;
    float streamY = vUv.y * rows + flow;
    float charRow = floor(streamY);
    float charUvY = fract(streamY);
    
    // Periodic raindrop drops cascading down each column
    float dropPeriod = 24.0;
    float dropPhase = fract((streamY + colHash * 50.0) / dropPeriod);
    
    // Leading tip: white-hot phosphor glyph
    float head = smoothstep(0.065, 0.0, dropPhase);
    // Trailing stream: iconic phosphorescent green decay behind the falling head
    float tail = (dropPhase < 0.75) ? pow(1.0 - (dropPhase / 0.75), 1.9) : 0.0;
    float intensity = head * 2.8 + tail * 1.5;
    
    // Dynamic Katakana character selection that mutates as it falls
    float charMutate = floor(uTime * 1.25 + colHash * 10.0);
    float charIndex = floor(hash(vec2(colId, charRow + charMutate * 0.05)) * 64.0);
    
    vec2 cellUv = vec2(fract(vUv.x * cols), charUvY);
    float c = mod(charIndex, 8.0);
    float r = floor(charIndex / 8.0);
    vec2 atlasUv = vec2((c + cellUv.x) / 8.0, (7.0 - r + cellUv.y) / 8.0);
    
    float glyphAlpha = texture2D(uAtlas, atlasUv).r;
    
    // Color: White-hot leading glyph fading into iconic Matrix phosphorescent green
    vec3 headColor = vec3(1.0, 1.0, 1.0);
    vec3 tailColor = mix(vec3(0.0, 0.4, 0.12), vec3(0.0, 1.0, 0.45), tail);
    vec3 rgb = mix(tailColor, headColor, head);
    
    // Smooth boundary fade for curtains
    float edgeFade = smoothstep(0.0, 0.05, vUv.x) * smoothstep(1.0, 0.95, vUv.x)
                   * smoothstep(0.0, 0.05, vUv.y) * smoothstep(1.0, 0.95, vUv.y);
                   
    float alpha = glyphAlpha * intensity * edgeFade;
    
    if (alpha < 0.02) discard;
    
    gl_FragColor = vec4(rgb, alpha * 0.98);
  }
`;function T(){const f=document.createElement("canvas");f.width=512,f.height=512;const o=f.getContext("2d");o.fillStyle="#000000",o.fillRect(0,0,512,512);const n="アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンガギグゲゴザジズゼゾダヂヅデドバビブ",r=8,d=8,l=512/r,h=512/d;o.fillStyle="#ffffff",o.font='bold 36px "Hiragino Kaku Gothic ProN", "ヒラギノ角ゴ ProN W6", "Meiryo", "Yu Gothic", "MS Gothic", -apple-system, sans-serif',o.textAlign="center",o.textBaseline="middle";for(let c=0;c<64;c++){const m=n[c%n.length],x=c%r,g=Math.floor(c/r);o.fillText(m,x*l+l/2,g*h+h/2)}const i=new w(f);return i.minFilter=u,i.magFilter=u,i}function F({pos:f,rot:o,scale:n,cols:r=32,rows:d=44,speedMult:l=1,atlasTexture:h}){const i=a.useRef(),c=a.useMemo(()=>({uTime:{value:0},uSpeed:{value:l},uCols:{value:r},uRows:{value:d},uAtlas:{value:h}}),[l,r,d,h]);return M(m=>{i.current&&(i.current.uniforms.uTime.value=m.clock.getElapsedTime())}),e.jsxs("mesh",{position:f,rotation:o,scale:n,children:[e.jsx("planeGeometry",{args:[1,1]}),e.jsx("shaderMaterial",{ref:i,vertexShader:U,fragmentShader:P,uniforms:c,transparent:!0,side:y,blending:v,depthWrite:!1})]})}function k({position:f,visible:o}){const n=a.useRef(),r=a.useRef(),d=a.useRef(),l=a.useRef(),h=a.useRef(),i=a.useRef(),c=I(j,"/matrix_logo_bright.png");c.colorSpace=S;const m=a.useMemo(()=>{let s;try{s=new j().load("/matrix_katakana_atlas_v2.png",p=>{p.minFilter=u,p.magFilter=u,p.needsUpdate=!0}),s.minFilter=u,s.magFilter=u}catch{s=T()}return s},[]);a.useEffect(()=>()=>{m?.dispose()},[m]);const x=a.useMemo(()=>[{pos:[0,180,-960],rot:[0,0,0],scale:[4600,1800,1],cols:140,rows:56,speedMult:1.05},{pos:[0,260,-1350],rot:[0,0,0],scale:[5800,2400,1],cols:180,rows:64,speedMult:.85},{pos:[-1450,180,-800],rot:[0,Math.PI/4.5,0],scale:[1800,1800,1],cols:56,rows:54,speedMult:1.15},{pos:[1450,180,-800],rot:[0,-Math.PI/4.5,0],scale:[1800,1800,1],cols:56,rows:54,speedMult:1.15},{pos:[-980,120,-550],rot:[0,Math.PI/7,0],scale:[950,1400,1],cols:32,rows:44,speedMult:1.25},{pos:[980,120,-550],rot:[0,-Math.PI/7,0],scale:[950,1400,1],cols:32,rows:44,speedMult:1.25},{pos:[0,850,-850],rot:[-Math.PI/2.6,0,0],scale:[3800,1500,1],cols:110,rows:44,speedMult:.95}],[]),g=a.useMemo(()=>[{pos:[-1500,220,-700],size:[140,900,140]},{pos:[1500,220,-700],size:[140,900,140]},{pos:[-1650,300,-980],size:[180,1100,180]},{pos:[1650,300,-980],size:[180,1100,180]}],[]);return M(s=>{if(!o)return;const t=s.clock.getElapsedTime();if(n.current&&(n.current.rotation.y=t*.18,n.current.rotation.x=Math.sin(t*.4)*.08,n.current.position.y=85+Math.sin(t*1.6)*7),r.current){r.current.rotation.y=-t*.45,r.current.rotation.z=t*.3;const p=1+Math.sin(t*3.2)*.14;r.current.scale.set(p,p,p)}d.current&&(d.current.rotation.y=t*.22),l.current&&(l.current.rotation.x=t*.15,l.current.rotation.z=t*.12),h.current&&(h.current.rotation.y=-t*.18),i.current&&(i.current.rotation.z=t*.06)}),o?e.jsxs("group",{position:f,children:[e.jsx("ambientLight",{intensity:.45,color:"#001408"}),e.jsx("directionalLight",{position:[0,900,-200],intensity:4,color:"#00ff66"}),e.jsx("directionalLight",{position:[-600,400,300],intensity:2,color:"#00e5ff"}),e.jsx("pointLight",{position:[0,100,-750],intensity:28,distance:1600,color:"#00ff66"}),e.jsx("pointLight",{position:[0,-180,-750],intensity:14,distance:1e3,color:"#00e5ff"}),e.jsxs("mesh",{position:[0,-220,-700],rotation:[-Math.PI/2,0,0],children:[e.jsx("planeGeometry",{args:[4200,4200,32,32]}),e.jsx("meshStandardMaterial",{color:"#020804",roughness:.1,metalness:.94})]}),[-300,-150,0,150,300].map((s,t)=>e.jsxs("mesh",{position:[s,-218,-700],rotation:[-Math.PI/2,0,0],children:[e.jsx("planeGeometry",{args:[t===2?8:3,3800]}),e.jsx("meshBasicMaterial",{color:t===2?"#00ff66":"#00f0ff",transparent:!0,opacity:.5})]},t)),x.map((s,t)=>e.jsx(F,{pos:s.pos,rot:s.rot,scale:s.scale,cols:s.cols,rows:s.rows,speedMult:s.speedMult,atlasTexture:m},t)),g.map((s,t)=>e.jsxs("group",{position:s.pos,children:[e.jsxs("mesh",{position:[0,0,0],children:[e.jsx("boxGeometry",{args:s.size}),e.jsx("meshStandardMaterial",{color:"#030d06",metalness:.94,roughness:.16})]}),e.jsxs("mesh",{position:[0,0,s.size[2]/2+2],children:[e.jsx("planeGeometry",{args:[12,s.size[1]*.92]}),e.jsx("meshBasicMaterial",{color:"#00ff66",transparent:!0,opacity:.75})]}),e.jsxs("mesh",{position:[0,s.size[1]/2+20,0],children:[e.jsx("sphereGeometry",{args:[10,24,24]}),e.jsx("meshStandardMaterial",{color:"#00ff66",emissive:"#00ff66",emissiveIntensity:3.5})]}),e.jsx("pointLight",{position:[0,s.size[1]/2+25,0],color:"#00ff66",intensity:5,distance:220})]},t)),e.jsxs("group",{position:[0,0,-750],children:[e.jsxs("mesh",{position:[0,-200,0],children:[e.jsx("cylinderGeometry",{args:[160,180,40,8]}),e.jsx("meshStandardMaterial",{color:"#020a04",metalness:.95,roughness:.12})]}),e.jsxs("mesh",{position:[0,-170,0],children:[e.jsx("cylinderGeometry",{args:[120,140,30,8]}),e.jsx("meshStandardMaterial",{color:"#031206",metalness:.92,roughness:.15})]}),e.jsxs("mesh",{ref:i,position:[0,-150,0],rotation:[-Math.PI/2,0,0],children:[e.jsx("ringGeometry",{args:[70,220,64]}),e.jsx("meshBasicMaterial",{color:"#00ff88",transparent:!0,opacity:.25,side:y,blending:v})]}),e.jsxs("group",{ref:n,position:[0,85,0],children:[e.jsxs("mesh",{children:[e.jsx("icosahedronGeometry",{args:[52,0]}),e.jsx("meshStandardMaterial",{color:"#021c09",metalness:.95,roughness:.08,emissive:"#004416",emissiveIntensity:1.4,transparent:!0,opacity:.88})]}),e.jsxs("mesh",{children:[e.jsx("octahedronGeometry",{args:[42,0]}),e.jsx("meshStandardMaterial",{color:"#00ff66",emissive:"#00ff44",emissiveIntensity:2.2,metalness:.9,roughness:.12,wireframe:!1})]}),e.jsxs("mesh",{ref:r,children:[e.jsx("sphereGeometry",{args:[22,32,32]}),e.jsx("meshStandardMaterial",{color:"#ffffff",emissive:"#00ff66",emissiveIntensity:4.5})]}),e.jsx("pointLight",{color:"#00ff66",intensity:20,distance:650}),e.jsx("group",{ref:d,children:e.jsxs("mesh",{children:[e.jsx("torusGeometry",{args:[130,1.4,16,96]}),e.jsx("meshStandardMaterial",{color:"#051408",emissive:"#00ff66",emissiveIntensity:2.2,metalness:.95,roughness:.1})]})}),e.jsx("group",{ref:l,rotation:[Math.PI/4,0,0],children:e.jsxs("mesh",{children:[e.jsx("torusGeometry",{args:[160,1.2,16,96]}),e.jsx("meshStandardMaterial",{color:"#041208",emissive:"#00e5ff",emissiveIntensity:2,metalness:.95,roughness:.1})]})}),e.jsx("group",{ref:h,children:e.jsxs("mesh",{rotation:[Math.PI/2,0,0],children:[e.jsx("torusGeometry",{args:[190,1,16,96]}),e.jsx("meshStandardMaterial",{color:"#030f06",emissive:"#00ff66",emissiveIntensity:1.8,metalness:.95,roughness:.1})]})})]})]}),e.jsxs("group",{position:[0,480,-750],children:[e.jsx(R,{speed:1.8,rotationIntensity:.04,floatIntensity:.3,children:e.jsxs("mesh",{position:[0,36,0],children:[e.jsx("planeGeometry",{args:[260,62]}),e.jsx("meshBasicMaterial",{map:c,transparent:!0,depthWrite:!1,blending:v})]})}),e.jsx(G,{font:"/fonts/Roboto.woff",fallbackFonts:[],position:[0,-82,0],fontSize:48,lineHeight:1.2,textAlign:"center",color:"#ffffff",anchorX:"center",anchorY:"middle",outlineWidth:2.4,outlineColor:"#022c22",letterSpacing:.08,children:`AUTONOMOUS AI SOFTWARE
ENGINEERING LAB`})]})]}):null}export{k as default};
