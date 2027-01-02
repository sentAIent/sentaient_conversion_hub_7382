import{k as h,j as e}from"./vendor-B4wE5ZuQ.js";import{K as F,D as G,a8 as B,aK as D,ax as E,u as I,a as P,o as w,aY as Q,a2 as _,H as V,aq as j,w as C,aA as N}from"./three-Go-iQnqx.js";import{a as M,u as R}from"./OrbitControls-BjzpRQLv.js";import{b as A}from"./index-BBVi81sX.js";import{F as O}from"./Float-DWYFF4n1.js";import{T as W}from"./Text-76R2ZlkO.js";import"./Header-CPnH7VPL.js";import"./main-dkWtXpL6.js";import"./preload-helper-CS1eXPs2.js";import"./index--c1jue3W.js";import"./WidgetTintControls-UlUZLQc8.js";import"./chevron-up-K9FI7cSz.js";import"./shopping-bag-CdYaUhJz.js";import"./bell-lNkOX-Qk.js";import"./share-2-CXK2wHSJ.js";import"./circle-check-C_X-bssz.js";import"./flame-COJzIb2i.js";import"./user-check-CqaJ_e72.js";import"./tag-DjXDmGOt.js";import"./zap-B2M-ZP_G.js";import"./user-round-CziVlbaC.js";import"./inbox-CMbOU3kj.js";import"./loader-circle-CU5qu712.js";import"./radio-CMMRVnCt.js";import"./pen-line-CDCqQRKe.js";import"./plus-BfS80pya.js";import"./refresh-cw-CdOAJBgL.js";import"./rocket-DCKPU1to.js";import"./shield-check-C2gQpPyY.js";import"./wand-sparkles-BOg3Z01e.js";import"./framer-motion-3YbzJ5vp.js";import"./useModalOverlaySync-CzQWdzWI.js";import"./mayaEngine-CHOQe4lM.js";import"./MiniSandboxDrawer-Cy6eZIIk.js";import"./AskMayaConcierge-FqnV1ueG.js";import"./MayaAvatarStage-D81YH7r7.js";import"./mayaAvatarControls-CurrtrCw.js";import"./mayaClipStudio-DUXO0rJa.js";import"./WidgetTintOverlay-DINwULQj.js";import"./mayaAdminIntegrations-C9vWS2i9.js";import"./worldWidgetCoordinator-Cjxd4R0U.js";import"./constants-BBZXcXSp.js";let S=null,k="https://www.gstatic.com/draco/versioned/decoders/1.5.5/";function L(i=!0,u=!0,a){return n=>{a&&a(n),i&&(S||(S=new G),S.setDecoderPath(typeof i=="string"?i:k),n.setDRACOLoader(S)),u&&n.setMeshoptDecoder(typeof B=="function"?B():B)}}const H=(i,u,a,n)=>M(F,i,L(u,a,n));H.preload=(i,u,a,n)=>M.preload(F,i,L(u,a,n));H.clear=i=>M.clear(F,i);H.setDecoderPath=i=>{k=i};function y(i,u){let a=null;const n=u.toLowerCase();return i.traverse(m=>{if(a||!m.name)return;const g=m.name.toLowerCase();(g===n||g.endsWith(":"+n))&&(a=m)}),a}function U({hovered:i,speechActive:u}){const a=h.useRef(),{scene:n}=H("/avatars/maya-holo.glb",!0,!0),m=h.useMemo(()=>({uTime:{value:0},uHoloShadow:{value:new w("#1e0936")},uHoloColor:{value:new w("#a855f7")},uRimColor:{value:new w("#f3e8ff")}}),[]),{avatar:g,poseBones:r}=h.useMemo(()=>{const l=Q(n);l.traverse(c=>{if(c.isMesh){const T=(c.name||"").toLowerCase();if(T.includes("teeth")||T.includes("glasses")){c.visible=!1;return}c.castShadow=!1,c.receiveShadow=!1,c.frustumCulled=!1;const q=T.includes("eye"),z=c.material?.map||null,b=new _({map:z,color:"#ffffff",transparent:!0,opacity:.94,depthWrite:!0,side:V});b.customProgramCacheKey=()=>q?"star-wars-holo-eye-v5":"star-wars-holo-body-v5",b.onBeforeCompile=d=>{d.uniforms.uTime=m.uTime,d.uniforms.uHoloShadow=m.uHoloShadow,d.uniforms.uHoloColor=m.uHoloColor,d.uniforms.uRimColor=m.uRimColor,d.vertexShader=`
            varying vec3 vHoloWorldPos;
            varying vec3 vHoloNormal;
            varying vec3 vHoloViewDir;
            `+d.vertexShader.replace("#include <project_vertex>",`
              #include <project_vertex>
              vHoloWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
              vHoloNormal = normalize(transformedNormal + vec3(0.0, 0.0, 0.0001));
              vHoloViewDir = normalize(-mvPosition.xyz + vec3(0.0, 0.0, 0.0001));
              `),d.fragmentShader=`
            uniform float uTime;
            uniform vec3 uHoloShadow;
            uniform vec3 uHoloColor;
            uniform vec3 uRimColor;
            varying vec3 vHoloWorldPos;
            varying vec3 vHoloNormal;
            varying vec3 vHoloViewDir;
            `+d.fragmentShader.replace("#include <dithering_fragment>",`
              #include <dithering_fragment>

              // 1. Strong Fresnel Silhouette Rim Glow (drives Bloom halo around her exact silhouette)
              vec3 viewDir = normalize(vHoloViewDir + vec3(0.0, 0.0, 0.0001));
              vec3 norm = normalize(vHoloNormal + vec3(0.0, 0.0, 0.0001));
              float ndotv = clamp(abs(dot(viewDir, norm)), 0.0, 1.0);
              float fresnel = pow(1.0 - ndotv, 1.85);

              // 2. Sculpted 3D Rim/Key Shading so face, eyes, hair, and limbs keep crisp form
              float keyLight = clamp(dot(norm, normalize(vec3(0.35, 0.65, 0.70))), 0.0, 1.0);
              float sculpt = 0.42 + 0.58 * keyLight;

              // 3. Unmistakable Star Wars Horizontal Scanlines + Fine Interlacing
              float scanWave = sin(vHoloWorldPos.y * 1.25 - uTime * 4.5) * 0.5 + 0.5;
              float scanMod = 0.45 + 0.68 * pow(scanWave, 2.0);
              float fineScan = sin(vHoloWorldPos.y * 4.8 + uTime * 2.2) * 0.5 + 0.5;

              // 4. Sweeping Holoprojector Beam + Subtle Transmission Flicker
              float sweep = exp(-pow(fract(vHoloWorldPos.y * 0.004 - uTime * 0.24) - 0.5, 2.0) * 85.0);
              float glitch = step(0.988, sin(vHoloWorldPos.y * 0.14 + uTime * 15.0)) * 0.35;
              float flicker = 0.91 + 0.09 * sin(uTime * 29.0) * cos(uTime * 13.0);

              // 5. Translucent Star Wars Cyan Core + Incandescent Rim Halo
              float lum = clamp(dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);
              float detail = clamp(pow(lum, 0.92) * sculpt, 0.0, 1.0);
              vec3 holoCore = mix(uHoloShadow * 0.8, uHoloColor * 0.85, detail * 0.85 + 0.08);

              vec3 finalColor = holoCore * scanMod;
              finalColor += uHoloColor * (fineScan * 0.12 + sweep * 0.42 + glitch);
              finalColor = mix(finalColor, uRimColor * 2.1, fresnel * 0.95);
              finalColor *= flicker;

              // Translucent interior (0.58..0.96) that lets space glow subtly through while rim stays bright
              float alpha = clamp((0.58 + fresnel * 0.40) * (0.76 + scanWave * 0.24) * flicker, 0.42, 0.98);
              gl_FragColor = vec4(finalColor, alpha);
              `)},c.material=b}});const t=y(l,"LeftArm"),o=y(l,"RightArm"),v=y(l,"LeftForeArm"),p=y(l,"RightForeArm"),s=y(l,"Head"),f=y(l,"Spine2");return t&&t.rotateX(.32),o&&o.rotateX(.32),v&&v.rotateZ(.08),p&&p.rotateZ(-.08),{avatar:l,poseBones:{head:s,headBaseQ:s?s.quaternion.clone():null,spine2:f,spine2BaseQ:f?f.quaternion.clone():null,lArm:t,lArmBaseQ:t?t.quaternion.clone():null,rArm:o,rArmBaseQ:o?o.quaternion.clone():null}}},[n,m]);R(l=>{const t=l.clock.getElapsedTime();if(m.uTime.value=t,r.head&&r.headBaseQ){const o=new j().setFromEuler(new C(Math.sin(t*.9)*.025,Math.sin(t*.55)*.06,0));r.head.quaternion.copy(r.headBaseQ).multiply(o)}if(r.spine2&&r.spine2BaseQ){const o=new j().setFromEuler(new C(Math.sin(t*1.4)*.018,0,0));r.spine2.quaternion.copy(r.spine2BaseQ).multiply(o)}if(r.lArm&&r.lArmBaseQ){const o=new j().setFromEuler(new C(Math.sin(t*1.4)*.02,0,0));r.lArm.quaternion.copy(r.lArmBaseQ).multiply(o)}if(r.rArm&&r.rArmBaseQ){const o=new j().setFromEuler(new C(Math.sin(t*1.4)*.02,0,0));r.rArm.quaternion.copy(r.rArmBaseQ).multiply(o)}a.current&&(a.current.position.y=-244,a.current.rotation.y=Math.sin(t*.35)*.08)});const x=h.useMemo(()=>new N({transparent:!0,depthWrite:!1,blending:P,uniforms:{uColor:{value:new w("#c084fc")},uIntensity:{value:.42}},vertexShader:`
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,fragmentShader:`
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        vec2 centered = (vUv - 0.5) * vec2(2.2, 1.5);
        float distSq = dot(centered, centered);
        float glow = exp(-distSq * 4.2) * uIntensity;
        gl_FragColor = vec4(uColor * glow, glow);
      }
    `}),[]);return e.jsxs("group",{ref:a,position:[0,-244,60],children:[e.jsx("mesh",{position:[0,155,-18],material:x,children:e.jsx("planeGeometry",{args:[280,380]})}),e.jsx("primitive",{object:g,scale:[175,175,175]}),e.jsx(A,{count:120,scale:[120,280,120],position:[0,150,0],size:i?7:4.5,speed:1.2,opacity:i?.8:.5,color:"#c084fc"})]})}function K(){return e.jsx("group",{position:[0,-145,60],children:e.jsx(A,{count:100,scale:[70,190,70],size:6,speed:1.4,color:"#c084fc"})})}function ze({position:i,visible:u}){const[a,n]=h.useState(!1),[m,g]=h.useState(!0),r=M(D,"/maya_logo_final.png");r.colorSpace=E;const x=h.useRef(),l=(t=523.25,o=.35,v="sine")=>{try{const p=window.AudioContext||window.webkitAudioContext;if(!p)return;window._mayaAudioCtx||(window._mayaAudioCtx=new p);const s=window._mayaAudioCtx;s.state==="suspended"&&s.resume();const f=s.createOscillator(),c=s.createGain();f.type=v,f.frequency.setValueAtTime(t,s.currentTime),c.gain.setValueAtTime(.08,s.currentTime),c.gain.exponentialRampToValueAtTime(1e-4,s.currentTime+o),f.connect(c),c.connect(s.destination),f.start(),f.stop(s.currentTime+o)}catch{}};return R(t=>{if(!u)return;const o=t.clock.getElapsedTime();x.current&&x.current.children.forEach((v,p)=>{const s=(p+1)*.22;v.rotation.z=o*(p%2===0?s:-s),v.rotation.x=Math.sin(o*.4+p)*.16})}),u?e.jsxs("group",{position:i,children:[e.jsx("ambientLight",{intensity:.8,color:"#14082b"}),e.jsx("pointLight",{position:[0,-125,220],intensity:32,distance:1e3,color:"#c084fc"}),e.jsx("pointLight",{position:[0,-225,80],intensity:a?40:28,distance:500,color:"#c084fc"}),e.jsx(A,{count:600,scale:[1800,900,1800],size:9,speed:.35,opacity:.6,color:"#c084fc",position:[0,-5,80]}),e.jsx(A,{count:350,scale:[1400,700,1400],size:7,speed:.45,opacity:.45,color:"#a855f7",position:[0,-15,80]}),e.jsxs("mesh",{position:[0,-265,0],rotation:[-Math.PI/2,0,0],children:[e.jsx("planeGeometry",{args:[4800,4800]}),e.jsx("meshStandardMaterial",{color:"#060213",roughness:.06,metalness:.96})]}),e.jsxs("mesh",{position:[0,-260,60],children:[e.jsx("cylinderGeometry",{args:[280,320,16,48]}),e.jsx("meshStandardMaterial",{color:"#0e061c",roughness:.08,metalness:.96})]}),[140,210,275].map((t,o)=>e.jsxs("mesh",{position:[0,-251,60],rotation:[-Math.PI/2,0,0],children:[e.jsx("ringGeometry",{args:[t,t+3,64]}),e.jsx("meshBasicMaterial",{color:o%2===0?"#c084fc":"#a855f7",transparent:!0,opacity:.65-o*.15,side:I})]},o)),e.jsxs("mesh",{position:[0,-248,60],children:[e.jsx("cylinderGeometry",{args:[85,98,6,32]}),e.jsx("meshStandardMaterial",{color:"#180830",roughness:.12,metalness:.95})]}),e.jsxs("mesh",{position:[0,-244,60],rotation:[-Math.PI/2,0,0],children:[e.jsx("ringGeometry",{args:[72,83,48]}),e.jsx("meshStandardMaterial",{color:"#c084fc",emissive:"#c084fc",emissiveIntensity:3.2})]}),e.jsx("group",{onPointerOver:t=>{t.stopPropagation(),n(!0),l(659.25,.35,"triangle")},onPointerOut:t=>{t.stopPropagation(),n(!1)},onClick:t=>{t.stopPropagation(),g(o=>!o),l(523.25,.45,"sine")},children:e.jsx(h.Suspense,{fallback:e.jsx(K,{}),children:e.jsx(U,{hovered:a,speechActive:m})})}),e.jsx("group",{ref:x,position:[0,-130,60],children:[125,165].map((t,o)=>e.jsxs("mesh",{rotation:[Math.PI/3+o*.4,o*.5,0],children:[e.jsx("torusGeometry",{args:[t,.9,16,80]}),e.jsx("meshBasicMaterial",{color:o===0?"#c084fc":"#a855f7",transparent:!0,opacity:.28-o*.08,blending:P})]},o))}),e.jsx(O,{speed:1.5,rotationIntensity:.04,floatIntensity:.25,children:e.jsxs("group",{position:[0,195,60],children:[e.jsxs("mesh",{position:[0,108,0],children:[e.jsx("planeGeometry",{args:[88,72]}),e.jsx("meshBasicMaterial",{map:r,transparent:!0,opacity:.95,depthWrite:!1})]}),e.jsx(W,{font:"/fonts/Roboto.woff",fallbackFonts:[],position:[0,22,0],fontSize:52,color:"#c084fc",anchorX:"center",anchorY:"middle",fontWeight:"bold",outlineWidth:1.6,outlineColor:"#2e1065",children:"MAYA"}),e.jsx(W,{font:"/fonts/Roboto.woff",fallbackFonts:[],position:[0,-64,0],fontSize:28,lineHeight:1.25,maxWidth:560,textAlign:"center",color:"#ffffff",anchorX:"center",anchorY:"middle",outlineWidth:1,outlineColor:"#1e0836",letterSpacing:.04,children:`Empathetic Conversational Intelligence
& 24/7 Enterprise Representative`})]})})]}):null}export{ze as default};
