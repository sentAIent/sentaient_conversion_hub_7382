import{k as d,j as t}from"./vendor-B4wE5ZuQ.js";import{aH as b,au as _,a as L,o as x,Z as y,u as C,B as k,at as M,ad as A,E as z,aR as F}from"./three-BIE7MyGi.js";import{u as g}from"./index-C4ryXNhR.js";import{ey as f,eD as B}from"./AskMayaConcierge-DiovAqHI.js";import{B as R}from"./Billboard-Dj7jJQ06.js";import{H as W}from"./HologramGuide-Ba_4PLo-.js";import{T}from"./Text-1Lh3BXCU.js";import"./Header-DxJ6GwSP.js";import"./main-DoRPrCHQ.js";import"./preload-helper-CS1eXPs2.js";import"./index--c1jue3W.js";import"./shopping-bag-ITdGEB4S.js";import"./bell-CEl3IoYJ.js";import"./share-2-BJZKUwY-.js";import"./circle-check-BQkcvZli.js";import"./pen-line-DgHAgH6F.js";import"./user-check-C3De4xdm.js";import"./tag-CBjJr4ld.js";import"./user-round-CkFwjZoZ.js";import"./plus-D-iU5pAB.js";import"./refresh-cw-B_liBycy.js";import"./shield-check-CIV0oq4I.js";import"./wand-sparkles-D07cpq2U.js";import"./framer-motion-3YbzJ5vp.js";import"./constants-F8QRk-qn.js";const D=({position:e})=>{const r=d.useRef();g();const[o,a]=d.useState(null);return d.useEffect(()=>{new b().load("/assets/images/digital_fire.jpg",i=>{i.colorSpace=_,a(i)})},[]),f(i=>{if(r.current){const s=window.icebreakerThaw||0;r.current.material.opacity=s*.9;const u=1+Math.sin(i.clock.elapsedTime*5)*.1;r.current.scale.setScalar(u)}}),o?t.jsx("group",{position:e,children:t.jsx(R,{follow:!0,lockX:!1,lockY:!1,lockZ:!1,children:t.jsxs("mesh",{ref:r,position:[0,20,0],children:[t.jsx("planeGeometry",{args:[40,40]}),t.jsx("meshBasicMaterial",{map:o,transparent:!0,opacity:0,depthWrite:!1,blending:L})]})})}):null},G=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,O=`
  varying vec2 vUv;
  uniform float uState; // 0.0 = isolated, 1.0 = party
  uniform vec3 uIsolatedColor;
  uniform vec3 uPartyColor;
  uniform float uTime;
  uniform float uSeed;

  // Signed distance to a capsule (line segment with radius)
  float sdCapsule(vec2 p, vec2 a, vec2 b, float r) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp( dot(pa,ba)/dot(ba,ba), 0.0, 1.0 );
    return length( pa - ba*h ) - r;
  }
  
  // Signed distance to a circle
  float sdCircle(vec2 p, vec2 c, float r) {
    return length(p - c) - r;
  }

  void main() {
    vec2 uv = vUv;
    
    // Base animation speeds
    float t = uTime * 2.0 + uSeed * 10.0;
    
    // --- Body Parts ---
    // Head
    vec2 headPos = vec2(0.5, 0.85);
    
    // Spine
    vec2 spineTop = vec2(0.5, 0.7);
    vec2 spineBot = vec2(0.5, 0.4);
    
    // Arms (Dynamic based on state)
    // Isolated: Arms down, close to body
    vec2 armL_Iso = vec2(0.4, 0.45);
    vec2 armR_Iso = vec2(0.6, 0.45);
    
    // Party: Arms waving up in the air
    float waveL = sin(t * 3.0) * 0.1;
    float waveR = cos(t * 3.1) * 0.1;
    vec2 armL_Party = vec2(0.2, 0.8 + waveL);
    vec2 armR_Party = vec2(0.8, 0.8 + waveR);
    
    // Interpolate arm targets based on uState
    vec2 armL_Target = mix(armL_Iso, armL_Party, uState);
    vec2 armR_Target = mix(armR_Iso, armR_Party, uState);
    
    // Legs
    // Isolated: Standing still
    vec2 legL_Iso = vec2(0.45, 0.05);
    vec2 legR_Iso = vec2(0.55, 0.05);
    
    // Party: Dancing/jumping
    float jumpL = max(0.0, sin(t * 4.0)) * 0.1;
    float jumpR = max(0.0, cos(t * 4.0)) * 0.1;
    vec2 legL_Party = vec2(0.35, 0.1 + jumpL);
    vec2 legR_Party = vec2(0.65, 0.1 + jumpR);
    
    vec2 legL_Target = mix(legL_Iso, legL_Party, uState);
    vec2 legR_Target = mix(legR_Iso, legR_Party, uState);
    
    // Calculate distances
    float dHead = sdCircle(uv, headPos, 0.08);
    float dSpine = sdCapsule(uv, spineTop, spineBot, 0.07);
    float dArmL = sdCapsule(uv, spineTop, armL_Target, 0.04);
    float dArmR = sdCapsule(uv, spineTop, armR_Target, 0.04);
    float dLegL = sdCapsule(uv, spineBot, legL_Target, 0.05);
    float dLegR = sdCapsule(uv, spineBot, legR_Target, 0.05);
    
    // Union all parts
    float d = min(dHead, min(dSpine, min(dArmL, min(dArmR, min(dLegL, dLegR)))));
    
    // Anti-aliased alpha
    float alpha = smoothstep(0.01, -0.01, d);
    
    if (alpha <= 0.0) discard;
    
    // Color transition
    vec3 finalColor = mix(uIsolatedColor, uPartyColor, uState);
    
    // Add subtle hologram glow
    float glow = 0.8 + 0.2 * sin(t * 5.0);
    
    gl_FragColor = vec4(finalColor * glow, alpha);
  }
`,H=({position:e,angle:r,delay:o})=>{const a=d.useRef(),i=d.useRef();g();const s=d.useMemo(()=>({uState:{value:0},uTime:{value:0},uSeed:{value:Math.random()},uIsolatedColor:{value:new x("#44aaff")},uPartyColor:{value:new x("#ff8844")}}),[]);return f(u=>{if(!a.current||!i.current)return;s.uTime.value=u.clock.elapsedTime;const w=window.icebreakerThaw||0,l=y.clamp((w-o)*2,0,1);s.uState.value=l;const c=Math.sin(u.clock.elapsedTime*8+o*10)*l;if(a.current.position.y=e[1]+(c>0?c*2:0)+15,l>0){const n=0-e[0],m=0-(e[2]- -200),p=Math.sqrt(n*n+m*m)||1;a.current.position.x=e[0]+n/p*(l*20),a.current.position.z=e[2]+m/p*(l*20)}else a.current.position.x=e[0],a.current.position.z=e[2]}),t.jsx("group",{ref:a,position:[e[0],e[1]+15,e[2]],children:t.jsx(R,{follow:!0,lockX:!1,lockY:!1,lockZ:!1,children:t.jsxs("mesh",{children:[t.jsx("planeGeometry",{args:[20,30]}),t.jsx("shaderMaterial",{ref:i,vertexShader:G,fragmentShader:O,uniforms:s,transparent:!0,side:C,depthWrite:!1})]})})})},U=({position:e})=>{const o=d.useMemo(()=>{const a=[];for(let i=0;i<60;i++){const s=Math.random()*Math.PI*2,u=30+Math.random()*80;a.push({position:[e[0]+Math.cos(s)*u,e[1],e[2]+Math.sin(s)*u],angle:s,delay:Math.random()*.5})}return a},[60,e]);return t.jsx("group",{children:o.map((a,i)=>t.jsx(H,{...a},i))})},q=({position:e})=>{const r=d.useRef(),[o,a]=d.useState(null);return g(),d.useEffect(()=>{new b().load("/icebreaker_logo.png",i=>{i.colorSpace=_,a(i)})},[]),f(i=>{if(r.current&&(r.current.rotation.y=i.clock.elapsedTime*.5,r.current.position.y=e[1]+Math.sin(i.clock.elapsedTime*2)*5,r.current.material)){const s=window.icebreakerThaw||0;r.current.material.opacity=s*.9,r.current.scale.setScalar(.01+s)}}),o?t.jsxs("mesh",{ref:r,position:e,children:[t.jsx("planeGeometry",{args:[40,40]}),t.jsx("meshBasicMaterial",{map:o,transparent:!0,opacity:0,depthWrite:!1,side:C,toneMapped:!1})]}):null},V=({numTrees:e=30,radius:r=50,centerZ:o=-500})=>{const a=d.useRef(),i=d.useRef();g();const s=d.useMemo(()=>new A,[]),u=d.useMemo(()=>{const w=[];for(let l=0;l<e;l++){const c=l/e*Math.PI*2+Math.random()*.5,n=r+Math.random()*20;w.push({position:new F(Math.cos(c)*n,-18,Math.sin(c)*n+o),rotation:new z(0,c+Math.PI/2,Math.random()*.2),scale:.5+Math.random()*.5,delay:Math.random()*.5})}return w},[e,r,o]);return f(()=>{if(!a.current||!i.current)return;const w=window.icebreakerThaw||0;for(let l=0;l<e;l++){const c=u[l],n=Math.max(0,(w-c.delay)*2),m=y.clamp(n,0,1)*c.scale;s.position.copy(c.position),s.rotation.copy(c.rotation),s.scale.setScalar(m),s.updateMatrix(),a.current.setMatrixAt(l,s.matrix),s.position.y+=18*m,s.updateMatrix(),i.current.setMatrixAt(l,s.matrix)}a.current.instanceMatrix.needsUpdate=!0,i.current.instanceMatrix.needsUpdate=!0}),t.jsxs("group",{children:[t.jsxs("instancedMesh",{ref:a,args:[null,null,e],children:[t.jsx("cylinderGeometry",{args:[.5,1,20,8]}),t.jsx("meshStandardMaterial",{color:"#8B4513",roughness:.9})]}),t.jsxs("instancedMesh",{ref:i,args:[null,null,e],children:[t.jsx("sphereGeometry",{args:[8,4,4]}),t.jsx("meshStandardMaterial",{color:"#228B22",roughness:.8})]})]})},S=`
  uniform float uThaw;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vPosition;
  
  void main() {
    vUv = uv;
    vec3 pos = position;
    
    // In Three.js CylinderGeometry with rotation=[Math.PI/2, 0, 0]:
    // pos.y is length along the tunnel (World Z)
    // pos.x is cross-section width (World X)
    // pos.z is cross-section height (World Y = -pos.z)
    // Ceiling: pos.z = -120 (World Y = +120)
    // Floor level: World Y = -20 (pos.z = +20)
    
    float angle = atan(-pos.z, pos.x);
    
    // Organic drooping waves along the ceiling and walls
    float droop = sin(angle * 6.0 + uTime * 2.5) * 0.5 + 0.5;
    droop += sin(pos.y * 0.04 + uTime * 1.5) * 0.3;
    
    // Thermal downward melt displacement
    float meltDisplacement = uThaw * 260.0 * (0.6 + droop * 0.4);
    pos.z += meltDisplacement;
    
    // Pool outwards upon hitting ground level (pos.z = 22.0)
    if (pos.z > 22.0) {
      float puddleSpread = (pos.z - 22.0) * 0.4 * uThaw;
      pos.x += sign(pos.x + 0.0001) * puddleSpread;
      pos.z = 22.0;
    }
    
    vPosition = pos;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`,j=`
  uniform sampler2D tMap;
  uniform float uThaw;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vPosition;
  
  void main() {
    // Distort UVs as ice melts into sliding water drips
    vec2 uv = vUv;
    uv.y -= uThaw * 0.35 + sin(uv.x * 20.0 + uTime * 2.0) * 0.02 * uThaw;
    
    vec4 texColor = texture2D(tMap, uv);
    
    // Glistening transition from cold frost blue to melting aqua liquid
    vec3 iceColor = texColor.rgb;
    vec3 liquidMelt = vec3(0.12, 0.88, 0.96);
    vec3 finalColor = mix(iceColor, liquidMelt, clamp(uThaw * 1.4, 0.0, 1.0));
    
    // Shimmering drips of melting water
    float dripShimmer = sin(uv.y * 60.0 - uTime * 6.0) * 0.5 + 0.5;
    finalColor += vec3(0.3, 0.7, 1.0) * (dripShimmer * uThaw * 0.6);
    
    // Dissolve & evaporate after visible melting & dripping:
    float dissolve = 1.0 - smoothstep(0.45, 0.98, uThaw);
    
    if (dissolve < 0.01) {
      discard;
    }
    
    gl_FragColor = vec4(finalColor, dissolve);
  }
`,Y=({startZ:e,endZ:r})=>{const o=d.useRef(),a=d.useRef(),i=d.useRef(),[s,u]=d.useState(null),w=Math.abs(r-e),l=(e+r)/2,c=d.useMemo(()=>({tMap:{value:null},uThaw:{value:0},uTime:{value:0}}),[]);return d.useEffect(()=>{new b().load("/assets/images/ice_cavern.jpg",n=>{n.wrapS=M,n.wrapT=M,n.repeat.set(4,2),n.colorSpace=_,u(n),c.tMap.value=n})},[c]),f(n=>{const m=window.icebreakerThaw||0;o.current&&(o.current.visible=m<.99),a.current&&(a.current.visible=m<.99),i.current&&(c.uThaw.value=m,c.uTime.value=n.clock.elapsedTime)}),s?t.jsxs("group",{children:[t.jsxs("mesh",{ref:o,position:[0,0,l],rotation:[Math.PI/2,0,0],children:[t.jsx("cylinderGeometry",{args:[120,120,w,128,128,!0]}),t.jsx("shaderMaterial",{ref:i,vertexShader:S,fragmentShader:j,uniforms:c,transparent:!0,depthWrite:!1,side:k})]}),t.jsxs("mesh",{ref:a,position:[0,0,1300],rotation:[Math.PI/2,0,0],children:[t.jsx("sphereGeometry",{args:[120,64,64]}),t.jsx("shaderMaterial",{vertexShader:S,fragmentShader:j,uniforms:c,transparent:!0,depthWrite:!1,side:k})]})]}):null},Z=({position:e})=>{const r=d.useRef();return f(o=>{if(r.current){const a=window.icebreakerThaw||0,i=y.lerp(.01,50,Math.pow(a,2));r.current.scale.setScalar(i),r.current.visible=a>0}}),t.jsxs("mesh",{ref:r,position:[e[0],e[1]+1,e[2]],rotation:[-Math.PI/2,0,0],children:[t.jsx("circleGeometry",{args:[20,64]}),t.jsx("meshStandardMaterial",{color:"#00ffff",emissive:"#00ff66",emissiveIntensity:.5,roughness:.1,metalness:.2})]})},N=({position:e})=>{const r=d.useRef();return f(o=>{if(r.current){const a=window.icebreakerThaw||0;r.current.scale.setScalar(a>0?1:.001)}}),t.jsxs("mesh",{ref:r,position:[e[0],e[1]+1.5,e[2]],rotation:[-Math.PI/2,0,0],children:[t.jsx("circleGeometry",{args:[96,64]}),t.jsx("meshStandardMaterial",{color:"#e5d0a1",roughness:.9})]})},X=({position:e})=>{const r=d.useRef(),o=d.useRef();return f(()=>{const a=window.icebreakerThaw||0;r.current&&(r.current.visible=a<.98),o.current&&(o.current.opacity=Math.max(0,1-Math.pow(a,2)),o.current.transparent=!0,o.current.depthWrite=a<.05)}),t.jsxs("mesh",{ref:r,rotation:[-Math.PI/2,0,0],position:e,children:[t.jsx("planeGeometry",{args:[1e3,3e3]}),t.jsx("meshStandardMaterial",{ref:o,color:"#001133",roughness:.1,metalness:.8})]})},K=({centerZ:e})=>{const r=d.useRef(),o=d.useRef(),a=d.useMemo(()=>({uColorBottom:{value:new x("#ffaa55")},uColorTop:{value:new x("#00f3ff")},uOpacity:{value:0}}),[]);return f(()=>{const i=window.icebreakerThaw||0;r.current&&(r.current.uniforms.uOpacity.value=i),o.current&&(o.current.intensity=i*.6)}),t.jsxs("group",{children:[t.jsxs("mesh",{scale:2e3,children:[t.jsx("sphereGeometry",{args:[1,32,32]}),t.jsx("shaderMaterial",{ref:r,side:k,transparent:!0,depthWrite:!1,uniforms:a,vertexShader:`
            varying vec3 vPosition;
            void main() {
              vPosition = position;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,fragmentShader:`
            uniform vec3 uColorBottom;
            uniform vec3 uColorTop;
            uniform float uOpacity;
            varying vec3 vPosition;
            void main() {
              // Normalize local Y position to create a gradient
              float h = normalize(vPosition).y;
              // Map h from [-1, 1] to [0, 1], focusing the gradient on the horizon
              float mixVal = smoothstep(-0.2, 0.5, h);
              vec3 finalColor = mix(uColorBottom, uColorTop, mixVal);
              gl_FragColor = vec4(finalColor, uOpacity);
            }
          `})]}),t.jsx("directionalLight",{ref:o,position:[0,100,-2e3],color:"#ffaa55",intensity:0,castShadow:!0}),t.jsx("ambientLight",{intensity:.6,color:"#ffffff"})]})},E=e=>(e.cancelable&&e.preventDefault(),e.stopPropagation(),typeof e.stopImmediatePropagation=="function"&&e.stopImmediatePropagation(),!1);let v=!1;const J=()=>{if(typeof document>"u"||v)return;v=!0;let e=document.getElementById("icebreaker-input-lock");e||(e=document.createElement("div"),e.id="icebreaker-input-lock",e.style.position="fixed",e.style.top="0",e.style.left="0",e.style.width="100vw",e.style.height="100dvh",e.style.zIndex="999999",e.style.pointerEvents="all",e.style.cursor="wait",e.style.userSelect="none",e.style.touchAction="none",e.style.background="transparent",document.body.appendChild(e)),["wheel","touchmove","touchstart","touchend","pointerdown","pointermove","pointerup","mousedown","mousemove","mouseup","keydown"].forEach(o=>{window.addEventListener(o,E,{passive:!1,capture:!0})}),window._scrollEl&&(window._scrollEl.style.overflow="hidden")},h=()=>{if(typeof document>"u"||!v)return;v=!1;const e=document.getElementById("icebreaker-input-lock");e&&e.remove(),["wheel","touchmove","touchstart","touchend","pointerdown","pointermove","pointerup","mousedown","mousemove","mouseup","keydown"].forEach(o=>{window.removeEventListener(o,E,{capture:!0})}),window._scrollEl&&(window._scrollEl.style.overflow="auto")},P=e=>{if(window._icebreakerMeltState==="running"||window._icebreakerMeltState==="completed"){typeof e=="function"&&e();return}if(window._icebreakerMeltState="running",window._isWorldActionActive=!0,window.icebreakerThawLocked=!0,window._icebreakerLockCamera=!0,window.icebreakerThaw=0,window._icebreakerCam={active:!0,x:0,y:-3980,z:-1680,rx:0,ry:0},J(),window._scrollEl){const l=window._scrollEl.scrollHeight-window._scrollEl.clientHeight;l>0&&(window._scrollEl.scrollTop=.12*l)}const r=1400,o=2800,a=400,i=2200,s=performance.now(),u=l=>l<.5?4*l*l*l:1-Math.pow(-2*l+2,3)/2,w=l=>{if(window._icebreakerMeltState!=="running")return;if(window._isTransitActive&&window._currentStationIndex!==2){window.icebreakerThaw=1,window._icebreakerCam&&(window._icebreakerCam.active=!1,window._icebreakerCam=null),window._icebreakerMeltState="completed",window.icebreakerThawLocked=!1,window._icebreakerLockCamera=!1,window._isWorldActionActive=!1,h();return}const c=l-s;if(window._scrollEl&&!window._isTransitActive){const n=window._scrollEl.scrollHeight-window._scrollEl.clientHeight;if(n>0){let m=.12;if(c>r+o+a){const p=c-r-o-a,I=Math.min(1,p/i);m=.12+(.131-.12)*u(I)}window._scrollEl.scrollTop=m*n}}if(c<r)window.icebreakerThaw=0,window._icebreakerCam={active:!0,x:0,y:-3980,z:-1680,rx:0,ry:0},requestAnimationFrame(w);else if(c<r+o){const n=c-r,m=Math.min(1,n/o);window.icebreakerThaw=m*m*(3-2*m),window._icebreakerCam={active:!0,x:0,y:-3980,z:-1680,rx:0,ry:0},requestAnimationFrame(w)}else if(c<r+o+a)window.icebreakerThaw=1,window._icebreakerCam={active:!0,x:0,y:-3980,z:-1680,rx:0,ry:0},requestAnimationFrame(w);else if(c<r+o+a+i){window.icebreakerThaw=1;const n=c-r-o-a,m=Math.min(1,n/i),p=u(m);window._icebreakerCam={active:!0,x:0,y:-3980+140*p,z:-1680+-330*p,rx:0+(-.41-0)*p,ry:0},requestAnimationFrame(w)}else{if(window.icebreakerThaw=1,window._icebreakerCam&&(window._icebreakerCam.active=!1,window._icebreakerCam=null),window._icebreakerMeltState="completed",window.icebreakerThawLocked=!1,window._icebreakerLockCamera=!1,window._isWorldActionActive=!1,window._currentProgress=.135,window._scrollObj&&(window._scrollObj.offset=.135),window._scrollEl&&!window._isTransitActive){const n=window._scrollEl.scrollHeight-window._scrollEl.clientHeight;n>0&&(window._scrollEl.scrollTop=.135*n)}h(),typeof e=="function"&&e()}};requestAnimationFrame(w)};typeof window<"u"&&(window.triggerIcebreakerMelt=P);const Q=()=>{const e=g();return d.useEffect(()=>(window._icebreakerMeltState||(window._icebreakerMeltState="idle",window.icebreakerThaw=0),e?.el&&(window._scrollEl=e.el),()=>{h()}),[e]),f(()=>{e?.el&&!window._scrollEl&&(window._scrollEl=e.el);const r=window._isTransitActive&&window._warpProgress!==void 0?window._warpProgress:e.offset;v&&(window._isTransitActive||r<.11||r>.155)&&h(),!window.icebreakerThawLocked&&!window._icebreakerLockCamera&&window._icebreakerMeltState!=="running"&&r<.07&&(window._icebreakerMeltState!=="idle"||window.icebreakerThaw>0||window._icebreakerCam)&&(window._icebreakerMeltState="idle",window.icebreakerThaw=0,window.icebreakerThawLocked=!1,window._icebreakerLockCamera=!1,window._isWorldActionActive=!1,window._icebreakerCam&&(window._icebreakerCam.active=!1,window._icebreakerCam=null),h(),e?.el&&(e.el.style.overflow="auto")),window._icebreakerMeltState==="completed"&&(window.icebreakerThaw=1),!window._isTransitActive&&r>=.115&&r<=.125&&(!window._icebreakerMeltState||window._icebreakerMeltState==="idle")&&P()}),null},Me=({position:e,rotation:r,visible:o=!0})=>{const{size:a}=B(),i=a.width/Math.max(1,a.height),s=i<.75,u=i<1.15,w=d.useRef(),l=1550,c=-1e3,n=(l+c)/2;return f(()=>{if(o&&w.current){const m=window._icebreakerMeltState==="completed"||(window.icebreakerThaw||0)>=.85;w.current.visible=m}}),o?t.jsxs("group",{position:e,rotation:r,visible:o,children:[t.jsx(Q,{}),t.jsx(K,{centerZ:n}),t.jsx(Y,{startZ:l,endZ:c}),t.jsx(X,{position:[0,-20,0]}),t.jsx(Z,{position:[0,-20,n]}),t.jsx(N,{position:[0,-20,n]}),t.jsxs("group",{ref:w,visible:!1,children:[t.jsx(T,{font:"/fonts/Roboto.woff",fallbackFonts:[],position:[0,s?168:u?176:186,n-40],rotation:[-.41,0,0],fontSize:s?24:u?32:46,maxWidth:s?200:u?280:520,textAlign:"center",color:"#ffffff",outlineWidth:1.8,outlineColor:"#0077cc",anchorX:"center",anchorY:"top",children:"ICEBREAKER"}),t.jsx(T,{font:"/fonts/Roboto.woff",fallbackFonts:[],position:[0,s||u?126:124,n-40],rotation:[-.41,0,0],fontSize:s?14:u?20:28,maxWidth:s?190:u?300:620,lineHeight:1.18,textAlign:"center",color:"#00ffff",outlineWidth:1.6,outlineColor:"#003366",anchorX:"center",anchorY:"top",children:`REAL CONTENT.
REAL CONNECTIONS.`})]}),t.jsx(D,{position:[0,-20,n]}),t.jsx(q,{position:[0,44,n]}),t.jsx(V,{radius:60,centerZ:n}),t.jsx(U,{position:[0,-20,n]}),t.jsx(W,{appId:"icebreaker",position:[-80,20,n-200]})]}):null};export{Me as default,J as lockIcebreakerInput,P as runIcebreakerMelt,h as unlockIcebreakerInput};
