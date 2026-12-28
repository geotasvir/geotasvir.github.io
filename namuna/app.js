/* GeoTasvir Namuna — dalada nuqta, atribut va rasm yig'ish. Hamma narsa shu qurilmaning o'zida (IndexedDB). */
(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let tT;const toast=(m,t=2600)=>{const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(tT);tT=setTimeout(()=>e.classList.remove('on'),t);};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const p2=n=>String(n).padStart(2,'0'),dD=t=>{const d=new Date(t);return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());},dT=t=>{const d=new Date(t);return p2(d.getHours())+':'+p2(d.getMinutes());};

/* ---------- baza ---------- */
const DB=new Promise((ok,no)=>{const r=indexedDB.open('geotasvir-namuna',1);r.onupgradeneeded=()=>{const d=r.result;d.createObjectStore('points',{keyPath:'id'});d.createObjectStore('photos',{keyPath:'id'});d.createObjectStore('kv');};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
const tx=async(st,m,f)=>{const d=await DB;return new Promise((ok,no)=>{const t=d.transaction(st,m),q=f(t);t.oncomplete=()=>ok(q&&q.result);t.onerror=t.onabort=()=>no(t.error||new Error('Xotira to\'ldi'));});};
const put=(s,v,k)=>tx([s],'readwrite',t=>k===undefined?t.objectStore(s).put(v):t.objectStore(s).put(v,k)),get=(s,k)=>tx([s],'readonly',t=>t.objectStore(s).get(k)),all=s=>tx([s],'readonly',t=>t.objectStore(s).getAll()),del=(s,k)=>tx([s],'readwrite',t=>t.objectStore(s).delete(k));

/* ---------- holat ---------- */
const PAL=['#f5c518','#ffffff','#2fbf5b','#ff7ab8','#2ec4d6','#4b8bff','#ff8a1f','#b98555','#b070ff','#ff5043','#a7e04a','#8f9bb3'];
let P=[],F=null,S={prj:'',seq:0,exp:0,base:'esri',view:null};
const DEF=[{id:'tur',n:'Ekin turi',t:'list',o:["Bug'doy",'Paxta',"Bog'",'Sabzavot','Sholi','Beda',"Makkajo'xori","Yalang'och yer",'Boshqa']},{id:'hol',n:'Holati',t:'list',o:['Yaxshi',"O'rtacha",'Yomon']},{id:'izoh',n:'Izoh',t:'text'}];
const cf=()=>F.find(f=>f.t==='list'),live=()=>P.filter(p=>!p.dr).sort((a,b)=>a.n-b.n);
const col=p=>{const f=cf(),i=f?f.o.indexOf(p.a[f.id]):-1;return i<0?'#c9ced9':PAL[i%PAL.length];};
const saveS=()=>put('kv',S,'s').catch(e=>toast('Saqlanmadi: '+e.message)),fresh=()=>live().filter(p=>(p.u||p.t)>S.exp);

/* ---------- xarita ---------- */
const map=L.map('map',{zoomControl:false,attributionControl:true,maxZoom:20}).setView([40.6,71.3],8);map.attributionControl.setPrefix('');
const BASE={esri:L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:18,maxZoom:20,crossOrigin:true,attribution:'Esri, Maxar, Earthstar Geographics'}),osm:L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxNativeZoom:19,maxZoom:20,crossOrigin:true,attribution:'© OpenStreetMap contributors'})};
if(matchMedia('(min-width:900px)').matches)L.control.zoom({position:'topleft'}).addTo(map);
const LG=L.layerGroup().addTo(map);let meM,meC;
const setBase=k=>{S.base=k;Object.values(BASE).forEach(l=>map.removeLayer(l));BASE[k].addTo(map);};
$('#lay').onclick=()=>{setBase(S.base==='esri'?'osm':'esri');saveS();toast(S.base==='esri'?'Sun\'iy yo\'ldosh surati':'Oddiy xarita');};
map.on('moveend',()=>{const c=map.getCenter();S.view=[+c.lat.toFixed(6),+c.lng.toFixed(6),map.getZoom()];saveS();});
function draw(){LG.clearLayers();live().forEach(p=>{const s=28;L.marker([p.lat,p.lng],{icon:L.divIcon({className:'',iconSize:[s,s],html:`<div class="pt" style="width:${s}px;height:${s}px;background:${col(p)}">${p.n}</div>`}),keyboard:true,title:'Nuqta '+p.n}).on('click',()=>open(p)).addTo(LG);});
 const n=live().length;$('#cnt').textContent=n||'';const fr=fresh();$('#dot').hidden=!fr.length;
 const old=fr.length&&Math.min(...fr.map(p=>p.u||p.t))<Date.now()-8*36e5;$('#warn').hidden=!old;if(old)$('#warn').textContent=`${fr.length} ta nuqta hali yuklab olinmagan. «Yuklash» bo'limidan ZIP qilib oling.`;
 $('#ttl').textContent=S.prj||'Namuna';}

