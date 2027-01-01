import{k as ge,j as Mm}from"./vendor-B4wE5ZuQ.js";const Vm=()=>{};var Rl={};/**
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
 */const Vh=function(n){const e=[];let t=0;for(let r=0;r<n.length;r++){let s=n.charCodeAt(r);s<128?e[t++]=s:s<2048?(e[t++]=s>>6|192,e[t++]=s&63|128):(s&64512)===55296&&r+1<n.length&&(n.charCodeAt(r+1)&64512)===56320?(s=65536+((s&1023)<<10)+(n.charCodeAt(++r)&1023),e[t++]=s>>18|240,e[t++]=s>>12&63|128,e[t++]=s>>6&63|128,e[t++]=s&63|128):(e[t++]=s>>12|224,e[t++]=s>>6&63|128,e[t++]=s&63|128)}return e},Lm=function(n){const e=[];let t=0,r=0;for(;t<n.length;){const s=n[t++];if(s<128)e[r++]=String.fromCharCode(s);else if(s>191&&s<224){const i=n[t++];e[r++]=String.fromCharCode((s&31)<<6|i&63)}else if(s>239&&s<365){const i=n[t++],a=n[t++],c=n[t++],u=((s&7)<<18|(i&63)<<12|(a&63)<<6|c&63)-65536;e[r++]=String.fromCharCode(55296+(u>>10)),e[r++]=String.fromCharCode(56320+(u&1023))}else{const i=n[t++],a=n[t++];e[r++]=String.fromCharCode((s&15)<<12|(i&63)<<6|a&63)}}return e.join("")},ba={byteToCharMap_:null,charToByteMap_:null,byteToCharMapWebSafe_:null,charToByteMapWebSafe_:null,ENCODED_VALS_BASE:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",get ENCODED_VALS(){return this.ENCODED_VALS_BASE+"+/="},get ENCODED_VALS_WEBSAFE(){return this.ENCODED_VALS_BASE+"-_."},HAS_NATIVE_SUPPORT:typeof atob=="function",encodeByteArray(n,e){if(!Array.isArray(n))throw Error("encodeByteArray takes an array as a parameter");this.init_();const t=e?this.byteToCharMapWebSafe_:this.byteToCharMap_,r=[];for(let s=0;s<n.length;s+=3){const i=n[s],a=s+1<n.length,c=a?n[s+1]:0,u=s+2<n.length,h=u?n[s+2]:0,f=i>>2,y=(i&3)<<4|c>>4;let I=(c&15)<<2|h>>6,A=h&63;u||(A=64,a||(I=64)),r.push(t[f],t[y],t[I],t[A])}return r.join("")},encodeString(n,e){return this.HAS_NATIVE_SUPPORT&&!e?btoa(n):this.encodeByteArray(Vh(n),e)},decodeString(n,e){return this.HAS_NATIVE_SUPPORT&&!e?atob(n):Lm(this.decodeStringToByteArray(n,e))},decodeStringToByteArray(n,e){this.init_();const t=e?this.charToByteMapWebSafe_:this.charToByteMap_,r=[];for(let s=0;s<n.length;){const i=t[n.charAt(s++)],c=s<n.length?t[n.charAt(s)]:0;++s;const h=s<n.length?t[n.charAt(s)]:64;++s;const y=s<n.length?t[n.charAt(s)]:64;if(++s,i==null||c==null||h==null||y==null)throw new xm;const I=i<<2|c>>4;if(r.push(I),h!==64){const A=c<<4&240|h>>2;if(r.push(A),y!==64){const C=h<<6&192|y;r.push(C)}}}return r},init_(){if(!this.byteToCharMap_){this.byteToCharMap_={},this.charToByteMap_={},this.byteToCharMapWebSafe_={},this.charToByteMapWebSafe_={};for(let n=0;n<this.ENCODED_VALS.length;n++)this.byteToCharMap_[n]=this.ENCODED_VALS.charAt(n),this.charToByteMap_[this.byteToCharMap_[n]]=n,this.byteToCharMapWebSafe_[n]=this.ENCODED_VALS_WEBSAFE.charAt(n),this.charToByteMapWebSafe_[this.byteToCharMapWebSafe_[n]]=n,n>=this.ENCODED_VALS_BASE.length&&(this.charToByteMap_[this.ENCODED_VALS_WEBSAFE.charAt(n)]=n,this.charToByteMapWebSafe_[this.ENCODED_VALS.charAt(n)]=n)}}};class xm extends Error{constructor(){super(...arguments),this.name="DecodeBase64StringError"}}const Fm=function(n){const e=Vh(n);return ba.encodeByteArray(e,!0)},di=function(n){return Fm(n).replace(/\./g,"")},Lh=function(n){try{return ba.decodeString(n,!0)}catch{}return null};/**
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
 */function xh(){if(typeof self<"u")return self;if(typeof window<"u")return window;if(typeof global<"u")return global;throw new Error("Unable to locate global object.")}/**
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
 */const Um=()=>xh().__FIREBASE_DEFAULTS__,$m=()=>{if(typeof process>"u"||typeof Rl>"u")return;const n=Rl.__FIREBASE_DEFAULTS__;if(n)return JSON.parse(n)},Bm=()=>{if(typeof document>"u")return;let n;try{n=document.cookie.match(/__FIREBASE_DEFAULTS__=([^;]+)/)}catch{return}const e=n&&Lh(n[1]);return e&&JSON.parse(e)},$i=()=>{try{return Vm()||Um()||$m()||Bm()}catch{return}},Fh=n=>$i()?.emulatorHosts?.[n],zm=n=>{const e=Fh(n);if(!e)return;const t=e.lastIndexOf(":");if(t<=0||t+1===e.length)throw new Error(`Invalid host ${e} with no separate hostname and port!`);const r=parseInt(e.substring(t+1),10);return e[0]==="["?[e.substring(1,t-1),r]:[e.substring(0,t),r]},Uh=()=>$i()?.config,$h=n=>$i()?.[`_${n}`];/**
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
 */class rs{constructor(){this.reject=()=>{},this.resolve=()=>{},this.promise=new Promise((e,t)=>{this.resolve=e,this.reject=t})}wrapCallback(e){return(t,r)=>{t?this.reject(t):this.resolve(r),typeof e=="function"&&(this.promise.catch(()=>{}),e.length===1?e(t):e(t,r))}}}/**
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
 */function jm(n,e){if(n.uid)throw new Error('The "uid" field is no longer supported by mockUserToken. Please use "sub" instead for Firebase Auth User ID.');const t={alg:"none",type:"JWT"},r=e||"demo-project",s=n.iat||0,i=n.sub||n.user_id;if(!i)throw new Error("mockUserToken must contain 'sub' or 'user_id' field!");const a={iss:`https://securetoken.google.com/${r}`,aud:r,iat:s,exp:s+3600,auth_time:s,sub:i,user_id:i,firebase:{sign_in_provider:"custom",identities:{}},...n};return[di(JSON.stringify(t)),di(JSON.stringify(a)),""].join(".")}/**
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
 */function Ge(){return typeof navigator<"u"&&typeof navigator.userAgent=="string"?navigator.userAgent:""}function qm(){return typeof window<"u"&&!!(window.cordova||window.phonegap||window.PhoneGap)&&/ios|iphone|ipod|ipad|android|blackberry|iemobile/i.test(Ge())}function Hm(){const n=$i()?.forceEnvironment;if(n==="node")return!0;if(n==="browser")return!1;try{return Object.prototype.toString.call(global.process)==="[object process]"}catch{return!1}}function Wm(){return typeof navigator<"u"&&navigator.userAgent==="Cloudflare-Workers"}function Bh(){const n=typeof chrome=="object"?chrome.runtime:typeof browser=="object"?browser.runtime:void 0;return typeof n=="object"&&n.id!==void 0}function Gm(){return typeof navigator=="object"&&navigator.product==="ReactNative"}function Km(){const n=Ge();return n.indexOf("MSIE ")>=0||n.indexOf("Trident/")>=0}function Jm(){return!Hm()&&!!navigator.userAgent&&navigator.userAgent.includes("Safari")&&!navigator.userAgent.includes("Chrome")}function Bi(){try{return typeof indexedDB=="object"}catch{return!1}}function zh(){return new Promise((n,e)=>{try{let t=!0;const r="validate-browser-context-for-indexeddb-analytics-module",s=self.indexedDB.open(r);s.onsuccess=()=>{s.result.close(),t||self.indexedDB.deleteDatabase(r),n(!0)},s.onupgradeneeded=()=>{t=!1},s.onerror=()=>{e(s.error?.message||"")}}catch(t){e(t)}})}function Ym(){return!(typeof navigator>"u"||!navigator.cookieEnabled)}/**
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
 */const Qm="FirebaseError";class at extends Error{constructor(e,t,r){super(t),this.code=e,this.customData=r,this.name=Qm,Object.setPrototypeOf(this,at.prototype),Error.captureStackTrace&&Error.captureStackTrace(this,_n.prototype.create)}}class _n{constructor(e,t,r){this.service=e,this.serviceName=t,this.errors=r}create(e,...t){const r=t[0]||{},s=`${this.service}/${e}`,i=this.errors[e],a=i?Xm(i,r):"Error",c=`${this.serviceName}: ${a} (${s}).`;return new at(s,c,r)}}function Xm(n,e){return n.replace(Zm,(t,r)=>{const s=e[r];return s!=null?String(s):`<${r}?>`})}const Zm=/\{\$([^}]+)}/g;function eg(n){for(const e in n)if(Object.prototype.hasOwnProperty.call(n,e))return!1;return!0}function cn(n,e){if(n===e)return!0;const t=Object.keys(n),r=Object.keys(e);for(const s of t){if(!r.includes(s))return!1;const i=n[s],a=e[s];if(Cl(i)&&Cl(a)){if(!cn(i,a))return!1}else if(i!==a)return!1}for(const s of r)if(!t.includes(s))return!1;return!0}function Cl(n){return n!==null&&typeof n=="object"}/**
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
 */function ys(n){const e=[];for(const[t,r]of Object.entries(n))Array.isArray(r)?r.forEach(s=>{e.push(encodeURIComponent(t)+"="+encodeURIComponent(s))}):e.push(encodeURIComponent(t)+"="+encodeURIComponent(r));return e.length?"&"+e.join("&"):""}function Br(n){const e={};return n.replace(/^\?/,"").split("&").forEach(r=>{if(r){const[s,i]=r.split("=");e[decodeURIComponent(s)]=decodeURIComponent(i)}}),e}function zr(n){const e=n.indexOf("?");if(!e)return"";const t=n.indexOf("#",e);return n.substring(e,t>0?t:void 0)}function tg(n,e){const t=new ng(n,e);return t.subscribe.bind(t)}class ng{constructor(e,t){this.observers=[],this.unsubscribes=[],this.observerCount=0,this.task=Promise.resolve(),this.finalized=!1,this.onNoObservers=t,this.task.then(()=>{e(this)}).catch(r=>{this.error(r)})}next(e){this.forEachObserver(t=>{t.next(e)})}error(e){this.forEachObserver(t=>{t.error(e)}),this.close(e)}complete(){this.forEachObserver(e=>{e.complete()}),this.close()}subscribe(e,t,r){let s;if(e===void 0&&t===void 0&&r===void 0)throw new Error("Missing Observer.");rg(e,["next","error","complete"])?s=e:s={next:e,error:t,complete:r},s.next===void 0&&(s.next=To),s.error===void 0&&(s.error=To),s.complete===void 0&&(s.complete=To);const i=this.unsubscribeOne.bind(this,this.observers.length);return this.finalized&&this.task.then(()=>{try{this.finalError?s.error(this.finalError):s.complete()}catch{}}),this.observers.push(s),i}unsubscribeOne(e){this.observers===void 0||this.observers[e]===void 0||(delete this.observers[e],this.observerCount-=1,this.observerCount===0&&this.onNoObservers!==void 0&&this.onNoObservers(this))}forEachObserver(e){if(!this.finalized)for(let t=0;t<this.observers.length;t++)this.sendOne(t,e)}sendOne(e,t){this.task.then(()=>{if(this.observers!==void 0&&this.observers[e]!==void 0)try{t(this.observers[e])}catch{}})}close(e){this.finalized||(this.finalized=!0,e!==void 0&&(this.finalError=e),this.task.then(()=>{this.observers=void 0,this.onNoObservers=void 0}))}}function rg(n,e){if(typeof n!="object"||n===null)return!1;for(const t of e)if(t in n&&typeof n[t]=="function")return!0;return!1}function To(){}/**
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
 */const sg=1e3,ig=2,og=4*60*60*1e3,ag=.5;function Ho(n,e=sg,t=ig){const r=e*Math.pow(t,n),s=Math.round(ag*r*(Math.random()-.5)*2);return Math.min(og,r+s)}/**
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
 */function Re(n){return n&&n._delegate?n._delegate:n}/**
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
 */function _s(n){try{return(n.startsWith("http://")||n.startsWith("https://")?new URL(n).hostname:n).endsWith(".cloudworkstations.dev")}catch{return!1}}async function jh(n){return(await fetch(n,{credentials:"include"})).ok}class Qe{constructor(e,t,r){this.name=e,this.instanceFactory=t,this.type=r,this.multipleInstances=!1,this.serviceProps={},this.instantiationMode="LAZY",this.onInstanceCreated=null}setInstantiationMode(e){return this.instantiationMode=e,this}setMultipleInstances(e){return this.multipleInstances=e,this}setServiceProps(e){return this.serviceProps=e,this}setInstanceCreatedCallback(e){return this.onInstanceCreated=e,this}}/**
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
 */const kn="[DEFAULT]";/**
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
 */class cg{constructor(e,t){this.name=e,this.container=t,this.component=null,this.instances=new Map,this.instancesDeferred=new Map,this.instancesOptions=new Map,this.onInitCallbacks=new Map}get(e){const t=this.normalizeInstanceIdentifier(e);if(!this.instancesDeferred.has(t)){const r=new rs;if(this.instancesDeferred.set(t,r),this.isInitialized(t)||this.shouldAutoInitialize())try{const s=this.getOrInitializeService({instanceIdentifier:t});s&&r.resolve(s)}catch{}}return this.instancesDeferred.get(t).promise}getImmediate(e){const t=this.normalizeInstanceIdentifier(e?.identifier),r=e?.optional??!1;if(this.isInitialized(t)||this.shouldAutoInitialize())try{return this.getOrInitializeService({instanceIdentifier:t})}catch(s){if(r)return null;throw s}else{if(r)return null;throw Error(`Service ${this.name} is not available`)}}getComponent(){return this.component}setComponent(e){if(e.name!==this.name)throw Error(`Mismatching Component ${e.name} for Provider ${this.name}.`);if(this.component)throw Error(`Component for ${this.name} has already been provided`);if(this.component=e,!!this.shouldAutoInitialize()){if(ug(e))try{this.getOrInitializeService({instanceIdentifier:kn})}catch{}for(const[t,r]of this.instancesDeferred.entries()){const s=this.normalizeInstanceIdentifier(t);try{const i=this.getOrInitializeService({instanceIdentifier:s});r.resolve(i)}catch{}}}}clearInstance(e=kn){this.instancesDeferred.delete(e),this.instancesOptions.delete(e),this.instances.delete(e)}async delete(){const e=Array.from(this.instances.values());await Promise.all([...e.filter(t=>"INTERNAL"in t).map(t=>t.INTERNAL.delete()),...e.filter(t=>"_delete"in t).map(t=>t._delete())])}isComponentSet(){return this.component!=null}isInitialized(e=kn){return this.instances.has(e)}getOptions(e=kn){return this.instancesOptions.get(e)||{}}initialize(e={}){const{options:t={}}=e,r=this.normalizeInstanceIdentifier(e.instanceIdentifier);if(this.isInitialized(r))throw Error(`${this.name}(${r}) has already been initialized`);if(!this.isComponentSet())throw Error(`Component ${this.name} has not been registered yet`);const s=this.getOrInitializeService({instanceIdentifier:r,options:t});for(const[i,a]of this.instancesDeferred.entries()){const c=this.normalizeInstanceIdentifier(i);r===c&&a.resolve(s)}return s}onInit(e,t){const r=this.normalizeInstanceIdentifier(t),s=this.onInitCallbacks.get(r)??new Set;s.add(e),this.onInitCallbacks.set(r,s);const i=this.instances.get(r);return i&&e(i,r),()=>{s.delete(e)}}invokeOnInitCallbacks(e,t){const r=this.onInitCallbacks.get(t);if(r)for(const s of r)try{s(e,t)}catch{}}getOrInitializeService({instanceIdentifier:e,options:t={}}){let r=this.instances.get(e);if(!r&&this.component&&(r=this.component.instanceFactory(this.container,{instanceIdentifier:lg(e),options:t}),this.instances.set(e,r),this.instancesOptions.set(e,t),this.invokeOnInitCallbacks(r,e),this.component.onInstanceCreated))try{this.component.onInstanceCreated(this.container,e,r)}catch{}return r||null}normalizeInstanceIdentifier(e=kn){return this.component?this.component.multipleInstances?e:kn:e}shouldAutoInitialize(){return!!this.component&&this.component.instantiationMode!=="EXPLICIT"}}function lg(n){return n===kn?void 0:n}function ug(n){return n.instantiationMode==="EAGER"}/**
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
 */class hg{constructor(e){this.name=e,this.providers=new Map}addComponent(e){const t=this.getProvider(e.name);if(t.isComponentSet())throw new Error(`Component ${e.name} has already been registered with ${this.name}`);t.setComponent(e)}addOrOverwriteComponent(e){this.getProvider(e.name).isComponentSet()&&this.providers.delete(e.name),this.addComponent(e)}getProvider(e){if(this.providers.has(e))return this.providers.get(e);const t=new cg(e,this);return this.providers.set(e,t),t}getProviders(){return Array.from(this.providers.values())}}/**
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
 */var ae;(function(n){n[n.DEBUG=0]="DEBUG",n[n.VERBOSE=1]="VERBOSE",n[n.INFO=2]="INFO",n[n.WARN=3]="WARN",n[n.ERROR=4]="ERROR",n[n.SILENT=5]="SILENT"})(ae||(ae={}));const dg={debug:ae.DEBUG,verbose:ae.VERBOSE,info:ae.INFO,warn:ae.WARN,error:ae.ERROR,silent:ae.SILENT},fg=ae.INFO,pg={[ae.DEBUG]:"log",[ae.VERBOSE]:"log",[ae.INFO]:"info",[ae.WARN]:"warn",[ae.ERROR]:"error"},mg=(n,e,...t)=>{if(e<n.logLevel)return;const r=new Date().toISOString(),s=pg[e];if(!s)throw new Error(`Attempted to log a message with an invalid logType (value: ${e})`)};class ws{constructor(e){this.name=e,this._logLevel=fg,this._logHandler=mg,this._userLogHandler=null}get logLevel(){return this._logLevel}set logLevel(e){if(!(e in ae))throw new TypeError(`Invalid value "${e}" assigned to \`logLevel\``);this._logLevel=e}setLogLevel(e){this._logLevel=typeof e=="string"?dg[e]:e}get logHandler(){return this._logHandler}set logHandler(e){if(typeof e!="function")throw new TypeError("Value assigned to `logHandler` must be a function");this._logHandler=e}get userLogHandler(){return this._userLogHandler}set userLogHandler(e){this._userLogHandler=e}debug(...e){this._userLogHandler&&this._userLogHandler(this,ae.DEBUG,...e),this._logHandler(this,ae.DEBUG,...e)}log(...e){this._userLogHandler&&this._userLogHandler(this,ae.VERBOSE,...e),this._logHandler(this,ae.VERBOSE,...e)}info(...e){this._userLogHandler&&this._userLogHandler(this,ae.INFO,...e),this._logHandler(this,ae.INFO,...e)}warn(...e){this._userLogHandler&&this._userLogHandler(this,ae.WARN,...e),this._logHandler(this,ae.WARN,...e)}error(...e){this._userLogHandler&&this._userLogHandler(this,ae.ERROR,...e),this._logHandler(this,ae.ERROR,...e)}}const gg=(n,e)=>e.some(t=>n instanceof t);let Pl,Dl;function yg(){return Pl||(Pl=[IDBDatabase,IDBObjectStore,IDBIndex,IDBCursor,IDBTransaction])}function _g(){return Dl||(Dl=[IDBCursor.prototype.advance,IDBCursor.prototype.continue,IDBCursor.prototype.continuePrimaryKey])}const qh=new WeakMap,Wo=new WeakMap,Hh=new WeakMap,So=new WeakMap,Aa=new WeakMap;function wg(n){const e=new Promise((t,r)=>{const s=()=>{n.removeEventListener("success",i),n.removeEventListener("error",a)},i=()=>{t(rn(n.result)),s()},a=()=>{r(n.error),s()};n.addEventListener("success",i),n.addEventListener("error",a)});return e.then(t=>{t instanceof IDBCursor&&qh.set(t,n)}).catch(()=>{}),Aa.set(e,n),e}function vg(n){if(Wo.has(n))return;const e=new Promise((t,r)=>{const s=()=>{n.removeEventListener("complete",i),n.removeEventListener("error",a),n.removeEventListener("abort",a)},i=()=>{t(),s()},a=()=>{r(n.error||new DOMException("AbortError","AbortError")),s()};n.addEventListener("complete",i),n.addEventListener("error",a),n.addEventListener("abort",a)});Wo.set(n,e)}let Go={get(n,e,t){if(n instanceof IDBTransaction){if(e==="done")return Wo.get(n);if(e==="objectStoreNames")return n.objectStoreNames||Hh.get(n);if(e==="store")return t.objectStoreNames[1]?void 0:t.objectStore(t.objectStoreNames[0])}return rn(n[e])},set(n,e,t){return n[e]=t,!0},has(n,e){return n instanceof IDBTransaction&&(e==="done"||e==="store")?!0:e in n}};function Eg(n){Go=n(Go)}function Ig(n){return n===IDBDatabase.prototype.transaction&&!("objectStoreNames"in IDBTransaction.prototype)?function(e,...t){const r=n.call(bo(this),e,...t);return Hh.set(r,e.sort?e.sort():[e]),rn(r)}:_g().includes(n)?function(...e){return n.apply(bo(this),e),rn(qh.get(this))}:function(...e){return rn(n.apply(bo(this),e))}}function Tg(n){return typeof n=="function"?Ig(n):(n instanceof IDBTransaction&&vg(n),gg(n,yg())?new Proxy(n,Go):n)}function rn(n){if(n instanceof IDBRequest)return wg(n);if(So.has(n))return So.get(n);const e=Tg(n);return e!==n&&(So.set(n,e),Aa.set(e,n)),e}const bo=n=>Aa.get(n);function Wh(n,e,{blocked:t,upgrade:r,blocking:s,terminated:i}={}){const a=indexedDB.open(n,e),c=rn(a);return r&&a.addEventListener("upgradeneeded",u=>{r(rn(a.result),u.oldVersion,u.newVersion,rn(a.transaction),u)}),t&&a.addEventListener("blocked",u=>t(u.oldVersion,u.newVersion,u)),c.then(u=>{i&&u.addEventListener("close",()=>i()),s&&u.addEventListener("versionchange",h=>s(h.oldVersion,h.newVersion,h))}).catch(()=>{}),c}const Sg=["get","getKey","getAll","getAllKeys","count"],bg=["put","add","delete","clear"],Ao=new Map;function Nl(n,e){if(!(n instanceof IDBDatabase&&!(e in n)&&typeof e=="string"))return;if(Ao.get(e))return Ao.get(e);const t=e.replace(/FromIndex$/,""),r=e!==t,s=bg.includes(t);if(!(t in(r?IDBIndex:IDBObjectStore).prototype)||!(s||Sg.includes(t)))return;const i=async function(a,...c){const u=this.transaction(a,s?"readwrite":"readonly");let h=u.store;return r&&(h=h.index(c.shift())),(await Promise.all([h[t](...c),s&&u.done]))[0]};return Ao.set(e,i),i}Eg(n=>({...n,get:(e,t,r)=>Nl(e,t)||n.get(e,t,r),has:(e,t)=>!!Nl(e,t)||n.has(e,t)}));/**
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
 */class Ag{constructor(e){this.container=e}getPlatformInfoString(){return this.container.getProviders().map(t=>{if(kg(t)){const r=t.getImmediate();return`${r.library}/${r.version}`}else return null}).filter(t=>t).join(" ")}}function kg(n){return n.getComponent()?.type==="VERSION"}const Ko="@firebase/app",Ol="0.14.12";/**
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
 */const Mt=new ws("@firebase/app"),Rg="@firebase/app-compat",Cg="@firebase/analytics-compat",Pg="@firebase/analytics",Dg="@firebase/app-check-compat",Ng="@firebase/app-check",Og="@firebase/auth",Mg="@firebase/auth-compat",Vg="@firebase/database",Lg="@firebase/data-connect",xg="@firebase/database-compat",Fg="@firebase/functions",Ug="@firebase/functions-compat",$g="@firebase/installations",Bg="@firebase/installations-compat",zg="@firebase/messaging",jg="@firebase/messaging-compat",qg="@firebase/performance",Hg="@firebase/performance-compat",Wg="@firebase/remote-config",Gg="@firebase/remote-config-compat",Kg="@firebase/storage",Jg="@firebase/storage-compat",Yg="@firebase/firestore",Qg="@firebase/ai",Xg="@firebase/firestore-compat",Zg="firebase",ey="12.13.0";/**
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
 */const Jo="[DEFAULT]",ty={[Ko]:"fire-core",[Rg]:"fire-core-compat",[Pg]:"fire-analytics",[Cg]:"fire-analytics-compat",[Ng]:"fire-app-check",[Dg]:"fire-app-check-compat",[Og]:"fire-auth",[Mg]:"fire-auth-compat",[Vg]:"fire-rtdb",[Lg]:"fire-data-connect",[xg]:"fire-rtdb-compat",[Fg]:"fire-fn",[Ug]:"fire-fn-compat",[$g]:"fire-iid",[Bg]:"fire-iid-compat",[zg]:"fire-fcm",[jg]:"fire-fcm-compat",[qg]:"fire-perf",[Hg]:"fire-perf-compat",[Wg]:"fire-rc",[Gg]:"fire-rc-compat",[Kg]:"fire-gcs",[Jg]:"fire-gcs-compat",[Yg]:"fire-fst",[Xg]:"fire-fst-compat",[Qg]:"fire-vertex","fire-js":"fire-js",[Zg]:"fire-js-all"};/**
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
 */const ss=new Map,ny=new Map,Yo=new Map;function Ml(n,e){try{n.container.addComponent(e)}catch(t){Mt.debug(`Component ${e.name} failed to register with FirebaseApp ${n.name}`,t)}}function et(n){const e=n.name;if(Yo.has(e))return Mt.debug(`There were multiple attempts to register component ${e}.`),!1;Yo.set(e,n);for(const t of ss.values())Ml(t,n);for(const t of ny.values())Ml(t,n);return!0}function Ut(n,e){const t=n.container.getProvider("heartbeat").getImmediate({optional:!0});return t&&t.triggerHeartbeat(),n.container.getProvider(e)}function Je(n){return n==null?!1:n.settings!==void 0}/**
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
 */const ry={"no-app":"No Firebase App '{$appName}' has been created - call initializeApp() first","bad-app-name":"Illegal App name: '{$appName}'","duplicate-app":"Firebase App named '{$appName}' already exists with different options or config","app-deleted":"Firebase App named '{$appName}' already deleted","server-app-deleted":"Firebase Server App has been deleted","no-options":"Need to provide options, when not being deployed to hosting via source.","invalid-app-argument":"firebase.{$appName}() takes either no argument or a Firebase App instance.","invalid-log-argument":"First argument to `onLog` must be null or a function.","idb-open":"Error thrown when opening IndexedDB. Original error: {$originalErrorMessage}.","idb-get":"Error thrown when reading from IndexedDB. Original error: {$originalErrorMessage}.","idb-set":"Error thrown when writing to IndexedDB. Original error: {$originalErrorMessage}.","idb-delete":"Error thrown when deleting from IndexedDB. Original error: {$originalErrorMessage}.","finalization-registry-not-supported":"FirebaseServerApp deleteOnDeref field defined but the JS runtime does not support FinalizationRegistry.","invalid-server-app-environment":"FirebaseServerApp is not for use in browser environments."},sn=new _n("app","Firebase",ry);/**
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
 */class sy{constructor(e,t,r){this._isDeleted=!1,this._options={...e},this._config={...t},this._name=t.name,this._automaticDataCollectionEnabled=t.automaticDataCollectionEnabled,this._container=r,this.container.addComponent(new Qe("app",()=>this,"PUBLIC"))}get automaticDataCollectionEnabled(){return this.checkDestroyed(),this._automaticDataCollectionEnabled}set automaticDataCollectionEnabled(e){this.checkDestroyed(),this._automaticDataCollectionEnabled=e}get name(){return this.checkDestroyed(),this._name}get options(){return this.checkDestroyed(),this._options}get config(){return this.checkDestroyed(),this._config}get container(){return this._container}get isDeleted(){return this._isDeleted}set isDeleted(e){this._isDeleted=e}checkDestroyed(){if(this.isDeleted)throw sn.create("app-deleted",{appName:this._name})}}/**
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
 */const Ln=ey;function Gh(n,e={}){let t=n;typeof e!="object"&&(e={name:e});const r={name:Jo,automaticDataCollectionEnabled:!0,...e},s=r.name;if(typeof s!="string"||!s)throw sn.create("bad-app-name",{appName:String(s)});if(t||(t=Uh()),!t)throw sn.create("no-options");const i=ss.get(s);if(i){if(cn(t,i.options)&&cn(r,i.config))return i;throw sn.create("duplicate-app",{appName:s})}const a=new hg(s);for(const u of Yo.values())a.addComponent(u);const c=new sy(t,r,a);return ss.set(s,c),c}function vs(n=Jo){const e=ss.get(n);if(!e&&n===Jo&&Uh())return Gh();if(!e)throw sn.create("no-app",{appName:n});return e}function iy(){return Array.from(ss.values())}function $e(n,e,t){let r=ty[n]??n;t&&(r+=`-${t}`);const s=r.match(/\s|\//),i=e.match(/\s|\//);if(s||i){const a=[`Unable to register library "${r}" with version "${e}":`];s&&a.push(`library name "${r}" contains illegal characters (whitespace or "/")`),s&&i&&a.push("and"),i&&a.push(`version name "${e}" contains illegal characters (whitespace or "/")`),Mt.warn(a.join(" "));return}et(new Qe(`${r}-version`,()=>({library:r,version:e}),"VERSION"))}/**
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
 */const oy="firebase-heartbeat-database",ay=1,is="firebase-heartbeat-store";let ko=null;function Kh(){return ko||(ko=Wh(oy,ay,{upgrade:(n,e)=>{switch(e){case 0:try{n.createObjectStore(is)}catch{}}}}).catch(n=>{throw sn.create("idb-open",{originalErrorMessage:n.message})})),ko}async function cy(n){try{const t=(await Kh()).transaction(is),r=await t.objectStore(is).get(Jh(n));return await t.done,r}catch(e){if(e instanceof at)Mt.warn(e.message);else{const t=sn.create("idb-get",{originalErrorMessage:e?.message});Mt.warn(t.message)}}}async function Vl(n,e){try{const r=(await Kh()).transaction(is,"readwrite");await r.objectStore(is).put(e,Jh(n)),await r.done}catch(t){if(t instanceof at)Mt.warn(t.message);else{const r=sn.create("idb-set",{originalErrorMessage:t?.message});Mt.warn(r.message)}}}function Jh(n){return`${n.name}!${n.options.appId}`}/**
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
 */const ly=1024,uy=30;class hy{constructor(e){this.container=e,this._heartbeatsCache=null;const t=this.container.getProvider("app").getImmediate();this._storage=new fy(t),this._heartbeatsCachePromise=this._storage.read().then(r=>(this._heartbeatsCache=r,r))}async triggerHeartbeat(){try{const t=this.container.getProvider("platform-logger").getImmediate().getPlatformInfoString(),r=Ll();if(this._heartbeatsCache?.heartbeats==null&&(this._heartbeatsCache=await this._heartbeatsCachePromise,this._heartbeatsCache?.heartbeats==null)||this._heartbeatsCache.lastSentHeartbeatDate===r||this._heartbeatsCache.heartbeats.some(s=>s.date===r))return;if(this._heartbeatsCache.heartbeats.push({date:r,agent:t}),this._heartbeatsCache.heartbeats.length>uy){const s=py(this._heartbeatsCache.heartbeats);this._heartbeatsCache.heartbeats.splice(s,1)}return this._storage.overwrite(this._heartbeatsCache)}catch(e){Mt.warn(e)}}async getHeartbeatsHeader(){try{if(this._heartbeatsCache===null&&await this._heartbeatsCachePromise,this._heartbeatsCache?.heartbeats==null||this._heartbeatsCache.heartbeats.length===0)return"";const e=Ll(),{heartbeatsToSend:t,unsentEntries:r}=dy(this._heartbeatsCache.heartbeats),s=di(JSON.stringify({version:2,heartbeats:t}));return this._heartbeatsCache.lastSentHeartbeatDate=e,r.length>0?(this._heartbeatsCache.heartbeats=r,await this._storage.overwrite(this._heartbeatsCache)):(this._heartbeatsCache.heartbeats=[],this._storage.overwrite(this._heartbeatsCache)),s}catch(e){return Mt.warn(e),""}}}function Ll(){return new Date().toISOString().substring(0,10)}function dy(n,e=ly){const t=[];let r=n.slice();for(const s of n){const i=t.find(a=>a.agent===s.agent);if(i){if(i.dates.push(s.date),xl(t)>e){i.dates.pop();break}}else if(t.push({agent:s.agent,dates:[s.date]}),xl(t)>e){t.pop();break}r=r.slice(1)}return{heartbeatsToSend:t,unsentEntries:r}}class fy{constructor(e){this.app=e,this._canUseIndexedDBPromise=this.runIndexedDBEnvironmentCheck()}async runIndexedDBEnvironmentCheck(){return Bi()?zh().then(()=>!0).catch(()=>!1):!1}async read(){if(await this._canUseIndexedDBPromise){const t=await cy(this.app);return t?.heartbeats?t:{heartbeats:[]}}else return{heartbeats:[]}}async overwrite(e){if(await this._canUseIndexedDBPromise){const r=await this.read();return Vl(this.app,{lastSentHeartbeatDate:e.lastSentHeartbeatDate??r.lastSentHeartbeatDate,heartbeats:e.heartbeats})}else return}async add(e){if(await this._canUseIndexedDBPromise){const r=await this.read();return Vl(this.app,{lastSentHeartbeatDate:e.lastSentHeartbeatDate??r.lastSentHeartbeatDate,heartbeats:[...r.heartbeats,...e.heartbeats]})}else return}}function xl(n){return di(JSON.stringify({version:2,heartbeats:n})).length}function py(n){if(n.length===0)return-1;let e=0,t=n[0].date;for(let r=1;r<n.length;r++)n[r].date<t&&(t=n[r].date,e=r);return e}/**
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
 */function my(n){et(new Qe("platform-logger",e=>new Ag(e),"PRIVATE")),et(new Qe("heartbeat",e=>new hy(e),"PRIVATE")),$e(Ko,Ol,n),$e(Ko,Ol,"esm2020"),$e("fire-js","")}my("");var gy="firebase",yy="12.13.0";/**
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
 */$e(gy,yy,"app");function Yh(){return{"dependent-sdk-initialized-before-auth":"Another Firebase SDK was initialized and is trying to use Auth before Auth is initialized. Please be sure to call `initializeAuth` or `getAuth` before starting any other Firebase SDK."}}const _y=Yh,Qh=new _n("auth","Firebase",Yh());/**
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
 */const fi=new ws("@firebase/auth");function wy(n,...e){fi.logLevel<=ae.WARN&&fi.warn(`Auth (${Ln}): ${n}`,...e)}function Qs(n,...e){fi.logLevel<=ae.ERROR&&fi.error(`Auth (${Ln}): ${n}`,...e)}/**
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
 */function ot(n,...e){throw Ra(n,...e)}function dt(n,...e){return Ra(n,...e)}function ka(n,e,t){const r={..._y(),[e]:t};return new _n("auth","Firebase",r).create(e,{appName:n.name})}function Nt(n){return ka(n,"operation-not-supported-in-this-environment","Operations that alter the current user are not supported in conjunction with FirebaseServerApp")}function vy(n,e,t){const r=t;if(!(e instanceof r))throw r.name!==e.constructor.name&&ot(n,"argument-error"),ka(n,"argument-error",`Type of ${e.constructor.name} does not match expected instance.Did you pass a reference from a different Auth SDK?`)}function Ra(n,...e){if(typeof n!="string"){const t=e[0],r=[...e.slice(1)];return r[0]&&(r[0].appName=n.name),n._errorFactory.create(t,...r)}return Qh.create(n,...e)}function Q(n,e,...t){if(!n)throw Ra(e,...t)}function Ct(n){const e="INTERNAL ASSERTION FAILED: "+n;throw Qs(e),new Error(e)}function Vt(n,e){n||Ct(e)}/**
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
 */function Qo(){return typeof self<"u"&&self.location?.href||""}function Ey(){return Fl()==="http:"||Fl()==="https:"}function Fl(){return typeof self<"u"&&self.location?.protocol||null}/**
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
 */function Iy(){return typeof navigator<"u"&&navigator&&"onLine"in navigator&&typeof navigator.onLine=="boolean"&&(Ey()||Bh()||"connection"in navigator)?navigator.onLine:!0}function Ty(){if(typeof navigator>"u")return null;const n=navigator;return n.languages&&n.languages[0]||n.language||null}/**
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
 */class Es{constructor(e,t){this.shortDelay=e,this.longDelay=t,Vt(t>e,"Short delay should be less than long delay!"),this.isMobile=qm()||Gm()}get(){return Iy()?this.isMobile?this.longDelay:this.shortDelay:Math.min(5e3,this.shortDelay)}}/**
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
 */function Ca(n,e){Vt(n.emulator,"Emulator should always be set here");const{url:t}=n.emulator;return e?`${t}${e.startsWith("/")?e.slice(1):e}`:t}/**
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
 */class Xh{static initialize(e,t,r){this.fetchImpl=e,t&&(this.headersImpl=t),r&&(this.responseImpl=r)}static fetch(){if(this.fetchImpl)return this.fetchImpl;if(typeof self<"u"&&"fetch"in self)return self.fetch;if(typeof globalThis<"u"&&globalThis.fetch)return globalThis.fetch;if(typeof fetch<"u")return fetch;Ct("Could not find fetch implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static headers(){if(this.headersImpl)return this.headersImpl;if(typeof self<"u"&&"Headers"in self)return self.Headers;if(typeof globalThis<"u"&&globalThis.Headers)return globalThis.Headers;if(typeof Headers<"u")return Headers;Ct("Could not find Headers implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static response(){if(this.responseImpl)return this.responseImpl;if(typeof self<"u"&&"Response"in self)return self.Response;if(typeof globalThis<"u"&&globalThis.Response)return globalThis.Response;if(typeof Response<"u")return Response;Ct("Could not find Response implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}}/**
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
 */const Sy={CREDENTIAL_MISMATCH:"custom-token-mismatch",MISSING_CUSTOM_TOKEN:"internal-error",INVALID_IDENTIFIER:"invalid-email",MISSING_CONTINUE_URI:"internal-error",INVALID_PASSWORD:"wrong-password",MISSING_PASSWORD:"missing-password",INVALID_LOGIN_CREDENTIALS:"invalid-credential",EMAIL_EXISTS:"email-already-in-use",PASSWORD_LOGIN_DISABLED:"operation-not-allowed",INVALID_IDP_RESPONSE:"invalid-credential",INVALID_PENDING_TOKEN:"invalid-credential",FEDERATED_USER_ID_ALREADY_LINKED:"credential-already-in-use",MISSING_REQ_TYPE:"internal-error",EMAIL_NOT_FOUND:"user-not-found",RESET_PASSWORD_EXCEED_LIMIT:"too-many-requests",EXPIRED_OOB_CODE:"expired-action-code",INVALID_OOB_CODE:"invalid-action-code",MISSING_OOB_CODE:"internal-error",CREDENTIAL_TOO_OLD_LOGIN_AGAIN:"requires-recent-login",INVALID_ID_TOKEN:"invalid-user-token",TOKEN_EXPIRED:"user-token-expired",USER_NOT_FOUND:"user-token-expired",TOO_MANY_ATTEMPTS_TRY_LATER:"too-many-requests",PASSWORD_DOES_NOT_MEET_REQUIREMENTS:"password-does-not-meet-requirements",INVALID_CODE:"invalid-verification-code",INVALID_SESSION_INFO:"invalid-verification-id",INVALID_TEMPORARY_PROOF:"invalid-credential",MISSING_SESSION_INFO:"missing-verification-id",SESSION_EXPIRED:"code-expired",MISSING_ANDROID_PACKAGE_NAME:"missing-android-pkg-name",UNAUTHORIZED_DOMAIN:"unauthorized-continue-uri",INVALID_OAUTH_CLIENT_ID:"invalid-oauth-client-id",ADMIN_ONLY_OPERATION:"admin-restricted-operation",INVALID_MFA_PENDING_CREDENTIAL:"invalid-multi-factor-session",MFA_ENROLLMENT_NOT_FOUND:"multi-factor-info-not-found",MISSING_MFA_ENROLLMENT_ID:"missing-multi-factor-info",MISSING_MFA_PENDING_CREDENTIAL:"missing-multi-factor-session",SECOND_FACTOR_EXISTS:"second-factor-already-in-use",SECOND_FACTOR_LIMIT_EXCEEDED:"maximum-second-factor-count-exceeded",BLOCKING_FUNCTION_ERROR_RESPONSE:"internal-error",RECAPTCHA_NOT_ENABLED:"recaptcha-not-enabled",MISSING_RECAPTCHA_TOKEN:"missing-recaptcha-token",INVALID_RECAPTCHA_TOKEN:"invalid-recaptcha-token",INVALID_RECAPTCHA_ACTION:"invalid-recaptcha-action",MISSING_CLIENT_TYPE:"missing-client-type",MISSING_RECAPTCHA_VERSION:"missing-recaptcha-version",INVALID_RECAPTCHA_VERSION:"invalid-recaptcha-version",INVALID_REQ_TYPE:"invalid-req-type"};/**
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
 */const by=["/v1/accounts:signInWithCustomToken","/v1/accounts:signInWithEmailLink","/v1/accounts:signInWithIdp","/v1/accounts:signInWithPassword","/v1/accounts:signInWithPhoneNumber","/v1/token"],Ay=new Es(3e4,6e4);function $t(n,e){return n.tenantId&&!e.tenantId?{...e,tenantId:n.tenantId}:e}async function At(n,e,t,r,s={}){return Zh(n,s,async()=>{let i={},a={};r&&(e==="GET"?a=r:i={body:JSON.stringify(r)});const c=ys({key:n.config.apiKey,...a}).slice(1),u=await n._getAdditionalHeaders();u["Content-Type"]="application/json",n.languageCode&&(u["X-Firebase-Locale"]=n.languageCode);const h={method:e,headers:u,...i};return Wm()||(h.referrerPolicy="no-referrer"),n.emulatorConfig&&_s(n.emulatorConfig.host)&&(h.credentials="include"),Xh.fetch()(await ed(n,n.config.apiHost,t,c),h)})}async function Zh(n,e,t){n._canInitEmulator=!1;const r={...Sy,...e};try{const s=new Ry(n),i=await Promise.race([t(),s.promise]);s.clearNetworkTimeout();const a=await i.json();if("needConfirmation"in a)throw Bs(n,"account-exists-with-different-credential",a);if(i.ok&&!("errorMessage"in a))return a;{const c=i.ok?a.errorMessage:a.error.message,[u,h]=c.split(" : ");if(u==="FEDERATED_USER_ID_ALREADY_LINKED")throw Bs(n,"credential-already-in-use",a);if(u==="EMAIL_EXISTS")throw Bs(n,"email-already-in-use",a);if(u==="USER_DISABLED")throw Bs(n,"user-disabled",a);const f=r[u]||u.toLowerCase().replace(/[_\s]+/g,"-");if(h)throw ka(n,f,h);ot(n,f)}}catch(s){if(s instanceof at)throw s;ot(n,"network-request-failed",{message:String(s)})}}async function Is(n,e,t,r,s={}){const i=await At(n,e,t,r,s);return"mfaPendingCredential"in i&&ot(n,"multi-factor-auth-required",{_serverResponse:i}),i}async function ed(n,e,t,r){const s=`${e}${t}?${r}`,i=n,a=i.config.emulator?Ca(n.config,s):`${n.config.apiScheme}://${s}`;return by.includes(t)&&(await i._persistenceManagerAvailable,i._getPersistenceType()==="COOKIE")?i._getPersistence()._getFinalTarget(a).toString():a}function ky(n){switch(n){case"ENFORCE":return"ENFORCE";case"AUDIT":return"AUDIT";case"OFF":return"OFF";default:return"ENFORCEMENT_STATE_UNSPECIFIED"}}class Ry{clearNetworkTimeout(){clearTimeout(this.timer)}constructor(e){this.auth=e,this.timer=null,this.promise=new Promise((t,r)=>{this.timer=setTimeout(()=>r(dt(this.auth,"network-request-failed")),Ay.get())})}}function Bs(n,e,t){const r={appName:n.name};t.email&&(r.email=t.email),t.phoneNumber&&(r.phoneNumber=t.phoneNumber);const s=dt(n,e,r);return s.customData._tokenResponse=t,s}function Ul(n){return n!==void 0&&n.enterprise!==void 0}class Cy{constructor(e){if(this.siteKey="",this.recaptchaEnforcementState=[],e.recaptchaKey===void 0)throw new Error("recaptchaKey undefined");this.siteKey=e.recaptchaKey.split("/")[3],this.recaptchaEnforcementState=e.recaptchaEnforcementState}getProviderEnforcementState(e){if(!this.recaptchaEnforcementState||this.recaptchaEnforcementState.length===0)return null;for(const t of this.recaptchaEnforcementState)if(t.provider&&t.provider===e)return ky(t.enforcementState);return null}isProviderEnabled(e){return this.getProviderEnforcementState(e)==="ENFORCE"||this.getProviderEnforcementState(e)==="AUDIT"}isAnyProviderEnabled(){return this.isProviderEnabled("EMAIL_PASSWORD_PROVIDER")||this.isProviderEnabled("PHONE_PROVIDER")}}async function Py(n,e){return At(n,"GET","/v2/recaptchaConfig",$t(n,e))}/**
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
 */async function Dy(n,e){return At(n,"POST","/v1/accounts:delete",e)}async function pi(n,e){return At(n,"POST","/v1/accounts:lookup",e)}/**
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
 */function Jr(n){if(n)try{const e=new Date(Number(n));if(!isNaN(e.getTime()))return e.toUTCString()}catch{}}async function Ny(n,e=!1){const t=Re(n),r=await t.getIdToken(e),s=Pa(r);Q(s&&s.exp&&s.auth_time&&s.iat,t.auth,"internal-error");const i=typeof s.firebase=="object"?s.firebase:void 0,a=i?.sign_in_provider;return{claims:s,token:r,authTime:Jr(Ro(s.auth_time)),issuedAtTime:Jr(Ro(s.iat)),expirationTime:Jr(Ro(s.exp)),signInProvider:a||null,signInSecondFactor:i?.sign_in_second_factor||null}}function Ro(n){return Number(n)*1e3}function Pa(n){const[e,t,r]=n.split(".");if(e===void 0||t===void 0||r===void 0)return Qs("JWT malformed, contained fewer than 3 sections"),null;try{const s=Lh(t);return s?JSON.parse(s):(Qs("Failed to decode base64 JWT payload"),null)}catch(s){return Qs("Caught error parsing JWT payload as JSON",s?.toString()),null}}function $l(n){const e=Pa(n);return Q(e,"internal-error"),Q(typeof e.exp<"u","internal-error"),Q(typeof e.iat<"u","internal-error"),Number(e.exp)-Number(e.iat)}/**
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
 */async function ar(n,e,t=!1){if(t)return e;try{return await e}catch(r){throw r instanceof at&&Oy(r)&&n.auth.currentUser===n&&await n.auth.signOut(),r}}function Oy({code:n}){return n==="auth/user-disabled"||n==="auth/user-token-expired"}/**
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
 */class My{constructor(e){this.user=e,this.isRunning=!1,this.timerId=null,this.errorBackoff=3e4}_start(){this.isRunning||(this.isRunning=!0,this.schedule())}_stop(){this.isRunning&&(this.isRunning=!1,this.timerId!==null&&clearTimeout(this.timerId))}getInterval(e){if(e){const t=this.errorBackoff;return this.errorBackoff=Math.min(this.errorBackoff*2,96e4),t}else{this.errorBackoff=3e4;const r=(this.user.stsTokenManager.expirationTime??0)-Date.now()-3e5;return Math.max(0,r)}}schedule(e=!1){if(!this.isRunning)return;const t=this.getInterval(e);this.timerId=setTimeout(async()=>{await this.iteration()},t)}async iteration(){try{await this.user.getIdToken(!0)}catch(e){e?.code==="auth/network-request-failed"&&this.schedule(!0);return}this.schedule()}}/**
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
 */class Xo{constructor(e,t){this.createdAt=e,this.lastLoginAt=t,this._initializeTime()}_initializeTime(){this.lastSignInTime=Jr(this.lastLoginAt),this.creationTime=Jr(this.createdAt)}_copy(e){this.createdAt=e.createdAt,this.lastLoginAt=e.lastLoginAt,this._initializeTime()}toJSON(){return{createdAt:this.createdAt,lastLoginAt:this.lastLoginAt}}}/**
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
 */async function mi(n){const e=n.auth,t=await n.getIdToken(),r=await ar(n,pi(e,{idToken:t}));Q(r?.users.length,e,"internal-error");const s=r.users[0];n._notifyReloadListener(s);const i=s.providerUserInfo?.length?td(s.providerUserInfo):[],a=Ly(n.providerData,i),c=n.isAnonymous,u=!(n.email&&s.passwordHash)&&!a?.length,h=c?u:!1,f={uid:s.localId,displayName:s.displayName||null,photoURL:s.photoUrl||null,email:s.email||null,emailVerified:s.emailVerified||!1,phoneNumber:s.phoneNumber||null,tenantId:s.tenantId||null,providerData:a,metadata:new Xo(s.createdAt,s.lastLoginAt),isAnonymous:h};Object.assign(n,f)}async function Vy(n){const e=Re(n);await mi(e),await e.auth._persistUserIfCurrent(e),e.auth._notifyListenersIfCurrent(e)}function Ly(n,e){return[...n.filter(r=>!e.some(s=>s.providerId===r.providerId)),...e]}function td(n){return n.map(({providerId:e,...t})=>({providerId:e,uid:t.rawId||"",displayName:t.displayName||null,email:t.email||null,phoneNumber:t.phoneNumber||null,photoURL:t.photoUrl||null}))}/**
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
 */async function xy(n,e){const t=await Zh(n,{},async()=>{const r=ys({grant_type:"refresh_token",refresh_token:e}).slice(1),{tokenApiHost:s,apiKey:i}=n.config,a=await ed(n,s,"/v1/token",`key=${i}`),c=await n._getAdditionalHeaders();c["Content-Type"]="application/x-www-form-urlencoded";const u={method:"POST",headers:c,body:r};return n.emulatorConfig&&_s(n.emulatorConfig.host)&&(u.credentials="include"),Xh.fetch()(a,u)});return{accessToken:t.access_token,expiresIn:t.expires_in,refreshToken:t.refresh_token}}async function Fy(n,e){return At(n,"POST","/v2/accounts:revokeToken",$t(n,e))}/**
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
 */class Zn{constructor(){this.refreshToken=null,this.accessToken=null,this.expirationTime=null}get isExpired(){return!this.expirationTime||Date.now()>this.expirationTime-3e4}updateFromServerResponse(e){Q(e.idToken,"internal-error"),Q(typeof e.idToken<"u","internal-error"),Q(typeof e.refreshToken<"u","internal-error");const t="expiresIn"in e&&typeof e.expiresIn<"u"?Number(e.expiresIn):$l(e.idToken);this.updateTokensAndExpiration(e.idToken,e.refreshToken,t)}updateFromIdToken(e){Q(e.length!==0,"internal-error");const t=$l(e);this.updateTokensAndExpiration(e,null,t)}async getToken(e,t=!1){return!t&&this.accessToken&&!this.isExpired?this.accessToken:(Q(this.refreshToken,e,"user-token-expired"),this.refreshToken?(await this.refresh(e,this.refreshToken),this.accessToken):null)}clearRefreshToken(){this.refreshToken=null}async refresh(e,t){const{accessToken:r,refreshToken:s,expiresIn:i}=await xy(e,t);this.updateTokensAndExpiration(r,s,Number(i))}updateTokensAndExpiration(e,t,r){this.refreshToken=t||null,this.accessToken=e||null,this.expirationTime=Date.now()+r*1e3}static fromJSON(e,t){const{refreshToken:r,accessToken:s,expirationTime:i}=t,a=new Zn;return r&&(Q(typeof r=="string","internal-error",{appName:e}),a.refreshToken=r),s&&(Q(typeof s=="string","internal-error",{appName:e}),a.accessToken=s),i&&(Q(typeof i=="number","internal-error",{appName:e}),a.expirationTime=i),a}toJSON(){return{refreshToken:this.refreshToken,accessToken:this.accessToken,expirationTime:this.expirationTime}}_assign(e){this.accessToken=e.accessToken,this.refreshToken=e.refreshToken,this.expirationTime=e.expirationTime}_clone(){return Object.assign(new Zn,this.toJSON())}_performRefresh(){return Ct("not implemented")}}/**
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
 */function Yt(n,e){Q(typeof n=="string"||typeof n>"u","internal-error",{appName:e})}class lt{constructor({uid:e,auth:t,stsTokenManager:r,...s}){this.providerId="firebase",this.proactiveRefresh=new My(this),this.reloadUserInfo=null,this.reloadListener=null,this.uid=e,this.auth=t,this.stsTokenManager=r,this.accessToken=r.accessToken,this.displayName=s.displayName||null,this.email=s.email||null,this.emailVerified=s.emailVerified||!1,this.phoneNumber=s.phoneNumber||null,this.photoURL=s.photoURL||null,this.isAnonymous=s.isAnonymous||!1,this.tenantId=s.tenantId||null,this.providerData=s.providerData?[...s.providerData]:[],this.metadata=new Xo(s.createdAt||void 0,s.lastLoginAt||void 0)}async getIdToken(e){const t=await ar(this,this.stsTokenManager.getToken(this.auth,e));return Q(t,this.auth,"internal-error"),this.accessToken!==t&&(this.accessToken=t,await this.auth._persistUserIfCurrent(this),this.auth._notifyListenersIfCurrent(this)),t}getIdTokenResult(e){return Ny(this,e)}reload(){return Vy(this)}_assign(e){this!==e&&(Q(this.uid===e.uid,this.auth,"internal-error"),this.displayName=e.displayName,this.photoURL=e.photoURL,this.email=e.email,this.emailVerified=e.emailVerified,this.phoneNumber=e.phoneNumber,this.isAnonymous=e.isAnonymous,this.tenantId=e.tenantId,this.providerData=e.providerData.map(t=>({...t})),this.metadata._copy(e.metadata),this.stsTokenManager._assign(e.stsTokenManager))}_clone(e){const t=new lt({...this,auth:e,stsTokenManager:this.stsTokenManager._clone()});return t.metadata._copy(this.metadata),t}_onReload(e){Q(!this.reloadListener,this.auth,"internal-error"),this.reloadListener=e,this.reloadUserInfo&&(this._notifyReloadListener(this.reloadUserInfo),this.reloadUserInfo=null)}_notifyReloadListener(e){this.reloadListener?this.reloadListener(e):this.reloadUserInfo=e}_startProactiveRefresh(){this.proactiveRefresh._start()}_stopProactiveRefresh(){this.proactiveRefresh._stop()}async _updateTokensIfNecessary(e,t=!1){let r=!1;e.idToken&&e.idToken!==this.stsTokenManager.accessToken&&(this.stsTokenManager.updateFromServerResponse(e),r=!0),t&&await mi(this),await this.auth._persistUserIfCurrent(this),r&&this.auth._notifyListenersIfCurrent(this)}async delete(){if(Je(this.auth.app))return Promise.reject(Nt(this.auth));const e=await this.getIdToken();return await ar(this,Dy(this.auth,{idToken:e})),this.stsTokenManager.clearRefreshToken(),this.auth.signOut()}toJSON(){return{uid:this.uid,email:this.email||void 0,emailVerified:this.emailVerified,displayName:this.displayName||void 0,isAnonymous:this.isAnonymous,photoURL:this.photoURL||void 0,phoneNumber:this.phoneNumber||void 0,tenantId:this.tenantId||void 0,providerData:this.providerData.map(e=>({...e})),stsTokenManager:this.stsTokenManager.toJSON(),_redirectEventId:this._redirectEventId,...this.metadata.toJSON(),apiKey:this.auth.config.apiKey,appName:this.auth.name}}get refreshToken(){return this.stsTokenManager.refreshToken||""}static _fromJSON(e,t){const r=t.displayName??void 0,s=t.email??void 0,i=t.phoneNumber??void 0,a=t.photoURL??void 0,c=t.tenantId??void 0,u=t._redirectEventId??void 0,h=t.createdAt??void 0,f=t.lastLoginAt??void 0,{uid:y,emailVerified:I,isAnonymous:A,providerData:C,stsTokenManager:P}=t;Q(y&&P,e,"internal-error");const S=Zn.fromJSON(this.name,P);Q(typeof y=="string",e,"internal-error"),Yt(r,e.name),Yt(s,e.name),Q(typeof I=="boolean",e,"internal-error"),Q(typeof A=="boolean",e,"internal-error"),Yt(i,e.name),Yt(a,e.name),Yt(c,e.name),Yt(u,e.name),Yt(h,e.name),Yt(f,e.name);const M=new lt({uid:y,auth:e,email:s,emailVerified:I,displayName:r,isAnonymous:A,photoURL:a,phoneNumber:i,tenantId:c,stsTokenManager:S,createdAt:h,lastLoginAt:f});return C&&Array.isArray(C)&&(M.providerData=C.map(U=>({...U}))),u&&(M._redirectEventId=u),M}static async _fromIdTokenResponse(e,t,r=!1){const s=new Zn;s.updateFromServerResponse(t);const i=new lt({uid:t.localId,auth:e,stsTokenManager:s,isAnonymous:r});return await mi(i),i}static async _fromGetAccountInfoResponse(e,t,r){const s=t.users[0];Q(s.localId!==void 0,"internal-error");const i=s.providerUserInfo!==void 0?td(s.providerUserInfo):[],a=!(s.email&&s.passwordHash)&&!i?.length,c=new Zn;c.updateFromIdToken(r);const u=new lt({uid:s.localId,auth:e,stsTokenManager:c,isAnonymous:a}),h={uid:s.localId,displayName:s.displayName||null,photoURL:s.photoUrl||null,email:s.email||null,emailVerified:s.emailVerified||!1,phoneNumber:s.phoneNumber||null,tenantId:s.tenantId||null,providerData:i,metadata:new Xo(s.createdAt,s.lastLoginAt),isAnonymous:!(s.email&&s.passwordHash)&&!i?.length};return Object.assign(u,h),u}}/**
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
 */const Bl=new Map;function Pt(n){Vt(n instanceof Function,"Expected a class definition");let e=Bl.get(n);return e?(Vt(e instanceof n,"Instance stored in cache mismatched with class"),e):(e=new n,Bl.set(n,e),e)}/**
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
 */class nd{constructor(){this.type="NONE",this.storage={}}async _isAvailable(){return!0}async _set(e,t){this.storage[e]=t}async _get(e){const t=this.storage[e];return t===void 0?null:t}async _remove(e){delete this.storage[e]}_addListener(e,t){}_removeListener(e,t){}}nd.type="NONE";const zl=nd;/**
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
 */function Xs(n,e,t){return`firebase:${n}:${e}:${t}`}class er{constructor(e,t,r){this.persistence=e,this.auth=t,this.userKey=r;const{config:s,name:i}=this.auth;this.fullUserKey=Xs(this.userKey,s.apiKey,i),this.fullPersistenceKey=Xs("persistence",s.apiKey,i),this.boundEventHandler=t._onStorageEvent.bind(t),this.persistence._addListener(this.fullUserKey,this.boundEventHandler)}setCurrentUser(e){return this.persistence._set(this.fullUserKey,e.toJSON())}async getCurrentUser(){const e=await this.persistence._get(this.fullUserKey);if(!e)return null;if(typeof e=="string"){const t=await pi(this.auth,{idToken:e}).catch(()=>{});return t?lt._fromGetAccountInfoResponse(this.auth,t,e):null}return lt._fromJSON(this.auth,e)}removeCurrentUser(){return this.persistence._remove(this.fullUserKey)}savePersistenceForRedirect(){return this.persistence._set(this.fullPersistenceKey,this.persistence.type)}async setPersistence(e){if(this.persistence===e)return;const t=await this.getCurrentUser();if(await this.removeCurrentUser(),this.persistence=e,t)return this.setCurrentUser(t)}delete(){this.persistence._removeListener(this.fullUserKey,this.boundEventHandler)}static async create(e,t,r="authUser"){if(!t.length)return new er(Pt(zl),e,r);const s=(await Promise.all(t.map(async h=>{if(await h._isAvailable())return h}))).filter(h=>h);let i=s[0]||Pt(zl);const a=Xs(r,e.config.apiKey,e.name);let c=null;for(const h of t)try{const f=await h._get(a);if(f){let y;if(typeof f=="string"){const I=await pi(e,{idToken:f}).catch(()=>{});if(!I)break;y=await lt._fromGetAccountInfoResponse(e,I,f)}else y=lt._fromJSON(e,f);h!==i&&(c=y),i=h;break}}catch{}const u=s.filter(h=>h._shouldAllowMigration);return!i._shouldAllowMigration||!u.length?new er(i,e,r):(i=u[0],c&&await i._set(a,c.toJSON()),await Promise.all(t.map(async h=>{if(h!==i)try{await h._remove(a)}catch{}})),new er(i,e,r))}}/**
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
 */function jl(n){const e=n.toLowerCase();if(e.includes("opera/")||e.includes("opr/")||e.includes("opios/"))return"Opera";if(od(e))return"IEMobile";if(e.includes("msie")||e.includes("trident/"))return"IE";if(e.includes("edge/"))return"Edge";if(rd(e))return"Firefox";if(e.includes("silk/"))return"Silk";if(cd(e))return"Blackberry";if(ld(e))return"Webos";if(sd(e))return"Safari";if((e.includes("chrome/")||id(e))&&!e.includes("edge/"))return"Chrome";if(ad(e))return"Android";{const t=/([a-zA-Z\d\.]+)\/[a-zA-Z\d\.]*$/,r=n.match(t);if(r?.length===2)return r[1]}return"Other"}function rd(n=Ge()){return/firefox\//i.test(n)}function sd(n=Ge()){const e=n.toLowerCase();return e.includes("safari/")&&!e.includes("chrome/")&&!e.includes("crios/")&&!e.includes("android")}function id(n=Ge()){return/crios\//i.test(n)}function od(n=Ge()){return/iemobile/i.test(n)}function ad(n=Ge()){return/android/i.test(n)}function cd(n=Ge()){return/blackberry/i.test(n)}function ld(n=Ge()){return/webos/i.test(n)}function Da(n=Ge()){return/iphone|ipad|ipod/i.test(n)||/macintosh/i.test(n)&&/mobile/i.test(n)}function Uy(n=Ge()){return Da(n)&&!!window.navigator?.standalone}function $y(){return Km()&&document.documentMode===10}function ud(n=Ge()){return Da(n)||ad(n)||ld(n)||cd(n)||/windows phone/i.test(n)||od(n)}/**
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
 */function hd(n,e=[]){let t;switch(n){case"Browser":t=jl(Ge());break;case"Worker":t=`${jl(Ge())}-${n}`;break;default:t=n}const r=e.length?e.join(","):"FirebaseCore-web";return`${t}/JsCore/${Ln}/${r}`}/**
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
 */class By{constructor(e){this.auth=e,this.queue=[]}pushCallback(e,t){const r=i=>new Promise((a,c)=>{try{const u=e(i);a(u)}catch(u){c(u)}});r.onAbort=t,this.queue.push(r);const s=this.queue.length-1;return()=>{this.queue[s]=()=>Promise.resolve()}}async runMiddleware(e){if(this.auth.currentUser===e)return;const t=[];try{for(const r of this.queue)await r(e),r.onAbort&&t.push(r.onAbort)}catch(r){t.reverse();for(const s of t)try{s()}catch{}throw this.auth._errorFactory.create("login-blocked",{originalMessage:r?.message})}}}/**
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
 */async function zy(n,e={}){return At(n,"GET","/v2/passwordPolicy",$t(n,e))}/**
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
 */const jy=6;class qy{constructor(e){const t=e.customStrengthOptions;this.customStrengthOptions={},this.customStrengthOptions.minPasswordLength=t.minPasswordLength??jy,t.maxPasswordLength&&(this.customStrengthOptions.maxPasswordLength=t.maxPasswordLength),t.containsLowercaseCharacter!==void 0&&(this.customStrengthOptions.containsLowercaseLetter=t.containsLowercaseCharacter),t.containsUppercaseCharacter!==void 0&&(this.customStrengthOptions.containsUppercaseLetter=t.containsUppercaseCharacter),t.containsNumericCharacter!==void 0&&(this.customStrengthOptions.containsNumericCharacter=t.containsNumericCharacter),t.containsNonAlphanumericCharacter!==void 0&&(this.customStrengthOptions.containsNonAlphanumericCharacter=t.containsNonAlphanumericCharacter),this.enforcementState=e.enforcementState,this.enforcementState==="ENFORCEMENT_STATE_UNSPECIFIED"&&(this.enforcementState="OFF"),this.allowedNonAlphanumericCharacters=e.allowedNonAlphanumericCharacters?.join("")??"",this.forceUpgradeOnSignin=e.forceUpgradeOnSignin??!1,this.schemaVersion=e.schemaVersion}validatePassword(e){const t={isValid:!0,passwordPolicy:this};return this.validatePasswordLengthOptions(e,t),this.validatePasswordCharacterOptions(e,t),t.isValid&&(t.isValid=t.meetsMinPasswordLength??!0),t.isValid&&(t.isValid=t.meetsMaxPasswordLength??!0),t.isValid&&(t.isValid=t.containsLowercaseLetter??!0),t.isValid&&(t.isValid=t.containsUppercaseLetter??!0),t.isValid&&(t.isValid=t.containsNumericCharacter??!0),t.isValid&&(t.isValid=t.containsNonAlphanumericCharacter??!0),t}validatePasswordLengthOptions(e,t){const r=this.customStrengthOptions.minPasswordLength,s=this.customStrengthOptions.maxPasswordLength;r&&(t.meetsMinPasswordLength=e.length>=r),s&&(t.meetsMaxPasswordLength=e.length<=s)}validatePasswordCharacterOptions(e,t){this.updatePasswordCharacterOptionsStatuses(t,!1,!1,!1,!1);let r;for(let s=0;s<e.length;s++)r=e.charAt(s),this.updatePasswordCharacterOptionsStatuses(t,r>="a"&&r<="z",r>="A"&&r<="Z",r>="0"&&r<="9",this.allowedNonAlphanumericCharacters.includes(r))}updatePasswordCharacterOptionsStatuses(e,t,r,s,i){this.customStrengthOptions.containsLowercaseLetter&&(e.containsLowercaseLetter||(e.containsLowercaseLetter=t)),this.customStrengthOptions.containsUppercaseLetter&&(e.containsUppercaseLetter||(e.containsUppercaseLetter=r)),this.customStrengthOptions.containsNumericCharacter&&(e.containsNumericCharacter||(e.containsNumericCharacter=s)),this.customStrengthOptions.containsNonAlphanumericCharacter&&(e.containsNonAlphanumericCharacter||(e.containsNonAlphanumericCharacter=i))}}/**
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
 */class Hy{constructor(e,t,r,s){this.app=e,this.heartbeatServiceProvider=t,this.appCheckServiceProvider=r,this.config=s,this.currentUser=null,this.emulatorConfig=null,this.operations=Promise.resolve(),this.authStateSubscription=new ql(this),this.idTokenSubscription=new ql(this),this.beforeStateQueue=new By(this),this.redirectUser=null,this.isProactiveRefreshEnabled=!1,this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION=1,this._canInitEmulator=!0,this._isInitialized=!1,this._deleted=!1,this._initializationPromise=null,this._popupRedirectResolver=null,this._errorFactory=Qh,this._agentRecaptchaConfig=null,this._tenantRecaptchaConfigs={},this._projectPasswordPolicy=null,this._tenantPasswordPolicies={},this._resolvePersistenceManagerAvailable=void 0,this.lastNotifiedUid=void 0,this.languageCode=null,this.tenantId=null,this.settings={appVerificationDisabledForTesting:!1},this.frameworks=[],this.name=e.name,this.clientVersion=s.sdkClientVersion,this._persistenceManagerAvailable=new Promise(i=>this._resolvePersistenceManagerAvailable=i)}_initializeWithPersistence(e,t){return t&&(this._popupRedirectResolver=Pt(t)),this._initializationPromise=this.queue(async()=>{if(!this._deleted&&(this.persistenceManager=await er.create(this,e),this._resolvePersistenceManagerAvailable?.(),!this._deleted)){if(this._popupRedirectResolver?._shouldInitProactively)try{await this._popupRedirectResolver._initialize(this)}catch{}await this.initializeCurrentUser(t),this.lastNotifiedUid=this.currentUser?.uid||null,!this._deleted&&(this._isInitialized=!0)}}),this._initializationPromise}async _onStorageEvent(){if(this._deleted)return;const e=await this.assertedPersistence.getCurrentUser();if(!(!this.currentUser&&!e)){if(this.currentUser&&e&&this.currentUser.uid===e.uid){this._currentUser._assign(e),await this.currentUser.getIdToken();return}await this._updateCurrentUser(e,!0)}}async initializeCurrentUserFromIdToken(e){try{const t=await pi(this,{idToken:e}),r=await lt._fromGetAccountInfoResponse(this,t,e);await this.directlySetCurrentUser(r)}catch{await this.directlySetCurrentUser(null)}}async initializeCurrentUser(e){if(Je(this.app)){const i=this.app.settings.authIdToken;return i?new Promise(a=>{setTimeout(()=>this.initializeCurrentUserFromIdToken(i).then(a,a))}):this.directlySetCurrentUser(null)}const t=await this.assertedPersistence.getCurrentUser();let r=t,s=!1;if(e&&this.config.authDomain){await this.getOrInitRedirectPersistenceManager();const i=this.redirectUser?._redirectEventId,a=r?._redirectEventId,c=await this.tryRedirectSignIn(e);(!i||i===a)&&c?.user&&(r=c.user,s=!0)}if(!r)return this.directlySetCurrentUser(null);if(!r._redirectEventId){if(s)try{await this.beforeStateQueue.runMiddleware(r)}catch(i){r=t,this._popupRedirectResolver._overrideRedirectResult(this,()=>Promise.reject(i))}return r?this.reloadAndSetCurrentUserOrClear(r):this.directlySetCurrentUser(null)}return Q(this._popupRedirectResolver,this,"argument-error"),await this.getOrInitRedirectPersistenceManager(),this.redirectUser&&this.redirectUser._redirectEventId===r._redirectEventId?this.directlySetCurrentUser(r):this.reloadAndSetCurrentUserOrClear(r)}async tryRedirectSignIn(e){let t=null;try{t=await this._popupRedirectResolver._completeRedirectFn(this,e,!0)}catch{await this._setRedirectUser(null)}return t}async reloadAndSetCurrentUserOrClear(e){try{await mi(e)}catch(t){if(t?.code!=="auth/network-request-failed")return this.directlySetCurrentUser(null)}return this.directlySetCurrentUser(e)}useDeviceLanguage(){this.languageCode=Ty()}async _delete(){this._deleted=!0}async updateCurrentUser(e){if(Je(this.app))return Promise.reject(Nt(this));const t=e?Re(e):null;return t&&Q(t.auth.config.apiKey===this.config.apiKey,this,"invalid-user-token"),this._updateCurrentUser(t&&t._clone(this))}async _updateCurrentUser(e,t=!1){if(!this._deleted)return e&&Q(this.tenantId===e.tenantId,this,"tenant-id-mismatch"),t||await this.beforeStateQueue.runMiddleware(e),this.queue(async()=>{await this.directlySetCurrentUser(e),this.notifyAuthListeners()})}async signOut(){return Je(this.app)?Promise.reject(Nt(this)):(await this.beforeStateQueue.runMiddleware(null),(this.redirectPersistenceManager||this._popupRedirectResolver)&&await this._setRedirectUser(null),this._updateCurrentUser(null,!0))}setPersistence(e){return Je(this.app)?Promise.reject(Nt(this)):this.queue(async()=>{await this.assertedPersistence.setPersistence(Pt(e))})}_getRecaptchaConfig(){return this.tenantId==null?this._agentRecaptchaConfig:this._tenantRecaptchaConfigs[this.tenantId]}async validatePassword(e){this._getPasswordPolicyInternal()||await this._updatePasswordPolicy();const t=this._getPasswordPolicyInternal();return t.schemaVersion!==this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION?Promise.reject(this._errorFactory.create("unsupported-password-policy-schema-version",{})):t.validatePassword(e)}_getPasswordPolicyInternal(){return this.tenantId===null?this._projectPasswordPolicy:this._tenantPasswordPolicies[this.tenantId]}async _updatePasswordPolicy(){const e=await zy(this),t=new qy(e);this.tenantId===null?this._projectPasswordPolicy=t:this._tenantPasswordPolicies[this.tenantId]=t}_getPersistenceType(){return this.assertedPersistence.persistence.type}_getPersistence(){return this.assertedPersistence.persistence}_updateErrorMap(e){this._errorFactory=new _n("auth","Firebase",e())}onAuthStateChanged(e,t,r){return this.registerStateListener(this.authStateSubscription,e,t,r)}beforeAuthStateChanged(e,t){return this.beforeStateQueue.pushCallback(e,t)}onIdTokenChanged(e,t,r){return this.registerStateListener(this.idTokenSubscription,e,t,r)}authStateReady(){return new Promise((e,t)=>{if(this.currentUser)e();else{const r=this.onAuthStateChanged(()=>{r(),e()},t)}})}async revokeAccessToken(e){if(this.currentUser){const t=await this.currentUser.getIdToken(),r={providerId:"apple.com",tokenType:"ACCESS_TOKEN",token:e,idToken:t};this.tenantId!=null&&(r.tenantId=this.tenantId),await Fy(this,r)}}toJSON(){return{apiKey:this.config.apiKey,authDomain:this.config.authDomain,appName:this.name,currentUser:this._currentUser?.toJSON()}}async _setRedirectUser(e,t){const r=await this.getOrInitRedirectPersistenceManager(t);return e===null?r.removeCurrentUser():r.setCurrentUser(e)}async getOrInitRedirectPersistenceManager(e){if(!this.redirectPersistenceManager){const t=e&&Pt(e)||this._popupRedirectResolver;Q(t,this,"argument-error"),this.redirectPersistenceManager=await er.create(this,[Pt(t._redirectPersistence)],"redirectUser"),this.redirectUser=await this.redirectPersistenceManager.getCurrentUser()}return this.redirectPersistenceManager}async _redirectUserForId(e){return this._isInitialized&&await this.queue(async()=>{}),this._currentUser?._redirectEventId===e?this._currentUser:this.redirectUser?._redirectEventId===e?this.redirectUser:null}async _persistUserIfCurrent(e){if(e===this.currentUser)return this.queue(async()=>this.directlySetCurrentUser(e))}_notifyListenersIfCurrent(e){e===this.currentUser&&this.notifyAuthListeners()}_key(){return`${this.config.authDomain}:${this.config.apiKey}:${this.name}`}_startProactiveRefresh(){this.isProactiveRefreshEnabled=!0,this.currentUser&&this._currentUser._startProactiveRefresh()}_stopProactiveRefresh(){this.isProactiveRefreshEnabled=!1,this.currentUser&&this._currentUser._stopProactiveRefresh()}get _currentUser(){return this.currentUser}notifyAuthListeners(){if(!this._isInitialized)return;this.idTokenSubscription.next(this.currentUser);const e=this.currentUser?.uid??null;this.lastNotifiedUid!==e&&(this.lastNotifiedUid=e,this.authStateSubscription.next(this.currentUser))}registerStateListener(e,t,r,s){if(this._deleted)return()=>{};const i=typeof t=="function"?t:t.next.bind(t);let a=!1;const c=this._isInitialized?Promise.resolve():this._initializationPromise;if(Q(c,this,"internal-error"),c.then(()=>{a||i(this.currentUser)}),typeof t=="function"){const u=e.addObserver(t,r,s);return()=>{a=!0,u()}}else{const u=e.addObserver(t);return()=>{a=!0,u()}}}async directlySetCurrentUser(e){this.currentUser&&this.currentUser!==e&&this._currentUser._stopProactiveRefresh(),e&&this.isProactiveRefreshEnabled&&e._startProactiveRefresh(),this.currentUser=e,e?await this.assertedPersistence.setCurrentUser(e):await this.assertedPersistence.removeCurrentUser()}queue(e){return this.operations=this.operations.then(e,e),this.operations}get assertedPersistence(){return Q(this.persistenceManager,this,"internal-error"),this.persistenceManager}_logFramework(e){!e||this.frameworks.includes(e)||(this.frameworks.push(e),this.frameworks.sort(),this.clientVersion=hd(this.config.clientPlatform,this._getFrameworks()))}_getFrameworks(){return this.frameworks}async _getAdditionalHeaders(){const e={"X-Client-Version":this.clientVersion};this.app.options.appId&&(e["X-Firebase-gmpid"]=this.app.options.appId);const t=await this.heartbeatServiceProvider.getImmediate({optional:!0})?.getHeartbeatsHeader();t&&(e["X-Firebase-Client"]=t);const r=await this._getAppCheckToken();return r&&(e["X-Firebase-AppCheck"]=r),e}async _getAppCheckToken(){if(Je(this.app)&&this.app.settings.appCheckToken)return this.app.settings.appCheckToken;const e=await this.appCheckServiceProvider.getImmediate({optional:!0})?.getToken();return e?.error&&wy(`Error while retrieving App Check token: ${e.error}`),e?.token}}function Bt(n){return Re(n)}class ql{constructor(e){this.auth=e,this.observer=null,this.addObserver=tg(t=>this.observer=t)}get next(){return Q(this.observer,this.auth,"internal-error"),this.observer.next.bind(this.observer)}}/**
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
 */let zi={async loadJS(){throw new Error("Unable to load external scripts")},recaptchaV2Script:"",recaptchaEnterpriseScript:"",gapiScript:""};function Wy(n){zi=n}function dd(n){return zi.loadJS(n)}function Gy(){return zi.recaptchaEnterpriseScript}function Ky(){return zi.gapiScript}function Jy(n){return`__${n}${Math.floor(Math.random()*1e6)}`}class Yy{constructor(){this.enterprise=new Qy}ready(e){e()}execute(e,t){return Promise.resolve("token")}render(e,t){return""}}class Qy{ready(e){e()}execute(e,t){return Promise.resolve("token")}render(e,t){return""}}const Xy="recaptcha-enterprise",fd="NO_RECAPTCHA";class Zy{constructor(e){this.type=Xy,this.auth=Bt(e)}async verify(e="verify",t=!1){async function r(i){if(!t){if(i.tenantId==null&&i._agentRecaptchaConfig!=null)return i._agentRecaptchaConfig.siteKey;if(i.tenantId!=null&&i._tenantRecaptchaConfigs[i.tenantId]!==void 0)return i._tenantRecaptchaConfigs[i.tenantId].siteKey}return new Promise(async(a,c)=>{Py(i,{clientType:"CLIENT_TYPE_WEB",version:"RECAPTCHA_ENTERPRISE"}).then(u=>{if(u.recaptchaKey===void 0)c(new Error("recaptcha Enterprise site key undefined"));else{const h=new Cy(u);return i.tenantId==null?i._agentRecaptchaConfig=h:i._tenantRecaptchaConfigs[i.tenantId]=h,a(h.siteKey)}}).catch(u=>{c(u)})})}function s(i,a,c){const u=window.grecaptcha;Ul(u)?u.enterprise.ready(()=>{u.enterprise.execute(i,{action:e}).then(h=>{a(h)}).catch(()=>{a(fd)})}):c(Error("No reCAPTCHA enterprise script loaded."))}return this.auth.settings.appVerificationDisabledForTesting?new Yy().execute("siteKey",{action:"verify"}):new Promise((i,a)=>{r(this.auth).then(c=>{if(!t&&Ul(window.grecaptcha))s(c,i,a);else{if(typeof window>"u"){a(new Error("RecaptchaVerifier is only supported in browser"));return}let u=Gy();u.length!==0&&(u+=c),dd(u).then(()=>{s(c,i,a)}).catch(h=>{a(h)})}}).catch(c=>{a(c)})})}}async function Hl(n,e,t,r=!1,s=!1){const i=new Zy(n);let a;if(s)a=fd;else try{a=await i.verify(t)}catch{a=await i.verify(t,!0)}const c={...e};if(t==="mfaSmsEnrollment"||t==="mfaSmsSignIn"){if("phoneEnrollmentInfo"in c){const u=c.phoneEnrollmentInfo.phoneNumber,h=c.phoneEnrollmentInfo.recaptchaToken;Object.assign(c,{phoneEnrollmentInfo:{phoneNumber:u,recaptchaToken:h,captchaResponse:a,clientType:"CLIENT_TYPE_WEB",recaptchaVersion:"RECAPTCHA_ENTERPRISE"}})}else if("phoneSignInInfo"in c){const u=c.phoneSignInInfo.recaptchaToken;Object.assign(c,{phoneSignInInfo:{recaptchaToken:u,captchaResponse:a,clientType:"CLIENT_TYPE_WEB",recaptchaVersion:"RECAPTCHA_ENTERPRISE"}})}return c}return r?Object.assign(c,{captchaResp:a}):Object.assign(c,{captchaResponse:a}),Object.assign(c,{clientType:"CLIENT_TYPE_WEB"}),Object.assign(c,{recaptchaVersion:"RECAPTCHA_ENTERPRISE"}),c}async function gi(n,e,t,r,s){if(n._getRecaptchaConfig()?.isProviderEnabled("EMAIL_PASSWORD_PROVIDER")){const i=await Hl(n,e,t,t==="getOobCode");return r(n,i)}else return r(n,e).catch(async i=>{if(i.code==="auth/missing-recaptcha-token"){const a=await Hl(n,e,t,t==="getOobCode");return r(n,a)}else return Promise.reject(i)})}/**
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
 */function e_(n,e){const t=Ut(n,"auth");if(t.isInitialized()){const s=t.getImmediate(),i=t.getOptions();if(cn(i,e??{}))return s;ot(s,"already-initialized")}return t.initialize({options:e})}function t_(n,e){const t=e?.persistence||[],r=(Array.isArray(t)?t:[t]).map(Pt);e?.errorMap&&n._updateErrorMap(e.errorMap),n._initializeWithPersistence(r,e?.popupRedirectResolver)}function n_(n,e,t){const r=Bt(n);Q(/^https?:\/\//.test(e),r,"invalid-emulator-scheme");const s=!1,i=pd(e),{host:a,port:c}=r_(e),u=c===null?"":`:${c}`,h={url:`${i}//${a}${u}/`},f=Object.freeze({host:a,port:c,protocol:i.replace(":",""),options:Object.freeze({disableWarnings:s})});if(!r._canInitEmulator){Q(r.config.emulator&&r.emulatorConfig,r,"emulator-config-failed"),Q(cn(h,r.config.emulator)&&cn(f,r.emulatorConfig),r,"emulator-config-failed");return}r.config.emulator=h,r.emulatorConfig=f,r.settings.appVerificationDisabledForTesting=!0,_s(a)?jh(`${i}//${a}${u}`):s_()}function pd(n){const e=n.indexOf(":");return e<0?"":n.substr(0,e+1)}function r_(n){const e=pd(n),t=/(\/\/)?([^?#/]+)/.exec(n.substr(e.length));if(!t)return{host:"",port:null};const r=t[2].split("@").pop()||"",s=/^(\[[^\]]+\])(:|$)/.exec(r);if(s){const i=s[1];return{host:i,port:Wl(r.substr(i.length+1))}}else{const[i,a]=r.split(":");return{host:i,port:Wl(a)}}}function Wl(n){if(!n)return null;const e=Number(n);return isNaN(e)?null:e}function s_(){function n(){const e=document.createElement("p"),t=e.style;e.innerText="Running in emulator mode. Do not use with production credentials.",t.position="fixed",t.width="100%",t.backgroundColor="#ffffff",t.border=".1em solid #000000",t.color="#b50000",t.bottom="0px",t.left="0px",t.margin="0px",t.zIndex="10000",t.textAlign="center",e.classList.add("firebase-emulator-warning"),document.body.appendChild(e)}typeof window<"u"&&typeof document<"u"&&(document.readyState==="loading"?window.addEventListener("DOMContentLoaded",n):n())}/**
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
 */class Na{constructor(e,t){this.providerId=e,this.signInMethod=t}toJSON(){return Ct("not implemented")}_getIdTokenResponse(e){return Ct("not implemented")}_linkToIdToken(e,t){return Ct("not implemented")}_getReauthenticationResolver(e){return Ct("not implemented")}}async function i_(n,e){return At(n,"POST","/v1/accounts:signUp",e)}/**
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
 */async function o_(n,e){return Is(n,"POST","/v1/accounts:signInWithPassword",$t(n,e))}async function md(n,e){return At(n,"POST","/v1/accounts:sendOobCode",$t(n,e))}async function a_(n,e){return md(n,e)}async function c_(n,e){return md(n,e)}/**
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
 */async function l_(n,e){return Is(n,"POST","/v1/accounts:signInWithEmailLink",$t(n,e))}async function u_(n,e){return Is(n,"POST","/v1/accounts:signInWithEmailLink",$t(n,e))}/**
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
 */class os extends Na{constructor(e,t,r,s=null){super("password",r),this._email=e,this._password=t,this._tenantId=s}static _fromEmailAndPassword(e,t){return new os(e,t,"password")}static _fromEmailAndCode(e,t,r=null){return new os(e,t,"emailLink",r)}toJSON(){return{email:this._email,password:this._password,signInMethod:this.signInMethod,tenantId:this._tenantId}}static fromJSON(e){const t=typeof e=="string"?JSON.parse(e):e;if(t?.email&&t?.password){if(t.signInMethod==="password")return this._fromEmailAndPassword(t.email,t.password);if(t.signInMethod==="emailLink")return this._fromEmailAndCode(t.email,t.password,t.tenantId)}return null}async _getIdTokenResponse(e){switch(this.signInMethod){case"password":const t={returnSecureToken:!0,email:this._email,password:this._password,clientType:"CLIENT_TYPE_WEB"};return gi(e,t,"signInWithPassword",o_);case"emailLink":return l_(e,{email:this._email,oobCode:this._password});default:ot(e,"internal-error")}}async _linkToIdToken(e,t){switch(this.signInMethod){case"password":const r={idToken:t,returnSecureToken:!0,email:this._email,password:this._password,clientType:"CLIENT_TYPE_WEB"};return gi(e,r,"signUpPassword",i_);case"emailLink":return u_(e,{idToken:t,email:this._email,oobCode:this._password});default:ot(e,"internal-error")}}_getReauthenticationResolver(e){return this._getIdTokenResponse(e)}}/**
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
 */async function tr(n,e){return Is(n,"POST","/v1/accounts:signInWithIdp",$t(n,e))}/**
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
 */const h_="http://localhost";class Lt extends Na{constructor(){super(...arguments),this.pendingToken=null}static _fromParams(e){const t=new Lt(e.providerId,e.signInMethod);return e.idToken||e.accessToken?(e.idToken&&(t.idToken=e.idToken),e.accessToken&&(t.accessToken=e.accessToken),e.nonce&&!e.pendingToken&&(t.nonce=e.nonce),e.pendingToken&&(t.pendingToken=e.pendingToken)):e.oauthToken&&e.oauthTokenSecret?(t.accessToken=e.oauthToken,t.secret=e.oauthTokenSecret):ot("argument-error"),t}toJSON(){return{idToken:this.idToken,accessToken:this.accessToken,secret:this.secret,nonce:this.nonce,pendingToken:this.pendingToken,providerId:this.providerId,signInMethod:this.signInMethod}}static fromJSON(e){const t=typeof e=="string"?JSON.parse(e):e,{providerId:r,signInMethod:s,...i}=t;if(!r||!s)return null;const a=new Lt(r,s);return a.idToken=i.idToken||void 0,a.accessToken=i.accessToken||void 0,a.secret=i.secret,a.nonce=i.nonce,a.pendingToken=i.pendingToken||null,a}_getIdTokenResponse(e){const t=this.buildRequest();return tr(e,t)}_linkToIdToken(e,t){const r=this.buildRequest();return r.idToken=t,tr(e,r)}_getReauthenticationResolver(e){const t=this.buildRequest();return t.autoCreate=!1,tr(e,t)}buildRequest(){const e={requestUri:h_,returnSecureToken:!0};if(this.pendingToken)e.pendingToken=this.pendingToken;else{const t={};this.idToken&&(t.id_token=this.idToken),this.accessToken&&(t.access_token=this.accessToken),this.secret&&(t.oauth_token_secret=this.secret),t.providerId=this.providerId,this.nonce&&!this.pendingToken&&(t.nonce=this.nonce),e.postBody=ys(t)}return e}}/**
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
 */function d_(n){switch(n){case"recoverEmail":return"RECOVER_EMAIL";case"resetPassword":return"PASSWORD_RESET";case"signIn":return"EMAIL_SIGNIN";case"verifyEmail":return"VERIFY_EMAIL";case"verifyAndChangeEmail":return"VERIFY_AND_CHANGE_EMAIL";case"revertSecondFactorAddition":return"REVERT_SECOND_FACTOR_ADDITION";default:return null}}function f_(n){const e=Br(zr(n)).link,t=e?Br(zr(e)).deep_link_id:null,r=Br(zr(n)).deep_link_id;return(r?Br(zr(r)).link:null)||r||t||e||n}class Oa{constructor(e){const t=Br(zr(e)),r=t.apiKey??null,s=t.oobCode??null,i=d_(t.mode??null);Q(r&&s&&i,"argument-error"),this.apiKey=r,this.operation=i,this.code=s,this.continueUrl=t.continueUrl??null,this.languageCode=t.lang??null,this.tenantId=t.tenantId??null}static parseLink(e){const t=f_(e);try{return new Oa(t)}catch{return null}}}/**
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
 */class dr{constructor(){this.providerId=dr.PROVIDER_ID}static credential(e,t){return os._fromEmailAndPassword(e,t)}static credentialWithLink(e,t){const r=Oa.parseLink(t);return Q(r,"argument-error"),os._fromEmailAndCode(e,r.code,r.tenantId)}}dr.PROVIDER_ID="password";dr.EMAIL_PASSWORD_SIGN_IN_METHOD="password";dr.EMAIL_LINK_SIGN_IN_METHOD="emailLink";/**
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
 */class Ma{constructor(e){this.providerId=e,this.defaultLanguageCode=null,this.customParameters={}}setDefaultLanguage(e){this.defaultLanguageCode=e}setCustomParameters(e){return this.customParameters=e,this}getCustomParameters(){return this.customParameters}}/**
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
 */class fr extends Ma{constructor(){super(...arguments),this.scopes=[]}addScope(e){return this.scopes.includes(e)||this.scopes.push(e),this}getScopes(){return[...this.scopes]}}class Zs extends fr{static credentialFromJSON(e){const t=typeof e=="string"?JSON.parse(e):e;return Q("providerId"in t&&"signInMethod"in t,"argument-error"),Lt._fromParams(t)}credential(e){return this._credential({...e,nonce:e.rawNonce})}_credential(e){return Q(e.idToken||e.accessToken,"argument-error"),Lt._fromParams({...e,providerId:this.providerId,signInMethod:this.providerId})}static credentialFromResult(e){return Zs.oauthCredentialFromTaggedObject(e)}static credentialFromError(e){return Zs.oauthCredentialFromTaggedObject(e.customData||{})}static oauthCredentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthIdToken:t,oauthAccessToken:r,oauthTokenSecret:s,pendingToken:i,nonce:a,providerId:c}=e;if(!r&&!s&&!t&&!i||!c)return null;try{return new Zs(c)._credential({idToken:t,accessToken:r,nonce:a,pendingToken:i})}catch{return null}}}/**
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
 */class Xt extends fr{constructor(){super("facebook.com")}static credential(e){return Lt._fromParams({providerId:Xt.PROVIDER_ID,signInMethod:Xt.FACEBOOK_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return Xt.credentialFromTaggedObject(e)}static credentialFromError(e){return Xt.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return Xt.credential(e.oauthAccessToken)}catch{return null}}}Xt.FACEBOOK_SIGN_IN_METHOD="facebook.com";Xt.PROVIDER_ID="facebook.com";/**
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
 */class Zt extends fr{constructor(){super("google.com"),this.addScope("profile")}static credential(e,t){return Lt._fromParams({providerId:Zt.PROVIDER_ID,signInMethod:Zt.GOOGLE_SIGN_IN_METHOD,idToken:e,accessToken:t})}static credentialFromResult(e){return Zt.credentialFromTaggedObject(e)}static credentialFromError(e){return Zt.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthIdToken:t,oauthAccessToken:r}=e;if(!t&&!r)return null;try{return Zt.credential(t,r)}catch{return null}}}Zt.GOOGLE_SIGN_IN_METHOD="google.com";Zt.PROVIDER_ID="google.com";/**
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
 */class en extends fr{constructor(){super("github.com")}static credential(e){return Lt._fromParams({providerId:en.PROVIDER_ID,signInMethod:en.GITHUB_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return en.credentialFromTaggedObject(e)}static credentialFromError(e){return en.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return en.credential(e.oauthAccessToken)}catch{return null}}}en.GITHUB_SIGN_IN_METHOD="github.com";en.PROVIDER_ID="github.com";/**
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
 */class tn extends fr{constructor(){super("twitter.com")}static credential(e,t){return Lt._fromParams({providerId:tn.PROVIDER_ID,signInMethod:tn.TWITTER_SIGN_IN_METHOD,oauthToken:e,oauthTokenSecret:t})}static credentialFromResult(e){return tn.credentialFromTaggedObject(e)}static credentialFromError(e){return tn.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthAccessToken:t,oauthTokenSecret:r}=e;if(!t||!r)return null;try{return tn.credential(t,r)}catch{return null}}}tn.TWITTER_SIGN_IN_METHOD="twitter.com";tn.PROVIDER_ID="twitter.com";/**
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
 */async function p_(n,e){return Is(n,"POST","/v1/accounts:signUp",$t(n,e))}/**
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
 */class Nn{constructor(e){this.user=e.user,this.providerId=e.providerId,this._tokenResponse=e._tokenResponse,this.operationType=e.operationType}static async _fromIdTokenResponse(e,t,r,s=!1){const i=await lt._fromIdTokenResponse(e,r,s),a=Gl(r);return new Nn({user:i,providerId:a,_tokenResponse:r,operationType:t})}static async _forOperation(e,t,r){await e._updateTokensIfNecessary(r,!0);const s=Gl(r);return new Nn({user:e,providerId:s,_tokenResponse:r,operationType:t})}}function Gl(n){return n.providerId?n.providerId:"phoneNumber"in n?"phone":null}/**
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
 */class yi extends at{constructor(e,t,r,s){super(t.code,t.message),this.operationType=r,this.user=s,Object.setPrototypeOf(this,yi.prototype),this.customData={appName:e.name,tenantId:e.tenantId??void 0,_serverResponse:t.customData._serverResponse,operationType:r}}static _fromErrorAndOperation(e,t,r,s){return new yi(e,t,r,s)}}function gd(n,e,t,r){return(e==="reauthenticate"?t._getReauthenticationResolver(n):t._getIdTokenResponse(n)).catch(i=>{throw i.code==="auth/multi-factor-auth-required"?yi._fromErrorAndOperation(n,i,e,r):i})}async function m_(n,e,t=!1){const r=await ar(n,e._linkToIdToken(n.auth,await n.getIdToken()),t);return Nn._forOperation(n,"link",r)}/**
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
 */async function g_(n,e,t=!1){const{auth:r}=n;if(Je(r.app))return Promise.reject(Nt(r));const s="reauthenticate";try{const i=await ar(n,gd(r,s,e,n),t);Q(i.idToken,r,"internal-error");const a=Pa(i.idToken);Q(a,r,"internal-error");const{sub:c}=a;return Q(n.uid===c,r,"user-mismatch"),Nn._forOperation(n,s,i)}catch(i){throw i?.code==="auth/user-not-found"&&ot(r,"user-mismatch"),i}}/**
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
 */async function yd(n,e,t=!1){if(Je(n.app))return Promise.reject(Nt(n));const r="signIn",s=await gd(n,r,e),i=await Nn._fromIdTokenResponse(n,r,s);return t||await n._updateCurrentUser(i.user),i}async function y_(n,e){return yd(Bt(n),e)}/**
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
 */async function _d(n){const e=Bt(n);e._getPasswordPolicyInternal()&&await e._updatePasswordPolicy()}async function s1(n,e,t){const r=Bt(n);await gi(r,{requestType:"PASSWORD_RESET",email:e,clientType:"CLIENT_TYPE_WEB"},"getOobCode",c_)}async function i1(n,e,t){if(Je(n.app))return Promise.reject(Nt(n));const r=Bt(n),a=await gi(r,{returnSecureToken:!0,email:e,password:t,clientType:"CLIENT_TYPE_WEB"},"signUpPassword",p_).catch(u=>{throw u.code==="auth/password-does-not-meet-requirements"&&_d(n),u}),c=await Nn._fromIdTokenResponse(r,"signIn",a);return await r._updateCurrentUser(c.user),c}function o1(n,e,t){return Je(n.app)?Promise.reject(Nt(n)):y_(Re(n),dr.credential(e,t)).catch(async r=>{throw r.code==="auth/password-does-not-meet-requirements"&&_d(n),r})}async function a1(n,e){const t=Re(n),s={requestType:"VERIFY_EMAIL",idToken:await n.getIdToken()},{email:i}=await a_(t.auth,s);i!==n.email&&await n.reload()}/**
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
 */async function __(n,e){return At(n,"POST","/v1/accounts:update",e)}/**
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
 */async function c1(n,{displayName:e,photoURL:t}){if(e===void 0&&t===void 0)return;const r=Re(n),i={idToken:await r.getIdToken(),displayName:e,photoUrl:t,returnSecureToken:!0},a=await ar(r,__(r.auth,i));r.displayName=a.displayName||null,r.photoURL=a.photoUrl||null;const c=r.providerData.find(({providerId:u})=>u==="password");c&&(c.displayName=r.displayName,c.photoURL=r.photoURL),await r._updateTokensIfNecessary(a)}/**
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
 */function l1(n,e){return Re(n).setPersistence(e)}function w_(n,e,t,r){return Re(n).onIdTokenChanged(e,t,r)}function v_(n,e,t){return Re(n).beforeAuthStateChanged(e,t)}function E_(n,e,t,r){return Re(n).onAuthStateChanged(e,t,r)}function u1(n){return Re(n).signOut()}const _i="__sak";/**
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
 */class wd{constructor(e,t){this.storageRetriever=e,this.type=t}_isAvailable(){try{return this.storage?(this.storage.setItem(_i,"1"),this.storage.removeItem(_i),Promise.resolve(!0)):Promise.resolve(!1)}catch{return Promise.resolve(!1)}}_set(e,t){return this.storage.setItem(e,JSON.stringify(t)),Promise.resolve()}_get(e){const t=this.storage.getItem(e);return Promise.resolve(t?JSON.parse(t):null)}_remove(e){return this.storage.removeItem(e),Promise.resolve()}get storage(){return this.storageRetriever()}}/**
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
 */const I_=1e3,T_=10;class vd extends wd{constructor(){super(()=>window.localStorage,"LOCAL"),this.boundEventHandler=(e,t)=>this.onStorageEvent(e,t),this.listeners={},this.localCache={},this.pollTimer=null,this.fallbackToPolling=ud(),this._shouldAllowMigration=!0}forAllChangedKeys(e){for(const t of Object.keys(this.listeners)){const r=this.storage.getItem(t),s=this.localCache[t];r!==s&&e(t,s,r)}}onStorageEvent(e,t=!1){if(!e.key){this.forAllChangedKeys((a,c,u)=>{this.notifyListeners(a,u)});return}const r=e.key;t?this.detachListener():this.stopPolling();const s=()=>{const a=this.storage.getItem(r);!t&&this.localCache[r]===a||this.notifyListeners(r,a)},i=this.storage.getItem(r);$y()&&i!==e.newValue&&e.newValue!==e.oldValue?setTimeout(s,T_):s()}notifyListeners(e,t){this.localCache[e]=t;const r=this.listeners[e];if(r)for(const s of Array.from(r))s(t&&JSON.parse(t))}startPolling(){this.stopPolling(),this.pollTimer=setInterval(()=>{this.forAllChangedKeys((e,t,r)=>{this.onStorageEvent(new StorageEvent("storage",{key:e,oldValue:t,newValue:r}),!0)})},I_)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}attachListener(){window.addEventListener("storage",this.boundEventHandler)}detachListener(){window.removeEventListener("storage",this.boundEventHandler)}_addListener(e,t){Object.keys(this.listeners).length===0&&(this.fallbackToPolling?this.startPolling():this.attachListener()),this.listeners[e]||(this.listeners[e]=new Set,this.localCache[e]=this.storage.getItem(e)),this.listeners[e].add(t)}_removeListener(e,t){this.listeners[e]&&(this.listeners[e].delete(t),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&(this.detachListener(),this.stopPolling())}async _set(e,t){await super._set(e,t),this.localCache[e]=JSON.stringify(t)}async _get(e){const t=await super._get(e);return this.localCache[e]=JSON.stringify(t),t}async _remove(e){await super._remove(e),delete this.localCache[e]}}vd.type="LOCAL";const S_=vd;/**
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
 */class Ed extends wd{constructor(){super(()=>window.sessionStorage,"SESSION")}_addListener(e,t){}_removeListener(e,t){}}Ed.type="SESSION";const Id=Ed;/**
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
 */function b_(n){return Promise.all(n.map(async e=>{try{return{fulfilled:!0,value:await e}}catch(t){return{fulfilled:!1,reason:t}}}))}/**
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
 */class ji{constructor(e){this.eventTarget=e,this.handlersMap={},this.boundEventHandler=this.handleEvent.bind(this)}static _getInstance(e){const t=this.receivers.find(s=>s.isListeningto(e));if(t)return t;const r=new ji(e);return this.receivers.push(r),r}isListeningto(e){return this.eventTarget===e}async handleEvent(e){const t=e,{eventId:r,eventType:s,data:i}=t.data,a=this.handlersMap[s];if(!a?.size)return;t.ports[0].postMessage({status:"ack",eventId:r,eventType:s});const c=Array.from(a).map(async h=>h(t.origin,i)),u=await b_(c);t.ports[0].postMessage({status:"done",eventId:r,eventType:s,response:u})}_subscribe(e,t){Object.keys(this.handlersMap).length===0&&this.eventTarget.addEventListener("message",this.boundEventHandler),this.handlersMap[e]||(this.handlersMap[e]=new Set),this.handlersMap[e].add(t)}_unsubscribe(e,t){this.handlersMap[e]&&t&&this.handlersMap[e].delete(t),(!t||this.handlersMap[e].size===0)&&delete this.handlersMap[e],Object.keys(this.handlersMap).length===0&&this.eventTarget.removeEventListener("message",this.boundEventHandler)}}ji.receivers=[];/**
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
 */function Va(n="",e=10){let t="";for(let r=0;r<e;r++)t+=Math.floor(Math.random()*10);return n+t}/**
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
 */class A_{constructor(e){this.target=e,this.handlers=new Set}removeMessageHandler(e){e.messageChannel&&(e.messageChannel.port1.removeEventListener("message",e.onMessage),e.messageChannel.port1.close()),this.handlers.delete(e)}async _send(e,t,r=50){const s=typeof MessageChannel<"u"?new MessageChannel:null;if(!s)throw new Error("connection_unavailable");let i,a;return new Promise((c,u)=>{const h=Va("",20);s.port1.start();const f=setTimeout(()=>{u(new Error("unsupported_event"))},r);a={messageChannel:s,onMessage(y){const I=y;if(I.data.eventId===h)switch(I.data.status){case"ack":clearTimeout(f),i=setTimeout(()=>{u(new Error("timeout"))},3e3);break;case"done":clearTimeout(i),c(I.data.response);break;default:clearTimeout(f),clearTimeout(i),u(new Error("invalid_response"));break}}},this.handlers.add(a),s.port1.addEventListener("message",a.onMessage),this.target.postMessage({eventType:e,eventId:h,data:t},[s.port2])}).finally(()=>{a&&this.removeMessageHandler(a)})}}/**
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
 */function _t(){return window}function k_(n){_t().location.href=n}/**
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
 */function Td(){return typeof _t().WorkerGlobalScope<"u"&&typeof _t().importScripts=="function"}async function R_(){if(!navigator?.serviceWorker)return null;try{return(await navigator.serviceWorker.ready).active}catch{return null}}function C_(){return navigator?.serviceWorker?.controller||null}function P_(){return Td()?self:null}/**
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
 */const Sd="firebaseLocalStorageDb",D_=1,wi="firebaseLocalStorage",bd="fbase_key";class Ts{constructor(e){this.request=e}toPromise(){return new Promise((e,t)=>{this.request.addEventListener("success",()=>{e(this.request.result)}),this.request.addEventListener("error",()=>{t(this.request.error)})})}}function qi(n,e){return n.transaction([wi],e?"readwrite":"readonly").objectStore(wi)}function N_(){const n=indexedDB.deleteDatabase(Sd);return new Ts(n).toPromise()}function Zo(){const n=indexedDB.open(Sd,D_);return new Promise((e,t)=>{n.addEventListener("error",()=>{t(n.error)}),n.addEventListener("upgradeneeded",()=>{const r=n.result;try{r.createObjectStore(wi,{keyPath:bd})}catch(s){t(s)}}),n.addEventListener("success",async()=>{const r=n.result;r.objectStoreNames.contains(wi)?e(r):(r.close(),await N_(),e(await Zo()))})})}async function Kl(n,e,t){const r=qi(n,!0).put({[bd]:e,value:t});return new Ts(r).toPromise()}async function O_(n,e){const t=qi(n,!1).get(e),r=await new Ts(t).toPromise();return r===void 0?null:r.value}function Jl(n,e){const t=qi(n,!0).delete(e);return new Ts(t).toPromise()}const M_=800,V_=3;class Ad{constructor(){this.type="LOCAL",this._shouldAllowMigration=!0,this.listeners={},this.localCache={},this.pollTimer=null,this.pendingWrites=0,this.receiver=null,this.sender=null,this.serviceWorkerReceiverAvailable=!1,this.activeServiceWorker=null,this._workerInitializationPromise=this.initializeServiceWorkerMessaging().then(()=>{},()=>{})}async _openDb(){return this.db?this.db:(this.db=await Zo(),this.db)}async _withRetries(e){let t=0;for(;;)try{const r=await this._openDb();return await e(r)}catch(r){if(t++>V_)throw r;this.db&&(this.db.close(),this.db=void 0)}}async initializeServiceWorkerMessaging(){return Td()?this.initializeReceiver():this.initializeSender()}async initializeReceiver(){this.receiver=ji._getInstance(P_()),this.receiver._subscribe("keyChanged",async(e,t)=>({keyProcessed:(await this._poll()).includes(t.key)})),this.receiver._subscribe("ping",async(e,t)=>["keyChanged"])}async initializeSender(){if(this.activeServiceWorker=await R_(),!this.activeServiceWorker)return;this.sender=new A_(this.activeServiceWorker);const e=await this.sender._send("ping",{},800);e&&e[0]?.fulfilled&&e[0]?.value.includes("keyChanged")&&(this.serviceWorkerReceiverAvailable=!0)}async notifyServiceWorker(e){if(!(!this.sender||!this.activeServiceWorker||C_()!==this.activeServiceWorker))try{await this.sender._send("keyChanged",{key:e},this.serviceWorkerReceiverAvailable?800:50)}catch{}}async _isAvailable(){try{if(!indexedDB)return!1;const e=await Zo();return await Kl(e,_i,"1"),await Jl(e,_i),!0}catch{}return!1}async _withPendingWrite(e){this.pendingWrites++;try{await e()}finally{this.pendingWrites--}}async _set(e,t){return this._withPendingWrite(async()=>(await this._withRetries(r=>Kl(r,e,t)),this.localCache[e]=t,this.notifyServiceWorker(e)))}async _get(e){const t=await this._withRetries(r=>O_(r,e));return this.localCache[e]=t,t}async _remove(e){return this._withPendingWrite(async()=>(await this._withRetries(t=>Jl(t,e)),delete this.localCache[e],this.notifyServiceWorker(e)))}async _poll(){const e=await this._withRetries(s=>{const i=qi(s,!1).getAll();return new Ts(i).toPromise()});if(!e)return[];if(this.pendingWrites!==0)return[];const t=[],r=new Set;if(e.length!==0)for(const{fbase_key:s,value:i}of e)r.add(s),JSON.stringify(this.localCache[s])!==JSON.stringify(i)&&(this.notifyListeners(s,i),t.push(s));for(const s of Object.keys(this.localCache))this.localCache[s]&&!r.has(s)&&(this.notifyListeners(s,null),t.push(s));return t}notifyListeners(e,t){this.localCache[e]=t;const r=this.listeners[e];if(r)for(const s of Array.from(r))s(t)}startPolling(){this.stopPolling(),this.pollTimer=setInterval(async()=>this._poll(),M_)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}_addListener(e,t){Object.keys(this.listeners).length===0&&this.startPolling(),this.listeners[e]||(this.listeners[e]=new Set,this._get(e)),this.listeners[e].add(t)}_removeListener(e,t){this.listeners[e]&&(this.listeners[e].delete(t),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&this.stopPolling()}}Ad.type="LOCAL";const L_=Ad;new Es(3e4,6e4);/**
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
 */function kd(n,e){return e?Pt(e):(Q(n._popupRedirectResolver,n,"argument-error"),n._popupRedirectResolver)}/**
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
 */class La extends Na{constructor(e){super("custom","custom"),this.params=e}_getIdTokenResponse(e){return tr(e,this._buildIdpRequest())}_linkToIdToken(e,t){return tr(e,this._buildIdpRequest(t))}_getReauthenticationResolver(e){return tr(e,this._buildIdpRequest())}_buildIdpRequest(e){const t={requestUri:this.params.requestUri,sessionId:this.params.sessionId,postBody:this.params.postBody,tenantId:this.params.tenantId,pendingToken:this.params.pendingToken,returnSecureToken:!0,returnIdpCredential:!0};return e&&(t.idToken=e),t}}function x_(n){return yd(n.auth,new La(n),n.bypassAuthState)}function F_(n){const{auth:e,user:t}=n;return Q(t,e,"internal-error"),g_(t,new La(n),n.bypassAuthState)}async function U_(n){const{auth:e,user:t}=n;return Q(t,e,"internal-error"),m_(t,new La(n),n.bypassAuthState)}/**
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
 */class Rd{constructor(e,t,r,s,i=!1){this.auth=e,this.resolver=r,this.user=s,this.bypassAuthState=i,this.pendingPromise=null,this.eventManager=null,this.filter=Array.isArray(t)?t:[t]}execute(){return new Promise(async(e,t)=>{this.pendingPromise={resolve:e,reject:t};try{this.eventManager=await this.resolver._initialize(this.auth),await this.onExecution(),this.eventManager.registerConsumer(this)}catch(r){this.reject(r)}})}async onAuthEvent(e){const{urlResponse:t,sessionId:r,postBody:s,tenantId:i,error:a,type:c}=e;if(a){this.reject(a);return}const u={auth:this.auth,requestUri:t,sessionId:r,tenantId:i||void 0,postBody:s||void 0,user:this.user,bypassAuthState:this.bypassAuthState};try{this.resolve(await this.getIdpTask(c)(u))}catch(h){this.reject(h)}}onError(e){this.reject(e)}getIdpTask(e){switch(e){case"signInViaPopup":case"signInViaRedirect":return x_;case"linkViaPopup":case"linkViaRedirect":return U_;case"reauthViaPopup":case"reauthViaRedirect":return F_;default:ot(this.auth,"internal-error")}}resolve(e){Vt(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.resolve(e),this.unregisterAndCleanUp()}reject(e){Vt(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.reject(e),this.unregisterAndCleanUp()}unregisterAndCleanUp(){this.eventManager&&this.eventManager.unregisterConsumer(this),this.pendingPromise=null,this.cleanUp()}}/**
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
 */const $_=new Es(2e3,1e4);async function h1(n,e,t){if(Je(n.app))return Promise.reject(dt(n,"operation-not-supported-in-this-environment"));const r=Bt(n);vy(n,e,Ma);const s=kd(r,t);return new Rn(r,"signInViaPopup",e,s).executeNotNull()}class Rn extends Rd{constructor(e,t,r,s,i){super(e,t,s,i),this.provider=r,this.authWindow=null,this.pollId=null,Rn.currentPopupAction&&Rn.currentPopupAction.cancel(),Rn.currentPopupAction=this}async executeNotNull(){const e=await this.execute();return Q(e,this.auth,"internal-error"),e}async onExecution(){Vt(this.filter.length===1,"Popup operations only handle one event");const e=Va();this.authWindow=await this.resolver._openPopup(this.auth,this.provider,this.filter[0],e),this.authWindow.associatedEvent=e,this.resolver._originValidation(this.auth).catch(t=>{this.reject(t)}),this.resolver._isIframeWebStorageSupported(this.auth,t=>{t||this.reject(dt(this.auth,"web-storage-unsupported"))}),this.pollUserCancellation()}get eventId(){return this.authWindow?.associatedEvent||null}cancel(){this.reject(dt(this.auth,"cancelled-popup-request"))}cleanUp(){this.authWindow&&this.authWindow.close(),this.pollId&&window.clearTimeout(this.pollId),this.authWindow=null,this.pollId=null,Rn.currentPopupAction=null}pollUserCancellation(){const e=()=>{if(this.authWindow?.window?.closed){this.pollId=window.setTimeout(()=>{this.pollId=null,this.reject(dt(this.auth,"popup-closed-by-user"))},8e3);return}this.pollId=window.setTimeout(e,$_.get())};e()}}Rn.currentPopupAction=null;/**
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
 */const B_="pendingRedirect",ei=new Map;class z_ extends Rd{constructor(e,t,r=!1){super(e,["signInViaRedirect","linkViaRedirect","reauthViaRedirect","unknown"],t,void 0,r),this.eventId=null}async execute(){let e=ei.get(this.auth._key());if(!e){try{const r=await j_(this.resolver,this.auth)?await super.execute():null;e=()=>Promise.resolve(r)}catch(t){e=()=>Promise.reject(t)}ei.set(this.auth._key(),e)}return this.bypassAuthState||ei.set(this.auth._key(),()=>Promise.resolve(null)),e()}async onAuthEvent(e){if(e.type==="signInViaRedirect")return super.onAuthEvent(e);if(e.type==="unknown"){this.resolve(null);return}if(e.eventId){const t=await this.auth._redirectUserForId(e.eventId);if(t)return this.user=t,super.onAuthEvent(e);this.resolve(null)}}async onExecution(){}cleanUp(){}}async function j_(n,e){const t=W_(e),r=H_(n);if(!await r._isAvailable())return!1;const s=await r._get(t)==="true";return await r._remove(t),s}function q_(n,e){ei.set(n._key(),e)}function H_(n){return Pt(n._redirectPersistence)}function W_(n){return Xs(B_,n.config.apiKey,n.name)}async function G_(n,e,t=!1){if(Je(n.app))return Promise.reject(Nt(n));const r=Bt(n),s=kd(r,e),a=await new z_(r,s,t).execute();return a&&!t&&(delete a.user._redirectEventId,await r._persistUserIfCurrent(a.user),await r._setRedirectUser(null,e)),a}/**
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
 */const K_=10*60*1e3;class J_{constructor(e){this.auth=e,this.cachedEventUids=new Set,this.consumers=new Set,this.queuedRedirectEvent=null,this.hasHandledPotentialRedirect=!1,this.lastProcessedEventTime=Date.now()}registerConsumer(e){this.consumers.add(e),this.queuedRedirectEvent&&this.isEventForConsumer(this.queuedRedirectEvent,e)&&(this.sendToConsumer(this.queuedRedirectEvent,e),this.saveEventToCache(this.queuedRedirectEvent),this.queuedRedirectEvent=null)}unregisterConsumer(e){this.consumers.delete(e)}onEvent(e){if(this.hasEventBeenHandled(e))return!1;let t=!1;return this.consumers.forEach(r=>{this.isEventForConsumer(e,r)&&(t=!0,this.sendToConsumer(e,r),this.saveEventToCache(e))}),this.hasHandledPotentialRedirect||!Y_(e)||(this.hasHandledPotentialRedirect=!0,t||(this.queuedRedirectEvent=e,t=!0)),t}sendToConsumer(e,t){if(e.error&&!Cd(e)){const r=e.error.code?.split("auth/")[1]||"internal-error";t.onError(dt(this.auth,r))}else t.onAuthEvent(e)}isEventForConsumer(e,t){const r=t.eventId===null||!!e.eventId&&e.eventId===t.eventId;return t.filter.includes(e.type)&&r}hasEventBeenHandled(e){return Date.now()-this.lastProcessedEventTime>=K_&&this.cachedEventUids.clear(),this.cachedEventUids.has(Yl(e))}saveEventToCache(e){this.cachedEventUids.add(Yl(e)),this.lastProcessedEventTime=Date.now()}}function Yl(n){return[n.type,n.eventId,n.sessionId,n.tenantId].filter(e=>e).join("-")}function Cd({type:n,error:e}){return n==="unknown"&&e?.code==="auth/no-auth-event"}function Y_(n){switch(n.type){case"signInViaRedirect":case"linkViaRedirect":case"reauthViaRedirect":return!0;case"unknown":return Cd(n);default:return!1}}/**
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
 */async function Q_(n,e={}){return At(n,"GET","/v1/projects",e)}/**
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
 */const X_=/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,Z_=/^https?/;async function ew(n){if(n.config.emulator)return;const{authorizedDomains:e}=await Q_(n);for(const t of e)try{if(tw(t))return}catch{}ot(n,"unauthorized-domain")}function tw(n){const e=Qo(),{protocol:t,hostname:r}=new URL(e);if(n.startsWith("chrome-extension://")){const a=new URL(n);return a.hostname===""&&r===""?t==="chrome-extension:"&&n.replace("chrome-extension://","")===e.replace("chrome-extension://",""):t==="chrome-extension:"&&a.hostname===r}if(!Z_.test(t))return!1;if(X_.test(n))return r===n;const s=n.replace(/\./g,"\\.");return new RegExp("^(.+\\."+s+"|"+s+")$","i").test(r)}/**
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
 */const nw=new Es(3e4,6e4);function Ql(){const n=_t().___jsl;if(n?.H){for(const e of Object.keys(n.H))if(n.H[e].r=n.H[e].r||[],n.H[e].L=n.H[e].L||[],n.H[e].r=[...n.H[e].L],n.CP)for(let t=0;t<n.CP.length;t++)n.CP[t]=null}}function rw(n){return new Promise((e,t)=>{function r(){Ql(),gapi.load("gapi.iframes",{callback:()=>{e(gapi.iframes.getContext())},ontimeout:()=>{Ql(),t(dt(n,"network-request-failed"))},timeout:nw.get()})}if(_t().gapi?.iframes?.Iframe)e(gapi.iframes.getContext());else if(_t().gapi?.load)r();else{const s=Jy("iframefcb");return _t()[s]=()=>{gapi.load?r():t(dt(n,"network-request-failed"))},dd(`${Ky()}?onload=${s}`).catch(i=>t(i))}}).catch(e=>{throw ti=null,e})}let ti=null;function sw(n){return ti=ti||rw(n),ti}/**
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
 */const iw=new Es(5e3,15e3),ow="__/auth/iframe",aw="emulator/auth/iframe",cw={style:{position:"absolute",top:"-100px",width:"1px",height:"1px"},"aria-hidden":"true",tabindex:"-1"},lw=new Map([["identitytoolkit.googleapis.com","p"],["staging-identitytoolkit.sandbox.googleapis.com","s"],["test-identitytoolkit.sandbox.googleapis.com","t"]]);function uw(n){const e=n.config;Q(e.authDomain,n,"auth-domain-config-required");const t=e.emulator?Ca(e,aw):`https://${n.config.authDomain}/${ow}`,r={apiKey:e.apiKey,appName:n.name,v:Ln},s=lw.get(n.config.apiHost);s&&(r.eid=s);const i=n._getFrameworks();return i.length&&(r.fw=i.join(",")),`${t}?${ys(r).slice(1)}`}async function hw(n){const e=await sw(n),t=_t().gapi;return Q(t,n,"internal-error"),e.open({where:document.body,url:uw(n),messageHandlersFilter:t.iframes.CROSS_ORIGIN_IFRAMES_FILTER,attributes:cw,dontclear:!0},r=>new Promise(async(s,i)=>{await r.restyle({setHideOnLeave:!1});const a=dt(n,"network-request-failed"),c=_t().setTimeout(()=>{i(a)},iw.get());function u(){_t().clearTimeout(c),s(r)}r.ping(u).then(u,()=>{i(a)})}))}/**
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
 */const dw={location:"yes",resizable:"yes",statusbar:"yes",toolbar:"no"},fw=500,pw=600,mw="_blank",gw="http://localhost";class Xl{constructor(e){this.window=e,this.associatedEvent=null}close(){if(this.window)try{this.window.close()}catch{}}}function yw(n,e,t,r=fw,s=pw){const i=Math.max((window.screen.availHeight-s)/2,0).toString(),a=Math.max((window.screen.availWidth-r)/2,0).toString();let c="";const u={...dw,width:r.toString(),height:s.toString(),top:i,left:a},h=Ge().toLowerCase();t&&(c=id(h)?mw:t),rd(h)&&(e=e||gw,u.scrollbars="yes");const f=Object.entries(u).reduce((I,[A,C])=>`${I}${A}=${C},`,"");if(Uy(h)&&c!=="_self")return _w(e||"",c),new Xl(null);const y=window.open(e||"",c,f);Q(y,n,"popup-blocked");try{y.focus()}catch{}return new Xl(y)}function _w(n,e){const t=document.createElement("a");t.href=n,t.target=e;const r=document.createEvent("MouseEvent");r.initMouseEvent("click",!0,!0,window,1,0,0,0,0,!1,!1,!1,!1,1,null),t.dispatchEvent(r)}/**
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
 */const ww="__/auth/handler",vw="emulator/auth/handler",Ew=encodeURIComponent("fac");async function Zl(n,e,t,r,s,i){Q(n.config.authDomain,n,"auth-domain-config-required"),Q(n.config.apiKey,n,"invalid-api-key");const a={apiKey:n.config.apiKey,appName:n.name,authType:t,redirectUrl:r,v:Ln,eventId:s};if(e instanceof Ma){e.setDefaultLanguage(n.languageCode),a.providerId=e.providerId||"",eg(e.getCustomParameters())||(a.customParameters=JSON.stringify(e.getCustomParameters()));for(const[f,y]of Object.entries({}))a[f]=y}if(e instanceof fr){const f=e.getScopes().filter(y=>y!=="");f.length>0&&(a.scopes=f.join(","))}n.tenantId&&(a.tid=n.tenantId);const c=a;for(const f of Object.keys(c))c[f]===void 0&&delete c[f];const u=await n._getAppCheckToken(),h=u?`#${Ew}=${encodeURIComponent(u)}`:"";return`${Iw(n)}?${ys(c).slice(1)}${h}`}function Iw({config:n}){return n.emulator?Ca(n,vw):`https://${n.authDomain}/${ww}`}/**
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
 */const Co="webStorageSupport";class Tw{constructor(){this.eventManagers={},this.iframes={},this.originValidationPromises={},this._redirectPersistence=Id,this._completeRedirectFn=G_,this._overrideRedirectResult=q_}async _openPopup(e,t,r,s){Vt(this.eventManagers[e._key()]?.manager,"_initialize() not called before _openPopup()");const i=await Zl(e,t,r,Qo(),s);return yw(e,i,Va())}async _openRedirect(e,t,r,s){await this._originValidation(e);const i=await Zl(e,t,r,Qo(),s);return k_(i),new Promise(()=>{})}_initialize(e){const t=e._key();if(this.eventManagers[t]){const{manager:s,promise:i}=this.eventManagers[t];return s?Promise.resolve(s):(Vt(i,"If manager is not set, promise should be"),i)}const r=this.initAndGetManager(e);return this.eventManagers[t]={promise:r},r.catch(()=>{delete this.eventManagers[t]}),r}async initAndGetManager(e){const t=await hw(e),r=new J_(e);return t.register("authEvent",s=>(Q(s?.authEvent,e,"invalid-auth-event"),{status:r.onEvent(s.authEvent)?"ACK":"ERROR"}),gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER),this.eventManagers[e._key()]={manager:r},this.iframes[e._key()]=t,r}_isIframeWebStorageSupported(e,t){this.iframes[e._key()].send(Co,{type:Co},s=>{const i=s?.[0]?.[Co];i!==void 0&&t(!!i),ot(e,"internal-error")},gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER)}_originValidation(e){const t=e._key();return this.originValidationPromises[t]||(this.originValidationPromises[t]=ew(e)),this.originValidationPromises[t]}get _shouldInitProactively(){return ud()||sd()||Da()}}const Sw=Tw;var eu="@firebase/auth",tu="1.13.1";/**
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
 */class bw{constructor(e){this.auth=e,this.internalListeners=new Map}getUid(){return this.assertAuthConfigured(),this.auth.currentUser?.uid||null}async getToken(e){return this.assertAuthConfigured(),await this.auth._initializationPromise,this.auth.currentUser?{accessToken:await this.auth.currentUser.getIdToken(e)}:null}addAuthTokenListener(e){if(this.assertAuthConfigured(),this.internalListeners.has(e))return;const t=this.auth.onIdTokenChanged(r=>{e(r?.stsTokenManager.accessToken||null)});this.internalListeners.set(e,t),this.updateProactiveRefresh()}removeAuthTokenListener(e){this.assertAuthConfigured();const t=this.internalListeners.get(e);t&&(this.internalListeners.delete(e),t(),this.updateProactiveRefresh())}assertAuthConfigured(){Q(this.auth._initializationPromise,"dependent-sdk-initialized-before-auth")}updateProactiveRefresh(){this.internalListeners.size>0?this.auth._startProactiveRefresh():this.auth._stopProactiveRefresh()}}/**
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
 */function Aw(n){switch(n){case"Node":return"node";case"ReactNative":return"rn";case"Worker":return"webworker";case"Cordova":return"cordova";case"WebExtension":return"web-extension";default:return}}function kw(n){et(new Qe("auth",(e,{options:t})=>{const r=e.getProvider("app").getImmediate(),s=e.getProvider("heartbeat"),i=e.getProvider("app-check-internal"),{apiKey:a,authDomain:c}=r.options;Q(a&&!a.includes(":"),"invalid-api-key",{appName:r.name});const u={apiKey:a,authDomain:c,clientPlatform:n,apiHost:"identitytoolkit.googleapis.com",tokenApiHost:"securetoken.googleapis.com",apiScheme:"https",sdkClientVersion:hd(n)},h=new Hy(r,s,i,u);return t_(h,t),h},"PUBLIC").setInstantiationMode("EXPLICIT").setInstanceCreatedCallback((e,t,r)=>{e.getProvider("auth-internal").initialize()})),et(new Qe("auth-internal",e=>{const t=Bt(e.getProvider("auth").getImmediate());return(r=>new bw(r))(t)},"PRIVATE").setInstantiationMode("EXPLICIT")),$e(eu,tu,Aw(n)),$e(eu,tu,"esm2020")}/**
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
 */const Rw=5*60,Cw=$h("authIdTokenMaxAge")||Rw;let nu=null;const Pw=n=>async e=>{const t=e&&await e.getIdTokenResult(),r=t&&(new Date().getTime()-Date.parse(t.issuedAtTime))/1e3;if(r&&r>Cw)return;const s=t?.token;nu!==s&&(nu=s,await fetch(n,{method:s?"POST":"DELETE",headers:s?{Authorization:`Bearer ${s}`}:{}}))};function Dw(n=vs()){const e=Ut(n,"auth");if(e.isInitialized())return e.getImmediate();const t=e_(n,{popupRedirectResolver:Sw,persistence:[L_,S_,Id]}),r=$h("authTokenSyncURL");if(r&&typeof isSecureContext=="boolean"&&isSecureContext){const i=new URL(r,location.origin);if(location.origin===i.origin){const a=Pw(i.toString());v_(t,a,()=>a(t.currentUser)),w_(t,c=>a(c))}}const s=Fh("auth");return s&&n_(t,`http://${s}`),t}function Nw(){return document.getElementsByTagName("head")?.[0]??document}Wy({loadJS(n){return new Promise((e,t)=>{const r=document.createElement("script");r.setAttribute("src",n),r.onload=e,r.onerror=s=>{const i=dt("internal-error");i.customData=s,t(i)},r.type="text/javascript",r.charset="UTF-8",Nw().appendChild(r)})},gapiScript:"https://apis.google.com/js/api.js",recaptchaV2Script:"https://www.google.com/recaptcha/api.js",recaptchaEnterpriseScript:"https://www.google.com/recaptcha/enterprise.js?render="});kw("Browser");var ru=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var on,Pd;(function(){var n;/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/function e(_,p){function w(){}w.prototype=p.prototype,_.F=p.prototype,_.prototype=new w,_.prototype.constructor=_,_.D=function(m,E,T){for(var v=Array(arguments.length-2),q=2;q<arguments.length;q++)v[q-2]=arguments[q];return p.prototype[E].apply(m,v)}}function t(){this.blockSize=-1}function r(){this.blockSize=-1,this.blockSize=64,this.g=Array(4),this.C=Array(this.blockSize),this.o=this.h=0,this.u()}e(r,t),r.prototype.u=function(){this.g[0]=1732584193,this.g[1]=4023233417,this.g[2]=2562383102,this.g[3]=271733878,this.o=this.h=0};function s(_,p,w){w||(w=0);const m=Array(16);if(typeof p=="string")for(var E=0;E<16;++E)m[E]=p.charCodeAt(w++)|p.charCodeAt(w++)<<8|p.charCodeAt(w++)<<16|p.charCodeAt(w++)<<24;else for(E=0;E<16;++E)m[E]=p[w++]|p[w++]<<8|p[w++]<<16|p[w++]<<24;p=_.g[0],w=_.g[1],E=_.g[2];let T=_.g[3],v;v=p+(T^w&(E^T))+m[0]+3614090360&4294967295,p=w+(v<<7&4294967295|v>>>25),v=T+(E^p&(w^E))+m[1]+3905402710&4294967295,T=p+(v<<12&4294967295|v>>>20),v=E+(w^T&(p^w))+m[2]+606105819&4294967295,E=T+(v<<17&4294967295|v>>>15),v=w+(p^E&(T^p))+m[3]+3250441966&4294967295,w=E+(v<<22&4294967295|v>>>10),v=p+(T^w&(E^T))+m[4]+4118548399&4294967295,p=w+(v<<7&4294967295|v>>>25),v=T+(E^p&(w^E))+m[5]+1200080426&4294967295,T=p+(v<<12&4294967295|v>>>20),v=E+(w^T&(p^w))+m[6]+2821735955&4294967295,E=T+(v<<17&4294967295|v>>>15),v=w+(p^E&(T^p))+m[7]+4249261313&4294967295,w=E+(v<<22&4294967295|v>>>10),v=p+(T^w&(E^T))+m[8]+1770035416&4294967295,p=w+(v<<7&4294967295|v>>>25),v=T+(E^p&(w^E))+m[9]+2336552879&4294967295,T=p+(v<<12&4294967295|v>>>20),v=E+(w^T&(p^w))+m[10]+4294925233&4294967295,E=T+(v<<17&4294967295|v>>>15),v=w+(p^E&(T^p))+m[11]+2304563134&4294967295,w=E+(v<<22&4294967295|v>>>10),v=p+(T^w&(E^T))+m[12]+1804603682&4294967295,p=w+(v<<7&4294967295|v>>>25),v=T+(E^p&(w^E))+m[13]+4254626195&4294967295,T=p+(v<<12&4294967295|v>>>20),v=E+(w^T&(p^w))+m[14]+2792965006&4294967295,E=T+(v<<17&4294967295|v>>>15),v=w+(p^E&(T^p))+m[15]+1236535329&4294967295,w=E+(v<<22&4294967295|v>>>10),v=p+(E^T&(w^E))+m[1]+4129170786&4294967295,p=w+(v<<5&4294967295|v>>>27),v=T+(w^E&(p^w))+m[6]+3225465664&4294967295,T=p+(v<<9&4294967295|v>>>23),v=E+(p^w&(T^p))+m[11]+643717713&4294967295,E=T+(v<<14&4294967295|v>>>18),v=w+(T^p&(E^T))+m[0]+3921069994&4294967295,w=E+(v<<20&4294967295|v>>>12),v=p+(E^T&(w^E))+m[5]+3593408605&4294967295,p=w+(v<<5&4294967295|v>>>27),v=T+(w^E&(p^w))+m[10]+38016083&4294967295,T=p+(v<<9&4294967295|v>>>23),v=E+(p^w&(T^p))+m[15]+3634488961&4294967295,E=T+(v<<14&4294967295|v>>>18),v=w+(T^p&(E^T))+m[4]+3889429448&4294967295,w=E+(v<<20&4294967295|v>>>12),v=p+(E^T&(w^E))+m[9]+568446438&4294967295,p=w+(v<<5&4294967295|v>>>27),v=T+(w^E&(p^w))+m[14]+3275163606&4294967295,T=p+(v<<9&4294967295|v>>>23),v=E+(p^w&(T^p))+m[3]+4107603335&4294967295,E=T+(v<<14&4294967295|v>>>18),v=w+(T^p&(E^T))+m[8]+1163531501&4294967295,w=E+(v<<20&4294967295|v>>>12),v=p+(E^T&(w^E))+m[13]+2850285829&4294967295,p=w+(v<<5&4294967295|v>>>27),v=T+(w^E&(p^w))+m[2]+4243563512&4294967295,T=p+(v<<9&4294967295|v>>>23),v=E+(p^w&(T^p))+m[7]+1735328473&4294967295,E=T+(v<<14&4294967295|v>>>18),v=w+(T^p&(E^T))+m[12]+2368359562&4294967295,w=E+(v<<20&4294967295|v>>>12),v=p+(w^E^T)+m[5]+4294588738&4294967295,p=w+(v<<4&4294967295|v>>>28),v=T+(p^w^E)+m[8]+2272392833&4294967295,T=p+(v<<11&4294967295|v>>>21),v=E+(T^p^w)+m[11]+1839030562&4294967295,E=T+(v<<16&4294967295|v>>>16),v=w+(E^T^p)+m[14]+4259657740&4294967295,w=E+(v<<23&4294967295|v>>>9),v=p+(w^E^T)+m[1]+2763975236&4294967295,p=w+(v<<4&4294967295|v>>>28),v=T+(p^w^E)+m[4]+1272893353&4294967295,T=p+(v<<11&4294967295|v>>>21),v=E+(T^p^w)+m[7]+4139469664&4294967295,E=T+(v<<16&4294967295|v>>>16),v=w+(E^T^p)+m[10]+3200236656&4294967295,w=E+(v<<23&4294967295|v>>>9),v=p+(w^E^T)+m[13]+681279174&4294967295,p=w+(v<<4&4294967295|v>>>28),v=T+(p^w^E)+m[0]+3936430074&4294967295,T=p+(v<<11&4294967295|v>>>21),v=E+(T^p^w)+m[3]+3572445317&4294967295,E=T+(v<<16&4294967295|v>>>16),v=w+(E^T^p)+m[6]+76029189&4294967295,w=E+(v<<23&4294967295|v>>>9),v=p+(w^E^T)+m[9]+3654602809&4294967295,p=w+(v<<4&4294967295|v>>>28),v=T+(p^w^E)+m[12]+3873151461&4294967295,T=p+(v<<11&4294967295|v>>>21),v=E+(T^p^w)+m[15]+530742520&4294967295,E=T+(v<<16&4294967295|v>>>16),v=w+(E^T^p)+m[2]+3299628645&4294967295,w=E+(v<<23&4294967295|v>>>9),v=p+(E^(w|~T))+m[0]+4096336452&4294967295,p=w+(v<<6&4294967295|v>>>26),v=T+(w^(p|~E))+m[7]+1126891415&4294967295,T=p+(v<<10&4294967295|v>>>22),v=E+(p^(T|~w))+m[14]+2878612391&4294967295,E=T+(v<<15&4294967295|v>>>17),v=w+(T^(E|~p))+m[5]+4237533241&4294967295,w=E+(v<<21&4294967295|v>>>11),v=p+(E^(w|~T))+m[12]+1700485571&4294967295,p=w+(v<<6&4294967295|v>>>26),v=T+(w^(p|~E))+m[3]+2399980690&4294967295,T=p+(v<<10&4294967295|v>>>22),v=E+(p^(T|~w))+m[10]+4293915773&4294967295,E=T+(v<<15&4294967295|v>>>17),v=w+(T^(E|~p))+m[1]+2240044497&4294967295,w=E+(v<<21&4294967295|v>>>11),v=p+(E^(w|~T))+m[8]+1873313359&4294967295,p=w+(v<<6&4294967295|v>>>26),v=T+(w^(p|~E))+m[15]+4264355552&4294967295,T=p+(v<<10&4294967295|v>>>22),v=E+(p^(T|~w))+m[6]+2734768916&4294967295,E=T+(v<<15&4294967295|v>>>17),v=w+(T^(E|~p))+m[13]+1309151649&4294967295,w=E+(v<<21&4294967295|v>>>11),v=p+(E^(w|~T))+m[4]+4149444226&4294967295,p=w+(v<<6&4294967295|v>>>26),v=T+(w^(p|~E))+m[11]+3174756917&4294967295,T=p+(v<<10&4294967295|v>>>22),v=E+(p^(T|~w))+m[2]+718787259&4294967295,E=T+(v<<15&4294967295|v>>>17),v=w+(T^(E|~p))+m[9]+3951481745&4294967295,_.g[0]=_.g[0]+p&4294967295,_.g[1]=_.g[1]+(E+(v<<21&4294967295|v>>>11))&4294967295,_.g[2]=_.g[2]+E&4294967295,_.g[3]=_.g[3]+T&4294967295}r.prototype.v=function(_,p){p===void 0&&(p=_.length);const w=p-this.blockSize,m=this.C;let E=this.h,T=0;for(;T<p;){if(E==0)for(;T<=w;)s(this,_,T),T+=this.blockSize;if(typeof _=="string"){for(;T<p;)if(m[E++]=_.charCodeAt(T++),E==this.blockSize){s(this,m),E=0;break}}else for(;T<p;)if(m[E++]=_[T++],E==this.blockSize){s(this,m),E=0;break}}this.h=E,this.o+=p},r.prototype.A=function(){var _=Array((this.h<56?this.blockSize:this.blockSize*2)-this.h);_[0]=128;for(var p=1;p<_.length-8;++p)_[p]=0;p=this.o*8;for(var w=_.length-8;w<_.length;++w)_[w]=p&255,p/=256;for(this.v(_),_=Array(16),p=0,w=0;w<4;++w)for(let m=0;m<32;m+=8)_[p++]=this.g[w]>>>m&255;return _};function i(_,p){var w=c;return Object.prototype.hasOwnProperty.call(w,_)?w[_]:w[_]=p(_)}function a(_,p){this.h=p;const w=[];let m=!0;for(let E=_.length-1;E>=0;E--){const T=_[E]|0;m&&T==p||(w[E]=T,m=!1)}this.g=w}var c={};function u(_){return-128<=_&&_<128?i(_,function(p){return new a([p|0],p<0?-1:0)}):new a([_|0],_<0?-1:0)}function h(_){if(isNaN(_)||!isFinite(_))return y;if(_<0)return S(h(-_));const p=[];let w=1;for(let m=0;_>=w;m++)p[m]=_/w|0,w*=4294967296;return new a(p,0)}function f(_,p){if(_.length==0)throw Error("number format error: empty string");if(p=p||10,p<2||36<p)throw Error("radix out of range: "+p);if(_.charAt(0)=="-")return S(f(_.substring(1),p));if(_.indexOf("-")>=0)throw Error('number format error: interior "-" character');const w=h(Math.pow(p,8));let m=y;for(let T=0;T<_.length;T+=8){var E=Math.min(8,_.length-T);const v=parseInt(_.substring(T,T+E),p);E<8?(E=h(Math.pow(p,E)),m=m.j(E).add(h(v))):(m=m.j(w),m=m.add(h(v)))}return m}var y=u(0),I=u(1),A=u(16777216);n=a.prototype,n.m=function(){if(P(this))return-S(this).m();let _=0,p=1;for(let w=0;w<this.g.length;w++){const m=this.i(w);_+=(m>=0?m:4294967296+m)*p,p*=4294967296}return _},n.toString=function(_){if(_=_||10,_<2||36<_)throw Error("radix out of range: "+_);if(C(this))return"0";if(P(this))return"-"+S(this).toString(_);const p=h(Math.pow(_,6));var w=this;let m="";for(;;){const E=D(w,p).g;w=M(w,E.j(p));let T=((w.g.length>0?w.g[0]:w.h)>>>0).toString(_);if(w=E,C(w))return T+m;for(;T.length<6;)T="0"+T;m=T+m}},n.i=function(_){return _<0?0:_<this.g.length?this.g[_]:this.h};function C(_){if(_.h!=0)return!1;for(let p=0;p<_.g.length;p++)if(_.g[p]!=0)return!1;return!0}function P(_){return _.h==-1}n.l=function(_){return _=M(this,_),P(_)?-1:C(_)?0:1};function S(_){const p=_.g.length,w=[];for(let m=0;m<p;m++)w[m]=~_.g[m];return new a(w,~_.h).add(I)}n.abs=function(){return P(this)?S(this):this},n.add=function(_){const p=Math.max(this.g.length,_.g.length),w=[];let m=0;for(let E=0;E<=p;E++){let T=m+(this.i(E)&65535)+(_.i(E)&65535),v=(T>>>16)+(this.i(E)>>>16)+(_.i(E)>>>16);m=v>>>16,T&=65535,v&=65535,w[E]=v<<16|T}return new a(w,w[w.length-1]&-2147483648?-1:0)};function M(_,p){return _.add(S(p))}n.j=function(_){if(C(this)||C(_))return y;if(P(this))return P(_)?S(this).j(S(_)):S(S(this).j(_));if(P(_))return S(this.j(S(_)));if(this.l(A)<0&&_.l(A)<0)return h(this.m()*_.m());const p=this.g.length+_.g.length,w=[];for(var m=0;m<2*p;m++)w[m]=0;for(m=0;m<this.g.length;m++)for(let E=0;E<_.g.length;E++){const T=this.i(m)>>>16,v=this.i(m)&65535,q=_.i(E)>>>16,W=_.i(E)&65535;w[2*m+2*E]+=v*W,U(w,2*m+2*E),w[2*m+2*E+1]+=T*W,U(w,2*m+2*E+1),w[2*m+2*E+1]+=v*q,U(w,2*m+2*E+1),w[2*m+2*E+2]+=T*q,U(w,2*m+2*E+2)}for(_=0;_<p;_++)w[_]=w[2*_+1]<<16|w[2*_];for(_=p;_<2*p;_++)w[_]=0;return new a(w,0)};function U(_,p){for(;(_[p]&65535)!=_[p];)_[p+1]+=_[p]>>>16,_[p]&=65535,p++}function V(_,p){this.g=_,this.h=p}function D(_,p){if(C(p))throw Error("division by zero");if(C(_))return new V(y,y);if(P(_))return p=D(S(_),p),new V(S(p.g),S(p.h));if(P(p))return p=D(_,S(p)),new V(S(p.g),p.h);if(_.g.length>30){if(P(_)||P(p))throw Error("slowDivide_ only works with positive integers.");for(var w=I,m=p;m.l(_)<=0;)w=O(w),m=O(m);var E=L(w,1),T=L(m,1);for(m=L(m,2),w=L(w,2);!C(m);){var v=T.add(m);v.l(_)<=0&&(E=E.add(w),T=v),m=L(m,1),w=L(w,1)}return p=M(_,E.j(p)),new V(E,p)}for(E=y;_.l(p)>=0;){for(w=Math.max(1,Math.floor(_.m()/p.m())),m=Math.ceil(Math.log(w)/Math.LN2),m=m<=48?1:Math.pow(2,m-48),T=h(w),v=T.j(p);P(v)||v.l(_)>0;)w-=m,T=h(w),v=T.j(p);C(T)&&(T=I),E=E.add(T),_=M(_,v)}return new V(E,_)}n.B=function(_){return D(this,_).h},n.and=function(_){const p=Math.max(this.g.length,_.g.length),w=[];for(let m=0;m<p;m++)w[m]=this.i(m)&_.i(m);return new a(w,this.h&_.h)},n.or=function(_){const p=Math.max(this.g.length,_.g.length),w=[];for(let m=0;m<p;m++)w[m]=this.i(m)|_.i(m);return new a(w,this.h|_.h)},n.xor=function(_){const p=Math.max(this.g.length,_.g.length),w=[];for(let m=0;m<p;m++)w[m]=this.i(m)^_.i(m);return new a(w,this.h^_.h)};function O(_){const p=_.g.length+1,w=[];for(let m=0;m<p;m++)w[m]=_.i(m)<<1|_.i(m-1)>>>31;return new a(w,_.h)}function L(_,p){const w=p>>5;p%=32;const m=_.g.length-w,E=[];for(let T=0;T<m;T++)E[T]=p>0?_.i(T+w)>>>p|_.i(T+w+1)<<32-p:_.i(T+w);return new a(E,_.h)}r.prototype.digest=r.prototype.A,r.prototype.reset=r.prototype.u,r.prototype.update=r.prototype.v,Pd=r,a.prototype.add=a.prototype.add,a.prototype.multiply=a.prototype.j,a.prototype.modulo=a.prototype.B,a.prototype.compare=a.prototype.l,a.prototype.toNumber=a.prototype.m,a.prototype.toString=a.prototype.toString,a.prototype.getBits=a.prototype.i,a.fromNumber=h,a.fromString=f,on=a}).apply(typeof ru<"u"?ru:typeof self<"u"?self:typeof window<"u"?window:{});var zs=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var Dd,jr,Nd,ni,ea,Od,Md,Vd;(function(){var n,e=Object.defineProperty;function t(o){o=[typeof globalThis=="object"&&globalThis,o,typeof window=="object"&&window,typeof self=="object"&&self,typeof zs=="object"&&zs];for(var l=0;l<o.length;++l){var d=o[l];if(d&&d.Math==Math)return d}throw Error("Cannot find global object")}var r=t(this);function s(o,l){if(l)e:{var d=r;o=o.split(".");for(var g=0;g<o.length-1;g++){var b=o[g];if(!(b in d))break e;d=d[b]}o=o[o.length-1],g=d[o],l=l(g),l!=g&&l!=null&&e(d,o,{configurable:!0,writable:!0,value:l})}}s("Symbol.dispose",function(o){return o||Symbol("Symbol.dispose")}),s("Array.prototype.values",function(o){return o||function(){return this[Symbol.iterator]()}}),s("Object.entries",function(o){return o||function(l){var d=[],g;for(g in l)Object.prototype.hasOwnProperty.call(l,g)&&d.push([g,l[g]]);return d}});/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/var i=i||{},a=this||self;function c(o){var l=typeof o;return l=="object"&&o!=null||l=="function"}function u(o,l,d){return o.call.apply(o.bind,arguments)}function h(o,l,d){return h=u,h.apply(null,arguments)}function f(o,l){var d=Array.prototype.slice.call(arguments,1);return function(){var g=d.slice();return g.push.apply(g,arguments),o.apply(this,g)}}function y(o,l){function d(){}d.prototype=l.prototype,o.Z=l.prototype,o.prototype=new d,o.prototype.constructor=o,o.Ob=function(g,b,k){for(var x=Array(arguments.length-2),se=2;se<arguments.length;se++)x[se-2]=arguments[se];return l.prototype[b].apply(g,x)}}var I=typeof AsyncContext<"u"&&typeof AsyncContext.Snapshot=="function"?o=>o&&AsyncContext.Snapshot.wrap(o):o=>o;function A(o){const l=o.length;if(l>0){const d=Array(l);for(let g=0;g<l;g++)d[g]=o[g];return d}return[]}function C(o,l){for(let g=1;g<arguments.length;g++){const b=arguments[g];var d=typeof b;if(d=d!="object"?d:b?Array.isArray(b)?"array":d:"null",d=="array"||d=="object"&&typeof b.length=="number"){d=o.length||0;const k=b.length||0;o.length=d+k;for(let x=0;x<k;x++)o[d+x]=b[x]}else o.push(b)}}class P{constructor(l,d){this.i=l,this.j=d,this.h=0,this.g=null}get(){let l;return this.h>0?(this.h--,l=this.g,this.g=l.next,l.next=null):l=this.i(),l}}function S(o){a.setTimeout(()=>{throw o},0)}function M(){var o=_;let l=null;return o.g&&(l=o.g,o.g=o.g.next,o.g||(o.h=null),l.next=null),l}class U{constructor(){this.h=this.g=null}add(l,d){const g=V.get();g.set(l,d),this.h?this.h.next=g:this.g=g,this.h=g}}var V=new P(()=>new D,o=>o.reset());class D{constructor(){this.next=this.g=this.h=null}set(l,d){this.h=l,this.g=d,this.next=null}reset(){this.next=this.g=this.h=null}}let O,L=!1,_=new U,p=()=>{const o=Promise.resolve(void 0);O=()=>{o.then(w)}};function w(){for(var o;o=M();){try{o.h.call(o.g)}catch(d){S(d)}var l=V;l.j(o),l.h<100&&(l.h++,o.next=l.g,l.g=o)}L=!1}function m(){this.u=this.u,this.C=this.C}m.prototype.u=!1,m.prototype.dispose=function(){this.u||(this.u=!0,this.N())},m.prototype[Symbol.dispose]=function(){this.dispose()},m.prototype.N=function(){if(this.C)for(;this.C.length;)this.C.shift()()};function E(o,l){this.type=o,this.g=this.target=l,this.defaultPrevented=!1}E.prototype.h=function(){this.defaultPrevented=!0};var T=function(){if(!a.addEventListener||!Object.defineProperty)return!1;var o=!1,l=Object.defineProperty({},"passive",{get:function(){o=!0}});try{const d=()=>{};a.addEventListener("test",d,l),a.removeEventListener("test",d,l)}catch{}return o}();function v(o){return/^[\s\xa0]*$/.test(o)}function q(o,l){E.call(this,o?o.type:""),this.relatedTarget=this.g=this.target=null,this.button=this.screenY=this.screenX=this.clientY=this.clientX=0,this.key="",this.metaKey=this.shiftKey=this.altKey=this.ctrlKey=!1,this.state=null,this.pointerId=0,this.pointerType="",this.i=null,o&&this.init(o,l)}y(q,E),q.prototype.init=function(o,l){const d=this.type=o.type,g=o.changedTouches&&o.changedTouches.length?o.changedTouches[0]:null;this.target=o.target||o.srcElement,this.g=l,l=o.relatedTarget,l||(d=="mouseover"?l=o.fromElement:d=="mouseout"&&(l=o.toElement)),this.relatedTarget=l,g?(this.clientX=g.clientX!==void 0?g.clientX:g.pageX,this.clientY=g.clientY!==void 0?g.clientY:g.pageY,this.screenX=g.screenX||0,this.screenY=g.screenY||0):(this.clientX=o.clientX!==void 0?o.clientX:o.pageX,this.clientY=o.clientY!==void 0?o.clientY:o.pageY,this.screenX=o.screenX||0,this.screenY=o.screenY||0),this.button=o.button,this.key=o.key||"",this.ctrlKey=o.ctrlKey,this.altKey=o.altKey,this.shiftKey=o.shiftKey,this.metaKey=o.metaKey,this.pointerId=o.pointerId||0,this.pointerType=o.pointerType,this.state=o.state,this.i=o,o.defaultPrevented&&q.Z.h.call(this)},q.prototype.h=function(){q.Z.h.call(this);const o=this.i;o.preventDefault?o.preventDefault():o.returnValue=!1};var W="closure_listenable_"+(Math.random()*1e6|0),Te=0;function Z(o,l,d,g,b){this.listener=o,this.proxy=null,this.src=l,this.type=d,this.capture=!!g,this.ha=b,this.key=++Te,this.da=this.fa=!1}function he(o){o.da=!0,o.listener=null,o.proxy=null,o.src=null,o.ha=null}function de(o,l,d){for(const g in o)l.call(d,o[g],g,o)}function re(o,l){for(const d in o)l.call(void 0,o[d],d,o)}function J(o){const l={};for(const d in o)l[d]=o[d];return l}const F="constructor hasOwnProperty isPrototypeOf propertyIsEnumerable toLocaleString toString valueOf".split(" ");function G(o,l){let d,g;for(let b=1;b<arguments.length;b++){g=arguments[b];for(d in g)o[d]=g[d];for(let k=0;k<F.length;k++)d=F[k],Object.prototype.hasOwnProperty.call(g,d)&&(o[d]=g[d])}}function j(o){this.src=o,this.g={},this.h=0}j.prototype.add=function(o,l,d,g,b){const k=o.toString();o=this.g[k],o||(o=this.g[k]=[],this.h++);const x=Ce(o,l,g,b);return x>-1?(l=o[x],d||(l.fa=!1)):(l=new Z(l,this.src,k,!!g,b),l.fa=d,o.push(l)),l};function ee(o,l){const d=l.type;if(d in o.g){var g=o.g[d],b=Array.prototype.indexOf.call(g,l,void 0),k;(k=b>=0)&&Array.prototype.splice.call(g,b,1),k&&(he(l),o.g[d].length==0&&(delete o.g[d],o.h--))}}function Ce(o,l,d,g){for(let b=0;b<o.length;++b){const k=o[b];if(!k.da&&k.listener==l&&k.capture==!!d&&k.ha==g)return b}return-1}var ct="closure_lm_"+(Math.random()*1e6|0),wn={};function $(o,l,d,g,b){if(Array.isArray(l)){for(let k=0;k<l.length;k++)$(o,l[k],d,g,b);return null}return d=vr(d),o&&o[W]?o.J(l,d,c(g)?!!g.capture:!1,b):B(o,l,d,!1,g,b)}function B(o,l,d,g,b,k){if(!l)throw Error("Invalid event type");const x=c(b)?!!b.capture:!!b;let se=Bn(o);if(se||(o[ct]=se=new j(o)),d=se.add(l,d,g,x,k),d.proxy)return d;if(g=pe(),d.proxy=g,g.src=o,g.listener=d,o.addEventListener)T||(b=x),b===void 0&&(b=!1),o.addEventListener(l.toString(),g,b);else if(o.attachEvent)o.attachEvent(zt(l.toString()),g);else if(o.addListener&&o.removeListener)o.addListener(g);else throw Error("addEventListener and attachEvent are unavailable.");return d}function pe(){function o(d){return l.call(o.src,o.listener,d)}const l=vn;return o}function wr(o,l,d,g,b){if(Array.isArray(l))for(var k=0;k<l.length;k++)wr(o,l[k],d,g,b);else g=c(g)?!!g.capture:!!g,d=vr(d),o&&o[W]?(o=o.i,k=String(l).toString(),k in o.g&&(l=o.g[k],d=Ce(l,d,g,b),d>-1&&(he(l[d]),Array.prototype.splice.call(l,d,1),l.length==0&&(delete o.g[k],o.h--)))):o&&(o=Bn(o))&&(l=o.g[l.toString()],o=-1,l&&(o=Ce(l,d,g,b)),(d=o>-1?l[o]:null)&&Rt(d))}function Rt(o){if(typeof o!="number"&&o&&!o.da){var l=o.src;if(l&&l[W])ee(l.i,o);else{var d=o.type,g=o.proxy;l.removeEventListener?l.removeEventListener(d,g,o.capture):l.detachEvent?l.detachEvent(zt(d),g):l.addListener&&l.removeListener&&l.removeListener(g),(d=Bn(l))?(ee(d,o),d.h==0&&(d.src=null,l[ct]=null)):he(o)}}}function zt(o){return o in wn?wn[o]:wn[o]="on"+o}function vn(o,l){if(o.da)o=!0;else{l=new q(l,this);const d=o.listener,g=o.ha||o.src;o.fa&&Rt(o),o=d.call(g,l)}return o}function Bn(o){return o=o[ct],o instanceof j?o:null}var jt="__closure_events_fn_"+(Math.random()*1e9>>>0);function vr(o){return typeof o=="function"?o:(o[jt]||(o[jt]=function(l){return o.handleEvent(l)}),o[jt])}function le(){m.call(this),this.i=new j(this),this.M=this,this.G=null}y(le,m),le.prototype[W]=!0,le.prototype.removeEventListener=function(o,l,d,g){wr(this,o,l,d,g)};function ye(o,l){var d,g=o.G;if(g)for(d=[];g;g=g.G)d.push(g);if(o=o.M,g=l.type||l,typeof l=="string")l=new E(l,o);else if(l instanceof E)l.target=l.target||o;else{var b=l;l=new E(g,o),G(l,b)}b=!0;let k,x;if(d)for(x=d.length-1;x>=0;x--)k=l.g=d[x],b=rt(k,g,!0,l)&&b;if(k=l.g=o,b=rt(k,g,!0,l)&&b,b=rt(k,g,!1,l)&&b,d)for(x=0;x<d.length;x++)k=l.g=d[x],b=rt(k,g,!1,l)&&b}le.prototype.N=function(){if(le.Z.N.call(this),this.i){var o=this.i;for(const l in o.g){const d=o.g[l];for(let g=0;g<d.length;g++)he(d[g]);delete o.g[l],o.h--}}this.G=null},le.prototype.J=function(o,l,d,g){return this.i.add(String(o),l,!1,d,g)},le.prototype.K=function(o,l,d,g){return this.i.add(String(o),l,!0,d,g)};function rt(o,l,d,g){if(l=o.i.g[String(l)],!l)return!0;l=l.concat();let b=!0;for(let k=0;k<l.length;++k){const x=l[k];if(x&&!x.da&&x.capture==d){const se=x.listener,Pe=x.ha||x.src;x.fa&&ee(o.i,x),b=se.call(Pe,g)!==!1&&b}}return b&&!g.defaultPrevented}function ze(o,l){if(typeof o!="function")if(o&&typeof o.handleEvent=="function")o=h(o.handleEvent,o);else throw Error("Invalid listener argument");return Number(l)>2147483647?-1:a.setTimeout(o,l||0)}function Mc(o){o.g=ze(()=>{o.g=null,o.i&&(o.i=!1,Mc(o))},o.l);const l=o.h;o.h=null,o.m.apply(null,l)}class lm extends m{constructor(l,d){super(),this.m=l,this.l=d,this.h=null,this.i=!1,this.g=null}j(l){this.h=arguments,this.g?this.i=!0:Mc(this)}N(){super.N(),this.g&&(a.clearTimeout(this.g),this.g=null,this.i=!1,this.h=null)}}function Er(o){m.call(this),this.h=o,this.g={}}y(Er,m);var Vc=[];function Lc(o){de(o.g,function(l,d){this.g.hasOwnProperty(d)&&Rt(l)},o),o.g={}}Er.prototype.N=function(){Er.Z.N.call(this),Lc(this)},Er.prototype.handleEvent=function(){throw Error("EventHandler.handleEvent not implemented")};var io=a.JSON.stringify,um=a.JSON.parse,hm=class{stringify(o){return a.JSON.stringify(o,void 0)}parse(o){return a.JSON.parse(o,void 0)}};function xc(){}function Fc(){}var Ir={OPEN:"a",hb:"b",ERROR:"c",tb:"d"};function oo(){E.call(this,"d")}y(oo,E);function ao(){E.call(this,"c")}y(ao,E);var En={},Uc=null;function Ps(){return Uc=Uc||new le}En.Ia="serverreachability";function $c(o){E.call(this,En.Ia,o)}y($c,E);function Tr(o){const l=Ps();ye(l,new $c(l))}En.STAT_EVENT="statevent";function Bc(o,l){E.call(this,En.STAT_EVENT,o),this.stat=l}y(Bc,E);function Ke(o){const l=Ps();ye(l,new Bc(l,o))}En.Ja="timingevent";function zc(o,l){E.call(this,En.Ja,o),this.size=l}y(zc,E);function Sr(o,l){if(typeof o!="function")throw Error("Fn must not be null and must be a function");return a.setTimeout(function(){o()},l)}function br(){this.g=!0}br.prototype.ua=function(){this.g=!1};function dm(o,l,d,g,b,k){o.info(function(){if(o.g)if(k){var x="",se=k.split("&");for(let me=0;me<se.length;me++){var Pe=se[me].split("=");if(Pe.length>1){const Me=Pe[0];Pe=Pe[1];const mt=Me.split("_");x=mt.length>=2&&mt[1]=="type"?x+(Me+"="+Pe+"&"):x+(Me+"=redacted&")}}}else x=null;else x=k;return"XMLHTTP REQ ("+g+") [attempt "+b+"]: "+l+`
`+d+`
`+x})}function fm(o,l,d,g,b,k,x){o.info(function(){return"XMLHTTP RESP ("+g+") [ attempt "+b+"]: "+l+`
`+d+`
`+k+" "+x})}function zn(o,l,d,g){o.info(function(){return"XMLHTTP TEXT ("+l+"): "+mm(o,d)+(g?" "+g:"")})}function pm(o,l){o.info(function(){return"TIMEOUT: "+l})}br.prototype.info=function(){};function mm(o,l){if(!o.g)return l;if(!l)return null;try{const k=JSON.parse(l);if(k){for(o=0;o<k.length;o++)if(Array.isArray(k[o])){var d=k[o];if(!(d.length<2)){var g=d[1];if(Array.isArray(g)&&!(g.length<1)){var b=g[0];if(b!="noop"&&b!="stop"&&b!="close")for(let x=1;x<g.length;x++)g[x]=""}}}}return io(k)}catch{return l}}var Ds={NO_ERROR:0,cb:1,qb:2,pb:3,kb:4,ob:5,rb:6,Ga:7,TIMEOUT:8,ub:9},jc={ib:"complete",Fb:"success",ERROR:"error",Ga:"abort",xb:"ready",yb:"readystatechange",TIMEOUT:"timeout",sb:"incrementaldata",wb:"progress",lb:"downloadprogress",Nb:"uploadprogress"},qc;function co(){}y(co,xc),co.prototype.g=function(){return new XMLHttpRequest},qc=new co;function Ar(o){return encodeURIComponent(String(o))}function gm(o){var l=1;o=o.split(":");const d=[];for(;l>0&&o.length;)d.push(o.shift()),l--;return o.length&&d.push(o.join(":")),d}function qt(o,l,d,g){this.j=o,this.i=l,this.l=d,this.S=g||1,this.V=new Er(this),this.H=45e3,this.J=null,this.o=!1,this.u=this.B=this.A=this.M=this.F=this.T=this.D=null,this.G=[],this.g=null,this.C=0,this.m=this.v=null,this.X=-1,this.K=!1,this.P=0,this.O=null,this.W=this.L=this.U=this.R=!1,this.h=new Hc}function Hc(){this.i=null,this.g="",this.h=!1}var Wc={},lo={};function uo(o,l,d){o.M=1,o.A=Os(pt(l)),o.u=d,o.R=!0,Gc(o,null)}function Gc(o,l){o.F=Date.now(),Ns(o),o.B=pt(o.A);var d=o.B,g=o.S;Array.isArray(g)||(g=[String(g)]),ol(d.i,"t",g),o.C=0,d=o.j.L,o.h=new Hc,o.g=Sl(o.j,d?l:null,!o.u),o.P>0&&(o.O=new lm(h(o.Y,o,o.g),o.P)),l=o.V,d=o.g,g=o.ba;var b="readystatechange";Array.isArray(b)||(b&&(Vc[0]=b.toString()),b=Vc);for(let k=0;k<b.length;k++){const x=$(d,b[k],g||l.handleEvent,!1,l.h||l);if(!x)break;l.g[x.key]=x}l=o.J?J(o.J):{},o.u?(o.v||(o.v="POST"),l["Content-Type"]="application/x-www-form-urlencoded",o.g.ea(o.B,o.v,o.u,l)):(o.v="GET",o.g.ea(o.B,o.v,null,l)),Tr(),dm(o.i,o.v,o.B,o.l,o.S,o.u)}qt.prototype.ba=function(o){o=o.target;const l=this.O;l&&Gt(o)==3?l.j():this.Y(o)},qt.prototype.Y=function(o){try{if(o==this.g)e:{const se=Gt(this.g),Pe=this.g.ya(),me=this.g.ca();if(!(se<3)&&(se!=3||this.g&&(this.h.h||this.g.la()||fl(this.g)))){this.K||se!=4||Pe==7||(Pe==8||me<=0?Tr(3):Tr(2)),ho(this);var l=this.g.ca();this.X=l;var d=ym(this);if(this.o=l==200,fm(this.i,this.v,this.B,this.l,this.S,se,l),this.o){if(this.U&&!this.L){t:{if(this.g){var g,b=this.g;if((g=b.g?b.g.getResponseHeader("X-HTTP-Initial-Response"):null)&&!v(g)){var k=g;break t}}k=null}if(o=k)zn(this.i,this.l,o,"Initial handshake response via X-HTTP-Initial-Response"),this.L=!0,fo(this,o);else{this.o=!1,this.m=3,Ke(12),In(this),kr(this);break e}}if(this.R){o=!0;let Me;for(;!this.K&&this.C<d.length;)if(Me=_m(this,d),Me==lo){se==4&&(this.m=4,Ke(14),o=!1),zn(this.i,this.l,null,"[Incomplete Response]");break}else if(Me==Wc){this.m=4,Ke(15),zn(this.i,this.l,d,"[Invalid Chunk]"),o=!1;break}else zn(this.i,this.l,Me,null),fo(this,Me);if(Kc(this)&&this.C!=0&&(this.h.g=this.h.g.slice(this.C),this.C=0),se!=4||d.length!=0||this.h.h||(this.m=1,Ke(16),o=!1),this.o=this.o&&o,!o)zn(this.i,this.l,d,"[Invalid Chunked Response]"),In(this),kr(this);else if(d.length>0&&!this.W){this.W=!0;var x=this.j;x.g==this&&x.aa&&!x.P&&(x.j.info("Great, no buffering proxy detected. Bytes received: "+d.length),Eo(x),x.P=!0,Ke(11))}}else zn(this.i,this.l,d,null),fo(this,d);se==4&&In(this),this.o&&!this.K&&(se==4?vl(this.j,this):(this.o=!1,Ns(this)))}else Nm(this.g),l==400&&d.indexOf("Unknown SID")>0?(this.m=3,Ke(12)):(this.m=0,Ke(13)),In(this),kr(this)}}}catch{}finally{}};function ym(o){if(!Kc(o))return o.g.la();const l=fl(o.g);if(l==="")return"";let d="";const g=l.length,b=Gt(o.g)==4;if(!o.h.i){if(typeof TextDecoder>"u")return In(o),kr(o),"";o.h.i=new a.TextDecoder}for(let k=0;k<g;k++)o.h.h=!0,d+=o.h.i.decode(l[k],{stream:!(b&&k==g-1)});return l.length=0,o.h.g+=d,o.C=0,o.h.g}function Kc(o){return o.g?o.v=="GET"&&o.M!=2&&o.j.Aa:!1}function _m(o,l){var d=o.C,g=l.indexOf(`
`,d);return g==-1?lo:(d=Number(l.substring(d,g)),isNaN(d)?Wc:(g+=1,g+d>l.length?lo:(l=l.slice(g,g+d),o.C=g+d,l)))}qt.prototype.cancel=function(){this.K=!0,In(this)};function Ns(o){o.T=Date.now()+o.H,Jc(o,o.H)}function Jc(o,l){if(o.D!=null)throw Error("WatchDog timer not null");o.D=Sr(h(o.aa,o),l)}function ho(o){o.D&&(a.clearTimeout(o.D),o.D=null)}qt.prototype.aa=function(){this.D=null;const o=Date.now();o-this.T>=0?(pm(this.i,this.B),this.M!=2&&(Tr(),Ke(17)),In(this),this.m=2,kr(this)):Jc(this,this.T-o)};function kr(o){o.j.I==0||o.K||vl(o.j,o)}function In(o){ho(o);var l=o.O;l&&typeof l.dispose=="function"&&l.dispose(),o.O=null,Lc(o.V),o.g&&(l=o.g,o.g=null,l.abort(),l.dispose())}function fo(o,l){try{var d=o.j;if(d.I!=0&&(d.g==o||po(d.h,o))){if(!o.L&&po(d.h,o)&&d.I==3){try{var g=d.Ba.g.parse(l)}catch{g=null}if(Array.isArray(g)&&g.length==3){var b=g;if(b[0]==0){e:if(!d.v){if(d.g)if(d.g.F+3e3<o.F)Fs(d),Ls(d);else break e;vo(d),Ke(18)}}else d.xa=b[1],0<d.xa-d.K&&b[2]<37500&&d.F&&d.A==0&&!d.C&&(d.C=Sr(h(d.Va,d),6e3));Xc(d.h)<=1&&d.ta&&(d.ta=void 0)}else Sn(d,11)}else if((o.L||d.g==o)&&Fs(d),!v(l))for(b=d.Ba.g.parse(l),l=0;l<b.length;l++){let me=b[l];const Me=me[0];if(!(Me<=d.K))if(d.K=Me,me=me[1],d.I==2)if(me[0]=="c"){d.M=me[1],d.ba=me[2];const mt=me[3];mt!=null&&(d.ka=mt,d.j.info("VER="+d.ka));const bn=me[4];bn!=null&&(d.za=bn,d.j.info("SVER="+d.za));const Kt=me[5];Kt!=null&&typeof Kt=="number"&&Kt>0&&(g=1.5*Kt,d.O=g,d.j.info("backChannelRequestTimeoutMs_="+g)),g=d;const Jt=o.g;if(Jt){const $s=Jt.g?Jt.g.getResponseHeader("X-Client-Wire-Protocol"):null;if($s){var k=g.h;k.g||$s.indexOf("spdy")==-1&&$s.indexOf("quic")==-1&&$s.indexOf("h2")==-1||(k.j=k.l,k.g=new Set,k.h&&(mo(k,k.h),k.h=null))}if(g.G){const Io=Jt.g?Jt.g.getResponseHeader("X-HTTP-Session-Id"):null;Io&&(g.wa=Io,_e(g.J,g.G,Io))}}d.I=3,d.l&&d.l.ra(),d.aa&&(d.T=Date.now()-o.F,d.j.info("Handshake RTT: "+d.T+"ms")),g=d;var x=o;if(g.na=Tl(g,g.L?g.ba:null,g.W),x.L){Zc(g.h,x);var se=x,Pe=g.O;Pe&&(se.H=Pe),se.D&&(ho(se),Ns(se)),g.g=x}else _l(g);d.i.length>0&&xs(d)}else me[0]!="stop"&&me[0]!="close"||Sn(d,7);else d.I==3&&(me[0]=="stop"||me[0]=="close"?me[0]=="stop"?Sn(d,7):wo(d):me[0]!="noop"&&d.l&&d.l.qa(me),d.A=0)}}Tr(4)}catch{}}var wm=class{constructor(o,l){this.g=o,this.map=l}};function Yc(o){this.l=o||10,a.PerformanceNavigationTiming?(o=a.performance.getEntriesByType("navigation"),o=o.length>0&&(o[0].nextHopProtocol=="hq"||o[0].nextHopProtocol=="h2")):o=!!(a.chrome&&a.chrome.loadTimes&&a.chrome.loadTimes()&&a.chrome.loadTimes().wasFetchedViaSpdy),this.j=o?this.l:1,this.g=null,this.j>1&&(this.g=new Set),this.h=null,this.i=[]}function Qc(o){return o.h?!0:o.g?o.g.size>=o.j:!1}function Xc(o){return o.h?1:o.g?o.g.size:0}function po(o,l){return o.h?o.h==l:o.g?o.g.has(l):!1}function mo(o,l){o.g?o.g.add(l):o.h=l}function Zc(o,l){o.h&&o.h==l?o.h=null:o.g&&o.g.has(l)&&o.g.delete(l)}Yc.prototype.cancel=function(){if(this.i=el(this),this.h)this.h.cancel(),this.h=null;else if(this.g&&this.g.size!==0){for(const o of this.g.values())o.cancel();this.g.clear()}};function el(o){if(o.h!=null)return o.i.concat(o.h.G);if(o.g!=null&&o.g.size!==0){let l=o.i;for(const d of o.g.values())l=l.concat(d.G);return l}return A(o.i)}var tl=RegExp("^(?:([^:/?#.]+):)?(?://(?:([^\\\\/?#]*)@)?([^\\\\/?#]*?)(?::([0-9]+))?(?=[\\\\/?#]|$))?([^?#]+)?(?:\\?([^#]*))?(?:#([\\s\\S]*))?$");function vm(o,l){if(o){o=o.split("&");for(let d=0;d<o.length;d++){const g=o[d].indexOf("=");let b,k=null;g>=0?(b=o[d].substring(0,g),k=o[d].substring(g+1)):b=o[d],l(b,k?decodeURIComponent(k.replace(/\+/g," ")):"")}}}function Ht(o){this.g=this.o=this.j="",this.u=null,this.m=this.h="",this.l=!1;let l;o instanceof Ht?(this.l=o.l,Rr(this,o.j),this.o=o.o,this.g=o.g,Cr(this,o.u),this.h=o.h,go(this,al(o.i)),this.m=o.m):o&&(l=String(o).match(tl))?(this.l=!1,Rr(this,l[1]||"",!0),this.o=Pr(l[2]||""),this.g=Pr(l[3]||"",!0),Cr(this,l[4]),this.h=Pr(l[5]||"",!0),go(this,l[6]||"",!0),this.m=Pr(l[7]||"")):(this.l=!1,this.i=new Nr(null,this.l))}Ht.prototype.toString=function(){const o=[];var l=this.j;l&&o.push(Dr(l,nl,!0),":");var d=this.g;return(d||l=="file")&&(o.push("//"),(l=this.o)&&o.push(Dr(l,nl,!0),"@"),o.push(Ar(d).replace(/%25([0-9a-fA-F]{2})/g,"%$1")),d=this.u,d!=null&&o.push(":",String(d))),(d=this.h)&&(this.g&&d.charAt(0)!="/"&&o.push("/"),o.push(Dr(d,d.charAt(0)=="/"?Tm:Im,!0))),(d=this.i.toString())&&o.push("?",d),(d=this.m)&&o.push("#",Dr(d,bm)),o.join("")},Ht.prototype.resolve=function(o){const l=pt(this);let d=!!o.j;d?Rr(l,o.j):d=!!o.o,d?l.o=o.o:d=!!o.g,d?l.g=o.g:d=o.u!=null;var g=o.h;if(d)Cr(l,o.u);else if(d=!!o.h){if(g.charAt(0)!="/")if(this.g&&!this.h)g="/"+g;else{var b=l.h.lastIndexOf("/");b!=-1&&(g=l.h.slice(0,b+1)+g)}if(b=g,b==".."||b==".")g="";else if(b.indexOf("./")!=-1||b.indexOf("/.")!=-1){g=b.lastIndexOf("/",0)==0,b=b.split("/");const k=[];for(let x=0;x<b.length;){const se=b[x++];se=="."?g&&x==b.length&&k.push(""):se==".."?((k.length>1||k.length==1&&k[0]!="")&&k.pop(),g&&x==b.length&&k.push("")):(k.push(se),g=!0)}g=k.join("/")}else g=b}return d?l.h=g:d=o.i.toString()!=="",d?go(l,al(o.i)):d=!!o.m,d&&(l.m=o.m),l};function pt(o){return new Ht(o)}function Rr(o,l,d){o.j=d?Pr(l,!0):l,o.j&&(o.j=o.j.replace(/:$/,""))}function Cr(o,l){if(l){if(l=Number(l),isNaN(l)||l<0)throw Error("Bad port number "+l);o.u=l}else o.u=null}function go(o,l,d){l instanceof Nr?(o.i=l,Am(o.i,o.l)):(d||(l=Dr(l,Sm)),o.i=new Nr(l,o.l))}function _e(o,l,d){o.i.set(l,d)}function Os(o){return _e(o,"zx",Math.floor(Math.random()*2147483648).toString(36)+Math.abs(Math.floor(Math.random()*2147483648)^Date.now()).toString(36)),o}function Pr(o,l){return o?l?decodeURI(o.replace(/%25/g,"%2525")):decodeURIComponent(o):""}function Dr(o,l,d){return typeof o=="string"?(o=encodeURI(o).replace(l,Em),d&&(o=o.replace(/%25([0-9a-fA-F]{2})/g,"%$1")),o):null}function Em(o){return o=o.charCodeAt(0),"%"+(o>>4&15).toString(16)+(o&15).toString(16)}var nl=/[#\/\?@]/g,Im=/[#\?:]/g,Tm=/[#\?]/g,Sm=/[#\?@]/g,bm=/#/g;function Nr(o,l){this.h=this.g=null,this.i=o||null,this.j=!!l}function Tn(o){o.g||(o.g=new Map,o.h=0,o.i&&vm(o.i,function(l,d){o.add(decodeURIComponent(l.replace(/\+/g," ")),d)}))}n=Nr.prototype,n.add=function(o,l){Tn(this),this.i=null,o=jn(this,o);let d=this.g.get(o);return d||this.g.set(o,d=[]),d.push(l),this.h+=1,this};function rl(o,l){Tn(o),l=jn(o,l),o.g.has(l)&&(o.i=null,o.h-=o.g.get(l).length,o.g.delete(l))}function sl(o,l){return Tn(o),l=jn(o,l),o.g.has(l)}n.forEach=function(o,l){Tn(this),this.g.forEach(function(d,g){d.forEach(function(b){o.call(l,b,g,this)},this)},this)};function il(o,l){Tn(o);let d=[];if(typeof l=="string")sl(o,l)&&(d=d.concat(o.g.get(jn(o,l))));else for(o=Array.from(o.g.values()),l=0;l<o.length;l++)d=d.concat(o[l]);return d}n.set=function(o,l){return Tn(this),this.i=null,o=jn(this,o),sl(this,o)&&(this.h-=this.g.get(o).length),this.g.set(o,[l]),this.h+=1,this},n.get=function(o,l){return o?(o=il(this,o),o.length>0?String(o[0]):l):l};function ol(o,l,d){rl(o,l),d.length>0&&(o.i=null,o.g.set(jn(o,l),A(d)),o.h+=d.length)}n.toString=function(){if(this.i)return this.i;if(!this.g)return"";const o=[],l=Array.from(this.g.keys());for(let g=0;g<l.length;g++){var d=l[g];const b=Ar(d);d=il(this,d);for(let k=0;k<d.length;k++){let x=b;d[k]!==""&&(x+="="+Ar(d[k])),o.push(x)}}return this.i=o.join("&")};function al(o){const l=new Nr;return l.i=o.i,o.g&&(l.g=new Map(o.g),l.h=o.h),l}function jn(o,l){return l=String(l),o.j&&(l=l.toLowerCase()),l}function Am(o,l){l&&!o.j&&(Tn(o),o.i=null,o.g.forEach(function(d,g){const b=g.toLowerCase();g!=b&&(rl(this,g),ol(this,b,d))},o)),o.j=l}function km(o,l){const d=new br;if(a.Image){const g=new Image;g.onload=f(Wt,d,"TestLoadImage: loaded",!0,l,g),g.onerror=f(Wt,d,"TestLoadImage: error",!1,l,g),g.onabort=f(Wt,d,"TestLoadImage: abort",!1,l,g),g.ontimeout=f(Wt,d,"TestLoadImage: timeout",!1,l,g),a.setTimeout(function(){g.ontimeout&&g.ontimeout()},1e4),g.src=o}else l(!1)}function Rm(o,l){const d=new br,g=new AbortController,b=setTimeout(()=>{g.abort(),Wt(d,"TestPingServer: timeout",!1,l)},1e4);fetch(o,{signal:g.signal}).then(k=>{clearTimeout(b),k.ok?Wt(d,"TestPingServer: ok",!0,l):Wt(d,"TestPingServer: server error",!1,l)}).catch(()=>{clearTimeout(b),Wt(d,"TestPingServer: error",!1,l)})}function Wt(o,l,d,g,b){try{b&&(b.onload=null,b.onerror=null,b.onabort=null,b.ontimeout=null),g(d)}catch{}}function Cm(){this.g=new hm}function yo(o){this.i=o.Sb||null,this.h=o.ab||!1}y(yo,xc),yo.prototype.g=function(){return new Ms(this.i,this.h)};function Ms(o,l){le.call(this),this.H=o,this.o=l,this.m=void 0,this.status=this.readyState=0,this.responseType=this.responseText=this.response=this.statusText="",this.onreadystatechange=null,this.A=new Headers,this.h=null,this.F="GET",this.D="",this.g=!1,this.B=this.j=this.l=null,this.v=new AbortController}y(Ms,le),n=Ms.prototype,n.open=function(o,l){if(this.readyState!=0)throw this.abort(),Error("Error reopening a connection");this.F=o,this.D=l,this.readyState=1,Mr(this)},n.send=function(o){if(this.readyState!=1)throw this.abort(),Error("need to call open() first. ");if(this.v.signal.aborted)throw this.abort(),Error("Request was aborted.");this.g=!0;const l={headers:this.A,method:this.F,credentials:this.m,cache:void 0,signal:this.v.signal};o&&(l.body=o),(this.H||a).fetch(new Request(this.D,l)).then(this.Pa.bind(this),this.ga.bind(this))},n.abort=function(){this.response=this.responseText="",this.A=new Headers,this.status=0,this.v.abort(),this.j&&this.j.cancel("Request was aborted.").catch(()=>{}),this.readyState>=1&&this.g&&this.readyState!=4&&(this.g=!1,Or(this)),this.readyState=0},n.Pa=function(o){if(this.g&&(this.l=o,this.h||(this.status=this.l.status,this.statusText=this.l.statusText,this.h=o.headers,this.readyState=2,Mr(this)),this.g&&(this.readyState=3,Mr(this),this.g)))if(this.responseType==="arraybuffer")o.arrayBuffer().then(this.Na.bind(this),this.ga.bind(this));else if(typeof a.ReadableStream<"u"&&"body"in o){if(this.j=o.body.getReader(),this.o){if(this.responseType)throw Error('responseType must be empty for "streamBinaryChunks" mode responses.');this.response=[]}else this.response=this.responseText="",this.B=new TextDecoder;cl(this)}else o.text().then(this.Oa.bind(this),this.ga.bind(this))};function cl(o){o.j.read().then(o.Ma.bind(o)).catch(o.ga.bind(o))}n.Ma=function(o){if(this.g){if(this.o&&o.value)this.response.push(o.value);else if(!this.o){var l=o.value?o.value:new Uint8Array(0);(l=this.B.decode(l,{stream:!o.done}))&&(this.response=this.responseText+=l)}o.done?Or(this):Mr(this),this.readyState==3&&cl(this)}},n.Oa=function(o){this.g&&(this.response=this.responseText=o,Or(this))},n.Na=function(o){this.g&&(this.response=o,Or(this))},n.ga=function(){this.g&&Or(this)};function Or(o){o.readyState=4,o.l=null,o.j=null,o.B=null,Mr(o)}n.setRequestHeader=function(o,l){this.A.append(o,l)},n.getResponseHeader=function(o){return this.h&&this.h.get(o.toLowerCase())||""},n.getAllResponseHeaders=function(){if(!this.h)return"";const o=[],l=this.h.entries();for(var d=l.next();!d.done;)d=d.value,o.push(d[0]+": "+d[1]),d=l.next();return o.join(`\r
`)};function Mr(o){o.onreadystatechange&&o.onreadystatechange.call(o)}Object.defineProperty(Ms.prototype,"withCredentials",{get:function(){return this.m==="include"},set:function(o){this.m=o?"include":"same-origin"}});function ll(o){let l="";return de(o,function(d,g){l+=g,l+=":",l+=d,l+=`\r
`}),l}function _o(o,l,d){e:{for(g in d){var g=!1;break e}g=!0}g||(d=ll(d),typeof o=="string"?d!=null&&Ar(d):_e(o,l,d))}function Se(o){le.call(this),this.headers=new Map,this.L=o||null,this.h=!1,this.g=null,this.D="",this.o=0,this.l="",this.j=this.B=this.v=this.A=!1,this.m=null,this.F="",this.H=!1}y(Se,le);var Pm=/^https?$/i,Dm=["POST","PUT"];n=Se.prototype,n.Fa=function(o){this.H=o},n.ea=function(o,l,d,g){if(this.g)throw Error("[goog.net.XhrIo] Object is active with another request="+this.D+"; newUri="+o);l=l?l.toUpperCase():"GET",this.D=o,this.l="",this.o=0,this.A=!1,this.h=!0,this.g=this.L?this.L.g():qc.g(),this.g.onreadystatechange=I(h(this.Ca,this));try{this.B=!0,this.g.open(l,String(o),!0),this.B=!1}catch(k){ul(this,k);return}if(o=d||"",d=new Map(this.headers),g)if(Object.getPrototypeOf(g)===Object.prototype)for(var b in g)d.set(b,g[b]);else if(typeof g.keys=="function"&&typeof g.get=="function")for(const k of g.keys())d.set(k,g.get(k));else throw Error("Unknown input type for opt_headers: "+String(g));g=Array.from(d.keys()).find(k=>k.toLowerCase()=="content-type"),b=a.FormData&&o instanceof a.FormData,!(Array.prototype.indexOf.call(Dm,l,void 0)>=0)||g||b||d.set("Content-Type","application/x-www-form-urlencoded;charset=utf-8");for(const[k,x]of d)this.g.setRequestHeader(k,x);this.F&&(this.g.responseType=this.F),"withCredentials"in this.g&&this.g.withCredentials!==this.H&&(this.g.withCredentials=this.H);try{this.m&&(clearTimeout(this.m),this.m=null),this.v=!0,this.g.send(o),this.v=!1}catch(k){ul(this,k)}};function ul(o,l){o.h=!1,o.g&&(o.j=!0,o.g.abort(),o.j=!1),o.l=l,o.o=5,hl(o),Vs(o)}function hl(o){o.A||(o.A=!0,ye(o,"complete"),ye(o,"error"))}n.abort=function(o){this.g&&this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1,this.o=o||7,ye(this,"complete"),ye(this,"abort"),Vs(this))},n.N=function(){this.g&&(this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1),Vs(this,!0)),Se.Z.N.call(this)},n.Ca=function(){this.u||(this.B||this.v||this.j?dl(this):this.Xa())},n.Xa=function(){dl(this)};function dl(o){if(o.h&&typeof i<"u"){if(o.v&&Gt(o)==4)setTimeout(o.Ca.bind(o),0);else if(ye(o,"readystatechange"),Gt(o)==4){o.h=!1;try{const k=o.ca();e:switch(k){case 200:case 201:case 202:case 204:case 206:case 304:case 1223:var l=!0;break e;default:l=!1}var d;if(!(d=l)){var g;if(g=k===0){let x=String(o.D).match(tl)[1]||null;!x&&a.self&&a.self.location&&(x=a.self.location.protocol.slice(0,-1)),g=!Pm.test(x?x.toLowerCase():"")}d=g}if(d)ye(o,"complete"),ye(o,"success");else{o.o=6;try{var b=Gt(o)>2?o.g.statusText:""}catch{b=""}o.l=b+" ["+o.ca()+"]",hl(o)}}finally{Vs(o)}}}}function Vs(o,l){if(o.g){o.m&&(clearTimeout(o.m),o.m=null);const d=o.g;o.g=null,l||ye(o,"ready");try{d.onreadystatechange=null}catch{}}}n.isActive=function(){return!!this.g};function Gt(o){return o.g?o.g.readyState:0}n.ca=function(){try{return Gt(this)>2?this.g.status:-1}catch{return-1}},n.la=function(){try{return this.g?this.g.responseText:""}catch{return""}},n.La=function(o){if(this.g){var l=this.g.responseText;return o&&l.indexOf(o)==0&&(l=l.substring(o.length)),um(l)}};function fl(o){try{if(!o.g)return null;if("response"in o.g)return o.g.response;switch(o.F){case"":case"text":return o.g.responseText;case"arraybuffer":if("mozResponseArrayBuffer"in o.g)return o.g.mozResponseArrayBuffer}return null}catch{return null}}function Nm(o){const l={};o=(o.g&&Gt(o)>=2&&o.g.getAllResponseHeaders()||"").split(`\r
`);for(let g=0;g<o.length;g++){if(v(o[g]))continue;var d=gm(o[g]);const b=d[0];if(d=d[1],typeof d!="string")continue;d=d.trim();const k=l[b]||[];l[b]=k,k.push(d)}re(l,function(g){return g.join(", ")})}n.ya=function(){return this.o},n.Ha=function(){return typeof this.l=="string"?this.l:String(this.l)};function Vr(o,l,d){return d&&d.internalChannelParams&&d.internalChannelParams[o]||l}function pl(o){this.za=0,this.i=[],this.j=new br,this.ba=this.na=this.J=this.W=this.g=this.wa=this.G=this.H=this.u=this.U=this.o=null,this.Ya=this.V=0,this.Sa=Vr("failFast",!1,o),this.F=this.C=this.v=this.m=this.l=null,this.X=!0,this.xa=this.K=-1,this.Y=this.A=this.D=0,this.Qa=Vr("baseRetryDelayMs",5e3,o),this.Za=Vr("retryDelaySeedMs",1e4,o),this.Ta=Vr("forwardChannelMaxRetries",2,o),this.va=Vr("forwardChannelRequestTimeoutMs",2e4,o),this.ma=o&&o.xmlHttpFactory||void 0,this.Ua=o&&o.Rb||void 0,this.Aa=o&&o.useFetchStreams||!1,this.O=void 0,this.L=o&&o.supportsCrossDomainXhr||!1,this.M="",this.h=new Yc(o&&o.concurrentRequestLimit),this.Ba=new Cm,this.S=o&&o.fastHandshake||!1,this.R=o&&o.encodeInitMessageHeaders||!1,this.S&&this.R&&(this.R=!1),this.Ra=o&&o.Pb||!1,o&&o.ua&&this.j.ua(),o&&o.forceLongPolling&&(this.X=!1),this.aa=!this.S&&this.X&&o&&o.detectBufferingProxy||!1,this.ia=void 0,o&&o.longPollingTimeout&&o.longPollingTimeout>0&&(this.ia=o.longPollingTimeout),this.ta=void 0,this.T=0,this.P=!1,this.ja=this.B=null}n=pl.prototype,n.ka=8,n.I=1,n.connect=function(o,l,d,g){Ke(0),this.W=o,this.H=l||{},d&&g!==void 0&&(this.H.OSID=d,this.H.OAID=g),this.F=this.X,this.J=Tl(this,null,this.W),xs(this)};function wo(o){if(ml(o),o.I==3){var l=o.V++,d=pt(o.J);if(_e(d,"SID",o.M),_e(d,"RID",l),_e(d,"TYPE","terminate"),Lr(o,d),l=new qt(o,o.j,l),l.M=2,l.A=Os(pt(d)),d=!1,a.navigator&&a.navigator.sendBeacon)try{d=a.navigator.sendBeacon(l.A.toString(),"")}catch{}!d&&a.Image&&(new Image().src=l.A,d=!0),d||(l.g=Sl(l.j,null),l.g.ea(l.A)),l.F=Date.now(),Ns(l)}Il(o)}function Ls(o){o.g&&(Eo(o),o.g.cancel(),o.g=null)}function ml(o){Ls(o),o.v&&(a.clearTimeout(o.v),o.v=null),Fs(o),o.h.cancel(),o.m&&(typeof o.m=="number"&&a.clearTimeout(o.m),o.m=null)}function xs(o){if(!Qc(o.h)&&!o.m){o.m=!0;var l=o.Ea;O||p(),L||(O(),L=!0),_.add(l,o),o.D=0}}function Om(o,l){return Xc(o.h)>=o.h.j-(o.m?1:0)?!1:o.m?(o.i=l.G.concat(o.i),!0):o.I==1||o.I==2||o.D>=(o.Sa?0:o.Ta)?!1:(o.m=Sr(h(o.Ea,o,l),El(o,o.D)),o.D++,!0)}n.Ea=function(o){if(this.m)if(this.m=null,this.I==1){if(!o){this.V=Math.floor(Math.random()*1e5),o=this.V++;const b=new qt(this,this.j,o);let k=this.o;if(this.U&&(k?(k=J(k),G(k,this.U)):k=this.U),this.u!==null||this.R||(b.J=k,k=null),this.S)e:{for(var l=0,d=0;d<this.i.length;d++){t:{var g=this.i[d];if("__data__"in g.map&&(g=g.map.__data__,typeof g=="string")){g=g.length;break t}g=void 0}if(g===void 0)break;if(l+=g,l>4096){l=d;break e}if(l===4096||d===this.i.length-1){l=d+1;break e}}l=1e3}else l=1e3;l=yl(this,b,l),d=pt(this.J),_e(d,"RID",o),_e(d,"CVER",22),this.G&&_e(d,"X-HTTP-Session-Id",this.G),Lr(this,d),k&&(this.R?l="headers="+Ar(ll(k))+"&"+l:this.u&&_o(d,this.u,k)),mo(this.h,b),this.Ra&&_e(d,"TYPE","init"),this.S?(_e(d,"$req",l),_e(d,"SID","null"),b.U=!0,uo(b,d,null)):uo(b,d,l),this.I=2}}else this.I==3&&(o?gl(this,o):this.i.length==0||Qc(this.h)||gl(this))};function gl(o,l){var d;l?d=l.l:d=o.V++;const g=pt(o.J);_e(g,"SID",o.M),_e(g,"RID",d),_e(g,"AID",o.K),Lr(o,g),o.u&&o.o&&_o(g,o.u,o.o),d=new qt(o,o.j,d,o.D+1),o.u===null&&(d.J=o.o),l&&(o.i=l.G.concat(o.i)),l=yl(o,d,1e3),d.H=Math.round(o.va*.5)+Math.round(o.va*.5*Math.random()),mo(o.h,d),uo(d,g,l)}function Lr(o,l){o.H&&de(o.H,function(d,g){_e(l,g,d)}),o.l&&de({},function(d,g){_e(l,g,d)})}function yl(o,l,d){d=Math.min(o.i.length,d);const g=o.l?h(o.l.Ka,o.l,o):null;e:{var b=o.i;let se=-1;for(;;){const Pe=["count="+d];se==-1?d>0?(se=b[0].g,Pe.push("ofs="+se)):se=0:Pe.push("ofs="+se);let me=!0;for(let Me=0;Me<d;Me++){var k=b[Me].g;const mt=b[Me].map;if(k-=se,k<0)se=Math.max(0,b[Me].g-100),me=!1;else try{k="req"+k+"_"||"";try{var x=mt instanceof Map?mt:Object.entries(mt);for(const[bn,Kt]of x){let Jt=Kt;c(Kt)&&(Jt=io(Kt)),Pe.push(k+bn+"="+encodeURIComponent(Jt))}}catch(bn){throw Pe.push(k+"type="+encodeURIComponent("_badmap")),bn}}catch{g&&g(mt)}}if(me){x=Pe.join("&");break e}}x=void 0}return o=o.i.splice(0,d),l.G=o,x}function _l(o){if(!o.g&&!o.v){o.Y=1;var l=o.Da;O||p(),L||(O(),L=!0),_.add(l,o),o.A=0}}function vo(o){return o.g||o.v||o.A>=3?!1:(o.Y++,o.v=Sr(h(o.Da,o),El(o,o.A)),o.A++,!0)}n.Da=function(){if(this.v=null,wl(this),this.aa&&!(this.P||this.g==null||this.T<=0)){var o=4*this.T;this.j.info("BP detection timer enabled: "+o),this.B=Sr(h(this.Wa,this),o)}},n.Wa=function(){this.B&&(this.B=null,this.j.info("BP detection timeout reached."),this.j.info("Buffering proxy detected and switch to long-polling!"),this.F=!1,this.P=!0,Ke(10),Ls(this),wl(this))};function Eo(o){o.B!=null&&(a.clearTimeout(o.B),o.B=null)}function wl(o){o.g=new qt(o,o.j,"rpc",o.Y),o.u===null&&(o.g.J=o.o),o.g.P=0;var l=pt(o.na);_e(l,"RID","rpc"),_e(l,"SID",o.M),_e(l,"AID",o.K),_e(l,"CI",o.F?"0":"1"),!o.F&&o.ia&&_e(l,"TO",o.ia),_e(l,"TYPE","xmlhttp"),Lr(o,l),o.u&&o.o&&_o(l,o.u,o.o),o.O&&(o.g.H=o.O);var d=o.g;o=o.ba,d.M=1,d.A=Os(pt(l)),d.u=null,d.R=!0,Gc(d,o)}n.Va=function(){this.C!=null&&(this.C=null,Ls(this),vo(this),Ke(19))};function Fs(o){o.C!=null&&(a.clearTimeout(o.C),o.C=null)}function vl(o,l){var d=null;if(o.g==l){Fs(o),Eo(o),o.g=null;var g=2}else if(po(o.h,l))d=l.G,Zc(o.h,l),g=1;else return;if(o.I!=0){if(l.o)if(g==1){d=l.u?l.u.length:0,l=Date.now()-l.F;var b=o.D;g=Ps(),ye(g,new zc(g,d)),xs(o)}else _l(o);else if(b=l.m,b==3||b==0&&l.X>0||!(g==1&&Om(o,l)||g==2&&vo(o)))switch(d&&d.length>0&&(l=o.h,l.i=l.i.concat(d)),b){case 1:Sn(o,5);break;case 4:Sn(o,10);break;case 3:Sn(o,6);break;default:Sn(o,2)}}}function El(o,l){let d=o.Qa+Math.floor(Math.random()*o.Za);return o.isActive()||(d*=2),d*l}function Sn(o,l){if(o.j.info("Error code "+l),l==2){var d=h(o.bb,o),g=o.Ua;const b=!g;g=new Ht(g||"//www.google.com/images/cleardot.gif"),a.location&&a.location.protocol=="http"||Rr(g,"https"),Os(g),b?km(g.toString(),d):Rm(g.toString(),d)}else Ke(2);o.I=0,o.l&&o.l.pa(l),Il(o),ml(o)}n.bb=function(o){o?(this.j.info("Successfully pinged google.com"),Ke(2)):(this.j.info("Failed to ping google.com"),Ke(1))};function Il(o){if(o.I=0,o.ja=[],o.l){const l=el(o.h);(l.length!=0||o.i.length!=0)&&(C(o.ja,l),C(o.ja,o.i),o.h.i.length=0,A(o.i),o.i.length=0),o.l.oa()}}function Tl(o,l,d){var g=d instanceof Ht?pt(d):new Ht(d);if(g.g!="")l&&(g.g=l+"."+g.g),Cr(g,g.u);else{var b=a.location;g=b.protocol,l=l?l+"."+b.hostname:b.hostname,b=+b.port;const k=new Ht(null);g&&Rr(k,g),l&&(k.g=l),b&&Cr(k,b),d&&(k.h=d),g=k}return d=o.G,l=o.wa,d&&l&&_e(g,d,l),_e(g,"VER",o.ka),Lr(o,g),g}function Sl(o,l,d){if(l&&!o.L)throw Error("Can't create secondary domain capable XhrIo object.");return l=o.Aa&&!o.ma?new Se(new yo({ab:d})):new Se(o.ma),l.Fa(o.L),l}n.isActive=function(){return!!this.l&&this.l.isActive(this)};function bl(){}n=bl.prototype,n.ra=function(){},n.qa=function(){},n.pa=function(){},n.oa=function(){},n.isActive=function(){return!0},n.Ka=function(){};function Us(){}Us.prototype.g=function(o,l){return new tt(o,l)};function tt(o,l){le.call(this),this.g=new pl(l),this.l=o,this.h=l&&l.messageUrlParams||null,o=l&&l.messageHeaders||null,l&&l.clientProtocolHeaderRequired&&(o?o["X-Client-Protocol"]="webchannel":o={"X-Client-Protocol":"webchannel"}),this.g.o=o,o=l&&l.initMessageHeaders||null,l&&l.messageContentType&&(o?o["X-WebChannel-Content-Type"]=l.messageContentType:o={"X-WebChannel-Content-Type":l.messageContentType}),l&&l.sa&&(o?o["X-WebChannel-Client-Profile"]=l.sa:o={"X-WebChannel-Client-Profile":l.sa}),this.g.U=o,(o=l&&l.Qb)&&!v(o)&&(this.g.u=o),this.A=l&&l.supportsCrossDomainXhr||!1,this.v=l&&l.sendRawJson||!1,(l=l&&l.httpSessionIdParam)&&!v(l)&&(this.g.G=l,o=this.h,o!==null&&l in o&&(o=this.h,l in o&&delete o[l])),this.j=new qn(this)}y(tt,le),tt.prototype.m=function(){this.g.l=this.j,this.A&&(this.g.L=!0),this.g.connect(this.l,this.h||void 0)},tt.prototype.close=function(){wo(this.g)},tt.prototype.o=function(o){var l=this.g;if(typeof o=="string"){var d={};d.__data__=o,o=d}else this.v&&(d={},d.__data__=io(o),o=d);l.i.push(new wm(l.Ya++,o)),l.I==3&&xs(l)},tt.prototype.N=function(){this.g.l=null,delete this.j,wo(this.g),delete this.g,tt.Z.N.call(this)};function Al(o){oo.call(this),o.__headers__&&(this.headers=o.__headers__,this.statusCode=o.__status__,delete o.__headers__,delete o.__status__);var l=o.__sm__;if(l){e:{for(const d in l){o=d;break e}o=void 0}(this.i=o)&&(o=this.i,l=l!==null&&o in l?l[o]:void 0),this.data=l}else this.data=o}y(Al,oo);function kl(){ao.call(this),this.status=1}y(kl,ao);function qn(o){this.g=o}y(qn,bl),qn.prototype.ra=function(){ye(this.g,"a")},qn.prototype.qa=function(o){ye(this.g,new Al(o))},qn.prototype.pa=function(o){ye(this.g,new kl)},qn.prototype.oa=function(){ye(this.g,"b")},Us.prototype.createWebChannel=Us.prototype.g,tt.prototype.send=tt.prototype.o,tt.prototype.open=tt.prototype.m,tt.prototype.close=tt.prototype.close,Vd=function(){return new Us},Md=function(){return Ps()},Od=En,ea={jb:0,mb:1,nb:2,Hb:3,Mb:4,Jb:5,Kb:6,Ib:7,Gb:8,Lb:9,PROXY:10,NOPROXY:11,Eb:12,Ab:13,Bb:14,zb:15,Cb:16,Db:17,fb:18,eb:19,gb:20},Ds.NO_ERROR=0,Ds.TIMEOUT=8,Ds.HTTP_ERROR=6,ni=Ds,jc.COMPLETE="complete",Nd=jc,Fc.EventType=Ir,Ir.OPEN="a",Ir.CLOSE="b",Ir.ERROR="c",Ir.MESSAGE="d",le.prototype.listen=le.prototype.J,jr=Fc,Se.prototype.listenOnce=Se.prototype.K,Se.prototype.getLastError=Se.prototype.Ha,Se.prototype.getLastErrorCode=Se.prototype.ya,Se.prototype.getStatus=Se.prototype.ca,Se.prototype.getResponseJson=Se.prototype.La,Se.prototype.getResponseText=Se.prototype.la,Se.prototype.send=Se.prototype.ea,Se.prototype.setWithCredentials=Se.prototype.Fa,Dd=Se}).apply(typeof zs<"u"?zs:typeof self<"u"?self:typeof window<"u"?window:{});/**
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
 */class He{constructor(e){this.uid=e}isAuthenticated(){return this.uid!=null}toKey(){return this.isAuthenticated()?"uid:"+this.uid:"anonymous-user"}isEqual(e){return e.uid===this.uid}}He.UNAUTHENTICATED=new He(null),He.GOOGLE_CREDENTIALS=new He("google-credentials-uid"),He.FIRST_PARTY=new He("first-party-uid"),He.MOCK_USER=new He("mock-user");/**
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
 */let pr="12.13.0";function Ow(n){pr=n}/**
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
 */const ln=new ws("@firebase/firestore");function Wn(){return ln.logLevel}function Mw(n){ln.setLogLevel(n)}function z(n,...e){if(ln.logLevel<=ae.DEBUG){const t=e.map(xa);ln.debug(`Firestore (${pr}): ${n}`,...t)}}function xt(n,...e){if(ln.logLevel<=ae.ERROR){const t=e.map(xa);ln.error(`Firestore (${pr}): ${n}`,...t)}}function On(n,...e){if(ln.logLevel<=ae.WARN){const t=e.map(xa);ln.warn(`Firestore (${pr}): ${n}`,...t)}}function xa(n){if(typeof n=="string")return n;try{return function(t){return JSON.stringify(t)}(n)}catch{return n}}/**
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
 */function X(n,e,t){let r="Unexpected state";typeof e=="string"?r=e:t=e,Ld(n,r,t)}function Ld(n,e,t){let r=`FIRESTORE (${pr}) INTERNAL ASSERTION FAILED: ${e} (ID: ${n.toString(16)})`;if(t!==void 0)try{r+=" CONTEXT: "+JSON.stringify(t)}catch{r+=" CONTEXT: "+t}throw xt(r),new Error(r)}function fe(n,e,t,r){let s="Unexpected state";typeof t=="string"?s=t:r=t,n||Ld(e,s,r)}function ne(n,e){return n}/**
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
 */const N={OK:"ok",CANCELLED:"cancelled",UNKNOWN:"unknown",INVALID_ARGUMENT:"invalid-argument",DEADLINE_EXCEEDED:"deadline-exceeded",NOT_FOUND:"not-found",ALREADY_EXISTS:"already-exists",PERMISSION_DENIED:"permission-denied",UNAUTHENTICATED:"unauthenticated",RESOURCE_EXHAUSTED:"resource-exhausted",FAILED_PRECONDITION:"failed-precondition",ABORTED:"aborted",OUT_OF_RANGE:"out-of-range",UNIMPLEMENTED:"unimplemented",INTERNAL:"internal",UNAVAILABLE:"unavailable",DATA_LOSS:"data-loss"};class K extends at{constructor(e,t){super(e,t),this.code=e,this.message=t,this.toString=()=>`${this.name}: [code=${this.code}]: ${this.message}`}}/**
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
 */class an{constructor(){this.promise=new Promise((e,t)=>{this.resolve=e,this.reject=t})}}/**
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
 */class xd{constructor(e,t){this.user=t,this.type="OAuth",this.headers=new Map,this.headers.set("Authorization",`Bearer ${e}`)}}class Vw{getToken(){return Promise.resolve(null)}invalidateToken(){}start(e,t){e.enqueueRetryable(()=>t(He.UNAUTHENTICATED))}shutdown(){}}class Lw{constructor(e){this.token=e,this.changeListener=null}getToken(){return Promise.resolve(this.token)}invalidateToken(){}start(e,t){this.changeListener=t,e.enqueueRetryable(()=>t(this.token.user))}shutdown(){this.changeListener=null}}class xw{constructor(e){this.t=e,this.currentUser=He.UNAUTHENTICATED,this.i=0,this.forceRefresh=!1,this.auth=null}start(e,t){fe(this.o===void 0,42304);let r=this.i;const s=u=>this.i!==r?(r=this.i,t(u)):Promise.resolve();let i=new an;this.o=()=>{this.i++,this.currentUser=this.u(),i.resolve(),i=new an,e.enqueueRetryable(()=>s(this.currentUser))};const a=()=>{const u=i;e.enqueueRetryable(async()=>{await u.promise,await s(this.currentUser)})},c=u=>{z("FirebaseAuthCredentialsProvider","Auth detected"),this.auth=u,this.o&&(this.auth.addAuthTokenListener(this.o),a())};this.t.onInit(u=>c(u)),setTimeout(()=>{if(!this.auth){const u=this.t.getImmediate({optional:!0});u?c(u):(z("FirebaseAuthCredentialsProvider","Auth not yet detected"),i.resolve(),i=new an)}},0),a()}getToken(){const e=this.i,t=this.forceRefresh;return this.forceRefresh=!1,this.auth?this.auth.getToken(t).then(r=>this.i!==e?(z("FirebaseAuthCredentialsProvider","getToken aborted due to token change."),this.getToken()):r?(fe(typeof r.accessToken=="string",31837,{l:r}),new xd(r.accessToken,this.currentUser)):null):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.auth&&this.o&&this.auth.removeAuthTokenListener(this.o),this.o=void 0}u(){const e=this.auth&&this.auth.getUid();return fe(e===null||typeof e=="string",2055,{h:e}),new He(e)}}class Fw{constructor(e,t,r){this.P=e,this.T=t,this.I=r,this.type="FirstParty",this.user=He.FIRST_PARTY,this.R=new Map}A(){return this.I?this.I():null}get headers(){this.R.set("X-Goog-AuthUser",this.P);const e=this.A();return e&&this.R.set("Authorization",e),this.T&&this.R.set("X-Goog-Iam-Authorization-Token",this.T),this.R}}class Uw{constructor(e,t,r){this.P=e,this.T=t,this.I=r}getToken(){return Promise.resolve(new Fw(this.P,this.T,this.I))}start(e,t){e.enqueueRetryable(()=>t(He.FIRST_PARTY))}shutdown(){}invalidateToken(){}}class su{constructor(e){this.value=e,this.type="AppCheck",this.headers=new Map,e&&e.length>0&&this.headers.set("x-firebase-appcheck",this.value)}}class $w{constructor(e,t){this.V=t,this.forceRefresh=!1,this.appCheck=null,this.m=null,this.p=null,Je(e)&&e.settings.appCheckToken&&(this.p=e.settings.appCheckToken)}start(e,t){fe(this.o===void 0,3512);const r=i=>{i.error!=null&&z("FirebaseAppCheckTokenProvider",`Error getting App Check token; using placeholder token instead. Error: ${i.error.message}`);const a=i.token!==this.m;return this.m=i.token,z("FirebaseAppCheckTokenProvider",`Received ${a?"new":"existing"} token.`),a?t(i.token):Promise.resolve()};this.o=i=>{e.enqueueRetryable(()=>r(i))};const s=i=>{z("FirebaseAppCheckTokenProvider","AppCheck detected"),this.appCheck=i,this.o&&this.appCheck.addTokenListener(this.o)};this.V.onInit(i=>s(i)),setTimeout(()=>{if(!this.appCheck){const i=this.V.getImmediate({optional:!0});i?s(i):z("FirebaseAppCheckTokenProvider","AppCheck not yet detected")}},0)}getToken(){if(this.p)return Promise.resolve(new su(this.p));const e=this.forceRefresh;return this.forceRefresh=!1,this.appCheck?this.appCheck.getToken(e).then(t=>t?(fe(typeof t.token=="string",44558,{tokenResult:t}),this.m=t.token,new su(t.token)):null):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.appCheck&&this.o&&this.appCheck.removeTokenListener(this.o),this.o=void 0}}/**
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
 */function Bw(n){const e=typeof self<"u"&&(self.crypto||self.msCrypto),t=new Uint8Array(n);if(e&&typeof e.getRandomValues=="function")e.getRandomValues(t);else for(let r=0;r<n;r++)t[r]=Math.floor(256*Math.random());return t}/**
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
 */class Fa{static newId(){const e="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",t=62*Math.floor(4.129032258064516);let r="";for(;r.length<20;){const s=Bw(40);for(let i=0;i<s.length;++i)r.length<20&&s[i]<t&&(r+=e.charAt(s[i]%62))}return r}}function ie(n,e){return n<e?-1:n>e?1:0}function ta(n,e){const t=Math.min(n.length,e.length);for(let r=0;r<t;r++){const s=n.charAt(r),i=e.charAt(r);if(s!==i)return Po(s)===Po(i)?ie(s,i):Po(s)?1:-1}return ie(n.length,e.length)}const zw=55296,jw=57343;function Po(n){const e=n.charCodeAt(0);return e>=zw&&e<=jw}function cr(n,e,t){return n.length===e.length&&n.every((r,s)=>t(r,e[s]))}/**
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
 */const iu="__name__";class gt{constructor(e,t,r){t===void 0?t=0:t>e.length&&X(637,{offset:t,range:e.length}),r===void 0?r=e.length-t:r>e.length-t&&X(1746,{length:r,range:e.length-t}),this.segments=e,this.offset=t,this.len=r}get length(){return this.len}isEqual(e){return gt.comparator(this,e)===0}child(e){const t=this.segments.slice(this.offset,this.limit());return e instanceof gt?e.forEach(r=>{t.push(r)}):t.push(e),this.construct(t)}limit(){return this.offset+this.length}popFirst(e){return e=e===void 0?1:e,this.construct(this.segments,this.offset+e,this.length-e)}popLast(){return this.construct(this.segments,this.offset,this.length-1)}firstSegment(){return this.segments[this.offset]}lastSegment(){return this.get(this.length-1)}get(e){return this.segments[this.offset+e]}isEmpty(){return this.length===0}isPrefixOf(e){if(e.length<this.length)return!1;for(let t=0;t<this.length;t++)if(this.get(t)!==e.get(t))return!1;return!0}isImmediateParentOf(e){if(this.length+1!==e.length)return!1;for(let t=0;t<this.length;t++)if(this.get(t)!==e.get(t))return!1;return!0}forEach(e){for(let t=this.offset,r=this.limit();t<r;t++)e(this.segments[t])}toArray(){return this.segments.slice(this.offset,this.limit())}static comparator(e,t){const r=Math.min(e.length,t.length);for(let s=0;s<r;s++){const i=gt.compareSegments(e.get(s),t.get(s));if(i!==0)return i}return ie(e.length,t.length)}static compareSegments(e,t){const r=gt.isNumericId(e),s=gt.isNumericId(t);return r&&!s?-1:!r&&s?1:r&&s?gt.extractNumericId(e).compare(gt.extractNumericId(t)):ta(e,t)}static isNumericId(e){return e.startsWith("__id")&&e.endsWith("__")}static extractNumericId(e){return on.fromString(e.substring(4,e.length-2))}}class Ie extends gt{construct(e,t,r){return new Ie(e,t,r)}canonicalString(){return this.toArray().join("/")}toString(){return this.canonicalString()}toUriEncodedString(){return this.toArray().map(encodeURIComponent).join("/")}static fromString(...e){const t=[];for(const r of e){if(r.indexOf("//")>=0)throw new K(N.INVALID_ARGUMENT,`Invalid segment (${r}). Paths must not contain // in them.`);t.push(...r.split("/").filter(s=>s.length>0))}return new Ie(t)}static emptyPath(){return new Ie([])}}const qw=/^[_a-zA-Z][_a-zA-Z0-9]*$/;class Ue extends gt{construct(e,t,r){return new Ue(e,t,r)}static isValidIdentifier(e){return qw.test(e)}canonicalString(){return this.toArray().map(e=>(e=e.replace(/\\/g,"\\\\").replace(/`/g,"\\`"),Ue.isValidIdentifier(e)||(e="`"+e+"`"),e)).join(".")}toString(){return this.canonicalString()}isKeyField(){return this.length===1&&this.get(0)===iu}static keyField(){return new Ue([iu])}static fromServerFormat(e){const t=[];let r="",s=0;const i=()=>{if(r.length===0)throw new K(N.INVALID_ARGUMENT,`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`);t.push(r),r=""};let a=!1;for(;s<e.length;){const c=e[s];if(c==="\\"){if(s+1===e.length)throw new K(N.INVALID_ARGUMENT,"Path has trailing escape character: "+e);const u=e[s+1];if(u!=="\\"&&u!=="."&&u!=="`")throw new K(N.INVALID_ARGUMENT,"Path has invalid escape sequence: "+e);r+=u,s+=2}else c==="`"?(a=!a,s++):c!=="."||a?(r+=c,s++):(i(),s++)}if(i(),a)throw new K(N.INVALID_ARGUMENT,"Unterminated ` in path: "+e);return new Ue(t)}static emptyPath(){return new Ue([])}}/**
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
 */function Hw(n,e,t){if(!t)throw new K(N.INVALID_ARGUMENT,`Function ${n}() cannot be called with an empty ${e}.`)}function Ww(n,e,t,r){if(e===!0&&r===!0)throw new K(N.INVALID_ARGUMENT,`${n} and ${t} cannot be used together.`)}function ou(n){if(!Y.isDocumentKey(n))throw new K(N.INVALID_ARGUMENT,`Invalid document reference. Document references must have an even number of segments, but ${n} has ${n.length}.`)}function Fd(n){return typeof n=="object"&&n!==null&&(Object.getPrototypeOf(n)===Object.prototype||Object.getPrototypeOf(n)===null)}function Ua(n){if(n===void 0)return"undefined";if(n===null)return"null";if(typeof n=="string")return n.length>20&&(n=`${n.substring(0,20)}...`),JSON.stringify(n);if(typeof n=="number"||typeof n=="boolean")return""+n;if(typeof n=="object"){if(n instanceof Array)return"an array";{const e=function(r){return r.constructor?r.constructor.name:null}(n);return e?`a custom ${e} object`:"an object"}}return typeof n=="function"?"a function":X(12329,{type:typeof n})}function as(n,e){if("_delegate"in n&&(n=n._delegate),!(n instanceof e)){if(e.name===n.constructor.name)throw new K(N.INVALID_ARGUMENT,"Type does not match the expected instance. Did you pass a reference from a different Firestore SDK?");{const t=Ua(n);throw new K(N.INVALID_ARGUMENT,`Expected type '${e.name}', but it was: ${t}`)}}return n}/**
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
 */function ke(n,e){const t={typeString:n};return e&&(t.value=e),t}function Ss(n,e){if(!Fd(n))throw new K(N.INVALID_ARGUMENT,"JSON must be an object");let t;for(const r in e)if(e[r]){const s=e[r].typeString,i="value"in e[r]?{value:e[r].value}:void 0;if(!(r in n)){t=`JSON missing required field: '${r}'`;break}const a=n[r];if(s&&typeof a!==s){t=`JSON field '${r}' must be a ${s}.`;break}if(i!==void 0&&a!==i.value){t=`Expected '${r}' field to equal '${i.value}'`;break}}if(t)throw new K(N.INVALID_ARGUMENT,t);return!0}/**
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
 */const au=-62135596800,cu=1e6;class we{static now(){return we.fromMillis(Date.now())}static fromDate(e){return we.fromMillis(e.getTime())}static fromMillis(e){const t=Math.floor(e/1e3),r=Math.floor((e-1e3*t)*cu);return new we(t,r)}constructor(e,t){if(this.seconds=e,this.nanoseconds=t,t<0)throw new K(N.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+t);if(t>=1e9)throw new K(N.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+t);if(e<au)throw new K(N.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e);if(e>=253402300800)throw new K(N.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e)}toDate(){return new Date(this.toMillis())}toMillis(){return 1e3*this.seconds+this.nanoseconds/cu}_compareTo(e){return this.seconds===e.seconds?ie(this.nanoseconds,e.nanoseconds):ie(this.seconds,e.seconds)}isEqual(e){return e.seconds===this.seconds&&e.nanoseconds===this.nanoseconds}toString(){return"Timestamp(seconds="+this.seconds+", nanoseconds="+this.nanoseconds+")"}toJSON(){return{type:we._jsonSchemaVersion,seconds:this.seconds,nanoseconds:this.nanoseconds}}static fromJSON(e){if(Ss(e,we._jsonSchema))return new we(e.seconds,e.nanoseconds)}valueOf(){const e=this.seconds-au;return String(e).padStart(12,"0")+"."+String(this.nanoseconds).padStart(9,"0")}}we._jsonSchemaVersion="firestore/timestamp/1.0",we._jsonSchema={type:ke("string",we._jsonSchemaVersion),seconds:ke("number"),nanoseconds:ke("number")};/**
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
 */class te{static fromTimestamp(e){return new te(e)}static min(){return new te(new we(0,0))}static max(){return new te(new we(253402300799,999999999))}constructor(e){this.timestamp=e}compareTo(e){return this.timestamp._compareTo(e.timestamp)}isEqual(e){return this.timestamp.isEqual(e.timestamp)}toMicroseconds(){return 1e6*this.timestamp.seconds+this.timestamp.nanoseconds/1e3}toString(){return"SnapshotVersion("+this.timestamp.toString()+")"}toTimestamp(){return this.timestamp}}/**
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
 */const cs=-1;function Gw(n,e){const t=n.toTimestamp().seconds,r=n.toTimestamp().nanoseconds+1,s=te.fromTimestamp(r===1e9?new we(t+1,0):new we(t,r));return new un(s,Y.empty(),e)}function Kw(n){return new un(n.readTime,n.key,cs)}class un{constructor(e,t,r){this.readTime=e,this.documentKey=t,this.largestBatchId=r}static min(){return new un(te.min(),Y.empty(),cs)}static max(){return new un(te.max(),Y.empty(),cs)}}function Jw(n,e){let t=n.readTime.compareTo(e.readTime);return t!==0?t:(t=Y.comparator(n.documentKey,e.documentKey),t!==0?t:ie(n.largestBatchId,e.largestBatchId))}/**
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
 */const Yw="The current tab is not in the required state to perform this operation. It might be necessary to refresh the browser tab.";class Qw{constructor(){this.onCommittedListeners=[]}addOnCommittedListener(e){this.onCommittedListeners.push(e)}raiseOnCommittedEvent(){this.onCommittedListeners.forEach(e=>e())}}/**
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
 */async function mr(n){if(n.code!==N.FAILED_PRECONDITION||n.message!==Yw)throw n;z("LocalStore","Unexpectedly lost primary lease")}/**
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
 */class R{constructor(e){this.nextCallback=null,this.catchCallback=null,this.result=void 0,this.error=void 0,this.isDone=!1,this.callbackAttached=!1,e(t=>{this.isDone=!0,this.result=t,this.nextCallback&&this.nextCallback(t)},t=>{this.isDone=!0,this.error=t,this.catchCallback&&this.catchCallback(t)})}catch(e){return this.next(void 0,e)}next(e,t){return this.callbackAttached&&X(59440),this.callbackAttached=!0,this.isDone?this.error?this.wrapFailure(t,this.error):this.wrapSuccess(e,this.result):new R((r,s)=>{this.nextCallback=i=>{this.wrapSuccess(e,i).next(r,s)},this.catchCallback=i=>{this.wrapFailure(t,i).next(r,s)}})}toPromise(){return new Promise((e,t)=>{this.next(e,t)})}wrapUserFunction(e){try{const t=e();return t instanceof R?t:R.resolve(t)}catch(t){return R.reject(t)}}wrapSuccess(e,t){return e?this.wrapUserFunction(()=>e(t)):R.resolve(t)}wrapFailure(e,t){return e?this.wrapUserFunction(()=>e(t)):R.reject(t)}static resolve(e){return new R((t,r)=>{t(e)})}static reject(e){return new R((t,r)=>{r(e)})}static waitFor(e){return new R((t,r)=>{let s=0,i=0,a=!1;e.forEach(c=>{++s,c.next(()=>{++i,a&&i===s&&t()},u=>r(u))}),a=!0,i===s&&t()})}static or(e){let t=R.resolve(!1);for(const r of e)t=t.next(s=>s?R.resolve(s):r());return t}static forEach(e,t){const r=[];return e.forEach((s,i)=>{r.push(t.call(this,s,i))}),this.waitFor(r)}static mapArray(e,t){return new R((r,s)=>{const i=e.length,a=new Array(i);let c=0;for(let u=0;u<i;u++){const h=u;t(e[h]).next(f=>{a[h]=f,++c,c===i&&r(a)},f=>s(f))}})}static doWhile(e,t){return new R((r,s)=>{const i=()=>{e()===!0?t().next(()=>{i()},s):r()};i()})}}function Xw(n){const e=n.match(/Android ([\d.]+)/i),t=e?e[1].split(".").slice(0,2).join("."):"-1";return Number(t)}function gr(n){return n.name==="IndexedDbTransactionError"}/**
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
 */class Hi{constructor(e,t){this.previousValue=e,t&&(t.sequenceNumberHandler=r=>this.ae(r),this.ue=r=>t.writeSequenceNumber(r))}ae(e){return this.previousValue=Math.max(e,this.previousValue),this.previousValue}next(){const e=++this.previousValue;return this.ue&&this.ue(e),e}}Hi.ce=-1;/**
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
 */const $a=-1;function Wi(n){return n==null}function vi(n){return n===0&&1/n==-1/0}function Zw(n){return typeof n=="number"&&Number.isInteger(n)&&!vi(n)&&n<=Number.MAX_SAFE_INTEGER&&n>=Number.MIN_SAFE_INTEGER}/**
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
 */const Ud="";function ev(n){let e="";for(let t=0;t<n.length;t++)e.length>0&&(e=lu(e)),e=tv(n.get(t),e);return lu(e)}function tv(n,e){let t=e;const r=n.length;for(let s=0;s<r;s++){const i=n.charAt(s);switch(i){case"\0":t+="";break;case Ud:t+="";break;default:t+=i}}return t}function lu(n){return n+Ud+""}/**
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
 */function uu(n){let e=0;for(const t in n)Object.prototype.hasOwnProperty.call(n,t)&&e++;return e}function xn(n,e){for(const t in n)Object.prototype.hasOwnProperty.call(n,t)&&e(t,n[t])}function $d(n){for(const e in n)if(Object.prototype.hasOwnProperty.call(n,e))return!1;return!0}/**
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
 */class ve{constructor(e,t){this.comparator=e,this.root=t||Fe.EMPTY}insert(e,t){return new ve(this.comparator,this.root.insert(e,t,this.comparator).copy(null,null,Fe.BLACK,null,null))}remove(e){return new ve(this.comparator,this.root.remove(e,this.comparator).copy(null,null,Fe.BLACK,null,null))}get(e){let t=this.root;for(;!t.isEmpty();){const r=this.comparator(e,t.key);if(r===0)return t.value;r<0?t=t.left:r>0&&(t=t.right)}return null}indexOf(e){let t=0,r=this.root;for(;!r.isEmpty();){const s=this.comparator(e,r.key);if(s===0)return t+r.left.size;s<0?r=r.left:(t+=r.left.size+1,r=r.right)}return-1}isEmpty(){return this.root.isEmpty()}get size(){return this.root.size}minKey(){return this.root.minKey()}maxKey(){return this.root.maxKey()}inorderTraversal(e){return this.root.inorderTraversal(e)}forEach(e){this.inorderTraversal((t,r)=>(e(t,r),!1))}toString(){const e=[];return this.inorderTraversal((t,r)=>(e.push(`${t}:${r}`),!1)),`{${e.join(", ")}}`}reverseTraversal(e){return this.root.reverseTraversal(e)}getIterator(){return new js(this.root,null,this.comparator,!1)}getIteratorFrom(e){return new js(this.root,e,this.comparator,!1)}getReverseIterator(){return new js(this.root,null,this.comparator,!0)}getReverseIteratorFrom(e){return new js(this.root,e,this.comparator,!0)}}class js{constructor(e,t,r,s){this.isReverse=s,this.nodeStack=[];let i=1;for(;!e.isEmpty();)if(i=t?r(e.key,t):1,t&&s&&(i*=-1),i<0)e=this.isReverse?e.left:e.right;else{if(i===0){this.nodeStack.push(e);break}this.nodeStack.push(e),e=this.isReverse?e.right:e.left}}getNext(){let e=this.nodeStack.pop();const t={key:e.key,value:e.value};if(this.isReverse)for(e=e.left;!e.isEmpty();)this.nodeStack.push(e),e=e.right;else for(e=e.right;!e.isEmpty();)this.nodeStack.push(e),e=e.left;return t}hasNext(){return this.nodeStack.length>0}peek(){if(this.nodeStack.length===0)return null;const e=this.nodeStack[this.nodeStack.length-1];return{key:e.key,value:e.value}}}class Fe{constructor(e,t,r,s,i){this.key=e,this.value=t,this.color=r??Fe.RED,this.left=s??Fe.EMPTY,this.right=i??Fe.EMPTY,this.size=this.left.size+1+this.right.size}copy(e,t,r,s,i){return new Fe(e??this.key,t??this.value,r??this.color,s??this.left,i??this.right)}isEmpty(){return!1}inorderTraversal(e){return this.left.inorderTraversal(e)||e(this.key,this.value)||this.right.inorderTraversal(e)}reverseTraversal(e){return this.right.reverseTraversal(e)||e(this.key,this.value)||this.left.reverseTraversal(e)}min(){return this.left.isEmpty()?this:this.left.min()}minKey(){return this.min().key}maxKey(){return this.right.isEmpty()?this.key:this.right.maxKey()}insert(e,t,r){let s=this;const i=r(e,s.key);return s=i<0?s.copy(null,null,null,s.left.insert(e,t,r),null):i===0?s.copy(null,t,null,null,null):s.copy(null,null,null,null,s.right.insert(e,t,r)),s.fixUp()}removeMin(){if(this.left.isEmpty())return Fe.EMPTY;let e=this;return e.left.isRed()||e.left.left.isRed()||(e=e.moveRedLeft()),e=e.copy(null,null,null,e.left.removeMin(),null),e.fixUp()}remove(e,t){let r,s=this;if(t(e,s.key)<0)s.left.isEmpty()||s.left.isRed()||s.left.left.isRed()||(s=s.moveRedLeft()),s=s.copy(null,null,null,s.left.remove(e,t),null);else{if(s.left.isRed()&&(s=s.rotateRight()),s.right.isEmpty()||s.right.isRed()||s.right.left.isRed()||(s=s.moveRedRight()),t(e,s.key)===0){if(s.right.isEmpty())return Fe.EMPTY;r=s.right.min(),s=s.copy(r.key,r.value,null,null,s.right.removeMin())}s=s.copy(null,null,null,null,s.right.remove(e,t))}return s.fixUp()}isRed(){return this.color}fixUp(){let e=this;return e.right.isRed()&&!e.left.isRed()&&(e=e.rotateLeft()),e.left.isRed()&&e.left.left.isRed()&&(e=e.rotateRight()),e.left.isRed()&&e.right.isRed()&&(e=e.colorFlip()),e}moveRedLeft(){let e=this.colorFlip();return e.right.left.isRed()&&(e=e.copy(null,null,null,null,e.right.rotateRight()),e=e.rotateLeft(),e=e.colorFlip()),e}moveRedRight(){let e=this.colorFlip();return e.left.left.isRed()&&(e=e.rotateRight(),e=e.colorFlip()),e}rotateLeft(){const e=this.copy(null,null,Fe.RED,null,this.right.left);return this.right.copy(null,null,this.color,e,null)}rotateRight(){const e=this.copy(null,null,Fe.RED,this.left.right,null);return this.left.copy(null,null,this.color,null,e)}colorFlip(){const e=this.left.copy(null,null,!this.left.color,null,null),t=this.right.copy(null,null,!this.right.color,null,null);return this.copy(null,null,!this.color,e,t)}checkMaxDepth(){const e=this.check();return Math.pow(2,e)<=this.size+1}check(){if(this.isRed()&&this.left.isRed())throw X(43730,{key:this.key,value:this.value});if(this.right.isRed())throw X(14113,{key:this.key,value:this.value});const e=this.left.check();if(e!==this.right.check())throw X(27949);return e+(this.isRed()?0:1)}}Fe.EMPTY=null,Fe.RED=!0,Fe.BLACK=!1;Fe.EMPTY=new class{constructor(){this.size=0}get key(){throw X(57766)}get value(){throw X(16141)}get color(){throw X(16727)}get left(){throw X(29726)}get right(){throw X(36894)}copy(e,t,r,s,i){return this}insert(e,t,r){return new Fe(e,t)}remove(e,t){return this}isEmpty(){return!0}inorderTraversal(e){return!1}reverseTraversal(e){return!1}minKey(){return null}maxKey(){return null}isRed(){return!1}checkMaxDepth(){return!0}check(){return 0}};/**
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
 */class Ne{constructor(e){this.comparator=e,this.data=new ve(this.comparator)}has(e){return this.data.get(e)!==null}first(){return this.data.minKey()}last(){return this.data.maxKey()}get size(){return this.data.size}indexOf(e){return this.data.indexOf(e)}forEach(e){this.data.inorderTraversal((t,r)=>(e(t),!1))}forEachInRange(e,t){const r=this.data.getIteratorFrom(e[0]);for(;r.hasNext();){const s=r.getNext();if(this.comparator(s.key,e[1])>=0)return;t(s.key)}}forEachWhile(e,t){let r;for(r=t!==void 0?this.data.getIteratorFrom(t):this.data.getIterator();r.hasNext();)if(!e(r.getNext().key))return}firstAfterOrEqual(e){const t=this.data.getIteratorFrom(e);return t.hasNext()?t.getNext().key:null}getIterator(){return new hu(this.data.getIterator())}getIteratorFrom(e){return new hu(this.data.getIteratorFrom(e))}add(e){return this.copy(this.data.remove(e).insert(e,!0))}delete(e){return this.has(e)?this.copy(this.data.remove(e)):this}isEmpty(){return this.data.isEmpty()}unionWith(e){let t=this;return t.size<e.size&&(t=e,e=this),e.forEach(r=>{t=t.add(r)}),t}isEqual(e){if(!(e instanceof Ne)||this.size!==e.size)return!1;const t=this.data.getIterator(),r=e.data.getIterator();for(;t.hasNext();){const s=t.getNext().key,i=r.getNext().key;if(this.comparator(s,i)!==0)return!1}return!0}toArray(){const e=[];return this.forEach(t=>{e.push(t)}),e}toString(){const e=[];return this.forEach(t=>e.push(t)),"SortedSet("+e.toString()+")"}copy(e){const t=new Ne(this.comparator);return t.data=e,t}}class hu{constructor(e){this.iter=e}getNext(){return this.iter.getNext().key}hasNext(){return this.iter.hasNext()}}/**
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
 */class ut{constructor(e){this.fields=e,e.sort(Ue.comparator)}static empty(){return new ut([])}unionWith(e){let t=new Ne(Ue.comparator);for(const r of this.fields)t=t.add(r);for(const r of e)t=t.add(r);return new ut(t.toArray())}covers(e){for(const t of this.fields)if(t.isPrefixOf(e))return!0;return!1}isEqual(e){return cr(this.fields,e.fields,(t,r)=>t.isEqual(r))}}/**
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
 */class Bd extends Error{constructor(){super(...arguments),this.name="Base64DecodeError"}}/**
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
 */class Be{constructor(e){this.binaryString=e}static fromBase64String(e){const t=function(s){try{return atob(s)}catch(i){throw typeof DOMException<"u"&&i instanceof DOMException?new Bd("Invalid base64 string: "+i):i}}(e);return new Be(t)}static fromUint8Array(e){const t=function(s){let i="";for(let a=0;a<s.length;++a)i+=String.fromCharCode(s[a]);return i}(e);return new Be(t)}[Symbol.iterator](){let e=0;return{next:()=>e<this.binaryString.length?{value:this.binaryString.charCodeAt(e++),done:!1}:{value:void 0,done:!0}}}toBase64(){return function(t){return btoa(t)}(this.binaryString)}toUint8Array(){return function(t){const r=new Uint8Array(t.length);for(let s=0;s<t.length;s++)r[s]=t.charCodeAt(s);return r}(this.binaryString)}approximateByteSize(){return 2*this.binaryString.length}compareTo(e){return ie(this.binaryString,e.binaryString)}isEqual(e){return this.binaryString===e.binaryString}}Be.EMPTY_BYTE_STRING=new Be("");const nv=new RegExp(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.(\d+))?Z$/);function hn(n){if(fe(!!n,39018),typeof n=="string"){let e=0;const t=nv.exec(n);if(fe(!!t,46558,{timestamp:n}),t[1]){let s=t[1];s=(s+"000000000").substr(0,9),e=Number(s)}const r=new Date(n);return{seconds:Math.floor(r.getTime()/1e3),nanos:e}}return{seconds:be(n.seconds),nanos:be(n.nanos)}}function be(n){return typeof n=="number"?n:typeof n=="string"?Number(n):0}function dn(n){return typeof n=="string"?Be.fromBase64String(n):Be.fromUint8Array(n)}/**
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
 */const zd="server_timestamp",jd="__type__",qd="__previous_value__",Hd="__local_write_time__";function Ba(n){return(n?.mapValue?.fields||{})[jd]?.stringValue===zd}function Gi(n){const e=n.mapValue.fields[qd];return Ba(e)?Gi(e):e}function ls(n){const e=hn(n.mapValue.fields[Hd].timestampValue);return new we(e.seconds,e.nanos)}/**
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
 */class rv{constructor(e,t,r,s,i,a,c,u,h,f,y){this.databaseId=e,this.appId=t,this.persistenceKey=r,this.host=s,this.ssl=i,this.forceLongPolling=a,this.autoDetectLongPolling=c,this.longPollingOptions=u,this.useFetchStreams=h,this.isUsingEmulator=f,this.apiKey=y}}const Ei="(default)";class us{constructor(e,t){this.projectId=e,this.database=t||Ei}static empty(){return new us("","")}get isDefaultDatabase(){return this.database===Ei}isEqual(e){return e instanceof us&&e.projectId===this.projectId&&e.database===this.database}}function sv(n,e){if(!Object.prototype.hasOwnProperty.apply(n.options,["projectId"]))throw new K(N.INVALID_ARGUMENT,'"projectId" not provided in firebase.initializeApp.');return new us(n.options.projectId,e)}/**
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
 */const Wd="__type__",iv="__max__",qs={mapValue:{}},Gd="__vector__",Ii="value";function fn(n){return"nullValue"in n?0:"booleanValue"in n?1:"integerValue"in n||"doubleValue"in n?2:"timestampValue"in n?3:"stringValue"in n?5:"bytesValue"in n?6:"referenceValue"in n?7:"geoPointValue"in n?8:"arrayValue"in n?9:"mapValue"in n?Ba(n)?4:av(n)?9007199254740991:ov(n)?10:11:X(28295,{value:n})}function It(n,e){if(n===e)return!0;const t=fn(n);if(t!==fn(e))return!1;switch(t){case 0:case 9007199254740991:return!0;case 1:return n.booleanValue===e.booleanValue;case 4:return ls(n).isEqual(ls(e));case 3:return function(s,i){if(typeof s.timestampValue=="string"&&typeof i.timestampValue=="string"&&s.timestampValue.length===i.timestampValue.length)return s.timestampValue===i.timestampValue;const a=hn(s.timestampValue),c=hn(i.timestampValue);return a.seconds===c.seconds&&a.nanos===c.nanos}(n,e);case 5:return n.stringValue===e.stringValue;case 6:return function(s,i){return dn(s.bytesValue).isEqual(dn(i.bytesValue))}(n,e);case 7:return n.referenceValue===e.referenceValue;case 8:return function(s,i){return be(s.geoPointValue.latitude)===be(i.geoPointValue.latitude)&&be(s.geoPointValue.longitude)===be(i.geoPointValue.longitude)}(n,e);case 2:return function(s,i){if("integerValue"in s&&"integerValue"in i)return be(s.integerValue)===be(i.integerValue);if("doubleValue"in s&&"doubleValue"in i){const a=be(s.doubleValue),c=be(i.doubleValue);return a===c?vi(a)===vi(c):isNaN(a)&&isNaN(c)}return!1}(n,e);case 9:return cr(n.arrayValue.values||[],e.arrayValue.values||[],It);case 10:case 11:return function(s,i){const a=s.mapValue.fields||{},c=i.mapValue.fields||{};if(uu(a)!==uu(c))return!1;for(const u in a)if(a.hasOwnProperty(u)&&(c[u]===void 0||!It(a[u],c[u])))return!1;return!0}(n,e);default:return X(52216,{left:n})}}function hs(n,e){return(n.values||[]).find(t=>It(t,e))!==void 0}function lr(n,e){if(n===e)return 0;const t=fn(n),r=fn(e);if(t!==r)return ie(t,r);switch(t){case 0:case 9007199254740991:return 0;case 1:return ie(n.booleanValue,e.booleanValue);case 2:return function(i,a){const c=be(i.integerValue||i.doubleValue),u=be(a.integerValue||a.doubleValue);return c<u?-1:c>u?1:c===u?0:isNaN(c)?isNaN(u)?0:-1:1}(n,e);case 3:return du(n.timestampValue,e.timestampValue);case 4:return du(ls(n),ls(e));case 5:return ta(n.stringValue,e.stringValue);case 6:return function(i,a){const c=dn(i),u=dn(a);return c.compareTo(u)}(n.bytesValue,e.bytesValue);case 7:return function(i,a){const c=i.split("/"),u=a.split("/");for(let h=0;h<c.length&&h<u.length;h++){const f=ie(c[h],u[h]);if(f!==0)return f}return ie(c.length,u.length)}(n.referenceValue,e.referenceValue);case 8:return function(i,a){const c=ie(be(i.latitude),be(a.latitude));return c!==0?c:ie(be(i.longitude),be(a.longitude))}(n.geoPointValue,e.geoPointValue);case 9:return fu(n.arrayValue,e.arrayValue);case 10:return function(i,a){const c=i.fields||{},u=a.fields||{},h=c[Ii]?.arrayValue,f=u[Ii]?.arrayValue,y=ie(h?.values?.length||0,f?.values?.length||0);return y!==0?y:fu(h,f)}(n.mapValue,e.mapValue);case 11:return function(i,a){if(i===qs.mapValue&&a===qs.mapValue)return 0;if(i===qs.mapValue)return 1;if(a===qs.mapValue)return-1;const c=i.fields||{},u=Object.keys(c),h=a.fields||{},f=Object.keys(h);u.sort(),f.sort();for(let y=0;y<u.length&&y<f.length;++y){const I=ta(u[y],f[y]);if(I!==0)return I;const A=lr(c[u[y]],h[f[y]]);if(A!==0)return A}return ie(u.length,f.length)}(n.mapValue,e.mapValue);default:throw X(23264,{he:t})}}function du(n,e){if(typeof n=="string"&&typeof e=="string"&&n.length===e.length)return ie(n,e);const t=hn(n),r=hn(e),s=ie(t.seconds,r.seconds);return s!==0?s:ie(t.nanos,r.nanos)}function fu(n,e){const t=n.values||[],r=e.values||[];for(let s=0;s<t.length&&s<r.length;++s){const i=lr(t[s],r[s]);if(i)return i}return ie(t.length,r.length)}function ur(n){return na(n)}function na(n){return"nullValue"in n?"null":"booleanValue"in n?""+n.booleanValue:"integerValue"in n?""+n.integerValue:"doubleValue"in n?""+n.doubleValue:"timestampValue"in n?function(t){const r=hn(t);return`time(${r.seconds},${r.nanos})`}(n.timestampValue):"stringValue"in n?n.stringValue:"bytesValue"in n?function(t){return dn(t).toBase64()}(n.bytesValue):"referenceValue"in n?function(t){return Y.fromName(t).toString()}(n.referenceValue):"geoPointValue"in n?function(t){return`geo(${t.latitude},${t.longitude})`}(n.geoPointValue):"arrayValue"in n?function(t){let r="[",s=!0;for(const i of t.values||[])s?s=!1:r+=",",r+=na(i);return r+"]"}(n.arrayValue):"mapValue"in n?function(t){const r=Object.keys(t.fields||{}).sort();let s="{",i=!0;for(const a of r)i?i=!1:s+=",",s+=`${a}:${na(t.fields[a])}`;return s+"}"}(n.mapValue):X(61005,{value:n})}function ri(n){switch(fn(n)){case 0:case 1:return 4;case 2:return 8;case 3:case 8:return 16;case 4:const e=Gi(n);return e?16+ri(e):16;case 5:return 2*n.stringValue.length;case 6:return dn(n.bytesValue).approximateByteSize();case 7:return n.referenceValue.length;case 9:return function(r){return(r.values||[]).reduce((s,i)=>s+ri(i),0)}(n.arrayValue);case 10:case 11:return function(r){let s=0;return xn(r.fields,(i,a)=>{s+=i.length+ri(a)}),s}(n.mapValue);default:throw X(13486,{value:n})}}function ra(n){return!!n&&"integerValue"in n}function za(n){return!!n&&"arrayValue"in n}function pu(n){return!!n&&"nullValue"in n}function mu(n){return!!n&&"doubleValue"in n&&isNaN(Number(n.doubleValue))}function si(n){return!!n&&"mapValue"in n}function ov(n){return(n?.mapValue?.fields||{})[Wd]?.stringValue===Gd}function Yr(n){if(n.geoPointValue)return{geoPointValue:{...n.geoPointValue}};if(n.timestampValue&&typeof n.timestampValue=="object")return{timestampValue:{...n.timestampValue}};if(n.mapValue){const e={mapValue:{fields:{}}};return xn(n.mapValue.fields,(t,r)=>e.mapValue.fields[t]=Yr(r)),e}if(n.arrayValue){const e={arrayValue:{values:[]}};for(let t=0;t<(n.arrayValue.values||[]).length;++t)e.arrayValue.values[t]=Yr(n.arrayValue.values[t]);return e}return{...n}}function av(n){return(((n.mapValue||{}).fields||{}).__type__||{}).stringValue===iv}/**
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
 */class st{constructor(e){this.value=e}static empty(){return new st({mapValue:{}})}field(e){if(e.isEmpty())return this.value;{let t=this.value;for(let r=0;r<e.length-1;++r)if(t=(t.mapValue.fields||{})[e.get(r)],!si(t))return null;return t=(t.mapValue.fields||{})[e.lastSegment()],t||null}}set(e,t){this.getFieldsMap(e.popLast())[e.lastSegment()]=Yr(t)}setAll(e){let t=Ue.emptyPath(),r={},s=[];e.forEach((a,c)=>{if(!t.isImmediateParentOf(c)){const u=this.getFieldsMap(t);this.applyChanges(u,r,s),r={},s=[],t=c.popLast()}a?r[c.lastSegment()]=Yr(a):s.push(c.lastSegment())});const i=this.getFieldsMap(t);this.applyChanges(i,r,s)}delete(e){const t=this.field(e.popLast());si(t)&&t.mapValue.fields&&delete t.mapValue.fields[e.lastSegment()]}isEqual(e){return It(this.value,e.value)}getFieldsMap(e){let t=this.value;t.mapValue.fields||(t.mapValue={fields:{}});for(let r=0;r<e.length;++r){let s=t.mapValue.fields[e.get(r)];si(s)&&s.mapValue.fields||(s={mapValue:{fields:{}}},t.mapValue.fields[e.get(r)]=s),t=s}return t.mapValue.fields}applyChanges(e,t,r){xn(t,(s,i)=>e[s]=i);for(const s of r)delete e[s]}clone(){return new st(Yr(this.value))}}function Kd(n){const e=[];return xn(n.fields,(t,r)=>{const s=new Ue([t]);if(si(r)){const i=Kd(r.mapValue).fields;if(i.length===0)e.push(s);else for(const a of i)e.push(s.child(a))}else e.push(s)}),new ut(e)}/**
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
 */class We{constructor(e,t,r,s,i,a,c){this.key=e,this.documentType=t,this.version=r,this.readTime=s,this.createTime=i,this.data=a,this.documentState=c}static newInvalidDocument(e){return new We(e,0,te.min(),te.min(),te.min(),st.empty(),0)}static newFoundDocument(e,t,r,s){return new We(e,1,t,te.min(),r,s,0)}static newNoDocument(e,t){return new We(e,2,t,te.min(),te.min(),st.empty(),0)}static newUnknownDocument(e,t){return new We(e,3,t,te.min(),te.min(),st.empty(),2)}convertToFoundDocument(e,t){return!this.createTime.isEqual(te.min())||this.documentType!==2&&this.documentType!==0||(this.createTime=e),this.version=e,this.documentType=1,this.data=t,this.documentState=0,this}convertToNoDocument(e){return this.version=e,this.documentType=2,this.data=st.empty(),this.documentState=0,this}convertToUnknownDocument(e){return this.version=e,this.documentType=3,this.data=st.empty(),this.documentState=2,this}setHasCommittedMutations(){return this.documentState=2,this}setHasLocalMutations(){return this.documentState=1,this.version=te.min(),this}setReadTime(e){return this.readTime=e,this}get hasLocalMutations(){return this.documentState===1}get hasCommittedMutations(){return this.documentState===2}get hasPendingWrites(){return this.hasLocalMutations||this.hasCommittedMutations}isValidDocument(){return this.documentType!==0}isFoundDocument(){return this.documentType===1}isNoDocument(){return this.documentType===2}isUnknownDocument(){return this.documentType===3}isEqual(e){return e instanceof We&&this.key.isEqual(e.key)&&this.version.isEqual(e.version)&&this.documentType===e.documentType&&this.documentState===e.documentState&&this.data.isEqual(e.data)}mutableCopy(){return new We(this.key,this.documentType,this.version,this.readTime,this.createTime,this.data.clone(),this.documentState)}toString(){return`Document(${this.key}, ${this.version}, ${JSON.stringify(this.data.value)}, {createTime: ${this.createTime}}), {documentType: ${this.documentType}}), {documentState: ${this.documentState}})`}}/**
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
 */class Ti{constructor(e,t){this.position=e,this.inclusive=t}}function gu(n,e,t){let r=0;for(let s=0;s<n.position.length;s++){const i=e[s],a=n.position[s];if(i.field.isKeyField()?r=Y.comparator(Y.fromName(a.referenceValue),t.key):r=lr(a,t.data.field(i.field)),i.dir==="desc"&&(r*=-1),r!==0)break}return r}function yu(n,e){if(n===null)return e===null;if(e===null||n.inclusive!==e.inclusive||n.position.length!==e.position.length)return!1;for(let t=0;t<n.position.length;t++)if(!It(n.position[t],e.position[t]))return!1;return!0}/**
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
 */class Si{constructor(e,t="asc"){this.field=e,this.dir=t}}function cv(n,e){return n.dir===e.dir&&n.field.isEqual(e.field)}/**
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
 */class Jd{}class De extends Jd{constructor(e,t,r){super(),this.field=e,this.op=t,this.value=r}static create(e,t,r){return e.isKeyField()?t==="in"||t==="not-in"?this.createKeyFieldInFilter(e,t,r):new uv(e,t,r):t==="array-contains"?new fv(e,r):t==="in"?new pv(e,r):t==="not-in"?new mv(e,r):t==="array-contains-any"?new gv(e,r):new De(e,t,r)}static createKeyFieldInFilter(e,t,r){return t==="in"?new hv(e,r):new dv(e,r)}matches(e){const t=e.data.field(this.field);return this.op==="!="?t!==null&&t.nullValue===void 0&&this.matchesComparison(lr(t,this.value)):t!==null&&fn(this.value)===fn(t)&&this.matchesComparison(lr(t,this.value))}matchesComparison(e){switch(this.op){case"<":return e<0;case"<=":return e<=0;case"==":return e===0;case"!=":return e!==0;case">":return e>0;case">=":return e>=0;default:return X(47266,{operator:this.op})}}isInequality(){return["<","<=",">",">=","!=","not-in"].indexOf(this.op)>=0}getFlattenedFilters(){return[this]}getFilters(){return[this]}}class Tt extends Jd{constructor(e,t){super(),this.filters=e,this.op=t,this.Pe=null}static create(e,t){return new Tt(e,t)}matches(e){return Yd(this)?this.filters.find(t=>!t.matches(e))===void 0:this.filters.find(t=>t.matches(e))!==void 0}getFlattenedFilters(){return this.Pe!==null||(this.Pe=this.filters.reduce((e,t)=>e.concat(t.getFlattenedFilters()),[])),this.Pe}getFilters(){return Object.assign([],this.filters)}}function Yd(n){return n.op==="and"}function Qd(n){return lv(n)&&Yd(n)}function lv(n){for(const e of n.filters)if(e instanceof Tt)return!1;return!0}function sa(n){if(n instanceof De)return n.field.canonicalString()+n.op.toString()+ur(n.value);if(Qd(n))return n.filters.map(e=>sa(e)).join(",");{const e=n.filters.map(t=>sa(t)).join(",");return`${n.op}(${e})`}}function Xd(n,e){return n instanceof De?function(r,s){return s instanceof De&&r.op===s.op&&r.field.isEqual(s.field)&&It(r.value,s.value)}(n,e):n instanceof Tt?function(r,s){return s instanceof Tt&&r.op===s.op&&r.filters.length===s.filters.length?r.filters.reduce((i,a,c)=>i&&Xd(a,s.filters[c]),!0):!1}(n,e):void X(19439)}function Zd(n){return n instanceof De?function(t){return`${t.field.canonicalString()} ${t.op} ${ur(t.value)}`}(n):n instanceof Tt?function(t){return t.op.toString()+" {"+t.getFilters().map(Zd).join(" ,")+"}"}(n):"Filter"}class uv extends De{constructor(e,t,r){super(e,t,r),this.key=Y.fromName(r.referenceValue)}matches(e){const t=Y.comparator(e.key,this.key);return this.matchesComparison(t)}}class hv extends De{constructor(e,t){super(e,"in",t),this.keys=ef("in",t)}matches(e){return this.keys.some(t=>t.isEqual(e.key))}}class dv extends De{constructor(e,t){super(e,"not-in",t),this.keys=ef("not-in",t)}matches(e){return!this.keys.some(t=>t.isEqual(e.key))}}function ef(n,e){return(e.arrayValue?.values||[]).map(t=>Y.fromName(t.referenceValue))}class fv extends De{constructor(e,t){super(e,"array-contains",t)}matches(e){const t=e.data.field(this.field);return za(t)&&hs(t.arrayValue,this.value)}}class pv extends De{constructor(e,t){super(e,"in",t)}matches(e){const t=e.data.field(this.field);return t!==null&&hs(this.value.arrayValue,t)}}class mv extends De{constructor(e,t){super(e,"not-in",t)}matches(e){if(hs(this.value.arrayValue,{nullValue:"NULL_VALUE"}))return!1;const t=e.data.field(this.field);return t!==null&&t.nullValue===void 0&&!hs(this.value.arrayValue,t)}}class gv extends De{constructor(e,t){super(e,"array-contains-any",t)}matches(e){const t=e.data.field(this.field);return!(!za(t)||!t.arrayValue.values)&&t.arrayValue.values.some(r=>hs(this.value.arrayValue,r))}}/**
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
 */class yv{constructor(e,t=null,r=[],s=[],i=null,a=null,c=null){this.path=e,this.collectionGroup=t,this.orderBy=r,this.filters=s,this.limit=i,this.startAt=a,this.endAt=c,this.Te=null}}function _u(n,e=null,t=[],r=[],s=null,i=null,a=null){return new yv(n,e,t,r,s,i,a)}function ja(n){const e=ne(n);if(e.Te===null){let t=e.path.canonicalString();e.collectionGroup!==null&&(t+="|cg:"+e.collectionGroup),t+="|f:",t+=e.filters.map(r=>sa(r)).join(","),t+="|ob:",t+=e.orderBy.map(r=>function(i){return i.field.canonicalString()+i.dir}(r)).join(","),Wi(e.limit)||(t+="|l:",t+=e.limit),e.startAt&&(t+="|lb:",t+=e.startAt.inclusive?"b:":"a:",t+=e.startAt.position.map(r=>ur(r)).join(",")),e.endAt&&(t+="|ub:",t+=e.endAt.inclusive?"a:":"b:",t+=e.endAt.position.map(r=>ur(r)).join(",")),e.Te=t}return e.Te}function qa(n,e){if(n.limit!==e.limit||n.orderBy.length!==e.orderBy.length)return!1;for(let t=0;t<n.orderBy.length;t++)if(!cv(n.orderBy[t],e.orderBy[t]))return!1;if(n.filters.length!==e.filters.length)return!1;for(let t=0;t<n.filters.length;t++)if(!Xd(n.filters[t],e.filters[t]))return!1;return n.collectionGroup===e.collectionGroup&&!!n.path.isEqual(e.path)&&!!yu(n.startAt,e.startAt)&&yu(n.endAt,e.endAt)}function ia(n){return Y.isDocumentKey(n.path)&&n.collectionGroup===null&&n.filters.length===0}/**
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
 */class Ki{constructor(e,t=null,r=[],s=[],i=null,a="F",c=null,u=null){this.path=e,this.collectionGroup=t,this.explicitOrderBy=r,this.filters=s,this.limit=i,this.limitType=a,this.startAt=c,this.endAt=u,this.Ie=null,this.Ee=null,this.Re=null,this.startAt,this.endAt}}function _v(n,e,t,r,s,i,a,c){return new Ki(n,e,t,r,s,i,a,c)}function Ha(n){return new Ki(n)}function wu(n){return n.filters.length===0&&n.limit===null&&n.startAt==null&&n.endAt==null&&(n.explicitOrderBy.length===0||n.explicitOrderBy.length===1&&n.explicitOrderBy[0].field.isKeyField())}function wv(n){return Y.isDocumentKey(n.path)&&n.collectionGroup===null&&n.filters.length===0}function vv(n){return n.collectionGroup!==null}function Qr(n){const e=ne(n);if(e.Ie===null){e.Ie=[];const t=new Set;for(const i of e.explicitOrderBy)e.Ie.push(i),t.add(i.field.canonicalString());const r=e.explicitOrderBy.length>0?e.explicitOrderBy[e.explicitOrderBy.length-1].dir:"asc";(function(a){let c=new Ne(Ue.comparator);return a.filters.forEach(u=>{u.getFlattenedFilters().forEach(h=>{h.isInequality()&&(c=c.add(h.field))})}),c})(e).forEach(i=>{t.has(i.canonicalString())||i.isKeyField()||e.Ie.push(new Si(i,r))}),t.has(Ue.keyField().canonicalString())||e.Ie.push(new Si(Ue.keyField(),r))}return e.Ie}function wt(n){const e=ne(n);return e.Ee||(e.Ee=Ev(e,Qr(n))),e.Ee}function Ev(n,e){if(n.limitType==="F")return _u(n.path,n.collectionGroup,e,n.filters,n.limit,n.startAt,n.endAt);{e=e.map(s=>{const i=s.dir==="desc"?"asc":"desc";return new Si(s.field,i)});const t=n.endAt?new Ti(n.endAt.position,n.endAt.inclusive):null,r=n.startAt?new Ti(n.startAt.position,n.startAt.inclusive):null;return _u(n.path,n.collectionGroup,e,n.filters,n.limit,t,r)}}function oa(n,e,t){return new Ki(n.path,n.collectionGroup,n.explicitOrderBy.slice(),n.filters.slice(),e,t,n.startAt,n.endAt)}function Ji(n,e){return qa(wt(n),wt(e))&&n.limitType===e.limitType}function tf(n){return`${ja(wt(n))}|lt:${n.limitType}`}function Gn(n){return`Query(target=${function(t){let r=t.path.canonicalString();return t.collectionGroup!==null&&(r+=" collectionGroup="+t.collectionGroup),t.filters.length>0&&(r+=`, filters: [${t.filters.map(s=>Zd(s)).join(", ")}]`),Wi(t.limit)||(r+=", limit: "+t.limit),t.orderBy.length>0&&(r+=`, orderBy: [${t.orderBy.map(s=>function(a){return`${a.field.canonicalString()} (${a.dir})`}(s)).join(", ")}]`),t.startAt&&(r+=", startAt: ",r+=t.startAt.inclusive?"b:":"a:",r+=t.startAt.position.map(s=>ur(s)).join(",")),t.endAt&&(r+=", endAt: ",r+=t.endAt.inclusive?"a:":"b:",r+=t.endAt.position.map(s=>ur(s)).join(",")),`Target(${r})`}(wt(n))}; limitType=${n.limitType})`}function Yi(n,e){return e.isFoundDocument()&&function(r,s){const i=s.key.path;return r.collectionGroup!==null?s.key.hasCollectionId(r.collectionGroup)&&r.path.isPrefixOf(i):Y.isDocumentKey(r.path)?r.path.isEqual(i):r.path.isImmediateParentOf(i)}(n,e)&&function(r,s){for(const i of Qr(r))if(!i.field.isKeyField()&&s.data.field(i.field)===null)return!1;return!0}(n,e)&&function(r,s){for(const i of r.filters)if(!i.matches(s))return!1;return!0}(n,e)&&function(r,s){return!(r.startAt&&!function(a,c,u){const h=gu(a,c,u);return a.inclusive?h<=0:h<0}(r.startAt,Qr(r),s)||r.endAt&&!function(a,c,u){const h=gu(a,c,u);return a.inclusive?h>=0:h>0}(r.endAt,Qr(r),s))}(n,e)}function Iv(n){return n.collectionGroup||(n.path.length%2==1?n.path.lastSegment():n.path.get(n.path.length-2))}function nf(n){return(e,t)=>{let r=!1;for(const s of Qr(n)){const i=Tv(s,e,t);if(i!==0)return i;r=r||s.field.isKeyField()}return 0}}function Tv(n,e,t){const r=n.field.isKeyField()?Y.comparator(e.key,t.key):function(i,a,c){const u=a.data.field(i),h=c.data.field(i);return u!==null&&h!==null?lr(u,h):X(42886)}(n.field,e,t);switch(n.dir){case"asc":return r;case"desc":return-1*r;default:return X(19790,{direction:n.dir})}}/**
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
 */class Fn{constructor(e,t){this.mapKeyFn=e,this.equalsFn=t,this.inner={},this.innerSize=0}get(e){const t=this.mapKeyFn(e),r=this.inner[t];if(r!==void 0){for(const[s,i]of r)if(this.equalsFn(s,e))return i}}has(e){return this.get(e)!==void 0}set(e,t){const r=this.mapKeyFn(e),s=this.inner[r];if(s===void 0)return this.inner[r]=[[e,t]],void this.innerSize++;for(let i=0;i<s.length;i++)if(this.equalsFn(s[i][0],e))return void(s[i]=[e,t]);s.push([e,t]),this.innerSize++}delete(e){const t=this.mapKeyFn(e),r=this.inner[t];if(r===void 0)return!1;for(let s=0;s<r.length;s++)if(this.equalsFn(r[s][0],e))return r.length===1?delete this.inner[t]:r.splice(s,1),this.innerSize--,!0;return!1}forEach(e){xn(this.inner,(t,r)=>{for(const[s,i]of r)e(s,i)})}isEmpty(){return $d(this.inner)}size(){return this.innerSize}}/**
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
 */const Sv=new ve(Y.comparator);function Ft(){return Sv}const rf=new ve(Y.comparator);function qr(...n){let e=rf;for(const t of n)e=e.insert(t.key,t);return e}function sf(n){let e=rf;return n.forEach((t,r)=>e=e.insert(t,r.overlayedDocument)),e}function Cn(){return Xr()}function of(){return Xr()}function Xr(){return new Fn(n=>n.toString(),(n,e)=>n.isEqual(e))}const bv=new ve(Y.comparator),Av=new Ne(Y.comparator);function oe(...n){let e=Av;for(const t of n)e=e.add(t);return e}const kv=new Ne(ie);function Rv(){return kv}/**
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
 */function Wa(n,e){if(n.useProto3Json){if(isNaN(e))return{doubleValue:"NaN"};if(e===1/0)return{doubleValue:"Infinity"};if(e===-1/0)return{doubleValue:"-Infinity"}}return{doubleValue:vi(e)?"-0":e}}function af(n){return{integerValue:""+n}}function Cv(n,e){return Zw(e)?af(e):Wa(n,e)}/**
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
 */class Qi{constructor(){this._=void 0}}function Pv(n,e,t){return n instanceof bi?function(s,i){const a={fields:{[jd]:{stringValue:zd},[Hd]:{timestampValue:{seconds:s.seconds,nanos:s.nanoseconds}}}};return i&&Ba(i)&&(i=Gi(i)),i&&(a.fields[qd]=i),{mapValue:a}}(t,e):n instanceof ds?lf(n,e):n instanceof fs?uf(n,e):function(s,i){const a=cf(s,i),c=vu(a)+vu(s.Ae);return ra(a)&&ra(s.Ae)?af(c):Wa(s.serializer,c)}(n,e)}function Dv(n,e,t){return n instanceof ds?lf(n,e):n instanceof fs?uf(n,e):t}function cf(n,e){return n instanceof Ai?function(r){return ra(r)||function(i){return!!i&&"doubleValue"in i}(r)}(e)?e:{integerValue:0}:null}class bi extends Qi{}class ds extends Qi{constructor(e){super(),this.elements=e}}function lf(n,e){const t=hf(e);for(const r of n.elements)t.some(s=>It(s,r))||t.push(r);return{arrayValue:{values:t}}}class fs extends Qi{constructor(e){super(),this.elements=e}}function uf(n,e){let t=hf(e);for(const r of n.elements)t=t.filter(s=>!It(s,r));return{arrayValue:{values:t}}}class Ai extends Qi{constructor(e,t){super(),this.serializer=e,this.Ae=t}}function vu(n){return be(n.integerValue||n.doubleValue)}function hf(n){return za(n)&&n.arrayValue.values?n.arrayValue.values.slice():[]}function Nv(n,e){return n.field.isEqual(e.field)&&function(r,s){return r instanceof ds&&s instanceof ds||r instanceof fs&&s instanceof fs?cr(r.elements,s.elements,It):r instanceof Ai&&s instanceof Ai?It(r.Ae,s.Ae):r instanceof bi&&s instanceof bi}(n.transform,e.transform)}class Ov{constructor(e,t){this.version=e,this.transformResults=t}}class Ot{constructor(e,t){this.updateTime=e,this.exists=t}static none(){return new Ot}static exists(e){return new Ot(void 0,e)}static updateTime(e){return new Ot(e)}get isNone(){return this.updateTime===void 0&&this.exists===void 0}isEqual(e){return this.exists===e.exists&&(this.updateTime?!!e.updateTime&&this.updateTime.isEqual(e.updateTime):!e.updateTime)}}function ii(n,e){return n.updateTime!==void 0?e.isFoundDocument()&&e.version.isEqual(n.updateTime):n.exists===void 0||n.exists===e.isFoundDocument()}class Xi{}function df(n,e){if(!n.hasLocalMutations||e&&e.fields.length===0)return null;if(e===null)return n.isNoDocument()?new pf(n.key,Ot.none()):new bs(n.key,n.data,Ot.none());{const t=n.data,r=st.empty();let s=new Ne(Ue.comparator);for(let i of e.fields)if(!s.has(i)){let a=t.field(i);a===null&&i.length>1&&(i=i.popLast(),a=t.field(i)),a===null?r.delete(i):r.set(i,a),s=s.add(i)}return new Un(n.key,r,new ut(s.toArray()),Ot.none())}}function Mv(n,e,t){n instanceof bs?function(s,i,a){const c=s.value.clone(),u=Iu(s.fieldTransforms,i,a.transformResults);c.setAll(u),i.convertToFoundDocument(a.version,c).setHasCommittedMutations()}(n,e,t):n instanceof Un?function(s,i,a){if(!ii(s.precondition,i))return void i.convertToUnknownDocument(a.version);const c=Iu(s.fieldTransforms,i,a.transformResults),u=i.data;u.setAll(ff(s)),u.setAll(c),i.convertToFoundDocument(a.version,u).setHasCommittedMutations()}(n,e,t):function(s,i,a){i.convertToNoDocument(a.version).setHasCommittedMutations()}(0,e,t)}function Zr(n,e,t,r){return n instanceof bs?function(i,a,c,u){if(!ii(i.precondition,a))return c;const h=i.value.clone(),f=Tu(i.fieldTransforms,u,a);return h.setAll(f),a.convertToFoundDocument(a.version,h).setHasLocalMutations(),null}(n,e,t,r):n instanceof Un?function(i,a,c,u){if(!ii(i.precondition,a))return c;const h=Tu(i.fieldTransforms,u,a),f=a.data;return f.setAll(ff(i)),f.setAll(h),a.convertToFoundDocument(a.version,f).setHasLocalMutations(),c===null?null:c.unionWith(i.fieldMask.fields).unionWith(i.fieldTransforms.map(y=>y.field))}(n,e,t,r):function(i,a,c){return ii(i.precondition,a)?(a.convertToNoDocument(a.version).setHasLocalMutations(),null):c}(n,e,t)}function Vv(n,e){let t=null;for(const r of n.fieldTransforms){const s=e.data.field(r.field),i=cf(r.transform,s||null);i!=null&&(t===null&&(t=st.empty()),t.set(r.field,i))}return t||null}function Eu(n,e){return n.type===e.type&&!!n.key.isEqual(e.key)&&!!n.precondition.isEqual(e.precondition)&&!!function(r,s){return r===void 0&&s===void 0||!(!r||!s)&&cr(r,s,(i,a)=>Nv(i,a))}(n.fieldTransforms,e.fieldTransforms)&&(n.type===0?n.value.isEqual(e.value):n.type!==1||n.data.isEqual(e.data)&&n.fieldMask.isEqual(e.fieldMask))}class bs extends Xi{constructor(e,t,r,s=[]){super(),this.key=e,this.value=t,this.precondition=r,this.fieldTransforms=s,this.type=0}getFieldMask(){return null}}class Un extends Xi{constructor(e,t,r,s,i=[]){super(),this.key=e,this.data=t,this.fieldMask=r,this.precondition=s,this.fieldTransforms=i,this.type=1}getFieldMask(){return this.fieldMask}}function ff(n){const e=new Map;return n.fieldMask.fields.forEach(t=>{if(!t.isEmpty()){const r=n.data.field(t);e.set(t,r)}}),e}function Iu(n,e,t){const r=new Map;fe(n.length===t.length,32656,{Ve:t.length,de:n.length});for(let s=0;s<t.length;s++){const i=n[s],a=i.transform,c=e.data.field(i.field);r.set(i.field,Dv(a,c,t[s]))}return r}function Tu(n,e,t){const r=new Map;for(const s of n){const i=s.transform,a=t.data.field(s.field);r.set(s.field,Pv(i,a,e))}return r}class pf extends Xi{constructor(e,t){super(),this.key=e,this.precondition=t,this.type=2,this.fieldTransforms=[]}getFieldMask(){return null}}class Lv extends Xi{constructor(e,t){super(),this.key=e,this.precondition=t,this.type=3,this.fieldTransforms=[]}getFieldMask(){return null}}/**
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
 */class xv{constructor(e,t,r,s){this.batchId=e,this.localWriteTime=t,this.baseMutations=r,this.mutations=s}applyToRemoteDocument(e,t){const r=t.mutationResults;for(let s=0;s<this.mutations.length;s++){const i=this.mutations[s];i.key.isEqual(e.key)&&Mv(i,e,r[s])}}applyToLocalView(e,t){for(const r of this.baseMutations)r.key.isEqual(e.key)&&(t=Zr(r,e,t,this.localWriteTime));for(const r of this.mutations)r.key.isEqual(e.key)&&(t=Zr(r,e,t,this.localWriteTime));return t}applyToLocalDocumentSet(e,t){const r=of();return this.mutations.forEach(s=>{const i=e.get(s.key),a=i.overlayedDocument;let c=this.applyToLocalView(a,i.mutatedFields);c=t.has(s.key)?null:c;const u=df(a,c);u!==null&&r.set(s.key,u),a.isValidDocument()||a.convertToNoDocument(te.min())}),r}keys(){return this.mutations.reduce((e,t)=>e.add(t.key),oe())}isEqual(e){return this.batchId===e.batchId&&cr(this.mutations,e.mutations,(t,r)=>Eu(t,r))&&cr(this.baseMutations,e.baseMutations,(t,r)=>Eu(t,r))}}class Ga{constructor(e,t,r,s){this.batch=e,this.commitVersion=t,this.mutationResults=r,this.docVersions=s}static from(e,t,r){fe(e.mutations.length===r.length,58842,{me:e.mutations.length,fe:r.length});let s=function(){return bv}();const i=e.mutations;for(let a=0;a<i.length;a++)s=s.insert(i[a].key,r[a].version);return new Ga(e,t,r,s)}}/**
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
 */class Fv{constructor(e,t){this.largestBatchId=e,this.mutation=t}getKey(){return this.mutation.key}isEqual(e){return e!==null&&this.mutation===e.mutation}toString(){return`Overlay{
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
 */class Uv{constructor(e,t){this.count=e,this.unchangedNames=t}}/**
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
 */var Ae,ce;function $v(n){switch(n){case N.OK:return X(64938);case N.CANCELLED:case N.UNKNOWN:case N.DEADLINE_EXCEEDED:case N.RESOURCE_EXHAUSTED:case N.INTERNAL:case N.UNAVAILABLE:case N.UNAUTHENTICATED:return!1;case N.INVALID_ARGUMENT:case N.NOT_FOUND:case N.ALREADY_EXISTS:case N.PERMISSION_DENIED:case N.FAILED_PRECONDITION:case N.ABORTED:case N.OUT_OF_RANGE:case N.UNIMPLEMENTED:case N.DATA_LOSS:return!0;default:return X(15467,{code:n})}}function mf(n){if(n===void 0)return xt("GRPC error has no .code"),N.UNKNOWN;switch(n){case Ae.OK:return N.OK;case Ae.CANCELLED:return N.CANCELLED;case Ae.UNKNOWN:return N.UNKNOWN;case Ae.DEADLINE_EXCEEDED:return N.DEADLINE_EXCEEDED;case Ae.RESOURCE_EXHAUSTED:return N.RESOURCE_EXHAUSTED;case Ae.INTERNAL:return N.INTERNAL;case Ae.UNAVAILABLE:return N.UNAVAILABLE;case Ae.UNAUTHENTICATED:return N.UNAUTHENTICATED;case Ae.INVALID_ARGUMENT:return N.INVALID_ARGUMENT;case Ae.NOT_FOUND:return N.NOT_FOUND;case Ae.ALREADY_EXISTS:return N.ALREADY_EXISTS;case Ae.PERMISSION_DENIED:return N.PERMISSION_DENIED;case Ae.FAILED_PRECONDITION:return N.FAILED_PRECONDITION;case Ae.ABORTED:return N.ABORTED;case Ae.OUT_OF_RANGE:return N.OUT_OF_RANGE;case Ae.UNIMPLEMENTED:return N.UNIMPLEMENTED;case Ae.DATA_LOSS:return N.DATA_LOSS;default:return X(39323,{code:n})}}(ce=Ae||(Ae={}))[ce.OK=0]="OK",ce[ce.CANCELLED=1]="CANCELLED",ce[ce.UNKNOWN=2]="UNKNOWN",ce[ce.INVALID_ARGUMENT=3]="INVALID_ARGUMENT",ce[ce.DEADLINE_EXCEEDED=4]="DEADLINE_EXCEEDED",ce[ce.NOT_FOUND=5]="NOT_FOUND",ce[ce.ALREADY_EXISTS=6]="ALREADY_EXISTS",ce[ce.PERMISSION_DENIED=7]="PERMISSION_DENIED",ce[ce.UNAUTHENTICATED=16]="UNAUTHENTICATED",ce[ce.RESOURCE_EXHAUSTED=8]="RESOURCE_EXHAUSTED",ce[ce.FAILED_PRECONDITION=9]="FAILED_PRECONDITION",ce[ce.ABORTED=10]="ABORTED",ce[ce.OUT_OF_RANGE=11]="OUT_OF_RANGE",ce[ce.UNIMPLEMENTED=12]="UNIMPLEMENTED",ce[ce.INTERNAL=13]="INTERNAL",ce[ce.UNAVAILABLE=14]="UNAVAILABLE",ce[ce.DATA_LOSS=15]="DATA_LOSS";/**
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
 */function Bv(){return new TextEncoder}/**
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
 */const zv=new on([4294967295,4294967295],0);function Su(n){const e=Bv().encode(n),t=new Pd;return t.update(e),new Uint8Array(t.digest())}function bu(n){const e=new DataView(n.buffer),t=e.getUint32(0,!0),r=e.getUint32(4,!0),s=e.getUint32(8,!0),i=e.getUint32(12,!0);return[new on([t,r],0),new on([s,i],0)]}class Ka{constructor(e,t,r){if(this.bitmap=e,this.padding=t,this.hashCount=r,t<0||t>=8)throw new Hr(`Invalid padding: ${t}`);if(r<0)throw new Hr(`Invalid hash count: ${r}`);if(e.length>0&&this.hashCount===0)throw new Hr(`Invalid hash count: ${r}`);if(e.length===0&&t!==0)throw new Hr(`Invalid padding when bitmap length is 0: ${t}`);this.ge=8*e.length-t,this.pe=on.fromNumber(this.ge)}ye(e,t,r){let s=e.add(t.multiply(on.fromNumber(r)));return s.compare(zv)===1&&(s=new on([s.getBits(0),s.getBits(1)],0)),s.modulo(this.pe).toNumber()}we(e){return!!(this.bitmap[Math.floor(e/8)]&1<<e%8)}mightContain(e){if(this.ge===0)return!1;const t=Su(e),[r,s]=bu(t);for(let i=0;i<this.hashCount;i++){const a=this.ye(r,s,i);if(!this.we(a))return!1}return!0}static create(e,t,r){const s=e%8==0?0:8-e%8,i=new Uint8Array(Math.ceil(e/8)),a=new Ka(i,s,t);return r.forEach(c=>a.insert(c)),a}insert(e){if(this.ge===0)return;const t=Su(e),[r,s]=bu(t);for(let i=0;i<this.hashCount;i++){const a=this.ye(r,s,i);this.Se(a)}}Se(e){const t=Math.floor(e/8),r=e%8;this.bitmap[t]|=1<<r}}class Hr extends Error{constructor(){super(...arguments),this.name="BloomFilterError"}}/**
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
 */class As{constructor(e,t,r,s,i){this.snapshotVersion=e,this.targetChanges=t,this.targetMismatches=r,this.documentUpdates=s,this.resolvedLimboDocuments=i}static createSynthesizedRemoteEventForCurrentChange(e,t,r){const s=new Map;return s.set(e,ks.createSynthesizedTargetChangeForCurrentChange(e,t,r)),new As(te.min(),s,new ve(ie),Ft(),oe())}}class ks{constructor(e,t,r,s,i){this.resumeToken=e,this.current=t,this.addedDocuments=r,this.modifiedDocuments=s,this.removedDocuments=i}static createSynthesizedTargetChangeForCurrentChange(e,t,r){return new ks(r,t,oe(),oe(),oe())}}/**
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
 */class oi{constructor(e,t,r,s){this.be=e,this.removedTargetIds=t,this.key=r,this.De=s}}class gf{constructor(e,t){this.targetId=e,this.Ce=t}}class yf{constructor(e,t,r=Be.EMPTY_BYTE_STRING,s=null){this.state=e,this.targetIds=t,this.resumeToken=r,this.cause=s}}class Au{constructor(){this.ve=0,this.Fe=ku(),this.Me=Be.EMPTY_BYTE_STRING,this.xe=!1,this.Oe=!0}get current(){return this.xe}get resumeToken(){return this.Me}get Ne(){return this.ve!==0}get Be(){return this.Oe}Le(e){e.approximateByteSize()>0&&(this.Oe=!0,this.Me=e)}ke(){let e=oe(),t=oe(),r=oe();return this.Fe.forEach((s,i)=>{switch(i){case 0:e=e.add(s);break;case 2:t=t.add(s);break;case 1:r=r.add(s);break;default:X(38017,{changeType:i})}}),new ks(this.Me,this.xe,e,t,r)}Ke(){this.Oe=!1,this.Fe=ku()}qe(e,t){this.Oe=!0,this.Fe=this.Fe.insert(e,t)}Ue(e){this.Oe=!0,this.Fe=this.Fe.remove(e)}$e(){this.ve+=1}We(){this.ve-=1,fe(this.ve>=0,3241,{ve:this.ve})}Qe(){this.Oe=!0,this.xe=!0}}class jv{constructor(e){this.Ge=e,this.ze=new Map,this.je=Ft(),this.Je=Hs(),this.He=Hs(),this.Ze=new ve(ie)}Xe(e){for(const t of e.be)e.De&&e.De.isFoundDocument()?this.Ye(t,e.De):this.et(t,e.key,e.De);for(const t of e.removedTargetIds)this.et(t,e.key,e.De)}tt(e){this.forEachTarget(e,t=>{const r=this.nt(t);switch(e.state){case 0:this.rt(t)&&r.Le(e.resumeToken);break;case 1:r.We(),r.Ne||r.Ke(),r.Le(e.resumeToken);break;case 2:r.We(),r.Ne||this.removeTarget(t);break;case 3:this.rt(t)&&(r.Qe(),r.Le(e.resumeToken));break;case 4:this.rt(t)&&(this.it(t),r.Le(e.resumeToken));break;default:X(56790,{state:e.state})}})}forEachTarget(e,t){e.targetIds.length>0?e.targetIds.forEach(t):this.ze.forEach((r,s)=>{this.rt(s)&&t(s)})}st(e){const t=e.targetId,r=e.Ce.count,s=this.ot(t);if(s){const i=s.target;if(ia(i))if(r===0){const a=new Y(i.path);this.et(t,a,We.newNoDocument(a,te.min()))}else fe(r===1,20013,{expectedCount:r});else{const a=this._t(t);if(a!==r){const c=this.ut(e),u=c?this.ct(c,e,a):1;if(u!==0){this.it(t);const h=u===2?"TargetPurposeExistenceFilterMismatchBloom":"TargetPurposeExistenceFilterMismatch";this.Ze=this.Ze.insert(t,h)}}}}}ut(e){const t=e.Ce.unchangedNames;if(!t||!t.bits)return null;const{bits:{bitmap:r="",padding:s=0},hashCount:i=0}=t;let a,c;try{a=dn(r).toUint8Array()}catch(u){if(u instanceof Bd)return On("Decoding the base64 bloom filter in existence filter failed ("+u.message+"); ignoring the bloom filter and falling back to full re-query."),null;throw u}try{c=new Ka(a,s,i)}catch(u){return On(u instanceof Hr?"BloomFilter error: ":"Applying bloom filter failed: ",u),null}return c.ge===0?null:c}ct(e,t,r){return t.Ce.count===r-this.Pt(e,t.targetId)?0:2}Pt(e,t){const r=this.Ge.getRemoteKeysForTarget(t);let s=0;return r.forEach(i=>{const a=this.Ge.ht(),c=`projects/${a.projectId}/databases/${a.database}/documents/${i.path.canonicalString()}`;e.mightContain(c)||(this.et(t,i,null),s++)}),s}Tt(e){const t=new Map;this.ze.forEach((i,a)=>{const c=this.ot(a);if(c){if(i.current&&ia(c.target)){const u=new Y(c.target.path);this.It(u).has(a)||this.Et(a,u)||this.et(a,u,We.newNoDocument(u,e))}i.Be&&(t.set(a,i.ke()),i.Ke())}});let r=oe();this.He.forEach((i,a)=>{let c=!0;a.forEachWhile(u=>{const h=this.ot(u);return!h||h.purpose==="TargetPurposeLimboResolution"||(c=!1,!1)}),c&&(r=r.add(i))}),this.je.forEach((i,a)=>a.setReadTime(e));const s=new As(e,t,this.Ze,this.je,r);return this.je=Ft(),this.Je=Hs(),this.He=Hs(),this.Ze=new ve(ie),s}Ye(e,t){if(!this.rt(e))return;const r=this.Et(e,t.key)?2:0;this.nt(e).qe(t.key,r),this.je=this.je.insert(t.key,t),this.Je=this.Je.insert(t.key,this.It(t.key).add(e)),this.He=this.He.insert(t.key,this.Rt(t.key).add(e))}et(e,t,r){if(!this.rt(e))return;const s=this.nt(e);this.Et(e,t)?s.qe(t,1):s.Ue(t),this.He=this.He.insert(t,this.Rt(t).delete(e)),this.He=this.He.insert(t,this.Rt(t).add(e)),r&&(this.je=this.je.insert(t,r))}removeTarget(e){this.ze.delete(e)}_t(e){const t=this.nt(e).ke();return this.Ge.getRemoteKeysForTarget(e).size+t.addedDocuments.size-t.removedDocuments.size}$e(e){this.nt(e).$e()}nt(e){let t=this.ze.get(e);return t||(t=new Au,this.ze.set(e,t)),t}Rt(e){let t=this.He.get(e);return t||(t=new Ne(ie),this.He=this.He.insert(e,t)),t}It(e){let t=this.Je.get(e);return t||(t=new Ne(ie),this.Je=this.Je.insert(e,t)),t}rt(e){const t=this.ot(e)!==null;return t||z("WatchChangeAggregator","Detected inactive target",e),t}ot(e){const t=this.ze.get(e);return t&&t.Ne?null:this.Ge.At(e)}it(e){this.ze.set(e,new Au),this.Ge.getRemoteKeysForTarget(e).forEach(t=>{this.et(e,t,null)})}Et(e,t){return this.Ge.getRemoteKeysForTarget(e).has(t)}}function Hs(){return new ve(Y.comparator)}function ku(){return new ve(Y.comparator)}const qv={asc:"ASCENDING",desc:"DESCENDING"},Hv={"<":"LESS_THAN","<=":"LESS_THAN_OR_EQUAL",">":"GREATER_THAN",">=":"GREATER_THAN_OR_EQUAL","==":"EQUAL","!=":"NOT_EQUAL","array-contains":"ARRAY_CONTAINS",in:"IN","not-in":"NOT_IN","array-contains-any":"ARRAY_CONTAINS_ANY"},Wv={and:"AND",or:"OR"};class Gv{constructor(e,t){this.databaseId=e,this.useProto3Json=t}}function aa(n,e){return n.useProto3Json||Wi(e)?e:{value:e}}function ki(n,e){return n.useProto3Json?`${new Date(1e3*e.seconds).toISOString().replace(/\.\d*/,"").replace("Z","")}.${("000000000"+e.nanoseconds).slice(-9)}Z`:{seconds:""+e.seconds,nanos:e.nanoseconds}}function _f(n,e){return n.useProto3Json?e.toBase64():e.toUint8Array()}function Kv(n,e){return ki(n,e.toTimestamp())}function vt(n){return fe(!!n,49232),te.fromTimestamp(function(t){const r=hn(t);return new we(r.seconds,r.nanos)}(n))}function Ja(n,e){return ca(n,e).canonicalString()}function ca(n,e){const t=function(s){return new Ie(["projects",s.projectId,"databases",s.database])}(n).child("documents");return e===void 0?t:t.child(e)}function wf(n){const e=Ie.fromString(n);return fe(Sf(e),10190,{key:e.toString()}),e}function la(n,e){return Ja(n.databaseId,e.path)}function Do(n,e){const t=wf(e);if(t.get(1)!==n.databaseId.projectId)throw new K(N.INVALID_ARGUMENT,"Tried to deserialize key from different project: "+t.get(1)+" vs "+n.databaseId.projectId);if(t.get(3)!==n.databaseId.database)throw new K(N.INVALID_ARGUMENT,"Tried to deserialize key from different database: "+t.get(3)+" vs "+n.databaseId.database);return new Y(Ef(t))}function vf(n,e){return Ja(n.databaseId,e)}function Jv(n){const e=wf(n);return e.length===4?Ie.emptyPath():Ef(e)}function ua(n){return new Ie(["projects",n.databaseId.projectId,"databases",n.databaseId.database]).canonicalString()}function Ef(n){return fe(n.length>4&&n.get(4)==="documents",29091,{key:n.toString()}),n.popFirst(5)}function Ru(n,e,t){return{name:la(n,e),fields:t.value.mapValue.fields}}function Yv(n,e){let t;if("targetChange"in e){e.targetChange;const r=function(h){return h==="NO_CHANGE"?0:h==="ADD"?1:h==="REMOVE"?2:h==="CURRENT"?3:h==="RESET"?4:X(39313,{state:h})}(e.targetChange.targetChangeType||"NO_CHANGE"),s=e.targetChange.targetIds||[],i=function(h,f){return h.useProto3Json?(fe(f===void 0||typeof f=="string",58123),Be.fromBase64String(f||"")):(fe(f===void 0||f instanceof Buffer||f instanceof Uint8Array,16193),Be.fromUint8Array(f||new Uint8Array))}(n,e.targetChange.resumeToken),a=e.targetChange.cause,c=a&&function(h){const f=h.code===void 0?N.UNKNOWN:mf(h.code);return new K(f,h.message||"")}(a);t=new yf(r,s,i,c||null)}else if("documentChange"in e){e.documentChange;const r=e.documentChange;r.document,r.document.name,r.document.updateTime;const s=Do(n,r.document.name),i=vt(r.document.updateTime),a=r.document.createTime?vt(r.document.createTime):te.min(),c=new st({mapValue:{fields:r.document.fields}}),u=We.newFoundDocument(s,i,a,c),h=r.targetIds||[],f=r.removedTargetIds||[];t=new oi(h,f,u.key,u)}else if("documentDelete"in e){e.documentDelete;const r=e.documentDelete;r.document;const s=Do(n,r.document),i=r.readTime?vt(r.readTime):te.min(),a=We.newNoDocument(s,i),c=r.removedTargetIds||[];t=new oi([],c,a.key,a)}else if("documentRemove"in e){e.documentRemove;const r=e.documentRemove;r.document;const s=Do(n,r.document),i=r.removedTargetIds||[];t=new oi([],i,s,null)}else{if(!("filter"in e))return X(11601,{Vt:e});{e.filter;const r=e.filter;r.targetId;const{count:s=0,unchangedNames:i}=r,a=new Uv(s,i),c=r.targetId;t=new gf(c,a)}}return t}function Qv(n,e){let t;if(e instanceof bs)t={update:Ru(n,e.key,e.value)};else if(e instanceof pf)t={delete:la(n,e.key)};else if(e instanceof Un)t={update:Ru(n,e.key,e.data),updateMask:oE(e.fieldMask)};else{if(!(e instanceof Lv))return X(16599,{dt:e.type});t={verify:la(n,e.key)}}return e.fieldTransforms.length>0&&(t.updateTransforms=e.fieldTransforms.map(r=>function(i,a){const c=a.transform;if(c instanceof bi)return{fieldPath:a.field.canonicalString(),setToServerValue:"REQUEST_TIME"};if(c instanceof ds)return{fieldPath:a.field.canonicalString(),appendMissingElements:{values:c.elements}};if(c instanceof fs)return{fieldPath:a.field.canonicalString(),removeAllFromArray:{values:c.elements}};if(c instanceof Ai)return{fieldPath:a.field.canonicalString(),increment:c.Ae};throw X(20930,{transform:a.transform})}(0,r))),e.precondition.isNone||(t.currentDocument=function(s,i){return i.updateTime!==void 0?{updateTime:Kv(s,i.updateTime)}:i.exists!==void 0?{exists:i.exists}:X(27497)}(n,e.precondition)),t}function Xv(n,e){return n&&n.length>0?(fe(e!==void 0,14353),n.map(t=>function(s,i){let a=s.updateTime?vt(s.updateTime):vt(i);return a.isEqual(te.min())&&(a=vt(i)),new Ov(a,s.transformResults||[])}(t,e))):[]}function Zv(n,e){return{documents:[vf(n,e.path)]}}function eE(n,e){const t={structuredQuery:{}},r=e.path;let s;e.collectionGroup!==null?(s=r,t.structuredQuery.from=[{collectionId:e.collectionGroup,allDescendants:!0}]):(s=r.popLast(),t.structuredQuery.from=[{collectionId:r.lastSegment()}]),t.parent=vf(n,s);const i=function(h){if(h.length!==0)return Tf(Tt.create(h,"and"))}(e.filters);i&&(t.structuredQuery.where=i);const a=function(h){if(h.length!==0)return h.map(f=>function(I){return{field:Kn(I.field),direction:rE(I.dir)}}(f))}(e.orderBy);a&&(t.structuredQuery.orderBy=a);const c=aa(n,e.limit);return c!==null&&(t.structuredQuery.limit=c),e.startAt&&(t.structuredQuery.startAt=function(h){return{before:h.inclusive,values:h.position}}(e.startAt)),e.endAt&&(t.structuredQuery.endAt=function(h){return{before:!h.inclusive,values:h.position}}(e.endAt)),{ft:t,parent:s}}function tE(n){let e=Jv(n.parent);const t=n.structuredQuery,r=t.from?t.from.length:0;let s=null;if(r>0){fe(r===1,65062);const f=t.from[0];f.allDescendants?s=f.collectionId:e=e.child(f.collectionId)}let i=[];t.where&&(i=function(y){const I=If(y);return I instanceof Tt&&Qd(I)?I.getFilters():[I]}(t.where));let a=[];t.orderBy&&(a=function(y){return y.map(I=>function(C){return new Si(Jn(C.field),function(S){switch(S){case"ASCENDING":return"asc";case"DESCENDING":return"desc";default:return}}(C.direction))}(I))}(t.orderBy));let c=null;t.limit&&(c=function(y){let I;return I=typeof y=="object"?y.value:y,Wi(I)?null:I}(t.limit));let u=null;t.startAt&&(u=function(y){const I=!!y.before,A=y.values||[];return new Ti(A,I)}(t.startAt));let h=null;return t.endAt&&(h=function(y){const I=!y.before,A=y.values||[];return new Ti(A,I)}(t.endAt)),_v(e,s,a,i,c,"F",u,h)}function nE(n,e){const t=function(s){switch(s){case"TargetPurposeListen":return null;case"TargetPurposeExistenceFilterMismatch":return"existence-filter-mismatch";case"TargetPurposeExistenceFilterMismatchBloom":return"existence-filter-mismatch-bloom";case"TargetPurposeLimboResolution":return"limbo-document";default:return X(28987,{purpose:s})}}(e.purpose);return t==null?null:{"goog-listen-tags":t}}function If(n){return n.unaryFilter!==void 0?function(t){switch(t.unaryFilter.op){case"IS_NAN":const r=Jn(t.unaryFilter.field);return De.create(r,"==",{doubleValue:NaN});case"IS_NULL":const s=Jn(t.unaryFilter.field);return De.create(s,"==",{nullValue:"NULL_VALUE"});case"IS_NOT_NAN":const i=Jn(t.unaryFilter.field);return De.create(i,"!=",{doubleValue:NaN});case"IS_NOT_NULL":const a=Jn(t.unaryFilter.field);return De.create(a,"!=",{nullValue:"NULL_VALUE"});case"OPERATOR_UNSPECIFIED":return X(61313);default:return X(60726)}}(n):n.fieldFilter!==void 0?function(t){return De.create(Jn(t.fieldFilter.field),function(s){switch(s){case"EQUAL":return"==";case"NOT_EQUAL":return"!=";case"GREATER_THAN":return">";case"GREATER_THAN_OR_EQUAL":return">=";case"LESS_THAN":return"<";case"LESS_THAN_OR_EQUAL":return"<=";case"ARRAY_CONTAINS":return"array-contains";case"IN":return"in";case"NOT_IN":return"not-in";case"ARRAY_CONTAINS_ANY":return"array-contains-any";case"OPERATOR_UNSPECIFIED":return X(58110);default:return X(50506)}}(t.fieldFilter.op),t.fieldFilter.value)}(n):n.compositeFilter!==void 0?function(t){return Tt.create(t.compositeFilter.filters.map(r=>If(r)),function(s){switch(s){case"AND":return"and";case"OR":return"or";default:return X(1026)}}(t.compositeFilter.op))}(n):X(30097,{filter:n})}function rE(n){return qv[n]}function sE(n){return Hv[n]}function iE(n){return Wv[n]}function Kn(n){return{fieldPath:n.canonicalString()}}function Jn(n){return Ue.fromServerFormat(n.fieldPath)}function Tf(n){return n instanceof De?function(t){if(t.op==="=="){if(mu(t.value))return{unaryFilter:{field:Kn(t.field),op:"IS_NAN"}};if(pu(t.value))return{unaryFilter:{field:Kn(t.field),op:"IS_NULL"}}}else if(t.op==="!="){if(mu(t.value))return{unaryFilter:{field:Kn(t.field),op:"IS_NOT_NAN"}};if(pu(t.value))return{unaryFilter:{field:Kn(t.field),op:"IS_NOT_NULL"}}}return{fieldFilter:{field:Kn(t.field),op:sE(t.op),value:t.value}}}(n):n instanceof Tt?function(t){const r=t.getFilters().map(s=>Tf(s));return r.length===1?r[0]:{compositeFilter:{op:iE(t.op),filters:r}}}(n):X(54877,{filter:n})}function oE(n){const e=[];return n.fields.forEach(t=>e.push(t.canonicalString())),{fieldPaths:e}}function Sf(n){return n.length>=4&&n.get(0)==="projects"&&n.get(2)==="databases"}function bf(n){return!!n&&typeof n._toProto=="function"&&n._protoValueType==="ProtoValue"}/**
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
 */class Dt{constructor(e,t,r,s,i=te.min(),a=te.min(),c=Be.EMPTY_BYTE_STRING,u=null){this.target=e,this.targetId=t,this.purpose=r,this.sequenceNumber=s,this.snapshotVersion=i,this.lastLimboFreeSnapshotVersion=a,this.resumeToken=c,this.expectedCount=u}withSequenceNumber(e){return new Dt(this.target,this.targetId,this.purpose,e,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,this.expectedCount)}withResumeToken(e,t){return new Dt(this.target,this.targetId,this.purpose,this.sequenceNumber,t,this.lastLimboFreeSnapshotVersion,e,null)}withExpectedCount(e){return new Dt(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,e)}withLastLimboFreeSnapshotVersion(e){return new Dt(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,e,this.resumeToken,this.expectedCount)}}/**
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
 */class aE{constructor(e){this.yt=e}}function cE(n){const e=tE({parent:n.parent,structuredQuery:n.structuredQuery});return n.limitType==="LAST"?oa(e,e.limit,"L"):e}/**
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
 */class lE{constructor(){this.bn=new uE}addToCollectionParentIndex(e,t){return this.bn.add(t),R.resolve()}getCollectionParents(e,t){return R.resolve(this.bn.getEntries(t))}addFieldIndex(e,t){return R.resolve()}deleteFieldIndex(e,t){return R.resolve()}deleteAllFieldIndexes(e){return R.resolve()}createTargetIndexes(e,t){return R.resolve()}getDocumentsMatchingTarget(e,t){return R.resolve(null)}getIndexType(e,t){return R.resolve(0)}getFieldIndexes(e,t){return R.resolve([])}getNextCollectionGroupToUpdate(e){return R.resolve(null)}getMinOffset(e,t){return R.resolve(un.min())}getMinOffsetFromCollectionGroup(e,t){return R.resolve(un.min())}updateCollectionGroup(e,t,r){return R.resolve()}updateIndexEntries(e,t){return R.resolve()}}class uE{constructor(){this.index={}}add(e){const t=e.lastSegment(),r=e.popLast(),s=this.index[t]||new Ne(Ie.comparator),i=!s.has(r);return this.index[t]=s.add(r),i}has(e){const t=e.lastSegment(),r=e.popLast(),s=this.index[t];return s&&s.has(r)}getEntries(e){return(this.index[e]||new Ne(Ie.comparator)).toArray()}}/**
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
 */const Cu={didRun:!1,sequenceNumbersCollected:0,targetsRemoved:0,documentsRemoved:0},Af=41943040;class Xe{static withCacheSize(e){return new Xe(e,Xe.DEFAULT_COLLECTION_PERCENTILE,Xe.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT)}constructor(e,t,r){this.cacheSizeCollectionThreshold=e,this.percentileToCollect=t,this.maximumSequenceNumbersToCollect=r}}/**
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
 */Xe.DEFAULT_COLLECTION_PERCENTILE=10,Xe.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT=1e3,Xe.DEFAULT=new Xe(Af,Xe.DEFAULT_COLLECTION_PERCENTILE,Xe.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT),Xe.DISABLED=new Xe(-1,0,0);/**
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
 */class pn{constructor(e){this.sr=e}next(){return this.sr+=2,this.sr}static _r(){return new pn(0)}static ar(){return new pn(-1)}}/**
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
 */const Pu="LruGarbageCollector",hE=1048576;function Du([n,e],[t,r]){const s=ie(n,t);return s===0?ie(e,r):s}class dE{constructor(e){this.Pr=e,this.buffer=new Ne(Du),this.Tr=0}Ir(){return++this.Tr}Er(e){const t=[e,this.Ir()];if(this.buffer.size<this.Pr)this.buffer=this.buffer.add(t);else{const r=this.buffer.last();Du(t,r)<0&&(this.buffer=this.buffer.delete(r).add(t))}}get maxValue(){return this.buffer.last()[0]}}class fE{constructor(e,t,r){this.garbageCollector=e,this.asyncQueue=t,this.localStore=r,this.Rr=null}start(){this.garbageCollector.params.cacheSizeCollectionThreshold!==-1&&this.Ar(6e4)}stop(){this.Rr&&(this.Rr.cancel(),this.Rr=null)}get started(){return this.Rr!==null}Ar(e){z(Pu,`Garbage collection scheduled in ${e}ms`),this.Rr=this.asyncQueue.enqueueAfterDelay("lru_garbage_collection",e,async()=>{this.Rr=null;try{await this.localStore.collectGarbage(this.garbageCollector)}catch(t){gr(t)?z(Pu,"Ignoring IndexedDB error during garbage collection: ",t):await mr(t)}await this.Ar(3e5)})}}class pE{constructor(e,t){this.Vr=e,this.params=t}calculateTargetCount(e,t){return this.Vr.dr(e).next(r=>Math.floor(t/100*r))}nthSequenceNumber(e,t){if(t===0)return R.resolve(Hi.ce);const r=new dE(t);return this.Vr.forEachTarget(e,s=>r.Er(s.sequenceNumber)).next(()=>this.Vr.mr(e,s=>r.Er(s))).next(()=>r.maxValue)}removeTargets(e,t,r){return this.Vr.removeTargets(e,t,r)}removeOrphanedDocuments(e,t){return this.Vr.removeOrphanedDocuments(e,t)}collect(e,t){return this.params.cacheSizeCollectionThreshold===-1?(z("LruGarbageCollector","Garbage collection skipped; disabled"),R.resolve(Cu)):this.getCacheSize(e).next(r=>r<this.params.cacheSizeCollectionThreshold?(z("LruGarbageCollector",`Garbage collection skipped; Cache size ${r} is lower than threshold ${this.params.cacheSizeCollectionThreshold}`),Cu):this.gr(e,t))}getCacheSize(e){return this.Vr.getCacheSize(e)}gr(e,t){let r,s,i,a,c,u,h;const f=Date.now();return this.calculateTargetCount(e,this.params.percentileToCollect).next(y=>(y>this.params.maximumSequenceNumbersToCollect?(z("LruGarbageCollector",`Capping sequence numbers to collect down to the maximum of ${this.params.maximumSequenceNumbersToCollect} from ${y}`),s=this.params.maximumSequenceNumbersToCollect):s=y,a=Date.now(),this.nthSequenceNumber(e,s))).next(y=>(r=y,c=Date.now(),this.removeTargets(e,r,t))).next(y=>(i=y,u=Date.now(),this.removeOrphanedDocuments(e,r))).next(y=>(h=Date.now(),Wn()<=ae.DEBUG&&z("LruGarbageCollector",`LRU Garbage Collection
	Counted targets in ${a-f}ms
	Determined least recently used ${s} in `+(c-a)+`ms
	Removed ${i} targets in `+(u-c)+`ms
	Removed ${y} documents in `+(h-u)+`ms
Total Duration: ${h-f}ms`),R.resolve({didRun:!0,sequenceNumbersCollected:s,targetsRemoved:i,documentsRemoved:y})))}}function mE(n,e){return new pE(n,e)}/**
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
 */class gE{constructor(){this.changes=new Fn(e=>e.toString(),(e,t)=>e.isEqual(t)),this.changesApplied=!1}addEntry(e){this.assertNotApplied(),this.changes.set(e.key,e)}removeEntry(e,t){this.assertNotApplied(),this.changes.set(e,We.newInvalidDocument(e).setReadTime(t))}getEntry(e,t){this.assertNotApplied();const r=this.changes.get(t);return r!==void 0?R.resolve(r):this.getFromCache(e,t)}getEntries(e,t){return this.getAllFromCache(e,t)}apply(e){return this.assertNotApplied(),this.changesApplied=!0,this.applyChanges(e)}assertNotApplied(){}}/**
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
 */class yE{constructor(e,t){this.overlayedDocument=e,this.mutatedFields=t}}/**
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
 */class _E{constructor(e,t,r,s){this.remoteDocumentCache=e,this.mutationQueue=t,this.documentOverlayCache=r,this.indexManager=s}getDocument(e,t){let r=null;return this.documentOverlayCache.getOverlay(e,t).next(s=>(r=s,this.remoteDocumentCache.getEntry(e,t))).next(s=>(r!==null&&Zr(r.mutation,s,ut.empty(),we.now()),s))}getDocuments(e,t){return this.remoteDocumentCache.getEntries(e,t).next(r=>this.getLocalViewOfDocuments(e,r,oe()).next(()=>r))}getLocalViewOfDocuments(e,t,r=oe()){const s=Cn();return this.populateOverlays(e,s,t).next(()=>this.computeViews(e,t,s,r).next(i=>{let a=qr();return i.forEach((c,u)=>{a=a.insert(c,u.overlayedDocument)}),a}))}getOverlayedDocuments(e,t){const r=Cn();return this.populateOverlays(e,r,t).next(()=>this.computeViews(e,t,r,oe()))}populateOverlays(e,t,r){const s=[];return r.forEach(i=>{t.has(i)||s.push(i)}),this.documentOverlayCache.getOverlays(e,s).next(i=>{i.forEach((a,c)=>{t.set(a,c)})})}computeViews(e,t,r,s){let i=Ft();const a=Xr(),c=function(){return Xr()}();return t.forEach((u,h)=>{const f=r.get(h.key);s.has(h.key)&&(f===void 0||f.mutation instanceof Un)?i=i.insert(h.key,h):f!==void 0?(a.set(h.key,f.mutation.getFieldMask()),Zr(f.mutation,h,f.mutation.getFieldMask(),we.now())):a.set(h.key,ut.empty())}),this.recalculateAndSaveOverlays(e,i).next(u=>(u.forEach((h,f)=>a.set(h,f)),t.forEach((h,f)=>c.set(h,new yE(f,a.get(h)??null))),c))}recalculateAndSaveOverlays(e,t){const r=Xr();let s=new ve((a,c)=>a-c),i=oe();return this.mutationQueue.getAllMutationBatchesAffectingDocumentKeys(e,t).next(a=>{for(const c of a)c.keys().forEach(u=>{const h=t.get(u);if(h===null)return;let f=r.get(u)||ut.empty();f=c.applyToLocalView(h,f),r.set(u,f);const y=(s.get(c.batchId)||oe()).add(u);s=s.insert(c.batchId,y)})}).next(()=>{const a=[],c=s.getReverseIterator();for(;c.hasNext();){const u=c.getNext(),h=u.key,f=u.value,y=of();f.forEach(I=>{if(!i.has(I)){const A=df(t.get(I),r.get(I));A!==null&&y.set(I,A),i=i.add(I)}}),a.push(this.documentOverlayCache.saveOverlays(e,h,y))}return R.waitFor(a)}).next(()=>r)}recalculateAndSaveOverlaysForDocumentKeys(e,t){return this.remoteDocumentCache.getEntries(e,t).next(r=>this.recalculateAndSaveOverlays(e,r))}getDocumentsMatchingQuery(e,t,r,s){return wv(t)?this.getDocumentsMatchingDocumentQuery(e,t.path):vv(t)?this.getDocumentsMatchingCollectionGroupQuery(e,t,r,s):this.getDocumentsMatchingCollectionQuery(e,t,r,s)}getNextDocuments(e,t,r,s){return this.remoteDocumentCache.getAllFromCollectionGroup(e,t,r,s).next(i=>{const a=s-i.size>0?this.documentOverlayCache.getOverlaysForCollectionGroup(e,t,r.largestBatchId,s-i.size):R.resolve(Cn());let c=cs,u=i;return a.next(h=>R.forEach(h,(f,y)=>(c<y.largestBatchId&&(c=y.largestBatchId),i.get(f)?R.resolve():this.remoteDocumentCache.getEntry(e,f).next(I=>{u=u.insert(f,I)}))).next(()=>this.populateOverlays(e,h,i)).next(()=>this.computeViews(e,u,h,oe())).next(f=>({batchId:c,changes:sf(f)})))})}getDocumentsMatchingDocumentQuery(e,t){return this.getDocument(e,new Y(t)).next(r=>{let s=qr();return r.isFoundDocument()&&(s=s.insert(r.key,r)),s})}getDocumentsMatchingCollectionGroupQuery(e,t,r,s){const i=t.collectionGroup;let a=qr();return this.indexManager.getCollectionParents(e,i).next(c=>R.forEach(c,u=>{const h=function(y,I){return new Ki(I,null,y.explicitOrderBy.slice(),y.filters.slice(),y.limit,y.limitType,y.startAt,y.endAt)}(t,u.child(i));return this.getDocumentsMatchingCollectionQuery(e,h,r,s).next(f=>{f.forEach((y,I)=>{a=a.insert(y,I)})})}).next(()=>a))}getDocumentsMatchingCollectionQuery(e,t,r,s){let i;return this.documentOverlayCache.getOverlaysForCollection(e,t.path,r.largestBatchId).next(a=>(i=a,this.remoteDocumentCache.getDocumentsMatchingQuery(e,t,r,i,s))).next(a=>{i.forEach((u,h)=>{const f=h.getKey();a.get(f)===null&&(a=a.insert(f,We.newInvalidDocument(f)))});let c=qr();return a.forEach((u,h)=>{const f=i.get(u);f!==void 0&&Zr(f.mutation,h,ut.empty(),we.now()),Yi(t,h)&&(c=c.insert(u,h))}),c})}}/**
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
 */class wE{constructor(e){this.serializer=e,this.Nr=new Map,this.Br=new Map}getBundleMetadata(e,t){return R.resolve(this.Nr.get(t))}saveBundleMetadata(e,t){return this.Nr.set(t.id,function(s){return{id:s.id,version:s.version,createTime:vt(s.createTime)}}(t)),R.resolve()}getNamedQuery(e,t){return R.resolve(this.Br.get(t))}saveNamedQuery(e,t){return this.Br.set(t.name,function(s){return{name:s.name,query:cE(s.bundledQuery),readTime:vt(s.readTime)}}(t)),R.resolve()}}/**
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
 */class vE{constructor(){this.overlays=new ve(Y.comparator),this.Lr=new Map}getOverlay(e,t){return R.resolve(this.overlays.get(t))}getOverlays(e,t){const r=Cn();return R.forEach(t,s=>this.getOverlay(e,s).next(i=>{i!==null&&r.set(s,i)})).next(()=>r)}saveOverlays(e,t,r){return r.forEach((s,i)=>{this.St(e,t,i)}),R.resolve()}removeOverlaysForBatchId(e,t,r){const s=this.Lr.get(r);return s!==void 0&&(s.forEach(i=>this.overlays=this.overlays.remove(i)),this.Lr.delete(r)),R.resolve()}getOverlaysForCollection(e,t,r){const s=Cn(),i=t.length+1,a=new Y(t.child("")),c=this.overlays.getIteratorFrom(a);for(;c.hasNext();){const u=c.getNext().value,h=u.getKey();if(!t.isPrefixOf(h.path))break;h.path.length===i&&u.largestBatchId>r&&s.set(u.getKey(),u)}return R.resolve(s)}getOverlaysForCollectionGroup(e,t,r,s){let i=new ve((h,f)=>h-f);const a=this.overlays.getIterator();for(;a.hasNext();){const h=a.getNext().value;if(h.getKey().getCollectionGroup()===t&&h.largestBatchId>r){let f=i.get(h.largestBatchId);f===null&&(f=Cn(),i=i.insert(h.largestBatchId,f)),f.set(h.getKey(),h)}}const c=Cn(),u=i.getIterator();for(;u.hasNext()&&(u.getNext().value.forEach((h,f)=>c.set(h,f)),!(c.size()>=s)););return R.resolve(c)}St(e,t,r){const s=this.overlays.get(r.key);if(s!==null){const a=this.Lr.get(s.largestBatchId).delete(r.key);this.Lr.set(s.largestBatchId,a)}this.overlays=this.overlays.insert(r.key,new Fv(t,r));let i=this.Lr.get(t);i===void 0&&(i=oe(),this.Lr.set(t,i)),this.Lr.set(t,i.add(r.key))}}/**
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
 */class EE{constructor(){this.sessionToken=Be.EMPTY_BYTE_STRING}getSessionToken(e){return R.resolve(this.sessionToken)}setSessionToken(e,t){return this.sessionToken=t,R.resolve()}}/**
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
 */class Ya{constructor(){this.kr=new Ne(Le.Kr),this.qr=new Ne(Le.Ur)}isEmpty(){return this.kr.isEmpty()}addReference(e,t){const r=new Le(e,t);this.kr=this.kr.add(r),this.qr=this.qr.add(r)}$r(e,t){e.forEach(r=>this.addReference(r,t))}removeReference(e,t){this.Wr(new Le(e,t))}Qr(e,t){e.forEach(r=>this.removeReference(r,t))}Gr(e){const t=new Y(new Ie([])),r=new Le(t,e),s=new Le(t,e+1),i=[];return this.qr.forEachInRange([r,s],a=>{this.Wr(a),i.push(a.key)}),i}zr(){this.kr.forEach(e=>this.Wr(e))}Wr(e){this.kr=this.kr.delete(e),this.qr=this.qr.delete(e)}jr(e){const t=new Y(new Ie([])),r=new Le(t,e),s=new Le(t,e+1);let i=oe();return this.qr.forEachInRange([r,s],a=>{i=i.add(a.key)}),i}containsKey(e){const t=new Le(e,0),r=this.kr.firstAfterOrEqual(t);return r!==null&&e.isEqual(r.key)}}class Le{constructor(e,t){this.key=e,this.Jr=t}static Kr(e,t){return Y.comparator(e.key,t.key)||ie(e.Jr,t.Jr)}static Ur(e,t){return ie(e.Jr,t.Jr)||Y.comparator(e.key,t.key)}}/**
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
 */class IE{constructor(e,t){this.indexManager=e,this.referenceDelegate=t,this.mutationQueue=[],this.Yn=1,this.Hr=new Ne(Le.Kr)}checkEmpty(e){return R.resolve(this.mutationQueue.length===0)}addMutationBatch(e,t,r,s){const i=this.Yn;this.Yn++,this.mutationQueue.length>0&&this.mutationQueue[this.mutationQueue.length-1];const a=new xv(i,t,r,s);this.mutationQueue.push(a);for(const c of s)this.Hr=this.Hr.add(new Le(c.key,i)),this.indexManager.addToCollectionParentIndex(e,c.key.path.popLast());return R.resolve(a)}lookupMutationBatch(e,t){return R.resolve(this.Zr(t))}getNextMutationBatchAfterBatchId(e,t){const r=t+1,s=this.Xr(r),i=s<0?0:s;return R.resolve(this.mutationQueue.length>i?this.mutationQueue[i]:null)}getHighestUnacknowledgedBatchId(){return R.resolve(this.mutationQueue.length===0?$a:this.Yn-1)}getAllMutationBatches(e){return R.resolve(this.mutationQueue.slice())}getAllMutationBatchesAffectingDocumentKey(e,t){const r=new Le(t,0),s=new Le(t,Number.POSITIVE_INFINITY),i=[];return this.Hr.forEachInRange([r,s],a=>{const c=this.Zr(a.Jr);i.push(c)}),R.resolve(i)}getAllMutationBatchesAffectingDocumentKeys(e,t){let r=new Ne(ie);return t.forEach(s=>{const i=new Le(s,0),a=new Le(s,Number.POSITIVE_INFINITY);this.Hr.forEachInRange([i,a],c=>{r=r.add(c.Jr)})}),R.resolve(this.Yr(r))}getAllMutationBatchesAffectingQuery(e,t){const r=t.path,s=r.length+1;let i=r;Y.isDocumentKey(i)||(i=i.child(""));const a=new Le(new Y(i),0);let c=new Ne(ie);return this.Hr.forEachWhile(u=>{const h=u.key.path;return!!r.isPrefixOf(h)&&(h.length===s&&(c=c.add(u.Jr)),!0)},a),R.resolve(this.Yr(c))}Yr(e){const t=[];return e.forEach(r=>{const s=this.Zr(r);s!==null&&t.push(s)}),t}removeMutationBatch(e,t){fe(this.ei(t.batchId,"removed")===0,55003),this.mutationQueue.shift();let r=this.Hr;return R.forEach(t.mutations,s=>{const i=new Le(s.key,t.batchId);return r=r.delete(i),this.referenceDelegate.markPotentiallyOrphaned(e,s.key)}).next(()=>{this.Hr=r})}nr(e){}containsKey(e,t){const r=new Le(t,0),s=this.Hr.firstAfterOrEqual(r);return R.resolve(t.isEqual(s&&s.key))}performConsistencyCheck(e){return this.mutationQueue.length,R.resolve()}ei(e,t){return this.Xr(e)}Xr(e){return this.mutationQueue.length===0?0:e-this.mutationQueue[0].batchId}Zr(e){const t=this.Xr(e);return t<0||t>=this.mutationQueue.length?null:this.mutationQueue[t]}}/**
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
 */class TE{constructor(e){this.ti=e,this.docs=function(){return new ve(Y.comparator)}(),this.size=0}setIndexManager(e){this.indexManager=e}addEntry(e,t){const r=t.key,s=this.docs.get(r),i=s?s.size:0,a=this.ti(t);return this.docs=this.docs.insert(r,{document:t.mutableCopy(),size:a}),this.size+=a-i,this.indexManager.addToCollectionParentIndex(e,r.path.popLast())}removeEntry(e){const t=this.docs.get(e);t&&(this.docs=this.docs.remove(e),this.size-=t.size)}getEntry(e,t){const r=this.docs.get(t);return R.resolve(r?r.document.mutableCopy():We.newInvalidDocument(t))}getEntries(e,t){let r=Ft();return t.forEach(s=>{const i=this.docs.get(s);r=r.insert(s,i?i.document.mutableCopy():We.newInvalidDocument(s))}),R.resolve(r)}getDocumentsMatchingQuery(e,t,r,s){let i=Ft();const a=t.path,c=new Y(a.child("__id-9223372036854775808__")),u=this.docs.getIteratorFrom(c);for(;u.hasNext();){const{key:h,value:{document:f}}=u.getNext();if(!a.isPrefixOf(h.path))break;h.path.length>a.length+1||Jw(Kw(f),r)<=0||(s.has(f.key)||Yi(t,f))&&(i=i.insert(f.key,f.mutableCopy()))}return R.resolve(i)}getAllFromCollectionGroup(e,t,r,s){X(9500)}ni(e,t){return R.forEach(this.docs,r=>t(r))}newChangeBuffer(e){return new SE(this)}getSize(e){return R.resolve(this.size)}}class SE extends gE{constructor(e){super(),this.Mr=e}applyChanges(e){const t=[];return this.changes.forEach((r,s)=>{s.isValidDocument()?t.push(this.Mr.addEntry(e,s)):this.Mr.removeEntry(r)}),R.waitFor(t)}getFromCache(e,t){return this.Mr.getEntry(e,t)}getAllFromCache(e,t){return this.Mr.getEntries(e,t)}}/**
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
 */class bE{constructor(e){this.persistence=e,this.ri=new Fn(t=>ja(t),qa),this.lastRemoteSnapshotVersion=te.min(),this.highestTargetId=0,this.ii=0,this.si=new Ya,this.targetCount=0,this.oi=pn._r()}forEachTarget(e,t){return this.ri.forEach((r,s)=>t(s)),R.resolve()}getLastRemoteSnapshotVersion(e){return R.resolve(this.lastRemoteSnapshotVersion)}getHighestSequenceNumber(e){return R.resolve(this.ii)}allocateTargetId(e){return this.highestTargetId=this.oi.next(),R.resolve(this.highestTargetId)}setTargetsMetadata(e,t,r){return r&&(this.lastRemoteSnapshotVersion=r),t>this.ii&&(this.ii=t),R.resolve()}lr(e){this.ri.set(e.target,e);const t=e.targetId;t>this.highestTargetId&&(this.oi=new pn(t),this.highestTargetId=t),e.sequenceNumber>this.ii&&(this.ii=e.sequenceNumber)}addTargetData(e,t){return this.lr(t),this.targetCount+=1,R.resolve()}updateTargetData(e,t){return this.lr(t),R.resolve()}removeTargetData(e,t){return this.ri.delete(t.target),this.si.Gr(t.targetId),this.targetCount-=1,R.resolve()}removeTargets(e,t,r){let s=0;const i=[];return this.ri.forEach((a,c)=>{c.sequenceNumber<=t&&r.get(c.targetId)===null&&(this.ri.delete(a),i.push(this.removeMatchingKeysForTargetId(e,c.targetId)),s++)}),R.waitFor(i).next(()=>s)}getTargetCount(e){return R.resolve(this.targetCount)}getTargetData(e,t){const r=this.ri.get(t)||null;return R.resolve(r)}addMatchingKeys(e,t,r){return this.si.$r(t,r),R.resolve()}removeMatchingKeys(e,t,r){this.si.Qr(t,r);const s=this.persistence.referenceDelegate,i=[];return s&&t.forEach(a=>{i.push(s.markPotentiallyOrphaned(e,a))}),R.waitFor(i)}removeMatchingKeysForTargetId(e,t){return this.si.Gr(t),R.resolve()}getMatchingKeysForTargetId(e,t){const r=this.si.jr(t);return R.resolve(r)}containsKey(e,t){return R.resolve(this.si.containsKey(t))}}/**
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
 */class kf{constructor(e,t){this._i={},this.overlays={},this.ai=new Hi(0),this.ui=!1,this.ui=!0,this.ci=new EE,this.referenceDelegate=e(this),this.li=new bE(this),this.indexManager=new lE,this.remoteDocumentCache=function(s){return new TE(s)}(r=>this.referenceDelegate.hi(r)),this.serializer=new aE(t),this.Pi=new wE(this.serializer)}start(){return Promise.resolve()}shutdown(){return this.ui=!1,Promise.resolve()}get started(){return this.ui}setDatabaseDeletedListener(){}setNetworkEnabled(){}getIndexManager(e){return this.indexManager}getDocumentOverlayCache(e){let t=this.overlays[e.toKey()];return t||(t=new vE,this.overlays[e.toKey()]=t),t}getMutationQueue(e,t){let r=this._i[e.toKey()];return r||(r=new IE(t,this.referenceDelegate),this._i[e.toKey()]=r),r}getGlobalsCache(){return this.ci}getTargetCache(){return this.li}getRemoteDocumentCache(){return this.remoteDocumentCache}getBundleCache(){return this.Pi}runTransaction(e,t,r){z("MemoryPersistence","Starting transaction:",e);const s=new AE(this.ai.next());return this.referenceDelegate.Ti(),r(s).next(i=>this.referenceDelegate.Ii(s).next(()=>i)).toPromise().then(i=>(s.raiseOnCommittedEvent(),i))}Ei(e,t){return R.or(Object.values(this._i).map(r=>()=>r.containsKey(e,t)))}}class AE extends Qw{constructor(e){super(),this.currentSequenceNumber=e}}class Qa{constructor(e){this.persistence=e,this.Ri=new Ya,this.Ai=null}static Vi(e){return new Qa(e)}get di(){if(this.Ai)return this.Ai;throw X(60996)}addReference(e,t,r){return this.Ri.addReference(r,t),this.di.delete(r.toString()),R.resolve()}removeReference(e,t,r){return this.Ri.removeReference(r,t),this.di.add(r.toString()),R.resolve()}markPotentiallyOrphaned(e,t){return this.di.add(t.toString()),R.resolve()}removeTarget(e,t){this.Ri.Gr(t.targetId).forEach(s=>this.di.add(s.toString()));const r=this.persistence.getTargetCache();return r.getMatchingKeysForTargetId(e,t.targetId).next(s=>{s.forEach(i=>this.di.add(i.toString()))}).next(()=>r.removeTargetData(e,t))}Ti(){this.Ai=new Set}Ii(e){const t=this.persistence.getRemoteDocumentCache().newChangeBuffer();return R.forEach(this.di,r=>{const s=Y.fromPath(r);return this.mi(e,s).next(i=>{i||t.removeEntry(s,te.min())})}).next(()=>(this.Ai=null,t.apply(e)))}updateLimboDocument(e,t){return this.mi(e,t).next(r=>{r?this.di.delete(t.toString()):this.di.add(t.toString())})}hi(e){return 0}mi(e,t){return R.or([()=>R.resolve(this.Ri.containsKey(t)),()=>this.persistence.getTargetCache().containsKey(e,t),()=>this.persistence.Ei(e,t)])}}class Ri{constructor(e,t){this.persistence=e,this.fi=new Fn(r=>ev(r.path),(r,s)=>r.isEqual(s)),this.garbageCollector=mE(this,t)}static Vi(e,t){return new Ri(e,t)}Ti(){}Ii(e){return R.resolve()}forEachTarget(e,t){return this.persistence.getTargetCache().forEachTarget(e,t)}dr(e){const t=this.pr(e);return this.persistence.getTargetCache().getTargetCount(e).next(r=>t.next(s=>r+s))}pr(e){let t=0;return this.mr(e,r=>{t++}).next(()=>t)}mr(e,t){return R.forEach(this.fi,(r,s)=>this.wr(e,r,s).next(i=>i?R.resolve():t(s)))}removeTargets(e,t,r){return this.persistence.getTargetCache().removeTargets(e,t,r)}removeOrphanedDocuments(e,t){let r=0;const s=this.persistence.getRemoteDocumentCache(),i=s.newChangeBuffer();return s.ni(e,a=>this.wr(e,a,t).next(c=>{c||(r++,i.removeEntry(a,te.min()))})).next(()=>i.apply(e)).next(()=>r)}markPotentiallyOrphaned(e,t){return this.fi.set(t,e.currentSequenceNumber),R.resolve()}removeTarget(e,t){const r=t.withSequenceNumber(e.currentSequenceNumber);return this.persistence.getTargetCache().updateTargetData(e,r)}addReference(e,t,r){return this.fi.set(r,e.currentSequenceNumber),R.resolve()}removeReference(e,t,r){return this.fi.set(r,e.currentSequenceNumber),R.resolve()}updateLimboDocument(e,t){return this.fi.set(t,e.currentSequenceNumber),R.resolve()}hi(e){let t=e.key.toString().length;return e.isFoundDocument()&&(t+=ri(e.data.value)),t}wr(e,t,r){return R.or([()=>this.persistence.Ei(e,t),()=>this.persistence.getTargetCache().containsKey(e,t),()=>{const s=this.fi.get(t);return R.resolve(s!==void 0&&s>r)}])}getCacheSize(e){return this.persistence.getRemoteDocumentCache().getSize(e)}}/**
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
 */class Xa{constructor(e,t,r,s){this.targetId=e,this.fromCache=t,this.Ts=r,this.Is=s}static Es(e,t){let r=oe(),s=oe();for(const i of t.docChanges)switch(i.type){case 0:r=r.add(i.doc.key);break;case 1:s=s.add(i.doc.key)}return new Xa(e,t.fromCache,r,s)}}/**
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
 */class kE{constructor(){this._documentReadCount=0}get documentReadCount(){return this._documentReadCount}incrementDocumentReadCount(e){this._documentReadCount+=e}}/**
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
 */class RE{constructor(){this.Rs=!1,this.As=!1,this.Vs=100,this.ds=function(){return Jm()?8:Xw(Ge())>0?6:4}()}initialize(e,t){this.fs=e,this.indexManager=t,this.Rs=!0}getDocumentsMatchingQuery(e,t,r,s){const i={result:null};return this.gs(e,t).next(a=>{i.result=a}).next(()=>{if(!i.result)return this.ps(e,t,s,r).next(a=>{i.result=a})}).next(()=>{if(i.result)return;const a=new kE;return this.ys(e,t,a).next(c=>{if(i.result=c,this.As)return this.ws(e,t,a,c.size)})}).next(()=>i.result)}ws(e,t,r,s){return r.documentReadCount<this.Vs?(Wn()<=ae.DEBUG&&z("QueryEngine","SDK will not create cache indexes for query:",Gn(t),"since it only creates cache indexes for collection contains","more than or equal to",this.Vs,"documents"),R.resolve()):(Wn()<=ae.DEBUG&&z("QueryEngine","Query:",Gn(t),"scans",r.documentReadCount,"local documents and returns",s,"documents as results."),r.documentReadCount>this.ds*s?(Wn()<=ae.DEBUG&&z("QueryEngine","The SDK decides to create cache indexes for query:",Gn(t),"as using cache indexes may help improve performance."),this.indexManager.createTargetIndexes(e,wt(t))):R.resolve())}gs(e,t){if(wu(t))return R.resolve(null);let r=wt(t);return this.indexManager.getIndexType(e,r).next(s=>s===0?null:(t.limit!==null&&s===1&&(t=oa(t,null,"F"),r=wt(t)),this.indexManager.getDocumentsMatchingTarget(e,r).next(i=>{const a=oe(...i);return this.fs.getDocuments(e,a).next(c=>this.indexManager.getMinOffset(e,r).next(u=>{const h=this.Ss(t,c);return this.bs(t,h,a,u.readTime)?this.gs(e,oa(t,null,"F")):this.Ds(e,h,t,u)}))})))}ps(e,t,r,s){return wu(t)||s.isEqual(te.min())?R.resolve(null):this.fs.getDocuments(e,r).next(i=>{const a=this.Ss(t,i);return this.bs(t,a,r,s)?R.resolve(null):(Wn()<=ae.DEBUG&&z("QueryEngine","Re-using previous result from %s to execute query: %s",s.toString(),Gn(t)),this.Ds(e,a,t,Gw(s,cs)).next(c=>c))})}Ss(e,t){let r=new Ne(nf(e));return t.forEach((s,i)=>{Yi(e,i)&&(r=r.add(i))}),r}bs(e,t,r,s){if(e.limit===null)return!1;if(r.size!==t.size)return!0;const i=e.limitType==="F"?t.last():t.first();return!!i&&(i.hasPendingWrites||i.version.compareTo(s)>0)}ys(e,t,r){return Wn()<=ae.DEBUG&&z("QueryEngine","Using full collection scan to execute query:",Gn(t)),this.fs.getDocumentsMatchingQuery(e,t,un.min(),r)}Ds(e,t,r,s){return this.fs.getDocumentsMatchingQuery(e,r,s).next(i=>(t.forEach(a=>{i=i.insert(a.key,a)}),i))}}/**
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
 */const Za="LocalStore",CE=3e8;class PE{constructor(e,t,r,s){this.persistence=e,this.Cs=t,this.serializer=s,this.vs=new ve(ie),this.Fs=new Fn(i=>ja(i),qa),this.Ms=new Map,this.xs=e.getRemoteDocumentCache(),this.li=e.getTargetCache(),this.Pi=e.getBundleCache(),this.Os(r)}Os(e){this.documentOverlayCache=this.persistence.getDocumentOverlayCache(e),this.indexManager=this.persistence.getIndexManager(e),this.mutationQueue=this.persistence.getMutationQueue(e,this.indexManager),this.localDocuments=new _E(this.xs,this.mutationQueue,this.documentOverlayCache,this.indexManager),this.xs.setIndexManager(this.indexManager),this.Cs.initialize(this.localDocuments,this.indexManager)}collectGarbage(e){return this.persistence.runTransaction("Collect garbage","readwrite-primary",t=>e.collect(t,this.vs))}}function DE(n,e,t,r){return new PE(n,e,t,r)}async function Rf(n,e){const t=ne(n);return await t.persistence.runTransaction("Handle user change","readonly",r=>{let s;return t.mutationQueue.getAllMutationBatches(r).next(i=>(s=i,t.Os(e),t.mutationQueue.getAllMutationBatches(r))).next(i=>{const a=[],c=[];let u=oe();for(const h of s){a.push(h.batchId);for(const f of h.mutations)u=u.add(f.key)}for(const h of i){c.push(h.batchId);for(const f of h.mutations)u=u.add(f.key)}return t.localDocuments.getDocuments(r,u).next(h=>({Ns:h,removedBatchIds:a,addedBatchIds:c}))})})}function NE(n,e){const t=ne(n);return t.persistence.runTransaction("Acknowledge batch","readwrite-primary",r=>{const s=e.batch.keys(),i=t.xs.newChangeBuffer({trackRemovals:!0});return function(c,u,h,f){const y=h.batch,I=y.keys();let A=R.resolve();return I.forEach(C=>{A=A.next(()=>f.getEntry(u,C)).next(P=>{const S=h.docVersions.get(C);fe(S!==null,48541),P.version.compareTo(S)<0&&(y.applyToRemoteDocument(P,h),P.isValidDocument()&&(P.setReadTime(h.commitVersion),f.addEntry(P)))})}),A.next(()=>c.mutationQueue.removeMutationBatch(u,y))}(t,r,e,i).next(()=>i.apply(r)).next(()=>t.mutationQueue.performConsistencyCheck(r)).next(()=>t.documentOverlayCache.removeOverlaysForBatchId(r,s,e.batch.batchId)).next(()=>t.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(r,function(c){let u=oe();for(let h=0;h<c.mutationResults.length;++h)c.mutationResults[h].transformResults.length>0&&(u=u.add(c.batch.mutations[h].key));return u}(e))).next(()=>t.localDocuments.getDocuments(r,s))})}function Cf(n){const e=ne(n);return e.persistence.runTransaction("Get last remote snapshot version","readonly",t=>e.li.getLastRemoteSnapshotVersion(t))}function OE(n,e){const t=ne(n),r=e.snapshotVersion;let s=t.vs;return t.persistence.runTransaction("Apply remote event","readwrite-primary",i=>{const a=t.xs.newChangeBuffer({trackRemovals:!0});s=t.vs;const c=[];e.targetChanges.forEach((f,y)=>{const I=s.get(y);if(!I)return;c.push(t.li.removeMatchingKeys(i,f.removedDocuments,y).next(()=>t.li.addMatchingKeys(i,f.addedDocuments,y)));let A=I.withSequenceNumber(i.currentSequenceNumber);e.targetMismatches.get(y)!==null?A=A.withResumeToken(Be.EMPTY_BYTE_STRING,te.min()).withLastLimboFreeSnapshotVersion(te.min()):f.resumeToken.approximateByteSize()>0&&(A=A.withResumeToken(f.resumeToken,r)),s=s.insert(y,A),function(P,S,M){return P.resumeToken.approximateByteSize()===0||S.snapshotVersion.toMicroseconds()-P.snapshotVersion.toMicroseconds()>=CE?!0:M.addedDocuments.size+M.modifiedDocuments.size+M.removedDocuments.size>0}(I,A,f)&&c.push(t.li.updateTargetData(i,A))});let u=Ft(),h=oe();if(e.documentUpdates.forEach(f=>{e.resolvedLimboDocuments.has(f)&&c.push(t.persistence.referenceDelegate.updateLimboDocument(i,f))}),c.push(ME(i,a,e.documentUpdates).next(f=>{u=f.Bs,h=f.Ls})),!r.isEqual(te.min())){const f=t.li.getLastRemoteSnapshotVersion(i).next(y=>t.li.setTargetsMetadata(i,i.currentSequenceNumber,r));c.push(f)}return R.waitFor(c).next(()=>a.apply(i)).next(()=>t.localDocuments.getLocalViewOfDocuments(i,u,h)).next(()=>u)}).then(i=>(t.vs=s,i))}function ME(n,e,t){let r=oe(),s=oe();return t.forEach(i=>r=r.add(i)),e.getEntries(n,r).next(i=>{let a=Ft();return t.forEach((c,u)=>{const h=i.get(c);u.isFoundDocument()!==h.isFoundDocument()&&(s=s.add(c)),u.isNoDocument()&&u.version.isEqual(te.min())?(e.removeEntry(c,u.readTime),a=a.insert(c,u)):!h.isValidDocument()||u.version.compareTo(h.version)>0||u.version.compareTo(h.version)===0&&h.hasPendingWrites?(e.addEntry(u),a=a.insert(c,u)):z(Za,"Ignoring outdated watch update for ",c,". Current version:",h.version," Watch version:",u.version)}),{Bs:a,Ls:s}})}function VE(n,e){const t=ne(n);return t.persistence.runTransaction("Get next mutation batch","readonly",r=>(e===void 0&&(e=$a),t.mutationQueue.getNextMutationBatchAfterBatchId(r,e)))}function LE(n,e){const t=ne(n);return t.persistence.runTransaction("Allocate target","readwrite",r=>{let s;return t.li.getTargetData(r,e).next(i=>i?(s=i,R.resolve(s)):t.li.allocateTargetId(r).next(a=>(s=new Dt(e,a,"TargetPurposeListen",r.currentSequenceNumber),t.li.addTargetData(r,s).next(()=>s))))}).then(r=>{const s=t.vs.get(r.targetId);return(s===null||r.snapshotVersion.compareTo(s.snapshotVersion)>0)&&(t.vs=t.vs.insert(r.targetId,r),t.Fs.set(e,r.targetId)),r})}async function ha(n,e,t){const r=ne(n),s=r.vs.get(e),i=t?"readwrite":"readwrite-primary";try{t||await r.persistence.runTransaction("Release target",i,a=>r.persistence.referenceDelegate.removeTarget(a,s))}catch(a){if(!gr(a))throw a;z(Za,`Failed to update sequence numbers for target ${e}: ${a}`)}r.vs=r.vs.remove(e),r.Fs.delete(s.target)}function Nu(n,e,t){const r=ne(n);let s=te.min(),i=oe();return r.persistence.runTransaction("Execute query","readwrite",a=>function(u,h,f){const y=ne(u),I=y.Fs.get(f);return I!==void 0?R.resolve(y.vs.get(I)):y.li.getTargetData(h,f)}(r,a,wt(e)).next(c=>{if(c)return s=c.lastLimboFreeSnapshotVersion,r.li.getMatchingKeysForTargetId(a,c.targetId).next(u=>{i=u})}).next(()=>r.Cs.getDocumentsMatchingQuery(a,e,t?s:te.min(),t?i:oe())).next(c=>(xE(r,Iv(e),c),{documents:c,ks:i})))}function xE(n,e,t){let r=n.Ms.get(e)||te.min();t.forEach((s,i)=>{i.readTime.compareTo(r)>0&&(r=i.readTime)}),n.Ms.set(e,r)}class Ou{constructor(){this.activeTargetIds=Rv()}Qs(e){this.activeTargetIds=this.activeTargetIds.add(e)}Gs(e){this.activeTargetIds=this.activeTargetIds.delete(e)}Ws(){const e={activeTargetIds:this.activeTargetIds.toArray(),updateTimeMs:Date.now()};return JSON.stringify(e)}}class FE{constructor(){this.vo=new Ou,this.Fo={},this.onlineStateHandler=null,this.sequenceNumberHandler=null}addPendingMutation(e){}updateMutationState(e,t,r){}addLocalQueryTarget(e,t=!0){return t&&this.vo.Qs(e),this.Fo[e]||"not-current"}updateQueryState(e,t,r){this.Fo[e]=t}removeLocalQueryTarget(e){this.vo.Gs(e)}isLocalQueryTarget(e){return this.vo.activeTargetIds.has(e)}clearQueryState(e){delete this.Fo[e]}getAllActiveQueryTargets(){return this.vo.activeTargetIds}isActiveQueryTarget(e){return this.vo.activeTargetIds.has(e)}start(){return this.vo=new Ou,Promise.resolve()}handleUserChange(e,t,r){}setOnlineState(e){}shutdown(){}writeSequenceNumber(e){}notifyBundleLoaded(e){}}/**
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
 */class UE{Mo(e){}shutdown(){}}/**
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
 */const Mu="ConnectivityMonitor";class Vu{constructor(){this.xo=()=>this.Oo(),this.No=()=>this.Bo(),this.Lo=[],this.ko()}Mo(e){this.Lo.push(e)}shutdown(){window.removeEventListener("online",this.xo),window.removeEventListener("offline",this.No)}ko(){window.addEventListener("online",this.xo),window.addEventListener("offline",this.No)}Oo(){z(Mu,"Network connectivity changed: AVAILABLE");for(const e of this.Lo)e(0)}Bo(){z(Mu,"Network connectivity changed: UNAVAILABLE");for(const e of this.Lo)e(1)}static v(){return typeof window<"u"&&window.addEventListener!==void 0&&window.removeEventListener!==void 0}}/**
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
 */let Ws=null;function da(){return Ws===null?Ws=function(){return 268435456+Math.round(2147483648*Math.random())}():Ws++,"0x"+Ws.toString(16)}/**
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
 */const No="RestConnection",$E={BatchGetDocuments:"batchGet",Commit:"commit",RunQuery:"runQuery",RunAggregationQuery:"runAggregationQuery",ExecutePipeline:"executePipeline"};class BE{get Ko(){return!1}constructor(e){this.databaseInfo=e,this.databaseId=e.databaseId;const t=e.ssl?"https":"http",r=encodeURIComponent(this.databaseId.projectId),s=encodeURIComponent(this.databaseId.database);this.qo=t+"://"+e.host,this.Uo=`projects/${r}/databases/${s}`,this.$o=this.databaseId.database===Ei?`project_id=${r}`:`project_id=${r}&database_id=${s}`}Wo(e,t,r,s,i){const a=da(),c=this.Qo(e,t.toUriEncodedString());z(No,`Sending RPC '${e}' ${a}:`,c,r);const u={"google-cloud-resource-prefix":this.Uo,"x-goog-request-params":this.$o};this.Go(u,s,i);const{host:h}=new URL(c),f=_s(h);return this.zo(e,c,u,r,f).then(y=>(z(No,`Received RPC '${e}' ${a}: `,y),y),y=>{throw On(No,`RPC '${e}' ${a} failed with error: `,y,"url: ",c,"request:",r),y})}jo(e,t,r,s,i,a){return this.Wo(e,t,r,s,i)}Go(e,t,r){e["X-Goog-Api-Client"]=function(){return"gl-js/ fire/"+pr}(),e["Content-Type"]="text/plain",this.databaseInfo.appId&&(e["X-Firebase-GMPID"]=this.databaseInfo.appId),t&&t.headers.forEach((s,i)=>e[i]=s),r&&r.headers.forEach((s,i)=>e[i]=s)}Qo(e,t){const r=$E[e];let s=`${this.qo}/v1/${t}:${r}`;return this.databaseInfo.apiKey&&(s=`${s}?key=${encodeURIComponent(this.databaseInfo.apiKey)}`),s}terminate(){}}/**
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
 */class zE{constructor(e){this.Jo=e.Jo,this.Ho=e.Ho}Zo(e){this.Xo=e}Yo(e){this.e_=e}t_(e){this.n_=e}onMessage(e){this.r_=e}close(){this.Ho()}send(e){this.Jo(e)}i_(){this.Xo()}s_(){this.e_()}o_(e){this.n_(e)}__(e){this.r_(e)}}/**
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
 */const je="WebChannelConnection",xr=(n,e,t)=>{n.listen(e,r=>{try{t(r)}catch(s){setTimeout(()=>{throw s},0)}})};class nr extends BE{constructor(e){super(e),this.a_=[],this.forceLongPolling=e.forceLongPolling,this.autoDetectLongPolling=e.autoDetectLongPolling,this.useFetchStreams=e.useFetchStreams,this.longPollingOptions=e.longPollingOptions}static u_(){if(!nr.c_){const e=Md();xr(e,Od.STAT_EVENT,t=>{t.stat===ea.PROXY?z(je,"STAT_EVENT: detected buffering proxy"):t.stat===ea.NOPROXY&&z(je,"STAT_EVENT: detected no buffering proxy")}),nr.c_=!0}}zo(e,t,r,s,i){const a=da();return new Promise((c,u)=>{const h=new Dd;h.setWithCredentials(!0),h.listenOnce(Nd.COMPLETE,()=>{try{switch(h.getLastErrorCode()){case ni.NO_ERROR:const y=h.getResponseJson();z(je,`XHR for RPC '${e}' ${a} received:`,JSON.stringify(y)),c(y);break;case ni.TIMEOUT:z(je,`RPC '${e}' ${a} timed out`),u(new K(N.DEADLINE_EXCEEDED,"Request time out"));break;case ni.HTTP_ERROR:const I=h.getStatus();if(z(je,`RPC '${e}' ${a} failed with status:`,I,"response text:",h.getResponseText()),I>0){let A=h.getResponseJson();Array.isArray(A)&&(A=A[0]);const C=A?.error;if(C&&C.status&&C.message){const P=function(M){const U=M.toLowerCase().replace(/_/g,"-");return Object.values(N).indexOf(U)>=0?U:N.UNKNOWN}(C.status);u(new K(P,C.message))}else u(new K(N.UNKNOWN,"Server responded with status "+h.getStatus()))}else u(new K(N.UNAVAILABLE,"Connection failed."));break;default:X(9055,{l_:e,streamId:a,h_:h.getLastErrorCode(),P_:h.getLastError()})}}finally{z(je,`RPC '${e}' ${a} completed.`)}});const f=JSON.stringify(s);z(je,`RPC '${e}' ${a} sending request:`,s),h.send(t,"POST",f,r,15)})}T_(e,t,r){const s=da(),i=[this.qo,"/","google.firestore.v1.Firestore","/",e,"/channel"],a=this.createWebChannelTransport(),c={httpSessionIdParam:"gsessionid",initMessageHeaders:{},messageUrlParams:{database:`projects/${this.databaseId.projectId}/databases/${this.databaseId.database}`},sendRawJson:!0,supportsCrossDomainXhr:!0,internalChannelParams:{forwardChannelRequestTimeoutMs:6e5},forceLongPolling:this.forceLongPolling,detectBufferingProxy:this.autoDetectLongPolling},u=this.longPollingOptions.timeoutSeconds;u!==void 0&&(c.longPollingTimeout=Math.round(1e3*u)),this.useFetchStreams&&(c.useFetchStreams=!0),this.Go(c.initMessageHeaders,t,r),c.encodeInitMessageHeaders=!0;const h=i.join("");z(je,`Creating RPC '${e}' stream ${s}: ${h}`,c);const f=a.createWebChannel(h,c);this.I_(f);let y=!1,I=!1;const A=new zE({Jo:C=>{I?z(je,`Not sending because RPC '${e}' stream ${s} is closed:`,C):(y||(z(je,`Opening RPC '${e}' stream ${s} transport.`),f.open(),y=!0),z(je,`RPC '${e}' stream ${s} sending:`,C),f.send(C))},Ho:()=>f.close()});return xr(f,jr.EventType.OPEN,()=>{I||(z(je,`RPC '${e}' stream ${s} transport opened.`),A.i_())}),xr(f,jr.EventType.CLOSE,()=>{I||(I=!0,z(je,`RPC '${e}' stream ${s} transport closed`),A.o_(),this.E_(f))}),xr(f,jr.EventType.ERROR,C=>{I||(I=!0,On(je,`RPC '${e}' stream ${s} transport errored. Name:`,C.name,"Message:",C.message),A.o_(new K(N.UNAVAILABLE,"The operation could not be completed")))}),xr(f,jr.EventType.MESSAGE,C=>{if(!I){const P=C.data[0];fe(!!P,16349);const S=P,M=S?.error||S[0]?.error;if(M){z(je,`RPC '${e}' stream ${s} received error:`,M);const U=M.status;let V=function(L){const _=Ae[L];if(_!==void 0)return mf(_)}(U),D=M.message;U==="NOT_FOUND"&&D.includes("database")&&D.includes("does not exist")&&D.includes(this.databaseId.database)&&On(`Database '${this.databaseId.database}' not found. Please check your project configuration.`),V===void 0&&(V=N.INTERNAL,D="Unknown error status: "+U+" with message "+M.message),I=!0,A.o_(new K(V,D)),f.close()}else z(je,`RPC '${e}' stream ${s} received:`,P),A.__(P)}}),nr.u_(),setTimeout(()=>{A.s_()},0),A}terminate(){this.a_.forEach(e=>e.close()),this.a_=[]}I_(e){this.a_.push(e)}E_(e){this.a_=this.a_.filter(t=>t===e)}Go(e,t,r){super.Go(e,t,r),this.databaseInfo.apiKey&&(e["x-goog-api-key"]=this.databaseInfo.apiKey)}createWebChannelTransport(){return Vd()}}/**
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
 */function jE(n){return new nr(n)}function Oo(){return typeof document<"u"?document:null}/**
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
 */function Zi(n){return new Gv(n,!0)}/**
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
 */nr.c_=!1;class Pf{constructor(e,t,r=1e3,s=1.5,i=6e4){this.Ci=e,this.timerId=t,this.R_=r,this.A_=s,this.V_=i,this.d_=0,this.m_=null,this.f_=Date.now(),this.reset()}reset(){this.d_=0}g_(){this.d_=this.V_}p_(e){this.cancel();const t=Math.floor(this.d_+this.y_()),r=Math.max(0,Date.now()-this.f_),s=Math.max(0,t-r);s>0&&z("ExponentialBackoff",`Backing off for ${s} ms (base delay: ${this.d_} ms, delay with jitter: ${t} ms, last attempt: ${r} ms ago)`),this.m_=this.Ci.enqueueAfterDelay(this.timerId,s,()=>(this.f_=Date.now(),e())),this.d_*=this.A_,this.d_<this.R_&&(this.d_=this.R_),this.d_>this.V_&&(this.d_=this.V_)}w_(){this.m_!==null&&(this.m_.skipDelay(),this.m_=null)}cancel(){this.m_!==null&&(this.m_.cancel(),this.m_=null)}y_(){return(Math.random()-.5)*this.d_}}/**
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
 */const Lu="PersistentStream";class Df{constructor(e,t,r,s,i,a,c,u){this.Ci=e,this.S_=r,this.b_=s,this.connection=i,this.authCredentialsProvider=a,this.appCheckCredentialsProvider=c,this.listener=u,this.state=0,this.D_=0,this.C_=null,this.v_=null,this.stream=null,this.F_=0,this.M_=new Pf(e,t)}x_(){return this.state===1||this.state===5||this.O_()}O_(){return this.state===2||this.state===3}start(){this.F_=0,this.state!==4?this.auth():this.N_()}async stop(){this.x_()&&await this.close(0)}B_(){this.state=0,this.M_.reset()}L_(){this.O_()&&this.C_===null&&(this.C_=this.Ci.enqueueAfterDelay(this.S_,6e4,()=>this.k_()))}K_(e){this.q_(),this.stream.send(e)}async k_(){if(this.O_())return this.close(0)}q_(){this.C_&&(this.C_.cancel(),this.C_=null)}U_(){this.v_&&(this.v_.cancel(),this.v_=null)}async close(e,t){this.q_(),this.U_(),this.M_.cancel(),this.D_++,e!==4?this.M_.reset():t&&t.code===N.RESOURCE_EXHAUSTED?(xt(t.toString()),xt("Using maximum backoff delay to prevent overloading the backend."),this.M_.g_()):t&&t.code===N.UNAUTHENTICATED&&this.state!==3&&(this.authCredentialsProvider.invalidateToken(),this.appCheckCredentialsProvider.invalidateToken()),this.stream!==null&&(this.W_(),this.stream.close(),this.stream=null),this.state=e,await this.listener.t_(t)}W_(){}auth(){this.state=1;const e=this.Q_(this.D_),t=this.D_;Promise.all([this.authCredentialsProvider.getToken(),this.appCheckCredentialsProvider.getToken()]).then(([r,s])=>{this.D_===t&&this.G_(r,s)},r=>{e(()=>{const s=new K(N.UNKNOWN,"Fetching auth token failed: "+r.message);return this.z_(s)})})}G_(e,t){const r=this.Q_(this.D_);this.stream=this.j_(e,t),this.stream.Zo(()=>{r(()=>this.listener.Zo())}),this.stream.Yo(()=>{r(()=>(this.state=2,this.v_=this.Ci.enqueueAfterDelay(this.b_,1e4,()=>(this.O_()&&(this.state=3),Promise.resolve())),this.listener.Yo()))}),this.stream.t_(s=>{r(()=>this.z_(s))}),this.stream.onMessage(s=>{r(()=>++this.F_==1?this.J_(s):this.onNext(s))})}N_(){this.state=5,this.M_.p_(async()=>{this.state=0,this.start()})}z_(e){return z(Lu,`close with error: ${e}`),this.stream=null,this.close(4,e)}Q_(e){return t=>{this.Ci.enqueueAndForget(()=>this.D_===e?t():(z(Lu,"stream callback skipped by getCloseGuardedDispatcher."),Promise.resolve()))}}}class qE extends Df{constructor(e,t,r,s,i,a){super(e,"listen_stream_connection_backoff","listen_stream_idle","health_check_timeout",t,r,s,a),this.serializer=i}j_(e,t){return this.connection.T_("Listen",e,t)}J_(e){return this.onNext(e)}onNext(e){this.M_.reset();const t=Yv(this.serializer,e),r=function(i){if(!("targetChange"in i))return te.min();const a=i.targetChange;return a.targetIds&&a.targetIds.length?te.min():a.readTime?vt(a.readTime):te.min()}(e);return this.listener.H_(t,r)}Z_(e){const t={};t.database=ua(this.serializer),t.addTarget=function(i,a){let c;const u=a.target;if(c=ia(u)?{documents:Zv(i,u)}:{query:eE(i,u).ft},c.targetId=a.targetId,a.resumeToken.approximateByteSize()>0){c.resumeToken=_f(i,a.resumeToken);const h=aa(i,a.expectedCount);h!==null&&(c.expectedCount=h)}else if(a.snapshotVersion.compareTo(te.min())>0){c.readTime=ki(i,a.snapshotVersion.toTimestamp());const h=aa(i,a.expectedCount);h!==null&&(c.expectedCount=h)}return c}(this.serializer,e);const r=nE(this.serializer,e);r&&(t.labels=r),this.K_(t)}X_(e){const t={};t.database=ua(this.serializer),t.removeTarget=e,this.K_(t)}}class HE extends Df{constructor(e,t,r,s,i,a){super(e,"write_stream_connection_backoff","write_stream_idle","health_check_timeout",t,r,s,a),this.serializer=i}get Y_(){return this.F_>0}start(){this.lastStreamToken=void 0,super.start()}W_(){this.Y_&&this.ea([])}j_(e,t){return this.connection.T_("Write",e,t)}J_(e){return fe(!!e.streamToken,31322),this.lastStreamToken=e.streamToken,fe(!e.writeResults||e.writeResults.length===0,55816),this.listener.ta()}onNext(e){fe(!!e.streamToken,12678),this.lastStreamToken=e.streamToken,this.M_.reset();const t=Xv(e.writeResults,e.commitTime),r=vt(e.commitTime);return this.listener.na(r,t)}ra(){const e={};e.database=ua(this.serializer),this.K_(e)}ea(e){const t={streamToken:this.lastStreamToken,writes:e.map(r=>Qv(this.serializer,r))};this.K_(t)}}/**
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
 */class WE{}class GE extends WE{constructor(e,t,r,s){super(),this.authCredentials=e,this.appCheckCredentials=t,this.connection=r,this.serializer=s,this.ia=!1}sa(){if(this.ia)throw new K(N.FAILED_PRECONDITION,"The client has already been terminated.")}Wo(e,t,r,s){return this.sa(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then(([i,a])=>this.connection.Wo(e,ca(t,r),s,i,a)).catch(i=>{throw i.name==="FirebaseError"?(i.code===N.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),i):new K(N.UNKNOWN,i.toString())})}jo(e,t,r,s,i){return this.sa(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then(([a,c])=>this.connection.jo(e,ca(t,r),s,a,c,i)).catch(a=>{throw a.name==="FirebaseError"?(a.code===N.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),a):new K(N.UNKNOWN,a.toString())})}terminate(){this.ia=!0,this.connection.terminate()}}function KE(n,e,t,r){return new GE(n,e,t,r)}class JE{constructor(e,t){this.asyncQueue=e,this.onlineStateHandler=t,this.state="Unknown",this.oa=0,this._a=null,this.aa=!0}ua(){this.oa===0&&(this.ca("Unknown"),this._a=this.asyncQueue.enqueueAfterDelay("online_state_timeout",1e4,()=>(this._a=null,this.la("Backend didn't respond within 10 seconds."),this.ca("Offline"),Promise.resolve())))}ha(e){this.state==="Online"?this.ca("Unknown"):(this.oa++,this.oa>=1&&(this.Pa(),this.la(`Connection failed 1 times. Most recent error: ${e.toString()}`),this.ca("Offline")))}set(e){this.Pa(),this.oa=0,e==="Online"&&(this.aa=!1),this.ca(e)}ca(e){e!==this.state&&(this.state=e,this.onlineStateHandler(e))}la(e){const t=`Could not reach Cloud Firestore backend. ${e}
This typically indicates that your device does not have a healthy Internet connection at the moment. The client will operate in offline mode until it is able to successfully connect to the backend.`;this.aa?(xt(t),this.aa=!1):z("OnlineStateTracker",t)}Pa(){this._a!==null&&(this._a.cancel(),this._a=null)}}/**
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
 */const St="RemoteStore";class YE{constructor(e,t,r,s,i){this.localStore=e,this.datastore=t,this.asyncQueue=r,this.remoteSyncer={},this.Ta=[],this.Ia=new Map,this.Ea=new Map,this.Ra=new Map,this.Aa=new pn(1e3),this.Va=new pn(1001),this.da=new Set,this.ma=[],this.fa=i,this.fa.Mo(a=>{r.enqueueAndForget(async()=>{$n(this)&&(z(St,"Restarting streams for network reachability change."),await async function(u){const h=ne(u);h.da.add(4),await Rs(h),h.ga.set("Unknown"),h.da.delete(4),await eo(h)}(this))})}),this.ga=new JE(r,s)}}async function eo(n){if($n(n))for(const e of n.ma)await e(!0)}async function Rs(n){for(const e of n.ma)await e(!1)}function fa(n,e){return n.Ea.get(e)||void 0}function Nf(n,e){const t=ne(n),r=fa(t,e.targetId);if(r!==void 0&&t.Ia.has(r))return;const s=function(c,u){const h=fa(c,u);h!==void 0&&c.Ra.delete(h);const f=function(I,A){return A%2!=0?I.Va.next():I.Aa.next()}(c,u);return c.Ea.set(u,f),c.Ra.set(f,u),f}(t,e.targetId);z(St,"remoteStoreListen mapping SDK target ID to remote",e.targetId,s);const i=new Dt(e.target,s,e.purpose,e.sequenceNumber,e.snapshotVersion,e.lastLimboFreeSnapshotVersion,e.resumeToken);t.Ia.set(s,i),rc(t)?nc(t):yr(t).O_()&&tc(t,i)}function ec(n,e){const t=ne(n),r=yr(t),s=fa(t,e);z(St,"remoteStoreUnlisten removing mapping of SDK target ID to remote",e,s),t.Ia.delete(s),t.Ea.delete(e),t.Ra.delete(s),r.O_()&&Of(t,s),t.Ia.size===0&&(r.O_()?r.L_():$n(t)&&t.ga.set("Unknown"))}function tc(n,e){if(n.pa.$e(e.targetId),e.resumeToken.approximateByteSize()>0||e.snapshotVersion.compareTo(te.min())>0){const t=n.Ra.get(e.targetId);if(t===void 0)return void z(St,"SDK target ID not found for remote ID: "+e.targetId);const r=n.remoteSyncer.getRemoteKeysForTarget(t).size;e=e.withExpectedCount(r)}yr(n).Z_(e)}function Of(n,e){n.pa.$e(e),yr(n).X_(e)}function nc(n){n.pa=new jv({getRemoteKeysForTarget:e=>{const t=n.Ra.get(e);return t!==void 0?n.remoteSyncer.getRemoteKeysForTarget(t):oe()},At:e=>n.Ia.get(e)||null,ht:()=>n.datastore.serializer.databaseId}),yr(n).start(),n.ga.ua()}function rc(n){return $n(n)&&!yr(n).x_()&&n.Ia.size>0}function $n(n){return ne(n).da.size===0}function Mf(n){n.pa=void 0}async function QE(n){n.ga.set("Online")}async function XE(n){n.Ia.forEach((e,t)=>{tc(n,e)})}async function ZE(n,e){Mf(n),rc(n)?(n.ga.ha(e),nc(n)):n.ga.set("Unknown")}async function eI(n,e,t){if(n.ga.set("Online"),e instanceof yf&&e.state===2&&e.cause)try{await async function(s,i){const a=i.cause;for(const c of i.targetIds){if(s.Ia.has(c)){const u=s.Ra.get(c);u!==void 0&&(await s.remoteSyncer.rejectListen(u,a),s.Ea.delete(u),s.Ra.delete(c)),s.Ia.delete(c)}s.pa.removeTarget(c)}}(n,e)}catch(r){z(St,"Failed to remove targets %s: %s ",e.targetIds.join(","),r),await Ci(n,r)}else if(e instanceof oi?n.pa.Xe(e):e instanceof gf?n.pa.st(e):n.pa.tt(e),!t.isEqual(te.min()))try{const r=await Cf(n.localStore);t.compareTo(r)>=0&&await function(i,a){const c=i.pa.Tt(a);c.targetChanges.forEach((h,f)=>{if(h.resumeToken.approximateByteSize()>0){const y=i.Ia.get(f);y&&i.Ia.set(f,y.withResumeToken(h.resumeToken,a))}}),c.targetMismatches.forEach((h,f)=>{const y=i.Ia.get(h);if(!y)return;i.Ia.set(h,y.withResumeToken(Be.EMPTY_BYTE_STRING,y.snapshotVersion)),Of(i,h);const I=new Dt(y.target,h,f,y.sequenceNumber);tc(i,I)});const u=function(f,y){const I=new Map;y.targetChanges.forEach((C,P)=>{const S=f.Ra.get(P);S!==void 0&&I.set(S,C)});let A=new ve(ie);return y.targetMismatches.forEach((C,P)=>{const S=f.Ra.get(C);S!==void 0&&(A=A.insert(S,P))}),new As(y.snapshotVersion,I,A,y.documentUpdates,y.resolvedLimboDocuments)}(i,c);return i.remoteSyncer.applyRemoteEvent(u)}(n,t)}catch(r){z(St,"Failed to raise snapshot:",r),await Ci(n,r)}}async function Ci(n,e,t){if(!gr(e))throw e;n.da.add(1),await Rs(n),n.ga.set("Offline"),t||(t=()=>Cf(n.localStore)),n.asyncQueue.enqueueRetryable(async()=>{z(St,"Retrying IndexedDB access"),await t(),n.da.delete(1),await eo(n)})}function Vf(n,e){return e().catch(t=>Ci(n,t,e))}async function to(n){const e=ne(n),t=mn(e);let r=e.Ta.length>0?e.Ta[e.Ta.length-1].batchId:$a;for(;tI(e);)try{const s=await VE(e.localStore,r);if(s===null){e.Ta.length===0&&t.L_();break}r=s.batchId,nI(e,s)}catch(s){await Ci(e,s)}Lf(e)&&xf(e)}function tI(n){return $n(n)&&n.Ta.length<10}function nI(n,e){n.Ta.push(e);const t=mn(n);t.O_()&&t.Y_&&t.ea(e.mutations)}function Lf(n){return $n(n)&&!mn(n).x_()&&n.Ta.length>0}function xf(n){mn(n).start()}async function rI(n){mn(n).ra()}async function sI(n){const e=mn(n);for(const t of n.Ta)e.ea(t.mutations)}async function iI(n,e,t){const r=n.Ta.shift(),s=Ga.from(r,e,t);await Vf(n,()=>n.remoteSyncer.applySuccessfulWrite(s)),await to(n)}async function oI(n,e){e&&mn(n).Y_&&await async function(r,s){if(function(a){return $v(a)&&a!==N.ABORTED}(s.code)){const i=r.Ta.shift();mn(r).B_(),await Vf(r,()=>r.remoteSyncer.rejectFailedWrite(i.batchId,s)),await to(r)}}(n,e),Lf(n)&&xf(n)}async function xu(n,e){const t=ne(n);t.asyncQueue.verifyOperationInProgress(),z(St,"RemoteStore received new credentials");const r=$n(t);t.da.add(3),await Rs(t),r&&t.ga.set("Unknown"),await t.remoteSyncer.handleCredentialChange(e),t.da.delete(3),await eo(t)}async function aI(n,e){const t=ne(n);e?(t.da.delete(2),await eo(t)):e||(t.da.add(2),await Rs(t),t.ga.set("Unknown"))}function yr(n){return n.ya||(n.ya=function(t,r,s){const i=ne(t);return i.sa(),new qE(r,i.connection,i.authCredentials,i.appCheckCredentials,i.serializer,s)}(n.datastore,n.asyncQueue,{Zo:QE.bind(null,n),Yo:XE.bind(null,n),t_:ZE.bind(null,n),H_:eI.bind(null,n)}),n.ma.push(async e=>{e?(n.ya.B_(),rc(n)?nc(n):n.ga.set("Unknown")):(await n.ya.stop(),Mf(n))})),n.ya}function mn(n){return n.wa||(n.wa=function(t,r,s){const i=ne(t);return i.sa(),new HE(r,i.connection,i.authCredentials,i.appCheckCredentials,i.serializer,s)}(n.datastore,n.asyncQueue,{Zo:()=>Promise.resolve(),Yo:rI.bind(null,n),t_:oI.bind(null,n),ta:sI.bind(null,n),na:iI.bind(null,n)}),n.ma.push(async e=>{e?(n.wa.B_(),await to(n)):(await n.wa.stop(),n.Ta.length>0&&(z(St,`Stopping write stream with ${n.Ta.length} pending writes`),n.Ta=[]))})),n.wa}/**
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
 */class sc{constructor(e,t,r,s,i){this.asyncQueue=e,this.timerId=t,this.targetTimeMs=r,this.op=s,this.removalCallback=i,this.deferred=new an,this.then=this.deferred.promise.then.bind(this.deferred.promise),this.deferred.promise.catch(a=>{})}get promise(){return this.deferred.promise}static createAndSchedule(e,t,r,s,i){const a=Date.now()+r,c=new sc(e,t,a,s,i);return c.start(r),c}start(e){this.timerHandle=setTimeout(()=>this.handleDelayElapsed(),e)}skipDelay(){return this.handleDelayElapsed()}cancel(e){this.timerHandle!==null&&(this.clearTimeout(),this.deferred.reject(new K(N.CANCELLED,"Operation cancelled"+(e?": "+e:""))))}handleDelayElapsed(){this.asyncQueue.enqueueAndForget(()=>this.timerHandle!==null?(this.clearTimeout(),this.op().then(e=>this.deferred.resolve(e))):Promise.resolve())}clearTimeout(){this.timerHandle!==null&&(this.removalCallback(this),clearTimeout(this.timerHandle),this.timerHandle=null)}}function ic(n,e){if(xt("AsyncQueue",`${e}: ${n}`),gr(n))return new K(N.UNAVAILABLE,`${e}: ${n}`);throw n}/**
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
 */class rr{static emptySet(e){return new rr(e.comparator)}constructor(e){this.comparator=e?(t,r)=>e(t,r)||Y.comparator(t.key,r.key):(t,r)=>Y.comparator(t.key,r.key),this.keyedMap=qr(),this.sortedSet=new ve(this.comparator)}has(e){return this.keyedMap.get(e)!=null}get(e){return this.keyedMap.get(e)}first(){return this.sortedSet.minKey()}last(){return this.sortedSet.maxKey()}isEmpty(){return this.sortedSet.isEmpty()}indexOf(e){const t=this.keyedMap.get(e);return t?this.sortedSet.indexOf(t):-1}get size(){return this.sortedSet.size}forEach(e){this.sortedSet.inorderTraversal((t,r)=>(e(t),!1))}add(e){const t=this.delete(e.key);return t.copy(t.keyedMap.insert(e.key,e),t.sortedSet.insert(e,null))}delete(e){const t=this.get(e);return t?this.copy(this.keyedMap.remove(e),this.sortedSet.remove(t)):this}isEqual(e){if(!(e instanceof rr)||this.size!==e.size)return!1;const t=this.sortedSet.getIterator(),r=e.sortedSet.getIterator();for(;t.hasNext();){const s=t.getNext().key,i=r.getNext().key;if(!s.isEqual(i))return!1}return!0}toString(){const e=[];return this.forEach(t=>{e.push(t.toString())}),e.length===0?"DocumentSet ()":`DocumentSet (
  `+e.join(`  
`)+`
)`}copy(e,t){const r=new rr;return r.comparator=this.comparator,r.keyedMap=e,r.sortedSet=t,r}}/**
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
 */class Fu{constructor(){this.Sa=new ve(Y.comparator)}track(e){const t=e.doc.key,r=this.Sa.get(t);r?e.type!==0&&r.type===3?this.Sa=this.Sa.insert(t,e):e.type===3&&r.type!==1?this.Sa=this.Sa.insert(t,{type:r.type,doc:e.doc}):e.type===2&&r.type===2?this.Sa=this.Sa.insert(t,{type:2,doc:e.doc}):e.type===2&&r.type===0?this.Sa=this.Sa.insert(t,{type:0,doc:e.doc}):e.type===1&&r.type===0?this.Sa=this.Sa.remove(t):e.type===1&&r.type===2?this.Sa=this.Sa.insert(t,{type:1,doc:r.doc}):e.type===0&&r.type===1?this.Sa=this.Sa.insert(t,{type:2,doc:e.doc}):X(63341,{Vt:e,ba:r}):this.Sa=this.Sa.insert(t,e)}Da(){const e=[];return this.Sa.inorderTraversal((t,r)=>{e.push(r)}),e}}class hr{constructor(e,t,r,s,i,a,c,u,h){this.query=e,this.docs=t,this.oldDocs=r,this.docChanges=s,this.mutatedKeys=i,this.fromCache=a,this.syncStateChanged=c,this.excludesMetadataChanges=u,this.hasCachedResults=h}static fromInitialDocuments(e,t,r,s,i){const a=[];return t.forEach(c=>{a.push({type:0,doc:c})}),new hr(e,t,rr.emptySet(t),a,r,s,!0,!1,i)}get hasPendingWrites(){return!this.mutatedKeys.isEmpty()}isEqual(e){if(!(this.fromCache===e.fromCache&&this.hasCachedResults===e.hasCachedResults&&this.syncStateChanged===e.syncStateChanged&&this.mutatedKeys.isEqual(e.mutatedKeys)&&Ji(this.query,e.query)&&this.docs.isEqual(e.docs)&&this.oldDocs.isEqual(e.oldDocs)))return!1;const t=this.docChanges,r=e.docChanges;if(t.length!==r.length)return!1;for(let s=0;s<t.length;s++)if(t[s].type!==r[s].type||!t[s].doc.isEqual(r[s].doc))return!1;return!0}}/**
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
 */class cI{constructor(){this.Ca=void 0,this.va=[]}Fa(){return this.va.some(e=>e.Ma())}}class lI{constructor(){this.queries=Uu(),this.onlineState="Unknown",this.xa=new Set}terminate(){(function(t,r){const s=ne(t),i=s.queries;s.queries=Uu(),i.forEach((a,c)=>{for(const u of c.va)u.onError(r)})})(this,new K(N.ABORTED,"Firestore shutting down"))}}function Uu(){return new Fn(n=>tf(n),Ji)}async function uI(n,e){const t=ne(n);let r=3;const s=e.query;let i=t.queries.get(s);i?!i.Fa()&&e.Ma()&&(r=2):(i=new cI,r=e.Ma()?0:1);try{switch(r){case 0:i.Ca=await t.onListen(s,!0);break;case 1:i.Ca=await t.onListen(s,!1);break;case 2:await t.onFirstRemoteStoreListen(s)}}catch(a){const c=ic(a,`Initialization of query '${Gn(e.query)}' failed`);return void e.onError(c)}t.queries.set(s,i),i.va.push(e),e.Oa(t.onlineState),i.Ca&&e.Na(i.Ca)&&oc(t)}async function hI(n,e){const t=ne(n),r=e.query;let s=3;const i=t.queries.get(r);if(i){const a=i.va.indexOf(e);a>=0&&(i.va.splice(a,1),i.va.length===0?s=e.Ma()?0:1:!i.Fa()&&e.Ma()&&(s=2))}switch(s){case 0:return t.queries.delete(r),t.onUnlisten(r,!0);case 1:return t.queries.delete(r),t.onUnlisten(r,!1);case 2:return t.onLastRemoteStoreUnlisten(r);default:return}}function dI(n,e){const t=ne(n);let r=!1;for(const s of e){const i=s.query,a=t.queries.get(i);if(a){for(const c of a.va)c.Na(s)&&(r=!0);a.Ca=s}}r&&oc(t)}function fI(n,e,t){const r=ne(n),s=r.queries.get(e);if(s)for(const i of s.va)i.onError(t);r.queries.delete(e)}function oc(n){n.xa.forEach(e=>{e.next()})}var pa,$u;($u=pa||(pa={})).Ba="default",$u.Cache="cache";class pI{constructor(e,t,r){this.query=e,this.La=t,this.ka=!1,this.Ka=null,this.onlineState="Unknown",this.options=r||{}}Na(e){if(!this.options.includeMetadataChanges){const r=[];for(const s of e.docChanges)s.type!==3&&r.push(s);e=new hr(e.query,e.docs,e.oldDocs,r,e.mutatedKeys,e.fromCache,e.syncStateChanged,!0,e.hasCachedResults)}let t=!1;return this.ka?this.qa(e)&&(this.La.next(e),t=!0):this.Ua(e,this.onlineState)&&(this.$a(e),t=!0),this.Ka=e,t}onError(e){this.La.error(e)}Oa(e){this.onlineState=e;let t=!1;return this.Ka&&!this.ka&&this.Ua(this.Ka,e)&&(this.$a(this.Ka),t=!0),t}Ua(e,t){if(!e.fromCache||!this.Ma())return!0;const r=t!=="Offline";return(!this.options.Wa||!r)&&(!e.docs.isEmpty()||e.hasCachedResults||t==="Offline")}qa(e){if(e.docChanges.length>0)return!0;const t=this.Ka&&this.Ka.hasPendingWrites!==e.hasPendingWrites;return!(!e.syncStateChanged&&!t)&&this.options.includeMetadataChanges===!0}$a(e){e=hr.fromInitialDocuments(e.query,e.docs,e.mutatedKeys,e.fromCache,e.hasCachedResults),this.ka=!0,this.La.next(e)}Ma(){return this.options.source!==pa.Cache}}/**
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
 */class Ff{constructor(e){this.key=e}}class Uf{constructor(e){this.key=e}}class mI{constructor(e,t){this.query=e,this.tu=t,this.nu=null,this.hasCachedResults=!1,this.current=!1,this.ru=oe(),this.mutatedKeys=oe(),this.iu=nf(e),this.su=new rr(this.iu)}get ou(){return this.tu}_u(e,t){const r=t?t.au:new Fu,s=t?t.su:this.su;let i=t?t.mutatedKeys:this.mutatedKeys,a=s,c=!1;const u=this.query.limitType==="F"&&s.size===this.query.limit?s.last():null,h=this.query.limitType==="L"&&s.size===this.query.limit?s.first():null;if(e.inorderTraversal((f,y)=>{const I=s.get(f),A=Yi(this.query,y)?y:null,C=!!I&&this.mutatedKeys.has(I.key),P=!!A&&(A.hasLocalMutations||this.mutatedKeys.has(A.key)&&A.hasCommittedMutations);let S=!1;I&&A?I.data.isEqual(A.data)?C!==P&&(r.track({type:3,doc:A}),S=!0):this.uu(I,A)||(r.track({type:2,doc:A}),S=!0,(u&&this.iu(A,u)>0||h&&this.iu(A,h)<0)&&(c=!0)):!I&&A?(r.track({type:0,doc:A}),S=!0):I&&!A&&(r.track({type:1,doc:I}),S=!0,(u||h)&&(c=!0)),S&&(A?(a=a.add(A),i=P?i.add(f):i.delete(f)):(a=a.delete(f),i=i.delete(f)))}),this.query.limit!==null)for(;a.size>this.query.limit;){const f=this.query.limitType==="F"?a.last():a.first();a=a.delete(f.key),i=i.delete(f.key),r.track({type:1,doc:f})}return{su:a,au:r,bs:c,mutatedKeys:i}}uu(e,t){return e.hasLocalMutations&&t.hasCommittedMutations&&!t.hasLocalMutations}applyChanges(e,t,r,s){const i=this.su;this.su=e.su,this.mutatedKeys=e.mutatedKeys;const a=e.au.Da();a.sort((f,y)=>function(A,C){const P=S=>{switch(S){case 0:return 1;case 2:case 3:return 2;case 1:return 0;default:return X(20277,{Vt:S})}};return P(A)-P(C)}(f.type,y.type)||this.iu(f.doc,y.doc)),this.cu(r),s=s??!1;const c=t&&!s?this.lu():[],u=this.ru.size===0&&this.current&&!s?1:0,h=u!==this.nu;return this.nu=u,a.length!==0||h?{snapshot:new hr(this.query,e.su,i,a,e.mutatedKeys,u===0,h,!1,!!r&&r.resumeToken.approximateByteSize()>0),hu:c}:{hu:c}}Oa(e){return this.current&&e==="Offline"?(this.current=!1,this.applyChanges({su:this.su,au:new Fu,mutatedKeys:this.mutatedKeys,bs:!1},!1)):{hu:[]}}Pu(e){return!this.tu.has(e)&&!!this.su.has(e)&&!this.su.get(e).hasLocalMutations}cu(e){e&&(e.addedDocuments.forEach(t=>this.tu=this.tu.add(t)),e.modifiedDocuments.forEach(t=>{}),e.removedDocuments.forEach(t=>this.tu=this.tu.delete(t)),this.current=e.current)}lu(){if(!this.current)return[];const e=this.ru;this.ru=oe(),this.su.forEach(r=>{this.Pu(r.key)&&(this.ru=this.ru.add(r.key))});const t=[];return e.forEach(r=>{this.ru.has(r)||t.push(new Uf(r))}),this.ru.forEach(r=>{e.has(r)||t.push(new Ff(r))}),t}Tu(e){this.tu=e.ks,this.ru=oe();const t=this._u(e.documents);return this.applyChanges(t,!0)}Iu(){return hr.fromInitialDocuments(this.query,this.su,this.mutatedKeys,this.nu===0,this.hasCachedResults)}}const ac="SyncEngine";class gI{constructor(e,t,r){this.query=e,this.targetId=t,this.view=r}}class yI{constructor(e){this.key=e,this.Eu=!1}}class _I{constructor(e,t,r,s,i,a){this.localStore=e,this.remoteStore=t,this.eventManager=r,this.sharedClientState=s,this.currentUser=i,this.maxConcurrentLimboResolutions=a,this.Ru={},this.Au=new Fn(c=>tf(c),Ji),this.Vu=new Map,this.du=new Set,this.mu=new ve(Y.comparator),this.fu=new Map,this.gu=new Ya,this.pu={},this.yu=new Map,this.wu=pn.ar(),this.onlineState="Unknown",this.Su=void 0}get isPrimaryClient(){return this.Su===!0}}async function wI(n,e,t=!0){const r=Hf(n);let s;const i=r.Au.get(e);return i?(r.sharedClientState.addLocalQueryTarget(i.targetId),s=i.view.Iu()):s=await $f(r,e,t,!0),s}async function vI(n,e){const t=Hf(n);await $f(t,e,!0,!1)}async function $f(n,e,t,r){const s=await LE(n.localStore,wt(e)),i=s.targetId,a=n.sharedClientState.addLocalQueryTarget(i,t);let c;return r&&(c=await EI(n,e,i,a==="current",s.resumeToken)),n.isPrimaryClient&&t&&Nf(n.remoteStore,s),c}async function EI(n,e,t,r,s){n.bu=(y,I,A)=>async function(P,S,M,U){let V=S.view._u(M);V.bs&&(V=await Nu(P.localStore,S.query,!1).then(({documents:_})=>S.view._u(_,V)));const D=U&&U.targetChanges.get(S.targetId),O=U&&U.targetMismatches.get(S.targetId)!=null,L=S.view.applyChanges(V,P.isPrimaryClient,D,O);return zu(P,S.targetId,L.hu),L.snapshot}(n,y,I,A);const i=await Nu(n.localStore,e,!0),a=new mI(e,i.ks),c=a._u(i.documents),u=ks.createSynthesizedTargetChangeForCurrentChange(t,r&&n.onlineState!=="Offline",s),h=a.applyChanges(c,n.isPrimaryClient,u);zu(n,t,h.hu);const f=new gI(e,t,a);return n.Au.set(e,f),n.Vu.has(t)?n.Vu.get(t).push(e):n.Vu.set(t,[e]),h.snapshot}async function II(n,e,t){const r=ne(n),s=r.Au.get(e),i=r.Vu.get(s.targetId);if(i.length>1)return r.Vu.set(s.targetId,i.filter(a=>!Ji(a,e))),void r.Au.delete(e);r.isPrimaryClient?(r.sharedClientState.removeLocalQueryTarget(s.targetId),r.sharedClientState.isActiveQueryTarget(s.targetId)||await ha(r.localStore,s.targetId,!1).then(()=>{r.sharedClientState.clearQueryState(s.targetId),t&&ec(r.remoteStore,s.targetId),ma(r,s.targetId)}).catch(mr)):(ma(r,s.targetId),await ha(r.localStore,s.targetId,!0))}async function TI(n,e){const t=ne(n),r=t.Au.get(e),s=t.Vu.get(r.targetId);t.isPrimaryClient&&s.length===1&&(t.sharedClientState.removeLocalQueryTarget(r.targetId),ec(t.remoteStore,r.targetId))}async function SI(n,e,t){const r=DI(n);try{const s=await function(a,c){const u=ne(a),h=we.now(),f=c.reduce((A,C)=>A.add(C.key),oe());let y,I;return u.persistence.runTransaction("Locally write mutations","readwrite",A=>{let C=Ft(),P=oe();return u.xs.getEntries(A,f).next(S=>{C=S,C.forEach((M,U)=>{U.isValidDocument()||(P=P.add(M))})}).next(()=>u.localDocuments.getOverlayedDocuments(A,C)).next(S=>{y=S;const M=[];for(const U of c){const V=Vv(U,y.get(U.key).overlayedDocument);V!=null&&M.push(new Un(U.key,V,Kd(V.value.mapValue),Ot.exists(!0)))}return u.mutationQueue.addMutationBatch(A,h,M,c)}).next(S=>{I=S;const M=S.applyToLocalDocumentSet(y,P);return u.documentOverlayCache.saveOverlays(A,S.batchId,M)})}).then(()=>({batchId:I.batchId,changes:sf(y)}))}(r.localStore,e);r.sharedClientState.addPendingMutation(s.batchId),function(a,c,u){let h=a.pu[a.currentUser.toKey()];h||(h=new ve(ie)),h=h.insert(c,u),a.pu[a.currentUser.toKey()]=h}(r,s.batchId,t),await Cs(r,s.changes),await to(r.remoteStore)}catch(s){const i=ic(s,"Failed to persist write");t.reject(i)}}async function Bf(n,e){const t=ne(n);try{const r=await OE(t.localStore,e);e.targetChanges.forEach((s,i)=>{const a=t.fu.get(i);a&&(fe(s.addedDocuments.size+s.modifiedDocuments.size+s.removedDocuments.size<=1,22616),s.addedDocuments.size>0?a.Eu=!0:s.modifiedDocuments.size>0?fe(a.Eu,14607):s.removedDocuments.size>0&&(fe(a.Eu,42227),a.Eu=!1))}),await Cs(t,r,e)}catch(r){await mr(r)}}function Bu(n,e,t){const r=ne(n);if(r.isPrimaryClient&&t===0||!r.isPrimaryClient&&t===1){const s=[];r.Au.forEach((i,a)=>{const c=a.view.Oa(e);c.snapshot&&s.push(c.snapshot)}),function(a,c){const u=ne(a);u.onlineState=c;let h=!1;u.queries.forEach((f,y)=>{for(const I of y.va)I.Oa(c)&&(h=!0)}),h&&oc(u)}(r.eventManager,e),s.length&&r.Ru.H_(s),r.onlineState=e,r.isPrimaryClient&&r.sharedClientState.setOnlineState(e)}}async function bI(n,e,t){const r=ne(n);r.sharedClientState.updateQueryState(e,"rejected",t);const s=r.fu.get(e),i=s&&s.key;if(i){let a=new ve(Y.comparator);a=a.insert(i,We.newNoDocument(i,te.min()));const c=oe().add(i),u=new As(te.min(),new Map,new ve(ie),a,c);await Bf(r,u),r.mu=r.mu.remove(i),r.fu.delete(e),cc(r)}else await ha(r.localStore,e,!1).then(()=>ma(r,e,t)).catch(mr)}async function AI(n,e){const t=ne(n),r=e.batch.batchId;try{const s=await NE(t.localStore,e);jf(t,r,null),zf(t,r),t.sharedClientState.updateMutationState(r,"acknowledged"),await Cs(t,s)}catch(s){await mr(s)}}async function kI(n,e,t){const r=ne(n);try{const s=await function(a,c){const u=ne(a);return u.persistence.runTransaction("Reject batch","readwrite-primary",h=>{let f;return u.mutationQueue.lookupMutationBatch(h,c).next(y=>(fe(y!==null,37113),f=y.keys(),u.mutationQueue.removeMutationBatch(h,y))).next(()=>u.mutationQueue.performConsistencyCheck(h)).next(()=>u.documentOverlayCache.removeOverlaysForBatchId(h,f,c)).next(()=>u.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(h,f)).next(()=>u.localDocuments.getDocuments(h,f))})}(r.localStore,e);jf(r,e,t),zf(r,e),r.sharedClientState.updateMutationState(e,"rejected",t),await Cs(r,s)}catch(s){await mr(s)}}function zf(n,e){(n.yu.get(e)||[]).forEach(t=>{t.resolve()}),n.yu.delete(e)}function jf(n,e,t){const r=ne(n);let s=r.pu[r.currentUser.toKey()];if(s){const i=s.get(e);i&&(t?i.reject(t):i.resolve(),s=s.remove(e)),r.pu[r.currentUser.toKey()]=s}}function ma(n,e,t=null){n.sharedClientState.removeLocalQueryTarget(e);for(const r of n.Vu.get(e))n.Au.delete(r),t&&n.Ru.Du(r,t);n.Vu.delete(e),n.isPrimaryClient&&n.gu.Gr(e).forEach(r=>{n.gu.containsKey(r)||qf(n,r)})}function qf(n,e){n.du.delete(e.path.canonicalString());const t=n.mu.get(e);t!==null&&(ec(n.remoteStore,t),n.mu=n.mu.remove(e),n.fu.delete(t),cc(n))}function zu(n,e,t){for(const r of t)r instanceof Ff?(n.gu.addReference(r.key,e),RI(n,r)):r instanceof Uf?(z(ac,"Document no longer in limbo: "+r.key),n.gu.removeReference(r.key,e),n.gu.containsKey(r.key)||qf(n,r.key)):X(19791,{Cu:r})}function RI(n,e){const t=e.key,r=t.path.canonicalString();n.mu.get(t)||n.du.has(r)||(z(ac,"New document in limbo: "+t),n.du.add(r),cc(n))}function cc(n){for(;n.du.size>0&&n.mu.size<n.maxConcurrentLimboResolutions;){const e=n.du.values().next().value;n.du.delete(e);const t=new Y(Ie.fromString(e)),r=n.wu.next();n.fu.set(r,new yI(t)),n.mu=n.mu.insert(t,r),Nf(n.remoteStore,new Dt(wt(Ha(t.path)),r,"TargetPurposeLimboResolution",Hi.ce))}}async function Cs(n,e,t){const r=ne(n),s=[],i=[],a=[];r.Au.isEmpty()||(r.Au.forEach((c,u)=>{a.push(r.bu(u,e,t).then(h=>{if((h||t)&&r.isPrimaryClient){const f=h?!h.fromCache:t?.targetChanges.get(u.targetId)?.current;r.sharedClientState.updateQueryState(u.targetId,f?"current":"not-current")}if(h){s.push(h);const f=Xa.Es(u.targetId,h);i.push(f)}}))}),await Promise.all(a),r.Ru.H_(s),await async function(u,h){const f=ne(u);try{await f.persistence.runTransaction("notifyLocalViewChanges","readwrite",y=>R.forEach(h,I=>R.forEach(I.Ts,A=>f.persistence.referenceDelegate.addReference(y,I.targetId,A)).next(()=>R.forEach(I.Is,A=>f.persistence.referenceDelegate.removeReference(y,I.targetId,A)))))}catch(y){if(!gr(y))throw y;z(Za,"Failed to update sequence numbers: "+y)}for(const y of h){const I=y.targetId;if(!y.fromCache){const A=f.vs.get(I),C=A.snapshotVersion,P=A.withLastLimboFreeSnapshotVersion(C);f.vs=f.vs.insert(I,P)}}}(r.localStore,i))}async function CI(n,e){const t=ne(n);if(!t.currentUser.isEqual(e)){z(ac,"User change. New user:",e.toKey());const r=await Rf(t.localStore,e);t.currentUser=e,function(i,a){i.yu.forEach(c=>{c.forEach(u=>{u.reject(new K(N.CANCELLED,a))})}),i.yu.clear()}(t,"'waitForPendingWrites' promise is rejected due to a user change."),t.sharedClientState.handleUserChange(e,r.removedBatchIds,r.addedBatchIds),await Cs(t,r.Ns)}}function PI(n,e){const t=ne(n),r=t.fu.get(e);if(r&&r.Eu)return oe().add(r.key);{let s=oe();const i=t.Vu.get(e);if(!i)return s;for(const a of i){const c=t.Au.get(a);s=s.unionWith(c.view.ou)}return s}}function Hf(n){const e=ne(n);return e.remoteStore.remoteSyncer.applyRemoteEvent=Bf.bind(null,e),e.remoteStore.remoteSyncer.getRemoteKeysForTarget=PI.bind(null,e),e.remoteStore.remoteSyncer.rejectListen=bI.bind(null,e),e.Ru.H_=dI.bind(null,e.eventManager),e.Ru.Du=fI.bind(null,e.eventManager),e}function DI(n){const e=ne(n);return e.remoteStore.remoteSyncer.applySuccessfulWrite=AI.bind(null,e),e.remoteStore.remoteSyncer.rejectFailedWrite=kI.bind(null,e),e}class Pi{constructor(){this.kind="memory",this.synchronizeTabs=!1}async initialize(e){this.serializer=Zi(e.databaseInfo.databaseId),this.sharedClientState=this.Mu(e),this.persistence=this.xu(e),await this.persistence.start(),this.localStore=this.Ou(e),this.gcScheduler=this.Nu(e,this.localStore),this.indexBackfillerScheduler=this.Bu(e,this.localStore)}Nu(e,t){return null}Bu(e,t){return null}Ou(e){return DE(this.persistence,new RE,e.initialUser,this.serializer)}xu(e){return new kf(Qa.Vi,this.serializer)}Mu(e){return new FE}async terminate(){this.gcScheduler?.stop(),this.indexBackfillerScheduler?.stop(),this.sharedClientState.shutdown(),await this.persistence.shutdown()}}Pi.provider={build:()=>new Pi};class NI extends Pi{constructor(e){super(),this.cacheSizeBytes=e}Nu(e,t){fe(this.persistence.referenceDelegate instanceof Ri,46915);const r=this.persistence.referenceDelegate.garbageCollector;return new fE(r,e.asyncQueue,t)}xu(e){const t=this.cacheSizeBytes!==void 0?Xe.withCacheSize(this.cacheSizeBytes):Xe.DEFAULT;return new kf(r=>Ri.Vi(r,t),this.serializer)}}class ga{async initialize(e,t){this.localStore||(this.localStore=e.localStore,this.sharedClientState=e.sharedClientState,this.datastore=this.createDatastore(t),this.remoteStore=this.createRemoteStore(t),this.eventManager=this.createEventManager(t),this.syncEngine=this.createSyncEngine(t,!e.synchronizeTabs),this.sharedClientState.onlineStateHandler=r=>Bu(this.syncEngine,r,1),this.remoteStore.remoteSyncer.handleCredentialChange=CI.bind(null,this.syncEngine),await aI(this.remoteStore,this.syncEngine.isPrimaryClient))}createEventManager(e){return function(){return new lI}()}createDatastore(e){const t=Zi(e.databaseInfo.databaseId),r=jE(e.databaseInfo);return KE(e.authCredentials,e.appCheckCredentials,r,t)}createRemoteStore(e){return function(r,s,i,a,c){return new YE(r,s,i,a,c)}(this.localStore,this.datastore,e.asyncQueue,t=>Bu(this.syncEngine,t,0),function(){return Vu.v()?new Vu:new UE}())}createSyncEngine(e,t){return function(s,i,a,c,u,h,f){const y=new _I(s,i,a,c,u,h);return f&&(y.Su=!0),y}(this.localStore,this.remoteStore,this.eventManager,this.sharedClientState,e.initialUser,e.maxConcurrentLimboResolutions,t)}async terminate(){await async function(t){const r=ne(t);z(St,"RemoteStore shutting down."),r.da.add(5),await Rs(r),r.fa.shutdown(),r.ga.set("Unknown")}(this.remoteStore),this.datastore?.terminate(),this.eventManager?.terminate()}}ga.provider={build:()=>new ga};/**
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
 */class OI{constructor(e){this.observer=e,this.muted=!1}next(e){this.muted||this.observer.next&&this.ku(this.observer.next,e)}error(e){this.muted||(this.observer.error?this.ku(this.observer.error,e):xt("Uncaught Error in snapshot listener:",e.toString()))}Ku(){this.muted=!0}ku(e,t){setTimeout(()=>{this.muted||e(t)},0)}}/**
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
 */const gn="FirestoreClient";class MI{constructor(e,t,r,s,i){this.authCredentials=e,this.appCheckCredentials=t,this.asyncQueue=r,this._databaseInfo=s,this.user=He.UNAUTHENTICATED,this.clientId=Fa.newId(),this.authCredentialListener=()=>Promise.resolve(),this.appCheckCredentialListener=()=>Promise.resolve(),this._uninitializedComponentsProvider=i,this.authCredentials.start(r,async a=>{z(gn,"Received user=",a.uid),await this.authCredentialListener(a),this.user=a}),this.appCheckCredentials.start(r,a=>(z(gn,"Received new app check token=",a),this.appCheckCredentialListener(a,this.user)))}get configuration(){return{asyncQueue:this.asyncQueue,databaseInfo:this._databaseInfo,clientId:this.clientId,authCredentials:this.authCredentials,appCheckCredentials:this.appCheckCredentials,initialUser:this.user,maxConcurrentLimboResolutions:100}}setCredentialChangeListener(e){this.authCredentialListener=e}setAppCheckTokenChangeListener(e){this.appCheckCredentialListener=e}terminate(){this.asyncQueue.enterRestrictedMode();const e=new an;return this.asyncQueue.enqueueAndForgetEvenWhileRestricted(async()=>{try{this._onlineComponents&&await this._onlineComponents.terminate(),this._offlineComponents&&await this._offlineComponents.terminate(),this.authCredentials.shutdown(),this.appCheckCredentials.shutdown(),e.resolve()}catch(t){const r=ic(t,"Failed to shutdown persistence");e.reject(r)}}),e.promise}}async function Mo(n,e){n.asyncQueue.verifyOperationInProgress(),z(gn,"Initializing OfflineComponentProvider");const t=n.configuration;await e.initialize(t);let r=t.initialUser;n.setCredentialChangeListener(async s=>{r.isEqual(s)||(await Rf(e.localStore,s),r=s)}),e.persistence.setDatabaseDeletedListener(()=>n.terminate()),n._offlineComponents=e}async function ju(n,e){n.asyncQueue.verifyOperationInProgress();const t=await VI(n);z(gn,"Initializing OnlineComponentProvider"),await e.initialize(t,n.configuration),n.setCredentialChangeListener(r=>xu(e.remoteStore,r)),n.setAppCheckTokenChangeListener((r,s)=>xu(e.remoteStore,s)),n._onlineComponents=e}async function VI(n){if(!n._offlineComponents)if(n._uninitializedComponentsProvider){z(gn,"Using user provided OfflineComponentProvider");try{await Mo(n,n._uninitializedComponentsProvider._offline)}catch(e){const t=e;if(!function(s){return s.name==="FirebaseError"?s.code===N.FAILED_PRECONDITION||s.code===N.UNIMPLEMENTED:!(typeof DOMException<"u"&&s instanceof DOMException)||s.code===22||s.code===20||s.code===11}(t))throw t;On("Error using user provided cache. Falling back to memory cache: "+t),await Mo(n,new Pi)}}else z(gn,"Using default OfflineComponentProvider"),await Mo(n,new NI(void 0));return n._offlineComponents}async function Wf(n){return n._onlineComponents||(n._uninitializedComponentsProvider?(z(gn,"Using user provided OnlineComponentProvider"),await ju(n,n._uninitializedComponentsProvider._online)):(z(gn,"Using default OnlineComponentProvider"),await ju(n,new ga))),n._onlineComponents}function LI(n){return Wf(n).then(e=>e.syncEngine)}async function xI(n){const e=await Wf(n),t=e.eventManager;return t.onListen=wI.bind(null,e.syncEngine),t.onUnlisten=II.bind(null,e.syncEngine),t.onFirstRemoteStoreListen=vI.bind(null,e.syncEngine),t.onLastRemoteStoreUnlisten=TI.bind(null,e.syncEngine),t}function FI(n,e,t={}){const r=new an;return n.asyncQueue.enqueueAndForget(async()=>function(i,a,c,u,h){const f=new OI({next:I=>{f.Ku(),a.enqueueAndForget(()=>hI(i,y));const A=I.docs.has(c);!A&&I.fromCache?h.reject(new K(N.UNAVAILABLE,"Failed to get document because the client is offline.")):A&&I.fromCache&&u&&u.source==="server"?h.reject(new K(N.UNAVAILABLE,'Failed to get document from server. (However, this document does exist in the local cache. Run again without setting source to "server" to retrieve the cached document.)')):h.resolve(I)},error:I=>h.reject(I)}),y=new pI(Ha(c.path),f,{includeMetadataChanges:!0,Wa:!0});return uI(i,y)}(await xI(n),n.asyncQueue,e,t,r)),r.promise}function UI(n,e){const t=new an;return n.asyncQueue.enqueueAndForget(async()=>SI(await LI(n),e,t)),t.promise}/**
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
 */function Gf(n){const e={};return n.timeoutSeconds!==void 0&&(e.timeoutSeconds=n.timeoutSeconds),e}/**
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
 */const $I="ComponentProvider",qu=new Map;function BI(n,e,t,r,s){return new rv(n,e,t,s.host,s.ssl,s.experimentalForceLongPolling,s.experimentalAutoDetectLongPolling,Gf(s.experimentalLongPollingOptions),s.useFetchStreams,s.isUsingEmulator,r)}/**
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
 */const Kf="firestore.googleapis.com",Hu=!0;class Wu{constructor(e){if(e.host===void 0){if(e.ssl!==void 0)throw new K(N.INVALID_ARGUMENT,"Can't provide ssl option if host option is not set");this.host=Kf,this.ssl=Hu}else this.host=e.host,this.ssl=e.ssl??Hu;if(this.isUsingEmulator=e.emulatorOptions!==void 0,this.credentials=e.credentials,this.ignoreUndefinedProperties=!!e.ignoreUndefinedProperties,this.localCache=e.localCache,e.cacheSizeBytes===void 0)this.cacheSizeBytes=Af;else{if(e.cacheSizeBytes!==-1&&e.cacheSizeBytes<hE)throw new K(N.INVALID_ARGUMENT,"cacheSizeBytes must be at least 1048576");this.cacheSizeBytes=e.cacheSizeBytes}Ww("experimentalForceLongPolling",e.experimentalForceLongPolling,"experimentalAutoDetectLongPolling",e.experimentalAutoDetectLongPolling),this.experimentalForceLongPolling=!!e.experimentalForceLongPolling,this.experimentalForceLongPolling?this.experimentalAutoDetectLongPolling=!1:e.experimentalAutoDetectLongPolling===void 0?this.experimentalAutoDetectLongPolling=!0:this.experimentalAutoDetectLongPolling=!!e.experimentalAutoDetectLongPolling,this.experimentalLongPollingOptions=Gf(e.experimentalLongPollingOptions??{}),function(r){if(r.timeoutSeconds!==void 0){if(isNaN(r.timeoutSeconds))throw new K(N.INVALID_ARGUMENT,`invalid long polling timeout: ${r.timeoutSeconds} (must not be NaN)`);if(r.timeoutSeconds<5)throw new K(N.INVALID_ARGUMENT,`invalid long polling timeout: ${r.timeoutSeconds} (minimum allowed value is 5)`);if(r.timeoutSeconds>30)throw new K(N.INVALID_ARGUMENT,`invalid long polling timeout: ${r.timeoutSeconds} (maximum allowed value is 30)`)}}(this.experimentalLongPollingOptions),this.useFetchStreams=!!e.useFetchStreams}isEqual(e){return this.host===e.host&&this.ssl===e.ssl&&this.credentials===e.credentials&&this.cacheSizeBytes===e.cacheSizeBytes&&this.experimentalForceLongPolling===e.experimentalForceLongPolling&&this.experimentalAutoDetectLongPolling===e.experimentalAutoDetectLongPolling&&function(r,s){return r.timeoutSeconds===s.timeoutSeconds}(this.experimentalLongPollingOptions,e.experimentalLongPollingOptions)&&this.ignoreUndefinedProperties===e.ignoreUndefinedProperties&&this.useFetchStreams===e.useFetchStreams}}class lc{constructor(e,t,r,s){this._authCredentials=e,this._appCheckCredentials=t,this._databaseId=r,this._app=s,this.type="firestore-lite",this._persistenceKey="(lite)",this._settings=new Wu({}),this._settingsFrozen=!1,this._emulatorOptions={},this._terminateTask="notTerminated"}get app(){if(!this._app)throw new K(N.FAILED_PRECONDITION,"Firestore was not initialized using the Firebase SDK. 'app' is not available");return this._app}get _initialized(){return this._settingsFrozen}get _terminated(){return this._terminateTask!=="notTerminated"}_setSettings(e){if(this._settingsFrozen)throw new K(N.FAILED_PRECONDITION,"Firestore has already been started and its settings can no longer be changed. You can only modify settings before calling any other methods on a Firestore object.");this._settings=new Wu(e),this._emulatorOptions=e.emulatorOptions||{},e.credentials!==void 0&&(this._authCredentials=function(r){if(!r)return new Vw;switch(r.type){case"firstParty":return new Uw(r.sessionIndex||"0",r.iamToken||null,r.authTokenFactory||null);case"provider":return r.client;default:throw new K(N.INVALID_ARGUMENT,"makeAuthCredentialsProvider failed due to invalid credential type")}}(e.credentials))}_getSettings(){return this._settings}_getEmulatorOptions(){return this._emulatorOptions}_freezeSettings(){return this._settingsFrozen=!0,this._settings}_delete(){return this._terminateTask==="notTerminated"&&(this._terminateTask=this._terminate()),this._terminateTask}async _restart(){this._terminateTask==="notTerminated"?await this._terminate():this._terminateTask="notTerminated"}toJSON(){return{app:this._app,databaseId:this._databaseId,settings:this._settings}}_terminate(){return function(t){const r=qu.get(t);r&&(z($I,"Removing Datastore"),qu.delete(t),r.terminate())}(this),Promise.resolve()}}function zI(n,e,t,r={}){n=as(n,lc);const s=_s(e),i=n._getSettings(),a={...i,emulatorOptions:n._getEmulatorOptions()},c=`${e}:${t}`;s&&jh(`https://${c}`),i.host!==Kf&&i.host!==c&&On("Host has been set in both settings() and connectFirestoreEmulator(), emulator host will be used.");const u={...i,host:c,ssl:s,emulatorOptions:r};if(!cn(u,a)&&(n._setSettings(u),r.mockUserToken)){let h,f;if(typeof r.mockUserToken=="string")h=r.mockUserToken,f=He.MOCK_USER;else{h=jm(r.mockUserToken,n._app?.options.projectId);const y=r.mockUserToken.sub||r.mockUserToken.user_id;if(!y)throw new K(N.INVALID_ARGUMENT,"mockUserToken must contain 'sub' or 'user_id' field!");f=new He(y)}n._authCredentials=new Lw(new xd(h,f))}}/**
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
 */class uc{constructor(e,t,r){this.converter=t,this._query=r,this.type="query",this.firestore=e}withConverter(e){return new uc(this.firestore,e,this._query)}}class xe{constructor(e,t,r){this.converter=t,this._key=r,this.type="document",this.firestore=e}get _path(){return this._key.path}get id(){return this._key.path.lastSegment()}get path(){return this._key.path.canonicalString()}get parent(){return new ps(this.firestore,this.converter,this._key.path.popLast())}withConverter(e){return new xe(this.firestore,e,this._key)}toJSON(){return{type:xe._jsonSchemaVersion,referencePath:this._key.toString()}}static fromJSON(e,t,r){if(Ss(t,xe._jsonSchema))return new xe(e,r||null,new Y(Ie.fromString(t.referencePath)))}}xe._jsonSchemaVersion="firestore/documentReference/1.0",xe._jsonSchema={type:ke("string",xe._jsonSchemaVersion),referencePath:ke("string")};class ps extends uc{constructor(e,t,r){super(e,t,Ha(r)),this._path=r,this.type="collection"}get id(){return this._query.path.lastSegment()}get path(){return this._query.path.canonicalString()}get parent(){const e=this._path.popLast();return e.isEmpty()?null:new xe(this.firestore,null,new Y(e))}withConverter(e){return new ps(this.firestore,e,this._path)}}function f1(n,e,...t){if(n=Re(n),arguments.length===1&&(e=Fa.newId()),Hw("doc","path",e),n instanceof lc){const r=Ie.fromString(e,...t);return ou(r),new xe(n,null,new Y(r))}{if(!(n instanceof xe||n instanceof ps))throw new K(N.INVALID_ARGUMENT,"Expected first argument to doc() to be a CollectionReference, a DocumentReference or FirebaseFirestore");const r=n._path.child(Ie.fromString(e,...t));return ou(r),new xe(n.firestore,n instanceof ps?n.converter:null,new Y(r))}}/**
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
 */const Gu="AsyncQueue";class Ku{constructor(e=Promise.resolve()){this.rc=[],this.sc=!1,this.oc=[],this._c=null,this.ac=!1,this.uc=!1,this.cc=[],this.M_=new Pf(this,"async_queue_retry"),this.lc=()=>{const r=Oo();r&&z(Gu,"Visibility state changed to "+r.visibilityState),this.M_.w_()},this.hc=e;const t=Oo();t&&typeof t.addEventListener=="function"&&t.addEventListener("visibilitychange",this.lc)}get isShuttingDown(){return this.sc}enqueueAndForget(e){this.enqueue(e)}enqueueAndForgetEvenWhileRestricted(e){this.Pc(),this.Tc(e)}enterRestrictedMode(e){if(!this.sc){this.sc=!0,this.uc=e||!1;const t=Oo();t&&typeof t.removeEventListener=="function"&&t.removeEventListener("visibilitychange",this.lc)}}enqueue(e){if(this.Pc(),this.sc)return new Promise(()=>{});const t=new an;return this.Tc(()=>this.sc&&this.uc?Promise.resolve():(e().then(t.resolve,t.reject),t.promise)).then(()=>t.promise)}enqueueRetryable(e){this.enqueueAndForget(()=>(this.rc.push(e),this.Ic()))}async Ic(){if(this.rc.length!==0){try{await this.rc[0](),this.rc.shift(),this.M_.reset()}catch(e){if(!gr(e))throw e;z(Gu,"Operation failed with retryable error: "+e)}this.rc.length>0&&this.M_.p_(()=>this.Ic())}}Tc(e){const t=this.hc.then(()=>(this.ac=!0,e().catch(r=>{throw this._c=r,this.ac=!1,xt("INTERNAL UNHANDLED ERROR: ",Ju(r)),r}).then(r=>(this.ac=!1,r))));return this.hc=t,t}enqueueAfterDelay(e,t,r){this.Pc(),this.cc.indexOf(e)>-1&&(t=0);const s=sc.createAndSchedule(this,e,t,r,i=>this.Ec(i));return this.oc.push(s),s}Pc(){this._c&&X(47125,{Rc:Ju(this._c)})}verifyOperationInProgress(){}async Ac(){let e;do e=this.hc,await e;while(e!==this.hc)}Vc(e){for(const t of this.oc)if(t.timerId===e)return!0;return!1}dc(e){return this.Ac().then(()=>{this.oc.sort((t,r)=>t.targetTimeMs-r.targetTimeMs);for(const t of this.oc)if(t.skipDelay(),e!=="all"&&t.timerId===e)break;return this.Ac()})}mc(e){this.cc.push(e)}Ec(e){const t=this.oc.indexOf(e);this.oc.splice(t,1)}}function Ju(n){let e=n.message||"";return n.stack&&(e=n.stack.includes(n.message)?n.stack:n.message+`
`+n.stack),e}class hc extends lc{constructor(e,t,r,s){super(e,t,r,s),this.type="firestore",this._queue=new Ku,this._persistenceKey=s?.name||"[DEFAULT]"}async _terminate(){if(this._firestoreClient){const e=this._firestoreClient.terminate();this._queue=new Ku(e),this._firestoreClient=void 0,await e}}}function jI(n,e){const t=typeof n=="object"?n:vs(),r=typeof n=="string"?n:Ei,s=Ut(t,"firestore").getImmediate({identifier:r});if(!s._initialized){const i=zm("firestore");i&&zI(s,...i)}return s}function Jf(n){if(n._terminated)throw new K(N.FAILED_PRECONDITION,"The client has already been terminated.");return n._firestoreClient||qI(n),n._firestoreClient}function qI(n){const e=n._freezeSettings(),t=BI(n._databaseId,n._app?.options.appId||"",n._persistenceKey,n._app?.options.apiKey,e);n._componentsProvider||e.localCache?._offlineComponentProvider&&e.localCache?._onlineComponentProvider&&(n._componentsProvider={_offline:e.localCache._offlineComponentProvider,_online:e.localCache._onlineComponentProvider}),n._firestoreClient=new MI(n._authCredentials,n._appCheckCredentials,n._queue,t,n._componentsProvider&&function(s){const i=s?._online.build();return{_offline:s?._offline.build(i),_online:i}}(n._componentsProvider))}/**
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
 */class it{constructor(e){this._byteString=e}static fromBase64String(e){try{return new it(Be.fromBase64String(e))}catch(t){throw new K(N.INVALID_ARGUMENT,"Failed to construct data from Base64 string: "+t)}}static fromUint8Array(e){return new it(Be.fromUint8Array(e))}toBase64(){return this._byteString.toBase64()}toUint8Array(){return this._byteString.toUint8Array()}toString(){return"Bytes(base64: "+this.toBase64()+")"}isEqual(e){return this._byteString.isEqual(e._byteString)}toJSON(){return{type:it._jsonSchemaVersion,bytes:this.toBase64()}}static fromJSON(e){if(Ss(e,it._jsonSchema))return it.fromBase64String(e.bytes)}}it._jsonSchemaVersion="firestore/bytes/1.0",it._jsonSchema={type:ke("string",it._jsonSchemaVersion),bytes:ke("string")};/**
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
 */class Yf{constructor(...e){for(let t=0;t<e.length;++t)if(e[t].length===0)throw new K(N.INVALID_ARGUMENT,"Invalid field name at argument $(i + 1). Field names must not be empty.");this._internalPath=new Ue(e)}isEqual(e){return this._internalPath.isEqual(e._internalPath)}}/**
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
 */class Qf{constructor(e){this._methodName=e}}/**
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
 */class Et{constructor(e,t){if(!isFinite(e)||e<-90||e>90)throw new K(N.INVALID_ARGUMENT,"Latitude must be a number between -90 and 90, but was: "+e);if(!isFinite(t)||t<-180||t>180)throw new K(N.INVALID_ARGUMENT,"Longitude must be a number between -180 and 180, but was: "+t);this._lat=e,this._long=t}get latitude(){return this._lat}get longitude(){return this._long}isEqual(e){return this._lat===e._lat&&this._long===e._long}_compareTo(e){return ie(this._lat,e._lat)||ie(this._long,e._long)}toJSON(){return{latitude:this._lat,longitude:this._long,type:Et._jsonSchemaVersion}}static fromJSON(e){if(Ss(e,Et._jsonSchema))return new Et(e.latitude,e.longitude)}}Et._jsonSchemaVersion="firestore/geoPoint/1.0",Et._jsonSchema={type:ke("string",Et._jsonSchemaVersion),latitude:ke("number"),longitude:ke("number")};/**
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
 */class ft{constructor(e){this._values=(e||[]).map(t=>t)}toArray(){return this._values.map(e=>e)}isEqual(e){return function(r,s){if(r.length!==s.length)return!1;for(let i=0;i<r.length;++i)if(r[i]!==s[i])return!1;return!0}(this._values,e._values)}toJSON(){return{type:ft._jsonSchemaVersion,vectorValues:this._values}}static fromJSON(e){if(Ss(e,ft._jsonSchema)){if(Array.isArray(e.vectorValues)&&e.vectorValues.every(t=>typeof t=="number"))return new ft(e.vectorValues);throw new K(N.INVALID_ARGUMENT,"Expected 'vectorValues' field to be a number array")}}}ft._jsonSchemaVersion="firestore/vectorValue/1.0",ft._jsonSchema={type:ke("string",ft._jsonSchemaVersion),vectorValues:ke("object")};/**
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
 */const HI=/^__.*__$/;class WI{constructor(e,t,r){this.data=e,this.fieldMask=t,this.fieldTransforms=r}toMutation(e,t){return this.fieldMask!==null?new Un(e,this.data,this.fieldMask,t,this.fieldTransforms):new bs(e,this.data,t,this.fieldTransforms)}}function Xf(n){switch(n){case 0:case 2:case 1:return!0;case 3:case 4:return!1;default:throw X(40011,{dataSource:n})}}class dc{constructor(e,t,r,s,i,a){this.settings=e,this.databaseId=t,this.serializer=r,this.ignoreUndefinedProperties=s,i===void 0&&this.fc(),this.fieldTransforms=i||[],this.fieldMask=a||[]}get path(){return this.settings.path}get dataSource(){return this.settings.dataSource}i(e){return new dc({...this.settings,...e},this.databaseId,this.serializer,this.ignoreUndefinedProperties,this.fieldTransforms,this.fieldMask)}yc(e){const t=this.path?.child(e),r=this.i({path:t,arrayElement:!1});return r.wc(e),r}Sc(e){const t=this.path?.child(e),r=this.i({path:t,arrayElement:!1});return r.fc(),r}bc(e){return this.i({path:void 0,arrayElement:!0})}Dc(e){return Di(e,this.settings.methodName,this.settings.hasConverter||!1,this.path,this.settings.targetDoc)}contains(e){return this.fieldMask.find(t=>e.isPrefixOf(t))!==void 0||this.fieldTransforms.find(t=>e.isPrefixOf(t.field))!==void 0}fc(){if(this.path)for(let e=0;e<this.path.length;e++)this.wc(this.path.get(e))}wc(e){if(e.length===0)throw this.Dc("Document fields must not be empty");if(Xf(this.dataSource)&&HI.test(e))throw this.Dc('Document fields cannot begin and end with "__"')}}class GI{constructor(e,t,r){this.databaseId=e,this.ignoreUndefinedProperties=t,this.serializer=r||Zi(e)}V(e,t,r,s=!1){return new dc({dataSource:e,methodName:t,targetDoc:r,path:Ue.emptyPath(),arrayElement:!1,hasConverter:s},this.databaseId,this.serializer,this.ignoreUndefinedProperties)}}function KI(n){const e=n._freezeSettings(),t=Zi(n._databaseId);return new GI(n._databaseId,!!e.ignoreUndefinedProperties,t)}function JI(n,e,t,r,s,i={}){const a=n.V(i.merge||i.mergeFields?2:0,e,t,s);np("Data must be an object, but it was:",a,r);const c=ep(r,a);let u,h;if(i.merge)u=new ut(a.fieldMask),h=a.fieldTransforms;else if(i.mergeFields){const f=[];for(const y of i.mergeFields){const I=fc(e,y,t);if(!a.contains(I))throw new K(N.INVALID_ARGUMENT,`Field '${I}' is specified in your field mask but missing from your input data.`);XI(f,I)||f.push(I)}u=new ut(f),h=a.fieldTransforms.filter(y=>u.covers(y.field))}else u=null,h=a.fieldTransforms;return new WI(new st(c),u,h)}function Zf(n,e){if(tp(n=Re(n)))return np("Unsupported field value:",e,n),ep(n,e);if(n instanceof Qf)return function(r,s){if(!Xf(s.dataSource))throw s.Dc(`${r._methodName}() can only be used with update() and set()`);if(!s.path)throw s.Dc(`${r._methodName}() is not currently supported inside arrays`);const i=r._toFieldTransform(s);i&&s.fieldTransforms.push(i)}(n,e),null;if(n===void 0&&e.ignoreUndefinedProperties)return null;if(e.path&&e.fieldMask.push(e.path),n instanceof Array){if(e.settings.arrayElement&&e.dataSource!==4)throw e.Dc("Nested arrays are not supported");return function(r,s){const i=[];let a=0;for(const c of r){let u=Zf(c,s.bc(a));u==null&&(u={nullValue:"NULL_VALUE"}),i.push(u),a++}return{arrayValue:{values:i}}}(n,e)}return function(r,s){if((r=Re(r))===null)return{nullValue:"NULL_VALUE"};if(typeof r=="number")return Cv(s.serializer,r);if(typeof r=="boolean")return{booleanValue:r};if(typeof r=="string")return{stringValue:r};if(r instanceof Date){const i=we.fromDate(r);return{timestampValue:ki(s.serializer,i)}}if(r instanceof we){const i=new we(r.seconds,1e3*Math.floor(r.nanoseconds/1e3));return{timestampValue:ki(s.serializer,i)}}if(r instanceof Et)return{geoPointValue:{latitude:r.latitude,longitude:r.longitude}};if(r instanceof it)return{bytesValue:_f(s.serializer,r._byteString)};if(r instanceof xe){const i=s.databaseId,a=r.firestore._databaseId;if(!a.isEqual(i))throw s.Dc(`Document reference is for database ${a.projectId}/${a.database} but should be for database ${i.projectId}/${i.database}`);return{referenceValue:Ja(r.firestore._databaseId||s.databaseId,r._key.path)}}if(r instanceof ft)return function(a,c){const u=a instanceof ft?a.toArray():a;return{mapValue:{fields:{[Wd]:{stringValue:Gd},[Ii]:{arrayValue:{values:u.map(f=>{if(typeof f!="number")throw c.Dc("VectorValues must only contain numeric values.");return Wa(c.serializer,f)})}}}}}}(r,s);if(bf(r))return r._toProto(s.serializer);throw s.Dc(`Unsupported field value: ${Ua(r)}`)}(n,e)}function ep(n,e){const t={};return $d(n)?e.path&&e.path.length>0&&e.fieldMask.push(e.path):xn(n,(r,s)=>{const i=Zf(s,e.yc(r));i!=null&&(t[r]=i)}),{mapValue:{fields:t}}}function tp(n){return!(typeof n!="object"||n===null||n instanceof Array||n instanceof Date||n instanceof we||n instanceof Et||n instanceof it||n instanceof xe||n instanceof Qf||n instanceof ft||bf(n))}function np(n,e,t){if(!tp(t)||!Fd(t)){const r=Ua(t);throw r==="an object"?e.Dc(n+" a custom object"):e.Dc(n+" "+r)}}function fc(n,e,t){if((e=Re(e))instanceof Yf)return e._internalPath;if(typeof e=="string")return QI(n,e);throw Di("Field path arguments must be of type string or ",n,!1,void 0,t)}const YI=new RegExp("[~\\*/\\[\\]]");function QI(n,e,t){if(e.search(YI)>=0)throw Di(`Invalid field path (${e}). Paths must not contain '~', '*', '/', '[', or ']'`,n,!1,void 0,t);try{return new Yf(...e.split("."))._internalPath}catch{throw Di(`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`,n,!1,void 0,t)}}function Di(n,e,t,r,s){const i=r&&!r.isEmpty(),a=s!==void 0;let c=`Function ${e}() called with invalid data`;t&&(c+=" (via `toFirestore()`)"),c+=". ";let u="";return(i||a)&&(u+=" (found",i&&(u+=` in field ${r}`),a&&(u+=` in document ${s}`),u+=")"),new K(N.INVALID_ARGUMENT,c+n+u)}function XI(n,e){return n.some(t=>t.isEqual(e))}/**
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
 */class ZI{convertValue(e,t="none"){switch(fn(e)){case 0:return null;case 1:return e.booleanValue;case 2:return be(e.integerValue||e.doubleValue);case 3:return this.convertTimestamp(e.timestampValue);case 4:return this.convertServerTimestamp(e,t);case 5:return e.stringValue;case 6:return this.convertBytes(dn(e.bytesValue));case 7:return this.convertReference(e.referenceValue);case 8:return this.convertGeoPoint(e.geoPointValue);case 9:return this.convertArray(e.arrayValue,t);case 11:return this.convertObject(e.mapValue,t);case 10:return this.convertVectorValue(e.mapValue);default:throw X(62114,{value:e})}}convertObject(e,t){return this.convertObjectMap(e.fields,t)}convertObjectMap(e,t="none"){const r={};return xn(e,(s,i)=>{r[s]=this.convertValue(i,t)}),r}convertVectorValue(e){const t=e.fields?.[Ii].arrayValue?.values?.map(r=>be(r.doubleValue));return new ft(t)}convertGeoPoint(e){return new Et(be(e.latitude),be(e.longitude))}convertArray(e,t){return(e.values||[]).map(r=>this.convertValue(r,t))}convertServerTimestamp(e,t){switch(t){case"previous":const r=Gi(e);return r==null?null:this.convertValue(r,t);case"estimate":return this.convertTimestamp(ls(e));default:return null}}convertTimestamp(e){const t=hn(e);return new we(t.seconds,t.nanos)}convertDocumentKey(e,t){const r=Ie.fromString(e);fe(Sf(r),9688,{name:e});const s=new us(r.get(1),r.get(3)),i=new Y(r.popFirst(5));return s.isEqual(t)||xt(`Document ${i} contains a document reference within a different database (${s.projectId}/${s.database}) which is not supported. It will be treated as a reference in the current database (${t.projectId}/${t.database}) instead.`),i}}/**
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
 */class eT extends ZI{constructor(e){super(),this.firestore=e}convertBytes(e){return new it(e)}convertReference(e){const t=this.convertDocumentKey(e,this.firestore._databaseId);return new xe(this.firestore,null,t)}}const Yu="@firebase/firestore",Qu="4.14.1";/**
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
 */class rp{constructor(e,t,r,s,i){this._firestore=e,this._userDataWriter=t,this._key=r,this._document=s,this._converter=i}get id(){return this._key.path.lastSegment()}get ref(){return new xe(this._firestore,this._converter,this._key)}exists(){return this._document!==null}data(){if(this._document){if(this._converter){const e=new tT(this._firestore,this._userDataWriter,this._key,this._document,null);return this._converter.fromFirestore(e)}return this._userDataWriter.convertValue(this._document.data.value)}}_fieldsProto(){return this._document?.data.clone().value.mapValue.fields??void 0}get(e){if(this._document){const t=this._document.data.field(fc("DocumentSnapshot.get",e));if(t!==null)return this._userDataWriter.convertValue(t)}}}class tT extends rp{data(){return super.data()}}function nT(n,e,t){let r;return r=n?t&&(t.merge||t.mergeFields)?n.toFirestore(e,t):n.toFirestore(e):e,r}class Wr{constructor(e,t){this.hasPendingWrites=e,this.fromCache=t}isEqual(e){return this.hasPendingWrites===e.hasPendingWrites&&this.fromCache===e.fromCache}}class Dn extends rp{constructor(e,t,r,s,i,a){super(e,t,r,s,a),this._firestore=e,this._firestoreImpl=e,this.metadata=i}exists(){return super.exists()}data(e={}){if(this._document){if(this._converter){const t=new ai(this._firestore,this._userDataWriter,this._key,this._document,this.metadata,null);return this._converter.fromFirestore(t,e)}return this._userDataWriter.convertValue(this._document.data.value,e.serverTimestamps)}}get(e,t={}){if(this._document){const r=this._document.data.field(fc("DocumentSnapshot.get",e));if(r!==null)return this._userDataWriter.convertValue(r,t.serverTimestamps)}}toJSON(){if(this.metadata.hasPendingWrites)throw new K(N.FAILED_PRECONDITION,"DocumentSnapshot.toJSON() attempted to serialize a document with pending writes. Await waitForPendingWrites() before invoking toJSON().");const e=this._document,t={};return t.type=Dn._jsonSchemaVersion,t.bundle="",t.bundleSource="DocumentSnapshot",t.bundleName=this._key.toString(),!e||!e.isValidDocument()||!e.isFoundDocument()?t:(this._userDataWriter.convertObjectMap(e.data.value.mapValue.fields,"previous"),t.bundle=(this._firestore,this.ref.path,"NOT SUPPORTED"),t)}}Dn._jsonSchemaVersion="firestore/documentSnapshot/1.0",Dn._jsonSchema={type:ke("string",Dn._jsonSchemaVersion),bundleSource:ke("string","DocumentSnapshot"),bundleName:ke("string"),bundle:ke("string")};class ai extends Dn{data(e={}){return super.data(e)}}class es{constructor(e,t,r,s){this._firestore=e,this._userDataWriter=t,this._snapshot=s,this.metadata=new Wr(s.hasPendingWrites,s.fromCache),this.query=r}get docs(){const e=[];return this.forEach(t=>e.push(t)),e}get size(){return this._snapshot.docs.size}get empty(){return this.size===0}forEach(e,t){this._snapshot.docs.forEach(r=>{e.call(t,new ai(this._firestore,this._userDataWriter,r.key,r,new Wr(this._snapshot.mutatedKeys.has(r.key),this._snapshot.fromCache),this.query.converter))})}docChanges(e={}){const t=!!e.includeMetadataChanges;if(t&&this._snapshot.excludesMetadataChanges)throw new K(N.INVALID_ARGUMENT,"To include metadata changes with your document changes, you must also pass { includeMetadataChanges:true } to onSnapshot().");return this._cachedChanges&&this._cachedChangesIncludeMetadataChanges===t||(this._cachedChanges=function(s,i){if(s._snapshot.oldDocs.isEmpty()){let a=0;return s._snapshot.docChanges.map(c=>{const u=new ai(s._firestore,s._userDataWriter,c.doc.key,c.doc,new Wr(s._snapshot.mutatedKeys.has(c.doc.key),s._snapshot.fromCache),s.query.converter);return c.doc,{type:"added",doc:u,oldIndex:-1,newIndex:a++}})}{let a=s._snapshot.oldDocs;return s._snapshot.docChanges.filter(c=>i||c.type!==3).map(c=>{const u=new ai(s._firestore,s._userDataWriter,c.doc.key,c.doc,new Wr(s._snapshot.mutatedKeys.has(c.doc.key),s._snapshot.fromCache),s.query.converter);let h=-1,f=-1;return c.type!==0&&(h=a.indexOf(c.doc.key),a=a.delete(c.doc.key)),c.type!==1&&(a=a.add(c.doc),f=a.indexOf(c.doc.key)),{type:rT(c.type),doc:u,oldIndex:h,newIndex:f}})}}(this,t),this._cachedChangesIncludeMetadataChanges=t),this._cachedChanges}toJSON(){if(this.metadata.hasPendingWrites)throw new K(N.FAILED_PRECONDITION,"QuerySnapshot.toJSON() attempted to serialize a document with pending writes. Await waitForPendingWrites() before invoking toJSON().");const e={};e.type=es._jsonSchemaVersion,e.bundleSource="QuerySnapshot",e.bundleName=Fa.newId(),this._firestore._databaseId.database,this._firestore._databaseId.projectId;const t=[],r=[],s=[];return this.docs.forEach(i=>{i._document!==null&&(t.push(i._document),r.push(this._userDataWriter.convertObjectMap(i._document.data.value.mapValue.fields,"previous")),s.push(i.ref.path))}),e.bundle=(this._firestore,this.query._query,e.bundleName,"NOT SUPPORTED"),e}}function rT(n){switch(n){case 0:return"added";case 2:case 3:return"modified";case 1:return"removed";default:return X(61501,{type:n})}}/**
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
 */es._jsonSchemaVersion="firestore/querySnapshot/1.0",es._jsonSchema={type:ke("string",es._jsonSchemaVersion),bundleSource:ke("string","QuerySnapshot"),bundleName:ke("string"),bundle:ke("string")};/**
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
 */function p1(n){n=as(n,xe);const e=as(n.firestore,hc),t=Jf(e);return FI(t,n._key).then(r=>iT(e,n,r))}function m1(n,e,t){n=as(n,xe);const r=as(n.firestore,hc),s=nT(n.converter,e,t),i=KI(r);return sT(r,[JI(i,"setDoc",n._key,s,n.converter!==null,t).toMutation(n._key,Ot.none())])}function sT(n,e){const t=Jf(n);return UI(t,e)}function iT(n,e,t){const r=t.docs.get(e._key),s=new eT(n);return new Dn(n,s,e._key,r,new Wr(t.hasPendingWrites,t.fromCache),e.converter)}(function(e,t=!0){Ow(Ln),et(new Qe("firestore",(r,{instanceIdentifier:s,options:i})=>{const a=r.getProvider("app").getImmediate(),c=new hc(new xw(r.getProvider("auth-internal")),new $w(a,r.getProvider("app-check-internal")),sv(a,s),a);return i={useFetchStreams:t,...i},c._setSettings(i),c},"PUBLIC").setMultipleInstances(!0)),$e(Yu,Qu,e),$e(Yu,Qu,"esm2020")})();const sp="@firebase/installations",pc="0.6.22";/**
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
 */const ip=1e4,op=`w:${pc}`,ap="FIS_v2",oT="https://firebaseinstallations.googleapis.com/v1",aT=60*60*1e3,cT="installations",lT="Installations";/**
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
 */const uT={"missing-app-config-values":'Missing App configuration value: "{$valueName}"',"not-registered":"Firebase Installation is not registered.","installation-not-found":"Firebase Installation not found.","request-failed":'{$requestName} request failed with error "{$serverCode} {$serverStatus}: {$serverMessage}"',"app-offline":"Could not process request. Application offline.","delete-pending-registration":"Can't delete installation while there is a pending registration request."},Mn=new _n(cT,lT,uT);function cp(n){return n instanceof at&&n.code.includes("request-failed")}/**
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
 */function lp({projectId:n}){return`${oT}/projects/${n}/installations`}function up(n){return{token:n.token,requestStatus:2,expiresIn:dT(n.expiresIn),creationTime:Date.now()}}async function hp(n,e){const r=(await e.json()).error;return Mn.create("request-failed",{requestName:n,serverCode:r.code,serverMessage:r.message,serverStatus:r.status})}function dp({apiKey:n}){return new Headers({"Content-Type":"application/json",Accept:"application/json","x-goog-api-key":n})}function hT(n,{refreshToken:e}){const t=dp(n);return t.append("Authorization",fT(e)),t}async function fp(n){const e=await n();return e.status>=500&&e.status<600?n():e}function dT(n){return Number(n.replace("s","000"))}function fT(n){return`${ap} ${n}`}/**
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
 */async function pT({appConfig:n,heartbeatServiceProvider:e},{fid:t}){const r=lp(n),s=dp(n),i=e.getImmediate({optional:!0});if(i){const h=await i.getHeartbeatsHeader();h&&s.append("x-firebase-client",h)}const a={fid:t,authVersion:ap,appId:n.appId,sdkVersion:op},c={method:"POST",headers:s,body:JSON.stringify(a)},u=await fp(()=>fetch(r,c));if(u.ok){const h=await u.json();return{fid:h.fid||t,registrationStatus:2,refreshToken:h.refreshToken,authToken:up(h.authToken)}}else throw await hp("Create Installation",u)}/**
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
 */function pp(n){return new Promise(e=>{setTimeout(e,n)})}/**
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
 */function mT(n){return btoa(String.fromCharCode(...n)).replace(/\+/g,"-").replace(/\//g,"_")}/**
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
 */const gT=/^[cdef][\w-]{21}$/,ya="";function yT(){try{const n=new Uint8Array(17);(self.crypto||self.msCrypto).getRandomValues(n),n[0]=112+n[0]%16;const t=_T(n);return gT.test(t)?t:ya}catch{return ya}}function _T(n){return mT(n).substr(0,22)}/**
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
 */function no(n){return`${n.appName}!${n.appId}`}/**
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
 */const mp=new Map;function gp(n,e){const t=no(n);yp(t,e),wT(t,e)}function yp(n,e){const t=mp.get(n);if(t)for(const r of t)r(e)}function wT(n,e){const t=vT();t&&t.postMessage({key:n,fid:e}),ET()}let Pn=null;function vT(){return!Pn&&"BroadcastChannel"in self&&(Pn=new BroadcastChannel("[Firebase] FID Change"),Pn.onmessage=n=>{yp(n.data.key,n.data.fid)}),Pn}function ET(){mp.size===0&&Pn&&(Pn.close(),Pn=null)}/**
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
 */const IT="firebase-installations-database",TT=1,Vn="firebase-installations-store";let Vo=null;function mc(){return Vo||(Vo=Wh(IT,TT,{upgrade:(n,e)=>{switch(e){case 0:n.createObjectStore(Vn)}}})),Vo}async function Ni(n,e){const t=no(n),s=(await mc()).transaction(Vn,"readwrite"),i=s.objectStore(Vn),a=await i.get(t);return await i.put(e,t),await s.done,(!a||a.fid!==e.fid)&&gp(n,e.fid),e}async function _p(n){const e=no(n),r=(await mc()).transaction(Vn,"readwrite");await r.objectStore(Vn).delete(e),await r.done}async function ro(n,e){const t=no(n),s=(await mc()).transaction(Vn,"readwrite"),i=s.objectStore(Vn),a=await i.get(t),c=e(a);return c===void 0?await i.delete(t):await i.put(c,t),await s.done,c&&(!a||a.fid!==c.fid)&&gp(n,c.fid),c}/**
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
 */async function gc(n){let e;const t=await ro(n.appConfig,r=>{const s=ST(r),i=bT(n,s);return e=i.registrationPromise,i.installationEntry});return t.fid===ya?{installationEntry:await e}:{installationEntry:t,registrationPromise:e}}function ST(n){const e=n||{fid:yT(),registrationStatus:0};return wp(e)}function bT(n,e){if(e.registrationStatus===0){if(!navigator.onLine){const s=Promise.reject(Mn.create("app-offline"));return{installationEntry:e,registrationPromise:s}}const t={fid:e.fid,registrationStatus:1,registrationTime:Date.now()},r=AT(n,t);return{installationEntry:t,registrationPromise:r}}else return e.registrationStatus===1?{installationEntry:e,registrationPromise:kT(n)}:{installationEntry:e}}async function AT(n,e){try{const t=await pT(n,e);return Ni(n.appConfig,t)}catch(t){throw cp(t)&&t.customData.serverCode===409?await _p(n.appConfig):await Ni(n.appConfig,{fid:e.fid,registrationStatus:0}),t}}async function kT(n){let e=await Xu(n.appConfig);for(;e.registrationStatus===1;)await pp(100),e=await Xu(n.appConfig);if(e.registrationStatus===0){const{installationEntry:t,registrationPromise:r}=await gc(n);return r||t}return e}function Xu(n){return ro(n,e=>{if(!e)throw Mn.create("installation-not-found");return wp(e)})}function wp(n){return RT(n)?{fid:n.fid,registrationStatus:0}:n}function RT(n){return n.registrationStatus===1&&n.registrationTime+ip<Date.now()}/**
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
 */async function CT({appConfig:n,heartbeatServiceProvider:e},t){const r=PT(n,t),s=hT(n,t),i=e.getImmediate({optional:!0});if(i){const h=await i.getHeartbeatsHeader();h&&s.append("x-firebase-client",h)}const a={installation:{sdkVersion:op,appId:n.appId}},c={method:"POST",headers:s,body:JSON.stringify(a)},u=await fp(()=>fetch(r,c));if(u.ok){const h=await u.json();return up(h)}else throw await hp("Generate Auth Token",u)}function PT(n,{fid:e}){return`${lp(n)}/${e}/authTokens:generate`}/**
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
 */async function yc(n,e=!1){let t;const r=await ro(n.appConfig,i=>{if(!vp(i))throw Mn.create("not-registered");const a=i.authToken;if(!e&&OT(a))return i;if(a.requestStatus===1)return t=DT(n,e),i;{if(!navigator.onLine)throw Mn.create("app-offline");const c=VT(i);return t=NT(n,c),c}});return t?await t:r.authToken}async function DT(n,e){let t=await Zu(n.appConfig);for(;t.authToken.requestStatus===1;)await pp(100),t=await Zu(n.appConfig);const r=t.authToken;return r.requestStatus===0?yc(n,e):r}function Zu(n){return ro(n,e=>{if(!vp(e))throw Mn.create("not-registered");const t=e.authToken;return LT(t)?{...e,authToken:{requestStatus:0}}:e})}async function NT(n,e){try{const t=await CT(n,e),r={...e,authToken:t};return await Ni(n.appConfig,r),t}catch(t){if(cp(t)&&(t.customData.serverCode===401||t.customData.serverCode===404))await _p(n.appConfig);else{const r={...e,authToken:{requestStatus:0}};await Ni(n.appConfig,r)}throw t}}function vp(n){return n!==void 0&&n.registrationStatus===2}function OT(n){return n.requestStatus===2&&!MT(n)}function MT(n){const e=Date.now();return e<n.creationTime||n.creationTime+n.expiresIn<e+aT}function VT(n){const e={requestStatus:1,requestTime:Date.now()};return{...n,authToken:e}}function LT(n){return n.requestStatus===1&&n.requestTime+ip<Date.now()}/**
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
 */async function xT(n){const e=n,{installationEntry:t,registrationPromise:r}=await gc(e);return r?r.catch(console.error):yc(e).catch(console.error),t.fid}/**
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
 */async function FT(n,e=!1){const t=n;return await UT(t),(await yc(t,e)).token}async function UT(n){const{registrationPromise:e}=await gc(n);e&&await e}/**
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
 */function $T(n){if(!n||!n.options)throw Lo("App Configuration");if(!n.name)throw Lo("App Name");const e=["projectId","apiKey","appId"];for(const t of e)if(!n.options[t])throw Lo(t);return{appName:n.name,projectId:n.options.projectId,apiKey:n.options.apiKey,appId:n.options.appId}}function Lo(n){return Mn.create("missing-app-config-values",{valueName:n})}/**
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
 */const Ep="installations",BT="installations-internal",zT=n=>{const e=n.getProvider("app").getImmediate(),t=$T(e),r=Ut(e,"heartbeat");return{app:e,appConfig:t,heartbeatServiceProvider:r,_delete:()=>Promise.resolve()}},jT=n=>{const e=n.getProvider("app").getImmediate(),t=Ut(e,Ep).getImmediate();return{getId:()=>xT(t),getToken:s=>FT(t,s)}};function qT(){et(new Qe(Ep,zT,"PUBLIC")),et(new Qe(BT,jT,"PRIVATE"))}qT();$e(sp,pc);$e(sp,pc,"esm2020");/**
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
 */const Oi="analytics",HT="firebase_id",WT="origin",GT=60*1e3,KT="https://firebase.googleapis.com/v1alpha/projects/-/apps/{app-id}/webConfig",_c="https://www.googletagmanager.com/gtag/js";/**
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
 */const Ye=new ws("@firebase/analytics");/**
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
 */const JT={"already-exists":"A Firebase Analytics instance with the appId {$id}  already exists. Only one Firebase Analytics instance can be created for each appId.","already-initialized":"initializeAnalytics() cannot be called again with different options than those it was initially called with. It can be called again with the same options to return the existing instance, or getAnalytics() can be used to get a reference to the already-initialized instance.","already-initialized-settings":"Firebase Analytics has already been initialized.settings() must be called before initializing any Analytics instanceor it will have no effect.","interop-component-reg-failed":"Firebase Analytics Interop Component failed to instantiate: {$reason}","invalid-analytics-context":"Firebase Analytics is not supported in this environment. Wrap initialization of analytics in analytics.isSupported() to prevent initialization in unsupported environments. Details: {$errorInfo}","indexeddb-unavailable":"IndexedDB unavailable or restricted in this environment. Wrap initialization of analytics in analytics.isSupported() to prevent initialization in unsupported environments. Details: {$errorInfo}","fetch-throttle":"The config fetch request timed out while in an exponential backoff state. Unix timestamp in milliseconds when fetch request throttling ends: {$throttleEndTimeMillis}.","config-fetch-failed":"Dynamic config fetch failed: [{$httpStatus}] {$responseMessage}","no-api-key":'The "apiKey" field is empty in the local Firebase config. Firebase Analytics requires this field tocontain a valid API key.',"no-app-id":'The "appId" field is empty in the local Firebase config. Firebase Analytics requires this field tocontain a valid app ID.',"no-client-id":'The "client_id" field is empty.',"invalid-gtag-resource":"Trusted Types detected an invalid gtag resource: {$gtagURL}."},nt=new _n("analytics","Analytics",JT);/**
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
 */function YT(n){if(!n.startsWith(_c)){const e=nt.create("invalid-gtag-resource",{gtagURL:n});return Ye.warn(e.message),""}return n}function Ip(n){return Promise.all(n.map(e=>e.catch(t=>t)))}function QT(n,e){let t;return window.trustedTypes&&(t=window.trustedTypes.createPolicy(n,e)),t}function XT(n,e){const t=QT("firebase-js-sdk-policy",{createScriptURL:YT}),r=document.createElement("script"),s=`${_c}?l=${n}&id=${e}`;r.src=t?t?.createScriptURL(s):s,r.async=!0,document.head.appendChild(r)}function ZT(n){let e=[];return Array.isArray(window[n])?e=window[n]:window[n]=e,e}async function eS(n,e,t,r,s,i){const a=r[s];try{if(a)await e[a];else{const u=(await Ip(t)).find(h=>h.measurementId===s);u&&await e[u.appId]}}catch(c){Ye.error(c)}n("config",s,i)}async function tS(n,e,t,r,s){try{let i=[];if(s&&s.send_to){let a=s.send_to;Array.isArray(a)||(a=[a]);const c=await Ip(t);for(const u of a){const h=c.find(y=>y.measurementId===u),f=h&&e[h.appId];if(f)i.push(f);else{i=[];break}}}i.length===0&&(i=Object.values(e)),await Promise.all(i),n("event",r,s||{})}catch(i){Ye.error(i)}}function nS(n,e,t,r){async function s(i,...a){try{if(i==="event"){const[c,u]=a;await tS(n,e,t,c,u)}else if(i==="config"){const[c,u]=a;await eS(n,e,t,r,c,u)}else if(i==="consent"){const[c,u]=a;n("consent",c,u)}else if(i==="get"){const[c,u,h]=a;n("get",c,u,h)}else if(i==="set"){const[c]=a;n("set",c)}else n(i,...a)}catch(c){Ye.error(c)}}return s}function rS(n,e,t,r,s){let i=function(...a){window[r].push(arguments)};return window[s]&&typeof window[s]=="function"&&(i=window[s]),window[s]=nS(i,n,e,t),{gtagCore:i,wrappedGtag:window[s]}}function sS(n){const e=window.document.getElementsByTagName("script");for(const t of Object.values(e))if(t.src&&t.src.includes(_c)&&t.src.includes(n))return t;return null}/**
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
 */const iS=30,oS=1e3;class aS{constructor(e={},t=oS){this.throttleMetadata=e,this.intervalMillis=t}getThrottleMetadata(e){return this.throttleMetadata[e]}setThrottleMetadata(e,t){this.throttleMetadata[e]=t}deleteThrottleMetadata(e){delete this.throttleMetadata[e]}}const Tp=new aS;function cS(n){return new Headers({Accept:"application/json","x-goog-api-key":n})}async function lS(n){const{appId:e,apiKey:t}=n,r={method:"GET",headers:cS(t)},s=KT.replace("{app-id}",e),i=await fetch(s,r);if(i.status!==200&&i.status!==304){let a="";try{const c=await i.json();c.error?.message&&(a=c.error.message)}catch{}throw nt.create("config-fetch-failed",{httpStatus:i.status,responseMessage:a})}return i.json()}async function uS(n,e=Tp,t){const{appId:r,apiKey:s,measurementId:i}=n.options;if(!r)throw nt.create("no-app-id");if(!s){if(i)return{measurementId:i,appId:r};throw nt.create("no-api-key")}const a=e.getThrottleMetadata(r)||{backoffCount:0,throttleEndTimeMillis:Date.now()},c=new fS;return setTimeout(async()=>{c.abort()},GT),Sp({appId:r,apiKey:s,measurementId:i},a,c,e)}async function Sp(n,{throttleEndTimeMillis:e,backoffCount:t},r,s=Tp){const{appId:i,measurementId:a}=n;try{await hS(r,e)}catch(c){if(a)return Ye.warn(`Timed out fetching this Firebase app's measurement ID from the server. Falling back to the measurement ID ${a} provided in the "measurementId" field in the local Firebase config. [${c?.message}]`),{appId:i,measurementId:a};throw c}try{const c=await lS(n);return s.deleteThrottleMetadata(i),c}catch(c){const u=c;if(!dS(u)){if(s.deleteThrottleMetadata(i),a)return Ye.warn(`Failed to fetch this Firebase app's measurement ID from the server. Falling back to the measurement ID ${a} provided in the "measurementId" field in the local Firebase config. [${u?.message}]`),{appId:i,measurementId:a};throw c}const h=Number(u?.customData?.httpStatus)===503?Ho(t,s.intervalMillis,iS):Ho(t,s.intervalMillis),f={throttleEndTimeMillis:Date.now()+h,backoffCount:t+1};return s.setThrottleMetadata(i,f),Ye.debug(`Calling attemptFetch again in ${h} millis`),Sp(n,f,r,s)}}function hS(n,e){return new Promise((t,r)=>{const s=Math.max(e-Date.now(),0),i=setTimeout(t,s);n.addEventListener(()=>{clearTimeout(i),r(nt.create("fetch-throttle",{throttleEndTimeMillis:e}))})})}function dS(n){if(!(n instanceof at)||!n.customData)return!1;const e=Number(n.customData.httpStatus);return e===429||e===500||e===503||e===504}class fS{constructor(){this.listeners=[]}addEventListener(e){this.listeners.push(e)}abort(){this.listeners.forEach(e=>e())}}async function pS(n,e,t,r,s){if(s&&s.global){n("event",t,r);return}else{const i=await e,a={...r,send_to:i};n("event",t,a)}}async function mS(n,e,t,r){if(r&&r.global){const s={};for(const i of Object.keys(t))s[`user_properties.${i}`]=t[i];return n("set",s),Promise.resolve()}else{const s=await e;n("config",s,{update:!0,user_properties:t})}}/**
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
 */async function gS(){if(Bi())try{await zh()}catch(n){return Ye.warn(nt.create("indexeddb-unavailable",{errorInfo:n?.toString()}).message),!1}else return Ye.warn(nt.create("indexeddb-unavailable",{errorInfo:"IndexedDB is not available in this environment."}).message),!1;return!0}async function yS(n,e,t,r,s,i,a){const c=uS(n);c.then(I=>{t[I.measurementId]=I.appId,n.options.measurementId&&I.measurementId!==n.options.measurementId&&Ye.warn(`The measurement ID in the local Firebase config (${n.options.measurementId}) does not match the measurement ID fetched from the server (${I.measurementId}). To ensure analytics events are always sent to the correct Analytics property, update the measurement ID field in the local config or remove it from the local config.`)}).catch(I=>Ye.error(I)),e.push(c);const u=gS().then(I=>{if(I)return r.getId()}),[h,f]=await Promise.all([c,u]);sS(i)||XT(i,h.measurementId),s("js",new Date);const y=a?.config??{};return y[WT]="firebase",y.update=!0,f!=null&&(y[HT]=f),s("config",h.measurementId,y),h.measurementId}/**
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
 */class _S{constructor(e){this.app=e}_delete(){return delete sr[this.app.options.appId],Promise.resolve()}}let sr={},eh=[];const th={};let xo="dataLayer",wS="gtag",nh,wc,rh=!1;function vS(){const n=[];if(Bh()&&n.push("This is a browser extension environment."),Ym()||n.push("Cookies are not available."),n.length>0){const e=n.map((r,s)=>`(${s+1}) ${r}`).join(" "),t=nt.create("invalid-analytics-context",{errorInfo:e});Ye.warn(t.message)}}function ES(n,e,t){vS();const r=n.options.appId;if(!r)throw nt.create("no-app-id");if(!n.options.apiKey)if(n.options.measurementId)Ye.warn(`The "apiKey" field is empty in the local Firebase config. This is needed to fetch the latest measurement ID for this Firebase app. Falling back to the measurement ID ${n.options.measurementId} provided in the "measurementId" field in the local Firebase config.`);else throw nt.create("no-api-key");if(sr[r]!=null)throw nt.create("already-exists",{id:r});if(!rh){ZT(xo);const{wrappedGtag:i,gtagCore:a}=rS(sr,eh,th,xo,wS);wc=i,nh=a,rh=!0}return sr[r]=yS(n,eh,th,e,nh,xo,t),new _S(n)}function IS(n=vs()){n=Re(n);const e=Ut(n,Oi);return e.isInitialized()?e.getImmediate():TS(n)}function TS(n,e={}){const t=Ut(n,Oi);if(t.isInitialized()){const s=t.getImmediate();if(cn(e,t.getOptions()))return s;throw nt.create("already-initialized")}return t.initialize({options:e})}function SS(n,e,t){n=Re(n),mS(wc,sr[n.app.options.appId],e,t).catch(r=>Ye.error(r))}function bS(n,e,t,r){n=Re(n),pS(wc,sr[n.app.options.appId],e,t,r).catch(s=>Ye.error(s))}const sh="@firebase/analytics",ih="0.10.22";function AS(){et(new Qe(Oi,(e,{options:t})=>{const r=e.getProvider("app").getImmediate(),s=e.getProvider("installations-internal").getImmediate();return ES(r,s,t)},"PUBLIC")),et(new Qe("analytics-internal",n,"PRIVATE")),$e(sh,ih),$e(sh,ih,"esm2020");function n(e){try{const t=e.getProvider(Oi).getImmediate();return{logEvent:(r,s,i)=>bS(t,r,s,i),setUserProperties:(r,s)=>SS(t,r,s)}}catch(t){throw nt.create("interop-component-reg-failed",{reason:t})}}}AS();/**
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
 */const bp="firebasestorage.googleapis.com",kS="storageBucket",RS=2*60*1e3,CS=10*60*1e3;/**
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
 */class kt extends at{constructor(e,t,r=0){super(Fo(e),`Firebase Storage: ${t} (${Fo(e)})`),this.status_=r,this.customData={serverResponse:null},this._baseMessage=this.message,Object.setPrototypeOf(this,kt.prototype)}get status(){return this.status_}set status(e){this.status_=e}_codeEquals(e){return Fo(e)===this.code}get serverResponse(){return this.customData.serverResponse}set serverResponse(e){this.customData.serverResponse=e,this.customData.serverResponse?this.message=`${this._baseMessage}
${this.customData.serverResponse}`:this.message=this._baseMessage}}var bt;(function(n){n.UNKNOWN="unknown",n.OBJECT_NOT_FOUND="object-not-found",n.BUCKET_NOT_FOUND="bucket-not-found",n.PROJECT_NOT_FOUND="project-not-found",n.QUOTA_EXCEEDED="quota-exceeded",n.UNAUTHENTICATED="unauthenticated",n.UNAUTHORIZED="unauthorized",n.UNAUTHORIZED_APP="unauthorized-app",n.RETRY_LIMIT_EXCEEDED="retry-limit-exceeded",n.INVALID_CHECKSUM="invalid-checksum",n.CANCELED="canceled",n.INVALID_EVENT_NAME="invalid-event-name",n.INVALID_URL="invalid-url",n.INVALID_DEFAULT_BUCKET="invalid-default-bucket",n.NO_DEFAULT_BUCKET="no-default-bucket",n.CANNOT_SLICE_BLOB="cannot-slice-blob",n.SERVER_FILE_WRONG_SIZE="server-file-wrong-size",n.NO_DOWNLOAD_URL="no-download-url",n.INVALID_ARGUMENT="invalid-argument",n.INVALID_ARGUMENT_COUNT="invalid-argument-count",n.APP_DELETED="app-deleted",n.INVALID_ROOT_OPERATION="invalid-root-operation",n.INVALID_FORMAT="invalid-format",n.INTERNAL_ERROR="internal-error",n.UNSUPPORTED_ENVIRONMENT="unsupported-environment"})(bt||(bt={}));function Fo(n){return"storage/"+n}function PS(){const n="An unknown error occurred, please check the error payload for server response.";return new kt(bt.UNKNOWN,n)}function DS(){return new kt(bt.RETRY_LIMIT_EXCEEDED,"Max retry time for operation exceeded, please try again.")}function NS(){return new kt(bt.CANCELED,"User canceled the upload/download.")}function OS(n){return new kt(bt.INVALID_URL,"Invalid URL '"+n+"'.")}function MS(n){return new kt(bt.INVALID_DEFAULT_BUCKET,"Invalid default bucket '"+n+"'.")}function oh(n){return new kt(bt.INVALID_ARGUMENT,n)}function Ap(){return new kt(bt.APP_DELETED,"The Firebase app was deleted.")}function VS(n){return new kt(bt.INVALID_ROOT_OPERATION,"The operation '"+n+"' cannot be performed on a root reference, create a non-root reference using child, such as .child('file.png').")}/**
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
 */class ht{constructor(e,t){this.bucket=e,this.path_=t}get path(){return this.path_}get isRoot(){return this.path.length===0}fullServerUrl(){const e=encodeURIComponent;return"/b/"+e(this.bucket)+"/o/"+e(this.path)}bucketOnlyServerUrl(){return"/b/"+encodeURIComponent(this.bucket)+"/o"}static makeFromBucketSpec(e,t){let r;try{r=ht.makeFromUrl(e,t)}catch{return new ht(e,"")}if(r.path==="")return r;throw MS(e)}static makeFromUrl(e,t){let r=null;const s="([A-Za-z0-9.\\-_]+)";function i(D){D.path.charAt(D.path.length-1)==="/"&&(D.path_=D.path_.slice(0,-1))}const a="(/(.*))?$",c=new RegExp("^gs://"+s+a,"i"),u={bucket:1,path:3};function h(D){D.path_=decodeURIComponent(D.path)}const f="v[A-Za-z0-9_]+",y=t.replace(/[.]/g,"\\."),I="(/([^?#]*).*)?$",A=new RegExp(`^https?://${y}/${f}/b/${s}/o${I}`,"i"),C={bucket:1,path:3},P=t===bp?"(?:storage.googleapis.com|storage.cloud.google.com)":t,S="([^?#]*)",M=new RegExp(`^https?://${P}/${s}/${S}`,"i"),V=[{regex:c,indices:u,postModify:i},{regex:A,indices:C,postModify:h},{regex:M,indices:{bucket:1,path:2},postModify:h}];for(let D=0;D<V.length;D++){const O=V[D],L=O.regex.exec(e);if(L){const _=L[O.indices.bucket];let p=L[O.indices.path];p||(p=""),r=new ht(_,p),O.postModify(r);break}}if(r==null)throw OS(e);return r}}class LS{constructor(e){this.promise_=Promise.reject(e)}getPromise(){return this.promise_}cancel(e=!1){}}/**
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
 */function xS(n,e,t){let r=1,s=null,i=null,a=!1,c=0;function u(){return c===2}let h=!1;function f(...S){h||(h=!0,e.apply(null,S))}function y(S){s=setTimeout(()=>{s=null,n(A,u())},S)}function I(){i&&clearTimeout(i)}function A(S,...M){if(h){I();return}if(S){I(),f.call(null,S,...M);return}if(u()||a){I(),f.call(null,S,...M);return}r<64&&(r*=2);let V;c===1?(c=2,V=0):V=(r+Math.random())*1e3,y(V)}let C=!1;function P(S){C||(C=!0,I(),!h&&(s!==null?(S||(c=2),clearTimeout(s),y(0)):S||(c=1)))}return y(0),i=setTimeout(()=>{a=!0,P(!0)},t),P}function FS(n){n(!1)}/**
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
 */function US(n){return n!==void 0}function ah(n,e,t,r){if(r<e)throw oh(`Invalid value for '${n}'. Expected ${e} or greater.`);if(r>t)throw oh(`Invalid value for '${n}'. Expected ${t} or less.`)}function $S(n){const e=encodeURIComponent;let t="?";for(const r in n)if(n.hasOwnProperty(r)){const s=e(r)+"="+e(n[r]);t=t+s+"&"}return t=t.slice(0,-1),t}var Mi;(function(n){n[n.NO_ERROR=0]="NO_ERROR",n[n.NETWORK_ERROR=1]="NETWORK_ERROR",n[n.ABORT=2]="ABORT"})(Mi||(Mi={}));/**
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
 */function BS(n,e){const t=n>=500&&n<600,s=[408,429].indexOf(n)!==-1,i=e.indexOf(n)!==-1;return t||s||i}/**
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
 */class zS{constructor(e,t,r,s,i,a,c,u,h,f,y,I=!0,A=!1){this.url_=e,this.method_=t,this.headers_=r,this.body_=s,this.successCodes_=i,this.additionalRetryCodes_=a,this.callback_=c,this.errorCallback_=u,this.timeout_=h,this.progressCallback_=f,this.connectionFactory_=y,this.retry=I,this.isUsingEmulator=A,this.pendingConnection_=null,this.backoffId_=null,this.canceled_=!1,this.appDelete_=!1,this.promise_=new Promise((C,P)=>{this.resolve_=C,this.reject_=P,this.start_()})}start_(){const e=(r,s)=>{if(s){r(!1,new Gs(!1,null,!0));return}const i=this.connectionFactory_();this.pendingConnection_=i;const a=c=>{const u=c.loaded,h=c.lengthComputable?c.total:-1;this.progressCallback_!==null&&this.progressCallback_(u,h)};this.progressCallback_!==null&&i.addUploadProgressListener(a),i.send(this.url_,this.method_,this.isUsingEmulator,this.body_,this.headers_).then(()=>{this.progressCallback_!==null&&i.removeUploadProgressListener(a),this.pendingConnection_=null;const c=i.getErrorCode()===Mi.NO_ERROR,u=i.getStatus();if(!c||BS(u,this.additionalRetryCodes_)&&this.retry){const f=i.getErrorCode()===Mi.ABORT;r(!1,new Gs(!1,null,f));return}const h=this.successCodes_.indexOf(u)!==-1;r(!0,new Gs(h,i))})},t=(r,s)=>{const i=this.resolve_,a=this.reject_,c=s.connection;if(s.wasSuccessCode)try{const u=this.callback_(c,c.getResponse());US(u)?i(u):i()}catch(u){a(u)}else if(c!==null){const u=PS();u.serverResponse=c.getErrorText(),this.errorCallback_?a(this.errorCallback_(c,u)):a(u)}else if(s.canceled){const u=this.appDelete_?Ap():NS();a(u)}else{const u=DS();a(u)}};this.canceled_?t(!1,new Gs(!1,null,!0)):this.backoffId_=xS(e,t,this.timeout_)}getPromise(){return this.promise_}cancel(e){this.canceled_=!0,this.appDelete_=e||!1,this.backoffId_!==null&&FS(this.backoffId_),this.pendingConnection_!==null&&this.pendingConnection_.abort()}}class Gs{constructor(e,t,r){this.wasSuccessCode=e,this.connection=t,this.canceled=!!r}}function jS(n,e){e!==null&&e.length>0&&(n.Authorization="Firebase "+e)}function qS(n,e){n["X-Firebase-Storage-Version"]="webjs/"+(e??"AppManager")}function HS(n,e){e&&(n["X-Firebase-GMPID"]=e)}function WS(n,e){e!==null&&(n["X-Firebase-AppCheck"]=e)}function GS(n,e,t,r,s,i,a=!0,c=!1){const u=$S(n.urlParams),h=n.url+u,f=Object.assign({},n.headers);return HS(f,e),jS(f,t),qS(f,i),WS(f,r),new zS(h,n.method,f,n.body,n.successCodes,n.additionalRetryCodes,n.handler,n.errorHandler,n.timeout,n.progressCallback,s,a,c)}/**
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
 */function KS(n){if(n.length===0)return null;const e=n.lastIndexOf("/");return e===-1?"":n.slice(0,e)}function JS(n){const e=n.lastIndexOf("/",n.length-2);return e===-1?n:n.slice(e+1)}/**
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
 */class Vi{constructor(e,t){this._service=e,t instanceof ht?this._location=t:this._location=ht.makeFromUrl(t,e.host)}toString(){return"gs://"+this._location.bucket+"/"+this._location.path}_newRef(e,t){return new Vi(e,t)}get root(){const e=new ht(this._location.bucket,"");return this._newRef(this._service,e)}get bucket(){return this._location.bucket}get fullPath(){return this._location.path}get name(){return JS(this._location.path)}get storage(){return this._service}get parent(){const e=KS(this._location.path);if(e===null)return null;const t=new ht(this._location.bucket,e);return new Vi(this._service,t)}_throwIfRoot(e){if(this._location.path==="")throw VS(e)}}function ch(n,e){const t=e?.[kS];return t==null?null:ht.makeFromBucketSpec(t,n)}class YS{constructor(e,t,r,s,i,a=!1){this.app=e,this._authProvider=t,this._appCheckProvider=r,this._url=s,this._firebaseVersion=i,this._isUsingEmulator=a,this._bucket=null,this._host=bp,this._protocol="https",this._appId=null,this._deleted=!1,this._maxOperationRetryTime=RS,this._maxUploadRetryTime=CS,this._requests=new Set,s!=null?this._bucket=ht.makeFromBucketSpec(s,this._host):this._bucket=ch(this._host,this.app.options)}get host(){return this._host}set host(e){this._host=e,this._url!=null?this._bucket=ht.makeFromBucketSpec(this._url,e):this._bucket=ch(e,this.app.options)}get maxUploadRetryTime(){return this._maxUploadRetryTime}set maxUploadRetryTime(e){ah("time",0,Number.POSITIVE_INFINITY,e),this._maxUploadRetryTime=e}get maxOperationRetryTime(){return this._maxOperationRetryTime}set maxOperationRetryTime(e){ah("time",0,Number.POSITIVE_INFINITY,e),this._maxOperationRetryTime=e}async _getAuthToken(){if(this._overrideAuthToken)return this._overrideAuthToken;const e=this._authProvider.getImmediate({optional:!0});if(e){const t=await e.getToken();if(t!==null)return t.accessToken}return null}async _getAppCheckToken(){if(Je(this.app)&&this.app.settings.appCheckToken)return this.app.settings.appCheckToken;const e=this._appCheckProvider.getImmediate({optional:!0});return e?(await e.getToken()).token:null}_delete(){return this._deleted||(this._deleted=!0,this._requests.forEach(e=>e.cancel()),this._requests.clear()),Promise.resolve()}_makeStorageReference(e){return new Vi(this,e)}_makeRequest(e,t,r,s,i=!0){if(this._deleted)return new LS(Ap());{const a=GS(e,this._appId,r,s,t,this._firebaseVersion,i,this._isUsingEmulator);return this._requests.add(a),a.getPromise().then(()=>this._requests.delete(a),()=>this._requests.delete(a)),a}}async makeRequestWithTokens(e,t){const[r,s]=await Promise.all([this._getAuthToken(),this._getAppCheckToken()]);return this._makeRequest(e,t,r,s).getPromise()}}const lh="@firebase/storage",uh="0.14.3";/**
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
 */const QS="storage";function XS(n,{instanceIdentifier:e}){const t=n.getProvider("app").getImmediate(),r=n.getProvider("auth-internal"),s=n.getProvider("app-check-internal");return new YS(t,r,s,e,Ln)}function ZS(){et(new Qe(QS,XS,"PUBLIC").setMultipleInstances(!0)),$e(lh,uh,""),$e(lh,uh,"esm2020")}ZS();/**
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
 */const eb="functions";/**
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
 */class tb{constructor(e,t,r,s){this.app=e,this.auth=null,this.messaging=null,this.appCheck=null,this.serverAppAppCheckToken=null,Je(e)&&e.settings.appCheckToken&&(this.serverAppAppCheckToken=e.settings.appCheckToken),this.auth=t.getImmediate({optional:!0}),this.messaging=r.getImmediate({optional:!0}),this.auth||t.get().then(i=>this.auth=i,()=>{}),this.messaging||r.get().then(i=>this.messaging=i,()=>{}),this.appCheck||s?.get().then(i=>this.appCheck=i,()=>{})}async getAuthToken(){if(this.auth)try{return(await this.auth.getToken())?.accessToken}catch{return}}async getMessagingToken(){if(!(!this.messaging||!("Notification"in self)||Notification.permission!=="granted"))try{return await this.messaging.getToken()}catch{return}}async getAppCheckToken(e){if(this.serverAppAppCheckToken)return this.serverAppAppCheckToken;if(this.appCheck){const t=e?await this.appCheck.getLimitedUseToken():await this.appCheck.getToken();return t.error?null:t.token}return null}async getContext(e){const t=await this.getAuthToken(),r=await this.getMessagingToken(),s=await this.getAppCheckToken(e);return{authToken:t,messagingToken:r,appCheckToken:s}}}/**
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
 */const hh="us-central1";class nb{constructor(e,t,r,s,i=hh,a=(...c)=>fetch(...c)){this.app=e,this.fetchImpl=a,this.emulatorOrigin=null,this.contextProvider=new tb(e,t,r,s),this.cancelAllRequests=new Promise(c=>{this.deleteService=()=>Promise.resolve(c())});try{const c=new URL(i);this.customDomain=c.origin+(c.pathname==="/"?"":c.pathname),this.region=hh}catch{this.customDomain=null,this.region=i}}_delete(){return this.deleteService()}_url(e){const t=this.app.options.projectId;return this.emulatorOrigin!==null?`${this.emulatorOrigin}/${t}/${this.region}/${e}`:this.customDomain!==null?`${this.customDomain}/${e}`:`https://${this.region}-${t}.cloudfunctions.net/${e}`}}const dh="@firebase/functions",fh="0.13.4";/**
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
 */const rb="auth-internal",sb="app-check-internal",ib="messaging-internal";function ob(n){const e=(t,{instanceIdentifier:r})=>{const s=t.getProvider("app").getImmediate(),i=t.getProvider(rb),a=t.getProvider(ib),c=t.getProvider(sb);return new nb(s,i,a,c,r)};et(new Qe(eb,e,"PUBLIC").setMultipleInstances(!0)),$e(dh,fh,n),$e(dh,fh,"esm2020")}ob();/**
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
 */const _a=new Map,kp={activated:!1,tokenObservers:[]},ab={initialized:!1,enabled:!1};function Oe(n){return _a.get(n)||{...kp}}function cb(n,e){return _a.set(n,e),_a.get(n)}function so(){return ab}/**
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
 */const Rp="https://content-firebaseappcheck.googleapis.com/v1",lb="exchangeRecaptchaEnterpriseToken",ub="exchangeDebugToken",ph={RETRIAL_MIN_WAIT:30*1e3,RETRIAL_MAX_WAIT:16*60*1e3},hb=24*60*60*1e3;/**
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
 */class db{constructor(e,t,r,s,i){if(this.operation=e,this.retryPolicy=t,this.getWaitDuration=r,this.lowerBound=s,this.upperBound=i,this.pending=null,this.nextErrorWaitInterval=s,s>i)throw new Error("Proactive refresh lower bound greater than upper bound!")}start(){this.nextErrorWaitInterval=this.lowerBound,this.process(!0).catch(()=>{})}stop(){this.pending&&(this.pending.reject("cancelled"),this.pending=null)}isRunning(){return!!this.pending}async process(e){this.stop();try{this.pending=new rs,this.pending.promise.catch(t=>{}),await fb(this.getNextRun(e)),this.pending.resolve(),await this.pending.promise,this.pending=new rs,this.pending.promise.catch(t=>{}),await this.operation(),this.pending.resolve(),await this.pending.promise,this.process(!0).catch(()=>{})}catch(t){this.retryPolicy(t)?this.process(!1).catch(()=>{}):this.stop()}}getNextRun(e){if(e)return this.nextErrorWaitInterval=this.lowerBound,this.getWaitDuration();{const t=this.nextErrorWaitInterval;return this.nextErrorWaitInterval*=2,this.nextErrorWaitInterval>this.upperBound&&(this.nextErrorWaitInterval=this.upperBound),t}}}function fb(n){return new Promise(e=>{setTimeout(e,n)})}/**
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
 */const pb={"already-initialized":"You have already called initializeAppCheck() for FirebaseApp {$appName} with different options. To avoid this error, call initializeAppCheck() with the same options as when it was originally called. This will return the already initialized instance.","use-before-activation":"App Check is being used before initializeAppCheck() is called for FirebaseApp {$appName}. Call initializeAppCheck() before instantiating other Firebase services.","fetch-network-error":"Fetch failed to connect to a network. Check Internet connection. Original error: {$originalErrorMessage}.","fetch-parse-error":"Fetch client could not parse response. Original error: {$originalErrorMessage}.","fetch-status-error":"Fetch server returned an HTTP error status. HTTP status: {$httpStatus}.","storage-open":"Error thrown when opening storage. Original error: {$originalErrorMessage}.","storage-get":"Error thrown when reading from storage. Original error: {$originalErrorMessage}.","storage-set":"Error thrown when writing to storage. Original error: {$originalErrorMessage}.","recaptcha-error":"ReCAPTCHA error.","initial-throttle":"{$httpStatus} error. Attempts allowed again after {$time}",throttled:"Requests throttled due to previous {$httpStatus} error. Attempts allowed again after {$time}"},Ze=new _n("appCheck","AppCheck",pb);/**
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
 */function mh(n=!1){return n?self.grecaptcha?.enterprise:self.grecaptcha}function vc(n){if(!Oe(n).activated)throw Ze.create("use-before-activation",{appName:n.name})}function Cp(n){const e=Math.round(n/1e3),t=Math.floor(e/(3600*24)),r=Math.floor((e-t*3600*24)/3600),s=Math.floor((e-t*3600*24-r*3600)/60),i=e-t*3600*24-r*3600-s*60;let a="";return t&&(a+=Ks(t)+"d:"),r&&(a+=Ks(r)+"h:"),a+=Ks(s)+"m:"+Ks(i)+"s",a}function Ks(n){return n===0?"00":n>=10?n.toString():"0"+n}/**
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
 */async function Ec({url:n,body:e},t){const r={"Content-Type":"application/json"},s=t.getImmediate({optional:!0});if(s){const y=await s.getHeartbeatsHeader();y&&(r["X-Firebase-Client"]=y)}const i={method:"POST",body:JSON.stringify(e),headers:r};let a;try{a=await fetch(n,i)}catch(y){throw Ze.create("fetch-network-error",{originalErrorMessage:y?.message})}if(a.status!==200)throw Ze.create("fetch-status-error",{httpStatus:a.status});let c;try{c=await a.json()}catch(y){throw Ze.create("fetch-parse-error",{originalErrorMessage:y?.message})}const u=c.ttl.match(/^([\d.]+)(s)$/);if(!u||!u[2]||isNaN(Number(u[1])))throw Ze.create("fetch-parse-error",{originalErrorMessage:`ttl field (timeToLive) is not in standard Protobuf Duration format: ${c.ttl}`});const h=Number(u[1])*1e3,f=Date.now();return{token:c.token,expireTimeMillis:f+h,issuedAtTimeMillis:f}}function mb(n,e){const{projectId:t,appId:r,apiKey:s}=n.options;return{url:`${Rp}/projects/${t}/apps/${r}:${lb}?key=${s}`,body:{recaptcha_enterprise_token:e}}}function Pp(n,e){const{projectId:t,appId:r,apiKey:s}=n.options;return{url:`${Rp}/projects/${t}/apps/${r}:${ub}?key=${s}`,body:{debug_token:e}}}/**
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
 */const gb="firebase-app-check-database",yb=1,ms="firebase-app-check-store",Dp="debug-token";let Js=null;function Np(){return Js||(Js=new Promise((n,e)=>{try{const t=indexedDB.open(gb,yb);t.onsuccess=r=>{n(r.target.result)},t.onerror=r=>{e(Ze.create("storage-open",{originalErrorMessage:r.target.error?.message}))},t.onupgradeneeded=r=>{const s=r.target.result;switch(r.oldVersion){case 0:s.createObjectStore(ms,{keyPath:"compositeKey"})}}}catch(t){e(Ze.create("storage-open",{originalErrorMessage:t?.message}))}}),Js)}function _b(n){return Mp(Vp(n))}function wb(n,e){return Op(Vp(n),e)}function vb(n){return Op(Dp,n)}function Eb(){return Mp(Dp)}async function Op(n,e){const r=(await Np()).transaction(ms,"readwrite"),i=r.objectStore(ms).put({compositeKey:n,value:e});return new Promise((a,c)=>{i.onsuccess=u=>{a()},r.onerror=u=>{c(Ze.create("storage-set",{originalErrorMessage:u.target.error?.message}))}})}async function Mp(n){const t=(await Np()).transaction(ms,"readonly"),s=t.objectStore(ms).get(n);return new Promise((i,a)=>{s.onsuccess=c=>{const u=c.target.result;i(u?u.value:void 0)},t.onerror=c=>{a(Ze.create("storage-get",{originalErrorMessage:c.target.error?.message}))}})}function Vp(n){return`${n.options.appId}-${n.name}`}/**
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
 */const nn=new ws("@firebase/app-check");/**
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
 */async function Ib(n){if(Bi()){let e;try{e=await _b(n)}catch(t){nn.warn(`Failed to read token from IndexedDB. Error: ${t}`)}return e}}function Uo(n,e){return Bi()?wb(n,e).catch(t=>{nn.warn(`Failed to write token to IndexedDB. Error: ${t}`)}):Promise.resolve()}async function Tb(){let n;try{n=await Eb()}catch{}if(n)return n;{const e=crypto.randomUUID();return vb(e).catch(t=>nn.warn(`Failed to persist debug token to IndexedDB. Error: ${t}`)),e}}/**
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
 */function Ic(){return so().enabled}async function Tc(){const n=so();if(n.enabled&&n.token)return n.token.promise;throw Error(`
            Can't get debug token in production mode.
        `)}function Sb(){const n=xh(),e=so();if(e.initialized=!0,typeof n.FIREBASE_APPCHECK_DEBUG_TOKEN!="string"&&n.FIREBASE_APPCHECK_DEBUG_TOKEN!==!0)return;e.enabled=!0;const t=new rs;e.token=t,typeof n.FIREBASE_APPCHECK_DEBUG_TOKEN=="string"?t.resolve(n.FIREBASE_APPCHECK_DEBUG_TOKEN):t.resolve(Tb())}/**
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
 */const bb={error:"UNKNOWN_ERROR"};function Ab(n){return ba.encodeString(JSON.stringify(n),!1)}async function wa(n,e=!1,t=!1){const r=n.app;vc(r);const s=Oe(r);let i=s.token,a;if(i&&!Yn(i)&&(s.token=void 0,i=void 0),!i){const h=await s.cachedTokenPromise;h&&(Yn(h)?i=h:await Uo(r,void 0))}if(!e&&i&&Yn(i))return{token:i.token};let c=!1;if(Ic())try{const h=await Tc();s.exchangeTokenPromise||(s.exchangeTokenPromise=Ec(Pp(r,h),n.heartbeatServiceProvider).finally(()=>{s.exchangeTokenPromise=void 0}),c=!0);const f=await s.exchangeTokenPromise;return await Uo(r,f),s.token=f,{token:f.token}}catch(h){return h.code==="appCheck/throttled"||h.code==="appCheck/initial-throttle"?nn.warn(h.message):t&&nn.error(h),$o(h)}try{s.exchangeTokenPromise||(s.exchangeTokenPromise=s.provider.getToken().finally(()=>{s.exchangeTokenPromise=void 0}),c=!0),i=await Oe(r).exchangeTokenPromise}catch(h){h.code==="appCheck/throttled"||h.code==="appCheck/initial-throttle"?nn.warn(h.message):t&&nn.error(h),a=h}let u;return i?a?Yn(i)?u={token:i.token,internalError:a}:u=$o(a):(u={token:i.token},s.token=i,await Uo(r,i)):u=$o(a),c&&Fp(r,u),u}async function kb(n){const e=n.app;vc(e);const{provider:t}=Oe(e);if(Ic()){const r=await Tc(),{token:s}=await Ec(Pp(e,r),n.heartbeatServiceProvider);return{token:s}}else{const{token:r}=await t.getToken();return{token:r}}}function Lp(n,e,t,r){const{app:s}=n,i=Oe(s),a={next:t,error:r,type:e};if(i.tokenObservers=[...i.tokenObservers,a],i.token&&Yn(i.token)){const c=i.token;Promise.resolve().then(()=>{t({token:c.token}),gh(n)}).catch(()=>{})}i.cachedTokenPromise.then(()=>gh(n))}function xp(n,e){const t=Oe(n),r=t.tokenObservers.filter(s=>s.next!==e);r.length===0&&t.tokenRefresher&&t.tokenRefresher.isRunning()&&t.tokenRefresher.stop(),t.tokenObservers=r}function gh(n){const{app:e}=n,t=Oe(e);let r=t.tokenRefresher;r||(r=Rb(n),t.tokenRefresher=r),!r.isRunning()&&t.isTokenAutoRefreshEnabled&&r.start()}function Rb(n){const{app:e}=n;return new db(async()=>{const t=Oe(e);let r;if(t.token?r=await wa(n,!0):r=await wa(n),r.error)throw r.error;if(r.internalError)throw r.internalError},()=>!0,()=>{const t=Oe(e);if(t.token){let r=t.token.issuedAtTimeMillis+(t.token.expireTimeMillis-t.token.issuedAtTimeMillis)*.5+3e5;const s=t.token.expireTimeMillis-5*60*1e3;return r=Math.min(r,s),Math.max(0,r-Date.now())}else return 0},ph.RETRIAL_MIN_WAIT,ph.RETRIAL_MAX_WAIT)}function Fp(n,e){const t=Oe(n).tokenObservers;for(const r of t)try{r.type==="EXTERNAL"&&e.error!=null?r.error(e.error):r.next(e)}catch{}}function Yn(n){return n.expireTimeMillis-Date.now()>0}function $o(n){return{token:Ab(bb),error:n}}/**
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
 */class Cb{constructor(e,t){this.app=e,this.heartbeatServiceProvider=t}_delete(){const{tokenObservers:e}=Oe(this.app);for(const t of e)xp(this.app,t.next);return Promise.resolve()}}function Pb(n,e){return new Cb(n,e)}function Db(n){return{getToken:e=>wa(n,e),getLimitedUseToken:()=>kb(n),addTokenListener:e=>Lp(n,"INTERNAL",e),removeTokenListener:e=>xp(n.app,e)}}const Nb="@firebase/app-check",Ob="0.11.3",Mb="https://www.google.com/recaptcha/enterprise.js";function Vb(n,e){const t=new rs,r=Oe(n);r.reCAPTCHAState={initialized:t};const s=Lb(n),i=mh(!0);return i?yh(n,e,i,s,t):Ub(()=>{const a=mh(!0);if(!a)throw new Error("no recaptcha");yh(n,e,a,s,t)}),t.promise}function yh(n,e,t,r,s){t.ready(()=>{Fb(n,e,t,r),s.resolve(t)})}function Lb(n){const e=`fire_app_check_${n.name}`,t=document.createElement("div");return t.id=e,t.style.display="none",document.body.appendChild(t),e}async function xb(n){vc(n);const t=await Oe(n).reCAPTCHAState.initialized.promise;return new Promise((r,s)=>{const i=Oe(n).reCAPTCHAState;t.ready(()=>{r(t.execute(i.widgetId,{action:"fire_app_check"}))})})}function Fb(n,e,t,r){const s=t.render(r,{sitekey:e,size:"invisible",callback:()=>{Oe(n).reCAPTCHAState.succeeded=!0},"error-callback":()=>{Oe(n).reCAPTCHAState.succeeded=!1}}),i=Oe(n);i.reCAPTCHAState={...i.reCAPTCHAState,widgetId:s}}function Ub(n){const e=document.createElement("script");e.src=Mb,e.onload=n,document.head.appendChild(e)}class Sc{constructor(e){this._siteKey=e,this._throttleData=null}async getToken(){Bb(this._throttleData);const e=await xb(this._app).catch(r=>{throw Ze.create("recaptcha-error")});if(!Oe(this._app).reCAPTCHAState?.succeeded)throw Ze.create("recaptcha-error");let t;try{t=await Ec(mb(this._app,e),this._heartbeatServiceProvider)}catch(r){throw r.code?.includes("fetch-status-error")?(this._throttleData=$b(Number(r.customData?.httpStatus),this._throttleData),Ze.create("initial-throttle",{time:Cp(this._throttleData.allowRequestsAfter-Date.now()),httpStatus:this._throttleData.httpStatus})):r}return this._throttleData=null,t}initialize(e){this._app=e,this._heartbeatServiceProvider=Ut(e,"heartbeat"),Vb(e,this._siteKey).catch(()=>{})}isEqual(e){return e instanceof Sc?this._siteKey===e._siteKey:!1}}function $b(n,e){if(n===404||n===403)return{backoffCount:1,allowRequestsAfter:Date.now()+hb,httpStatus:n};{const t=e?e.backoffCount:0,r=Ho(t,1e3,2);return{backoffCount:t+1,allowRequestsAfter:Date.now()+r,httpStatus:n}}}function Bb(n){if(n&&Date.now()-n.allowRequestsAfter<=0)throw Ze.create("throttled",{time:Cp(n.allowRequestsAfter-Date.now()),httpStatus:n.httpStatus})}/**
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
 */function zb(n=vs(),e){n=Re(n);const t=Ut(n,"app-check");if(so().initialized||Sb(),Ic()&&Tc().then(s=>{}),t.isInitialized()){const s=t.getImmediate(),i=t.getOptions();if(i.isTokenAutoRefreshEnabled===e.isTokenAutoRefreshEnabled&&i.provider.isEqual(e.provider))return s;throw Ze.create("already-initialized",{appName:n.name})}const r=t.initialize({options:e});return jb(n,e.provider,e.isTokenAutoRefreshEnabled),Oe(n).isTokenAutoRefreshEnabled&&Lp(r,"INTERNAL",()=>{}),r}function jb(n,e,t=!1){const r=cb(n,{...kp});r.activated=!0,r.provider=e,r.cachedTokenPromise=Ib(n).then(s=>(s&&Yn(s)&&(r.token=s,Fp(n,{token:s.token})),s)),r.isTokenAutoRefreshEnabled=t&&n.automaticDataCollectionEnabled,!n.automaticDataCollectionEnabled&&t&&nn.warn("`isTokenAutoRefreshEnabled` is true but `automaticDataCollectionEnabled` was set to false during `initializeApp()`. This blocks automatic token refresh."),r.provider.initialize(n)}const qb="app-check",_h="app-check-internal";function Hb(){et(new Qe(qb,n=>{const e=n.getProvider("app").getImmediate(),t=n.getProvider("heartbeat");return Pb(e,t)},"PUBLIC").setInstantiationMode("EXPLICIT").setInstanceCreatedCallback((n,e,t)=>{n.getProvider(_h).initialize()})),et(new Qe(_h,n=>{const e=n.getProvider("app-check").getImmediate();return Db(e)},"PUBLIC").setInstantiationMode("EXPLICIT")),$e(Nb,Ob)}Hb();const wh={BASE_URL:"/",DEV:!1,MODE:"production",PROD:!0,SSR:!1,VITE_ADSENSE_ID:"your-adsense-id-here",VITE_ANTHROPIC_API_KEY:"your-anthropic-api-key-here",VITE_FIREBASE_API_KEY:"AIzaSyDTEnS905pW-zSEdZ4g8LOJv1DlS3e2GpI",VITE_FIREBASE_APP_ID:"1:841168412781:web:aa33e0526665907ce99f64",VITE_FIREBASE_AUTH_DOMAIN:"icebreaker-6fb93.firebaseapp.com",VITE_FIREBASE_MESSAGING_SENDER_ID:"841168412781",VITE_FIREBASE_PROJECT_ID:"icebreaker-6fb93",VITE_FIREBASE_STORAGE_BUCKET:"icebreaker-6fb93.firebasestorage.app",VITE_GEMINI_API_KEY:"",VITE_GOOGLE_ANALYTICS_ID:"your-google-analytics-id-here",VITE_OPENAI_API_KEY:"your-openai-api-key-here",VITE_PERPLEXITY_API_KEY:"your-perplexity-api-key-here",VITE_REVENUECAT_APPLE_KEY:"appl_your_apple_key_here",VITE_REVENUECAT_GOOGLE_KEY:"goog_your_google_key_here",VITE_STRIPE_LIFETIME_LINK:"https://buy.stripe.com/test/demo",VITE_STRIPE_MONTHLY_LINK:"https://buy.stripe.com/test/demo",VITE_STRIPE_NIRVANA_ANNUAL_LINK:"https://buy.stripe.com/5kQ28jcE8dYbddxcCvgfu04",VITE_STRIPE_NIRVANA_MONTHLY_LINK:"https://buy.stripe.com/14A8wH0VqbQ34H1cCvgfu03",VITE_STRIPE_PORTAL_URL:"https://billing.stripe.com/test/demo",VITE_STRIPE_PUBLISHABLE_KEY:"your-stripe-publishable-key-here",VITE_STRIPE_YEARLY_LINK:"https://buy.stripe.com/test/demo",VITE_STRIPE_ZEN_ANNUAL_LINK:"https://buy.stripe.com/eVqdR17jO9HV1uP8mfgfu01",VITE_STRIPE_ZEN_MONTHLY_LINK:"https://buy.stripe.com/eVq7sD9rW6vJ2yT7ibgfu00",VITE_SUPABASE_ANON_KEY:"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdka3RhdmpoY3Fwa3htZm52bmZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxNzYxNjcsImV4cCI6MjExMjc1MjE2N30.FULAsqu_YmN225r48zcgxzvbrMnBUTX87YNOgUx_S0Q",VITE_SUPABASE_URL:"https://gdktavjhcqpkxmfnvnfp.supabase.co"};Mw("silent");const yt=typeof import.meta<"u"&&wh?wh:{},vh={apiKey:yt.VITE_FIREBASE_API_KEY||"AIzaSyBTZveJffu2Ed33hhU_G025FVMedIKyg28",authDomain:yt.VITE_FIREBASE_AUTH_DOMAIN||"mindwave-binaural-beats.firebaseapp.com",projectId:yt.VITE_FIREBASE_PROJECT_ID||"mindwave-binaural-beats",storageBucket:yt.VITE_FIREBASE_STORAGE_BUCKET||"mindwave-binaural-beats.firebasestorage.app",messagingSenderId:yt.VITE_FIREBASE_MESSAGING_SENDER_ID||"281133643186",appId:yt.VITE_FIREBASE_APP_ID||"1:281133643186:web:f61fb74e2fcf4cc4e660ab",measurementId:yt.VITE_FIREBASE_MEASUREMENT_ID||"G-XZNENWWFQG"};let Hn,ir,Wb,Gb=null;try{if(iy().length?Hn=vs():Hn=Gh(vh),ir=Dw(Hn),Wb=jI(Hn),typeof window<"u"&&typeof document<"u"&&typeof document.getElementsByTagName=="function"&&vh.measurementId&&(Gb=IS(Hn)),typeof window<"u"&&yt.VITE_RECAPTCHA_SITE_KEY){(yt.DEV||window.location.hostname==="localhost")&&(self.FIREBASE_APPCHECK_DEBUG_TOKEN=!0);try{zb(Hn,{provider:new Sc(yt.VITE_RECAPTCHA_SITE_KEY),isTokenAutoRefreshEnabled:!0})}catch{}}}catch{}const Kb="sentaient_passport_v1";async function ci(){try{if(ir?.currentUser&&typeof ir.currentUser.getIdToken=="function"){const n=await ir.currentUser.getIdToken();if(n&&n.startsWith("eyJ"))return n}}catch{}try{if(typeof window<"u"&&window.localStorage){const n=window.localStorage.getItem(Kb);if(n){const e=JSON.parse(n);if(typeof e?.token=="string"&&e.token.startsWith("eyJ"))return e.token}}}catch{}return null}async function Qn(n={}){const e=await ci();return{...n,...e?{Authorization:`Bearer ${e}`}:{}}}const bc="v1",Eh="sentaient_ab_assignment_v1",Ih="sentaient_analytics_visitor_id",Ac=Object.freeze([Object.freeze({id:"off",label:"No Tint (Off)",enabled:!1,rainbow:!0,color:"#60A9FF"}),Object.freeze({id:"rainbow",label:"Rainbow Cycle",enabled:!0,rainbow:!0,color:"#60A9FF"}),Object.freeze({id:"#60A9FF",label:"sentAIent Blue",enabled:!0,rainbow:!1,color:"#60A9FF"}),Object.freeze({id:"#A855F7",label:"Electric Purple",enabled:!0,rainbow:!1,color:"#A855F7"}),Object.freeze({id:"#D8B4FE",label:"Soft Lavender",enabled:!0,rainbow:!1,color:"#D8B4FE"}),Object.freeze({id:"#00E5FF",label:"Cyber Cyan",enabled:!0,rainbow:!1,color:"#00E5FF"}),Object.freeze({id:"#10B981",label:"Emerald",enabled:!0,rainbow:!1,color:"#10B981"}),Object.freeze({id:"#FF5E1A",label:"Solar Orange",enabled:!0,rainbow:!1,color:"#FF5E1A"}),Object.freeze({id:"#FB7185",label:"Coral Rose",enabled:!0,rainbow:!1,color:"#FB7185"}),Object.freeze({id:"#FFD700",label:"Pure Gold",enabled:!0,rainbow:!1,color:"#FFD700"})]),Jb=Object.freeze([0,35,55,150,185,212.5,270,330]),Up=Object.freeze(["paused","cw","ccw"]),Yb=Object.freeze({paused:"Paused (Fixed)",cw:"Clockwise",ccw:"Counterclockwise"}),kc=Object.freeze([Object.freeze({id:"warp:static",mode:"warp",autoScroll:!1,label:"Warp (Static)"}),Object.freeze({id:"warp:cycle",mode:"warp",autoScroll:!0,label:"Warp (Auto-Cycle)"}),Object.freeze({id:"vortex:static",mode:"vortex",autoScroll:!1,label:"Vortex (Static)"}),Object.freeze({id:"vortex:cycle",mode:"vortex",autoScroll:!0,label:"Vortex (Auto-Cycle)"}),Object.freeze({id:"nebula:static",mode:"nebula",autoScroll:!1,label:"Nebula (Static)"}),Object.freeze({id:"nebula:cycle",mode:"nebula",autoScroll:!0,label:"Nebula (Auto-Cycle)"}),Object.freeze({id:"prism:static",mode:"prism",autoScroll:!1,label:"Prism (Static)"}),Object.freeze({id:"prism:cycle",mode:"prism",autoScroll:!0,label:"Prism (Auto-Cycle)"}),Object.freeze({id:"plasma:static",mode:"plasma",autoScroll:!1,label:"Plasma (Static)"}),Object.freeze({id:"plasma:cycle",mode:"plasma",autoScroll:!0,label:"Plasma (Auto-Cycle)"}),Object.freeze({id:"void:static",mode:"void",autoScroll:!1,label:"Void (Static)"})]),Qb=Object.freeze({warp:"Warp",vortex:"Vortex",nebula:"Nebula",prism:"Prism",plasma:"Plasma",void:"Void"}),$p=Object.freeze([4,6,8,12,16]),gs=new Map(Ac.map(n=>[n.id.toLowerCase(),n])),Bp=new Set(Up),Xb=new Set(kc.map(n=>n.mode)),Li=new Map(kc.map(n=>[n.id,n])),zp=new Set($p);function Zb(n){let e=2166136261;const t=String(n??"");for(let r=0;r<t.length;r+=1)e^=t.charCodeAt(r),e=Math.imul(e,16777619);return e>>>0}function Fr(n,e,t){if(!Array.isArray(t)||t.length===0)return null;const r=Zb(`${n}::${e}`)%t.length;return t[r]}function Bo(n="ssr_default"){const e=String(n||"ssr_default"),t=Fr(e,"tint_v1",Ac),r=Fr(e,"rainbow_hue_v1",Jb),s=Fr(e,"ring_v1",Up),i=Fr(e,"bg_v1",kc),a=Fr(e,"tour_pause_v1",$p);return{version:bc,visitorId:e,tint:t.id,tintLabel:t.label,rainbowStartHue:r,ringRotation:s,backgroundMode:i.mode,backgroundAutoScroll:i.autoScroll,backgroundVariant:i.id,backgroundLabel:i.label,autoTourPauseSeconds:a,comboKey:`${t.id} | ${s} | ${i.id}`,assignedAt:new Date().toISOString()}}function e0(){if(typeof window>"u"||!window.localStorage)return"ssr_default";try{let n=window.localStorage.getItem(Ih);return n||(n="v_"+Math.random().toString(36).substring(2,10)+Date.now().toString(36),window.localStorage.setItem(Ih,n)),n}catch{return"v_temp_"+Date.now().toString(36)}}function Th(n){if(typeof window>"u"||!window.location?.search)return{assignment:n,overridden:!1,resetRequested:!1};try{const e=new URLSearchParams(window.location.search),t=e.get("ab_reset")==="1",r={...n};let s=!1;const i=e.get("ab_tint");if(i){const f=i.startsWith("#")?i:gs.has(`#${i.toLowerCase()}`)?`#${i}`:i,y=gs.get(f.toLowerCase());y&&(r.tint=y.id,r.tintLabel=y.label,s=!0)}const a=e.get("ab_ring")?.toLowerCase();a&&Bp.has(a)&&(r.ringRotation=a,s=!0);const c=e.get("ab_bg")?.toLowerCase(),u=e.get("ab_bg_cycle");if(c&&Xb.has(c)){const f=c==="void"?!1:u==="1"?!0:u==="0"?!1:r.backgroundAutoScroll,y=Li.get(`${c}:${f?"cycle":"static"}`);y&&(r.backgroundMode=y.mode,r.backgroundAutoScroll=y.autoScroll,r.backgroundVariant=y.id,r.backgroundLabel=y.label,s=!0)}else if(u==="0"||u==="1"){const f=r.backgroundMode==="void"?!1:u==="1",y=Li.get(`${r.backgroundMode}:${f?"cycle":"static"}`);y&&(r.backgroundAutoScroll=y.autoScroll,r.backgroundVariant=y.id,r.backgroundLabel=y.label,s=!0)}const h=Number(e.get("ab_tour_sec"));return Number.isFinite(h)&&zp.has(h)&&(r.autoTourPauseSeconds=h,s=!0),s&&(r.comboKey=`${r.tint} | ${r.ringRotation} | ${r.backgroundVariant}`,r.assignedAt=new Date().toISOString()),{assignment:r,overridden:s,resetRequested:t}}catch{return{assignment:n,overridden:!1,resetRequested:!1}}}function Sh(){if(typeof window>"u"||!window.localStorage)return Bo("ssr_default");const n=e0();let e=null;try{const s=window.localStorage.getItem(Eh);if(s){const i=JSON.parse(s);i&&i.version===bc&&i.visitorId===n&&gs.has(String(i.tint||"").toLowerCase())&&Bp.has(i.ringRotation)&&Li.has(i.backgroundVariant)&&zp.has(Number(i.autoTourPauseSeconds))&&(e=i)}}catch{e=null}const t=Th(e||Bo(n));let r=t.assignment;if(t.resetRequested){const s=Bo(n);r=Th(s).assignment}if(!e||t.overridden||t.resetRequested)try{window.localStorage.setItem(Eh,JSON.stringify(r))}catch{}return r}function g1(n,e=2){const t=String(n?.tint||"off").toLowerCase(),r=gs.get(t)||Ac[0];return{enabled:!!r.enabled,color:r.color,rainbow:!!r.rainbow,intensity:1,mode:"color",version:e}}function t0(n){return n>=30?"High":n>=10?"Medium":"Low"}function n0({avgEngagementScore:n,avgSecondsOnSite:e,keepRatePct:t,avgIntentScore:r}){return Math.round(n*.45+Math.min(100,e/180*100)*.25+t*.2+r*.1)}function An(n,e=!1){const t=[];for(const[r,s]of n.entries()){const i=s.sessionIds.size,a=i>0?Math.round(s.totalSeconds/i):0,c=i>0?Math.round(s.totalEngagement/i):0,u=i>0?Math.round(s.totalIntent/i):0,h=s.overriddenSessions.size,f=i>0?Math.round((i-h)/i*100):100,y=s.feedbackCount>0?Number((s.feedbackSum/s.feedbackCount).toFixed(1)):null,I={key:r,label:s.label||r,sessions:i,avgSecondsOnSite:a,avgEngagementScore:c,avgIntentScore:u,overrideCount:h,keepRatePct:f,avgCsat:y,feedbackCount:s.feedbackCount,compositeScore:n0({avgEngagementScore:c,avgSecondsOnSite:a,keepRatePct:f,avgIntentScore:u}),confidence:t0(i),isLeader:!1};if(e){const A=s.tourStarts,C=s.tourCompletions;I.tourStarts=A,I.tourCompletions=C,I.completionRatePct=A>0?Math.round(C/A*100):0,I.avgWorldsViewed=s.tourRunsEnded>0?Number((s.totalWorldsViewed/s.tourRunsEnded).toFixed(1)):0,I.manualSkips=s.manualSkips,I.pauses=s.pauses,I.avgAdjustedSeconds=s.adjustedCount>0?Number((s.adjustedTotalSeconds/s.adjustedCount).toFixed(1)):null}t.push(I)}return t.sort((r,s)=>s.compositeScore!==r.compositeScore?s.compositeScore-r.compositeScore:s.sessions!==r.sessions?s.sessions-r.sessions:String(r.key).localeCompare(String(s.key))),t.length>0&&t[0].sessions>0&&(t[0].isLeader=!0),t}function Qt(n,e,t){let r=n.get(e);return r||(r={label:t||e,sessionIds:new Set,overriddenSessions:new Set,totalSeconds:0,totalEngagement:0,totalIntent:0,feedbackCount:0,feedbackSum:0,tourStarts:0,tourCompletions:0,tourRunsEnded:0,totalWorldsViewed:0,manualSkips:0,pauses:0,adjustedCount:0,adjustedTotalSeconds:0},n.set(e,r)),r}function bh(n=[],e=[],t=[]){const r=new Map,s=new Map,i=new Map,a=new Map,c=new Map,u=new Map,h=new Map,f=new Map;let y=0;for(const V of Array.isArray(n)?n:[]){const D=V?.behavioral?.experiments||V?.experiments;if(!D||!V?.sessionId)continue;y+=1,f.set(V.sessionId,D);const O=Math.max(0,Number(V.totalDurationSeconds)||0),L=Math.max(0,Number(V.engagementScore)||0),_=Math.max(0,Number(V.behavioral?.intentScore)||20),p=String(D.tint||"off"),w=D.tintLabel||gs.get(p.toLowerCase())?.label||p,m=String(D.ringRotation||"paused"),E=Yb[m]||m,T=String(D.backgroundMode||"warp"),v=Qb[T]||T,q=D.backgroundAutoScroll?"Auto-Cycle":"Static",W=String(D.backgroundVariant||`${T}:${D.backgroundAutoScroll?"cycle":"static"}`),Te=D.backgroundLabel||Li.get(W)?.label||W,Z=Number(D.autoTourPauseSeconds),he=Number.isFinite(Z)?`${Z}s`:"8s",de=Number.isFinite(Z)?`${Z}s Pause`:"8s Pause",re=D.comboKey||`${p} | ${m} | ${W}`,J=[Qt(r,p,w),Qt(s,m,E),Qt(i,T,v),Qt(a,q,q),Qt(c,W,Te),Qt(u,he,de),Qt(h,re,re)];for(const F of J)F.sessionIds.has(V.sessionId)||(F.sessionIds.add(V.sessionId),F.totalSeconds+=O,F.totalEngagement+=L,F.totalIntent+=_)}for(const V of Array.isArray(e)?e:[]){const D=V?.payload||V;if(!D)continue;const O=V?.event_type||D.type,L=D.sessionId||V?.session_id,_=f.get(L)||D.experiments;if(_){if(O==="experiment_override"&&L){const p=D.factor,w=String(_.tint||"off"),m=String(_.ringRotation||"paused"),E=String(_.backgroundMode||"warp"),T=_.backgroundAutoScroll?"Auto-Cycle":"Static",v=String(_.backgroundVariant||`${E}:${_.backgroundAutoScroll?"cycle":"static"}`),q=`${Number(_.autoTourPauseSeconds)||8}s`,W=_.comboKey||`${w} | ${m} | ${v}`;p==="tint"?(r.get(w)?.overriddenSessions.add(L),h.get(W)?.overriddenSessions.add(L)):p==="ringRotation"?(s.get(m)?.overriddenSessions.add(L),h.get(W)?.overriddenSessions.add(L)):p==="backgroundMode"?(i.get(E)?.overriddenSessions.add(L),c.get(v)?.overriddenSessions.add(L),h.get(W)?.overriddenSessions.add(L)):p==="backgroundAutoScroll"?(a.get(T)?.overriddenSessions.add(L),c.get(v)?.overriddenSessions.add(L),h.get(W)?.overriddenSessions.add(L)):p==="autoTourPauseSeconds"&&u.get(q)?.overriddenSessions.add(L)}else if(O==="auto_tour_metric"){const p=Number(D.assignedPauseSeconds??_.autoTourPauseSeconds),w=Number.isFinite(p)?`${p}s`:"8s",m=Qt(u,w,`${Number.isFinite(p)?p:8}s Pause`),E=D.eventName;if(E==="auto_tour_started")m.tourStarts+=1;else if(E==="auto_tour_completed")m.tourCompletions+=1,m.tourRunsEnded+=1,m.totalWorldsViewed+=Math.max(0,Number(D.worldsViewed)||0);else if(E==="auto_tour_stopped")m.tourRunsEnded+=1,m.totalWorldsViewed+=Math.max(0,Number(D.worldsViewed)||0);else if(E==="auto_tour_manual_skip")m.manualSkips+=1;else if(E==="auto_tour_paused")m.pauses+=1;else if(E==="auto_tour_seconds_changed"){const T=Number(D.toSeconds);Number.isFinite(T)&&T>0&&(m.adjustedCount+=1,m.adjustedTotalSeconds+=T)}}}}for(const V of Array.isArray(t)?t:[]){const D=V?.sessionId,O=D?f.get(D):null,L=Number(V?.rating);if(!O||!Number.isFinite(L)||L<1||L>5)continue;const _=String(O.tint||"off"),p=String(O.ringRotation||"paused"),w=String(O.backgroundMode||"warp"),m=O.backgroundAutoScroll?"Auto-Cycle":"Static",E=String(O.backgroundVariant||`${w}:${O.backgroundAutoScroll?"cycle":"static"}`),T=`${Number(O.autoTourPauseSeconds)||8}s`,v=O.comboKey||`${_} | ${p} | ${E}`,q=[r.get(_),s.get(p),i.get(w),a.get(m),c.get(E),u.get(T),h.get(v)];for(const W of q)W&&(W.feedbackCount+=1,W.feedbackSum+=L)}const I=An(r),A=An(s),C=An(i),P=An(a),S=An(c),M=An(u,!0),U=An(h).slice(0,20);return{version:bc,totalExperimentSessions:y,byTint:I,byRingRotation:A,byBackgroundMode:C,byBackgroundFlow:P,byBackgroundVariant:S,byAutoTourPause:M,topCombinations:U,leaders:{tint:I.find(V=>V.isLeader)||null,ringRotation:A.find(V=>V.isLeader)||null,backgroundMode:C.find(V=>V.isLeader)||null,backgroundFlow:P.find(V=>V.isLeader)||null,backgroundVariant:S.find(V=>V.isLeader)||null,autoTourPause:M.find(V=>V.isLeader)||null}}}const va="sentaient_mindwave_embed_events_v1",r0=500,s0=3e4;function ts(n){const e=String(n||"").trim();if(!e||e==="unknown")return"unknown";try{return new URL(e).hostname.toLowerCase()}catch{return e.replace(/^https?:\/\//i,"").split("/")[0].toLowerCase()||"unknown"}}function i0(){if(typeof window>"u")return"Desktop";const n=window.innerWidth||0;return n>0&&n<640?"Mobile":n>0&&n<1024?"Tablet":"Desktop"}function Ah(n,e,t){if(!n)return`${t}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`;try{const r=n.getItem(e);if(r)return r;const s=`${t}_${Math.random().toString(36).slice(2,10)}${Date.now().toString(36)}`;return n.setItem(e,s),s}catch{return`${t}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`}}function jp(n,e){try{return n?JSON.parse(n):e}catch{return e}}function o0(n,e){if(n)try{const t=jp(n.getItem(va),[]),r=Array.isArray(t)?t:[],s=[e,...r].slice(0,r0);n.setItem(va,JSON.stringify(s))}catch{}}function a0(n=null){const e=n||(typeof localStorage<"u"?localStorage:null);if(!e)return[];try{const t=jp(e.getItem(va),[]);return Array.isArray(t)?t:[]}catch{return[]}}function y1(n){switch(String(n||"").toLowerCase()){case"sentaient_site":return"sentAIent.com";case"standalone_studio":return"Embed Studio";case"first_party_embed":return"1st-Party App";case"external_embed":return"External Site";default:return n||"Unknown"}}function _1(n={}){const e=typeof window<"u"?window:null,t=typeof document<"u"?document:null,r=n.localStorage||(typeof localStorage<"u"?localStorage:null),s=n.sessionStorage||(typeof sessionStorage<"u"?sessionStorage:null),i=n.fetchFn||(typeof fetch=="function"?fetch:null),a=n.sendBeaconFn||(typeof navigator<"u"&&typeof navigator.sendBeacon=="function"?(J,F)=>navigator.sendBeacon(J,F):null),c=n.gtagFn||(e&&typeof e.gtag=="function"?e.gtag:null),u=n.nowFn||(()=>Date.now()),h=n.setIntervalFn||(typeof setInterval=="function"?setInterval:null),f=n.clearIntervalFn||(typeof clearInterval=="function"?clearInterval:null),y=n.setTimeoutFn||(typeof setTimeout=="function"?setTimeout:null),I=n.clearTimeoutFn||(typeof clearTimeout=="function"?clearTimeout:null),A=Ah(s,"sentaient_analytics_session_id","s"),C=Ah(r,"sentaient_analytics_visitor_id","v"),S=`${String(n.analyticsOrigin||e?.location?.origin||"https://sentaient.com").replace(/\/+$/,"")}/.netlify/functions/analytics-ingest`;let M={embedSource:n.embedSource||"sentaient_site",hostOrigin:n.hostOrigin||e?.location?.origin||"https://sentaient.com",hostDomain:ts(n.hostOrigin||e?.location?.origin||"https://sentaient.com"),hostPath:n.hostPath||e?.location?.pathname||"/"},U=n.initialSnapshot&&typeof n.initialSnapshot=="object"?{...n.initialSnapshot}:{},V=!1,D=0,O=null,L=!1;const _=new Map;function p(J,F={}){const G={...U,...F.snapshot||{}},j={...F};delete j.snapshot;const ee=j.hostOrigin||M.hostOrigin,Ce=j.hostDomain||ts(ee),ct=e&&e.innerWidth>0&&e.innerHeight>0?`${e.innerWidth}x${e.innerHeight}`:j.viewport||"unknown";return{eventName:String(J||"mindwave_event"),sessionId:A,visitorId:C,embedSource:j.embedSource||M.embedSource,hostOrigin:ee,hostDomain:Ce,hostPath:j.hostPath||M.hostPath,windowMode:G.windowMode||j.windowMode||"minimized",presetId:G.presetId||j.presetId||null,presetLabel:G.presetLabel||j.presetLabel||null,visualId:G.visualId||j.visualId||null,audioMode:G.audioMode||j.audioMode||null,beatHz:Number.isFinite(Number(G.beatHz??j.beatHz))?Number(G.beatHz??j.beatHz):null,baseHz:Number.isFinite(Number(G.baseHz??j.baseHz))?Number(G.baseHz??j.baseHz):null,soundscapes:Array.isArray(G.soundscapes)?[...G.soundscapes]:Array.isArray(j.soundscapes)?[...j.soundscapes]:[],masterVolume:Number.isFinite(Number(G.masterVolume??j.masterVolume))?Number(G.masterVolume??j.masterVolume):null,beatsVolume:Number.isFinite(Number(G.beatsVolume??j.beatsVolume))?Number(G.beatsVolume??j.beatsVolume):null,atmosVolume:Number.isFinite(Number(G.atmosVolume??j.atmosVolume))?Number(G.atmosVolume??j.atmosVolume):null,beatSync:G.beatSync!==void 0?!!G.beatSync:j.beatSync,timerMinutes:Number.isFinite(Number(G.timerMinutes??j.timerMinutes))?Number(G.timerMinutes??j.timerMinutes):null,listenSeconds:Math.max(0,Math.round(Number(j.listenSeconds)||0)),deviceType:j.deviceType||i0(),viewport:ct,timestamp:new Date(u()).toISOString(),...j}}function w(J,{useBeacon:F=!1}={}){if(L&&!F)return;if(o0(r,J),typeof n.onLocalFeature=="function")try{n.onLocalFeature("MindWave Embed",J.eventName,J)}catch{}if(typeof n.onBridgeEmit=="function")try{n.onBridgeEmit("mindwave:analytics",{event:J})}catch{}if(typeof c=="function")try{c("event",J.eventName,{event_category:"mindwave_embed",event_label:`${J.hostDomain}:${J.presetId||J.windowMode}`,embed_source:J.embedSource,host_domain:J.hostDomain,window_mode:J.windowMode,preset_id:J.presetId||void 0,visual_id:J.visualId||void 0,value:J.listenSeconds>0?J.listenSeconds:1})}catch{}const G=JSON.stringify({type:"mindwave_embed_event",payload:J});if(F&&typeof a=="function")try{const j=typeof Blob<"u"?new Blob([G],{type:"application/json"}):G;if(a(S,j))return}catch{}if(typeof i=="function")try{const j=i(S,{method:"POST",mode:"cors",headers:{"Content-Type":"application/json"},body:G,keepalive:!0});j&&typeof j.catch=="function"&&j.catch(()=>{})}catch{}}function m(J,F={},G={}){const j=p(J,F);return w(j,G),j}function E(J,F,G={},j=800){if(!y||!I)return m(F,G);const ee=_.get(J);ee&&I(ee);const Ce=y(()=>{_.delete(J),m(F,G)},j);_.set(J,Ce)}function T(J={}){const F=J.hostOrigin||M.hostOrigin;M={...M,...J,hostOrigin:F,hostDomain:J.hostDomain||ts(F)}}function v(J={}){U={...U,...J}}function q(){O&&f&&(f(O),O=null)}function W(J=null,F={}){if(J&&v(J),!V||D<=0)return 0;const G=u(),j=Math.floor((G-D)/1e3);if(j<=0)return 0;D=G;const ee=F.eventName||"mindwave_listen_heartbeat";return m(ee,{listenSeconds:j},{useBeacon:!!F.useBeacon}),j}function Te(J=null){J&&v(J),V||(V=!0,D=u(),q(),h&&(O=h(()=>{W(null,{eventName:"mindwave_listen_heartbeat"})},s0),O&&typeof O.unref=="function"&&O.unref()))}function Z(J=null,F={}){J&&v(J);const G=W(null,{eventName:F.eventName||"mindwave_play_paused",useBeacon:!!F.useBeacon});return G===0&&F.emitIfZero&&m(F.eventName||"mindwave_play_paused",{listenSeconds:0},{useBeacon:!!F.useBeacon}),V=!1,D=0,q(),G}const he=()=>{W(null,{useBeacon:!0,eventName:"mindwave_listen_flush"})},de=()=>{t&&t.visibilityState==="hidden"&&W(null,{useBeacon:!0,eventName:"mindwave_listen_flush"})};e&&typeof e.addEventListener=="function"&&e.addEventListener("pagehide",he),t&&typeof t.addEventListener=="function"&&t.addEventListener("visibilitychange",de);function re(){if(!L){if(W(null,{useBeacon:!0,eventName:"mindwave_listen_flush"}),L=!0,q(),I)for(const J of _.values())I(J);_.clear(),e&&typeof e.removeEventListener=="function"&&e.removeEventListener("pagehide",he),t&&typeof t.removeEventListener=="function"&&t.removeEventListener("visibilitychange",de)}}return{sessionId:A,visitorId:C,ingestUrl:S,track:m,trackDebounced:E,updateContext:T,updateSnapshot:v,startPlaybackSession:Te,flushListenSeconds:W,stopPlaybackSession:Z,dispose:re}}function kh(n=[]){const e=Array.isArray(n)?n:[],t=new Map,r=new Map,s=new Map,i=new Map,a=new Map,c=new Map,u=new Set,h=new Set,f={minimized:0,compact:0,fullscreen:0};let y=0,I=0,A=0,C=0,P=0,S=0,M=0,U=0,V=0;for(const _ of e){const p=_&&typeof _=="object"?_.payload||_:null;if(!p||!p.eventName)continue;y+=1;const w=String(p.eventName),m=ts(p.hostDomain||p.hostOrigin||"unknown"),E=String(p.embedSource||"unknown"),T=Math.max(0,Math.round(Number(p.listenSeconds)||0));p.sessionId&&u.add(String(p.sessionId));let v=t.get(m);if(v||(v={domain:m,embedSource:E,impressions:0,opens:0,fullscreenOpens:0,plays:0,listenSeconds:0},t.set(m,v)),r.set(E,(r.get(E)||0)+1),p.windowMode&&Object.prototype.hasOwnProperty.call(f,p.windowMode)&&(f[p.windowMode]+=1),w==="mindwave_embed_impression"||w==="mindwave_embed_loaded"?(I+=1,v.impressions+=1):w==="mindwave_mode_changed"?p.toMode==="compact"?(A+=1,v.opens+=1):p.toMode==="fullscreen"?(A+=1,C+=1,v.opens+=1,v.fullscreenOpens+=1):p.toMode==="minimized"&&(P+=1):w==="mindwave_play_started"?(S+=1,v.plays+=1,p.sessionId&&h.add(String(p.sessionId))):w==="mindwave_snippet_copied"?U+=1:w==="mindwave_studio_link_clicked"&&(V+=1),T>0&&(M+=T,v.listenSeconds+=T,p.sessionId&&h.add(String(p.sessionId))),p.presetId&&(w==="mindwave_preset_selected"||w==="mindwave_play_started")){const q=String(p.presetId),W=s.get(q)||{id:q,label:p.presetLabel||q,count:0};W.count+=1,s.set(q,W)}if(p.visualId&&(w==="mindwave_visual_selected"||w==="mindwave_play_started")){const q=String(p.visualId),W=i.get(q)||{id:q,count:0};W.count+=1,i.set(q,W)}if(w==="mindwave_soundscape_toggled"&&p.soundscapeId&&p.enabled!==!1){const q=String(p.soundscapeId),W=a.get(q)||{id:q,count:0};W.count+=1,a.set(q,W)}else if(w==="mindwave_play_started"&&Array.isArray(p.soundscapes))for(const q of p.soundscapes){const W=String(q),Te=a.get(W)||{id:W,count:0};Te.count+=1,a.set(W,Te)}if(p.audioMode&&(w==="mindwave_audio_mode_changed"||w==="mindwave_play_started")){const q=String(p.audioMode),W=c.get(q)||{id:q,count:0};W.count+=1,c.set(q,W)}}const D=Array.from(t.values()).sort((_,p)=>p.plays!==_.plays?p.plays-_.plays:p.impressions!==_.impressions?p.impressions-_.impressions:p.listenSeconds-_.listenSeconds),O=e.map(_=>_&&typeof _=="object"?_.payload||_:null).filter(_=>_&&_.eventName).sort((_,p)=>new Date(p.timestamp||0).getTime()-new Date(_.timestamp||0).getTime()).slice(0,40).map(_=>({eventName:String(_.eventName),timestamp:_.timestamp||null,hostDomain:ts(_.hostDomain||_.hostOrigin||"unknown"),embedSource:String(_.embedSource||"unknown"),windowMode:_.windowMode||null,toMode:_.toMode||null,presetId:_.presetId||null,visualId:_.visualId||null,audioMode:_.audioMode||null,listenSeconds:Math.max(0,Math.round(Number(_.listenSeconds)||0))})),L=h.size>0?Math.round(M/h.size):S>0?Math.round(M/S):0;return{totalEvents:y,totalImpressions:I,totalOpens:A,totalFullscreenOpens:C,totalMinimizes:P,totalPlays:S,totalListenSeconds:M,avgSessionListenSeconds:L,uniqueHosts:t.size,uniqueSessions:u.size,snippetCopies:U,studioClickthroughs:V,byHostDomain:D,byEmbedSource:Array.from(r.entries()).map(([_,p])=>({source:_,count:p})).sort((_,p)=>p.count-_.count),byPreset:Array.from(s.values()).sort((_,p)=>p.count-_.count),byVisual:Array.from(i.values()).sort((_,p)=>p.count-_.count),bySoundscape:Array.from(a.values()).sort((_,p)=>p.count-_.count),byAudioMode:Array.from(c.values()).sort((_,p)=>p.count-_.count),byWindowMode:f,recentEvents:O}}const Ea="sentaient_maya_embed_events_v1",c0=500,l0=3e4,Rc="https://sentaient.com";function or(n){const e=String(n||"").trim();if(!e||e==="unknown")return"unknown";try{return new URL(e).hostname.toLowerCase()}catch{return e.replace(/^https?:\/\//i,"").split("/")[0].split(":")[0].toLowerCase()||"unknown"}}function u0(n){switch(String(n||"").toLowerCase()){case"sentaient_site":return"sentAIent.com";case"first_party_embed":return"14-App Ecosystem";case"external_embed":return"External Client Site";case"standalone_studio":return"Maya Studio";default:return n||"Unknown"}}function w1({embedded:n=!1,isExternalClient:e=!1,isFirstPartyVerified:t=!1,appId:r=""}={}){const s=String(r||"").trim().toLowerCase();return n&&t?"first_party_embed":n&&e?"external_embed":n&&!e?"standalone_studio":!n&&s&&s!=="sentaient"?"first_party_embed":"sentaient_site"}function qp(){if(typeof window>"u")return"Desktop";const n=window.innerWidth||0;return n>0&&n<640?"Mobile":n>0&&n<1024?"Tablet":"Desktop"}function xi(n,e,t){if(!n)return`${t}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`;try{const r=n.getItem(e);if(r)return r;const s=`${t}_${Math.random().toString(36).slice(2,10)}${Date.now().toString(36)}`;return n.setItem(e,s),s}catch{return`${t}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`}}function Hp(n,e){try{return n?JSON.parse(n):e}catch{return e}}function Wp(n){return n?String(n).replace(/\/+$/,""):typeof window<"u"&&window.location?.origin&&/^https?:\/\//i.test(window.location.origin)?window.location.origin.replace(/\/+$/,""):Rc}function Gp(n,e=null){const t=e||(typeof localStorage<"u"?localStorage:null);if(!(!t||!n))try{const r=Hp(t.getItem(Ea),[]),s=Array.isArray(r)?r:[],i=[n,...s].slice(0,c0);t.setItem(Ea,JSON.stringify(i))}catch{}}function h0(n=null){const e=n||(typeof localStorage<"u"?localStorage:null);if(!e)return[];try{const t=Hp(e.getItem(Ea),[]);return Array.isArray(t)?t:[]}catch{return[]}}function Kp(n,e,{useBeacon:t=!1,fetchFn:r,sendBeaconFn:s}={}){const i=JSON.stringify({type:"maya_embed_event",payload:e});if(t&&typeof s=="function")try{const a=typeof Blob<"u"?new Blob([i],{type:"application/json"}):i;if(s(n,a))return}catch{}if(typeof r=="function")try{const a=r(n,{method:"POST",mode:"cors",headers:{"Content-Type":"application/json"},body:i,keepalive:!0});a&&typeof a.catch=="function"&&a.catch(()=>{})}catch{}}function v1(n,e={},t={}){const r=typeof window<"u"?window:null,s=t.localStorage||(typeof localStorage<"u"?localStorage:null),i=t.sessionStorage||(typeof sessionStorage<"u"?sessionStorage:null),a=t.fetchFn||(typeof fetch=="function"?fetch:null),c=t.sendBeaconFn||(typeof navigator<"u"&&typeof navigator.sendBeacon=="function"?(M,U)=>navigator.sendBeacon(M,U):null),u=t.gtagFn||(r&&typeof r.gtag=="function"?r.gtag:null),h=e.sessionId||xi(i,"sentaient_analytics_session_id","s"),f=e.visitorId||xi(s,"sentaient_analytics_visitor_id","v"),y=e.hostOrigin||r?.location?.origin||Rc,I=e.hostDomain||or(y),A=e.hostPath||r?.location?.pathname||"/",C=String(e.appId||"sentaient").trim().toLowerCase()||"sentaient",P=e.embedSource||(C==="sentaient"?"sentaient_site":"first_party_embed"),S={eventName:String(n||"maya_embed_event"),sessionId:h,visitorId:f,embedSource:P,appId:C,siteId:e.siteId||C,siteName:e.siteName||"Ask Maya",hostOrigin:y,hostDomain:I,hostPath:A,launcherPosition:e.launcherPosition||null,launcherState:e.launcherState||null,deviceType:e.deviceType||qp(),timestamp:e.timestamp||new Date().toISOString(),...e};if(t.flushLocal!==!1&&Gp(S,s),typeof u=="function")try{u("event",S.eventName,{event_category:"maya_embed",event_label:`${S.hostDomain}:${S.appId}`,embed_source:S.embedSource,host_domain:S.hostDomain,app_id:S.appId})}catch{}if(t.sendRemote!==!1){const U=`${Wp(t.analyticsOrigin)}/.netlify/functions/analytics-ingest`;Kp(U,S,{useBeacon:!!t.useBeacon,fetchFn:a,sendBeaconFn:c})}return S}function E1(n={}){const e=typeof window<"u"?window:null,t=typeof document<"u"?document:null,r=n.localStorage||(typeof localStorage<"u"?localStorage:null),s=n.sessionStorage||(typeof sessionStorage<"u"?sessionStorage:null),i=n.fetchFn||(typeof fetch=="function"?fetch:null),a=n.sendBeaconFn||(typeof navigator<"u"&&typeof navigator.sendBeacon=="function"?(F,G)=>navigator.sendBeacon(F,G):null),c=n.gtagFn||(e&&typeof e.gtag=="function"?e.gtag:null),u=n.nowFn||(()=>Date.now()),h=n.setIntervalFn||(typeof setInterval=="function"?setInterval:null),f=n.clearIntervalFn||(typeof clearInterval=="function"?clearInterval:null),y=n.setTimeoutFn||(typeof setTimeout=="function"?setTimeout:null),I=n.clearTimeoutFn||(typeof clearTimeout=="function"?clearTimeout:null),A=xi(s,"sentaient_analytics_session_id","s"),C=xi(r,"sentaient_analytics_visitor_id","v"),S=`${Wp(n.analyticsOrigin)}/.netlify/functions/analytics-ingest`,M=n.hostOrigin||e?.location?.origin||Rc;let U={embedSource:n.embedSource||"sentaient_site",appId:String(n.appId||"sentaient").trim().toLowerCase()||"sentaient",siteId:n.siteId||String(n.appId||"sentaient").trim().toLowerCase()||"sentaient",siteName:n.siteName||"Ask Maya",hostOrigin:M,hostDomain:or(n.hostDomain||M),hostPath:n.hostPath||e?.location?.pathname||"/",launcherPosition:n.launcherPosition||"bottom-right",launcherState:n.launcherState||"expanded"},V={avatarId:n.avatarId||null,workflowMode:n.workflowMode||"concierge",language:n.language||"en-US",lipSyncEnabled:n.lipSyncEnabled!==void 0?!!n.lipSyncEnabled:!0,...n.initialSnapshot&&typeof n.initialSnapshot=="object"?n.initialSnapshot:{}},D=!1,O=0,L=null,_=!1;const p=new Map;function w(F,G={}){const j={...V,...G.snapshot||{}},ee={...G};delete ee.snapshot;const Ce=ee.hostOrigin||U.hostOrigin,ct=ee.hostDomain||or(Ce),wn=e&&e.innerWidth>0&&e.innerHeight>0?`${e.innerWidth}x${e.innerHeight}`:ee.viewport||"unknown",$=Math.max(0,Math.round(Number(ee.activeSecondsDelta)||0)),B=Number.isFinite(Number(ee.latencyMs))?Math.max(0,Math.round(Number(ee.latencyMs))):0;return{eventName:String(F||"maya_embed_event"),sessionId:A,visitorId:C,embedSource:ee.embedSource||U.embedSource,appId:String(ee.appId||U.appId||"sentaient").trim().toLowerCase(),siteId:ee.siteId||U.siteId,siteName:ee.siteName||U.siteName,hostOrigin:Ce,hostDomain:ct,hostPath:ee.hostPath||U.hostPath,launcherPosition:ee.launcherPosition||U.launcherPosition,launcherState:ee.launcherState||U.launcherState,avatarId:ee.avatarId!==void 0?ee.avatarId:j.avatarId||null,workflowMode:ee.workflowMode||j.workflowMode||null,language:ee.language||j.language||null,lipSyncEnabled:ee.lipSyncEnabled!==void 0?!!ee.lipSyncEnabled:j.lipSyncEnabled,activeSecondsDelta:$,latencyMs:B,deviceType:ee.deviceType||qp(),viewport:wn,timestamp:new Date(u()).toISOString(),...ee}}function m(F,{useBeacon:G=!1,flushLocal:j=!0}={}){if(!(_&&!G)){if(j&&Gp(F,r),typeof n.onLocalFeature=="function")try{n.onLocalFeature(F.eventName,F)}catch{}if(typeof n.onBridgeEmit=="function")try{n.onBridgeEmit("maya:analytics",{event:F})}catch{}if(typeof c=="function")try{c("event",F.eventName,{event_category:"maya_embed",event_label:`${F.hostDomain}:${F.appId}`,embed_source:F.embedSource,host_domain:F.hostDomain,app_id:F.appId,avatar_id:F.avatarId||void 0,workflow_mode:F.workflowMode||void 0,language:F.language||void 0,value:F.activeSecondsDelta>0?F.activeSecondsDelta:1})}catch{}Kp(S,F,{useBeacon:!!G,fetchFn:i,sendBeaconFn:a})}}function E(F,G={},j={}){const ee=w(F,G);return m(ee,j),ee}function T(F,G,j={},ee=600){if(!y||!I)return E(G,j);const Ce=p.get(F);Ce&&I(Ce);const ct=y(()=>{p.delete(F),E(G,j)},ee);p.set(F,ct)}function v(F={}){const G=F.hostOrigin||U.hostOrigin;U={...U,...F,appId:String(F.appId||U.appId||"sentaient").trim().toLowerCase(),hostOrigin:G,hostDomain:F.hostDomain||or(G)}}function q(F={}){V={...V,...F}}function W(){L&&f&&(f(L),L=null)}function Te({reason:F="flush",useBeacon:G=!1,eventName:j="maya_session_flush"}={}){if(!D||O<=0)return 0;const ee=u(),Ce=Math.floor((ee-O)/1e3);return Ce<=0?0:(O=ee,E(j,{activeSecondsDelta:Ce,reason:F},{useBeacon:!!G}),Ce)}function Z(F=null){F&&q(F),D||(D=!0,O=u(),W(),h&&(L=h(()=>{Te({reason:"heartbeat",eventName:"maya_session_heartbeat"})},l0),L&&typeof L.unref=="function"&&L.unref()))}function he({reason:F="close",useBeacon:G=!1}={}){const j=Te({reason:F,useBeacon:!!G,eventName:"maya_session_flush"});return D=!1,O=0,W(),j}const de=()=>{Te({reason:"pagehide",useBeacon:!0,eventName:"maya_session_flush"})},re=()=>{t&&t.visibilityState==="hidden"&&Te({reason:"visibilitychange",useBeacon:!0,eventName:"maya_session_flush"})};e&&typeof e.addEventListener=="function"&&e.addEventListener("pagehide",de),t&&typeof t.addEventListener=="function"&&t.addEventListener("visibilitychange",re);function J(){if(!_){if(Te({reason:"dispose",useBeacon:!0,eventName:"maya_session_flush"}),_=!0,D=!1,O=0,W(),I)for(const F of p.values())I(F);p.clear(),e&&typeof e.removeEventListener=="function"&&e.removeEventListener("pagehide",de),t&&typeof t.removeEventListener=="function"&&t.removeEventListener("visibilitychange",re)}}return{sessionId:A,visitorId:C,ingestUrl:S,track:E,trackDebounced:T,updateContext:v,updateSnapshot:q,startEngagementSession:Z,flushActiveSeconds:Te,stopEngagementSession:he,dispose:J}}function Rh(n=[]){const e=Array.isArray(n)?n:[],t=new Map,r=new Map,s=new Map,i=new Map,a=new Map,c=new Map,u=new Map,h=new Map,f=new Map,y=new Set;let I=0,A=0,C=0,P=0,S=0,M=0,U=0,V=0,D=0,O=0,L=0,_=0,p=0,w=0,m=0,E=0,T=0;const v=[];for(const $ of e){const B=$&&typeof $=="object"?$.payload||$:null;if(!B||!B.eventName)continue;v.push(B),I+=1;const pe=String(B.eventName),wr=or(B.hostDomain||B.hostOrigin||"unknown"),Rt=String(B.appId||"sentaient").trim().toLowerCase()||"sentaient",zt=String(B.embedSource||"unknown"),vn=Math.max(0,Math.round(Number(B.activeSecondsDelta)||0)),Bn=Math.max(0,Math.round(Number(B.latencyMs)||0)),jt=B.timestamp||null;B.sessionId&&y.add(String(B.sessionId));const vr=`${wr}::${Rt}`;let le=t.get(vr);le||(le={domain:wr,appId:Rt,embedSource:zt,events:0,impressions:0,opens:0,minimizes:0,expands:0,turns:0,voiceTurns:0,leads:0,activeSeconds:0,lastSeen:jt},t.set(vr,le)),le.events+=1,jt&&(!le.lastSeen||new Date(jt).getTime()>new Date(le.lastSeen).getTime())&&(le.lastSeen=jt);let ye=r.get(Rt);ye||(ye={appId:Rt,events:0,impressions:0,opens:0,turns:0,leads:0,activeSeconds:0},r.set(Rt,ye)),ye.events+=1;let rt=s.get(zt);if(rt||(rt={source:zt,label:u0(zt),events:0,opens:0,turns:0,activeSeconds:0},s.set(zt,rt)),rt.events+=1,u.set(pe,(u.get(pe)||0)+1),B.launcherPosition){const ze=String(B.launcherPosition);h.set(ze,(h.get(ze)||0)+1)}if(B.launcherState){const ze=String(B.launcherState);f.set(ze,(f.get(ze)||0)+1)}if(pe==="maya_embed_impression"||pe==="maya_embed_loaded"?(A+=1,le.impressions+=1,ye.impressions+=1):pe==="maya_embed_opened"||pe==="maya_launcher_clicked"?(C+=1,le.opens+=1,ye.opens+=1,rt.opens+=1):pe==="maya_embed_closed"?P+=1:pe==="maya_launcher_minimized"?(S+=1,le.minimizes+=1):pe==="maya_launcher_expanded"?(M+=1,le.expands+=1):pe==="maya_query"?V+=1:pe==="maya_turn_completed"?(U+=1,le.turns+=1,ye.turns+=1,rt.turns+=1,Bn>0&&(_+=Bn,p+=1),B.voiceUsed&&(D+=1,le.voiceTurns+=1),B.visionUsed&&(O+=1)):pe==="maya_voice_call_started"?(D+=1,le.voiceTurns+=1):pe==="maya_lead_captured"?(w+=1,le.leads+=1,ye.leads+=1):pe==="maya_demo_clicked"?m+=1:pe==="maya_studio_link_clicked"?E+=1:pe==="maya_snippet_copied"&&(T+=1),(pe==="maya_session_heartbeat"||pe==="maya_session_flush")&&vn>0&&(L+=vn,le.activeSeconds+=vn,ye.activeSeconds+=vn,rt.activeSeconds+=vn),B.avatarId&&(pe==="maya_avatar_changed"||pe==="maya_turn_completed"||pe==="maya_embed_opened")){const ze=String(B.avatarId);i.set(ze,(i.get(ze)||0)+1)}if(B.workflowMode&&(pe==="maya_workflow_changed"||pe==="maya_turn_completed"||pe==="maya_query")){const ze=String(B.workflowMode);a.set(ze,(a.get(ze)||0)+1)}if(B.language&&(pe==="maya_language_changed"||pe==="maya_turn_completed"||pe==="maya_query")){const ze=String(B.language);c.set(ze,(c.get(ze)||0)+1)}}const q=new Set;for(const $ of t.values())$.domain&&$.domain!=="unknown"&&q.add($.domain);const W=Array.from(t.values()).sort(($,B)=>B.turns!==$.turns?B.turns-$.turns:B.opens!==$.opens?B.opens-$.opens:B.impressions!==$.impressions?B.impressions-$.impressions:B.activeSeconds-$.activeSeconds),Te=Array.from(r.values()).sort(($,B)=>B.turns!==$.turns?B.turns-$.turns:B.opens!==$.opens?B.opens-$.opens:B.events-$.events),Z=Array.from(s.values()).sort(($,B)=>B.events-$.events),he=Array.from(i.entries()).map(([$,B])=>({avatarId:$,count:B})).sort(($,B)=>B.count-$.count),de=Array.from(a.entries()).map(([$,B])=>({workflowMode:$,count:B})).sort(($,B)=>B.count-$.count),re=Array.from(c.entries()).map(([$,B])=>({language:$,count:B})).sort(($,B)=>B.count-$.count),J=Array.from(u.entries()).map(([$,B])=>({feature:$,count:B})).sort(($,B)=>B.count-$.count),F=Array.from(h.entries()).map(([$,B])=>({position:$,count:B})).sort(($,B)=>B.count-$.count),G=Array.from(f.entries()).map(([$,B])=>({state:$,count:B})).sort(($,B)=>B.count-$.count),j=v.sort(($,B)=>new Date(B.timestamp||0).getTime()-new Date($.timestamp||0).getTime()).slice(0,40).map($=>({timestamp:$.timestamp||null,eventName:String($.eventName),hostDomain:or($.hostDomain||$.hostOrigin||"unknown"),appId:String($.appId||"sentaient").trim().toLowerCase()||"sentaient",embedSource:String($.embedSource||"unknown"),avatarId:$.avatarId||null,workflowMode:$.workflowMode||null,language:$.language||null,launcherPosition:$.launcherPosition||null,launcherState:$.launcherState||null,latencyMs:Math.max(0,Math.round(Number($.latencyMs)||0)),activeSecondsDelta:Math.max(0,Math.round(Number($.activeSecondsDelta)||0)),detail:$.detail||$.trigger||$.actionName||$.reason||null})),ee=y.size,Ce=ee>0?Math.round(L/ee):0,ct=p>0?Math.round(_/p):0,wn=A>0?Math.min(100,Math.round(C/A*1e3)/10):0;return{totalEvents:I,totalImpressions:A,totalOpens:C,totalCloses:P,totalMinimizes:S,totalExpands:M,totalTurns:U,totalQueries:V,totalVoiceTurns:D,totalVisionTurns:O,totalActiveSeconds:L,avgSessionActiveSeconds:Ce,avgLatencyMs:ct,totalLeads:w,totalDemoClicks:m,studioClickthroughs:E,snippetCopies:T,uniqueHosts:q.size,uniqueSessions:ee,openRatePct:wn,byHostDomain:W,byApp:Te,byEmbedSource:Z,byAvatar:he,byWorkflowMode:de,byLanguage:re,byFeature:J,byLauncherPosition:F,byLauncherState:G,recentEvents:j}}const Ia="sentaient_sphinx_embed_events_v1",d0=500,f0=3e4;function li(n){const e=String(n||"").trim();if(!e||e==="unknown")return"unknown";try{return new URL(e).hostname.toLowerCase()}catch{return e.replace(/^https?:\/\//i,"").split("/")[0].toLowerCase()||"unknown"}}function p0(){if(typeof window>"u")return"Desktop";const n=window.innerWidth||0;return n>0&&n<640?"Mobile":n>0&&n<1024?"Tablet":"Desktop"}function Ch(n,e,t){if(!n)return`${t}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`;try{const r=n.getItem(e);if(r)return r;const s=`${t}_${Math.random().toString(36).slice(2,10)}${Date.now().toString(36)}`;return n.setItem(e,s),s}catch{return`${t}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`}}function Jp(n,e){try{return n?JSON.parse(n):e}catch{return e}}function m0(n,e){if(n)try{const t=Jp(n.getItem(Ia),[]),r=Array.isArray(t)?t:[],s=[e,...r].slice(0,d0);n.setItem(Ia,JSON.stringify(s))}catch{}}function g0(n=null){const e=n||(typeof localStorage<"u"?localStorage:null);if(!e)return[];try{const t=Jp(e.getItem(Ia),[]);return Array.isArray(t)?t:[]}catch{return[]}}function I1(n={}){const e=typeof window<"u"?window:null,t=typeof document<"u"?document:null,r=n.localStorage||(typeof localStorage<"u"?localStorage:null),s=n.sessionStorage||(typeof sessionStorage<"u"?sessionStorage:null),i=n.fetchFn||(typeof fetch=="function"?fetch:null),a=n.sendBeaconFn||(typeof navigator<"u"&&typeof navigator.sendBeacon=="function"?(Z,he)=>navigator.sendBeacon(Z,he):null),c=n.gtagFn||(e&&typeof e.gtag=="function"?e.gtag:null),u=n.nowFn||(()=>Date.now()),h=n.setIntervalFn||(typeof setInterval=="function"?setInterval:null),f=n.clearIntervalFn||(typeof clearInterval=="function"?clearInterval:null),y=Ch(s,"sentaient_analytics_session_id","s"),I=Ch(r,"sentaient_analytics_visitor_id","v"),C=`${String(n.analyticsOrigin||e?.location?.origin||"https://sentaient.com").replace(/\/+$/,"")}/.netlify/functions/analytics-ingest`;let P={embedSource:n.embedSource||"sentaient_site",hostOrigin:n.hostOrigin||e?.location?.origin||"https://sentaient.com",hostDomain:li(n.hostOrigin||e?.location?.origin||"https://sentaient.com"),hostPath:n.hostPath||e?.location?.pathname||"/"},S=n.initialSnapshot&&typeof n.initialSnapshot=="object"?{...n.initialSnapshot}:{},M=!1,U=0,V=null,D=!1;function O(Z,he={}){const de={...S,...he.snapshot||{}},re={...he};delete re.snapshot;const J=re.hostOrigin||P.hostOrigin,F=re.hostDomain||li(J),G=e&&e.innerWidth>0&&e.innerHeight>0?`${e.innerWidth}x${e.innerHeight}`:re.viewport||"unknown";return{eventName:String(Z||"sphinx_embed_event"),sessionId:y,visitorId:I,embedSource:re.embedSource||P.embedSource,hostOrigin:J,hostDomain:F,hostPath:re.hostPath||P.hostPath,windowMode:de.windowMode||re.windowMode||"minimized",activeTab:de.activeTab||re.activeTab||re.tab||null,locationLabel:de.locationLabel||re.locationLabel||re.label||null,alertCount:Number.isFinite(Number(de.alertCount??re.alertCount))?Number(de.alertCount??re.alertCount):null,dwellSeconds:Math.max(0,Math.round(Number(re.dwellSeconds)||0)),deviceType:re.deviceType||p0(),viewport:G,timestamp:new Date(u()).toISOString(),...re}}function L(Z,{useBeacon:he=!1}={}){if(D&&!he)return;if(m0(r,Z),typeof n.onLocalFeature=="function")try{n.onLocalFeature("Sphinx Embed",Z.eventName,Z)}catch{}if(typeof n.onBridgeEmit=="function")try{n.onBridgeEmit("sphinx:analytics",{event:Z})}catch{}if(typeof c=="function")try{c("event",Z.eventName,{event_category:"sphinx_embed",event_label:`${Z.hostDomain}:${Z.activeTab||Z.windowMode}`,embed_source:Z.embedSource,host_domain:Z.hostDomain,window_mode:Z.windowMode,value:Z.dwellSeconds>0?Z.dwellSeconds:1})}catch{}const de=JSON.stringify({type:"sphinx_embed_event",payload:Z});if(he&&typeof a=="function")try{const re=typeof Blob<"u"?new Blob([de],{type:"application/json"}):de;if(a(C,re))return}catch{}if(typeof i=="function")try{const re=i(C,{method:"POST",mode:"cors",headers:{"Content-Type":"application/json"},body:de,keepalive:!0});re&&typeof re.catch=="function"&&re.catch(()=>{})}catch{}}function _(Z,he={},de={}){const re=O(Z,he);return L(re,de),re}function p(Z={}){const he=Z.hostOrigin||P.hostOrigin;P={...P,...Z,hostOrigin:he,hostDomain:Z.hostDomain||li(he)}}function w(Z={}){S={...S,...Z}}function m(){V&&f&&(f(V),V=null)}function E(Z=null,he={}){if(Z&&w(Z),!M||U<=0)return 0;const de=u(),re=Math.floor((de-U)/1e3);return re<=0?0:(U=de,_(he.eventName||"sphinx_dwell_heartbeat",{dwellSeconds:re},{useBeacon:!!he.useBeacon}),re)}function T(Z=null){Z&&w(Z),M||(M=!0,U=u(),m(),h&&(V=h(()=>{E(null,{eventName:"sphinx_dwell_heartbeat"})},f0),V&&typeof V.unref=="function"&&V.unref()))}function v(Z=null,he={}){Z&&w(Z);const de=E(null,{eventName:he.eventName||"sphinx_dwell_flush",useBeacon:!!he.useBeacon});return M=!1,U=0,m(),de}const q=()=>{E(null,{useBeacon:!0,eventName:"sphinx_dwell_flush"})},W=()=>{t&&t.visibilityState==="hidden"&&E(null,{useBeacon:!0,eventName:"sphinx_dwell_flush"})};e&&typeof e.addEventListener=="function"&&e.addEventListener("pagehide",q),t&&typeof t.addEventListener=="function"&&t.addEventListener("visibilitychange",W);function Te(){D||(E(null,{useBeacon:!0,eventName:"sphinx_dwell_flush"}),D=!0,m(),e&&typeof e.removeEventListener=="function"&&e.removeEventListener("pagehide",q),t&&typeof t.removeEventListener=="function"&&t.removeEventListener("visibilitychange",W))}return{sessionId:y,visitorId:I,ingestUrl:C,track:_,updateContext:p,updateSnapshot:w,startOpenSession:T,flushDwellSeconds:E,stopOpenSession:v,dispose:Te}}function Ph(n=[]){const e=Array.isArray(n)?n:[],t=new Map,r=new Map,s=new Map,i=new Set,a=new Set,c={minimized:0,compact:0,tall:0,fullscreen:0};let u=0,h=0,f=0,y=0,I=0,A=0,C=0,P=0,S=0,M=0;for(const D of e){const O=D&&typeof D=="object"?D.payload||D:null;if(!O||!O.eventName)continue;u+=1;const L=String(O.eventName),_=li(O.hostDomain||O.hostOrigin||"unknown"),p=String(O.embedSource||"unknown"),w=Math.max(0,Math.round(Number(O.dwellSeconds)||0));O.sessionId&&i.add(String(O.sessionId));let m=t.get(_);m||(m={domain:_,embedSource:p,impressions:0,opens:0,fullscreenOpens:0,locationUpdates:0,profileSaves:0,dwellSeconds:0},t.set(_,m)),r.set(p,(r.get(p)||0)+1),O.windowMode&&Object.prototype.hasOwnProperty.call(c,O.windowMode)&&(c[O.windowMode]+=1),L==="sphinx_embed_impression"||L==="sphinx_embed_loaded"||L==="embed_ready"?(h+=1,m.impressions+=1):L==="sphinx_mode_changed"?O.toMode==="compact"||O.toMode==="tall"?(f+=1,m.opens+=1,O.sessionId&&a.add(String(O.sessionId))):O.toMode==="fullscreen"?(f+=1,y+=1,m.opens+=1,m.fullscreenOpens+=1,O.sessionId&&a.add(String(O.sessionId))):O.toMode==="minimized"&&(I+=1):L==="sphinx_location_updated"||L==="embed_location_set"?(A+=1,m.locationUpdates+=1):L==="sphinx_profile_saved"||L==="embed_profile_saved"?(C+=1,m.profileSaves+=1):L==="sphinx_open_full"||L==="embed_full_launch"?P+=1:L==="sphinx_snippet_copied"&&(S+=1),w>0&&(M+=w,m.dwellSeconds+=w,O.sessionId&&a.add(String(O.sessionId)));const E=O.activeTab||O.tab;if(E&&(L==="sphinx_tab_changed"||L==="embed_tab_change")){const T=String(E),v=s.get(T)||{id:T,label:T.replace(/_/g," "),count:0};v.count+=1,s.set(T,v)}}const U=Array.from(t.values()).sort((D,O)=>O.opens+O.impressions-(D.opens+D.impressions)),V=e.map(D=>D&&typeof D=="object"?D.payload||D:null).filter(D=>D&&D.eventName).slice(0,60);return{totalEvents:u,totalImpressions:h,totalOpens:f,totalFullscreenOpens:y,totalMinimizes:I,locationUpdates:A,profileSaves:C,fullAppClickthroughs:P,snippetCopies:S,totalDwellSeconds:M,avgSessionDwellSeconds:a.size>0?Math.round(M/a.size):0,uniqueHosts:t.size,uniqueSessions:i.size,byHostDomain:U,byEmbedSource:Array.from(r.entries()).map(([D,O])=>({source:D,count:O})).sort((D,O)=>O.count-D.count),byTab:Array.from(s.values()).sort((D,O)=>O.count-D.count),byWindowMode:c,recentEvents:V}}const ue={SESSION_ID:"sentaient_analytics_session_id",VISITOR_ID:"sentaient_analytics_visitor_id",SESSIONS:"sentaient_analytics_sessions",WORLD_DWELL:"sentaient_analytics_world_dwell",APP_DWELL:"sentaient_analytics_app_dwell",PAGE_USAGE:"sentaient_analytics_page_usage",FEATURE_USAGE:"sentaient_analytics_feature_usage",ERRORS:"sentaient_analytics_errors",FEEDBACK:"sentaient_analytics_feedback",FAVORITE_VOTES:"sentaient_favorite_votes_v1",AB_EVENTS:"sentaient_analytics_ab_events",SETTINGS:"sentaient_analytics_settings"},Ys="bleonard@sentaient.com";class y0{constructor(){this.sessionId=this._getOrCreateSessionId(),this.visitorId=this._getOrCreateVisitorId(),this.sessionStartTime=Date.now(),this.lastActiveTime=Date.now(),this.currentWorld=null,this.worldStartTime=null,this.currentApp=null,this.appStartTime=null,this.breadcrumbs=[],this.clickHistory=[],this._lastServerSync=0,this._initSessionRecord(),this._setupGlobalListeners(),this._startHeartbeat()}_getOrCreateVisitorId(){try{let e=localStorage.getItem(ue.VISITOR_ID);return e||(e="v_"+Math.random().toString(36).substring(2,10)+Date.now().toString(36),localStorage.setItem(ue.VISITOR_ID,e)),e}catch{return"v_temp_"+Date.now()}}_getOrCreateSessionId(){try{let e=sessionStorage.getItem(ue.SESSION_ID);return e||(e="s_"+Math.random().toString(36).substring(2,10)+Date.now().toString(36),sessionStorage.setItem(ue.SESSION_ID,e)),e}catch{return"s_temp_"+Date.now()}}_initSessionRecord(){const e=this._collectAudienceSignals(),t=Sh(),r={sessionId:this.sessionId,visitorId:this.visitorId,startTime:this.sessionStartTime,lastSeen:Date.now(),totalDurationSeconds:0,entryPath:typeof window<"u"&&window.location?.pathname||"/",referrer:typeof document<"u"&&document.referrer||"Direct",userAgent:typeof navigator<"u"?navigator.userAgent:"",deviceType:this._getDeviceType(),screenResolution:typeof window<"u"&&window.screen?`${window.screen.width}x${window.screen.height}`:"unknown",demographics:e.demographics,technographics:e.technographics,firmographics:{emailDomain:null,accountType:"Unknown",companySize:null,industry:null,roleInterest:null,teamScale:null,selectedStack:null},behavioral:{maxScrollDepthPct:0,pagesVisited:[typeof window<"u"?window.location.pathname:"/"],intentEvents:[],intentScore:20,intentTier:"Cold",inferredPersona:"Explorer",experiments:t},worldsVisited:{},appsVisited:{},featuresUsed:{},rageClicksDetected:0,engagementScore:50};if(this._updateSessionInStore(r),this.trackPageVisit(r.entryPath,"pyramid"),typeof window<"u"){try{const s=`sentaient_ab_exposed_${this.sessionId}`;sessionStorage.getItem(s)||(sessionStorage.setItem(s,"1"),this._postToEndpoint("/.netlify/functions/analytics-ingest",{type:"experiment_exposure",payload:{sessionId:this.sessionId,visitorId:this.visitorId,...t}}))}catch{}setTimeout(()=>this._syncSessionToServer(!0),1500)}}trackPageVisit(e,t="Global",r=1){if(!(typeof window>"u"))try{const s=String(e||window.location?.pathname||"/"),i=JSON.parse(localStorage.getItem(ue.PAGE_USAGE)||"{}");i[s]||(i[s]={path:s,app:t,visits:0,totalSeconds:0,avgSeconds:0,maxScrollPct:0,rageClicks:0}),i[s].visits+=1,i[s].totalSeconds+=Math.max(0,Number(r)||0),i[s].avgSeconds=Math.round(i[s].totalSeconds/Math.max(1,i[s].visits)),i[s].lastVisited=Date.now(),localStorage.setItem(ue.PAGE_USAGE,JSON.stringify(i))}catch{}}_collectAudienceSignals(){if(typeof window>"u"||typeof navigator>"u")return{demographics:{},technographics:{}};const e=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"}catch{return"UTC"}})(),t=new URLSearchParams(window?.location?.search||""),r={source:t.get("utm_source")||null,medium:t.get("utm_medium")||null,campaign:t.get("utm_campaign")||null,term:t.get("utm_term")||null,content:t.get("utm_content")||null},s=((typeof document<"u"?document.referrer:"")||"").toLowerCase();let i="Direct";r.source||r.campaign?i="Paid / Campaign":/perplexity|chatgpt|openai|claude|anthropic|copilot|you\.com/.test(s)?i="AI Search (GEO)":/google|bing|duckduckgo|yahoo/.test(s)?i="Organic Search":/linkedin|twitter|x\.com|reddit|youtube|instagram|facebook|tiktok/.test(s)?i="Social":s&&(i="Referral");const a=navigator.userAgent||"",c=/Edg\//.test(a)?"Edge":/Chrome\//.test(a)?"Chrome":/Safari\//.test(a)&&!/Chrome\//.test(a)?"Safari":/Firefox\//.test(a)?"Firefox":"Other",u=/iPhone|iPad|iPod/.test(a)?"iOS":/Android/.test(a)?"Android":/Mac OS X/.test(a)?"macOS":/Windows/.test(a)?"Windows":/Linux/.test(a)?"Linux":"Other";let h=!1,f=null;try{const y=document.createElement("canvas"),I=y.getContext("webgl2")||y.getContext("webgl");if(I){h=!!y.getContext("webgl2");const A=I.getExtension("WEBGL_debug_renderer_info");A&&(f=I.getParameter(A.UNMASKED_RENDERER_WEBGL))}}catch{}return{demographics:{locale:navigator.language||"en-US",languages:(navigator.languages||[navigator.language||"en-US"]).slice(0,4),timezone:e,regionHint:e.split("/")[0]||"Unknown",utm:r,acquisitionChannel:i},technographics:{browser:c,os:u,cores:navigator.hardwareConcurrency||null,memoryGb:navigator.deviceMemory||null,connectionType:navigator.connection?.effectiveType||"unknown",dpr:window.devicePixelRatio||1,touchPoints:navigator.maxTouchPoints||0,webgl2:h,webgpu:!!navigator.gpu,gpuRenderer:f,pwaStandalone:!!window.matchMedia?.("(display-mode: standalone)")?.matches}}}_getDeviceType(){if(typeof navigator>"u")return"Desktop";const e=navigator.userAgent;return/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(e)?/iPad|Tablet/i.test(e)?"Tablet":"Mobile":"Desktop"}_setupGlobalListeners(){typeof window>"u"||(document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"?this._flushCurrentDwells():this.lastActiveTime=Date.now()}),window.addEventListener("beforeunload",()=>{this._flushCurrentDwells()}),window.addEventListener("click",e=>{this.lastActiveTime=Date.now();const t=Date.now(),r={x:e.clientX,y:e.clientY,time:t,target:e.target?e.target.tagName+(e.target.className?"."+e.target.className.toString().split(" ")[0]:""):""};if(this._addBreadcrumb("click",{target:r.target,x:r.x,y:r.y}),this.clickHistory.push(r),this.clickHistory=this.clickHistory.filter(s=>t-s.time<1200),this.clickHistory.length>=3){const s=this.clickHistory.slice(-3);Math.max(Math.hypot(s[0].x-s[1].x,s[0].y-s[1].y),Math.hypot(s[1].x-s[2].x,s[1].y-s[2].y))<40&&(this.trackRageClick(r.target),this.clickHistory=[])}}),window.addEventListener("scroll",()=>{const e=document.documentElement,t=Math.max(1,e.scrollHeight-window.innerHeight),r=Math.min(100,Math.round(window.scrollY/t*100)),s=this.getCurrentSession();s?.behavioral&&r>(s.behavioral.maxScrollDepthPct||0)&&(s.behavioral.maxScrollDepthPct=r,this._recomputeIntent(s),this._updateSessionInStore(s))},{passive:!0}),window.addEventListener("error",e=>{this.trackError({type:"uncaught_exception",message:e.message||"Script error",filename:e.filename,lineno:e.lineno,colno:e.colno,stack:e.error?.stack||null})}),window.addEventListener("unhandledrejection",e=>{const t=e.reason;this.trackError({type:"unhandled_promise_rejection",message:typeof t=="string"?t:t?.message||"Promise rejection",stack:t?.stack||String(t)})}))}_startHeartbeat(){if(typeof window>"u")return;const e=setInterval(()=>{this._heartbeat()},5e3);typeof e?.unref=="function"&&e.unref()}_heartbeat(){const e=Date.now();if(e-this.lastActiveTime<12e4){const t=this.getCurrentSession();t&&(t.totalDurationSeconds=Math.round((e-this.sessionStartTime)/1e3),t.lastSeen=e,t.engagementScore=this._computeEngagementScore(t),this._updateSessionInStore(t),this._syncSessionToServer(!1))}}_addBreadcrumb(e,t={}){this.breadcrumbs.push({time:new Date().toISOString(),action:e,world:this.currentWorld,app:this.currentApp,data:t}),this.breadcrumbs.length>12&&this.breadcrumbs.shift()}startWorldDwell(e){e&&this.currentWorld!==e&&(this.currentWorld&&this.worldStartTime&&this.endWorldDwell(),this.currentWorld=e,this.worldStartTime=Date.now(),this._addBreadcrumb("enter_world",{world:e}))}endWorldDwell(){if(!this.currentWorld||!this.worldStartTime)return;const e=Math.max(1,Math.round((Date.now()-this.worldStartTime)/1e3)),t=this.currentWorld;this._recordWorldDuration(t,e),this._addBreadcrumb("exit_world",{world:t,durationSec:e}),this._syncSessionToServer(!1),this.currentWorld=null,this.worldStartTime=null}_recordWorldDuration(e,t){try{const r=this.getCurrentSession();r&&(r.worldsVisited[e]=(r.worldsVisited[e]||0)+t,this._updateSessionInStore(r));const s=JSON.parse(localStorage.getItem(ue.WORLD_DWELL)||"{}");s[e]||(s[e]={totalSeconds:0,visitCount:0,avgSeconds:0}),s[e].totalSeconds+=t,s[e].visitCount+=1,s[e].avgSeconds=Math.round(s[e].totalSeconds/s[e].visitCount),s[e].lastVisited=Date.now(),localStorage.setItem(ue.WORLD_DWELL,JSON.stringify(s))}catch{}}startAppDwell(e){e&&this.currentApp!==e&&(this.currentApp&&this.appStartTime&&this.endAppDwell(),this.currentApp=e,this.appStartTime=Date.now(),this._addBreadcrumb("enter_app",{app:e}))}endAppDwell(){if(!this.currentApp||!this.appStartTime)return;const e=Math.max(1,Math.round((Date.now()-this.appStartTime)/1e3)),t=this.currentApp;this._recordAppDuration(t,e),this._addBreadcrumb("exit_app",{app:t,durationSec:e}),this._syncSessionToServer(!1),this.currentApp=null,this.appStartTime=null}_recordAppDuration(e,t){try{const r=this.getCurrentSession();r&&(r.appsVisited[e]=(r.appsVisited[e]||0)+t,this._updateSessionInStore(r));const s=JSON.parse(localStorage.getItem(ue.APP_DWELL)||"{}");s[e]||(s[e]={totalSeconds:0,visitCount:0,avgSeconds:0}),s[e].totalSeconds+=t,s[e].visitCount+=1,s[e].avgSeconds=Math.round(s[e].totalSeconds/s[e].visitCount),s[e].lastVisited=Date.now(),localStorage.setItem(ue.APP_DWELL,JSON.stringify(s))}catch{}}trackFeature(e,t,r={}){try{const s=e||this.currentApp||this.currentWorld||"Global",i=`${s}::${t}`;this._addBreadcrumb("use_feature",{app:s,feature:t,...r});const a=this.getCurrentSession();a&&(a.featuresUsed[i]=(a.featuresUsed[i]||0)+1,this._updateSessionInStore(a));const c=JSON.parse(localStorage.getItem(ue.FEATURE_USAGE)||"{}");c[i]||(c[i]={app:s,feature:t,count:0,lastUsed:0}),c[i].count+=1,c[i].lastUsed=Date.now(),localStorage.setItem(ue.FEATURE_USAGE,JSON.stringify(c))}catch{}}trackRageClick(e){try{const t=this.getCurrentSession();t&&(t.rageClicksDetected=(t.rageClicksDetected||0)+1,this._updateSessionInStore(t)),this.trackError({type:"user_friction_rage_click",message:`Rapid repeated clicks on ${e}`,filename:window.location.pathname,isWarning:!0})}catch{}}trackError(e){try{const t={id:"err_"+Date.now().toString(36)+Math.random().toString(36).substring(2,6),timestamp:new Date().toISOString(),world:this.currentWorld||"N/A",app:this.currentApp||window?.location?.pathname||"N/A",type:e.type||"error",message:e.message||"Unknown error",filename:e.filename||"unknown",lineno:e.lineno||0,stack:e.stack||null,isWarning:!!e.isWarning,breadcrumbs:[...this.breadcrumbs],sessionId:this.sessionId,device:this._getDeviceType()},r=JSON.parse(localStorage.getItem(ue.ERRORS)||"[]");r.unshift(t),r.length>150&&r.pop(),localStorage.setItem(ue.ERRORS,JSON.stringify(r)),this._postToEndpoint("/.netlify/functions/analytics-ingest",{type:"error_incident",payload:t})}catch{}}submitFeedback({rating:e,liked:t,suggestions:r,appName:s,worldName:i,email:a,preferredReward:c,rewardCode:u,favoriteVotes:h}){try{const f=h||this.getFavoriteVotes(),y={id:"fb_"+Date.now().toString(36)+Math.random().toString(36).substring(2,6),timestamp:new Date().toISOString(),rating:Number(e)||5,liked:t||"",suggestions:r||"",app:s||this.currentApp||"General",world:i||this.currentWorld||"General",userEmail:a||null,preferredReward:c||null,rewardCode:u||null,favoriteVotes:f,sessionId:this.sessionId,timeOnSiteSeconds:Math.round((Date.now()-this.sessionStartTime)/1e3)},I=JSON.parse(localStorage.getItem(ue.FEEDBACK)||"[]");return I.unshift(y),I.length>200&&I.pop(),localStorage.setItem(ue.FEEDBACK,JSON.stringify(I)),this._addBreadcrumb("submitted_feedback",{rating:e,liked:t,suggestions:r}),this._postToEndpoint("/.netlify/functions/analytics-ingest",{type:"user_feedback",payload:y}),{success:!0,entry:y}}catch(f){return{success:!1,error:f.message}}}getFavoriteVotes(){try{const e=localStorage.getItem(ue.FAVORITE_VOTES),t=e?JSON.parse(e):null;return{tintColor:t?.tintColor||null,background:t?.background||null,app:t?.app||null}}catch{return{tintColor:null,background:null,app:null}}}submitFavoriteVote({category:e,value:t,label:r,appName:s,worldName:i}){if(!["tintColor","background","app"].includes(e)||!t)return{success:!1,error:"Invalid vote category or value"};try{const c=this.getFavoriteVotes(),u={id:"vote_"+Date.now().toString(36)+Math.random().toString(36).substring(2,6),timestamp:new Date().toISOString(),category:e,value:String(t),label:String(r||t),appName:s||this.currentApp||"General",worldName:i||this.currentWorld||"General",sessionId:this.sessionId,visitorId:this.visitorId,path:typeof window<"u"?window.location.pathname:"/"},h={...c,[e]:{value:u.value,label:u.label,timestamp:u.timestamp}};return localStorage.setItem(ue.FAVORITE_VOTES,JSON.stringify(h)),this._addBreadcrumb("submitted_favorite_vote",{category:e,value:u.value}),this._postToEndpoint("/.netlify/functions/analytics-ingest",{type:"favorite_vote",payload:u}),{success:!0,entry:u,votes:h}}catch(c){return{success:!1,error:c.message}}}_recordAbEvent(e,t){try{const r={id:"ab_"+Date.now().toString(36)+Math.random().toString(36).substring(2,6),timestamp:new Date().toISOString(),type:e,sessionId:this.sessionId,visitorId:this.visitorId,...t,experiments:Sh()};if(typeof localStorage<"u"){const s=JSON.parse(localStorage.getItem(ue.AB_EVENTS)||"[]");s.unshift(r),s.length>300&&s.pop(),localStorage.setItem(ue.AB_EVENTS,JSON.stringify(s))}return this._addBreadcrumb(e,t),this._postToEndpoint("/.netlify/functions/analytics-ingest",{type:e,payload:r}),r}catch{return null}}trackExperimentOverride(e,t,r){return this._recordAbEvent("experiment_override",{factor:String(e||""),fromValue:t==null?null:String(t),toValue:r==null?null:String(r)})}trackAutoTourEvent(e,t={}){return this._recordAbEvent("auto_tour_metric",{eventName:String(e||""),...t})}_computeEngagementScore(e){let t=50;const r=e.totalDurationSeconds||0;r>300?t+=30:r>120?t+=20:r>45?t+=10:r<10&&(t-=15);const s=Object.keys(e.worldsVisited||{}).length;t+=Math.min(s*4,15);const i=Object.values(e.featuresUsed||{}).reduce((a,c)=>a+c,0);return t+=Math.min(i*3,15),e.rageClicksDetected>0&&(t-=Math.min(e.rageClicksDetected*8,25)),Math.max(0,Math.min(100,t))}_flushCurrentDwells(){if(this.currentWorld&&this.worldStartTime){const e=Math.max(1,Math.round((Date.now()-this.worldStartTime)/1e3));this._recordWorldDuration(this.currentWorld,e),this.worldStartTime=Date.now()}if(this.currentApp&&this.appStartTime){const e=Math.max(1,Math.round((Date.now()-this.appStartTime)/1e3));this._recordAppDuration(this.currentApp,e),this.appStartTime=Date.now()}this._syncSessionToServer(!0,!0)}getCurrentSession(){try{return JSON.parse(localStorage.getItem(ue.SESSIONS)||"{}")[this.sessionId]||null}catch{return null}}_updateSessionInStore(e){try{const t=JSON.parse(localStorage.getItem(ue.SESSIONS)||"{}");t[e.sessionId]=e;const r=Object.keys(t);r.length>50&&delete t[r[0]],localStorage.setItem(ue.SESSIONS,JSON.stringify(t))}catch{}}_isLocalDev(){return typeof window<"u"&&(window.location.hostname==="localhost"||window.location.hostname==="127.0.0.1")}_syncSessionToServer(e=!1,t=!1){if(this._isLocalDev())return;const r=Date.now();if(!e&&r-(this._lastServerSync||0)<25e3)return;const s=this.getCurrentSession();s&&(this._lastServerSync=r,this._postToEndpoint("/.netlify/functions/analytics-ingest",{type:"session_sync",payload:s},t))}_postToEndpoint(e,t,r=!1){if(!(typeof fetch>"u")&&!this._isLocalDev())try{const s=JSON.stringify(t);if(r&&typeof navigator<"u"&&typeof navigator.sendBeacon=="function"){const i=new Blob([s],{type:"application/json"});if(navigator.sendBeacon(e,i))return}fetch(e,{method:"POST",headers:{"Content-Type":"application/json"},body:s,keepalive:!0}).catch(()=>{})}catch{}}_recomputeIntent(e){if(!e)return;const t=e.behavioral||(e.behavioral={maxScrollDepthPct:0,pagesVisited:[],intentEvents:[],intentScore:20,intentTier:"Cold",inferredPersona:"Explorer"}),r=e.firmographics||{},s={maya_query:10,sandbox_opened:15,enter_experience_clicked:15,passport_activated:20,assessment_completed:25,stack_selected:25,checkout_initiated:35};let i=20+Math.min(15,Math.round((t.maxScrollDepthPct||0)*.15));i+=Math.min(15,Object.keys(e.worldsVisited||{}).length*3),r.accountType==="Corporate"&&(i+=10);for(const u of t.intentEvents||[])i+=s[u.name]||5;i=Math.min(100,i),t.intentScore=i,t.intentTier=i>=70?"Hot":i>=35?"Warm":"Cold";const a=String(r.roleInterest||r.selectedStack||"").toLowerCase(),c=Object.keys(e.worldsVisited||{}).join(" ").toLowerCase();a.includes("real-estate")||c.includes("sphinx")?t.inferredPersona="Real Estate & Geospatial Buyer":a.includes("quant")||c.includes("contango")||c.includes("liquid")?t.inferredPersona="Quant & Finance Trader":a.includes("enterprise-infra")||c.includes("lightspeed")||c.includes("matrix")?t.inferredPersona="AI CTO & Infrastructure":(a.includes("autonomous-founder")||c.includes("pyramid")||c.includes("autopilot"))&&(t.inferredPersona="Autonomous Founder")}enrichFirmographics(e={}){const t=this.getCurrentSession();if(!t)return;const r=t.firmographics||(t.firmographics={});if(e.email&&String(e.email).includes("@")){const s=String(e.email).split("@")[1].toLowerCase();r.emailDomain=s;const i=new Set(["gmail.com","yahoo.com","hotmail.com","outlook.com","icloud.com","proton.me","protonmail.com","aol.com"]);r.accountType=i.has(s)?"Personal":"Corporate"}["companySize","industry","roleInterest","teamScale","selectedStack"].forEach(s=>{e[s]&&(r[s]=e[s])}),this._recomputeIntent(t),this._updateSessionInStore(t),this._syncSessionToServer(!0)}trackIntent(e,t={}){const r=this.getCurrentSession();if(!r)return;const s=r.behavioral||(r.behavioral={maxScrollDepthPct:0,pagesVisited:[],intentEvents:[],intentScore:20,intentTier:"Cold",inferredPersona:"Explorer"}),i=typeof window<"u"?window.location.pathname:"/";s.pagesVisited.includes(i)||s.pagesVisited.push(i),s.intentEvents=[{name:e,metadata:t,ts:Date.now()},...s.intentEvents||[]].slice(0,30),this._recomputeIntent(r),this._updateSessionInStore(r),this._addBreadcrumb("intent",{eventName:e,...t}),this._syncSessionToServer(!0),this._postToEndpoint("/.netlify/functions/analytics-ingest",{type:"intent_event",payload:{sessionId:this.sessionId,visitorId:this.visitorId,appName:t?.appId||this.currentApp||this.currentWorld||"Global",path:i,eventName:e,metadata:t,intentScore:r.behavioral.intentScore,intentTier:r.behavioral.intentTier,inferredPersona:r.behavioral.inferredPersona}})}_normalizeFeedbackEntry(e,t="Global"){if(!e||typeof e!="object")return null;const r=Number(e.rating),s=Number.isFinite(r)?Math.max(1,Math.min(5,r)):5,i=e.liked??e.favorite??"",a=e.suggestions??e.improvements??"",c=e.timestamp||e.submittedAt||new Date().toISOString(),u=e.id||`${c}|${i}|${a}`;return{...e,id:u,app:e.app||t,rating:s,liked:i,suggestions:a,timestamp:c}}_mergeFeedbackLists(e=[],t=[]){const r=[],s=new Set;for(const i of[...Array.isArray(e)?e:[],...Array.isArray(t)?t:[]]){const a=this._normalizeFeedbackEntry(i,i?.app||"Global");if(!a)continue;const c=a.id||`${a.timestamp}|${a.liked}|${a.suggestions}`;s.has(c)||(s.add(c),r.push(a))}return r.sort((i,a)=>new Date(a.timestamp||0).getTime()-new Date(i.timestamp||0).getTime())}_getMergedLocalFeedback(){let e=[],t=[];try{const r=JSON.parse(localStorage.getItem(ue.FEEDBACK)||"[]");Array.isArray(r)&&(e=r.map(s=>this._normalizeFeedbackEntry(s,"Global")).filter(Boolean))}catch{}try{const r=JSON.parse(localStorage.getItem("mindwave_feedback_submissions")||"[]");Array.isArray(r)&&(t=r.map(s=>this._normalizeFeedbackEntry(s,"MindWave")).filter(Boolean))}catch{}return this._mergeFeedbackLists(e,t)}async fetchRemoteAnalyticsData(){const e=this.getAllAnalyticsData();if(typeof fetch>"u"||this._isLocalDev())return{...e,dataSource:"local"};try{const t=await Qn(),r=await fetch("/.netlify/functions/analytics-ingest",{method:"GET",headers:t});if(!r.ok)return{...e,dataSource:"local"};const s=await r.json();if(s&&s.source==="supabase"&&(Array.isArray(s.sessions)&&s.sessions.length>0||Array.isArray(s.feedback)&&s.feedback.length>0||Array.isArray(s.errors)&&s.errors.length>0||(s.mindwaveEmbed?.totalEvents||0)>0||(s.sphinxEmbed?.totalEvents||0)>0||(s.mayaEmbed?.totalEvents||0)>0)){const a=this._mergeFeedbackLists(s.feedback||[],e.feedback||[]),c=a.length>0?(a.reduce((y,I)=>y+(Number(I.rating)||5),0)/a.length).toFixed(1):s.kpis?.csatScore||e.kpis?.csatScore||"5.0",u=s.mindwaveEmbed?.totalEvents>0?s.mindwaveEmbed:e.mindwaveEmbed,h=s.sphinxEmbed?.totalEvents>0?s.sphinxEmbed:e.sphinxEmbed,f=s.mayaEmbed?.totalEvents>0?s.mayaEmbed:e.mayaEmbed;return{...e,...s,feedback:a,mindwaveEmbed:u,sphinxEmbed:h,mayaEmbed:f,abExperiments:s.abExperiments||e.abExperiments,favoriteVotes:s.favoriteVotes||e.favoriteVotes,kpis:{...e.kpis||{},...s.kpis||{},totalFeedback:a.length,csatScore:c,mindwavePlays:u?.totalPlays||0,mindwaveListenSeconds:u?.totalListenSeconds||0,mindwaveActiveHosts:u?.uniqueHosts||0,sphinxOpens:h?.totalOpens||0,sphinxProfileSaves:h?.profileSaves||0,sphinxActiveHosts:h?.uniqueHosts||0,mayaEmbedImpressions:f?.totalImpressions||0,mayaEmbedOpens:f?.totalOpens||0,mayaEmbedTurns:f?.totalTurns||0,mayaEmbedActiveSeconds:f?.totalActiveSeconds||0,mayaEmbedActiveHosts:f?.uniqueHosts||0,mayaEmbedLeads:f?.totalLeads||0},settings:e.settings,dataSource:"supabase"}}}catch{}return{...e,dataSource:"local"}}getAllAnalyticsData(){try{const e=Object.values(JSON.parse(localStorage.getItem(ue.SESSIONS)||"{}")),t=JSON.parse(localStorage.getItem(ue.WORLD_DWELL)||"{}"),r=JSON.parse(localStorage.getItem(ue.APP_DWELL)||"{}"),s=JSON.parse(localStorage.getItem(ue.PAGE_USAGE)||"{}"),i=JSON.parse(localStorage.getItem(ue.FEATURE_USAGE)||"{}"),a=JSON.parse(localStorage.getItem(ue.ERRORS)||"[]"),c=this._getMergedLocalFeedback(),u=JSON.parse(localStorage.getItem(ue.AB_EVENTS)||"[]"),h=bh(e,u,c),f=kh(a0()),y=Ph(g0()),I=Rh(h0()),A=this.getFavoriteVotes(),C={tintColor:A.tintColor?{[A.tintColor.label||A.tintColor.value]:1}:{},background:A.background?{[A.background.label||A.background.value]:1}:{},app:A.app?{[A.app.label||A.app.value]:1}:{}},P=JSON.parse(localStorage.getItem(ue.SETTINGS)||JSON.stringify({recipientEmail:Ys})),S={};for(const m of e){const E=m.behavioral?.pagesVisited||[m.entryPath||"/"];for(const T of E)s[T]||(s[T]={path:T,app:"Global",visits:0,totalSeconds:0,avgSeconds:0,maxScrollPct:0,rageClicks:0}),s[T].visits=Math.max(s[T].visits,1),s[T].maxScrollPct=Math.max(s[T].maxScrollPct||0,m.behavioral?.maxScrollDepthPct||0),s[T].rageClicks+=m.rageClicksDetected||0}for(const m of Object.values(i))if(/maya/i.test(m.feature||"")){const E=String(m.app||"sentaient").toLowerCase();S[E]||(S[E]={turns:0,avgLatencyMs:0,topics:[]}),S[E].turns+=m.count||1}const M=e.length||1,U=e.reduce((m,E)=>m+(E.totalDurationSeconds||0),0),V=Math.round(U/M),D=Math.round(e.reduce((m,E)=>m+(E.engagementScore||50),0)/M),O=c.length>0?(c.reduce((m,E)=>m+(Number(E.rating)||5),0)/c.length).toFixed(1):"5.0",L=(m,E)=>{const T={};for(const v of m){const q=E(v)||"Unknown";T[q]=(T[q]||0)+1}return Object.entries(T).map(([v,q])=>({name:v,count:q})).sort((v,q)=>q.count-v.count)},_=Math.round(e.reduce((m,E)=>m+(E.behavioral?.intentScore||20),0)/M),p=e.filter(m=>(m.behavioral?.intentScore||0)>=70).length,w=e.filter(m=>m.firmographics?.accountType==="Corporate").length;return{kpis:{totalSessions:M,totalSecondsOnSite:U,avgSecondsOnSite:V,avgEngagementScore:D,csatScore:O,totalErrors:a.length,totalFeedback:c.length,avgIntentScore:_,highIntentSessions:p,corporateAccounts:w,mindwavePlays:f.totalPlays,mindwaveListenSeconds:f.totalListenSeconds,mindwaveActiveHosts:f.uniqueHosts,sphinxOpens:y.totalOpens,sphinxProfileSaves:y.profileSaves,sphinxActiveHosts:y.uniqueHosts,mayaEmbedImpressions:I.totalImpressions,mayaEmbedOpens:I.totalOpens,mayaEmbedTurns:I.totalTurns,mayaEmbedActiveSeconds:I.totalActiveSeconds,mayaEmbedActiveHosts:I.uniqueHosts,mayaEmbedLeads:I.totalLeads},audience:{byChannel:L(e,m=>m.demographics?.acquisitionChannel||"Direct"),byTimezone:L(e,m=>m.demographics?.timezone||"Unknown").slice(0,8),byLocale:L(e,m=>m.demographics?.locale||"en-US"),byPersona:L(e,m=>m.behavioral?.inferredPersona||"Explorer"),byIntentTier:L(e,m=>m.behavioral?.intentTier||"Cold"),byIndustry:L(e.filter(m=>m.firmographics?.industry),m=>m.firmographics.industry),byStack:L(e.filter(m=>m.firmographics?.selectedStack),m=>m.firmographics.selectedStack),byBrowser:L(e,m=>m.technographics?.browser||"Other"),byOS:L(e,m=>m.technographics?.os||"Other"),webgpuCount:e.filter(m=>m.technographics?.webgpu).length,webgl2Count:e.filter(m=>m.technographics?.webgl2).length},sessions:e,worlds:t,apps:r,pages:s,features:i,mayaByApp:S,mindwaveEmbed:f,sphinxEmbed:y,mayaEmbed:I,abExperiments:h,favoriteVotes:C,errors:a,feedback:c,settings:P}}catch{return{kpis:{},sessions:[],worlds:{},apps:{},features:{},mindwaveEmbed:kh([]),sphinxEmbed:Ph([]),mayaEmbed:Rh([]),abExperiments:bh([],[],[]),favoriteVotes:{tintColor:{},background:{},app:{}},errors:[],feedback:[],settings:{recipientEmail:Ys}}}}generateDailyEmailHtml(e=Ys){const t=this.getAllAnalyticsData(),{kpis:r,worlds:s,apps:i,features:a,errors:c,feedback:u,mindwaveEmbed:h={},mayaEmbed:f={}}=t,y=Object.entries(s).sort((S,M)=>M[1].totalSeconds-S[1].totalSeconds).slice(0,5);Object.entries(i).sort((S,M)=>M[1].totalSeconds-S[1].totalSeconds).slice(0,5);const I=Object.values(a).sort((S,M)=>M.count-S.count).slice(0,5),A=u.slice(0,5),C=c.slice(0,5),P=S=>{if(!S)return"0s";const M=Math.floor(S/60),U=S%60;return M>0?`${M}m ${U}s`:`${U}s`};return`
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
        <div class="kpi-value">${P(r.avgSecondsOnSite)}</div>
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
          ${y.length>0?y.map(([S,M])=>`
            <tr>
              <td style="font-weight: 600; color: #f8fafc;">${S}</td>
              <td style="color: #38bdf8;">${P(M.totalSeconds)}</td>
              <td>${M.visitCount}</td>
              <td>${P(M.avgSeconds)}</td>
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
          ${I.length>0?I.map(S=>`
            <tr>
              <td style="font-weight: 600; color: #f8fafc;">${S.feature}</td>
              <td><span class="badge">${S.app}</span></td>
              <td style="color: #38bdf8; font-weight: 700;">${S.count} actions</td>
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
            <td style="color: #38bdf8; font-weight: 700;">${P(h.totalListenSeconds)}</td>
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
            <td style="color: #a855f7; font-weight: 700;">${P(f.totalActiveSeconds)}</td>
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
          ${f.byHostDomain.slice(0,5).map(S=>`
            <tr>
              <td style="font-weight: 600; color: #f8fafc;">${S.domain}</td>
              <td>${S.appId}</td>
              <td>${S.impressions}</td>
              <td>${S.opens}</td>
              <td>${S.turns}</td>
              <td style="color: #38bdf8;">${P(S.activeSeconds)}</td>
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
      ${A.length>0?A.map(S=>`
        <div class="quote-box">
          <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
            <span style="color: #facc15; font-weight: 700;">${"★".repeat(S.rating)}${"☆".repeat(5-S.rating)} (${S.app||"App"})</span>
            <span style="font-size: 11px; color: #64748b;">${new Date(S.timestamp).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</span>
          </div>
          ${S.liked?`<p style="margin: 4px 0 2px 0;"><strong>What they liked:</strong> ${S.liked}</p>`:""}
          ${S.suggestions?`<p style="margin: 2px 0 0 0; color: #38bdf8;"><strong>Suggestion:</strong> ${S.suggestions}</p>`:""}
        </div>
      `).join(""):'<p style="color: #64748b; font-size: 13px;">No explicit user feedback submitted today.</p>'}
    </div>

    <!-- Broken Features & Error Incident Alert -->
    <div class="card" style="border-color: ${C.length>0?"#7f1d1d":"#1e293b"};">
      <h2 style="color: ${C.length>0?"#f87171":"#94a3b8"};">Incident & Error Log (${C.length} detected)</h2>
      ${C.length>0?C.map(S=>`
        <div style="background: #18121f; border-left: 3px solid #ef4444; padding: 8px 12px; margin-bottom: 8px; border-radius: 0 6px 6px 0; font-size: 12px;">
          <div style="display: flex; justify-content: space-between; font-weight: 700; color: #fca5a5;">
            <span>[${S.world||S.app||"Global"}] ${S.type}</span>
            <span style="font-size: 10px; color: #94a3b8;">${new Date(S.timestamp).toLocaleTimeString()}</span>
          </div>
          <div style="color: #cbd5e1; margin-top: 3px; font-family: monospace;">${S.message}</div>
        </div>
      `).join(""):'<p style="color: #10b981; font-size: 13px;">✓ Zero crash incidents or broken features reported today.</p>'}
    </div>

    <div style="text-align: center; color: #475569; font-size: 11px; margin-top: 24px;">
      sentAIent Autonomous Analytics Platform • Sent to ${e} • Generated Automatically
    </div>
  </div>
</body>
</html>
    `}async sendDailyDigest(e=Ys){const t=this.generateDailyEmailHtml(e);try{localStorage.setItem(ue.SETTINGS,JSON.stringify({recipientEmail:e}))}catch{}const r=await Qn({"Content-Type":"application/json"}),s=await fetch("/.netlify/functions/daily-analytics-digest",{method:"POST",headers:r,body:JSON.stringify({recipient:e,html:t,subject:`sentAIent Daily Analytics Digest — ${new Date().toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}`})}),i=await s.json().catch(()=>({}));if(!s.ok||i.success===!1)throw new Error(i.error||`Digest dispatch failed (HTTP ${s.status})`);return{success:!0,...i}}}const Dh=new y0;/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Yp=(...n)=>n.filter((e,t,r)=>!!e&&e.trim()!==""&&r.indexOf(e)===t).join(" ").trim();/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const _0=n=>n.replace(/([a-z0-9])([A-Z])/g,"$1-$2").toLowerCase();/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const w0=n=>n.replace(/^([A-Z])|[\s-_]+(\w)/g,(e,t,r)=>r?r.toUpperCase():t.toLowerCase());/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Nh=n=>{const e=w0(n);return e.charAt(0).toUpperCase()+e.slice(1)};/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var zo={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"};/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const v0=n=>{for(const e in n)if(e.startsWith("aria-")||e==="role"||e==="title")return!0;return!1},Qp=ge.createContext({});function T1({children:n,size:e,color:t,strokeWidth:r,absoluteStrokeWidth:s,className:i}){const a=ge.useMemo(()=>({size:e,color:t,strokeWidth:r,absoluteStrokeWidth:s,className:i}),[e,t,r,s,i]);return ge.createElement(Qp.Provider,{value:a},n)}const E0=()=>ge.useContext(Qp),I0=ge.forwardRef(({color:n,size:e,strokeWidth:t,absoluteStrokeWidth:r,className:s="",children:i,iconNode:a,...c},u)=>{const{size:h=24,strokeWidth:f=2,absoluteStrokeWidth:y=!1,color:I="currentColor",className:A=""}=E0()??{},C=r??y?Number(t??f)*24/Number(e??h):t??f;return ge.createElement("svg",{ref:u,...zo,width:e??h??zo.width,height:e??h??zo.height,stroke:n??I,strokeWidth:C,className:Yp("lucide",A,s),...!i&&!v0(c)&&{"aria-hidden":"true"},...c},[...a.map(([P,S])=>ge.createElement(P,S)),...Array.isArray(i)?i:[i]])});/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const H=(n,e)=>{const t=ge.forwardRef(({className:r,...s},i)=>ge.createElement(I0,{ref:i,iconNode:e,className:Yp(`lucide-${_0(Nh(n))}`,`lucide-${n}`,r),...s}));return t.displayName=Nh(n),t};/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const T0=[["path",{d:"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2",key:"169zse"}]],S1=H("activity",T0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const S0=[["path",{d:"M5 12h14",key:"1ays0h"}],["path",{d:"m12 5 7 7-7 7",key:"xquz4c"}]],b1=H("arrow-right",S0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const b0=[["path",{d:"M2 10v3",key:"1fnikh"}],["path",{d:"M6 6v11",key:"11sgs0"}],["path",{d:"M10 3v18",key:"yhl04a"}],["path",{d:"M14 8v7",key:"3a1oy3"}],["path",{d:"M18 5v13",key:"123xd1"}],["path",{d:"M22 10v3",key:"154ddg"}]],A1=H("audio-lines",b0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const A0=[["path",{d:"M12 7v14",key:"1akyts"}],["path",{d:"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z",key:"ruj8y"}]],k1=H("book-open",A0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const k0=[["path",{d:"M12 18V5",key:"adv99a"}],["path",{d:"M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4",key:"1e3is1"}],["path",{d:"M17.598 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.598 1.5",key:"1gqd8o"}],["path",{d:"M17.997 5.125a4 4 0 0 1 2.526 5.77",key:"iwvgf7"}],["path",{d:"M18 18a4 4 0 0 0 2-7.464",key:"efp6ie"}],["path",{d:"M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517",key:"1gq6am"}],["path",{d:"M6 18a4 4 0 0 1-2-7.464",key:"k1g0md"}],["path",{d:"M6.003 5.125a4 4 0 0 0-2.526 5.77",key:"q97ue3"}]],R1=H("brain",k0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const R0=[["path",{d:"M16 14v2.2l1.6 1",key:"fo4ql5"}],["path",{d:"M16 2v4",key:"4m81vk"}],["path",{d:"M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5",key:"1osxxc"}],["path",{d:"M3 10h5",key:"r794hk"}],["path",{d:"M8 2v4",key:"1cmpym"}],["circle",{cx:"16",cy:"16",r:"6",key:"qoo3c4"}]],C1=H("calendar-clock",R0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const C0=[["path",{d:"M8 2v4",key:"1cmpym"}],["path",{d:"M16 2v4",key:"4m81vk"}],["rect",{width:"18",height:"18",x:"3",y:"4",rx:"2",key:"1hopcy"}],["path",{d:"M3 10h18",key:"8toen8"}]],P1=H("calendar",C0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const P0=[["path",{d:"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z",key:"18u6gg"}],["circle",{cx:"12",cy:"13",r:"3",key:"1vg3eu"}]],D1=H("camera",P0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const D0=[["path",{d:"M14.564 14.558a3 3 0 1 1-4.122-4.121",key:"1rnrzw"}],["path",{d:"m2 2 20 20",key:"1ooewy"}],["path",{d:"M20 20H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 .819-.175",key:"1x3arw"}],["path",{d:"M9.695 4.024A2 2 0 0 1 10.004 4h3.993a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v7.344",key:"1i84u0"}]],N1=H("camera-off",D0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const N0=[["path",{d:"M3 3v16a2 2 0 0 0 2 2h16",key:"c24i48"}],["path",{d:"M18 17V9",key:"2bz60n"}],["path",{d:"M13 17V5",key:"1frdt8"}],["path",{d:"M8 17v-3",key:"17ska0"}]],O1=H("chart-column",N0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const O0=[["path",{d:"M20 6 9 17l-5-5",key:"1gmf2c"}]],M1=H("check",O0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const M0=[["path",{d:"m15 18-6-6 6-6",key:"1wnfg3"}]],V1=H("chevron-left",M0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const V0=[["path",{d:"m9 18 6-6-6-6",key:"mthhwq"}]],L1=H("chevron-right",V0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const L0=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"12",x2:"12",y1:"8",y2:"12",key:"1pkeuh"}],["line",{x1:"12",x2:"12.01",y1:"16",y2:"16",key:"4dfq90"}]],x1=H("circle-alert",L0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const x0=[["path",{d:"m12.296 3.464 3.02 3.956",key:"qash78"}],["path",{d:"M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z",key:"1h7j8b"}],["path",{d:"M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",key:"4lm6w1"}],["path",{d:"m6.18 5.276 3.1 3.899",key:"zjj9t3"}]],F1=H("clapperboard",x0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const F0=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M12 3v18",key:"108xh3"}]],U1=H("columns-2",F0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const U0=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z",key:"9ktpf1"}]],$1=H("compass",U0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const $0=[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2",key:"17jyea"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",key:"zix9uf"}]],B1=H("copy",$0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const B0=[["path",{d:"M12 15V3",key:"m9g1x1"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}],["path",{d:"m7 10 5 5 5-5",key:"brsn70"}]],z1=H("download",B0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const z0=[["circle",{cx:"12",cy:"12",r:"1",key:"41hilf"}],["circle",{cx:"19",cy:"12",r:"1",key:"1wjl8i"}],["circle",{cx:"5",cy:"12",r:"1",key:"1pcz8c"}]],j1=H("ellipsis",z0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const j0=[["path",{d:"M15 3h6v6",key:"1q9fwt"}],["path",{d:"M10 14 21 3",key:"gplh6r"}],["path",{d:"M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6",key:"a6xqqp"}]],q1=H("external-link",j0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const q0=[["path",{d:"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49",key:"ct8e1f"}],["path",{d:"M14.084 14.158a3 3 0 0 1-4.242-4.242",key:"151rxh"}],["path",{d:"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143",key:"13bj9a"}],["path",{d:"m2 2 20 20",key:"1ooewy"}]],H1=H("eye-off",q0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const H0=[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",key:"1nclc0"}],["circle",{cx:"12",cy:"12",r:"3",key:"1v7zrd"}]],W1=H("eye",H0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const W0=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}],["path",{d:"M7 3v18",key:"bbkbws"}],["path",{d:"M3 7.5h4",key:"zfgn84"}],["path",{d:"M3 12h18",key:"1i2n21"}],["path",{d:"M3 16.5h4",key:"1230mu"}],["path",{d:"M17 3v18",key:"in4fa5"}],["path",{d:"M17 7.5h4",key:"myr1c1"}],["path",{d:"M17 16.5h4",key:"go4c1d"}]],G1=H("film",W0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const G0=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20",key:"13o1zl"}],["path",{d:"M2 12h20",key:"9i4pu4"}]],K1=H("globe",G0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const K0=[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}],["path",{d:"M12 7v5l4 2",key:"1fdv2h"}]],J1=H("history",K0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const J0=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",ry:"2",key:"1m3agn"}],["circle",{cx:"9",cy:"9",r:"2",key:"af1f0g"}],["path",{d:"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21",key:"1xmnt7"}]],Y1=H("image",J0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Y0=[["path",{d:"M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z",key:"1s6t7t"}],["circle",{cx:"16.5",cy:"7.5",r:".5",fill:"currentColor",key:"w0ekpg"}]],Q1=H("key-round",Y0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Q0=[["path",{d:"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z",key:"zw3jo"}],["path",{d:"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12",key:"1wduqc"}],["path",{d:"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17",key:"kqbvx6"}]],X1=H("layers",Q0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const X0=[["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2",key:"1w4ew1"}],["path",{d:"M7 11V7a5 5 0 0 1 10 0v4",key:"fwvmzm"}]],Z1=H("lock",X0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const Z0=[["path",{d:"M15 3h6v6",key:"1q9fwt"}],["path",{d:"m21 3-7 7",key:"1l2asr"}],["path",{d:"m3 21 7-7",key:"tjx5ai"}],["path",{d:"M9 21H3v-6",key:"wtvkvv"}]],ek=H("maximize-2",Z0);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const eA=[["path",{d:"M19 19H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.7.7 0 0 1 2 21.286V5a2 2 0 0 1 1.184-1.826",key:"1wyg69"}],["path",{d:"m2 2 20 20",key:"1ooewy"}],["path",{d:"M8.656 3H20a2 2 0 0 1 2 2v11.344",key:"mhl4k6"}]],tk=H("message-square-off",eA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const tA=[["path",{d:"M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z",key:"18887p"}]],nk=H("message-square",tA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const nA=[["path",{d:"M12 19v3",key:"npa21l"}],["path",{d:"M15 9.34V5a3 3 0 0 0-5.68-1.33",key:"1gzdoj"}],["path",{d:"M16.95 16.95A7 7 0 0 1 5 12v-2",key:"cqa7eg"}],["path",{d:"M18.89 13.23A7 7 0 0 0 19 12v-2",key:"16hl24"}],["path",{d:"m2 2 20 20",key:"1ooewy"}],["path",{d:"M9 9v3a3 3 0 0 0 5.12 2.12",key:"r2i35w"}]],rk=H("mic-off",nA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const rA=[["path",{d:"M12 19v3",key:"npa21l"}],["path",{d:"M19 10v2a7 7 0 0 1-14 0v-2",key:"1vc78b"}],["rect",{x:"9",y:"2",width:"6",height:"13",rx:"3",key:"s6n7sd"}]],sk=H("mic",rA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const sA=[["path",{d:"m14 10 7-7",key:"oa77jy"}],["path",{d:"M20 10h-6V4",key:"mjg0md"}],["path",{d:"m3 21 7-7",key:"tjx5ai"}],["path",{d:"M4 14h6v6",key:"rmj7iw"}]],ik=H("minimize-2",sA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const iA=[["path",{d:"M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z",key:"e79jfc"}],["circle",{cx:"13.5",cy:"6.5",r:".5",fill:"currentColor",key:"1okk4w"}],["circle",{cx:"17.5",cy:"10.5",r:".5",fill:"currentColor",key:"f64h9f"}],["circle",{cx:"6.5",cy:"12.5",r:".5",fill:"currentColor",key:"qy21gx"}],["circle",{cx:"8.5",cy:"7.5",r:".5",fill:"currentColor",key:"fotxhn"}]],ok=H("palette",iA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const oA=[["path",{d:"m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551",key:"1miecu"}]],ak=H("paperclip",oA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const aA=[["rect",{x:"14",y:"3",width:"5",height:"18",rx:"1",key:"kaeet6"}],["rect",{x:"5",y:"3",width:"5",height:"18",rx:"1",key:"1wsw3u"}]],ck=H("pause",aA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const cA=[["path",{d:"M13 2a9 9 0 0 1 9 9",key:"1itnx2"}],["path",{d:"M13 6a5 5 0 0 1 5 5",key:"11nki7"}],["path",{d:"M13.832 16.568a1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 6.392 6.384",key:"9njp5v"}]],lk=H("phone-call",cA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const lA=[["path",{d:"M10.1 13.9a14 14 0 0 0 3.732 2.668 1 1 0 0 0 1.213-.303l.355-.465A2 2 0 0 1 17 15h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2 18 18 0 0 1-12.728-5.272",key:"1wngk7"}],["path",{d:"M22 2 2 22",key:"y4kqgn"}],["path",{d:"M4.76 13.582A18 18 0 0 1 2 4a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v3a2 2 0 0 1-.8 1.6l-.468.351a1 1 0 0 0-.292 1.233 14 14 0 0 0 .244.473",key:"10hv5p"}]],uk=H("phone-off",lA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const uA=[["path",{d:"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z",key:"10ikf1"}]],hk=H("play",uA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const hA=[["path",{d:"M12 22v-5",key:"1ega77"}],["path",{d:"M15 8V2",key:"18g5xt"}],["path",{d:"M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z",key:"1xoxul"}],["path",{d:"M9 8V2",key:"14iosj"}]],dk=H("plug",hA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const dA=[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8",key:"1357e3"}],["path",{d:"M3 3v5h5",key:"1xhq8a"}]],fk=H("rotate-ccw",dA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const fA=[["path",{d:"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",key:"1c8476"}],["path",{d:"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7",key:"1ydtos"}],["path",{d:"M7 3v4a1 1 0 0 0 1 1h7",key:"t51u73"}]],pk=H("save",fA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const pA=[["path",{d:"m21 21-4.34-4.34",key:"14j7rj"}],["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}]],mk=H("search",pA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const mA=[["path",{d:"M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z",key:"1ffxy3"}],["path",{d:"m21.854 2.147-10.94 10.939",key:"12cjpa"}]],gk=H("send",mA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const gA=[["path",{d:"m18 14 4 4-4 4",key:"10pe0f"}],["path",{d:"m18 2 4 4-4 4",key:"pucp1d"}],["path",{d:"M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22",key:"1ailkh"}],["path",{d:"M2 6h1.972a4 4 0 0 1 3.6 2.2",key:"km57vx"}],["path",{d:"M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45",key:"os18l9"}]],yk=H("shuffle",gA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const yA=[["path",{d:"M10 5H3",key:"1qgfaw"}],["path",{d:"M12 19H3",key:"yhmn1j"}],["path",{d:"M14 3v4",key:"1sua03"}],["path",{d:"M16 17v4",key:"1q0r14"}],["path",{d:"M21 12h-9",key:"1o4lsq"}],["path",{d:"M21 19h-5",key:"1rlt1p"}],["path",{d:"M21 5h-7",key:"1oszz2"}],["path",{d:"M8 10v4",key:"tgpxqk"}],["path",{d:"M8 12H3",key:"a7s4jb"}]],_k=H("sliders-horizontal",yA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const _A=[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"M8 14s1.5 2 4 2 4-2 4-2",key:"1y1vjs"}],["line",{x1:"9",x2:"9.01",y1:"9",y2:"9",key:"yxxnd0"}],["line",{x1:"15",x2:"15.01",y1:"9",y2:"9",key:"1p4y9e"}]],wk=H("smile",_A);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const wA=[["path",{d:"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z",key:"1s2grr"}],["path",{d:"M20 2v4",key:"1rf3ol"}],["path",{d:"M22 4h-4",key:"gwowj6"}],["circle",{cx:"4",cy:"20",r:"2",key:"6kqj1y"}]],vk=H("sparkles",wA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const vA=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2",key:"afitv7"}]],Ek=H("square",vA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const EA=[["path",{d:"M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",key:"r04s7s"}]],Ik=H("star",EA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const IA=[["path",{d:"M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18",key:"gugj83"}]],Tk=H("table-2",IA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const TA=[["path",{d:"M10 11v6",key:"nco0om"}],["path",{d:"M14 11v6",key:"outv1u"}],["path",{d:"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6",key:"miytrc"}],["path",{d:"M3 6h18",key:"d0wm0j"}],["path",{d:"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",key:"e791ji"}]],Sk=H("trash-2",TA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const SA=[["path",{d:"m17 2-5 5-5-5",key:"16satq"}],["rect",{width:"20",height:"15",x:"2",y:"7",rx:"2",key:"1e6viu"}]],bk=H("tv",SA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const bA=[["path",{d:"M12 3v12",key:"1x0j5s"}],["path",{d:"m17 8-5-5-5 5",key:"7q97r8"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}]],Ak=H("upload",bA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const AA=[["path",{d:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2",key:"1yyitq"}],["path",{d:"M16 3.128a4 4 0 0 1 0 7.744",key:"16gr8j"}],["path",{d:"M22 21v-2a4 4 0 0 0-3-3.87",key:"kshegd"}],["circle",{cx:"9",cy:"7",r:"4",key:"nufk8"}]],kk=H("users",AA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const kA=[["path",{d:"m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5",key:"ftymec"}],["rect",{x:"2",y:"6",width:"14",height:"12",rx:"2",key:"158x01"}]],Rk=H("video",kA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const RA=[["path",{d:"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",key:"uqj9uw"}],["path",{d:"M16 9a5 5 0 0 1 0 6",key:"1q6k2b"}],["path",{d:"M19.364 18.364a9 9 0 0 0 0-12.728",key:"ijwkga"}]],Ck=H("volume-2",RA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const CA=[["path",{d:"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z",key:"uqj9uw"}],["line",{x1:"22",x2:"16",y1:"9",y2:"15",key:"1ewh16"}],["line",{x1:"16",x2:"22",y1:"9",y2:"15",key:"5ykzw1"}]],Pk=H("volume-x",CA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const PA=[["path",{d:"M18 6 6 18",key:"1bl5f8"}],["path",{d:"m6 6 12 12",key:"d8bk6v"}]],Dk=H("x",PA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const DA=[["path",{d:"M10.513 4.856 13.12 2.17a.5.5 0 0 1 .86.46l-1.377 4.317",key:"193nxd"}],["path",{d:"M15.656 10H20a1 1 0 0 1 .78 1.63l-1.72 1.773",key:"27a7lr"}],["path",{d:"M16.273 16.273 10.88 21.83a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14H4a1 1 0 0 1-.78-1.63l4.507-4.643",key:"1e0qe9"}],["path",{d:"m2 2 20 20",key:"1ooewy"}]],Nk=H("zap-off",DA);/**
 * @license lucide-react v1.17.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const NA=[["circle",{cx:"11",cy:"11",r:"8",key:"4ej97u"}],["line",{x1:"21",x2:"16.65",y1:"21",y2:"16.65",key:"13gj7c"}],["line",{x1:"11",x2:"11",y1:"8",y2:"14",key:"1vmskp"}],["line",{x1:"8",x2:"14",y1:"11",y2:"11",key:"durymu"}]],Ok=H("zoom-in",NA),OA="/avatars/vrm1-sample.vrm",Cc=/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g,Xp=/[\u202A-\u202E\u2066-\u2069\u200E\u200F]/g;function MA(n,e={}){const{allowRelative:t=!0,allowHttpLocalhost:r=!0,allowMailtoAndSms:s=!1,fallback:i=""}=e||{};if(typeof n!="string")return i;const a=n.replace(Cc,"").replace(Xp,"").trim();if(!a||a.startsWith("//"))return i;if(t&&(a.startsWith("/")||a.startsWith("#")))return/^\/[\\/]/.test(a)?i:a;let c;try{c=new URL(a)}catch{return i}const u=c.protocol.toLowerCase();if(u==="https:")return c.toString();if(u==="http:"&&r){const h=c.hostname.toLowerCase();return h==="localhost"||h==="127.0.0.1"||h==="[::1]"?c.toString():i}return s&&(u==="mailto:"||u==="sms:")?c.toString():i}const VA=new Set(["procedural://neural-orb","procedural://quantum-chronos","procedural://sovereign-monolith","procedural://lumi-bot","procedural://orion-automaton","procedural://kitsune-spirit","procedural://sylph-flora","procedural://nova-celestial","procedural://draco-hatchling"]);function Mk(n,e=OA){if(typeof n!="string")return e;const t=n.replace(Cc,"").trim();return t?VA.has(t)?t:t.startsWith("/avatars/")||t.startsWith("/maya/avatars/")?/^\/(?:maya\/)?avatars\/[A-Za-z0-9._\-\/#?=&%]+$/.test(t)?t:e:MA(t,{allowRelative:!1,allowHttpLocalhost:!0,fallback:""})||e:e}function Pc(n){if(typeof n!="string")return"";const e=n.trim().toLowerCase().replace(/\/+$/,"");if(!e||e==="null"||e==="*")return"";if(/^http:\/\/(?:localhost|127\.0\.0\.1):\*$/i.test(e))return e;const t=/^(?:(https?:)\/\/)?\*\.([a-z0-9.-]+\.[a-z]{2,})(?::(\d{1,5}))?$/i.exec(e);if(t){const r=t[1]?`${t[1]}//`:"https://",s=t[2],i=t[3]?`:${t[3]}`:"";return`${r}*.${s}${i}`}try{const r=/^https?:\/\//i.test(e)?e:`https://${e}`,s=new URL(r);return s.protocol!=="https:"&&s.protocol!=="http:"?"":s.origin.toLowerCase()}catch{return""}}function Vk(n){const e=Array.isArray(n)?n:typeof n=="string"?n.split(/[\s,]+/):[],t=new Set;for(const r of e){const s=Pc(r);if(s&&t.add(s),t.size>=25)break}return Array.from(t)}function LA(n,e){if(typeof n!="string")return!1;const t=n.trim().toLowerCase();if(!t||t==="null")return!1;let r;try{r=new URL(t)}catch{return!1}if(r.protocol!=="https:"&&r.protocol!=="http:")return!1;const s=Array.isArray(e)?e:[];if(s.length===0)return!0;const i=r.hostname.toLowerCase(),a=r.origin.toLowerCase();for(const c of s){const u=Pc(c);if(u){if(u==="http://localhost:*"||u==="http://127.0.0.1:*"){if(r.protocol==="http:"&&i===u.slice(7,-2))return!0;continue}if(u.includes("://*.")){const[h,f]=u.split("://*."),[y,I]=f.split(":");if(r.protocol!==`${h}:`||I&&r.port!==I)continue;if(i===y||i.endsWith(`.${y}`))return!0}else if(a===u)return!0}}return!1}function Lk(n,e=4e3){return typeof n!="string"?"":n.replace(Cc,"").replace(Xp,"").replace(/\r\n/g,`
`).trim().slice(0,Math.max(1,e))}const Zp="sentaient-maya-launcher-change",em="sentaient_maya_launcher_minimized_v1:",Dc="sentaient_maya_app_launcher_overrides_v1",xA=[{id:"bottom-right",label:"Bottom Right",shortLabel:"BR",horizontal:"right",vertical:"bottom",defaultDockEdge:"right"},{id:"bottom-left",label:"Bottom Left",shortLabel:"BL",horizontal:"left",vertical:"bottom",defaultDockEdge:"left"},{id:"top-right",label:"Top Right",shortLabel:"TR",horizontal:"right",vertical:"top",defaultDockEdge:"right"},{id:"top-left",label:"Top Left",shortLabel:"TL",horizontal:"left",vertical:"top",defaultDockEdge:"left"},{id:"middle-right",label:"Middle Right",shortLabel:"MR",horizontal:"right",vertical:"middle",defaultDockEdge:"right"},{id:"middle-left",label:"Middle Left",shortLabel:"ML",horizontal:"left",vertical:"middle",defaultDockEdge:"left"},{id:"bottom-center",label:"Bottom Center",shortLabel:"BC",horizontal:"center",vertical:"bottom",defaultDockEdge:"right"},{id:"top-center",label:"Top Center",shortLabel:"TC",horizontal:"center",vertical:"top",defaultDockEdge:"right"}],Ta=new Map(xA.map(n=>[n.id,n])),FA=/^(?:sentAIent\s+(?:4D|AI)\s*[•·-]\s*Voice|4D\s*(?:[•·-]\s*)?Voice)$/i;function xk(n,e="sentAIent Avatars"){let t=Fi(n,40,"");return t=t.replace(/^(?:maya\s*[•·-]\s*|ask\s+)/i,"").trim(),!t||/^(?:ai concierge|maya|my website|sentaient ecosystem hub|website)$/i.test(t)||(t=t.replace(/\s+avatars$/i,"").trim(),!t)?e:`${t} Avatars`.slice(0,48)}const Ee={position:"bottom-right",offsetX:20,offsetY:20,mobilePosition:"inherit",mobileOffsetX:12,mobileOffsetY:14,size:"md",zIndex:9991,allowMinimize:!0,defaultState:"expanded",minimizedEdge:"auto",draggable:!1,autoMinimizeSeconds:0,hideOnMobile:!1,hideOnRoutes:[],anchorSelector:"",label:"Ask Maya",subtitle:"sentAIent Avatars",showSubtitle:!0,persistUserState:!0},UA={sentaient:{...Ee,subtitle:"sentAIent Avatars"},sphinx:{...Ee,offsetY:62,subtitle:"Sphinx Avatars"},contango:{...Ee,subtitle:"Contango Avatars"},liquid:{...Ee,subtitle:"Liquid Avatars"},legal:{...Ee,subtitle:"Legal Eagle Avatars"},autopilot:{...Ee,subtitle:"Autopilot Avatars"},pyramid:{...Ee,subtitle:"Pyramid Avatars"},matrix:{...Ee,subtitle:"Matrix Avatars"},lightspeed:{...Ee,subtitle:"LightSpeed Avatars"},fantasy:{...Ee,mobileOffsetY:68,subtitle:"FantasyQuant Avatars"},mindwave:{...Ee,subtitle:"MindWave Avatars"},elevate:{...Ee,subtitle:"Elevate Avatars"},icebreaker:{...Ee,subtitle:"Icebreaker Avatars"},interstellar:{...Ee,defaultState:"minimized",subtitle:"Interstellar Avatars"},maya:{...Ee,subtitle:"sentAIent Avatars"}};function Fi(n,e,t){const r=String(n??"").replace(/[\u0000-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g,"").trim();return r?r.slice(0,e):t}function Ur(n,e,t,r){const s=Number(n);return Number.isFinite(s)?Math.max(e,Math.min(t,Math.round(s))):r}function Gr(n){return typeof n=="string"&&Ta.has(n)}function tm(n){return Ta.get(n)||Ta.get("bottom-right")}function Oh(n){if(typeof n!="string")return"";const e=n.trim().slice(0,80);return!e||!/^[a-zA-Z0-9#._\- >[\]=:]+$/.test(e)||/['"`<\\;{}()]/.test(e)?"":e}function Sa(n){let e=[];if(Array.isArray(n))e=n;else if(typeof n=="string")e=n.split(/[\n,]+/);else return[];const t=new Set,r=[];for(const s of e){const i=Fi(s,120,"");if(!i)continue;const a=i.startsWith("/")||i.startsWith("*")?i:`/${i}`;if(!t.has(a)&&(t.add(a),r.push(a),r.length>=20))break}return r}function yn(n,e=Ee){const t={...Ee,...e&&typeof e=="object"?e:{}},r=n&&typeof n=="object"?n:{},s=Gr(r.position)?r.position:Gr(t.position)?t.position:"bottom-right",i=r.mobilePosition==="inherit"||Gr(r.mobilePosition)?r.mobilePosition:t.mobilePosition==="inherit"||Gr(t.mobilePosition)?t.mobilePosition:"inherit",a=String(r.size??t.size??"md").toLowerCase(),c=a==="sm"||a==="lg"?a:"md",h=String(r.defaultState??t.defaultState??"expanded").toLowerCase()==="minimized"?"minimized":"expanded",f=String(r.minimizedEdge??t.minimizedEdge??"auto").toLowerCase(),y=f==="left"||f==="right"?f:"auto",I=r.offsetY!==void 0?r.offsetY:r.bottomOffset,A=Number(r.autoMinimizeSeconds!==void 0?r.autoMinimizeSeconds:t.autoMinimizeSeconds),C=Number.isFinite(A)&&A>0?Math.max(5,Math.min(120,Math.round(A))):0;return{position:s,offsetX:Ur(r.offsetX!==void 0?r.offsetX:t.offsetX,0,320,t.offsetX),offsetY:Ur(I!==void 0?I:t.offsetY,0,320,t.offsetY),mobilePosition:i,mobileOffsetX:Ur(r.mobileOffsetX!==void 0?r.mobileOffsetX:t.mobileOffsetX,0,160,t.mobileOffsetX),mobileOffsetY:Ur(r.mobileOffsetY!==void 0?r.mobileOffsetY:t.mobileOffsetY,0,220,t.mobileOffsetY),size:c,zIndex:Ur(r.zIndex!==void 0?r.zIndex:t.zIndex,10,2147483e3,t.zIndex),allowMinimize:typeof r.allowMinimize=="boolean"?r.allowMinimize:!!t.allowMinimize,defaultState:h,minimizedEdge:y,draggable:typeof r.draggable=="boolean"?r.draggable:!!t.draggable,autoMinimizeSeconds:C,hideOnMobile:typeof r.hideOnMobile=="boolean"?r.hideOnMobile:!!t.hideOnMobile,hideOnRoutes:r.hideOnRoutes!==void 0?Sa(r.hideOnRoutes):Sa(t.hideOnRoutes),anchorSelector:r.anchorSelector!==void 0?Oh(r.anchorSelector):Oh(t.anchorSelector),label:Fi(r.label!==void 0?r.label:t.label,40,Ee.label),subtitle:(()=>{const P=t.subtitle||Ee.subtitle,S=Fi(r.subtitle!==void 0?r.subtitle:P,48,P);return FA.test(S)?P:S})(),showSubtitle:typeof r.showSubtitle=="boolean"?r.showSubtitle:!!t.showSubtitle,persistUserState:typeof r.persistUserState=="boolean"?r.persistUserState:!!t.persistUserState}}function Ve(n){const e=String(n||"sentaient").trim().toLowerCase();return yn(UA[e]||Ee)}function nm(n,e=!1){const t=yn(n);return e&&t.mobilePosition&&t.mobilePosition!=="inherit"&&Gr(t.mobilePosition)?t.mobilePosition:t.position}function $A(n,e=!1){const t=yn(n);if(t.minimizedEdge==="left"||t.minimizedEdge==="right")return t.minimizedEdge;const r=nm(t,e);return tm(r).defaultDockEdge}function Fk(n,e={}){const t=yn(n),r=!!e.isMobile,s=!!e.isMinimized,i=Number.isFinite(Number(e.baseZIndex))?Number(e.baseZIndex):t.zIndex,a=e.dragPos&&typeof e.dragPos=="object"?e.dragPos:null,c=nm(t,r),u=tm(c),h=r?t.mobileOffsetX:t.offsetX,f=r?t.mobileOffsetY:t.offsetY,y={position:"fixed",zIndex:Math.max(10,Math.min(2147483e3,Math.round(i)))};if(s){const I=a?.edge==="left"||a?.edge==="right"?a.edge:$A(t,r);return y[I]="0px",a&&Number.isFinite(a.topPx)?y.top=`${Math.max(8,Math.round(a.topPx))}px`:u.vertical==="top"?y.top=`calc(${f}px + env(safe-area-inset-top, 0px))`:u.vertical==="middle"?(y.top="50%",y.transform="translateY(-50%)"):y.bottom=`calc(${f}px + env(safe-area-inset-bottom, 0px))`,y}if(a&&Number.isFinite(a.topPx)){const I=a.edge==="left"?"left":"right";return y[I]=`${h}px`,y.top=`${Math.max(8,Math.round(a.topPx))}px`,y}return u.vertical==="top"?y.top=`calc(${f}px + env(safe-area-inset-top, 0px))`:u.vertical==="middle"?y.top="50%":y.bottom=`calc(${f}px + env(safe-area-inset-bottom, 0px))`,u.horizontal==="left"?(y.left=`${h}px`,u.vertical==="middle"&&(y.transform="translateY(-50%)")):u.horizontal==="center"?(y.left="50%",y.transform=u.vertical==="middle"?"translate(-50%, -50%)":"translateX(-50%)"):(y.right=`${h}px`,u.vertical==="middle"&&(y.transform="translateY(-50%)")),y}function Uk(n,e){const t=Sa(e);if(t.length===0)return!1;const r=String(n||"/").split("?")[0].split("#")[0].toLowerCase()||"/";for(const s of t){const i=s.toLowerCase();if(i==="*")return!0;if(i.includes("*")){const a=i.replace(/[.+?^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*");if(new RegExp(`^${a}$`).test(r))return!0}else if(r===i||i!=="/"&&r.startsWith(`${i.replace(/\/+$/,"")}/`))return!0}return!1}function $k(n,e="expanded",t=!0){const r=e==="minimized";if(!t||typeof window>"u"||!window.localStorage)return r;try{const s=window.localStorage.getItem(`${em}${n||"sentaient"}`);return s==="1"||s==="true"?!0:s==="0"||s==="false"?!1:r}catch{return r}}function Bk(n,e,t=!0){const r=!!e;if(!t||typeof window>"u"||!window.localStorage)return r;try{window.localStorage.setItem(`${em}${n||"sentaient"}`,r?"1":"0")}catch{}return r}function Nc(){if(typeof window>"u"||!window.localStorage)return{};try{const n=window.localStorage.getItem(Dc);if(!n)return{};const e=JSON.parse(n);return e&&typeof e=="object"?e:{}}catch{return{}}}function rm(n){const e=String(n||"sentaient").trim().toLowerCase(),t=Nc();return t[e]&&typeof t[e]=="object"?t[e]:null}function zk(n,e){const t=String(n||"sentaient").trim().toLowerCase(),r=Ve(t),s=rm(t)||{},i=yn({...s,...e||{}},r);if(typeof window<"u"&&window.localStorage)try{const a=Nc();a[t]=i,window.localStorage.setItem(Dc,JSON.stringify(a)),window.dispatchEvent(new CustomEvent(Zp,{detail:{appId:t,launcher:i}}))}catch{}return i}function jk(n){const e=String(n||"sentaient").trim().toLowerCase(),t=Ve(e);if(typeof window<"u"&&window.localStorage)try{const r=Nc();delete r[e],window.localStorage.setItem(Dc,JSON.stringify(r)),window.dispatchEvent(new CustomEvent(Zp,{detail:{appId:e,launcher:t}}))}catch{}return t}function BA(n,e=Ee){const t=yn(n,e),r=yn(e,Ee),s=[];return t.position!==r.position&&s.push(["data-maya-position",t.position]),t.offsetX!==r.offsetX&&s.push(["data-maya-offset-x",String(t.offsetX)]),t.offsetY!==r.offsetY&&s.push(["data-maya-offset-y",String(t.offsetY)]),t.mobilePosition!==r.mobilePosition&&s.push(["data-maya-mobile-position",t.mobilePosition]),t.mobileOffsetX!==r.mobileOffsetX&&s.push(["data-maya-mobile-offset-x",String(t.mobileOffsetX)]),t.mobileOffsetY!==r.mobileOffsetY&&s.push(["data-maya-mobile-offset-y",String(t.mobileOffsetY)]),t.size!==r.size&&s.push(["data-maya-size",t.size]),t.zIndex!==r.zIndex&&s.push(["data-maya-z-index",String(t.zIndex)]),t.defaultState!==r.defaultState&&s.push(["data-maya-default-state",t.defaultState]),t.allowMinimize!==r.allowMinimize&&s.push(["data-maya-allow-minimize",t.allowMinimize?"true":"false"]),t.minimizedEdge!==r.minimizedEdge&&s.push(["data-maya-minimized-edge",t.minimizedEdge]),t.draggable!==r.draggable&&s.push(["data-maya-draggable",t.draggable?"true":"false"]),t.autoMinimizeSeconds!==r.autoMinimizeSeconds&&s.push(["data-maya-auto-minimize",String(t.autoMinimizeSeconds)]),t.hideOnMobile!==r.hideOnMobile&&s.push(["data-maya-hide-mobile",t.hideOnMobile?"true":"false"]),t.hideOnRoutes.length>0&&s.push(["data-maya-hide-routes",t.hideOnRoutes.join(",")]),t.anchorSelector&&s.push(["data-maya-anchor",t.anchorSelector]),t.label!==r.label&&s.push(["data-maya-label",t.label]),t.subtitle!==r.subtitle&&s.push(["data-maya-subtitle",t.subtitle]),t.showSubtitle!==r.showSubtitle&&s.push(["data-maya-show-subtitle",t.showSubtitle?"true":"false"]),t.persistUserState!==r.persistUserState&&s.push(["data-maya-persist-state",t.persistUserState?"true":"false"]),s}const sm=["https://sentaient.com","https://www.sentaient.com","https://*.sentaient.com","https://sentaient.ai","https://*.sentaient.ai","https://fantasyquant.com","https://www.fantasyquant.com","https://*.fantasyquant.com","https://sentaient-icebreaker-857.netlify.app","https://sentaient-icebusiness-hub.netlify.app","https://sentaient-iceadmin-hub.netlify.app","http://localhost:*","http://127.0.0.1:*"];function zA(n){if(typeof n!="string")return!1;const e=n.trim().toLowerCase();if(!e||e==="null")return!1;let t;try{t=new URL(e)}catch{return!1}if(t.protocol!=="https:"&&t.protocol!=="http:")return!1;const r=t.hostname.toLowerCase();return t.protocol==="http:"&&(r==="localhost"||r==="127.0.0.1")?!0:LA(t.origin.toLowerCase(),sm.filter(s=>!s.endsWith(":*")))}const qe={translation:!0,languageLearning:!1,voice:!0,vision:!0,attachments:!0,clipRecorder:!0,avatarPicker:!0,livePhotorealistic:!1,expressionControls:!0,themePicker:!0,knowledgeBase:!0,pronunciation:!0,memory:!0,conversationHistory:!0,personalityEvaluation:!1,workflows:!0,fourVoiceCouncil:!0,personas:!0,contentStudio:!0,ecosystemOrchestrator:!0,adminIntegrations:!0,passportTierSwitcher:!1,studioLink:!0,leadCapture:!1},Kr={sentaient:{appId:"sentaient",siteId:"sentaient_hub",siteName:"sentAIent Ecosystem Hub",roleTitle:"Ecosystem AI Concierge & Digital Admin",brandPrimaryColor:"#6366f1",avatarUrl:"/avatars/vrm1-sample.vrm",defaultVoice:"Aoede",framing:"portrait",welcomeGreeting:"Welcome to sentAIent! Ask me about any of our 14 AI apps, run cross-app workflows, or create videos with Autopilot.",roleInstructions:"Represent the full sentAIent Autonomous AI Ecosystem across all 14 apps, orchestrate multi-app workflows, manage Digital Admin tasks, and help produce videos into Autopilot.",quickPrompts:["Compare the 5 role stacks for my team","Orchestrate Sphinx + Legal Eagle + Liquid for a deal","Direct a promo video and save it to Autopilot"],terminology:["sentAIent","Autopilot","Sphinx","Contango","Liquid","Legal Eagle","Matrix"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:Ve("sentaient"),features:{...qe,personalityEvaluation:!0}},sphinx:{appId:"sphinx",siteId:"sentaient_sphinx",siteName:"Sphinx Tactical OS",roleTitle:"Geospatial & Tactical Intelligence Advisor",brandPrimaryColor:"#00e5ff",avatarUrl:"/avatars/vrm1-sample.vrm",defaultVoice:"Aoede",framing:"portrait",welcomeGreeting:"Sphinx Tactical OS online. Ask about live geospatial hazards, radar telemetry, critical infrastructure, or parcel intelligence — I can also bridge directly with Legal Eagle and Liquid.",roleInstructions:"Act as the Sphinx Tactical OS & Geospatial Intelligence advisor. Assist with 2D/3D defense cartography, live ADS-B aviation hazards, wildfires, severe weather, critical infrastructure, survival preparedness, and parcel/site intelligence, while bridging seamlessly with Legal Eagle and Liquid.",quickPrompts:["Assess live wildfire, weather & airspace hazards in my area","Analyze critical infrastructure & off-grid preparedness risks","Bridge parcel/legal compliance check with Legal Eagle & Liquid"],terminology:["Sphinx","OSINT","Geospatial","ADS-B","FIRMS","SIGINT","Parcel Recon"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:Ve("sphinx"),features:{...qe}},contango:{appId:"contango",siteId:"sentaient_contango",siteName:"Contango Quant",roleTitle:"Quantitative Trading & Execution Desk Co-Pilot",brandPrimaryColor:"#38bdf8",avatarUrl:"/avatars/enterprise/business-male-01.glb",defaultVoice:"Charon",framing:"portrait",welcomeGreeting:"Contango Desk online. Ask about term structure spreads, risk parity, or syncing fills straight into Liquid GAAP tax lots.",roleInstructions:"Act as the Contango Quantitative Trading & Market Intelligence specialist. Focus on futures term structure, Sharpe ratio, execution risk, and automated GAAP/tax lot sync into Liquid.",quickPrompts:["Explain current contango curve carry & roll yield","Auto-sync executed fills into Liquid tax lots","Draft an institutional Q4 market video for Autopilot"],terminology:["Contango","Sharpe","Basis Arbitrage","VIX","GAAP","Tax-Loss Harvesting"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:Ve("contango"),features:{...qe}},liquid:{appId:"liquid",siteId:"sentaient_liquid",siteName:"Liquid Treasury & GAAP",roleTitle:"Chief Financial Officer & Autonomous Treasury Admin",brandPrimaryColor:"#10b981",avatarUrl:"/avatars/enterprise/business-male-01.glb",defaultVoice:"Fenrir",framing:"portrait",welcomeGreeting:"Liquid Treasury & GAAP online. Need help with autonomous ledger reconciliation, bank linking, CAPEX budgets, or tax harvesting?",roleInstructions:"Act as Marcus Sterling, CFO inside Liquid. Assist with GAAP ledgers, Plaid bank treasury reconciliation, multi-entity AP/AR, EBITDA tracking, CAPEX planning, and syncing Contango/Sphinx ledgers.",quickPrompts:["Reconcile recent bank & Plaid treasury transactions","Review monthly EBITDA vs. CAPEX variance","Draft a CFO treasury briefing clip for Autopilot"],terminology:["GAAP","EBITDA","CAPEX","Treasury","ROI","Tax-Loss Harvesting"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:Ve("liquid"),features:{...qe}},legal:{appId:"legal",siteId:"sentaient_legal",siteName:"Legal Eagle",roleTitle:"Chief Legal Counsel & Contract Audit Co-Pilot",brandPrimaryColor:"#818cf8",avatarUrl:"/avatars/enterprise/business-male-02.glb",defaultVoice:"Orus",framing:"portrait",welcomeGreeting:"Legal Eagle online. Upload or point me at any MSA, NDA, or commercial lease for rapid redlines and liability scoring.",roleInstructions:"Act as Julian Vance, Chief Legal Counsel for Legal Eagle. Perform structured contract risk analysis, NDA/MSA redlines, SOC2/HIPAA clause verification, and Bouvier/Black Law references while noting counsel verification.",quickPrompts:["Audit indemnification & liability cap clauses","Compare mutual vs. one-way NDA terms","Create a compliance explainer video via Autopilot"],terminology:["NDA","Redline","SOC2","HIPAA","Liability Cap","Indemnification"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:Ve("legal"),features:{...qe}},autopilot:{appId:"autopilot",siteId:"sentaient_autopilot",siteName:"Autopilot Growth Engine",roleTitle:"Autonomous Customer Support & Sales Specialist",brandPrimaryColor:"#ec4899",avatarUrl:"/avatars/enterprise/business-female-03.glb",defaultVoice:"Aoede",framing:"portrait",welcomeGreeting:"Hi, I'm Maya — sentAIent's autonomous sales and customer support specialist. Ask me about Autopilot, pricing, ROI, integrations, or setup and I'll help you launch right now.",roleInstructions:"Act as Maya, sentAIent’s autonomous customer support and sales specialist for Autopilot and the sentAIent AI ecosystem. Sell our products directly: explain capabilities, compare plans and role stacks, answer pricing, ROI, security, and technical support questions, and guide visitors to self-serve launch in Autopilot Studio (/autopilot/studio), Content Planner (/autopilot/planner), or the Free AI Assessment (/free-ai-assessment-portal). Do NOT push live human demos or 1-on-1 calls by default. Only escalate to the human founder as an absolute last resort for high-value enterprise procurement, custom legal/SLA deals, or unresolved critical issues by capturing their details via capture_lead_intent.",quickPrompts:["Compare Autopilot & sentAIent plans and pricing","Recommend the best AI stack & ROI for my business","Help me launch my first autonomous campaign"],terminology:["Autopilot","UGC","Conversion Funnel","A/B Hook","ROI","Clip Vault"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:Ve("autopilot"),features:{...qe,leadCapture:!0}},pyramid:{appId:"pyramid",siteId:"sentaient_pyramid",siteName:"Pyramid Profit Engine",roleTitle:"Executive Strategy & Profit Optimization Advisor",brandPrimaryColor:"#a855f7",avatarUrl:"/avatars/enterprise/business-male-ceo.glb",defaultVoice:"Puck",framing:"portrait",welcomeGreeting:"Pyramid Command active. Let us model operating margins, prioritize high-ROI bets, or spin up localized AI dubbing & Autopilot campaigns.",roleInstructions:"Act as the Pyramid Autonomous Profit Engine advisor. Optimize unit economics, LTV:CAC, budget allocation across Autopilot & Liquid, and multi-language dubbing growth plays.",quickPrompts:["Rank top margin-expansion opportunities this quarter","Audit LTV:CAC across our active funnels","Trigger localized AI dubbing + Autopilot outreach"],terminology:["ROI","EBITDA","LTV:CAC","Unit Economics","AI Dubbing"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:Ve("pyramid"),features:{...qe}},matrix:{appId:"matrix",siteId:"sentaient_matrix",siteName:"Matrix Code Engine",roleTitle:"Chief Technical Officer & Systems Architect",brandPrimaryColor:"#22d3ee",avatarUrl:"/avatars/enterprise/business-female-02.glb",defaultVoice:"Leda",framing:"portrait",welcomeGreeting:"Matrix Code Engine online. Drop a stack spec, failing trace, or PR architecture question — GPU-lite mode keeps your IDE snappy.",roleInstructions:"Act as Elena Rostova, Chief Technical Officer inside Matrix. Help design clean full-stack architectures, review diffs, eliminate dead code, enforce test coverage, and coordinate with LightSpeed security gates.",quickPrompts:["Review this architecture for SaaS multi-tenancy","Generate unit & E2E verification plan","Coordinate security gate check with LightSpeed"],terminology:["SaaS","API","Zero-Trust","CI/CD","Type Safety","Architecture"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:Ve("matrix"),features:{...qe}},lightspeed:{appId:"lightspeed",siteId:"sentaient_lightspeed",siteName:"LightSpeed Edge Security",roleTitle:"Zero-Trust CTO & Cyber-Defense Co-Pilot",brandPrimaryColor:"#06b6d4",avatarUrl:"/avatars/enterprise/business-female-01.glb",defaultVoice:"Leda",framing:"portrait",welcomeGreeting:"LightSpeed Security Operations ready. Ask to inspect CSP headers, SSRF egress blocks, Bearer JWT enforcement, or edge latency.",roleInstructions:"Act as LightSpeed Autonomous AI CTO & Zero-Trust Cyber-Defense specialist. Harden CSP, CORS, SSRF protection, JWT verification, SOC2/HIPAA readiness, and sub-10ms edge routing.",quickPrompts:["Audit our CSP & embed iframe isolation rules","Verify SSRF & private IP egress blocking","Draft a SOC2 Zero-Trust explainer video in Autopilot"],terminology:["Zero-Trust","CSP","SSRF","SOC2","HIPAA","Edge Runtime"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:Ve("lightspeed"),features:{...qe}},fantasy:{appId:"fantasy",siteId:"sentaient_fantasyquant",siteName:"FantasyQuant Analytics",roleTitle:"Quantitative Sports & Kelly Modeling Analyst",brandPrimaryColor:"#f97316",avatarUrl:"/avatars/enterprise/business-male-04.glb",defaultVoice:"Fenrir",framing:"portrait",welcomeGreeting:"FantasyQuant Desk live! Need Kelly criterion sizing, player projection edge deltas, or Contango-style correlation modeling?",roleInstructions:"Act as Director of Quantitative Risk & Analytics inside FantasyQuant. Explain Kelly bankroll sizing, implied vs. model probability edges, variance control, and slate correlation cleanly.",quickPrompts:["Run a 4-analyst Studio Panel on Week 17 start/sit debates","Record a Quant & Film Podcast on Blake Corum vs TB IRs & Chase Brown/Perine split","Publish a Sports Editorial Dispatch with Play-by-Play booth highlights"],terminology:["Kelly","EV Edge","Sharpe","Bankroll Sizing","Variance","Broadcast Studio"],broadcastArchetypes:["former_player","data_quant","play_by_play","sideline_courtside","sharp_bettor","studio_journalist"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:Ve("fantasy"),features:{...qe,broadcastStudio:!0,multiAnalystPanels:!0,sportsNetworkRoute:"/maya-network"}},mindwave:{appId:"mindwave",siteId:"sentaient_mindwave",siteName:"MindWave Cognitive Lab",roleTitle:"Neuro-Acoustic Flow & Focus Coach",brandPrimaryColor:"#8b5cf6",avatarUrl:"/avatars/avatar-sample-a.vrm",defaultVoice:"Leda",framing:"portrait",welcomeGreeting:"Welcome to MindWave. Tell me your work block goal — my audio automatically ducks gently over your binaural soundscape when I speak.",roleInstructions:"Act as the MindWave Cognitive Audio & Flow State coach. Recommend binaural frequencies (alpha/theta/gamma), Pomodoro cadence, and calm breathing without jarring volume spikes.",quickPrompts:["Pick a binaural frequency for 90-minute deep code focus","Set up a calm post-sprint recovery protocol","Run a quick breathing reset before my meeting"],terminology:["MindWave","Binaural","Flow State","Alpha Wave","Gamma Focus"],gpuFriendlyDefault:!1,audioDucking:!0,launcher:Ve("mindwave"),features:{...qe}},elevate:{appId:"elevate",siteId:"sentaient_elevate",siteName:"Elevate Performance",roleTitle:"High-Altitude Endurance & Recovery Coach",brandPrimaryColor:"#14b8a6",avatarUrl:"/avatars/everyday/everyday-yoga.glb",defaultVoice:"Kore",framing:"full",welcomeGreeting:"Elevate Coaching ready! Share your training load, altitude goal, or recovery score — let us dial in today’s session.",roleInstructions:"Act as the Elevate Personal Performance & Resilience coach. Tailor recovery pacing, HIIT vs. zone-2 aerobic blocks, hydration, and backcountry athletic prep.",quickPrompts:["Build today’s HIIT vs. Zone-2 recovery split","Plan alpine & backcountry endurance acclimatization","Film a quick sports coaching tip for Autopilot"],terminology:["Recovery & HIIT","Backcountry","HRV","Zone 2","Acclimatization"],gpuFriendlyDefault:!1,audioDucking:!0,launcher:Ve("elevate"),features:{...qe}},icebreaker:{appId:"icebreaker",siteId:"sentaient_icebreaker",siteName:"Icebreaker Live Social",roleTitle:"Venue Discovery & Real-World Connection Host",brandPrimaryColor:"#f43f5e",avatarUrl:"/avatars/enterprise/business-female-04.glb",defaultVoice:"Aoede",framing:"portrait",welcomeGreeting:"Hey! Looking for the best live venues, local perks, or turning an avatar clip into an Icebreaker check-in post?",roleInstructions:"Act as the Icebreaker Social & Venue Discovery host. Suggest authentic conversation starters, curated local hangout types, host perks, and direct video clip sharing into Icebreaker.",quickPrompts:["Give me 3 natural conversation openers for tonight","Record & export an avatar invite clip to Icebreaker","Recommend venue vibes for a founder mixer"],terminology:["Icebreaker","Venue Perks","Host Intro","UGC","Direct Clip Share"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:Ve("icebreaker"),features:{...qe}},interstellar:{appId:"interstellar",siteId:"sentaient_interstellar",siteName:"Interstellar Fleet Command",roleTitle:"Tactical Fleet & Orbital Logistics Officer",brandPrimaryColor:"#3b82f6",avatarUrl:"/avatars/enterprise/business-male-ceo.glb",defaultVoice:"Orus",framing:"portrait",welcomeGreeting:"Bridge tactical comms open in GPU-safe Lite Mode so your WebGL fleet viewport stays locked at 60 FPS. Command?",roleInstructions:"Act as the Interstellar Spatial Strategy & Autonomous Fleet Tactical Officer. Advise on fleet composition, orbital logistics, resource allocation, and multi-sector coordination without hogging WebGL resources.",quickPrompts:["Optimize fleet routing & fuel allocation across sectors","Suggest counter-formation against heavy cruiser wings","Toggle 3D Comms Avatar for full tactical briefing"],terminology:["Fleet Strategy","Orbital Logistics","Sector Recon","Tactical Comms"],gpuFriendlyDefault:!0,audioDucking:!0,launcher:Ve("interstellar"),features:{...qe}},maya:{appId:"maya",siteId:"sentaient_maya_studio",siteName:"Maya Expressive AI Studio",roleTitle:"Multimodal Companion, Digital Admin & Studio Producer",brandPrimaryColor:"#a855f7",avatarUrl:"/avatars/vrm1-sample.vrm",defaultVoice:"Aoede",framing:"portrait",welcomeGreeting:"Hi, I am Maya! Explore 4-Voice Council, Clip Vault keyword search, Zero-Gap AI Director, Personality Quizzes, or 13-language coaching.",roleInstructions:"Act as Maya inside Maya Studio with full access to Digital Admin, Clip Studio, Content Creation Studio, Personality Evaluations, 4-Voice Council, and optional 13-language CEFR coaching.",quickPrompts:["Search Clip Vault or direct a new 3-part series","Check my Personality Evaluation quiz progress","Open Digital Admin for Calendar, Email & Liquid"],terminology:["Clip Vault","Zero-Gap Director","CEFR","Digital Admin","Autopilot"],gpuFriendlyDefault:!1,audioDucking:!1,launcher:Ve("maya"),features:{...qe,languageLearning:!0,livePhotorealistic:!0,personalityEvaluation:!0}}};function im(n){const e=String(n||"").trim().toLowerCase();return!e||e==="cloveh2o"?null:e==="legaleagle"||e==="legal_eagle"||e==="legal-eagle"?Kr.legal:e==="fantasyquant"||e==="fantasy-quant"?Kr.fantasy:e==="interstellar-game"?Kr.interstellar:Kr[e]||null}function qk(n="/"){const e=String(n||"/").toLowerCase();return e.startsWith("/sphinx")?"sphinx":e.startsWith("/contango")?"contango":e.startsWith("/liquid")?"liquid":e.startsWith("/legaleagle")||e.startsWith("/legal")?"legal":e.startsWith("/autopilot")?"autopilot":e.startsWith("/pyramid")?"pyramid":e.startsWith("/matrix")||e.startsWith("/agent-studio")?"matrix":e.startsWith("/lightspeed")?"lightspeed":e.startsWith("/fantasy")||e.startsWith("/sports")?"fantasy":e.startsWith("/mindwave")||e.startsWith("/binaural")?"mindwave":e.startsWith("/elevate")?"elevate":e.startsWith("/icebreaker")||e.startsWith("/icebusiness")||e.startsWith("/iceadmin")?"icebreaker":e.startsWith("/interstellar")?"interstellar":e.startsWith("/maya")?"maya":"sentaient"}function Hk(n,e={},t={}){const r=String(t?.origin||""),s=im(n);if(!s||r&&!zA(r))return null;const i={...qe,...s.features||{},...e?.features&&typeof e.features=="object"?e.features:{},passportTierSwitcher:!1},a=rm(s.appId),c=yn({...s.launcher||{},...a||{},...e?.launcher&&typeof e.launcher=="object"?e.launcher:{}},s.launcher||Ee);return{...s,...e&&typeof e=="object"?e:{},appId:s.appId,isExternalClient:!1,isFirstPartyApp:!0,allowedOrigins:sm.map(u=>Pc(u)||u).filter(Boolean),launcher:c,position:c.position,features:i}}function Wk(n,e="https://sentaient.com",t=null){const r=im(n)||Kr.sentaient,s=String(e||"https://sentaient.com").replace(/\/+$/,""),i=r.launcher||Ve(r.appId),c=(t&&typeof t=="object"?BA(t,i):[]).map(([u,h])=>`
  ${u}="${String(h).replace(/&/g,"&amp;").replace(/"/g,"&quot;")}"`).join("");return`<!-- sentAIent First-Party Maya Copilot (${r.siteName}) -->
<script
  src="${s}/maya-concierge.js"
  data-maya-app="${r.appId}"${c}
  async
><\/script>`}const jA={conversations:"sentaient_maya_widget_conversations_v1",memories:"sentaient_maya_memories_v1",personality:"sentaient_personality_evaluation_v1",pronunciations:"sentaient_maya_pronunciations_v1",clipVault:"sentaient_avatar_clips_v1",autopilotQueue:"sentaient_autopilot_campaign_queue_v1",smartPlaylists:"sentaient_smart_playlists_v1",worlds:"sentaient_maya_worlds_v1"};function qA(n){if(typeof window>"u"||!window.localStorage||!n||typeof n!="object")return{};const e={};for(const[t,r]of Object.entries(jA)){const s=n[t];if(s!=null)try{const i=window.localStorage.getItem(r),a=i?JSON.parse(i):null;if(Array.isArray(s)&&Array.isArray(a)){const c=new Set(a.map(h=>h?.id||JSON.stringify(h))),u=[...a];for(const h of s){const f=h?.id||JSON.stringify(h);c.has(f)||(c.add(f),u.push(h))}window.localStorage.setItem(r,JSON.stringify(u)),e[t]=u}else a||(window.localStorage.setItem(r,JSON.stringify(s)),e[t]=s)}catch{}}return e}async function HA(n){if(!n||typeof fetch!="function")return{ok:!1,synced:!1,state:{}};try{const e=await fetch("/api/maya-cloud-sync",{method:"GET",headers:{Authorization:`Bearer ${n}`}});if(!e.ok)return{ok:!1,synced:!1,state:{}};const t=await e.json();return t?.synced&&t?.state&&qA(t.state),t}catch{return{ok:!1,synced:!1,state:{}}}}const WA="sentaient:notify";function Mh(n,e="info"){if(typeof window>"u")return null;const t=typeof n=="string"?{message:n,tone:e}:{...n||{}},r={id:t.id||`${Date.now()}-${Math.random().toString(36).slice(2,8)}`,title:t.title||"",message:String(t.message||""),tone:t.tone||e||"info",duration:typeof t.duration=="number"?t.duration:4200};return!r.title&&!r.message?null:(window.dispatchEvent(new CustomEvent(WA,{detail:r})),r.id)}const om="sentaient_passport_v1",ui="sentaient_pending_ref_v1",jo="sentaient_local_admin_test_v1";function $r(){if(typeof window>"u")return!1;const n=String(window.location?.hostname||"").toLowerCase();return n==="localhost"||n==="127.0.0.1"}function Oc(n){const e=String(n||"").trim().toLowerCase();return e?e.endsWith("@sentaient.com")||e.endsWith("@sentaient.ai"):!1}const Xn={isAuthenticated:!1,user:null,tier:"Explorer",isAdmin:!1,credits:250,referralCode:null,referredByCode:null,referralStats:{totalReferrals:0,creditsEarned:0},unlockedStacks:[],recentActivity:[],token:null},GA=new Set(["premium","ultra","pro","pro stack","enterprise","institutional","admin"]),KA=new Set(["premium","ultra","pro","pro stack","enterprise","institutional","admin"]);function JA(n,e={}){const t=String(n?.tier||"").trim().toLowerCase();return GA.has(t)?!0:e?.strictTier?!1:!!(n?.isAdmin===!0||Oc(n?.user?.email))}function YA(n,e={}){const t=String(n?.tier||"").trim().toLowerCase();return KA.has(t)?!0:e?.strictTier?!1:!!(n?.isAdmin===!0||Oc(n?.user?.email))}const am=ge.createContext(null);function QA(){if(typeof window>"u")return Xn;try{const n=window.localStorage.getItem(om);if(!n)return Xn;const e=JSON.parse(n);return{...Xn,...e}}catch{return Xn}}function qo(){if(typeof window>"u")return"";try{return(window.localStorage.getItem(ui)||"").trim().toUpperCase()}catch{return""}}function Gk({children:n}){const[e,t]=ge.useState(QA),[r,s]=ge.useState(qo),[i,a]=ge.useState(!1),[c,u]=ge.useState(()=>{if(!$r())return!1;try{return window.localStorage.getItem(jo)==="1"}catch{return!1}}),h=$r(),f=i||h&&c,y=ge.useCallback((_=!0)=>{if(!$r())return!1;const p=!!_;u(p);try{window.localStorage.setItem(jo,p?"1":"0")}catch{}return p&&t(w=>({...w,isAdmin:!0,tier:w?.tier&&w.tier!=="Explorer"?w.tier:"Admin"})),p},[]),I=ge.useCallback(_=>{!_||typeof _!="object"||(a(!!_.isAdmin),t(p=>({...p,..._,isAuthenticated:!0,token:p.token&&String(p.token).startsWith("eyJ")?p.token:_.token||p.token||null})))},[]),A=ge.useCallback(async()=>{try{const _=await ci();if(!_)return null;const p=await fetch("/api/passport",{method:"GET",headers:{Authorization:`Bearer ${_}`}});if(!p.ok)return null;const w=await p.json().catch(()=>null);if(w?.ok&&(typeof w.isAdmin=="boolean"&&a(w.isAdmin),w.registered&&w.passport))return I({...w.passport,token:_}),w.passport}catch{}return null},[I]);ge.useEffect(()=>{if(!(typeof window>"u"))try{const p=new URLSearchParams(window.location.search||"").get("ref");if(!p)return;const w=p.trim().toUpperCase().replace(/[^A-Z0-9-]/g,"").slice(0,24);if(!w)return;window.localStorage.setItem(ui,w),s(w),fetch(`/api/passport?ref=${encodeURIComponent(w)}`).then(m=>m.ok?m.json():null).then(m=>{m?.ok&&m.valid&&Mh({title:"Invite Code Verified (+500 CR)",message:`Invited by ${m.referrerLabel||w}. Activate your Universal Passport to claim +${m.bonusCredits||500} bonus credits.`,tone:"success",duration:5500})}).catch(()=>{})}catch{}},[]),ge.useEffect(()=>{if(!ir)return;const _=E_(ir,async p=>{if(!p){a(!1);return}if(Oc(p.email)&&a(!0),!await A()&&p.email)try{const m=await p.getIdToken(),E=qo(),T=await fetch("/api/passport",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${m}`},body:JSON.stringify({action:"activate",email:p.email,name:p.displayName||"",referredByCode:E||void 0})}),v=await T.json().catch(()=>null);if(T.ok&&v?.passport&&(I({...v.passport,token:m}),v.referralCredited)){try{window.localStorage.removeItem(ui)}catch{}s(""),Mh({title:"Referral Bonus Credited!",message:"+500 CR awarded to you and your inviter.",tone:"success"})}}catch{}});return()=>_()},[A,I]),ge.useEffect(()=>{try{window.localStorage.setItem(om,JSON.stringify(e))}catch{}e?.isAuthenticated&&e?.token&&String(e.token).startsWith("eyJ")&&HA(e.token).catch(()=>{})},[e]);const C=ge.useCallback(async({email:_,name:p=""})=>{const w=String(_||"").trim().toLowerCase();if(!w)return{ok:!1,error:"Valid email is required."};const m=p.trim()||w.split("@")[0];Dh.enrichFirmographics({email:w}),Dh.trackIntent("passport_activated",{domain:w.split("@")[1]||""});const E=qo();try{const v=await Qn({"Content-Type":"application/json"}),q=await fetch("/api/passport",{method:"POST",headers:v,body:JSON.stringify({action:"activate",email:w,name:m,referredByCode:E||void 0})}),W=await q.json().catch(()=>null);if(q.ok&&W?.ok&&W.passport){const Te=await ci();if(I({...W.passport,...Te?{token:Te}:{}}),W.referralCredited){try{window.localStorage.removeItem(ui)}catch{}s("")}return{ok:!0,passport:W.passport,referralCredited:!!W.referralCredited}}if(W&&W.code!=="DB_UNCONFIGURED"&&q.status>=400&&q.status<500)return{ok:!1,error:W.error||"Passport activation failed."}}catch{}const T=await ci();return t(v=>({...v,isAuthenticated:!0,user:{email:w,name:m},tier:v.unlockedStacks.length>0?"Pro Stack":"Passport Member",credits:Math.max(v.credits,500),...T?{token:T}:{},recentActivity:[{label:`Passport activated for ${m}`,ts:Date.now()},...v.recentActivity.slice(0,9)]})),{ok:!0,offlineFallback:!0}},[I]),P=ge.useCallback(()=>{a(!1),u(!1);try{typeof window<"u"&&window.localStorage.removeItem(jo)}catch{}t({...Xn})},[]),S=ge.useCallback(async _=>{if(!f)return{ok:!1,error:"Tier changes require verified @sentaient.com Admin login or Stripe subscription checkout."};try{const w=await Qn({"Content-Type":"application/json"}),m=await fetch("/api/passport",{method:"POST",headers:w,body:JSON.stringify({action:"set_tier",tier:_,email:e?.user?.email})}),E=await m.json().catch(()=>null);if(m.ok&&E?.ok)return E.passport&&I({...E.passport,isAdmin:!0}),{ok:!0,passport:E.passport};if(!$r())return{ok:!1,error:E?.error||"Unable to update Passport tier."}}catch{if(!$r())return{ok:!1,error:"Network error updating tier."}}let p=null;return t(w=>(p={...w,tier:_,isAdmin:!0,recentActivity:[{label:`Admin tier switch (Local QA): ${_}`,ts:Date.now()},...Array.isArray(w.recentActivity)?w.recentActivity.slice(0,9):[]]},p)),{ok:!0,localSimulation:!0,passport:p}},[f,e?.user?.email,I]),M=f?["institutional","admin","enterprise"].includes(String(e?.tier||"").toLowerCase()):i||["institutional","admin","enterprise"].includes(String(e?.tier||"").toLowerCase()),U=JA(e,{strictTier:f}),V=YA(e,{strictTier:f}),D=ge.useCallback(async(_,p)=>{if(e.isAuthenticated&&e.user?.email)try{const m=await Qn({"Content-Type":"application/json"}),E=await fetch("/api/passport",{method:"POST",headers:m,body:JSON.stringify({action:"spend",email:e.user.email,amount:_,reason:p})}),T=await E.json().catch(()=>null);if(E.ok&&T?.ok&&T.passport)return I(T.passport),!0;if(E.status===402||E.status===400)return!1}catch{}let w=!1;return t(m=>m.credits<_?m:(w=!0,{...m,credits:m.credits-_,recentActivity:[{label:`${p} (-${_} cr)`,ts:Date.now()},...m.recentActivity.slice(0,9)]})),w},[e.isAuthenticated,e.user?.email,I]),O=ge.useCallback(async _=>{if(!e.isAuthenticated||!e.user?.email)return{ok:!1,error:"Activate your Universal Passport first to redeem credit coupons."};try{const p=await Qn({"Content-Type":"application/json"}),w=await fetch("/api/passport",{method:"POST",headers:p,body:JSON.stringify({action:"redeem_coupon",email:e.user.email,couponCode:_})}),m=await w.json().catch(()=>null);return!w.ok||!m?.ok?{ok:!1,error:m?.error||"Could not redeem coupon code."}:(m.passport&&I(m.passport),{ok:!0,creditsAwarded:m.creditsAwarded,credits:m.credits})}catch{return{ok:!1,error:"Network error redeeming coupon."}}},[e.isAuthenticated,e.user?.email,I]),L=ge.useCallback(_=>{if(!_)return null;if(!e.isAuthenticated||!e.token||!String(e.token).startsWith("eyJ"))return _;const p=_.includes("?")?"&":"?";return`${_}${p}passport_token=${encodeURIComponent(e.token)}`},[e.isAuthenticated,e.token]);return Mm.jsx(am.Provider,{value:{passport:e,pendingReferralCode:r,isVerifiedAdmin:f,isLocalhostOrigin:h,localAdminMode:c,enableLocalAdminMode:y,signInPassport:C,signOutPassport:P,setPassportTier:S,refreshPassport:A,redeemCoupon:O,isInstitutionalOrAdmin:M,canUseClipStudio:U,canUsePhotorealistic:V,spendCredits:D,getAppLaunchUrl:L},children:n})}function Kk(){const n=ge.useContext(am);return n||{passport:Xn,pendingReferralCode:"",isVerifiedAdmin:!1,isLocalhostOrigin:!1,localAdminMode:!1,enableLocalAdminMode:()=>!1,signInPassport:async()=>({ok:!1}),signOutPassport:()=>{},setPassportTier:async()=>({ok:!1}),refreshPassport:async()=>null,redeemCoupon:async()=>({ok:!1}),isInstitutionalOrAdmin:!1,canUseClipStudio:!1,canUsePhotorealistic:!1,spendCredits:async()=>!0,getAppLaunchUrl:e=>e}}const XA=/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet|Silk|Kindle|PlayBook|KFAPWI|SM-T/i,ns="sentaient_safe_mode";function _r(n){return{win:typeof window<"u"?window:null,nav:typeof navigator<"u"?navigator:null,scr:typeof screen<"u"?screen:null,doc:typeof document<"u"?document:null}}function Ui(n){if(n==null)return null;const e=String(n).trim().toLowerCase();return e==="1"||e==="true"||e==="on"||e==="yes"?!0:e==="0"||e==="false"||e==="off"||e==="no"?!1:null}function ZA(n){const{win:e,nav:t,scr:r}=_r();if(!t&&!e)return!1;if(t?.userAgentData?.mobile===!0)return!0;const s=String(t?.userAgent||"");if(s&&XA.test(s))return!0;const i=Number(t?.maxTouchPoints)||0;if(t?.platform==="MacIntel"&&i>1)return!0;if(typeof e?.matchMedia=="function")try{if(e.matchMedia("(pointer: coarse)")?.matches||e.matchMedia("(hover: none)")?.matches)return!0}catch{}const a=r||e?.screen,c=Number(a?.width),u=Number(a?.height),h=Number.isFinite(c)&&c>0&&Number.isFinite(u)&&u>0?Math.min(c,u):NaN;return!!(i>0&&Number.isFinite(h)&&h>0&&h<=1024)}function e1(n){const{nav:e}=_r();if(!e)return!1;const t=Number(e.deviceMemory);if(Number.isFinite(t)&&t>0&&t<=8)return!0;const r=Number(e.hardwareConcurrency);return!!(Number.isFinite(r)&&r>0&&r<=4)}function cm(n){const{win:e}=_r();try{const t=e?.location?.search;if(typeof t=="string"&&t.length>0){const r=new URLSearchParams(t),s=Ui(r.get("safemode"));if(s!==null)return s}}catch{}try{const t=e?.localStorage;if(t&&typeof t.getItem=="function"){const r=Ui(t.getItem(ns));if(r!==null)return r}}catch{}return ZA()||e1()}let hi=null;function t1(){return typeof window>"u"&&typeof navigator>"u"?!1:(hi===null&&(hi=cm()),hi)}function Jk(n){const{nav:e}=_r();if(!e)return!1;const t=Number(e.deviceMemory);return Number.isFinite(t)&&t>0&&t<=3}function Yk(n){const{win:e}=_r();try{const t=e?.location?.search;if(typeof t=="string"&&t.length>0){const r=new URLSearchParams(t),s=Ui(r.get("safemode"));if(s===!0)return"safe";if(s===!1)return"hd"}}catch{}try{const t=e?.localStorage;if(t&&typeof t.getItem=="function"){const r=Ui(t.getItem(ns));if(r===!0)return"safe";if(r===!1)return"hd"}}catch{}return"auto"}function Qk(n){if(typeof window<"u"&&window.localStorage)try{n==="safe"?window.localStorage.setItem(ns,"1"):n==="hd"?window.localStorage.setItem(ns,"0"):window.localStorage.removeItem(ns)}catch{}hi=null;const e=n1();if(typeof window<"u"&&typeof window.dispatchEvent=="function")try{window.dispatchEvent(new CustomEvent("sentaient:safe-mode-change",{detail:{enabled:e,mode:n}}))}catch{}return e}function n1(n){const{doc:e}=_r(),t=n?cm():t1(),r=e?.documentElement;return r&&(r.classList&&r.classList.toggle("sentaient-safe-mode",t),r.dataset&&(r.dataset.safeMode=t?"true":"false")),t}export{WA as $,S1 as A,k1 as B,P1 as C,Ee as D,j1 as E,G1 as F,K1 as G,J1 as H,I0 as I,sk as J,Q1 as K,xA as L,Zp as M,rk as N,ik as O,Zs as P,ok as Q,ak as R,Gk as S,ck as T,lk as U,uk as V,hk as W,dk as X,Sc as Y,fk as Z,Kr as _,b1 as a,nm as a$,pk as a0,mk as a1,gk as a2,yk as a3,_k as a4,wk as a5,vk as a6,Ek as a7,Ik as a8,Tk as a9,IS as aA,vs as aB,Ve as aC,rm as aD,iy as aE,Dw as aF,Qn as aG,p1 as aH,jI as aI,Sh as aJ,Yk as aK,im as aL,JA as aM,YA as aN,Gh as aO,zb as aP,zA as aQ,LA as aR,t1 as aS,Jk as aT,$k as aU,Vk as aV,yn as aW,Mh as aX,E_ as aY,v1 as aZ,jk as a_,Sk as aa,bk as ab,Ak as ac,kk as ad,Rk as ae,Ck as af,Pk as ag,Dk as ah,Nk as ai,Ok as aj,Dh as ak,n1 as al,ir as am,Id as an,Fk as ao,H as ap,E1 as aq,_1 as ar,I1 as as,i1 as at,Wb as au,qk as av,w1 as aw,f1 as ax,xk as ay,Wk as az,A1 as b,y1 as b0,g1 as b1,Hk as b2,u0 as b3,$A as b4,Mk as b5,Lk as b6,MA as b7,zk as b8,Bk as b9,a1 as ba,s1 as bb,m1 as bc,Mw as bd,l1 as be,Qk as bf,Uk as bg,o1 as bh,h1 as bi,u1 as bj,c1 as bk,E0 as bl,Kk as bm,R1 as c,C1 as d,D1 as e,N1 as f,O1 as g,M1 as h,V1 as i,L1 as j,x1 as k,F1 as l,U1 as m,$1 as n,B1 as o,z1 as p,q1 as q,W1 as r,H1 as s,Y1 as t,X1 as u,Z1 as v,T1 as w,ek as x,nk as y,tk as z};
