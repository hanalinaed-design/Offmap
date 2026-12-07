/* Offmap · 골목 — app logic. Data lives in places.js, text in i18n.js, settings in config.js. */
{
const PL=PLACES.map(p=>({id:p.id,c:p.city,cat:p.category,slot:p.bestTime,area:[p.area.ko,p.area.en],name:p.name,loc:p.localName,x:p.map.x,y:p.map.y,seed:p.curatorScore||0,tags:p.tags||[],dur:p.minutes||60,h:p.hours?[p.hours.ko,p.hours.en]:null,p:[p.cost.ko,p.cost.en],ko:[p.ko.about,p.ko.howToGo,p.ko.tip],en:[p.en.about,p.en.howToGo,p.en.tip]}));
const PM=Object.fromEntries(PL.map(p=>[p.id,p]));
const HT=Object.fromEntries(HASHTAGS.map(h=>[h.key,h]));
function htOf(src,p){const out=new Set(Array.isArray(src.hashtags)?src.hashtags.filter(k=>HT[k]):[]);const hay=[p.name,p.loc,p.ko[0],p.ko[2],p.en[0],p.en[2],p.h?p.h.join(' '):''].join(' ').toLowerCase();
for(const h of HASHTAGS){if(h.cats.includes(p.cat)||h.tags.some(x=>p.tags.includes(x))||h.detect.some(w=>hay.includes(w.toLowerCase())))out.add(h.key)}
if(/^free/i.test(p.p[1]))out.add('free');return HASHTAGS.map(h=>h.key).filter(k=>out.has(k))}
PLACES.forEach((src,i)=>{PL[i].ht=htOf(src,PL[i])});
const STOP=new Set(['good','nice','best','great','place','places','spot','spots','where','the','and','for','with','some','хороший','хорошая','хорошее','хорошие','хорошим','место','места','мест','где','куда','какое','какие','с','в','и','на','для','좋은','곳','장소','추천','어디','好','的','地方','推荐','いい','場所','おすすめ','の']);
function qtags(q){const ql=' '+q.toLowerCase()+' ';const toks=ql.split(/[\s,.!?;:'"()«»“”#]+/).filter(Boolean);const out=new Set();
for(const h of HASHTAGS){for(const l of h.label){const w=l.replace('#','').toLowerCase();if(w.length>=2&&ql.includes(w))out.add(h.key)}
for(const w0 of h.search){const w=w0.toLowerCase();if(/^[a-zЀ-ӿ0-9\- ]+$/.test(w)){if(w.includes(' ')){if(ql.includes(w))out.add(h.key)}else if(w.length>=3&&toks.some(tk=>tk.startsWith(w)))out.add(h.key)}else if(w.length>=2&&ql.includes(w))out.add(h.key)}}
return HASHTAGS.map(h=>h.key).filter(k=>out.has(k))}
function searchPlaces(q){const keys=qtags(q);const ql=q.toLowerCase().trim();const words=ql.split(/[\s,.!?;:'"()«»“”#]+/).filter(w=>w.length>=2&&!STOP.has(w));const res=[];
for(const p of PL){let sc=0;for(const k of keys)if(p.ht.includes(k))sc+=10;const hay=[p.name,p.loc,p.area[0],p.area[1],...p.ko,...p.en,...(CITY[p.c]||[])].join(' ').toLowerCase();if(ql.length>=2&&hay.includes(ql))sc+=8;if(!keys.length)for(const w of words)if(hay.includes(w))sc+=2;if(sc>0)res.push([p,sc])}
return {keys,list:res}}
const htl=k=>{const h=HT[k];return h?(h.label[LI]||h.label[0]):'#'+k};
let SR=null;
const TOURZ=TOURS.map(x=>({id:x.id,at:x.start,n:[x.name.ko,x.name.en],note:[x.note.ko,x.note.en],ids:x.stops}));
const SAMPLES=SAMPLE_NOTES.map((s,i)=>({id:'s'+i,pid:s.place,text:{ko:s.ko,en:s.en},ts:Date.UTC(2026,8,10+i*3),sample:true,tags:[]}));

const KEY='golmok.v2';
const DEF={lang:null,onb:false,joined:false,name:'',home:'',points:0,hist:[],unlocked:{},saved:[],helped:[],previews:0,plan:{layout:'cards',unlock:'points'},pass:0,mine:[],city:'seoul',cat:'all',tag:'',sort:'rank'};
let S;
try{S=Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){S=Object.assign({},DEF)}
if(!S.lang){const n=(navigator.language||'en').slice(0,2);S.lang=LANGS.includes(n)?n:'en'}
let LI=LANGS.indexOf(S.lang);
const t=(k,n)=>{const r=T[k];let s=r?(r[LI]||r[0]):k;return n!=null?s.replace('{n}',n):s};
const cn=c=>{const a=CITY[c];return a?(a[LI]||a[0]):String(c||'')};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pick=(o)=>S.lang==='ko'?o[0]:o[1];
const txt=(p)=>S.lang==='ko'?p.ko:p.en;
const hash=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
let DB=null,USER=null,AI=null,UID=null,ME=null,PDB=null,NET='local',VM=S.plan.layout,Q='',AIIDS=null,AIWHY='',OPEN=null,SHEET=null,TR={},ASK={};
const REM={rev:{},help:{},save:{}};let NAMES={};
let gid=0;

function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}pushState()}
let pt,chain=Promise.resolve();
function pushState(){if(!(DB&&UID))return;clearTimeout(pt);pt=setTimeout(()=>{const body={points:S.points,hist:S.hist.slice(0,60),unlocked:S.unlocked,saved:S.saved,helped:S.helped,previews:S.previews,plan:S.plan,pass:S.pass,joined:S.joined,onb:S.onb,name:S.name,home:S.home,lang:S.lang};chain=chain.then(()=>DB.collection('data/users/'+UID).doc('state').set(body)).catch(()=>{})},700)}
function pushDoc(path,body){if(!(DB&&UID))return Promise.resolve(false);chain=chain.then(()=>DB.doc(path).set(body)).then(()=>true).catch(()=>false);return chain}
function toast(m){const e=document.getElementById('toast');e.textContent=m;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),2200)}
function addPts(n,k){S.points+=n;S.hist.unshift({k,n,ts:Date.now()});save()}

function allReviews(){const out=[...SAMPLES];if(PDB&&NET!=='err'){for(const [uid,d] of Object.entries(REM.rev)){for(const r of (Array.isArray(d.items)?d.items:[])){if(r&&typeof r.pid==='string')out.push(Object.assign({},r,{uid,home:d.home}))}}}if(!(DB&&UID)){for(const r of S.mine)out.push(Object.assign({},r,{uid:'me',home:S.home}))}return out}
function helpCount(){const c={};for(const d of Object.values(REM.help))for(const id of (Array.isArray(d.ids)?d.ids:[]))c[id]=(c[id]||0)+1;if(!(DB&&UID))for(const id of S.helped)c[id]=(c[id]||0)+1;return c}
function saveCount(){const c={};for(const d of Object.values(REM.save))for(const id of (Array.isArray(d.pids)?d.pids:[]))c[id]=(c[id]||0)+1;if(!(DB&&UID))for(const id of S.saved)c[id]=(c[id]||0)+1;return c}
function stats(){const R=allReviews(),H=helpCount(),SV=saveCount(),st={};for(const p of PL)st[p.id]={seed:p.seed,saves:SV[p.id]||0,help:0,rc:0,notes:0,last:0};for(const r of R){const s=st[r.pid];if(!s)continue;s.notes++;s.help+=H[r.id]||0;if(r.receipt)s.rc++;s.last=Math.max(s.last,r.ts||0)}for(const s of Object.values(st))s.score=s.seed+s.saves*2+s.help*3+s.rc*2+s.notes;return {st,R,H,SV}}
const isMine=r=>r.uid==='me'||(UID&&r.uid===UID);
function canSee(pid,r){if(r&&isMine(r))return true;if(S.unlocked[pid])return true;if(S.plan.unlock==='pass'&&S.pass>Date.now())return true;if(S.plan.unlock==='delay'&&r&&Date.now()-(r.ts||0)>30*864e5)return true;return false}

/* ---------- drawing ---------- */
const PAL=[['#CFE6DC','#BCD4EE'],['#F6D3D9','#F4E6BE'],['#BCD4EE','#E2D6F1'],['#F4E6BE','#CFE6DC'],['#EBC3CB','#B9D2EC'],['#D7EADF','#F3D9C4']];
function motif(cat,a){
const W='rgba(255,255,255,.9)',G='rgba(255,255,255,.5)';
if(cat==='cafe')return `<rect x="58" y="60" width="40" height="30" rx="7" fill="${W}"/><path d="M98 67a9 9 0 0 1 0 16" fill="none" stroke="${W}" stroke-width="5"/><ellipse cx="78" cy="92" rx="30" ry="5" fill="${G}"/><path d="M70 54c-4-6 4-8 0-14M80 54c-4-6 4-8 0-14M90 54c-4-6 4-8 0-14" fill="none" stroke="${W}" stroke-width="2.5" stroke-linecap="round"/><rect x="58" y="60" width="40" height="7" rx="3" fill="${a}" opacity=".55"/>`;
if(cat==='food')return `<path d="M46 70h68a34 24 0 0 1-68 0z" fill="${W}"/><path d="M46 70h68" stroke="${a}" stroke-width="3" opacity=".6"/><path d="M92 36l26 30M100 34l22 30" stroke="#5a4a3a" stroke-width="3" stroke-linecap="round" opacity=".55"/><circle cx="68" cy="66" r="6" fill="${a}" opacity=".5"/><circle cx="82" cy="64" r="5" fill="#F6D3D9"/>`;
if(cat==='market'){let s='';for(let i=0;i<6;i++)s+=`<path d="M${40+i*14} 50h14v12a7 7 0 0 1-14 0z" fill="${i%2?W:a}" opacity="${i%2?1:.7}"/>`;return `<rect x="44" y="62" width="76" height="30" rx="4" fill="${G}"/>${s}<rect x="40" y="44" width="84" height="7" rx="3" fill="${W}"/><circle cx="62" cy="80" r="6" fill="#F4C26B" opacity=".9"/><circle cx="76" cy="81" r="6" fill="#E8907F" opacity=".9"/><circle cx="90" cy="80" r="6" fill="#9CC48B" opacity=".9"/>`}
if(cat==='shop')return `<rect x="46" y="40" width="68" height="54" rx="6" fill="${W}"/><rect x="46" y="40" width="68" height="12" rx="6" fill="${a}" opacity=".6"/><rect x="54" y="58" width="26" height="22" rx="4" fill="#BCD4EE"/><path d="M54 58l26 22" stroke="${W}" stroke-width="3" opacity=".7"/><rect x="88" y="58" width="18" height="36" rx="3" fill="${G}" stroke="${a}" stroke-opacity=".4"/><circle cx="102" cy="77" r="1.8" fill="${a}"/>`;
if(cat==='nature')return `<path d="M0 92Q40 58 80 80T160 74V120H0z" fill="${G}"/><path d="M0 102Q50 80 100 96T160 92V120H0z" fill="${W}" opacity=".8"/><g fill="${a}" opacity=".65"><circle cx="48" cy="64" r="12"/><circle cx="62" cy="70" r="9"/><circle cx="112" cy="62" r="11"/></g><g stroke="#5a4a3a" stroke-opacity=".5" stroke-width="2.5"><path d="M48 74v14M62 77v10M112 71v14"/></g>`;
if(cat==='culture')return `<path d="M44 52l36-18 36 18z" fill="${W}"/><rect x="48" y="52" width="64" height="6" fill="${G}"/><g fill="${W}"><rect x="52" y="60" width="7" height="28"/><rect x="66" y="60" width="7" height="28"/><rect x="87" y="60" width="7" height="28"/><rect x="101" y="60" width="7" height="28"/></g><rect x="44" y="88" width="72" height="6" rx="2" fill="${W}"/><circle cx="80" cy="45" r="4" fill="${a}" opacity=".6"/>`;
return `<path d="M20 34Q80 58 140 34" fill="none" stroke="${W}" stroke-width="1.5"/><g>${[40,64,88,112].map((x,i)=>`<circle cx="${x}" cy="${44+(i%2?8:4)}" r="7" fill="${i%2?'#F4C26B':'#E8907F'}" opacity=".9"/>`).join('')}</g><path d="M70 62h22l-4 22h-14z" fill="${W}" opacity=".85"/><path d="M73 70h16" stroke="${a}" stroke-width="5" opacity=".5"/><rect x="78" y="84" width="6" height="8" fill="${W}"/><ellipse cx="81" cy="93" rx="12" ry="3" fill="${G}"/>`;
}
function art(p,cls){
const id='g'+(++gid);const n=p.slot==='nite'||(p.cat==='night'&&p.slot!=='morning');
const pal=n?['#2F3E46','#6C7FA3']:PAL[hash(p.id)%PAL.length];const a='#3F7465';
const sky=n?`<circle cx="120" cy="26" r="9" fill="#F4E6BE"/><circle cx="116" cy="23" r="9" fill="${pal[0]}"/>${[[30,18],[52,30],[88,14],[140,40]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.3" fill="#fff"/>`).join('')}`:`<circle cx="122" cy="28" r="13" fill="#fff" opacity=".75"/>`;
return `<svg class="${cls||'art'}" viewBox="0 0 160 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal[0]}"/><stop offset="1" stop-color="${pal[1]}"/></linearGradient></defs><rect width="160" height="120" fill="url(#${id})"/>${sky}<ellipse cx="80" cy="112" rx="90" ry="20" fill="#fff" opacity=".28"/><ellipse cx="80" cy="96" rx="44" ry="6" fill="#000" opacity=".06"/>${motif(p.cat,a)}<rect x="6" y="6" width="148" height="108" rx="14" fill="none" stroke="#fff" stroke-opacity=".5"/></svg>`;
}
function skyline(c){let s=hash(c)||1;const r=()=>(s=s*16807%2147483647)/2147483647;let b='',f='';for(let i=0;i<14;i++){const w=18+r()*22,x=i*30+r()*8-8,h=40+r()*70;b+=`<rect x="${x}" y="${160-h-20}" width="${w}" height="${h+20}" rx="6" fill="#fff" opacity=".38"/>`}for(let i=0;i<10;i++){const w=22+r()*26,x=i*42+r()*10,h=26+r()*54;f+=`<rect x="${x}" y="${160-h}" width="${w}" height="${h}" rx="8" fill="#fff" opacity=".72"/><rect x="${x+6}" y="${160-h+10}" width="${w-12}" height="3" rx="1.5" fill="#3F7465" opacity=".25"/>`}
return `<svg viewBox="0 0 400 160" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="hz" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--b1)"/><stop offset="1" style="stop-color:var(--b3)"/></linearGradient></defs><rect width="400" height="160" fill="url(#hz)"/><circle cx="310" cy="54" r="26" fill="#fff" opacity=".7"/>${b}${f}<path d="M0 150Q100 136 200 148T400 142V160H0z" fill="var(--b2)" opacity=".9"/></svg>`;
}
const ICON={explore:'<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm3.5 5.5-2 5-5 2 2-5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',course:'<path d="M6 4v16M6 6h10l-2 3 2 3H6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>',write:'<path d="M5 19h4L19 9l-4-4L5 15zM13 7l4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',me:'<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="currentColor"/>',heartO:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="none" stroke="currentColor" stroke-width="1.8"/>',x:'<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" fill="currentColor"/>'};
const ic=(k,s=20)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const BR=()=>S.lang==='ko'?`<span>골목</span><span class="bsub">off map</span>`:`<span>Offmap</span>`;
const GLOGO='';
const LOGO=`<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><rect width="34" height="34" rx="11" fill="var(--acc)"/><rect x="7" y="7" width="15" height="15" rx="3" fill="none" stroke="var(--on)" stroke-width="2" stroke-dasharray="3 3" opacity=".7"/><path d="M24 27s-5-4.6-5-8.4a5 5 0 0 1 10 0c0 3.8-5 8.4-5 8.4z" fill="var(--on)"/><circle cx="24" cy="18.6" r="1.9" fill="var(--acc)"/></svg>`;

/* ---------- shell ---------- */
const VIEWS=['explore','course','write','me'];
const view=()=>{const h=location.hash.slice(1);return VIEWS.includes(h)?h:'explore'};
function shell(){
const v=view();const nav=VIEWS.map(k=>`<button class="tab${v===k?' on':''}" data-a="go" data-v="${k}">${ic(k)}<span>${t(k)}</span></button>`).join('');
const pts=`<button class="pill" data-a="go" data-v="me" aria-label="${t('bal')}"><b>${S.joined?S.points:0}P</b></button>`;
document.getElementById('tabs').innerHTML=nav;
document.getElementById('top').innerHTML=`<a class="logo" href="#explore">${LOGO}${BR()}</a><span class="sp"></span>${pts}<button class="pill" data-a="langs">${S.lang.toUpperCase()}</button>`;
document.getElementById('side').innerHTML=`<a class="logo" href="#explore">${LOGO}${BR()}</a>${nav}<div class="foot">${pts}<div class="row">${LANGS.map(l=>`<button class="chip${l===S.lang?' on':''}" data-a="lang" data-v="${l}" style="min-height:36px;padding:0 11px">${l.toUpperCase()}</button>`).join('')}</div><span class="small mut">${DB&&UID?t('sync_on'):t('sync_off')}</span></div>`;
document.documentElement.lang=S.lang;document.title=S.lang==='ko'?'골목 · off map':'Offmap';
}
function render(){shell();const v=view();const m=document.getElementById('main');m.innerHTML=v==='explore'?vExplore():v==='course'?vCourse():v==='write'?vWrite():vMe();if(v==='explore'&&VM==='map')drawMap();if(v==='course'&&CV==='map'){const cm=document.getElementById('cmap');if(cm)pinMap(cm,CCITY,CSTOPS,true)}if(SHEET)renderSheet(true);onb();names()}

/* ---------- explore ---------- */
function filtered(st){let L;SR=null;if(Q){SR=searchPlaces(Q);const sc=Object.fromEntries(SR.list.map(([p,v])=>[p.id,v]));L=SR.list.map(x=>x[0]);if(S.cat!=='all')L=L.filter(p=>p.cat===S.cat);if(S.tag)L=L.filter(p=>p.ht.includes(S.tag));L.sort((a,b)=>sc[b.id]-sc[a.id]||st[b.id].score-st[a.id].score);return L}
L=PL.filter(p=>p.c===S.city);if(S.cat!=='all')L=L.filter(p=>p.cat===S.cat);if(S.tag)L=L.filter(p=>p.ht.includes(S.tag));if(AIIDS)L=AIIDS.map(id=>PM[id]).filter(Boolean);else L.sort((a,b)=>S.sort==='new'?(st[b.id].last-st[a.id].last)||(st[b.id].score-st[a.id].score):st[b.id].score-st[a.id].score);return L}
function htRow(p){const pri=SR?SR.keys:[];const ks=[...p.ht.filter(k=>pri.includes(k)),...p.ht.filter(k=>!pri.includes(k))].slice(0,4);return `<div class="row" style="gap:6px">${ks.map(k=>`<span class="tg${pri.includes(k)||S.tag===k?' a':''}">${esc(htl(k))}</span>`).join('')}</div>`}
function card(p,st){const s=st[p.id];const sv=S.saved.includes(p.id);return `<button class="card glass" data-a="open" data-v="${p.id}">${art(p)}<div class="b"><div class="meta">${Q?`<span><b>${esc(cn(p.c))}</b></span>`:''}<span>${esc(pick(p.area))}</span><span>${t(p.cat)}</span><span>${t(p.slot)}</span></div><h3>${esc(p.name)}</h3><div class="one">${esc(txt(p)[0])}</div>${htRow(p)}<div class="meta"><span>${t('score')} ${s.score}</span><span>${t('saved_by',s.saves)}</span>${sv?`<span style="color:var(--acc)">${ic('heart',14)} ${t('saved')}</span>`:''}</div></div></button>`}
function adCard(i){const a=ADS[i%ADS.length];return `<div class="ad glass"><span class="lab">${t('ad')}</span><b style="font-size:17px">${t(a.k)}</b><span class="mut small">${a.p} · ${t('sample_ad')}</span></div>`}
function vExplore(){const {st}=stats();const L=filtered(st);const cities=Object.keys(CITY);
let body='';
if(!L.length)body=`<div class="glass empty"><p>${t('nores')}</p><button class="btn gh" data-a="clear">${t('clear')}</button></div>`;
else if(VM==='map')body=`<div class="mapwrap"><div class="glass fig" id="fig"><svg id="map"></svg></div><div class="glass">${L.map((p,i)=>row(p,i+1,st)).join('')}</div></div>`;
else if(VM==='list')body=`<div class="glass">${L.map((p,i)=>row(p,i+1,st)).join('')}</div>`;
else{const parts=[];L.forEach((p,i)=>{parts.push(card(p,st));if(S.plan.layout!=='map'&&i===4)parts.push(adCard(hash(S.city)))});body=`<div class="grid">${parts.join('')}</div>`}
return `${Q?'':`<section class="hero glass"><div class="txt"><h1>${esc(cn(S.city))}</h1><p class="mut">${t('places_n',PL.filter(p=>p.c===S.city).length)} · ${t('hero_sub')}</p><p style="margin-top:10px;font-weight:600;color:var(--acc)">${t('tag')}</p></div>${skyline(S.city)}</section>`}
<div class="scrollx">${cities.map(c=>`<button class="chip${c===S.city?' on':''}" data-a="city" data-v="${c}">${esc(cn(c))}</button>`).join('')}</div>
<form class="search" id="sf"><input id="q" type="search" value="${esc(Q)}" placeholder="${t('search')}" aria-label="${t('search')}"><button type="button" class="btn ai" data-a="aisearch">${ic('spark',16)}${t('askai')}</button></form>
${SR?`<div class="glass" style="padding:14px 16px;margin-bottom:12px;display:grid;gap:8px"><b>${esc(t('res').replace('{q}',Q))} · ${L.length}</b>${SR.keys.length?`<div class="row"><span class="small mut">${t('matched')}:</span>${SR.keys.map(k=>`<button class="chip sm on" style="cursor:pointer" data-a="tag" data-v="${k}">${esc(htl(k))}</button>`).join('')}</div>`:''}<div><button class="btn gh" data-a="clear">${t('clear')}</button></div></div>`:''}
${AIIDS?`<div class="glass" style="padding:14px 16px;margin-bottom:12px;display:grid;gap:8px"><b>${t('ai_found')}</b><span>${esc(AIWHY)}</span><div><button class="btn gh" data-a="clear">${t('clear')}</button></div></div>`:''}
<div class="scrollx">${['all',...CATS].map(c=>`<button class="chip${S.cat===c?' on':''}" data-a="cat" data-v="${c}">${t(c)}</button>`).join('')}</div>
<div class="scrollx">${htChips()}</div>
<div class="bar"><span class="small mut">${Q?esc(t('allc')):''}</span>
<div class="row"><div class="seg">${['cards','map','list'].map(k=>`<button class="${VM===k?'on':''}" data-a="vm" data-v="${k}">${t(k)}</button>`).join('')}</div><div class="seg">${[['rank','ranked'],['new','newest']].map(([k,l])=>`<button class="${S.sort===k?'on':''}" data-a="sort" data-v="${k}">${t(l)}</button>`).join('')}</div></div></div>
${body}<p class="note">${t('fine')}</p>`}
function htChips(){const base=Q&&SR?SR.list.map(x=>x[0]):PL.filter(p=>p.c===S.city);const c={};for(const p of base)for(const k of p.ht)c[k]=(c[k]||0)+1;const ks=Object.keys(c).sort((a,b)=>c[b]-c[a]);if(S.tag&&!ks.includes(S.tag))ks.unshift(S.tag);return ks.map(k=>`<button class="chip${S.tag===k?' on':''}" data-a="tag" data-v="${k}">${esc(htl(k))}<span class="small" style="opacity:.7">${c[k]||0}</span></button>`).join('')}
function row(p,i,st){return `<button class="lrow" data-a="open" data-v="${p.id}"><span class="num">${i}</span><span><b>${esc(p.name)}</b><br><span class="small mut">${Q?esc(cn(p.c))+' · ':''}${esc(pick(p.area))} · ${t(p.cat)} · ${t(p.slot)}</span></span><span class="small mut" style="white-space:nowrap">${t('score')} ${st[p.id].score}</span></button>`}
const ROS={};
function drawMap(){const s=document.getElementById('map');if(!s)return;const {st}=stats();let L=filtered(st);let c=S.city;if(Q&&L.length){c=L[0].c;L=L.filter(p=>p.c===c)}pinMap(s,c,L,false)}
function pinMap(s,city,L,route){const R=L.length>14?11:15,FS=L.length>14?11:13;const fit=(vs)=>{if(!vs.length)return [0,100];let lo=Math.min(...vs)-6,hi=Math.max(...vs)+6;if(hi-lo<24){const c=(lo+hi)/2;lo=c-12;hi=c+12}return [lo,hi]};const bx=fit(L.map(p=>p.x)),by=fit(L.map(p=>p.y));
const draw=()=>{const W=s.clientWidth,H=s.clientHeight;if(!W)return;const m=36,nx=v=>(v-bx[0])/(bx[1]-bx[0]),ny=v=>(v-by[0])/(by[1]-by[0]),X=v=>m+nx(v)*(W-2*m),Y=v=>m+ny(v)*(H-2*m),RX=v=>nx(v)*W,RY=v=>ny(v)*H;const rv=RIVER[city]||[];let d='';rv.forEach((pt,i)=>{const x=RX(pt[0]),y=RY(pt[1]);if(!i)d+=`M${x} ${y}`;else{const pp=rv[i-1];const px=RX(pp[0]),py=RY(pp[1]);d+=` Q${px} ${py} ${(px+x)/2} ${(py+y)/2}`}});if(rv.length){const l=rv[rv.length-1];d+=` T${RX(l[0])} ${RY(l[1])}`}
let g='';for(let i=1;i<6;i++)g+=`<path d="M${W*i/6} 0V${H}M0 ${H*i/6}H${W}" stroke="var(--ln)" stroke-width="1"/>`;
const line=route&&L.length>1?`<path d="${L.map((p,i)=>(i?'L':'M')+X(p.x)+' '+Y(p.y)).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" stroke-linejoin="round"/>`:'';
const pins=L.map((p,i)=>`<g data-a="open" data-v="${p.id}" style="cursor:pointer"><circle cx="${X(p.x)}" cy="${Y(p.y)+3}" r="${R}" fill="#000" opacity=".1"/><circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${R}" fill="var(--acc)" stroke="#fff" stroke-width="2.5"/><text x="${X(p.x)}" y="${Y(p.y)+FS/3}" text-anchor="middle" font-size="${FS}" font-weight="700" fill="var(--on)" style="stroke:none">${i+1}</text></g>`).join('');
s.innerHTML=`${g}<path d="${d}" fill="none" stroke="var(--b2)" stroke-width="${W<520?14:22}" stroke-linecap="round" opacity=".95"/>${line}<text x="${W-24}" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="var(--mut)">N</text><path d="M${W-24} 36v14" stroke="var(--mut)" stroke-width="2"/>${pins}<text x="16" y="${H-14}" font-size="13" fill="var(--mut)">${esc(cn(city))} · schematic</text>`};
if(ROS[s.id])ROS[s.id].disconnect();ROS[s.id]=new ResizeObserver(draw);ROS[s.id].observe(s);draw()}

/* ---------- detail sheet ---------- */
function openSheet(kind,v){SHEET={kind,v};renderSheet();document.getElementById('sheet').classList.add('on');document.getElementById('scrim').classList.add('on')}
function closeSheet(){SHEET=null;document.getElementById('sheet').classList.remove('on');document.getElementById('scrim').classList.remove('on')}
function renderSheet(keep){const el=document.getElementById('sheet');const top=el.scrollTop;el.innerHTML=SHEET.kind==='place'?sPlace(SHEET.v):SHEET.kind==='buy'?sBuy():SHEET.kind==='report'?sReport(SHEET.v):sLang();if(keep)el.scrollTop=top}
function sPlace(id){const p=PM[id];if(!p)return '';const {st,R,H}=stats();const s=st[id];const c=txt(p);const tr=TR['p:'+id+':'+S.lang];const show=tr||c;const sv=S.saved.includes(id);
const notes=R.filter(r=>r.pid===id).sort((a,b)=>(b.ts||0)-(a.ts||0));const vis=notes.filter(r=>canSee(id,r)),hid=notes.length-vis.length;
const q=encodeURIComponent(p.loc+' '+cn(p.c));const needTr=!['ko','en'].includes(S.lang);
const hrs=p.h?pick(p.h):'';
const lock=hid?`<div class="lock"><b>${t('locked',hid)}</b>${S.plan.unlock==='delay'?`<span class="small mut">${t('delay_note')}</span>`:''}${!S.joined?(S.previews<3?`<button class="btn" data-a="preview" data-v="${id}">${t('preview',3-S.previews)}</button>`:'')+`<button class="btn gh" data-a="join">${t('join')}</button>`:S.plan.unlock==='pass'?`<button class="btn" data-a="pass">${t('pass_buy')}</button>`:`<button class="btn" data-a="unlock" data-v="${id}">${t('unlock')}</button>`}<span class="small mut">${t('bal')}: ${S.joined?S.points:0}P</span></div>`:'';
const list=vis.map(r=>rv(r,H)).join('')||(!hid?`<p class="mut">${t('no_notes')}</p>`:'');
return `<div class="shart">${art(p,'')}<button class="x" data-a="close" aria-label="${t('close')}">${ic('x')}</button></div><div class="sh">
<div style="display:grid;gap:6px"><div class="meta"><span>${esc(cn(p.c))} · ${esc(pick(p.area))}</span><span>${t(p.cat)}</span></div><h2>${esc(p.name)}</h2><span class="mut">${esc(p.loc)}</span><div class="row">${p.ht.map(k=>`<button class="chip sm" style="cursor:pointer" data-a="ht" data-v="${k}" data-c="${p.c}">${esc(htl(k))}</button>`).join('')}</div>${TOURZ.filter(x=>x.ids.includes(id)).map(x=>`<button class="chip" data-a="tour" data-v="${x.id}" style="justify-self:start">${ic('course',16)}${esc(pick(x.n))}</button>`).join('')}</div>
<div class="row"><button class="btn${sv?'':' gh'}" data-a="save" data-v="${id}">${ic(sv?'heart':'heartO',18)}${sv?t('saved'):t('save')}</button><a class="btn gh" href="https://map.naver.com/p/search/${q}" target="_blank" rel="noopener">${t('naver')}</a><a class="btn gh" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">${t('google')}</a>${needTr?`<button class="btn gh ai" data-a="trp" data-v="${id}">${tr?t('original'):t('translate')}</button>`:''}</div>
<div class="qa"><div class="q w"><b>${t('what')}</b>${esc(show[0])}</div><div class="q"><b>${t('how')}</b>${esc(show[1])}</div><div class="q"><b>${t('when')}</b>${t('best')}: ${t(p.slot)}${hrs?`<br>${esc(hrs)}`:''}</div><div class="q"><b>${t('cost')}</b>${esc(pick(p.p))}<br>~${p.dur} ${t('min')}</div><div class="q w"><b>${t('tip')}</b>${esc(show[2])}</div></div>
<div class="box"><h3>${t('reviews')}</h3>${list}${lock}</div>
<div class="box ai" style="flex-direction:column"><h3>${t('ask_t')}</h3><form id="askf" data-v="${id}" class="row" style="flex-wrap:nowrap"><input class="in" id="askq" placeholder="${t('ask_ph')}" aria-label="${t('ask_t')}"><button class="btn">${t('send')}</button></form><div class="ans" id="ans">${esc(ASK[id]||'')}</div><span class="small mut">${t('ai_note')}</span></div>
<div class="box"><h3>${t('why')}</h3><div class="rk"><span>${t('seed')}</span><span>${s.seed}</span><span>${t('saves_l')} ${s.saves} ×2</span><span>${s.saves*2}</span><span>${t('helpful')} ${s.help} ×3</span><span>${s.help*3}</span><span>${t('receipts')} ${s.rc} ×2</span><span>${s.rc*2}</span><span>${t('notes')}</span><span>${s.notes}</span><span class="tot">${t('score')}</span><span class="tot">${s.score}</span></div><span class="small mut">${t('why_note')}</span></div>
<button class="btn gh" data-a="report" data-v="${id}">${t('report')}</button></div>`}
function rv(r,H){const who=r.sample?t('team'):isMine(r)?(S.name||ME&&ME.name||t('traveler')):(NAMES[r.uid]||t('traveler'));const p=PM[r.pid];const loc=!r.sample&&r.home&&p&&r.home===p.c;const body=r.sample?(S.lang==='ko'?r.text.ko:r.text.en):String(r.text||'');const tk='r:'+r.id+':'+S.lang;const trs=TR[tk];const lang=r.sample?(S.lang==='ko'?'ko':'en'):r.lang;const hc=H[r.id]||0;const hp=S.helped.includes(r.id);
return `<div class="rv"><div class="who">${esc(who)}${r.sample?`<span class="tg">${t('sample')}</span>`:''}${loc?`<span class="tg a">${t('local')}</span>`:''}${r.receipt?`<span class="tg a">${t('receipt')}</span>`:''}<span class="small mut" style="font-weight:400">${new Date(r.ts||0).toLocaleDateString(S.lang)}</span></div><div>${esc(trs||body)}</div>${(Array.isArray(r.tags)?r.tags:[]).length?`<div class="row">${r.tags.filter(x=>TAGS.includes(x)).map(g=>`<span class="tg">${t(g)}</span>`).join('')}</div>`:''}<div class="row">${!r.sample&&!isMine(r)?`<button class="chip${hp?' on':''}" data-a="help" data-v="${esc(r.id)}">${t('helpful_b',hc)}</button>`:`<span class="small mut">${t('helpful_b',hc)}</span>`}${lang&&lang!==S.lang?`<button class="chip ai" data-a="trr" data-v="${esc(r.id)}">${trs?t('original'):t('translate')}</button>`:''}</div></div>`}
function sReport(id){return `<div class="sh" style="padding-top:20px"><div class="row" style="justify-content:space-between"><h2>${t('r_t')}</h2><button class="x" style="position:static" data-a="close" aria-label="${t('close')}">${ic('x')}</button></div><b>${esc(PM[id].name)}</b>${['r_photo','r_menu','r_closed','r_hours'].map(k=>`<button class="btn gh" data-a="rep" data-v="${k}" style="justify-content:flex-start">${t(k)}</button>`).join('')}</div>`}
function sBuy(){return `<div class="sh" style="padding-top:20px"><div class="row" style="justify-content:space-between"><h2>${t('buy')}</h2><button class="x" style="position:static" data-a="close" aria-label="${t('close')}">${ic('x')}</button></div><div class="pk">${[[30,'₩3,000'],[100,'₩9,900']].map(([n,p])=>`<button data-a="pay" data-v="${n}"><b>${n}P</b><span>${p}</span></button>`).join('')}</div><p class="small mut">${t('test')}</p></div>`}
function sLang(){return `<div class="sh" style="padding-top:20px"><div class="row" style="justify-content:space-between"><h2>${t('lang')}</h2><button class="x" style="position:static" data-a="close" aria-label="${t('close')}">${ic('x')}</button></div>${LANGS.map(l=>`<button class="btn${l===S.lang?'':' gh'}" data-a="lang" data-v="${l}" style="justify-content:flex-start">${LNAME[l]}</button>`).join('')}</div>`}

/* ---------- write ---------- */
let WC=null,WP=null;
function vWrite(){const c=WC||S.city;const L=PL.filter(p=>p.c===c);const wp=WP||(L[0]&&L[0].id);return `<div class="two"><form class="glass pan" id="wf"><h2>${t('w_t')}</h2><span class="mut">${t('w_sub')}</span>
<label class="f">${t('city')}<select id="wc">${Object.keys(CITY).map(k=>`<option value="${k}"${k===c?' selected':''}>${esc(cn(k))}</option>`).join('')}</select></label>
<label class="f">${t('place')}<select id="wp">${L.map(p=>`<option value="${p.id}"${p.id===wp?' selected':''}>${esc(p.name)} · ${esc(pick(p.area))}</option>`).join('')}<option value="new"${wp==='new'?' selected':''}>${t('newp')}</option></select></label>
<div id="wnew" class="${wp==='new'?'':'hide'}" style="display:grid;gap:12px"><label class="f">${t('pname')}<input class="in" id="wn" maxlength="80"></label><label class="f">${t('parea')}<input class="in" id="wa" maxlength="60"></label></div>
<label class="f">${t('note')}<textarea id="wt" maxlength="800" placeholder="${t('note_ph')}"></textarea></label>
<div class="f" style="display:grid;gap:6px;font-weight:600;font-size:14px">${t('vt')}<div class="row">${TAGS.map(g=>`<label class="chip"><input type="checkbox" name="wtag" value="${g}" style="accent-color:var(--acc)">${t(g)}</label>`).join('')}</div></div>
<label class="f">${t('rc')}<input class="in" type="file" id="wr" accept="image/*"><span class="small mut" style="font-weight:400">${t('rc_h')}</span></label>
<button class="btn">${t('post')}</button></form>
<div class="glass pan"><h2>${t('notes')}</h2>${myNotes().slice(0,6).map(r=>`<div class="rv"><b>${esc(r.pid.startsWith('new:')?r.newName:(PM[r.pid]||{}).name)}</b><span>${esc(r.text)}</span><span class="small mut">${new Date(r.ts).toLocaleDateString(S.lang)}${r.receipt?' · '+t('receipt'):''}</span></div>`).join('')||`<p class="mut">${t('no_notes')}</p>`}</div></div>`}
function myNotes(){if(DB&&UID){const d=REM.rev[UID];return (d&&Array.isArray(d.items)?d.items:[]).slice().reverse()}return S.mine.slice().reverse()}
async function submitWrite(){const pid=document.getElementById('wp').value;const text=document.getElementById('wt').value.trim();if(text.length<20){toast(t('need'));return}
const tags=[...document.querySelectorAll('input[name=wtag]:checked')].map(i=>i.value);const rc=document.getElementById('wr').files.length>0;
const r={id:(UID||'me').slice(0,12)+'-'+Date.now().toString(36),pid,text,tags,receipt:rc,ts:Date.now(),lang:S.lang};
if(pid==='new'){const n=document.getElementById('wn').value.trim();if(!n){toast(t('pname'));return}r.pid='new:'+(WC||S.city);r.newName=n;r.newArea=document.getElementById('wa').value.trim()}
if(!S.joined)joinNow();
if(DB&&UID){const cur=REM.rev[UID];const items=(cur&&Array.isArray(cur.items)?cur.items:[]).concat([r]).slice(-200);REM.rev[UID]={home:S.home,items};pushDoc('reviews/'+UID,{home:S.home,items})}else S.mine.push(r);
addPts(2,'h_note');if(rc)addPts(1,'h_rc');toast(t('posted',rc?3:2));WP=null;render()}

/* ---------- course ---------- */
let CC=null,AIC={},CV='sched',CSTOPS=[],CCITY='',CSRC='saved';
function vCourse(){const saved=S.saved.map(id=>PM[id]).filter(Boolean);const cities=[...new Set(saved.map(p=>p.c))];const tour=TOURZ.find(x=>x.id===CSRC);
const src=`<b class="small">${t('tours')}</b><div class="scrollx"><button class="chip${!tour?' on':''}" data-a="csrc" data-v="saved">${t('mysaves')} · ${saved.length}</button>${TOURZ.map(x=>`<button class="chip${tour&&tour.id===x.id?' on':''}" data-a="csrc" data-v="${x.id}">${esc(pick(x.n))}</button>`).join('')}</div>`;
let c,stops,ai=null,head;
if(tour){c='seoul';let [h,m]=tour.at.split(':').map(Number),at=h*60+m;stops=tour.ids.map(id=>PM[id]).filter(Boolean).map(p=>{const tm=String(Math.floor(at/60)%24).padStart(2,'0')+':'+String(at%60).padStart(2,'0');at+=p.dur+15;return {p,tm}});head=`<span class="small mut">${t('tour_l')} · ${esc(pick(tour.note))}</span>`}
else{if(!saved.length)return `<div class="two"><div class="glass pan"><h2>${t('c_t')}</h2>${src}<p>${t('c_empty')}</p><div><a class="btn" href="#explore">${t('explore')}</a></div></div>${ads()}</div>`;
c=cities.includes(CC)?CC:cities[0];const L=saved.filter(p=>p.c===c);ai=AIC[c+':'+S.lang];
if(ai)stops=ai.stops.map(s=>({p:PM[s.id],tm:s.time,note:s.note})).filter(s=>s.p&&s.p.c===c);
else{L.sort((a,b)=>SLOTS.indexOf(a.slot)-SLOTS.indexOf(b.slot)||a.x-b.x);let mins=0;stops=L.map(p=>{let [h,m]=SLOT_T[p.slot].split(':').map(Number);let at=h*60+m;if(at<mins)at=mins;mins=at+p.dur+30;return {p,tm:String(Math.floor(at/60)%24).padStart(2,'0')+':'+String(at%60).padStart(2,'0')}})}
head=`<div class="scrollx">${cities.map(k=>`<button class="chip${k===c?' on':''}" data-a="cc" data-v="${k}">${esc(cn(k))}</button>`).join('')}</div>`}
CSTOPS=stops.map(x=>x.p);CCITY=c;
const route=stops.length>1?`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(stops[0].p.loc+' '+cn(c))}&destination=${encodeURIComponent(stops[stops.length-1].p.loc+' '+cn(c))}${stops.length>2?'&waypoints='+encodeURIComponent(stops.slice(1,-1).map(s=>s.p.loc+' '+cn(c)).join('|')):''}`:'';
const allSaved=tour&&tour.ids.every(id=>S.saved.includes(id));
return `<div class="two"><div class="glass pan"><div class="row" style="justify-content:space-between"><h2>${tour?esc(pick(tour.n)):t('c_t')}</h2><span class="mut">${stops.length} ${t('stops')}</span></div>
${src}${head}
<div class="seg" style="justify-self:start">${[['sched','sched'],['map','map']].map(([k,l])=>`<button class="${CV===k?'on':''}" data-a="cv" data-v="${k}">${t(l)}</button>`).join('')}</div>
<span class="small mut">${CV==='map'?t('order'):ai?esc(ai.summary||t('ai_found')):tour?'':t('c_auto')}</span>
${CV==='map'?'<div class="fig" style="border-radius:20px;background:var(--gl);border:1px solid var(--ln);min-height:360px"><svg id="cmap"></svg></div>':''}
<div class="tl">${stops.map((s,i)=>`<div class="st"><span class="tm">${CV==='map'?`<span class="num" style="vertical-align:middle;margin-right:6px">${i+1}</span>`:''}${esc(s.tm)}</span><div style="display:grid;gap:4px"><button data-a="open" data-v="${s.p.id}" style="all:unset;cursor:pointer"><h3>${esc(s.p.name)}</h3></button><span class="small mut">${esc(pick(s.p.area))} · ${t(s.p.cat)} · ~${s.p.dur} ${t('min')}</span>${s.note?`<span>${esc(s.note)}</span>`:''}</div></div>`).join('')}</div>
<div class="row">${route?`<a class="btn" href="${route}" target="_blank" rel="noopener">${t('c_route')}</a>`:''}${tour?`<button class="btn gh" data-a="saveall" data-v="${tour.id}"${allSaved?' disabled':''}>${ic(allSaved?'heart':'heartO',16)}${allSaved?t('saved'):t('saveall')}</button>`:`<button class="btn gh ai" data-a="aicourse" data-v="${c}">${ic('spark',16)}${t('c_ai')}</button>${ai?`<button class="btn gh" data-a="aiclear" data-v="${c}">${t('clear')}</button>`:''}`}</div></div>${ads()}</div>`}
function ads(){return `<div class="glass pan"><span class="small mut">${t('ad')}</span>${ADS.map(a=>`<div class="rv"><b>${t(a.k)}</b><span class="small mut">${a.p} · ${t('sample_ad')}</span></div>`).join('')}</div>`}

/* ---------- me ---------- */
function vMe(){const mine=myNotes();const rcN=mine.filter(r=>r.receipt).length;const nm=S.name||(ME&&ME.name)||t('traveler');
const B=[['b_first',mine.length>=1],['b_guide',mine.length>=5],['b_rc',rcN>=3],['b_cur',S.saved.length>=10]];
const sug=mine.filter(r=>String(r.pid).startsWith('new:'));
return `<div class="two"><div style="display:grid;gap:16px;align-content:start">
<div class="glass pan"><div class="row" style="flex-wrap:nowrap"><span class="avatar">${esc(nm.slice(0,1).toUpperCase())}</span><div><h2>${esc(nm)}</h2><span class="small mut">${!S.joined?t('guest_m'):DB&&UID?t('sync_on'):t('sync_off')}</span></div></div>${!S.joined?`<button class="btn" data-a="join">${t('join')}</button>`:''}${Backend.configured?(UID?`<button class="btn gh" data-a="signout">${t('signout')}</button>`:`<button class="btn" data-a="signin">${GLOGO}${t('google_in')}</button>`):''}
<label class="f">${t('home')}<select id="home"><option value="">${t('none')}</option>${Object.keys(CITY).map(k=>`<option value="${k}"${S.home===k?' selected':''}>${esc(cn(k))}</option>`).join('')}</select><span class="small mut" style="font-weight:400">${t('home_h')}</span></label></div>
<div class="glass pan"><span class="mut">${t('bal')}</span><span class="big">${S.joined?S.points:0}P</span>${S.plan.unlock==='pass'&&S.pass>Date.now()?`<span class="tg a">${t('pass_on')}</span>`:''}<div class="row"><button class="btn" data-a="buy">${t('buy')}</button><a class="btn gh" href="#write">${t('write')} +2P</a></div>
<h3>${t('hist')}</h3><div class="hist">${S.hist.slice(0,12).map(h=>`<span>${t(h.k)} <span class="small mut">${new Date(h.ts).toLocaleDateString(S.lang)}</span></span><span>${h.n>0?'+':''}${h.n}P</span>`).join('')}</div></div></div>
<div style="display:grid;gap:16px;align-content:start"><div class="glass pan"><h2>${t('badges')}</h2><div class="bdg">${B.map(([k,on])=>`<div class="bd${on?'':' off'}">${ic('spark',22)}${t(k)}</div>`).join('')}</div></div>
${sug.length?`<div class="glass pan"><h2>${t('sugg')}</h2>${sug.map(r=>`<div class="rv"><b>${esc(r.newName)}</b><span class="small mut">${esc(cn(r.pid.slice(4))||'')} ${esc(r.newArea||'')} · ${t('pend')}</span></div>`).join('')}</div>`:''}
<div class="glass pan"><h2>${t('set')}</h2><b class="small">${t('lang')}</b><div class="row">${LANGS.map(l=>`<button class="chip${l===S.lang?' on':''}" data-a="lang" data-v="${l}">${LNAME[l]}</button>`).join('')}</div>
<b class="small">${t('lay')}</b><div class="seg">${[['cards','A'],['map','B'],['list','C']].map(([k,l])=>`<button class="${S.plan.layout===k?'on':''}" data-a="plan" data-v="layout:${k}">${l} · ${t(k)}</button>`).join('')}</div>
<b class="small">${t('um')}</b><div class="seg" style="flex-wrap:wrap">${[['points','um_p'],['pass','um_s'],['delay','um_d']].map(([k,l])=>`<button class="${S.plan.unlock===k?'on':''}" data-a="plan" data-v="unlock:${k}">${t(l)}</button>`).join('')}</div>
<div><button class="btn gh" data-a="reset">${t('reset')}</button></div></div></div></div>`}

/* ---------- onboarding ---------- */
function onb(){const o=document.getElementById('onb');if(S.onb){o.innerHTML='';return}const nm=ME&&ME.name;
o.innerHTML=`<div class="onb"><div class="glass"><a class="logo">${LOGO}${BR()}</a><div class="row">${LANGS.map(l=>`<button class="chip${l===S.lang?' on':''}" data-a="lang" data-v="${l}">${LNAME[l]}</button>`).join('')}</div><h1>${t('tag')}</h1><p class="mut" style="margin:-6px 0 0;font-size:17px">${t('o_t')}</p><ul>${['o_1','o_2','o_3'].map(k=>`<li><span style="color:var(--acc)">${ic('spark',22)}</span><span>${t(k)}</span></li>`).join('')}</ul>${nm?'':`<label class="f">${t('nick')}<input class="in" id="nick" maxlength="24" value="${esc(S.name)}"></label>`}<div class="row">${Backend.configured&&!UID?`<button class="btn" data-a="signin">${GLOGO}${t('google_in')}</button>`:''}<button class="btn${Backend.configured&&!UID?' gh':''}" data-a="start">${nm?t('as',esc(nm))+' · 10P':t('start')}</button><button class="btn gh" data-a="guest">${t('guest')}</button></div></div></div>`}
function joinNow(){if(S.joined)return;S.joined=true;S.onb=true;addPts(10,'h_join')}

/* ---------- AI ---------- */
async function askJSON(prompt){if(AI.json){return await AI.json(prompt,{modelTier:'quick'})}const r=await AI(prompt,{modelTier:'quick'});const m=(r.text||'').match(/\{[\s\S]*\}/);return JSON.parse(m?m[0]:'{}')}
async function aiSearch(){const q=document.getElementById('q').value.trim();if(!q||!AI)return;toast(t('ai_busy'));const list=PL.map(p=>`${p.id}|${p.name}|${p.c}|${p.area[1]}|${p.cat}|${p.slot}|${p.tags.join(',')}|${p.en[0]}`).join('\n');
try{const r=await askJSON(`You recommend hidden local places from a fixed list for a traveller. Request: "${q}". Prefer the city "${S.city}" unless the request names another. Return JSON only: {"ids":[up to 5 ids from the list, best first],"why":"one or two sentences in ${LNAME[S.lang]} explaining the picks"}.\nList (id|name|city|area|category|best time|tags|summary):\n${list}`);const ids=(Array.isArray(r.ids)?r.ids:[]).filter(id=>PM[id]);if(!ids.length){toast(t('nores'));return}AIIDS=ids;AIWHY=String(r.why||'');const c=PM[ids[0]].c;S.city=c;render()}catch(e){toast(t('ai_err'))}}
async function aiCourse(c){if(!AI)return;const L=S.saved.map(id=>PM[id]).filter(p=>p&&p.c===c);toast(t('ai_busy'));
try{const r=await askJSON(`Plan one relaxed day in ${CITY[c][0]} visiting these saved places. Order them to cut travel and respect best times and opening hours. Return JSON only: {"stops":[{"id":"...","time":"HH:MM","note":"one short practical tip in ${LNAME[S.lang]}"}],"summary":"one sentence in ${LNAME[S.lang]}"}. Use every id once.\n${L.map(p=>`${p.id}|${p.name}|${p.area[1]}|best:${p.slot}|${p.dur}min|hours:${p.h?p.h[1]:'unknown'}|${p.en[1]}`).join('\n')}`);if(!Array.isArray(r.stops)||!r.stops.length)throw 0;AIC[c+':'+S.lang]={stops:r.stops.filter(s=>s&&PM[s.id]).map(s=>({id:s.id,time:String(s.time||'').slice(0,5),note:String(s.note||'')})),summary:String(r.summary||'')};render()}catch(e){toast(t('ai_err'))}}
async function aiTr(text){const r=await AI(`Translate into ${LNAME[S.lang]}. Keep proper names readable. Return only the translation, keeping the same number of lines separated by ###.\n\n${text}`,{modelTier:'quick'});return (r.text||'').trim()}
async function trPlace(id){const k='p:'+id+':'+S.lang;if(TR[k]){delete TR[k];renderSheet(true);return}toast(t('ai_busy'));try{const c=PM[id].en;const out=(await aiTr(c.join('\n###\n'))).split('###').map(s=>s.trim());TR[k]=[out[0]||c[0],out[1]||c[1],out[2]||c[2]];renderSheet(true)}catch(e){toast(t('ai_err'))}}
async function trRev(id){const k='r:'+id+':'+S.lang;if(TR[k]){delete TR[k];renderSheet(true);return}const r=allReviews().find(x=>x.id===id);if(!r)return;toast(t('ai_busy'));try{TR[k]=await aiTr(r.sample?r.text.en:String(r.text));renderSheet(true)}catch(e){toast(t('ai_err'))}}
async function ask(id,q){const p=PM[id];const el=document.getElementById('ans');ASK[id]='';if(el)el.textContent=t('ai_busy');
try{await AI(`You answer a traveller's question about one place using ONLY the facts below. If the facts don't cover it, say so plainly and suggest checking a map app. Answer in ${LNAME[S.lang]}, at most 4 sentences.\nPlace: ${p.name} (${p.loc}), ${CITY[p.c][0]}, ${p.area[1]}. Category ${p.cat}. Best time ${p.slot}. Hours: ${p.h?p.h[1]:'not listed'}. Cost: ${p.p[1]}. Duration ~${p.dur} min. Tags: ${p.tags.join(', ')}.\nAbout: ${p.en[0]}\nGetting there: ${p.en[1]}\nGood to know: ${p.en[2]}\n\nQuestion: ${q}`,{modelTier:'quick',onText:({text})=>{ASK[id]=text;const e=document.getElementById('ans');if(e)e.textContent=text}})}catch(e){const e2=document.getElementById('ans');if(e2)e2.textContent=t('ai_err')}}

/* ---------- names ---------- */
let nameBusy=false;
async function names(){if(!USER||nameBusy||!USER.profiles)return;const ids=[...new Set(Object.keys(REM.rev))].filter(id=>id!==UID&&!(id in NAMES));if(!ids.length)return;nameBusy=true;try{const ps=await USER.profiles(ids);let got=false;for(const id of ids){NAMES[id]=(ps&&ps[id]&&ps[id].name)||'';got=true}if(got&&SHEET)renderSheet(true)}catch(e){for(const id of ids)NAMES[id]=''}nameBusy=false}

/* ---------- events ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;
if(a==='go'){e.preventDefault();location.hash=v;return}
if(a==='open'){openSheet('place',v);return}
if(a==='close'){closeSheet();return}
if(a==='city'){S.city=v;AIIDS=null;save();render();return}
if(a==='cat'){S.cat=v;AIIDS=null;save();render();return}
if(a==='tag'){S.tag=S.tag===v?'':v;AIIDS=null;save();render();return}
if(a==='ht'){S.tag=v;S.city=b.dataset.c||S.city;Q='';AIIDS=null;save();closeSheet();if(view()!=='explore')location.hash='explore';render();window.scrollTo(0,0);return}
if(a==='vm'){VM=v;render();return}
if(a==='sort'){S.sort=v;save();render();return}
if(a==='clear'){Q='';AIIDS=null;S.cat='all';S.tag='';save();render();return}
if(a==='lang'){S.lang=v;LI=LANGS.indexOf(v);save();if(SHEET&&SHEET.kind==='lang')closeSheet();render();return}
if(a==='langs'){openSheet('lang');return}
if(a==='save'){const i=S.saved.indexOf(v);if(i<0)S.saved.push(v);else S.saved.splice(i,1);save();if(DB&&UID){REM.save[UID]={pids:S.saved.slice()};pushDoc('saves/'+UID,{pids:S.saved.slice()})}render();return}
if(a==='unlock'){if(S.points<1){toast(t('low'));openSheet('buy');return}S.unlocked[v]=true;addPts(-1,'h_unlock');render();return}
if(a==='pass'){if(S.points<5){toast(t('low'));openSheet('buy');return}S.pass=Date.now()+7*864e5;addPts(-5,'h_pass');render();return}
if(a==='preview'){if(S.previews<3){S.previews++;S.unlocked[v]=true;save();render()}return}
if(a==='join'||a==='start'){const n=document.getElementById('nick');if(n&&n.value.trim())S.name=n.value.trim();joinNow();save();render();return}
if(a==='guest'){S.onb=true;save();render();return}
if(a==='help'){const i=S.helped.indexOf(v);if(i<0)S.helped.push(v);else S.helped.splice(i,1);save();if(DB&&UID){REM.help[UID]={ids:S.helped.slice()};pushDoc('helpful/'+UID,{ids:S.helped.slice()})}render();return}
if(a==='report'){openSheet('report',v);return}
if(a==='rep'){const pid=SHEET.v;const it={pid,kind:v,ts:Date.now()};S.rep=(S.rep||[]).concat([it]).slice(-50);save();if(DB&&UID)pushDoc('reports/'+UID,{items:S.rep});toast(t('r_sent'));openSheet('place',pid);return}
if(a==='buy'){openSheet('buy');return}
if(a==='signin'){Backend.signIn();return}
if(a==='signout'){Backend.signOut();return}
if(a==='pay'){const n=+v;if(!S.joined)joinNow();addPts(n,'h_buy');toast('+'+n+'P · '+t('test'));closeSheet();render();return}
if(a==='plan'){const [k,val]=v.split(':');S.plan[k]=val;if(k==='layout')VM=val;save();render();return}
if(a==='reset'){try{localStorage.removeItem(KEY)}catch(x){}S=Object.assign({},DEF,{lang:S.lang,hist:[],unlocked:{},saved:[],helped:[],mine:[],plan:{layout:'cards',unlock:'points'}});VM='cards';save();closeSheet();render();return}
if(a==='cc'){CC=v;render();return}
if(a==='cv'){CV=v;render();return}
if(a==='csrc'){CSRC=v;render();return}
if(a==='tour'){CSRC=v;closeSheet();location.hash='course';render();return}
if(a==='saveall'){const tr=TOURZ.find(x=>x.id===v);if(tr){for(const id of tr.ids)if(!S.saved.includes(id))S.saved.push(id);save();if(DB&&UID){REM.save[UID]={pids:S.saved.slice()};pushDoc('saves/'+UID,{pids:S.saved.slice()})}toast(t('saved'))}render();return}
if(a==='aicourse'){aiCourse(v);return}
if(a==='aiclear'){delete AIC[v+':'+S.lang];render();return}
if(a==='aisearch'){aiSearch();return}
if(a==='trp'){trPlace(v);return}
if(a==='trr'){trRev(v);return}
});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;if(f.id==='sf'){Q=document.getElementById('q').value.trim();AIIDS=null;render();return}if(f.id==='wf'){submitWrite();return}if(f.id==='askf'){const q=document.getElementById('askq').value.trim();if(q&&AI)ask(f.dataset.v,q)}});
let qt;document.addEventListener('input',e=>{if(e.target.id!=='q'||e.isComposing)return;const v=e.target.value;clearTimeout(qt);qt=setTimeout(()=>{Q=v.trim();AIIDS=null;render();const q=document.getElementById('q');if(q){q.focus();const n=q.value.length;try{q.setSelectionRange(n,n)}catch(x){}}},v?350:0)});
document.addEventListener('change',e=>{const id=e.target.id;if(id==='wc'){WC=e.target.value;WP=null;render()}else if(id==='wp'){WP=e.target.value;document.getElementById('wnew').classList.toggle('hide',WP!=='new')}else if(id==='home'){S.home=e.target.value;save();if(DB&&UID&&REM.rev[UID]){const items=REM.rev[UID].items||[];pushDoc('reviews/'+UID,{home:S.home,items})}render()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&SHEET)closeSheet()});
window.addEventListener('hashchange',()=>{window.scrollTo(0,0);render()});

/* ---------- boot ---------- */
function soft(){const a=document.activeElement;if(a&&(a.tagName==='TEXTAREA'||a.tagName==='SELECT'||(a.tagName==='INPUT'&&!['checkbox','file'].includes(a.type))))return;render()}
async function boot(){render();let B={};try{B=await Backend.init()}catch(e){B={}}USER=B.USER||null;DB=B.DB||null;AI=B.AI||null;PDB=B.PUBLIC_DB||null;if(AI)document.body.classList.add('has-ai');
if(USER){try{ME=await USER.me()}catch(e){}}
if(USER&&DB){try{UID=await USER.id()}catch(e){UID=null}}
const SRC=DB||PDB;let tm=null;
const sub=(col,key)=>SRC.collection(col).onSnapshot(snap=>{const o={};for(const doc of snap.docs){const v=doc.data();if(v&&typeof v==='object')o[doc.id]=v}REM[key]=o;if(!snap.metadata.fromCache&&NET==='wait'){NET='ok';clearTimeout(tm)}soft()},()=>{NET='err';clearTimeout(tm);render()});
if(SRC){NET='wait';tm=setTimeout(()=>{if(NET==='wait'){NET='err';toast(t('offline'));render()}},10000);sub('reviews','rev');sub('helpful','help');sub('saves','save')}
if(DB&&UID){
try{const st=await DB.collection('data/users/'+UID).doc('state').get();if(st.exists){const r=st.data()||{};for(const k of ['points','hist','unlocked','saved','helped','previews','plan','pass','joined','onb','name','home'])if(r[k]!=null)S[k]=r[k];VM=S.plan.layout||'cards';try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}else if(S.joined)pushState()}catch(e){}
if(S.mine.length){/* carry notes written before sign-in */const items=((REM.rev[UID]&&REM.rev[UID].items)||[]).concat(S.mine).slice(-200);REM.rev[UID]={home:S.home,items};pushDoc('reviews/'+UID,{home:S.home,items}).then(ok=>{if(ok){S.mine=[];save()}})}
if(S.saved.length)pushDoc('saves/'+UID,{pids:S.saved.slice()});
}
render()}
boot();
}
