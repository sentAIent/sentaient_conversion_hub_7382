import{r as a,j as e}from"./vendor-BzLdAYPj.js";import{al as v,ae as p,i as u,aH as f,h as s,D as m}from"./three-D_F4ECz6.js";import{T as l}from"./Text-B1jZKViU.js";import{aR as c}from"./AskMayaConcierge-CvT7miP_.js";import"./preload-helper-CS1eXPs2.js";const h=({position:o})=>{const t=a.useRef(),r=a.useMemo(()=>({uTime:{value:0},uColor:{value:new s("#00ffff")}}),[]);return c(i=>{t.current&&(t.current.uniforms.uTime.value=i.clock.elapsedTime)}),e.jsxs("mesh",{position:o,children:[e.jsx("cylinderGeometry",{args:[400,400,4e3,64,1,!0,Math.PI,Math.PI]}),e.jsx("shaderMaterial",{ref:t,transparent:!0,side:m,blending:f,depthWrite:!1,uniforms:r,vertexShader:`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,fragmentShader:`
          uniform float uTime;
          uniform vec3 uColor;
          varying vec2 vUv;
          
          float rand(vec2 co){
              return fract(sin(dot(co.xy ,vec2(12.9898,78.233))) * 43758.5453);
          }
          
          void main() {
            // Divide into vertical strips
            float stripX = floor(vUv.x * 80.0);
            
            // Each strip has a slightly different offset and speed
            float stripOffset = rand(vec2(stripX, 0.0)) * 100.0;
            float stripSpeed = 3.0 + rand(vec2(stripX, 1.0)) * 2.0;
            
            // Flow DOWN: vUv.y * freq + uTime * speed
            float yPos = vUv.y * 30.0 + (uTime * stripSpeed);
            
            // Create the falling water streaks
            float streak = sin(yPos + stripOffset);
            streak = smoothstep(0.5, 1.0, streak);
            
            // Fade out the edges horizontally
            float edgeFade = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
            
            // Fade out at the bottom where it hits the ocean
            float bottomFade = smoothstep(0.0, 0.2, vUv.y);
            
            float alpha = streak * edgeFade * bottomFade * 0.9;
            
            // Add a bright highlight to the core of the streaks
            vec3 finalColor = mix(uColor, vec3(1.0, 1.0, 1.0), streak * 0.5);
            
            gl_FragColor = vec4(finalColor, alpha);
          }
        `})]})},g=()=>{const o=a.useRef(),t=a.useMemo(()=>({uTime:{value:0},uColor:{value:new s("#0044ff")},uHighlight:{value:new s("#00ffff")}}),[]);return c(r=>{o.current&&(o.current.uniforms.uTime.value=r.clock.elapsedTime)}),e.jsxs("mesh",{position:[0,-200,0],rotation:[-Math.PI/2,0,0],children:[e.jsx("planeGeometry",{args:[8e3,8e3,128,128]}),e.jsx("shaderMaterial",{ref:o,transparent:!0,wireframe:!0,uniforms:t,vertexShader:`
          uniform float uTime;
          varying vec2 vUv;
          varying float vElevation;
          
          void main() {
            vUv = uv;
            vec3 pos = position;
            
            // Gentle ocean rolling waves
            float elevation = sin(pos.x * 0.005 + uTime * 0.5) * 50.0 
                            + sin(pos.y * 0.005 + uTime * 0.3) * 50.0;
                            
            // Massive ripple around the waterfall impact zone (assumed at 0,0)
            float dist = length(pos.xy);
            float ripple = sin(dist * 0.02 - uTime * 5.0) * 40.0;
            float rippleFade = smoothstep(1500.0, 200.0, dist); // Only near center
            
            pos.z += elevation + (ripple * rippleFade);
            vElevation = pos.z;
            
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,fragmentShader:`
          uniform vec3 uColor;
          uniform vec3 uHighlight;
          varying vec2 vUv;
          varying float vElevation;
          
          void main() {
            float mixFactor = smoothstep(-50.0, 50.0, vElevation);
            vec3 color = mix(uColor, uHighlight, mixFactor);
            
            float dist = length(vUv - 0.5);
            float fade = smoothstep(0.5, 0.2, dist);
            
            gl_FragColor = vec4(color, fade * 0.6);
          }
        `})]})},F=({position:o,rotation:t,visible:r})=>{const[i,d]=a.useState(null);return a.useEffect(()=>{new v().load("/cloveh2o_logo.png?v=2",n=>{n.colorSpace=p,d(n)})},[]),r?e.jsxs("group",{visible:r,position:o,rotation:t,children:[e.jsxs("mesh",{children:[e.jsx("sphereGeometry",{args:[4e3,32,32]}),e.jsx("meshBasicMaterial",{color:"#000511",side:u})]}),e.jsx(g,{}),e.jsx(h,{position:[0,1800,-800]}),e.jsx("ambientLight",{intensity:.5,color:"#00aaff"}),e.jsx("pointLight",{color:"#00ffff",intensity:4,distance:3e3,position:[0,500,-500]}),e.jsxs("group",{position:[0,260,-400],children:[i&&e.jsxs("mesh",{position:[0,120,0],children:[e.jsx("planeGeometry",{args:[120,120]}),e.jsx("meshBasicMaterial",{map:i,transparent:!0,depthWrite:!1,blending:f})]}),e.jsx(l,{font:"/fonts/Roboto.woff",fallbackFonts:[],position:[0,4,0],fontSize:56,color:"#ffffff",outlineWidth:1.8,outlineColor:"#0044aa",anchorX:"center",anchorY:"middle",letterSpacing:.1,children:"CLOVEH2O"}),e.jsx(l,{font:"/fonts/Roboto.woff",fallbackFonts:[],position:[0,-92,0],fontSize:46,lineHeight:1.2,maxWidth:1100,textAlign:"center",color:"#00ffff",outlineWidth:1.8,outlineColor:"#001833",anchorX:"center",anchorY:"middle",letterSpacing:.08,children:`BOTANICAL WELLNESS &
FUNCTIONAL HYDRATION`})]})]}):null};export{F as default};