/* ---------- GPS ---------- */
let fix=null,wid=null,gErr='';
function chip(){const e=$('#gps'),s=e.querySelector('span');e.className='';if(wid===null){s.textContent=gErr||'GPS o\'chiq';if(gErr)e.className='lo';return;}
 if(!fix||Date.now()-fix.t>20000){s.textContent='GPS qidirilmoqda';return;}const a=Math.round(fix.acc);s.textContent=`GPS ±${a} m`;e.className=a<=10?'ok':a<=25?'mid':'lo';}
function gpsOn(){if(wid!==null)return;if(!navigator.geolocation){gErr='GPS yo\'q';return chip();}gErr='';
 wid=navigator.geolocation.watchPosition(p=>{const c=p.coords;fix={lat:c.latitude,lng:c.longitude,acc:c.accuracy,alt:c.altitude,t:Date.now()};const ll=[fix.lat,fix.lng];
   if(!meM){meC=L.circle(ll,{radius:fix.acc,color:'#1f6feb',weight:1.5,fillOpacity:.12,interactive:false}).addTo(map);meM=L.marker(ll,{interactive:false,icon:L.divIcon({className:'',iconSize:[20,20],html:'<div class="me"></div>'})}).addTo(map);}else{meM.setLatLng(ll);meC.setLatLng(ll).setRadius(fix.acc);}chip();},
  e=>{if(e.code===1){gErr='GPS ruxsati yo\'q';gpsOff();toast('Joylashuvga ruxsat bering: brauzer yoki telefon sozlamalarida.',5000);}chip();},{enableHighAccuracy:true,maximumAge:2000,timeout:30000});chip();}
function gpsOff(){if(wid!==null)navigator.geolocation.clearWatch(wid);wid=null;chip();}
let wasOn=false;document.addEventListener('visibilitychange',()=>{if(document.hidden){wasOn=wid!==null;gpsOff();}else if(wasOn)gpsOn();});setInterval(chip,5000);
/* yangi va aniq o'lchovni kutadi: 12 m dan yaxshi bo'lsa darrov, bo'lmasa 12 soniyadagi eng yaxshisi */
function waitFix(){gpsOn();return new Promise((ok,no)=>{const t0=Date.now();let best=null;const k=()=>{if(wid===null)return no(new Error(gErr||'GPS ishlamadi'));if(fix&&Date.now()-fix.t<6000){if(!best||fix.acc<=best.acc)best={...fix};if(best.acc<=12)return ok(best);}
  const dt=Date.now()-t0;if(dt>12000&&best)return ok(best);if(dt>40000)return no(new Error('GPS signal topilmadi. Ochiq joyga chiqing yoki «Xaritadan» ni bosing.'));setTimeout(k,300);};k();});}
const goMe=async()=>{try{const f=await waitFix();map.setView([f.lat,f.lng],Math.max(17,map.getZoom()));}catch(e){toast(e.message,4500);}};$('#loc').onclick=goMe;$('#gps').onclick=()=>{view('map');goMe();};

/* ---------- nuqta qo'shish ---------- */
let busy=false;
async function add(o){const p={id:uid(),n:++S.seq,lat:+o.lat.toFixed(7),lng:+o.lng.toFixed(7),acc:o.acc==null?null:+o.acc.toFixed(1),alt:o.alt==null?null:+o.alt.toFixed(1),src:o.src,t:Date.now(),a:{},ph:[],dr:1};P.push(p);await put('points',p);await saveS();if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});open(p);}
$('#addG').onclick=async()=>{if(busy)return;busy=true;const b=$('#addG'),t=b.textContent;b.disabled=true;b.textContent='GPS aniqlanmoqda…';try{const f=await waitFix();map.setView([f.lat,f.lng],Math.max(17,map.getZoom()));await add({...f,src:'GPS'});}catch(e){toast(e.message,5000);}finally{busy=false;b.disabled=false;b.textContent=t;}};
const cross=on=>{$('#cross').hidden=!on;$('#actM').hidden=!on;$('#act').hidden=on;};$('#addM').onclick=()=>{cross(true);if(map.getZoom()<15)toast('Aniqroq qo\'yish uchun xaritani yaqinlashtiring');};$('#mNo').onclick=()=>cross(false);
$('#mOk').onclick=async()=>{const c=map.getCenter().wrap();cross(false);try{await add({lat:c.lat,lng:c.lng,src:'xarita'});}catch(e){toast('Saqlanmadi: '+e.message,5000);}};

