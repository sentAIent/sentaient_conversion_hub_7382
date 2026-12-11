const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/bootloader-H60wcq8_.js","assets/preload-helper-CS1eXPs2.js","assets/bootloader-D8gydro4.css"])))=>i.map(i=>d[i]);
import{_ as l}from"./preload-helper-CS1eXPs2.js";import{m as d}from"./bootloader-H60wcq8_.js";let r=null;const s="mindwave_installed";async function g(){const{registerAuthCallback:o}=await l(async()=>{const{registerAuthCallback:e}=await import("./bootloader-H60wcq8_.js").then(i=>i.h);return{registerAuthCallback:e}},__vite__mapDeps([0,1,2]));if(o(async e=>{const i=window.matchMedia("(display-mode: standalone)").matches||window.navigator.standalone;let a=!1;try{navigator.onLine?e&&(a=await d()):localStorage.getItem("mindwave_premium")==="true"&&(a=!0)}catch(t){t.message&&t.message.includes("offline")}if(i)if(a){const t=document.getElementById("pwaLockScreen");t&&t.remove()}else{m();return}if(a&&!i&&!document.querySelector('link[rel="manifest"]')){const t=document.createElement("link");t.rel="manifest",t.href="manifest.json",document.head.appendChild(t)}}),localStorage.getItem(s))return;const n=document.getElementById("installBtn");n&&n.addEventListener("click",async()=>{if(!r){c("App installation is not available in this browser.","info");return}r.prompt();const{outcome:e}=await r.userChoice;r=null,e==="accepted"&&(localStorage.setItem(s,"true"),n.classList.add("hidden"))}),window.addEventListener("beforeinstallprompt",e=>{e.preventDefault(),r=e,n&&!localStorage.getItem(s)&&n.classList.remove("hidden")}),window.addEventListener("appinstalled",()=>{localStorage.setItem(s,"true"),p(),c("✅ MindWave installed! Find it on your home screen.","success")})}function p(){const o=document.getElementById("pwaInstallBanner");o&&(o.style.opacity="0",setTimeout(()=>o.remove(),300))}function c(o,n){if(window.showToast){window.showToast(o,n);return}const e=document.createElement("div");e.style.cssText=`
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%);
        background: ${n==="success"?"#10b981":"#334155"};
        color: white;
        padding: 12px 24px;
        border-radius: 100px;
        font-size: 14px;
        font-weight: 500;
        z-index: 10000;
        box-shadow: 0 4px 12px rgba(0,0,0,0.5);
    `,e.textContent=o,document.body.appendChild(e),setTimeout(()=>{e.style.opacity="0",e.style.transition="opacity 0.3s",setTimeout(()=>e.remove(),300)},3e3)}function m(){if(document.getElementById("pwaLockScreen"))return;const o=document.createElement("div");o.id="pwaLockScreen",o.style.cssText=`
        position: fixed; inset: 0; z-index: 999999; 
        background: #0f172a; display: flex; flex-direction: column; 
        align-items: center; justify-content: center; padding: 24px; text-align: center;
    `,o.innerHTML=`
        <div style="font-size: 64px; margin-bottom: 24px;">🔒</div>
        <h2 style="color: white; font-size: 28px; margin-bottom: 16px; font-weight: 700;">App Lock Enabled</h2>
        <p style="color: #94a3b8; font-size: 16px; margin-bottom: 32px; max-width: 400px; line-height: 1.6;">
            The MindWave Downloadable App is exclusive to <b>Lifetime Members</b>.<br><br>
            Your current subscription does not include app access. Please return to the web version or upgrade to unlock.
        </p>
        <div style="display: flex; gap: 16px; flex-wrap: wrap; justify-content: center;">
            <button onclick="window.location.href='https://mindwave.com'" style="background: rgba(255,255,255,0.1); color: white; border: none; padding: 14px 28px; border-radius: 12px; font-weight: 600; cursor: pointer;">Open Web Version</button>
            <button onclick="
                const lock = document.getElementById('pwaLockScreen');
                if (lock) lock.style.display = 'none'; // Temporarily hide to show modal
                if(window.showPricingModal) window.showPricingModal();
            " style="background: #10b981; color: white; border: none; padding: 14px 28px; border-radius: 12px; font-weight: 600; cursor: pointer; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);">Upgrade to Unlock</button>
        </div>
        <div style="margin-top: 24px;">
            <button onclick="
                const lock = document.getElementById('pwaLockScreen');
                if (lock) lock.style.display = 'none'; // Temporarily hide lock
                if (window.openAuthModal) {
                    window.openAuthModal();
                } else {
                    alert('Login module initializing...');
                    if (lock) lock.style.display = 'flex';
                }
            " style="background: none; border: none; color: #38bdf8; font-size: 14px; font-weight: 600; cursor: pointer; text-decoration: underline;">Already upgraded? Log In</button>
        </div>
    `,document.body.appendChild(o)}export{g as initPWAInstall};
