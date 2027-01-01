import{k as l,_ as z,j as t}from"./vendor-B4wE5ZuQ.js";import{aq as F,aK as T,ax as y,a as W,o as _,_ as S,u as I,B as k,av as j,ae as B,w as G,aU as D}from"./three-Go-iQnqx.js";import{u as v}from"./index-CB-bBdJb.js";import{u as w,b as O}from"./OrbitControls-BjzpRQLv.js";import{H as U}from"./HologramGuide-Ba_4PLo-.js";import{T as R}from"./Text-76R2ZlkO.js";import"./Header-BsaHSKAQ.js";import"./main-DB6GQ2z7.js";import"./preload-helper-CS1eXPs2.js";import"./index--c1jue3W.js";import"./WidgetTintControls-UlUZLQc8.js";import"./chevron-up-K9FI7cSz.js";import"./shopping-bag-CdYaUhJz.js";import"./bell-lNkOX-Qk.js";import"./share-2-CXK2wHSJ.js";import"./circle-check-C_X-bssz.js";import"./flame-COJzIb2i.js";import"./user-check-CqaJ_e72.js";import"./tag-DjXDmGOt.js";import"./zap-B2M-ZP_G.js";import"./user-round-CziVlbaC.js";import"./inbox-CMbOU3kj.js";import"./loader-circle-CU5qu712.js";import"./radio-CMMRVnCt.js";import"./pen-line-CDCqQRKe.js";import"./plus-BfS80pya.js";import"./refresh-cw-CdOAJBgL.js";import"./rocket-DCKPU1to.js";import"./shield-check-C2gQpPyY.js";import"./wand-sparkles-BOg3Z01e.js";import"./framer-motion-3YbzJ5vp.js";import"./useModalOverlaySync-CzQWdzWI.js";import"./mayaEngine-CHOQe4lM.js";import"./MiniSandboxDrawer-D0hiRLj9.js";import"./AskMayaConcierge-FqnV1ueG.js";import"./MayaAvatarStage-D81YH7r7.js";import"./mayaAvatarControls-CurrtrCw.js";import"./mayaClipStudio-DUXO0rJa.js";import"./WidgetTintOverlay-DINwULQj.js";import"./mayaAdminIntegrations-C9vWS2i9.js";import"./worldWidgetCoordinator-Cjxd4R0U.js";import"./constants-BBZXcXSp.js";const E=l.forwardRef(function({children:r,follow:a=!0,lockX:o=!1,lockY:n=!1,lockZ:c=!1,...m},f){const u=l.useRef(null),i=l.useRef(null),s=new F;return w(({camera:d})=>{if(!a||!i.current)return;const p=i.current.rotation.clone();i.current.updateMatrix(),i.current.updateWorldMatrix(!1,!1),i.current.getWorldQuaternion(s),d.getWorldQuaternion(u.current.quaternion).premultiply(s.invert()),o&&(i.current.rotation.x=p.x),n&&(i.current.rotation.y=p.y),c&&(i.current.rotation.z=p.z)}),l.useImperativeHandle(f,()=>i.current,[]),l.createElement("group",z({ref:i},m),l.createElement("group",{ref:u},r))}),H=({position:e})=>{const r=l.useRef();v();const[a,o]=l.useState(null);return l.useEffect(()=>{new T().load("/assets/images/digital_fire.jpg",n=>{n.colorSpace=y,o(n)})},[]),w(n=>{if(r.current){const c=window.icebreakerThaw||0;r.current.material.opacity=c*.9;const m=1+Math.sin(n.clock.elapsedTime*5)*.1;r.current.scale.setScalar(m)}}),a?t.jsx("group",{position:e,children:t.jsx(E,{follow:!0,lockX:!1,lockY:!1,lockZ:!1,children:t.jsxs("mesh",{ref:r,position:[0,20,0],children:[t.jsx("planeGeometry",{args:[40,40]}),t.jsx("meshBasicMaterial",{map:a,transparent:!0,opacity:0,depthWrite:!1,blending:W})]})})}):null},q=`
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`,V=`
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
`,Y=({position:e,angle:r,delay:a})=>{const o=l.useRef(),n=l.useRef();v();const c=l.useMemo(()=>({uState:{value:0},uTime:{value:0},uSeed:{value:Math.random()},uIsolatedColor:{value:new _("#44aaff")},uPartyColor:{value:new _("#ff8844")}}),[]);return w(m=>{if(!o.current||!n.current)return;c.uTime.value=m.clock.elapsedTime;const f=window.icebreakerThaw||0,u=S.clamp((f-a)*2,0,1);c.uState.value=u;const i=Math.sin(m.clock.elapsedTime*8+a*10)*u;if(o.current.position.y=e[1]+(i>0?i*2:0)+15,u>0){const s=0-e[0],d=0-(e[2]- -200),p=Math.sqrt(s*s+d*d)||1;o.current.position.x=e[0]+s/p*(u*20),o.current.position.z=e[2]+d/p*(u*20)}else o.current.position.x=e[0],o.current.position.z=e[2]}),t.jsx("group",{ref:o,position:[e[0],e[1]+15,e[2]],children:t.jsx(E,{follow:!0,lockX:!1,lockY:!1,lockZ:!1,children:t.jsxs("mesh",{children:[t.jsx("planeGeometry",{args:[20,30]}),t.jsx("shaderMaterial",{ref:n,vertexShader:q,fragmentShader:V,uniforms:c,transparent:!0,side:I,depthWrite:!1})]})})})},N=({position:e})=>{const a=l.useMemo(()=>{const o=[];for(let n=0;n<60;n++){const c=Math.random()*Math.PI*2,m=30+Math.random()*80;o.push({position:[e[0]+Math.cos(c)*m,e[1],e[2]+Math.sin(c)*m],angle:c,delay:Math.random()*.5})}return o},[60,e]);return t.jsx("group",{children:a.map((o,n)=>t.jsx(Y,{...o},n))})},Z=({position:e})=>{const r=l.useRef(),[a,o]=l.useState(null);return v(),l.useEffect(()=>{new T().load("/icebreaker_logo.png",n=>{n.colorSpace=y,o(n)})},[]),w(n=>{if(r.current&&(r.current.rotation.y=n.clock.elapsedTime*.5,r.current.position.y=e[1]+Math.sin(n.clock.elapsedTime*2)*5,r.current.material)){const c=window.icebreakerThaw||0;r.current.material.opacity=c*.9,r.current.scale.setScalar(.01+c)}}),a?t.jsxs("mesh",{ref:r,position:e,children:[t.jsx("planeGeometry",{args:[40,40]}),t.jsx("meshBasicMaterial",{map:a,transparent:!0,opacity:0,depthWrite:!1,side:I,toneMapped:!1})]}):null},X=({numTrees:e=30,radius:r=50,centerZ:a=-500})=>{const o=l.useRef(),n=l.useRef();v();const c=l.useMemo(()=>new B,[]),m=l.useMemo(()=>{const f=[];for(let u=0;u<e;u++){const i=u/e*Math.PI*2+Math.random()*.5,s=r+Math.random()*20;f.push({position:new D(Math.cos(i)*s,-18,Math.sin(i)*s+a),rotation:new G(0,i+Math.PI/2,Math.random()*.2),scale:.5+Math.random()*.5,delay:Math.random()*.5})}return f},[e,r,a]);return w(()=>{if(!o.current||!n.current)return;const f=window.icebreakerThaw||0;for(let u=0;u<e;u++){const i=m[u],s=Math.max(0,(f-i.delay)*2),d=S.clamp(s,0,1)*i.scale;c.position.copy(i.position),c.rotation.copy(i.rotation),c.scale.setScalar(d),c.updateMatrix(),o.current.setMatrixAt(u,c.matrix),c.position.y+=18*d,c.updateMatrix(),n.current.setMatrixAt(u,c.matrix)}o.current.instanceMatrix.needsUpdate=!0,n.current.instanceMatrix.needsUpdate=!0}),t.jsxs("group",{children:[t.jsxs("instancedMesh",{ref:o,args:[null,null,e],children:[t.jsx("cylinderGeometry",{args:[.5,1,20,8]}),t.jsx("meshStandardMaterial",{color:"#8B4513",roughness:.9})]}),t.jsxs("instancedMesh",{ref:n,args:[null,null,e],children:[t.jsx("sphereGeometry",{args:[8,4,4]}),t.jsx("meshStandardMaterial",{color:"#228B22",roughness:.8})]})]})},C=`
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
`,P=`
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
`,Q=({startZ:e,endZ:r})=>{const a=l.useRef(),o=l.useRef(),n=l.useRef(),[c,m]=l.useState(null),f=Math.abs(r-e),u=(e+r)/2,i=l.useMemo(()=>({tMap:{value:null},uThaw:{value:0},uTime:{value:0}}),[]);return l.useEffect(()=>{new T().load("/assets/images/ice_cavern.jpg",s=>{s.wrapS=j,s.wrapT=j,s.repeat.set(4,2),s.colorSpace=y,m(s),i.tMap.value=s})},[i]),w(s=>{const d=window.icebreakerThaw||0;a.current&&(a.current.visible=d<.99),o.current&&(o.current.visible=d<.99),n.current&&(i.uThaw.value=d,i.uTime.value=s.clock.elapsedTime)}),c?t.jsxs("group",{children:[t.jsxs("mesh",{ref:a,position:[0,0,u],rotation:[Math.PI/2,0,0],children:[t.jsx("cylinderGeometry",{args:[120,120,f,128,128,!0]}),t.jsx("shaderMaterial",{ref:n,vertexShader:C,fragmentShader:P,uniforms:i,transparent:!0,depthWrite:!1,side:k})]}),t.jsxs("mesh",{ref:o,position:[0,0,1300],rotation:[Math.PI/2,0,0],children:[t.jsx("sphereGeometry",{args:[120,64,64]}),t.jsx("shaderMaterial",{vertexShader:C,fragmentShader:P,uniforms:i,transparent:!0,depthWrite:!1,side:k})]})]}):null},K=({position:e})=>{const r=l.useRef();return w(a=>{if(r.current){const o=window.icebreakerThaw||0,n=S.lerp(.01,50,Math.pow(o,2));r.current.scale.setScalar(n),r.current.visible=o>0}}),t.jsxs("mesh",{ref:r,position:[e[0],e[1]+1,e[2]],rotation:[-Math.PI/2,0,0],children:[t.jsx("circleGeometry",{args:[20,64]}),t.jsx("meshStandardMaterial",{color:"#00ffff",emissive:"#00ff66",emissiveIntensity:.5,roughness:.1,metalness:.2})]})},J=({position:e})=>{const r=l.useRef();return w(a=>{if(r.current){const o=window.icebreakerThaw||0;r.current.scale.setScalar(o>0?1:.001)}}),t.jsxs("mesh",{ref:r,position:[e[0],e[1]+1.5,e[2]],rotation:[-Math.PI/2,0,0],children:[t.jsx("circleGeometry",{args:[96,64]}),t.jsx("meshStandardMaterial",{color:"#e5d0a1",roughness:.9})]})},$=({position:e})=>{const r=l.useRef(),a=l.useRef();return w(()=>{const o=window.icebreakerThaw||0;r.current&&(r.current.visible=o<.98),a.current&&(a.current.opacity=Math.max(0,1-Math.pow(o,2)),a.current.transparent=!0,a.current.depthWrite=o<.05)}),t.jsxs("mesh",{ref:r,rotation:[-Math.PI/2,0,0],position:e,children:[t.jsx("planeGeometry",{args:[1e3,3e3]}),t.jsx("meshStandardMaterial",{ref:a,color:"#001133",roughness:.1,metalness:.8})]})},ee=({centerZ:e})=>{const r=l.useRef(),a=l.useRef(),o=l.useMemo(()=>({uColorBottom:{value:new _("#ffaa55")},uColorTop:{value:new _("#00f3ff")},uOpacity:{value:0}}),[]);return w(()=>{const n=window.icebreakerThaw||0;r.current&&(r.current.uniforms.uOpacity.value=n),a.current&&(a.current.intensity=n*.6)}),t.jsxs("group",{children:[t.jsxs("mesh",{scale:2e3,children:[t.jsx("sphereGeometry",{args:[1,32,32]}),t.jsx("shaderMaterial",{ref:r,side:k,transparent:!0,depthWrite:!1,uniforms:o,vertexShader:`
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
          `})]}),t.jsx("directionalLight",{ref:a,position:[0,100,-2e3],color:"#ffaa55",intensity:0,castShadow:!0}),t.jsx("ambientLight",{intensity:.6,color:"#ffffff"})]})},te=e=>(e.cancelable&&e.preventDefault(),e.stopPropagation(),typeof e.stopImmediatePropagation=="function"&&e.stopImmediatePropagation(),!1);let b=!1,g=null;const x=()=>{g!==null&&(clearTimeout(g),g=null)},re=()=>{typeof document>"u"||b||(b=!0)},M=()=>{if(typeof document>"u")return;b=!1;const e=document.getElementById("icebreaker-input-lock");e&&e.remove(),["wheel","touchmove","touchstart","touchend","pointerdown","pointermove","pointerup","mousedown","mousemove","mouseup","keydown"].forEach(a=>{window.removeEventListener(a,te,{capture:!0})}),window._scrollEl&&window._scrollEl.style.overflow==="hidden"&&(window._scrollEl.style.overflow="auto")},L=e=>{if(window._icebreakerMeltState==="running"||window._icebreakerMeltState==="completed"){typeof e=="function"&&e();return}if(window._icebreakerMeltState="running",window._isWorldActionActive=!0,window.icebreakerThawLocked=!0,window._icebreakerLockCamera=!0,window.icebreakerThaw=0,window._icebreakerCam={active:!0,x:0,y:-3980,z:-1680,rx:0,ry:0},re(),window._scrollEl){const i=window._scrollEl.scrollHeight-window._scrollEl.clientHeight;i>0&&(window._scrollEl.scrollTop=.12*i)}const r=1400,a=2800,o=400,n=2200,c=performance.now(),m=i=>i<.5?4*i*i*i:1-Math.pow(-2*i+2,3)/2;x();const f=(i=!0)=>{x(),window.icebreakerThaw=1,window._icebreakerCam&&(window._icebreakerCam.active=!1,window._icebreakerCam=null),window._icebreakerMeltState="completed",window.icebreakerThawLocked=!1,window._icebreakerLockCamera=!1,window._isWorldActionActive=!1,M(),i&&typeof e=="function"&&e()};g=setTimeout(()=>{window._icebreakerMeltState==="running"&&f(!0)},9500);const u=i=>{if(window._icebreakerMeltState!=="running"){x();return}if(window._isTransitActive&&window._currentStationIndex!==2){f(!1);return}const s=i-c;if(window._scrollEl&&!window._isTransitActive){const d=window._scrollEl.scrollHeight-window._scrollEl.clientHeight;if(d>0){let p=.12;if(s>r+a+o){const h=s-r-a-o,A=Math.min(1,h/n);p=.12+(.131-.12)*m(A)}window._scrollEl.scrollTop=p*d}}if(s<r)window.icebreakerThaw=0,window._icebreakerCam={active:!0,x:0,y:-3980,z:-1680,rx:0,ry:0},requestAnimationFrame(u);else if(s<r+a){const d=s-r,p=Math.min(1,d/a);window.icebreakerThaw=p*p*(3-2*p),window._icebreakerCam={active:!0,x:0,y:-3980,z:-1680,rx:0,ry:0},requestAnimationFrame(u)}else if(s<r+a+o)window.icebreakerThaw=1,window._icebreakerCam={active:!0,x:0,y:-3980,z:-1680,rx:0,ry:0},requestAnimationFrame(u);else if(s<r+a+o+n){window.icebreakerThaw=1;const d=s-r-a-o,p=Math.min(1,d/n),h=m(p);window._icebreakerCam={active:!0,x:0,y:-3980+140*h,z:-1680+-330*h,rx:0+(-.41-0)*h,ry:0},requestAnimationFrame(u)}else{if(window._currentProgress=.135,window._scrollObj&&(window._scrollObj.offset=.135),window._scrollEl&&!window._isTransitActive){const d=window._scrollEl.scrollHeight-window._scrollEl.clientHeight;d>0&&(window._scrollEl.scrollTop=.135*d)}f(!0)}};requestAnimationFrame(u)};typeof window<"u"&&(window.triggerIcebreakerMelt=L);const oe=()=>{const e=v();return l.useEffect(()=>(window._icebreakerMeltState||(window._icebreakerMeltState="idle",window.icebreakerThaw=0),e?.el&&(window._scrollEl=e.el),()=>{x(),M()}),[e]),w(()=>{e?.el&&!window._scrollEl&&(window._scrollEl=e.el);const r=window._isTransitActive&&window._warpProgress!==void 0?window._warpProgress:e.offset;b&&(window._isTransitActive||r<.11||r>.155)&&M(),!window.icebreakerThawLocked&&!window._icebreakerLockCamera&&window._icebreakerMeltState!=="running"&&r<.07&&(window._icebreakerMeltState!=="idle"||window.icebreakerThaw>0||window._icebreakerCam)&&(window._icebreakerMeltState="idle",window.icebreakerThaw=0,window.icebreakerThawLocked=!1,window._icebreakerLockCamera=!1,window._isWorldActionActive=!1,window._icebreakerCam&&(window._icebreakerCam.active=!1,window._icebreakerCam=null),M(),e?.el&&(e.el.style.overflow="auto")),window._icebreakerMeltState==="completed"&&(window.icebreakerThaw=1),!window._isTransitActive&&r>=.115&&r<=.125&&(!window._icebreakerMeltState||window._icebreakerMeltState==="idle")&&L()}),null},Ye=({position:e,rotation:r,visible:a=!0})=>{const{size:o}=O(),n=o.width/Math.max(1,o.height),c=n<.75,m=n<1.15,f=l.useRef(),u=1550,i=-1e3,s=(u+i)/2;return w(()=>{if(a&&f.current){const d=window._icebreakerMeltState==="completed"||(window.icebreakerThaw||0)>=.85;f.current.visible=d}}),a?t.jsxs("group",{position:e,rotation:r,visible:a,children:[t.jsx(oe,{}),t.jsx(ee,{centerZ:s}),t.jsx(Q,{startZ:u,endZ:i}),t.jsx($,{position:[0,-20,0]}),t.jsx(K,{position:[0,-20,s]}),t.jsx(J,{position:[0,-20,s]}),t.jsxs("group",{ref:f,visible:!1,children:[t.jsx(R,{font:"/fonts/Roboto.woff",fallbackFonts:[],position:[0,c?168:m?176:186,s-40],rotation:[-.41,0,0],fontSize:c?24:m?32:46,maxWidth:c?200:m?280:520,textAlign:"center",color:"#ffffff",outlineWidth:1.8,outlineColor:"#0077cc",anchorX:"center",anchorY:"top",children:"ICEBREAKER"}),t.jsx(R,{font:"/fonts/Roboto.woff",fallbackFonts:[],position:[0,c||m?126:124,s-40],rotation:[-.41,0,0],fontSize:c?14:m?20:28,maxWidth:c?190:m?300:620,lineHeight:1.18,textAlign:"center",color:"#00ffff",outlineWidth:1.6,outlineColor:"#003366",anchorX:"center",anchorY:"top",children:`REAL CONTENT.
REAL CONNECTIONS.`})]}),t.jsx(H,{position:[0,-20,s]}),t.jsx(Z,{position:[0,44,s]}),t.jsx(X,{radius:60,centerZ:s}),t.jsx(N,{position:[0,-20,s]}),t.jsx(U,{appId:"icebreaker",position:[-80,20,s-200]})]}):null};export{Ye as default,re as lockIcebreakerInput,L as runIcebreakerMelt,M as unlockIcebreakerInput};