/* ---------- nuqta oynasi ---------- */
let cur=null,orig=null,urls=[],back=null;const freeU=()=>{urls.forEach(u=>URL.revokeObjectURL(u));urls=[];};
function pos(){const p=cur;$('#shP').innerHTML=`<span>${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}<br>${p.src==='GPS'?`GPS, aniqlik ±${Math.round(p.acc)} m`:'Xaritadan qo\'yilgan'}</span>`;
 if(p.dr&&p.src==='GPS'){const b=document.createElement('button');b.type='button';b.textContent='Qayta o\'lchash';b.onclick=async()=>{b.disabled=true;b.textContent='O\'lchanmoqda…';const me=cur;fix=null;try{const f=await waitFix();if(cur!==me)return;Object.assign(cur,{lat:+f.lat.toFixed(7),lng:+f.lng.toFixed(7),acc:+f.acc.toFixed(1),alt:f.alt==null?null:+f.alt.toFixed(1)});keep();}catch(e){toast(e.message,4500);}if(cur===me)pos();};$('#shP').append(b);}}
const keep=()=>put('points',cur).catch(e=>toast('Saqlanmadi: '+e.message,5000));
function form(){const h=$('#shF');h.innerHTML='';F.forEach(f=>{const v=cur.a[f.id]??'';
  if(f.t==='list'){const l=document.createElement('label');l.id='l'+f.id;l.textContent=f.n;const d=document.createElement('div');d.className='ch';d.setAttribute('role','group');d.setAttribute('aria-labelledby',l.id);const first=f===cf();
   f.o.forEach((o,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',o===v);b.innerHTML=(first?`<i class="d" style="background:${PAL[i%PAL.length]}"></i>`:'')+esc(o);b.onclick=()=>{const off=cur.a[f.id]===o;if(off)delete cur.a[f.id];else cur.a[f.id]=o;d.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b&&!off));if(cur.dr)keep();};d.append(b);});h.append(l,d);}
  else{const l=document.createElement('label'),i=document.createElement(f.t==='num'?'input':'textarea');i.id='i'+f.id;l.htmlFor=i.id;l.textContent=f.n;if(f.t==='num'){i.type='text';i.inputMode='decimal';}i.value=v;i.oninput=()=>{const x=i.value.trim();if(x)cur.a[f.id]=f.t==='num'?x.replace(',','.'):i.value;else delete cur.a[f.id];};i.onchange=()=>{if(f.t==='num'&&i.value.trim()&&isNaN(+i.value.replace(',','.'))){toast('Bu ustunga faqat son yoziladi');i.value='';delete cur.a[f.id];}if(cur.dr)keep();};h.append(l,i);}});}
async function photos(){const me=cur,h=$('#phs'),L0=[];for(const id of cur.ph){const x=await get('photos',id);if(x)L0.push(x);}if(cur!==me)return;h.innerHTML='';L0.forEach((x,k)=>{const u=URL.createObjectURL(x.blob);urls.push(u);const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',`${k+1}-rasmni ochish`);b.innerHTML=`<img src="${u}" alt="">`;b.onclick=()=>{$('#big img').src=u;$('#big').hidden=false;$('#bigD').onclick=async()=>{cur.ph=cur.ph.filter(i=>i!==x.id);if(!cur.dr&&orig){orig.ph=orig.ph.filter(i=>i!==x.id);cur.u=Date.now();await put('points',{...orig,u:cur.u});P=P.map(q=>q.id===cur.id?{...q,ph:[...orig.ph],u:cur.u}:q);}else await keep();await del('photos',x.id);$('#big').hidden=true;photos();};};h.append(b);});}
$('#bigX').onclick=()=>$('#big').hidden=true;
function open(p){back=document.activeElement;orig=p.dr?null:JSON.parse(JSON.stringify(p));cur=p.dr?p:JSON.parse(JSON.stringify(p));$('#shT').textContent=(p.dr?'Yangi nuqta ':'Nuqta ')+p.n;pos();form();photos();
 $('#same').hidden=!p.dr||!live().length;$('#edB').hidden=!!p.dr;const D=$('#shD');D.textContent='Nuqtani o\'chirish';D.dataset.y='';$('#shB').hidden=false;$('.shC').scrollTop=0;$('#sh').focus();}
const shut=()=>{$('#shB').hidden=true;cur=orig=null;freeU();$('#phs').innerHTML='';draw();list();if(back&&back.isConnected)back.focus();};
async function rm(p){await tx(['points','photos'],'readwrite',t=>{t.objectStore('points').delete(p.id);p.ph.forEach(i=>t.objectStore('photos').delete(i));});P=P.filter(x=>x.id!==p.id);}
async function cancel(){if(!cur)return;if(cur.dr){const has=cur.ph.length||Object.keys(cur.a).length,X=$('#shX');if(has&&!X.dataset.y){X.dataset.y=1;toast('Nuqta saqlanmadi. Tashlab yuborish uchun ✕ ni yana bosing.',3500);setTimeout(()=>X.dataset.y='',3500);return;}X.dataset.y='';if(cur.n===S.seq){S.seq--;saveS();}await rm(cur);}shut();}
$('#shX').onclick=cancel;
$('#shS').onclick=async()=>{const p=cur;if(!p)return;try{const q={...p,u:Date.now()};delete q.dr;await put('points',q);P=P.map(x=>x.id===q.id?q:x);toast(`Nuqta ${q.n} saqlandi`);shut();}catch(e){toast('Saqlanmadi: '+e.message,6000);}};
$('#same').onclick=()=>{const l=live().sort((a,b)=>b.t-a.t)[0];if(!l)return;F.filter(f=>f.t==='list').forEach(f=>{if(l.a[f.id]!=null)cur.a[f.id]=l.a[f.id];});keep();form();};
$('#shD').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.y){b.dataset.y=1;b.textContent='Rostdan o\'chirilsinmi? Yana bosing';return;}const p=cur;await rm(p);shut();toast(`Nuqta ${p.n} o'chirildi`);};
$('#shGo').onclick=()=>{const p=cur;shut();view('map');map.setView([p.lat,p.lng],18);};

/* ---------- rasm ---------- */
async function shrink(f){let src,w,h,u;try{src=await createImageBitmap(f,{imageOrientation:'from-image'});w=src.width;h=src.height;}catch(e){u=URL.createObjectURL(f);src=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('bu rasm turi ochilmadi'));i.src=u;});w=src.naturalWidth;h=src.naturalHeight;}
 const k=Math.min(1,1600/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(src,0,0,c.width,c.height);if(src.close)src.close();if(u)URL.revokeObjectURL(u);
 const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.8));if(!b)throw new Error('rasm kichraytirilmadi');return b;}
