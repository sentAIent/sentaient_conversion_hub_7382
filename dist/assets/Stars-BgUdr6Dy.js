import{k as r,_ as L}from"./vendor-ChIHHg4t.js";import{ab as P,m as F,a as j,aJ as O,aw as R,aq as T}from"./three-DTzovQ2l.js";import{bp as n,bm as z}from"./main-Dv2gyPrN.js";import{v as D}from"./constants-X67SGSMp.js";const I=r.forwardRef(({makeDefault:o,camera:f,regress:a,domElement:g,enableDamping:b=!0,keyEvents:c=!1,onChange:d,onStart:u,onEnd:s,...M},w)=>{const v=n(e=>e.invalidate),x=n(e=>e.camera),l=n(e=>e.gl),h=n(e=>e.events),C=n(e=>e.setEvents),i=n(e=>e.set),E=n(e=>e.get),S=n(e=>e.performance),m=f||x,A=g||h.connected||l.domElement,t=r.useMemo(()=>new P(m),[m]);return z(()=>{t.enabled&&t.update()},-1),r.useEffect(()=>(c&&t.connect(c===!0?A:c),t.connect(A),()=>void t.dispose()),[c,A,a,t,v]),r.useEffect(()=>{const e=p=>{v(),a&&S.regress(),d&&d(p)},_=p=>{u&&u(p)},y=p=>{s&&s(p)};return t.addEventListener("change",e),t.addEventListener("start",_),t.addEventListener("end",y),()=>{t.removeEventListener("start",_),t.removeEventListener("end",y),t.removeEventListener("change",e)}},[d,u,s,t,v,C]),r.useEffect(()=>{if(o){const e=E().controls;return i({controls:t}),()=>i({controls:e})}},[o,t]),r.createElement("primitive",L({ref:w,object:t,enableDamping:b},M))});class V extends T{constructor(){super({uniforms:{time:{value:0},fade:{value:1}},vertexShader:`
      uniform float time;
      attribute float size;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mvPosition = modelViewMatrix * vec4(position, 0.5);
        gl_PointSize = size * (30.0 / -mvPosition.z) * (3.0 + sin(time + 100.0));
        gl_Position = projectionMatrix * mvPosition;
      }`,fragmentShader:`
      uniform sampler2D pointTexture;
      uniform float fade;
      varying vec3 vColor;
      void main() {
        float opacity = 1.0;
        if (fade == 1.0) {
          float d = distance(gl_PointCoord, vec2(0.5, 0.5));
          opacity = 1.0 / (1.0 + exp(16.0 * (d - 0.25)));
        }
        gl_FragColor = vec4(vColor, opacity);

        #include <tonemapping_fragment>
	      #include <${D>=154?"colorspace_fragment":"encodings_fragment"}>
      }`})}}const $=o=>new O().setFromSpherical(new R(o,Math.acos(1-Math.random()*2),Math.random()*2*Math.PI)),J=r.forwardRef(({radius:o=100,depth:f=50,count:a=5e3,saturation:g=0,factor:b=4,fade:c=!1,speed:d=1},u)=>{const s=r.useRef(),[M,w,v]=r.useMemo(()=>{const l=[],h=[],C=Array.from({length:a},()=>(.5+.5*Math.random())*b),i=new F;let E=o+f;const S=f/a;for(let m=0;m<a;m++)E-=S*Math.random(),l.push(...$(E).toArray()),i.setHSL(m/a,g,.9),h.push(i.r,i.g,i.b);return[new Float32Array(l),new Float32Array(h),new Float32Array(C)]},[a,f,b,o,g]);z(l=>s.current&&(s.current.uniforms.time.value=l.clock.getElapsedTime()*d));const[x]=r.useState(()=>new V);return r.createElement("points",{ref:u},r.createElement("bufferGeometry",null,r.createElement("bufferAttribute",{attach:"attributes-position",args:[M,3]}),r.createElement("bufferAttribute",{attach:"attributes-color",args:[w,3]}),r.createElement("bufferAttribute",{attach:"attributes-size",args:[v,1]})),r.createElement("primitive",{ref:s,object:x,attach:"material",blending:j,"uniforms-fade-value":c,depthWrite:!1,transparent:!0,vertexColors:!0}))});export{I as O,J as S};
