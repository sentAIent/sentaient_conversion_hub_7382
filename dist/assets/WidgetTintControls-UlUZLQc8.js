import{k as oe,j as Q,r as Sg}from"./vendor-B4wE5ZuQ.js";const Ag=()=>{};var nu={};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ld=function(n){const e=[];let t=0;for(let r=0;r<n.length;r++){let s=n.charCodeAt(r);s<128?e[t++]=s:s<2048?(e[t++]=s>>6|192,e[t++]=s&63|128):(s&64512)===55296&&r+1<n.length&&(n.charCodeAt(r+1)&64512)===56320?(s=65536+((s&1023)<<10)+(n.charCodeAt(++r)&1023),e[t++]=s>>18|240,e[t++]=s>>12&63|128,e[t++]=s>>6&63|128,e[t++]=s&63|128):(e[t++]=s>>12|224,e[t++]=s>>6&63|128,e[t++]=s&63|128)}return e},kg=function(n){const e=[];let t=0,r=0;for(;t<n.length;){const s=n[t++];if(s<128)e[r++]=String.fromCharCode(s);else if(s>191&&s<224){const i=n[t++];e[r++]=String.fromCharCode((s&31)<<6|i&63)}else if(s>239&&s<365){const i=n[t++],a=n[t++],c=n[t++],l=((s&7)<<18|(i&63)<<12|(a&63)<<6|c&63)-65536;e[r++]=String.fromCharCode(55296+(l>>10)),e[r++]=String.fromCharCode(56320+(l&1023))}else{const i=n[t++],a=n[t++];e[r++]=String.fromCharCode((s&15)<<12|(i&63)<<6|a&63)}}return e.join("")},Ya={byteToCharMap_:null,charToByteMap_:null,byteToCharMapWebSafe_:null,charToByteMapWebSafe_:null,ENCODED_VALS_BASE:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",get ENCODED_VALS(){return this.ENCODED_VALS_BASE+"+/="},get ENCODED_VALS_WEBSAFE(){return this.ENCODED_VALS_BASE+"-_."},HAS_NATIVE_SUPPORT:typeof atob=="function",encodeByteArray(n,e){if(!Array.isArray(n))throw Error("encodeByteArray takes an array as a parameter");this.init_();const t=e?this.byteToCharMapWebSafe_:this.byteToCharMap_,r=[];for(let s=0;s<n.length;s+=3){const i=n[s],a=s+1<n.length,c=a?n[s+1]:0,l=s+2<n.length,h=l?n[s+2]:0,f=i>>2,m=(i&3)<<4|c>>4;let E=(c&15)<<2|h>>6,S=h&63;l||(S=64,a||(E=64)),r.push(t[f],t[m],t[E],t[S])}return r.join("")},encodeString(n,e){return this.HAS_NATIVE_SUPPORT&&!e?btoa(n):this.encodeByteArray(ld(n),e)},decodeString(n,e){return this.HAS_NATIVE_SUPPORT&&!e?atob(n):kg(this.decodeStringToByteArray(n,e))},decodeStringToByteArray(n,e){this.init_();const t=e?this.charToByteMapWebSafe_:this.charToByteMap_,r=[];for(let s=0;s<n.length;){const i=t[n.charAt(s++)],c=s<n.length?t[n.charAt(s)]:0;++s;const h=s<n.length?t[n.charAt(s)]:64;++s;const m=s<n.length?t[n.charAt(s)]:64;if(++s,i==null||c==null||h==null||m==null)throw new Rg;const E=i<<2|c>>4;if(r.push(E),h!==64){const S=c<<4&240|h>>2;if(r.push(S),m!==64){const C=h<<6&192|m;r.push(C)}}}return r},init_(){if(!this.byteToCharMap_){this.byteToCharMap_={},this.charToByteMap_={},this.byteToCharMapWebSafe_={},this.charToByteMapWebSafe_={};for(let n=0;n<this.ENCODED_VALS.length;n++)this.byteToCharMap_[n]=this.ENCODED_VALS.charAt(n),this.charToByteMap_[this.byteToCharMap_[n]]=n,this.byteToCharMapWebSafe_[n]=this.ENCODED_VALS_WEBSAFE.charAt(n),this.charToByteMapWebSafe_[this.byteToCharMapWebSafe_[n]]=n,n>=this.ENCODED_VALS_BASE.length&&(this.charToByteMap_[this.ENCODED_VALS_WEBSAFE.charAt(n)]=n,this.charToByteMapWebSafe_[this.ENCODED_VALS.charAt(n)]=n)}}};class Rg extends Error{constructor(){super(...arguments),this.name="DecodeBase64StringError"}}const Cg=function(n){const e=ld(n);return Ya.encodeByteArray(e,!0)},Ai=function(n){return Cg(n).replace(/\./g,"")},ud=function(n){try{return Ya.decodeString(n,!0)}catch{}return null};/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function hd(){if(typeof self<"u")return self;if(typeof window<"u")return window;if(typeof global<"u")return global;throw new Error("Unable to locate global object.")}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Pg=()=>hd().__FIREBASE_DEFAULTS__,Ng=()=>{if(typeof process>"u"||typeof nu>"u")return;const n=nu.__FIREBASE_DEFAULTS__;if(n)return JSON.parse(n)},Dg=()=>{if(typeof document>"u")return;let n;try{n=document.cookie.match(/__FIREBASE_DEFAULTS__=([^;]+)/)}catch{return}const e=n&&ud(n[1]);return e&&JSON.parse(e)},so=()=>{try{return Ag()||Pg()||Ng()||Dg()}catch{return}},dd=n=>so()?.emulatorHosts?.[n],Og=n=>{const e=dd(n);if(!e)return;const t=e.lastIndexOf(":");if(t<=0||t+1===e.length)throw new Error(`Invalid host ${e} with no separate hostname and port!`);const r=parseInt(e.substring(t+1),10);return e[0]==="["?[e.substring(1,t-1),r]:[e.substring(0,t),r]},fd=()=>so()?.config,pd=n=>so()?.[`_${n}`];/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ds{constructor(){this.reject=()=>{},this.resolve=()=>{},this.promise=new Promise((e,t)=>{this.resolve=e,this.reject=t})}wrapCallback(e){return(t,r)=>{t?this.reject(t):this.resolve(r),typeof e=="function"&&(this.promise.catch(()=>{}),e.length===1?e(t):e(t,r))}}}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Mg(n,e){if(n.uid)throw new Error('The "uid" field is no longer supported by mockUserToken. Please use "sub" instead for Firebase Auth User ID.');const t={alg:"none",type:"JWT"},r=e||"demo-project",s=n.iat||0,i=n.sub||n.user_id;if(!i)throw new Error("mockUserToken must contain 'sub' or 'user_id' field!");const a={iss:`https://securetoken.google.com/${r}`,aud:r,iat:s,exp:s+3600,auth_time:s,sub:i,user_id:i,firebase:{sign_in_provider:"custom",identities:{}},...n};return[Ai(JSON.stringify(t)),Ai(JSON.stringify(a)),""].join(".")}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ke(){return typeof navigator<"u"&&typeof navigator.userAgent=="string"?navigator.userAgent:""}function xg(){return typeof window<"u"&&!!(window.cordova||window.phonegap||window.PhoneGap)&&/ios|iphone|ipod|ipad|android|blackberry|iemobile/i.test(Ke())}function Vg(){const n=so()?.forceEnvironment;if(n==="node")return!0;if(n==="browser")return!1;try{return Object.prototype.toString.call(global.process)==="[object process]"}catch{return!1}}function Lg(){return typeof navigator<"u"&&navigator.userAgent==="Cloudflare-Workers"}function md(){const n=typeof chrome=="object"?chrome.runtime:typeof browser=="object"?browser.runtime:void 0;return typeof n=="object"&&n.id!==void 0}function Fg(){return typeof navigator=="object"&&navigator.product==="ReactNative"}function Ug(){const n=Ke();return n.indexOf("MSIE ")>=0||n.indexOf("Trident/")>=0}function Bg(){return!Vg()&&!!navigator.userAgent&&navigator.userAgent.includes("Safari")&&!navigator.userAgent.includes("Chrome")}function io(){try{return typeof indexedDB=="object"}catch{return!1}}function gd(){return new Promise((n,e)=>{try{let t=!0;const r="validate-browser-context-for-indexeddb-analytics-module",s=self.indexedDB.open(r);s.onsuccess=()=>{s.result.close(),t||self.indexedDB.deleteDatabase(r),n(!0)},s.onupgradeneeded=()=>{t=!1},s.onerror=()=>{e(s.error?.message||"")}}catch(t){e(t)}})}function $g(){return!(typeof navigator>"u"||!navigator.cookieEnabled)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const jg="FirebaseError";class ct extends Error{constructor(e,t,r){super(t),this.code=e,this.customData=r,this.name=jg,Object.setPrototypeOf(this,ct.prototype),Error.captureStackTrace&&Error.captureStackTrace(this,vn.prototype.create)}}class vn{constructor(e,t,r){this.service=e,this.serviceName=t,this.errors=r}create(e,...t){const r=t[0]||{},s=`${this.service}/${e}`,i=this.errors[e],a=i?zg(i,r):"Error",c=`${this.serviceName}: ${a} (${s}).`;return new ct(s,c,r)}}function zg(n,e){return n.replace(qg,(t,r)=>{const s=e[r];return s!=null?String(s):`<${r}?>`})}const qg=/\{\$([^}]+)}/g;function Hg(n){for(const e in n)if(Object.prototype.hasOwnProperty.call(n,e))return!1;return!0}function un(n,e){if(n===e)return!0;const t=Object.keys(n),r=Object.keys(e);for(const s of t){if(!r.includes(s))return!1;const i=n[s],a=e[s];if(ru(i)&&ru(a)){if(!un(i,a))return!1}else if(i!==a)return!1}for(const s of r)if(!t.includes(s))return!1;return!0}function ru(n){return n!==null&&typeof n=="object"}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Rs(n){const e=[];for(const[t,r]of Object.entries(n))Array.isArray(r)?r.forEach(s=>{e.push(encodeURIComponent(t)+"="+encodeURIComponent(s))}):e.push(encodeURIComponent(t)+"="+encodeURIComponent(r));return e.length?"&"+e.join("&"):""}function Kr(n){const e={};return n.replace(/^\?/,"").split("&").forEach(r=>{if(r){const[s,i]=r.split("=");e[decodeURIComponent(s)]=decodeURIComponent(i)}}),e}function Jr(n){const e=n.indexOf("?");if(!e)return"";const t=n.indexOf("#",e);return n.substring(e,t>0?t:void 0)}function Wg(n,e){const t=new Gg(n,e);return t.subscribe.bind(t)}class Gg{constructor(e,t){this.observers=[],this.unsubscribes=[],this.observerCount=0,this.task=Promise.resolve(),this.finalized=!1,this.onNoObservers=t,this.task.then(()=>{e(this)}).catch(r=>{this.error(r)})}next(e){this.forEachObserver(t=>{t.next(e)})}error(e){this.forEachObserver(t=>{t.error(e)}),this.close(e)}complete(){this.forEachObserver(e=>{e.complete()}),this.close()}subscribe(e,t,r){let s;if(e===void 0&&t===void 0&&r===void 0)throw new Error("Missing Observer.");Kg(e,["next","error","complete"])?s=e:s={next:e,error:t,complete:r},s.next===void 0&&(s.next=zo),s.error===void 0&&(s.error=zo),s.complete===void 0&&(s.complete=zo);const i=this.unsubscribeOne.bind(this,this.observers.length);return this.finalized&&this.task.then(()=>{try{this.finalError?s.error(this.finalError):s.complete()}catch{}}),this.observers.push(s),i}unsubscribeOne(e){this.observers===void 0||this.observers[e]===void 0||(delete this.observers[e],this.observerCount-=1,this.observerCount===0&&this.onNoObservers!==void 0&&this.onNoObservers(this))}forEachObserver(e){if(!this.finalized)for(let t=0;t<this.observers.length;t++)this.sendOne(t,e)}sendOne(e,t){this.task.then(()=>{if(this.observers!==void 0&&this.observers[e]!==void 0)try{t(this.observers[e])}catch{}})}close(e){this.finalized||(this.finalized=!0,e!==void 0&&(this.finalError=e),this.task.then(()=>{this.observers=void 0,this.onNoObservers=void 0}))}}function Kg(n,e){if(typeof n!="object"||n===null)return!1;for(const t of e)if(t in n&&typeof n[t]=="function")return!0;return!1}function zo(){}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Jg=1e3,Yg=2,Qg=4*60*60*1e3,Xg=.5;function da(n,e=Jg,t=Yg){const r=e*Math.pow(t,n),s=Math.round(Xg*r*(Math.random()-.5)*2);return Math.min(Qg,r+s)}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ce(n){return n&&n._delegate?n._delegate:n}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Cs(n){try{return(n.startsWith("http://")||n.startsWith("https://")?new URL(n).hostname:n).endsWith(".cloudworkstations.dev")}catch{return!1}}async function yd(n){return(await fetch(n,{credentials:"include"})).ok}class Xe{constructor(e,t,r){this.name=e,this.instanceFactory=t,this.type=r,this.multipleInstances=!1,this.serviceProps={},this.instantiationMode="LAZY",this.onInstanceCreated=null}setInstantiationMode(e){return this.instantiationMode=e,this}setMultipleInstances(e){return this.multipleInstances=e,this}setServiceProps(e){return this.serviceProps=e,this}setInstanceCreatedCallback(e){return this.onInstanceCreated=e,this}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Pn="[DEFAULT]";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Zg{constructor(e,t){this.name=e,this.container=t,this.component=null,this.instances=new Map,this.instancesDeferred=new Map,this.instancesOptions=new Map,this.onInitCallbacks=new Map}get(e){const t=this.normalizeInstanceIdentifier(e);if(!this.instancesDeferred.has(t)){const r=new ds;if(this.instancesDeferred.set(t,r),this.isInitialized(t)||this.shouldAutoInitialize())try{const s=this.getOrInitializeService({instanceIdentifier:t});s&&r.resolve(s)}catch{}}return this.instancesDeferred.get(t).promise}getImmediate(e){const t=this.normalizeInstanceIdentifier(e?.identifier),r=e?.optional??!1;if(this.isInitialized(t)||this.shouldAutoInitialize())try{return this.getOrInitializeService({instanceIdentifier:t})}catch(s){if(r)return null;throw s}else{if(r)return null;throw Error(`Service ${this.name} is not available`)}}getComponent(){return this.component}setComponent(e){if(e.name!==this.name)throw Error(`Mismatching Component ${e.name} for Provider ${this.name}.`);if(this.component)throw Error(`Component for ${this.name} has already been provided`);if(this.component=e,!!this.shouldAutoInitialize()){if(ty(e))try{this.getOrInitializeService({instanceIdentifier:Pn})}catch{}for(const[t,r]of this.instancesDeferred.entries()){const s=this.normalizeInstanceIdentifier(t);try{const i=this.getOrInitializeService({instanceIdentifier:s});r.resolve(i)}catch{}}}}clearInstance(e=Pn){this.instancesDeferred.delete(e),this.instancesOptions.delete(e),this.instances.delete(e)}async delete(){const e=Array.from(this.instances.values());await Promise.all([...e.filter(t=>"INTERNAL"in t).map(t=>t.INTERNAL.delete()),...e.filter(t=>"_delete"in t).map(t=>t._delete())])}isComponentSet(){return this.component!=null}isInitialized(e=Pn){return this.instances.has(e)}getOptions(e=Pn){return this.instancesOptions.get(e)||{}}initialize(e={}){const{options:t={}}=e,r=this.normalizeInstanceIdentifier(e.instanceIdentifier);if(this.isInitialized(r))throw Error(`${this.name}(${r}) has already been initialized`);if(!this.isComponentSet())throw Error(`Component ${this.name} has not been registered yet`);const s=this.getOrInitializeService({instanceIdentifier:r,options:t});for(const[i,a]of this.instancesDeferred.entries()){const c=this.normalizeInstanceIdentifier(i);r===c&&a.resolve(s)}return s}onInit(e,t){const r=this.normalizeInstanceIdentifier(t),s=this.onInitCallbacks.get(r)??new Set;s.add(e),this.onInitCallbacks.set(r,s);const i=this.instances.get(r);return i&&e(i,r),()=>{s.delete(e)}}invokeOnInitCallbacks(e,t){const r=this.onInitCallbacks.get(t);if(r)for(const s of r)try{s(e,t)}catch{}}getOrInitializeService({instanceIdentifier:e,options:t={}}){let r=this.instances.get(e);if(!r&&this.component&&(r=this.component.instanceFactory(this.container,{instanceIdentifier:ey(e),options:t}),this.instances.set(e,r),this.instancesOptions.set(e,t),this.invokeOnInitCallbacks(r,e),this.component.onInstanceCreated))try{this.component.onInstanceCreated(this.container,e,r)}catch{}return r||null}normalizeInstanceIdentifier(e=Pn){return this.component?this.component.multipleInstances?e:Pn:e}shouldAutoInitialize(){return!!this.component&&this.component.instantiationMode!=="EXPLICIT"}}function ey(n){return n===Pn?void 0:n}function ty(n){return n.instantiationMode==="EAGER"}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ny{constructor(e){this.name=e,this.providers=new Map}addComponent(e){const t=this.getProvider(e.name);if(t.isComponentSet())throw new Error(`Component ${e.name} has already been registered with ${this.name}`);t.setComponent(e)}addOrOverwriteComponent(e){this.getProvider(e.name).isComponentSet()&&this.providers.delete(e.name),this.addComponent(e)}getProvider(e){if(this.providers.has(e))return this.providers.get(e);const t=new Zg(e,this);return this.providers.set(e,t),t}getProviders(){return Array.from(this.providers.values())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var le;(function(n){n[n.DEBUG=0]="DEBUG",n[n.VERBOSE=1]="VERBOSE",n[n.INFO=2]="INFO",n[n.WARN=3]="WARN",n[n.ERROR=4]="ERROR",n[n.SILENT=5]="SILENT"})(le||(le={}));const ry={debug:le.DEBUG,verbose:le.VERBOSE,info:le.INFO,warn:le.WARN,error:le.ERROR,silent:le.SILENT},sy=le.INFO,iy={[le.DEBUG]:"log",[le.VERBOSE]:"log",[le.INFO]:"info",[le.WARN]:"warn",[le.ERROR]:"error"},oy=(n,e,...t)=>{if(e<n.logLevel)return;const r=new Date().toISOString(),s=iy[e];if(!s)throw new Error(`Attempted to log a message with an invalid logType (value: ${e})`)};class Ps{constructor(e){this.name=e,this._logLevel=sy,this._logHandler=oy,this._userLogHandler=null}get logLevel(){return this._logLevel}set logLevel(e){if(!(e in le))throw new TypeError(`Invalid value "${e}" assigned to \`logLevel\``);this._logLevel=e}setLogLevel(e){this._logLevel=typeof e=="string"?ry[e]:e}get logHandler(){return this._logHandler}set logHandler(e){if(typeof e!="function")throw new TypeError("Value assigned to `logHandler` must be a function");this._logHandler=e}get userLogHandler(){return this._userLogHandler}set userLogHandler(e){this._userLogHandler=e}debug(...e){this._userLogHandler&&this._userLogHandler(this,le.DEBUG,...e),this._logHandler(this,le.DEBUG,...e)}log(...e){this._userLogHandler&&this._userLogHandler(this,le.VERBOSE,...e),this._logHandler(this,le.VERBOSE,...e)}info(...e){this._userLogHandler&&this._userLogHandler(this,le.INFO,...e),this._logHandler(this,le.INFO,...e)}warn(...e){this._userLogHandler&&this._userLogHandler(this,le.WARN,...e),this._logHandler(this,le.WARN,...e)}error(...e){this._userLogHandler&&this._userLogHandler(this,le.ERROR,...e),this._logHandler(this,le.ERROR,...e)}}const ay=(n,e)=>e.some(t=>n instanceof t);let su,iu;function cy(){return su||(su=[IDBDatabase,IDBObjectStore,IDBIndex,IDBCursor,IDBTransaction])}function ly(){return iu||(iu=[IDBCursor.prototype.advance,IDBCursor.prototype.continue,IDBCursor.prototype.continuePrimaryKey])}const _d=new WeakMap,fa=new WeakMap,wd=new WeakMap,qo=new WeakMap,Qa=new WeakMap;function uy(n){const e=new Promise((t,r)=>{const s=()=>{n.removeEventListener("success",i),n.removeEventListener("error",a)},i=()=>{t(on(n.result)),s()},a=()=>{r(n.error),s()};n.addEventListener("success",i),n.addEventListener("error",a)});return e.then(t=>{t instanceof IDBCursor&&_d.set(t,n)}).catch(()=>{}),Qa.set(e,n),e}function hy(n){if(fa.has(n))return;const e=new Promise((t,r)=>{const s=()=>{n.removeEventListener("complete",i),n.removeEventListener("error",a),n.removeEventListener("abort",a)},i=()=>{t(),s()},a=()=>{r(n.error||new DOMException("AbortError","AbortError")),s()};n.addEventListener("complete",i),n.addEventListener("error",a),n.addEventListener("abort",a)});fa.set(n,e)}let pa={get(n,e,t){if(n instanceof IDBTransaction){if(e==="done")return fa.get(n);if(e==="objectStoreNames")return n.objectStoreNames||wd.get(n);if(e==="store")return t.objectStoreNames[1]?void 0:t.objectStore(t.objectStoreNames[0])}return on(n[e])},set(n,e,t){return n[e]=t,!0},has(n,e){return n instanceof IDBTransaction&&(e==="done"||e==="store")?!0:e in n}};function dy(n){pa=n(pa)}function fy(n){return n===IDBDatabase.prototype.transaction&&!("objectStoreNames"in IDBTransaction.prototype)?function(e,...t){const r=n.call(Ho(this),e,...t);return wd.set(r,e.sort?e.sort():[e]),on(r)}:ly().includes(n)?function(...e){return n.apply(Ho(this),e),on(_d.get(this))}:function(...e){return on(n.apply(Ho(this),e))}}function py(n){return typeof n=="function"?fy(n):(n instanceof IDBTransaction&&hy(n),ay(n,cy())?new Proxy(n,pa):n)}function on(n){if(n instanceof IDBRequest)return uy(n);if(qo.has(n))return qo.get(n);const e=py(n);return e!==n&&(qo.set(n,e),Qa.set(e,n)),e}const Ho=n=>Qa.get(n);function vd(n,e,{blocked:t,upgrade:r,blocking:s,terminated:i}={}){const a=indexedDB.open(n,e),c=on(a);return r&&a.addEventListener("upgradeneeded",l=>{r(on(a.result),l.oldVersion,l.newVersion,on(a.transaction),l)}),t&&a.addEventListener("blocked",l=>t(l.oldVersion,l.newVersion,l)),c.then(l=>{i&&l.addEventListener("close",()=>i()),s&&l.addEventListener("versionchange",h=>s(h.oldVersion,h.newVersion,h))}).catch(()=>{}),c}const my=["get","getKey","getAll","getAllKeys","count"],gy=["put","add","delete","clear"],Wo=new Map;function ou(n,e){if(!(n instanceof IDBDatabase&&!(e in n)&&typeof e=="string"))return;if(Wo.get(e))return Wo.get(e);const t=e.replace(/FromIndex$/,""),r=e!==t,s=gy.includes(t);if(!(t in(r?IDBIndex:IDBObjectStore).prototype)||!(s||my.includes(t)))return;const i=async function(a,...c){const l=this.transaction(a,s?"readwrite":"readonly");let h=l.store;return r&&(h=h.index(c.shift())),(await Promise.all([h[t](...c),s&&l.done]))[0]};return Wo.set(e,i),i}dy(n=>({...n,get:(e,t,r)=>ou(e,t)||n.get(e,t,r),has:(e,t)=>!!ou(e,t)||n.has(e,t)}));/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class yy{constructor(e){this.container=e}getPlatformInfoString(){return this.container.getProviders().map(t=>{if(_y(t)){const r=t.getImmediate();return`${r.library}/${r.version}`}else return null}).filter(t=>t).join(" ")}}function _y(n){return n.getComponent()?.type==="VERSION"}const ma="@firebase/app",au="0.14.12";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Vt=new Ps("@firebase/app"),wy="@firebase/app-compat",vy="@firebase/analytics-compat",by="@firebase/analytics",Ey="@firebase/app-check-compat",Iy="@firebase/app-check",Ty="@firebase/auth",Sy="@firebase/auth-compat",Ay="@firebase/database",ky="@firebase/data-connect",Ry="@firebase/database-compat",Cy="@firebase/functions",Py="@firebase/functions-compat",Ny="@firebase/installations",Dy="@firebase/installations-compat",Oy="@firebase/messaging",My="@firebase/messaging-compat",xy="@firebase/performance",Vy="@firebase/performance-compat",Ly="@firebase/remote-config",Fy="@firebase/remote-config-compat",Uy="@firebase/storage",By="@firebase/storage-compat",$y="@firebase/firestore",jy="@firebase/ai",zy="@firebase/firestore-compat",qy="firebase",Hy="12.13.0";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ga="[DEFAULT]",Wy={[ma]:"fire-core",[wy]:"fire-core-compat",[by]:"fire-analytics",[vy]:"fire-analytics-compat",[Iy]:"fire-app-check",[Ey]:"fire-app-check-compat",[Ty]:"fire-auth",[Sy]:"fire-auth-compat",[Ay]:"fire-rtdb",[ky]:"fire-data-connect",[Ry]:"fire-rtdb-compat",[Cy]:"fire-fn",[Py]:"fire-fn-compat",[Ny]:"fire-iid",[Dy]:"fire-iid-compat",[Oy]:"fire-fcm",[My]:"fire-fcm-compat",[xy]:"fire-perf",[Vy]:"fire-perf-compat",[Ly]:"fire-rc",[Fy]:"fire-rc-compat",[Uy]:"fire-gcs",[By]:"fire-gcs-compat",[$y]:"fire-fst",[zy]:"fire-fst-compat",[jy]:"fire-vertex","fire-js":"fire-js",[qy]:"fire-js-all"};/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const fs=new Map,Gy=new Map,ya=new Map;function cu(n,e){try{n.container.addComponent(e)}catch(t){Vt.debug(`Component ${e.name} failed to register with FirebaseApp ${n.name}`,t)}}function tt(n){const e=n.name;if(ya.has(e))return Vt.debug(`There were multiple attempts to register component ${e}.`),!1;ya.set(e,n);for(const t of fs.values())cu(t,n);for(const t of Gy.values())cu(t,n);return!0}function $t(n,e){const t=n.container.getProvider("heartbeat").getImmediate({optional:!0});return t&&t.triggerHeartbeat(),n.container.getProvider(e)}function Ye(n){return n==null?!1:n.settings!==void 0}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ky={"no-app":"No Firebase App '{$appName}' has been created - call initializeApp() first","bad-app-name":"Illegal App name: '{$appName}'","duplicate-app":"Firebase App named '{$appName}' already exists with different options or config","app-deleted":"Firebase App named '{$appName}' already deleted","server-app-deleted":"Firebase Server App has been deleted","no-options":"Need to provide options, when not being deployed to hosting via source.","invalid-app-argument":"firebase.{$appName}() takes either no argument or a Firebase App instance.","invalid-log-argument":"First argument to `onLog` must be null or a function.","idb-open":"Error thrown when opening IndexedDB. Original error: {$originalErrorMessage}.","idb-get":"Error thrown when reading from IndexedDB. Original error: {$originalErrorMessage}.","idb-set":"Error thrown when writing to IndexedDB. Original error: {$originalErrorMessage}.","idb-delete":"Error thrown when deleting from IndexedDB. Original error: {$originalErrorMessage}.","finalization-registry-not-supported":"FirebaseServerApp deleteOnDeref field defined but the JS runtime does not support FinalizationRegistry.","invalid-server-app-environment":"FirebaseServerApp is not for use in browser environments."},an=new vn("app","Firebase",Ky);/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Jy{constructor(e,t,r){this._isDeleted=!1,this._options={...e},this._config={...t},this._name=t.name,this._automaticDataCollectionEnabled=t.automaticDataCollectionEnabled,this._container=r,this.container.addComponent(new Xe("app",()=>this,"PUBLIC"))}get automaticDataCollectionEnabled(){return this.checkDestroyed(),this._automaticDataCollectionEnabled}set automaticDataCollectionEnabled(e){this.checkDestroyed(),this._automaticDataCollectionEnabled=e}get name(){return this.checkDestroyed(),this._name}get options(){return this.checkDestroyed(),this._options}get config(){return this.checkDestroyed(),this._config}get container(){return this._container}get isDeleted(){return this._isDeleted}set isDeleted(e){this._isDeleted=e}checkDestroyed(){if(this.isDeleted)throw an.create("app-deleted",{appName:this._name})}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const zn=Hy;function bd(n,e={}){let t=n;typeof e!="object"&&(e={name:e});const r={name:ga,automaticDataCollectionEnabled:!0,...e},s=r.name;if(typeof s!="string"||!s)throw an.create("bad-app-name",{appName:String(s)});if(t||(t=fd()),!t)throw an.create("no-options");const i=fs.get(s);if(i){if(un(t,i.options)&&un(r,i.config))return i;throw an.create("duplicate-app",{appName:s})}const a=new ny(s);for(const l of ya.values())a.addComponent(l);const c=new Jy(t,r,a);return fs.set(s,c),c}function Ns(n=ga){const e=fs.get(n);if(!e&&n===ga&&fd())return bd();if(!e)throw an.create("no-app",{appName:n});return e}function Yy(){return Array.from(fs.values())}function $e(n,e,t){let r=Wy[n]??n;t&&(r+=`-${t}`);const s=r.match(/\s|\//),i=e.match(/\s|\//);if(s||i){const a=[`Unable to register library "${r}" with version "${e}":`];s&&a.push(`library name "${r}" contains illegal characters (whitespace or "/")`),s&&i&&a.push("and"),i&&a.push(`version name "${e}" contains illegal characters (whitespace or "/")`),Vt.warn(a.join(" "));return}tt(new Xe(`${r}-version`,()=>({library:r,version:e}),"VERSION"))}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Qy="firebase-heartbeat-database",Xy=1,ps="firebase-heartbeat-store";let Go=null;function Ed(){return Go||(Go=vd(Qy,Xy,{upgrade:(n,e)=>{switch(e){case 0:try{n.createObjectStore(ps)}catch{}}}}).catch(n=>{throw an.create("idb-open",{originalErrorMessage:n.message})})),Go}async function Zy(n){try{const t=(await Ed()).transaction(ps),r=await t.objectStore(ps).get(Id(n));return await t.done,r}catch(e){if(e instanceof ct)Vt.warn(e.message);else{const t=an.create("idb-get",{originalErrorMessage:e?.message});Vt.warn(t.message)}}}async function lu(n,e){try{const r=(await Ed()).transaction(ps,"readwrite");await r.objectStore(ps).put(e,Id(n)),await r.done}catch(t){if(t instanceof ct)Vt.warn(t.message);else{const r=an.create("idb-set",{originalErrorMessage:t?.message});Vt.warn(r.message)}}}function Id(n){return`${n.name}!${n.options.appId}`}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const e_=1024,t_=30;class n_{constructor(e){this.container=e,this._heartbeatsCache=null;const t=this.container.getProvider("app").getImmediate();this._storage=new s_(t),this._heartbeatsCachePromise=this._storage.read().then(r=>(this._heartbeatsCache=r,r))}async triggerHeartbeat(){try{const t=this.container.getProvider("platform-logger").getImmediate().getPlatformInfoString(),r=uu();if(this._heartbeatsCache?.heartbeats==null&&(this._heartbeatsCache=await this._heartbeatsCachePromise,this._heartbeatsCache?.heartbeats==null)||this._heartbeatsCache.lastSentHeartbeatDate===r||this._heartbeatsCache.heartbeats.some(s=>s.date===r))return;if(this._heartbeatsCache.heartbeats.push({date:r,agent:t}),this._heartbeatsCache.heartbeats.length>t_){const s=i_(this._heartbeatsCache.heartbeats);this._heartbeatsCache.heartbeats.splice(s,1)}return this._storage.overwrite(this._heartbeatsCache)}catch(e){Vt.warn(e)}}async getHeartbeatsHeader(){try{if(this._heartbeatsCache===null&&await this._heartbeatsCachePromise,this._heartbeatsCache?.heartbeats==null||this._heartbeatsCache.heartbeats.length===0)return"";const e=uu(),{heartbeatsToSend:t,unsentEntries:r}=r_(this._heartbeatsCache.heartbeats),s=Ai(JSON.stringify({version:2,heartbeats:t}));return this._heartbeatsCache.lastSentHeartbeatDate=e,r.length>0?(this._heartbeatsCache.heartbeats=r,await this._storage.overwrite(this._heartbeatsCache)):(this._heartbeatsCache.heartbeats=[],this._storage.overwrite(this._heartbeatsCache)),s}catch(e){return Vt.warn(e),""}}}function uu(){return new Date().toISOString().substring(0,10)}function r_(n,e=e_){const t=[];let r=n.slice();for(const s of n){const i=t.find(a=>a.agent===s.agent);if(i){if(i.dates.push(s.date),hu(t)>e){i.dates.pop();break}}else if(t.push({agent:s.agent,dates:[s.date]}),hu(t)>e){t.pop();break}r=r.slice(1)}return{heartbeatsToSend:t,unsentEntries:r}}class s_{constructor(e){this.app=e,this._canUseIndexedDBPromise=this.runIndexedDBEnvironmentCheck()}async runIndexedDBEnvironmentCheck(){return io()?gd().then(()=>!0).catch(()=>!1):!1}async read(){if(await this._canUseIndexedDBPromise){const t=await Zy(this.app);return t?.heartbeats?t:{heartbeats:[]}}else return{heartbeats:[]}}async overwrite(e){if(await this._canUseIndexedDBPromise){const r=await this.read();return lu(this.app,{lastSentHeartbeatDate:e.lastSentHeartbeatDate??r.lastSentHeartbeatDate,heartbeats:e.heartbeats})}else return}async add(e){if(await this._canUseIndexedDBPromise){const r=await this.read();return lu(this.app,{lastSentHeartbeatDate:e.lastSentHeartbeatDate??r.lastSentHeartbeatDate,heartbeats:[...r.heartbeats,...e.heartbeats]})}else return}}function hu(n){return Ai(JSON.stringify({version:2,heartbeats:n})).length}function i_(n){if(n.length===0)return-1;let e=0,t=n[0].date;for(let r=1;r<n.length;r++)n[r].date<t&&(t=n[r].date,e=r);return e}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function o_(n){tt(new Xe("platform-logger",e=>new yy(e),"PRIVATE")),tt(new Xe("heartbeat",e=>new n_(e),"PRIVATE")),$e(ma,au,n),$e(ma,au,"esm2020"),$e("fire-js","")}o_("");var a_="firebase",c_="12.13.0";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */$e(a_,c_,"app");function Td(){return{"dependent-sdk-initialized-before-auth":"Another Firebase SDK was initialized and is trying to use Auth before Auth is initialized. Please be sure to call `initializeAuth` or `getAuth` before starting any other Firebase SDK."}}const l_=Td,Sd=new vn("auth","Firebase",Td());/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ki=new Ps("@firebase/auth");function u_(n,...e){ki.logLevel<=le.WARN&&ki.warn(`Auth (${zn}): ${n}`,...e)}function li(n,...e){ki.logLevel<=le.ERROR&&ki.error(`Auth (${zn}): ${n}`,...e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function at(n,...e){throw Za(n,...e)}function ft(n,...e){return Za(n,...e)}function Xa(n,e,t){const r={...l_(),[e]:t};return new vn("auth","Firebase",r).create(e,{appName:n.name})}function Mt(n){return Xa(n,"operation-not-supported-in-this-environment","Operations that alter the current user are not supported in conjunction with FirebaseServerApp")}function h_(n,e,t){const r=t;if(!(e instanceof r))throw r.name!==e.constructor.name&&at(n,"argument-error"),Xa(n,"argument-error",`Type of ${e.constructor.name} does not match expected instance.Did you pass a reference from a different Auth SDK?`)}function Za(n,...e){if(typeof n!="string"){const t=e[0],r=[...e.slice(1)];return r[0]&&(r[0].appName=n.name),n._errorFactory.create(t,...r)}return Sd.create(n,...e)}function X(n,e,...t){if(!n)throw Za(e,...t)}function Nt(n){const e="INTERNAL ASSERTION FAILED: "+n;throw li(e),new Error(e)}function Lt(n,e){n||Nt(e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function _a(){return typeof self<"u"&&self.location?.href||""}function d_(){return du()==="http:"||du()==="https:"}function du(){return typeof self<"u"&&self.location?.protocol||null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function f_(){return typeof navigator<"u"&&navigator&&"onLine"in navigator&&typeof navigator.onLine=="boolean"&&(d_()||md()||"connection"in navigator)?navigator.onLine:!0}function p_(){if(typeof navigator>"u")return null;const n=navigator;return n.languages&&n.languages[0]||n.language||null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ds{constructor(e,t){this.shortDelay=e,this.longDelay=t,Lt(t>e,"Short delay should be less than long delay!"),this.isMobile=xg()||Fg()}get(){return f_()?this.isMobile?this.longDelay:this.shortDelay:Math.min(5e3,this.shortDelay)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ec(n,e){Lt(n.emulator,"Emulator should always be set here");const{url:t}=n.emulator;return e?`${t}${e.startsWith("/")?e.slice(1):e}`:t}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ad{static initialize(e,t,r){this.fetchImpl=e,t&&(this.headersImpl=t),r&&(this.responseImpl=r)}static fetch(){if(this.fetchImpl)return this.fetchImpl;if(typeof self<"u"&&"fetch"in self)return self.fetch;if(typeof globalThis<"u"&&globalThis.fetch)return globalThis.fetch;if(typeof fetch<"u")return fetch;Nt("Could not find fetch implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static headers(){if(this.headersImpl)return this.headersImpl;if(typeof self<"u"&&"Headers"in self)return self.Headers;if(typeof globalThis<"u"&&globalThis.Headers)return globalThis.Headers;if(typeof Headers<"u")return Headers;Nt("Could not find Headers implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static response(){if(this.responseImpl)return this.responseImpl;if(typeof self<"u"&&"Response"in self)return self.Response;if(typeof globalThis<"u"&&globalThis.Response)return globalThis.Response;if(typeof Response<"u")return Response;Nt("Could not find Response implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const m_={CREDENTIAL_MISMATCH:"custom-token-mismatch",MISSING_CUSTOM_TOKEN:"internal-error",INVALID_IDENTIFIER:"invalid-email",MISSING_CONTINUE_URI:"internal-error",INVALID_PASSWORD:"wrong-password",MISSING_PASSWORD:"missing-password",INVALID_LOGIN_CREDENTIALS:"invalid-credential",EMAIL_EXISTS:"email-already-in-use",PASSWORD_LOGIN_DISABLED:"operation-not-allowed",INVALID_IDP_RESPONSE:"invalid-credential",INVALID_PENDING_TOKEN:"invalid-credential",FEDERATED_USER_ID_ALREADY_LINKED:"credential-already-in-use",MISSING_REQ_TYPE:"internal-error",EMAIL_NOT_FOUND:"user-not-found",RESET_PASSWORD_EXCEED_LIMIT:"too-many-requests",EXPIRED_OOB_CODE:"expired-action-code",INVALID_OOB_CODE:"invalid-action-code",MISSING_OOB_CODE:"internal-error",CREDENTIAL_TOO_OLD_LOGIN_AGAIN:"requires-recent-login",INVALID_ID_TOKEN:"invalid-user-token",TOKEN_EXPIRED:"user-token-expired",USER_NOT_FOUND:"user-token-expired",TOO_MANY_ATTEMPTS_TRY_LATER:"too-many-requests",PASSWORD_DOES_NOT_MEET_REQUIREMENTS:"password-does-not-meet-requirements",INVALID_CODE:"invalid-verification-code",INVALID_SESSION_INFO:"invalid-verification-id",INVALID_TEMPORARY_PROOF:"invalid-credential",MISSING_SESSION_INFO:"missing-verification-id",SESSION_EXPIRED:"code-expired",MISSING_ANDROID_PACKAGE_NAME:"missing-android-pkg-name",UNAUTHORIZED_DOMAIN:"unauthorized-continue-uri",INVALID_OAUTH_CLIENT_ID:"invalid-oauth-client-id",ADMIN_ONLY_OPERATION:"admin-restricted-operation",INVALID_MFA_PENDING_CREDENTIAL:"invalid-multi-factor-session",MFA_ENROLLMENT_NOT_FOUND:"multi-factor-info-not-found",MISSING_MFA_ENROLLMENT_ID:"missing-multi-factor-info",MISSING_MFA_PENDING_CREDENTIAL:"missing-multi-factor-session",SECOND_FACTOR_EXISTS:"second-factor-already-in-use",SECOND_FACTOR_LIMIT_EXCEEDED:"maximum-second-factor-count-exceeded",BLOCKING_FUNCTION_ERROR_RESPONSE:"internal-error",RECAPTCHA_NOT_ENABLED:"recaptcha-not-enabled",MISSING_RECAPTCHA_TOKEN:"missing-recaptcha-token",INVALID_RECAPTCHA_TOKEN:"invalid-recaptcha-token",INVALID_RECAPTCHA_ACTION:"invalid-recaptcha-action",MISSING_CLIENT_TYPE:"missing-client-type",MISSING_RECAPTCHA_VERSION:"missing-recaptcha-version",INVALID_RECAPTCHA_VERSION:"invalid-recaptcha-version",INVALID_REQ_TYPE:"invalid-req-type"};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const g_=["/v1/accounts:signInWithCustomToken","/v1/accounts:signInWithEmailLink","/v1/accounts:signInWithIdp","/v1/accounts:signInWithPassword","/v1/accounts:signInWithPhoneNumber","/v1/token"],y_=new Ds(3e4,6e4);function jt(n,e){return n.tenantId&&!e.tenantId?{...e,tenantId:n.tenantId}:e}async function Rt(n,e,t,r,s={}){return kd(n,s,async()=>{let i={},a={};r&&(e==="GET"?a=r:i={body:JSON.stringify(r)});const c=Rs({key:n.config.apiKey,...a}).slice(1),l=await n._getAdditionalHeaders();l["Content-Type"]="application/json",n.languageCode&&(l["X-Firebase-Locale"]=n.languageCode);const h={method:e,headers:l,...i};return Lg()||(h.referrerPolicy="no-referrer"),n.emulatorConfig&&Cs(n.emulatorConfig.host)&&(h.credentials="include"),Ad.fetch()(await Rd(n,n.config.apiHost,t,c),h)})}async function kd(n,e,t){n._canInitEmulator=!1;const r={...m_,...e};try{const s=new w_(n),i=await Promise.race([t(),s.promise]);s.clearNetworkTimeout();const a=await i.json();if("needConfirmation"in a)throw Zs(n,"account-exists-with-different-credential",a);if(i.ok&&!("errorMessage"in a))return a;{const c=i.ok?a.errorMessage:a.error.message,[l,h]=c.split(" : ");if(l==="FEDERATED_USER_ID_ALREADY_LINKED")throw Zs(n,"credential-already-in-use",a);if(l==="EMAIL_EXISTS")throw Zs(n,"email-already-in-use",a);if(l==="USER_DISABLED")throw Zs(n,"user-disabled",a);const f=r[l]||l.toLowerCase().replace(/[_\s]+/g,"-");if(h)throw Xa(n,f,h);at(n,f)}}catch(s){if(s instanceof ct)throw s;at(n,"network-request-failed",{message:String(s)})}}async function Os(n,e,t,r,s={}){const i=await Rt(n,e,t,r,s);return"mfaPendingCredential"in i&&at(n,"multi-factor-auth-required",{_serverResponse:i}),i}async function Rd(n,e,t,r){const s=`${e}${t}?${r}`,i=n,a=i.config.emulator?ec(n.config,s):`${n.config.apiScheme}://${s}`;return g_.includes(t)&&(await i._persistenceManagerAvailable,i._getPersistenceType()==="COOKIE")?i._getPersistence()._getFinalTarget(a).toString():a}function __(n){switch(n){case"ENFORCE":return"ENFORCE";case"AUDIT":return"AUDIT";case"OFF":return"OFF";default:return"ENFORCEMENT_STATE_UNSPECIFIED"}}class w_{clearNetworkTimeout(){clearTimeout(this.timer)}constructor(e){this.auth=e,this.timer=null,this.promise=new Promise((t,r)=>{this.timer=setTimeout(()=>r(ft(this.auth,"network-request-failed")),y_.get())})}}function Zs(n,e,t){const r={appName:n.name};t.email&&(r.email=t.email),t.phoneNumber&&(r.phoneNumber=t.phoneNumber);const s=ft(n,e,r);return s.customData._tokenResponse=t,s}function fu(n){return n!==void 0&&n.enterprise!==void 0}class v_{constructor(e){if(this.siteKey="",this.recaptchaEnforcementState=[],e.recaptchaKey===void 0)throw new Error("recaptchaKey undefined");this.siteKey=e.recaptchaKey.split("/")[3],this.recaptchaEnforcementState=e.recaptchaEnforcementState}getProviderEnforcementState(e){if(!this.recaptchaEnforcementState||this.recaptchaEnforcementState.length===0)return null;for(const t of this.recaptchaEnforcementState)if(t.provider&&t.provider===e)return __(t.enforcementState);return null}isProviderEnabled(e){return this.getProviderEnforcementState(e)==="ENFORCE"||this.getProviderEnforcementState(e)==="AUDIT"}isAnyProviderEnabled(){return this.isProviderEnabled("EMAIL_PASSWORD_PROVIDER")||this.isProviderEnabled("PHONE_PROVIDER")}}async function b_(n,e){return Rt(n,"GET","/v2/recaptchaConfig",jt(n,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function E_(n,e){return Rt(n,"POST","/v1/accounts:delete",e)}async function Ri(n,e){return Rt(n,"POST","/v1/accounts:lookup",e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function rs(n){if(n)try{const e=new Date(Number(n));if(!isNaN(e.getTime()))return e.toUTCString()}catch{}}async function I_(n,e=!1){const t=Ce(n),r=await t.getIdToken(e),s=tc(r);X(s&&s.exp&&s.auth_time&&s.iat,t.auth,"internal-error");const i=typeof s.firebase=="object"?s.firebase:void 0,a=i?.sign_in_provider;return{claims:s,token:r,authTime:rs(Ko(s.auth_time)),issuedAtTime:rs(Ko(s.iat)),expirationTime:rs(Ko(s.exp)),signInProvider:a||null,signInSecondFactor:i?.sign_in_second_factor||null}}function Ko(n){return Number(n)*1e3}function tc(n){const[e,t,r]=n.split(".");if(e===void 0||t===void 0||r===void 0)return li("JWT malformed, contained fewer than 3 sections"),null;try{const s=ud(t);return s?JSON.parse(s):(li("Failed to decode base64 JWT payload"),null)}catch(s){return li("Caught error parsing JWT payload as JSON",s?.toString()),null}}function pu(n){const e=tc(n);return X(e,"internal-error"),X(typeof e.exp<"u","internal-error"),X(typeof e.iat<"u","internal-error"),Number(e.exp)-Number(e.iat)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function pr(n,e,t=!1){if(t)return e;try{return await e}catch(r){throw r instanceof ct&&T_(r)&&n.auth.currentUser===n&&await n.auth.signOut(),r}}function T_({code:n}){return n==="auth/user-disabled"||n==="auth/user-token-expired"}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class S_{constructor(e){this.user=e,this.isRunning=!1,this.timerId=null,this.errorBackoff=3e4}_start(){this.isRunning||(this.isRunning=!0,this.schedule())}_stop(){this.isRunning&&(this.isRunning=!1,this.timerId!==null&&clearTimeout(this.timerId))}getInterval(e){if(e){const t=this.errorBackoff;return this.errorBackoff=Math.min(this.errorBackoff*2,96e4),t}else{this.errorBackoff=3e4;const r=(this.user.stsTokenManager.expirationTime??0)-Date.now()-3e5;return Math.max(0,r)}}schedule(e=!1){if(!this.isRunning)return;const t=this.getInterval(e);this.timerId=setTimeout(async()=>{await this.iteration()},t)}async iteration(){try{await this.user.getIdToken(!0)}catch(e){e?.code==="auth/network-request-failed"&&this.schedule(!0);return}this.schedule()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class wa{constructor(e,t){this.createdAt=e,this.lastLoginAt=t,this._initializeTime()}_initializeTime(){this.lastSignInTime=rs(this.lastLoginAt),this.creationTime=rs(this.createdAt)}_copy(e){this.createdAt=e.createdAt,this.lastLoginAt=e.lastLoginAt,this._initializeTime()}toJSON(){return{createdAt:this.createdAt,lastLoginAt:this.lastLoginAt}}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Ci(n){const e=n.auth,t=await n.getIdToken(),r=await pr(n,Ri(e,{idToken:t}));X(r?.users.length,e,"internal-error");const s=r.users[0];n._notifyReloadListener(s);const i=s.providerUserInfo?.length?Cd(s.providerUserInfo):[],a=k_(n.providerData,i),c=n.isAnonymous,l=!(n.email&&s.passwordHash)&&!a?.length,h=c?l:!1,f={uid:s.localId,displayName:s.displayName||null,photoURL:s.photoUrl||null,email:s.email||null,emailVerified:s.emailVerified||!1,phoneNumber:s.phoneNumber||null,tenantId:s.tenantId||null,providerData:a,metadata:new wa(s.createdAt,s.lastLoginAt),isAnonymous:h};Object.assign(n,f)}async function A_(n){const e=Ce(n);await Ci(e),await e.auth._persistUserIfCurrent(e),e.auth._notifyListenersIfCurrent(e)}function k_(n,e){return[...n.filter(r=>!e.some(s=>s.providerId===r.providerId)),...e]}function Cd(n){return n.map(({providerId:e,...t})=>({providerId:e,uid:t.rawId||"",displayName:t.displayName||null,email:t.email||null,phoneNumber:t.phoneNumber||null,photoURL:t.photoUrl||null}))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function R_(n,e){const t=await kd(n,{},async()=>{const r=Rs({grant_type:"refresh_token",refresh_token:e}).slice(1),{tokenApiHost:s,apiKey:i}=n.config,a=await Rd(n,s,"/v1/token",`key=${i}`),c=await n._getAdditionalHeaders();c["Content-Type"]="application/x-www-form-urlencoded";const l={method:"POST",headers:c,body:r};return n.emulatorConfig&&Cs(n.emulatorConfig.host)&&(l.credentials="include"),Ad.fetch()(a,l)});return{accessToken:t.access_token,expiresIn:t.expires_in,refreshToken:t.refresh_token}}async function C_(n,e){return Rt(n,"POST","/v2/accounts:revokeToken",jt(n,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class or{constructor(){this.refreshToken=null,this.accessToken=null,this.expirationTime=null}get isExpired(){return!this.expirationTime||Date.now()>this.expirationTime-3e4}updateFromServerResponse(e){X(e.idToken,"internal-error"),X(typeof e.idToken<"u","internal-error"),X(typeof e.refreshToken<"u","internal-error");const t="expiresIn"in e&&typeof e.expiresIn<"u"?Number(e.expiresIn):pu(e.idToken);this.updateTokensAndExpiration(e.idToken,e.refreshToken,t)}updateFromIdToken(e){X(e.length!==0,"internal-error");const t=pu(e);this.updateTokensAndExpiration(e,null,t)}async getToken(e,t=!1){return!t&&this.accessToken&&!this.isExpired?this.accessToken:(X(this.refreshToken,e,"user-token-expired"),this.refreshToken?(await this.refresh(e,this.refreshToken),this.accessToken):null)}clearRefreshToken(){this.refreshToken=null}async refresh(e,t){const{accessToken:r,refreshToken:s,expiresIn:i}=await R_(e,t);this.updateTokensAndExpiration(r,s,Number(i))}updateTokensAndExpiration(e,t,r){this.refreshToken=t||null,this.accessToken=e||null,this.expirationTime=Date.now()+r*1e3}static fromJSON(e,t){const{refreshToken:r,accessToken:s,expirationTime:i}=t,a=new or;return r&&(X(typeof r=="string","internal-error",{appName:e}),a.refreshToken=r),s&&(X(typeof s=="string","internal-error",{appName:e}),a.accessToken=s),i&&(X(typeof i=="number","internal-error",{appName:e}),a.expirationTime=i),a}toJSON(){return{refreshToken:this.refreshToken,accessToken:this.accessToken,expirationTime:this.expirationTime}}_assign(e){this.accessToken=e.accessToken,this.refreshToken=e.refreshToken,this.expirationTime=e.expirationTime}_clone(){return Object.assign(new or,this.toJSON())}_performRefresh(){return Nt("not implemented")}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Xt(n,e){X(typeof n=="string"||typeof n>"u","internal-error",{appName:e})}class ut{constructor({uid:e,auth:t,stsTokenManager:r,...s}){this.providerId="firebase",this.proactiveRefresh=new S_(this),this.reloadUserInfo=null,this.reloadListener=null,this.uid=e,this.auth=t,this.stsTokenManager=r,this.accessToken=r.accessToken,this.displayName=s.displayName||null,this.email=s.email||null,this.emailVerified=s.emailVerified||!1,this.phoneNumber=s.phoneNumber||null,this.photoURL=s.photoURL||null,this.isAnonymous=s.isAnonymous||!1,this.tenantId=s.tenantId||null,this.providerData=s.providerData?[...s.providerData]:[],this.metadata=new wa(s.createdAt||void 0,s.lastLoginAt||void 0)}async getIdToken(e){const t=await pr(this,this.stsTokenManager.getToken(this.auth,e));return X(t,this.auth,"internal-error"),this.accessToken!==t&&(this.accessToken=t,await this.auth._persistUserIfCurrent(this),this.auth._notifyListenersIfCurrent(this)),t}getIdTokenResult(e){return I_(this,e)}reload(){return A_(this)}_assign(e){this!==e&&(X(this.uid===e.uid,this.auth,"internal-error"),this.displayName=e.displayName,this.photoURL=e.photoURL,this.email=e.email,this.emailVerified=e.emailVerified,this.phoneNumber=e.phoneNumber,this.isAnonymous=e.isAnonymous,this.tenantId=e.tenantId,this.providerData=e.providerData.map(t=>({...t})),this.metadata._copy(e.metadata),this.stsTokenManager._assign(e.stsTokenManager))}_clone(e){const t=new ut({...this,auth:e,stsTokenManager:this.stsTokenManager._clone()});return t.metadata._copy(this.metadata),t}_onReload(e){X(!this.reloadListener,this.auth,"internal-error"),this.reloadListener=e,this.reloadUserInfo&&(this._notifyReloadListener(this.reloadUserInfo),this.reloadUserInfo=null)}_notifyReloadListener(e){this.reloadListener?this.reloadListener(e):this.reloadUserInfo=e}_startProactiveRefresh(){this.proactiveRefresh._start()}_stopProactiveRefresh(){this.proactiveRefresh._stop()}async _updateTokensIfNecessary(e,t=!1){let r=!1;e.idToken&&e.idToken!==this.stsTokenManager.accessToken&&(this.stsTokenManager.updateFromServerResponse(e),r=!0),t&&await Ci(this),await this.auth._persistUserIfCurrent(this),r&&this.auth._notifyListenersIfCurrent(this)}async delete(){if(Ye(this.auth.app))return Promise.reject(Mt(this.auth));const e=await this.getIdToken();return await pr(this,E_(this.auth,{idToken:e})),this.stsTokenManager.clearRefreshToken(),this.auth.signOut()}toJSON(){return{uid:this.uid,email:this.email||void 0,emailVerified:this.emailVerified,displayName:this.displayName||void 0,isAnonymous:this.isAnonymous,photoURL:this.photoURL||void 0,phoneNumber:this.phoneNumber||void 0,tenantId:this.tenantId||void 0,providerData:this.providerData.map(e=>({...e})),stsTokenManager:this.stsTokenManager.toJSON(),_redirectEventId:this._redirectEventId,...this.metadata.toJSON(),apiKey:this.auth.config.apiKey,appName:this.auth.name}}get refreshToken(){return this.stsTokenManager.refreshToken||""}static _fromJSON(e,t){const r=t.displayName??void 0,s=t.email??void 0,i=t.phoneNumber??void 0,a=t.photoURL??void 0,c=t.tenantId??void 0,l=t._redirectEventId??void 0,h=t.createdAt??void 0,f=t.lastLoginAt??void 0,{uid:m,emailVerified:E,isAnonymous:S,providerData:C,stsTokenManager:k}=t;X(m&&k,e,"internal-error");const T=or.fromJSON(this.name,k);X(typeof m=="string",e,"internal-error"),Xt(r,e.name),Xt(s,e.name),X(typeof E=="boolean",e,"internal-error"),X(typeof S=="boolean",e,"internal-error"),Xt(i,e.name),Xt(a,e.name),Xt(c,e.name),Xt(l,e.name),Xt(h,e.name),Xt(f,e.name);const M=new ut({uid:m,auth:e,email:s,emailVerified:E,displayName:r,isAnonymous:S,photoURL:a,phoneNumber:i,tenantId:c,stsTokenManager:T,createdAt:h,lastLoginAt:f});return C&&Array.isArray(C)&&(M.providerData=C.map(U=>({...U}))),l&&(M._redirectEventId=l),M}static async _fromIdTokenResponse(e,t,r=!1){const s=new or;s.updateFromServerResponse(t);const i=new ut({uid:t.localId,auth:e,stsTokenManager:s,isAnonymous:r});return await Ci(i),i}static async _fromGetAccountInfoResponse(e,t,r){const s=t.users[0];X(s.localId!==void 0,"internal-error");const i=s.providerUserInfo!==void 0?Cd(s.providerUserInfo):[],a=!(s.email&&s.passwordHash)&&!i?.length,c=new or;c.updateFromIdToken(r);const l=new ut({uid:s.localId,auth:e,stsTokenManager:c,isAnonymous:a}),h={uid:s.localId,displayName:s.displayName||null,photoURL:s.photoUrl||null,email:s.email||null,emailVerified:s.emailVerified||!1,phoneNumber:s.phoneNumber||null,tenantId:s.tenantId||null,providerData:i,metadata:new wa(s.createdAt,s.lastLoginAt),isAnonymous:!(s.email&&s.passwordHash)&&!i?.length};return Object.assign(l,h),l}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const mu=new Map;function Dt(n){Lt(n instanceof Function,"Expected a class definition");let e=mu.get(n);return e?(Lt(e instanceof n,"Instance stored in cache mismatched with class"),e):(e=new n,mu.set(n,e),e)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Pd{constructor(){this.type="NONE",this.storage={}}async _isAvailable(){return!0}async _set(e,t){this.storage[e]=t}async _get(e){const t=this.storage[e];return t===void 0?null:t}async _remove(e){delete this.storage[e]}_addListener(e,t){}_removeListener(e,t){}}Pd.type="NONE";const gu=Pd;/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ui(n,e,t){return`firebase:${n}:${e}:${t}`}class ar{constructor(e,t,r){this.persistence=e,this.auth=t,this.userKey=r;const{config:s,name:i}=this.auth;this.fullUserKey=ui(this.userKey,s.apiKey,i),this.fullPersistenceKey=ui("persistence",s.apiKey,i),this.boundEventHandler=t._onStorageEvent.bind(t),this.persistence._addListener(this.fullUserKey,this.boundEventHandler)}setCurrentUser(e){return this.persistence._set(this.fullUserKey,e.toJSON())}async getCurrentUser(){const e=await this.persistence._get(this.fullUserKey);if(!e)return null;if(typeof e=="string"){const t=await Ri(this.auth,{idToken:e}).catch(()=>{});return t?ut._fromGetAccountInfoResponse(this.auth,t,e):null}return ut._fromJSON(this.auth,e)}removeCurrentUser(){return this.persistence._remove(this.fullUserKey)}savePersistenceForRedirect(){return this.persistence._set(this.fullPersistenceKey,this.persistence.type)}async setPersistence(e){if(this.persistence===e)return;const t=await this.getCurrentUser();if(await this.removeCurrentUser(),this.persistence=e,t)return this.setCurrentUser(t)}delete(){this.persistence._removeListener(this.fullUserKey,this.boundEventHandler)}static async create(e,t,r="authUser"){if(!t.length)return new ar(Dt(gu),e,r);const s=(await Promise.all(t.map(async h=>{if(await h._isAvailable())return h}))).filter(h=>h);let i=s[0]||Dt(gu);const a=ui(r,e.config.apiKey,e.name);let c=null;for(const h of t)try{const f=await h._get(a);if(f){let m;if(typeof f=="string"){const E=await Ri(e,{idToken:f}).catch(()=>{});if(!E)break;m=await ut._fromGetAccountInfoResponse(e,E,f)}else m=ut._fromJSON(e,f);h!==i&&(c=m),i=h;break}}catch{}const l=s.filter(h=>h._shouldAllowMigration);return!i._shouldAllowMigration||!l.length?new ar(i,e,r):(i=l[0],c&&await i._set(a,c.toJSON()),await Promise.all(t.map(async h=>{if(h!==i)try{await h._remove(a)}catch{}})),new ar(i,e,r))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function yu(n){const e=n.toLowerCase();if(e.includes("opera/")||e.includes("opr/")||e.includes("opios/"))return"Opera";if(Md(e))return"IEMobile";if(e.includes("msie")||e.includes("trident/"))return"IE";if(e.includes("edge/"))return"Edge";if(Nd(e))return"Firefox";if(e.includes("silk/"))return"Silk";if(Vd(e))return"Blackberry";if(Ld(e))return"Webos";if(Dd(e))return"Safari";if((e.includes("chrome/")||Od(e))&&!e.includes("edge/"))return"Chrome";if(xd(e))return"Android";{const t=/([a-zA-Z\d\.]+)\/[a-zA-Z\d\.]*$/,r=n.match(t);if(r?.length===2)return r[1]}return"Other"}function Nd(n=Ke()){return/firefox\//i.test(n)}function Dd(n=Ke()){const e=n.toLowerCase();return e.includes("safari/")&&!e.includes("chrome/")&&!e.includes("crios/")&&!e.includes("android")}function Od(n=Ke()){return/crios\//i.test(n)}function Md(n=Ke()){return/iemobile/i.test(n)}function xd(n=Ke()){return/android/i.test(n)}function Vd(n=Ke()){return/blackberry/i.test(n)}function Ld(n=Ke()){return/webos/i.test(n)}function nc(n=Ke()){return/iphone|ipad|ipod/i.test(n)||/macintosh/i.test(n)&&/mobile/i.test(n)}function P_(n=Ke()){return nc(n)&&!!window.navigator?.standalone}function N_(){return Ug()&&document.documentMode===10}function Fd(n=Ke()){return nc(n)||xd(n)||Ld(n)||Vd(n)||/windows phone/i.test(n)||Md(n)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ud(n,e=[]){let t;switch(n){case"Browser":t=yu(Ke());break;case"Worker":t=`${yu(Ke())}-${n}`;break;default:t=n}const r=e.length?e.join(","):"FirebaseCore-web";return`${t}/JsCore/${zn}/${r}`}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class D_{constructor(e){this.auth=e,this.queue=[]}pushCallback(e,t){const r=i=>new Promise((a,c)=>{try{const l=e(i);a(l)}catch(l){c(l)}});r.onAbort=t,this.queue.push(r);const s=this.queue.length-1;return()=>{this.queue[s]=()=>Promise.resolve()}}async runMiddleware(e){if(this.auth.currentUser===e)return;const t=[];try{for(const r of this.queue)await r(e),r.onAbort&&t.push(r.onAbort)}catch(r){t.reverse();for(const s of t)try{s()}catch{}throw this.auth._errorFactory.create("login-blocked",{originalMessage:r?.message})}}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function O_(n,e={}){return Rt(n,"GET","/v2/passwordPolicy",jt(n,e))}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const M_=6;class x_{constructor(e){const t=e.customStrengthOptions;this.customStrengthOptions={},this.customStrengthOptions.minPasswordLength=t.minPasswordLength??M_,t.maxPasswordLength&&(this.customStrengthOptions.maxPasswordLength=t.maxPasswordLength),t.containsLowercaseCharacter!==void 0&&(this.customStrengthOptions.containsLowercaseLetter=t.containsLowercaseCharacter),t.containsUppercaseCharacter!==void 0&&(this.customStrengthOptions.containsUppercaseLetter=t.containsUppercaseCharacter),t.containsNumericCharacter!==void 0&&(this.customStrengthOptions.containsNumericCharacter=t.containsNumericCharacter),t.containsNonAlphanumericCharacter!==void 0&&(this.customStrengthOptions.containsNonAlphanumericCharacter=t.containsNonAlphanumericCharacter),this.enforcementState=e.enforcementState,this.enforcementState==="ENFORCEMENT_STATE_UNSPECIFIED"&&(this.enforcementState="OFF"),this.allowedNonAlphanumericCharacters=e.allowedNonAlphanumericCharacters?.join("")??"",this.forceUpgradeOnSignin=e.forceUpgradeOnSignin??!1,this.schemaVersion=e.schemaVersion}validatePassword(e){const t={isValid:!0,passwordPolicy:this};return this.validatePasswordLengthOptions(e,t),this.validatePasswordCharacterOptions(e,t),t.isValid&&(t.isValid=t.meetsMinPasswordLength??!0),t.isValid&&(t.isValid=t.meetsMaxPasswordLength??!0),t.isValid&&(t.isValid=t.containsLowercaseLetter??!0),t.isValid&&(t.isValid=t.containsUppercaseLetter??!0),t.isValid&&(t.isValid=t.containsNumericCharacter??!0),t.isValid&&(t.isValid=t.containsNonAlphanumericCharacter??!0),t}validatePasswordLengthOptions(e,t){const r=this.customStrengthOptions.minPasswordLength,s=this.customStrengthOptions.maxPasswordLength;r&&(t.meetsMinPasswordLength=e.length>=r),s&&(t.meetsMaxPasswordLength=e.length<=s)}validatePasswordCharacterOptions(e,t){this.updatePasswordCharacterOptionsStatuses(t,!1,!1,!1,!1);let r;for(let s=0;s<e.length;s++)r=e.charAt(s),this.updatePasswordCharacterOptionsStatuses(t,r>="a"&&r<="z",r>="A"&&r<="Z",r>="0"&&r<="9",this.allowedNonAlphanumericCharacters.includes(r))}updatePasswordCharacterOptionsStatuses(e,t,r,s,i){this.customStrengthOptions.containsLowercaseLetter&&(e.containsLowercaseLetter||(e.containsLowercaseLetter=t)),this.customStrengthOptions.containsUppercaseLetter&&(e.containsUppercaseLetter||(e.containsUppercaseLetter=r)),this.customStrengthOptions.containsNumericCharacter&&(e.containsNumericCharacter||(e.containsNumericCharacter=s)),this.customStrengthOptions.containsNonAlphanumericCharacter&&(e.containsNonAlphanumericCharacter||(e.containsNonAlphanumericCharacter=i))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class V_{constructor(e,t,r,s){this.app=e,this.heartbeatServiceProvider=t,this.appCheckServiceProvider=r,this.config=s,this.currentUser=null,this.emulatorConfig=null,this.operations=Promise.resolve(),this.authStateSubscription=new _u(this),this.idTokenSubscription=new _u(this),this.beforeStateQueue=new D_(this),this.redirectUser=null,this.isProactiveRefreshEnabled=!1,this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION=1,this._canInitEmulator=!0,this._isInitialized=!1,this._deleted=!1,this._initializationPromise=null,this._popupRedirectResolver=null,this._errorFactory=Sd,this._agentRecaptchaConfig=null,this._tenantRecaptchaConfigs={},this._projectPasswordPolicy=null,this._tenantPasswordPolicies={},this._resolvePersistenceManagerAvailable=void 0,this.lastNotifiedUid=void 0,this.languageCode=null,this.tenantId=null,this.settings={appVerificationDisabledForTesting:!1},this.frameworks=[],this.name=e.name,this.clientVersion=s.sdkClientVersion,this._persistenceManagerAvailable=new Promise(i=>this._resolvePersistenceManagerAvailable=i)}_initializeWithPersistence(e,t){return t&&(this._popupRedirectResolver=Dt(t)),this._initializationPromise=this.queue(async()=>{if(!this._deleted&&(this.persistenceManager=await ar.create(this,e),this._resolvePersistenceManagerAvailable?.(),!this._deleted)){if(this._popupRedirectResolver?._shouldInitProactively)try{await this._popupRedirectResolver._initialize(this)}catch{}await this.initializeCurrentUser(t),this.lastNotifiedUid=this.currentUser?.uid||null,!this._deleted&&(this._isInitialized=!0)}}),this._initializationPromise}async _onStorageEvent(){if(this._deleted)return;const e=await this.assertedPersistence.getCurrentUser();if(!(!this.currentUser&&!e)){if(this.currentUser&&e&&this.currentUser.uid===e.uid){this._currentUser._assign(e),await this.currentUser.getIdToken();return}await this._updateCurrentUser(e,!0)}}async initializeCurrentUserFromIdToken(e){try{const t=await Ri(this,{idToken:e}),r=await ut._fromGetAccountInfoResponse(this,t,e);await this.directlySetCurrentUser(r)}catch{await this.directlySetCurrentUser(null)}}async initializeCurrentUser(e){if(Ye(this.app)){const i=this.app.settings.authIdToken;return i?new Promise(a=>{setTimeout(()=>this.initializeCurrentUserFromIdToken(i).then(a,a))}):this.directlySetCurrentUser(null)}const t=await this.assertedPersistence.getCurrentUser();let r=t,s=!1;if(e&&this.config.authDomain){await this.getOrInitRedirectPersistenceManager();const i=this.redirectUser?._redirectEventId,a=r?._redirectEventId,c=await this.tryRedirectSignIn(e);(!i||i===a)&&c?.user&&(r=c.user,s=!0)}if(!r)return this.directlySetCurrentUser(null);if(!r._redirectEventId){if(s)try{await this.beforeStateQueue.runMiddleware(r)}catch(i){r=t,this._popupRedirectResolver._overrideRedirectResult(this,()=>Promise.reject(i))}return r?this.reloadAndSetCurrentUserOrClear(r):this.directlySetCurrentUser(null)}return X(this._popupRedirectResolver,this,"argument-error"),await this.getOrInitRedirectPersistenceManager(),this.redirectUser&&this.redirectUser._redirectEventId===r._redirectEventId?this.directlySetCurrentUser(r):this.reloadAndSetCurrentUserOrClear(r)}async tryRedirectSignIn(e){let t=null;try{t=await this._popupRedirectResolver._completeRedirectFn(this,e,!0)}catch{await this._setRedirectUser(null)}return t}async reloadAndSetCurrentUserOrClear(e){try{await Ci(e)}catch(t){if(t?.code!=="auth/network-request-failed")return this.directlySetCurrentUser(null)}return this.directlySetCurrentUser(e)}useDeviceLanguage(){this.languageCode=p_()}async _delete(){this._deleted=!0}async updateCurrentUser(e){if(Ye(this.app))return Promise.reject(Mt(this));const t=e?Ce(e):null;return t&&X(t.auth.config.apiKey===this.config.apiKey,this,"invalid-user-token"),this._updateCurrentUser(t&&t._clone(this))}async _updateCurrentUser(e,t=!1){if(!this._deleted)return e&&X(this.tenantId===e.tenantId,this,"tenant-id-mismatch"),t||await this.beforeStateQueue.runMiddleware(e),this.queue(async()=>{await this.directlySetCurrentUser(e),this.notifyAuthListeners()})}async signOut(){return Ye(this.app)?Promise.reject(Mt(this)):(await this.beforeStateQueue.runMiddleware(null),(this.redirectPersistenceManager||this._popupRedirectResolver)&&await this._setRedirectUser(null),this._updateCurrentUser(null,!0))}setPersistence(e){return Ye(this.app)?Promise.reject(Mt(this)):this.queue(async()=>{await this.assertedPersistence.setPersistence(Dt(e))})}_getRecaptchaConfig(){return this.tenantId==null?this._agentRecaptchaConfig:this._tenantRecaptchaConfigs[this.tenantId]}async validatePassword(e){this._getPasswordPolicyInternal()||await this._updatePasswordPolicy();const t=this._getPasswordPolicyInternal();return t.schemaVersion!==this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION?Promise.reject(this._errorFactory.create("unsupported-password-policy-schema-version",{})):t.validatePassword(e)}_getPasswordPolicyInternal(){return this.tenantId===null?this._projectPasswordPolicy:this._tenantPasswordPolicies[this.tenantId]}async _updatePasswordPolicy(){const e=await O_(this),t=new x_(e);this.tenantId===null?this._projectPasswordPolicy=t:this._tenantPasswordPolicies[this.tenantId]=t}_getPersistenceType(){return this.assertedPersistence.persistence.type}_getPersistence(){return this.assertedPersistence.persistence}_updateErrorMap(e){this._errorFactory=new vn("auth","Firebase",e())}onAuthStateChanged(e,t,r){return this.registerStateListener(this.authStateSubscription,e,t,r)}beforeAuthStateChanged(e,t){return this.beforeStateQueue.pushCallback(e,t)}onIdTokenChanged(e,t,r){return this.registerStateListener(this.idTokenSubscription,e,t,r)}authStateReady(){return new Promise((e,t)=>{if(this.currentUser)e();else{const r=this.onAuthStateChanged(()=>{r(),e()},t)}})}async revokeAccessToken(e){if(this.currentUser){const t=await this.currentUser.getIdToken(),r={providerId:"apple.com",tokenType:"ACCESS_TOKEN",token:e,idToken:t};this.tenantId!=null&&(r.tenantId=this.tenantId),await C_(this,r)}}toJSON(){return{apiKey:this.config.apiKey,authDomain:this.config.authDomain,appName:this.name,currentUser:this._currentUser?.toJSON()}}async _setRedirectUser(e,t){const r=await this.getOrInitRedirectPersistenceManager(t);return e===null?r.removeCurrentUser():r.setCurrentUser(e)}async getOrInitRedirectPersistenceManager(e){if(!this.redirectPersistenceManager){const t=e&&Dt(e)||this._popupRedirectResolver;X(t,this,"argument-error"),this.redirectPersistenceManager=await ar.create(this,[Dt(t._redirectPersistence)],"redirectUser"),this.redirectUser=await this.redirectPersistenceManager.getCurrentUser()}return this.redirectPersistenceManager}async _redirectUserForId(e){return this._isInitialized&&await this.queue(async()=>{}),this._currentUser?._redirectEventId===e?this._currentUser:this.redirectUser?._redirectEventId===e?this.redirectUser:null}async _persistUserIfCurrent(e){if(e===this.currentUser)return this.queue(async()=>this.directlySetCurrentUser(e))}_notifyListenersIfCurrent(e){e===this.currentUser&&this.notifyAuthListeners()}_key(){return`${this.config.authDomain}:${this.config.apiKey}:${this.name}`}_startProactiveRefresh(){this.isProactiveRefreshEnabled=!0,this.currentUser&&this._currentUser._startProactiveRefresh()}_stopProactiveRefresh(){this.isProactiveRefreshEnabled=!1,this.currentUser&&this._currentUser._stopProactiveRefresh()}get _currentUser(){return this.currentUser}notifyAuthListeners(){if(!this._isInitialized)return;this.idTokenSubscription.next(this.currentUser);const e=this.currentUser?.uid??null;this.lastNotifiedUid!==e&&(this.lastNotifiedUid=e,this.authStateSubscription.next(this.currentUser))}registerStateListener(e,t,r,s){if(this._deleted)return()=>{};const i=typeof t=="function"?t:t.next.bind(t);let a=!1;const c=this._isInitialized?Promise.resolve():this._initializationPromise;if(X(c,this,"internal-error"),c.then(()=>{a||i(this.currentUser)}),typeof t=="function"){const l=e.addObserver(t,r,s);return()=>{a=!0,l()}}else{const l=e.addObserver(t);return()=>{a=!0,l()}}}async directlySetCurrentUser(e){this.currentUser&&this.currentUser!==e&&this._currentUser._stopProactiveRefresh(),e&&this.isProactiveRefreshEnabled&&e._startProactiveRefresh(),this.currentUser=e,e?await this.assertedPersistence.setCurrentUser(e):await this.assertedPersistence.removeCurrentUser()}queue(e){return this.operations=this.operations.then(e,e),this.operations}get assertedPersistence(){return X(this.persistenceManager,this,"internal-error"),this.persistenceManager}_logFramework(e){!e||this.frameworks.includes(e)||(this.frameworks.push(e),this.frameworks.sort(),this.clientVersion=Ud(this.config.clientPlatform,this._getFrameworks()))}_getFrameworks(){return this.frameworks}async _getAdditionalHeaders(){const e={"X-Client-Version":this.clientVersion};this.app.options.appId&&(e["X-Firebase-gmpid"]=this.app.options.appId);const t=await this.heartbeatServiceProvider.getImmediate({optional:!0})?.getHeartbeatsHeader();t&&(e["X-Firebase-Client"]=t);const r=await this._getAppCheckToken();return r&&(e["X-Firebase-AppCheck"]=r),e}async _getAppCheckToken(){if(Ye(this.app)&&this.app.settings.appCheckToken)return this.app.settings.appCheckToken;const e=await this.appCheckServiceProvider.getImmediate({optional:!0})?.getToken();return e?.error&&u_(`Error while retrieving App Check token: ${e.error}`),e?.token}}function zt(n){return Ce(n)}class _u{constructor(e){this.auth=e,this.observer=null,this.addObserver=Wg(t=>this.observer=t)}get next(){return X(this.observer,this.auth,"internal-error"),this.observer.next.bind(this.observer)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let oo={async loadJS(){throw new Error("Unable to load external scripts")},recaptchaV2Script:"",recaptchaEnterpriseScript:"",gapiScript:""};function L_(n){oo=n}function Bd(n){return oo.loadJS(n)}function F_(){return oo.recaptchaEnterpriseScript}function U_(){return oo.gapiScript}function B_(n){return`__${n}${Math.floor(Math.random()*1e6)}`}class $_{constructor(){this.enterprise=new j_}ready(e){e()}execute(e,t){return Promise.resolve("token")}render(e,t){return""}}class j_{ready(e){e()}execute(e,t){return Promise.resolve("token")}render(e,t){return""}}const z_="recaptcha-enterprise",$d="NO_RECAPTCHA";class q_{constructor(e){this.type=z_,this.auth=zt(e)}async verify(e="verify",t=!1){async function r(i){if(!t){if(i.tenantId==null&&i._agentRecaptchaConfig!=null)return i._agentRecaptchaConfig.siteKey;if(i.tenantId!=null&&i._tenantRecaptchaConfigs[i.tenantId]!==void 0)return i._tenantRecaptchaConfigs[i.tenantId].siteKey}return new Promise(async(a,c)=>{b_(i,{clientType:"CLIENT_TYPE_WEB",version:"RECAPTCHA_ENTERPRISE"}).then(l=>{if(l.recaptchaKey===void 0)c(new Error("recaptcha Enterprise site key undefined"));else{const h=new v_(l);return i.tenantId==null?i._agentRecaptchaConfig=h:i._tenantRecaptchaConfigs[i.tenantId]=h,a(h.siteKey)}}).catch(l=>{c(l)})})}function s(i,a,c){const l=window.grecaptcha;fu(l)?l.enterprise.ready(()=>{l.enterprise.execute(i,{action:e}).then(h=>{a(h)}).catch(()=>{a($d)})}):c(Error("No reCAPTCHA enterprise script loaded."))}return this.auth.settings.appVerificationDisabledForTesting?new $_().execute("siteKey",{action:"verify"}):new Promise((i,a)=>{r(this.auth).then(c=>{if(!t&&fu(window.grecaptcha))s(c,i,a);else{if(typeof window>"u"){a(new Error("RecaptchaVerifier is only supported in browser"));return}let l=F_();l.length!==0&&(l+=c),Bd(l).then(()=>{s(c,i,a)}).catch(h=>{a(h)})}}).catch(c=>{a(c)})})}}async function wu(n,e,t,r=!1,s=!1){const i=new q_(n);let a;if(s)a=$d;else try{a=await i.verify(t)}catch{a=await i.verify(t,!0)}const c={...e};if(t==="mfaSmsEnrollment"||t==="mfaSmsSignIn"){if("phoneEnrollmentInfo"in c){const l=c.phoneEnrollmentInfo.phoneNumber,h=c.phoneEnrollmentInfo.recaptchaToken;Object.assign(c,{phoneEnrollmentInfo:{phoneNumber:l,recaptchaToken:h,captchaResponse:a,clientType:"CLIENT_TYPE_WEB",recaptchaVersion:"RECAPTCHA_ENTERPRISE"}})}else if("phoneSignInInfo"in c){const l=c.phoneSignInInfo.recaptchaToken;Object.assign(c,{phoneSignInInfo:{recaptchaToken:l,captchaResponse:a,clientType:"CLIENT_TYPE_WEB",recaptchaVersion:"RECAPTCHA_ENTERPRISE"}})}return c}return r?Object.assign(c,{captchaResp:a}):Object.assign(c,{captchaResponse:a}),Object.assign(c,{clientType:"CLIENT_TYPE_WEB"}),Object.assign(c,{recaptchaVersion:"RECAPTCHA_ENTERPRISE"}),c}async function Pi(n,e,t,r,s){if(n._getRecaptchaConfig()?.isProviderEnabled("EMAIL_PASSWORD_PROVIDER")){const i=await wu(n,e,t,t==="getOobCode");return r(n,i)}else return r(n,e).catch(async i=>{if(i.code==="auth/missing-recaptcha-token"){const a=await wu(n,e,t,t==="getOobCode");return r(n,a)}else return Promise.reject(i)})}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function H_(n,e){const t=$t(n,"auth");if(t.isInitialized()){const s=t.getImmediate(),i=t.getOptions();if(un(i,e??{}))return s;at(s,"already-initialized")}return t.initialize({options:e})}function W_(n,e){const t=e?.persistence||[],r=(Array.isArray(t)?t:[t]).map(Dt);e?.errorMap&&n._updateErrorMap(e.errorMap),n._initializeWithPersistence(r,e?.popupRedirectResolver)}function G_(n,e,t){const r=zt(n);X(/^https?:\/\//.test(e),r,"invalid-emulator-scheme");const s=!1,i=jd(e),{host:a,port:c}=K_(e),l=c===null?"":`:${c}`,h={url:`${i}//${a}${l}/`},f=Object.freeze({host:a,port:c,protocol:i.replace(":",""),options:Object.freeze({disableWarnings:s})});if(!r._canInitEmulator){X(r.config.emulator&&r.emulatorConfig,r,"emulator-config-failed"),X(un(h,r.config.emulator)&&un(f,r.emulatorConfig),r,"emulator-config-failed");return}r.config.emulator=h,r.emulatorConfig=f,r.settings.appVerificationDisabledForTesting=!0,Cs(a)?yd(`${i}//${a}${l}`):J_()}function jd(n){const e=n.indexOf(":");return e<0?"":n.substr(0,e+1)}function K_(n){const e=jd(n),t=/(\/\/)?([^?#/]+)/.exec(n.substr(e.length));if(!t)return{host:"",port:null};const r=t[2].split("@").pop()||"",s=/^(\[[^\]]+\])(:|$)/.exec(r);if(s){const i=s[1];return{host:i,port:vu(r.substr(i.length+1))}}else{const[i,a]=r.split(":");return{host:i,port:vu(a)}}}function vu(n){if(!n)return null;const e=Number(n);return isNaN(e)?null:e}function J_(){function n(){const e=document.createElement("p"),t=e.style;e.innerText="Running in emulator mode. Do not use with production credentials.",t.position="fixed",t.width="100%",t.backgroundColor="#ffffff",t.border=".1em solid #000000",t.color="#b50000",t.bottom="0px",t.left="0px",t.margin="0px",t.zIndex="10000",t.textAlign="center",e.classList.add("firebase-emulator-warning"),document.body.appendChild(e)}typeof window<"u"&&typeof document<"u"&&(document.readyState==="loading"?window.addEventListener("DOMContentLoaded",n):n())}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class rc{constructor(e,t){this.providerId=e,this.signInMethod=t}toJSON(){return Nt("not implemented")}_getIdTokenResponse(e){return Nt("not implemented")}_linkToIdToken(e,t){return Nt("not implemented")}_getReauthenticationResolver(e){return Nt("not implemented")}}async function Y_(n,e){return Rt(n,"POST","/v1/accounts:signUp",e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Q_(n,e){return Os(n,"POST","/v1/accounts:signInWithPassword",jt(n,e))}async function zd(n,e){return Rt(n,"POST","/v1/accounts:sendOobCode",jt(n,e))}async function X_(n,e){return zd(n,e)}async function Z_(n,e){return zd(n,e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function ew(n,e){return Os(n,"POST","/v1/accounts:signInWithEmailLink",jt(n,e))}async function tw(n,e){return Os(n,"POST","/v1/accounts:signInWithEmailLink",jt(n,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ms extends rc{constructor(e,t,r,s=null){super("password",r),this._email=e,this._password=t,this._tenantId=s}static _fromEmailAndPassword(e,t){return new ms(e,t,"password")}static _fromEmailAndCode(e,t,r=null){return new ms(e,t,"emailLink",r)}toJSON(){return{email:this._email,password:this._password,signInMethod:this.signInMethod,tenantId:this._tenantId}}static fromJSON(e){const t=typeof e=="string"?JSON.parse(e):e;if(t?.email&&t?.password){if(t.signInMethod==="password")return this._fromEmailAndPassword(t.email,t.password);if(t.signInMethod==="emailLink")return this._fromEmailAndCode(t.email,t.password,t.tenantId)}return null}async _getIdTokenResponse(e){switch(this.signInMethod){case"password":const t={returnSecureToken:!0,email:this._email,password:this._password,clientType:"CLIENT_TYPE_WEB"};return Pi(e,t,"signInWithPassword",Q_);case"emailLink":return ew(e,{email:this._email,oobCode:this._password});default:at(e,"internal-error")}}async _linkToIdToken(e,t){switch(this.signInMethod){case"password":const r={idToken:t,returnSecureToken:!0,email:this._email,password:this._password,clientType:"CLIENT_TYPE_WEB"};return Pi(e,r,"signUpPassword",Y_);case"emailLink":return tw(e,{idToken:t,email:this._email,oobCode:this._password});default:at(e,"internal-error")}}_getReauthenticationResolver(e){return this._getIdTokenResponse(e)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function cr(n,e){return Os(n,"POST","/v1/accounts:signInWithIdp",jt(n,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const nw="http://localhost";class Ft extends rc{constructor(){super(...arguments),this.pendingToken=null}static _fromParams(e){const t=new Ft(e.providerId,e.signInMethod);return e.idToken||e.accessToken?(e.idToken&&(t.idToken=e.idToken),e.accessToken&&(t.accessToken=e.accessToken),e.nonce&&!e.pendingToken&&(t.nonce=e.nonce),e.pendingToken&&(t.pendingToken=e.pendingToken)):e.oauthToken&&e.oauthTokenSecret?(t.accessToken=e.oauthToken,t.secret=e.oauthTokenSecret):at("argument-error"),t}toJSON(){return{idToken:this.idToken,accessToken:this.accessToken,secret:this.secret,nonce:this.nonce,pendingToken:this.pendingToken,providerId:this.providerId,signInMethod:this.signInMethod}}static fromJSON(e){const t=typeof e=="string"?JSON.parse(e):e,{providerId:r,signInMethod:s,...i}=t;if(!r||!s)return null;const a=new Ft(r,s);return a.idToken=i.idToken||void 0,a.accessToken=i.accessToken||void 0,a.secret=i.secret,a.nonce=i.nonce,a.pendingToken=i.pendingToken||null,a}_getIdTokenResponse(e){const t=this.buildRequest();return cr(e,t)}_linkToIdToken(e,t){const r=this.buildRequest();return r.idToken=t,cr(e,r)}_getReauthenticationResolver(e){const t=this.buildRequest();return t.autoCreate=!1,cr(e,t)}buildRequest(){const e={requestUri:nw,returnSecureToken:!0};if(this.pendingToken)e.pendingToken=this.pendingToken;else{const t={};this.idToken&&(t.id_token=this.idToken),this.accessToken&&(t.access_token=this.accessToken),this.secret&&(t.oauth_token_secret=this.secret),t.providerId=this.providerId,this.nonce&&!this.pendingToken&&(t.nonce=this.nonce),e.postBody=Rs(t)}return e}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function rw(n){switch(n){case"recoverEmail":return"RECOVER_EMAIL";case"resetPassword":return"PASSWORD_RESET";case"signIn":return"EMAIL_SIGNIN";case"verifyEmail":return"VERIFY_EMAIL";case"verifyAndChangeEmail":return"VERIFY_AND_CHANGE_EMAIL";case"revertSecondFactorAddition":return"REVERT_SECOND_FACTOR_ADDITION";default:return null}}function sw(n){const e=Kr(Jr(n)).link,t=e?Kr(Jr(e)).deep_link_id:null,r=Kr(Jr(n)).deep_link_id;return(r?Kr(Jr(r)).link:null)||r||t||e||n}class sc{constructor(e){const t=Kr(Jr(e)),r=t.apiKey??null,s=t.oobCode??null,i=rw(t.mode??null);X(r&&s&&i,"argument-error"),this.apiKey=r,this.operation=i,this.code=s,this.continueUrl=t.continueUrl??null,this.languageCode=t.lang??null,this.tenantId=t.tenantId??null}static parseLink(e){const t=sw(e);try{return new sc(t)}catch{return null}}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class wr{constructor(){this.providerId=wr.PROVIDER_ID}static credential(e,t){return ms._fromEmailAndPassword(e,t)}static credentialWithLink(e,t){const r=sc.parseLink(t);return X(r,"argument-error"),ms._fromEmailAndCode(e,r.code,r.tenantId)}}wr.PROVIDER_ID="password";wr.EMAIL_PASSWORD_SIGN_IN_METHOD="password";wr.EMAIL_LINK_SIGN_IN_METHOD="emailLink";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ic{constructor(e){this.providerId=e,this.defaultLanguageCode=null,this.customParameters={}}setDefaultLanguage(e){this.defaultLanguageCode=e}setCustomParameters(e){return this.customParameters=e,this}getCustomParameters(){return this.customParameters}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class vr extends ic{constructor(){super(...arguments),this.scopes=[]}addScope(e){return this.scopes.includes(e)||this.scopes.push(e),this}getScopes(){return[...this.scopes]}}class hi extends vr{static credentialFromJSON(e){const t=typeof e=="string"?JSON.parse(e):e;return X("providerId"in t&&"signInMethod"in t,"argument-error"),Ft._fromParams(t)}credential(e){return this._credential({...e,nonce:e.rawNonce})}_credential(e){return X(e.idToken||e.accessToken,"argument-error"),Ft._fromParams({...e,providerId:this.providerId,signInMethod:this.providerId})}static credentialFromResult(e){return hi.oauthCredentialFromTaggedObject(e)}static credentialFromError(e){return hi.oauthCredentialFromTaggedObject(e.customData||{})}static oauthCredentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthIdToken:t,oauthAccessToken:r,oauthTokenSecret:s,pendingToken:i,nonce:a,providerId:c}=e;if(!r&&!s&&!t&&!i||!c)return null;try{return new hi(c)._credential({idToken:t,accessToken:r,nonce:a,pendingToken:i})}catch{return null}}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class en extends vr{constructor(){super("facebook.com")}static credential(e){return Ft._fromParams({providerId:en.PROVIDER_ID,signInMethod:en.FACEBOOK_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return en.credentialFromTaggedObject(e)}static credentialFromError(e){return en.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return en.credential(e.oauthAccessToken)}catch{return null}}}en.FACEBOOK_SIGN_IN_METHOD="facebook.com";en.PROVIDER_ID="facebook.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class tn extends vr{constructor(){super("google.com"),this.addScope("profile")}static credential(e,t){return Ft._fromParams({providerId:tn.PROVIDER_ID,signInMethod:tn.GOOGLE_SIGN_IN_METHOD,idToken:e,accessToken:t})}static credentialFromResult(e){return tn.credentialFromTaggedObject(e)}static credentialFromError(e){return tn.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthIdToken:t,oauthAccessToken:r}=e;if(!t&&!r)return null;try{return tn.credential(t,r)}catch{return null}}}tn.GOOGLE_SIGN_IN_METHOD="google.com";tn.PROVIDER_ID="google.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class nn extends vr{constructor(){super("github.com")}static credential(e){return Ft._fromParams({providerId:nn.PROVIDER_ID,signInMethod:nn.GITHUB_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return nn.credentialFromTaggedObject(e)}static credentialFromError(e){return nn.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return nn.credential(e.oauthAccessToken)}catch{return null}}}nn.GITHUB_SIGN_IN_METHOD="github.com";nn.PROVIDER_ID="github.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class rn extends vr{constructor(){super("twitter.com")}static credential(e,t){return Ft._fromParams({providerId:rn.PROVIDER_ID,signInMethod:rn.TWITTER_SIGN_IN_METHOD,oauthToken:e,oauthTokenSecret:t})}static credentialFromResult(e){return rn.credentialFromTaggedObject(e)}static credentialFromError(e){return rn.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthAccessToken:t,oauthTokenSecret:r}=e;if(!t||!r)return null;try{return rn.credential(t,r)}catch{return null}}}rn.TWITTER_SIGN_IN_METHOD="twitter.com";rn.PROVIDER_ID="twitter.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function iw(n,e){return Os(n,"POST","/v1/accounts:signUp",jt(n,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Un{constructor(e){this.user=e.user,this.providerId=e.providerId,this._tokenResponse=e._tokenResponse,this.operationType=e.operationType}static async _fromIdTokenResponse(e,t,r,s=!1){const i=await ut._fromIdTokenResponse(e,r,s),a=bu(r);return new Un({user:i,providerId:a,_tokenResponse:r,operationType:t})}static async _forOperation(e,t,r){await e._updateTokensIfNecessary(r,!0);const s=bu(r);return new Un({user:e,providerId:s,_tokenResponse:r,operationType:t})}}function bu(n){return n.providerId?n.providerId:"phoneNumber"in n?"phone":null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ni extends ct{constructor(e,t,r,s){super(t.code,t.message),this.operationType=r,this.user=s,Object.setPrototypeOf(this,Ni.prototype),this.customData={appName:e.name,tenantId:e.tenantId??void 0,_serverResponse:t.customData._serverResponse,operationType:r}}static _fromErrorAndOperation(e,t,r,s){return new Ni(e,t,r,s)}}function qd(n,e,t,r){return(e==="reauthenticate"?t._getReauthenticationResolver(n):t._getIdTokenResponse(n)).catch(i=>{throw i.code==="auth/multi-factor-auth-required"?Ni._fromErrorAndOperation(n,i,e,r):i})}async function ow(n,e,t=!1){const r=await pr(n,e._linkToIdToken(n.auth,await n.getIdToken()),t);return Un._forOperation(n,"link",r)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function aw(n,e,t=!1){const{auth:r}=n;if(Ye(r.app))return Promise.reject(Mt(r));const s="reauthenticate";try{const i=await pr(n,qd(r,s,e,n),t);X(i.idToken,r,"internal-error");const a=tc(i.idToken);X(a,r,"internal-error");const{sub:c}=a;return X(n.uid===c,r,"user-mismatch"),Un._forOperation(n,s,i)}catch(i){throw i?.code==="auth/user-not-found"&&at(r,"user-mismatch"),i}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Hd(n,e,t=!1){if(Ye(n.app))return Promise.reject(Mt(n));const r="signIn",s=await qd(n,r,e),i=await Un._fromIdTokenResponse(n,r,s);return t||await n._updateCurrentUser(i.user),i}async function cw(n,e){return Hd(zt(n),e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Wd(n){const e=zt(n);e._getPasswordPolicyInternal()&&await e._updatePasswordPolicy()}async function mk(n,e,t){const r=zt(n);await Pi(r,{requestType:"PASSWORD_RESET",email:e,clientType:"CLIENT_TYPE_WEB"},"getOobCode",Z_)}async function gk(n,e,t){if(Ye(n.app))return Promise.reject(Mt(n));const r=zt(n),a=await Pi(r,{returnSecureToken:!0,email:e,password:t,clientType:"CLIENT_TYPE_WEB"},"signUpPassword",iw).catch(l=>{throw l.code==="auth/password-does-not-meet-requirements"&&Wd(n),l}),c=await Un._fromIdTokenResponse(r,"signIn",a);return await r._updateCurrentUser(c.user),c}function yk(n,e,t){return Ye(n.app)?Promise.reject(Mt(n)):cw(Ce(n),wr.credential(e,t)).catch(async r=>{throw r.code==="auth/password-does-not-meet-requirements"&&Wd(n),r})}async function _k(n,e){const t=Ce(n),s={requestType:"VERIFY_EMAIL",idToken:await n.getIdToken()},{email:i}=await X_(t.auth,s);i!==n.email&&await n.reload()}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function lw(n,e){return Rt(n,"POST","/v1/accounts:update",e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function wk(n,{displayName:e,photoURL:t}){if(e===void 0&&t===void 0)return;const r=Ce(n),i={idToken:await r.getIdToken(),displayName:e,photoUrl:t,returnSecureToken:!0},a=await pr(r,lw(r.auth,i));r.displayName=a.displayName||null,r.photoURL=a.photoUrl||null;const c=r.providerData.find(({providerId:l})=>l==="password");c&&(c.displayName=r.displayName,c.photoURL=r.photoURL),await r._updateTokensIfNecessary(a)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function vk(n,e){return Ce(n).setPersistence(e)}function uw(n,e,t,r){return Ce(n).onIdTokenChanged(e,t,r)}function hw(n,e,t){return Ce(n).beforeAuthStateChanged(e,t)}function dw(n,e,t,r){return Ce(n).onAuthStateChanged(e,t,r)}function bk(n){return Ce(n).signOut()}const Di="__sak";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Gd{constructor(e,t){this.storageRetriever=e,this.type=t}_isAvailable(){try{return this.storage?(this.storage.setItem(Di,"1"),this.storage.removeItem(Di),Promise.resolve(!0)):Promise.resolve(!1)}catch{return Promise.resolve(!1)}}_set(e,t){return this.storage.setItem(e,JSON.stringify(t)),Promise.resolve()}_get(e){const t=this.storage.getItem(e);return Promise.resolve(t?JSON.parse(t):null)}_remove(e){return this.storage.removeItem(e),Promise.resolve()}get storage(){return this.storageRetriever()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const fw=1e3,pw=10;class Kd extends Gd{constructor(){super(()=>window.localStorage,"LOCAL"),this.boundEventHandler=(e,t)=>this.onStorageEvent(e,t),this.listeners={},this.localCache={},this.pollTimer=null,this.fallbackToPolling=Fd(),this._shouldAllowMigration=!0}forAllChangedKeys(e){for(const t of Object.keys(this.listeners)){const r=this.storage.getItem(t),s=this.localCache[t];r!==s&&e(t,s,r)}}onStorageEvent(e,t=!1){if(!e.key){this.forAllChangedKeys((a,c,l)=>{this.notifyListeners(a,l)});return}const r=e.key;t?this.detachListener():this.stopPolling();const s=()=>{const a=this.storage.getItem(r);!t&&this.localCache[r]===a||this.notifyListeners(r,a)},i=this.storage.getItem(r);N_()&&i!==e.newValue&&e.newValue!==e.oldValue?setTimeout(s,pw):s()}notifyListeners(e,t){this.localCache[e]=t;const r=this.listeners[e];if(r)for(const s of Array.from(r))s(t&&JSON.parse(t))}startPolling(){this.stopPolling(),this.pollTimer=setInterval(()=>{this.forAllChangedKeys((e,t,r)=>{this.onStorageEvent(new StorageEvent("storage",{key:e,oldValue:t,newValue:r}),!0)})},fw)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}attachListener(){window.addEventListener("storage",this.boundEventHandler)}detachListener(){window.removeEventListener("storage",this.boundEventHandler)}_addListener(e,t){Object.keys(this.listeners).length===0&&(this.fallbackToPolling?this.startPolling():this.attachListener()),this.listeners[e]||(this.listeners[e]=new Set,this.localCache[e]=this.storage.getItem(e)),this.listeners[e].add(t)}_removeListener(e,t){this.listeners[e]&&(this.listeners[e].delete(t),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&(this.detachListener(),this.stopPolling())}async _set(e,t){await super._set(e,t),this.localCache[e]=JSON.stringify(t)}async _get(e){const t=await super._get(e);return this.localCache[e]=JSON.stringify(t),t}async _remove(e){await super._remove(e),delete this.localCache[e]}}Kd.type="LOCAL";const mw=Kd;/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Jd extends Gd{constructor(){super(()=>window.sessionStorage,"SESSION")}_addListener(e,t){}_removeListener(e,t){}}Jd.type="SESSION";const Yd=Jd;/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function gw(n){return Promise.all(n.map(async e=>{try{return{fulfilled:!0,value:await e}}catch(t){return{fulfilled:!1,reason:t}}}))}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ao{constructor(e){this.eventTarget=e,this.handlersMap={},this.boundEventHandler=this.handleEvent.bind(this)}static _getInstance(e){const t=this.receivers.find(s=>s.isListeningto(e));if(t)return t;const r=new ao(e);return this.receivers.push(r),r}isListeningto(e){return this.eventTarget===e}async handleEvent(e){const t=e,{eventId:r,eventType:s,data:i}=t.data,a=this.handlersMap[s];if(!a?.size)return;t.ports[0].postMessage({status:"ack",eventId:r,eventType:s});const c=Array.from(a).map(async h=>h(t.origin,i)),l=await gw(c);t.ports[0].postMessage({status:"done",eventId:r,eventType:s,response:l})}_subscribe(e,t){Object.keys(this.handlersMap).length===0&&this.eventTarget.addEventListener("message",this.boundEventHandler),this.handlersMap[e]||(this.handlersMap[e]=new Set),this.handlersMap[e].add(t)}_unsubscribe(e,t){this.handlersMap[e]&&t&&this.handlersMap[e].delete(t),(!t||this.handlersMap[e].size===0)&&delete this.handlersMap[e],Object.keys(this.handlersMap).length===0&&this.eventTarget.removeEventListener("message",this.boundEventHandler)}}ao.receivers=[];/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function oc(n="",e=10){let t="";for(let r=0;r<e;r++)t+=Math.floor(Math.random()*10);return n+t}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class yw{constructor(e){this.target=e,this.handlers=new Set}removeMessageHandler(e){e.messageChannel&&(e.messageChannel.port1.removeEventListener("message",e.onMessage),e.messageChannel.port1.close()),this.handlers.delete(e)}async _send(e,t,r=50){const s=typeof MessageChannel<"u"?new MessageChannel:null;if(!s)throw new Error("connection_unavailable");let i,a;return new Promise((c,l)=>{const h=oc("",20);s.port1.start();const f=setTimeout(()=>{l(new Error("unsupported_event"))},r);a={messageChannel:s,onMessage(m){const E=m;if(E.data.eventId===h)switch(E.data.status){case"ack":clearTimeout(f),i=setTimeout(()=>{l(new Error("timeout"))},3e3);break;case"done":clearTimeout(i),c(E.data.response);break;default:clearTimeout(f),clearTimeout(i),l(new Error("invalid_response"));break}}},this.handlers.add(a),s.port1.addEventListener("message",a.onMessage),this.target.postMessage({eventType:e,eventId:h,data:t},[s.port2])}).finally(()=>{a&&this.removeMessageHandler(a)})}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function vt(){return window}function _w(n){vt().location.href=n}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Qd(){return typeof vt().WorkerGlobalScope<"u"&&typeof vt().importScripts=="function"}async function ww(){if(!navigator?.serviceWorker)return null;try{return(await navigator.serviceWorker.ready).active}catch{return null}}function vw(){return navigator?.serviceWorker?.controller||null}function bw(){return Qd()?self:null}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Xd="firebaseLocalStorageDb",Ew=1,Oi="firebaseLocalStorage",Zd="fbase_key";class Ms{constructor(e){this.request=e}toPromise(){return new Promise((e,t)=>{this.request.addEventListener("success",()=>{e(this.request.result)}),this.request.addEventListener("error",()=>{t(this.request.error)})})}}function co(n,e){return n.transaction([Oi],e?"readwrite":"readonly").objectStore(Oi)}function Iw(){const n=indexedDB.deleteDatabase(Xd);return new Ms(n).toPromise()}function va(){const n=indexedDB.open(Xd,Ew);return new Promise((e,t)=>{n.addEventListener("error",()=>{t(n.error)}),n.addEventListener("upgradeneeded",()=>{const r=n.result;try{r.createObjectStore(Oi,{keyPath:Zd})}catch(s){t(s)}}),n.addEventListener("success",async()=>{const r=n.result;r.objectStoreNames.contains(Oi)?e(r):(r.close(),await Iw(),e(await va()))})})}async function Eu(n,e,t){const r=co(n,!0).put({[Zd]:e,value:t});return new Ms(r).toPromise()}async function Tw(n,e){const t=co(n,!1).get(e),r=await new Ms(t).toPromise();return r===void 0?null:r.value}function Iu(n,e){const t=co(n,!0).delete(e);return new Ms(t).toPromise()}const Sw=800,Aw=3;class ef{constructor(){this.type="LOCAL",this._shouldAllowMigration=!0,this.listeners={},this.localCache={},this.pollTimer=null,this.pendingWrites=0,this.receiver=null,this.sender=null,this.serviceWorkerReceiverAvailable=!1,this.activeServiceWorker=null,this._workerInitializationPromise=this.initializeServiceWorkerMessaging().then(()=>{},()=>{})}async _openDb(){return this.db?this.db:(this.db=await va(),this.db)}async _withRetries(e){let t=0;for(;;)try{const r=await this._openDb();return await e(r)}catch(r){if(t++>Aw)throw r;this.db&&(this.db.close(),this.db=void 0)}}async initializeServiceWorkerMessaging(){return Qd()?this.initializeReceiver():this.initializeSender()}async initializeReceiver(){this.receiver=ao._getInstance(bw()),this.receiver._subscribe("keyChanged",async(e,t)=>({keyProcessed:(await this._poll()).includes(t.key)})),this.receiver._subscribe("ping",async(e,t)=>["keyChanged"])}async initializeSender(){if(this.activeServiceWorker=await ww(),!this.activeServiceWorker)return;this.sender=new yw(this.activeServiceWorker);const e=await this.sender._send("ping",{},800);e&&e[0]?.fulfilled&&e[0]?.value.includes("keyChanged")&&(this.serviceWorkerReceiverAvailable=!0)}async notifyServiceWorker(e){if(!(!this.sender||!this.activeServiceWorker||vw()!==this.activeServiceWorker))try{await this.sender._send("keyChanged",{key:e},this.serviceWorkerReceiverAvailable?800:50)}catch{}}async _isAvailable(){try{if(!indexedDB)return!1;const e=await va();return await Eu(e,Di,"1"),await Iu(e,Di),!0}catch{}return!1}async _withPendingWrite(e){this.pendingWrites++;try{await e()}finally{this.pendingWrites--}}async _set(e,t){return this._withPendingWrite(async()=>(await this._withRetries(r=>Eu(r,e,t)),this.localCache[e]=t,this.notifyServiceWorker(e)))}async _get(e){const t=await this._withRetries(r=>Tw(r,e));return this.localCache[e]=t,t}async _remove(e){return this._withPendingWrite(async()=>(await this._withRetries(t=>Iu(t,e)),delete this.localCache[e],this.notifyServiceWorker(e)))}async _poll(){const e=await this._withRetries(s=>{const i=co(s,!1).getAll();return new Ms(i).toPromise()});if(!e)return[];if(this.pendingWrites!==0)return[];const t=[],r=new Set;if(e.length!==0)for(const{fbase_key:s,value:i}of e)r.add(s),JSON.stringify(this.localCache[s])!==JSON.stringify(i)&&(this.notifyListeners(s,i),t.push(s));for(const s of Object.keys(this.localCache))this.localCache[s]&&!r.has(s)&&(this.notifyListeners(s,null),t.push(s));return t}notifyListeners(e,t){this.localCache[e]=t;const r=this.listeners[e];if(r)for(const s of Array.from(r))s(t)}startPolling(){this.stopPolling(),this.pollTimer=setInterval(async()=>this._poll(),Sw)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}_addListener(e,t){Object.keys(this.listeners).length===0&&this.startPolling(),this.listeners[e]||(this.listeners[e]=new Set,this._get(e)),this.listeners[e].add(t)}_removeListener(e,t){this.listeners[e]&&(this.listeners[e].delete(t),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&this.stopPolling()}}ef.type="LOCAL";const kw=ef;new Ds(3e4,6e4);/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function tf(n,e){return e?Dt(e):(X(n._popupRedirectResolver,n,"argument-error"),n._popupRedirectResolver)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ac extends rc{constructor(e){super("custom","custom"),this.params=e}_getIdTokenResponse(e){return cr(e,this._buildIdpRequest())}_linkToIdToken(e,t){return cr(e,this._buildIdpRequest(t))}_getReauthenticationResolver(e){return cr(e,this._buildIdpRequest())}_buildIdpRequest(e){const t={requestUri:this.params.requestUri,sessionId:this.params.sessionId,postBody:this.params.postBody,tenantId:this.params.tenantId,pendingToken:this.params.pendingToken,returnSecureToken:!0,returnIdpCredential:!0};return e&&(t.idToken=e),t}}function Rw(n){return Hd(n.auth,new ac(n),n.bypassAuthState)}function Cw(n){const{auth:e,user:t}=n;return X(t,e,"internal-error"),aw(t,new ac(n),n.bypassAuthState)}async function Pw(n){const{auth:e,user:t}=n;return X(t,e,"internal-error"),ow(t,new ac(n),n.bypassAuthState)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class nf{constructor(e,t,r,s,i=!1){this.auth=e,this.resolver=r,this.user=s,this.bypassAuthState=i,this.pendingPromise=null,this.eventManager=null,this.filter=Array.isArray(t)?t:[t]}execute(){return new Promise(async(e,t)=>{this.pendingPromise={resolve:e,reject:t};try{this.eventManager=await this.resolver._initialize(this.auth),await this.onExecution(),this.eventManager.registerConsumer(this)}catch(r){this.reject(r)}})}async onAuthEvent(e){const{urlResponse:t,sessionId:r,postBody:s,tenantId:i,error:a,type:c}=e;if(a){this.reject(a);return}const l={auth:this.auth,requestUri:t,sessionId:r,tenantId:i||void 0,postBody:s||void 0,user:this.user,bypassAuthState:this.bypassAuthState};try{this.resolve(await this.getIdpTask(c)(l))}catch(h){this.reject(h)}}onError(e){this.reject(e)}getIdpTask(e){switch(e){case"signInViaPopup":case"signInViaRedirect":return Rw;case"linkViaPopup":case"linkViaRedirect":return Pw;case"reauthViaPopup":case"reauthViaRedirect":return Cw;default:at(this.auth,"internal-error")}}resolve(e){Lt(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.resolve(e),this.unregisterAndCleanUp()}reject(e){Lt(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.reject(e),this.unregisterAndCleanUp()}unregisterAndCleanUp(){this.eventManager&&this.eventManager.unregisterConsumer(this),this.pendingPromise=null,this.cleanUp()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Nw=new Ds(2e3,1e4);async function Ek(n,e,t){if(Ye(n.app))return Promise.reject(ft(n,"operation-not-supported-in-this-environment"));const r=zt(n);h_(n,e,ic);const s=tf(r,t);return new On(r,"signInViaPopup",e,s).executeNotNull()}class On extends nf{constructor(e,t,r,s,i){super(e,t,s,i),this.provider=r,this.authWindow=null,this.pollId=null,On.currentPopupAction&&On.currentPopupAction.cancel(),On.currentPopupAction=this}async executeNotNull(){const e=await this.execute();return X(e,this.auth,"internal-error"),e}async onExecution(){Lt(this.filter.length===1,"Popup operations only handle one event");const e=oc();this.authWindow=await this.resolver._openPopup(this.auth,this.provider,this.filter[0],e),this.authWindow.associatedEvent=e,this.resolver._originValidation(this.auth).catch(t=>{this.reject(t)}),this.resolver._isIframeWebStorageSupported(this.auth,t=>{t||this.reject(ft(this.auth,"web-storage-unsupported"))}),this.pollUserCancellation()}get eventId(){return this.authWindow?.associatedEvent||null}cancel(){this.reject(ft(this.auth,"cancelled-popup-request"))}cleanUp(){this.authWindow&&this.authWindow.close(),this.pollId&&window.clearTimeout(this.pollId),this.authWindow=null,this.pollId=null,On.currentPopupAction=null}pollUserCancellation(){const e=()=>{if(this.authWindow?.window?.closed){this.pollId=window.setTimeout(()=>{this.pollId=null,this.reject(ft(this.auth,"popup-closed-by-user"))},8e3);return}this.pollId=window.setTimeout(e,Nw.get())};e()}}On.currentPopupAction=null;/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Dw="pendingRedirect",di=new Map;class Ow extends nf{constructor(e,t,r=!1){super(e,["signInViaRedirect","linkViaRedirect","reauthViaRedirect","unknown"],t,void 0,r),this.eventId=null}async execute(){let e=di.get(this.auth._key());if(!e){try{const r=await Mw(this.resolver,this.auth)?await super.execute():null;e=()=>Promise.resolve(r)}catch(t){e=()=>Promise.reject(t)}di.set(this.auth._key(),e)}return this.bypassAuthState||di.set(this.auth._key(),()=>Promise.resolve(null)),e()}async onAuthEvent(e){if(e.type==="signInViaRedirect")return super.onAuthEvent(e);if(e.type==="unknown"){this.resolve(null);return}if(e.eventId){const t=await this.auth._redirectUserForId(e.eventId);if(t)return this.user=t,super.onAuthEvent(e);this.resolve(null)}}async onExecution(){}cleanUp(){}}async function Mw(n,e){const t=Lw(e),r=Vw(n);if(!await r._isAvailable())return!1;const s=await r._get(t)==="true";return await r._remove(t),s}function xw(n,e){di.set(n._key(),e)}function Vw(n){return Dt(n._redirectPersistence)}function Lw(n){return ui(Dw,n.config.apiKey,n.name)}async function Fw(n,e,t=!1){if(Ye(n.app))return Promise.reject(Mt(n));const r=zt(n),s=tf(r,e),a=await new Ow(r,s,t).execute();return a&&!t&&(delete a.user._redirectEventId,await r._persistUserIfCurrent(a.user),await r._setRedirectUser(null,e)),a}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Uw=10*60*1e3;class Bw{constructor(e){this.auth=e,this.cachedEventUids=new Set,this.consumers=new Set,this.queuedRedirectEvent=null,this.hasHandledPotentialRedirect=!1,this.lastProcessedEventTime=Date.now()}registerConsumer(e){this.consumers.add(e),this.queuedRedirectEvent&&this.isEventForConsumer(this.queuedRedirectEvent,e)&&(this.sendToConsumer(this.queuedRedirectEvent,e),this.saveEventToCache(this.queuedRedirectEvent),this.queuedRedirectEvent=null)}unregisterConsumer(e){this.consumers.delete(e)}onEvent(e){if(this.hasEventBeenHandled(e))return!1;let t=!1;return this.consumers.forEach(r=>{this.isEventForConsumer(e,r)&&(t=!0,this.sendToConsumer(e,r),this.saveEventToCache(e))}),this.hasHandledPotentialRedirect||!$w(e)||(this.hasHandledPotentialRedirect=!0,t||(this.queuedRedirectEvent=e,t=!0)),t}sendToConsumer(e,t){if(e.error&&!rf(e)){const r=e.error.code?.split("auth/")[1]||"internal-error";t.onError(ft(this.auth,r))}else t.onAuthEvent(e)}isEventForConsumer(e,t){const r=t.eventId===null||!!e.eventId&&e.eventId===t.eventId;return t.filter.includes(e.type)&&r}hasEventBeenHandled(e){return Date.now()-this.lastProcessedEventTime>=Uw&&this.cachedEventUids.clear(),this.cachedEventUids.has(Tu(e))}saveEventToCache(e){this.cachedEventUids.add(Tu(e)),this.lastProcessedEventTime=Date.now()}}function Tu(n){return[n.type,n.eventId,n.sessionId,n.tenantId].filter(e=>e).join("-")}function rf({type:n,error:e}){return n==="unknown"&&e?.code==="auth/no-auth-event"}function $w(n){switch(n.type){case"signInViaRedirect":case"linkViaRedirect":case"reauthViaRedirect":return!0;case"unknown":return rf(n);default:return!1}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function jw(n,e={}){return Rt(n,"GET","/v1/projects",e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const zw=/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,qw=/^https?/;async function Hw(n){if(n.config.emulator)return;const{authorizedDomains:e}=await jw(n);for(const t of e)try{if(Ww(t))return}catch{}at(n,"unauthorized-domain")}function Ww(n){const e=_a(),{protocol:t,hostname:r}=new URL(e);if(n.startsWith("chrome-extension://")){const a=new URL(n);return a.hostname===""&&r===""?t==="chrome-extension:"&&n.replace("chrome-extension://","")===e.replace("chrome-extension://",""):t==="chrome-extension:"&&a.hostname===r}if(!qw.test(t))return!1;if(zw.test(n))return r===n;const s=n.replace(/\./g,"\\.");return new RegExp("^(.+\\."+s+"|"+s+")$","i").test(r)}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Gw=new Ds(3e4,6e4);function Su(){const n=vt().___jsl;if(n?.H){for(const e of Object.keys(n.H))if(n.H[e].r=n.H[e].r||[],n.H[e].L=n.H[e].L||[],n.H[e].r=[...n.H[e].L],n.CP)for(let t=0;t<n.CP.length;t++)n.CP[t]=null}}function Kw(n){return new Promise((e,t)=>{function r(){Su(),gapi.load("gapi.iframes",{callback:()=>{e(gapi.iframes.getContext())},ontimeout:()=>{Su(),t(ft(n,"network-request-failed"))},timeout:Gw.get()})}if(vt().gapi?.iframes?.Iframe)e(gapi.iframes.getContext());else if(vt().gapi?.load)r();else{const s=B_("iframefcb");return vt()[s]=()=>{gapi.load?r():t(ft(n,"network-request-failed"))},Bd(`${U_()}?onload=${s}`).catch(i=>t(i))}}).catch(e=>{throw fi=null,e})}let fi=null;function Jw(n){return fi=fi||Kw(n),fi}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Yw=new Ds(5e3,15e3),Qw="__/auth/iframe",Xw="emulator/auth/iframe",Zw={style:{position:"absolute",top:"-100px",width:"1px",height:"1px"},"aria-hidden":"true",tabindex:"-1"},ev=new Map([["identitytoolkit.googleapis.com","p"],["staging-identitytoolkit.sandbox.googleapis.com","s"],["test-identitytoolkit.sandbox.googleapis.com","t"]]);function tv(n){const e=n.config;X(e.authDomain,n,"auth-domain-config-required");const t=e.emulator?ec(e,Xw):`https://${n.config.authDomain}/${Qw}`,r={apiKey:e.apiKey,appName:n.name,v:zn},s=ev.get(n.config.apiHost);s&&(r.eid=s);const i=n._getFrameworks();return i.length&&(r.fw=i.join(",")),`${t}?${Rs(r).slice(1)}`}async function nv(n){const e=await Jw(n),t=vt().gapi;return X(t,n,"internal-error"),e.open({where:document.body,url:tv(n),messageHandlersFilter:t.iframes.CROSS_ORIGIN_IFRAMES_FILTER,attributes:Zw,dontclear:!0},r=>new Promise(async(s,i)=>{await r.restyle({setHideOnLeave:!1});const a=ft(n,"network-request-failed"),c=vt().setTimeout(()=>{i(a)},Yw.get());function l(){vt().clearTimeout(c),s(r)}r.ping(l).then(l,()=>{i(a)})}))}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const rv={location:"yes",resizable:"yes",statusbar:"yes",toolbar:"no"},sv=500,iv=600,ov="_blank",av="http://localhost";class Au{constructor(e){this.window=e,this.associatedEvent=null}close(){if(this.window)try{this.window.close()}catch{}}}function cv(n,e,t,r=sv,s=iv){const i=Math.max((window.screen.availHeight-s)/2,0).toString(),a=Math.max((window.screen.availWidth-r)/2,0).toString();let c="";const l={...rv,width:r.toString(),height:s.toString(),top:i,left:a},h=Ke().toLowerCase();t&&(c=Od(h)?ov:t),Nd(h)&&(e=e||av,l.scrollbars="yes");const f=Object.entries(l).reduce((E,[S,C])=>`${E}${S}=${C},`,"");if(P_(h)&&c!=="_self")return lv(e||"",c),new Au(null);const m=window.open(e||"",c,f);X(m,n,"popup-blocked");try{m.focus()}catch{}return new Au(m)}function lv(n,e){const t=document.createElement("a");t.href=n,t.target=e;const r=document.createEvent("MouseEvent");r.initMouseEvent("click",!0,!0,window,1,0,0,0,0,!1,!1,!1,!1,1,null),t.dispatchEvent(r)}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const uv="__/auth/handler",hv="emulator/auth/handler",dv=encodeURIComponent("fac");async function ku(n,e,t,r,s,i){X(n.config.authDomain,n,"auth-domain-config-required"),X(n.config.apiKey,n,"invalid-api-key");const a={apiKey:n.config.apiKey,appName:n.name,authType:t,redirectUrl:r,v:zn,eventId:s};if(e instanceof ic){e.setDefaultLanguage(n.languageCode),a.providerId=e.providerId||"",Hg(e.getCustomParameters())||(a.customParameters=JSON.stringify(e.getCustomParameters()));for(const[f,m]of Object.entries({}))a[f]=m}if(e instanceof vr){const f=e.getScopes().filter(m=>m!=="");f.length>0&&(a.scopes=f.join(","))}n.tenantId&&(a.tid=n.tenantId);const c=a;for(const f of Object.keys(c))c[f]===void 0&&delete c[f];const l=await n._getAppCheckToken(),h=l?`#${dv}=${encodeURIComponent(l)}`:"";return`${fv(n)}?${Rs(c).slice(1)}${h}`}function fv({config:n}){return n.emulator?ec(n,hv):`https://${n.authDomain}/${uv}`}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Jo="webStorageSupport";class pv{constructor(){this.eventManagers={},this.iframes={},this.originValidationPromises={},this._redirectPersistence=Yd,this._completeRedirectFn=Fw,this._overrideRedirectResult=xw}async _openPopup(e,t,r,s){Lt(this.eventManagers[e._key()]?.manager,"_initialize() not called before _openPopup()");const i=await ku(e,t,r,_a(),s);return cv(e,i,oc())}async _openRedirect(e,t,r,s){await this._originValidation(e);const i=await ku(e,t,r,_a(),s);return _w(i),new Promise(()=>{})}_initialize(e){const t=e._key();if(this.eventManagers[t]){const{manager:s,promise:i}=this.eventManagers[t];return s?Promise.resolve(s):(Lt(i,"If manager is not set, promise should be"),i)}const r=this.initAndGetManager(e);return this.eventManagers[t]={promise:r},r.catch(()=>{delete this.eventManagers[t]}),r}async initAndGetManager(e){const t=await nv(e),r=new Bw(e);return t.register("authEvent",s=>(X(s?.authEvent,e,"invalid-auth-event"),{status:r.onEvent(s.authEvent)?"ACK":"ERROR"}),gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER),this.eventManagers[e._key()]={manager:r},this.iframes[e._key()]=t,r}_isIframeWebStorageSupported(e,t){this.iframes[e._key()].send(Jo,{type:Jo},s=>{const i=s?.[0]?.[Jo];i!==void 0&&t(!!i),at(e,"internal-error")},gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER)}_originValidation(e){const t=e._key();return this.originValidationPromises[t]||(this.originValidationPromises[t]=Hw(e)),this.originValidationPromises[t]}get _shouldInitProactively(){return Fd()||Dd()||nc()}}const mv=pv;var Ru="@firebase/auth",Cu="1.13.1";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class gv{constructor(e){this.auth=e,this.internalListeners=new Map}getUid(){return this.assertAuthConfigured(),this.auth.currentUser?.uid||null}async getToken(e){return this.assertAuthConfigured(),await this.auth._initializationPromise,this.auth.currentUser?{accessToken:await this.auth.currentUser.getIdToken(e)}:null}addAuthTokenListener(e){if(this.assertAuthConfigured(),this.internalListeners.has(e))return;const t=this.auth.onIdTokenChanged(r=>{e(r?.stsTokenManager.accessToken||null)});this.internalListeners.set(e,t),this.updateProactiveRefresh()}removeAuthTokenListener(e){this.assertAuthConfigured();const t=this.internalListeners.get(e);t&&(this.internalListeners.delete(e),t(),this.updateProactiveRefresh())}assertAuthConfigured(){X(this.auth._initializationPromise,"dependent-sdk-initialized-before-auth")}updateProactiveRefresh(){this.internalListeners.size>0?this.auth._startProactiveRefresh():this.auth._stopProactiveRefresh()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function yv(n){switch(n){case"Node":return"node";case"ReactNative":return"rn";case"Worker":return"webworker";case"Cordova":return"cordova";case"WebExtension":return"web-extension";default:return}}function _v(n){tt(new Xe("auth",(e,{options:t})=>{const r=e.getProvider("app").getImmediate(),s=e.getProvider("heartbeat"),i=e.getProvider("app-check-internal"),{apiKey:a,authDomain:c}=r.options;X(a&&!a.includes(":"),"invalid-api-key",{appName:r.name});const l={apiKey:a,authDomain:c,clientPlatform:n,apiHost:"identitytoolkit.googleapis.com",tokenApiHost:"securetoken.googleapis.com",apiScheme:"https",sdkClientVersion:Ud(n)},h=new V_(r,s,i,l);return W_(h,t),h},"PUBLIC").setInstantiationMode("EXPLICIT").setInstanceCreatedCallback((e,t,r)=>{e.getProvider("auth-internal").initialize()})),tt(new Xe("auth-internal",e=>{const t=zt(e.getProvider("auth").getImmediate());return(r=>new gv(r))(t)},"PRIVATE").setInstantiationMode("EXPLICIT")),$e(Ru,Cu,yv(n)),$e(Ru,Cu,"esm2020")}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const wv=5*60,vv=pd("authIdTokenMaxAge")||wv;let Pu=null;const bv=n=>async e=>{const t=e&&await e.getIdTokenResult(),r=t&&(new Date().getTime()-Date.parse(t.issuedAtTime))/1e3;if(r&&r>vv)return;const s=t?.token;Pu!==s&&(Pu=s,await fetch(n,{method:s?"POST":"DELETE",headers:s?{Authorization:`Bearer ${s}`}:{}}))};function Ev(n=Ns()){const e=$t(n,"auth");if(e.isInitialized())return e.getImmediate();const t=H_(n,{popupRedirectResolver:mv,persistence:[kw,mw,Yd]}),r=pd("authTokenSyncURL");if(r&&typeof isSecureContext=="boolean"&&isSecureContext){const i=new URL(r,location.origin);if(location.origin===i.origin){const a=bv(i.toString());hw(t,a,()=>a(t.currentUser)),uw(t,c=>a(c))}}const s=dd("auth");return s&&G_(t,`http://${s}`),t}function Iv(){return document.getElementsByTagName("head")?.[0]??document}L_({loadJS(n){return new Promise((e,t)=>{const r=document.createElement("script");r.setAttribute("src",n),r.onload=e,r.onerror=s=>{const i=ft("internal-error");i.customData=s,t(i)},r.type="text/javascript",r.charset="UTF-8",Iv().appendChild(r)})},gapiScript:"https://apis.google.com/js/api.js",recaptchaV2Script:"https://www.google.com/recaptcha/api.js",recaptchaEnterpriseScript:"https://www.google.com/recaptcha/enterprise.js?render="});_v("Browser");var Nu=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var cn,sf;(function(){var n;/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/function e(_,p){function w(){}w.prototype=p.prototype,_.F=p.prototype,_.prototype=new w,_.prototype.constructor=_,_.D=function(g,b,I){for(var v=Array(arguments.length-2),q=2;q<arguments.length;q++)v[q-2]=arguments[q];return p.prototype[b].apply(g,v)}}function t(){this.blockSize=-1}function r(){this.blockSize=-1,this.blockSize=64,this.g=Array(4),this.C=Array(this.blockSize),this.o=this.h=0,this.u()}e(r,t),r.prototype.u=function(){this.g[0]=1732584193,this.g[1]=4023233417,this.g[2]=2562383102,this.g[3]=271733878,this.o=this.h=0};function s(_,p,w){w||(w=0);const g=Array(16);if(typeof p=="string")for(var b=0;b<16;++b)g[b]=p.charCodeAt(w++)|p.charCodeAt(w++)<<8|p.charCodeAt(w++)<<16|p.charCodeAt(w++)<<24;else for(b=0;b<16;++b)g[b]=p[w++]|p[w++]<<8|p[w++]<<16|p[w++]<<24;p=_.g[0],w=_.g[1],b=_.g[2];let I=_.g[3],v;v=p+(I^w&(b^I))+g[0]+3614090360&4294967295,p=w+(v<<7&4294967295|v>>>25),v=I+(b^p&(w^b))+g[1]+3905402710&4294967295,I=p+(v<<12&4294967295|v>>>20),v=b+(w^I&(p^w))+g[2]+606105819&4294967295,b=I+(v<<17&4294967295|v>>>15),v=w+(p^b&(I^p))+g[3]+3250441966&4294967295,w=b+(v<<22&4294967295|v>>>10),v=p+(I^w&(b^I))+g[4]+4118548399&4294967295,p=w+(v<<7&4294967295|v>>>25),v=I+(b^p&(w^b))+g[5]+1200080426&4294967295,I=p+(v<<12&4294967295|v>>>20),v=b+(w^I&(p^w))+g[6]+2821735955&4294967295,b=I+(v<<17&4294967295|v>>>15),v=w+(p^b&(I^p))+g[7]+4249261313&4294967295,w=b+(v<<22&4294967295|v>>>10),v=p+(I^w&(b^I))+g[8]+1770035416&4294967295,p=w+(v<<7&4294967295|v>>>25),v=I+(b^p&(w^b))+g[9]+2336552879&4294967295,I=p+(v<<12&4294967295|v>>>20),v=b+(w^I&(p^w))+g[10]+4294925233&4294967295,b=I+(v<<17&4294967295|v>>>15),v=w+(p^b&(I^p))+g[11]+2304563134&4294967295,w=b+(v<<22&4294967295|v>>>10),v=p+(I^w&(b^I))+g[12]+1804603682&4294967295,p=w+(v<<7&4294967295|v>>>25),v=I+(b^p&(w^b))+g[13]+4254626195&4294967295,I=p+(v<<12&4294967295|v>>>20),v=b+(w^I&(p^w))+g[14]+2792965006&4294967295,b=I+(v<<17&4294967295|v>>>15),v=w+(p^b&(I^p))+g[15]+1236535329&4294967295,w=b+(v<<22&4294967295|v>>>10),v=p+(b^I&(w^b))+g[1]+4129170786&4294967295,p=w+(v<<5&4294967295|v>>>27),v=I+(w^b&(p^w))+g[6]+3225465664&4294967295,I=p+(v<<9&4294967295|v>>>23),v=b+(p^w&(I^p))+g[11]+643717713&4294967295,b=I+(v<<14&4294967295|v>>>18),v=w+(I^p&(b^I))+g[0]+3921069994&4294967295,w=b+(v<<20&4294967295|v>>>12),v=p+(b^I&(w^b))+g[5]+3593408605&4294967295,p=w+(v<<5&4294967295|v>>>27),v=I+(w^b&(p^w))+g[10]+38016083&4294967295,I=p+(v<<9&4294967295|v>>>23),v=b+(p^w&(I^p))+g[15]+3634488961&4294967295,b=I+(v<<14&4294967295|v>>>18),v=w+(I^p&(b^I))+g[4]+3889429448&4294967295,w=b+(v<<20&4294967295|v>>>12),v=p+(b^I&(w^b))+g[9]+568446438&4294967295,p=w+(v<<5&4294967295|v>>>27),v=I+(w^b&(p^w))+g[14]+3275163606&4294967295,I=p+(v<<9&4294967295|v>>>23),v=b+(p^w&(I^p))+g[3]+4107603335&4294967295,b=I+(v<<14&4294967295|v>>>18),v=w+(I^p&(b^I))+g[8]+1163531501&4294967295,w=b+(v<<20&4294967295|v>>>12),v=p+(b^I&(w^b))+g[13]+2850285829&4294967295,p=w+(v<<5&4294967295|v>>>27),v=I+(w^b&(p^w))+g[2]+4243563512&4294967295,I=p+(v<<9&4294967295|v>>>23),v=b+(p^w&(I^p))+g[7]+1735328473&4294967295,b=I+(v<<14&4294967295|v>>>18),v=w+(I^p&(b^I))+g[12]+2368359562&4294967295,w=b+(v<<20&4294967295|v>>>12),v=p+(w^b^I)+g[5]+4294588738&4294967295,p=w+(v<<4&4294967295|v>>>28),v=I+(p^w^b)+g[8]+2272392833&4294967295,I=p+(v<<11&4294967295|v>>>21),v=b+(I^p^w)+g[11]+1839030562&4294967295,b=I+(v<<16&4294967295|v>>>16),v=w+(b^I^p)+g[14]+4259657740&4294967295,w=b+(v<<23&4294967295|v>>>9),v=p+(w^b^I)+g[1]+2763975236&4294967295,p=w+(v<<4&4294967295|v>>>28),v=I+(p^w^b)+g[4]+1272893353&4294967295,I=p+(v<<11&4294967295|v>>>21),v=b+(I^p^w)+g[7]+4139469664&4294967295,b=I+(v<<16&4294967295|v>>>16),v=w+(b^I^p)+g[10]+3200236656&4294967295,w=b+(v<<23&4294967295|v>>>9),v=p+(w^b^I)+g[13]+681279174&4294967295,p=w+(v<<4&4294967295|v>>>28),v=I+(p^w^b)+g[0]+3936430074&4294967295,I=p+(v<<11&4294967295|v>>>21),v=b+(I^p^w)+g[3]+3572445317&4294967295,b=I+(v<<16&4294967295|v>>>16),v=w+(b^I^p)+g[6]+76029189&4294967295,w=b+(v<<23&4294967295|v>>>9),v=p+(w^b^I)+g[9]+3654602809&4294967295,p=w+(v<<4&4294967295|v>>>28),v=I+(p^w^b)+g[12]+3873151461&4294967295,I=p+(v<<11&4294967295|v>>>21),v=b+(I^p^w)+g[15]+530742520&4294967295,b=I+(v<<16&4294967295|v>>>16),v=w+(b^I^p)+g[2]+3299628645&4294967295,w=b+(v<<23&4294967295|v>>>9),v=p+(b^(w|~I))+g[0]+4096336452&4294967295,p=w+(v<<6&4294967295|v>>>26),v=I+(w^(p|~b))+g[7]+1126891415&4294967295,I=p+(v<<10&4294967295|v>>>22),v=b+(p^(I|~w))+g[14]+2878612391&4294967295,b=I+(v<<15&4294967295|v>>>17),v=w+(I^(b|~p))+g[5]+4237533241&4294967295,w=b+(v<<21&4294967295|v>>>11),v=p+(b^(w|~I))+g[12]+1700485571&4294967295,p=w+(v<<6&4294967295|v>>>26),v=I+(w^(p|~b))+g[3]+2399980690&4294967295,I=p+(v<<10&4294967295|v>>>22),v=b+(p^(I|~w))+g[10]+4293915773&4294967295,b=I+(v<<15&4294967295|v>>>17),v=w+(I^(b|~p))+g[1]+2240044497&4294967295,w=b+(v<<21&4294967295|v>>>11),v=p+(b^(w|~I))+g[8]+1873313359&4294967295,p=w+(v<<6&4294967295|v>>>26),v=I+(w^(p|~b))+g[15]+4264355552&4294967295,I=p+(v<<10&4294967295|v>>>22),v=b+(p^(I|~w))+g[6]+2734768916&4294967295,b=I+(v<<15&4294967295|v>>>17),v=w+(I^(b|~p))+g[13]+1309151649&4294967295,w=b+(v<<21&4294967295|v>>>11),v=p+(b^(w|~I))+g[4]+4149444226&4294967295,p=w+(v<<6&4294967295|v>>>26),v=I+(w^(p|~b))+g[11]+3174756917&4294967295,I=p+(v<<10&4294967295|v>>>22),v=b+(p^(I|~w))+g[2]+718787259&4294967295,b=I+(v<<15&4294967295|v>>>17),v=w+(I^(b|~p))+g[9]+3951481745&4294967295,_.g[0]=_.g[0]+p&4294967295,_.g[1]=_.g[1]+(b+(v<<21&4294967295|v>>>11))&4294967295,_.g[2]=_.g[2]+b&4294967295,_.g[3]=_.g[3]+I&4294967295}r.prototype.v=function(_,p){p===void 0&&(p=_.length);const w=p-this.blockSize,g=this.C;let b=this.h,I=0;for(;I<p;){if(b==0)for(;I<=w;)s(this,_,I),I+=this.blockSize;if(typeof _=="string"){for(;I<p;)if(g[b++]=_.charCodeAt(I++),b==this.blockSize){s(this,g),b=0;break}}else for(;I<p;)if(g[b++]=_[I++],b==this.blockSize){s(this,g),b=0;break}}this.h=b,this.o+=p},r.prototype.A=function(){var _=Array((this.h<56?this.blockSize:this.blockSize*2)-this.h);_[0]=128;for(var p=1;p<_.length-8;++p)_[p]=0;p=this.o*8;for(var w=_.length-8;w<_.length;++w)_[w]=p&255,p/=256;for(this.v(_),_=Array(16),p=0,w=0;w<4;++w)for(let g=0;g<32;g+=8)_[p++]=this.g[w]>>>g&255;return _};function i(_,p){var w=c;return Object.prototype.hasOwnProperty.call(w,_)?w[_]:w[_]=p(_)}function a(_,p){this.h=p;const w=[];let g=!0;for(let b=_.length-1;b>=0;b--){const I=_[b]|0;g&&I==p||(w[b]=I,g=!1)}this.g=w}var c={};function l(_){return-128<=_&&_<128?i(_,function(p){return new a([p|0],p<0?-1:0)}):new a([_|0],_<0?-1:0)}function h(_){if(isNaN(_)||!isFinite(_))return m;if(_<0)return T(h(-_));const p=[];let w=1;for(let g=0;_>=w;g++)p[g]=_/w|0,w*=4294967296;return new a(p,0)}function f(_,p){if(_.length==0)throw Error("number format error: empty string");if(p=p||10,p<2||36<p)throw Error("radix out of range: "+p);if(_.charAt(0)=="-")return T(f(_.substring(1),p));if(_.indexOf("-")>=0)throw Error('number format error: interior "-" character');const w=h(Math.pow(p,8));let g=m;for(let I=0;I<_.length;I+=8){var b=Math.min(8,_.length-I);const v=parseInt(_.substring(I,I+b),p);b<8?(b=h(Math.pow(p,b)),g=g.j(b).add(h(v))):(g=g.j(w),g=g.add(h(v)))}return g}var m=l(0),E=l(1),S=l(16777216);n=a.prototype,n.m=function(){if(k(this))return-T(this).m();let _=0,p=1;for(let w=0;w<this.g.length;w++){const g=this.i(w);_+=(g>=0?g:4294967296+g)*p,p*=4294967296}return _},n.toString=function(_){if(_=_||10,_<2||36<_)throw Error("radix out of range: "+_);if(C(this))return"0";if(k(this))return"-"+T(this).toString(_);const p=h(Math.pow(_,6));var w=this;let g="";for(;;){const b=N(w,p).g;w=M(w,b.j(p));let I=((w.g.length>0?w.g[0]:w.h)>>>0).toString(_);if(w=b,C(w))return I+g;for(;I.length<6;)I="0"+I;g=I+g}},n.i=function(_){return _<0?0:_<this.g.length?this.g[_]:this.h};function C(_){if(_.h!=0)return!1;for(let p=0;p<_.g.length;p++)if(_.g[p]!=0)return!1;return!0}function k(_){return _.h==-1}n.l=function(_){return _=M(this,_),k(_)?-1:C(_)?0:1};function T(_){const p=_.g.length,w=[];for(let g=0;g<p;g++)w[g]=~_.g[g];return new a(w,~_.h).add(E)}n.abs=function(){return k(this)?T(this):this},n.add=function(_){const p=Math.max(this.g.length,_.g.length),w=[];let g=0;for(let b=0;b<=p;b++){let I=g+(this.i(b)&65535)+(_.i(b)&65535),v=(I>>>16)+(this.i(b)>>>16)+(_.i(b)>>>16);g=v>>>16,I&=65535,v&=65535,w[b]=v<<16|I}return new a(w,w[w.length-1]&-2147483648?-1:0)};function M(_,p){return _.add(T(p))}n.j=function(_){if(C(this)||C(_))return m;if(k(this))return k(_)?T(this).j(T(_)):T(T(this).j(_));if(k(_))return T(this.j(T(_)));if(this.l(S)<0&&_.l(S)<0)return h(this.m()*_.m());const p=this.g.length+_.g.length,w=[];for(var g=0;g<2*p;g++)w[g]=0;for(g=0;g<this.g.length;g++)for(let b=0;b<_.g.length;b++){const I=this.i(g)>>>16,v=this.i(g)&65535,q=_.i(b)>>>16,W=_.i(b)&65535;w[2*g+2*b]+=v*W,U(w,2*g+2*b),w[2*g+2*b+1]+=I*W,U(w,2*g+2*b+1),w[2*g+2*b+1]+=v*q,U(w,2*g+2*b+1),w[2*g+2*b+2]+=I*q,U(w,2*g+2*b+2)}for(_=0;_<p;_++)w[_]=w[2*_+1]<<16|w[2*_];for(_=p;_<2*p;_++)w[_]=0;return new a(w,0)};function U(_,p){for(;(_[p]&65535)!=_[p];)_[p+1]+=_[p]>>>16,_[p]&=65535,p++}function O(_,p){this.g=_,this.h=p}function N(_,p){if(C(p))throw Error("division by zero");if(C(_))return new O(m,m);if(k(_))return p=N(T(_),p),new O(T(p.g),T(p.h));if(k(p))return p=N(_,T(p)),new O(T(p.g),p.h);if(_.g.length>30){if(k(_)||k(p))throw Error("slowDivide_ only works with positive integers.");for(var w=E,g=p;g.l(_)<=0;)w=x(w),g=x(g);var b=V(w,1),I=V(g,1);for(g=V(g,2),w=V(w,2);!C(g);){var v=I.add(g);v.l(_)<=0&&(b=b.add(w),I=v),g=V(g,1),w=V(w,1)}return p=M(_,b.j(p)),new O(b,p)}for(b=m;_.l(p)>=0;){for(w=Math.max(1,Math.floor(_.m()/p.m())),g=Math.ceil(Math.log(w)/Math.LN2),g=g<=48?1:Math.pow(2,g-48),I=h(w),v=I.j(p);k(v)||v.l(_)>0;)w-=g,I=h(w),v=I.j(p);C(I)&&(I=E),b=b.add(I),_=M(_,v)}return new O(b,_)}n.B=function(_){return N(this,_).h},n.and=function(_){const p=Math.max(this.g.length,_.g.length),w=[];for(let g=0;g<p;g++)w[g]=this.i(g)&_.i(g);return new a(w,this.h&_.h)},n.or=function(_){const p=Math.max(this.g.length,_.g.length),w=[];for(let g=0;g<p;g++)w[g]=this.i(g)|_.i(g);return new a(w,this.h|_.h)},n.xor=function(_){const p=Math.max(this.g.length,_.g.length),w=[];for(let g=0;g<p;g++)w[g]=this.i(g)^_.i(g);return new a(w,this.h^_.h)};function x(_){const p=_.g.length+1,w=[];for(let g=0;g<p;g++)w[g]=_.i(g)<<1|_.i(g-1)>>>31;return new a(w,_.h)}function V(_,p){const w=p>>5;p%=32;const g=_.g.length-w,b=[];for(let I=0;I<g;I++)b[I]=p>0?_.i(I+w)>>>p|_.i(I+w+1)<<32-p:_.i(I+w);return new a(b,_.h)}r.prototype.digest=r.prototype.A,r.prototype.reset=r.prototype.u,r.prototype.update=r.prototype.v,sf=r,a.prototype.add=a.prototype.add,a.prototype.multiply=a.prototype.j,a.prototype.modulo=a.prototype.B,a.prototype.compare=a.prototype.l,a.prototype.toNumber=a.prototype.m,a.prototype.toString=a.prototype.toString,a.prototype.getBits=a.prototype.i,a.fromNumber=h,a.fromString=f,cn=a}).apply(typeof Nu<"u"?Nu:typeof self<"u"?self:typeof window<"u"?window:{});var ei=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var of,Yr,af,pi,ba,cf,lf,uf;(function(){var n,e=Object.defineProperty;function t(o){o=[typeof globalThis=="object"&&globalThis,o,typeof window=="object"&&window,typeof self=="object"&&self,typeof ei=="object"&&ei];for(var u=0;u<o.length;++u){var d=o[u];if(d&&d.Math==Math)return d}throw Error("Cannot find global object")}var r=t(this);function s(o,u){if(u)e:{var d=r;o=o.split(".");for(var y=0;y<o.length-1;y++){var A=o[y];if(!(A in d))break e;d=d[A]}o=o[o.length-1],y=d[o],u=u(y),u!=y&&u!=null&&e(d,o,{configurable:!0,writable:!0,value:u})}}s("Symbol.dispose",function(o){return o||Symbol("Symbol.dispose")}),s("Array.prototype.values",function(o){return o||function(){return this[Symbol.iterator]()}}),s("Object.entries",function(o){return o||function(u){var d=[],y;for(y in u)Object.prototype.hasOwnProperty.call(u,y)&&d.push([y,u[y]]);return d}});/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/var i=i||{},a=this||self;function c(o){var u=typeof o;return u=="object"&&o!=null||u=="function"}function l(o,u,d){return o.call.apply(o.bind,arguments)}function h(o,u,d){return h=l,h.apply(null,arguments)}function f(o,u){var d=Array.prototype.slice.call(arguments,1);return function(){var y=d.slice();return y.push.apply(y,arguments),o.apply(this,y)}}function m(o,u){function d(){}d.prototype=u.prototype,o.Z=u.prototype,o.prototype=new d,o.prototype.constructor=o,o.Ob=function(y,A,R){for(var L=Array(arguments.length-2),ie=2;ie<arguments.length;ie++)L[ie-2]=arguments[ie];return u.prototype[A].apply(y,L)}}var E=typeof AsyncContext<"u"&&typeof AsyncContext.Snapshot=="function"?o=>o&&AsyncContext.Snapshot.wrap(o):o=>o;function S(o){const u=o.length;if(u>0){const d=Array(u);for(let y=0;y<u;y++)d[y]=o[y];return d}return[]}function C(o,u){for(let y=1;y<arguments.length;y++){const A=arguments[y];var d=typeof A;if(d=d!="object"?d:A?Array.isArray(A)?"array":d:"null",d=="array"||d=="object"&&typeof A.length=="number"){d=o.length||0;const R=A.length||0;o.length=d+R;for(let L=0;L<R;L++)o[d+L]=A[L]}else o.push(A)}}class k{constructor(u,d){this.i=u,this.j=d,this.h=0,this.g=null}get(){let u;return this.h>0?(this.h--,u=this.g,this.g=u.next,u.next=null):u=this.i(),u}}function T(o){a.setTimeout(()=>{throw o},0)}function M(){var o=_;let u=null;return o.g&&(u=o.g,o.g=o.g.next,o.g||(o.h=null),u.next=null),u}class U{constructor(){this.h=this.g=null}add(u,d){const y=O.get();y.set(u,d),this.h?this.h.next=y:this.g=y,this.h=y}}var O=new k(()=>new N,o=>o.reset());class N{constructor(){this.next=this.g=this.h=null}set(u,d){this.h=u,this.g=d,this.next=null}reset(){this.next=this.g=this.h=null}}let x,V=!1,_=new U,p=()=>{const o=Promise.resolve(void 0);x=()=>{o.then(w)}};function w(){for(var o;o=M();){try{o.h.call(o.g)}catch(d){T(d)}var u=O;u.j(o),u.h<100&&(u.h++,o.next=u.g,u.g=o)}V=!1}function g(){this.u=this.u,this.C=this.C}g.prototype.u=!1,g.prototype.dispose=function(){this.u||(this.u=!0,this.N())},g.prototype[Symbol.dispose]=function(){this.dispose()},g.prototype.N=function(){if(this.C)for(;this.C.length;)this.C.shift()()};function b(o,u){this.type=o,this.g=this.target=u,this.defaultPrevented=!1}b.prototype.h=function(){this.defaultPrevented=!0};var I=function(){if(!a.addEventListener||!Object.defineProperty)return!1;var o=!1,u=Object.defineProperty({},"passive",{get:function(){o=!0}});try{const d=()=>{};a.addEventListener("test",d,u),a.removeEventListener("test",d,u)}catch{}return o}();function v(o){return/^[\s\xa0]*$/.test(o)}function q(o,u){b.call(this,o?o.type:""),this.relatedTarget=this.g=this.target=null,this.button=this.screenY=this.screenX=this.clientY=this.clientX=0,this.key="",this.metaKey=this.shiftKey=this.altKey=this.ctrlKey=!1,this.state=null,this.pointerId=0,this.pointerType="",this.i=null,o&&this.init(o,u)}m(q,b),q.prototype.init=function(o,u){const d=this.type=o.type,y=o.changedTouches&&o.changedTouches.length?o.changedTouches[0]:null;this.target=o.target||o.srcElement,this.g=u,u=o.relatedTarget,u||(d=="mouseover"?u=o.fromElement:d=="mouseout"&&(u=o.toElement)),this.relatedTarget=u,y?(this.clientX=y.clientX!==void 0?y.clientX:y.pageX,this.clientY=y.clientY!==void 0?y.clientY:y.pageY,this.screenX=y.screenX||0,this.screenY=y.screenY||0):(this.clientX=o.clientX!==void 0?o.clientX:o.pageX,this.clientY=o.clientY!==void 0?o.clientY:o.pageY,this.screenX=o.screenX||0,this.screenY=o.screenY||0),this.button=o.button,this.key=o.key||"",this.ctrlKey=o.ctrlKey,this.altKey=o.altKey,this.shiftKey=o.shiftKey,this.metaKey=o.metaKey,this.pointerId=o.pointerId||0,this.pointerType=o.pointerType,this.state=o.state,this.i=o,o.defaultPrevented&&q.Z.h.call(this)},q.prototype.h=function(){q.Z.h.call(this);const o=this.i;o.preventDefault?o.preventDefault():o.returnValue=!1};var W="closure_listenable_"+(Math.random()*1e6|0),Te=0;function ee(o,u,d,y,A){this.listener=o,this.proxy=null,this.src=u,this.type=d,this.capture=!!y,this.ha=A,this.key=++Te,this.da=this.fa=!1}function fe(o){o.da=!0,o.listener=null,o.proxy=null,o.src=null,o.ha=null}function pe(o,u,d){for(const y in o)u.call(d,o[y],y,o)}function se(o,u){for(const d in o)u.call(void 0,o[d],d,o)}function J(o){const u={};for(const d in o)u[d]=o[d];return u}const F="constructor hasOwnProperty isPrototypeOf propertyIsEnumerable toLocaleString toString valueOf".split(" ");function G(o,u){let d,y;for(let A=1;A<arguments.length;A++){y=arguments[A];for(d in y)o[d]=y[d];for(let R=0;R<F.length;R++)d=F[R],Object.prototype.hasOwnProperty.call(y,d)&&(o[d]=y[d])}}function z(o){this.src=o,this.g={},this.h=0}z.prototype.add=function(o,u,d,y,A){const R=o.toString();o=this.g[R],o||(o=this.g[R]=[],this.h++);const L=Pe(o,u,y,A);return L>-1?(u=o[L],d||(u.fa=!1)):(u=new ee(u,this.src,R,!!y,A),u.fa=d,o.push(u)),u};function te(o,u){const d=u.type;if(d in o.g){var y=o.g[d],A=Array.prototype.indexOf.call(y,u,void 0),R;(R=A>=0)&&Array.prototype.splice.call(y,A,1),R&&(fe(u),o.g[d].length==0&&(delete o.g[d],o.h--))}}function Pe(o,u,d,y){for(let A=0;A<o.length;++A){const R=o[A];if(!R.da&&R.listener==u&&R.capture==!!d&&R.ha==y)return A}return-1}var lt="closure_lm_"+(Math.random()*1e6|0),En={};function B(o,u,d,y,A){if(Array.isArray(u)){for(let R=0;R<u.length;R++)B(o,u[R],d,y,A);return null}return d=kr(d),o&&o[W]?o.J(u,d,c(y)?!!y.capture:!1,A):$(o,u,d,!1,y,A)}function $(o,u,d,y,A,R){if(!u)throw Error("Invalid event type");const L=c(A)?!!A.capture:!!A;let ie=Kn(o);if(ie||(o[lt]=ie=new z(o)),d=ie.add(u,d,y,L,R),d.proxy)return d;if(y=ge(),d.proxy=y,y.src=o,y.listener=d,o.addEventListener)I||(A=L),A===void 0&&(A=!1),o.addEventListener(u.toString(),y,A);else if(o.attachEvent)o.attachEvent(qt(u.toString()),y);else if(o.addListener&&o.removeListener)o.addListener(y);else throw Error("addEventListener and attachEvent are unavailable.");return d}function ge(){function o(d){return u.call(o.src,o.listener,d)}const u=In;return o}function Ar(o,u,d,y,A){if(Array.isArray(u))for(var R=0;R<u.length;R++)Ar(o,u[R],d,y,A);else y=c(y)?!!y.capture:!!y,d=kr(d),o&&o[W]?(o=o.i,R=String(u).toString(),R in o.g&&(u=o.g[R],d=Pe(u,d,y,A),d>-1&&(fe(u[d]),Array.prototype.splice.call(u,d,1),u.length==0&&(delete o.g[R],o.h--)))):o&&(o=Kn(o))&&(u=o.g[u.toString()],o=-1,u&&(o=Pe(u,d,y,A)),(d=o>-1?u[o]:null)&&Pt(d))}function Pt(o){if(typeof o!="number"&&o&&!o.da){var u=o.src;if(u&&u[W])te(u.i,o);else{var d=o.type,y=o.proxy;u.removeEventListener?u.removeEventListener(d,y,o.capture):u.detachEvent?u.detachEvent(qt(d),y):u.addListener&&u.removeListener&&u.removeListener(y),(d=Kn(u))?(te(d,o),d.h==0&&(d.src=null,u[lt]=null)):fe(o)}}}function qt(o){return o in En?En[o]:En[o]="on"+o}function In(o,u){if(o.da)o=!0;else{u=new q(u,this);const d=o.listener,y=o.ha||o.src;o.fa&&Pt(o),o=d.call(y,u)}return o}function Kn(o){return o=o[lt],o instanceof z?o:null}var Ht="__closure_events_fn_"+(Math.random()*1e9>>>0);function kr(o){return typeof o=="function"?o:(o[Ht]||(o[Ht]=function(u){return o.handleEvent(u)}),o[Ht])}function he(){g.call(this),this.i=new z(this),this.M=this,this.G=null}m(he,g),he.prototype[W]=!0,he.prototype.removeEventListener=function(o,u,d,y){Ar(this,o,u,d,y)};function _e(o,u){var d,y=o.G;if(y)for(d=[];y;y=y.G)d.push(y);if(o=o.M,y=u.type||u,typeof u=="string")u=new b(u,o);else if(u instanceof b)u.target=u.target||o;else{var A=u;u=new b(y,o),G(u,A)}A=!0;let R,L;if(d)for(L=d.length-1;L>=0;L--)R=u.g=d[L],A=st(R,y,!0,u)&&A;if(R=u.g=o,A=st(R,y,!0,u)&&A,A=st(R,y,!1,u)&&A,d)for(L=0;L<d.length;L++)R=u.g=d[L],A=st(R,y,!1,u)&&A}he.prototype.N=function(){if(he.Z.N.call(this),this.i){var o=this.i;for(const u in o.g){const d=o.g[u];for(let y=0;y<d.length;y++)fe(d[y]);delete o.g[u],o.h--}}this.G=null},he.prototype.J=function(o,u,d,y){return this.i.add(String(o),u,!1,d,y)},he.prototype.K=function(o,u,d,y){return this.i.add(String(o),u,!0,d,y)};function st(o,u,d,y){if(u=o.i.g[String(u)],!u)return!0;u=u.concat();let A=!0;for(let R=0;R<u.length;++R){const L=u[R];if(L&&!L.da&&L.capture==d){const ie=L.listener,Ne=L.ha||L.src;L.fa&&te(o.i,L),A=ie.call(Ne,y)!==!1&&A}}return A&&!y.defaultPrevented}function ze(o,u){if(typeof o!="function")if(o&&typeof o.handleEvent=="function")o=h(o.handleEvent,o);else throw Error("Invalid listener argument");return Number(u)>2147483647?-1:a.setTimeout(o,u||0)}function cl(o){o.g=ze(()=>{o.g=null,o.i&&(o.i=!1,cl(o))},o.l);const u=o.h;o.h=null,o.m.apply(null,u)}class eg extends g{constructor(u,d){super(),this.m=u,this.l=d,this.h=null,this.i=!1,this.g=null}j(u){this.h=arguments,this.g?this.i=!0:cl(this)}N(){super.N(),this.g&&(a.clearTimeout(this.g),this.g=null,this.i=!1,this.h=null)}}function Rr(o){g.call(this),this.h=o,this.g={}}m(Rr,g);var ll=[];function ul(o){pe(o.g,function(u,d){this.g.hasOwnProperty(d)&&Pt(u)},o),o.g={}}Rr.prototype.N=function(){Rr.Z.N.call(this),ul(this)},Rr.prototype.handleEvent=function(){throw Error("EventHandler.handleEvent not implemented")};var Ao=a.JSON.stringify,tg=a.JSON.parse,ng=class{stringify(o){return a.JSON.stringify(o,void 0)}parse(o){return a.JSON.parse(o,void 0)}};function hl(){}function dl(){}var Cr={OPEN:"a",hb:"b",ERROR:"c",tb:"d"};function ko(){b.call(this,"d")}m(ko,b);function Ro(){b.call(this,"c")}m(Ro,b);var Tn={},fl=null;function js(){return fl=fl||new he}Tn.Ia="serverreachability";function pl(o){b.call(this,Tn.Ia,o)}m(pl,b);function Pr(o){const u=js();_e(u,new pl(u))}Tn.STAT_EVENT="statevent";function ml(o,u){b.call(this,Tn.STAT_EVENT,o),this.stat=u}m(ml,b);function Je(o){const u=js();_e(u,new ml(u,o))}Tn.Ja="timingevent";function gl(o,u){b.call(this,Tn.Ja,o),this.size=u}m(gl,b);function Nr(o,u){if(typeof o!="function")throw Error("Fn must not be null and must be a function");return a.setTimeout(function(){o()},u)}function Dr(){this.g=!0}Dr.prototype.ua=function(){this.g=!1};function rg(o,u,d,y,A,R){o.info(function(){if(o.g)if(R){var L="",ie=R.split("&");for(let ye=0;ye<ie.length;ye++){var Ne=ie[ye].split("=");if(Ne.length>1){const Ve=Ne[0];Ne=Ne[1];const gt=Ve.split("_");L=gt.length>=2&&gt[1]=="type"?L+(Ve+"="+Ne+"&"):L+(Ve+"=redacted&")}}}else L=null;else L=R;return"XMLHTTP REQ ("+y+") [attempt "+A+"]: "+u+`
`+d+`
`+L})}function sg(o,u,d,y,A,R,L){o.info(function(){return"XMLHTTP RESP ("+y+") [ attempt "+A+"]: "+u+`
`+d+`
`+R+" "+L})}function Jn(o,u,d,y){o.info(function(){return"XMLHTTP TEXT ("+u+"): "+og(o,d)+(y?" "+y:"")})}function ig(o,u){o.info(function(){return"TIMEOUT: "+u})}Dr.prototype.info=function(){};function og(o,u){if(!o.g)return u;if(!u)return null;try{const R=JSON.parse(u);if(R){for(o=0;o<R.length;o++)if(Array.isArray(R[o])){var d=R[o];if(!(d.length<2)){var y=d[1];if(Array.isArray(y)&&!(y.length<1)){var A=y[0];if(A!="noop"&&A!="stop"&&A!="close")for(let L=1;L<y.length;L++)y[L]=""}}}}return Ao(R)}catch{return u}}var zs={NO_ERROR:0,cb:1,qb:2,pb:3,kb:4,ob:5,rb:6,Ga:7,TIMEOUT:8,ub:9},yl={ib:"complete",Fb:"success",ERROR:"error",Ga:"abort",xb:"ready",yb:"readystatechange",TIMEOUT:"timeout",sb:"incrementaldata",wb:"progress",lb:"downloadprogress",Nb:"uploadprogress"},_l;function Co(){}m(Co,hl),Co.prototype.g=function(){return new XMLHttpRequest},_l=new Co;function Or(o){return encodeURIComponent(String(o))}function ag(o){var u=1;o=o.split(":");const d=[];for(;u>0&&o.length;)d.push(o.shift()),u--;return o.length&&d.push(o.join(":")),d}function Wt(o,u,d,y){this.j=o,this.i=u,this.l=d,this.S=y||1,this.V=new Rr(this),this.H=45e3,this.J=null,this.o=!1,this.u=this.B=this.A=this.M=this.F=this.T=this.D=null,this.G=[],this.g=null,this.C=0,this.m=this.v=null,this.X=-1,this.K=!1,this.P=0,this.O=null,this.W=this.L=this.U=this.R=!1,this.h=new wl}function wl(){this.i=null,this.g="",this.h=!1}var vl={},Po={};function No(o,u,d){o.M=1,o.A=Hs(mt(u)),o.u=d,o.R=!0,bl(o,null)}function bl(o,u){o.F=Date.now(),qs(o),o.B=mt(o.A);var d=o.B,y=o.S;Array.isArray(y)||(y=[String(y)]),Ml(d.i,"t",y),o.C=0,d=o.j.L,o.h=new wl,o.g=Xl(o.j,d?u:null,!o.u),o.P>0&&(o.O=new eg(h(o.Y,o,o.g),o.P)),u=o.V,d=o.g,y=o.ba;var A="readystatechange";Array.isArray(A)||(A&&(ll[0]=A.toString()),A=ll);for(let R=0;R<A.length;R++){const L=B(d,A[R],y||u.handleEvent,!1,u.h||u);if(!L)break;u.g[L.key]=L}u=o.J?J(o.J):{},o.u?(o.v||(o.v="POST"),u["Content-Type"]="application/x-www-form-urlencoded",o.g.ea(o.B,o.v,o.u,u)):(o.v="GET",o.g.ea(o.B,o.v,null,u)),Pr(),rg(o.i,o.v,o.B,o.l,o.S,o.u)}Wt.prototype.ba=function(o){o=o.target;const u=this.O;u&&Jt(o)==3?u.j():this.Y(o)},Wt.prototype.Y=function(o){try{if(o==this.g)e:{const ie=Jt(this.g),Ne=this.g.ya(),ye=this.g.ca();if(!(ie<3)&&(ie!=3||this.g&&(this.h.h||this.g.la()||$l(this.g)))){this.K||ie!=4||Ne==7||(Ne==8||ye<=0?Pr(3):Pr(2)),Do(this);var u=this.g.ca();this.X=u;var d=cg(this);if(this.o=u==200,sg(this.i,this.v,this.B,this.l,this.S,ie,u),this.o){if(this.U&&!this.L){t:{if(this.g){var y,A=this.g;if((y=A.g?A.g.getResponseHeader("X-HTTP-Initial-Response"):null)&&!v(y)){var R=y;break t}}R=null}if(o=R)Jn(this.i,this.l,o,"Initial handshake response via X-HTTP-Initial-Response"),this.L=!0,Oo(this,o);else{this.o=!1,this.m=3,Je(12),Sn(this),Mr(this);break e}}if(this.R){o=!0;let Ve;for(;!this.K&&this.C<d.length;)if(Ve=lg(this,d),Ve==Po){ie==4&&(this.m=4,Je(14),o=!1),Jn(this.i,this.l,null,"[Incomplete Response]");break}else if(Ve==vl){this.m=4,Je(15),Jn(this.i,this.l,d,"[Invalid Chunk]"),o=!1;break}else Jn(this.i,this.l,Ve,null),Oo(this,Ve);if(El(this)&&this.C!=0&&(this.h.g=this.h.g.slice(this.C),this.C=0),ie!=4||d.length!=0||this.h.h||(this.m=1,Je(16),o=!1),this.o=this.o&&o,!o)Jn(this.i,this.l,d,"[Invalid Chunked Response]"),Sn(this),Mr(this);else if(d.length>0&&!this.W){this.W=!0;var L=this.j;L.g==this&&L.aa&&!L.P&&(L.j.info("Great, no buffering proxy detected. Bytes received: "+d.length),$o(L),L.P=!0,Je(11))}}else Jn(this.i,this.l,d,null),Oo(this,d);ie==4&&Sn(this),this.o&&!this.K&&(ie==4?Kl(this.j,this):(this.o=!1,qs(this)))}else Ig(this.g),u==400&&d.indexOf("Unknown SID")>0?(this.m=3,Je(12)):(this.m=0,Je(13)),Sn(this),Mr(this)}}}catch{}finally{}};function cg(o){if(!El(o))return o.g.la();const u=$l(o.g);if(u==="")return"";let d="";const y=u.length,A=Jt(o.g)==4;if(!o.h.i){if(typeof TextDecoder>"u")return Sn(o),Mr(o),"";o.h.i=new a.TextDecoder}for(let R=0;R<y;R++)o.h.h=!0,d+=o.h.i.decode(u[R],{stream:!(A&&R==y-1)});return u.length=0,o.h.g+=d,o.C=0,o.h.g}function El(o){return o.g?o.v=="GET"&&o.M!=2&&o.j.Aa:!1}function lg(o,u){var d=o.C,y=u.indexOf(`
`,d);return y==-1?Po:(d=Number(u.substring(d,y)),isNaN(d)?vl:(y+=1,y+d>u.length?Po:(u=u.slice(y,y+d),o.C=y+d,u)))}Wt.prototype.cancel=function(){this.K=!0,Sn(this)};function qs(o){o.T=Date.now()+o.H,Il(o,o.H)}function Il(o,u){if(o.D!=null)throw Error("WatchDog timer not null");o.D=Nr(h(o.aa,o),u)}function Do(o){o.D&&(a.clearTimeout(o.D),o.D=null)}Wt.prototype.aa=function(){this.D=null;const o=Date.now();o-this.T>=0?(ig(this.i,this.B),this.M!=2&&(Pr(),Je(17)),Sn(this),this.m=2,Mr(this)):Il(this,this.T-o)};function Mr(o){o.j.I==0||o.K||Kl(o.j,o)}function Sn(o){Do(o);var u=o.O;u&&typeof u.dispose=="function"&&u.dispose(),o.O=null,ul(o.V),o.g&&(u=o.g,o.g=null,u.abort(),u.dispose())}function Oo(o,u){try{var d=o.j;if(d.I!=0&&(d.g==o||Mo(d.h,o))){if(!o.L&&Mo(d.h,o)&&d.I==3){try{var y=d.Ba.g.parse(u)}catch{y=null}if(Array.isArray(y)&&y.length==3){var A=y;if(A[0]==0){e:if(!d.v){if(d.g)if(d.g.F+3e3<o.F)Ys(d),Ks(d);else break e;Bo(d),Je(18)}}else d.xa=A[1],0<d.xa-d.K&&A[2]<37500&&d.F&&d.A==0&&!d.C&&(d.C=Nr(h(d.Va,d),6e3));Al(d.h)<=1&&d.ta&&(d.ta=void 0)}else kn(d,11)}else if((o.L||d.g==o)&&Ys(d),!v(u))for(A=d.Ba.g.parse(u),u=0;u<A.length;u++){let ye=A[u];const Ve=ye[0];if(!(Ve<=d.K))if(d.K=Ve,ye=ye[1],d.I==2)if(ye[0]=="c"){d.M=ye[1],d.ba=ye[2];const gt=ye[3];gt!=null&&(d.ka=gt,d.j.info("VER="+d.ka));const Rn=ye[4];Rn!=null&&(d.za=Rn,d.j.info("SVER="+d.za));const Yt=ye[5];Yt!=null&&typeof Yt=="number"&&Yt>0&&(y=1.5*Yt,d.O=y,d.j.info("backChannelRequestTimeoutMs_="+y)),y=d;const Qt=o.g;if(Qt){const Xs=Qt.g?Qt.g.getResponseHeader("X-Client-Wire-Protocol"):null;if(Xs){var R=y.h;R.g||Xs.indexOf("spdy")==-1&&Xs.indexOf("quic")==-1&&Xs.indexOf("h2")==-1||(R.j=R.l,R.g=new Set,R.h&&(xo(R,R.h),R.h=null))}if(y.G){const jo=Qt.g?Qt.g.getResponseHeader("X-HTTP-Session-Id"):null;jo&&(y.wa=jo,we(y.J,y.G,jo))}}d.I=3,d.l&&d.l.ra(),d.aa&&(d.T=Date.now()-o.F,d.j.info("Handshake RTT: "+d.T+"ms")),y=d;var L=o;if(y.na=Ql(y,y.L?y.ba:null,y.W),L.L){kl(y.h,L);var ie=L,Ne=y.O;Ne&&(ie.H=Ne),ie.D&&(Do(ie),qs(ie)),y.g=L}else Wl(y);d.i.length>0&&Js(d)}else ye[0]!="stop"&&ye[0]!="close"||kn(d,7);else d.I==3&&(ye[0]=="stop"||ye[0]=="close"?ye[0]=="stop"?kn(d,7):Uo(d):ye[0]!="noop"&&d.l&&d.l.qa(ye),d.A=0)}}Pr(4)}catch{}}var ug=class{constructor(o,u){this.g=o,this.map=u}};function Tl(o){this.l=o||10,a.PerformanceNavigationTiming?(o=a.performance.getEntriesByType("navigation"),o=o.length>0&&(o[0].nextHopProtocol=="hq"||o[0].nextHopProtocol=="h2")):o=!!(a.chrome&&a.chrome.loadTimes&&a.chrome.loadTimes()&&a.chrome.loadTimes().wasFetchedViaSpdy),this.j=o?this.l:1,this.g=null,this.j>1&&(this.g=new Set),this.h=null,this.i=[]}function Sl(o){return o.h?!0:o.g?o.g.size>=o.j:!1}function Al(o){return o.h?1:o.g?o.g.size:0}function Mo(o,u){return o.h?o.h==u:o.g?o.g.has(u):!1}function xo(o,u){o.g?o.g.add(u):o.h=u}function kl(o,u){o.h&&o.h==u?o.h=null:o.g&&o.g.has(u)&&o.g.delete(u)}Tl.prototype.cancel=function(){if(this.i=Rl(this),this.h)this.h.cancel(),this.h=null;else if(this.g&&this.g.size!==0){for(const o of this.g.values())o.cancel();this.g.clear()}};function Rl(o){if(o.h!=null)return o.i.concat(o.h.G);if(o.g!=null&&o.g.size!==0){let u=o.i;for(const d of o.g.values())u=u.concat(d.G);return u}return S(o.i)}var Cl=RegExp("^(?:([^:/?#.]+):)?(?://(?:([^\\\\/?#]*)@)?([^\\\\/?#]*?)(?::([0-9]+))?(?=[\\\\/?#]|$))?([^?#]+)?(?:\\?([^#]*))?(?:#([\\s\\S]*))?$");function hg(o,u){if(o){o=o.split("&");for(let d=0;d<o.length;d++){const y=o[d].indexOf("=");let A,R=null;y>=0?(A=o[d].substring(0,y),R=o[d].substring(y+1)):A=o[d],u(A,R?decodeURIComponent(R.replace(/\+/g," ")):"")}}}function Gt(o){this.g=this.o=this.j="",this.u=null,this.m=this.h="",this.l=!1;let u;o instanceof Gt?(this.l=o.l,xr(this,o.j),this.o=o.o,this.g=o.g,Vr(this,o.u),this.h=o.h,Vo(this,xl(o.i)),this.m=o.m):o&&(u=String(o).match(Cl))?(this.l=!1,xr(this,u[1]||"",!0),this.o=Lr(u[2]||""),this.g=Lr(u[3]||"",!0),Vr(this,u[4]),this.h=Lr(u[5]||"",!0),Vo(this,u[6]||"",!0),this.m=Lr(u[7]||"")):(this.l=!1,this.i=new Ur(null,this.l))}Gt.prototype.toString=function(){const o=[];var u=this.j;u&&o.push(Fr(u,Pl,!0),":");var d=this.g;return(d||u=="file")&&(o.push("//"),(u=this.o)&&o.push(Fr(u,Pl,!0),"@"),o.push(Or(d).replace(/%25([0-9a-fA-F]{2})/g,"%$1")),d=this.u,d!=null&&o.push(":",String(d))),(d=this.h)&&(this.g&&d.charAt(0)!="/"&&o.push("/"),o.push(Fr(d,d.charAt(0)=="/"?pg:fg,!0))),(d=this.i.toString())&&o.push("?",d),(d=this.m)&&o.push("#",Fr(d,gg)),o.join("")},Gt.prototype.resolve=function(o){const u=mt(this);let d=!!o.j;d?xr(u,o.j):d=!!o.o,d?u.o=o.o:d=!!o.g,d?u.g=o.g:d=o.u!=null;var y=o.h;if(d)Vr(u,o.u);else if(d=!!o.h){if(y.charAt(0)!="/")if(this.g&&!this.h)y="/"+y;else{var A=u.h.lastIndexOf("/");A!=-1&&(y=u.h.slice(0,A+1)+y)}if(A=y,A==".."||A==".")y="";else if(A.indexOf("./")!=-1||A.indexOf("/.")!=-1){y=A.lastIndexOf("/",0)==0,A=A.split("/");const R=[];for(let L=0;L<A.length;){const ie=A[L++];ie=="."?y&&L==A.length&&R.push(""):ie==".."?((R.length>1||R.length==1&&R[0]!="")&&R.pop(),y&&L==A.length&&R.push("")):(R.push(ie),y=!0)}y=R.join("/")}else y=A}return d?u.h=y:d=o.i.toString()!=="",d?Vo(u,xl(o.i)):d=!!o.m,d&&(u.m=o.m),u};function mt(o){return new Gt(o)}function xr(o,u,d){o.j=d?Lr(u,!0):u,o.j&&(o.j=o.j.replace(/:$/,""))}function Vr(o,u){if(u){if(u=Number(u),isNaN(u)||u<0)throw Error("Bad port number "+u);o.u=u}else o.u=null}function Vo(o,u,d){u instanceof Ur?(o.i=u,yg(o.i,o.l)):(d||(u=Fr(u,mg)),o.i=new Ur(u,o.l))}function we(o,u,d){o.i.set(u,d)}function Hs(o){return we(o,"zx",Math.floor(Math.random()*2147483648).toString(36)+Math.abs(Math.floor(Math.random()*2147483648)^Date.now()).toString(36)),o}function Lr(o,u){return o?u?decodeURI(o.replace(/%25/g,"%2525")):decodeURIComponent(o):""}function Fr(o,u,d){return typeof o=="string"?(o=encodeURI(o).replace(u,dg),d&&(o=o.replace(/%25([0-9a-fA-F]{2})/g,"%$1")),o):null}function dg(o){return o=o.charCodeAt(0),"%"+(o>>4&15).toString(16)+(o&15).toString(16)}var Pl=/[#\/\?@]/g,fg=/[#\?:]/g,pg=/[#\?]/g,mg=/[#\?@]/g,gg=/#/g;function Ur(o,u){this.h=this.g=null,this.i=o||null,this.j=!!u}function An(o){o.g||(o.g=new Map,o.h=0,o.i&&hg(o.i,function(u,d){o.add(decodeURIComponent(u.replace(/\+/g," ")),d)}))}n=Ur.prototype,n.add=function(o,u){An(this),this.i=null,o=Yn(this,o);let d=this.g.get(o);return d||this.g.set(o,d=[]),d.push(u),this.h+=1,this};function Nl(o,u){An(o),u=Yn(o,u),o.g.has(u)&&(o.i=null,o.h-=o.g.get(u).length,o.g.delete(u))}function Dl(o,u){return An(o),u=Yn(o,u),o.g.has(u)}n.forEach=function(o,u){An(this),this.g.forEach(function(d,y){d.forEach(function(A){o.call(u,A,y,this)},this)},this)};function Ol(o,u){An(o);let d=[];if(typeof u=="string")Dl(o,u)&&(d=d.concat(o.g.get(Yn(o,u))));else for(o=Array.from(o.g.values()),u=0;u<o.length;u++)d=d.concat(o[u]);return d}n.set=function(o,u){return An(this),this.i=null,o=Yn(this,o),Dl(this,o)&&(this.h-=this.g.get(o).length),this.g.set(o,[u]),this.h+=1,this},n.get=function(o,u){return o?(o=Ol(this,o),o.length>0?String(o[0]):u):u};function Ml(o,u,d){Nl(o,u),d.length>0&&(o.i=null,o.g.set(Yn(o,u),S(d)),o.h+=d.length)}n.toString=function(){if(this.i)return this.i;if(!this.g)return"";const o=[],u=Array.from(this.g.keys());for(let y=0;y<u.length;y++){var d=u[y];const A=Or(d);d=Ol(this,d);for(let R=0;R<d.length;R++){let L=A;d[R]!==""&&(L+="="+Or(d[R])),o.push(L)}}return this.i=o.join("&")};function xl(o){const u=new Ur;return u.i=o.i,o.g&&(u.g=new Map(o.g),u.h=o.h),u}function Yn(o,u){return u=String(u),o.j&&(u=u.toLowerCase()),u}function yg(o,u){u&&!o.j&&(An(o),o.i=null,o.g.forEach(function(d,y){const A=y.toLowerCase();y!=A&&(Nl(this,y),Ml(this,A,d))},o)),o.j=u}function _g(o,u){const d=new Dr;if(a.Image){const y=new Image;y.onload=f(Kt,d,"TestLoadImage: loaded",!0,u,y),y.onerror=f(Kt,d,"TestLoadImage: error",!1,u,y),y.onabort=f(Kt,d,"TestLoadImage: abort",!1,u,y),y.ontimeout=f(Kt,d,"TestLoadImage: timeout",!1,u,y),a.setTimeout(function(){y.ontimeout&&y.ontimeout()},1e4),y.src=o}else u(!1)}function wg(o,u){const d=new Dr,y=new AbortController,A=setTimeout(()=>{y.abort(),Kt(d,"TestPingServer: timeout",!1,u)},1e4);fetch(o,{signal:y.signal}).then(R=>{clearTimeout(A),R.ok?Kt(d,"TestPingServer: ok",!0,u):Kt(d,"TestPingServer: server error",!1,u)}).catch(()=>{clearTimeout(A),Kt(d,"TestPingServer: error",!1,u)})}function Kt(o,u,d,y,A){try{A&&(A.onload=null,A.onerror=null,A.onabort=null,A.ontimeout=null),y(d)}catch{}}function vg(){this.g=new ng}function Lo(o){this.i=o.Sb||null,this.h=o.ab||!1}m(Lo,hl),Lo.prototype.g=function(){return new Ws(this.i,this.h)};function Ws(o,u){he.call(this),this.H=o,this.o=u,this.m=void 0,this.status=this.readyState=0,this.responseType=this.responseText=this.response=this.statusText="",this.onreadystatechange=null,this.A=new Headers,this.h=null,this.F="GET",this.D="",this.g=!1,this.B=this.j=this.l=null,this.v=new AbortController}m(Ws,he),n=Ws.prototype,n.open=function(o,u){if(this.readyState!=0)throw this.abort(),Error("Error reopening a connection");this.F=o,this.D=u,this.readyState=1,$r(this)},n.send=function(o){if(this.readyState!=1)throw this.abort(),Error("need to call open() first. ");if(this.v.signal.aborted)throw this.abort(),Error("Request was aborted.");this.g=!0;const u={headers:this.A,method:this.F,credentials:this.m,cache:void 0,signal:this.v.signal};o&&(u.body=o),(this.H||a).fetch(new Request(this.D,u)).then(this.Pa.bind(this),this.ga.bind(this))},n.abort=function(){this.response=this.responseText="",this.A=new Headers,this.status=0,this.v.abort(),this.j&&this.j.cancel("Request was aborted.").catch(()=>{}),this.readyState>=1&&this.g&&this.readyState!=4&&(this.g=!1,Br(this)),this.readyState=0},n.Pa=function(o){if(this.g&&(this.l=o,this.h||(this.status=this.l.status,this.statusText=this.l.statusText,this.h=o.headers,this.readyState=2,$r(this)),this.g&&(this.readyState=3,$r(this),this.g)))if(this.responseType==="arraybuffer")o.arrayBuffer().then(this.Na.bind(this),this.ga.bind(this));else if(typeof a.ReadableStream<"u"&&"body"in o){if(this.j=o.body.getReader(),this.o){if(this.responseType)throw Error('responseType must be empty for "streamBinaryChunks" mode responses.');this.response=[]}else this.response=this.responseText="",this.B=new TextDecoder;Vl(this)}else o.text().then(this.Oa.bind(this),this.ga.bind(this))};function Vl(o){o.j.read().then(o.Ma.bind(o)).catch(o.ga.bind(o))}n.Ma=function(o){if(this.g){if(this.o&&o.value)this.response.push(o.value);else if(!this.o){var u=o.value?o.value:new Uint8Array(0);(u=this.B.decode(u,{stream:!o.done}))&&(this.response=this.responseText+=u)}o.done?Br(this):$r(this),this.readyState==3&&Vl(this)}},n.Oa=function(o){this.g&&(this.response=this.responseText=o,Br(this))},n.Na=function(o){this.g&&(this.response=o,Br(this))},n.ga=function(){this.g&&Br(this)};function Br(o){o.readyState=4,o.l=null,o.j=null,o.B=null,$r(o)}n.setRequestHeader=function(o,u){this.A.append(o,u)},n.getResponseHeader=function(o){return this.h&&this.h.get(o.toLowerCase())||""},n.getAllResponseHeaders=function(){if(!this.h)return"";const o=[],u=this.h.entries();for(var d=u.next();!d.done;)d=d.value,o.push(d[0]+": "+d[1]),d=u.next();return o.join(`\r
`)};function $r(o){o.onreadystatechange&&o.onreadystatechange.call(o)}Object.defineProperty(Ws.prototype,"withCredentials",{get:function(){return this.m==="include"},set:function(o){this.m=o?"include":"same-origin"}});function Ll(o){let u="";return pe(o,function(d,y){u+=y,u+=":",u+=d,u+=`\r
`}),u}function Fo(o,u,d){e:{for(y in d){var y=!1;break e}y=!0}y||(d=Ll(d),typeof o=="string"?d!=null&&Or(d):we(o,u,d))}function Se(o){he.call(this),this.headers=new Map,this.L=o||null,this.h=!1,this.g=null,this.D="",this.o=0,this.l="",this.j=this.B=this.v=this.A=!1,this.m=null,this.F="",this.H=!1}m(Se,he);var bg=/^https?$/i,Eg=["POST","PUT"];n=Se.prototype,n.Fa=function(o){this.H=o},n.ea=function(o,u,d,y){if(this.g)throw Error("[goog.net.XhrIo] Object is active with another request="+this.D+"; newUri="+o);u=u?u.toUpperCase():"GET",this.D=o,this.l="",this.o=0,this.A=!1,this.h=!0,this.g=this.L?this.L.g():_l.g(),this.g.onreadystatechange=E(h(this.Ca,this));try{this.B=!0,this.g.open(u,String(o),!0),this.B=!1}catch(R){Fl(this,R);return}if(o=d||"",d=new Map(this.headers),y)if(Object.getPrototypeOf(y)===Object.prototype)for(var A in y)d.set(A,y[A]);else if(typeof y.keys=="function"&&typeof y.get=="function")for(const R of y.keys())d.set(R,y.get(R));else throw Error("Unknown input type for opt_headers: "+String(y));y=Array.from(d.keys()).find(R=>R.toLowerCase()=="content-type"),A=a.FormData&&o instanceof a.FormData,!(Array.prototype.indexOf.call(Eg,u,void 0)>=0)||y||A||d.set("Content-Type","application/x-www-form-urlencoded;charset=utf-8");for(const[R,L]of d)this.g.setRequestHeader(R,L);this.F&&(this.g.responseType=this.F),"withCredentials"in this.g&&this.g.withCredentials!==this.H&&(this.g.withCredentials=this.H);try{this.m&&(clearTimeout(this.m),this.m=null),this.v=!0,this.g.send(o),this.v=!1}catch(R){Fl(this,R)}};function Fl(o,u){o.h=!1,o.g&&(o.j=!0,o.g.abort(),o.j=!1),o.l=u,o.o=5,Ul(o),Gs(o)}function Ul(o){o.A||(o.A=!0,_e(o,"complete"),_e(o,"error"))}n.abort=function(o){this.g&&this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1,this.o=o||7,_e(this,"complete"),_e(this,"abort"),Gs(this))},n.N=function(){this.g&&(this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1),Gs(this,!0)),Se.Z.N.call(this)},n.Ca=function(){this.u||(this.B||this.v||this.j?Bl(this):this.Xa())},n.Xa=function(){Bl(this)};function Bl(o){if(o.h&&typeof i<"u"){if(o.v&&Jt(o)==4)setTimeout(o.Ca.bind(o),0);else if(_e(o,"readystatechange"),Jt(o)==4){o.h=!1;try{const R=o.ca();e:switch(R){case 200:case 201:case 202:case 204:case 206:case 304:case 1223:var u=!0;break e;default:u=!1}var d;if(!(d=u)){var y;if(y=R===0){let L=String(o.D).match(Cl)[1]||null;!L&&a.self&&a.self.location&&(L=a.self.location.protocol.slice(0,-1)),y=!bg.test(L?L.toLowerCase():"")}d=y}if(d)_e(o,"complete"),_e(o,"success");else{o.o=6;try{var A=Jt(o)>2?o.g.statusText:""}catch{A=""}o.l=A+" ["+o.ca()+"]",Ul(o)}}finally{Gs(o)}}}}function Gs(o,u){if(o.g){o.m&&(clearTimeout(o.m),o.m=null);const d=o.g;o.g=null,u||_e(o,"ready");try{d.onreadystatechange=null}catch{}}}n.isActive=function(){return!!this.g};function Jt(o){return o.g?o.g.readyState:0}n.ca=function(){try{return Jt(this)>2?this.g.status:-1}catch{return-1}},n.la=function(){try{return this.g?this.g.responseText:""}catch{return""}},n.La=function(o){if(this.g){var u=this.g.responseText;return o&&u.indexOf(o)==0&&(u=u.substring(o.length)),tg(u)}};function $l(o){try{if(!o.g)return null;if("response"in o.g)return o.g.response;switch(o.F){case"":case"text":return o.g.responseText;case"arraybuffer":if("mozResponseArrayBuffer"in o.g)return o.g.mozResponseArrayBuffer}return null}catch{return null}}function Ig(o){const u={};o=(o.g&&Jt(o)>=2&&o.g.getAllResponseHeaders()||"").split(`\r
`);for(let y=0;y<o.length;y++){if(v(o[y]))continue;var d=ag(o[y]);const A=d[0];if(d=d[1],typeof d!="string")continue;d=d.trim();const R=u[A]||[];u[A]=R,R.push(d)}se(u,function(y){return y.join(", ")})}n.ya=function(){return this.o},n.Ha=function(){return typeof this.l=="string"?this.l:String(this.l)};function jr(o,u,d){return d&&d.internalChannelParams&&d.internalChannelParams[o]||u}function jl(o){this.za=0,this.i=[],this.j=new Dr,this.ba=this.na=this.J=this.W=this.g=this.wa=this.G=this.H=this.u=this.U=this.o=null,this.Ya=this.V=0,this.Sa=jr("failFast",!1,o),this.F=this.C=this.v=this.m=this.l=null,this.X=!0,this.xa=this.K=-1,this.Y=this.A=this.D=0,this.Qa=jr("baseRetryDelayMs",5e3,o),this.Za=jr("retryDelaySeedMs",1e4,o),this.Ta=jr("forwardChannelMaxRetries",2,o),this.va=jr("forwardChannelRequestTimeoutMs",2e4,o),this.ma=o&&o.xmlHttpFactory||void 0,this.Ua=o&&o.Rb||void 0,this.Aa=o&&o.useFetchStreams||!1,this.O=void 0,this.L=o&&o.supportsCrossDomainXhr||!1,this.M="",this.h=new Tl(o&&o.concurrentRequestLimit),this.Ba=new vg,this.S=o&&o.fastHandshake||!1,this.R=o&&o.encodeInitMessageHeaders||!1,this.S&&this.R&&(this.R=!1),this.Ra=o&&o.Pb||!1,o&&o.ua&&this.j.ua(),o&&o.forceLongPolling&&(this.X=!1),this.aa=!this.S&&this.X&&o&&o.detectBufferingProxy||!1,this.ia=void 0,o&&o.longPollingTimeout&&o.longPollingTimeout>0&&(this.ia=o.longPollingTimeout),this.ta=void 0,this.T=0,this.P=!1,this.ja=this.B=null}n=jl.prototype,n.ka=8,n.I=1,n.connect=function(o,u,d,y){Je(0),this.W=o,this.H=u||{},d&&y!==void 0&&(this.H.OSID=d,this.H.OAID=y),this.F=this.X,this.J=Ql(this,null,this.W),Js(this)};function Uo(o){if(zl(o),o.I==3){var u=o.V++,d=mt(o.J);if(we(d,"SID",o.M),we(d,"RID",u),we(d,"TYPE","terminate"),zr(o,d),u=new Wt(o,o.j,u),u.M=2,u.A=Hs(mt(d)),d=!1,a.navigator&&a.navigator.sendBeacon)try{d=a.navigator.sendBeacon(u.A.toString(),"")}catch{}!d&&a.Image&&(new Image().src=u.A,d=!0),d||(u.g=Xl(u.j,null),u.g.ea(u.A)),u.F=Date.now(),qs(u)}Yl(o)}function Ks(o){o.g&&($o(o),o.g.cancel(),o.g=null)}function zl(o){Ks(o),o.v&&(a.clearTimeout(o.v),o.v=null),Ys(o),o.h.cancel(),o.m&&(typeof o.m=="number"&&a.clearTimeout(o.m),o.m=null)}function Js(o){if(!Sl(o.h)&&!o.m){o.m=!0;var u=o.Ea;x||p(),V||(x(),V=!0),_.add(u,o),o.D=0}}function Tg(o,u){return Al(o.h)>=o.h.j-(o.m?1:0)?!1:o.m?(o.i=u.G.concat(o.i),!0):o.I==1||o.I==2||o.D>=(o.Sa?0:o.Ta)?!1:(o.m=Nr(h(o.Ea,o,u),Jl(o,o.D)),o.D++,!0)}n.Ea=function(o){if(this.m)if(this.m=null,this.I==1){if(!o){this.V=Math.floor(Math.random()*1e5),o=this.V++;const A=new Wt(this,this.j,o);let R=this.o;if(this.U&&(R?(R=J(R),G(R,this.U)):R=this.U),this.u!==null||this.R||(A.J=R,R=null),this.S)e:{for(var u=0,d=0;d<this.i.length;d++){t:{var y=this.i[d];if("__data__"in y.map&&(y=y.map.__data__,typeof y=="string")){y=y.length;break t}y=void 0}if(y===void 0)break;if(u+=y,u>4096){u=d;break e}if(u===4096||d===this.i.length-1){u=d+1;break e}}u=1e3}else u=1e3;u=Hl(this,A,u),d=mt(this.J),we(d,"RID",o),we(d,"CVER",22),this.G&&we(d,"X-HTTP-Session-Id",this.G),zr(this,d),R&&(this.R?u="headers="+Or(Ll(R))+"&"+u:this.u&&Fo(d,this.u,R)),xo(this.h,A),this.Ra&&we(d,"TYPE","init"),this.S?(we(d,"$req",u),we(d,"SID","null"),A.U=!0,No(A,d,null)):No(A,d,u),this.I=2}}else this.I==3&&(o?ql(this,o):this.i.length==0||Sl(this.h)||ql(this))};function ql(o,u){var d;u?d=u.l:d=o.V++;const y=mt(o.J);we(y,"SID",o.M),we(y,"RID",d),we(y,"AID",o.K),zr(o,y),o.u&&o.o&&Fo(y,o.u,o.o),d=new Wt(o,o.j,d,o.D+1),o.u===null&&(d.J=o.o),u&&(o.i=u.G.concat(o.i)),u=Hl(o,d,1e3),d.H=Math.round(o.va*.5)+Math.round(o.va*.5*Math.random()),xo(o.h,d),No(d,y,u)}function zr(o,u){o.H&&pe(o.H,function(d,y){we(u,y,d)}),o.l&&pe({},function(d,y){we(u,y,d)})}function Hl(o,u,d){d=Math.min(o.i.length,d);const y=o.l?h(o.l.Ka,o.l,o):null;e:{var A=o.i;let ie=-1;for(;;){const Ne=["count="+d];ie==-1?d>0?(ie=A[0].g,Ne.push("ofs="+ie)):ie=0:Ne.push("ofs="+ie);let ye=!0;for(let Ve=0;Ve<d;Ve++){var R=A[Ve].g;const gt=A[Ve].map;if(R-=ie,R<0)ie=Math.max(0,A[Ve].g-100),ye=!1;else try{R="req"+R+"_"||"";try{var L=gt instanceof Map?gt:Object.entries(gt);for(const[Rn,Yt]of L){let Qt=Yt;c(Yt)&&(Qt=Ao(Yt)),Ne.push(R+Rn+"="+encodeURIComponent(Qt))}}catch(Rn){throw Ne.push(R+"type="+encodeURIComponent("_badmap")),Rn}}catch{y&&y(gt)}}if(ye){L=Ne.join("&");break e}}L=void 0}return o=o.i.splice(0,d),u.G=o,L}function Wl(o){if(!o.g&&!o.v){o.Y=1;var u=o.Da;x||p(),V||(x(),V=!0),_.add(u,o),o.A=0}}function Bo(o){return o.g||o.v||o.A>=3?!1:(o.Y++,o.v=Nr(h(o.Da,o),Jl(o,o.A)),o.A++,!0)}n.Da=function(){if(this.v=null,Gl(this),this.aa&&!(this.P||this.g==null||this.T<=0)){var o=4*this.T;this.j.info("BP detection timer enabled: "+o),this.B=Nr(h(this.Wa,this),o)}},n.Wa=function(){this.B&&(this.B=null,this.j.info("BP detection timeout reached."),this.j.info("Buffering proxy detected and switch to long-polling!"),this.F=!1,this.P=!0,Je(10),Ks(this),Gl(this))};function $o(o){o.B!=null&&(a.clearTimeout(o.B),o.B=null)}function Gl(o){o.g=new Wt(o,o.j,"rpc",o.Y),o.u===null&&(o.g.J=o.o),o.g.P=0;var u=mt(o.na);we(u,"RID","rpc"),we(u,"SID",o.M),we(u,"AID",o.K),we(u,"CI",o.F?"0":"1"),!o.F&&o.ia&&we(u,"TO",o.ia),we(u,"TYPE","xmlhttp"),zr(o,u),o.u&&o.o&&Fo(u,o.u,o.o),o.O&&(o.g.H=o.O);var d=o.g;o=o.ba,d.M=1,d.A=Hs(mt(u)),d.u=null,d.R=!0,bl(d,o)}n.Va=function(){this.C!=null&&(this.C=null,Ks(this),Bo(this),Je(19))};function Ys(o){o.C!=null&&(a.clearTimeout(o.C),o.C=null)}function Kl(o,u){var d=null;if(o.g==u){Ys(o),$o(o),o.g=null;var y=2}else if(Mo(o.h,u))d=u.G,kl(o.h,u),y=1;else return;if(o.I!=0){if(u.o)if(y==1){d=u.u?u.u.length:0,u=Date.now()-u.F;var A=o.D;y=js(),_e(y,new gl(y,d)),Js(o)}else Wl(o);else if(A=u.m,A==3||A==0&&u.X>0||!(y==1&&Tg(o,u)||y==2&&Bo(o)))switch(d&&d.length>0&&(u=o.h,u.i=u.i.concat(d)),A){case 1:kn(o,5);break;case 4:kn(o,10);break;case 3:kn(o,6);break;default:kn(o,2)}}}function Jl(o,u){let d=o.Qa+Math.floor(Math.random()*o.Za);return o.isActive()||(d*=2),d*u}function kn(o,u){if(o.j.info("Error code "+u),u==2){var d=h(o.bb,o),y=o.Ua;const A=!y;y=new Gt(y||"//www.google.com/images/cleardot.gif"),a.location&&a.location.protocol=="http"||xr(y,"https"),Hs(y),A?_g(y.toString(),d):wg(y.toString(),d)}else Je(2);o.I=0,o.l&&o.l.pa(u),Yl(o),zl(o)}n.bb=function(o){o?(this.j.info("Successfully pinged google.com"),Je(2)):(this.j.info("Failed to ping google.com"),Je(1))};function Yl(o){if(o.I=0,o.ja=[],o.l){const u=Rl(o.h);(u.length!=0||o.i.length!=0)&&(C(o.ja,u),C(o.ja,o.i),o.h.i.length=0,S(o.i),o.i.length=0),o.l.oa()}}function Ql(o,u,d){var y=d instanceof Gt?mt(d):new Gt(d);if(y.g!="")u&&(y.g=u+"."+y.g),Vr(y,y.u);else{var A=a.location;y=A.protocol,u=u?u+"."+A.hostname:A.hostname,A=+A.port;const R=new Gt(null);y&&xr(R,y),u&&(R.g=u),A&&Vr(R,A),d&&(R.h=d),y=R}return d=o.G,u=o.wa,d&&u&&we(y,d,u),we(y,"VER",o.ka),zr(o,y),y}function Xl(o,u,d){if(u&&!o.L)throw Error("Can't create secondary domain capable XhrIo object.");return u=o.Aa&&!o.ma?new Se(new Lo({ab:d})):new Se(o.ma),u.Fa(o.L),u}n.isActive=function(){return!!this.l&&this.l.isActive(this)};function Zl(){}n=Zl.prototype,n.ra=function(){},n.qa=function(){},n.pa=function(){},n.oa=function(){},n.isActive=function(){return!0},n.Ka=function(){};function Qs(){}Qs.prototype.g=function(o,u){return new nt(o,u)};function nt(o,u){he.call(this),this.g=new jl(u),this.l=o,this.h=u&&u.messageUrlParams||null,o=u&&u.messageHeaders||null,u&&u.clientProtocolHeaderRequired&&(o?o["X-Client-Protocol"]="webchannel":o={"X-Client-Protocol":"webchannel"}),this.g.o=o,o=u&&u.initMessageHeaders||null,u&&u.messageContentType&&(o?o["X-WebChannel-Content-Type"]=u.messageContentType:o={"X-WebChannel-Content-Type":u.messageContentType}),u&&u.sa&&(o?o["X-WebChannel-Client-Profile"]=u.sa:o={"X-WebChannel-Client-Profile":u.sa}),this.g.U=o,(o=u&&u.Qb)&&!v(o)&&(this.g.u=o),this.A=u&&u.supportsCrossDomainXhr||!1,this.v=u&&u.sendRawJson||!1,(u=u&&u.httpSessionIdParam)&&!v(u)&&(this.g.G=u,o=this.h,o!==null&&u in o&&(o=this.h,u in o&&delete o[u])),this.j=new Qn(this)}m(nt,he),nt.prototype.m=function(){this.g.l=this.j,this.A&&(this.g.L=!0),this.g.connect(this.l,this.h||void 0)},nt.prototype.close=function(){Uo(this.g)},nt.prototype.o=function(o){var u=this.g;if(typeof o=="string"){var d={};d.__data__=o,o=d}else this.v&&(d={},d.__data__=Ao(o),o=d);u.i.push(new ug(u.Ya++,o)),u.I==3&&Js(u)},nt.prototype.N=function(){this.g.l=null,delete this.j,Uo(this.g),delete this.g,nt.Z.N.call(this)};function eu(o){ko.call(this),o.__headers__&&(this.headers=o.__headers__,this.statusCode=o.__status__,delete o.__headers__,delete o.__status__);var u=o.__sm__;if(u){e:{for(const d in u){o=d;break e}o=void 0}(this.i=o)&&(o=this.i,u=u!==null&&o in u?u[o]:void 0),this.data=u}else this.data=o}m(eu,ko);function tu(){Ro.call(this),this.status=1}m(tu,Ro);function Qn(o){this.g=o}m(Qn,Zl),Qn.prototype.ra=function(){_e(this.g,"a")},Qn.prototype.qa=function(o){_e(this.g,new eu(o))},Qn.prototype.pa=function(o){_e(this.g,new tu)},Qn.prototype.oa=function(){_e(this.g,"b")},Qs.prototype.createWebChannel=Qs.prototype.g,nt.prototype.send=nt.prototype.o,nt.prototype.open=nt.prototype.m,nt.prototype.close=nt.prototype.close,uf=function(){return new Qs},lf=function(){return js()},cf=Tn,ba={jb:0,mb:1,nb:2,Hb:3,Mb:4,Jb:5,Kb:6,Ib:7,Gb:8,Lb:9,PROXY:10,NOPROXY:11,Eb:12,Ab:13,Bb:14,zb:15,Cb:16,Db:17,fb:18,eb:19,gb:20},zs.NO_ERROR=0,zs.TIMEOUT=8,zs.HTTP_ERROR=6,pi=zs,yl.COMPLETE="complete",af=yl,dl.EventType=Cr,Cr.OPEN="a",Cr.CLOSE="b",Cr.ERROR="c",Cr.MESSAGE="d",he.prototype.listen=he.prototype.J,Yr=dl,Se.prototype.listenOnce=Se.prototype.K,Se.prototype.getLastError=Se.prototype.Ha,Se.prototype.getLastErrorCode=Se.prototype.ya,Se.prototype.getStatus=Se.prototype.ca,Se.prototype.getResponseJson=Se.prototype.La,Se.prototype.getResponseText=Se.prototype.la,Se.prototype.send=Se.prototype.ea,Se.prototype.setWithCredentials=Se.prototype.Fa,of=Se}).apply(typeof ei<"u"?ei:typeof self<"u"?self:typeof window<"u"?window:{});/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class We{constructor(e){this.uid=e}isAuthenticated(){return this.uid!=null}toKey(){return this.isAuthenticated()?"uid:"+this.uid:"anonymous-user"}isEqual(e){return e.uid===this.uid}}We.UNAUTHENTICATED=new We(null),We.GOOGLE_CREDENTIALS=new We("google-credentials-uid"),We.FIRST_PARTY=new We("first-party-uid"),We.MOCK_USER=new We("mock-user");/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let br="12.13.0";function Tv(n){br=n}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *//**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const hn=new Ps("@firebase/firestore");function Zn(){return hn.logLevel}function Sv(n){hn.setLogLevel(n)}function j(n,...e){if(hn.logLevel<=le.DEBUG){const t=e.map(cc);hn.debug(`Firestore (${br}): ${n}`,...t)}}function Ut(n,...e){if(hn.logLevel<=le.ERROR){const t=e.map(cc);hn.error(`Firestore (${br}): ${n}`,...t)}}function Bn(n,...e){if(hn.logLevel<=le.WARN){const t=e.map(cc);hn.warn(`Firestore (${br}): ${n}`,...t)}}function cc(n){if(typeof n=="string")return n;try{return function(t){return JSON.stringify(t)}(n)}catch{return n}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Z(n,e,t){let r="Unexpected state";typeof e=="string"?r=e:t=e,hf(n,r,t)}function hf(n,e,t){let r=`FIRESTORE (${br}) INTERNAL ASSERTION FAILED: ${e} (ID: ${n.toString(16)})`;if(t!==void 0)try{r+=" CONTEXT: "+JSON.stringify(t)}catch{r+=" CONTEXT: "+t}throw Ut(r),new Error(r)}function me(n,e,t,r){let s="Unexpected state";typeof t=="string"?s=t:r=t,n||hf(e,s,r)}function re(n,e){return n}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const D={OK:"ok",CANCELLED:"cancelled",UNKNOWN:"unknown",INVALID_ARGUMENT:"invalid-argument",DEADLINE_EXCEEDED:"deadline-exceeded",NOT_FOUND:"not-found",ALREADY_EXISTS:"already-exists",PERMISSION_DENIED:"permission-denied",UNAUTHENTICATED:"unauthenticated",RESOURCE_EXHAUSTED:"resource-exhausted",FAILED_PRECONDITION:"failed-precondition",ABORTED:"aborted",OUT_OF_RANGE:"out-of-range",UNIMPLEMENTED:"unimplemented",INTERNAL:"internal",UNAVAILABLE:"unavailable",DATA_LOSS:"data-loss"};class K extends ct{constructor(e,t){super(e,t),this.code=e,this.message=t,this.toString=()=>`${this.name}: [code=${this.code}]: ${this.message}`}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ln{constructor(){this.promise=new Promise((e,t)=>{this.resolve=e,this.reject=t})}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class df{constructor(e,t){this.user=t,this.type="OAuth",this.headers=new Map,this.headers.set("Authorization",`Bearer ${e}`)}}class Av{getToken(){return Promise.resolve(null)}invalidateToken(){}start(e,t){e.enqueueRetryable(()=>t(We.UNAUTHENTICATED))}shutdown(){}}class kv{constructor(e){this.token=e,this.changeListener=null}getToken(){return Promise.resolve(this.token)}invalidateToken(){}start(e,t){this.changeListener=t,e.enqueueRetryable(()=>t(this.token.user))}shutdown(){this.changeListener=null}}class Rv{constructor(e){this.t=e,this.currentUser=We.UNAUTHENTICATED,this.i=0,this.forceRefresh=!1,this.auth=null}start(e,t){me(this.o===void 0,42304);let r=this.i;const s=l=>this.i!==r?(r=this.i,t(l)):Promise.resolve();let i=new ln;this.o=()=>{this.i++,this.currentUser=this.u(),i.resolve(),i=new ln,e.enqueueRetryable(()=>s(this.currentUser))};const a=()=>{const l=i;e.enqueueRetryable(async()=>{await l.promise,await s(this.currentUser)})},c=l=>{j("FirebaseAuthCredentialsProvider","Auth detected"),this.auth=l,this.o&&(this.auth.addAuthTokenListener(this.o),a())};this.t.onInit(l=>c(l)),setTimeout(()=>{if(!this.auth){const l=this.t.getImmediate({optional:!0});l?c(l):(j("FirebaseAuthCredentialsProvider","Auth not yet detected"),i.resolve(),i=new ln)}},0),a()}getToken(){const e=this.i,t=this.forceRefresh;return this.forceRefresh=!1,this.auth?this.auth.getToken(t).then(r=>this.i!==e?(j("FirebaseAuthCredentialsProvider","getToken aborted due to token change."),this.getToken()):r?(me(typeof r.accessToken=="string",31837,{l:r}),new df(r.accessToken,this.currentUser)):null):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.auth&&this.o&&this.auth.removeAuthTokenListener(this.o),this.o=void 0}u(){const e=this.auth&&this.auth.getUid();return me(e===null||typeof e=="string",2055,{h:e}),new We(e)}}class Cv{constructor(e,t,r){this.P=e,this.T=t,this.I=r,this.type="FirstParty",this.user=We.FIRST_PARTY,this.R=new Map}A(){return this.I?this.I():null}get headers(){this.R.set("X-Goog-AuthUser",this.P);const e=this.A();return e&&this.R.set("Authorization",e),this.T&&this.R.set("X-Goog-Iam-Authorization-Token",this.T),this.R}}class Pv{constructor(e,t,r){this.P=e,this.T=t,this.I=r}getToken(){return Promise.resolve(new Cv(this.P,this.T,this.I))}start(e,t){e.enqueueRetryable(()=>t(We.FIRST_PARTY))}shutdown(){}invalidateToken(){}}class Du{constructor(e){this.value=e,this.type="AppCheck",this.headers=new Map,e&&e.length>0&&this.headers.set("x-firebase-appcheck",this.value)}}class Nv{constructor(e,t){this.V=t,this.forceRefresh=!1,this.appCheck=null,this.m=null,this.p=null,Ye(e)&&e.settings.appCheckToken&&(this.p=e.settings.appCheckToken)}start(e,t){me(this.o===void 0,3512);const r=i=>{i.error!=null&&j("FirebaseAppCheckTokenProvider",`Error getting App Check token; using placeholder token instead. Error: ${i.error.message}`);const a=i.token!==this.m;return this.m=i.token,j("FirebaseAppCheckTokenProvider",`Received ${a?"new":"existing"} token.`),a?t(i.token):Promise.resolve()};this.o=i=>{e.enqueueRetryable(()=>r(i))};const s=i=>{j("FirebaseAppCheckTokenProvider","AppCheck detected"),this.appCheck=i,this.o&&this.appCheck.addTokenListener(this.o)};this.V.onInit(i=>s(i)),setTimeout(()=>{if(!this.appCheck){const i=this.V.getImmediate({optional:!0});i?s(i):j("FirebaseAppCheckTokenProvider","AppCheck not yet detected")}},0)}getToken(){if(this.p)return Promise.resolve(new Du(this.p));const e=this.forceRefresh;return this.forceRefresh=!1,this.appCheck?this.appCheck.getToken(e).then(t=>t?(me(typeof t.token=="string",44558,{tokenResult:t}),this.m=t.token,new Du(t.token)):null):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.appCheck&&this.o&&this.appCheck.removeTokenListener(this.o),this.o=void 0}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Dv(n){const e=typeof self<"u"&&(self.crypto||self.msCrypto),t=new Uint8Array(n);if(e&&typeof e.getRandomValues=="function")e.getRandomValues(t);else for(let r=0;r<n;r++)t[r]=Math.floor(256*Math.random());return t}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class lc{static newId(){const e="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",t=62*Math.floor(4.129032258064516);let r="";for(;r.length<20;){const s=Dv(40);for(let i=0;i<s.length;++i)r.length<20&&s[i]<t&&(r+=e.charAt(s[i]%62))}return r}}function ae(n,e){return n<e?-1:n>e?1:0}function Ea(n,e){const t=Math.min(n.length,e.length);for(let r=0;r<t;r++){const s=n.charAt(r),i=e.charAt(r);if(s!==i)return Yo(s)===Yo(i)?ae(s,i):Yo(s)?1:-1}return ae(n.length,e.length)}const Ov=55296,Mv=57343;function Yo(n){const e=n.charCodeAt(0);return e>=Ov&&e<=Mv}function mr(n,e,t){return n.length===e.length&&n.every((r,s)=>t(r,e[s]))}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ou="__name__";class _t{constructor(e,t,r){t===void 0?t=0:t>e.length&&Z(637,{offset:t,range:e.length}),r===void 0?r=e.length-t:r>e.length-t&&Z(1746,{length:r,range:e.length-t}),this.segments=e,this.offset=t,this.len=r}get length(){return this.len}isEqual(e){return _t.comparator(this,e)===0}child(e){const t=this.segments.slice(this.offset,this.limit());return e instanceof _t?e.forEach(r=>{t.push(r)}):t.push(e),this.construct(t)}limit(){return this.offset+this.length}popFirst(e){return e=e===void 0?1:e,this.construct(this.segments,this.offset+e,this.length-e)}popLast(){return this.construct(this.segments,this.offset,this.length-1)}firstSegment(){return this.segments[this.offset]}lastSegment(){return this.get(this.length-1)}get(e){return this.segments[this.offset+e]}isEmpty(){return this.length===0}isPrefixOf(e){if(e.length<this.length)return!1;for(let t=0;t<this.length;t++)if(this.get(t)!==e.get(t))return!1;return!0}isImmediateParentOf(e){if(this.length+1!==e.length)return!1;for(let t=0;t<this.length;t++)if(this.get(t)!==e.get(t))return!1;return!0}forEach(e){for(let t=this.offset,r=this.limit();t<r;t++)e(this.segments[t])}toArray(){return this.segments.slice(this.offset,this.limit())}static comparator(e,t){const r=Math.min(e.length,t.length);for(let s=0;s<r;s++){const i=_t.compareSegments(e.get(s),t.get(s));if(i!==0)return i}return ae(e.length,t.length)}static compareSegments(e,t){const r=_t.isNumericId(e),s=_t.isNumericId(t);return r&&!s?-1:!r&&s?1:r&&s?_t.extractNumericId(e).compare(_t.extractNumericId(t)):Ea(e,t)}static isNumericId(e){return e.startsWith("__id")&&e.endsWith("__")}static extractNumericId(e){return cn.fromString(e.substring(4,e.length-2))}}class Ie extends _t{construct(e,t,r){return new Ie(e,t,r)}canonicalString(){return this.toArray().join("/")}toString(){return this.canonicalString()}toUriEncodedString(){return this.toArray().map(encodeURIComponent).join("/")}static fromString(...e){const t=[];for(const r of e){if(r.indexOf("//")>=0)throw new K(D.INVALID_ARGUMENT,`Invalid segment (${r}). Paths must not contain // in them.`);t.push(...r.split("/").filter(s=>s.length>0))}return new Ie(t)}static emptyPath(){return new Ie([])}}const xv=/^[_a-zA-Z][_a-zA-Z0-9]*$/;class Be extends _t{construct(e,t,r){return new Be(e,t,r)}static isValidIdentifier(e){return xv.test(e)}canonicalString(){return this.toArray().map(e=>(e=e.replace(/\\/g,"\\\\").replace(/`/g,"\\`"),Be.isValidIdentifier(e)||(e="`"+e+"`"),e)).join(".")}toString(){return this.canonicalString()}isKeyField(){return this.length===1&&this.get(0)===Ou}static keyField(){return new Be([Ou])}static fromServerFormat(e){const t=[];let r="",s=0;const i=()=>{if(r.length===0)throw new K(D.INVALID_ARGUMENT,`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`);t.push(r),r=""};let a=!1;for(;s<e.length;){const c=e[s];if(c==="\\"){if(s+1===e.length)throw new K(D.INVALID_ARGUMENT,"Path has trailing escape character: "+e);const l=e[s+1];if(l!=="\\"&&l!=="."&&l!=="`")throw new K(D.INVALID_ARGUMENT,"Path has invalid escape sequence: "+e);r+=l,s+=2}else c==="`"?(a=!a,s++):c!=="."||a?(r+=c,s++):(i(),s++)}if(i(),a)throw new K(D.INVALID_ARGUMENT,"Unterminated ` in path: "+e);return new Be(t)}static emptyPath(){return new Be([])}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Y{constructor(e){this.path=e}static fromPath(e){return new Y(Ie.fromString(e))}static fromName(e){return new Y(Ie.fromString(e).popFirst(5))}static empty(){return new Y(Ie.emptyPath())}get collectionGroup(){return this.path.popLast().lastSegment()}hasCollectionId(e){return this.path.length>=2&&this.path.get(this.path.length-2)===e}getCollectionGroup(){return this.path.get(this.path.length-2)}getCollectionPath(){return this.path.popLast()}isEqual(e){return e!==null&&Ie.comparator(this.path,e.path)===0}toString(){return this.path.toString()}static comparator(e,t){return Ie.comparator(e.path,t.path)}static isDocumentKey(e){return e.length%2==0}static fromSegments(e){return new Y(new Ie(e.slice()))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Vv(n,e,t){if(!t)throw new K(D.INVALID_ARGUMENT,`Function ${n}() cannot be called with an empty ${e}.`)}function Lv(n,e,t,r){if(e===!0&&r===!0)throw new K(D.INVALID_ARGUMENT,`${n} and ${t} cannot be used together.`)}function Mu(n){if(!Y.isDocumentKey(n))throw new K(D.INVALID_ARGUMENT,`Invalid document reference. Document references must have an even number of segments, but ${n} has ${n.length}.`)}function ff(n){return typeof n=="object"&&n!==null&&(Object.getPrototypeOf(n)===Object.prototype||Object.getPrototypeOf(n)===null)}function uc(n){if(n===void 0)return"undefined";if(n===null)return"null";if(typeof n=="string")return n.length>20&&(n=`${n.substring(0,20)}...`),JSON.stringify(n);if(typeof n=="number"||typeof n=="boolean")return""+n;if(typeof n=="object"){if(n instanceof Array)return"an array";{const e=function(r){return r.constructor?r.constructor.name:null}(n);return e?`a custom ${e} object`:"an object"}}return typeof n=="function"?"a function":Z(12329,{type:typeof n})}function gs(n,e){if("_delegate"in n&&(n=n._delegate),!(n instanceof e)){if(e.name===n.constructor.name)throw new K(D.INVALID_ARGUMENT,"Type does not match the expected instance. Did you pass a reference from a different Firestore SDK?");{const t=uc(n);throw new K(D.INVALID_ARGUMENT,`Expected type '${e.name}', but it was: ${t}`)}}return n}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Re(n,e){const t={typeString:n};return e&&(t.value=e),t}function xs(n,e){if(!ff(n))throw new K(D.INVALID_ARGUMENT,"JSON must be an object");let t;for(const r in e)if(e[r]){const s=e[r].typeString,i="value"in e[r]?{value:e[r].value}:void 0;if(!(r in n)){t=`JSON missing required field: '${r}'`;break}const a=n[r];if(s&&typeof a!==s){t=`JSON field '${r}' must be a ${s}.`;break}if(i!==void 0&&a!==i.value){t=`Expected '${r}' field to equal '${i.value}'`;break}}if(t)throw new K(D.INVALID_ARGUMENT,t);return!0}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const xu=-62135596800,Vu=1e6;class ve{static now(){return ve.fromMillis(Date.now())}static fromDate(e){return ve.fromMillis(e.getTime())}static fromMillis(e){const t=Math.floor(e/1e3),r=Math.floor((e-1e3*t)*Vu);return new ve(t,r)}constructor(e,t){if(this.seconds=e,this.nanoseconds=t,t<0)throw new K(D.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+t);if(t>=1e9)throw new K(D.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+t);if(e<xu)throw new K(D.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e);if(e>=253402300800)throw new K(D.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e)}toDate(){return new Date(this.toMillis())}toMillis(){return 1e3*this.seconds+this.nanoseconds/Vu}_compareTo(e){return this.seconds===e.seconds?ae(this.nanoseconds,e.nanoseconds):ae(this.seconds,e.seconds)}isEqual(e){return e.seconds===this.seconds&&e.nanoseconds===this.nanoseconds}toString(){return"Timestamp(seconds="+this.seconds+", nanoseconds="+this.nanoseconds+")"}toJSON(){return{type:ve._jsonSchemaVersion,seconds:this.seconds,nanoseconds:this.nanoseconds}}static fromJSON(e){if(xs(e,ve._jsonSchema))return new ve(e.seconds,e.nanoseconds)}valueOf(){const e=this.seconds-xu;return String(e).padStart(12,"0")+"."+String(this.nanoseconds).padStart(9,"0")}}ve._jsonSchemaVersion="firestore/timestamp/1.0",ve._jsonSchema={type:Re("string",ve._jsonSchemaVersion),seconds:Re("number"),nanoseconds:Re("number")};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ne{static fromTimestamp(e){return new ne(e)}static min(){return new ne(new ve(0,0))}static max(){return new ne(new ve(253402300799,999999999))}constructor(e){this.timestamp=e}compareTo(e){return this.timestamp._compareTo(e.timestamp)}isEqual(e){return this.timestamp.isEqual(e.timestamp)}toMicroseconds(){return 1e6*this.timestamp.seconds+this.timestamp.nanoseconds/1e3}toString(){return"SnapshotVersion("+this.timestamp.toString()+")"}toTimestamp(){return this.timestamp}}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ys=-1;function Fv(n,e){const t=n.toTimestamp().seconds,r=n.toTimestamp().nanoseconds+1,s=ne.fromTimestamp(r===1e9?new ve(t+1,0):new ve(t,r));return new dn(s,Y.empty(),e)}function Uv(n){return new dn(n.readTime,n.key,ys)}class dn{constructor(e,t,r){this.readTime=e,this.documentKey=t,this.largestBatchId=r}static min(){return new dn(ne.min(),Y.empty(),ys)}static max(){return new dn(ne.max(),Y.empty(),ys)}}function Bv(n,e){let t=n.readTime.compareTo(e.readTime);return t!==0?t:(t=Y.comparator(n.documentKey,e.documentKey),t!==0?t:ae(n.largestBatchId,e.largestBatchId))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const $v="The current tab is not in the required state to perform this operation. It might be necessary to refresh the browser tab.";class jv{constructor(){this.onCommittedListeners=[]}addOnCommittedListener(e){this.onCommittedListeners.push(e)}raiseOnCommittedEvent(){this.onCommittedListeners.forEach(e=>e())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Er(n){if(n.code!==D.FAILED_PRECONDITION||n.message!==$v)throw n;j("LocalStore","Unexpectedly lost primary lease")}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class P{constructor(e){this.nextCallback=null,this.catchCallback=null,this.result=void 0,this.error=void 0,this.isDone=!1,this.callbackAttached=!1,e(t=>{this.isDone=!0,this.result=t,this.nextCallback&&this.nextCallback(t)},t=>{this.isDone=!0,this.error=t,this.catchCallback&&this.catchCallback(t)})}catch(e){return this.next(void 0,e)}next(e,t){return this.callbackAttached&&Z(59440),this.callbackAttached=!0,this.isDone?this.error?this.wrapFailure(t,this.error):this.wrapSuccess(e,this.result):new P((r,s)=>{this.nextCallback=i=>{this.wrapSuccess(e,i).next(r,s)},this.catchCallback=i=>{this.wrapFailure(t,i).next(r,s)}})}toPromise(){return new Promise((e,t)=>{this.next(e,t)})}wrapUserFunction(e){try{const t=e();return t instanceof P?t:P.resolve(t)}catch(t){return P.reject(t)}}wrapSuccess(e,t){return e?this.wrapUserFunction(()=>e(t)):P.resolve(t)}wrapFailure(e,t){return e?this.wrapUserFunction(()=>e(t)):P.reject(t)}static resolve(e){return new P((t,r)=>{t(e)})}static reject(e){return new P((t,r)=>{r(e)})}static waitFor(e){return new P((t,r)=>{let s=0,i=0,a=!1;e.forEach(c=>{++s,c.next(()=>{++i,a&&i===s&&t()},l=>r(l))}),a=!0,i===s&&t()})}static or(e){let t=P.resolve(!1);for(const r of e)t=t.next(s=>s?P.resolve(s):r());return t}static forEach(e,t){const r=[];return e.forEach((s,i)=>{r.push(t.call(this,s,i))}),this.waitFor(r)}static mapArray(e,t){return new P((r,s)=>{const i=e.length,a=new Array(i);let c=0;for(let l=0;l<i;l++){const h=l;t(e[h]).next(f=>{a[h]=f,++c,c===i&&r(a)},f=>s(f))}})}static doWhile(e,t){return new P((r,s)=>{const i=()=>{e()===!0?t().next(()=>{i()},s):r()};i()})}}function zv(n){const e=n.match(/Android ([\d.]+)/i),t=e?e[1].split(".").slice(0,2).join("."):"-1";return Number(t)}function Ir(n){return n.name==="IndexedDbTransactionError"}/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class lo{constructor(e,t){this.previousValue=e,t&&(t.sequenceNumberHandler=r=>this.ae(r),this.ue=r=>t.writeSequenceNumber(r))}ae(e){return this.previousValue=Math.max(e,this.previousValue),this.previousValue}next(){const e=++this.previousValue;return this.ue&&this.ue(e),e}}lo.ce=-1;/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const hc=-1;function uo(n){return n==null}function Mi(n){return n===0&&1/n==-1/0}function qv(n){return typeof n=="number"&&Number.isInteger(n)&&!Mi(n)&&n<=Number.MAX_SAFE_INTEGER&&n>=Number.MIN_SAFE_INTEGER}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const pf="";function Hv(n){let e="";for(let t=0;t<n.length;t++)e.length>0&&(e=Lu(e)),e=Wv(n.get(t),e);return Lu(e)}function Wv(n,e){let t=e;const r=n.length;for(let s=0;s<r;s++){const i=n.charAt(s);switch(i){case"\0":t+="";break;case pf:t+="";break;default:t+=i}}return t}function Lu(n){return n+pf+""}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Fu(n){let e=0;for(const t in n)Object.prototype.hasOwnProperty.call(n,t)&&e++;return e}function qn(n,e){for(const t in n)Object.prototype.hasOwnProperty.call(n,t)&&e(t,n[t])}function mf(n){for(const e in n)if(Object.prototype.hasOwnProperty.call(n,e))return!1;return!0}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class be{constructor(e,t){this.comparator=e,this.root=t||Ue.EMPTY}insert(e,t){return new be(this.comparator,this.root.insert(e,t,this.comparator).copy(null,null,Ue.BLACK,null,null))}remove(e){return new be(this.comparator,this.root.remove(e,this.comparator).copy(null,null,Ue.BLACK,null,null))}get(e){let t=this.root;for(;!t.isEmpty();){const r=this.comparator(e,t.key);if(r===0)return t.value;r<0?t=t.left:r>0&&(t=t.right)}return null}indexOf(e){let t=0,r=this.root;for(;!r.isEmpty();){const s=this.comparator(e,r.key);if(s===0)return t+r.left.size;s<0?r=r.left:(t+=r.left.size+1,r=r.right)}return-1}isEmpty(){return this.root.isEmpty()}get size(){return this.root.size}minKey(){return this.root.minKey()}maxKey(){return this.root.maxKey()}inorderTraversal(e){return this.root.inorderTraversal(e)}forEach(e){this.inorderTraversal((t,r)=>(e(t,r),!1))}toString(){const e=[];return this.inorderTraversal((t,r)=>(e.push(`${t}:${r}`),!1)),`{${e.join(", ")}}`}reverseTraversal(e){return this.root.reverseTraversal(e)}getIterator(){return new ti(this.root,null,this.comparator,!1)}getIteratorFrom(e){return new ti(this.root,e,this.comparator,!1)}getReverseIterator(){return new ti(this.root,null,this.comparator,!0)}getReverseIteratorFrom(e){return new ti(this.root,e,this.comparator,!0)}}class ti{constructor(e,t,r,s){this.isReverse=s,this.nodeStack=[];let i=1;for(;!e.isEmpty();)if(i=t?r(e.key,t):1,t&&s&&(i*=-1),i<0)e=this.isReverse?e.left:e.right;else{if(i===0){this.nodeStack.push(e);break}this.nodeStack.push(e),e=this.isReverse?e.right:e.left}}getNext(){let e=this.nodeStack.pop();const t={key:e.key,value:e.value};if(this.isReverse)for(e=e.left;!e.isEmpty();)this.nodeStack.push(e),e=e.right;else for(e=e.right;!e.isEmpty();)this.nodeStack.push(e),e=e.left;return t}hasNext(){return this.nodeStack.length>0}peek(){if(this.nodeStack.length===0)return null;const e=this.nodeStack[this.nodeStack.length-1];return{key:e.key,value:e.value}}}class Ue{constructor(e,t,r,s,i){this.key=e,this.value=t,this.color=r??Ue.RED,this.left=s??Ue.EMPTY,this.right=i??Ue.EMPTY,this.size=this.left.size+1+this.right.size}copy(e,t,r,s,i){return new Ue(e??this.key,t??this.value,r??this.color,s??this.left,i??this.right)}isEmpty(){return!1}inorderTraversal(e){return this.left.inorderTraversal(e)||e(this.key,this.value)||this.right.inorderTraversal(e)}reverseTraversal(e){return this.right.reverseTraversal(e)||e(this.key,this.value)||this.left.reverseTraversal(e)}min(){return this.left.isEmpty()?this:this.left.min()}minKey(){return this.min().key}maxKey(){return this.right.isEmpty()?this.key:this.right.maxKey()}insert(e,t,r){let s=this;const i=r(e,s.key);return s=i<0?s.copy(null,null,null,s.left.insert(e,t,r),null):i===0?s.copy(null,t,null,null,null):s.copy(null,null,null,null,s.right.insert(e,t,r)),s.fixUp()}removeMin(){if(this.left.isEmpty())return Ue.EMPTY;let e=this;return e.left.isRed()||e.left.left.isRed()||(e=e.moveRedLeft()),e=e.copy(null,null,null,e.left.removeMin(),null),e.fixUp()}remove(e,t){let r,s=this;if(t(e,s.key)<0)s.left.isEmpty()||s.left.isRed()||s.left.left.isRed()||(s=s.moveRedLeft()),s=s.copy(null,null,null,s.left.remove(e,t),null);else{if(s.left.isRed()&&(s=s.rotateRight()),s.right.isEmpty()||s.right.isRed()||s.right.left.isRed()||(s=s.moveRedRight()),t(e,s.key)===0){if(s.right.isEmpty())return Ue.EMPTY;r=s.right.min(),s=s.copy(r.key,r.value,null,null,s.right.removeMin())}s=s.copy(null,null,null,null,s.right.remove(e,t))}return s.fixUp()}isRed(){return this.color}fixUp(){let e=this;return e.right.isRed()&&!e.left.isRed()&&(e=e.rotateLeft()),e.left.isRed()&&e.left.left.isRed()&&(e=e.rotateRight()),e.left.isRed()&&e.right.isRed()&&(e=e.colorFlip()),e}moveRedLeft(){let e=this.colorFlip();return e.right.left.isRed()&&(e=e.copy(null,null,null,null,e.right.rotateRight()),e=e.rotateLeft(),e=e.colorFlip()),e}moveRedRight(){let e=this.colorFlip();return e.left.left.isRed()&&(e=e.rotateRight(),e=e.colorFlip()),e}rotateLeft(){const e=this.copy(null,null,Ue.RED,null,this.right.left);return this.right.copy(null,null,this.color,e,null)}rotateRight(){const e=this.copy(null,null,Ue.RED,this.left.right,null);return this.left.copy(null,null,this.color,null,e)}colorFlip(){const e=this.left.copy(null,null,!this.left.color,null,null),t=this.right.copy(null,null,!this.right.color,null,null);return this.copy(null,null,!this.color,e,t)}checkMaxDepth(){const e=this.check();return Math.pow(2,e)<=this.size+1}check(){if(this.isRed()&&this.left.isRed())throw Z(43730,{key:this.key,value:this.value});if(this.right.isRed())throw Z(14113,{key:this.key,value:this.value});const e=this.left.check();if(e!==this.right.check())throw Z(27949);return e+(this.isRed()?0:1)}}Ue.EMPTY=null,Ue.RED=!0,Ue.BLACK=!1;Ue.EMPTY=new class{constructor(){this.size=0}get key(){throw Z(57766)}get value(){throw Z(16141)}get color(){throw Z(16727)}get left(){throw Z(29726)}get right(){throw Z(36894)}copy(e,t,r,s,i){return this}insert(e,t,r){return new Ue(e,t)}remove(e,t){return this}isEmpty(){return!0}inorderTraversal(e){return!1}reverseTraversal(e){return!1}minKey(){return null}maxKey(){return null}isRed(){return!1}checkMaxDepth(){return!0}check(){return 0}};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Me{constructor(e){this.comparator=e,this.data=new be(this.comparator)}has(e){return this.data.get(e)!==null}first(){return this.data.minKey()}last(){return this.data.maxKey()}get size(){return this.data.size}indexOf(e){return this.data.indexOf(e)}forEach(e){this.data.inorderTraversal((t,r)=>(e(t),!1))}forEachInRange(e,t){const r=this.data.getIteratorFrom(e[0]);for(;r.hasNext();){const s=r.getNext();if(this.comparator(s.key,e[1])>=0)return;t(s.key)}}forEachWhile(e,t){let r;for(r=t!==void 0?this.data.getIteratorFrom(t):this.data.getIterator();r.hasNext();)if(!e(r.getNext().key))return}firstAfterOrEqual(e){const t=this.data.getIteratorFrom(e);return t.hasNext()?t.getNext().key:null}getIterator(){return new Uu(this.data.getIterator())}getIteratorFrom(e){return new Uu(this.data.getIteratorFrom(e))}add(e){return this.copy(this.data.remove(e).insert(e,!0))}delete(e){return this.has(e)?this.copy(this.data.remove(e)):this}isEmpty(){return this.data.isEmpty()}unionWith(e){let t=this;return t.size<e.size&&(t=e,e=this),e.forEach(r=>{t=t.add(r)}),t}isEqual(e){if(!(e instanceof Me)||this.size!==e.size)return!1;const t=this.data.getIterator(),r=e.data.getIterator();for(;t.hasNext();){const s=t.getNext().key,i=r.getNext().key;if(this.comparator(s,i)!==0)return!1}return!0}toArray(){const e=[];return this.forEach(t=>{e.push(t)}),e}toString(){const e=[];return this.forEach(t=>e.push(t)),"SortedSet("+e.toString()+")"}copy(e){const t=new Me(this.comparator);return t.data=e,t}}class Uu{constructor(e){this.iter=e}getNext(){return this.iter.getNext().key}hasNext(){return this.iter.hasNext()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ht{constructor(e){this.fields=e,e.sort(Be.comparator)}static empty(){return new ht([])}unionWith(e){let t=new Me(Be.comparator);for(const r of this.fields)t=t.add(r);for(const r of e)t=t.add(r);return new ht(t.toArray())}covers(e){for(const t of this.fields)if(t.isPrefixOf(e))return!0;return!1}isEqual(e){return mr(this.fields,e.fields,(t,r)=>t.isEqual(r))}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class gf extends Error{constructor(){super(...arguments),this.name="Base64DecodeError"}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class je{constructor(e){this.binaryString=e}static fromBase64String(e){const t=function(s){try{return atob(s)}catch(i){throw typeof DOMException<"u"&&i instanceof DOMException?new gf("Invalid base64 string: "+i):i}}(e);return new je(t)}static fromUint8Array(e){const t=function(s){let i="";for(let a=0;a<s.length;++a)i+=String.fromCharCode(s[a]);return i}(e);return new je(t)}[Symbol.iterator](){let e=0;return{next:()=>e<this.binaryString.length?{value:this.binaryString.charCodeAt(e++),done:!1}:{value:void 0,done:!0}}}toBase64(){return function(t){return btoa(t)}(this.binaryString)}toUint8Array(){return function(t){const r=new Uint8Array(t.length);for(let s=0;s<t.length;s++)r[s]=t.charCodeAt(s);return r}(this.binaryString)}approximateByteSize(){return 2*this.binaryString.length}compareTo(e){return ae(this.binaryString,e.binaryString)}isEqual(e){return this.binaryString===e.binaryString}}je.EMPTY_BYTE_STRING=new je("");const Gv=new RegExp(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.(\d+))?Z$/);function fn(n){if(me(!!n,39018),typeof n=="string"){let e=0;const t=Gv.exec(n);if(me(!!t,46558,{timestamp:n}),t[1]){let s=t[1];s=(s+"000000000").substr(0,9),e=Number(s)}const r=new Date(n);return{seconds:Math.floor(r.getTime()/1e3),nanos:e}}return{seconds:Ae(n.seconds),nanos:Ae(n.nanos)}}function Ae(n){return typeof n=="number"?n:typeof n=="string"?Number(n):0}function pn(n){return typeof n=="string"?je.fromBase64String(n):je.fromUint8Array(n)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const yf="server_timestamp",_f="__type__",wf="__previous_value__",vf="__local_write_time__";function dc(n){return(n?.mapValue?.fields||{})[_f]?.stringValue===yf}function ho(n){const e=n.mapValue.fields[wf];return dc(e)?ho(e):e}function _s(n){const e=fn(n.mapValue.fields[vf].timestampValue);return new ve(e.seconds,e.nanos)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Kv{constructor(e,t,r,s,i,a,c,l,h,f,m){this.databaseId=e,this.appId=t,this.persistenceKey=r,this.host=s,this.ssl=i,this.forceLongPolling=a,this.autoDetectLongPolling=c,this.longPollingOptions=l,this.useFetchStreams=h,this.isUsingEmulator=f,this.apiKey=m}}const xi="(default)";class ws{constructor(e,t){this.projectId=e,this.database=t||xi}static empty(){return new ws("","")}get isDefaultDatabase(){return this.database===xi}isEqual(e){return e instanceof ws&&e.projectId===this.projectId&&e.database===this.database}}function Jv(n,e){if(!Object.prototype.hasOwnProperty.apply(n.options,["projectId"]))throw new K(D.INVALID_ARGUMENT,'"projectId" not provided in firebase.initializeApp.');return new ws(n.options.projectId,e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const bf="__type__",Yv="__max__",ni={mapValue:{}},Ef="__vector__",Vi="value";function mn(n){return"nullValue"in n?0:"booleanValue"in n?1:"integerValue"in n||"doubleValue"in n?2:"timestampValue"in n?3:"stringValue"in n?5:"bytesValue"in n?6:"referenceValue"in n?7:"geoPointValue"in n?8:"arrayValue"in n?9:"mapValue"in n?dc(n)?4:Xv(n)?9007199254740991:Qv(n)?10:11:Z(28295,{value:n})}function Tt(n,e){if(n===e)return!0;const t=mn(n);if(t!==mn(e))return!1;switch(t){case 0:case 9007199254740991:return!0;case 1:return n.booleanValue===e.booleanValue;case 4:return _s(n).isEqual(_s(e));case 3:return function(s,i){if(typeof s.timestampValue=="string"&&typeof i.timestampValue=="string"&&s.timestampValue.length===i.timestampValue.length)return s.timestampValue===i.timestampValue;const a=fn(s.timestampValue),c=fn(i.timestampValue);return a.seconds===c.seconds&&a.nanos===c.nanos}(n,e);case 5:return n.stringValue===e.stringValue;case 6:return function(s,i){return pn(s.bytesValue).isEqual(pn(i.bytesValue))}(n,e);case 7:return n.referenceValue===e.referenceValue;case 8:return function(s,i){return Ae(s.geoPointValue.latitude)===Ae(i.geoPointValue.latitude)&&Ae(s.geoPointValue.longitude)===Ae(i.geoPointValue.longitude)}(n,e);case 2:return function(s,i){if("integerValue"in s&&"integerValue"in i)return Ae(s.integerValue)===Ae(i.integerValue);if("doubleValue"in s&&"doubleValue"in i){const a=Ae(s.doubleValue),c=Ae(i.doubleValue);return a===c?Mi(a)===Mi(c):isNaN(a)&&isNaN(c)}return!1}(n,e);case 9:return mr(n.arrayValue.values||[],e.arrayValue.values||[],Tt);case 10:case 11:return function(s,i){const a=s.mapValue.fields||{},c=i.mapValue.fields||{};if(Fu(a)!==Fu(c))return!1;for(const l in a)if(a.hasOwnProperty(l)&&(c[l]===void 0||!Tt(a[l],c[l])))return!1;return!0}(n,e);default:return Z(52216,{left:n})}}function vs(n,e){return(n.values||[]).find(t=>Tt(t,e))!==void 0}function gr(n,e){if(n===e)return 0;const t=mn(n),r=mn(e);if(t!==r)return ae(t,r);switch(t){case 0:case 9007199254740991:return 0;case 1:return ae(n.booleanValue,e.booleanValue);case 2:return function(i,a){const c=Ae(i.integerValue||i.doubleValue),l=Ae(a.integerValue||a.doubleValue);return c<l?-1:c>l?1:c===l?0:isNaN(c)?isNaN(l)?0:-1:1}(n,e);case 3:return Bu(n.timestampValue,e.timestampValue);case 4:return Bu(_s(n),_s(e));case 5:return Ea(n.stringValue,e.stringValue);case 6:return function(i,a){const c=pn(i),l=pn(a);return c.compareTo(l)}(n.bytesValue,e.bytesValue);case 7:return function(i,a){const c=i.split("/"),l=a.split("/");for(let h=0;h<c.length&&h<l.length;h++){const f=ae(c[h],l[h]);if(f!==0)return f}return ae(c.length,l.length)}(n.referenceValue,e.referenceValue);case 8:return function(i,a){const c=ae(Ae(i.latitude),Ae(a.latitude));return c!==0?c:ae(Ae(i.longitude),Ae(a.longitude))}(n.geoPointValue,e.geoPointValue);case 9:return $u(n.arrayValue,e.arrayValue);case 10:return function(i,a){const c=i.fields||{},l=a.fields||{},h=c[Vi]?.arrayValue,f=l[Vi]?.arrayValue,m=ae(h?.values?.length||0,f?.values?.length||0);return m!==0?m:$u(h,f)}(n.mapValue,e.mapValue);case 11:return function(i,a){if(i===ni.mapValue&&a===ni.mapValue)return 0;if(i===ni.mapValue)return 1;if(a===ni.mapValue)return-1;const c=i.fields||{},l=Object.keys(c),h=a.fields||{},f=Object.keys(h);l.sort(),f.sort();for(let m=0;m<l.length&&m<f.length;++m){const E=Ea(l[m],f[m]);if(E!==0)return E;const S=gr(c[l[m]],h[f[m]]);if(S!==0)return S}return ae(l.length,f.length)}(n.mapValue,e.mapValue);default:throw Z(23264,{he:t})}}function Bu(n,e){if(typeof n=="string"&&typeof e=="string"&&n.length===e.length)return ae(n,e);const t=fn(n),r=fn(e),s=ae(t.seconds,r.seconds);return s!==0?s:ae(t.nanos,r.nanos)}function $u(n,e){const t=n.values||[],r=e.values||[];for(let s=0;s<t.length&&s<r.length;++s){const i=gr(t[s],r[s]);if(i)return i}return ae(t.length,r.length)}function yr(n){return Ia(n)}function Ia(n){return"nullValue"in n?"null":"booleanValue"in n?""+n.booleanValue:"integerValue"in n?""+n.integerValue:"doubleValue"in n?""+n.doubleValue:"timestampValue"in n?function(t){const r=fn(t);return`time(${r.seconds},${r.nanos})`}(n.timestampValue):"stringValue"in n?n.stringValue:"bytesValue"in n?function(t){return pn(t).toBase64()}(n.bytesValue):"referenceValue"in n?function(t){return Y.fromName(t).toString()}(n.referenceValue):"geoPointValue"in n?function(t){return`geo(${t.latitude},${t.longitude})`}(n.geoPointValue):"arrayValue"in n?function(t){let r="[",s=!0;for(const i of t.values||[])s?s=!1:r+=",",r+=Ia(i);return r+"]"}(n.arrayValue):"mapValue"in n?function(t){const r=Object.keys(t.fields||{}).sort();let s="{",i=!0;for(const a of r)i?i=!1:s+=",",s+=`${a}:${Ia(t.fields[a])}`;return s+"}"}(n.mapValue):Z(61005,{value:n})}function mi(n){switch(mn(n)){case 0:case 1:return 4;case 2:return 8;case 3:case 8:return 16;case 4:const e=ho(n);return e?16+mi(e):16;case 5:return 2*n.stringValue.length;case 6:return pn(n.bytesValue).approximateByteSize();case 7:return n.referenceValue.length;case 9:return function(r){return(r.values||[]).reduce((s,i)=>s+mi(i),0)}(n.arrayValue);case 10:case 11:return function(r){let s=0;return qn(r.fields,(i,a)=>{s+=i.length+mi(a)}),s}(n.mapValue);default:throw Z(13486,{value:n})}}function Ta(n){return!!n&&"integerValue"in n}function fc(n){return!!n&&"arrayValue"in n}function ju(n){return!!n&&"nullValue"in n}function zu(n){return!!n&&"doubleValue"in n&&isNaN(Number(n.doubleValue))}function gi(n){return!!n&&"mapValue"in n}function Qv(n){return(n?.mapValue?.fields||{})[bf]?.stringValue===Ef}function ss(n){if(n.geoPointValue)return{geoPointValue:{...n.geoPointValue}};if(n.timestampValue&&typeof n.timestampValue=="object")return{timestampValue:{...n.timestampValue}};if(n.mapValue){const e={mapValue:{fields:{}}};return qn(n.mapValue.fields,(t,r)=>e.mapValue.fields[t]=ss(r)),e}if(n.arrayValue){const e={arrayValue:{values:[]}};for(let t=0;t<(n.arrayValue.values||[]).length;++t)e.arrayValue.values[t]=ss(n.arrayValue.values[t]);return e}return{...n}}function Xv(n){return(((n.mapValue||{}).fields||{}).__type__||{}).stringValue===Yv}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class it{constructor(e){this.value=e}static empty(){return new it({mapValue:{}})}field(e){if(e.isEmpty())return this.value;{let t=this.value;for(let r=0;r<e.length-1;++r)if(t=(t.mapValue.fields||{})[e.get(r)],!gi(t))return null;return t=(t.mapValue.fields||{})[e.lastSegment()],t||null}}set(e,t){this.getFieldsMap(e.popLast())[e.lastSegment()]=ss(t)}setAll(e){let t=Be.emptyPath(),r={},s=[];e.forEach((a,c)=>{if(!t.isImmediateParentOf(c)){const l=this.getFieldsMap(t);this.applyChanges(l,r,s),r={},s=[],t=c.popLast()}a?r[c.lastSegment()]=ss(a):s.push(c.lastSegment())});const i=this.getFieldsMap(t);this.applyChanges(i,r,s)}delete(e){const t=this.field(e.popLast());gi(t)&&t.mapValue.fields&&delete t.mapValue.fields[e.lastSegment()]}isEqual(e){return Tt(this.value,e.value)}getFieldsMap(e){let t=this.value;t.mapValue.fields||(t.mapValue={fields:{}});for(let r=0;r<e.length;++r){let s=t.mapValue.fields[e.get(r)];gi(s)&&s.mapValue.fields||(s={mapValue:{fields:{}}},t.mapValue.fields[e.get(r)]=s),t=s}return t.mapValue.fields}applyChanges(e,t,r){qn(t,(s,i)=>e[s]=i);for(const s of r)delete e[s]}clone(){return new it(ss(this.value))}}function If(n){const e=[];return qn(n.fields,(t,r)=>{const s=new Be([t]);if(gi(r)){const i=If(r.mapValue).fields;if(i.length===0)e.push(s);else for(const a of i)e.push(s.child(a))}else e.push(s)}),new ht(e)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ge{constructor(e,t,r,s,i,a,c){this.key=e,this.documentType=t,this.version=r,this.readTime=s,this.createTime=i,this.data=a,this.documentState=c}static newInvalidDocument(e){return new Ge(e,0,ne.min(),ne.min(),ne.min(),it.empty(),0)}static newFoundDocument(e,t,r,s){return new Ge(e,1,t,ne.min(),r,s,0)}static newNoDocument(e,t){return new Ge(e,2,t,ne.min(),ne.min(),it.empty(),0)}static newUnknownDocument(e,t){return new Ge(e,3,t,ne.min(),ne.min(),it.empty(),2)}convertToFoundDocument(e,t){return!this.createTime.isEqual(ne.min())||this.documentType!==2&&this.documentType!==0||(this.createTime=e),this.version=e,this.documentType=1,this.data=t,this.documentState=0,this}convertToNoDocument(e){return this.version=e,this.documentType=2,this.data=it.empty(),this.documentState=0,this}convertToUnknownDocument(e){return this.version=e,this.documentType=3,this.data=it.empty(),this.documentState=2,this}setHasCommittedMutations(){return this.documentState=2,this}setHasLocalMutations(){return this.documentState=1,this.version=ne.min(),this}setReadTime(e){return this.readTime=e,this}get hasLocalMutations(){return this.documentState===1}get hasCommittedMutations(){return this.documentState===2}get hasPendingWrites(){return this.hasLocalMutations||this.hasCommittedMutations}isValidDocument(){return this.documentType!==0}isFoundDocument(){return this.documentType===1}isNoDocument(){return this.documentType===2}isUnknownDocument(){return this.documentType===3}isEqual(e){return e instanceof Ge&&this.key.isEqual(e.key)&&this.version.isEqual(e.version)&&this.documentType===e.documentType&&this.documentState===e.documentState&&this.data.isEqual(e.data)}mutableCopy(){return new Ge(this.key,this.documentType,this.version,this.readTime,this.createTime,this.data.clone(),this.documentState)}toString(){return`Document(${this.key}, ${this.version}, ${JSON.stringify(this.data.value)}, {createTime: ${this.createTime}}), {documentType: ${this.documentType}}), {documentState: ${this.documentState}})`}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Li{constructor(e,t){this.position=e,this.inclusive=t}}function qu(n,e,t){let r=0;for(let s=0;s<n.position.length;s++){const i=e[s],a=n.position[s];if(i.field.isKeyField()?r=Y.comparator(Y.fromName(a.referenceValue),t.key):r=gr(a,t.data.field(i.field)),i.dir==="desc"&&(r*=-1),r!==0)break}return r}function Hu(n,e){if(n===null)return e===null;if(e===null||n.inclusive!==e.inclusive||n.position.length!==e.position.length)return!1;for(let t=0;t<n.position.length;t++)if(!Tt(n.position[t],e.position[t]))return!1;return!0}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Fi{constructor(e,t="asc"){this.field=e,this.dir=t}}function Zv(n,e){return n.dir===e.dir&&n.field.isEqual(e.field)}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Tf{}class Oe extends Tf{constructor(e,t,r){super(),this.field=e,this.op=t,this.value=r}static create(e,t,r){return e.isKeyField()?t==="in"||t==="not-in"?this.createKeyFieldInFilter(e,t,r):new tb(e,t,r):t==="array-contains"?new sb(e,r):t==="in"?new ib(e,r):t==="not-in"?new ob(e,r):t==="array-contains-any"?new ab(e,r):new Oe(e,t,r)}static createKeyFieldInFilter(e,t,r){return t==="in"?new nb(e,r):new rb(e,r)}matches(e){const t=e.data.field(this.field);return this.op==="!="?t!==null&&t.nullValue===void 0&&this.matchesComparison(gr(t,this.value)):t!==null&&mn(this.value)===mn(t)&&this.matchesComparison(gr(t,this.value))}matchesComparison(e){switch(this.op){case"<":return e<0;case"<=":return e<=0;case"==":return e===0;case"!=":return e!==0;case">":return e>0;case">=":return e>=0;default:return Z(47266,{operator:this.op})}}isInequality(){return["<","<=",">",">=","!=","not-in"].indexOf(this.op)>=0}getFlattenedFilters(){return[this]}getFilters(){return[this]}}class St extends Tf{constructor(e,t){super(),this.filters=e,this.op=t,this.Pe=null}static create(e,t){return new St(e,t)}matches(e){return Sf(this)?this.filters.find(t=>!t.matches(e))===void 0:this.filters.find(t=>t.matches(e))!==void 0}getFlattenedFilters(){return this.Pe!==null||(this.Pe=this.filters.reduce((e,t)=>e.concat(t.getFlattenedFilters()),[])),this.Pe}getFilters(){return Object.assign([],this.filters)}}function Sf(n){return n.op==="and"}function Af(n){return eb(n)&&Sf(n)}function eb(n){for(const e of n.filters)if(e instanceof St)return!1;return!0}function Sa(n){if(n instanceof Oe)return n.field.canonicalString()+n.op.toString()+yr(n.value);if(Af(n))return n.filters.map(e=>Sa(e)).join(",");{const e=n.filters.map(t=>Sa(t)).join(",");return`${n.op}(${e})`}}function kf(n,e){return n instanceof Oe?function(r,s){return s instanceof Oe&&r.op===s.op&&r.field.isEqual(s.field)&&Tt(r.value,s.value)}(n,e):n instanceof St?function(r,s){return s instanceof St&&r.op===s.op&&r.filters.length===s.filters.length?r.filters.reduce((i,a,c)=>i&&kf(a,s.filters[c]),!0):!1}(n,e):void Z(19439)}function Rf(n){return n instanceof Oe?function(t){return`${t.field.canonicalString()} ${t.op} ${yr(t.value)}`}(n):n instanceof St?function(t){return t.op.toString()+" {"+t.getFilters().map(Rf).join(" ,")+"}"}(n):"Filter"}class tb extends Oe{constructor(e,t,r){super(e,t,r),this.key=Y.fromName(r.referenceValue)}matches(e){const t=Y.comparator(e.key,this.key);return this.matchesComparison(t)}}class nb extends Oe{constructor(e,t){super(e,"in",t),this.keys=Cf("in",t)}matches(e){return this.keys.some(t=>t.isEqual(e.key))}}class rb extends Oe{constructor(e,t){super(e,"not-in",t),this.keys=Cf("not-in",t)}matches(e){return!this.keys.some(t=>t.isEqual(e.key))}}function Cf(n,e){return(e.arrayValue?.values||[]).map(t=>Y.fromName(t.referenceValue))}class sb extends Oe{constructor(e,t){super(e,"array-contains",t)}matches(e){const t=e.data.field(this.field);return fc(t)&&vs(t.arrayValue,this.value)}}class ib extends Oe{constructor(e,t){super(e,"in",t)}matches(e){const t=e.data.field(this.field);return t!==null&&vs(this.value.arrayValue,t)}}class ob extends Oe{constructor(e,t){super(e,"not-in",t)}matches(e){if(vs(this.value.arrayValue,{nullValue:"NULL_VALUE"}))return!1;const t=e.data.field(this.field);return t!==null&&t.nullValue===void 0&&!vs(this.value.arrayValue,t)}}class ab extends Oe{constructor(e,t){super(e,"array-contains-any",t)}matches(e){const t=e.data.field(this.field);return!(!fc(t)||!t.arrayValue.values)&&t.arrayValue.values.some(r=>vs(this.value.arrayValue,r))}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class cb{constructor(e,t=null,r=[],s=[],i=null,a=null,c=null){this.path=e,this.collectionGroup=t,this.orderBy=r,this.filters=s,this.limit=i,this.startAt=a,this.endAt=c,this.Te=null}}function Wu(n,e=null,t=[],r=[],s=null,i=null,a=null){return new cb(n,e,t,r,s,i,a)}function pc(n){const e=re(n);if(e.Te===null){let t=e.path.canonicalString();e.collectionGroup!==null&&(t+="|cg:"+e.collectionGroup),t+="|f:",t+=e.filters.map(r=>Sa(r)).join(","),t+="|ob:",t+=e.orderBy.map(r=>function(i){return i.field.canonicalString()+i.dir}(r)).join(","),uo(e.limit)||(t+="|l:",t+=e.limit),e.startAt&&(t+="|lb:",t+=e.startAt.inclusive?"b:":"a:",t+=e.startAt.position.map(r=>yr(r)).join(",")),e.endAt&&(t+="|ub:",t+=e.endAt.inclusive?"a:":"b:",t+=e.endAt.position.map(r=>yr(r)).join(",")),e.Te=t}return e.Te}function mc(n,e){if(n.limit!==e.limit||n.orderBy.length!==e.orderBy.length)return!1;for(let t=0;t<n.orderBy.length;t++)if(!Zv(n.orderBy[t],e.orderBy[t]))return!1;if(n.filters.length!==e.filters.length)return!1;for(let t=0;t<n.filters.length;t++)if(!kf(n.filters[t],e.filters[t]))return!1;return n.collectionGroup===e.collectionGroup&&!!n.path.isEqual(e.path)&&!!Hu(n.startAt,e.startAt)&&Hu(n.endAt,e.endAt)}function Aa(n){return Y.isDocumentKey(n.path)&&n.collectionGroup===null&&n.filters.length===0}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class fo{constructor(e,t=null,r=[],s=[],i=null,a="F",c=null,l=null){this.path=e,this.collectionGroup=t,this.explicitOrderBy=r,this.filters=s,this.limit=i,this.limitType=a,this.startAt=c,this.endAt=l,this.Ie=null,this.Ee=null,this.Re=null,this.startAt,this.endAt}}function lb(n,e,t,r,s,i,a,c){return new fo(n,e,t,r,s,i,a,c)}function gc(n){return new fo(n)}function Gu(n){return n.filters.length===0&&n.limit===null&&n.startAt==null&&n.endAt==null&&(n.explicitOrderBy.length===0||n.explicitOrderBy.length===1&&n.explicitOrderBy[0].field.isKeyField())}function ub(n){return Y.isDocumentKey(n.path)&&n.collectionGroup===null&&n.filters.length===0}function hb(n){return n.collectionGroup!==null}function is(n){const e=re(n);if(e.Ie===null){e.Ie=[];const t=new Set;for(const i of e.explicitOrderBy)e.Ie.push(i),t.add(i.field.canonicalString());const r=e.explicitOrderBy.length>0?e.explicitOrderBy[e.explicitOrderBy.length-1].dir:"asc";(function(a){let c=new Me(Be.comparator);return a.filters.forEach(l=>{l.getFlattenedFilters().forEach(h=>{h.isInequality()&&(c=c.add(h.field))})}),c})(e).forEach(i=>{t.has(i.canonicalString())||i.isKeyField()||e.Ie.push(new Fi(i,r))}),t.has(Be.keyField().canonicalString())||e.Ie.push(new Fi(Be.keyField(),r))}return e.Ie}function bt(n){const e=re(n);return e.Ee||(e.Ee=db(e,is(n))),e.Ee}function db(n,e){if(n.limitType==="F")return Wu(n.path,n.collectionGroup,e,n.filters,n.limit,n.startAt,n.endAt);{e=e.map(s=>{const i=s.dir==="desc"?"asc":"desc";return new Fi(s.field,i)});const t=n.endAt?new Li(n.endAt.position,n.endAt.inclusive):null,r=n.startAt?new Li(n.startAt.position,n.startAt.inclusive):null;return Wu(n.path,n.collectionGroup,e,n.filters,n.limit,t,r)}}function ka(n,e,t){return new fo(n.path,n.collectionGroup,n.explicitOrderBy.slice(),n.filters.slice(),e,t,n.startAt,n.endAt)}function po(n,e){return mc(bt(n),bt(e))&&n.limitType===e.limitType}function Pf(n){return`${pc(bt(n))}|lt:${n.limitType}`}function er(n){return`Query(target=${function(t){let r=t.path.canonicalString();return t.collectionGroup!==null&&(r+=" collectionGroup="+t.collectionGroup),t.filters.length>0&&(r+=`, filters: [${t.filters.map(s=>Rf(s)).join(", ")}]`),uo(t.limit)||(r+=", limit: "+t.limit),t.orderBy.length>0&&(r+=`, orderBy: [${t.orderBy.map(s=>function(a){return`${a.field.canonicalString()} (${a.dir})`}(s)).join(", ")}]`),t.startAt&&(r+=", startAt: ",r+=t.startAt.inclusive?"b:":"a:",r+=t.startAt.position.map(s=>yr(s)).join(",")),t.endAt&&(r+=", endAt: ",r+=t.endAt.inclusive?"a:":"b:",r+=t.endAt.position.map(s=>yr(s)).join(",")),`Target(${r})`}(bt(n))}; limitType=${n.limitType})`}function mo(n,e){return e.isFoundDocument()&&function(r,s){const i=s.key.path;return r.collectionGroup!==null?s.key.hasCollectionId(r.collectionGroup)&&r.path.isPrefixOf(i):Y.isDocumentKey(r.path)?r.path.isEqual(i):r.path.isImmediateParentOf(i)}(n,e)&&function(r,s){for(const i of is(r))if(!i.field.isKeyField()&&s.data.field(i.field)===null)return!1;return!0}(n,e)&&function(r,s){for(const i of r.filters)if(!i.matches(s))return!1;return!0}(n,e)&&function(r,s){return!(r.startAt&&!function(a,c,l){const h=qu(a,c,l);return a.inclusive?h<=0:h<0}(r.startAt,is(r),s)||r.endAt&&!function(a,c,l){const h=qu(a,c,l);return a.inclusive?h>=0:h>0}(r.endAt,is(r),s))}(n,e)}function fb(n){return n.collectionGroup||(n.path.length%2==1?n.path.lastSegment():n.path.get(n.path.length-2))}function Nf(n){return(e,t)=>{let r=!1;for(const s of is(n)){const i=pb(s,e,t);if(i!==0)return i;r=r||s.field.isKeyField()}return 0}}function pb(n,e,t){const r=n.field.isKeyField()?Y.comparator(e.key,t.key):function(i,a,c){const l=a.data.field(i),h=c.data.field(i);return l!==null&&h!==null?gr(l,h):Z(42886)}(n.field,e,t);switch(n.dir){case"asc":return r;case"desc":return-1*r;default:return Z(19790,{direction:n.dir})}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Hn{constructor(e,t){this.mapKeyFn=e,this.equalsFn=t,this.inner={},this.innerSize=0}get(e){const t=this.mapKeyFn(e),r=this.inner[t];if(r!==void 0){for(const[s,i]of r)if(this.equalsFn(s,e))return i}}has(e){return this.get(e)!==void 0}set(e,t){const r=this.mapKeyFn(e),s=this.inner[r];if(s===void 0)return this.inner[r]=[[e,t]],void this.innerSize++;for(let i=0;i<s.length;i++)if(this.equalsFn(s[i][0],e))return void(s[i]=[e,t]);s.push([e,t]),this.innerSize++}delete(e){const t=this.mapKeyFn(e),r=this.inner[t];if(r===void 0)return!1;for(let s=0;s<r.length;s++)if(this.equalsFn(r[s][0],e))return r.length===1?delete this.inner[t]:r.splice(s,1),this.innerSize--,!0;return!1}forEach(e){qn(this.inner,(t,r)=>{for(const[s,i]of r)e(s,i)})}isEmpty(){return mf(this.inner)}size(){return this.innerSize}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const mb=new be(Y.comparator);function Bt(){return mb}const Df=new be(Y.comparator);function Qr(...n){let e=Df;for(const t of n)e=e.insert(t.key,t);return e}function Of(n){let e=Df;return n.forEach((t,r)=>e=e.insert(t,r.overlayedDocument)),e}function Mn(){return os()}function Mf(){return os()}function os(){return new Hn(n=>n.toString(),(n,e)=>n.isEqual(e))}const gb=new be(Y.comparator),yb=new Me(Y.comparator);function ce(...n){let e=yb;for(const t of n)e=e.add(t);return e}const _b=new Me(ae);function wb(){return _b}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function yc(n,e){if(n.useProto3Json){if(isNaN(e))return{doubleValue:"NaN"};if(e===1/0)return{doubleValue:"Infinity"};if(e===-1/0)return{doubleValue:"-Infinity"}}return{doubleValue:Mi(e)?"-0":e}}function xf(n){return{integerValue:""+n}}function vb(n,e){return qv(e)?xf(e):yc(n,e)}/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class go{constructor(){this._=void 0}}function bb(n,e,t){return n instanceof Ui?function(s,i){const a={fields:{[_f]:{stringValue:yf},[vf]:{timestampValue:{seconds:s.seconds,nanos:s.nanoseconds}}}};return i&&dc(i)&&(i=ho(i)),i&&(a.fields[wf]=i),{mapValue:a}}(t,e):n instanceof bs?Lf(n,e):n instanceof Es?Ff(n,e):function(s,i){const a=Vf(s,i),c=Ku(a)+Ku(s.Ae);return Ta(a)&&Ta(s.Ae)?xf(c):yc(s.serializer,c)}(n,e)}function Eb(n,e,t){return n instanceof bs?Lf(n,e):n instanceof Es?Ff(n,e):t}function Vf(n,e){return n instanceof Bi?function(r){return Ta(r)||function(i){return!!i&&"doubleValue"in i}(r)}(e)?e:{integerValue:0}:null}class Ui extends go{}class bs extends go{constructor(e){super(),this.elements=e}}function Lf(n,e){const t=Uf(e);for(const r of n.elements)t.some(s=>Tt(s,r))||t.push(r);return{arrayValue:{values:t}}}class Es extends go{constructor(e){super(),this.elements=e}}function Ff(n,e){let t=Uf(e);for(const r of n.elements)t=t.filter(s=>!Tt(s,r));return{arrayValue:{values:t}}}class Bi extends go{constructor(e,t){super(),this.serializer=e,this.Ae=t}}function Ku(n){return Ae(n.integerValue||n.doubleValue)}function Uf(n){return fc(n)&&n.arrayValue.values?n.arrayValue.values.slice():[]}function Ib(n,e){return n.field.isEqual(e.field)&&function(r,s){return r instanceof bs&&s instanceof bs||r instanceof Es&&s instanceof Es?mr(r.elements,s.elements,Tt):r instanceof Bi&&s instanceof Bi?Tt(r.Ae,s.Ae):r instanceof Ui&&s instanceof Ui}(n.transform,e.transform)}class Tb{constructor(e,t){this.version=e,this.transformResults=t}}class xt{constructor(e,t){this.updateTime=e,this.exists=t}static none(){return new xt}static exists(e){return new xt(void 0,e)}static updateTime(e){return new xt(e)}get isNone(){return this.updateTime===void 0&&this.exists===void 0}isEqual(e){return this.exists===e.exists&&(this.updateTime?!!e.updateTime&&this.updateTime.isEqual(e.updateTime):!e.updateTime)}}function yi(n,e){return n.updateTime!==void 0?e.isFoundDocument()&&e.version.isEqual(n.updateTime):n.exists===void 0||n.exists===e.isFoundDocument()}class yo{}function Bf(n,e){if(!n.hasLocalMutations||e&&e.fields.length===0)return null;if(e===null)return n.isNoDocument()?new jf(n.key,xt.none()):new Vs(n.key,n.data,xt.none());{const t=n.data,r=it.empty();let s=new Me(Be.comparator);for(let i of e.fields)if(!s.has(i)){let a=t.field(i);a===null&&i.length>1&&(i=i.popLast(),a=t.field(i)),a===null?r.delete(i):r.set(i,a),s=s.add(i)}return new Wn(n.key,r,new ht(s.toArray()),xt.none())}}function Sb(n,e,t){n instanceof Vs?function(s,i,a){const c=s.value.clone(),l=Yu(s.fieldTransforms,i,a.transformResults);c.setAll(l),i.convertToFoundDocument(a.version,c).setHasCommittedMutations()}(n,e,t):n instanceof Wn?function(s,i,a){if(!yi(s.precondition,i))return void i.convertToUnknownDocument(a.version);const c=Yu(s.fieldTransforms,i,a.transformResults),l=i.data;l.setAll($f(s)),l.setAll(c),i.convertToFoundDocument(a.version,l).setHasCommittedMutations()}(n,e,t):function(s,i,a){i.convertToNoDocument(a.version).setHasCommittedMutations()}(0,e,t)}function as(n,e,t,r){return n instanceof Vs?function(i,a,c,l){if(!yi(i.precondition,a))return c;const h=i.value.clone(),f=Qu(i.fieldTransforms,l,a);return h.setAll(f),a.convertToFoundDocument(a.version,h).setHasLocalMutations(),null}(n,e,t,r):n instanceof Wn?function(i,a,c,l){if(!yi(i.precondition,a))return c;const h=Qu(i.fieldTransforms,l,a),f=a.data;return f.setAll($f(i)),f.setAll(h),a.convertToFoundDocument(a.version,f).setHasLocalMutations(),c===null?null:c.unionWith(i.fieldMask.fields).unionWith(i.fieldTransforms.map(m=>m.field))}(n,e,t,r):function(i,a,c){return yi(i.precondition,a)?(a.convertToNoDocument(a.version).setHasLocalMutations(),null):c}(n,e,t)}function Ab(n,e){let t=null;for(const r of n.fieldTransforms){const s=e.data.field(r.field),i=Vf(r.transform,s||null);i!=null&&(t===null&&(t=it.empty()),t.set(r.field,i))}return t||null}function Ju(n,e){return n.type===e.type&&!!n.key.isEqual(e.key)&&!!n.precondition.isEqual(e.precondition)&&!!function(r,s){return r===void 0&&s===void 0||!(!r||!s)&&mr(r,s,(i,a)=>Ib(i,a))}(n.fieldTransforms,e.fieldTransforms)&&(n.type===0?n.value.isEqual(e.value):n.type!==1||n.data.isEqual(e.data)&&n.fieldMask.isEqual(e.fieldMask))}class Vs extends yo{constructor(e,t,r,s=[]){super(),this.key=e,this.value=t,this.precondition=r,this.fieldTransforms=s,this.type=0}getFieldMask(){return null}}class Wn extends yo{constructor(e,t,r,s,i=[]){super(),this.key=e,this.data=t,this.fieldMask=r,this.precondition=s,this.fieldTransforms=i,this.type=1}getFieldMask(){return this.fieldMask}}function $f(n){const e=new Map;return n.fieldMask.fields.forEach(t=>{if(!t.isEmpty()){const r=n.data.field(t);e.set(t,r)}}),e}function Yu(n,e,t){const r=new Map;me(n.length===t.length,32656,{Ve:t.length,de:n.length});for(let s=0;s<t.length;s++){const i=n[s],a=i.transform,c=e.data.field(i.field);r.set(i.field,Eb(a,c,t[s]))}return r}function Qu(n,e,t){const r=new Map;for(const s of n){const i=s.transform,a=t.data.field(s.field);r.set(s.field,bb(i,a,e))}return r}class jf extends yo{constructor(e,t){super(),this.key=e,this.precondition=t,this.type=2,this.fieldTransforms=[]}getFieldMask(){return null}}class kb extends yo{constructor(e,t){super(),this.key=e,this.precondition=t,this.type=3,this.fieldTransforms=[]}getFieldMask(){return null}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Rb{constructor(e,t,r,s){this.batchId=e,this.localWriteTime=t,this.baseMutations=r,this.mutations=s}applyToRemoteDocument(e,t){const r=t.mutationResults;for(let s=0;s<this.mutations.length;s++){const i=this.mutations[s];i.key.isEqual(e.key)&&Sb(i,e,r[s])}}applyToLocalView(e,t){for(const r of this.baseMutations)r.key.isEqual(e.key)&&(t=as(r,e,t,this.localWriteTime));for(const r of this.mutations)r.key.isEqual(e.key)&&(t=as(r,e,t,this.localWriteTime));return t}applyToLocalDocumentSet(e,t){const r=Mf();return this.mutations.forEach(s=>{const i=e.get(s.key),a=i.overlayedDocument;let c=this.applyToLocalView(a,i.mutatedFields);c=t.has(s.key)?null:c;const l=Bf(a,c);l!==null&&r.set(s.key,l),a.isValidDocument()||a.convertToNoDocument(ne.min())}),r}keys(){return this.mutations.reduce((e,t)=>e.add(t.key),ce())}isEqual(e){return this.batchId===e.batchId&&mr(this.mutations,e.mutations,(t,r)=>Ju(t,r))&&mr(this.baseMutations,e.baseMutations,(t,r)=>Ju(t,r))}}class _c{constructor(e,t,r,s){this.batch=e,this.commitVersion=t,this.mutationResults=r,this.docVersions=s}static from(e,t,r){me(e.mutations.length===r.length,58842,{me:e.mutations.length,fe:r.length});let s=function(){return gb}();const i=e.mutations;for(let a=0;a<i.length;a++)s=s.insert(i[a].key,r[a].version);return new _c(e,t,r,s)}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Cb{constructor(e,t){this.largestBatchId=e,this.mutation=t}getKey(){return this.mutation.key}isEqual(e){return e!==null&&this.mutation===e.mutation}toString(){return`Overlay{
      largestBatchId: ${this.largestBatchId},
      mutation: ${this.mutation.toString()}
    }`}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Pb{constructor(e,t){this.count=e,this.unchangedNames=t}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var ke,ue;function Nb(n){switch(n){case D.OK:return Z(64938);case D.CANCELLED:case D.UNKNOWN:case D.DEADLINE_EXCEEDED:case D.RESOURCE_EXHAUSTED:case D.INTERNAL:case D.UNAVAILABLE:case D.UNAUTHENTICATED:return!1;case D.INVALID_ARGUMENT:case D.NOT_FOUND:case D.ALREADY_EXISTS:case D.PERMISSION_DENIED:case D.FAILED_PRECONDITION:case D.ABORTED:case D.OUT_OF_RANGE:case D.UNIMPLEMENTED:case D.DATA_LOSS:return!0;default:return Z(15467,{code:n})}}function zf(n){if(n===void 0)return Ut("GRPC error has no .code"),D.UNKNOWN;switch(n){case ke.OK:return D.OK;case ke.CANCELLED:return D.CANCELLED;case ke.UNKNOWN:return D.UNKNOWN;case ke.DEADLINE_EXCEEDED:return D.DEADLINE_EXCEEDED;case ke.RESOURCE_EXHAUSTED:return D.RESOURCE_EXHAUSTED;case ke.INTERNAL:return D.INTERNAL;case ke.UNAVAILABLE:return D.UNAVAILABLE;case ke.UNAUTHENTICATED:return D.UNAUTHENTICATED;case ke.INVALID_ARGUMENT:return D.INVALID_ARGUMENT;case ke.NOT_FOUND:return D.NOT_FOUND;case ke.ALREADY_EXISTS:return D.ALREADY_EXISTS;case ke.PERMISSION_DENIED:return D.PERMISSION_DENIED;case ke.FAILED_PRECONDITION:return D.FAILED_PRECONDITION;case ke.ABORTED:return D.ABORTED;case ke.OUT_OF_RANGE:return D.OUT_OF_RANGE;case ke.UNIMPLEMENTED:return D.UNIMPLEMENTED;case ke.DATA_LOSS:return D.DATA_LOSS;default:return Z(39323,{code:n})}}(ue=ke||(ke={}))[ue.OK=0]="OK",ue[ue.CANCELLED=1]="CANCELLED",ue[ue.UNKNOWN=2]="UNKNOWN",ue[ue.INVALID_ARGUMENT=3]="INVALID_ARGUMENT",ue[ue.DEADLINE_EXCEEDED=4]="DEADLINE_EXCEEDED",ue[ue.NOT_FOUND=5]="NOT_FOUND",ue[ue.ALREADY_EXISTS=6]="ALREADY_EXISTS",ue[ue.PERMISSION_DENIED=7]="PERMISSION_DENIED",ue[ue.UNAUTHENTICATED=16]="UNAUTHENTICATED",ue[ue.RESOURCE_EXHAUSTED=8]="RESOURCE_EXHAUSTED",ue[ue.FAILED_PRECONDITION=9]="FAILED_PRECONDITION",ue[ue.ABORTED=10]="ABORTED",ue[ue.OUT_OF_RANGE=11]="OUT_OF_RANGE",ue[ue.UNIMPLEMENTED=12]="UNIMPLEMENTED",ue[ue.INTERNAL=13]="INTERNAL",ue[ue.UNAVAILABLE=14]="UNAVAILABLE",ue[ue.DATA_LOSS=15]="DATA_LOSS";/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Db(){return new TextEncoder}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ob=new cn([4294967295,4294967295],0);function Xu(n){const e=Db().encode(n),t=new sf;return t.update(e),new Uint8Array(t.digest())}function Zu(n){const e=new DataView(n.buffer),t=e.getUint32(0,!0),r=e.getUint32(4,!0),s=e.getUint32(8,!0),i=e.getUint32(12,!0);return[new cn([t,r],0),new cn([s,i],0)]}class wc{constructor(e,t,r){if(this.bitmap=e,this.padding=t,this.hashCount=r,t<0||t>=8)throw new Xr(`Invalid padding: ${t}`);if(r<0)throw new Xr(`Invalid hash count: ${r}`);if(e.length>0&&this.hashCount===0)throw new Xr(`Invalid hash count: ${r}`);if(e.length===0&&t!==0)throw new Xr(`Invalid padding when bitmap length is 0: ${t}`);this.ge=8*e.length-t,this.pe=cn.fromNumber(this.ge)}ye(e,t,r){let s=e.add(t.multiply(cn.fromNumber(r)));return s.compare(Ob)===1&&(s=new cn([s.getBits(0),s.getBits(1)],0)),s.modulo(this.pe).toNumber()}we(e){return!!(this.bitmap[Math.floor(e/8)]&1<<e%8)}mightContain(e){if(this.ge===0)return!1;const t=Xu(e),[r,s]=Zu(t);for(let i=0;i<this.hashCount;i++){const a=this.ye(r,s,i);if(!this.we(a))return!1}return!0}static create(e,t,r){const s=e%8==0?0:8-e%8,i=new Uint8Array(Math.ceil(e/8)),a=new wc(i,s,t);return r.forEach(c=>a.insert(c)),a}insert(e){if(this.ge===0)return;const t=Xu(e),[r,s]=Zu(t);for(let i=0;i<this.hashCount;i++){const a=this.ye(r,s,i);this.Se(a)}}Se(e){const t=Math.floor(e/8),r=e%8;this.bitmap[t]|=1<<r}}class Xr extends Error{constructor(){super(...arguments),this.name="BloomFilterError"}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ls{constructor(e,t,r,s,i){this.snapshotVersion=e,this.targetChanges=t,this.targetMismatches=r,this.documentUpdates=s,this.resolvedLimboDocuments=i}static createSynthesizedRemoteEventForCurrentChange(e,t,r){const s=new Map;return s.set(e,Fs.createSynthesizedTargetChangeForCurrentChange(e,t,r)),new Ls(ne.min(),s,new be(ae),Bt(),ce())}}class Fs{constructor(e,t,r,s,i){this.resumeToken=e,this.current=t,this.addedDocuments=r,this.modifiedDocuments=s,this.removedDocuments=i}static createSynthesizedTargetChangeForCurrentChange(e,t,r){return new Fs(r,t,ce(),ce(),ce())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class _i{constructor(e,t,r,s){this.be=e,this.removedTargetIds=t,this.key=r,this.De=s}}class qf{constructor(e,t){this.targetId=e,this.Ce=t}}class Hf{constructor(e,t,r=je.EMPTY_BYTE_STRING,s=null){this.state=e,this.targetIds=t,this.resumeToken=r,this.cause=s}}class eh{constructor(){this.ve=0,this.Fe=th(),this.Me=je.EMPTY_BYTE_STRING,this.xe=!1,this.Oe=!0}get current(){return this.xe}get resumeToken(){return this.Me}get Ne(){return this.ve!==0}get Be(){return this.Oe}Le(e){e.approximateByteSize()>0&&(this.Oe=!0,this.Me=e)}ke(){let e=ce(),t=ce(),r=ce();return this.Fe.forEach((s,i)=>{switch(i){case 0:e=e.add(s);break;case 2:t=t.add(s);break;case 1:r=r.add(s);break;default:Z(38017,{changeType:i})}}),new Fs(this.Me,this.xe,e,t,r)}Ke(){this.Oe=!1,this.Fe=th()}qe(e,t){this.Oe=!0,this.Fe=this.Fe.insert(e,t)}Ue(e){this.Oe=!0,this.Fe=this.Fe.remove(e)}$e(){this.ve+=1}We(){this.ve-=1,me(this.ve>=0,3241,{ve:this.ve})}Qe(){this.Oe=!0,this.xe=!0}}class Mb{constructor(e){this.Ge=e,this.ze=new Map,this.je=Bt(),this.Je=ri(),this.He=ri(),this.Ze=new be(ae)}Xe(e){for(const t of e.be)e.De&&e.De.isFoundDocument()?this.Ye(t,e.De):this.et(t,e.key,e.De);for(const t of e.removedTargetIds)this.et(t,e.key,e.De)}tt(e){this.forEachTarget(e,t=>{const r=this.nt(t);switch(e.state){case 0:this.rt(t)&&r.Le(e.resumeToken);break;case 1:r.We(),r.Ne||r.Ke(),r.Le(e.resumeToken);break;case 2:r.We(),r.Ne||this.removeTarget(t);break;case 3:this.rt(t)&&(r.Qe(),r.Le(e.resumeToken));break;case 4:this.rt(t)&&(this.it(t),r.Le(e.resumeToken));break;default:Z(56790,{state:e.state})}})}forEachTarget(e,t){e.targetIds.length>0?e.targetIds.forEach(t):this.ze.forEach((r,s)=>{this.rt(s)&&t(s)})}st(e){const t=e.targetId,r=e.Ce.count,s=this.ot(t);if(s){const i=s.target;if(Aa(i))if(r===0){const a=new Y(i.path);this.et(t,a,Ge.newNoDocument(a,ne.min()))}else me(r===1,20013,{expectedCount:r});else{const a=this._t(t);if(a!==r){const c=this.ut(e),l=c?this.ct(c,e,a):1;if(l!==0){this.it(t);const h=l===2?"TargetPurposeExistenceFilterMismatchBloom":"TargetPurposeExistenceFilterMismatch";this.Ze=this.Ze.insert(t,h)}}}}}ut(e){const t=e.Ce.unchangedNames;if(!t||!t.bits)return null;const{bits:{bitmap:r="",padding:s=0},hashCount:i=0}=t;let a,c;try{a=pn(r).toUint8Array()}catch(l){if(l instanceof gf)return Bn("Decoding the base64 bloom filter in existence filter failed ("+l.message+"); ignoring the bloom filter and falling back to full re-query."),null;throw l}try{c=new wc(a,s,i)}catch(l){return Bn(l instanceof Xr?"BloomFilter error: ":"Applying bloom filter failed: ",l),null}return c.ge===0?null:c}ct(e,t,r){return t.Ce.count===r-this.Pt(e,t.targetId)?0:2}Pt(e,t){const r=this.Ge.getRemoteKeysForTarget(t);let s=0;return r.forEach(i=>{const a=this.Ge.ht(),c=`projects/${a.projectId}/databases/${a.database}/documents/${i.path.canonicalString()}`;e.mightContain(c)||(this.et(t,i,null),s++)}),s}Tt(e){const t=new Map;this.ze.forEach((i,a)=>{const c=this.ot(a);if(c){if(i.current&&Aa(c.target)){const l=new Y(c.target.path);this.It(l).has(a)||this.Et(a,l)||this.et(a,l,Ge.newNoDocument(l,e))}i.Be&&(t.set(a,i.ke()),i.Ke())}});let r=ce();this.He.forEach((i,a)=>{let c=!0;a.forEachWhile(l=>{const h=this.ot(l);return!h||h.purpose==="TargetPurposeLimboResolution"||(c=!1,!1)}),c&&(r=r.add(i))}),this.je.forEach((i,a)=>a.setReadTime(e));const s=new Ls(e,t,this.Ze,this.je,r);return this.je=Bt(),this.Je=ri(),this.He=ri(),this.Ze=new be(ae),s}Ye(e,t){if(!this.rt(e))return;const r=this.Et(e,t.key)?2:0;this.nt(e).qe(t.key,r),this.je=this.je.insert(t.key,t),this.Je=this.Je.insert(t.key,this.It(t.key).add(e)),this.He=this.He.insert(t.key,this.Rt(t.key).add(e))}et(e,t,r){if(!this.rt(e))return;const s=this.nt(e);this.Et(e,t)?s.qe(t,1):s.Ue(t),this.He=this.He.insert(t,this.Rt(t).delete(e)),this.He=this.He.insert(t,this.Rt(t).add(e)),r&&(this.je=this.je.insert(t,r))}removeTarget(e){this.ze.delete(e)}_t(e){const t=this.nt(e).ke();return this.Ge.getRemoteKeysForTarget(e).size+t.addedDocuments.size-t.removedDocuments.size}$e(e){this.nt(e).$e()}nt(e){let t=this.ze.get(e);return t||(t=new eh,this.ze.set(e,t)),t}Rt(e){let t=this.He.get(e);return t||(t=new Me(ae),this.He=this.He.insert(e,t)),t}It(e){let t=this.Je.get(e);return t||(t=new Me(ae),this.Je=this.Je.insert(e,t)),t}rt(e){const t=this.ot(e)!==null;return t||j("WatchChangeAggregator","Detected inactive target",e),t}ot(e){const t=this.ze.get(e);return t&&t.Ne?null:this.Ge.At(e)}it(e){this.ze.set(e,new eh),this.Ge.getRemoteKeysForTarget(e).forEach(t=>{this.et(e,t,null)})}Et(e,t){return this.Ge.getRemoteKeysForTarget(e).has(t)}}function ri(){return new be(Y.comparator)}function th(){return new be(Y.comparator)}const xb={asc:"ASCENDING",desc:"DESCENDING"},Vb={"<":"LESS_THAN","<=":"LESS_THAN_OR_EQUAL",">":"GREATER_THAN",">=":"GREATER_THAN_OR_EQUAL","==":"EQUAL","!=":"NOT_EQUAL","array-contains":"ARRAY_CONTAINS",in:"IN","not-in":"NOT_IN","array-contains-any":"ARRAY_CONTAINS_ANY"},Lb={and:"AND",or:"OR"};class Fb{constructor(e,t){this.databaseId=e,this.useProto3Json=t}}function Ra(n,e){return n.useProto3Json||uo(e)?e:{value:e}}function $i(n,e){return n.useProto3Json?`${new Date(1e3*e.seconds).toISOString().replace(/\.\d*/,"").replace("Z","")}.${("000000000"+e.nanoseconds).slice(-9)}Z`:{seconds:""+e.seconds,nanos:e.nanoseconds}}function Wf(n,e){return n.useProto3Json?e.toBase64():e.toUint8Array()}function Ub(n,e){return $i(n,e.toTimestamp())}function Et(n){return me(!!n,49232),ne.fromTimestamp(function(t){const r=fn(t);return new ve(r.seconds,r.nanos)}(n))}function vc(n,e){return Ca(n,e).canonicalString()}function Ca(n,e){const t=function(s){return new Ie(["projects",s.projectId,"databases",s.database])}(n).child("documents");return e===void 0?t:t.child(e)}function Gf(n){const e=Ie.fromString(n);return me(Xf(e),10190,{key:e.toString()}),e}function Pa(n,e){return vc(n.databaseId,e.path)}function Qo(n,e){const t=Gf(e);if(t.get(1)!==n.databaseId.projectId)throw new K(D.INVALID_ARGUMENT,"Tried to deserialize key from different project: "+t.get(1)+" vs "+n.databaseId.projectId);if(t.get(3)!==n.databaseId.database)throw new K(D.INVALID_ARGUMENT,"Tried to deserialize key from different database: "+t.get(3)+" vs "+n.databaseId.database);return new Y(Jf(t))}function Kf(n,e){return vc(n.databaseId,e)}function Bb(n){const e=Gf(n);return e.length===4?Ie.emptyPath():Jf(e)}function Na(n){return new Ie(["projects",n.databaseId.projectId,"databases",n.databaseId.database]).canonicalString()}function Jf(n){return me(n.length>4&&n.get(4)==="documents",29091,{key:n.toString()}),n.popFirst(5)}function nh(n,e,t){return{name:Pa(n,e),fields:t.value.mapValue.fields}}function $b(n,e){let t;if("targetChange"in e){e.targetChange;const r=function(h){return h==="NO_CHANGE"?0:h==="ADD"?1:h==="REMOVE"?2:h==="CURRENT"?3:h==="RESET"?4:Z(39313,{state:h})}(e.targetChange.targetChangeType||"NO_CHANGE"),s=e.targetChange.targetIds||[],i=function(h,f){return h.useProto3Json?(me(f===void 0||typeof f=="string",58123),je.fromBase64String(f||"")):(me(f===void 0||f instanceof Buffer||f instanceof Uint8Array,16193),je.fromUint8Array(f||new Uint8Array))}(n,e.targetChange.resumeToken),a=e.targetChange.cause,c=a&&function(h){const f=h.code===void 0?D.UNKNOWN:zf(h.code);return new K(f,h.message||"")}(a);t=new Hf(r,s,i,c||null)}else if("documentChange"in e){e.documentChange;const r=e.documentChange;r.document,r.document.name,r.document.updateTime;const s=Qo(n,r.document.name),i=Et(r.document.updateTime),a=r.document.createTime?Et(r.document.createTime):ne.min(),c=new it({mapValue:{fields:r.document.fields}}),l=Ge.newFoundDocument(s,i,a,c),h=r.targetIds||[],f=r.removedTargetIds||[];t=new _i(h,f,l.key,l)}else if("documentDelete"in e){e.documentDelete;const r=e.documentDelete;r.document;const s=Qo(n,r.document),i=r.readTime?Et(r.readTime):ne.min(),a=Ge.newNoDocument(s,i),c=r.removedTargetIds||[];t=new _i([],c,a.key,a)}else if("documentRemove"in e){e.documentRemove;const r=e.documentRemove;r.document;const s=Qo(n,r.document),i=r.removedTargetIds||[];t=new _i([],i,s,null)}else{if(!("filter"in e))return Z(11601,{Vt:e});{e.filter;const r=e.filter;r.targetId;const{count:s=0,unchangedNames:i}=r,a=new Pb(s,i),c=r.targetId;t=new qf(c,a)}}return t}function jb(n,e){let t;if(e instanceof Vs)t={update:nh(n,e.key,e.value)};else if(e instanceof jf)t={delete:Pa(n,e.key)};else if(e instanceof Wn)t={update:nh(n,e.key,e.data),updateMask:Qb(e.fieldMask)};else{if(!(e instanceof kb))return Z(16599,{dt:e.type});t={verify:Pa(n,e.key)}}return e.fieldTransforms.length>0&&(t.updateTransforms=e.fieldTransforms.map(r=>function(i,a){const c=a.transform;if(c instanceof Ui)return{fieldPath:a.field.canonicalString(),setToServerValue:"REQUEST_TIME"};if(c instanceof bs)return{fieldPath:a.field.canonicalString(),appendMissingElements:{values:c.elements}};if(c instanceof Es)return{fieldPath:a.field.canonicalString(),removeAllFromArray:{values:c.elements}};if(c instanceof Bi)return{fieldPath:a.field.canonicalString(),increment:c.Ae};throw Z(20930,{transform:a.transform})}(0,r))),e.precondition.isNone||(t.currentDocument=function(s,i){return i.updateTime!==void 0?{updateTime:Ub(s,i.updateTime)}:i.exists!==void 0?{exists:i.exists}:Z(27497)}(n,e.precondition)),t}function zb(n,e){return n&&n.length>0?(me(e!==void 0,14353),n.map(t=>function(s,i){let a=s.updateTime?Et(s.updateTime):Et(i);return a.isEqual(ne.min())&&(a=Et(i)),new Tb(a,s.transformResults||[])}(t,e))):[]}function qb(n,e){return{documents:[Kf(n,e.path)]}}function Hb(n,e){const t={structuredQuery:{}},r=e.path;let s;e.collectionGroup!==null?(s=r,t.structuredQuery.from=[{collectionId:e.collectionGroup,allDescendants:!0}]):(s=r.popLast(),t.structuredQuery.from=[{collectionId:r.lastSegment()}]),t.parent=Kf(n,s);const i=function(h){if(h.length!==0)return Qf(St.create(h,"and"))}(e.filters);i&&(t.structuredQuery.where=i);const a=function(h){if(h.length!==0)return h.map(f=>function(E){return{field:tr(E.field),direction:Kb(E.dir)}}(f))}(e.orderBy);a&&(t.structuredQuery.orderBy=a);const c=Ra(n,e.limit);return c!==null&&(t.structuredQuery.limit=c),e.startAt&&(t.structuredQuery.startAt=function(h){return{before:h.inclusive,values:h.position}}(e.startAt)),e.endAt&&(t.structuredQuery.endAt=function(h){return{before:!h.inclusive,values:h.position}}(e.endAt)),{ft:t,parent:s}}function Wb(n){let e=Bb(n.parent);const t=n.structuredQuery,r=t.from?t.from.length:0;let s=null;if(r>0){me(r===1,65062);const f=t.from[0];f.allDescendants?s=f.collectionId:e=e.child(f.collectionId)}let i=[];t.where&&(i=function(m){const E=Yf(m);return E instanceof St&&Af(E)?E.getFilters():[E]}(t.where));let a=[];t.orderBy&&(a=function(m){return m.map(E=>function(C){return new Fi(nr(C.field),function(T){switch(T){case"ASCENDING":return"asc";case"DESCENDING":return"desc";default:return}}(C.direction))}(E))}(t.orderBy));let c=null;t.limit&&(c=function(m){let E;return E=typeof m=="object"?m.value:m,uo(E)?null:E}(t.limit));let l=null;t.startAt&&(l=function(m){const E=!!m.before,S=m.values||[];return new Li(S,E)}(t.startAt));let h=null;return t.endAt&&(h=function(m){const E=!m.before,S=m.values||[];return new Li(S,E)}(t.endAt)),lb(e,s,a,i,c,"F",l,h)}function Gb(n,e){const t=function(s){switch(s){case"TargetPurposeListen":return null;case"TargetPurposeExistenceFilterMismatch":return"existence-filter-mismatch";case"TargetPurposeExistenceFilterMismatchBloom":return"existence-filter-mismatch-bloom";case"TargetPurposeLimboResolution":return"limbo-document";default:return Z(28987,{purpose:s})}}(e.purpose);return t==null?null:{"goog-listen-tags":t}}function Yf(n){return n.unaryFilter!==void 0?function(t){switch(t.unaryFilter.op){case"IS_NAN":const r=nr(t.unaryFilter.field);return Oe.create(r,"==",{doubleValue:NaN});case"IS_NULL":const s=nr(t.unaryFilter.field);return Oe.create(s,"==",{nullValue:"NULL_VALUE"});case"IS_NOT_NAN":const i=nr(t.unaryFilter.field);return Oe.create(i,"!=",{doubleValue:NaN});case"IS_NOT_NULL":const a=nr(t.unaryFilter.field);return Oe.create(a,"!=",{nullValue:"NULL_VALUE"});case"OPERATOR_UNSPECIFIED":return Z(61313);default:return Z(60726)}}(n):n.fieldFilter!==void 0?function(t){return Oe.create(nr(t.fieldFilter.field),function(s){switch(s){case"EQUAL":return"==";case"NOT_EQUAL":return"!=";case"GREATER_THAN":return">";case"GREATER_THAN_OR_EQUAL":return">=";case"LESS_THAN":return"<";case"LESS_THAN_OR_EQUAL":return"<=";case"ARRAY_CONTAINS":return"array-contains";case"IN":return"in";case"NOT_IN":return"not-in";case"ARRAY_CONTAINS_ANY":return"array-contains-any";case"OPERATOR_UNSPECIFIED":return Z(58110);default:return Z(50506)}}(t.fieldFilter.op),t.fieldFilter.value)}(n):n.compositeFilter!==void 0?function(t){return St.create(t.compositeFilter.filters.map(r=>Yf(r)),function(s){switch(s){case"AND":return"and";case"OR":return"or";default:return Z(1026)}}(t.compositeFilter.op))}(n):Z(30097,{filter:n})}function Kb(n){return xb[n]}function Jb(n){return Vb[n]}function Yb(n){return Lb[n]}function tr(n){return{fieldPath:n.canonicalString()}}function nr(n){return Be.fromServerFormat(n.fieldPath)}function Qf(n){return n instanceof Oe?function(t){if(t.op==="=="){if(zu(t.value))return{unaryFilter:{field:tr(t.field),op:"IS_NAN"}};if(ju(t.value))return{unaryFilter:{field:tr(t.field),op:"IS_NULL"}}}else if(t.op==="!="){if(zu(t.value))return{unaryFilter:{field:tr(t.field),op:"IS_NOT_NAN"}};if(ju(t.value))return{unaryFilter:{field:tr(t.field),op:"IS_NOT_NULL"}}}return{fieldFilter:{field:tr(t.field),op:Jb(t.op),value:t.value}}}(n):n instanceof St?function(t){const r=t.getFilters().map(s=>Qf(s));return r.length===1?r[0]:{compositeFilter:{op:Yb(t.op),filters:r}}}(n):Z(54877,{filter:n})}function Qb(n){const e=[];return n.fields.forEach(t=>e.push(t.canonicalString())),{fieldPaths:e}}function Xf(n){return n.length>=4&&n.get(0)==="projects"&&n.get(2)==="databases"}function Zf(n){return!!n&&typeof n._toProto=="function"&&n._protoValueType==="ProtoValue"}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ot{constructor(e,t,r,s,i=ne.min(),a=ne.min(),c=je.EMPTY_BYTE_STRING,l=null){this.target=e,this.targetId=t,this.purpose=r,this.sequenceNumber=s,this.snapshotVersion=i,this.lastLimboFreeSnapshotVersion=a,this.resumeToken=c,this.expectedCount=l}withSequenceNumber(e){return new Ot(this.target,this.targetId,this.purpose,e,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,this.expectedCount)}withResumeToken(e,t){return new Ot(this.target,this.targetId,this.purpose,this.sequenceNumber,t,this.lastLimboFreeSnapshotVersion,e,null)}withExpectedCount(e){return new Ot(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,e)}withLastLimboFreeSnapshotVersion(e){return new Ot(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,e,this.resumeToken,this.expectedCount)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Xb{constructor(e){this.yt=e}}function Zb(n){const e=Wb({parent:n.parent,structuredQuery:n.structuredQuery});return n.limitType==="LAST"?ka(e,e.limit,"L"):e}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class eE{constructor(){this.bn=new tE}addToCollectionParentIndex(e,t){return this.bn.add(t),P.resolve()}getCollectionParents(e,t){return P.resolve(this.bn.getEntries(t))}addFieldIndex(e,t){return P.resolve()}deleteFieldIndex(e,t){return P.resolve()}deleteAllFieldIndexes(e){return P.resolve()}createTargetIndexes(e,t){return P.resolve()}getDocumentsMatchingTarget(e,t){return P.resolve(null)}getIndexType(e,t){return P.resolve(0)}getFieldIndexes(e,t){return P.resolve([])}getNextCollectionGroupToUpdate(e){return P.resolve(null)}getMinOffset(e,t){return P.resolve(dn.min())}getMinOffsetFromCollectionGroup(e,t){return P.resolve(dn.min())}updateCollectionGroup(e,t,r){return P.resolve()}updateIndexEntries(e,t){return P.resolve()}}class tE{constructor(){this.index={}}add(e){const t=e.lastSegment(),r=e.popLast(),s=this.index[t]||new Me(Ie.comparator),i=!s.has(r);return this.index[t]=s.add(r),i}has(e){const t=e.lastSegment(),r=e.popLast(),s=this.index[t];return s&&s.has(r)}getEntries(e){return(this.index[e]||new Me(Ie.comparator)).toArray()}}/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const rh={didRun:!1,sequenceNumbersCollected:0,targetsRemoved:0,documentsRemoved:0},ep=41943040;class Ze{static withCacheSize(e){return new Ze(e,Ze.DEFAULT_COLLECTION_PERCENTILE,Ze.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT)}constructor(e,t,r){this.cacheSizeCollectionThreshold=e,this.percentileToCollect=t,this.maximumSequenceNumbersToCollect=r}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */Ze.DEFAULT_COLLECTION_PERCENTILE=10,Ze.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT=1e3,Ze.DEFAULT=new Ze(ep,Ze.DEFAULT_COLLECTION_PERCENTILE,Ze.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT),Ze.DISABLED=new Ze(-1,0,0);/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class gn{constructor(e){this.sr=e}next(){return this.sr+=2,this.sr}static _r(){return new gn(0)}static ar(){return new gn(-1)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const sh="LruGarbageCollector",nE=1048576;function ih([n,e],[t,r]){const s=ae(n,t);return s===0?ae(e,r):s}class rE{constructor(e){this.Pr=e,this.buffer=new Me(ih),this.Tr=0}Ir(){return++this.Tr}Er(e){const t=[e,this.Ir()];if(this.buffer.size<this.Pr)this.buffer=this.buffer.add(t);else{const r=this.buffer.last();ih(t,r)<0&&(this.buffer=this.buffer.delete(r).add(t))}}get maxValue(){return this.buffer.last()[0]}}class sE{constructor(e,t,r){this.garbageCollector=e,this.asyncQueue=t,this.localStore=r,this.Rr=null}start(){this.garbageCollector.params.cacheSizeCollectionThreshold!==-1&&this.Ar(6e4)}stop(){this.Rr&&(this.Rr.cancel(),this.Rr=null)}get started(){return this.Rr!==null}Ar(e){j(sh,`Garbage collection scheduled in ${e}ms`),this.Rr=this.asyncQueue.enqueueAfterDelay("lru_garbage_collection",e,async()=>{this.Rr=null;try{await this.localStore.collectGarbage(this.garbageCollector)}catch(t){Ir(t)?j(sh,"Ignoring IndexedDB error during garbage collection: ",t):await Er(t)}await this.Ar(3e5)})}}class iE{constructor(e,t){this.Vr=e,this.params=t}calculateTargetCount(e,t){return this.Vr.dr(e).next(r=>Math.floor(t/100*r))}nthSequenceNumber(e,t){if(t===0)return P.resolve(lo.ce);const r=new rE(t);return this.Vr.forEachTarget(e,s=>r.Er(s.sequenceNumber)).next(()=>this.Vr.mr(e,s=>r.Er(s))).next(()=>r.maxValue)}removeTargets(e,t,r){return this.Vr.removeTargets(e,t,r)}removeOrphanedDocuments(e,t){return this.Vr.removeOrphanedDocuments(e,t)}collect(e,t){return this.params.cacheSizeCollectionThreshold===-1?(j("LruGarbageCollector","Garbage collection skipped; disabled"),P.resolve(rh)):this.getCacheSize(e).next(r=>r<this.params.cacheSizeCollectionThreshold?(j("LruGarbageCollector",`Garbage collection skipped; Cache size ${r} is lower than threshold ${this.params.cacheSizeCollectionThreshold}`),rh):this.gr(e,t))}getCacheSize(e){return this.Vr.getCacheSize(e)}gr(e,t){let r,s,i,a,c,l,h;const f=Date.now();return this.calculateTargetCount(e,this.params.percentileToCollect).next(m=>(m>this.params.maximumSequenceNumbersToCollect?(j("LruGarbageCollector",`Capping sequence numbers to collect down to the maximum of ${this.params.maximumSequenceNumbersToCollect} from ${m}`),s=this.params.maximumSequenceNumbersToCollect):s=m,a=Date.now(),this.nthSequenceNumber(e,s))).next(m=>(r=m,c=Date.now(),this.removeTargets(e,r,t))).next(m=>(i=m,l=Date.now(),this.removeOrphanedDocuments(e,r))).next(m=>(h=Date.now(),Zn()<=le.DEBUG&&j("LruGarbageCollector",`LRU Garbage Collection
	Counted targets in ${a-f}ms
	Determined least recently used ${s} in `+(c-a)+`ms
	Removed ${i} targets in `+(l-c)+`ms
	Removed ${m} documents in `+(h-l)+`ms
Total Duration: ${h-f}ms`),P.resolve({didRun:!0,sequenceNumbersCollected:s,targetsRemoved:i,documentsRemoved:m})))}}function oE(n,e){return new iE(n,e)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class aE{constructor(){this.changes=new Hn(e=>e.toString(),(e,t)=>e.isEqual(t)),this.changesApplied=!1}addEntry(e){this.assertNotApplied(),this.changes.set(e.key,e)}removeEntry(e,t){this.assertNotApplied(),this.changes.set(e,Ge.newInvalidDocument(e).setReadTime(t))}getEntry(e,t){this.assertNotApplied();const r=this.changes.get(t);return r!==void 0?P.resolve(r):this.getFromCache(e,t)}getEntries(e,t){return this.getAllFromCache(e,t)}apply(e){return this.assertNotApplied(),this.changesApplied=!0,this.applyChanges(e)}assertNotApplied(){}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *//**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class cE{constructor(e,t){this.overlayedDocument=e,this.mutatedFields=t}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class lE{constructor(e,t,r,s){this.remoteDocumentCache=e,this.mutationQueue=t,this.documentOverlayCache=r,this.indexManager=s}getDocument(e,t){let r=null;return this.documentOverlayCache.getOverlay(e,t).next(s=>(r=s,this.remoteDocumentCache.getEntry(e,t))).next(s=>(r!==null&&as(r.mutation,s,ht.empty(),ve.now()),s))}getDocuments(e,t){return this.remoteDocumentCache.getEntries(e,t).next(r=>this.getLocalViewOfDocuments(e,r,ce()).next(()=>r))}getLocalViewOfDocuments(e,t,r=ce()){const s=Mn();return this.populateOverlays(e,s,t).next(()=>this.computeViews(e,t,s,r).next(i=>{let a=Qr();return i.forEach((c,l)=>{a=a.insert(c,l.overlayedDocument)}),a}))}getOverlayedDocuments(e,t){const r=Mn();return this.populateOverlays(e,r,t).next(()=>this.computeViews(e,t,r,ce()))}populateOverlays(e,t,r){const s=[];return r.forEach(i=>{t.has(i)||s.push(i)}),this.documentOverlayCache.getOverlays(e,s).next(i=>{i.forEach((a,c)=>{t.set(a,c)})})}computeViews(e,t,r,s){let i=Bt();const a=os(),c=function(){return os()}();return t.forEach((l,h)=>{const f=r.get(h.key);s.has(h.key)&&(f===void 0||f.mutation instanceof Wn)?i=i.insert(h.key,h):f!==void 0?(a.set(h.key,f.mutation.getFieldMask()),as(f.mutation,h,f.mutation.getFieldMask(),ve.now())):a.set(h.key,ht.empty())}),this.recalculateAndSaveOverlays(e,i).next(l=>(l.forEach((h,f)=>a.set(h,f)),t.forEach((h,f)=>c.set(h,new cE(f,a.get(h)??null))),c))}recalculateAndSaveOverlays(e,t){const r=os();let s=new be((a,c)=>a-c),i=ce();return this.mutationQueue.getAllMutationBatchesAffectingDocumentKeys(e,t).next(a=>{for(const c of a)c.keys().forEach(l=>{const h=t.get(l);if(h===null)return;let f=r.get(l)||ht.empty();f=c.applyToLocalView(h,f),r.set(l,f);const m=(s.get(c.batchId)||ce()).add(l);s=s.insert(c.batchId,m)})}).next(()=>{const a=[],c=s.getReverseIterator();for(;c.hasNext();){const l=c.getNext(),h=l.key,f=l.value,m=Mf();f.forEach(E=>{if(!i.has(E)){const S=Bf(t.get(E),r.get(E));S!==null&&m.set(E,S),i=i.add(E)}}),a.push(this.documentOverlayCache.saveOverlays(e,h,m))}return P.waitFor(a)}).next(()=>r)}recalculateAndSaveOverlaysForDocumentKeys(e,t){return this.remoteDocumentCache.getEntries(e,t).next(r=>this.recalculateAndSaveOverlays(e,r))}getDocumentsMatchingQuery(e,t,r,s){return ub(t)?this.getDocumentsMatchingDocumentQuery(e,t.path):hb(t)?this.getDocumentsMatchingCollectionGroupQuery(e,t,r,s):this.getDocumentsMatchingCollectionQuery(e,t,r,s)}getNextDocuments(e,t,r,s){return this.remoteDocumentCache.getAllFromCollectionGroup(e,t,r,s).next(i=>{const a=s-i.size>0?this.documentOverlayCache.getOverlaysForCollectionGroup(e,t,r.largestBatchId,s-i.size):P.resolve(Mn());let c=ys,l=i;return a.next(h=>P.forEach(h,(f,m)=>(c<m.largestBatchId&&(c=m.largestBatchId),i.get(f)?P.resolve():this.remoteDocumentCache.getEntry(e,f).next(E=>{l=l.insert(f,E)}))).next(()=>this.populateOverlays(e,h,i)).next(()=>this.computeViews(e,l,h,ce())).next(f=>({batchId:c,changes:Of(f)})))})}getDocumentsMatchingDocumentQuery(e,t){return this.getDocument(e,new Y(t)).next(r=>{let s=Qr();return r.isFoundDocument()&&(s=s.insert(r.key,r)),s})}getDocumentsMatchingCollectionGroupQuery(e,t,r,s){const i=t.collectionGroup;let a=Qr();return this.indexManager.getCollectionParents(e,i).next(c=>P.forEach(c,l=>{const h=function(m,E){return new fo(E,null,m.explicitOrderBy.slice(),m.filters.slice(),m.limit,m.limitType,m.startAt,m.endAt)}(t,l.child(i));return this.getDocumentsMatchingCollectionQuery(e,h,r,s).next(f=>{f.forEach((m,E)=>{a=a.insert(m,E)})})}).next(()=>a))}getDocumentsMatchingCollectionQuery(e,t,r,s){let i;return this.documentOverlayCache.getOverlaysForCollection(e,t.path,r.largestBatchId).next(a=>(i=a,this.remoteDocumentCache.getDocumentsMatchingQuery(e,t,r,i,s))).next(a=>{i.forEach((l,h)=>{const f=h.getKey();a.get(f)===null&&(a=a.insert(f,Ge.newInvalidDocument(f)))});let c=Qr();return a.forEach((l,h)=>{const f=i.get(l);f!==void 0&&as(f.mutation,h,ht.empty(),ve.now()),mo(t,h)&&(c=c.insert(l,h))}),c})}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class uE{constructor(e){this.serializer=e,this.Nr=new Map,this.Br=new Map}getBundleMetadata(e,t){return P.resolve(this.Nr.get(t))}saveBundleMetadata(e,t){return this.Nr.set(t.id,function(s){return{id:s.id,version:s.version,createTime:Et(s.createTime)}}(t)),P.resolve()}getNamedQuery(e,t){return P.resolve(this.Br.get(t))}saveNamedQuery(e,t){return this.Br.set(t.name,function(s){return{name:s.name,query:Zb(s.bundledQuery),readTime:Et(s.readTime)}}(t)),P.resolve()}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class hE{constructor(){this.overlays=new be(Y.comparator),this.Lr=new Map}getOverlay(e,t){return P.resolve(this.overlays.get(t))}getOverlays(e,t){const r=Mn();return P.forEach(t,s=>this.getOverlay(e,s).next(i=>{i!==null&&r.set(s,i)})).next(()=>r)}saveOverlays(e,t,r){return r.forEach((s,i)=>{this.St(e,t,i)}),P.resolve()}removeOverlaysForBatchId(e,t,r){const s=this.Lr.get(r);return s!==void 0&&(s.forEach(i=>this.overlays=this.overlays.remove(i)),this.Lr.delete(r)),P.resolve()}getOverlaysForCollection(e,t,r){const s=Mn(),i=t.length+1,a=new Y(t.child("")),c=this.overlays.getIteratorFrom(a);for(;c.hasNext();){const l=c.getNext().value,h=l.getKey();if(!t.isPrefixOf(h.path))break;h.path.length===i&&l.largestBatchId>r&&s.set(l.getKey(),l)}return P.resolve(s)}getOverlaysForCollectionGroup(e,t,r,s){let i=new be((h,f)=>h-f);const a=this.overlays.getIterator();for(;a.hasNext();){const h=a.getNext().value;if(h.getKey().getCollectionGroup()===t&&h.largestBatchId>r){let f=i.get(h.largestBatchId);f===null&&(f=Mn(),i=i.insert(h.largestBatchId,f)),f.set(h.getKey(),h)}}const c=Mn(),l=i.getIterator();for(;l.hasNext()&&(l.getNext().value.forEach((h,f)=>c.set(h,f)),!(c.size()>=s)););return P.resolve(c)}St(e,t,r){const s=this.overlays.get(r.key);if(s!==null){const a=this.Lr.get(s.largestBatchId).delete(r.key);this.Lr.set(s.largestBatchId,a)}this.overlays=this.overlays.insert(r.key,new Cb(t,r));let i=this.Lr.get(t);i===void 0&&(i=ce(),this.Lr.set(t,i)),this.Lr.set(t,i.add(r.key))}}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class dE{constructor(){this.sessionToken=je.EMPTY_BYTE_STRING}getSessionToken(e){return P.resolve(this.sessionToken)}setSessionToken(e,t){return this.sessionToken=t,P.resolve()}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class bc{constructor(){this.kr=new Me(Le.Kr),this.qr=new Me(Le.Ur)}isEmpty(){return this.kr.isEmpty()}addReference(e,t){const r=new Le(e,t);this.kr=this.kr.add(r),this.qr=this.qr.add(r)}$r(e,t){e.forEach(r=>this.addReference(r,t))}removeReference(e,t){this.Wr(new Le(e,t))}Qr(e,t){e.forEach(r=>this.removeReference(r,t))}Gr(e){const t=new Y(new Ie([])),r=new Le(t,e),s=new Le(t,e+1),i=[];return this.qr.forEachInRange([r,s],a=>{this.Wr(a),i.push(a.key)}),i}zr(){this.kr.forEach(e=>this.Wr(e))}Wr(e){this.kr=this.kr.delete(e),this.qr=this.qr.delete(e)}jr(e){const t=new Y(new Ie([])),r=new Le(t,e),s=new Le(t,e+1);let i=ce();return this.qr.forEachInRange([r,s],a=>{i=i.add(a.key)}),i}containsKey(e){const t=new Le(e,0),r=this.kr.firstAfterOrEqual(t);return r!==null&&e.isEqual(r.key)}}class Le{constructor(e,t){this.key=e,this.Jr=t}static Kr(e,t){return Y.comparator(e.key,t.key)||ae(e.Jr,t.Jr)}static Ur(e,t){return ae(e.Jr,t.Jr)||Y.comparator(e.key,t.key)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class fE{constructor(e,t){this.indexManager=e,this.referenceDelegate=t,this.mutationQueue=[],this.Yn=1,this.Hr=new Me(Le.Kr)}checkEmpty(e){return P.resolve(this.mutationQueue.length===0)}addMutationBatch(e,t,r,s){const i=this.Yn;this.Yn++,this.mutationQueue.length>0&&this.mutationQueue[this.mutationQueue.length-1];const a=new Rb(i,t,r,s);this.mutationQueue.push(a);for(const c of s)this.Hr=this.Hr.add(new Le(c.key,i)),this.indexManager.addToCollectionParentIndex(e,c.key.path.popLast());return P.resolve(a)}lookupMutationBatch(e,t){return P.resolve(this.Zr(t))}getNextMutationBatchAfterBatchId(e,t){const r=t+1,s=this.Xr(r),i=s<0?0:s;return P.resolve(this.mutationQueue.length>i?this.mutationQueue[i]:null)}getHighestUnacknowledgedBatchId(){return P.resolve(this.mutationQueue.length===0?hc:this.Yn-1)}getAllMutationBatches(e){return P.resolve(this.mutationQueue.slice())}getAllMutationBatchesAffectingDocumentKey(e,t){const r=new Le(t,0),s=new Le(t,Number.POSITIVE_INFINITY),i=[];return this.Hr.forEachInRange([r,s],a=>{const c=this.Zr(a.Jr);i.push(c)}),P.resolve(i)}getAllMutationBatchesAffectingDocumentKeys(e,t){let r=new Me(ae);return t.forEach(s=>{const i=new Le(s,0),a=new Le(s,Number.POSITIVE_INFINITY);this.Hr.forEachInRange([i,a],c=>{r=r.add(c.Jr)})}),P.resolve(this.Yr(r))}getAllMutationBatchesAffectingQuery(e,t){const r=t.path,s=r.length+1;let i=r;Y.isDocumentKey(i)||(i=i.child(""));const a=new Le(new Y(i),0);let c=new Me(ae);return this.Hr.forEachWhile(l=>{const h=l.key.path;return!!r.isPrefixOf(h)&&(h.length===s&&(c=c.add(l.Jr)),!0)},a),P.resolve(this.Yr(c))}Yr(e){const t=[];return e.forEach(r=>{const s=this.Zr(r);s!==null&&t.push(s)}),t}removeMutationBatch(e,t){me(this.ei(t.batchId,"removed")===0,55003),this.mutationQueue.shift();let r=this.Hr;return P.forEach(t.mutations,s=>{const i=new Le(s.key,t.batchId);return r=r.delete(i),this.referenceDelegate.markPotentiallyOrphaned(e,s.key)}).next(()=>{this.Hr=r})}nr(e){}containsKey(e,t){const r=new Le(t,0),s=this.Hr.firstAfterOrEqual(r);return P.resolve(t.isEqual(s&&s.key))}performConsistencyCheck(e){return this.mutationQueue.length,P.resolve()}ei(e,t){return this.Xr(e)}Xr(e){return this.mutationQueue.length===0?0:e-this.mutationQueue[0].batchId}Zr(e){const t=this.Xr(e);return t<0||t>=this.mutationQueue.length?null:this.mutationQueue[t]}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class pE{constructor(e){this.ti=e,this.docs=function(){return new be(Y.comparator)}(),this.size=0}setIndexManager(e){this.indexManager=e}addEntry(e,t){const r=t.key,s=this.docs.get(r),i=s?s.size:0,a=this.ti(t);return this.docs=this.docs.insert(r,{document:t.mutableCopy(),size:a}),this.size+=a-i,this.indexManager.addToCollectionParentIndex(e,r.path.popLast())}removeEntry(e){const t=this.docs.get(e);t&&(this.docs=this.docs.remove(e),this.size-=t.size)}getEntry(e,t){const r=this.docs.get(t);return P.resolve(r?r.document.mutableCopy():Ge.newInvalidDocument(t))}getEntries(e,t){let r=Bt();return t.forEach(s=>{const i=this.docs.get(s);r=r.insert(s,i?i.document.mutableCopy():Ge.newInvalidDocument(s))}),P.resolve(r)}getDocumentsMatchingQuery(e,t,r,s){let i=Bt();const a=t.path,c=new Y(a.child("__id-9223372036854775808__")),l=this.docs.getIteratorFrom(c);for(;l.hasNext();){const{key:h,value:{document:f}}=l.getNext();if(!a.isPrefixOf(h.path))break;h.path.length>a.length+1||Bv(Uv(f),r)<=0||(s.has(f.key)||mo(t,f))&&(i=i.insert(f.key,f.mutableCopy()))}return P.resolve(i)}getAllFromCollectionGroup(e,t,r,s){Z(9500)}ni(e,t){return P.forEach(this.docs,r=>t(r))}newChangeBuffer(e){return new mE(this)}getSize(e){return P.resolve(this.size)}}class mE extends aE{constructor(e){super(),this.Mr=e}applyChanges(e){const t=[];return this.changes.forEach((r,s)=>{s.isValidDocument()?t.push(this.Mr.addEntry(e,s)):this.Mr.removeEntry(r)}),P.waitFor(t)}getFromCache(e,t){return this.Mr.getEntry(e,t)}getAllFromCache(e,t){return this.Mr.getEntries(e,t)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class gE{constructor(e){this.persistence=e,this.ri=new Hn(t=>pc(t),mc),this.lastRemoteSnapshotVersion=ne.min(),this.highestTargetId=0,this.ii=0,this.si=new bc,this.targetCount=0,this.oi=gn._r()}forEachTarget(e,t){return this.ri.forEach((r,s)=>t(s)),P.resolve()}getLastRemoteSnapshotVersion(e){return P.resolve(this.lastRemoteSnapshotVersion)}getHighestSequenceNumber(e){return P.resolve(this.ii)}allocateTargetId(e){return this.highestTargetId=this.oi.next(),P.resolve(this.highestTargetId)}setTargetsMetadata(e,t,r){return r&&(this.lastRemoteSnapshotVersion=r),t>this.ii&&(this.ii=t),P.resolve()}lr(e){this.ri.set(e.target,e);const t=e.targetId;t>this.highestTargetId&&(this.oi=new gn(t),this.highestTargetId=t),e.sequenceNumber>this.ii&&(this.ii=e.sequenceNumber)}addTargetData(e,t){return this.lr(t),this.targetCount+=1,P.resolve()}updateTargetData(e,t){return this.lr(t),P.resolve()}removeTargetData(e,t){return this.ri.delete(t.target),this.si.Gr(t.targetId),this.targetCount-=1,P.resolve()}removeTargets(e,t,r){let s=0;const i=[];return this.ri.forEach((a,c)=>{c.sequenceNumber<=t&&r.get(c.targetId)===null&&(this.ri.delete(a),i.push(this.removeMatchingKeysForTargetId(e,c.targetId)),s++)}),P.waitFor(i).next(()=>s)}getTargetCount(e){return P.resolve(this.targetCount)}getTargetData(e,t){const r=this.ri.get(t)||null;return P.resolve(r)}addMatchingKeys(e,t,r){return this.si.$r(t,r),P.resolve()}removeMatchingKeys(e,t,r){this.si.Qr(t,r);const s=this.persistence.referenceDelegate,i=[];return s&&t.forEach(a=>{i.push(s.markPotentiallyOrphaned(e,a))}),P.waitFor(i)}removeMatchingKeysForTargetId(e,t){return this.si.Gr(t),P.resolve()}getMatchingKeysForTargetId(e,t){const r=this.si.jr(t);return P.resolve(r)}containsKey(e,t){return P.resolve(this.si.containsKey(t))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class tp{constructor(e,t){this._i={},this.overlays={},this.ai=new lo(0),this.ui=!1,this.ui=!0,this.ci=new dE,this.referenceDelegate=e(this),this.li=new gE(this),this.indexManager=new eE,this.remoteDocumentCache=function(s){return new pE(s)}(r=>this.referenceDelegate.hi(r)),this.serializer=new Xb(t),this.Pi=new uE(this.serializer)}start(){return Promise.resolve()}shutdown(){return this.ui=!1,Promise.resolve()}get started(){return this.ui}setDatabaseDeletedListener(){}setNetworkEnabled(){}getIndexManager(e){return this.indexManager}getDocumentOverlayCache(e){let t=this.overlays[e.toKey()];return t||(t=new hE,this.overlays[e.toKey()]=t),t}getMutationQueue(e,t){let r=this._i[e.toKey()];return r||(r=new fE(t,this.referenceDelegate),this._i[e.toKey()]=r),r}getGlobalsCache(){return this.ci}getTargetCache(){return this.li}getRemoteDocumentCache(){return this.remoteDocumentCache}getBundleCache(){return this.Pi}runTransaction(e,t,r){j("MemoryPersistence","Starting transaction:",e);const s=new yE(this.ai.next());return this.referenceDelegate.Ti(),r(s).next(i=>this.referenceDelegate.Ii(s).next(()=>i)).toPromise().then(i=>(s.raiseOnCommittedEvent(),i))}Ei(e,t){return P.or(Object.values(this._i).map(r=>()=>r.containsKey(e,t)))}}class yE extends jv{constructor(e){super(),this.currentSequenceNumber=e}}class Ec{constructor(e){this.persistence=e,this.Ri=new bc,this.Ai=null}static Vi(e){return new Ec(e)}get di(){if(this.Ai)return this.Ai;throw Z(60996)}addReference(e,t,r){return this.Ri.addReference(r,t),this.di.delete(r.toString()),P.resolve()}removeReference(e,t,r){return this.Ri.removeReference(r,t),this.di.add(r.toString()),P.resolve()}markPotentiallyOrphaned(e,t){return this.di.add(t.toString()),P.resolve()}removeTarget(e,t){this.Ri.Gr(t.targetId).forEach(s=>this.di.add(s.toString()));const r=this.persistence.getTargetCache();return r.getMatchingKeysForTargetId(e,t.targetId).next(s=>{s.forEach(i=>this.di.add(i.toString()))}).next(()=>r.removeTargetData(e,t))}Ti(){this.Ai=new Set}Ii(e){const t=this.persistence.getRemoteDocumentCache().newChangeBuffer();return P.forEach(this.di,r=>{const s=Y.fromPath(r);return this.mi(e,s).next(i=>{i||t.removeEntry(s,ne.min())})}).next(()=>(this.Ai=null,t.apply(e)))}updateLimboDocument(e,t){return this.mi(e,t).next(r=>{r?this.di.delete(t.toString()):this.di.add(t.toString())})}hi(e){return 0}mi(e,t){return P.or([()=>P.resolve(this.Ri.containsKey(t)),()=>this.persistence.getTargetCache().containsKey(e,t),()=>this.persistence.Ei(e,t)])}}class ji{constructor(e,t){this.persistence=e,this.fi=new Hn(r=>Hv(r.path),(r,s)=>r.isEqual(s)),this.garbageCollector=oE(this,t)}static Vi(e,t){return new ji(e,t)}Ti(){}Ii(e){return P.resolve()}forEachTarget(e,t){return this.persistence.getTargetCache().forEachTarget(e,t)}dr(e){const t=this.pr(e);return this.persistence.getTargetCache().getTargetCount(e).next(r=>t.next(s=>r+s))}pr(e){let t=0;return this.mr(e,r=>{t++}).next(()=>t)}mr(e,t){return P.forEach(this.fi,(r,s)=>this.wr(e,r,s).next(i=>i?P.resolve():t(s)))}removeTargets(e,t,r){return this.persistence.getTargetCache().removeTargets(e,t,r)}removeOrphanedDocuments(e,t){let r=0;const s=this.persistence.getRemoteDocumentCache(),i=s.newChangeBuffer();return s.ni(e,a=>this.wr(e,a,t).next(c=>{c||(r++,i.removeEntry(a,ne.min()))})).next(()=>i.apply(e)).next(()=>r)}markPotentiallyOrphaned(e,t){return this.fi.set(t,e.currentSequenceNumber),P.resolve()}removeTarget(e,t){const r=t.withSequenceNumber(e.currentSequenceNumber);return this.persistence.getTargetCache().updateTargetData(e,r)}addReference(e,t,r){return this.fi.set(r,e.currentSequenceNumber),P.resolve()}removeReference(e,t,r){return this.fi.set(r,e.currentSequenceNumber),P.resolve()}updateLimboDocument(e,t){return this.fi.set(t,e.currentSequenceNumber),P.resolve()}hi(e){let t=e.key.toString().length;return e.isFoundDocument()&&(t+=mi(e.data.value)),t}wr(e,t,r){return P.or([()=>this.persistence.Ei(e,t),()=>this.persistence.getTargetCache().containsKey(e,t),()=>{const s=this.fi.get(t);return P.resolve(s!==void 0&&s>r)}])}getCacheSize(e){return this.persistence.getRemoteDocumentCache().getSize(e)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ic{constructor(e,t,r,s){this.targetId=e,this.fromCache=t,this.Ts=r,this.Is=s}static Es(e,t){let r=ce(),s=ce();for(const i of t.docChanges)switch(i.type){case 0:r=r.add(i.doc.key);break;case 1:s=s.add(i.doc.key)}return new Ic(e,t.fromCache,r,s)}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class _E{constructor(){this._documentReadCount=0}get documentReadCount(){return this._documentReadCount}incrementDocumentReadCount(e){this._documentReadCount+=e}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class wE{constructor(){this.Rs=!1,this.As=!1,this.Vs=100,this.ds=function(){return Bg()?8:zv(Ke())>0?6:4}()}initialize(e,t){this.fs=e,this.indexManager=t,this.Rs=!0}getDocumentsMatchingQuery(e,t,r,s){const i={result:null};return this.gs(e,t).next(a=>{i.result=a}).next(()=>{if(!i.result)return this.ps(e,t,s,r).next(a=>{i.result=a})}).next(()=>{if(i.result)return;const a=new _E;return this.ys(e,t,a).next(c=>{if(i.result=c,this.As)return this.ws(e,t,a,c.size)})}).next(()=>i.result)}ws(e,t,r,s){return r.documentReadCount<this.Vs?(Zn()<=le.DEBUG&&j("QueryEngine","SDK will not create cache indexes for query:",er(t),"since it only creates cache indexes for collection contains","more than or equal to",this.Vs,"documents"),P.resolve()):(Zn()<=le.DEBUG&&j("QueryEngine","Query:",er(t),"scans",r.documentReadCount,"local documents and returns",s,"documents as results."),r.documentReadCount>this.ds*s?(Zn()<=le.DEBUG&&j("QueryEngine","The SDK decides to create cache indexes for query:",er(t),"as using cache indexes may help improve performance."),this.indexManager.createTargetIndexes(e,bt(t))):P.resolve())}gs(e,t){if(Gu(t))return P.resolve(null);let r=bt(t);return this.indexManager.getIndexType(e,r).next(s=>s===0?null:(t.limit!==null&&s===1&&(t=ka(t,null,"F"),r=bt(t)),this.indexManager.getDocumentsMatchingTarget(e,r).next(i=>{const a=ce(...i);return this.fs.getDocuments(e,a).next(c=>this.indexManager.getMinOffset(e,r).next(l=>{const h=this.Ss(t,c);return this.bs(t,h,a,l.readTime)?this.gs(e,ka(t,null,"F")):this.Ds(e,h,t,l)}))})))}ps(e,t,r,s){return Gu(t)||s.isEqual(ne.min())?P.resolve(null):this.fs.getDocuments(e,r).next(i=>{const a=this.Ss(t,i);return this.bs(t,a,r,s)?P.resolve(null):(Zn()<=le.DEBUG&&j("QueryEngine","Re-using previous result from %s to execute query: %s",s.toString(),er(t)),this.Ds(e,a,t,Fv(s,ys)).next(c=>c))})}Ss(e,t){let r=new Me(Nf(e));return t.forEach((s,i)=>{mo(e,i)&&(r=r.add(i))}),r}bs(e,t,r,s){if(e.limit===null)return!1;if(r.size!==t.size)return!0;const i=e.limitType==="F"?t.last():t.first();return!!i&&(i.hasPendingWrites||i.version.compareTo(s)>0)}ys(e,t,r){return Zn()<=le.DEBUG&&j("QueryEngine","Using full collection scan to execute query:",er(t)),this.fs.getDocumentsMatchingQuery(e,t,dn.min(),r)}Ds(e,t,r,s){return this.fs.getDocumentsMatchingQuery(e,r,s).next(i=>(t.forEach(a=>{i=i.insert(a.key,a)}),i))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Tc="LocalStore",vE=3e8;class bE{constructor(e,t,r,s){this.persistence=e,this.Cs=t,this.serializer=s,this.vs=new be(ae),this.Fs=new Hn(i=>pc(i),mc),this.Ms=new Map,this.xs=e.getRemoteDocumentCache(),this.li=e.getTargetCache(),this.Pi=e.getBundleCache(),this.Os(r)}Os(e){this.documentOverlayCache=this.persistence.getDocumentOverlayCache(e),this.indexManager=this.persistence.getIndexManager(e),this.mutationQueue=this.persistence.getMutationQueue(e,this.indexManager),this.localDocuments=new lE(this.xs,this.mutationQueue,this.documentOverlayCache,this.indexManager),this.xs.setIndexManager(this.indexManager),this.Cs.initialize(this.localDocuments,this.indexManager)}collectGarbage(e){return this.persistence.runTransaction("Collect garbage","readwrite-primary",t=>e.collect(t,this.vs))}}function EE(n,e,t,r){return new bE(n,e,t,r)}async function np(n,e){const t=re(n);return await t.persistence.runTransaction("Handle user change","readonly",r=>{let s;return t.mutationQueue.getAllMutationBatches(r).next(i=>(s=i,t.Os(e),t.mutationQueue.getAllMutationBatches(r))).next(i=>{const a=[],c=[];let l=ce();for(const h of s){a.push(h.batchId);for(const f of h.mutations)l=l.add(f.key)}for(const h of i){c.push(h.batchId);for(const f of h.mutations)l=l.add(f.key)}return t.localDocuments.getDocuments(r,l).next(h=>({Ns:h,removedBatchIds:a,addedBatchIds:c}))})})}function IE(n,e){const t=re(n);return t.persistence.runTransaction("Acknowledge batch","readwrite-primary",r=>{const s=e.batch.keys(),i=t.xs.newChangeBuffer({trackRemovals:!0});return function(c,l,h,f){const m=h.batch,E=m.keys();let S=P.resolve();return E.forEach(C=>{S=S.next(()=>f.getEntry(l,C)).next(k=>{const T=h.docVersions.get(C);me(T!==null,48541),k.version.compareTo(T)<0&&(m.applyToRemoteDocument(k,h),k.isValidDocument()&&(k.setReadTime(h.commitVersion),f.addEntry(k)))})}),S.next(()=>c.mutationQueue.removeMutationBatch(l,m))}(t,r,e,i).next(()=>i.apply(r)).next(()=>t.mutationQueue.performConsistencyCheck(r)).next(()=>t.documentOverlayCache.removeOverlaysForBatchId(r,s,e.batch.batchId)).next(()=>t.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(r,function(c){let l=ce();for(let h=0;h<c.mutationResults.length;++h)c.mutationResults[h].transformResults.length>0&&(l=l.add(c.batch.mutations[h].key));return l}(e))).next(()=>t.localDocuments.getDocuments(r,s))})}function rp(n){const e=re(n);return e.persistence.runTransaction("Get last remote snapshot version","readonly",t=>e.li.getLastRemoteSnapshotVersion(t))}function TE(n,e){const t=re(n),r=e.snapshotVersion;let s=t.vs;return t.persistence.runTransaction("Apply remote event","readwrite-primary",i=>{const a=t.xs.newChangeBuffer({trackRemovals:!0});s=t.vs;const c=[];e.targetChanges.forEach((f,m)=>{const E=s.get(m);if(!E)return;c.push(t.li.removeMatchingKeys(i,f.removedDocuments,m).next(()=>t.li.addMatchingKeys(i,f.addedDocuments,m)));let S=E.withSequenceNumber(i.currentSequenceNumber);e.targetMismatches.get(m)!==null?S=S.withResumeToken(je.EMPTY_BYTE_STRING,ne.min()).withLastLimboFreeSnapshotVersion(ne.min()):f.resumeToken.approximateByteSize()>0&&(S=S.withResumeToken(f.resumeToken,r)),s=s.insert(m,S),function(k,T,M){return k.resumeToken.approximateByteSize()===0||T.snapshotVersion.toMicroseconds()-k.snapshotVersion.toMicroseconds()>=vE?!0:M.addedDocuments.size+M.modifiedDocuments.size+M.removedDocuments.size>0}(E,S,f)&&c.push(t.li.updateTargetData(i,S))});let l=Bt(),h=ce();if(e.documentUpdates.forEach(f=>{e.resolvedLimboDocuments.has(f)&&c.push(t.persistence.referenceDelegate.updateLimboDocument(i,f))}),c.push(SE(i,a,e.documentUpdates).next(f=>{l=f.Bs,h=f.Ls})),!r.isEqual(ne.min())){const f=t.li.getLastRemoteSnapshotVersion(i).next(m=>t.li.setTargetsMetadata(i,i.currentSequenceNumber,r));c.push(f)}return P.waitFor(c).next(()=>a.apply(i)).next(()=>t.localDocuments.getLocalViewOfDocuments(i,l,h)).next(()=>l)}).then(i=>(t.vs=s,i))}function SE(n,e,t){let r=ce(),s=ce();return t.forEach(i=>r=r.add(i)),e.getEntries(n,r).next(i=>{let a=Bt();return t.forEach((c,l)=>{const h=i.get(c);l.isFoundDocument()!==h.isFoundDocument()&&(s=s.add(c)),l.isNoDocument()&&l.version.isEqual(ne.min())?(e.removeEntry(c,l.readTime),a=a.insert(c,l)):!h.isValidDocument()||l.version.compareTo(h.version)>0||l.version.compareTo(h.version)===0&&h.hasPendingWrites?(e.addEntry(l),a=a.insert(c,l)):j(Tc,"Ignoring outdated watch update for ",c,". Current version:",h.version," Watch version:",l.version)}),{Bs:a,Ls:s}})}function AE(n,e){const t=re(n);return t.persistence.runTransaction("Get next mutation batch","readonly",r=>(e===void 0&&(e=hc),t.mutationQueue.getNextMutationBatchAfterBatchId(r,e)))}function kE(n,e){const t=re(n);return t.persistence.runTransaction("Allocate target","readwrite",r=>{let s;return t.li.getTargetData(r,e).next(i=>i?(s=i,P.resolve(s)):t.li.allocateTargetId(r).next(a=>(s=new Ot(e,a,"TargetPurposeListen",r.currentSequenceNumber),t.li.addTargetData(r,s).next(()=>s))))}).then(r=>{const s=t.vs.get(r.targetId);return(s===null||r.snapshotVersion.compareTo(s.snapshotVersion)>0)&&(t.vs=t.vs.insert(r.targetId,r),t.Fs.set(e,r.targetId)),r})}async function Da(n,e,t){const r=re(n),s=r.vs.get(e),i=t?"readwrite":"readwrite-primary";try{t||await r.persistence.runTransaction("Release target",i,a=>r.persistence.referenceDelegate.removeTarget(a,s))}catch(a){if(!Ir(a))throw a;j(Tc,`Failed to update sequence numbers for target ${e}: ${a}`)}r.vs=r.vs.remove(e),r.Fs.delete(s.target)}function oh(n,e,t){const r=re(n);let s=ne.min(),i=ce();return r.persistence.runTransaction("Execute query","readwrite",a=>function(l,h,f){const m=re(l),E=m.Fs.get(f);return E!==void 0?P.resolve(m.vs.get(E)):m.li.getTargetData(h,f)}(r,a,bt(e)).next(c=>{if(c)return s=c.lastLimboFreeSnapshotVersion,r.li.getMatchingKeysForTargetId(a,c.targetId).next(l=>{i=l})}).next(()=>r.Cs.getDocumentsMatchingQuery(a,e,t?s:ne.min(),t?i:ce())).next(c=>(RE(r,fb(e),c),{documents:c,ks:i})))}function RE(n,e,t){let r=n.Ms.get(e)||ne.min();t.forEach((s,i)=>{i.readTime.compareTo(r)>0&&(r=i.readTime)}),n.Ms.set(e,r)}class ah{constructor(){this.activeTargetIds=wb()}Qs(e){this.activeTargetIds=this.activeTargetIds.add(e)}Gs(e){this.activeTargetIds=this.activeTargetIds.delete(e)}Ws(){const e={activeTargetIds:this.activeTargetIds.toArray(),updateTimeMs:Date.now()};return JSON.stringify(e)}}class CE{constructor(){this.vo=new ah,this.Fo={},this.onlineStateHandler=null,this.sequenceNumberHandler=null}addPendingMutation(e){}updateMutationState(e,t,r){}addLocalQueryTarget(e,t=!0){return t&&this.vo.Qs(e),this.Fo[e]||"not-current"}updateQueryState(e,t,r){this.Fo[e]=t}removeLocalQueryTarget(e){this.vo.Gs(e)}isLocalQueryTarget(e){return this.vo.activeTargetIds.has(e)}clearQueryState(e){delete this.Fo[e]}getAllActiveQueryTargets(){return this.vo.activeTargetIds}isActiveQueryTarget(e){return this.vo.activeTargetIds.has(e)}start(){return this.vo=new ah,Promise.resolve()}handleUserChange(e,t,r){}setOnlineState(e){}shutdown(){}writeSequenceNumber(e){}notifyBundleLoaded(e){}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class PE{Mo(e){}shutdown(){}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ch="ConnectivityMonitor";class lh{constructor(){this.xo=()=>this.Oo(),this.No=()=>this.Bo(),this.Lo=[],this.ko()}Mo(e){this.Lo.push(e)}shutdown(){window.removeEventListener("online",this.xo),window.removeEventListener("offline",this.No)}ko(){window.addEventListener("online",this.xo),window.addEventListener("offline",this.No)}Oo(){j(ch,"Network connectivity changed: AVAILABLE");for(const e of this.Lo)e(0)}Bo(){j(ch,"Network connectivity changed: UNAVAILABLE");for(const e of this.Lo)e(1)}static v(){return typeof window<"u"&&window.addEventListener!==void 0&&window.removeEventListener!==void 0}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let si=null;function Oa(){return si===null?si=function(){return 268435456+Math.round(2147483648*Math.random())}():si++,"0x"+si.toString(16)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Xo="RestConnection",NE={BatchGetDocuments:"batchGet",Commit:"commit",RunQuery:"runQuery",RunAggregationQuery:"runAggregationQuery",ExecutePipeline:"executePipeline"};class DE{get Ko(){return!1}constructor(e){this.databaseInfo=e,this.databaseId=e.databaseId;const t=e.ssl?"https":"http",r=encodeURIComponent(this.databaseId.projectId),s=encodeURIComponent(this.databaseId.database);this.qo=t+"://"+e.host,this.Uo=`projects/${r}/databases/${s}`,this.$o=this.databaseId.database===xi?`project_id=${r}`:`project_id=${r}&database_id=${s}`}Wo(e,t,r,s,i){const a=Oa(),c=this.Qo(e,t.toUriEncodedString());j(Xo,`Sending RPC '${e}' ${a}:`,c,r);const l={"google-cloud-resource-prefix":this.Uo,"x-goog-request-params":this.$o};this.Go(l,s,i);const{host:h}=new URL(c),f=Cs(h);return this.zo(e,c,l,r,f).then(m=>(j(Xo,`Received RPC '${e}' ${a}: `,m),m),m=>{throw Bn(Xo,`RPC '${e}' ${a} failed with error: `,m,"url: ",c,"request:",r),m})}jo(e,t,r,s,i,a){return this.Wo(e,t,r,s,i)}Go(e,t,r){e["X-Goog-Api-Client"]=function(){return"gl-js/ fire/"+br}(),e["Content-Type"]="text/plain",this.databaseInfo.appId&&(e["X-Firebase-GMPID"]=this.databaseInfo.appId),t&&t.headers.forEach((s,i)=>e[i]=s),r&&r.headers.forEach((s,i)=>e[i]=s)}Qo(e,t){const r=NE[e];let s=`${this.qo}/v1/${t}:${r}`;return this.databaseInfo.apiKey&&(s=`${s}?key=${encodeURIComponent(this.databaseInfo.apiKey)}`),s}terminate(){}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class OE{constructor(e){this.Jo=e.Jo,this.Ho=e.Ho}Zo(e){this.Xo=e}Yo(e){this.e_=e}t_(e){this.n_=e}onMessage(e){this.r_=e}close(){this.Ho()}send(e){this.Jo(e)}i_(){this.Xo()}s_(){this.e_()}o_(e){this.n_(e)}__(e){this.r_(e)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const qe="WebChannelConnection",qr=(n,e,t)=>{n.listen(e,r=>{try{t(r)}catch(s){setTimeout(()=>{throw s},0)}})};class lr extends DE{constructor(e){super(e),this.a_=[],this.forceLongPolling=e.forceLongPolling,this.autoDetectLongPolling=e.autoDetectLongPolling,this.useFetchStreams=e.useFetchStreams,this.longPollingOptions=e.longPollingOptions}static u_(){if(!lr.c_){const e=lf();qr(e,cf.STAT_EVENT,t=>{t.stat===ba.PROXY?j(qe,"STAT_EVENT: detected buffering proxy"):t.stat===ba.NOPROXY&&j(qe,"STAT_EVENT: detected no buffering proxy")}),lr.c_=!0}}zo(e,t,r,s,i){const a=Oa();return new Promise((c,l)=>{const h=new of;h.setWithCredentials(!0),h.listenOnce(af.COMPLETE,()=>{try{switch(h.getLastErrorCode()){case pi.NO_ERROR:const m=h.getResponseJson();j(qe,`XHR for RPC '${e}' ${a} received:`,JSON.stringify(m)),c(m);break;case pi.TIMEOUT:j(qe,`RPC '${e}' ${a} timed out`),l(new K(D.DEADLINE_EXCEEDED,"Request time out"));break;case pi.HTTP_ERROR:const E=h.getStatus();if(j(qe,`RPC '${e}' ${a} failed with status:`,E,"response text:",h.getResponseText()),E>0){let S=h.getResponseJson();Array.isArray(S)&&(S=S[0]);const C=S?.error;if(C&&C.status&&C.message){const k=function(M){const U=M.toLowerCase().replace(/_/g,"-");return Object.values(D).indexOf(U)>=0?U:D.UNKNOWN}(C.status);l(new K(k,C.message))}else l(new K(D.UNKNOWN,"Server responded with status "+h.getStatus()))}else l(new K(D.UNAVAILABLE,"Connection failed."));break;default:Z(9055,{l_:e,streamId:a,h_:h.getLastErrorCode(),P_:h.getLastError()})}}finally{j(qe,`RPC '${e}' ${a} completed.`)}});const f=JSON.stringify(s);j(qe,`RPC '${e}' ${a} sending request:`,s),h.send(t,"POST",f,r,15)})}T_(e,t,r){const s=Oa(),i=[this.qo,"/","google.firestore.v1.Firestore","/",e,"/channel"],a=this.createWebChannelTransport(),c={httpSessionIdParam:"gsessionid",initMessageHeaders:{},messageUrlParams:{database:`projects/${this.databaseId.projectId}/databases/${this.databaseId.database}`},sendRawJson:!0,supportsCrossDomainXhr:!0,internalChannelParams:{forwardChannelRequestTimeoutMs:6e5},forceLongPolling:this.forceLongPolling,detectBufferingProxy:this.autoDetectLongPolling},l=this.longPollingOptions.timeoutSeconds;l!==void 0&&(c.longPollingTimeout=Math.round(1e3*l)),this.useFetchStreams&&(c.useFetchStreams=!0),this.Go(c.initMessageHeaders,t,r),c.encodeInitMessageHeaders=!0;const h=i.join("");j(qe,`Creating RPC '${e}' stream ${s}: ${h}`,c);const f=a.createWebChannel(h,c);this.I_(f);let m=!1,E=!1;const S=new OE({Jo:C=>{E?j(qe,`Not sending because RPC '${e}' stream ${s} is closed:`,C):(m||(j(qe,`Opening RPC '${e}' stream ${s} transport.`),f.open(),m=!0),j(qe,`RPC '${e}' stream ${s} sending:`,C),f.send(C))},Ho:()=>f.close()});return qr(f,Yr.EventType.OPEN,()=>{E||(j(qe,`RPC '${e}' stream ${s} transport opened.`),S.i_())}),qr(f,Yr.EventType.CLOSE,()=>{E||(E=!0,j(qe,`RPC '${e}' stream ${s} transport closed`),S.o_(),this.E_(f))}),qr(f,Yr.EventType.ERROR,C=>{E||(E=!0,Bn(qe,`RPC '${e}' stream ${s} transport errored. Name:`,C.name,"Message:",C.message),S.o_(new K(D.UNAVAILABLE,"The operation could not be completed")))}),qr(f,Yr.EventType.MESSAGE,C=>{if(!E){const k=C.data[0];me(!!k,16349);const T=k,M=T?.error||T[0]?.error;if(M){j(qe,`RPC '${e}' stream ${s} received error:`,M);const U=M.status;let O=function(V){const _=ke[V];if(_!==void 0)return zf(_)}(U),N=M.message;U==="NOT_FOUND"&&N.includes("database")&&N.includes("does not exist")&&N.includes(this.databaseId.database)&&Bn(`Database '${this.databaseId.database}' not found. Please check your project configuration.`),O===void 0&&(O=D.INTERNAL,N="Unknown error status: "+U+" with message "+M.message),E=!0,S.o_(new K(O,N)),f.close()}else j(qe,`RPC '${e}' stream ${s} received:`,k),S.__(k)}}),lr.u_(),setTimeout(()=>{S.s_()},0),S}terminate(){this.a_.forEach(e=>e.close()),this.a_=[]}I_(e){this.a_.push(e)}E_(e){this.a_=this.a_.filter(t=>t===e)}Go(e,t,r){super.Go(e,t,r),this.databaseInfo.apiKey&&(e["x-goog-api-key"]=this.databaseInfo.apiKey)}createWebChannelTransport(){return uf()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ME(n){return new lr(n)}function Zo(){return typeof document<"u"?document:null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function _o(n){return new Fb(n,!0)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */lr.c_=!1;class sp{constructor(e,t,r=1e3,s=1.5,i=6e4){this.Ci=e,this.timerId=t,this.R_=r,this.A_=s,this.V_=i,this.d_=0,this.m_=null,this.f_=Date.now(),this.reset()}reset(){this.d_=0}g_(){this.d_=this.V_}p_(e){this.cancel();const t=Math.floor(this.d_+this.y_()),r=Math.max(0,Date.now()-this.f_),s=Math.max(0,t-r);s>0&&j("ExponentialBackoff",`Backing off for ${s} ms (base delay: ${this.d_} ms, delay with jitter: ${t} ms, last attempt: ${r} ms ago)`),this.m_=this.Ci.enqueueAfterDelay(this.timerId,s,()=>(this.f_=Date.now(),e())),this.d_*=this.A_,this.d_<this.R_&&(this.d_=this.R_),this.d_>this.V_&&(this.d_=this.V_)}w_(){this.m_!==null&&(this.m_.skipDelay(),this.m_=null)}cancel(){this.m_!==null&&(this.m_.cancel(),this.m_=null)}y_(){return(Math.random()-.5)*this.d_}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const uh="PersistentStream";class ip{constructor(e,t,r,s,i,a,c,l){this.Ci=e,this.S_=r,this.b_=s,this.connection=i,this.authCredentialsProvider=a,this.appCheckCredentialsProvider=c,this.listener=l,this.state=0,this.D_=0,this.C_=null,this.v_=null,this.stream=null,this.F_=0,this.M_=new sp(e,t)}x_(){return this.state===1||this.state===5||this.O_()}O_(){return this.state===2||this.state===3}start(){this.F_=0,this.state!==4?this.auth():this.N_()}async stop(){this.x_()&&await this.close(0)}B_(){this.state=0,this.M_.reset()}L_(){this.O_()&&this.C_===null&&(this.C_=this.Ci.enqueueAfterDelay(this.S_,6e4,()=>this.k_()))}K_(e){this.q_(),this.stream.send(e)}async k_(){if(this.O_())return this.close(0)}q_(){this.C_&&(this.C_.cancel(),this.C_=null)}U_(){this.v_&&(this.v_.cancel(),this.v_=null)}async close(e,t){this.q_(),this.U_(),this.M_.cancel(),this.D_++,e!==4?this.M_.reset():t&&t.code===D.RESOURCE_EXHAUSTED?(Ut(t.toString()),Ut("Using maximum backoff delay to prevent overloading the backend."),this.M_.g_()):t&&t.code===D.UNAUTHENTICATED&&this.state!==3&&(this.authCredentialsProvider.invalidateToken(),this.appCheckCredentialsProvider.invalidateToken()),this.stream!==null&&(this.W_(),this.stream.close(),this.stream=null),this.state=e,await this.listener.t_(t)}W_(){}auth(){this.state=1;const e=this.Q_(this.D_),t=this.D_;Promise.all([this.authCredentialsProvider.getToken(),this.appCheckCredentialsProvider.getToken()]).then(([r,s])=>{this.D_===t&&this.G_(r,s)},r=>{e(()=>{const s=new K(D.UNKNOWN,"Fetching auth token failed: "+r.message);return this.z_(s)})})}G_(e,t){const r=this.Q_(this.D_);this.stream=this.j_(e,t),this.stream.Zo(()=>{r(()=>this.listener.Zo())}),this.stream.Yo(()=>{r(()=>(this.state=2,this.v_=this.Ci.enqueueAfterDelay(this.b_,1e4,()=>(this.O_()&&(this.state=3),Promise.resolve())),this.listener.Yo()))}),this.stream.t_(s=>{r(()=>this.z_(s))}),this.stream.onMessage(s=>{r(()=>++this.F_==1?this.J_(s):this.onNext(s))})}N_(){this.state=5,this.M_.p_(async()=>{this.state=0,this.start()})}z_(e){return j(uh,`close with error: ${e}`),this.stream=null,this.close(4,e)}Q_(e){return t=>{this.Ci.enqueueAndForget(()=>this.D_===e?t():(j(uh,"stream callback skipped by getCloseGuardedDispatcher."),Promise.resolve()))}}}class xE extends ip{constructor(e,t,r,s,i,a){super(e,"listen_stream_connection_backoff","listen_stream_idle","health_check_timeout",t,r,s,a),this.serializer=i}j_(e,t){return this.connection.T_("Listen",e,t)}J_(e){return this.onNext(e)}onNext(e){this.M_.reset();const t=$b(this.serializer,e),r=function(i){if(!("targetChange"in i))return ne.min();const a=i.targetChange;return a.targetIds&&a.targetIds.length?ne.min():a.readTime?Et(a.readTime):ne.min()}(e);return this.listener.H_(t,r)}Z_(e){const t={};t.database=Na(this.serializer),t.addTarget=function(i,a){let c;const l=a.target;if(c=Aa(l)?{documents:qb(i,l)}:{query:Hb(i,l).ft},c.targetId=a.targetId,a.resumeToken.approximateByteSize()>0){c.resumeToken=Wf(i,a.resumeToken);const h=Ra(i,a.expectedCount);h!==null&&(c.expectedCount=h)}else if(a.snapshotVersion.compareTo(ne.min())>0){c.readTime=$i(i,a.snapshotVersion.toTimestamp());const h=Ra(i,a.expectedCount);h!==null&&(c.expectedCount=h)}return c}(this.serializer,e);const r=Gb(this.serializer,e);r&&(t.labels=r),this.K_(t)}X_(e){const t={};t.database=Na(this.serializer),t.removeTarget=e,this.K_(t)}}class VE extends ip{constructor(e,t,r,s,i,a){super(e,"write_stream_connection_backoff","write_stream_idle","health_check_timeout",t,r,s,a),this.serializer=i}get Y_(){return this.F_>0}start(){this.lastStreamToken=void 0,super.start()}W_(){this.Y_&&this.ea([])}j_(e,t){return this.connection.T_("Write",e,t)}J_(e){return me(!!e.streamToken,31322),this.lastStreamToken=e.streamToken,me(!e.writeResults||e.writeResults.length===0,55816),this.listener.ta()}onNext(e){me(!!e.streamToken,12678),this.lastStreamToken=e.streamToken,this.M_.reset();const t=zb(e.writeResults,e.commitTime),r=Et(e.commitTime);return this.listener.na(r,t)}ra(){const e={};e.database=Na(this.serializer),this.K_(e)}ea(e){const t={streamToken:this.lastStreamToken,writes:e.map(r=>jb(this.serializer,r))};this.K_(t)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class LE{}class FE extends LE{constructor(e,t,r,s){super(),this.authCredentials=e,this.appCheckCredentials=t,this.connection=r,this.serializer=s,this.ia=!1}sa(){if(this.ia)throw new K(D.FAILED_PRECONDITION,"The client has already been terminated.")}Wo(e,t,r,s){return this.sa(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then(([i,a])=>this.connection.Wo(e,Ca(t,r),s,i,a)).catch(i=>{throw i.name==="FirebaseError"?(i.code===D.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),i):new K(D.UNKNOWN,i.toString())})}jo(e,t,r,s,i){return this.sa(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then(([a,c])=>this.connection.jo(e,Ca(t,r),s,a,c,i)).catch(a=>{throw a.name==="FirebaseError"?(a.code===D.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),a):new K(D.UNKNOWN,a.toString())})}terminate(){this.ia=!0,this.connection.terminate()}}function UE(n,e,t,r){return new FE(n,e,t,r)}class BE{constructor(e,t){this.asyncQueue=e,this.onlineStateHandler=t,this.state="Unknown",this.oa=0,this._a=null,this.aa=!0}ua(){this.oa===0&&(this.ca("Unknown"),this._a=this.asyncQueue.enqueueAfterDelay("online_state_timeout",1e4,()=>(this._a=null,this.la("Backend didn't respond within 10 seconds."),this.ca("Offline"),Promise.resolve())))}ha(e){this.state==="Online"?this.ca("Unknown"):(this.oa++,this.oa>=1&&(this.Pa(),this.la(`Connection failed 1 times. Most recent error: ${e.toString()}`),this.ca("Offline")))}set(e){this.Pa(),this.oa=0,e==="Online"&&(this.aa=!1),this.ca(e)}ca(e){e!==this.state&&(this.state=e,this.onlineStateHandler(e))}la(e){const t=`Could not reach Cloud Firestore backend. ${e}
This typically indicates that your device does not have a healthy Internet connection at the moment. The client will operate in offline mode until it is able to successfully connect to the backend.`;this.aa?(Ut(t),this.aa=!1):j("OnlineStateTracker",t)}Pa(){this._a!==null&&(this._a.cancel(),this._a=null)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const At="RemoteStore";class $E{constructor(e,t,r,s,i){this.localStore=e,this.datastore=t,this.asyncQueue=r,this.remoteSyncer={},this.Ta=[],this.Ia=new Map,this.Ea=new Map,this.Ra=new Map,this.Aa=new gn(1e3),this.Va=new gn(1001),this.da=new Set,this.ma=[],this.fa=i,this.fa.Mo(a=>{r.enqueueAndForget(async()=>{Gn(this)&&(j(At,"Restarting streams for network reachability change."),await async function(l){const h=re(l);h.da.add(4),await Us(h),h.ga.set("Unknown"),h.da.delete(4),await wo(h)}(this))})}),this.ga=new BE(r,s)}}async function wo(n){if(Gn(n))for(const e of n.ma)await e(!0)}async function Us(n){for(const e of n.ma)await e(!1)}function Ma(n,e){return n.Ea.get(e)||void 0}function op(n,e){const t=re(n),r=Ma(t,e.targetId);if(r!==void 0&&t.Ia.has(r))return;const s=function(c,l){const h=Ma(c,l);h!==void 0&&c.Ra.delete(h);const f=function(E,S){return S%2!=0?E.Va.next():E.Aa.next()}(c,l);return c.Ea.set(l,f),c.Ra.set(f,l),f}(t,e.targetId);j(At,"remoteStoreListen mapping SDK target ID to remote",e.targetId,s);const i=new Ot(e.target,s,e.purpose,e.sequenceNumber,e.snapshotVersion,e.lastLimboFreeSnapshotVersion,e.resumeToken);t.Ia.set(s,i),Rc(t)?kc(t):Tr(t).O_()&&Ac(t,i)}function Sc(n,e){const t=re(n),r=Tr(t),s=Ma(t,e);j(At,"remoteStoreUnlisten removing mapping of SDK target ID to remote",e,s),t.Ia.delete(s),t.Ea.delete(e),t.Ra.delete(s),r.O_()&&ap(t,s),t.Ia.size===0&&(r.O_()?r.L_():Gn(t)&&t.ga.set("Unknown"))}function Ac(n,e){if(n.pa.$e(e.targetId),e.resumeToken.approximateByteSize()>0||e.snapshotVersion.compareTo(ne.min())>0){const t=n.Ra.get(e.targetId);if(t===void 0)return void j(At,"SDK target ID not found for remote ID: "+e.targetId);const r=n.remoteSyncer.getRemoteKeysForTarget(t).size;e=e.withExpectedCount(r)}Tr(n).Z_(e)}function ap(n,e){n.pa.$e(e),Tr(n).X_(e)}function kc(n){n.pa=new Mb({getRemoteKeysForTarget:e=>{const t=n.Ra.get(e);return t!==void 0?n.remoteSyncer.getRemoteKeysForTarget(t):ce()},At:e=>n.Ia.get(e)||null,ht:()=>n.datastore.serializer.databaseId}),Tr(n).start(),n.ga.ua()}function Rc(n){return Gn(n)&&!Tr(n).x_()&&n.Ia.size>0}function Gn(n){return re(n).da.size===0}function cp(n){n.pa=void 0}async function jE(n){n.ga.set("Online")}async function zE(n){n.Ia.forEach((e,t)=>{Ac(n,e)})}async function qE(n,e){cp(n),Rc(n)?(n.ga.ha(e),kc(n)):n.ga.set("Unknown")}async function HE(n,e,t){if(n.ga.set("Online"),e instanceof Hf&&e.state===2&&e.cause)try{await async function(s,i){const a=i.cause;for(const c of i.targetIds){if(s.Ia.has(c)){const l=s.Ra.get(c);l!==void 0&&(await s.remoteSyncer.rejectListen(l,a),s.Ea.delete(l),s.Ra.delete(c)),s.Ia.delete(c)}s.pa.removeTarget(c)}}(n,e)}catch(r){j(At,"Failed to remove targets %s: %s ",e.targetIds.join(","),r),await zi(n,r)}else if(e instanceof _i?n.pa.Xe(e):e instanceof qf?n.pa.st(e):n.pa.tt(e),!t.isEqual(ne.min()))try{const r=await rp(n.localStore);t.compareTo(r)>=0&&await function(i,a){const c=i.pa.Tt(a);c.targetChanges.forEach((h,f)=>{if(h.resumeToken.approximateByteSize()>0){const m=i.Ia.get(f);m&&i.Ia.set(f,m.withResumeToken(h.resumeToken,a))}}),c.targetMismatches.forEach((h,f)=>{const m=i.Ia.get(h);if(!m)return;i.Ia.set(h,m.withResumeToken(je.EMPTY_BYTE_STRING,m.snapshotVersion)),ap(i,h);const E=new Ot(m.target,h,f,m.sequenceNumber);Ac(i,E)});const l=function(f,m){const E=new Map;m.targetChanges.forEach((C,k)=>{const T=f.Ra.get(k);T!==void 0&&E.set(T,C)});let S=new be(ae);return m.targetMismatches.forEach((C,k)=>{const T=f.Ra.get(C);T!==void 0&&(S=S.insert(T,k))}),new Ls(m.snapshotVersion,E,S,m.documentUpdates,m.resolvedLimboDocuments)}(i,c);return i.remoteSyncer.applyRemoteEvent(l)}(n,t)}catch(r){j(At,"Failed to raise snapshot:",r),await zi(n,r)}}async function zi(n,e,t){if(!Ir(e))throw e;n.da.add(1),await Us(n),n.ga.set("Offline"),t||(t=()=>rp(n.localStore)),n.asyncQueue.enqueueRetryable(async()=>{j(At,"Retrying IndexedDB access"),await t(),n.da.delete(1),await wo(n)})}function lp(n,e){return e().catch(t=>zi(n,t,e))}async function vo(n){const e=re(n),t=yn(e);let r=e.Ta.length>0?e.Ta[e.Ta.length-1].batchId:hc;for(;WE(e);)try{const s=await AE(e.localStore,r);if(s===null){e.Ta.length===0&&t.L_();break}r=s.batchId,GE(e,s)}catch(s){await zi(e,s)}up(e)&&hp(e)}function WE(n){return Gn(n)&&n.Ta.length<10}function GE(n,e){n.Ta.push(e);const t=yn(n);t.O_()&&t.Y_&&t.ea(e.mutations)}function up(n){return Gn(n)&&!yn(n).x_()&&n.Ta.length>0}function hp(n){yn(n).start()}async function KE(n){yn(n).ra()}async function JE(n){const e=yn(n);for(const t of n.Ta)e.ea(t.mutations)}async function YE(n,e,t){const r=n.Ta.shift(),s=_c.from(r,e,t);await lp(n,()=>n.remoteSyncer.applySuccessfulWrite(s)),await vo(n)}async function QE(n,e){e&&yn(n).Y_&&await async function(r,s){if(function(a){return Nb(a)&&a!==D.ABORTED}(s.code)){const i=r.Ta.shift();yn(r).B_(),await lp(r,()=>r.remoteSyncer.rejectFailedWrite(i.batchId,s)),await vo(r)}}(n,e),up(n)&&hp(n)}async function hh(n,e){const t=re(n);t.asyncQueue.verifyOperationInProgress(),j(At,"RemoteStore received new credentials");const r=Gn(t);t.da.add(3),await Us(t),r&&t.ga.set("Unknown"),await t.remoteSyncer.handleCredentialChange(e),t.da.delete(3),await wo(t)}async function XE(n,e){const t=re(n);e?(t.da.delete(2),await wo(t)):e||(t.da.add(2),await Us(t),t.ga.set("Unknown"))}function Tr(n){return n.ya||(n.ya=function(t,r,s){const i=re(t);return i.sa(),new xE(r,i.connection,i.authCredentials,i.appCheckCredentials,i.serializer,s)}(n.datastore,n.asyncQueue,{Zo:jE.bind(null,n),Yo:zE.bind(null,n),t_:qE.bind(null,n),H_:HE.bind(null,n)}),n.ma.push(async e=>{e?(n.ya.B_(),Rc(n)?kc(n):n.ga.set("Unknown")):(await n.ya.stop(),cp(n))})),n.ya}function yn(n){return n.wa||(n.wa=function(t,r,s){const i=re(t);return i.sa(),new VE(r,i.connection,i.authCredentials,i.appCheckCredentials,i.serializer,s)}(n.datastore,n.asyncQueue,{Zo:()=>Promise.resolve(),Yo:KE.bind(null,n),t_:QE.bind(null,n),ta:JE.bind(null,n),na:YE.bind(null,n)}),n.ma.push(async e=>{e?(n.wa.B_(),await vo(n)):(await n.wa.stop(),n.Ta.length>0&&(j(At,`Stopping write stream with ${n.Ta.length} pending writes`),n.Ta=[]))})),n.wa}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Cc{constructor(e,t,r,s,i){this.asyncQueue=e,this.timerId=t,this.targetTimeMs=r,this.op=s,this.removalCallback=i,this.deferred=new ln,this.then=this.deferred.promise.then.bind(this.deferred.promise),this.deferred.promise.catch(a=>{})}get promise(){return this.deferred.promise}static createAndSchedule(e,t,r,s,i){const a=Date.now()+r,c=new Cc(e,t,a,s,i);return c.start(r),c}start(e){this.timerHandle=setTimeout(()=>this.handleDelayElapsed(),e)}skipDelay(){return this.handleDelayElapsed()}cancel(e){this.timerHandle!==null&&(this.clearTimeout(),this.deferred.reject(new K(D.CANCELLED,"Operation cancelled"+(e?": "+e:""))))}handleDelayElapsed(){this.asyncQueue.enqueueAndForget(()=>this.timerHandle!==null?(this.clearTimeout(),this.op().then(e=>this.deferred.resolve(e))):Promise.resolve())}clearTimeout(){this.timerHandle!==null&&(this.removalCallback(this),clearTimeout(this.timerHandle),this.timerHandle=null)}}function Pc(n,e){if(Ut("AsyncQueue",`${e}: ${n}`),Ir(n))return new K(D.UNAVAILABLE,`${e}: ${n}`);throw n}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ur{static emptySet(e){return new ur(e.comparator)}constructor(e){this.comparator=e?(t,r)=>e(t,r)||Y.comparator(t.key,r.key):(t,r)=>Y.comparator(t.key,r.key),this.keyedMap=Qr(),this.sortedSet=new be(this.comparator)}has(e){return this.keyedMap.get(e)!=null}get(e){return this.keyedMap.get(e)}first(){return this.sortedSet.minKey()}last(){return this.sortedSet.maxKey()}isEmpty(){return this.sortedSet.isEmpty()}indexOf(e){const t=this.keyedMap.get(e);return t?this.sortedSet.indexOf(t):-1}get size(){return this.sortedSet.size}forEach(e){this.sortedSet.inorderTraversal((t,r)=>(e(t),!1))}add(e){const t=this.delete(e.key);return t.copy(t.keyedMap.insert(e.key,e),t.sortedSet.insert(e,null))}delete(e){const t=this.get(e);return t?this.copy(this.keyedMap.remove(e),this.sortedSet.remove(t)):this}isEqual(e){if(!(e instanceof ur)||this.size!==e.size)return!1;const t=this.sortedSet.getIterator(),r=e.sortedSet.getIterator();for(;t.hasNext();){const s=t.getNext().key,i=r.getNext().key;if(!s.isEqual(i))return!1}return!0}toString(){const e=[];return this.forEach(t=>{e.push(t.toString())}),e.length===0?"DocumentSet ()":`DocumentSet (
  `+e.join(`  
`)+`
)`}copy(e,t){const r=new ur;return r.comparator=this.comparator,r.keyedMap=e,r.sortedSet=t,r}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class dh{constructor(){this.Sa=new be(Y.comparator)}track(e){const t=e.doc.key,r=this.Sa.get(t);r?e.type!==0&&r.type===3?this.Sa=this.Sa.insert(t,e):e.type===3&&r.type!==1?this.Sa=this.Sa.insert(t,{type:r.type,doc:e.doc}):e.type===2&&r.type===2?this.Sa=this.Sa.insert(t,{type:2,doc:e.doc}):e.type===2&&r.type===0?this.Sa=this.Sa.insert(t,{type:0,doc:e.doc}):e.type===1&&r.type===0?this.Sa=this.Sa.remove(t):e.type===1&&r.type===2?this.Sa=this.Sa.insert(t,{type:1,doc:r.doc}):e.type===0&&r.type===1?this.Sa=this.Sa.insert(t,{type:2,doc:e.doc}):Z(63341,{Vt:e,ba:r}):this.Sa=this.Sa.insert(t,e)}Da(){const e=[];return this.Sa.inorderTraversal((t,r)=>{e.push(r)}),e}}class _r{constructor(e,t,r,s,i,a,c,l,h){this.query=e,this.docs=t,this.oldDocs=r,this.docChanges=s,this.mutatedKeys=i,this.fromCache=a,this.syncStateChanged=c,this.excludesMetadataChanges=l,this.hasCachedResults=h}static fromInitialDocuments(e,t,r,s,i){const a=[];return t.forEach(c=>{a.push({type:0,doc:c})}),new _r(e,t,ur.emptySet(t),a,r,s,!0,!1,i)}get hasPendingWrites(){return!this.mutatedKeys.isEmpty()}isEqual(e){if(!(this.fromCache===e.fromCache&&this.hasCachedResults===e.hasCachedResults&&this.syncStateChanged===e.syncStateChanged&&this.mutatedKeys.isEqual(e.mutatedKeys)&&po(this.query,e.query)&&this.docs.isEqual(e.docs)&&this.oldDocs.isEqual(e.oldDocs)))return!1;const t=this.docChanges,r=e.docChanges;if(t.length!==r.length)return!1;for(let s=0;s<t.length;s++)if(t[s].type!==r[s].type||!t[s].doc.isEqual(r[s].doc))return!1;return!0}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ZE{constructor(){this.Ca=void 0,this.va=[]}Fa(){return this.va.some(e=>e.Ma())}}class eI{constructor(){this.queries=fh(),this.onlineState="Unknown",this.xa=new Set}terminate(){(function(t,r){const s=re(t),i=s.queries;s.queries=fh(),i.forEach((a,c)=>{for(const l of c.va)l.onError(r)})})(this,new K(D.ABORTED,"Firestore shutting down"))}}function fh(){return new Hn(n=>Pf(n),po)}async function tI(n,e){const t=re(n);let r=3;const s=e.query;let i=t.queries.get(s);i?!i.Fa()&&e.Ma()&&(r=2):(i=new ZE,r=e.Ma()?0:1);try{switch(r){case 0:i.Ca=await t.onListen(s,!0);break;case 1:i.Ca=await t.onListen(s,!1);break;case 2:await t.onFirstRemoteStoreListen(s)}}catch(a){const c=Pc(a,`Initialization of query '${er(e.query)}' failed`);return void e.onError(c)}t.queries.set(s,i),i.va.push(e),e.Oa(t.onlineState),i.Ca&&e.Na(i.Ca)&&Nc(t)}async function nI(n,e){const t=re(n),r=e.query;let s=3;const i=t.queries.get(r);if(i){const a=i.va.indexOf(e);a>=0&&(i.va.splice(a,1),i.va.length===0?s=e.Ma()?0:1:!i.Fa()&&e.Ma()&&(s=2))}switch(s){case 0:return t.queries.delete(r),t.onUnlisten(r,!0);case 1:return t.queries.delete(r),t.onUnlisten(r,!1);case 2:return t.onLastRemoteStoreUnlisten(r);default:return}}function rI(n,e){const t=re(n);let r=!1;for(const s of e){const i=s.query,a=t.queries.get(i);if(a){for(const c of a.va)c.Na(s)&&(r=!0);a.Ca=s}}r&&Nc(t)}function sI(n,e,t){const r=re(n),s=r.queries.get(e);if(s)for(const i of s.va)i.onError(t);r.queries.delete(e)}function Nc(n){n.xa.forEach(e=>{e.next()})}var xa,ph;(ph=xa||(xa={})).Ba="default",ph.Cache="cache";class iI{constructor(e,t,r){this.query=e,this.La=t,this.ka=!1,this.Ka=null,this.onlineState="Unknown",this.options=r||{}}Na(e){if(!this.options.includeMetadataChanges){const r=[];for(const s of e.docChanges)s.type!==3&&r.push(s);e=new _r(e.query,e.docs,e.oldDocs,r,e.mutatedKeys,e.fromCache,e.syncStateChanged,!0,e.hasCachedResults)}let t=!1;return this.ka?this.qa(e)&&(this.La.next(e),t=!0):this.Ua(e,this.onlineState)&&(this.$a(e),t=!0),this.Ka=e,t}onError(e){this.La.error(e)}Oa(e){this.onlineState=e;let t=!1;return this.Ka&&!this.ka&&this.Ua(this.Ka,e)&&(this.$a(this.Ka),t=!0),t}Ua(e,t){if(!e.fromCache||!this.Ma())return!0;const r=t!=="Offline";return(!this.options.Wa||!r)&&(!e.docs.isEmpty()||e.hasCachedResults||t==="Offline")}qa(e){if(e.docChanges.length>0)return!0;const t=this.Ka&&this.Ka.hasPendingWrites!==e.hasPendingWrites;return!(!e.syncStateChanged&&!t)&&this.options.includeMetadataChanges===!0}$a(e){e=_r.fromInitialDocuments(e.query,e.docs,e.mutatedKeys,e.fromCache,e.hasCachedResults),this.ka=!0,this.La.next(e)}Ma(){return this.options.source!==xa.Cache}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class dp{constructor(e){this.key=e}}class fp{constructor(e){this.key=e}}class oI{constructor(e,t){this.query=e,this.tu=t,this.nu=null,this.hasCachedResults=!1,this.current=!1,this.ru=ce(),this.mutatedKeys=ce(),this.iu=Nf(e),this.su=new ur(this.iu)}get ou(){return this.tu}_u(e,t){const r=t?t.au:new dh,s=t?t.su:this.su;let i=t?t.mutatedKeys:this.mutatedKeys,a=s,c=!1;const l=this.query.limitType==="F"&&s.size===this.query.limit?s.last():null,h=this.query.limitType==="L"&&s.size===this.query.limit?s.first():null;if(e.inorderTraversal((f,m)=>{const E=s.get(f),S=mo(this.query,m)?m:null,C=!!E&&this.mutatedKeys.has(E.key),k=!!S&&(S.hasLocalMutations||this.mutatedKeys.has(S.key)&&S.hasCommittedMutations);let T=!1;E&&S?E.data.isEqual(S.data)?C!==k&&(r.track({type:3,doc:S}),T=!0):this.uu(E,S)||(r.track({type:2,doc:S}),T=!0,(l&&this.iu(S,l)>0||h&&this.iu(S,h)<0)&&(c=!0)):!E&&S?(r.track({type:0,doc:S}),T=!0):E&&!S&&(r.track({type:1,doc:E}),T=!0,(l||h)&&(c=!0)),T&&(S?(a=a.add(S),i=k?i.add(f):i.delete(f)):(a=a.delete(f),i=i.delete(f)))}),this.query.limit!==null)for(;a.size>this.query.limit;){const f=this.query.limitType==="F"?a.last():a.first();a=a.delete(f.key),i=i.delete(f.key),r.track({type:1,doc:f})}return{su:a,au:r,bs:c,mutatedKeys:i}}uu(e,t){return e.hasLocalMutations&&t.hasCommittedMutations&&!t.hasLocalMutations}applyChanges(e,t,r,s){const i=this.su;this.su=e.su,this.mutatedKeys=e.mutatedKeys;const a=e.au.Da();a.sort((f,m)=>function(S,C){const k=T=>{switch(T){case 0:return 1;case 2:case 3:return 2;case 1:return 0;default:return Z(20277,{Vt:T})}};return k(S)-k(C)}(f.type,m.type)||this.iu(f.doc,m.doc)),this.cu(r),s=s??!1;const c=t&&!s?this.lu():[],l=this.ru.size===0&&this.current&&!s?1:0,h=l!==this.nu;return this.nu=l,a.length!==0||h?{snapshot:new _r(this.query,e.su,i,a,e.mutatedKeys,l===0,h,!1,!!r&&r.resumeToken.approximateByteSize()>0),hu:c}:{hu:c}}Oa(e){return this.current&&e==="Offline"?(this.current=!1,this.applyChanges({su:this.su,au:new dh,mutatedKeys:this.mutatedKeys,bs:!1},!1)):{hu:[]}}Pu(e){return!this.tu.has(e)&&!!this.su.has(e)&&!this.su.get(e).hasLocalMutations}cu(e){e&&(e.addedDocuments.forEach(t=>this.tu=this.tu.add(t)),e.modifiedDocuments.forEach(t=>{}),e.removedDocuments.forEach(t=>this.tu=this.tu.delete(t)),this.current=e.current)}lu(){if(!this.current)return[];const e=this.ru;this.ru=ce(),this.su.forEach(r=>{this.Pu(r.key)&&(this.ru=this.ru.add(r.key))});const t=[];return e.forEach(r=>{this.ru.has(r)||t.push(new fp(r))}),this.ru.forEach(r=>{e.has(r)||t.push(new dp(r))}),t}Tu(e){this.tu=e.ks,this.ru=ce();const t=this._u(e.documents);return this.applyChanges(t,!0)}Iu(){return _r.fromInitialDocuments(this.query,this.su,this.mutatedKeys,this.nu===0,this.hasCachedResults)}}const Dc="SyncEngine";class aI{constructor(e,t,r){this.query=e,this.targetId=t,this.view=r}}class cI{constructor(e){this.key=e,this.Eu=!1}}class lI{constructor(e,t,r,s,i,a){this.localStore=e,this.remoteStore=t,this.eventManager=r,this.sharedClientState=s,this.currentUser=i,this.maxConcurrentLimboResolutions=a,this.Ru={},this.Au=new Hn(c=>Pf(c),po),this.Vu=new Map,this.du=new Set,this.mu=new be(Y.comparator),this.fu=new Map,this.gu=new bc,this.pu={},this.yu=new Map,this.wu=gn.ar(),this.onlineState="Unknown",this.Su=void 0}get isPrimaryClient(){return this.Su===!0}}async function uI(n,e,t=!0){const r=wp(n);let s;const i=r.Au.get(e);return i?(r.sharedClientState.addLocalQueryTarget(i.targetId),s=i.view.Iu()):s=await pp(r,e,t,!0),s}async function hI(n,e){const t=wp(n);await pp(t,e,!0,!1)}async function pp(n,e,t,r){const s=await kE(n.localStore,bt(e)),i=s.targetId,a=n.sharedClientState.addLocalQueryTarget(i,t);let c;return r&&(c=await dI(n,e,i,a==="current",s.resumeToken)),n.isPrimaryClient&&t&&op(n.remoteStore,s),c}async function dI(n,e,t,r,s){n.bu=(m,E,S)=>async function(k,T,M,U){let O=T.view._u(M);O.bs&&(O=await oh(k.localStore,T.query,!1).then(({documents:_})=>T.view._u(_,O)));const N=U&&U.targetChanges.get(T.targetId),x=U&&U.targetMismatches.get(T.targetId)!=null,V=T.view.applyChanges(O,k.isPrimaryClient,N,x);return gh(k,T.targetId,V.hu),V.snapshot}(n,m,E,S);const i=await oh(n.localStore,e,!0),a=new oI(e,i.ks),c=a._u(i.documents),l=Fs.createSynthesizedTargetChangeForCurrentChange(t,r&&n.onlineState!=="Offline",s),h=a.applyChanges(c,n.isPrimaryClient,l);gh(n,t,h.hu);const f=new aI(e,t,a);return n.Au.set(e,f),n.Vu.has(t)?n.Vu.get(t).push(e):n.Vu.set(t,[e]),h.snapshot}async function fI(n,e,t){const r=re(n),s=r.Au.get(e),i=r.Vu.get(s.targetId);if(i.length>1)return r.Vu.set(s.targetId,i.filter(a=>!po(a,e))),void r.Au.delete(e);r.isPrimaryClient?(r.sharedClientState.removeLocalQueryTarget(s.targetId),r.sharedClientState.isActiveQueryTarget(s.targetId)||await Da(r.localStore,s.targetId,!1).then(()=>{r.sharedClientState.clearQueryState(s.targetId),t&&Sc(r.remoteStore,s.targetId),Va(r,s.targetId)}).catch(Er)):(Va(r,s.targetId),await Da(r.localStore,s.targetId,!0))}async function pI(n,e){const t=re(n),r=t.Au.get(e),s=t.Vu.get(r.targetId);t.isPrimaryClient&&s.length===1&&(t.sharedClientState.removeLocalQueryTarget(r.targetId),Sc(t.remoteStore,r.targetId))}async function mI(n,e,t){const r=EI(n);try{const s=await function(a,c){const l=re(a),h=ve.now(),f=c.reduce((S,C)=>S.add(C.key),ce());let m,E;return l.persistence.runTransaction("Locally write mutations","readwrite",S=>{let C=Bt(),k=ce();return l.xs.getEntries(S,f).next(T=>{C=T,C.forEach((M,U)=>{U.isValidDocument()||(k=k.add(M))})}).next(()=>l.localDocuments.getOverlayedDocuments(S,C)).next(T=>{m=T;const M=[];for(const U of c){const O=Ab(U,m.get(U.key).overlayedDocument);O!=null&&M.push(new Wn(U.key,O,If(O.value.mapValue),xt.exists(!0)))}return l.mutationQueue.addMutationBatch(S,h,M,c)}).next(T=>{E=T;const M=T.applyToLocalDocumentSet(m,k);return l.documentOverlayCache.saveOverlays(S,T.batchId,M)})}).then(()=>({batchId:E.batchId,changes:Of(m)}))}(r.localStore,e);r.sharedClientState.addPendingMutation(s.batchId),function(a,c,l){let h=a.pu[a.currentUser.toKey()];h||(h=new be(ae)),h=h.insert(c,l),a.pu[a.currentUser.toKey()]=h}(r,s.batchId,t),await Bs(r,s.changes),await vo(r.remoteStore)}catch(s){const i=Pc(s,"Failed to persist write");t.reject(i)}}async function mp(n,e){const t=re(n);try{const r=await TE(t.localStore,e);e.targetChanges.forEach((s,i)=>{const a=t.fu.get(i);a&&(me(s.addedDocuments.size+s.modifiedDocuments.size+s.removedDocuments.size<=1,22616),s.addedDocuments.size>0?a.Eu=!0:s.modifiedDocuments.size>0?me(a.Eu,14607):s.removedDocuments.size>0&&(me(a.Eu,42227),a.Eu=!1))}),await Bs(t,r,e)}catch(r){await Er(r)}}function mh(n,e,t){const r=re(n);if(r.isPrimaryClient&&t===0||!r.isPrimaryClient&&t===1){const s=[];r.Au.forEach((i,a)=>{const c=a.view.Oa(e);c.snapshot&&s.push(c.snapshot)}),function(a,c){const l=re(a);l.onlineState=c;let h=!1;l.queries.forEach((f,m)=>{for(const E of m.va)E.Oa(c)&&(h=!0)}),h&&Nc(l)}(r.eventManager,e),s.length&&r.Ru.H_(s),r.onlineState=e,r.isPrimaryClient&&r.sharedClientState.setOnlineState(e)}}async function gI(n,e,t){const r=re(n);r.sharedClientState.updateQueryState(e,"rejected",t);const s=r.fu.get(e),i=s&&s.key;if(i){let a=new be(Y.comparator);a=a.insert(i,Ge.newNoDocument(i,ne.min()));const c=ce().add(i),l=new Ls(ne.min(),new Map,new be(ae),a,c);await mp(r,l),r.mu=r.mu.remove(i),r.fu.delete(e),Oc(r)}else await Da(r.localStore,e,!1).then(()=>Va(r,e,t)).catch(Er)}async function yI(n,e){const t=re(n),r=e.batch.batchId;try{const s=await IE(t.localStore,e);yp(t,r,null),gp(t,r),t.sharedClientState.updateMutationState(r,"acknowledged"),await Bs(t,s)}catch(s){await Er(s)}}async function _I(n,e,t){const r=re(n);try{const s=await function(a,c){const l=re(a);return l.persistence.runTransaction("Reject batch","readwrite-primary",h=>{let f;return l.mutationQueue.lookupMutationBatch(h,c).next(m=>(me(m!==null,37113),f=m.keys(),l.mutationQueue.removeMutationBatch(h,m))).next(()=>l.mutationQueue.performConsistencyCheck(h)).next(()=>l.documentOverlayCache.removeOverlaysForBatchId(h,f,c)).next(()=>l.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(h,f)).next(()=>l.localDocuments.getDocuments(h,f))})}(r.localStore,e);yp(r,e,t),gp(r,e),r.sharedClientState.updateMutationState(e,"rejected",t),await Bs(r,s)}catch(s){await Er(s)}}function gp(n,e){(n.yu.get(e)||[]).forEach(t=>{t.resolve()}),n.yu.delete(e)}function yp(n,e,t){const r=re(n);let s=r.pu[r.currentUser.toKey()];if(s){const i=s.get(e);i&&(t?i.reject(t):i.resolve(),s=s.remove(e)),r.pu[r.currentUser.toKey()]=s}}function Va(n,e,t=null){n.sharedClientState.removeLocalQueryTarget(e);for(const r of n.Vu.get(e))n.Au.delete(r),t&&n.Ru.Du(r,t);n.Vu.delete(e),n.isPrimaryClient&&n.gu.Gr(e).forEach(r=>{n.gu.containsKey(r)||_p(n,r)})}function _p(n,e){n.du.delete(e.path.canonicalString());const t=n.mu.get(e);t!==null&&(Sc(n.remoteStore,t),n.mu=n.mu.remove(e),n.fu.delete(t),Oc(n))}function gh(n,e,t){for(const r of t)r instanceof dp?(n.gu.addReference(r.key,e),wI(n,r)):r instanceof fp?(j(Dc,"Document no longer in limbo: "+r.key),n.gu.removeReference(r.key,e),n.gu.containsKey(r.key)||_p(n,r.key)):Z(19791,{Cu:r})}function wI(n,e){const t=e.key,r=t.path.canonicalString();n.mu.get(t)||n.du.has(r)||(j(Dc,"New document in limbo: "+t),n.du.add(r),Oc(n))}function Oc(n){for(;n.du.size>0&&n.mu.size<n.maxConcurrentLimboResolutions;){const e=n.du.values().next().value;n.du.delete(e);const t=new Y(Ie.fromString(e)),r=n.wu.next();n.fu.set(r,new cI(t)),n.mu=n.mu.insert(t,r),op(n.remoteStore,new Ot(bt(gc(t.path)),r,"TargetPurposeLimboResolution",lo.ce))}}async function Bs(n,e,t){const r=re(n),s=[],i=[],a=[];r.Au.isEmpty()||(r.Au.forEach((c,l)=>{a.push(r.bu(l,e,t).then(h=>{if((h||t)&&r.isPrimaryClient){const f=h?!h.fromCache:t?.targetChanges.get(l.targetId)?.current;r.sharedClientState.updateQueryState(l.targetId,f?"current":"not-current")}if(h){s.push(h);const f=Ic.Es(l.targetId,h);i.push(f)}}))}),await Promise.all(a),r.Ru.H_(s),await async function(l,h){const f=re(l);try{await f.persistence.runTransaction("notifyLocalViewChanges","readwrite",m=>P.forEach(h,E=>P.forEach(E.Ts,S=>f.persistence.referenceDelegate.addReference(m,E.targetId,S)).next(()=>P.forEach(E.Is,S=>f.persistence.referenceDelegate.removeReference(m,E.targetId,S)))))}catch(m){if(!Ir(m))throw m;j(Tc,"Failed to update sequence numbers: "+m)}for(const m of h){const E=m.targetId;if(!m.fromCache){const S=f.vs.get(E),C=S.snapshotVersion,k=S.withLastLimboFreeSnapshotVersion(C);f.vs=f.vs.insert(E,k)}}}(r.localStore,i))}async function vI(n,e){const t=re(n);if(!t.currentUser.isEqual(e)){j(Dc,"User change. New user:",e.toKey());const r=await np(t.localStore,e);t.currentUser=e,function(i,a){i.yu.forEach(c=>{c.forEach(l=>{l.reject(new K(D.CANCELLED,a))})}),i.yu.clear()}(t,"'waitForPendingWrites' promise is rejected due to a user change."),t.sharedClientState.handleUserChange(e,r.removedBatchIds,r.addedBatchIds),await Bs(t,r.Ns)}}function bI(n,e){const t=re(n),r=t.fu.get(e);if(r&&r.Eu)return ce().add(r.key);{let s=ce();const i=t.Vu.get(e);if(!i)return s;for(const a of i){const c=t.Au.get(a);s=s.unionWith(c.view.ou)}return s}}function wp(n){const e=re(n);return e.remoteStore.remoteSyncer.applyRemoteEvent=mp.bind(null,e),e.remoteStore.remoteSyncer.getRemoteKeysForTarget=bI.bind(null,e),e.remoteStore.remoteSyncer.rejectListen=gI.bind(null,e),e.Ru.H_=rI.bind(null,e.eventManager),e.Ru.Du=sI.bind(null,e.eventManager),e}function EI(n){const e=re(n);return e.remoteStore.remoteSyncer.applySuccessfulWrite=yI.bind(null,e),e.remoteStore.remoteSyncer.rejectFailedWrite=_I.bind(null,e),e}class qi{constructor(){this.kind="memory",this.synchronizeTabs=!1}async initialize(e){this.serializer=_o(e.databaseInfo.databaseId),this.sharedClientState=this.Mu(e),this.persistence=this.xu(e),await this.persistence.start(),this.localStore=this.Ou(e),this.gcScheduler=this.Nu(e,this.localStore),this.indexBackfillerScheduler=this.Bu(e,this.localStore)}Nu(e,t){return null}Bu(e,t){return null}Ou(e){return EE(this.persistence,new wE,e.initialUser,this.serializer)}xu(e){return new tp(Ec.Vi,this.serializer)}Mu(e){return new CE}async terminate(){this.gcScheduler?.stop(),this.indexBackfillerScheduler?.stop(),this.sharedClientState.shutdown(),await this.persistence.shutdown()}}qi.provider={build:()=>new qi};class II extends qi{constructor(e){super(),this.cacheSizeBytes=e}Nu(e,t){me(this.persistence.referenceDelegate instanceof ji,46915);const r=this.persistence.referenceDelegate.garbageCollector;return new sE(r,e.asyncQueue,t)}xu(e){const t=this.cacheSizeBytes!==void 0?Ze.withCacheSize(this.cacheSizeBytes):Ze.DEFAULT;return new tp(r=>ji.Vi(r,t),this.serializer)}}class La{async initialize(e,t){this.localStore||(this.localStore=e.localStore,this.sharedClientState=e.sharedClientState,this.datastore=this.createDatastore(t),this.remoteStore=this.createRemoteStore(t),this.eventManager=this.createEventManager(t),this.syncEngine=this.createSyncEngine(t,!e.synchronizeTabs),this.sharedClientState.onlineStateHandler=r=>mh(this.syncEngine,r,1),this.remoteStore.remoteSyncer.handleCredentialChange=vI.bind(null,this.syncEngine),await XE(this.remoteStore,this.syncEngine.isPrimaryClient))}createEventManager(e){return function(){return new eI}()}createDatastore(e){const t=_o(e.databaseInfo.databaseId),r=ME(e.databaseInfo);return UE(e.authCredentials,e.appCheckCredentials,r,t)}createRemoteStore(e){return function(r,s,i,a,c){return new $E(r,s,i,a,c)}(this.localStore,this.datastore,e.asyncQueue,t=>mh(this.syncEngine,t,0),function(){return lh.v()?new lh:new PE}())}createSyncEngine(e,t){return function(s,i,a,c,l,h,f){const m=new lI(s,i,a,c,l,h);return f&&(m.Su=!0),m}(this.localStore,this.remoteStore,this.eventManager,this.sharedClientState,e.initialUser,e.maxConcurrentLimboResolutions,t)}async terminate(){await async function(t){const r=re(t);j(At,"RemoteStore shutting down."),r.da.add(5),await Us(r),r.fa.shutdown(),r.ga.set("Unknown")}(this.remoteStore),this.datastore?.terminate(),this.eventManager?.terminate()}}La.provider={build:()=>new La};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *//**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class TI{constructor(e){this.observer=e,this.muted=!1}next(e){this.muted||this.observer.next&&this.ku(this.observer.next,e)}error(e){this.muted||(this.observer.error?this.ku(this.observer.error,e):Ut("Uncaught Error in snapshot listener:",e.toString()))}Ku(){this.muted=!0}ku(e,t){setTimeout(()=>{this.muted||e(t)},0)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const _n="FirestoreClient";class SI{constructor(e,t,r,s,i){this.authCredentials=e,this.appCheckCredentials=t,this.asyncQueue=r,this._databaseInfo=s,this.user=We.UNAUTHENTICATED,this.clientId=lc.newId(),this.authCredentialListener=()=>Promise.resolve(),this.appCheckCredentialListener=()=>Promise.resolve(),this._uninitializedComponentsProvider=i,this.authCredentials.start(r,async a=>{j(_n,"Received user=",a.uid),await this.authCredentialListener(a),this.user=a}),this.appCheckCredentials.start(r,a=>(j(_n,"Received new app check token=",a),this.appCheckCredentialListener(a,this.user)))}get configuration(){return{asyncQueue:this.asyncQueue,databaseInfo:this._databaseInfo,clientId:this.clientId,authCredentials:this.authCredentials,appCheckCredentials:this.appCheckCredentials,initialUser:this.user,maxConcurrentLimboResolutions:100}}setCredentialChangeListener(e){this.authCredentialListener=e}setAppCheckTokenChangeListener(e){this.appCheckCredentialListener=e}terminate(){this.asyncQueue.enterRestrictedMode();const e=new ln;return this.asyncQueue.enqueueAndForgetEvenWhileRestricted(async()=>{try{this._onlineComponents&&await this._onlineComponents.terminate(),this._offlineComponents&&await this._offlineComponents.terminate(),this.authCredentials.shutdown(),this.appCheckCredentials.shutdown(),e.resolve()}catch(t){const r=Pc(t,"Failed to shutdown persistence");e.reject(r)}}),e.promise}}async function ea(n,e){n.asyncQueue.verifyOperationInProgress(),j(_n,"Initializing OfflineComponentProvider");const t=n.configuration;await e.initialize(t);let r=t.initialUser;n.setCredentialChangeListener(async s=>{r.isEqual(s)||(await np(e.localStore,s),r=s)}),e.persistence.setDatabaseDeletedListener(()=>n.terminate()),n._offlineComponents=e}async function yh(n,e){n.asyncQueue.verifyOperationInProgress();const t=await AI(n);j(_n,"Initializing OnlineComponentProvider"),await e.initialize(t,n.configuration),n.setCredentialChangeListener(r=>hh(e.remoteStore,r)),n.setAppCheckTokenChangeListener((r,s)=>hh(e.remoteStore,s)),n._onlineComponents=e}async function AI(n){if(!n._offlineComponents)if(n._uninitializedComponentsProvider){j(_n,"Using user provided OfflineComponentProvider");try{await ea(n,n._uninitializedComponentsProvider._offline)}catch(e){const t=e;if(!function(s){return s.name==="FirebaseError"?s.code===D.FAILED_PRECONDITION||s.code===D.UNIMPLEMENTED:!(typeof DOMException<"u"&&s instanceof DOMException)||s.code===22||s.code===20||s.code===11}(t))throw t;Bn("Error using user provided cache. Falling back to memory cache: "+t),await ea(n,new qi)}}else j(_n,"Using default OfflineComponentProvider"),await ea(n,new II(void 0));return n._offlineComponents}async function vp(n){return n._onlineComponents||(n._uninitializedComponentsProvider?(j(_n,"Using user provided OnlineComponentProvider"),await yh(n,n._uninitializedComponentsProvider._online)):(j(_n,"Using default OnlineComponentProvider"),await yh(n,new La))),n._onlineComponents}function kI(n){return vp(n).then(e=>e.syncEngine)}async function RI(n){const e=await vp(n),t=e.eventManager;return t.onListen=uI.bind(null,e.syncEngine),t.onUnlisten=fI.bind(null,e.syncEngine),t.onFirstRemoteStoreListen=hI.bind(null,e.syncEngine),t.onLastRemoteStoreUnlisten=pI.bind(null,e.syncEngine),t}function CI(n,e,t={}){const r=new ln;return n.asyncQueue.enqueueAndForget(async()=>function(i,a,c,l,h){const f=new TI({next:E=>{f.Ku(),a.enqueueAndForget(()=>nI(i,m));const S=E.docs.has(c);!S&&E.fromCache?h.reject(new K(D.UNAVAILABLE,"Failed to get document because the client is offline.")):S&&E.fromCache&&l&&l.source==="server"?h.reject(new K(D.UNAVAILABLE,'Failed to get document from server. (However, this document does exist in the local cache. Run again without setting source to "server" to retrieve the cached document.)')):h.resolve(E)},error:E=>h.reject(E)}),m=new iI(gc(c.path),f,{includeMetadataChanges:!0,Wa:!0});return tI(i,m)}(await RI(n),n.asyncQueue,e,t,r)),r.promise}function PI(n,e){const t=new ln;return n.asyncQueue.enqueueAndForget(async()=>mI(await kI(n),e,t)),t.promise}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function bp(n){const e={};return n.timeoutSeconds!==void 0&&(e.timeoutSeconds=n.timeoutSeconds),e}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const NI="ComponentProvider",_h=new Map;function DI(n,e,t,r,s){return new Kv(n,e,t,s.host,s.ssl,s.experimentalForceLongPolling,s.experimentalAutoDetectLongPolling,bp(s.experimentalLongPollingOptions),s.useFetchStreams,s.isUsingEmulator,r)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ep="firestore.googleapis.com",wh=!0;class vh{constructor(e){if(e.host===void 0){if(e.ssl!==void 0)throw new K(D.INVALID_ARGUMENT,"Can't provide ssl option if host option is not set");this.host=Ep,this.ssl=wh}else this.host=e.host,this.ssl=e.ssl??wh;if(this.isUsingEmulator=e.emulatorOptions!==void 0,this.credentials=e.credentials,this.ignoreUndefinedProperties=!!e.ignoreUndefinedProperties,this.localCache=e.localCache,e.cacheSizeBytes===void 0)this.cacheSizeBytes=ep;else{if(e.cacheSizeBytes!==-1&&e.cacheSizeBytes<nE)throw new K(D.INVALID_ARGUMENT,"cacheSizeBytes must be at least 1048576");this.cacheSizeBytes=e.cacheSizeBytes}Lv("experimentalForceLongPolling",e.experimentalForceLongPolling,"experimentalAutoDetectLongPolling",e.experimentalAutoDetectLongPolling),this.experimentalForceLongPolling=!!e.experimentalForceLongPolling,this.experimentalForceLongPolling?this.experimentalAutoDetectLongPolling=!1:e.experimentalAutoDetectLongPolling===void 0?this.experimentalAutoDetectLongPolling=!0:this.experimentalAutoDetectLongPolling=!!e.experimentalAutoDetectLongPolling,this.experimentalLongPollingOptions=bp(e.experimentalLongPollingOptions??{}),function(r){if(r.timeoutSeconds!==void 0){if(isNaN(r.timeoutSeconds))throw new K(D.INVALID_ARGUMENT,`invalid long polling timeout: ${r.timeoutSeconds} (must not be NaN)`);if(r.timeoutSeconds<5)throw new K(D.INVALID_ARGUMENT,`invalid long polling timeout: ${r.timeoutSeconds} (minimum allowed value is 5)`);if(r.timeoutSeconds>30)throw new K(D.INVALID_ARGUMENT,`invalid long polling timeout: ${r.timeoutSeconds} (maximum allowed value is 30)`)}}(this.experimentalLongPollingOptions),this.useFetchStreams=!!e.useFetchStreams}isEqual(e){return this.host===e.host&&this.ssl===e.ssl&&this.credentials===e.credentials&&this.cacheSizeBytes===e.cacheSizeBytes&&this.experimentalForceLongPolling===e.experimentalForceLongPolling&&this.experimentalAutoDetectLongPolling===e.experimentalAutoDetectLongPolling&&function(r,s){return r.timeoutSeconds===s.timeoutSeconds}(this.experimentalLongPollingOptions,e.experimentalLongPollingOptions)&&this.ignoreUndefinedProperties===e.ignoreUndefinedProperties&&this.useFetchStreams===e.useFetchStreams}}class Mc{constructor(e,t,r,s){this._authCredentials=e,this._appCheckCredentials=t,this._databaseId=r,this._app=s,this.type="firestore-lite",this._persistenceKey="(lite)",this._settings=new vh({}),this._settingsFrozen=!1,this._emulatorOptions={},this._terminateTask="notTerminated"}get app(){if(!this._app)throw new K(D.FAILED_PRECONDITION,"Firestore was not initialized using the Firebase SDK. 'app' is not available");return this._app}get _initialized(){return this._settingsFrozen}get _terminated(){return this._terminateTask!=="notTerminated"}_setSettings(e){if(this._settingsFrozen)throw new K(D.FAILED_PRECONDITION,"Firestore has already been started and its settings can no longer be changed. You can only modify settings before calling any other methods on a Firestore object.");this._settings=new vh(e),this._emulatorOptions=e.emulatorOptions||{},e.credentials!==void 0&&(this._authCredentials=function(r){if(!r)return new Av;switch(r.type){case"firstParty":return new Pv(r.sessionIndex||"0",r.iamToken||null,r.authTokenFactory||null);case"provider":return r.client;default:throw new K(D.INVALID_ARGUMENT,"makeAuthCredentialsProvider failed due to invalid credential type")}}(e.credentials))}_getSettings(){return this._settings}_getEmulatorOptions(){return this._emulatorOptions}_freezeSettings(){return this._settingsFrozen=!0,this._settings}_delete(){return this._terminateTask==="notTerminated"&&(this._terminateTask=this._terminate()),this._terminateTask}async _restart(){this._terminateTask==="notTerminated"?await this._terminate():this._terminateTask="notTerminated"}toJSON(){return{app:this._app,databaseId:this._databaseId,settings:this._settings}}_terminate(){return function(t){const r=_h.get(t);r&&(j(NI,"Removing Datastore"),_h.delete(t),r.terminate())}(this),Promise.resolve()}}function OI(n,e,t,r={}){n=gs(n,Mc);const s=Cs(e),i=n._getSettings(),a={...i,emulatorOptions:n._getEmulatorOptions()},c=`${e}:${t}`;s&&yd(`https://${c}`),i.host!==Ep&&i.host!==c&&Bn("Host has been set in both settings() and connectFirestoreEmulator(), emulator host will be used.");const l={...i,host:c,ssl:s,emulatorOptions:r};if(!un(l,a)&&(n._setSettings(l),r.mockUserToken)){let h,f;if(typeof r.mockUserToken=="string")h=r.mockUserToken,f=We.MOCK_USER;else{h=Mg(r.mockUserToken,n._app?.options.projectId);const m=r.mockUserToken.sub||r.mockUserToken.user_id;if(!m)throw new K(D.INVALID_ARGUMENT,"mockUserToken must contain 'sub' or 'user_id' field!");f=new We(m)}n._authCredentials=new kv(new df(h,f))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class xc{constructor(e,t,r){this.converter=t,this._query=r,this.type="query",this.firestore=e}withConverter(e){return new xc(this.firestore,e,this._query)}}class Fe{constructor(e,t,r){this.converter=t,this._key=r,this.type="document",this.firestore=e}get _path(){return this._key.path}get id(){return this._key.path.lastSegment()}get path(){return this._key.path.canonicalString()}get parent(){return new Is(this.firestore,this.converter,this._key.path.popLast())}withConverter(e){return new Fe(this.firestore,e,this._key)}toJSON(){return{type:Fe._jsonSchemaVersion,referencePath:this._key.toString()}}static fromJSON(e,t,r){if(xs(t,Fe._jsonSchema))return new Fe(e,r||null,new Y(Ie.fromString(t.referencePath)))}}Fe._jsonSchemaVersion="firestore/documentReference/1.0",Fe._jsonSchema={type:Re("string",Fe._jsonSchemaVersion),referencePath:Re("string")};class Is extends xc{constructor(e,t,r){super(e,t,gc(r)),this._path=r,this.type="collection"}get id(){return this._query.path.lastSegment()}get path(){return this._query.path.canonicalString()}get parent(){const e=this._path.popLast();return e.isEmpty()?null:new Fe(this.firestore,null,new Y(e))}withConverter(e){return new Is(this.firestore,e,this._path)}}function Tk(n,e,...t){if(n=Ce(n),arguments.length===1&&(e=lc.newId()),Vv("doc","path",e),n instanceof Mc){const r=Ie.fromString(e,...t);return Mu(r),new Fe(n,null,new Y(r))}{if(!(n instanceof Fe||n instanceof Is))throw new K(D.INVALID_ARGUMENT,"Expected first argument to doc() to be a CollectionReference, a DocumentReference or FirebaseFirestore");const r=n._path.child(Ie.fromString(e,...t));return Mu(r),new Fe(n.firestore,n instanceof Is?n.converter:null,new Y(r))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const bh="AsyncQueue";class Eh{constructor(e=Promise.resolve()){this.rc=[],this.sc=!1,this.oc=[],this._c=null,this.ac=!1,this.uc=!1,this.cc=[],this.M_=new sp(this,"async_queue_retry"),this.lc=()=>{const r=Zo();r&&j(bh,"Visibility state changed to "+r.visibilityState),this.M_.w_()},this.hc=e;const t=Zo();t&&typeof t.addEventListener=="function"&&t.addEventListener("visibilitychange",this.lc)}get isShuttingDown(){return this.sc}enqueueAndForget(e){this.enqueue(e)}enqueueAndForgetEvenWhileRestricted(e){this.Pc(),this.Tc(e)}enterRestrictedMode(e){if(!this.sc){this.sc=!0,this.uc=e||!1;const t=Zo();t&&typeof t.removeEventListener=="function"&&t.removeEventListener("visibilitychange",this.lc)}}enqueue(e){if(this.Pc(),this.sc)return new Promise(()=>{});const t=new ln;return this.Tc(()=>this.sc&&this.uc?Promise.resolve():(e().then(t.resolve,t.reject),t.promise)).then(()=>t.promise)}enqueueRetryable(e){this.enqueueAndForget(()=>(this.rc.push(e),this.Ic()))}async Ic(){if(this.rc.length!==0){try{await this.rc[0](),this.rc.shift(),this.M_.reset()}catch(e){if(!Ir(e))throw e;j(bh,"Operation failed with retryable error: "+e)}this.rc.length>0&&this.M_.p_(()=>this.Ic())}}Tc(e){const t=this.hc.then(()=>(this.ac=!0,e().catch(r=>{throw this._c=r,this.ac=!1,Ut("INTERNAL UNHANDLED ERROR: ",Ih(r)),r}).then(r=>(this.ac=!1,r))));return this.hc=t,t}enqueueAfterDelay(e,t,r){this.Pc(),this.cc.indexOf(e)>-1&&(t=0);const s=Cc.createAndSchedule(this,e,t,r,i=>this.Ec(i));return this.oc.push(s),s}Pc(){this._c&&Z(47125,{Rc:Ih(this._c)})}verifyOperationInProgress(){}async Ac(){let e;do e=this.hc,await e;while(e!==this.hc)}Vc(e){for(const t of this.oc)if(t.timerId===e)return!0;return!1}dc(e){return this.Ac().then(()=>{this.oc.sort((t,r)=>t.targetTimeMs-r.targetTimeMs);for(const t of this.oc)if(t.skipDelay(),e!=="all"&&t.timerId===e)break;return this.Ac()})}mc(e){this.cc.push(e)}Ec(e){const t=this.oc.indexOf(e);this.oc.splice(t,1)}}function Ih(n){let e=n.message||"";return n.stack&&(e=n.stack.includes(n.message)?n.stack:n.message+`
`+n.stack),e}class Vc extends Mc{constructor(e,t,r,s){super(e,t,r,s),this.type="firestore",this._queue=new Eh,this._persistenceKey=s?.name||"[DEFAULT]"}async _terminate(){if(this._firestoreClient){const e=this._firestoreClient.terminate();this._queue=new Eh(e),this._firestoreClient=void 0,await e}}}function MI(n,e){const t=typeof n=="object"?n:Ns(),r=typeof n=="string"?n:xi,s=$t(t,"firestore").getImmediate({identifier:r});if(!s._initialized){const i=Og("firestore");i&&OI(s,...i)}return s}function Ip(n){if(n._terminated)throw new K(D.FAILED_PRECONDITION,"The client has already been terminated.");return n._firestoreClient||xI(n),n._firestoreClient}function xI(n){const e=n._freezeSettings(),t=DI(n._databaseId,n._app?.options.appId||"",n._persistenceKey,n._app?.options.apiKey,e);n._componentsProvider||e.localCache?._offlineComponentProvider&&e.localCache?._onlineComponentProvider&&(n._componentsProvider={_offline:e.localCache._offlineComponentProvider,_online:e.localCache._onlineComponentProvider}),n._firestoreClient=new SI(n._authCredentials,n._appCheckCredentials,n._queue,t,n._componentsProvider&&function(s){const i=s?._online.build();return{_offline:s?._offline.build(i),_online:i}}(n._componentsProvider))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ot{constructor(e){this._byteString=e}static fromBase64String(e){try{return new ot(je.fromBase64String(e))}catch(t){throw new K(D.INVALID_ARGUMENT,"Failed to construct data from Base64 string: "+t)}}static fromUint8Array(e){return new ot(je.fromUint8Array(e))}toBase64(){return this._byteString.toBase64()}toUint8Array(){return this._byteString.toUint8Array()}toString(){return"Bytes(base64: "+this.toBase64()+")"}isEqual(e){return this._byteString.isEqual(e._byteString)}toJSON(){return{type:ot._jsonSchemaVersion,bytes:this.toBase64()}}static fromJSON(e){if(xs(e,ot._jsonSchema))return ot.fromBase64String(e.bytes)}}ot._jsonSchemaVersion="firestore/bytes/1.0",ot._jsonSchema={type:Re("string",ot._jsonSchemaVersion),bytes:Re("string")};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Tp{constructor(...e){for(let t=0;t<e.length;++t)if(e[t].length===0)throw new K(D.INVALID_ARGUMENT,"Invalid field name at argument $(i + 1). Field names must not be empty.");this._internalPath=new Be(e)}isEqual(e){return this._internalPath.isEqual(e._internalPath)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Sp{constructor(e){this._methodName=e}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class It{constructor(e,t){if(!isFinite(e)||e<-90||e>90)throw new K(D.INVALID_ARGUMENT,"Latitude must be a number between -90 and 90, but was: "+e);if(!isFinite(t)||t<-180||t>180)throw new K(D.INVALID_ARGUMENT,"Longitude must be a number between -180 and 180, but was: "+t);this._lat=e,this._long=t}get latitude(){return this._lat}get longitude(){return this._long}isEqual(e){return this._lat===e._lat&&this._long===e._long}_compareTo(e){return ae(this._lat,e._lat)||ae(this._long,e._long)}toJSON(){return{latitude:this._lat,longitude:this._long,type:It._jsonSchemaVersion}}static fromJSON(e){if(xs(e,It._jsonSchema))return new It(e.latitude,e.longitude)}}It._jsonSchemaVersion="firestore/geoPoint/1.0",It._jsonSchema={type:Re("string",It._jsonSchemaVersion),latitude:Re("number"),longitude:Re("number")};/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class pt{constructor(e){this._values=(e||[]).map(t=>t)}toArray(){return this._values.map(e=>e)}isEqual(e){return function(r,s){if(r.length!==s.length)return!1;for(let i=0;i<r.length;++i)if(r[i]!==s[i])return!1;return!0}(this._values,e._values)}toJSON(){return{type:pt._jsonSchemaVersion,vectorValues:this._values}}static fromJSON(e){if(xs(e,pt._jsonSchema)){if(Array.isArray(e.vectorValues)&&e.vectorValues.every(t=>typeof t=="number"))return new pt(e.vectorValues);throw new K(D.INVALID_ARGUMENT,"Expected 'vectorValues' field to be a number array")}}}pt._jsonSchemaVersion="firestore/vectorValue/1.0",pt._jsonSchema={type:Re("string",pt._jsonSchemaVersion),vectorValues:Re("object")};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const VI=/^__.*__$/;class LI{constructor(e,t,r){this.data=e,this.fieldMask=t,this.fieldTransforms=r}toMutation(e,t){return this.fieldMask!==null?new Wn(e,this.data,this.fieldMask,t,this.fieldTransforms):new Vs(e,this.data,t,this.fieldTransforms)}}function Ap(n){switch(n){case 0:case 2:case 1:return!0;case 3:case 4:return!1;default:throw Z(40011,{dataSource:n})}}class Lc{constructor(e,t,r,s,i,a){this.settings=e,this.databaseId=t,this.serializer=r,this.ignoreUndefinedProperties=s,i===void 0&&this.fc(),this.fieldTransforms=i||[],this.fieldMask=a||[]}get path(){return this.settings.path}get dataSource(){return this.settings.dataSource}i(e){return new Lc({...this.settings,...e},this.databaseId,this.serializer,this.ignoreUndefinedProperties,this.fieldTransforms,this.fieldMask)}yc(e){const t=this.path?.child(e),r=this.i({path:t,arrayElement:!1});return r.wc(e),r}Sc(e){const t=this.path?.child(e),r=this.i({path:t,arrayElement:!1});return r.fc(),r}bc(e){return this.i({path:void 0,arrayElement:!0})}Dc(e){return Hi(e,this.settings.methodName,this.settings.hasConverter||!1,this.path,this.settings.targetDoc)}contains(e){return this.fieldMask.find(t=>e.isPrefixOf(t))!==void 0||this.fieldTransforms.find(t=>e.isPrefixOf(t.field))!==void 0}fc(){if(this.path)for(let e=0;e<this.path.length;e++)this.wc(this.path.get(e))}wc(e){if(e.length===0)throw this.Dc("Document fields must not be empty");if(Ap(this.dataSource)&&VI.test(e))throw this.Dc('Document fields cannot begin and end with "__"')}}class FI{constructor(e,t,r){this.databaseId=e,this.ignoreUndefinedProperties=t,this.serializer=r||_o(e)}V(e,t,r,s=!1){return new Lc({dataSource:e,methodName:t,targetDoc:r,path:Be.emptyPath(),arrayElement:!1,hasConverter:s},this.databaseId,this.serializer,this.ignoreUndefinedProperties)}}function UI(n){const e=n._freezeSettings(),t=_o(n._databaseId);return new FI(n._databaseId,!!e.ignoreUndefinedProperties,t)}function BI(n,e,t,r,s,i={}){const a=n.V(i.merge||i.mergeFields?2:0,e,t,s);Pp("Data must be an object, but it was:",a,r);const c=Rp(r,a);let l,h;if(i.merge)l=new ht(a.fieldMask),h=a.fieldTransforms;else if(i.mergeFields){const f=[];for(const m of i.mergeFields){const E=Fc(e,m,t);if(!a.contains(E))throw new K(D.INVALID_ARGUMENT,`Field '${E}' is specified in your field mask but missing from your input data.`);zI(f,E)||f.push(E)}l=new ht(f),h=a.fieldTransforms.filter(m=>l.covers(m.field))}else l=null,h=a.fieldTransforms;return new LI(new it(c),l,h)}function kp(n,e){if(Cp(n=Ce(n)))return Pp("Unsupported field value:",e,n),Rp(n,e);if(n instanceof Sp)return function(r,s){if(!Ap(s.dataSource))throw s.Dc(`${r._methodName}() can only be used with update() and set()`);if(!s.path)throw s.Dc(`${r._methodName}() is not currently supported inside arrays`);const i=r._toFieldTransform(s);i&&s.fieldTransforms.push(i)}(n,e),null;if(n===void 0&&e.ignoreUndefinedProperties)return null;if(e.path&&e.fieldMask.push(e.path),n instanceof Array){if(e.settings.arrayElement&&e.dataSource!==4)throw e.Dc("Nested arrays are not supported");return function(r,s){const i=[];let a=0;for(const c of r){let l=kp(c,s.bc(a));l==null&&(l={nullValue:"NULL_VALUE"}),i.push(l),a++}return{arrayValue:{values:i}}}(n,e)}return function(r,s){if((r=Ce(r))===null)return{nullValue:"NULL_VALUE"};if(typeof r=="number")return vb(s.serializer,r);if(typeof r=="boolean")return{booleanValue:r};if(typeof r=="string")return{stringValue:r};if(r instanceof Date){const i=ve.fromDate(r);return{timestampValue:$i(s.serializer,i)}}if(r instanceof ve){const i=new ve(r.seconds,1e3*Math.floor(r.nanoseconds/1e3));return{timestampValue:$i(s.serializer,i)}}if(r instanceof It)return{geoPointValue:{latitude:r.latitude,longitude:r.longitude}};if(r instanceof ot)return{bytesValue:Wf(s.serializer,r._byteString)};if(r instanceof Fe){const i=s.databaseId,a=r.firestore._databaseId;if(!a.isEqual(i))throw s.Dc(`Document reference is for database ${a.projectId}/${a.database} but should be for database ${i.projectId}/${i.database}`);return{referenceValue:vc(r.firestore._databaseId||s.databaseId,r._key.path)}}if(r instanceof pt)return function(a,c){const l=a instanceof pt?a.toArray():a;return{mapValue:{fields:{[bf]:{stringValue:Ef},[Vi]:{arrayValue:{values:l.map(f=>{if(typeof f!="number")throw c.Dc("VectorValues must only contain numeric values.");return yc(c.serializer,f)})}}}}}}(r,s);if(Zf(r))return r._toProto(s.serializer);throw s.Dc(`Unsupported field value: ${uc(r)}`)}(n,e)}function Rp(n,e){const t={};return mf(n)?e.path&&e.path.length>0&&e.fieldMask.push(e.path):qn(n,(r,s)=>{const i=kp(s,e.yc(r));i!=null&&(t[r]=i)}),{mapValue:{fields:t}}}function Cp(n){return!(typeof n!="object"||n===null||n instanceof Array||n instanceof Date||n instanceof ve||n instanceof It||n instanceof ot||n instanceof Fe||n instanceof Sp||n instanceof pt||Zf(n))}function Pp(n,e,t){if(!Cp(t)||!ff(t)){const r=uc(t);throw r==="an object"?e.Dc(n+" a custom object"):e.Dc(n+" "+r)}}function Fc(n,e,t){if((e=Ce(e))instanceof Tp)return e._internalPath;if(typeof e=="string")return jI(n,e);throw Hi("Field path arguments must be of type string or ",n,!1,void 0,t)}const $I=new RegExp("[~\\*/\\[\\]]");function jI(n,e,t){if(e.search($I)>=0)throw Hi(`Invalid field path (${e}). Paths must not contain '~', '*', '/', '[', or ']'`,n,!1,void 0,t);try{return new Tp(...e.split("."))._internalPath}catch{throw Hi(`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`,n,!1,void 0,t)}}function Hi(n,e,t,r,s){const i=r&&!r.isEmpty(),a=s!==void 0;let c=`Function ${e}() called with invalid data`;t&&(c+=" (via `toFirestore()`)"),c+=". ";let l="";return(i||a)&&(l+=" (found",i&&(l+=` in field ${r}`),a&&(l+=` in document ${s}`),l+=")"),new K(D.INVALID_ARGUMENT,c+n+l)}function zI(n,e){return n.some(t=>t.isEqual(e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class qI{convertValue(e,t="none"){switch(mn(e)){case 0:return null;case 1:return e.booleanValue;case 2:return Ae(e.integerValue||e.doubleValue);case 3:return this.convertTimestamp(e.timestampValue);case 4:return this.convertServerTimestamp(e,t);case 5:return e.stringValue;case 6:return this.convertBytes(pn(e.bytesValue));case 7:return this.convertReference(e.referenceValue);case 8:return this.convertGeoPoint(e.geoPointValue);case 9:return this.convertArray(e.arrayValue,t);case 11:return this.convertObject(e.mapValue,t);case 10:return this.convertVectorValue(e.mapValue);default:throw Z(62114,{value:e})}}convertObject(e,t){return this.convertObjectMap(e.fields,t)}convertObjectMap(e,t="none"){const r={};return qn(e,(s,i)=>{r[s]=this.convertValue(i,t)}),r}convertVectorValue(e){const t=e.fields?.[Vi].arrayValue?.values?.map(r=>Ae(r.doubleValue));return new pt(t)}convertGeoPoint(e){return new It(Ae(e.latitude),Ae(e.longitude))}convertArray(e,t){return(e.values||[]).map(r=>this.convertValue(r,t))}convertServerTimestamp(e,t){switch(t){case"previous":const r=ho(e);return r==null?null:this.convertValue(r,t);case"estimate":return this.convertTimestamp(_s(e));default:return null}}convertTimestamp(e){const t=fn(e);return new ve(t.seconds,t.nanos)}convertDocumentKey(e,t){const r=Ie.fromString(e);me(Xf(r),9688,{name:e});const s=new ws(r.get(1),r.get(3)),i=new Y(r.popFirst(5));return s.isEqual(t)||Ut(`Document ${i} contains a document reference within a different database (${s.projectId}/${s.database}) which is not supported. It will be treated as a reference in the current database (${t.projectId}/${t.database}) instead.`),i}}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class HI extends qI{constructor(e){super(),this.firestore=e}convertBytes(e){return new ot(e)}convertReference(e){const t=this.convertDocumentKey(e,this.firestore._databaseId);return new Fe(this.firestore,null,t)}}const Th="@firebase/firestore",Sh="4.14.1";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Np{constructor(e,t,r,s,i){this._firestore=e,this._userDataWriter=t,this._key=r,this._document=s,this._converter=i}get id(){return this._key.path.lastSegment()}get ref(){return new Fe(this._firestore,this._converter,this._key)}exists(){return this._document!==null}data(){if(this._document){if(this._converter){const e=new WI(this._firestore,this._userDataWriter,this._key,this._document,null);return this._converter.fromFirestore(e)}return this._userDataWriter.convertValue(this._document.data.value)}}_fieldsProto(){return this._document?.data.clone().value.mapValue.fields??void 0}get(e){if(this._document){const t=this._document.data.field(Fc("DocumentSnapshot.get",e));if(t!==null)return this._userDataWriter.convertValue(t)}}}class WI extends Np{data(){return super.data()}}function GI(n,e,t){let r;return r=n?t&&(t.merge||t.mergeFields)?n.toFirestore(e,t):n.toFirestore(e):e,r}class Zr{constructor(e,t){this.hasPendingWrites=e,this.fromCache=t}isEqual(e){return this.hasPendingWrites===e.hasPendingWrites&&this.fromCache===e.fromCache}}class Ln extends Np{constructor(e,t,r,s,i,a){super(e,t,r,s,a),this._firestore=e,this._firestoreImpl=e,this.metadata=i}exists(){return super.exists()}data(e={}){if(this._document){if(this._converter){const t=new wi(this._firestore,this._userDataWriter,this._key,this._document,this.metadata,null);return this._converter.fromFirestore(t,e)}return this._userDataWriter.convertValue(this._document.data.value,e.serverTimestamps)}}get(e,t={}){if(this._document){const r=this._document.data.field(Fc("DocumentSnapshot.get",e));if(r!==null)return this._userDataWriter.convertValue(r,t.serverTimestamps)}}toJSON(){if(this.metadata.hasPendingWrites)throw new K(D.FAILED_PRECONDITION,"DocumentSnapshot.toJSON() attempted to serialize a document with pending writes. Await waitForPendingWrites() before invoking toJSON().");const e=this._document,t={};return t.type=Ln._jsonSchemaVersion,t.bundle="",t.bundleSource="DocumentSnapshot",t.bundleName=this._key.toString(),!e||!e.isValidDocument()||!e.isFoundDocument()?t:(this._userDataWriter.convertObjectMap(e.data.value.mapValue.fields,"previous"),t.bundle=(this._firestore,this.ref.path,"NOT SUPPORTED"),t)}}Ln._jsonSchemaVersion="firestore/documentSnapshot/1.0",Ln._jsonSchema={type:Re("string",Ln._jsonSchemaVersion),bundleSource:Re("string","DocumentSnapshot"),bundleName:Re("string"),bundle:Re("string")};class wi extends Ln{data(e={}){return super.data(e)}}class cs{constructor(e,t,r,s){this._firestore=e,this._userDataWriter=t,this._snapshot=s,this.metadata=new Zr(s.hasPendingWrites,s.fromCache),this.query=r}get docs(){const e=[];return this.forEach(t=>e.push(t)),e}get size(){return this._snapshot.docs.size}get empty(){return this.size===0}forEach(e,t){this._snapshot.docs.forEach(r=>{e.call(t,new wi(this._firestore,this._userDataWriter,r.key,r,new Zr(this._snapshot.mutatedKeys.has(r.key),this._snapshot.fromCache),this.query.converter))})}docChanges(e={}){const t=!!e.includeMetadataChanges;if(t&&this._snapshot.excludesMetadataChanges)throw new K(D.INVALID_ARGUMENT,"To include metadata changes with your document changes, you must also pass { includeMetadataChanges:true } to onSnapshot().");return this._cachedChanges&&this._cachedChangesIncludeMetadataChanges===t||(this._cachedChanges=function(s,i){if(s._snapshot.oldDocs.isEmpty()){let a=0;return s._snapshot.docChanges.map(c=>{const l=new wi(s._firestore,s._userDataWriter,c.doc.key,c.doc,new Zr(s._snapshot.mutatedKeys.has(c.doc.key),s._snapshot.fromCache),s.query.converter);return c.doc,{type:"added",doc:l,oldIndex:-1,newIndex:a++}})}{let a=s._snapshot.oldDocs;return s._snapshot.docChanges.filter(c=>i||c.type!==3).map(c=>{const l=new wi(s._firestore,s._userDataWriter,c.doc.key,c.doc,new Zr(s._snapshot.mutatedKeys.has(c.doc.key),s._snapshot.fromCache),s.query.converter);let h=-1,f=-1;return c.type!==0&&(h=a.indexOf(c.doc.key),a=a.delete(c.doc.key)),c.type!==1&&(a=a.add(c.doc),f=a.indexOf(c.doc.key)),{type:KI(c.type),doc:l,oldIndex:h,newIndex:f}})}}(this,t),this._cachedChangesIncludeMetadataChanges=t),this._cachedChanges}toJSON(){if(this.metadata.hasPendingWrites)throw new K(D.FAILED_PRECONDITION,"QuerySnapshot.toJSON() attempted to serialize a document with pending writes. Await waitForPendingWrites() before invoking toJSON().");const e={};e.type=cs._jsonSchemaVersion,e.bundleSource="QuerySnapshot",e.bundleName=lc.newId(),this._firestore._databaseId.database,this._firestore._databaseId.projectId;const t=[],r=[],s=[];return this.docs.forEach(i=>{i._document!==null&&(t.push(i._document),r.push(this._userDataWriter.convertObjectMap(i._document.data.value.mapValue.fields,"previous")),s.push(i.ref.path))}),e.bundle=(this._firestore,this.query._query,e.bundleName,"NOT SUPPORTED"),e}}function KI(n){switch(n){case 0:return"added";case 2:case 3:return"modified";case 1:return"removed";default:return Z(61501,{type:n})}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */cs._jsonSchemaVersion="firestore/querySnapshot/1.0",cs._jsonSchema={type:Re("string",cs._jsonSchemaVersion),bundleSource:Re("string","QuerySnapshot"),bundleName:Re("string"),bundle:Re("string")};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Sk(n){n=gs(n,Fe);const e=gs(n.firestore,Vc),t=Ip(e);return CI(t,n._key).then(r=>YI(e,n,r))}function Ak(n,e,t){n=gs(n,Fe);const r=gs(n.firestore,Vc),s=GI(n.converter,e,t),i=UI(r);return JI(r,[BI(i,"setDoc",n._key,s,n.converter!==null,t).toMutation(n._key,xt.none())])}function JI(n,e){const t=Ip(n);return PI(t,e)}function YI(n,e,t){const r=t.docs.get(e._key),s=new HI(n);return new Ln(n,s,e._key,r,new Zr(t.hasPendingWrites,t.fromCache),e.converter)}(function(e,t=!0){Tv(zn),tt(new Xe("firestore",(r,{instanceIdentifier:s,options:i})=>{const a=r.getProvider("app").getImmediate(),c=new Vc(new Rv(r.getProvider("auth-internal")),new Nv(a,r.getProvider("app-check-internal")),Jv(a,s),a);return i={useFetchStreams:t,...i},c._setSettings(i),c},"PUBLIC").setMultipleInstances(!0)),$e(Th,Sh,e),$e(Th,Sh,"esm2020")})();const Dp="@firebase/installations",Uc="0.6.22";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Op=1e4,Mp=`w:${Uc}`,xp="FIS_v2",QI="https://firebaseinstallations.googleapis.com/v1",XI=60*60*1e3,ZI="installations",eT="Installations";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const tT={"missing-app-config-values":'Missing App configuration value: "{$valueName}"',"not-registered":"Firebase Installation is not registered.","installation-not-found":"Firebase Installation not found.","request-failed":'{$requestName} request failed with error "{$serverCode} {$serverStatus}: {$serverMessage}"',"app-offline":"Could not process request. Application offline.","delete-pending-registration":"Can't delete installation while there is a pending registration request."},$n=new vn(ZI,eT,tT);function Vp(n){return n instanceof ct&&n.code.includes("request-failed")}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Lp({projectId:n}){return`${QI}/projects/${n}/installations`}function Fp(n){return{token:n.token,requestStatus:2,expiresIn:rT(n.expiresIn),creationTime:Date.now()}}async function Up(n,e){const r=(await e.json()).error;return $n.create("request-failed",{requestName:n,serverCode:r.code,serverMessage:r.message,serverStatus:r.status})}function Bp({apiKey:n}){return new Headers({"Content-Type":"application/json",Accept:"application/json","x-goog-api-key":n})}function nT(n,{refreshToken:e}){const t=Bp(n);return t.append("Authorization",sT(e)),t}async function $p(n){const e=await n();return e.status>=500&&e.status<600?n():e}function rT(n){return Number(n.replace("s","000"))}function sT(n){return`${xp} ${n}`}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function iT({appConfig:n,heartbeatServiceProvider:e},{fid:t}){const r=Lp(n),s=Bp(n),i=e.getImmediate({optional:!0});if(i){const h=await i.getHeartbeatsHeader();h&&s.append("x-firebase-client",h)}const a={fid:t,authVersion:xp,appId:n.appId,sdkVersion:Mp},c={method:"POST",headers:s,body:JSON.stringify(a)},l=await $p(()=>fetch(r,c));if(l.ok){const h=await l.json();return{fid:h.fid||t,registrationStatus:2,refreshToken:h.refreshToken,authToken:Fp(h.authToken)}}else throw await Up("Create Installation",l)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function jp(n){return new Promise(e=>{setTimeout(e,n)})}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function oT(n){return btoa(String.fromCharCode(...n)).replace(/\+/g,"-").replace(/\//g,"_")}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const aT=/^[cdef][\w-]{21}$/,Fa="";function cT(){try{const n=new Uint8Array(17);(self.crypto||self.msCrypto).getRandomValues(n),n[0]=112+n[0]%16;const t=lT(n);return aT.test(t)?t:Fa}catch{return Fa}}function lT(n){return oT(n).substr(0,22)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function bo(n){return`${n.appName}!${n.appId}`}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const zp=new Map;function qp(n,e){const t=bo(n);Hp(t,e),uT(t,e)}function Hp(n,e){const t=zp.get(n);if(t)for(const r of t)r(e)}function uT(n,e){const t=hT();t&&t.postMessage({key:n,fid:e}),dT()}let xn=null;function hT(){return!xn&&"BroadcastChannel"in self&&(xn=new BroadcastChannel("[Firebase] FID Change"),xn.onmessage=n=>{Hp(n.data.key,n.data.fid)}),xn}function dT(){zp.size===0&&xn&&(xn.close(),xn=null)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const fT="firebase-installations-database",pT=1,jn="firebase-installations-store";let ta=null;function Bc(){return ta||(ta=vd(fT,pT,{upgrade:(n,e)=>{switch(e){case 0:n.createObjectStore(jn)}}})),ta}async function Wi(n,e){const t=bo(n),s=(await Bc()).transaction(jn,"readwrite"),i=s.objectStore(jn),a=await i.get(t);return await i.put(e,t),await s.done,(!a||a.fid!==e.fid)&&qp(n,e.fid),e}async function Wp(n){const e=bo(n),r=(await Bc()).transaction(jn,"readwrite");await r.objectStore(jn).delete(e),await r.done}async function Eo(n,e){const t=bo(n),s=(await Bc()).transaction(jn,"readwrite"),i=s.objectStore(jn),a=await i.get(t),c=e(a);return c===void 0?await i.delete(t):await i.put(c,t),await s.done,c&&(!a||a.fid!==c.fid)&&qp(n,c.fid),c}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function $c(n){let e;const t=await Eo(n.appConfig,r=>{const s=mT(r),i=gT(n,s);return e=i.registrationPromise,i.installationEntry});return t.fid===Fa?{installationEntry:await e}:{installationEntry:t,registrationPromise:e}}function mT(n){const e=n||{fid:cT(),registrationStatus:0};return Gp(e)}function gT(n,e){if(e.registrationStatus===0){if(!navigator.onLine){const s=Promise.reject($n.create("app-offline"));return{installationEntry:e,registrationPromise:s}}const t={fid:e.fid,registrationStatus:1,registrationTime:Date.now()},r=yT(n,t);return{installationEntry:t,registrationPromise:r}}else return e.registrationStatus===1?{installationEntry:e,registrationPromise:_T(n)}:{installationEntry:e}}async function yT(n,e){try{const t=await iT(n,e);return Wi(n.appConfig,t)}catch(t){throw Vp(t)&&t.customData.serverCode===409?await Wp(n.appConfig):await Wi(n.appConfig,{fid:e.fid,registrationStatus:0}),t}}async function _T(n){let e=await Ah(n.appConfig);for(;e.registrationStatus===1;)await jp(100),e=await Ah(n.appConfig);if(e.registrationStatus===0){const{installationEntry:t,registrationPromise:r}=await $c(n);return r||t}return e}function Ah(n){return Eo(n,e=>{if(!e)throw $n.create("installation-not-found");return Gp(e)})}function Gp(n){return wT(n)?{fid:n.fid,registrationStatus:0}:n}function wT(n){return n.registrationStatus===1&&n.registrationTime+Op<Date.now()}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function vT({appConfig:n,heartbeatServiceProvider:e},t){const r=bT(n,t),s=nT(n,t),i=e.getImmediate({optional:!0});if(i){const h=await i.getHeartbeatsHeader();h&&s.append("x-firebase-client",h)}const a={installation:{sdkVersion:Mp,appId:n.appId}},c={method:"POST",headers:s,body:JSON.stringify(a)},l=await $p(()=>fetch(r,c));if(l.ok){const h=await l.json();return Fp(h)}else throw await Up("Generate Auth Token",l)}function bT(n,{fid:e}){return`${Lp(n)}/${e}/authTokens:generate`}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function jc(n,e=!1){let t;const r=await Eo(n.appConfig,i=>{if(!Kp(i))throw $n.create("not-registered");const a=i.authToken;if(!e&&TT(a))return i;if(a.requestStatus===1)return t=ET(n,e),i;{if(!navigator.onLine)throw $n.create("app-offline");const c=AT(i);return t=IT(n,c),c}});return t?await t:r.authToken}async function ET(n,e){let t=await kh(n.appConfig);for(;t.authToken.requestStatus===1;)await jp(100),t=await kh(n.appConfig);const r=t.authToken;return r.requestStatus===0?jc(n,e):r}function kh(n){return Eo(n,e=>{if(!Kp(e))throw $n.create("not-registered");const t=e.authToken;return kT(t)?{...e,authToken:{requestStatus:0}}:e})}async function IT(n,e){try{const t=await vT(n,e),r={...e,authToken:t};return await Wi(n.appConfig,r),t}catch(t){if(Vp(t)&&(t.customData.serverCode===401||t.customData.serverCode===404))await Wp(n.appConfig);else{const r={...e,authToken:{requestStatus:0}};await Wi(n.appConfig,r)}throw t}}function Kp(n){return n!==void 0&&n.registrationStatus===2}function TT(n){return n.requestStatus===2&&!ST(n)}function ST(n){const e=Date.now();return e<n.creationTime||n.creationTime+n.expiresIn<e+XI}function AT(n){const e={requestStatus:1,requestTime:Date.now()};return{...n,authToken:e}}function kT(n){return n.requestStatus===1&&n.requestTime+Op<Date.now()}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function RT(n){const e=n,{installationEntry:t,registrationPromise:r}=await $c(e);return r?r.catch(console.error):jc(e).catch(console.error),t.fid}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function CT(n,e=!1){const t=n;return await PT(t),(await jc(t,e)).token}async function PT(n){const{registrationPromise:e}=await $c(n);e&&await e}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function NT(n){if(!n||!n.options)throw na("App Configuration");if(!n.name)throw na("App Name");const e=["projectId","apiKey","appId"];for(const t of e)if(!n.options[t])throw na(t);return{appName:n.name,projectId:n.options.projectId,apiKey:n.options.apiKey,appId:n.options.appId}}function na(n){return $n.create("missing-app-config-values",{valueName:n})}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Jp="installations",DT="installations-internal",OT=n=>{const e=n.getProvider("app").getImmediate(),t=NT(e),r=$t(e,"heartbeat");return{app:e,appConfig:t,heartbeatServiceProvider:r,_delete:()=>Promise.resolve()}},MT=n=>{const e=n.getProvider("app").getImmediate(),t=$t(e,Jp).getImmediate();return{getId:()=>RT(t),getToken:s=>CT(t,s)}};function xT(){tt(new Xe(Jp,OT,"PUBLIC")),tt(new Xe(DT,MT,"PRIVATE"))}xT();$e(Dp,Uc);$e(Dp,Uc,"esm2020");/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Gi="analytics",VT="firebase_id",LT="origin",FT=60*1e3,UT="https://firebase.googleapis.com/v1alpha/projects/-/apps/{app-id}/webConfig",zc="https://www.googletagmanager.com/gtag/js";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Qe=new Ps("@firebase/analytics");/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const BT={"already-exists":"A Firebase Analytics instance with the appId {$id}  already exists. Only one Firebase Analytics instance can be created for each appId.","already-initialized":"initializeAnalytics() cannot be called again with different options than those it was initially called with. It can be called again with the same options to return the existing instance, or getAnalytics() can be used to get a reference to the already-initialized instance.","already-initialized-settings":"Firebase Analytics has already been initialized.settings() must be called before initializing any Analytics instanceor it will have no effect.","interop-component-reg-failed":"Firebase Analytics Interop Component failed to instantiate: {$reason}","invalid-analytics-context":"Firebase Analytics is not supported in this environment. Wrap initialization of analytics in analytics.isSupported() to prevent initialization in unsupported environments. Details: {$errorInfo}","indexeddb-unavailable":"IndexedDB unavailable or restricted in this environment. Wrap initialization of analytics in analytics.isSupported() to prevent initialization in unsupported environments. Details: {$errorInfo}","fetch-throttle":"The config fetch request timed out while in an exponential backoff state. Unix timestamp in milliseconds when fetch request throttling ends: {$throttleEndTimeMillis}.","config-fetch-failed":"Dynamic config fetch failed: [{$httpStatus}] {$responseMessage}","no-api-key":'The "apiKey" field is empty in the local Firebase config. Firebase Analytics requires this field tocontain a valid API key.',"no-app-id":'The "appId" field is empty in the local Firebase config. Firebase Analytics requires this field tocontain a valid app ID.',"no-client-id":'The "client_id" field is empty.',"invalid-gtag-resource":"Trusted Types detected an invalid gtag resource: {$gtagURL}."},rt=new vn("analytics","Analytics",BT);/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function $T(n){if(!n.startsWith(zc)){const e=rt.create("invalid-gtag-resource",{gtagURL:n});return Qe.warn(e.message),""}return n}function Yp(n){return Promise.all(n.map(e=>e.catch(t=>t)))}function jT(n,e){let t;return window.trustedTypes&&(t=window.trustedTypes.createPolicy(n,e)),t}function zT(n,e){const t=jT("firebase-js-sdk-policy",{createScriptURL:$T}),r=document.createElement("script"),s=`${zc}?l=${n}&id=${e}`;r.src=t?t?.createScriptURL(s):s,r.async=!0,document.head.appendChild(r)}function qT(n){let e=[];return Array.isArray(window[n])?e=window[n]:window[n]=e,e}async function HT(n,e,t,r,s,i){const a=r[s];try{if(a)await e[a];else{const l=(await Yp(t)).find(h=>h.measurementId===s);l&&await e[l.appId]}}catch(c){Qe.error(c)}n("config",s,i)}async function WT(n,e,t,r,s){try{let i=[];if(s&&s.send_to){let a=s.send_to;Array.isArray(a)||(a=[a]);const c=await Yp(t);for(const l of a){const h=c.find(m=>m.measurementId===l),f=h&&e[h.appId];if(f)i.push(f);else{i=[];break}}}i.length===0&&(i=Object.values(e)),await Promise.all(i),n("event",r,s||{})}catch(i){Qe.error(i)}}function GT(n,e,t,r){async function s(i,...a){try{if(i==="event"){const[c,l]=a;await WT(n,e,t,c,l)}else if(i==="config"){const[c,l]=a;await HT(n,e,t,r,c,l)}else if(i==="consent"){const[c,l]=a;n("consent",c,l)}else if(i==="get"){const[c,l,h]=a;n("get",c,l,h)}else if(i==="set"){const[c]=a;n("set",c)}else n(i,...a)}catch(c){Qe.error(c)}}return s}function KT(n,e,t,r,s){let i=function(...a){window[r].push(arguments)};return window[s]&&typeof window[s]=="function"&&(i=window[s]),window[s]=GT(i,n,e,t),{gtagCore:i,wrappedGtag:window[s]}}function JT(n){const e=window.document.getElementsByTagName("script");for(const t of Object.values(e))if(t.src&&t.src.includes(zc)&&t.src.includes(n))return t;return null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const YT=30,QT=1e3;class XT{constructor(e={},t=QT){this.throttleMetadata=e,this.intervalMillis=t}getThrottleMetadata(e){return this.throttleMetadata[e]}setThrottleMetadata(e,t){this.throttleMetadata[e]=t}deleteThrottleMetadata(e){delete this.throttleMetadata[e]}}const Qp=new XT;function ZT(n){return new Headers({Accept:"application/json","x-goog-api-key":n})}async function eS(n){const{appId:e,apiKey:t}=n,r={method:"GET",headers:ZT(t)},s=UT.replace("{app-id}",e),i=await fetch(s,r);if(i.status!==200&&i.status!==304){let a="";try{const c=await i.json();c.error?.message&&(a=c.error.message)}catch{}throw rt.create("config-fetch-failed",{httpStatus:i.status,responseMessage:a})}return i.json()}async function tS(n,e=Qp,t){const{appId:r,apiKey:s,measurementId:i}=n.options;if(!r)throw rt.create("no-app-id");if(!s){if(i)return{measurementId:i,appId:r};throw rt.create("no-api-key")}const a=e.getThrottleMetadata(r)||{backoffCount:0,throttleEndTimeMillis:Date.now()},c=new sS;return setTimeout(async()=>{c.abort()},FT),Xp({appId:r,apiKey:s,measurementId:i},a,c,e)}async function Xp(n,{throttleEndTimeMillis:e,backoffCount:t},r,s=Qp){const{appId:i,measurementId:a}=n;try{await nS(r,e)}catch(c){if(a)return Qe.warn(`Timed out fetching this Firebase app's measurement ID from the server. Falling back to the measurement ID ${a} provided in the "measurementId" field in the local Firebase config. [${c?.message}]`),{appId:i,measurementId:a};throw c}try{const c=await eS(n);return s.deleteThrottleMetadata(i),c}catch(c){const l=c;if(!rS(l)){if(s.deleteThrottleMetadata(i),a)return Qe.warn(`Failed to fetch this Firebase app's measurement ID from the server. Falling back to the measurement ID ${a} provided in the "measurementId" field in the local Firebase config. [${l?.message}]`),{appId:i,measurementId:a};throw c}const h=Number(l?.customData?.httpStatus)===503?da(t,s.intervalMillis,YT):da(t,s.intervalMillis),f={throttleEndTimeMillis:Date.now()+h,backoffCount:t+1};return s.setThrottleMetadata(i,f),Qe.debug(`Calling attemptFetch again in ${h} millis`),Xp(n,f,r,s)}}function nS(n,e){return new Promise((t,r)=>{const s=Math.max(e-Date.now(),0),i=setTimeout(t,s);n.addEventListener(()=>{clearTimeout(i),r(rt.create("fetch-throttle",{throttleEndTimeMillis:e}))})})}function rS(n){if(!(n instanceof ct)||!n.customData)return!1;const e=Number(n.customData.httpStatus);return e===429||e===500||e===503||e===504}class sS{constructor(){this.listeners=[]}addEventListener(e){this.listeners.push(e)}abort(){this.listeners.forEach(e=>e())}}async function iS(n,e,t,r,s){if(s&&s.global){n("event",t,r);return}else{const i=await e,a={...r,send_to:i};n("event",t,a)}}async function oS(n,e,t,r){if(r&&r.global){const s={};for(const i of Object.keys(t))s[`user_properties.${i}`]=t[i];return n("set",s),Promise.resolve()}else{const s=await e;n("config",s,{update:!0,user_properties:t})}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function aS(){if(io())try{await gd()}catch(n){return Qe.warn(rt.create("indexeddb-unavailable",{errorInfo:n?.toString()}).message),!1}else return Qe.warn(rt.create("indexeddb-unavailable",{errorInfo:"IndexedDB is not available in this environment."}).message),!1;return!0}async function cS(n,e,t,r,s,i,a){const c=tS(n);c.then(E=>{t[E.measurementId]=E.appId,n.options.measurementId&&E.measurementId!==n.options.measurementId&&Qe.warn(`The measurement ID in the local Firebase config (${n.options.measurementId}) does not match the measurement ID fetched from the server (${E.measurementId}). To ensure analytics events are always sent to the correct Analytics property, update the measurement ID field in the local config or remove it from the local config.`)}).catch(E=>Qe.error(E)),e.push(c);const l=aS().then(E=>{if(E)return r.getId()}),[h,f]=await Promise.all([c,l]);JT(i)||zT(i,h.measurementId),s("js",new Date);const m=a?.config??{};return m[LT]="firebase",m.update=!0,f!=null&&(m[VT]=f),s("config",h.measurementId,m),h.measurementId}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class lS{constructor(e){this.app=e}_delete(){return delete hr[this.app.options.appId],Promise.resolve()}}let hr={},Rh=[];const Ch={};let ra="dataLayer",uS="gtag",Ph,qc,Nh=!1;function hS(){const n=[];if(md()&&n.push("This is a browser extension environment."),$g()||n.push("Cookies are not available."),n.length>0){const e=n.map((r,s)=>`(${s+1}) ${r}`).join(" "),t=rt.create("invalid-analytics-context",{errorInfo:e});Qe.warn(t.message)}}function dS(n,e,t){hS();const r=n.options.appId;if(!r)throw rt.create("no-app-id");if(!n.options.apiKey)if(n.options.measurementId)Qe.warn(`The "apiKey" field is empty in the local Firebase config. This is needed to fetch the latest measurement ID for this Firebase app. Falling back to the measurement ID ${n.options.measurementId} provided in the "measurementId" field in the local Firebase config.`);else throw rt.create("no-api-key");if(hr[r]!=null)throw rt.create("already-exists",{id:r});if(!Nh){qT(ra);const{wrappedGtag:i,gtagCore:a}=KT(hr,Rh,Ch,ra,uS);qc=i,Ph=a,Nh=!0}return hr[r]=cS(n,Rh,Ch,e,Ph,ra,t),new lS(n)}function fS(n=Ns()){n=Ce(n);const e=$t(n,Gi);return e.isInitialized()?e.getImmediate():pS(n)}function pS(n,e={}){const t=$t(n,Gi);if(t.isInitialized()){const s=t.getImmediate();if(un(e,t.getOptions()))return s;throw rt.create("already-initialized")}return t.initialize({options:e})}function mS(n,e,t){n=Ce(n),oS(qc,hr[n.app.options.appId],e,t).catch(r=>Qe.error(r))}function gS(n,e,t,r){n=Ce(n),iS(qc,hr[n.app.options.appId],e,t,r).catch(s=>Qe.error(s))}const Dh="@firebase/analytics",Oh="0.10.22";function yS(){tt(new Xe(Gi,(e,{options:t})=>{const r=e.getProvider("app").getImmediate(),s=e.getProvider("installations-internal").getImmediate();return dS(r,s,t)},"PUBLIC")),tt(new Xe("analytics-internal",n,"PRIVATE")),$e(Dh,Oh),$e(Dh,Oh,"esm2020");function n(e){try{const t=e.getProvider(Gi).getImmediate();return{logEvent:(r,s,i)=>gS(t,r,s,i),setUserProperties:(r,s)=>mS(t,r,s)}}catch(t){throw rt.create("interop-component-reg-failed",{reason:t})}}}yS();/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Zp="firebasestorage.googleapis.com",_S="storageBucket",wS=2*60*1e3,vS=10*60*1e3;/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ct extends ct{constructor(e,t,r=0){super(sa(e),`Firebase Storage: ${t} (${sa(e)})`),this.status_=r,this.customData={serverResponse:null},this._baseMessage=this.message,Object.setPrototypeOf(this,Ct.prototype)}get status(){return this.status_}set status(e){this.status_=e}_codeEquals(e){return sa(e)===this.code}get serverResponse(){return this.customData.serverResponse}set serverResponse(e){this.customData.serverResponse=e,this.customData.serverResponse?this.message=`${this._baseMessage}
${this.customData.serverResponse}`:this.message=this._baseMessage}}var kt;(function(n){n.UNKNOWN="unknown",n.OBJECT_NOT_FOUND="object-not-found",n.BUCKET_NOT_FOUND="bucket-not-found",n.PROJECT_NOT_FOUND="project-not-found",n.QUOTA_EXCEEDED="quota-exceeded",n.UNAUTHENTICATED="unauthenticated",n.UNAUTHORIZED="unauthorized",n.UNAUTHORIZED_APP="unauthorized-app",n.RETRY_LIMIT_EXCEEDED="retry-limit-exceeded",n.INVALID_CHECKSUM="invalid-checksum",n.CANCELED="canceled",n.INVALID_EVENT_NAME="invalid-event-name",n.INVALID_URL="invalid-url",n.INVALID_DEFAULT_BUCKET="invalid-default-bucket",n.NO_DEFAULT_BUCKET="no-default-bucket",n.CANNOT_SLICE_BLOB="cannot-slice-blob",n.SERVER_FILE_WRONG_SIZE="server-file-wrong-size",n.NO_DOWNLOAD_URL="no-download-url",n.INVALID_ARGUMENT="invalid-argument",n.INVALID_ARGUMENT_COUNT="invalid-argument-count",n.APP_DELETED="app-deleted",n.INVALID_ROOT_OPERATION="invalid-root-operation",n.INVALID_FORMAT="invalid-format",n.INTERNAL_ERROR="internal-error",n.UNSUPPORTED_ENVIRONMENT="unsupported-environment"})(kt||(kt={}));function sa(n){return"storage/"+n}function bS(){const n="An unknown error occurred, please check the error payload for server response.";return new Ct(kt.UNKNOWN,n)}function ES(){return new Ct(kt.RETRY_LIMIT_EXCEEDED,"Max retry time for operation exceeded, please try again.")}function IS(){return new Ct(kt.CANCELED,"User canceled the upload/download.")}function TS(n){return new Ct(kt.INVALID_URL,"Invalid URL '"+n+"'.")}function SS(n){return new Ct(kt.INVALID_DEFAULT_BUCKET,"Invalid default bucket '"+n+"'.")}function Mh(n){return new Ct(kt.INVALID_ARGUMENT,n)}function em(){return new Ct(kt.APP_DELETED,"The Firebase app was deleted.")}function AS(n){return new Ct(kt.INVALID_ROOT_OPERATION,"The operation '"+n+"' cannot be performed on a root reference, create a non-root reference using child, such as .child('file.png').")}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class dt{constructor(e,t){this.bucket=e,this.path_=t}get path(){return this.path_}get isRoot(){return this.path.length===0}fullServerUrl(){const e=encodeURIComponent;return"/b/"+e(this.bucket)+"/o/"+e(this.path)}bucketOnlyServerUrl(){return"/b/"+encodeURIComponent(this.bucket)+"/o"}static makeFromBucketSpec(e,t){let r;try{r=dt.makeFromUrl(e,t)}catch{return new dt(e,"")}if(r.path==="")return r;throw SS(e)}static makeFromUrl(e,t){let r=null;const s="([A-Za-z0-9.\\-_]+)";function i(N){N.path.charAt(N.path.length-1)==="/"&&(N.path_=N.path_.slice(0,-1))}const a="(/(.*))?$",c=new RegExp("^gs://"+s+a,"i"),l={bucket:1,path:3};function h(N){N.path_=decodeURIComponent(N.path)}const f="v[A-Za-z0-9_]+",m=t.replace(/[.]/g,"\\."),E="(/([^?#]*).*)?$",S=new RegExp(`^https?://${m}/${f}/b/${s}/o${E}`,"i"),C={bucket:1,path:3},k=t===Zp?"(?:storage.googleapis.com|storage.cloud.google.com)":t,T="([^?#]*)",M=new RegExp(`^https?://${k}/${s}/${T}`,"i"),O=[{regex:c,indices:l,postModify:i},{regex:S,indices:C,postModify:h},{regex:M,indices:{bucket:1,path:2},postModify:h}];for(let N=0;N<O.length;N++){const x=O[N],V=x.regex.exec(e);if(V){const _=V[x.indices.bucket];let p=V[x.indices.path];p||(p=""),r=new dt(_,p),x.postModify(r);break}}if(r==null)throw TS(e);return r}}class kS{constructor(e){this.promise_=Promise.reject(e)}getPromise(){return this.promise_}cancel(e=!1){}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function RS(n,e,t){let r=1,s=null,i=null,a=!1,c=0;function l(){return c===2}let h=!1;function f(...T){h||(h=!0,e.apply(null,T))}function m(T){s=setTimeout(()=>{s=null,n(S,l())},T)}function E(){i&&clearTimeout(i)}function S(T,...M){if(h){E();return}if(T){E(),f.call(null,T,...M);return}if(l()||a){E(),f.call(null,T,...M);return}r<64&&(r*=2);let O;c===1?(c=2,O=0):O=(r+Math.random())*1e3,m(O)}let C=!1;function k(T){C||(C=!0,E(),!h&&(s!==null?(T||(c=2),clearTimeout(s),m(0)):T||(c=1)))}return m(0),i=setTimeout(()=>{a=!0,k(!0)},t),k}function CS(n){n(!1)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function PS(n){return n!==void 0}function xh(n,e,t,r){if(r<e)throw Mh(`Invalid value for '${n}'. Expected ${e} or greater.`);if(r>t)throw Mh(`Invalid value for '${n}'. Expected ${t} or less.`)}function NS(n){const e=encodeURIComponent;let t="?";for(const r in n)if(n.hasOwnProperty(r)){const s=e(r)+"="+e(n[r]);t=t+s+"&"}return t=t.slice(0,-1),t}var Ki;(function(n){n[n.NO_ERROR=0]="NO_ERROR",n[n.NETWORK_ERROR=1]="NETWORK_ERROR",n[n.ABORT=2]="ABORT"})(Ki||(Ki={}));/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function DS(n,e){const t=n>=500&&n<600,s=[408,429].indexOf(n)!==-1,i=e.indexOf(n)!==-1;return t||s||i}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class OS{constructor(e,t,r,s,i,a,c,l,h,f,m,E=!0,S=!1){this.url_=e,this.method_=t,this.headers_=r,this.body_=s,this.successCodes_=i,this.additionalRetryCodes_=a,this.callback_=c,this.errorCallback_=l,this.timeout_=h,this.progressCallback_=f,this.connectionFactory_=m,this.retry=E,this.isUsingEmulator=S,this.pendingConnection_=null,this.backoffId_=null,this.canceled_=!1,this.appDelete_=!1,this.promise_=new Promise((C,k)=>{this.resolve_=C,this.reject_=k,this.start_()})}start_(){const e=(r,s)=>{if(s){r(!1,new ii(!1,null,!0));return}const i=this.connectionFactory_();this.pendingConnection_=i;const a=c=>{const l=c.loaded,h=c.lengthComputable?c.total:-1;this.progressCallback_!==null&&this.progressCallback_(l,h)};this.progressCallback_!==null&&i.addUploadProgressListener(a),i.send(this.url_,this.method_,this.isUsingEmulator,this.body_,this.headers_).then(()=>{this.progressCallback_!==null&&i.removeUploadProgressListener(a),this.pendingConnection_=null;const c=i.getErrorCode()===Ki.NO_ERROR,l=i.getStatus();if(!c||DS(l,this.additionalRetryCodes_)&&this.retry){const f=i.getErrorCode()===Ki.ABORT;r(!1,new ii(!1,null,f));return}const h=this.successCodes_.indexOf(l)!==-1;r(!0,new ii(h,i))})},t=(r,s)=>{const i=this.resolve_,a=this.reject_,c=s.connection;if(s.wasSuccessCode)try{const l=this.callback_(c,c.getResponse());PS(l)?i(l):i()}catch(l){a(l)}else if(c!==null){const l=bS();l.serverResponse=c.getErrorText(),this.errorCallback_?a(this.errorCallback_(c,l)):a(l)}else if(s.canceled){const l=this.appDelete_?em():IS();a(l)}else{const l=ES();a(l)}};this.canceled_?t(!1,new ii(!1,null,!0)):this.backoffId_=RS(e,t,this.timeout_)}getPromise(){return this.promise_}cancel(e){this.canceled_=!0,this.appDelete_=e||!1,this.backoffId_!==null&&CS(this.backoffId_),this.pendingConnection_!==null&&this.pendingConnection_.abort()}}class ii{constructor(e,t,r){this.wasSuccessCode=e,this.connection=t,this.canceled=!!r}}function MS(n,e){e!==null&&e.length>0&&(n.Authorization="Firebase "+e)}function xS(n,e){n["X-Firebase-Storage-Version"]="webjs/"+(e??"AppManager")}function VS(n,e){e&&(n["X-Firebase-GMPID"]=e)}function LS(n,e){e!==null&&(n["X-Firebase-AppCheck"]=e)}function FS(n,e,t,r,s,i,a=!0,c=!1){const l=NS(n.urlParams),h=n.url+l,f=Object.assign({},n.headers);return VS(f,e),MS(f,t),xS(f,i),LS(f,r),new OS(h,n.method,f,n.body,n.successCodes,n.additionalRetryCodes,n.handler,n.errorHandler,n.timeout,n.progressCallback,s,a,c)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function US(n){if(n.length===0)return null;const e=n.lastIndexOf("/");return e===-1?"":n.slice(0,e)}function BS(n){const e=n.lastIndexOf("/",n.length-2);return e===-1?n:n.slice(e+1)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ji{constructor(e,t){this._service=e,t instanceof dt?this._location=t:this._location=dt.makeFromUrl(t,e.host)}toString(){return"gs://"+this._location.bucket+"/"+this._location.path}_newRef(e,t){return new Ji(e,t)}get root(){const e=new dt(this._location.bucket,"");return this._newRef(this._service,e)}get bucket(){return this._location.bucket}get fullPath(){return this._location.path}get name(){return BS(this._location.path)}get storage(){return this._service}get parent(){const e=US(this._location.path);if(e===null)return null;const t=new dt(this._location.bucket,e);return new Ji(this._service,t)}_throwIfRoot(e){if(this._location.path==="")throw AS(e)}}function Vh(n,e){const t=e?.[_S];return t==null?null:dt.makeFromBucketSpec(t,n)}class $S{constructor(e,t,r,s,i,a=!1){this.app=e,this._authProvider=t,this._appCheckProvider=r,this._url=s,this._firebaseVersion=i,this._isUsingEmulator=a,this._bucket=null,this._host=Zp,this._protocol="https",this._appId=null,this._deleted=!1,this._maxOperationRetryTime=wS,this._maxUploadRetryTime=vS,this._requests=new Set,s!=null?this._bucket=dt.makeFromBucketSpec(s,this._host):this._bucket=Vh(this._host,this.app.options)}get host(){return this._host}set host(e){this._host=e,this._url!=null?this._bucket=dt.makeFromBucketSpec(this._url,e):this._bucket=Vh(e,this.app.options)}get maxUploadRetryTime(){return this._maxUploadRetryTime}set maxUploadRetryTime(e){xh("time",0,Number.POSITIVE_INFINITY,e),this._maxUploadRetryTime=e}get maxOperationRetryTime(){return this._maxOperationRetryTime}set maxOperationRetryTime(e){xh("time",0,Number.POSITIVE_INFINITY,e),this._maxOperationRetryTime=e}async _getAuthToken(){if(this._overrideAuthToken)return this._overrideAuthToken;const e=this._authProvider.getImmediate({optional:!0});if(e){const t=await e.getToken();if(t!==null)return t.accessToken}return null}async _getAppCheckToken(){if(Ye(this.app)&&this.app.settings.appCheckToken)return this.app.settings.appCheckToken;const e=this._appCheckProvider.getImmediate({optional:!0});return e?(await e.getToken()).token:null}_delete(){return this._deleted||(this._deleted=!0,this._requests.forEach(e=>e.cancel()),this._requests.clear()),Promise.resolve()}_makeStorageReference(e){return new Ji(this,e)}_makeRequest(e,t,r,s,i=!0){if(this._deleted)return new kS(em());{const a=FS(e,this._appId,r,s,t,this._firebaseVersion,i,this._isUsingEmulator);return this._requests.add(a),a.getPromise().then(()=>this._requests.delete(a),()=>this._requests.delete(a)),a}}async makeRequestWithTokens(e,t){const[r,s]=await Promise.all([this._getAuthToken(),this._getAppCheckToken()]);return this._makeRequest(e,t,r,s).getPromise()}}const Lh="@firebase/storage",Fh="0.14.3";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const jS="storage";function zS(n,{instanceIdentifier:e}){const t=n.getProvider("app").getImmediate(),r=n.getProvider("auth-internal"),s=n.getProvider("app-check-internal");return new $S(t,r,s,e,zn)}function qS(){tt(new Xe(jS,zS,"PUBLIC").setMultipleInstances(!0)),$e(Lh,Fh,""),$e(Lh,Fh,"esm2020")}qS();/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const HS="functions";/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class WS{constructor(e,t,r,s){this.app=e,this.auth=null,this.messaging=null,this.appCheck=null,this.serverAppAppCheckToken=null,Ye(e)&&e.settings.appCheckToken&&(this.serverAppAppCheckToken=e.settings.appCheckToken),this.auth=t.getImmediate({optional:!0}),this.messaging=r.getImmediate({optional:!0}),this.auth||t.get().then(i=>this.auth=i,()=>{}),this.messaging||r.get().then(i=>this.messaging=i,()=>{}),this.appCheck||s?.get().then(i=>this.appCheck=i,()=>{})}async getAuthToken(){if(this.auth)try{return(await this.auth.getToken())?.accessToken}catch{return}}async getMessagingToken(){if(!(!this.messaging||!("Notification"in self)||Notification.permission!=="granted"))try{return await this.messaging.getToken()}catch{return}}async getAppCheckToken(e){if(this.serverAppAppCheckToken)return this.serverAppAppCheckToken;if(this.appCheck){const t=e?await this.appCheck.getLimitedUseToken():await this.appCheck.getToken();return t.error?null:t.token}return null}async getContext(e){const t=await this.getAuthToken(),r=await this.getMessagingToken(),s=await this.getAppCheckToken(e);return{authToken:t,messagingToken:r,appCheckToken:s}}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Uh="us-central1";class GS{constructor(e,t,r,s,i=Uh,a=(...c)=>fetch(...c)){this.app=e,this.fetchImpl=a,this.emulatorOrigin=null,this.contextProvider=new WS(e,t,r,s),this.cancelAllRequests=new Promise(c=>{this.deleteService=()=>Promise.resolve(c())});try{const c=new URL(i);this.customDomain=c.origin+(c.pathname==="/"?"":c.pathname),this.region=Uh}catch{this.customDomain=null,this.region=i}}_delete(){return this.deleteService()}_url(e){const t=this.app.options.projectId;return this.emulatorOrigin!==null?`${this.emulatorOrigin}/${t}/${this.region}/${e}`:this.customDomain!==null?`${this.customDomain}/${e}`:`https://${this.region}-${t}.cloudfunctions.net/${e}`}}const Bh="@firebase/functions",$h="0.13.4";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const KS="auth-internal",JS="app-check-internal",YS="messaging-internal";function QS(n){const e=(t,{instanceIdentifier:r})=>{const s=t.getProvider("app").getImmediate(),i=t.getProvider(KS),a=t.getProvider(YS),c=t.getProvider(JS);return new GS(s,i,a,c,r)};tt(new Xe(HS,e,"PUBLIC").setMultipleInstances(!0)),$e(Bh,$h,n),$e(Bh,$h,"esm2020")}QS();/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ua=new Map,tm={activated:!1,tokenObservers:[]},XS={initialized:!1,enabled:!1};function xe(n){return Ua.get(n)||{...tm}}function ZS(n,e){return Ua.set(n,e),Ua.get(n)}function Io(){return XS}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const nm="https://content-firebaseappcheck.googleapis.com/v1",e0="exchangeRecaptchaEnterpriseToken",t0="exchangeDebugToken",jh={RETRIAL_MIN_WAIT:30*1e3,RETRIAL_MAX_WAIT:16*60*1e3},n0=24*60*60*1e3;/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class r0{constructor(e,t,r,s,i){if(this.operation=e,this.retryPolicy=t,this.getWaitDuration=r,this.lowerBound=s,this.upperBound=i,this.pending=null,this.nextErrorWaitInterval=s,s>i)throw new Error("Proactive refresh lower bound greater than upper bound!")}start(){this.nextErrorWaitInterval=this.lowerBound,this.process(!0).catch(()=>{})}stop(){this.pending&&(this.pending.reject("cancelled"),this.pending=null)}isRunning(){return!!this.pending}async process(e){this.stop();try{this.pending=new ds,this.pending.promise.catch(t=>{}),await s0(this.getNextRun(e)),this.pending.resolve(),await this.pending.promise,this.pending=new ds,this.pending.promise.catch(t=>{}),await this.operation(),this.pending.resolve(),await this.pending.promise,this.process(!0).catch(()=>{})}catch(t){this.retryPolicy(t)?this.process(!1).catch(()=>{}):this.stop()}}getNextRun(e){if(e)return this.nextErrorWaitInterval=this.lowerBound,this.getWaitDuration();{const t=this.nextErrorWaitInterval;return this.nextErrorWaitInterval*=2,this.nextErrorWaitInterval>this.upperBound&&(this.nextErrorWaitInterval=this.upperBound),t}}}function s0(n){return new Promise(e=>{setTimeout(e,n)})}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const i0={"already-initialized":"You have already called initializeAppCheck() for FirebaseApp {$appName} with different options. To avoid this error, call initializeAppCheck() with the same options as when it was originally called. This will return the already initialized instance.","use-before-activation":"App Check is being used before initializeAppCheck() is called for FirebaseApp {$appName}. Call initializeAppCheck() before instantiating other Firebase services.","fetch-network-error":"Fetch failed to connect to a network. Check Internet connection. Original error: {$originalErrorMessage}.","fetch-parse-error":"Fetch client could not parse response. Original error: {$originalErrorMessage}.","fetch-status-error":"Fetch server returned an HTTP error status. HTTP status: {$httpStatus}.","storage-open":"Error thrown when opening storage. Original error: {$originalErrorMessage}.","storage-get":"Error thrown when reading from storage. Original error: {$originalErrorMessage}.","storage-set":"Error thrown when writing to storage. Original error: {$originalErrorMessage}.","recaptcha-error":"ReCAPTCHA error.","initial-throttle":"{$httpStatus} error. Attempts allowed again after {$time}",throttled:"Requests throttled due to previous {$httpStatus} error. Attempts allowed again after {$time}"},et=new vn("appCheck","AppCheck",i0);/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function zh(n=!1){return n?self.grecaptcha?.enterprise:self.grecaptcha}function Hc(n){if(!xe(n).activated)throw et.create("use-before-activation",{appName:n.name})}function rm(n){const e=Math.round(n/1e3),t=Math.floor(e/(3600*24)),r=Math.floor((e-t*3600*24)/3600),s=Math.floor((e-t*3600*24-r*3600)/60),i=e-t*3600*24-r*3600-s*60;let a="";return t&&(a+=oi(t)+"d:"),r&&(a+=oi(r)+"h:"),a+=oi(s)+"m:"+oi(i)+"s",a}function oi(n){return n===0?"00":n>=10?n.toString():"0"+n}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Wc({url:n,body:e},t){const r={"Content-Type":"application/json"},s=t.getImmediate({optional:!0});if(s){const m=await s.getHeartbeatsHeader();m&&(r["X-Firebase-Client"]=m)}const i={method:"POST",body:JSON.stringify(e),headers:r};let a;try{a=await fetch(n,i)}catch(m){throw et.create("fetch-network-error",{originalErrorMessage:m?.message})}if(a.status!==200)throw et.create("fetch-status-error",{httpStatus:a.status});let c;try{c=await a.json()}catch(m){throw et.create("fetch-parse-error",{originalErrorMessage:m?.message})}const l=c.ttl.match(/^([\d.]+)(s)$/);if(!l||!l[2]||isNaN(Number(l[1])))throw et.create("fetch-parse-error",{originalErrorMessage:`ttl field (timeToLive) is not in standard Protobuf Duration format: ${c.ttl}`});const h=Number(l[1])*1e3,f=Date.now();return{token:c.token,expireTimeMillis:f+h,issuedAtTimeMillis:f}}function o0(n,e){const{projectId:t,appId:r,apiKey:s}=n.options;return{url:`${nm}/projects/${t}/apps/${r}:${e0}?key=${s}`,body:{recaptcha_enterprise_token:e}}}function sm(n,e){const{projectId:t,appId:r,apiKey:s}=n.options;return{url:`${nm}/projects/${t}/apps/${r}:${t0}?key=${s}`,body:{debug_token:e}}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const a0="firebase-app-check-database",c0=1,Ts="firebase-app-check-store",im="debug-token";let ai=null;function om(){return ai||(ai=new Promise((n,e)=>{try{const t=indexedDB.open(a0,c0);t.onsuccess=r=>{n(r.target.result)},t.onerror=r=>{e(et.create("storage-open",{originalErrorMessage:r.target.error?.message}))},t.onupgradeneeded=r=>{const s=r.target.result;switch(r.oldVersion){case 0:s.createObjectStore(Ts,{keyPath:"compositeKey"})}}}catch(t){e(et.create("storage-open",{originalErrorMessage:t?.message}))}}),ai)}function l0(n){return cm(lm(n))}function u0(n,e){return am(lm(n),e)}function h0(n){return am(im,n)}function d0(){return cm(im)}async function am(n,e){const r=(await om()).transaction(Ts,"readwrite"),i=r.objectStore(Ts).put({compositeKey:n,value:e});return new Promise((a,c)=>{i.onsuccess=l=>{a()},r.onerror=l=>{c(et.create("storage-set",{originalErrorMessage:l.target.error?.message}))}})}async function cm(n){const t=(await om()).transaction(Ts,"readonly"),s=t.objectStore(Ts).get(n);return new Promise((i,a)=>{s.onsuccess=c=>{const l=c.target.result;i(l?l.value:void 0)},t.onerror=c=>{a(et.create("storage-get",{originalErrorMessage:c.target.error?.message}))}})}function lm(n){return`${n.options.appId}-${n.name}`}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const sn=new Ps("@firebase/app-check");/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function f0(n){if(io()){let e;try{e=await l0(n)}catch(t){sn.warn(`Failed to read token from IndexedDB. Error: ${t}`)}return e}}function ia(n,e){return io()?u0(n,e).catch(t=>{sn.warn(`Failed to write token to IndexedDB. Error: ${t}`)}):Promise.resolve()}async function p0(){let n;try{n=await d0()}catch{}if(n)return n;{const e=crypto.randomUUID();return h0(e).catch(t=>sn.warn(`Failed to persist debug token to IndexedDB. Error: ${t}`)),e}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Gc(){return Io().enabled}async function Kc(){const n=Io();if(n.enabled&&n.token)return n.token.promise;throw Error(`
            Can't get debug token in production mode.
        `)}function m0(){const n=hd(),e=Io();if(e.initialized=!0,typeof n.FIREBASE_APPCHECK_DEBUG_TOKEN!="string"&&n.FIREBASE_APPCHECK_DEBUG_TOKEN!==!0)return;e.enabled=!0;const t=new ds;e.token=t,typeof n.FIREBASE_APPCHECK_DEBUG_TOKEN=="string"?t.resolve(n.FIREBASE_APPCHECK_DEBUG_TOKEN):t.resolve(p0())}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const g0={error:"UNKNOWN_ERROR"};function y0(n){return Ya.encodeString(JSON.stringify(n),!1)}async function Ba(n,e=!1,t=!1){const r=n.app;Hc(r);const s=xe(r);let i=s.token,a;if(i&&!rr(i)&&(s.token=void 0,i=void 0),!i){const h=await s.cachedTokenPromise;h&&(rr(h)?i=h:await ia(r,void 0))}if(!e&&i&&rr(i))return{token:i.token};let c=!1;if(Gc())try{const h=await Kc();s.exchangeTokenPromise||(s.exchangeTokenPromise=Wc(sm(r,h),n.heartbeatServiceProvider).finally(()=>{s.exchangeTokenPromise=void 0}),c=!0);const f=await s.exchangeTokenPromise;return await ia(r,f),s.token=f,{token:f.token}}catch(h){return h.code==="appCheck/throttled"||h.code==="appCheck/initial-throttle"?sn.warn(h.message):t&&sn.error(h),oa(h)}try{s.exchangeTokenPromise||(s.exchangeTokenPromise=s.provider.getToken().finally(()=>{s.exchangeTokenPromise=void 0}),c=!0),i=await xe(r).exchangeTokenPromise}catch(h){h.code==="appCheck/throttled"||h.code==="appCheck/initial-throttle"?sn.warn(h.message):t&&sn.error(h),a=h}let l;return i?a?rr(i)?l={token:i.token,internalError:a}:l=oa(a):(l={token:i.token},s.token=i,await ia(r,i)):l=oa(a),c&&dm(r,l),l}async function _0(n){const e=n.app;Hc(e);const{provider:t}=xe(e);if(Gc()){const r=await Kc(),{token:s}=await Wc(sm(e,r),n.heartbeatServiceProvider);return{token:s}}else{const{token:r}=await t.getToken();return{token:r}}}function um(n,e,t,r){const{app:s}=n,i=xe(s),a={next:t,error:r,type:e};if(i.tokenObservers=[...i.tokenObservers,a],i.token&&rr(i.token)){const c=i.token;Promise.resolve().then(()=>{t({token:c.token}),qh(n)}).catch(()=>{})}i.cachedTokenPromise.then(()=>qh(n))}function hm(n,e){const t=xe(n),r=t.tokenObservers.filter(s=>s.next!==e);r.length===0&&t.tokenRefresher&&t.tokenRefresher.isRunning()&&t.tokenRefresher.stop(),t.tokenObservers=r}function qh(n){const{app:e}=n,t=xe(e);let r=t.tokenRefresher;r||(r=w0(n),t.tokenRefresher=r),!r.isRunning()&&t.isTokenAutoRefreshEnabled&&r.start()}function w0(n){const{app:e}=n;return new r0(async()=>{const t=xe(e);let r;if(t.token?r=await Ba(n,!0):r=await Ba(n),r.error)throw r.error;if(r.internalError)throw r.internalError},()=>!0,()=>{const t=xe(e);if(t.token){let r=t.token.issuedAtTimeMillis+(t.token.expireTimeMillis-t.token.issuedAtTimeMillis)*.5+3e5;const s=t.token.expireTimeMillis-5*60*1e3;return r=Math.min(r,s),Math.max(0,r-Date.now())}else return 0},jh.RETRIAL_MIN_WAIT,jh.RETRIAL_MAX_WAIT)}function dm(n,e){const t=xe(n).tokenObservers;for(const r of t)try{r.type==="EXTERNAL"&&e.error!=null?r.error(e.error):r.next(e)}catch{}}function rr(n){return n.expireTimeMillis-Date.now()>0}function oa(n){return{token:y0(g0),error:n}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class v0{constructor(e,t){this.app=e,this.heartbeatServiceProvider=t}_delete(){const{tokenObservers:e}=xe(this.app);for(const t of e)hm(this.app,t.next);return Promise.resolve()}}function b0(n,e){return new v0(n,e)}function E0(n){return{getToken:e=>Ba(n,e),getLimitedUseToken:()=>_0(n),addTokenListener:e=>um(n,"INTERNAL",e),removeTokenListener:e=>hm(n.app,e)}}const I0="@firebase/app-check",T0="0.11.3",S0="https://www.google.com/recaptcha/enterprise.js";function A0(n,e){const t=new ds,r=xe(n);r.reCAPTCHAState={initialized:t};const s=k0(n),i=zh(!0);return i?Hh(n,e,i,s,t):P0(()=>{const a=zh(!0);if(!a)throw new Error("no recaptcha");Hh(n,e,a,s,t)}),t.promise}function Hh(n,e,t,r,s){t.ready(()=>{C0(n,e,t,r),s.resolve(t)})}function k0(n){const e=`fire_app_check_${n.name}`,t=document.createElement("div");return t.id=e,t.style.display="none",document.body.appendChild(t),e}async function R0(n){Hc(n);const t=await xe(n).reCAPTCHAState.initialized.promise;return new Promise((r,s)=>{const i=xe(n).reCAPTCHAState;t.ready(()=>{r(t.execute(i.widgetId,{action:"fire_app_check"}))})})}function C0(n,e,t,r){const s=t.render(r,{sitekey:e,size:"invisible",callback:()=>{xe(n).reCAPTCHAState.succeeded=!0},"error-callback":()=>{xe(n).reCAPTCHAState.succeeded=!1}}),i=xe(n);i.reCAPTCHAState={...i.reCAPTCHAState,widgetId:s}}function P0(n){const e=document.createElement("script");e.src=S0,e.onload=n,document.head.appendChild(e)}class Jc{constructor(e){this._siteKey=e,this._throttleData=null}async getToken(){D0(this._throttleData);const e=await R0(this._app).catch(r=>{throw et.create("recaptcha-error")});if(!xe(this._app).reCAPTCHAState?.succeeded)throw et.create("recaptcha-error");let t;try{t=await Wc(o0(this._app,e),this._heartbeatServiceProvider)}catch(r){throw r.code?.includes("fetch-status-error")?(this._throttleData=N0(Number(r.customData?.httpStatus),this._throttleData),et.create("initial-throttle",{time:rm(this._throttleData.allowRequestsAfter-Date.now()),httpStatus:this._throttleData.httpStatus})):r}return this._throttleData=null,t}initialize(e){this._app=e,this._heartbeatServiceProvider=$t(e,"heartbeat"),A0(e,this._siteKey).catch(()=>{})}isEqual(e){return e instanceof Jc?this._siteKey===e._siteKey:!1}}function N0(n,e){if(n===404||n===403)return{backoffCount:1,allowRequestsAfter:Date.now()+n0,httpStatus:n};{const t=e?e.backoffCount:0,r=da(t,1e3,2);return{backoffCount:t+1,allowRequestsAfter:Date.now()+r,httpStatus:n}}}function D0(n){if(n&&Date.now()-n.allowRequestsAfter<=0)throw et.create("throttled",{time:rm(n.allowRequestsAfter-Date.now()),httpStatus:n.httpStatus})}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function O0(n=Ns(),e){n=Ce(n);const t=$t(n,"app-check");if(Io().initialized||m0(),Gc()&&Kc().then(s=>{}),t.isInitialized()){const s=t.getImmediate(),i=t.getOptions();if(i.isTokenAutoRefreshEnabled===e.isTokenAutoRefreshEnabled&&i.provider.isEqual(e.provider))return s;throw et.create("already-initialized",{appName:n.name})}const r=t.initialize({options:e});return M0(n,e.provider,e.isTokenAutoRefreshEnabled),xe(n).isTokenAutoRefreshEnabled&&um(r,"INTERNAL",()=>{}),r}function M0(n,e,t=!1){const r=ZS(n,{...tm});r.activated=!0,r.provider=e,r.cachedTokenPromise=f0(n).then(s=>(s&&rr(s)&&(r.token=s,dm(n,{token:s.token})),s)),r.isTokenAutoRefreshEnabled=t&&n.automaticDataCollectionEnabled,!n.automaticDataCollectionEnabled&&t&&sn.warn("`isTokenAutoRefreshEnabled` is true but `automaticDataCollectionEnabled` was set to false during `initializeApp()`. This blocks automatic token refresh."),r.provider.initialize(n)}const x0="app-check",Wh="app-check-internal";function V0(){tt(new Xe(x0,n=>{const e=n.getProvider("app").getImmediate(),t=n.getProvider("heartbeat");return b0(e,t)},"PUBLIC").setInstantiationMode("EXPLICIT").setInstanceCreatedCallback((n,e,t)=>{n.getProvider(Wh).initialize()})),tt(new Xe(Wh,n=>{const e=n.getProvider("app-check").getImmediate();return E0(e)},"PUBLIC").setInstantiationMode("EXPLICIT")),$e(I0,T0)}V0();const Gh={BASE_URL:"/",DEV:!1,MODE:"production",PROD:!0,SSR:!1,VITE_ADSENSE_ID:"your-adsense-id-here",VITE_ANTHROPIC_API_KEY:"your-anthropic-api-key-here",VITE_FIREBASE_API_KEY:"AIzaSyDTEnS905pW-zSEdZ4g8LOJv1DlS3e2GpI",VITE_FIREBASE_APP_ID:"1:841168412781:web:aa33e0526665907ce99f64",VITE_FIREBASE_AUTH_DOMAIN:"icebreaker-6fb93.firebaseapp.com",VITE_FIREBASE_MESSAGING_SENDER_ID:"841168412781",VITE_FIREBASE_PROJECT_ID:"icebreaker-6fb93",VITE_FIREBASE_STORAGE_BUCKET:"icebreaker-6fb93.firebasestorage.app",VITE_GEMINI_API_KEY:"",VITE_GOOGLE_ANALYTICS_ID:"your-google-analytics-id-here",VITE_OPENAI_API_KEY:"your-openai-api-key-here",VITE_PERPLEXITY_API_KEY:"your-perplexity-api-key-here",VITE_REVENUECAT_APPLE_KEY:"appl_your_apple_key_here",VITE_REVENUECAT_GOOGLE_KEY:"goog_your_google_key_here",VITE_STRIPE_LIFETIME_LINK:"https://buy.stripe.com/test/demo",VITE_STRIPE_MONTHLY_LINK:"https://buy.stripe.com/test/demo",VITE_STRIPE_NIRVANA_ANNUAL_LINK:"https://buy.stripe.com/5kQ28jcE8dYbddxcCvgfu04",VITE_STRIPE_NIRVANA_MONTHLY_LINK:"https://buy.stripe.com/14A8wH0VqbQ34H1cCvgfu03",VITE_STRIPE_PORTAL_URL:"https://billing.stripe.com/test/demo",VITE_STRIPE_PUBLISHABLE_KEY:"your-stripe-publishable-key-here",VITE_STRIPE_YEARLY_LINK:"https://buy.stripe.com/test/demo",VITE_STRIPE_ZEN_ANNUAL_LINK:"https://buy.stripe.com/eVqdR17jO9HV1uP8mfgfu01",VITE_STRIPE_ZEN_MONTHLY_LINK:"https://buy.stripe.com/eVq7sD9rW6vJ2yT7ibgfu00",VITE_SUPABASE_ANON_KEY:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdka3RhdmpoY3Fwa3htZm52bmZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxNzYxNjcsImV4cCI6MjExMjc1MjE2N30.FULAsqu_YmN225r48zcgxzvbrMnBUTX87YNOgUx_S0Q",VITE_SUPABASE_URL:"https://gdktavjhcqpkxmfnvnfp.supabase.co"};Sv("silent");const wt=typeof import.meta<"u"&&Gh?Gh:{},Kh={apiKey:wt.VITE_FIREBASE_API_KEY||"AIzaSyBTZveJffu2Ed33hhU_G025FVMedIKyg28",authDomain:wt.VITE_FIREBASE_AUTH_DOMAIN||"mindwave-binaural-beats.firebaseapp.com",projectId:wt.VITE_FIREBASE_PROJECT_ID||"mindwave-binaural-beats",storageBucket:wt.VITE_FIREBASE_STORAGE_BUCKET||"mindwave-binaural-beats.firebasestorage.app",messagingSenderId:wt.VITE_FIREBASE_MESSAGING_SENDER_ID||"281133643186",appId:wt.VITE_FIREBASE_APP_ID||"1:281133643186:web:f61fb74e2fcf4cc4e660ab",measurementId:wt.VITE_FIREBASE_MEASUREMENT_ID||"G-XZNENWWFQG"};let Xn,dr,L0,F0=null;try{if(Yy().length?Xn=Ns():Xn=bd(Kh),dr=Ev(Xn),L0=MI(Xn),typeof window<"u"&&typeof document<"u"&&typeof document.getElementsByTagName=="function"&&Kh.measurementId&&(F0=fS(Xn)),typeof window<"u"&&wt.VITE_RECAPTCHA_SITE_KEY){(wt.DEV||window.location.hostname==="localhost")&&(self.FIREBASE_APPCHECK_DEBUG_TOKEN=!0);try{O0(Xn,{provider:new Jc(wt.VITE_RECAPTCHA_SITE_KEY),isTokenAutoRefreshEnabled:!0})}catch{}}}catch{}const U0="sentaient_passport_v1";async function vi(){try{if(dr?.currentUser&&typeof dr.currentUser.getIdToken=="function"){const n=await dr.currentUser.getIdToken();if(n&&n.startsWith("eyJ"))return n}}catch{}try{if(typeof window<"u"&&window.localStorage){const n=window.localStorage.getItem(U0);if(n){const e=JSON.parse(n);if(typeof e?.token=="string"&&e.token.startsWith("eyJ"))return e.token}}}catch{}return null}async function sr(n={}){const e=await vi();return{...n,...e?{Authorization:`Bearer ${e}`}:{}}}const Yc="v1",Jh="sentaient_ab_assignment_v1",Yh="sentaient_analytics_visitor_id",Qc=Object.freeze([Object.freeze({id:"off",label:"No Tint (Off)",enabled:!1,rainbow:!0,color:"#60A9FF"}),Object.freeze({id:"rainbow",label:"Rainbow Cycle",enabled:!0,rainbow:!0,color:"#60A9FF"}),Object.freeze({id:"#60A9FF",label:"sentAIent Blue",enabled:!0,rainbow:!1,color:"#60A9FF"}),Object.freeze({id:"#A855F7",label:"Electric Purple",enabled:!0,rainbow:!1,color:"#A855F7"}),Object.freeze({id:"#D8B4FE",label:"Soft Lavender",enabled:!0,rainbow:!1,color:"#D8B4FE"}),Object.freeze({id:"#00E5FF",label:"Cyber Cyan",enabled:!0,rainbow:!1,color:"#00E5FF"}),Object.freeze({id:"#10B981",label:"Emerald",enabled:!0,rainbow:!1,color:"#10B981"}),Object.freeze({id:"#FF5E1A",label:"Solar Orange",enabled:!0,rainbow:!1,color:"#FF5E1A"}),Object.freeze({id:"#FB7185",label:"Coral Rose",enabled:!0,rainbow:!1,color:"#FB7185"}),Object.freeze({id:"#FFD700",label:"Pure Gold",enabled:!0,rainbow:!1,color:"#FFD700"})]),B0=Object.freeze([0,35,55,150,185,212.5,270,330]),fm=Object.freeze(["paused","cw","ccw"]),$0=Object.freeze({paused:"Paused (Fixed)",cw:"Clockwise",ccw:"Counterclockwise"}),Xc=Object.freeze([Object.freeze({id:"warp:static",mode:"warp",autoScroll:!1,label:"Warp (Static)"}),Object.freeze({id:"warp:cycle",mode:"warp",autoScroll:!0,label:"Warp (Auto-Cycle)"}),Object.freeze({id:"vortex:static",mode:"vortex",autoScroll:!1,label:"Vortex (Static)"}),Object.freeze({id:"vortex:cycle",mode:"vortex",autoScroll:!0,label:"Vortex (Auto-Cycle)"}),Object.freeze({id:"nebula:static",mode:"nebula",autoScroll:!1,label:"Nebula (Static)"}),Object.freeze({id:"nebula:cycle",mode:"nebula",autoScroll:!0,label:"Nebula (Auto-Cycle)"}),Object.freeze({id:"prism:static",mode:"prism",autoScroll:!1,label:"Prism (Static)"}),Object.freeze({id:"prism:cycle",mode:"prism",autoScroll:!0,label:"Prism (Auto-Cycle)"}),Object.freeze({id:"plasma:static",mode:"plasma",autoScroll:!1,label:"Plasma (Static)"}),Object.freeze({id:"plasma:cycle",mode:"plasma",autoScroll:!0,label:"Plasma (Auto-Cycle)"}),Object.freeze({id:"void:static",mode:"void",autoScroll:!1,label:"Void (Static)"})]),j0=Object.freeze({warp:"Warp",vortex:"Vortex",nebula:"Nebula",prism:"Prism",plasma:"Plasma",void:"Void"}),pm=Object.freeze([4,6,8,12,16]),Ss=new Map(Qc.map(n=>[n.id.toLowerCase(),n])),mm=new Set(fm),z0=new Set(Xc.map(n=>n.mode)),Yi=new Map(Xc.map(n=>[n.id,n])),gm=new Set(pm);function q0(n){let e=2166136261;const t=String(n??"");for(let r=0;r<t.length;r+=1)e^=t.charCodeAt(r),e=Math.imul(e,16777619);return e>>>0}function Hr(n,e,t){if(!Array.isArray(t)||t.length===0)return null;const r=q0(`${n}::${e}`)%t.length;return t[r]}function aa(n="ssr_default"){const e=String(n||"ssr_default"),t=Hr(e,"tint_v1",Qc),r=Hr(e,"rainbow_hue_v1",B0),s=Hr(e,"ring_v1",fm),i=Hr(e,"bg_v1",Xc),a=Hr(e,"tour_pause_v1",pm);return{version:Yc,visitorId:e,tint:t.id,tintLabel:t.label,rainbowStartHue:r,ringRotation:s,backgroundMode:i.mode,backgroundAutoScroll:i.autoScroll,backgroundVariant:i.id,backgroundLabel:i.label,autoTourPauseSeconds:a,comboKey:`${t.id} | ${s} | ${i.id}`,assignedAt:new Date().toISOString()}}function H0(){if(typeof window>"u"||!window.localStorage)return"ssr_default";try{let n=window.localStorage.getItem(Yh);return n||(n="v_"+Math.random().toString(36).substring(2,10)+Date.now().toString(36),window.localStorage.setItem(Yh,n)),n}catch{return"v_temp_"+Date.now().toString(36)}}function Qh(n){if(typeof window>"u"||!window.location?.search)return{assignment:n,overridden:!1,resetRequested:!1};try{const e=new URLSearchParams(window.location.search),t=e.get("ab_reset")==="1",r={...n};let s=!1;const i=e.get("ab_tint");if(i){const f=i.startsWith("#")?i:Ss.has(`#${i.toLowerCase()}`)?`#${i}`:i,m=Ss.get(f.toLowerCase());m&&(r.tint=m.id,r.tintLabel=m.label,s=!0)}const a=e.get("ab_ring")?.toLowerCase();a&&mm.has(a)&&(r.ringRotation=a,s=!0);const c=e.get("ab_bg")?.toLowerCase(),l=e.get("ab_bg_cycle");if(c&&z0.has(c)){const f=c==="void"?!1:l==="1"?!0:l==="0"?!1:r.backgroundAutoScroll,m=Yi.get(`${c}:${f?"cycle":"static"}`);m&&(r.backgroundMode=m.mode,r.backgroundAutoScroll=m.autoScroll,r.backgroundVariant=m.id,r.backgroundLabel=m.label,s=!0)}else if(l==="0"||l==="1"){const f=r.backgroundMode==="void"?!1:l==="1",m=Yi.get(`${r.backgroundMode}:${f?"cycle":"static"}`);m&&(r.backgroundAutoScroll=m.autoScroll,r.backgroundVariant=m.id,r.backgroundLabel=m.label,s=!0)}const h=Number(e.get("ab_tour_sec"));return Number.isFinite(h)&&gm.has(h)&&(r.autoTourPauseSeconds=h,s=!0),s&&(r.comboKey=`${r.tint} | ${r.ringRotation} | ${r.backgroundVariant}`,r.assignedAt=new Date().toISOString()),{assignment:r,overridden:s,resetRequested:t}}catch{return{assignment:n,overridden:!1,resetRequested:!1}}}function Qi(){if(typeof window>"u"||!window.localStorage)return aa("ssr_default");const n=H0();let e=null;try{const s=window.localStorage.getItem(Jh);if(s){const i=JSON.parse(s);i&&i.version===Yc&&i.visitorId===n&&Ss.has(String(i.tint||"").toLowerCase())&&mm.has(i.ringRotation)&&Yi.has(i.backgroundVariant)&&gm.has(Number(i.autoTourPauseSeconds))&&(e=i)}}catch{e=null}const t=Qh(e||aa(n));let r=t.assignment;if(t.resetRequested){const s=aa(n);r=Qh(s).assignment}if(!e||t.overridden||t.resetRequested)try{window.localStorage.setItem(Jh,JSON.stringify(r))}catch{}return r}function ym(n,e=2){const t=String(n?.tint||"off").toLowerCase(),r=Ss.get(t)||Qc[0];return{enabled:!!r.enabled,color:r.color,rainbow:!!r.rainbow,intensity:1,mode:"color",version:e}}function W0(n){return n>=30?"High":n>=10?"Medium":"Low"}function G0({avgEngagementScore:n,avgSecondsOnSite:e,keepRatePct:t,avgIntentScore:r}){return Math.round(n*.45+Math.min(100,e/180*100)*.25+t*.2+r*.1)}function Cn(n,e=!1){const t=[];for(const[r,s]of n.entries()){const i=s.sessionIds.size,a=i>0?Math.round(s.totalSeconds/i):0,c=i>0?Math.round(s.totalEngagement/i):0,l=i>0?Math.round(s.totalIntent/i):0,h=s.overriddenSessions.size,f=i>0?Math.round((i-h)/i*100):100,m=s.feedbackCount>0?Number((s.feedbackSum/s.feedbackCount).toFixed(1)):null,E={key:r,label:s.label||r,sessions:i,avgSecondsOnSite:a,avgEngagementScore:c,avgIntentScore:l,overrideCount:h,keepRatePct:f,avgCsat:m,feedbackCount:s.feedbackCount,compositeScore:G0({avgEngagementScore:c,avgSecondsOnSite:a,keepRatePct:f,avgIntentScore:l}),confidence:W0(i),isLeader:!1};if(e){const S=s.tourStarts,C=s.tourCompletions;E.tourStarts=S,E.tourCompletions=C,E.completionRatePct=S>0?Math.round(C/S*100):0,E.avgWorldsViewed=s.tourRunsEnded>0?Number((s.totalWorldsViewed/s.tourRunsEnded).toFixed(1)):0,E.manualSkips=s.manualSkips,E.pauses=s.pauses,E.avgAdjustedSeconds=s.adjustedCount>0?Number((s.adjustedTotalSeconds/s.adjustedCount).toFixed(1)):null}t.push(E)}return t.sort((r,s)=>s.compositeScore!==r.compositeScore?s.compositeScore-r.compositeScore:s.sessions!==r.sessions?s.sessions-r.sessions:String(r.key).localeCompare(String(s.key))),t.length>0&&t[0].sessions>0&&(t[0].isLeader=!0),t}function Zt(n,e,t){let r=n.get(e);return r||(r={label:t||e,sessionIds:new Set,overriddenSessions:new Set,totalSeconds:0,totalEngagement:0,totalIntent:0,feedbackCount:0,feedbackSum:0,tourStarts:0,tourCompletions:0,tourRunsEnded:0,totalWorldsViewed:0,manualSkips:0,pauses:0,adjustedCount:0,adjustedTotalSeconds:0},n.set(e,r)),r}function Xh(n=[],e=[],t=[]){const r=new Map,s=new Map,i=new Map,a=new Map,c=new Map,l=new Map,h=new Map,f=new Map;let m=0;for(const O of Array.isArray(n)?n:[]){const N=O?.behavioral?.experiments||O?.experiments;if(!N||!O?.sessionId)continue;m+=1,f.set(O.sessionId,N);const x=Math.max(0,Number(O.totalDurationSeconds)||0),V=Math.max(0,Number(O.engagementScore)||0),_=Math.max(0,Number(O.behavioral?.intentScore)||20),p=String(N.tint||"off"),w=N.tintLabel||Ss.get(p.toLowerCase())?.label||p,g=String(N.ringRotation||"paused"),b=$0[g]||g,I=String(N.backgroundMode||"warp"),v=j0[I]||I,q=N.backgroundAutoScroll?"Auto-Cycle":"Static",W=String(N.backgroundVariant||`${I}:${N.backgroundAutoScroll?"cycle":"static"}`),Te=N.backgroundLabel||Yi.get(W)?.label||W,ee=Number(N.autoTourPauseSeconds),fe=Number.isFinite(ee)?`${ee}s`:"8s",pe=Number.isFinite(ee)?`${ee}s Pause`:"8s Pause",se=N.comboKey||`${p} | ${g} | ${W}`,J=[Zt(r,p,w),Zt(s,g,b),Zt(i,I,v),Zt(a,q,q),Zt(c,W,Te),Zt(l,fe,pe),Zt(h,se,se)];for(const F of J)F.sessionIds.has(O.sessionId)||(F.sessionIds.add(O.sessionId),F.totalSeconds+=x,F.totalEngagement+=V,F.totalIntent+=_)}for(const O of Array.isArray(e)?e:[]){const N=O?.payload||O;if(!N)continue;const x=O?.event_type||N.type,V=N.sessionId||O?.session_id,_=f.get(V)||N.experiments;if(_){if(x==="experiment_override"&&V){const p=N.factor,w=String(_.tint||"off"),g=String(_.ringRotation||"paused"),b=String(_.backgroundMode||"warp"),I=_.backgroundAutoScroll?"Auto-Cycle":"Static",v=String(_.backgroundVariant||`${b}:${_.backgroundAutoScroll?"cycle":"static"}`),q=`${Number(_.autoTourPauseSeconds)||8}s`,W=_.comboKey||`${w} | ${g} | ${v}`;p==="tint"?(r.get(w)?.overriddenSessions.add(V),h.get(W)?.overriddenSessions.add(V)):p==="ringRotation"?(s.get(g)?.overriddenSessions.add(V),h.get(W)?.overriddenSessions.add(V)):p==="backgroundMode"?(i.get(b)?.overriddenSessions.add(V),c.get(v)?.overriddenSessions.add(V),h.get(W)?.overriddenSessions.add(V)):p==="backgroundAutoScroll"?(a.get(I)?.overriddenSessions.add(V),c.get(v)?.overriddenSessions.add(V),h.get(W)?.overriddenSessions.add(V)):p==="autoTourPauseSeconds"&&l.get(q)?.overriddenSessions.add(V)}else if(x==="auto_tour_metric"){const p=Number(N.assignedPauseSeconds??_.autoTourPauseSeconds),w=Number.isFinite(p)?`${p}s`:"8s",g=Zt(l,w,`${Number.isFinite(p)?p:8}s Pause`),b=N.eventName;if(b==="auto_tour_started")g.tourStarts+=1;else if(b==="auto_tour_completed")g.tourCompletions+=1,g.tourRunsEnded+=1,g.totalWorldsViewed+=Math.max(0,Number(N.worldsViewed)||0);else if(b==="auto_tour_stopped")g.tourRunsEnded+=1,g.totalWorldsViewed+=Math.max(0,Number(N.worldsViewed)||0);else if(b==="auto_tour_manual_skip")g.manualSkips+=1;else if(b==="auto_tour_paused")g.pauses+=1;else if(b==="auto_tour_seconds_changed"){const I=Number(N.toSeconds);Number.isFinite(I)&&I>0&&(g.adjustedCount+=1,g.adjustedTotalSeconds+=I)}}}}for(const O of Array.isArray(t)?t:[]){const N=O?.sessionId,x=N?f.get(N):null,V=Number(O?.rating);if(!x||!Number.isFinite(V)||V<1||V>5)continue;const _=String(x.tint||"off"),p=String(x.ringRotation||"paused"),w=String(x.backgroundMode||"warp"),g=x.backgroundAutoScroll?"Auto-Cycle":"Static",b=String(x.backgroundVariant||`${w}:${x.backgroundAutoScroll?"cycle":"static"}`),I=`${Number(x.autoTourPauseSeconds)||8}s`,v=x.comboKey||`${_} | ${p} | ${b}`,q=[r.get(_),s.get(p),i.get(w),a.get(g),c.get(b),l.get(I),h.get(v)];for(const W of q)W&&(W.feedbackCount+=1,W.feedbackSum+=V)}const E=Cn(r),S=Cn(s),C=Cn(i),k=Cn(a),T=Cn(c),M=Cn(l,!0),U=Cn(h).slice(0,20);return{version:Yc,totalExperimentSessions:m,byTint:E,byRingRotation:S,byBackgroundMode:C,byBackgroundFlow:k,byBackgroundVariant:T,byAutoTourPause:M,topCombinations:U,leaders:{tint:E.find(O=>O.isLeader)||null,ringRotation:S.find(O=>O.isLeader)||null,backgroundMode:C.find(O=>O.isLeader)||null,backgroundFlow:k.find(O=>O.isLeader)||null,backgroundVariant:T.find(O=>O.isLeader)||null,autoTourPause:M.find(O=>O.isLeader)||null}}}const $a="sentaient_mindwave_embed_events_v1",K0=500,J0=3e4;function ls(n){const e=String(n||"").trim();if(!e||e==="unknown")return"unknown";try{return new URL(e).hostname.toLowerCase()}catch{return e.replace(/^https?:\/\//i,"").split("/")[0].toLowerCase()||"unknown"}}function Y0(){if(typeof window>"u")return"Desktop";const n=window.innerWidth||0;return n>0&&n<640?"Mobile":n>0&&n<1024?"Tablet":"Desktop"}function Zh(n,e,t){if(!n)return`${t}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`;try{const r=n.getItem(e);if(r)return r;const s=`${t}_${Math.random().toString(36).slice(2,10)}${Date.now().toString(36)}`;return n.setItem(e,s),s}catch{return`${t}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`}}function _m(n,e){try{return n?JSON.parse(n):e}catch{return e}}function Q0(n,e){if(n)try{const t=_m(n.getItem($a),[]),r=Array.isArray(t)?t:[],s=[e,...r].slice(0,K0);n.setItem($a,JSON.stringify(s))}catch{}}function X0(n=null){const e=n||(typeof localStorage<"u"?localStorage:null);if(!e)return[];try{const t=_m(e.getItem($a),[]);return Array.isArray(t)?t:[]}catch{return[]}}function kk(n){switch(String(n||"").toLowerCase()){case"sentaient_site":return"sentAIent.com";case"standalone_studio":return"Embed Studio";case"first_party_embed":return"1st-Party App";case"external_embed":return"External Site";default:return n||"Unknown"}}function Rk(n={}){const e=typeof window<"u"?window:null,t=typeof document<"u"?document:null,r=n.localStorage||(typeof localStorage<"u"?localStorage:null),s=n.sessionStorage||(typeof sessionStorage<"u"?sessionStorage:null),i=n.fetchFn||(typeof fetch=="function"?fetch:null),a=n.sendBeaconFn||(typeof navigator<"u"&&typeof navigator.sendBeacon=="function"?(J,F)=>navigator.sendBeacon(J,F):null),c=n.gtagFn||(e&&typeof e.gtag=="function"?e.gtag:null),l=n.nowFn||(()=>Date.now()),h=n.setIntervalFn||(typeof setInterval=="function"?setInterval:null),f=n.clearIntervalFn||(typeof clearInterval=="function"?clearInterval:null),m=n.setTimeoutFn||(typeof setTimeout=="function"?setTimeout:null),E=n.clearTimeoutFn||(typeof clearTimeout=="function"?clearTimeout:null),S=Zh(s,"sentaient_analytics_session_id","s"),C=Zh(r,"sentaient_analytics_visitor_id","v"),T=`${String(n.analyticsOrigin||e?.location?.origin||"https://sentaient.com").replace(/\/+$/,"")}/.netlify/functions/analytics-ingest`;let M={embedSource:n.embedSource||"sentaient_site",hostOrigin:n.hostOrigin||e?.location?.origin||"https://sentaient.com",hostDomain:ls(n.hostOrigin||e?.location?.origin||"https://sentaient.com"),hostPath:n.hostPath||e?.location?.pathname||"/"},U=n.initialSnapshot&&typeof n.initialSnapshot=="object"?{...n.initialSnapshot}:{},O=!1,N=0,x=null,V=!1;const _=new Map;function p(J,F={}){const G={...U,...F.snapshot||{}},z={...F};delete z.snapshot;const te=z.hostOrigin||M.hostOrigin,Pe=z.hostDomain||ls(te),lt=e&&e.innerWidth>0&&e.innerHeight>0?`${e.innerWidth}x${e.innerHeight}`:z.viewport||"unknown";return{eventName:String(J||"mindwave_event"),sessionId:S,visitorId:C,embedSource:z.embedSource||M.embedSource,hostOrigin:te,hostDomain:Pe,hostPath:z.hostPath||M.hostPath,windowMode:G.windowMode||z.windowMode||"minimized",presetId:G.presetId||z.presetId||null,presetLabel:G.presetLabel||z.presetLabel||null,visualId:G.visualId||z.visualId||null,audioMode:G.audioMode||z.audioMode||null,beatHz:Number.isFinite(Number(G.beatHz??z.beatHz))?Number(G.beatHz??z.beatHz):null,baseHz:Number.isFinite(Number(G.baseHz??z.baseHz))?Number(G.baseHz??z.baseHz):null,soundscapes:Array.isArray(G.soundscapes)?[...G.soundscapes]:Array.isArray(z.soundscapes)?[...z.soundscapes]:[],masterVolume:Number.isFinite(Number(G.masterVolume??z.masterVolume))?Number(G.masterVolume??z.masterVolume):null,beatsVolume:Number.isFinite(Number(G.beatsVolume??z.beatsVolume))?Number(G.beatsVolume??z.beatsVolume):null,atmosVolume:Number.isFinite(Number(G.atmosVolume??z.atmosVolume))?Number(G.atmosVolume??z.atmosVolume):null,beatSync:G.beatSync!==void 0?!!G.beatSync:z.beatSync,timerMinutes:Number.isFinite(Number(G.timerMinutes??z.timerMinutes))?Number(G.timerMinutes??z.timerMinutes):null,listenSeconds:Math.max(0,Math.round(Number(z.listenSeconds)||0)),deviceType:z.deviceType||Y0(),viewport:lt,timestamp:new Date(l()).toISOString(),...z}}function w(J,{useBeacon:F=!1}={}){if(V&&!F)return;if(Q0(r,J),typeof n.onLocalFeature=="function")try{n.onLocalFeature("MindWave Embed",J.eventName,J)}catch{}if(typeof n.onBridgeEmit=="function")try{n.onBridgeEmit("mindwave:analytics",{event:J})}catch{}if(typeof c=="function")try{c("event",J.eventName,{event_category:"mindwave_embed",event_label:`${J.hostDomain}:${J.presetId||J.windowMode}`,embed_source:J.embedSource,host_domain:J.hostDomain,window_mode:J.windowMode,preset_id:J.presetId||void 0,visual_id:J.visualId||void 0,value:J.listenSeconds>0?J.listenSeconds:1})}catch{}const G=JSON.stringify({type:"mindwave_embed_event",payload:J});if(F&&typeof a=="function")try{const z=typeof Blob<"u"?new Blob([G],{type:"application/json"}):G;if(a(T,z))return}catch{}if(typeof i=="function")try{const z=i(T,{method:"POST",mode:"cors",headers:{"Content-Type":"application/json"},body:G,keepalive:!0});z&&typeof z.catch=="function"&&z.catch(()=>{})}catch{}}function g(J,F={},G={}){const z=p(J,F);return w(z,G),z}function b(J,F,G={},z=800){if(!m||!E)return g(F,G);const te=_.get(J);te&&E(te);const Pe=m(()=>{_.delete(J),g(F,G)},z);_.set(J,Pe)}function I(J={}){const F=J.hostOrigin||M.hostOrigin;M={...M,...J,hostOrigin:F,hostDomain:J.hostDomain||ls(F)}}function v(J={}){U={...U,...J}}function q(){x&&f&&(f(x),x=null)}function W(J=null,F={}){if(J&&v(J),!O||N<=0)return 0;const G=l(),z=Math.floor((G-N)/1e3);if(z<=0)return 0;N=G;const te=F.eventName||"mindwave_listen_heartbeat";return g(te,{listenSeconds:z},{useBeacon:!!F.useBeacon}),z}function Te(J=null){J&&v(J),O||(O=!0,N=l(),q(),h&&(x=h(()=>{W(null,{eventName:"mindwave_listen_heartbeat"})},J0),x&&typeof x.unref=="function"&&x.unref()))}function ee(J=null,F={}){J&&v(J);const G=W(null,{eventName:F.eventName||"mindwave_play_paused",useBeacon:!!F.useBeacon});return G===0&&F.emitIfZero&&g(F.eventName||"mindwave_play_paused",{listenSeconds:0},{useBeacon:!!F.useBeacon}),O=!1,N=0,q(),G}const fe=()=>{W(null,{useBeacon:!0,eventName:"mindwave_listen_flush"})},pe=()=>{t&&t.visibilityState==="hidden"&&W(null,{useBeacon:!0,eventName:"mindwave_listen_flush"})};e&&typeof e.addEventListener=="function"&&e.addEventListener("pagehide",fe),t&&typeof t.addEventListener=="function"&&t.addEventListener("visibilitychange",pe);function se(){if(!V){if(W(null,{useBeacon:!0,eventName:"mindwave_listen_flush"}),V=!0,q(),E)for(const J of _.values())E(J);_.clear(),e&&typeof e.removeEventListener=="function"&&e.removeEventListener("pagehide",fe),t&&typeof t.removeEventListener=="function"&&t.removeEventListener("visibilitychange",pe)}}return{sessionId:S,visitorId:C,ingestUrl:T,track:g,trackDebounced:b,updateContext:I,updateSnapshot:v,startPlaybackSession:Te,flushListenSeconds:W,stopPlaybackSession:ee,dispose:se}}function ed(n=[]){const e=Array.isArray(n)?n:[],t=new Map,r=new Map,s=new Map,i=new Map,a=new Map,c=new Map,l=new Set,h=new Set,f={minimized:0,compact:0,fullscreen:0};let m=0,E=0,S=0,C=0,k=0,T=0,M=0,U=0,O=0;for(const _ of e){const p=_&&typeof _=="object"?_.payload||_:null;if(!p||!p.eventName)continue;m+=1;const w=String(p.eventName),g=ls(p.hostDomain||p.hostOrigin||"unknown"),b=String(p.embedSource||"unknown"),I=Math.max(0,Math.round(Number(p.listenSeconds)||0));p.sessionId&&l.add(String(p.sessionId));let v=t.get(g);if(v||(v={domain:g,embedSource:b,impressions:0,opens:0,fullscreenOpens:0,plays:0,listenSeconds:0},t.set(g,v)),r.set(b,(r.get(b)||0)+1),p.windowMode&&Object.prototype.hasOwnProperty.call(f,p.windowMode)&&(f[p.windowMode]+=1),w==="mindwave_embed_impression"||w==="mindwave_embed_loaded"?(E+=1,v.impressions+=1):w==="mindwave_mode_changed"?p.toMode==="compact"?(S+=1,v.opens+=1):p.toMode==="fullscreen"?(S+=1,C+=1,v.opens+=1,v.fullscreenOpens+=1):p.toMode==="minimized"&&(k+=1):w==="mindwave_play_started"?(T+=1,v.plays+=1,p.sessionId&&h.add(String(p.sessionId))):w==="mindwave_snippet_copied"?U+=1:w==="mindwave_studio_link_clicked"&&(O+=1),I>0&&(M+=I,v.listenSeconds+=I,p.sessionId&&h.add(String(p.sessionId))),p.presetId&&(w==="mindwave_preset_selected"||w==="mindwave_play_started")){const q=String(p.presetId),W=s.get(q)||{id:q,label:p.presetLabel||q,count:0};W.count+=1,s.set(q,W)}if(p.visualId&&(w==="mindwave_visual_selected"||w==="mindwave_play_started")){const q=String(p.visualId),W=i.get(q)||{id:q,count:0};W.count+=1,i.set(q,W)}if(w==="mindwave_soundscape_toggled"&&p.soundscapeId&&p.enabled!==!1){const q=String(p.soundscapeId),W=a.get(q)||{id:q,count:0};W.count+=1,a.set(q,W)}else if(w==="mindwave_play_started"&&Array.isArray(p.soundscapes))for(const q of p.soundscapes){const W=String(q),Te=a.get(W)||{id:W,count:0};Te.count+=1,a.set(W,Te)}if(p.audioMode&&(w==="mindwave_audio_mode_changed"||w==="mindwave_play_started")){const q=String(p.audioMode),W=c.get(q)||{id:q,count:0};W.count+=1,c.set(q,W)}}const N=Array.from(t.values()).sort((_,p)=>p.plays!==_.plays?p.plays-_.plays:p.impressions!==_.impressions?p.impressions-_.impressions:p.listenSeconds-_.listenSeconds),x=e.map(_=>_&&typeof _=="object"?_.payload||_:null).filter(_=>_&&_.eventName).sort((_,p)=>new Date(p.timestamp||0).getTime()-new Date(_.timestamp||0).getTime()).slice(0,40).map(_=>({eventName:String(_.eventName),timestamp:_.timestamp||null,hostDomain:ls(_.hostDomain||_.hostOrigin||"unknown"),embedSource:String(_.embedSource||"unknown"),windowMode:_.windowMode||null,toMode:_.toMode||null,presetId:_.presetId||null,visualId:_.visualId||null,audioMode:_.audioMode||null,listenSeconds:Math.max(0,Math.round(Number(_.listenSeconds)||0))})),V=h.size>0?Math.round(M/h.size):T>0?Math.round(M/T):0;return{totalEvents:m,totalImpressions:E,totalOpens:S,totalFullscreenOpens:C,totalMinimizes:k,totalPlays:T,totalListenSeconds:M,avgSessionListenSeconds:V,uniqueHosts:t.size,uniqueSessions:l.size,snippetCopies:U,studioClickthroughs:O,byHostDomain:N,byEmbedSource:Array.from(r.entries()).map(([_,p])=>({source:_,count:p})).sort((_,p)=>p.count-_.count),byPreset:Array.from(s.values()).sort((_,p)=>p.count-_.count),byVisual:Array.from(i.values()).sort((_,p)=>p.count-_.count),bySoundscape:Array.from(a.values()).sort((_,p)=>p.count-_.count),byAudioMode:Array.from(c.values()).sort((_,p)=>p.count-_.count),byWindowMode:f,recentEvents:x}}const ja="sentaient_maya_embed_events_v1",Z0=500,eA=3e4,Zc="https://sentaient.com";function fr(n){const e=String(n||"").trim();if(!e||e==="unknown")return"unknown";try{return new URL(e).hostname.toLowerCase()}catch{return e.replace(/^https?:\/\//i,"").split("/")[0].split(":")[0].toLowerCase()||"unknown"}}function tA(n){switch(String(n||"").toLowerCase()){case"sentaient_site":return"sentAIent.com";case"first_party_embed":return"14-App Ecosystem";case"external_embed":return"External Client Site";case"standalone_studio":return"Maya Studio";default:return n||"Unknown"}}function Ck({embedded:n=!1,isExternalClient:e=!1,isFirstPartyVerified:t=!1,appId:r=""}={}){const s=String(r||"").trim().toLowerCase();return n&&t?"first_party_embed":n&&e?"external_embed":n&&!e?"standalone_studio":!n&&s&&s!=="sentaient"?"first_party_embed":"sentaient_site"}function wm(){if(typeof window>"u")return"Desktop";const n=window.innerWidth||0;return n>0&&n<640?"Mobile":n>0&&n<1024?"Tablet":"Desktop"}function Xi(n,e,t){if(!n)return`${t}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`;try{const r=n.getItem(e);if(r)return r;const s=`${t}_${Math.random().toString(36).slice(2,10)}${Date.now().toString(36)}`;return n.setItem(e,s),s}catch{return`${t}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`}}function vm(n,e){try{return n?JSON.parse(n):e}catch{return e}}function bm(n){return n?String(n).replace(/\/+$/,""):typeof window<"u"&&window.location?.origin&&/^https?:\/\//i.test(window.location.origin)?window.location.origin.replace(/\/+$/,""):Zc}function Em(n,e=null){const t=e||(typeof localStorage<"u"?localStorage:null);if(!(!t||!n))try{const r=vm(t.getItem(ja),[]),s=Array.isArray(r)?r:[],i=[n,...s].slice(0,Z0);t.setItem(ja,JSON.stringify(i))}catch{}}function nA(n=null){const e=n||(typeof localStorage<"u"?localStorage:null);if(!e)return[];try{const t=vm(e.getItem(ja),[]);return Array.isArray(t)?t:[]}catch{return[]}}function Im(n,e,{useBeacon:t=!1,fetchFn:r,sendBeaconFn:s}={}){const i=JSON.stringify({type:"maya_embed_event",payload:e});if(t&&typeof s=="function")try{const a=typeof Blob<"u"?new Blob([i],{type:"application/json"}):i;if(s(n,a))return}catch{}if(typeof r=="function")try{const a=r(n,{method:"POST",mode:"cors",headers:{"Content-Type":"application/json"},body:i,keepalive:!0});a&&typeof a.catch=="function"&&a.catch(()=>{})}catch{}}function Pk(n,e={},t={}){const r=typeof window<"u"?window:null,s=t.localStorage||(typeof localStorage<"u"?localStorage:null),i=t.sessionStorage||(typeof sessionStorage<"u"?sessionStorage:null),a=t.fetchFn||(typeof fetch=="function"?fetch:null),c=t.sendBeaconFn||(typeof navigator<"u"&&typeof navigator.sendBeacon=="function"?(M,U)=>navigator.sendBeacon(M,U):null),l=t.gtagFn||(r&&typeof r.gtag=="function"?r.gtag:null),h=e.sessionId||Xi(i,"sentaient_analytics_session_id","s"),f=e.visitorId||Xi(s,"sentaient_analytics_visitor_id","v"),m=e.hostOrigin||r?.location?.origin||Zc,E=e.hostDomain||fr(m),S=e.hostPath||r?.location?.pathname||"/",C=String(e.appId||"sentaient").trim().toLowerCase()||"sentaient",k=e.embedSource||(C==="sentaient"?"sentaient_site":"first_party_embed"),T={eventName:String(n||"maya_embed_event"),sessionId:h,visitorId:f,embedSource:k,appId:C,siteId:e.siteId||C,siteName:e.siteName||"Ask Maya",hostOrigin:m,hostDomain:E,hostPath:S,launcherPosition:e.launcherPosition||null,launcherState:e.launcherState||null,deviceType:e.deviceType||wm(),timestamp:e.timestamp||new Date().toISOString(),...e};if(t.flushLocal!==!1&&Em(T,s),typeof l=="function")try{l("event",T.eventName,{event_category:"maya_embed",event_label:`${T.hostDomain}:${T.appId}`,embed_source:T.embedSource,host_domain:T.hostDomain,app_id:T.appId})}catch{}if(t.sendRemote!==!1){const U=`${bm(t.analyticsOrigin)}/.netlify/functions/analytics-ingest`;Im(U,T,{useBeacon:!!t.useBeacon,fetchFn:a,sendBeaconFn:c})}return T}function Nk(n={}){const e=typeof window<"u"?window:null,t=typeof document<"u"?document:null,r=n.localStorage||(typeof localStorage<"u"?localStorage:null),s=n.sessionStorage||(typeof sessionStorage<"u"?sessionStorage:null),i=n.fetchFn||(typeof fetch=="function"?fetch:null),a=n.sendBeaconFn||(typeof navigator<"u"&&typeof navigator.sendBeacon=="function"?(F,G)=>navigator.sendBeacon(F,G):null),c=n.gtagFn||(e&&typeof e.gtag=="function"?e.gtag:null),l=n.nowFn||(()=>Date.now()),h=n.setIntervalFn||(typeof setInterval=="function"?setInterval:null),f=n.clearIntervalFn||(typeof clearInterval=="function"?clearInterval:null),m=n.setTimeoutFn||(typeof setTimeout=="function"?setTimeout:null),E=n.clearTimeoutFn||(typeof clearTimeout=="function"?clearTimeout:null),S=Xi(s,"sentaient_analytics_session_id","s"),C=Xi(r,"sentaient_analytics_visitor_id","v"),T=`${bm(n.analyticsOrigin)}/.netlify/functions/analytics-ingest`,M=n.hostOrigin||e?.location?.origin||Zc;let U={embedSource:n.embedSource||"sentaient_site",appId:String(n.appId||"sentaient").trim().toLowerCase()||"sentaient",siteId:n.siteId||String(n.appId||"sentaient").trim().toLowerCase()||"sentaient",siteName:n.siteName||"Ask Maya",hostOrigin:M,hostDomain:fr(n.hostDomain||M),hostPath:n.hostPath||e?.location?.pathname||"/",launcherPosition:n.launcherPosition||"bottom-right",launcherState:n.launcherState||"expanded"},O={avatarId:n.avatarId||null,workflowMode:n.workflowMode||"concierge",language:n.language||"en-US",lipSyncEnabled:n.lipSyncEnabled!==void 0?!!n.lipSyncEnabled:!0,...n.initialSnapshot&&typeof n.initialSnapshot=="object"?n.initialSnapshot:{}},N=!1,x=0,V=null,_=!1;const p=new Map;function w(F,G={}){const z={...O,...G.snapshot||{}},te={...G};delete te.snapshot;const Pe=te.hostOrigin||U.hostOrigin,lt=te.hostDomain||fr(Pe),En=e&&e.innerWidth>0&&e.innerHeight>0?`${e.innerWidth}x${e.innerHeight}`:te.viewport||"unknown",B=Math.max(0,Math.round(Number(te.activeSecondsDelta)||0)),$=Number.isFinite(Number(te.latencyMs))?Math.max(0,Math.round(Number(te.latencyMs))):0;return{eventName:String(F||"maya_embed_event"),sessionId:S,visitorId:C,embedSource:te.embedSource||U.embedSource,appId:String(te.appId||U.appId||"sentaient").trim().toLowerCase(),siteId:te.siteId||U.siteId,siteName:te.siteName||U.siteName,hostOrigin:Pe,hostDomain:lt,hostPath:te.hostPath||U.hostPath,launcherPosition:te.launcherPosition||U.launcherPosition,launcherState:te.launcherState||U.launcherState,avatarId:te.avatarId!==void 0?te.avatarId:z.avatarId||null,workflowMode:te.workflowMode||z.workflowMode||null,language:te.language||z.language||null,lipSyncEnabled:te.lipSyncEnabled!==void 0?!!te.lipSyncEnabled:z.lipSyncEnabled,activeSecondsDelta:B,latencyMs:$,deviceType:te.deviceType||wm(),viewport:En,timestamp:new Date(l()).toISOString(),...te}}function g(F,{useBeacon:G=!1,flushLocal:z=!0}={}){if(!(_&&!G)){if(z&&Em(F,r),typeof n.onLocalFeature=="function")try{n.onLocalFeature(F.eventName,F)}catch{}if(typeof n.onBridgeEmit=="function")try{n.onBridgeEmit("maya:analytics",{event:F})}catch{}if(typeof c=="function")try{c("event",F.eventName,{event_category:"maya_embed",event_label:`${F.hostDomain}:${F.appId}`,embed_source:F.embedSource,host_domain:F.hostDomain,app_id:F.appId,avatar_id:F.avatarId||void 0,workflow_mode:F.workflowMode||void 0,language:F.language||void 0,value:F.activeSecondsDelta>0?F.activeSecondsDelta:1})}catch{}Im(T,F,{useBeacon:!!G,fetchFn:i,sendBeaconFn:a})}}function b(F,G={},z={}){const te=w(F,G);return g(te,z),te}function I(F,G,z={},te=600){if(!m||!E)return b(G,z);const Pe=p.get(F);Pe&&E(Pe);const lt=m(()=>{p.delete(F),b(G,z)},te);p.set(F,lt)}function v(F={}){const G=F.hostOrigin||U.hostOrigin;U={...U,...F,appId:String(F.appId||U.appId||"sentaient").trim().toLowerCase(),hostOrigin:G,hostDomain:F.hostDomain||fr(G)}}function q(F={}){O={...O,...F}}function W(){V&&f&&(f(V),V=null)}function Te({reason:F="flush",useBeacon:G=!1,eventName:z="maya_session_flush"}={}){if(!N||x<=0)return 0;const te=l(),Pe=Math.floor((te-x)/1e3);return Pe<=0?0:(x=te,b(z,{activeSecondsDelta:Pe,reason:F},{useBeacon:!!G}),Pe)}function ee(F=null){F&&q(F),N||(N=!0,x=l(),W(),h&&(V=h(()=>{Te({reason:"heartbeat",eventName:"maya_session_heartbeat"})},eA),V&&typeof V.unref=="function"&&V.unref()))}function fe({reason:F="close",useBeacon:G=!1}={}){const z=Te({reason:F,useBeacon:!!G,eventName:"maya_session_flush"});return N=!1,x=0,W(),z}const pe=()=>{Te({reason:"pagehide",useBeacon:!0,eventName:"maya_session_flush"})},se=()=>{t&&t.visibilityState==="hidden"&&Te({reason:"visibilitychange",useBeacon:!0,eventName:"maya_session_flush"})};e&&typeof e.addEventListener=="function"&&e.addEventListener("pagehide",pe),t&&typeof t.addEventListener=="function"&&t.addEventListener("visibilitychange",se);function J(){if(!_){if(Te({reason:"dispose",useBeacon:!0,eventName:"maya_session_flush"}),_=!0,N=!1,x=0,W(),E)for(const F of p.values())E(F);p.clear(),e&&typeof e.removeEventListener=="function"&&e.removeEventListener("pagehide",pe),t&&typeof t.removeEventListener=="function"&&t.removeEventListener("visibilitychange",se)}}return{sessionId:S,visitorId:C,ingestUrl:T,track:b,trackDebounced:I,updateContext:v,updateSnapshot:q,startEngagementSession:ee,flushActiveSeconds:Te,stopEngagementSession:fe,dispose:J}}function td(n=[]){const e=Array.isArray(n)?n:[],t=new Map,r=new Map,s=new Map,i=new Map,a=new Map,c=new Map,l=new Map,h=new Map,f=new Map,m=new Set;let E=0,S=0,C=0,k=0,T=0,M=0,U=0,O=0,N=0,x=0,V=0,_=0,p=0,w=0,g=0,b=0,I=0;const v=[];for(const B of e){const $=B&&typeof B=="object"?B.payload||B:null;if(!$||!$.eventName)continue;v.push($),E+=1;const ge=String($.eventName),Ar=fr($.hostDomain||$.hostOrigin||"unknown"),Pt=String($.appId||"sentaient").trim().toLowerCase()||"sentaient",qt=String($.embedSource||"unknown"),In=Math.max(0,Math.round(Number($.activeSecondsDelta)||0)),Kn=Math.max(0,Math.round(Number($.latencyMs)||0)),Ht=$.timestamp||null;$.sessionId&&m.add(String($.sessionId));const kr=`${Ar}::${Pt}`;let he=t.get(kr);he||(he={domain:Ar,appId:Pt,embedSource:qt,events:0,impressions:0,opens:0,minimizes:0,expands:0,turns:0,voiceTurns:0,leads:0,activeSeconds:0,lastSeen:Ht},t.set(kr,he)),he.events+=1,Ht&&(!he.lastSeen||new Date(Ht).getTime()>new Date(he.lastSeen).getTime())&&(he.lastSeen=Ht);let _e=r.get(Pt);_e||(_e={appId:Pt,events:0,impressions:0,opens:0,turns:0,leads:0,activeSeconds:0},r.set(Pt,_e)),_e.events+=1;let st=s.get(qt);if(st||(st={source:qt,label:tA(qt),events:0,opens:0,turns:0,activeSeconds:0},s.set(qt,st)),st.events+=1,l.set(ge,(l.get(ge)||0)+1),$.launcherPosition){const ze=String($.launcherPosition);h.set(ze,(h.get(ze)||0)+1)}if($.launcherState){const ze=String($.launcherState);f.set(ze,(f.get(ze)||0)+1)}if(ge==="maya_embed_impression"||ge==="maya_embed_loaded"?(S+=1,he.impressions+=1,_e.impressions+=1):ge==="maya_embed_opened"||ge==="maya_launcher_clicked"?(C+=1,he.opens+=1,_e.opens+=1,st.opens+=1):ge==="maya_embed_closed"?k+=1:ge==="maya_launcher_minimized"?(T+=1,he.minimizes+=1):ge==="maya_launcher_expanded"?(M+=1,he.expands+=1):ge==="maya_query"?O+=1:ge==="maya_turn_completed"?(U+=1,he.turns+=1,_e.turns+=1,st.turns+=1,Kn>0&&(_+=Kn,p+=1),$.voiceUsed&&(N+=1,he.voiceTurns+=1),$.visionUsed&&(x+=1)):ge==="maya_voice_call_started"?(N+=1,he.voiceTurns+=1):ge==="maya_lead_captured"?(w+=1,he.leads+=1,_e.leads+=1):ge==="maya_demo_clicked"?g+=1:ge==="maya_studio_link_clicked"?b+=1:ge==="maya_snippet_copied"&&(I+=1),(ge==="maya_session_heartbeat"||ge==="maya_session_flush")&&In>0&&(V+=In,he.activeSeconds+=In,_e.activeSeconds+=In,st.activeSeconds+=In),$.avatarId&&(ge==="maya_avatar_changed"||ge==="maya_turn_completed"||ge==="maya_embed_opened")){const ze=String($.avatarId);i.set(ze,(i.get(ze)||0)+1)}if($.workflowMode&&(ge==="maya_workflow_changed"||ge==="maya_turn_completed"||ge==="maya_query")){const ze=String($.workflowMode);a.set(ze,(a.get(ze)||0)+1)}if($.language&&(ge==="maya_language_changed"||ge==="maya_turn_completed"||ge==="maya_query")){const ze=String($.language);c.set(ze,(c.get(ze)||0)+1)}}const q=new Set;for(const B of t.values())B.domain&&B.domain!=="unknown"&&q.add(B.domain);const W=Array.from(t.values()).sort((B,$)=>$.turns!==B.turns?$.turns-B.turns:$.opens!==B.opens?$.opens-B.opens:$.impressions!==B.impressions?$.impressions-B.impressions:$.activeSeconds-B.activeSeconds),Te=Array.from(r.values()).sort((B,$)=>$.turns!==B.turns?$.turns-B.turns:$.opens!==B.opens?$.opens-B.opens:$.events-B.events),ee=Array.from(s.values()).sort((B,$)=>$.events-B.events),fe=Array.from(i.entries()).map(([B,$])=>({avatarId:B,count:$})).sort((B,$)=>$.count-B.count),pe=Array.from(a.entries()).map(([B,$])=>({workflowMode:B,count:$})).sort((B,$)=>$.count-B.count),se=Array.from(c.entries()).map(([B,$])=>({language:B,count:$})).sort((B,$)=>$.count-B.count),J=Array.from(l.entries()).map(([B,$])=>({feature:B,count:$})).sort((B,$)=>$.count-B.count),F=Array.from(h.entries()).map(([B,$])=>({position:B,count:$})).sort((B,$)=>$.count-B.count),G=Array.from(f.entries()).map(([B,$])=>({state:B,count:$})).sort((B,$)=>$.count-B.count),z=v.sort((B,$)=>new Date($.timestamp||0).getTime()-new Date(B.timestamp||0).getTime()).slice(0,40).map(B=>({timestamp:B.timestamp||null,eventName:String(B.eventName),hostDomain:fr(B.hostDomain||B.hostOrigin||"unknown"),appId:String(B.appId||"sentaient").trim().toLowerCase()||"sentaient",embedSource:String(B.embedSource||"unknown"),avatarId:B.avatarId||null,workflowMode:B.workflowMode||null,language:B.language||null,launcherPosition:B.launcherPosition||null,launcherState:B.launcherState||null,latencyMs:Math.max(0,Math.round(Number(B.latencyMs)||0)),activeSecondsDelta:Math.max(0,Math.round(Number(B.activeSecondsDelta)||0)),detail:B.detail||B.trigger||B.actionName||B.reason||null})),te=m.size,Pe=te>0?Math.round(V/te):0,lt=p>0?Math.round(_/p):0,En=S>0?Math.min(100,Math.round(C/S*1e3)/10):0;return{totalEvents:E,totalImpressions:S,totalOpens:C,totalCloses:k,totalMinimizes:T,totalExpands:M,totalTurns:U,totalQueries:O,totalVoiceTurns:N,totalVisionTurns:x,totalActiveSeconds:V,avgSessionActiveSeconds:Pe,avgLatencyMs:lt,totalLeads:w,totalDemoClicks:g,studioClickthroughs:b,snippetCopies:I,uniqueHosts:q.size,uniqueSessions:te,openRatePct:En,byHostDomain:W,byApp:Te,byEmbedSource:ee,byAvatar:fe,byWorkflowMode:pe,byLanguage:se,byFeature:J,byLauncherPosition:F,byLauncherState:G,recentEvents:z}}const za="sentaient_sphinx_embed_events_v1",rA=500,sA=3e4;function bi(n){const e=String(n||"").trim();if(!e||e==="unknown")return"unknown";try{return new URL(e).hostname.toLowerCase()}catch{return e.replace(/^https?:\/\//i,"").split("/")[0].toLowerCase()||"unknown"}}function iA(){if(typeof window>"u")return"Desktop";const n=window.innerWidth||0;return n>0&&n<640?"Mobile":n>0&&n<1024?"Tablet":"Desktop"}function nd(n,e,t){if(!n)return`${t}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`;try{const r=n.getItem(e);if(r)return r;const s=`${t}_${Math.random().toString(36).slice(2,10)}${Date.now().toString(36)}`;return n.setItem(e,s),s}catch{return`${t}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`}}function Tm(n,e){try{return n?JSON.parse(n):e}catch{return e}}function oA(n,e){if(n)try{const t=Tm(n.getItem(za),[]),r=Array.isArray(t)?t:[],s=[e,...r].slice(0,rA);n.setItem(za,JSON.stringify(s))}catch{}}function aA(n=null){const e=n||(typeof localStorage<"u"?localStorage:null);if(!e)return[];try{const t=Tm(e.getItem(za),[]);return Array.isArray(t)?t:[]}catch{return[]}}function Dk(n={}){const e=typeof window<"u"?window:null,t=typeof document<"u"?document:null,r=n.localStorage||(typeof localStorage<"u"?localStorage:null),s=n.sessionStorage||(typeof sessionStorage<"u"?sessionStorage:null),i=n.fetchFn||(typeof fetch=="function"?fetch:null),a=n.sendBeaconFn||(typeof navigator<"u"&&typeof navigator.sendBeacon=="function"?(ee,fe)=>navigator.sendBeacon(ee,fe):null),c=n.gtagFn||(e&&typeof e.gtag=="function"?e.gtag:null),l=n.nowFn||(()=>Date.now()),h=n.setIntervalFn||(typeof setInterval=="function"?setInterval:null),f=n.clearIntervalFn||(typeof clearInterval=="function"?clearInterval:null),m=nd(s,"sentaient_analytics_session_id","s"),E=nd(r,"sentaient_analytics_visitor_id","v"),C=`${String(n.analyticsOrigin||e?.location?.origin||"https://sentaient.com").replace(/\/+$/,"")}/.netlify/functions/analytics-ingest`;let k={embedSource:n.embedSource||"sentaient_site",hostOrigin:n.hostOrigin||e?.location?.origin||"https://sentaient.com",hostDomain:bi(n.hostOrigin||e?.location?.origin||"https://sentaient.com"),hostPath:n.hostPath||e?.location?.pathname||"/"},T=n.initialSnapshot&&typeof n.initialSnapshot=="object"?{...n.initialSnapshot}:{},M=!1,U=0,O=null,N=!1;function x(ee,fe={}){const pe={...T,...fe.snapshot||{}},se={...fe};delete se.snapshot;const J=se.hostOrigin||k.hostOrigin,F=se.hostDomain||bi(J),G=e&&e.innerWidth>0&&e.innerHeight>0?`${e.innerWidth}x${e.innerHeight}`:se.viewport||"unknown";return{eventName:String(ee||"sphinx_embed_event"),sessionId:m,visitorId:E,embedSource:se.embedSource||k.embedSource,hostOrigin:J,hostDomain:F,hostPath:se.hostPath||k.hostPath,windowMode:pe.windowMode||se.windowMode||"minimized",activeTab:pe.activeTab||se.activeTab||se.tab||null,locationLabel:pe.locationLabel||se.locationLabel||se.label||null,alertCount:Number.isFinite(Number(pe.alertCount??se.alertCount))?Number(pe.alertCount??se.alertCount):null,dwellSeconds:Math.max(0,Math.round(Number(se.dwellSeconds)||0)),deviceType:se.deviceType||iA(),viewport:G,timestamp:new Date(l()).toISOString(),...se}}function V(ee,{useBeacon:fe=!1}={}){if(N&&!fe)return;if(oA(r,ee),typeof n.onLocalFeature=="function")try{n.onLocalFeature("Sphinx Embed",ee.eventName,ee)}catch{}if(typeof n.onBridgeEmit=="function")try{n.onBridgeEmit("sphinx:analytics",{event:ee})}catch{}if(typeof c=="function")try{c("event",ee.eventName,{event_category:"sphinx_embed",event_label:`${ee.hostDomain}:${ee.activeTab||ee.windowMode}`,embed_source:ee.embedSource,host_domain:ee.hostDomain,window_mode:ee.windowMode,value:ee.dwellSeconds>0?ee.dwellSeconds:1})}catch{}const pe=JSON.stringify({type:"sphinx_embed_event",payload:ee});if(fe&&typeof a=="function")try{const se=typeof Blob<"u"?new Blob([pe],{type:"application/json"}):pe;if(a(C,se))return}catch{}if(typeof i=="function")try{const se=i(C,{method:"POST",mode:"cors",headers:{"Content-Type":"application/json"},body:pe,keepalive:!0});se&&typeof se.catch=="function"&&se.catch(()=>{})}catch{}}function _(ee,fe={},pe={}){const se=x(ee,fe);return V(se,pe),se}function p(ee={}){const fe=ee.hostOrigin||k.hostOrigin;k={...k,...ee,hostOrigin:fe,hostDomain:ee.hostDomain||bi(fe)}}function w(ee={}){T={...T,...ee}}function g(){O&&f&&(f(O),O=null)}function b(ee=null,fe={}){if(ee&&w(ee),!M||U<=0)return 0;const pe=l(),se=Math.floor((pe-U)/1e3);return se<=0?0:(U=pe,_(fe.eventName||"sphinx_dwell_heartbeat",{dwellSeconds:se},{useBeacon:!!fe.useBeacon}),se)}function I(ee=null){ee&&w(ee),M||(M=!0,U=l(),g(),h&&(O=h(()=>{b(null,{eventName:"sphinx_dwell_heartbeat"})},sA),O&&typeof O.unref=="function"&&O.unref()))}function v(ee=null,fe={}){ee&&w(ee);const pe=b(null,{eventName:fe.eventName||"sphinx_dwell_flush",useBeacon:!!fe.useBeacon});return M=!1,U=0,g(),pe}const q=()=>{b(null,{useBeacon:!0,eventName:"sphinx_dwell_flush"})},W=()=>{t&&t.visibilityState==="hidden"&&b(null,{useBeacon:!0,eventName:"sphinx_dwell_flush"})};e&&typeof e.addEventListener=="function"&&e.addEventListener("pagehide",q),t&&typeof t.addEventListener=="function"&&t.addEventListener("visibilitychange",W);function Te(){N||(b(null,{useBeacon:!0,eventName:"sphinx_dwell_flush"}),N=!0,g(),e&&typeof e.removeEventListener=="function"&&e.removeEventListener("pagehide",q),t&&typeof t.removeEventListener=="function"&&t.removeEventListener("visibilitychange",W))}return{sessionId:m,visitorId:E,ingestUrl:C,track:_,updateContext:p,updateSnapshot:w,startOpenSession:I,flushDwellSeconds:b,stopOpenSession:v,dispose:Te}}function rd(n=[]){const e=Array.isArray(n)?n:[],t=new Map,r=new Map,s=new Map,i=new Set,a=new Set,c={minimized:0,compact:0,tall:0,fullscreen:0};let l=0,h=0,f=0,m=0,E=0,S=0,C=0,k=0,T=0,M=0;for(const N of e){const x=N&&typeof N=="object"?N.payload||N:null;if(!x||!x.eventName)continue;l+=1;const V=String(x.eventName),_=bi(x.hostDomain||x.hostOrigin||"unknown"),p=String(x.embedSource||"unknown"),w=Math.max(0,Math.round(Number(x.dwellSeconds)||0));x.sessionId&&i.add(String(x.sessionId));let g=t.get(_);g||(g={domain:_,embedSource:p,impressions:0,opens:0,fullscreenOpens:0,locationUpdates:0,profileSaves:0,dwellSeconds:0},t.set(_,g)),r.set(p,(r.get(p)||0)+1),x.windowMode&&Object.prototype.hasOwnProperty.call(c,x.windowMode)&&(c[x.windowMode]+=1),V==="sphinx_embed_impression"||V==="sphinx_embed_loaded"||V==="embed_ready"?(h+=1,g.impressions+=1):V==="sphinx_mode_changed"?x.toMode==="compact"||x.toMode==="tall"?(f+=1,g.opens+=1,x.sessionId&&a.add(String(x.sessionId))):x.toMode==="fullscreen"?(f+=1,m+=1,g.opens+=1,g.fullscreenOpens+=1,x.sessionId&&a.add(String(x.sessionId))):x.toMode==="minimized"&&(E+=1):V==="sphinx_location_updated"||V==="embed_location_set"?(S+=1,g.locationUpdates+=1):V==="sphinx_profile_saved"||V==="embed_profile_saved"?(C+=1,g.profileSaves+=1):V==="sphinx_open_full"||V==="embed_full_launch"?k+=1:V==="sphinx_snippet_copied"&&(T+=1),w>0&&(M+=w,g.dwellSeconds+=w,x.sessionId&&a.add(String(x.sessionId)));const b=x.activeTab||x.tab;if(b&&(V==="sphinx_tab_changed"||V==="embed_tab_change")){const I=String(b),v=s.get(I)||{id:I,label:I.replace(/_/g," "),count:0};v.count+=1,s.set(I,v)}}const U=Array.from(t.values()).sort((N,x)=>x.opens+x.impressions-(N.opens+N.impressions)),O=e.map(N=>N&&typeof N=="object"?N.payload||N:null).filter(N=>N&&N.eventName).slice(0,60);return{totalEvents:l,totalImpressions:h,totalOpens:f,totalFullscreenOpens:m,totalMinimizes:E,locationUpdates:S,profileSaves:C,fullAppClickthroughs:k,snippetCopies:T,totalDwellSeconds:M,avgSessionDwellSeconds:a.size>0?Math.round(M/a.size):0,uniqueHosts:t.size,uniqueSessions:i.size,byHostDomain:U,byEmbedSource:Array.from(r.entries()).map(([N,x])=>({source:N,count:x})).sort((N,x)=>x.count-N.count),byTab:Array.from(s.values()).sort((N,x)=>x.count-N.count),byWindowMode:c,recentEvents:O}}const de={SESSION_ID:"sentaient_analytics_session_id",VISITOR_ID:"sentaient_analytics_visitor_id",SESSIONS:"sentaient_analytics_sessions",WORLD_DWELL:"sentaient_analytics_world_dwell",APP_DWELL:"sentaient_analytics_app_dwell",PAGE_USAGE:"sentaient_analytics_page_usage",FEATURE_USAGE:"sentaient_analytics_feature_usage",ERRORS:"sentaient_analytics_errors",FEEDBACK:"sentaient_analytics_feedback",FAVORITE_VOTES:"sentaient_favorite_votes_v1",AB_EVENTS:"sentaient_analytics_ab_events",SETTINGS:"sentaient_analytics_settings"},ci="bleonard@sentaient.com";class cA{constructor(){this.sessionId=this._getOrCreateSessionId(),this.visitorId=this._getOrCreateVisitorId(),this.sessionStartTime=Date.now(),this.lastActiveTime=Date.now(),this.currentWorld=null,this.worldStartTime=null,this.currentApp=null,this.appStartTime=null,this.breadcrumbs=[],this.clickHistory=[],this._lastServerSync=0,this._initSessionRecord(),this._setupGlobalListeners(),this._startHeartbeat()}_getOrCreateVisitorId(){try{let e=localStorage.getItem(de.VISITOR_ID);return e||(e="v_"+Math.random().toString(36).substring(2,10)+Date.now().toString(36),localStorage.setItem(de.VISITOR_ID,e)),e}catch{return"v_temp_"+Date.now()}}_getOrCreateSessionId(){try{let e=sessionStorage.getItem(de.SESSION_ID);return e||(e="s_"+Math.random().toString(36).substring(2,10)+Date.now().toString(36),sessionStorage.setItem(de.SESSION_ID,e)),e}catch{return"s_temp_"+Date.now()}}_initSessionRecord(){const e=this._collectAudienceSignals(),t=Qi(),r={sessionId:this.sessionId,visitorId:this.visitorId,startTime:this.sessionStartTime,lastSeen:Date.now(),totalDurationSeconds:0,entryPath:typeof window<"u"&&window.location?.pathname||"/",referrer:typeof document<"u"&&document.referrer||"Direct",userAgent:typeof navigator<"u"?navigator.userAgent:"",deviceType:this._getDeviceType(),screenResolution:typeof window<"u"&&window.screen?`${window.screen.width}x${window.screen.height}`:"unknown",demographics:e.demographics,technographics:e.technographics,firmographics:{emailDomain:null,accountType:"Unknown",companySize:null,industry:null,roleInterest:null,teamScale:null,selectedStack:null},behavioral:{maxScrollDepthPct:0,pagesVisited:[typeof window<"u"?window.location.pathname:"/"],intentEvents:[],intentScore:20,intentTier:"Cold",inferredPersona:"Explorer",experiments:t},worldsVisited:{},appsVisited:{},featuresUsed:{},rageClicksDetected:0,engagementScore:50};if(this._updateSessionInStore(r),this.trackPageVisit(r.entryPath,"pyramid"),typeof window<"u"){try{const s=`sentaient_ab_exposed_${this.sessionId}`;sessionStorage.getItem(s)||(sessionStorage.setItem(s,"1"),this._postToEndpoint("/.netlify/functions/analytics-ingest",{type:"experiment_exposure",payload:{sessionId:this.sessionId,visitorId:this.visitorId,...t}}))}catch{}setTimeout(()=>this._syncSessionToServer(!0),1500)}}trackPageVisit(e,t="Global",r=1){if(!(typeof window>"u"))try{const s=String(e||window.location?.pathname||"/"),i=JSON.parse(localStorage.getItem(de.PAGE_USAGE)||"{}");i[s]||(i[s]={path:s,app:t,visits:0,totalSeconds:0,avgSeconds:0,maxScrollPct:0,rageClicks:0}),i[s].visits+=1,i[s].totalSeconds+=Math.max(0,Number(r)||0),i[s].avgSeconds=Math.round(i[s].totalSeconds/Math.max(1,i[s].visits)),i[s].lastVisited=Date.now(),localStorage.setItem(de.PAGE_USAGE,JSON.stringify(i))}catch{}}_collectAudienceSignals(){if(typeof window>"u"||typeof navigator>"u")return{demographics:{},technographics:{}};const e=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"}catch{return"UTC"}})(),t=new URLSearchParams(window?.location?.search||""),r={source:t.get("utm_source")||null,medium:t.get("utm_medium")||null,campaign:t.get("utm_campaign")||null,term:t.get("utm_term")||null,content:t.get("utm_content")||null},s=((typeof document<"u"?document.referrer:"")||"").toLowerCase();let i="Direct";r.source||r.campaign?i="Paid / Campaign":/perplexity|chatgpt|openai|claude|anthropic|copilot|you\.com/.test(s)?i="AI Search (GEO)":/google|bing|duckduckgo|yahoo/.test(s)?i="Organic Search":/linkedin|twitter|x\.com|reddit|youtube|instagram|facebook|tiktok/.test(s)?i="Social":s&&(i="Referral");const a=navigator.userAgent||"",c=/Edg\//.test(a)?"Edge":/Chrome\//.test(a)?"Chrome":/Safari\//.test(a)&&!/Chrome\//.test(a)?"Safari":/Firefox\//.test(a)?"Firefox":"Other",l=/iPhone|iPad|iPod/.test(a)?"iOS":/Android/.test(a)?"Android":/Mac OS X/.test(a)?"macOS":/Windows/.test(a)?"Windows":/Linux/.test(a)?"Linux":"Other";let h=!1,f=null;try{const m=document.createElement("canvas"),E=m.getContext("webgl2")||m.getContext("webgl");if(E){h=!!m.getContext("webgl2");const S=E.getExtension("WEBGL_debug_renderer_info");S&&(f=E.getParameter(S.UNMASKED_RENDERER_WEBGL))}}catch{}return{demographics:{locale:navigator.language||"en-US",languages:(navigator.languages||[navigator.language||"en-US"]).slice(0,4),timezone:e,regionHint:e.split("/")[0]||"Unknown",utm:r,acquisitionChannel:i},technographics:{browser:c,os:l,cores:navigator.hardwareConcurrency||null,memoryGb:navigator.deviceMemory||null,connectionType:navigator.connection?.effectiveType||"unknown",dpr:window.devicePixelRatio||1,touchPoints:navigator.maxTouchPoints||0,webgl2:h,webgpu:!!navigator.gpu,gpuRenderer:f,pwaStandalone:!!window.matchMedia?.("(display-mode: standalone)")?.matches}}}_getDeviceType(){if(typeof navigator>"u")return"Desktop";const e=navigator.userAgent;return/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(e)?/iPad|Tablet/i.test(e)?"Tablet":"Mobile":"Desktop"}_setupGlobalListeners(){typeof window>"u"||(document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"?this._flushCurrentDwells():this.lastActiveTime=Date.now()}),window.addEventListener("beforeunload",()=>{this._flushCurrentDwells()}),window.addEventListener("click",e=>{this.lastActiveTime=Date.now();const t=Date.now(),r={x:e.clientX,y:e.clientY,time:t,target:e.target?e.target.tagName+(e.target.className?"."+e.target.className.toString().split(" ")[0]:""):""};if(this._addBreadcrumb("click",{target:r.target,x:r.x,y:r.y}),this.clickHistory.push(r),this.clickHistory=this.clickHistory.filter(s=>t-s.time<1200),this.clickHistory.length>=3){const s=this.clickHistory.slice(-3);Math.max(Math.hypot(s[0].x-s[1].x,s[0].y-s[1].y),Math.hypot(s[1].x-s[2].x,s[1].y-s[2].y))<40&&(this.trackRageClick(r.target),this.clickHistory=[])}}),window.addEventListener("scroll",()=>{const e=document.documentElement,t=Math.max(1,e.scrollHeight-window.innerHeight),r=Math.min(100,Math.round(window.scrollY/t*100)),s=this.getCurrentSession();s?.behavioral&&r>(s.behavioral.maxScrollDepthPct||0)&&(s.behavioral.maxScrollDepthPct=r,this._recomputeIntent(s),this._updateSessionInStore(s))},{passive:!0}),window.addEventListener("error",e=>{this.trackError({type:"uncaught_exception",message:e.message||"Script error",filename:e.filename,lineno:e.lineno,colno:e.colno,stack:e.error?.stack||null})}),window.addEventListener("unhandledrejection",e=>{const t=e.reason;this.trackError({type:"unhandled_promise_rejection",message:typeof t=="string"?t:t?.message||"Promise rejection",stack:t?.stack||String(t)})}))}_startHeartbeat(){if(typeof window>"u")return;const e=setInterval(()=>{this._heartbeat()},5e3);typeof e?.unref=="function"&&e.unref()}_heartbeat(){const e=Date.now();if(e-this.lastActiveTime<12e4){const t=this.getCurrentSession();t&&(t.totalDurationSeconds=Math.round((e-this.sessionStartTime)/1e3),t.lastSeen=e,t.engagementScore=this._computeEngagementScore(t),this._updateSessionInStore(t),this._syncSessionToServer(!1))}}_addBreadcrumb(e,t={}){this.breadcrumbs.push({time:new Date().toISOString(),action:e,world:this.currentWorld,app:this.currentApp,data:t}),this.breadcrumbs.length>12&&this.breadcrumbs.shift()}startWorldDwell(e){e&&this.currentWorld!==e&&(this.currentWorld&&this.worldStartTime&&this.endWorldDwell(),this.currentWorld=e,this.worldStartTime=Date.now(),this._addBreadcrumb("enter_world",{world:e}))}endWorldDwell(){if(!this.currentWorld||!this.worldStartTime)return;const e=Math.max(1,Math.round((Date.now()-this.worldStartTime)/1e3)),t=this.currentWorld;this._recordWorldDuration(t,e),this._addBreadcrumb("exit_world",{world:t,durationSec:e}),this._syncSessionToServer(!1),this.currentWorld=null,this.worldStartTime=null}_recordWorldDuration(e,t){try{const r=this.getCurrentSession();r&&(r.worldsVisited[e]=(r.worldsVisited[e]||0)+t,this._updateSessionInStore(r));const s=JSON.parse(localStorage.getItem(de.WORLD_DWELL)||"{}");s[e]||(s[e]={totalSeconds:0,visitCount:0,avgSeconds:0}),s[e].totalSeconds+=t,s[e].visitCount+=1,s[e].avgSeconds=Math.round(s[e].totalSeconds/s[e].visitCount),s[e].lastVisited=Date.now(),localStorage.setItem(de.WORLD_DWELL,JSON.stringify(s))}catch{}}startAppDwell(e){e&&this.currentApp!==e&&(this.currentApp&&this.appStartTime&&this.endAppDwell(),this.currentApp=e,this.appStartTime=Date.now(),this._addBreadcrumb("enter_app",{app:e}))}endAppDwell(){if(!this.currentApp||!this.appStartTime)return;const e=Math.max(1,Math.round((Date.now()-this.appStartTime)/1e3)),t=this.currentApp;this._recordAppDuration(t,e),this._addBreadcrumb("exit_app",{app:t,durationSec:e}),this._syncSessionToServer(!1),this.currentApp=null,this.appStartTime=null}_recordAppDuration(e,t){try{const r=this.getCurrentSession();r&&(r.appsVisited[e]=(r.appsVisited[e]||0)+t,this._updateSessionInStore(r));const s=JSON.parse(localStorage.getItem(de.APP_DWELL)||"{}");s[e]||(s[e]={totalSeconds:0,visitCount:0,avgSeconds:0}),s[e].totalSeconds+=t,s[e].visitCount+=1,s[e].avgSeconds=Math.round(s[e].totalSeconds/s[e].visitCount),s[e].lastVisited=Date.now(),localStorage.setItem(de.APP_DWELL,JSON.stringify(s))}catch{}}trackFeature(e,t,r={}){try{const s=e||this.currentApp||this.currentWorld||"Global",i=`${s}::${t}`;this._addBreadcrumb("use_feature",{app:s,feature:t,...r});const a=this.getCurrentSession();a&&(a.featuresUsed[i]=(a.featuresUsed[i]||0)+1,this._updateSessionInStore(a));const c=JSON.parse(localStorage.getItem(de.FEATURE_USAGE)||"{}");c[i]||(c[i]={app:s,feature:t,count:0,lastUsed:0}),c[i].count+=1,c[i].lastUsed=Date.now(),localStorage.setItem(de.FEATURE_USAGE,JSON.stringify(c))}catch{}}trackRageClick(e){try{const t=this.getCurrentSession();t&&(t.rageClicksDetected=(t.rageClicksDetected||0)+1,this._updateSessionInStore(t)),this.trackError({type:"user_friction_rage_click",message:`Rapid repeated clicks on ${e}`,filename:window.location.pathname,isWarning:!0})}catch{}}trackError(e){try{const t={id:"err_"+Date.now().toString(36)+Math.random().toString(36).substring(2,6),timestamp:new Date().toISOString(),world:this.currentWorld||"N/A",app:this.currentApp||window?.location?.pathname||"N/A",type:e.type||"error",message:e.message||"Unknown error",filename:e.filename||"unknown",lineno:e.lineno||0,stack:e.stack||null,isWarning:!!e.isWarning,breadcrumbs:[...this.breadcrumbs],sessionId:this.sessionId,device:this._getDeviceType()},r=JSON.parse(localStorage.getItem(de.ERRORS)||"[]");r.unshift(t),r.length>150&&r.pop(),localStorage.setItem(de.ERRORS,JSON.stringify(r)),this._postToEndpoint("/.netlify/functions/analytics-ingest",{type:"error_incident",payload:t})}catch{}}submitFeedback({rating:e,liked:t,suggestions:r,appName:s,worldName:i,email:a,preferredReward:c,rewardCode:l,favoriteVotes:h}){try{const f=h||this.getFavoriteVotes(),m={id:"fb_"+Date.now().toString(36)+Math.random().toString(36).substring(2,6),timestamp:new Date().toISOString(),rating:Number(e)||5,liked:t||"",suggestions:r||"",app:s||this.currentApp||"General",world:i||this.currentWorld||"General",userEmail:a||null,preferredReward:c||null,rewardCode:l||null,favoriteVotes:f,sessionId:this.sessionId,timeOnSiteSeconds:Math.round((Date.now()-this.sessionStartTime)/1e3)},E=JSON.parse(localStorage.getItem(de.FEEDBACK)||"[]");return E.unshift(m),E.length>200&&E.pop(),localStorage.setItem(de.FEEDBACK,JSON.stringify(E)),this._addBreadcrumb("submitted_feedback",{rating:e,liked:t,suggestions:r}),this._postToEndpoint("/.netlify/functions/analytics-ingest",{type:"user_feedback",payload:m}),{success:!0,entry:m}}catch(f){return{success:!1,error:f.message}}}getFavoriteVotes(){try{const e=localStorage.getItem(de.FAVORITE_VOTES),t=e?JSON.parse(e):null;return{tintColor:t?.tintColor||null,background:t?.background||null,app:t?.app||null}}catch{return{tintColor:null,background:null,app:null}}}submitFavoriteVote({category:e,value:t,label:r,appName:s,worldName:i}){if(!["tintColor","background","app"].includes(e)||!t)return{success:!1,error:"Invalid vote category or value"};try{const c=this.getFavoriteVotes(),l={id:"vote_"+Date.now().toString(36)+Math.random().toString(36).substring(2,6),timestamp:new Date().toISOString(),category:e,value:String(t),label:String(r||t),appName:s||this.currentApp||"General",worldName:i||this.currentWorld||"General",sessionId:this.sessionId,visitorId:this.visitorId,path:typeof window<"u"?window.location.pathname:"/"},h={...c,[e]:{value:l.value,label:l.label,timestamp:l.timestamp}};return localStorage.setItem(de.FAVORITE_VOTES,JSON.stringify(h)),this._addBreadcrumb("submitted_favorite_vote",{category:e,value:l.value}),this._postToEndpoint("/.netlify/functions/analytics-ingest",{type:"favorite_vote",payload:l}),{success:!0,entry:l,votes:h}}catch(c){return{success:!1,error:c.message}}}_recordAbEvent(e,t){try{const r={id:"ab_"+Date.now().toString(36)+Math.random().toString(36).substring(2,6),timestamp:new Date().toISOString(),type:e,sessionId:this.sessionId,visitorId:this.visitorId,...t,experiments:Qi()};if(typeof localStorage<"u"){const s=JSON.parse(localStorage.getItem(de.AB_EVENTS)||"[]");s.unshift(r),s.length>300&&s.pop(),localStorage.setItem(de.AB_EVENTS,JSON.stringify(s))}return this._addBreadcrumb(e,t),this._postToEndpoint("/.netlify/functions/analytics-ingest",{type:e,payload:r}),r}catch{return null}}trackExperimentOverride(e,t,r){return this._recordAbEvent("experiment_override",{factor:String(e||""),fromValue:t==null?null:String(t),toValue:r==null?null:String(r)})}trackAutoTourEvent(e,t={}){return this._recordAbEvent("auto_tour_metric",{eventName:String(e||""),...t})}_computeEngagementScore(e){let t=50;const r=e.totalDurationSeconds||0;r>300?t+=30:r>120?t+=20:r>45?t+=10:r<10&&(t-=15);const s=Object.keys(e.worldsVisited||{}).length;t+=Math.min(s*4,15);const i=Object.values(e.featuresUsed||{}).reduce((a,c)=>a+c,0);return t+=Math.min(i*3,15),e.rageClicksDetected>0&&(t-=Math.min(e.rageClicksDetected*8,25)),Math.max(0,Math.min(100,t))}_flushCurrentDwells(){if(this.currentWorld&&this.worldStartTime){const e=Math.max(1,Math.round((Date.now()-this.worldStartTime)/1e3));this._recordWorldDuration(this.currentWorld,e),this.worldStartTime=Date.now()}if(this.currentApp&&this.appStartTime){const e=Math.max(1,Math.round((Date.now()-this.appStartTime)/1e3));this._recordAppDuration(this.currentApp,e),this.appStartTime=Date.now()}this._syncSessionToServer(!0,!0)}getCurrentSession(){try{return JSON.parse(localStorage.getItem(de.SESSIONS)||"{}")[this.sessionId]||null}catch{return null}}_updateSessionInStore(e){try{const t=JSON.parse(localStorage.getItem(de.SESSIONS)||"{}");t[e.sessionId]=e;const r=Object.keys(t);r.length>50&&delete t[r[0]],localStorage.setItem(de.SESSIONS,JSON.stringify(t))}catch{}}_isLocalDev(){return typeof window<"u"&&(window.location.hostname==="localhost"||window.location.hostname==="127.0.0.1")}_syncSessionToServer(e=!1,t=!1){if(this._isLocalDev())return;const r=Date.now();if(!e&&r-(this._lastServerSync||0)<25e3)return;const s=this.getCurrentSession();s&&(this._lastServerSync=r,this._postToEndpoint("/.netlify/functions/analytics-ingest",{type:"session_sync",payload:s},t))}_postToEndpoint(e,t,r=!1){if(!(typeof fetch>"u")&&!this._isLocalDev())try{const s=JSON.stringify(t);if(r&&typeof navigator<"u"&&typeof navigator.sendBeacon=="function"){const i=new Blob([s],{type:"application/json"});if(navigator.sendBeacon(e,i))return}fetch(e,{method:"POST",headers:{"Content-Type":"application/json"},body:s,keepalive:!0}).catch(()=>{})}catch{}}_recomputeIntent(e){if(!e)return;const t=e.behavioral||(e.behavioral={maxScrollDepthPct:0,pagesVisited:[],intentEvents:[],intentScore:20,intentTier:"Cold",inferredPersona:"Explorer"}),r=e.firmographics||{},s={maya_query:10,sandbox_opened:15,enter_experience_clicked:15,passport_activated:20,assessment_completed:25,stack_selected:25,checkout_initiated:35};let i=20+Math.min(15,Math.round((t.maxScrollDepthPct||0)*.15));i+=Math.min(15,Object.keys(e.worldsVisited||{}).length*3),r.accountType==="Corporate"&&(i+=10);for(const l of t.intentEvents||[])i+=s[l.name]||5;i=Math.min(100,i),t.intentScore=i,t.intentTier=i>=70?"Hot":i>=35?"Warm":"Cold";const a=String(r.roleInterest||r.selectedStack||"").toLowerCase(),c=Object.keys(e.worldsVisited||{}).join(" ").toLowerCase();a.includes("real-estate")||c.includes("sphinx")?t.inferredPersona="Real Estate & Geospatial Buyer":a.includes("quant")||c.includes("contango")||c.includes("liquid")?t.inferredPersona="Quant & Finance Trader":a.includes("enterprise-infra")||c.includes("lightspeed")||c.includes("matrix")?t.inferredPersona="AI CTO & Infrastructure":(a.includes("autonomous-founder")||c.includes("pyramid")||c.includes("autopilot"))&&(t.inferredPersona="Autonomous Founder")}enrichFirmographics(e={}){const t=this.getCurrentSession();if(!t)return;const r=t.firmographics||(t.firmographics={});if(e.email&&String(e.email).includes("@")){const s=String(e.email).split("@")[1].toLowerCase();r.emailDomain=s;const i=new Set(["gmail.com","yahoo.com","hotmail.com","outlook.com","icloud.com","proton.me","protonmail.com","aol.com"]);r.accountType=i.has(s)?"Personal":"Corporate"}["companySize","industry","roleInterest","teamScale","selectedStack"].forEach(s=>{e[s]&&(r[s]=e[s])}),this._recomputeIntent(t),this._updateSessionInStore(t),this._syncSessionToServer(!0)}trackIntent(e,t={}){const r=this.getCurrentSession();if(!r)return;const s=r.behavioral||(r.behavioral={maxScrollDepthPct:0,pagesVisited:[],intentEvents:[],intentScore:20,intentTier:"Cold",inferredPersona:"Explorer"}),i=typeof window<"u"?window.location.pathname:"/";s.pagesVisited.includes(i)||s.pagesVisited.push(i),s.intentEvents=[{name:e,metadata:t,ts:Date.now()},...s.intentEvents||[]].slice(0,30),this._recomputeIntent(r),this._updateSessionInStore(r),this._addBreadcrumb("intent",{eventName:e,...t}),this._syncSessionToServer(!0),this._postToEndpoint("/.netlify/functions/analytics-ingest",{type:"intent_event",payload:{sessionId:this.sessionId,visitorId:this.visitorId,appName:t?.appId||this.currentApp||this.currentWorld||"Global",path:i,eventName:e,metadata:t,intentScore:r.behavioral.intentScore,intentTier:r.behavioral.intentTier,inferredPersona:r.behavioral.inferredPersona}})}_normalizeFeedbackEntry(e,t="Global"){if(!e||typeof e!="object")return null;const r=Number(e.rating),s=Number.isFinite(r)?Math.max(1,Math.min(5,r)):5,i=e.liked??e.favorite??"",a=e.suggestions??e.improvements??"",c=e.timestamp||e.submittedAt||new Date().toISOString(),l=e.id||`${c}|${i}|${a}`;return{...e,id:l,app:e.app||t,rating:s,liked:i,suggestions:a,timestamp:c}}_mergeFeedbackLists(e=[],t=[]){const r=[],s=new Set;for(const i of[...Array.isArray(e)?e:[],...Array.isArray(t)?t:[]]){const a=this._normalizeFeedbackEntry(i,i?.app||"Global");if(!a)continue;const c=a.id||`${a.timestamp}|${a.liked}|${a.suggestions}`;s.has(c)||(s.add(c),r.push(a))}return r.sort((i,a)=>new Date(a.timestamp||0).getTime()-new Date(i.timestamp||0).getTime())}_getMergedLocalFeedback(){let e=[],t=[];try{const r=JSON.parse(localStorage.getItem(de.FEEDBACK)||"[]");Array.isArray(r)&&(e=r.map(s=>this._normalizeFeedbackEntry(s,"Global")).filter(Boolean))}catch{}try{const r=JSON.parse(localStorage.getItem("mindwave_feedback_submissions")||"[]");Array.isArray(r)&&(t=r.map(s=>this._normalizeFeedbackEntry(s,"MindWave")).filter(Boolean))}catch{}return this._mergeFeedbackLists(e,t)}async fetchRemoteAnalyticsData(){const e=this.getAllAnalyticsData();if(typeof fetch>"u"||this._isLocalDev())return{...e,dataSource:"local"};try{const t=await sr(),r=await fetch("/.netlify/functions/analytics-ingest",{method:"GET",headers:t});if(!r.ok)return{...e,dataSource:"local"};const s=await r.json();if(s&&s.source==="supabase"&&(Array.isArray(s.sessions)&&s.sessions.length>0||Array.isArray(s.feedback)&&s.feedback.length>0||Array.isArray(s.errors)&&s.errors.length>0||(s.mindwaveEmbed?.totalEvents||0)>0||(s.sphinxEmbed?.totalEvents||0)>0||(s.mayaEmbed?.totalEvents||0)>0)){const a=this._mergeFeedbackLists(s.feedback||[],e.feedback||[]),c=a.length>0?(a.reduce((m,E)=>m+(Number(E.rating)||5),0)/a.length).toFixed(1):s.kpis?.csatScore||e.kpis?.csatScore||"5.0",l=s.mindwaveEmbed?.totalEvents>0?s.mindwaveEmbed:e.mindwaveEmbed,h=s.sphinxEmbed?.totalEvents>0?s.sphinxEmbed:e.sphinxEmbed,f=s.mayaEmbed?.totalEvents>0?s.mayaEmbed:e.mayaEmbed;return{...e,...s,feedback:a,mindwaveEmbed:l,sphinxEmbed:h,mayaEmbed:f,abExperiments:s.abExperiments||e.abExperiments,favoriteVotes:s.favoriteVotes||e.favoriteVotes,kpis:{...e.kpis||{},...s.kpis||{},totalFeedback:a.length,csatScore:c,mindwavePlays:l?.totalPlays||0,mindwaveListenSeconds:l?.totalListenSeconds||0,mindwaveActiveHosts:l?.uniqueHosts||0,sphinxOpens:h?.totalOpens||0,sphinxProfileSaves:h?.profileSaves||0,sphinxActiveHosts:h?.uniqueHosts||0,mayaEmbedImpressions:f?.totalImpressions||0,mayaEmbedOpens:f?.totalOpens||0,mayaEmbedTurns:f?.totalTurns||0,mayaEmbedActiveSeconds:f?.totalActiveSeconds||0,mayaEmbedActiveHosts:f?.uniqueHosts||0,mayaEmbedLeads:f?.totalLeads||0},settings:e.settings,dataSource:"supabase"}}}catch{}return{...e,dataSource:"local"}}getAllAnalyticsData(){try{const e=Object.values(JSON.parse(localStorage.getItem(de.SESSIONS)||"{}")),t=JSON.parse(localStorage.getItem(de.WORLD_DWELL)||"{}"),r=JSON.parse(localStorage.getItem(de.APP_DWELL)||"{}"),s=JSON.parse(localStorage.getItem(de.PAGE_USAGE)||"{}"),i=JSON.parse(localStorage.getItem(de.FEATURE_USAGE)||"{}"),a=JSON.parse(localStorage.getItem(de.ERRORS)||"[]"),c=this._getMergedLocalFeedback(),l=JSON.parse(localStorage.getItem(de.AB_EVENTS)||"[]"),h=Xh(e,l,c),f=ed(X0()),m=rd(aA()),E=td(nA()),S=this.getFavoriteVotes(),C={tintColor:S.tintColor?{[S.tintColor.label||S.tintColor.value]:1}:{},background:S.background?{[S.background.label||S.background.value]:1}:{},app:S.app?{[S.app.label||S.app.value]:1}:{}},k=JSON.parse(localStorage.getItem(de.SETTINGS)||JSON.stringify({recipientEmail:ci})),T={};for(const g of e){const b=g.behavioral?.pagesVisited||[g.entryPath||"/"];for(const I of b)s[I]||(s[I]={path:I,app:"Global",visits:0,totalSeconds:0,avgSeconds:0,maxScrollPct:0,rageClicks:0}),s[I].visits=Math.max(s[I].visits,1),s[I].maxScrollPct=Math.max(s[I].maxScrollPct||0,g.behavioral?.maxScrollDepthPct||0),s[I].rageClicks+=g.rageClicksDetected||0}for(const g of Object.values(i))if(/maya/i.test(g.feature||"")){const b=String(g.app||"sentaient").toLowerCase();T[b]||(T[b]={turns:0,avgLatencyMs:0,topics:[]}),T[b].turns+=g.count||1}const M=e.length||1,U=e.reduce((g,b)=>g+(b.totalDurationSeconds||0),0),O=Math.round(U/M),N=Math.round(e.reduce((g,b)=>g+(b.engagementScore||50),0)/M),x=c.length>0?(c.reduce((g,b)=>g+(Number(b.rating)||5),0)/c.length).toFixed(1):"5.0",V=(g,b)=>{const I={};for(const v of g){const q=b(v)||"Unknown";I[q]=(I[q]||0)+1}return Object.entries(I).map(([v,q])=>({name:v,count:q})).sort((v,q)=>q.count-v.count)},_=Math.round(e.reduce((g,b)=>g+(b.behavioral?.intentScore||20),0)/M),p=e.filter(g=>(g.behavioral?.intentScore||0)>=70).length,w=e.filter(g=>g.firmographics?.accountType==="Corporate").length;return{kpis:{totalSessions:M,totalSecondsOnSite:U,avgSecondsOnSite:O,avgEngagementScore:N,csatScore:x,totalErrors:a.length,totalFeedback:c.length,avgIntentScore:_,highIntentSessions:p,corporateAccounts:w,mindwavePlays:f.totalPlays,mindwaveListenSeconds:f.totalListenSeconds,mindwaveActiveHosts:f.uniqueHosts,sphinxOpens:m.totalOpens,sphinxProfileSaves:m.profileSaves,sphinxActiveHosts:m.uniqueHosts,mayaEmbedImpressions:E.totalImpressions,mayaEmbedOpens:E.totalOpens,mayaEmbedTurns:E.totalTurns,mayaEmbedActiveSeconds:E.totalActiveSeconds,mayaEmbedActiveHosts:E.uniqueHosts,mayaEmbedLeads:E.totalLeads},audience:{byChannel:V(e,g=>g.demographics?.acquisitionChannel||"Direct"),byTimezone:V(e,g=>g.demographics?.timezone||"Unknown").slice(0,8),byLocale:V(e,g=>g.demographics?.locale||"en-US"),byPersona:V(e,g=>g.behavioral?.inferredPersona||"Explorer"),byIntentTier:V(e,g=>g.behavioral?.intentTier||"Cold"),byIndustry:V(e.filter(g=>g.firmographics?.industry),g=>g.firmographics.industry),byStack:V(e.filter(g=>g.firmographics?.selectedStack),g=>g.firmographics.selectedStack),byBrowser:V(e,g=>g.technographics?.browser||"Other"),byOS:V(e,g=>g.technographics?.os||"Other"),webgpuCount:e.filter(g=>g.technographics?.webgpu).length,webgl2Count:e.filter(g=>g.technographics?.webgl2).length},sessions:e,worlds:t,apps:r,pages:s,features:i,mayaByApp:T,mindwaveEmbed:f,sphinxEmbed:m,mayaEmbed:E,abExperiments:h,favoriteVotes:C,errors:a,feedback:c,settings:k}}catch{return{kpis:{},sessions:[],worlds:{},apps:{},features:{},mindwaveEmbed:ed([]),sphinxEmbed:rd([]),mayaEmbed:td([]),abExperiments:Xh([],[],[]),favoriteVotes:{tintColor:{},background:{},app:{}},errors:[],feedback:[],settings:{recipientEmail:ci}}}}generateDailyEmailHtml(e=ci){const t=this.getAllAnalyticsData(),{kpis:r,worlds:s,apps:i,features:a,errors:c,feedback:l,mindwaveEmbed:h={},mayaEmbed:f={}}=t,m=Object.entries(s).sort((T,M)=>M[1].totalSeconds-T[1].totalSeconds).slice(0,5);Object.entries(i).sort((T,M)=>M[1].totalSeconds-T[1].totalSeconds).slice(0,5);const E=Object.values(a).sort((T,M)=>M.count-T.count).slice(0,5),S=l.slice(0,5),C=c.slice(0,5),k=T=>{if(!T)return"0s";const M=Math.floor(T/60),U=T%60;return M>0?`${M}m ${U}s`:`${U}s`};return`
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>sentAIent Daily Analytics Digest</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background: #080c16; color: #f1f5f9; margin: 0; padding: 24px; }
    .card { background: #0f172a; border: 1px solid #1e293b; border-radius: 12px; padding: 20px; margin-bottom: 20px; }
    h1 { color: #38bdf8; font-size: 24px; margin-top: 0; }
    h2 { color: #94a3b8; font-size: 16px; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 1px solid #334155; padding-bottom: 8px; margin-top: 0; }
    .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 20px; }
    .kpi-box { background: #1e293b; border-radius: 8px; padding: 14px; text-align: center; }
    .kpi-value { font-size: 26px; font-weight: 800; color: #38bdf8; }
    .kpi-label { font-size: 11px; text-transform: uppercase; color: #94a3b8; margin-top: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th { text-align: left; font-size: 11px; color: #64748b; padding: 6px 8px; border-bottom: 1px solid #334155; text-transform: uppercase; }
    td { font-size: 13px; padding: 8px; border-bottom: 1px solid #1e293b; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; background: #0369a1; color: #e0f2fe; }
    .badge-error { background: #991b1b; color: #fee2e2; }
    .badge-success { background: #065f46; color: #d1fae5; }
    .quote-box { background: #1e293b; border-left: 3px solid #38bdf8; padding: 10px 14px; margin-bottom: 10px; border-radius: 0 8px 8px 0; font-size: 13px; }
  </style>
</head>
<body>
  <div style="max-width: 680px; margin: 0 auto;">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
      <h1>sentAIent // Daily Analytics Digest</h1>
      <span style="font-size: 12px; color: #64748b;">${new Date().toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}</span>
    </div>

    <!-- KPI Cards -->
    <div class="kpi-grid">
      <div class="kpi-box">
        <div class="kpi-value">${r.totalSessions||0}</div>
        <div class="kpi-label">Total Visits</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-value">${k(r.avgSecondsOnSite)}</div>
        <div class="kpi-label">Avg Time on Site</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-value" style="color: #10b981;">${r.csatScore} ★</div>
        <div class="kpi-label">User CSAT Score</div>
      </div>
    </div>

    <!-- 3D World Dwell Time Breakdown -->
    <div class="card">
      <h2>3D Worlds // Dwell Time Leaderboard</h2>
      <table>
        <thead>
          <tr><th>World Name</th><th>Total Time</th><th>Visits</th><th>Avg Time / Visit</th></tr>
        </thead>
        <tbody>
          ${m.length>0?m.map(([T,M])=>`
            <tr>
              <td style="font-weight: 600; color: #f8fafc;">${T}</td>
              <td style="color: #38bdf8;">${k(M.totalSeconds)}</td>
              <td>${M.visitCount}</td>
              <td>${k(M.avgSeconds)}</td>
            </tr>
          `).join(""):'<tr><td colspan="4" style="color: #64748b; text-align: center;">No 3D world dwell recorded yet today</td></tr>'}
        </tbody>
      </table>
    </div>

    <!-- App Dwell & Feature Usage -->
    <div class="card">
      <h2>App Usage & Feature Engagement</h2>
      <table>
        <thead>
          <tr><th>App / Feature</th><th>Category</th><th>Engagement Count</th></tr>
        </thead>
        <tbody>
          ${E.length>0?E.map(T=>`
            <tr>
              <td style="font-weight: 600; color: #f8fafc;">${T.feature}</td>
              <td><span class="badge">${T.app}</span></td>
              <td style="color: #38bdf8; font-weight: 700;">${T.count} actions</td>
            </tr>
          `).join(""):'<tr><td colspan="3" style="color: #64748b; text-align: center;">No in-app feature actions recorded yet today</td></tr>'}
        </tbody>
      </table>
    </div>

    ${(h.totalEvents||0)>0?`
    <div class="card">
      <h2>MindWave Embed Usage</h2>
      <table>
        <thead>
          <tr><th>Impressions</th><th>Opens</th><th>Plays</th><th>Listen Time</th><th>Host Domains</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>${h.totalImpressions||0}</td>
            <td>${h.totalOpens||0} (${h.totalFullscreenOpens||0} fullscreen)</td>
            <td>${h.totalPlays||0}</td>
            <td style="color: #38bdf8; font-weight: 700;">${k(h.totalListenSeconds)}</td>
            <td>${h.uniqueHosts||0}</td>
          </tr>
        </tbody>
      </table>
    </div>
    `:""}

    ${(f.totalEvents||0)>0?`
    <div class="card">
      <h2>Maya Embed Usage</h2>
      <table>
        <thead>
          <tr><th>Impressions</th><th>Opens (Rate)</th><th>Lotus Minimizes</th><th>Turns (Avg Latency)</th><th>Active Time</th><th>Hosts</th><th>Leads</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>${f.totalImpressions||0}</td>
            <td>${f.totalOpens||0} (${f.openRatePct||0}%)</td>
            <td>${f.totalMinimizes||0}</td>
            <td>${f.totalTurns||0} (${f.avgLatencyMs||0}ms)</td>
            <td style="color: #a855f7; font-weight: 700;">${k(f.totalActiveSeconds)}</td>
            <td>${f.uniqueHosts||0}</td>
            <td style="color: #10b981; font-weight: 700;">${f.totalLeads||0}</td>
          </tr>
        </tbody>
      </table>
      ${Array.isArray(f.byHostDomain)&&f.byHostDomain.length>0?`
      <table style="margin-top: 10px;">
        <thead>
          <tr><th>Domain</th><th>App</th><th>Impressions</th><th>Opens</th><th>Turns</th><th>Active Time</th></tr>
        </thead>
        <tbody>
          ${f.byHostDomain.slice(0,5).map(T=>`
            <tr>
              <td style="font-weight: 600; color: #f8fafc;">${T.domain}</td>
              <td>${T.appId}</td>
              <td>${T.impressions}</td>
              <td>${T.opens}</td>
              <td>${T.turns}</td>
              <td style="color: #38bdf8;">${k(T.activeSeconds)}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
      `:""}
    </div>
    `:""}

    <!-- User Feedback & Suggestions -->
    <div class="card">
      <h2>User Feedback & Improvement Suggestions</h2>
      ${S.length>0?S.map(T=>`
        <div class="quote-box">
          <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
            <span style="color: #facc15; font-weight: 700;">${"★".repeat(T.rating)}${"☆".repeat(5-T.rating)} (${T.app||"App"})</span>
            <span style="font-size: 11px; color: #64748b;">${new Date(T.timestamp).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</span>
          </div>
          ${T.liked?`<p style="margin: 4px 0 2px 0;"><strong>What they liked:</strong> ${T.liked}</p>`:""}
          ${T.suggestions?`<p style="margin: 2px 0 0 0; color: #38bdf8;"><strong>Suggestion:</strong> ${T.suggestions}</p>`:""}
        </div>
      `).join(""):'<p style="color: #64748b; font-size: 13px;">No explicit user feedback submitted today.</p>'}
    </div>

    <!-- Broken Features & Error Incident Alert -->
    <div class="card" style="border-color: ${C.length>0?"#7f1d1d":"#1e293b"};">
      <h2 style="color: ${C.length>0?"#f87171":"#94a3b8"};">Incident & Error Log (${C.length} detected)</h2>
      ${C.length>0?C.map(T=>`
        <div style="background: #18121f; border-left: 3px solid #ef4444; padding: 8px 12px; margin-bottom: 8px; border-radius: 0 6px 6px 0; font-size: 12px;">
          <div style="display: flex; justify-content: space-between; font-weight: 700; color: #fca5a5;">
            <span>[${T.world||T.app||"Global"}] ${T.type}</span>
            <span style="font-size: 10px; color: #94a3b8;">${new Date(T.timestamp).toLocaleTimeString()}</span>
          </div>
          <div style="color: #cbd5e1; margin-top: 3px; font-family: monospace;">${T.message}</div>
        </div>
      `).join(""):'<p style="color: #10b981; font-size: 13px;">✓ Zero crash incidents or broken features reported today.</p>'}
    </div>

    <div style="text-align: center; color: #475569; font-size: 11px; margin-top: 24px;">
      sentAIent Autonomous Analytics Platform • Sent to ${e} • Generated Automatically
    </div>
  </div>
</body>
</html>
    `}async sendDailyDigest(e=ci){const t=this.generateDailyEmailHtml(e);try{localStorage.setItem(de.SETTINGS,JSON.stringify({recipientEmail:e}))}catch{}const r=await sr({"Content-Type":"application/json"}),s=await fetch("/.netlify/functions/daily-analytics-digest",{method:"POST",headers:r,body:JSON.stringify({recipient:e,html:t,subject:`sentAIent Daily Analytics Digest — ${new Date().toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}`})}),i=await s.json().catch(()=>({}));if(!s.ok||i.success===!1)throw new Error(i.error||`Digest dispatch failed (HTTP ${s.status})`);return{success:!0,...i}}}const sd=new cA;/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Sm=(...n)=>n.filter((e,t,r)=>!!e&&e.trim()!==""&&r.indexOf(e)===t).join(" ").trim();/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const lA=n=>n.replace(/([a-z0-9])([A-Z])/g,"$1-$2").toLowerCase();/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const uA=n=>n.replace(/^([A-Z])|[\s-_]+(\w)/g,(e,t,r)=>r?r.toUpperCase():t.toLowerCase());/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const id=n=>{const e=uA(n);return e.charAt(0).toUpperCase()+e.slice(1)};/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ca={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"};/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const hA=n=>{for(const e in n)if(e.startsWith("aria-")||e==="role"||e==="title")return!0;return!1},Am=oe.createContext({});function Ok({children:n,size:e,color:t,strokeWidth:r,absoluteStrokeWidth:s,className:i}){const a=oe.useMemo(()=>({size:e,color:t,strokeWidth:r,absoluteStrokeWidth:s,className:i}),[e,t,r,s,i]);return oe.createElement(Am.Provider,{value:a},n)}const dA=()=>oe.useContext(Am),fA=oe.forwardRef(({color:n,size:e,strokeWidth:t,absoluteStrokeWidth:r,className:s="",children:i,iconNode:a,...c},l)=>{const{size:h=24,strokeWidth:f=2,absoluteStrokeWidth:m=!1,color:E="currentColor",className:S=""}=dA()??{},C=r??m?Number(t??f)*24/Number(e??h):t??f;return oe.createElement("svg",{ref:l,...ca,width:e??h??ca.width,height:e??h??ca.height,stroke:n??E,strokeWidth:C,className:Sm("lucide",S,s),...!i&&!hA(c)&&{"aria-hidden":"true"},...c},[...a.map(([k,T])=>oe.createElement(k,T)),...Array.isArray(i)?i:[i]])});/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const H=(n,e)=>{const t=oe.forwardRef(({className:r,...s},i)=>oe.createElement(fA,{ref:i,iconNode:e,className:Sm(`lucide-${lA(id(n))}`,`lucide-${n}`,r),...s}));return t.displayName=id(n),t};/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const pA=[["path",{d:"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2",key:"169zse"}]],Mk=H("activity",pA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const mA=[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"m12 5 7 7-7 7",key:"xquz4c"}]],xk=H("arrow-right",mA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const gA=[["path",{d:"M2 10v3",key:"1fnikh"}],["path",{d:"M6 6v11",key:"11sgs0"}],["path",{d:"M10 3v18",key:"yhl04a"}],["path",{d:"M14 8v7",key:"3a1oy3"}],["path",{d:"M18 5v13",key:"123xd1"}],["path",{d:"M22 10v3",key:"154ddg"}]],Vk=H("audio-lines",gA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const yA=[["path",{d:"M12 7v14",key:"1akyts"}],["path",{d:"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z",key:"ruj8y"}]],Lk=H("book-open",yA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const _A=[["path",{d:"M12 18V5",key:"adv99a"}],["path",{d:"M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4",key:"1e3is1"}],["path",{d:"M17.598 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.598 1.5",key:"1gqd8o"}],["path",{d:"M17.997 5.125a4 4 0 0 1 2.526 5.77",key:"iwvgf7"}],["path",{d:"M18 18a4 4 0 0 0 2-7.464",key:"efp6ie"}],["path",{d:"M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517",key:"1gq6am"}],["path",{d:"M6 18a4 4 0 0 1-2-7.464",key:"k1g0md"}],["path",{d:"M6.003 5.125a4 4 0 0 0-2.526 5.77",key:"q97ue3"}]],Fk=H("brain",_A);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const wA=[["path",{d:"M16 14v2.2l1.6 1",key:"fo4ql5"}],["path",{d:"M16 2v4",key:"4m81vk"}],["path",{d:"M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5",key:"1osxxc"}],["path",{d:"M3 10h5",key:"r794hk"}],["path",{d:"M8 2v4",key:"1cmpym"}],["circle",{cx:"16",cy:"16",r:"6",key:"qoo3c4"}]],Uk=H("calendar-clock",wA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const vA=[["path",{d:"M8 2v4",key:"1cmpym"}],["path",{d:"M16 2v4",key:"4m81vk"}],["rect",{width:"18",height:"18",x:"3",y:"4",rx:"2",key:"1hopcy"}],["path",{d:"M3 10h18",key:"8toen8"}]],Bk=H("calendar",vA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const bA=[["path",{d:"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z",key:"18u6gg"}],["circle",{cx:"12",cy:"13",r:"3",key:"1vg3eu"}]],$k=H("camera",bA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const EA=[["path",{d:"M14.564 14.558a3 3 0 1 1-4.122-4.121",key:"1rnrzw"}],["path",{d:"m2 2 20 20",key:"1ooewy"}],["path",{d:"M20 20H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 .819-.175",key:"1x3arw"}],["path",{d:"M9.695 4.024A2 2 0 0 1 10.004 4h3.993a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v7.344",key:"1i84u0"}]],jk=H("camera-off",EA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const IA=[["path",{d:"M3 3v16a2 2 0 0 0 2 2h16",key:"c24i48"}],["path",{d:"M18 17V9",key:"2bz60n"}],["path",{d:"M13 17V5",key:"1frdt8"}],["path",{d:"M8 17v-3",key:"17ska0"}]],zk=H("chart-column",IA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const TA=[["path",{d:"M20 6 9 17l-5-5",key:"1gmf2c"}]],qk=H("check",TA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const SA=[["path",{d:"m15 18-6-6 6-6",key:"1wnfg3"}]],Hk=H("chevron-left",SA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const AA=[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]],Wk=H("chevron-right",AA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const kA=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"12",x2:"12",y1:"8",y2:"12",key:"1pkeuh"}],["line",{x1:"12",x2:"12.01",y1:"16",y2:"16",key:"4dfq90"}]],Gk=H("circle-alert",kA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const RA=[["path",{d:"m12.296 3.464 3.02 3.956",key:"qash78"}],["path",{d:"M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z",key:"1h7j8b"}],["path",{d:"M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"4lm6w1"}],["path",{d:"m6.18 5.276 3.1 3.899",key:"zjj9t3"}]],Kk=H("clapperboard",RA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const CA=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M12 3v18",key:"108xh3"}]],Jk=H("columns-2",CA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const PA=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z",key:"9ktpf1"}]],Yk=H("compass",PA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const NA=[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2",key:"17jyea"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",key:"zix9uf"}]],Qk=H("copy",NA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const DA=[["path",{d:"M12 15V3",key:"m9g1x1"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}],["path",{d:"m7 10 5 5 5-5",key:"brsn70"}]],Xk=H("download",DA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const OA=[["path",{d:"M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z",key:"c7niix"}]],MA=H("droplet",OA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const xA=[["circle",{cx:"12",cy:"12",r:"1",key:"41hilf"}],["circle",{cx:"19",cy:"12",r:"1",key:"1wjl8i"}],["circle",{cx:"5",cy:"12",r:"1",key:"1pcz8c"}]],Zk=H("ellipsis",xA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const VA=[["path",{d:"M15 3h6v6",key:"1q9fwt"}],["path",{d:"M10 14 21 3",key:"gplh6r"}],["path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",key:"a6xqqp"}]],eR=H("external-link",VA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const LA=[["path",{d:"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49",key:"ct8e1f"}],["path",{d:"M14.084 14.158a3 3 0 0 1-4.242-4.242",key:"151rxh"}],["path",{d:"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143",key:"13bj9a"}],["path",{d:"m2 2 20 20",key:"1ooewy"}]],tR=H("eye-off",LA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const FA=[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",key:"1nclc0"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]],nR=H("eye",FA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const UA=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M7 3v18",key:"bbkbws"}],["path",{d:"M3 7.5h4",key:"zfgn84"}],["path",{d:"M3 12h18",key:"1i2n21"}],["path",{d:"M3 16.5h4",key:"1230mu"}],["path",{d:"M17 3v18",key:"in4fa5"}],["path",{d:"M17 7.5h4",key:"myr1c1"}],["path",{d:"M17 16.5h4",key:"go4c1d"}]],rR=H("film",UA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const BA=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20",key:"13o1zl"}],["path",{d:"M2 12h20",key:"9i4pu4"}]],sR=H("globe",BA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const $A=[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}],["path",{d:"M12 7v5l4 2",key:"1fdv2h"}]],iR=H("history",$A);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const jA=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",ry:"2",key:"1m3agn"}],["circle",{cx:"9",cy:"9",r:"2",key:"af1f0g"}],["path",{d:"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21",key:"1xmnt7"}]],oR=H("image",jA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const zA=[["path",{d:"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z",key:"1s6t7t"}],["circle",{cx:"16.5",cy:"7.5",r:".5",fill:"currentColor",key:"w0ekpg"}]],aR=H("key-round",zA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const qA=[["path",{d:"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z",key:"zw3jo"}],["path",{d:"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12",key:"1wduqc"}],["path",{d:"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17",key:"kqbvx6"}]],cR=H("layers",qA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const HA=[["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2",key:"1w4ew1"}],["path",{d:"M7 11V7a5 5 0 0 1 10 0v4",key:"fwvmzm"}]],lR=H("lock",HA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const WA=[["path",{d:"M15 3h6v6",key:"1q9fwt"}],["path",{d:"m21 3-7 7",key:"1l2asr"}],["path",{d:"m3 21 7-7",key:"tjx5ai"}],["path",{d:"M9 21H3v-6",key:"wtvkvv"}]],uR=H("maximize-2",WA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const GA=[["path",{d:"M19 19H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.7.7 0 0 1 2 21.286V5a2 2 0 0 1 1.184-1.826",key:"1wyg69"}],["path",{d:"m2 2 20 20",key:"1ooewy"}],["path",{d:"M8.656 3H20a2 2 0 0 1 2 2v11.344",key:"mhl4k6"}]],hR=H("message-square-off",GA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const KA=[["path",{d:"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z",key:"18887p"}]],dR=H("message-square",KA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const JA=[["path",{d:"M12 19v3",key:"npa21l"}],["path",{d:"M15 9.34V5a3 3 0 0 0-5.68-1.33",key:"1gzdoj"}],["path",{d:"M16.95 16.95A7 7 0 0 1 5 12v-2",key:"cqa7eg"}],["path",{d:"M18.89 13.23A7 7 0 0 0 19 12v-2",key:"16hl24"}],["path",{d:"m2 2 20 20",key:"1ooewy"}],["path",{d:"M9 9v3a3 3 0 0 0 5.12 2.12",key:"r2i35w"}]],fR=H("mic-off",JA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const YA=[["path",{d:"M12 19v3",key:"npa21l"}],["path",{d:"M19 10v2a7 7 0 0 1-14 0v-2",key:"1vc78b"}],["rect",{x:"9",y:"2",width:"6",height:"13",rx:"3",key:"s6n7sd"}]],pR=H("mic",YA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const QA=[["path",{d:"m14 10 7-7",key:"oa77jy"}],["path",{d:"M20 10h-6V4",key:"mjg0md"}],["path",{d:"m3 21 7-7",key:"tjx5ai"}],["path",{d:"M4 14h6v6",key:"rmj7iw"}]],mR=H("minimize-2",QA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const XA=[["path",{d:"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z",key:"e79jfc"}],["circle",{cx:"13.5",cy:"6.5",r:".5",fill:"currentColor",key:"1okk4w"}],["circle",{cx:"17.5",cy:"10.5",r:".5",fill:"currentColor",key:"f64h9f"}],["circle",{cx:"6.5",cy:"12.5",r:".5",fill:"currentColor",key:"qy21gx"}],["circle",{cx:"8.5",cy:"7.5",r:".5",fill:"currentColor",key:"fotxhn"}]],ZA=H("palette",XA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const e1=[["path",{d:"m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551",key:"1miecu"}]],gR=H("paperclip",e1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const t1=[["rect",{x:"14",y:"3",width:"5",height:"18",rx:"1",key:"kaeet6"}],["rect",{x:"5",y:"3",width:"5",height:"18",rx:"1",key:"1wsw3u"}]],yR=H("pause",t1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const n1=[["path",{d:"M13 2a9 9 0 0 1 9 9",key:"1itnx2"}],["path",{d:"M13 6a5 5 0 0 1 5 5",key:"11nki7"}],["path",{d:"M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384",key:"9njp5v"}]],_R=H("phone-call",n1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const r1=[["path",{d:"M10.1 13.9a14 14 0 0 0 3.732 2.668 1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2 18 18 0 0 1-12.728-5.272",key:"1wngk7"}],["path",{d:"M22 2 2 22",key:"y4kqgn"}],["path",{d:"M4.76 13.582A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 .244.473",key:"10hv5p"}]],wR=H("phone-off",r1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const s1=[["path",{d:"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",key:"10ikf1"}]],vR=H("play",s1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const i1=[["path",{d:"M12 22v-5",key:"1ega77"}],["path",{d:"M15 8V2",key:"18g5xt"}],["path",{d:"M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z",key:"1xoxul"}],["path",{d:"M9 8V2",key:"14iosj"}]],bR=H("plug",i1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const o1=[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}]],a1=H("rotate-ccw",o1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const c1=[["path",{d:"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",key:"1c8476"}],["path",{d:"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7",key:"1ydtos"}],["path",{d:"M7 3v4a1 1 0 0 0 1 1h7",key:"t51u73"}]],ER=H("save",c1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const l1=[["path",{d:"m21 21-4.34-4.34",key:"14j7rj"}],["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}]],IR=H("search",l1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const u1=[["path",{d:"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z",key:"1ffxy3"}],["path",{d:"m21.854 2.147-10.94 10.939",key:"12cjpa"}]],TR=H("send",u1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const h1=[["path",{d:"m18 14 4 4-4 4",key:"10pe0f"}],["path",{d:"m18 2 4 4-4 4",key:"pucp1d"}],["path",{d:"M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22",key:"1ailkh"}],["path",{d:"M2 6h1.972a4 4 0 0 1 3.6 2.2",key:"km57vx"}],["path",{d:"M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45",key:"os18l9"}]],SR=H("shuffle",h1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const d1=[["path",{d:"M10 5H3",key:"1qgfaw"}],["path",{d:"M12 19H3",key:"yhmn1j"}],["path",{d:"M14 3v4",key:"1sua03"}],["path",{d:"M16 17v4",key:"1q0r14"}],["path",{d:"M21 12h-9",key:"1o4lsq"}],["path",{d:"M21 19h-5",key:"1rlt1p"}],["path",{d:"M21 5h-7",key:"1oszz2"}],["path",{d:"M8 10v4",key:"tgpxqk"}],["path",{d:"M8 12H3",key:"a7s4jb"}]],AR=H("sliders-horizontal",d1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const f1=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M8 14s1.5 2 4 2 4-2 4-2",key:"1y1vjs"}],["line",{x1:"9",x2:"9.01",y1:"9",y2:"9",key:"yxxnd0"}],["line",{x1:"15",x2:"15.01",y1:"9",y2:"9",key:"1p4y9e"}]],kR=H("smile",f1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const p1=[["path",{d:"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",key:"1s2grr"}],["path",{d:"M20 2v4",key:"1rf3ol"}],["path",{d:"M22 4h-4",key:"gwowj6"}],["circle",{cx:"4",cy:"20",r:"2",key:"6kqj1y"}]],RR=H("sparkles",p1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const m1=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}]],CR=H("square",m1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const g1=[["path",{d:"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",key:"r04s7s"}]],PR=H("star",g1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const y1=[["path",{d:"M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18",key:"gugj83"}]],NR=H("table-2",y1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const _1=[["path",{d:"M10 11v6",key:"nco0om"}],["path",{d:"M14 11v6",key:"outv1u"}],["path",{d:"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",key:"miytrc"}],["path",{d:"M3 6h18",key:"d0wm0j"}],["path",{d:"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",key:"e791ji"}]],DR=H("trash-2",_1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const w1=[["path",{d:"m17 2-5 5-5-5",key:"16satq"}],["rect",{width:"20",height:"15",x:"2",y:"7",rx:"2",key:"1e6viu"}]],OR=H("tv",w1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const v1=[["path",{d:"M12 3v12",key:"1x0j5s"}],["path",{d:"m17 8-5-5-5 5",key:"7q97r8"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}]],MR=H("upload",v1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const b1=[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["path",{d:"M16 3.128a4 4 0 0 1 0 7.744",key:"16gr8j"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}]],xR=H("users",b1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const E1=[["path",{d:"m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5",key:"ftymec"}],["rect",{x:"2",y:"6",width:"14",height:"12",rx:"2",key:"158x01"}]],VR=H("video",E1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const I1=[["path",{d:"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",key:"uqj9uw"}],["path",{d:"M16 9a5 5 0 0 1 0 6",key:"1q6k2b"}],["path",{d:"M19.364 18.364a9 9 0 0 0 0-12.728",key:"ijwkga"}]],LR=H("volume-2",I1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const T1=[["path",{d:"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",key:"uqj9uw"}],["line",{x1:"22",x2:"16",y1:"9",y2:"15",key:"1ewh16"}],["line",{x1:"16",x2:"22",y1:"9",y2:"15",key:"5ykzw1"}]],FR=H("volume-x",T1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const S1=[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]],A1=H("x",S1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const k1=[["path",{d:"M10.513 4.856 13.12 2.17a.5.5 0 0 1 .86.46l-1.377 4.317",key:"193nxd"}],["path",{d:"M15.656 10H20a1 1 0 0 1 .78 1.63l-1.72 1.773",key:"27a7lr"}],["path",{d:"M16.273 16.273 10.88 21.83a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14H4a1 1 0 0 1-.78-1.63l4.507-4.643",key:"1e0qe9"}],["path",{d:"m2 2 20 20",key:"1ooewy"}]],UR=H("zap-off",k1);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const R1=[["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}],["line",{x1:"21",x2:"16.65",y1:"21",y2:"16.65",key:"13gj7c"}],["line",{x1:"11",x2:"11",y1:"8",y2:"14",key:"1vmskp"}],["line",{x1:"8",x2:"14",y1:"11",y2:"11",key:"durymu"}]],BR=H("zoom-in",R1),C1="/avatars/vrm1-sample.vrm",el=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g,km=/[\u202A-\u202E\u2066-\u2069\u200E\u200F]/g;function P1(n,e={}){const{allowRelative:t=!0,allowHttpLocalhost:r=!0,allowMailtoAndSms:s=!1,fallback:i=""}=e||{};if(typeof n!="string")return i;const a=n.replace(el,"").replace(km,"").trim();if(!a||a.startsWith("//"))return i;if(t&&(a.startsWith("/")||a.startsWith("#")))return/^\/[\\/]/.test(a)?i:a;let c;try{c=new URL(a)}catch{return i}const l=c.protocol.toLowerCase();if(l==="https:")return c.toString();if(l==="http:"&&r){const h=c.hostname.toLowerCase();return h==="localhost"||h==="127.0.0.1"||h==="[::1]"?c.toString():i}return s&&(l==="mailto:"||l==="sms:")?c.toString():i}const N1=new Set(["procedural://neural-orb","procedural://quantum-chronos","procedural://sovereign-monolith","procedural://lumi-bot","procedural://orion-automaton","procedural://kitsune-spirit","procedural://sylph-flora","procedural://nova-celestial","procedural://draco-hatchling"]);function $R(n,e=C1){if(typeof n!="string")return e;const t=n.replace(el,"").trim();return t?N1.has(t)?t:t.startsWith("/avatars/")||t.startsWith("/maya/avatars/")?/^\/(?:maya\/)?avatars\/[A-Za-z0-9._\-\/#?=&%]+$/.test(t)?t:e:P1(t,{allowRelative:!1,allowHttpLocalhost:!0,fallback:""})||e:e}function tl(n){if(typeof n!="string")return"";const e=n.trim().toLowerCase().replace(/\/+$/,"");if(!e||e==="null"||e==="*")return"";if(/^http:\/\/(?:localhost|127\.0\.0\.1):\*$/i.test(e))return e;const t=/^(?:(https?:)\/\/)?\*\.([a-z0-9.-]+\.[a-z]{2,})(?::(\d{1,5}))?$/i.exec(e);if(t){const r=t[1]?`${t[1]}//`:"https://",s=t[2],i=t[3]?`:${t[3]}`:"";return`${r}*.${s}${i}`}try{const r=/^https?:\/\//i.test(e)?e:`https://${e}`,s=new URL(r);return s.protocol!=="https:"&&s.protocol!=="http:"?"":s.origin.toLowerCase()}catch{return""}}function jR(n){const e=Array.isArray(n)?n:typeof n=="string"?n.split(/[\s,]+/):[],t=new Set;for(const r of e){const s=tl(r);if(s&&t.add(s),t.size>=25)break}return Array.from(t)}function D1(n,e){if(typeof n!="string")return!1;const t=n.trim().toLowerCase();if(!t||t==="null")return!1;let r;try{r=new URL(t)}catch{return!1}if(r.protocol!=="https:"&&r.protocol!=="http:")return!1;const s=Array.isArray(e)?e:[];if(s.length===0)return!0;const i=r.hostname.toLowerCase(),a=r.origin.toLowerCase();for(const c of s){const l=tl(c);if(l){if(l==="http://localhost:*"||l==="http://127.0.0.1:*"){if(r.protocol==="http:"&&i===l.slice(7,-2))return!0;continue}if(l.includes("://*.")){const[h,f]=l.split("://*."),[m,E]=f.split(":");if(r.protocol!==`${h}:`||E&&r.port!==E)continue;if(i===m||i.endsWith(`.${m}`))return!0}else if(a===l)return!0}}return!1}function zR(n,e=4e3){return typeof n!="string"?"":n.replace(el,"").replace(km,"").replace(/\r\n/g,`
`).trim().slice(0,Math.max(1,e))}const Rm="sentaient-maya-launcher-change",Cm="sentaient_maya_launcher_minimized_v1:",Zi="sentaient_maya_app_launcher_overrides_v1",O1=[{id:"bottom-right",label:"Bottom Right",shortLabel:"BR",horizontal:"right",vertical:"bottom",defaultDockEdge:"right"},{id:"bottom-left",label:"Bottom Left",shortLabel:"BL",horizontal:"left",vertical:"bottom",defaultDockEdge:"left"},{id:"top-right",label:"Top Right",shortLabel:"TR",horizontal:"right",vertical:"top",defaultDockEdge:"right"},{id:"top-left",label:"Top Left",shortLabel:"TL",horizontal:"left",vertical:"top",defaultDockEdge:"left"},{id:"middle-right",label:"Middle Right",shortLabel:"MR",horizontal:"right",vertical:"middle",defaultDockEdge:"right"},{id:"middle-left",label:"Middle Left",shortLabel:"ML",horizontal:"left",vertical:"middle",defaultDockEdge:"left"},{id:"bottom-center",label:"Bottom Center",shortLabel:"BC",horizontal:"center",vertical:"bottom",defaultDockEdge:"right"},{id:"top-center",label:"Top Center",shortLabel:"TC",horizontal:"center",vertical:"top",defaultDockEdge:"right"}],qa=new Map(O1.map(n=>[n.id,n])),Pm=/^(?:(?:sentAIent\s*)?[•·|\-–—]?\s*(?:4D(?:\s*[•·|\-–—]?\s*(?:AI|Voice|Chat))*|AI(?:\s*[•·|\-–—]?\s*(?:4D|Voice|Chat))+)|(?:4D|AI)\s*[•·|\-–—]?\s*Voice)$/i;function qR(n,e="sentAIent Avatars"){let t=eo(n,40,"");return t=t.replace(/^(?:maya\s*[•·-]\s*|ask\s+)/i,"").trim(),!t||/^(?:ai concierge|maya|my website|sentaient ecosystem hub|website)$/i.test(t)||(t=t.replace(/\s+avatars$/i,"").trim(),!t)?e:`${t} Avatars`.slice(0,48)}const Ee={position:"bottom-right",offsetX:20,offsetY:20,mobilePosition:"inherit",mobileOffsetX:12,mobileOffsetY:14,size:"md",zIndex:9991,allowMinimize:!0,defaultState:"expanded",minimizedEdge:"auto",draggable:!1,autoMinimizeSeconds:0,hideOnMobile:!1,hideOnRoutes:[],anchorSelector:"",label:"Ask Maya",subtitle:"sentAIent Avatars",showSubtitle:!0,persistUserState:!0},M1={sentaient:{...Ee,subtitle:"sentAIent Avatars"},sphinx:{...Ee,offsetY:62,subtitle:"Sphinx Avatars"},contango:{...Ee,subtitle:"Contango Avatars"},liquid:{...Ee,subtitle:"Liquid Avatars"},legal:{...Ee,subtitle:"Legal Eagle Avatars"},autopilot:{...Ee,subtitle:"Autopilot Avatars"},pyramid:{...Ee,subtitle:"Pyramid Avatars"},matrix:{...Ee,subtitle:"Matrix Avatars"},lightspeed:{...Ee,subtitle:"LightSpeed Avatars"},fantasy:{...Ee,mobileOffsetY:68,subtitle:"FantasyQuant Avatars"},mindwave:{...Ee,subtitle:"MindWave Avatars"},elevate:{...Ee,subtitle:"Elevate Avatars"},icebreaker:{...Ee,subtitle:"Icebreaker Avatars"},interstellar:{...Ee,defaultState:"minimized",subtitle:"Interstellar Avatars"},maya:{...Ee,subtitle:"sentAIent Avatars"}};function eo(n,e,t){const r=String(n??"").replace(/[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g,"").trim();return r?r.slice(0,e):t}function Wr(n,e,t,r){const s=Number(n);return Number.isFinite(s)?Math.max(e,Math.min(t,Math.round(s))):r}function es(n){return typeof n=="string"&&qa.has(n)}function Nm(n){return qa.get(n)||qa.get("bottom-right")}function od(n){if(typeof n!="string")return"";const e=n.trim().slice(0,80);return!e||!/^[a-zA-Z0-9#._\- >[\]=:]+$/.test(e)||/['"`<\\;{}()]/.test(e)?"":e}function Ha(n){let e=[];if(Array.isArray(n))e=n;else if(typeof n=="string")e=n.split(/[\n,]+/);else return[];const t=new Set,r=[];for(const s of e){const i=eo(s,120,"");if(!i)continue;const a=i.startsWith("/")||i.startsWith("*")?i:`/${i}`;if(!t.has(a)&&(t.add(a),r.push(a),r.length>=20))break}return r}function wn(n,e=Ee){const t={...Ee,...e&&typeof e=="object"?e:{}},r=n&&typeof n=="object"?n:{},s=es(r.position)?r.position:es(t.position)?t.position:"bottom-right",i=r.mobilePosition==="inherit"||es(r.mobilePosition)?r.mobilePosition:t.mobilePosition==="inherit"||es(t.mobilePosition)?t.mobilePosition:"inherit",a=String(r.size??t.size??"md").toLowerCase(),c=a==="sm"||a==="lg"?a:"md",h=String(r.defaultState??t.defaultState??"expanded").toLowerCase()==="minimized"?"minimized":"expanded",f=String(r.minimizedEdge??t.minimizedEdge??"auto").toLowerCase(),m=f==="left"||f==="right"?f:"auto",E=r.offsetY!==void 0?r.offsetY:r.bottomOffset,S=Number(r.autoMinimizeSeconds!==void 0?r.autoMinimizeSeconds:t.autoMinimizeSeconds),C=Number.isFinite(S)&&S>0?Math.max(5,Math.min(120,Math.round(S))):0;return{position:s,offsetX:Wr(r.offsetX!==void 0?r.offsetX:t.offsetX,0,320,t.offsetX),offsetY:Wr(E!==void 0?E:t.offsetY,0,320,t.offsetY),mobilePosition:i,mobileOffsetX:Wr(r.mobileOffsetX!==void 0?r.mobileOffsetX:t.mobileOffsetX,0,160,t.mobileOffsetX),mobileOffsetY:Wr(r.mobileOffsetY!==void 0?r.mobileOffsetY:t.mobileOffsetY,0,220,t.mobileOffsetY),size:c,zIndex:Wr(r.zIndex!==void 0?r.zIndex:t.zIndex,10,2147483e3,t.zIndex),allowMinimize:typeof r.allowMinimize=="boolean"?r.allowMinimize:!!t.allowMinimize,defaultState:h,minimizedEdge:m,draggable:typeof r.draggable=="boolean"?r.draggable:!!t.draggable,autoMinimizeSeconds:C,hideOnMobile:typeof r.hideOnMobile=="boolean"?r.hideOnMobile:!!t.hideOnMobile,hideOnRoutes:r.hideOnRoutes!==void 0?Ha(r.hideOnRoutes):Ha(t.hideOnRoutes),anchorSelector:r.anchorSelector!==void 0?od(r.anchorSelector):od(t.anchorSelector),label:eo(r.label!==void 0?r.label:t.label,40,Ee.label),subtitle:(()=>{const k=t.subtitle||Ee.subtitle,T=eo(r.subtitle!==void 0?r.subtitle:k,48,k);return Pm.test(T)?k:T})(),showSubtitle:typeof r.showSubtitle=="boolean"?r.showSubtitle:!!t.showSubtitle,persistUserState:typeof r.persistUserState=="boolean"?r.persistUserState:!!t.persistUserState}}function De(n){const e=String(n||"sentaient").trim().toLowerCase();return wn(M1[e]||Ee)}function Dm(n,e=!1){const t=wn(n);return e&&t.mobilePosition&&t.mobilePosition!=="inherit"&&es(t.mobilePosition)?t.mobilePosition:t.position}function x1(n,e=!1){const t=wn(n);if(t.minimizedEdge==="left"||t.minimizedEdge==="right")return t.minimizedEdge;const r=Dm(t,e);return Nm(r).defaultDockEdge}function HR(n,e={}){const t=wn(n),r=!!e.isMobile,s=!!e.isMinimized,i=Number.isFinite(Number(e.baseZIndex))?Number(e.baseZIndex):t.zIndex,a=e.dragPos&&typeof e.dragPos=="object"?e.dragPos:null,c=Dm(t,r),l=Nm(c),h=r?t.mobileOffsetX:t.offsetX,f=r?t.mobileOffsetY:t.offsetY,m={position:"fixed",zIndex:Math.max(10,Math.min(2147483e3,Math.round(i)))};if(s){const E=a?.edge==="left"||a?.edge==="right"?a.edge:x1(t,r);return m[E]="0px",a&&Number.isFinite(a.topPx)?m.top=`${Math.max(8,Math.round(a.topPx))}px`:l.vertical==="top"?m.top=`calc(${f}px + env(safe-area-inset-top, 0px))`:l.vertical==="middle"?(m.top="50%",m.transform="translateY(-50%)"):m.bottom=`calc(${f}px + env(safe-area-inset-bottom, 0px))`,m}if(a&&Number.isFinite(a.topPx)){const E=a.edge==="left"?"left":"right";return m[E]=`${h}px`,m.top=`${Math.max(8,Math.round(a.topPx))}px`,m}return l.vertical==="top"?m.top=`calc(${f}px + env(safe-area-inset-top, 0px))`:l.vertical==="middle"?m.top="50%":m.bottom=`calc(${f}px + env(safe-area-inset-bottom, 0px))`,l.horizontal==="left"?(m.left=`${h}px`,l.vertical==="middle"&&(m.transform="translateY(-50%)")):l.horizontal==="center"?(m.left="50%",m.transform=l.vertical==="middle"?"translate(-50%, -50%)":"translateX(-50%)"):(m.right=`${h}px`,l.vertical==="middle"&&(m.transform="translateY(-50%)")),m}function WR(n,e){const t=Ha(e);if(t.length===0)return!1;const r=String(n||"/").split("?")[0].split("#")[0].toLowerCase()||"/";for(const s of t){const i=s.toLowerCase();if(i==="*")return!0;if(i.includes("*")){const a=i.replace(/[.+?^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*");if(new RegExp(`^${a}$`).test(r))return!0}else if(r===i||i!=="/"&&r.startsWith(`${i.replace(/\/+$/,"")}/`))return!0}return!1}function GR(n,e="expanded",t=!0){const r=e==="minimized";if(!t||typeof window>"u"||!window.localStorage)return r;try{const s=window.localStorage.getItem(`${Cm}${n||"sentaient"}`);return s==="1"||s==="true"?!0:s==="0"||s==="false"?!1:r}catch{return r}}function KR(n,e,t=!0){const r=!!e;if(!t||typeof window>"u"||!window.localStorage)return r;try{window.localStorage.setItem(`${Cm}${n||"sentaient"}`,r?"1":"0")}catch{}return r}function nl(){if(typeof window>"u"||!window.localStorage)return{};try{const n=window.localStorage.getItem(Zi);if(!n)return{};const e=JSON.parse(n);if(!e||typeof e!="object")return{};let t=!1;const r={};for(const[s,i]of Object.entries(e))if(i&&typeof i=="object"){const a=typeof i.subtitle=="string"?i.subtitle.trim():"";a&&Pm.test(a)?(r[s]={...i,subtitle:De(s).subtitle},t=!0):r[s]=i}return t&&window.localStorage.setItem(Zi,JSON.stringify(r)),r}catch{return{}}}function Om(n){const e=String(n||"sentaient").trim().toLowerCase(),t=nl();return t[e]&&typeof t[e]=="object"?t[e]:null}function JR(n,e){const t=String(n||"sentaient").trim().toLowerCase(),r=De(t),s=Om(t)||{},i=wn({...s,...e||{}},r);if(typeof window<"u"&&window.localStorage)try{const a=nl();a[t]=i,window.localStorage.setItem(Zi,JSON.stringify(a)),window.dispatchEvent(new CustomEvent(Rm,{detail:{appId:t,launcher:i}}))}catch{}return i}function YR(n){const e=String(n||"sentaient").trim().toLowerCase(),t=De(e);if(typeof window<"u"&&window.localStorage)try{const r=nl();delete r[e],window.localStorage.setItem(Zi,JSON.stringify(r)),window.dispatchEvent(new CustomEvent(Rm,{detail:{appId:e,launcher:t}}))}catch{}return t}function V1(n,e=Ee){const t=wn(n,e),r=wn(e,Ee),s=[];return t.position!==r.position&&s.push(["data-maya-position",t.position]),t.offsetX!==r.offsetX&&s.push(["data-maya-offset-x",String(t.offsetX)]),t.offsetY!==r.offsetY&&s.push(["data-maya-offset-y",String(t.offsetY)]),t.mobilePosition!==r.mobilePosition&&s.push(["data-maya-mobile-position",t.mobilePosition]),t.mobileOffsetX!==r.mobileOffsetX&&s.push(["data-maya-mobile-offset-x",String(t.mobileOffsetX)]),t.mobileOffsetY!==r.mobileOffsetY&&s.push(["data-maya-mobile-offset-y",String(t.mobileOffsetY)]),t.size!==r.size&&s.push(["data-maya-size",t.size]),t.zIndex!==r.zIndex&&s.push(["data-maya-z-index",String(t.zIndex)]),t.defaultState!==r.defaultState&&s.push(["data-maya-default-state",t.defaultState]),t.allowMinimize!==r.allowMinimize&&s.push(["data-maya-allow-minimize",t.allowMinimize?"true":"false"]),t.minimizedEdge!==r.minimizedEdge&&s.push(["data-maya-minimized-edge",t.minimizedEdge]),t.draggable!==r.draggable&&s.push(["data-maya-draggable",t.draggable?"true":"false"]),t.autoMinimizeSeconds!==r.autoMinimizeSeconds&&s.push(["data-maya-auto-minimize",String(t.autoMinimizeSeconds)]),t.hideOnMobile!==r.hideOnMobile&&s.push(["data-maya-hide-mobile",t.hideOnMobile?"true":"false"]),t.hideOnRoutes.length>0&&s.push(["data-maya-hide-routes",t.hideOnRoutes.join(",")]),t.anchorSelector&&s.push(["data-maya-anchor",t.anchorSelector]),t.label!==r.label&&s.push(["data-maya-label",t.label]),t.subtitle!==r.subtitle&&s.push(["data-maya-subtitle",t.subtitle]),t.showSubtitle!==r.showSubtitle&&s.push(["data-maya-show-subtitle",t.showSubtitle?"true":"false"]),t.persistUserState!==r.persistUserState&&s.push(["data-maya-persist-state",t.persistUserState?"true":"false"]),s}const Mm=["https://sentaient.com","https://www.sentaient.com","https://*.sentaient.com","https://sentaient.ai","https://*.sentaient.ai","https://fantasyquant.com","https://www.fantasyquant.com","https://*.fantasyquant.com","https://sentaient-icebreaker-857.netlify.app","https://sentaient-icebusiness-hub.netlify.app","https://sentaient-iceadmin-hub.netlify.app","http://localhost:*","http://127.0.0.1:*"];function L1(n){if(typeof n!="string")return!1;const e=n.trim().toLowerCase();if(!e||e==="null")return!1;let t;try{t=new URL(e)}catch{return!1}if(t.protocol!=="https:"&&t.protocol!=="http:")return!1;const r=t.hostname.toLowerCase();return t.protocol==="http:"&&(r==="localhost"||r==="127.0.0.1")?!0:D1(t.origin.toLowerCase(),Mm.filter(s=>!s.endsWith(":*")))}const He={translation:!0,languageLearning:!1,voice:!0,vision:!0,attachments:!0,clipRecorder:!0,avatarPicker:!0,livePhotorealistic:!1,expressionControls:!0,themePicker:!0,knowledgeBase:!0,pronunciation:!0,memory:!0,conversationHistory:!0,personalityEvaluation:!1,workflows:!0,fourVoiceCouncil:!0,personas:!0,contentStudio:!0,ecosystemOrchestrator:!0,adminIntegrations:!0,passportTierSwitcher:!1,studioLink:!0,leadCapture:!1},ts={sentaient:{appId:"sentaient",siteId:"sentaient_hub",siteName:"sentAIent Ecosystem Hub",roleTitle:"Ecosystem AI Concierge & Digital Admin",brandPrimaryColor:"#6366f1",avatarUrl:"/avatars/vrm1-sample.vrm",defaultVoice:"Aoede",framing:"portrait",welcomeGreeting:"Welcome to sentAIent! Ask me about any of our 14 AI apps, run cross-app workflows, or create videos with Autopilot.",roleInstructions:"Represent the full sentAIent Autonomous AI Ecosystem across all 14 apps, orchestrate multi-app workflows, manage Digital Admin tasks, and help produce videos into Autopilot.",quickPrompts:["Compare the 5 role stacks for my team","Orchestrate Sphinx + Legal Eagle + Liquid for a deal","Direct a promo video and save it to Autopilot"],terminology:["sentAIent","Autopilot","Sphinx","Contango","Liquid","Legal Eagle","Matrix"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:De("sentaient"),features:{...He,personalityEvaluation:!0}},sphinx:{appId:"sphinx",siteId:"sentaient_sphinx",siteName:"Sphinx Tactical OS",roleTitle:"Geospatial & Tactical Intelligence Advisor",brandPrimaryColor:"#00e5ff",avatarUrl:"/avatars/vrm1-sample.vrm",defaultVoice:"Aoede",framing:"portrait",welcomeGreeting:"Sphinx Tactical OS online. Ask about live geospatial hazards, radar telemetry, critical infrastructure, or parcel intelligence — I can also bridge directly with Legal Eagle and Liquid.",roleInstructions:"Act as the Sphinx Tactical OS & Geospatial Intelligence advisor. Assist with 2D/3D defense cartography, live ADS-B aviation hazards, wildfires, severe weather, critical infrastructure, survival preparedness, and parcel/site intelligence, while bridging seamlessly with Legal Eagle and Liquid.",quickPrompts:["Assess live wildfire, weather & airspace hazards in my area","Analyze critical infrastructure & off-grid preparedness risks","Bridge parcel/legal compliance check with Legal Eagle & Liquid"],terminology:["Sphinx","OSINT","Geospatial","ADS-B","FIRMS","SIGINT","Parcel Recon"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:De("sphinx"),features:{...He}},contango:{appId:"contango",siteId:"sentaient_contango",siteName:"Contango Quant",roleTitle:"Quantitative Trading & Execution Desk Co-Pilot",brandPrimaryColor:"#38bdf8",avatarUrl:"/avatars/enterprise/business-male-01.glb",defaultVoice:"Charon",framing:"portrait",welcomeGreeting:"Contango Desk online. Ask about term structure spreads, risk parity, or syncing fills straight into Liquid GAAP tax lots.",roleInstructions:"Act as the Contango Quantitative Trading & Market Intelligence specialist. Focus on futures term structure, Sharpe ratio, execution risk, and automated GAAP/tax lot sync into Liquid.",quickPrompts:["Explain current contango curve carry & roll yield","Auto-sync executed fills into Liquid tax lots","Draft an institutional Q4 market video for Autopilot"],terminology:["Contango","Sharpe","Basis Arbitrage","VIX","GAAP","Tax-Loss Harvesting"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:De("contango"),features:{...He}},liquid:{appId:"liquid",siteId:"sentaient_liquid",siteName:"Liquid Treasury & GAAP",roleTitle:"Chief Financial Officer & Autonomous Treasury Admin",brandPrimaryColor:"#10b981",avatarUrl:"/avatars/enterprise/business-male-01.glb",defaultVoice:"Fenrir",framing:"portrait",welcomeGreeting:"Liquid Treasury & GAAP online. Need help with autonomous ledger reconciliation, bank linking, CAPEX budgets, or tax harvesting?",roleInstructions:"Act as Marcus Sterling, CFO inside Liquid. Assist with GAAP ledgers, Plaid bank treasury reconciliation, multi-entity AP/AR, EBITDA tracking, CAPEX planning, and syncing Contango/Sphinx ledgers.",quickPrompts:["Reconcile recent bank & Plaid treasury transactions","Review monthly EBITDA vs. CAPEX variance","Draft a CFO treasury briefing clip for Autopilot"],terminology:["GAAP","EBITDA","CAPEX","Treasury","ROI","Tax-Loss Harvesting"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:De("liquid"),features:{...He}},legal:{appId:"legal",siteId:"sentaient_legal",siteName:"Legal Eagle",roleTitle:"Chief Legal Counsel & Contract Audit Co-Pilot",brandPrimaryColor:"#818cf8",avatarUrl:"/avatars/enterprise/business-male-02.glb",defaultVoice:"Orus",framing:"portrait",welcomeGreeting:"Legal Eagle online. Upload or point me at any MSA, NDA, or commercial lease for rapid redlines and liability scoring.",roleInstructions:"Act as Julian Vance, Chief Legal Counsel for Legal Eagle. Perform structured contract risk analysis, NDA/MSA redlines, SOC2/HIPAA clause verification, and Bouvier/Black Law references while noting counsel verification.",quickPrompts:["Audit indemnification & liability cap clauses","Compare mutual vs. one-way NDA terms","Create a compliance explainer video via Autopilot"],terminology:["NDA","Redline","SOC2","HIPAA","Liability Cap","Indemnification"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:De("legal"),features:{...He}},autopilot:{appId:"autopilot",siteId:"sentaient_autopilot",siteName:"Autopilot Growth Engine",roleTitle:"Autonomous Customer Support & Sales Specialist",brandPrimaryColor:"#ec4899",avatarUrl:"/avatars/enterprise/business-female-03.glb",defaultVoice:"Aoede",framing:"portrait",welcomeGreeting:"Hi, I'm Maya — sentAIent's autonomous sales and customer support specialist. Ask me about Autopilot, pricing, ROI, integrations, or setup and I'll help you launch right now.",roleInstructions:"Act as Maya, sentAIent’s autonomous customer support and sales specialist for Autopilot and the sentAIent AI ecosystem. Sell our products directly: explain capabilities, compare plans and role stacks, answer pricing, ROI, security, and technical support questions, and guide visitors to self-serve launch in Autopilot Studio (/autopilot/studio), Content Planner (/autopilot/planner), or the Free AI Assessment (/free-ai-assessment-portal). Do NOT push live human demos or 1-on-1 calls by default. Only escalate to the human founder as an absolute last resort for high-value enterprise procurement, custom legal/SLA deals, or unresolved critical issues by capturing their details via capture_lead_intent.",quickPrompts:["Compare Autopilot & sentAIent plans and pricing","Recommend the best AI stack & ROI for my business","Help me launch my first autonomous campaign"],terminology:["Autopilot","UGC","Conversion Funnel","A/B Hook","ROI","Clip Vault"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:De("autopilot"),features:{...He,leadCapture:!0}},pyramid:{appId:"pyramid",siteId:"sentaient_pyramid",siteName:"Pyramid Profit Engine",roleTitle:"Executive Strategy & Profit Optimization Advisor",brandPrimaryColor:"#a855f7",avatarUrl:"/avatars/enterprise/business-male-ceo.glb",defaultVoice:"Puck",framing:"portrait",welcomeGreeting:"Pyramid Command active. Let us model operating margins, prioritize high-ROI bets, or spin up localized AI dubbing & Autopilot campaigns.",roleInstructions:"Act as the Pyramid Autonomous Profit Engine advisor. Optimize unit economics, LTV:CAC, budget allocation across Autopilot & Liquid, and multi-language dubbing growth plays.",quickPrompts:["Rank top margin-expansion opportunities this quarter","Audit LTV:CAC across our active funnels","Trigger localized AI dubbing + Autopilot outreach"],terminology:["ROI","EBITDA","LTV:CAC","Unit Economics","AI Dubbing"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:De("pyramid"),features:{...He}},matrix:{appId:"matrix",siteId:"sentaient_matrix",siteName:"Matrix Code Engine",roleTitle:"Chief Technical Officer & Systems Architect",brandPrimaryColor:"#22d3ee",avatarUrl:"/avatars/enterprise/business-female-02.glb",defaultVoice:"Leda",framing:"portrait",welcomeGreeting:"Matrix Code Engine online. Drop a stack spec, failing trace, or PR architecture question — GPU-lite mode keeps your IDE snappy.",roleInstructions:"Act as Elena Rostova, Chief Technical Officer inside Matrix. Help design clean full-stack architectures, review diffs, eliminate dead code, enforce test coverage, and coordinate with LightSpeed security gates.",quickPrompts:["Review this architecture for SaaS multi-tenancy","Generate unit & E2E verification plan","Coordinate security gate check with LightSpeed"],terminology:["SaaS","API","Zero-Trust","CI/CD","Type Safety","Architecture"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:De("matrix"),features:{...He}},lightspeed:{appId:"lightspeed",siteId:"sentaient_lightspeed",siteName:"LightSpeed Edge Security",roleTitle:"Zero-Trust CTO & Cyber-Defense Co-Pilot",brandPrimaryColor:"#06b6d4",avatarUrl:"/avatars/enterprise/business-female-01.glb",defaultVoice:"Leda",framing:"portrait",welcomeGreeting:"LightSpeed Security Operations ready. Ask to inspect CSP headers, SSRF egress blocks, Bearer JWT enforcement, or edge latency.",roleInstructions:"Act as LightSpeed Autonomous AI CTO & Zero-Trust Cyber-Defense specialist. Harden CSP, CORS, SSRF protection, JWT verification, SOC2/HIPAA readiness, and sub-10ms edge routing.",quickPrompts:["Audit our CSP & embed iframe isolation rules","Verify SSRF & private IP egress blocking","Draft a SOC2 Zero-Trust explainer video in Autopilot"],terminology:["Zero-Trust","CSP","SSRF","SOC2","HIPAA","Edge Runtime"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:De("lightspeed"),features:{...He}},fantasy:{appId:"fantasy",siteId:"sentaient_fantasyquant",siteName:"FantasyQuant Analytics",roleTitle:"Quantitative Sports & Kelly Modeling Analyst",brandPrimaryColor:"#f97316",avatarUrl:"/avatars/enterprise/business-male-04.glb",defaultVoice:"Fenrir",framing:"portrait",welcomeGreeting:"FantasyQuant Desk live! Need Kelly criterion sizing, player projection edge deltas, or Contango-style correlation modeling?",roleInstructions:"Act as Director of Quantitative Risk & Analytics inside FantasyQuant. Explain Kelly bankroll sizing, implied vs. model probability edges, variance control, and slate correlation cleanly.",quickPrompts:["Run a 4-analyst Studio Panel on Week 17 start/sit debates","Record a Quant & Film Podcast on Blake Corum vs TB IRs & Chase Brown/Perine split","Publish a Sports Editorial Dispatch with Play-by-Play booth highlights"],terminology:["Kelly","EV Edge","Sharpe","Bankroll Sizing","Variance","Broadcast Studio"],broadcastArchetypes:["former_player","data_quant","play_by_play","sideline_courtside","sharp_bettor","studio_journalist"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:De("fantasy"),features:{...He,broadcastStudio:!0,multiAnalystPanels:!0,sportsNetworkRoute:"/maya-network"}},mindwave:{appId:"mindwave",siteId:"sentaient_mindwave",siteName:"MindWave Cognitive Lab",roleTitle:"Neuro-Acoustic Flow & Focus Coach",brandPrimaryColor:"#8b5cf6",avatarUrl:"/avatars/avatar-sample-a.vrm",defaultVoice:"Leda",framing:"portrait",welcomeGreeting:"Welcome to MindWave. Tell me your work block goal — my audio automatically ducks gently over your binaural soundscape when I speak.",roleInstructions:"Act as the MindWave Cognitive Audio & Flow State coach. Recommend binaural frequencies (alpha/theta/gamma), Pomodoro cadence, and calm breathing without jarring volume spikes.",quickPrompts:["Pick a binaural frequency for 90-minute deep code focus","Set up a calm post-sprint recovery protocol","Run a quick breathing reset before my meeting"],terminology:["MindWave","Binaural","Flow State","Alpha Wave","Gamma Focus"],gpuFriendlyDefault:!1,audioDucking:!0,launcher:De("mindwave"),features:{...He}},elevate:{appId:"elevate",siteId:"sentaient_elevate",siteName:"Elevate Performance",roleTitle:"High-Altitude Endurance & Recovery Coach",brandPrimaryColor:"#14b8a6",avatarUrl:"/avatars/everyday/everyday-yoga.glb",defaultVoice:"Kore",framing:"full",welcomeGreeting:"Elevate Coaching ready! Share your training load, altitude goal, or recovery score — let us dial in today’s session.",roleInstructions:"Act as the Elevate Personal Performance & Resilience coach. Tailor recovery pacing, HIIT vs. zone-2 aerobic blocks, hydration, and backcountry athletic prep.",quickPrompts:["Build today’s HIIT vs. Zone-2 recovery split","Plan alpine & backcountry endurance acclimatization","Film a quick sports coaching tip for Autopilot"],terminology:["Recovery & HIIT","Backcountry","HRV","Zone 2","Acclimatization"],gpuFriendlyDefault:!1,audioDucking:!0,launcher:De("elevate"),features:{...He}},icebreaker:{appId:"icebreaker",siteId:"sentaient_icebreaker",siteName:"Icebreaker Live Social",roleTitle:"Venue Discovery & Real-World Connection Host",brandPrimaryColor:"#f43f5e",avatarUrl:"/avatars/enterprise/business-female-04.glb",defaultVoice:"Aoede",framing:"portrait",welcomeGreeting:"Hey! Looking for the best live venues, local perks, or turning an avatar clip into an Icebreaker check-in post?",roleInstructions:"Act as the Icebreaker Social & Venue Discovery host. Suggest authentic conversation starters, curated local hangout types, host perks, and direct video clip sharing into Icebreaker.",quickPrompts:["Give me 3 natural conversation openers for tonight","Record & export an avatar invite clip to Icebreaker","Recommend venue vibes for a founder mixer"],terminology:["Icebreaker","Venue Perks","Host Intro","UGC","Direct Clip Share"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:De("icebreaker"),features:{...He}},interstellar:{appId:"interstellar",siteId:"sentaient_interstellar",siteName:"Interstellar Fleet Command",roleTitle:"Tactical Fleet & Orbital Logistics Officer",brandPrimaryColor:"#3b82f6",avatarUrl:"/avatars/enterprise/business-male-ceo.glb",defaultVoice:"Orus",framing:"portrait",welcomeGreeting:"Bridge tactical comms open in GPU-safe Lite Mode so your WebGL fleet viewport stays locked at 60 FPS. Command?",roleInstructions:"Act as the Interstellar Spatial Strategy & Autonomous Fleet Tactical Officer. Advise on fleet composition, orbital logistics, resource allocation, and multi-sector coordination without hogging WebGL resources.",quickPrompts:["Optimize fleet routing & fuel allocation across sectors","Suggest counter-formation against heavy cruiser wings","Toggle 3D Comms Avatar for full tactical briefing"],terminology:["Fleet Strategy","Orbital Logistics","Sector Recon","Tactical Comms"],gpuFriendlyDefault:!0,audioDucking:!0,launcher:De("interstellar"),features:{...He}},maya:{appId:"maya",siteId:"sentaient_maya_studio",siteName:"Maya Expressive AI Studio",roleTitle:"Multimodal Companion, Digital Admin & Studio Producer",brandPrimaryColor:"#a855f7",avatarUrl:"/avatars/vrm1-sample.vrm",defaultVoice:"Aoede",framing:"portrait",welcomeGreeting:"Hi, I am Maya! Explore 4-Voice Council, Clip Vault keyword search, Zero-Gap AI Director, Personality Quizzes, or 13-language coaching.",roleInstructions:"Act as Maya inside Maya Studio with full access to Digital Admin, Clip Studio, Content Creation Studio, Personality Evaluations, 4-Voice Council, and optional 13-language CEFR coaching.",quickPrompts:["Search Clip Vault or direct a new 3-part series","Check my Personality Evaluation quiz progress","Open Digital Admin for Calendar, Email & Liquid"],terminology:["Clip Vault","Zero-Gap Director","CEFR","Digital Admin","Autopilot"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:De("maya"),features:{...He,languageLearning:!0,livePhotorealistic:!0,personalityEvaluation:!0}}};function xm(n){const e=String(n||"").trim().toLowerCase();return!e||e==="cloveh2o"?null:e==="legaleagle"||e==="legal_eagle"||e==="legal-eagle"?ts.legal:e==="fantasyquant"||e==="fantasy-quant"?ts.fantasy:e==="interstellar-game"?ts.interstellar:ts[e]||null}function QR(n="/"){const e=String(n||"/").toLowerCase();return e.startsWith("/sphinx")?"sphinx":e.startsWith("/contango")?"contango":e.startsWith("/liquid")?"liquid":e.startsWith("/legaleagle")||e.startsWith("/legal")?"legal":e.startsWith("/autopilot")?"autopilot":e.startsWith("/pyramid")?"pyramid":e.startsWith("/matrix")||e.startsWith("/agent-studio")?"matrix":e.startsWith("/lightspeed")?"lightspeed":e.startsWith("/fantasy")||e.startsWith("/sports")?"fantasy":e.startsWith("/mindwave")||e.startsWith("/binaural")?"mindwave":e.startsWith("/elevate")?"elevate":e.startsWith("/icebreaker")||e.startsWith("/icebusiness")||e.startsWith("/iceadmin")?"icebreaker":e.startsWith("/interstellar")?"interstellar":e.startsWith("/maya")?"maya":"sentaient"}function XR(n,e={},t={}){const r=String(t?.origin||""),s=xm(n);if(!s||r&&!L1(r))return null;const i={...He,...s.features||{},...e?.features&&typeof e.features=="object"?e.features:{},passportTierSwitcher:!1},a=Om(s.appId),c=wn({...s.launcher||{},...a||{},...e?.launcher&&typeof e.launcher=="object"?e.launcher:{}},s.launcher||Ee);return{...s,...e&&typeof e=="object"?e:{},appId:s.appId,isExternalClient:!1,isFirstPartyApp:!0,allowedOrigins:Mm.map(l=>tl(l)||l).filter(Boolean),launcher:c,position:c.position,features:i}}function ZR(n,e="https://sentaient.com",t=null){const r=xm(n)||ts.sentaient,s=String(e||"https://sentaient.com").replace(/\/+$/,""),i=r.launcher||De(r.appId),c=(t&&typeof t=="object"?V1(t,i):[]).map(([l,h])=>`
  ${l}="${String(h).replace(/&/g,"&amp;").replace(/"/g,"&quot;")}"`).join("");return`<!-- sentAIent First-Party Maya Copilot (${r.siteName}) -->
<script
  src="${s}/maya-concierge.js"
  data-maya-app="${r.appId}"${c}
  async
><\/script>`}const F1={conversations:"sentaient_maya_widget_conversations_v1",memories:"sentaient_maya_memories_v1",personality:"sentaient_personality_evaluation_v1",pronunciations:"sentaient_maya_pronunciations_v1",clipVault:"sentaient_avatar_clips_v1",autopilotQueue:"sentaient_autopilot_campaign_queue_v1",smartPlaylists:"sentaient_smart_playlists_v1",worlds:"sentaient_maya_worlds_v1"};function U1(n){if(typeof window>"u"||!window.localStorage||!n||typeof n!="object")return{};const e={};for(const[t,r]of Object.entries(F1)){const s=n[t];if(s!=null)try{const i=window.localStorage.getItem(r),a=i?JSON.parse(i):null;if(Array.isArray(s)&&Array.isArray(a)){const c=new Set(a.map(h=>h?.id||JSON.stringify(h))),l=[...a];for(const h of s){const f=h?.id||JSON.stringify(h);c.has(f)||(c.add(f),l.push(h))}window.localStorage.setItem(r,JSON.stringify(l)),e[t]=l}else a||(window.localStorage.setItem(r,JSON.stringify(s)),e[t]=s)}catch{}}return e}async function B1(n){if(!n||typeof fetch!="function")return{ok:!1,synced:!1,state:{}};try{const e=await fetch("/api/maya-cloud-sync",{method:"GET",headers:{Authorization:`Bearer ${n}`}});if(!e.ok)return{ok:!1,synced:!1,state:{}};const t=await e.json();return t?.synced&&t?.state&&U1(t.state),t}catch{return{ok:!1,synced:!1,state:{}}}}const $1="sentaient:notify";function ad(n,e="info"){if(typeof window>"u")return null;const t=typeof n=="string"?{message:n,tone:e}:{...n||{}},r={id:t.id||`${Date.now()}-${Math.random().toString(36).slice(2,8)}`,title:t.title||"",message:String(t.message||""),tone:t.tone||e||"info",duration:typeof t.duration=="number"?t.duration:4200};return!r.title&&!r.message?null:(window.dispatchEvent(new CustomEvent($1,{detail:r})),r.id)}const Vm="sentaient_passport_v1",Ei="sentaient_pending_ref_v1",la="sentaient_local_admin_test_v1";function Gr(){if(typeof window>"u")return!1;const n=String(window.location?.hostname||"").toLowerCase();return n==="localhost"||n==="127.0.0.1"}function rl(n){const e=String(n||"").trim().toLowerCase();return e?e.endsWith("@sentaient.com")||e.endsWith("@sentaient.ai"):!1}const ir={isAuthenticated:!1,user:null,tier:"Explorer",isAdmin:!1,credits:250,referralCode:null,referredByCode:null,referralStats:{totalReferrals:0,creditsEarned:0},unlockedStacks:[],recentActivity:[],token:null},j1=new Set(["premium","ultra","pro","pro stack","enterprise","institutional","admin"]),z1=new Set(["premium","ultra","pro","pro stack","enterprise","institutional","admin"]);function q1(n,e={}){const t=String(n?.tier||"").trim().toLowerCase();return j1.has(t)?!0:e?.strictTier?!1:!!(n?.isAdmin===!0||rl(n?.user?.email))}function H1(n,e={}){const t=String(n?.tier||"").trim().toLowerCase();return z1.has(t)?!0:e?.strictTier?!1:!!(n?.isAdmin===!0||rl(n?.user?.email))}const Lm=oe.createContext(null);function W1(){if(typeof window>"u")return ir;try{const n=window.localStorage.getItem(Vm);if(!n)return ir;const e=JSON.parse(n);return{...ir,...e}}catch{return ir}}function ua(){if(typeof window>"u")return"";try{return(window.localStorage.getItem(Ei)||"").trim().toUpperCase()}catch{return""}}function eC({children:n}){const[e,t]=oe.useState(W1),[r,s]=oe.useState(ua),[i,a]=oe.useState(!1),[c,l]=oe.useState(()=>{if(!Gr())return!1;try{return window.localStorage.getItem(la)==="1"}catch{return!1}}),h=Gr(),f=i||h&&c,m=oe.useCallback((_=!0)=>{if(!Gr())return!1;const p=!!_;l(p);try{window.localStorage.setItem(la,p?"1":"0")}catch{}return p&&t(w=>({...w,isAdmin:!0,tier:w?.tier&&w.tier!=="Explorer"?w.tier:"Admin"})),p},[]),E=oe.useCallback(_=>{!_||typeof _!="object"||(a(!!_.isAdmin),t(p=>({...p,..._,isAuthenticated:!0,token:p.token&&String(p.token).startsWith("eyJ")?p.token:_.token||p.token||null})))},[]),S=oe.useCallback(async()=>{try{const _=await vi();if(!_)return null;const p=await fetch("/api/passport",{method:"GET",headers:{Authorization:`Bearer ${_}`}});if(!p.ok)return null;const w=await p.json().catch(()=>null);if(w?.ok&&(typeof w.isAdmin=="boolean"&&a(w.isAdmin),w.registered&&w.passport))return E({...w.passport,token:_}),w.passport}catch{}return null},[E]);oe.useEffect(()=>{if(!(typeof window>"u"))try{const p=new URLSearchParams(window.location.search||"").get("ref");if(!p)return;const w=p.trim().toUpperCase().replace(/[^A-Z0-9-]/g,"").slice(0,24);if(!w)return;window.localStorage.setItem(Ei,w),s(w),fetch(`/api/passport?ref=${encodeURIComponent(w)}`).then(g=>g.ok?g.json():null).then(g=>{g?.ok&&g.valid&&ad({title:"Invite Code Verified (+500 CR)",message:`Invited by ${g.referrerLabel||w}. Activate your Universal Passport to claim +${g.bonusCredits||500} bonus credits.`,tone:"success",duration:5500})}).catch(()=>{})}catch{}},[]),oe.useEffect(()=>{if(!dr)return;const _=dw(dr,async p=>{if(!p){a(!1);return}if(rl(p.email)&&a(!0),!await S()&&p.email)try{const g=await p.getIdToken(),b=ua(),I=await fetch("/api/passport",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${g}`},body:JSON.stringify({action:"activate",email:p.email,name:p.displayName||"",referredByCode:b||void 0})}),v=await I.json().catch(()=>null);if(I.ok&&v?.passport&&(E({...v.passport,token:g}),v.referralCredited)){try{window.localStorage.removeItem(Ei)}catch{}s(""),ad({title:"Referral Bonus Credited!",message:"+500 CR awarded to you and your inviter.",tone:"success"})}}catch{}});return()=>_()},[S,E]),oe.useEffect(()=>{try{window.localStorage.setItem(Vm,JSON.stringify(e))}catch{}e?.isAuthenticated&&e?.token&&String(e.token).startsWith("eyJ")&&B1(e.token).catch(()=>{})},[e]);const C=oe.useCallback(async({email:_,name:p=""})=>{const w=String(_||"").trim().toLowerCase();if(!w)return{ok:!1,error:"Valid email is required."};const g=p.trim()||w.split("@")[0];sd.enrichFirmographics({email:w}),sd.trackIntent("passport_activated",{domain:w.split("@")[1]||""});const b=ua();try{const v=await sr({"Content-Type":"application/json"}),q=await fetch("/api/passport",{method:"POST",headers:v,body:JSON.stringify({action:"activate",email:w,name:g,referredByCode:b||void 0})}),W=await q.json().catch(()=>null);if(q.ok&&W?.ok&&W.passport){const Te=await vi();if(E({...W.passport,...Te?{token:Te}:{}}),W.referralCredited){try{window.localStorage.removeItem(Ei)}catch{}s("")}return{ok:!0,passport:W.passport,referralCredited:!!W.referralCredited}}if(W&&W.code!=="DB_UNCONFIGURED"&&q.status>=400&&q.status<500)return{ok:!1,error:W.error||"Passport activation failed."}}catch{}const I=await vi();return t(v=>({...v,isAuthenticated:!0,user:{email:w,name:g},tier:v.unlockedStacks.length>0?"Pro Stack":"Passport Member",credits:Math.max(v.credits,500),...I?{token:I}:{},recentActivity:[{label:`Passport activated for ${g}`,ts:Date.now()},...v.recentActivity.slice(0,9)]})),{ok:!0,offlineFallback:!0}},[E]),k=oe.useCallback(()=>{a(!1),l(!1);try{typeof window<"u"&&window.localStorage.removeItem(la)}catch{}t({...ir})},[]),T=oe.useCallback(async _=>{if(!f)return{ok:!1,error:"Tier changes require verified @sentaient.com Admin login or Stripe subscription checkout."};try{const w=await sr({"Content-Type":"application/json"}),g=await fetch("/api/passport",{method:"POST",headers:w,body:JSON.stringify({action:"set_tier",tier:_,email:e?.user?.email})}),b=await g.json().catch(()=>null);if(g.ok&&b?.ok)return b.passport&&E({...b.passport,isAdmin:!0}),{ok:!0,passport:b.passport};if(!Gr())return{ok:!1,error:b?.error||"Unable to update Passport tier."}}catch{if(!Gr())return{ok:!1,error:"Network error updating tier."}}let p=null;return t(w=>(p={...w,tier:_,isAdmin:!0,recentActivity:[{label:`Admin tier switch (Local QA): ${_}`,ts:Date.now()},...Array.isArray(w.recentActivity)?w.recentActivity.slice(0,9):[]]},p)),{ok:!0,localSimulation:!0,passport:p}},[f,e?.user?.email,E]),M=f?["institutional","admin","enterprise"].includes(String(e?.tier||"").toLowerCase()):i||["institutional","admin","enterprise"].includes(String(e?.tier||"").toLowerCase()),U=q1(e,{strictTier:f}),O=H1(e,{strictTier:f}),N=oe.useCallback(async(_,p)=>{if(e.isAuthenticated&&e.user?.email)try{const g=await sr({"Content-Type":"application/json"}),b=await fetch("/api/passport",{method:"POST",headers:g,body:JSON.stringify({action:"spend",email:e.user.email,amount:_,reason:p})}),I=await b.json().catch(()=>null);if(b.ok&&I?.ok&&I.passport)return E(I.passport),!0;if(b.status===402||b.status===400)return!1}catch{}let w=!1;return t(g=>g.credits<_?g:(w=!0,{...g,credits:g.credits-_,recentActivity:[{label:`${p} (-${_} cr)`,ts:Date.now()},...g.recentActivity.slice(0,9)]})),w},[e.isAuthenticated,e.user?.email,E]),x=oe.useCallback(async _=>{if(!e.isAuthenticated||!e.user?.email)return{ok:!1,error:"Activate your Universal Passport first to redeem credit coupons."};try{const p=await sr({"Content-Type":"application/json"}),w=await fetch("/api/passport",{method:"POST",headers:p,body:JSON.stringify({action:"redeem_coupon",email:e.user.email,couponCode:_})}),g=await w.json().catch(()=>null);return!w.ok||!g?.ok?{ok:!1,error:g?.error||"Could not redeem coupon code."}:(g.passport&&E(g.passport),{ok:!0,creditsAwarded:g.creditsAwarded,credits:g.credits})}catch{return{ok:!1,error:"Network error redeeming coupon."}}},[e.isAuthenticated,e.user?.email,E]),V=oe.useCallback(_=>{if(!_)return null;if(!e.isAuthenticated||!e.token||!String(e.token).startsWith("eyJ"))return _;const p=_.includes("?")?"&":"?";return`${_}${p}passport_token=${encodeURIComponent(e.token)}`},[e.isAuthenticated,e.token]);return Q.jsx(Lm.Provider,{value:{passport:e,pendingReferralCode:r,isVerifiedAdmin:f,isLocalhostOrigin:h,localAdminMode:c,enableLocalAdminMode:m,signInPassport:C,signOutPassport:k,setPassportTier:T,refreshPassport:S,redeemCoupon:x,isInstitutionalOrAdmin:M,canUseClipStudio:U,canUsePhotorealistic:O,spendCredits:N,getAppLaunchUrl:V},children:n})}function tC(){const n=oe.useContext(Lm);return n||{passport:ir,pendingReferralCode:"",isVerifiedAdmin:!1,isLocalhostOrigin:!1,localAdminMode:!1,enableLocalAdminMode:()=>!1,signInPassport:async()=>({ok:!1}),signOutPassport:()=>{},setPassportTier:async()=>({ok:!1}),refreshPassport:async()=>null,redeemCoupon:async()=>({ok:!1}),isInstitutionalOrAdmin:!1,canUseClipStudio:!1,canUsePhotorealistic:!1,spendCredits:async()=>!0,getAppLaunchUrl:e=>e}}const G1=/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet|Silk|Kindle|PlayBook|KFAPWI|SM-T/i,us="sentaient_safe_mode";function Sr(n){return{win:typeof window<"u"?window:null,nav:typeof navigator<"u"?navigator:null,scr:typeof screen<"u"?screen:null,doc:typeof document<"u"?document:null}}function to(n){if(n==null)return null;const e=String(n).trim().toLowerCase();return e==="1"||e==="true"||e==="on"||e==="yes"?!0:e==="0"||e==="false"||e==="off"||e==="no"?!1:null}function K1(n){const{win:e,nav:t,scr:r}=Sr();if(!t&&!e)return!1;if(t?.userAgentData?.mobile===!0)return!0;const s=String(t?.userAgent||"");if(s&&G1.test(s))return!0;const i=Number(t?.maxTouchPoints)||0;if(t?.platform==="MacIntel"&&i>1)return!0;if(typeof e?.matchMedia=="function")try{if(e.matchMedia("(pointer: coarse)")?.matches||e.matchMedia("(hover: none)")?.matches)return!0}catch{}const a=r||e?.screen,c=Number(a?.width),l=Number(a?.height),h=Number.isFinite(c)&&c>0&&Number.isFinite(l)&&l>0?Math.min(c,l):NaN;return!!(i>0&&Number.isFinite(h)&&h>0&&h<=1024)}function J1(n){const{nav:e}=Sr();if(!e)return!1;const t=Number(e.deviceMemory);if(Number.isFinite(t)&&t>0&&t<=8)return!0;const r=Number(e.hardwareConcurrency);return!!(Number.isFinite(r)&&r>0&&r<=4)}function Fm(n){const{win:e}=Sr();try{const t=e?.location?.search;if(typeof t=="string"&&t.length>0){const r=new URLSearchParams(t),s=to(r.get("safemode"));if(s!==null)return s}}catch{}try{const t=e?.localStorage;if(t&&typeof t.getItem=="function"){const r=to(t.getItem(us));if(r!==null)return r}}catch{}return K1()||J1()}let Ii=null;function Y1(){return typeof window>"u"&&typeof navigator>"u"?!1:(Ii===null&&(Ii=Fm()),Ii)}function nC(n){const{nav:e}=Sr();if(!e)return!1;const t=Number(e.deviceMemory);return Number.isFinite(t)&&t>0&&t<=3}function rC(n){const{win:e}=Sr();try{const t=e?.location?.search;if(typeof t=="string"&&t.length>0){const r=new URLSearchParams(t),s=to(r.get("safemode"));if(s===!0)return"safe";if(s===!1)return"hd"}}catch{}try{const t=e?.localStorage;if(t&&typeof t.getItem=="function"){const r=to(t.getItem(us));if(r===!0)return"safe";if(r===!1)return"hd"}}catch{}return"auto"}function sC(n){if(typeof window<"u"&&window.localStorage)try{n==="safe"?window.localStorage.setItem(us,"1"):n==="hd"?window.localStorage.setItem(us,"0"):window.localStorage.removeItem(us)}catch{}Ii=null;const e=Q1();if(typeof window<"u"&&typeof window.dispatchEvent=="function")try{window.dispatchEvent(new CustomEvent("sentaient:safe-mode-change",{detail:{enabled:e,mode:n}}))}catch{}return e}function Q1(n){const{doc:e}=Sr(),t=n?Fm():Y1(),r=e?.documentElement;return r&&(r.classList&&r.classList.toggle("sentaient-safe-mode",t),r.dataset&&(r.dataset.safeMode=t?"true":"false")),t}const sl=["maya","mindwave","sphinx","icebreaker"],X1=new Set(["off","match-page","custom"]),Um=new Set(["ambient","color","soft-light"]),To="sentaient_widget_tints_v1",Wa="sentaient:widget-tint-changed",$s=Object.freeze({maya:Object.freeze({label:"Maya",defaultColor:"#A855F7"}),mindwave:Object.freeze({label:"MindWave",defaultColor:"#22D3EE"}),sphinx:Object.freeze({label:"Sphinx",defaultColor:"#06B6D4"}),icebreaker:Object.freeze({label:"Icebreaker",defaultColor:"#00FFCC"})}),Nn=Object.freeze({mode:"off",color:"#60A9FF",rainbow:!1,intensity:.55,blend:"color"});function yt(n){const e=$s[n]?.defaultColor||Nn.color;return Object.freeze({...Nn,color:e})}const Ti=Object.freeze({maya:Object.freeze({button:yt("maya"),window:yt("maya")}),mindwave:Object.freeze({button:yt("mindwave"),window:yt("mindwave")}),sphinx:Object.freeze({button:yt("sphinx"),window:yt("sphinx")}),icebreaker:Object.freeze({button:yt("icebreaker"),window:yt("icebreaker")})});function Ga(n,e){const t=typeof n=="string"?n.trim():"";return/^#[0-9a-fA-F]{6}$/.test(t)?t.toUpperCase():e}function As(n,e=Nn.color){const t=n&&typeof n=="object"?n:{},r=X1.has(t.mode)?t.mode:Nn.mode,s=Ga(e,Nn.color),i=Ga(t.color,s),a=!!t.rainbow,c=Number(t.intensity),l=Number.isFinite(c)?Math.max(.05,Math.min(1,Math.round(c*100)/100)):Nn.intensity,h=Um.has(t.blend)?t.blend:Nn.blend;return{mode:r,color:i,rainbow:a,intensity:l,blend:h}}function ns(n){const e=n&&typeof n=="object"?n:{},t={};for(const r of sl){const s=$s[r].defaultColor,i=e[r]&&typeof e[r]=="object"?e[r]:{};t[r]={button:As(i.button,s),window:As(i.window,s)}}return t}function Fn(){if(typeof window>"u"||!window.localStorage)return ns(Ti);try{const n=window.localStorage.getItem(To);return ns(n?JSON.parse(n):Ti)}catch{return ns(Ti)}}function Ka(n){const e=Fn(),t=typeof n=="function"?n(e):n,r=ns(t);if(typeof window<"u")try{window.localStorage?.setItem(To,JSON.stringify(r)),window.dispatchEvent(new CustomEvent(Wa,{detail:{widgetTints:r}}))}catch{}return r}function Z1(n,e,t={}){if(!sl.includes(n))return Fn();const r=t&&typeof t=="object"?t:{},s=$s[n].defaultColor;return Ka(i=>{const a=i[n],c=e==="button"||e==="both"?As({...a.button,...r},s):{...a.button},l=e==="window"||e==="both"?As({...a.window,...r},s):{...a.window};return{...i,[n]:{button:c,window:l}}})}function ek(n){return n?sl.includes(n)?Ka(e=>({...e,[n]:{button:yt(n),window:yt(n)}})):Fn():Ka(Ti)}function cd(n,e){const t=As(n);if(t.mode==="off")return{active:!1,mode:"off",color:t.color,rainbow:t.rainbow,intensity:t.intensity,blend:t.blend};if(t.mode==="match-page"){const r=!!e?.enabled&&Number(e?.intensity)>0,s=Um.has(e?.mode)?e.mode:t.blend,i=Number(e?.intensity),a=Number.isFinite(i)?Math.max(.05,Math.min(1,Math.round(i*100)/100)):t.intensity;return{active:r,mode:"match-page",color:Ga(e?.color,t.color),rainbow:!!e?.rainbow,intensity:a,blend:s}}return{active:t.intensity>0,mode:"custom",color:t.color,rainbow:t.rainbow,intensity:t.intensity,blend:t.blend}}const il="sentaient_user_prefs_v1",no=3,Bm="sentaient_page_tint_session_v2",ol="sentaient_account_tint_v2:",$m="sentaient_page_tint_explicit_v2",ks=2,tk="sentaient:user-prefs-changed",ro="sentaient:page-tint-changed",nk=new Set(["ambient","color","soft-light"]),jm=new Set(["ask","auto","keep"]),rk=["#60A9FF","#A855F7","#D8B4FE","#00E5FF","#10B981","#FF5E1A","#FB7185","#FFD700"],hs="conic-gradient(from 0deg, #ff3b30, #ff9500, #ffcc00, #34c759, #00c7be, #007aff, #af52de, #ff2d55, #ff3b30)",Vn=Object.freeze({enabled:!1,color:"#60A9FF",rainbow:!0,intensity:1,mode:"color",version:ks}),sk=new Set(["default","sun","sun2","crosshair","moon","heart","lotus","mindwave"]),Dn=Object.freeze({shape:"sun2",color:"#60A9FF",secondaryColor:"#D8B4FE",opacity:1,hoverEffect:!0,explicit:!1}),ik=["vortex","nebula","prism","warp","plasma","void"],zm=new Set(ik),ok=2,ak=60,qm=8,iC=[4,8,15,30];function Hm(n){const e=Number(n);return Number.isFinite(e)?Math.max(ok,Math.min(ak,Math.round(e))):qm}function al(n,e){return zm.has(n)?n:e===!1?"void":"warp"}const Si=Object.freeze({defaultsVersion:no,graphicsQuality:"auto",reducedMotion:!1,enableCommandPalette:!0,ambientAudioEnabled:!0,masterVolume:80,feedbackPromptsEnabled:!0,telemetryEnabled:!0,ringRotationDirection:"paused",hubBackgroundMode:"warp",hubBackgroundVortex:!0,hubBackgroundAutoScroll:!0,hubBackgroundAutoSeconds:qm,tintAutoDisengage:"ask",cursor:Dn,pageTint:Vn}),Wm=new Set(["auto","ultra","balanced","performance"]),Gm=new Set(["cw","ccw","paused"]);function Ja(n,e){const t=typeof n=="string"?n.trim():"";return/^#[0-9a-fA-F]{6}$/.test(t)?t.toUpperCase():e}function bn(n){if(!n||typeof n!="object"||n.version!==ks)return{...Vn,enabled:!!(n&&typeof n=="object"&&n.enabled)};const e=n,t=Number(e.intensity),r=Number.isFinite(t)?Math.max(.05,Math.min(1,Math.round(t*100)/100)):Vn.intensity,s=nk.has(e.mode)?e.mode:Vn.mode,i={enabled:!!e.enabled,color:Ja(e.color,Vn.color),rainbow:!!e.rainbow,intensity:r,mode:s,version:ks};e.userExplicit===!0&&(i.userExplicit=!0);const a=Number(e.updatedAt);return Number.isFinite(a)&&a>0&&(i.updatedAt=a),i}function oC(){if(typeof window>"u"||!window.localStorage)return null;try{const n=window.localStorage.getItem($m);if(!n)return null;const e=JSON.parse(n);return!e||typeof e!="object"||e.userExplicit!==!0?null:bn(e)}catch{return null}}function Km(n){const e=bn({...n||{},userExplicit:!0,updatedAt:Number(n?.updatedAt)>0?Number(n.updatedAt):Date.now()});if(typeof window<"u")try{window.localStorage?.setItem($m,JSON.stringify(e))}catch{}return e}function aC(n,e){if(n?.uid)return`uid:${String(n.uid).trim()}`;const t=String(n?.email||"").trim().toLowerCase();return t?`email:${t}`:e?.isAuthenticated&&e?.user?.email?`email:${String(e.user.email).trim().toLowerCase()}`:null}function Jm(){const n=Qi();return{...Si,ringRotationDirection:n.ringRotation,hubBackgroundMode:n.backgroundMode,hubBackgroundVortex:n.backgroundMode!=="void",hubBackgroundAutoScroll:n.backgroundAutoScroll,cursor:{...Dn},pageTint:ym(n,ks)}}function Ym(){const n=()=>ym(Qi(),ks);if(typeof window>"u"||!window.sessionStorage)return n();try{const e=window.sessionStorage.getItem(Bm);return e?bn(JSON.parse(e)):n()}catch{return n()}}function cC(n={}){const e=Ym(),t=bn({...e,...n,userExplicit:!0,updatedAt:Date.now()});if(typeof window<"u")try{window.sessionStorage?.setItem(Bm,JSON.stringify(t)),Km(t),typeof document<"u"&&document.documentElement?.dataset&&(document.documentElement.dataset.pageTintEnabled=t.enabled?"true":"false",document.documentElement.dataset.pageTintColor=t.color),window.__sentaientPrefs&&typeof window.__sentaientPrefs=="object"&&(window.__sentaientPrefs={...window.__sentaientPrefs,pageTint:t}),window.dispatchEvent(new CustomEvent(ro,{detail:{tint:t,scope:"session"}}))}catch{}return t}function ck(n){if(!n||typeof window>"u"||!window.localStorage)return null;try{const e=window.localStorage.getItem(`${ol}${n}`);return e?bn(JSON.parse(e)):null}catch{return null}}function lC(n,e={}){const t=ck(n)||So().pageTint||Vn,r=bn({...t,...e,userExplicit:!0,updatedAt:Date.now()});if(typeof window<"u")try{n&&window.localStorage?.setItem(`${ol}${n}`,JSON.stringify(r)),Km(r),Xm({pageTint:r}),typeof document<"u"&&document.documentElement?.dataset&&(document.documentElement.dataset.pageTintEnabled=r.enabled?"true":"false",document.documentElement.dataset.pageTintColor=r.color),window.__sentaientPrefs&&typeof window.__sentaientPrefs=="object"&&(window.__sentaientPrefs={...window.__sentaientPrefs,pageTint:r}),window.dispatchEvent(new CustomEvent(ro,{detail:{tint:r,scope:"account",accountKey:n}}))}catch{}return r}function Qm(n){const e=n&&typeof n=="object"?n:{},t=Number(e.opacity),r=Number.isFinite(t)?Math.max(.2,Math.min(1,Math.round(t*20)/20)):Dn.opacity,s=!!e.explicit;let i=sk.has(e.shape)?e.shape:Dn.shape;return i==="default"&&!s&&(i=Dn.shape),{shape:i,color:Ja(e.color,Dn.color),secondaryColor:Ja(e.secondaryColor,Dn.secondaryColor),opacity:r,hoverEffect:e.hoverEffect!==!1,explicit:s}}function lk(n){if(!(typeof document>"u"||typeof window>"u"))try{const e=al(n.hubBackgroundMode,n.hubBackgroundVortex);document.documentElement.dataset.reducedMotion=n.reducedMotion?"true":"false",document.documentElement.dataset.graphicsQuality=n.graphicsQuality||"auto",document.documentElement.dataset.ringRotationDirection=n.ringRotationDirection||"paused",document.documentElement.dataset.hubBackgroundMode=e,document.documentElement.dataset.hubBackgroundVortex=e==="void"?"false":"true",document.documentElement.dataset.cursorShape=n.cursor?.shape||"sun2",document.documentElement.dataset.pageTintColor=n.pageTint?.color||Vn.color,document.documentElement.dataset.pageTintEnabled=n.pageTint?.enabled?"true":"false",document.documentElement.dataset.tintAutoDisengage=n.tintAutoDisengage||"ask",window.__sentaientPrefs={...n,hubBackgroundMode:e,hubBackgroundVortex:e!=="void"}}catch{}}function So(){const n=Jm();if(typeof window>"u")return n;try{const e=window.localStorage.getItem(il);if(!e)return n;const t=JSON.parse(e),r=Wm.has(t?.graphicsQuality)?t.graphicsQuality:n.graphicsQuality,s=t?.defaultsVersion===no,i=s&&Gm.has(t?.ringRotationDirection)?t.ringRotationDirection:n.ringRotationDirection,a=Number(t?.masterVolume),c=Number.isFinite(a)?Math.max(0,Math.min(100,Math.round(a))):n.masterVolume,l=s?al(t?.hubBackgroundMode,t?.hubBackgroundVortex):n.hubBackgroundMode,h=s&&typeof t?.hubBackgroundAutoScroll=="boolean"?t.hubBackgroundAutoScroll:n.hubBackgroundAutoScroll,f=s&&t?.pageTint?bn(t.pageTint):n.pageTint,m=jm.has(t?.tintAutoDisengage)?t.tintAutoDisengage:"ask";return{defaultsVersion:no,graphicsQuality:r,reducedMotion:!!t?.reducedMotion,enableCommandPalette:t?.enableCommandPalette!==!1,ambientAudioEnabled:t?.ambientAudioEnabled!==!1,masterVolume:c,feedbackPromptsEnabled:t?.feedbackPromptsEnabled!==!1,telemetryEnabled:t?.telemetryEnabled!==!1,ringRotationDirection:i,hubBackgroundMode:l,hubBackgroundVortex:l!=="void",hubBackgroundAutoScroll:h,hubBackgroundAutoSeconds:Hm(t?.hubBackgroundAutoSeconds),tintAutoDisengage:m,cursor:Qm(t?.cursor),pageTint:f}}catch{return n}}function Xm(n={}){const e=So(),t={...e,...n,cursor:Qm(n?.cursor?{...e.cursor,...n.cursor}:e.cursor),pageTint:bn(n?.pageTint?{...e.pageTint,...n.pageTint}:e.pageTint)};Wm.has(t.graphicsQuality)||(t.graphicsQuality=Si.graphicsQuality),Gm.has(t.ringRotationDirection)||(t.ringRotationDirection=Si.ringRotationDirection),jm.has(t.tintAutoDisengage)||(t.tintAutoDisengage=Si.tintAutoDisengage);let r;zm.has(n?.hubBackgroundMode)?r=n.hubBackgroundMode:typeof n?.hubBackgroundVortex=="boolean"?r=n.hubBackgroundVortex?e.hubBackgroundMode==="void"?"warp":e.hubBackgroundMode:"void":r=al(t.hubBackgroundMode,t.hubBackgroundVortex),t.defaultsVersion=no,t.hubBackgroundMode=r,t.hubBackgroundVortex=r!=="void",t.hubBackgroundAutoScroll=!!t.hubBackgroundAutoScroll,t.hubBackgroundAutoSeconds=Hm(t.hubBackgroundAutoSeconds);const s=Number(t.masterVolume);if(t.masterVolume=Number.isFinite(s)?Math.max(0,Math.min(100,Math.round(s))):80,typeof window<"u")try{window.localStorage.setItem(il,JSON.stringify(t)),lk(t),window.dispatchEvent(new CustomEvent(tk,{detail:{...t,_changedKeys:Object.keys(n||{})}}))}catch{}return t}function uC(){return Xm(Jm())}function hC(){const n={passport:{keys:0,kb:0},maya:{keys:0,kb:0},analytics:{keys:0,kb:0},preferences:{keys:0,kb:0},other:{keys:0,kb:0}};if(typeof window>"u"||!window.localStorage)return{totalKeys:0,totalKB:0,buckets:n};let e=0;const t={passport:0,maya:0,analytics:0,preferences:0,other:0};try{for(let r=0;r<window.localStorage.length;r+=1){const s=window.localStorage.key(r);if(!s)continue;const i=window.localStorage.getItem(s)||"",a=(s.length+i.length)*2;e+=a;let c="other";s.startsWith("sentaient_passport")?c="passport":s.startsWith("sentaient_maya")||s.startsWith("maya_")?c="maya":s.startsWith("sentaient_analytics")||s.startsWith("sentaient_feedback")?c="analytics":(s===il||s==="sentient_tour_seconds"||s.startsWith(ol)||s===To)&&(c="preferences"),n[c].keys+=1,t[c]+=a}}catch{}for(const r of Object.keys(n))n[r].kb=Number((t[r]/1024).toFixed(1));return{totalKeys:window.localStorage.length,totalKB:Number((e/1024).toFixed(1)),buckets:n}}function dC(){if(typeof window>"u")return null;const n=t=>{try{const r=window.localStorage.getItem(t);return r?JSON.parse(r):null}catch{return window.localStorage.getItem(t)}},e={exportedAt:new Date().toISOString(),app:"sentAIent Ecosystem",preferences:So(),widgetTints:Fn(),tourSeconds:n("sentient_tour_seconds"),passport:n("sentaient_passport_v1"),maya:{theme:n("sentaient_maya_theme_v1"),modality:n("sentaient_maya_modality_v1"),avatar:n("sentaient_maya_avatar_v1"),memories:n("sentaient_maya_memories_v1"),knowledgeBase:n("sentaient_maya_kb_v1"),pronunciations:n("sentaient_maya_pronunciations_v1")}};try{const t=JSON.stringify(e,null,2),r=new Blob([t],{type:"application/json"}),s=URL.createObjectURL(r),i=document.createElement("a");i.href=s,i.download=`sentaient-my-data-${new Date().toISOString().slice(0,10)}.json`,document.body.appendChild(i),i.click(),i.remove(),setTimeout(()=>URL.revokeObjectURL(s),1e3)}catch{}return e}function fC(){if(typeof window>"u"||!window.localStorage)return 0;let n=0;try{const e=[];for(let t=0;t<window.localStorage.length;t+=1){const r=window.localStorage.key(t);r&&(r.startsWith("sentaient_analytics")||r.startsWith("sentaient_feedback"))&&e.push(r)}for(const t of e)window.localStorage.removeItem(t),n+=1}catch{}return n}async function pC(){if(!(typeof window>"u")){try{window.localStorage?.clear()}catch{}try{window.sessionStorage?.clear()}catch{}try{if(window.indexedDB&&typeof window.indexedDB.databases=="function"){const n=await window.indexedDB.databases();for(const e of n)e?.name&&window.indexedDB.deleteDatabase(e.name)}else window.indexedDB&&window.indexedDB.deleteDatabase("LocalRAGDB")}catch{}window.location.reload()}}function ha(){try{const n=Ym();if(n?.enabled)return n;const e=So();return e?.pageTint?.enabled?e.pageTint:n||e?.pageTint||null}catch{return null}}function Zm(n){const[e,t]=oe.useState(()=>Fn()),[r,s]=oe.useState(()=>ha());oe.useEffect(()=>{const E=k=>{k?.detail?.widgetTints?t(k.detail.widgetTints):t(Fn())},S=k=>{k?.detail?.tint?s(k.detail.tint):s(ha())},C=k=>{(!k||!k.key||k.key===To)&&t(Fn()),s(ha())};return window.addEventListener(Wa,E),window.addEventListener(ro,S),window.addEventListener("storage",C),()=>{window.removeEventListener(Wa,E),window.removeEventListener(ro,S),window.removeEventListener("storage",C)}},[]);const i=e[n]||{button:{mode:"off",color:"#60A9FF",rainbow:!1,intensity:.55,blend:"color"},window:{mode:"off",color:"#60A9FF",rainbow:!1,intensity:.55,blend:"color"}},a=i.button,c=i.window,l=oe.useMemo(()=>cd(a,r),[a,r]),h=oe.useMemo(()=>cd(c,r),[c,r]),f=oe.useCallback((E,S)=>Z1(n,E,S),[n]),m=oe.useCallback(()=>ek(n),[n]);return{allTints:e,widgetTint:i,buttonTint:a,windowTint:c,effectiveButtonTint:l,effectiveWindowTint:h,pageTint:r,updateTint:f,resetTint:m}}const uk=[{id:"ambient",label:"Atmospheric"},{id:"color",label:"Color Grade"},{id:"soft-light",label:"Soft Glow"}],hk=[{id:"button",label:"Button"},{id:"window",label:"Window"},{id:"both",label:"Both"}],dk=[{id:"off",label:"Off"},{id:"match-page",label:"Match Page"},{id:"custom",label:"Custom"}];function fk({widgetId:n,initialSurface:e="both",onPersistAccount:t=null}){const{widgetTint:r,updateTint:s,resetTint:i,pageTint:a}=Zm(n),[c,l]=oe.useState(e),h=$s[n]||{label:n},f=c==="window"?r.window:r.button,m=c==="both"&&r.button.mode!==r.window.mode,E=k=>{const T=s(c,k);t?.(T)},S=()=>{const k=i();t?.(k)},C=f.mode==="off"?"rgba(255,255,255,0.16)":f.mode==="match-page"?a?.rainbow?hs:a?.color||"#60A9FF":f.rainbow?hs:f.color;return Q.jsxs("div",{className:"space-y-3 text-white","data-testid":`widget-tint-controls-${n}`,children:[Q.jsxs("div",{className:"space-y-1.5",children:[Q.jsxs("div",{className:"flex items-center justify-between text-[11px]",children:[Q.jsx("span",{className:"text-slate-300 font-medium",children:"Apply To"}),Q.jsxs("span",{className:"inline-flex items-center gap-1.5 text-[10px] font-mono text-slate-300",children:[Q.jsx("span",{className:"w-2.5 h-2.5 rounded-full border border-white/40",style:{background:C}}),m?"Mixed":f.mode==="match-page"?"Match Page":f.mode==="custom"?f.rainbow?"Rainbow":f.color:"Off"]})]}),Q.jsx("div",{className:"grid grid-cols-3 gap-1.5",children:hk.map(k=>{const T=c===k.id;return Q.jsx("button",{type:"button","data-testid":`widget-tint-surface-${k.id}`,onClick:()=>l(k.id),className:`px-2 py-1.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer truncate ${T?"bg-[#60A9FF]/20 border-[#60A9FF] text-white":"bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25"}`,children:k.label},k.id)})})]}),Q.jsxs("div",{className:"space-y-1.5",children:[Q.jsx("span",{className:"text-[11px] text-slate-300 font-medium block",children:"Tint Mode"}),Q.jsx("div",{className:"grid grid-cols-3 gap-1.5",children:dk.map(k=>{const T=!m&&f.mode===k.id;return Q.jsx("button",{type:"button","data-testid":`widget-tint-mode-${k.id}`,onClick:()=>E({mode:k.id}),className:`px-2 py-1.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer truncate ${T?"bg-[#60A9FF]/20 border-[#60A9FF] text-white":"bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25"}`,children:k.label},k.id)})})]}),Q.jsxs("div",{className:"space-y-2",children:[Q.jsxs("div",{className:"flex items-center justify-between gap-2",children:[Q.jsx("span",{className:"text-[11px] font-medium text-slate-300",children:"Color"}),Q.jsxs("div",{className:"flex items-center gap-2",children:[Q.jsx("input",{type:"color","aria-label":`Choose ${h.label} ${c} tint color`,value:f.color,onChange:k=>E({mode:"custom",color:k.target.value,rainbow:!1}),className:"w-7 h-7 rounded-lg border border-white/20 bg-transparent cursor-pointer p-0"}),Q.jsx("span",{className:"text-[11px] font-mono text-[#B8D9FF]",children:f.rainbow?"RAINBOW":f.color})]})]}),Q.jsxs("div",{className:"flex items-center justify-between gap-1.5 flex-wrap",children:[rk.map(k=>{const T=f.mode==="custom"&&!f.rainbow&&f.color.toUpperCase()===k.toUpperCase();return Q.jsx("button",{type:"button","data-testid":`widget-tint-swatch-${k.slice(1).toLowerCase()}`,onClick:()=>E({mode:"custom",color:k,rainbow:!1}),"aria-label":`Select ${h.label} ${c} tint color ${k}`,title:k,style:{backgroundColor:k},className:`w-5 h-5 rounded-full border transition-transform hover:scale-125 cursor-pointer ${T?"ring-2 ring-white scale-110 border-white":"border-white/25"}`},k)}),Q.jsx("button",{type:"button","data-testid":"widget-tint-swatch-rainbow",onClick:()=>E({mode:"custom",rainbow:!0}),"aria-label":`Select Rainbow tint for ${h.label} ${c}`,title:"Rainbow Cycle",style:{background:hs},className:`w-5 h-5 rounded-full border transition-transform hover:scale-125 cursor-pointer ${f.mode==="custom"&&f.rainbow?"ring-2 ring-white scale-110 border-white":"border-white/25"}`})]})]}),f.mode==="custom"&&Q.jsxs(Q.Fragment,{children:[Q.jsxs("div",{className:"space-y-1.5",children:[Q.jsxs("div",{className:"flex items-center justify-between text-[11px]",children:[Q.jsx("span",{className:"text-slate-300 font-medium",children:"Intensity"}),Q.jsxs("span",{className:"px-1.5 py-0.5 rounded bg-[#60A9FF]/15 border border-[#60A9FF]/30 font-mono text-[#B8D9FF]",children:[Math.round(f.intensity*100),"%"]})]}),Q.jsx("input",{type:"range","aria-label":`${h.label} ${c} tint intensity`,min:.05,max:1,step:.01,value:f.intensity,onChange:k=>E({mode:"custom",intensity:Number(k.target.value)}),className:"w-full accent-[#60A9FF] cursor-pointer"})]}),Q.jsxs("div",{className:"space-y-1.5",children:[Q.jsx("span",{className:"text-[11px] text-slate-300 font-medium block",children:"Blend Style"}),Q.jsx("div",{className:"grid grid-cols-3 gap-1.5",children:uk.map(k=>{const T=f.blend===k.id;return Q.jsx("button",{type:"button","data-testid":`widget-tint-blend-${k.id}`,onClick:()=>E({mode:"custom",blend:k.id}),className:`px-2 py-1.5 rounded-lg text-[10px] font-semibold border transition-colors cursor-pointer truncate ${T?"bg-[#60A9FF]/20 border-[#60A9FF] text-white":"bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25"}`,children:k.label},k.id)})})]})]}),f.mode==="match-page"&&Q.jsx("p",{className:"text-[10px] text-slate-400 leading-snug",children:"Follows your global Page Color Tint color, intensity, and blend style automatically."}),Q.jsxs("div",{className:"pt-2 border-t border-white/10 flex items-center justify-between gap-2",children:[Q.jsxs("button",{type:"button","data-testid":`widget-tint-reset-${n}`,onClick:S,className:"px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[10px] text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer transition-colors",children:[Q.jsx(a1,{className:"w-3 h-3"})," Reset ",h.label," Tint"]}),Q.jsxs("span",{className:"text-[10px] text-slate-400 font-mono",children:["Btn: ",r.button.mode," • Win: ",r.window.mode]})]})]})}function mC({widgetId:n,icon:e="palette",className:t=""}){const{widgetTint:r,effectiveButtonTint:s,effectiveWindowTint:i}=Zm(n),[a,c]=oe.useState(!1),[l,h]=oe.useState({top:64,right:20}),f=oe.useRef(null),m=oe.useRef(null),E=$s[n]||{label:n},S=r.button.mode!=="off"||r.window.mode!=="off",C=i.active?i.rainbow?hs:i.color:s.active?s.rainbow?hs:s.color:S?r.window.mode!=="off"?r.window.color:r.button.color:null;oe.useEffect(()=>{if(!a)return;const T=()=>{const O=f.current?.getBoundingClientRect();if(!O)return;const N=window.innerWidth||1280,x=window.innerHeight||800,V=Math.min(Math.max(12,O.bottom+8),Math.max(12,x-390)),_=Math.max(12,Math.min(N-292,N-O.right));h({top:V,right:_})};T();const M=O=>{f.current?.contains(O.target)||m.current?.contains(O.target)||c(!1)},U=O=>{O.key==="Escape"&&c(!1)};return window.addEventListener("resize",T),document.addEventListener("mousedown",M),document.addEventListener("touchstart",M,{passive:!0}),window.addEventListener("keydown",U),()=>{window.removeEventListener("resize",T),document.removeEventListener("mousedown",M),document.removeEventListener("touchstart",M),window.removeEventListener("keydown",U)}},[a]);const k=e==="droplet"?MA:ZA;return Q.jsxs(Q.Fragment,{children:[Q.jsxs("button",{ref:f,type:"button","data-testid":`${n}-tint-trigger`,"aria-expanded":a,"aria-label":`${E.label} Tint Options`,title:`${E.label} Button & Window Tint`,onClick:T=>{T.preventDefault(),T.stopPropagation(),c(M=>!M)},className:`relative p-1.5 rounded-lg border transition-colors cursor-pointer ${a||S?"bg-sky-500/20 border-sky-400/55 text-white":"bg-white/5 border-white/10 text-slate-300 hover:bg-white/10 hover:text-white"} ${t}`,children:[Q.jsx(k,{className:"w-3.5 h-3.5"}),C&&Q.jsx("span",{"aria-hidden":"true",className:"absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full border border-[#040914]",style:{background:C}})]}),a&&typeof document<"u"&&Sg.createPortal(Q.jsxs("div",{ref:m,role:"dialog","aria-label":`${E.label} Tint Settings`,"data-testid":`${n}-tint-popover`,onClick:T=>T.stopPropagation(),style:{top:`${l.top}px`,right:`${l.right}px`},className:"fixed z-[9998] w-[min(17.5rem,calc(100vw-24px))] max-h-[calc(100dvh-24px)] overflow-y-auto rounded-2xl bg-[#070d1b]/97 backdrop-blur-xl border border-white/15 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.92),0_0_28px_rgba(96,169,255,0.22)] p-3.5 text-white space-y-2.5",children:[Q.jsxs("div",{className:"flex items-center justify-between gap-2 pb-2 border-b border-white/10",children:[Q.jsxs("div",{className:"flex items-center gap-2 min-w-0",children:[Q.jsx(k,{className:"w-3.5 h-3.5 text-[#60A9FF] shrink-0"}),Q.jsxs("span",{className:"text-xs font-bold tracking-wide text-white truncate",children:[E.label," Tint"]})]}),Q.jsx("button",{type:"button",onClick:()=>c(!1),"aria-label":`Close ${E.label} Tint Settings`,className:"p-1 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer transition-colors",children:Q.jsx(A1,{className:"w-3.5 h-3.5"})})]}),Q.jsx(fk,{widgetId:n,initialSurface:"both"})]}),document.body)]})}export{$m as $,ol as A,Lk as B,Bk as C,Dn as D,Zk as E,rR as F,sR as G,ik as H,iC as I,iR as J,fA as K,oR as L,aR as M,O1 as N,Pm as O,cR as P,lR as Q,Ok as R,Rm as S,uR as T,dR as U,hR as V,pR as W,fR as X,mR as Y,hi as Z,ro as _,Mk as a,De as a$,Bm as a0,rk as a1,ZA as a2,gR as a3,eC as a4,yR as a5,_R as a6,wR as a7,vR as a8,bR as a9,sl as aA,$s as aB,fk as aC,mC as aD,A1 as aE,UR as aF,BR as aG,sd as aH,Q1 as aI,dr as aJ,Yd as aK,fC as aL,HR as aM,H as aN,Nk as aO,Rk as aP,Dk as aQ,gk as aR,L0 as aS,QR as aT,Ck as aU,Tk as aV,dC as aW,qR as aX,ZR as aY,fS as aZ,Ns as a_,hs as aa,Jc as ab,a1 as ac,ts as ad,$1 as ae,ER as af,IR as ag,TR as ah,SR as ai,AR as aj,kR as ak,RR as al,CR as am,PR as an,NR as ao,DR as ap,OR as aq,tk as ar,il as as,MR as at,xR as au,zm as av,jm as aw,VR as ax,LR as ay,FR as az,xk as b,Om as b0,Yy as b1,Ev as b2,sr as b3,Sk as b4,MI as b5,hC as b6,Qi as b7,rC as b8,xm as b9,x1 as bA,$R as bB,bn as bC,zR as bD,P1 as bE,lC as bF,JR as bG,Km as bH,KR as bI,cC as bJ,Xm as bK,Ka as bL,_k as bM,mk as bN,Ak as bO,Sv as bP,vk as bQ,sC as bR,WR as bS,yk as bT,Ek as bU,bk as bV,wk as bW,dA as bX,tC as bY,Zm as bZ,q1 as ba,H1 as bb,bd as bc,O0 as bd,L1 as be,D1 as bf,Y1 as bg,nC as bh,ck as bi,oC as bj,GR as bk,Ym as bl,So as bm,jR as bn,wn as bo,ad as bp,pC as bq,dw as br,Pk as bs,YR as bt,uC as bu,aC as bv,Dm as bw,kk as bx,XR as by,tA as bz,Vk as c,Fk as d,Uk as e,$k as f,jk as g,zk as h,qk as i,Hk as j,Wk as k,Gk as l,Kk as m,Jk as n,Yk as o,Qk as p,Ee as q,Vn as r,Xk as s,MA as t,eR as u,nR as v,tR as w,qm as x,ak as y,ok as z};