async function take(e){const fs=[...e.target.files];e.target.value='';const me=cur;if(!me||!fs.length)return;toast('Rasm saqlanmoqda…',20000);let n=0;
 for(const f of fs){try{const blob=await shrink(f),x={id:uid(),pid:me.id,t:Date.now(),blob};await put('photos',x);me.ph.push(x.id);n++;if(me.dr)await put('points',me);else{orig.ph.push(x.id);await put('points',{...orig,u:Date.now()});P=P.map(q=>q.id===me.id?{...q,ph:[...orig.ph],u:Date.now()}:q);}}catch(x){toast('Rasm saqlanmadi: '+x.message,6000);return photos();}}
 toast(n>1?`${n} ta rasm qo'shildi`:'Rasm qo\'shildi');if(cur===me)photos();}
$('#cam').onchange=take;$('#gal').onchange=take;

/* ---------- ro'yxat ---------- */
let lu=[];async function list(){const f=cf(),L0=live(),by=new Map();L0.forEach(p=>{const k=(f&&p.a[f.id])||'';by.set(k,(by.get(k)||0)+1);});
 $('#sum').innerHTML=L0.length?[...by].sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<span><i class="d" style="background:${k&&f?col({a:{[f.id]:k}}):'#c9ced9'}"></i>${esc(k||'Yozilmagan')} <b>${n}</b></span>`).join(''):'<p class="nt">Hali nuqta yo\'q. Xarita bo\'limida «Turgan joyimga nuqta» ni bosing.</p>';
 const u0=lu;lu=[];const h=[];for(const p of [...L0].reverse()){let im='';if(p.ph[0]){const x=await get('photos',p.ph[0]).catch(()=>null);if(x){const u=URL.createObjectURL(x.blob);lu.push(u);im=`<img src="${u}" alt="">`;}}
  const rest=F.filter(q=>q!==f&&p.a[q.id]).map(q=>p.a[q.id]).join(', ');h.push(`<li><button type="button" data-id="${p.id}"><i class="d" style="background:${col(p)}"></i><div><b>${p.n}. ${esc((f&&p.a[f.id])||'Yozilmagan')}</b><small>${dD(p.t)} ${dT(p.t)}${rest?' · '+esc(rest):''}</small></div>${im}</button></li>`);}
 $('#lst').innerHTML=h.join('');u0.forEach(u=>URL.revokeObjectURL(u));info();}
$('#lst').onclick=e=>{const b=e.target.closest('button[data-id]');if(b)open(P.find(p=>p.id===b.dataset.id));};

/* ---------- yuklash ---------- */
const slug=s=>String(s||'').replace(/['‘’ʻʼ`´]/g,'').replace(/[^\p{L}\p{N}-]+/gu,'_').replace(/^_+|_+$/g,'').slice(0,32);
const base=()=>`${slug(S.prj)||'namuna'}_${dD(Date.now())}`;
async function info(){const n=live(),ph=n.reduce((a,p)=>a+p.ph.length,0),fr=fresh().length;let m='';try{const e=await navigator.storage.estimate();m=` · xotira ${(e.usage/1048576).toFixed(0)} MB`;}catch(e){}
 $('#outI').innerHTML=`<p class="nt"><b>${n.length} ta nuqta</b>, ${ph} ta rasm${m}${n.length?`<br>${fr?`${fr} tasi hali yuklab olinmagan`:'Hammasi yuklab olingan'}`:''}</p>`;['#oZip','#oKmz','#oShr','#wipe'].forEach(i=>$(i).disabled=!n.length);}
