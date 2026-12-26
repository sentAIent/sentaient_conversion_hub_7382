import{r as o,j as t}from"./vendor-BzLdAYPj.js";import{aH as m,i as d}from"./three-mXXABX5s.js";import{aJ as c}from"./AskMayaConcierge-CLpbs85s.js";import"./preload-helper-CS1eXPs2.js";const f=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,u=`
  varying vec2 vUv;
  uniform float uTime;
  
  float rand(vec2 co) {
    return fract(sin(dot(co.xy ,vec2(12.9898,78.233))) * 43758.5453);
  }

  void main() {
    float numStreaks = 220.0;
    float streakId = floor(vUv.x * numStreaks);
    
    float offset = rand(vec2(streakId, 1.0)) * 100.0;
    float speed = 25.0 + rand(vec2(streakId, 2.0)) * 35.0;
    
    float y = fract(vUv.y * 6.0 + uTime * speed + offset);
    float streakIntensity = smoothstep(0.78, 1.0, y) * smoothstep(1.0, 0.98, y);
    
    float visibility = step(0.45, rand(vec2(streakId, 3.0)));
    streakIntensity *= visibility;
    
    vec3 baseColor = vec3(0.04, 0.08, 0.22); // Deep audio void
    vec3 streakColor = mix(vec3(0.2, 0.85, 1.0), vec3(1.0, 0.3, 0.9), sin(uTime + vUv.x * 6.28) * 0.5 + 0.5);
    
    vec3 finalColor = baseColor + streakColor * streakIntensity * 4.0;
    
    float alpha = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.85, vUv.y) * (streakIntensity * 0.8 + 0.2);
    gl_FragColor = vec4(finalColor, alpha);
  }
`,k=({position:s=[0,-4e3,-5e3],rotation:i=[Math.PI/2,0,0],length:n=3200,radius:r=220,visible:a=!0})=>{const e=o.useRef(),v=o.useMemo(()=>({uTime:{value:0}}),[]);return c(l=>{e.current&&a&&(e.current.uniforms.uTime.value=l.clock.getElapsedTime())}),t.jsxs("mesh",{position:s,rotation:i,visible:a,children:[t.jsx("cylinderGeometry",{args:[r,r,n,48,1,!0]}),t.jsx("shaderMaterial",{ref:e,vertexShader:f,fragmentShader:u,uniforms:v,side:d,transparent:!0,blending:m,depthWrite:!1})]})};export{k as default};