/* jadval: doimiy ustunlar + foydalanuvchi ustunlari. d — SHP uchun 10 belgili nom */
function cols(){const used=new Set(),dn=(s,k)=>{let b=s.toUpperCase().replace(/['‘’ʻʼ`´]/g,'').replace(/[^A-Z0-9]+/g,'_').replace(/^_+|_+$/g,'').replace(/^(\d)/,'U$1').slice(0,10)||('USTUN'+k);let q=b,i=1;while(used.has(q)){const x='_'+i++;q=b.slice(0,10-x.length)+x;}used.add(q);return q;};
 const f=cf(),C=[{n:'ID',v:p=>p.n,t:'N',l:8}];if(f)C.push({n:'KOD',v:p=>f.o.indexOf(p.a[f.id])+1,t:'N',l:4});C.forEach(c=>c.d=dn(c.n));
 F.forEach((q,k)=>C.push({n:q.n,d:dn(q.n,k+1),v:p=>q.t==='num'?(p.a[q.id]==null?null:+p.a[q.id]):p.a[q.id]||'',t:q.t==='num'?'N':'C',l:18,c:q.t==='num'?4:0}));
 [{n:'SANA',v:p=>dD(p.t),t:'C'},{n:'VAQT',v:p=>dT(p.t),t:'C'},{n:'LAT',v:p=>p.lat,t:'N',l:12,c:7},{n:'LON',v:p=>p.lng,t:'N',l:12,c:7},{n:'ANIQLIK_M',v:p=>p.acc,t:'N',l:9,c:1},{n:'BALAND_M',v:p=>p.alt,t:'N',l:9,c:1},{n:'MANBA',v:p=>p.src,t:'C'},{n:'RASM_SONI',v:p=>p.fn.length,t:'N',l:4},{n:'RASM',v:p=>p.fn.join('; '),t:'C'}].forEach(c=>{c.d=dn(c.n);C.push(c);});return C;}
async function rows(){const f=cf(),R=[];for(const p of live()){const fn=[],bl=[];for(const id of p.ph){const x=await get('photos',id);if(!x)continue;const k=slug((f&&p.a[f.id])||'');fn.push(`namuna_${String(p.n).padStart(3,'0')}${k?'_'+k.toLowerCase():''}_${fn.length+1}.jpg`);bl.push(x.blob);}R.push({...p,fn,bl});}return R;}
const enc=new TextEncoder();
function dbf(C,R){const cut=(s,m)=>{let b=enc.encode(s);if(b.length<=m)return b;let i=m;while(i>0&&(b[i]&0xC0)===0x80)i--;return b.subarray(0,i);};
 const V=C.map(c=>R.map(p=>{const v=c.v(p);if(c.t==='C')return cut(String(v??'').replace(/\s*\n\s*/g,' '),254);return enc.encode(v==null||isNaN(v)?'':(+v).toFixed(c.c||0));})),len=C.map((c,i)=>Math.max(c.t==='N'?c.l:1,...V[i].map(b=>b.length))),rl=1+len.reduce((a,b)=>a+b,0),hl=33+32*C.length,o=new Uint8Array(hl+rl*R.length+1),d=new DataView(o.buffer),now=new Date();
 o[0]=3;o[1]=now.getFullYear()-1900;o[2]=now.getMonth()+1;o[3]=now.getDate();d.setUint32(4,R.length,true);d.setUint16(8,hl,true);d.setUint16(10,rl,true);C.forEach((c,i)=>{const q=32+i*32;o.set(enc.encode(c.d),q);o[q+11]=c.t.charCodeAt(0);o[q+16]=len[i];o[q+17]=c.c||0;});o[hl-1]=13;
 R.forEach((_,r)=>{let q=hl+r*rl;o.fill(32,q,q+rl);q++;C.forEach((c,i)=>{const b=V[i][r];o.set(b,c.t==='N'?q+len[i]-b.length:q);q+=len[i];});});o[o.length-1]=26;return o;}
function shp(R){const n=R.length,xs=R.map(p=>p.lng),ys=R.map(p=>p.lat),mk=(sz)=>{const b=new Uint8Array(100+sz),d=new DataView(b.buffer);d.setInt32(0,9994);d.setInt32(24,(100+sz)/2);d.setInt32(28,1000,true);d.setInt32(32,1,true);[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)].forEach((v,i)=>d.setFloat64(36+i*8,v,true));return[b,d];};
 const[a,A]=mk(28*n),[x,X]=mk(8*n);R.forEach((p,i)=>{const q=100+28*i;A.setInt32(q,i+1);A.setInt32(q+4,10);A.setInt32(q+8,1,true);A.setFloat64(q+12,p.lng,true);A.setFloat64(q+20,p.lat,true);X.setInt32(100+8*i,q/2);X.setInt32(104+8*i,10);});return{shp:a,shx:x};}
const PRJ='GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]';
/* formula sifatida o'qilib ketmasligi uchun = + - @ bilan boshlangan matn oldiga ' qo'yiladi */
const csv=(C,R)=>'\ufeff'+[C.map(c=>c.n),...R.map(p=>C.map(c=>{const v=c.v(p);return c.t==='C'&&/^[=+\-@\t]/.test(v)?"'"+v:v??'';}))].map(r=>r.map(v=>/[",\n;]/.test(v)?'"'+String(v).replace(/"/g,'""')+'"':v).join(',')).join('\r\n');
const gj=(C,R)=>JSON.stringify({type:'FeatureCollection',features:R.map(p=>({type:'Feature',properties:Object.fromEntries([['name',`${p.n}. ${(cf()&&p.a[cf().id])||''}`.trim()],...C.map(c=>[c.n,c.v(p)])]),geometry:{type:'Point',coordinates:[p.lng,p.lat]}}))});
async function zipB(say){const R=await rows(),C=cols(),z=new JSZip(),b=base(),f=cf(),s=shp(R),D=z.folder(b);D.file(b+'.shp',s.shp);D.file(b+'.shx',s.shx);D.file(b+'.dbf',dbf(C,R));D.file(b+'.prj',PRJ);D.file(b+'.cpg','UTF-8');D.file(b+'.csv',csv(C,R));D.file(b+'.geojson',gj(C,R));R.forEach(p=>p.bl.forEach((x,i)=>D.file('rasmlar/'+p.fn[i],x)));
 D.file('INFO.txt',[`GeoTasvir Namuna`,`Ish: ${S.prj||'—'}`,`Nuqtalar: ${R.length}, rasmlar: ${R.reduce((a,p)=>a+p.fn.length,0)}`,'Koordinata tizimi: WGS 84 (EPSG:4326)','',"SHP'da ustun nomi 10 belgidan oshmaydi:",...C.map(c=>`  ${c.d} = ${c.n}`),...(f?['',`KOD — «${f.n}» raqami (0 = yozilmagan):`,...f.o.map((o,i)=>`  ${i+1} = ${o}`)]:[]),'',"ANIQLIK_M — telefon GPS'i bergan taxminiy xato, metr. Xaritadan qo'yilgan nuqtada bo'sh.",`Yaratilgan: ${dD(Date.now())} ${dT(Date.now())}`].join('\r\n'));
 return{name:b+'.zip',blob:await z.generateAsync({type:'blob',compression:'STORE'},m=>say(`Yig'ilmoqda… ${Math.round(m.percent)}%`))};}
async function kmzB(say){const R=await rows(),C=cols().filter(c=>!['ID','KOD','RASM','RASM_SONI'].includes(c.n)),z=new JSZip(),hx=h=>'ff'+h.slice(5,7)+h.slice(3,5)+h.slice(1,3);
 z.file('doc.kml','<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>'+esc(S.prj||'Namuna')+'</name>'+R.map(p=>`<Placemark><name>${esc(p.n+'. '+((cf()&&p.a[cf().id])||''))}</name><Style><IconStyle><color>${hx(col(p))}</color><scale>1.1</scale><Icon><href>http://maps.google.com/mapfiles/kml/paddle/wht-blank.png</href></Icon></IconStyle></Style><description><![CDATA[${('<table>'+C.map(c=>{const v=c.v(p);return v===''||v==null?'':`<tr><td><b>${esc(c.n)}</b></td><td>${esc(v)}</td></tr>`;}).join('')+'</table>'+p.fn.map(f=>`<img src="rasmlar/${f}" width="400"><br>`).join('')).replace(/\]\]>/g,']] >')}]]></description><Point><coordinates>${p.lng},${p.lat}</coordinates></Point></Placemark>`).join('')+'</Document></kml>');
 R.forEach(p=>p.bl.forEach((x,i)=>z.file('rasmlar/'+p.fn[i],x)));return{name:base()+'.kmz',blob:await z.generateAsync({type:'blob',compression:'STORE',mimeType:'application/vnd.google-earth.kmz'},m=>say(`Yig'ilmoqda… ${Math.round(m.percent)}%`))};}
async function run(b,fn,after){const st=$('#outS'),B=['#oZip','#oKmz','#oShr'];B.forEach(i=>$(i).disabled=true);const t0=Date.now();try{const r=await fn(t=>st.textContent=t);await after(r);st.textContent=`Tayyor: ${r.name}, ${r.blob.size<104858?'0,1 MB dan kichik':(r.blob.size/1048576).toFixed(1)+' MB'}`;if(b){S.exp=t0;await saveS();}}catch(e){st.textContent=e.name==='AbortError'?'':'Bo\'lmadi: '+e.message;}finally{draw();info();}}
const dl=r=>{const a=document.createElement('a'),u=URL.createObjectURL(r.blob);a.href=u;a.download=r.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),120000);};
$('#oZip').onclick=()=>run(true,zipB,dl);$('#oKmz').onclick=()=>run(false,kmzB,dl);
try{if(navigator.canShare&&navigator.canShare({files:[new File([new Uint8Array(4)],'a.zip',{type:'application/zip'})]})){$('#oShr').hidden=false;$('#oShr').onclick=()=>run(true,zipB,r=>navigator.share({files:[new File([r.blob],r.name,{type:'application/zip'})],title:r.name}));}}catch(e){}
$('#prj').oninput=e=>{S.prj=e.target.value.trim();saveS();$('#ttl').textContent=S.prj||'Namuna';};
$('#wipe').onclick=async e=>{const b=e.currentTarget,k=+b.dataset.y||0,fr=fresh().length;if(!k){b.dataset.y=1;b.textContent=fr?`${fr} ta nuqta yuklab olinmagan! Baribir o'chirilsinmi?`:'Rostdan hammasi o\'chirilsinmi? Yana bosing';setTimeout(()=>{b.dataset.y='';b.textContent='Hammasini o\'chirish';},6000);return;}
 b.dataset.y='';b.textContent='Hammasini o\'chirish';await tx(['points','photos'],'readwrite',t=>{t.objectStore('points').clear();t.objectStore('photos').clear();});P=[];S.seq=0;S.exp=0;S.prj='';$('#prj').value='';await saveS();draw();list();toast('Yangi ish boshlandi');};

/* ---------- ustunlar ---------- */
const saveF=()=>put('kv',F,'f').catch(e=>toast('Saqlanmadi: '+e.message));
function flds(){const h=$('#flds');h.innerHTML='';F.forEach((f,k)=>{const d=document.createElement('div');d.className='fd';d.innerHTML=`<label for="n${f.id}">Nomi</label><input id="n${f.id}" type="text" maxlength="30"><label for="t${f.id}">Turi</label><select id="t${f.id}"><option value="list">Ro'yxatdan tanlash</option><option value="text">Matn</option><option value="num">Son</option></select><div class="o"><label for="o${f.id}">Variantlar (har biri yangi qatorda)</label><textarea id="o${f.id}" rows="5"></textarea></div><button type="button" class="wide bad">Ustunni o'chirish</button>`;
  const[n,t,o,x]=[d.querySelector('input'),d.querySelector('select'),d.querySelector('textarea'),d.querySelector('button')],od=d.querySelector('.o');n.value=f.n;t.value=f.t;o.value=(f.o||[]).join('\n');od.hidden=f.t!=='list';
  n.onchange=()=>{const v=n.value.trim();if(!v){n.value=f.n;return;}f.n=v;saveF();};t.onchange=()=>{f.t=t.value;if(f.t==='list'&&!f.o)f.o=[];od.hidden=f.t!=='list';saveF();draw();list();};
  o.onchange=()=>{f.o=[...new Set(o.value.split('\n').map(s=>s.trim()).filter(Boolean))];o.value=f.o.join('\n');saveF();draw();list();};
  x.onclick=()=>{const c=P.filter(p=>p.a[f.id]!=null).length;if(!x.dataset.y){x.dataset.y=1;x.textContent=c?`${c} ta nuqtada yozilgan. Rostdan o'chirilsinmi?`:'Yana bosing: o\'chiriladi';return;}F.splice(k,1);saveF();flds();draw();list();};h.append(d);});}
$('#fAdd').onclick=()=>{F.push({id:'u'+uid(),n:'Yangi ustun',t:'text'});saveF();flds();const i=$('#flds .fd:last-child input');i.focus();i.select();};

/* ---------- internetsiz xarita ---------- */
let offR=false;$('#off').onclick=async()=>{const st=$('#offS'),b=$('#off');if(offR){offR=false;return;}if(!('caches' in window))return st.textContent='Bu brauzer xaritani saqlay olmaydi.';
 const bb=map.getBounds(),z0=Math.max(10,Math.floor(map.getZoom())-2),L0=[];const tx0=(l,z)=>Math.floor((l+180)/360*2**z),ty=(a,z)=>{const r=a*Math.PI/180;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*2**z);};let zM=0;
 for(let z=z0;z<=18;z++){const x0=tx0(bb.getWest(),z),x1=tx0(bb.getEast(),z),y0=ty(bb.getNorth(),z),y1=ty(bb.getSouth(),z);if(L0.length+(x1-x0+1)*(y1-y0+1)>1500)break;zM=z;for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)L0.push([z,x,y]);}
 if(zM<16)return st.textContent='Hudud juda katta. Xaritani yaqinlashtirib (bitta qishloq atrofi), qayta bosing.';
 offR=true;b.textContent='To\'xtatish';const c=await caches.open('namuna-xarita');let n=0,er=0,i=0;const w=async()=>{while(offR&&i<L0.length){const[z,x,y]=L0[i++],u=`https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;try{if(!await c.match(u)){const r=await fetch(u);if(r.ok)await c.put(u,r);else er++;}}catch(e){er++;}st.textContent=`Saqlanmoqda: ${++n}/${L0.length}`;}};await Promise.all([w(),w(),w(),w()]);
 st.textContent=er>L0.length/2?'Saqlanmadi. Internetni tekshiring.':offR?`Tayyor: zoom ${zM} gacha saqlandi${er?`, ${er} ta bo'lak olinmadi`:''}. Internetsiz sun'iy yo'ldosh surati ko'rinadi.`:'To\'xtatildi.';offR=false;b.textContent='Ekrandagi hududni saqlash';};

/* ---------- bo'limlar, o'rnatish, ishga tushirish ---------- */
function view(v){$$('main>section').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));$$('#nav button').forEach(b=>{const on=b.dataset.v===v;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});if(v==='map')setTimeout(()=>map.invalidateSize(),0);if(v==='out')info();}
$$('#nav button').forEach(b=>b.onclick=()=>view(b.dataset.v));
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!$('#big').hidden)$('#big').hidden=true;else if(cur)cancel();});
let ip=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ip=e;$('#ins').hidden=false;$('#insT').hidden=true;});$('#ins').onclick=async()=>{if(!ip)return;ip.prompt();await ip.userChoice;ip=null;$('#ins').hidden=true;$('#insT').hidden=false;};
if(matchMedia('(display-mode:standalone)').matches||navigator.standalone)$('#insB').hidden=true;
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(e=>console.warn(e));
(async()=>{try{S={...S,...(await get('kv','s'))};F=(await get('kv','f'))||DEF;P=await all('points');}catch(e){F=DEF;toast('Brauzer xotirasi ochilmadi. Maxfiy (inkognito) oynada bo\'lsangiz, oddiy oynada oching.',9000);}
 setBase(BASE[S.base]?S.base:'esri');if(S.view)map.setView([S.view[0],S.view[1]],S.view[2]);$('#prj').value=S.prj;flds();draw();list();chip();
 try{const g=await navigator.permissions.query({name:'geolocation'});if(g.state==='granted')gpsOn();}catch(e){}
 const d=P.find(p=>p.dr);if(d){open(d);toast('Tugallanmagan nuqta ochildi',3500);}})();
})();
