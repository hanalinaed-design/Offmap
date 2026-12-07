/* IngNaMap · 잉나맵 — app logic. Data: places.js · hashtags & search words: tags.js · text: i18n.js · settings: config.js */
{
const PL=PLACES.map(p=>({id:p.id,c:p.city,cat:p.category,slot:p.bestTime,area:[p.area.ko,p.area.en],name:p.name,loc:p.localName,x:p.map.x,y:p.map.y,seed:p.curatorScore||0,tags:p.tags||[],dur:p.minutes||60,h:p.hours?[p.hours.ko,p.hours.en]:null,p:[p.cost.ko,p.cost.en],ko:[p.ko.about,p.ko.howToGo,p.ko.tip],en:[p.en.about,p.en.howToGo,p.en.tip],photo:p.photo||null}));
const PM=Object.fromEntries(PL.map(p=>[p.id,p]));
const HT=Object.fromEntries(HASHTAGS.map(h=>[h.key,h]));
function htOf(src,p){const out=new Set(Array.isArray(src.hashtags)?src.hashtags.filter(k=>HT[k]):[]);const hay=[p.name,p.loc,p.ko[0],p.ko[2],p.en[0],p.en[2],p.h?p.h.join(' '):''].join(' ').toLowerCase();
for(const h of HASHTAGS){if(h.cats.includes(p.cat)||h.tags.some(x=>p.tags.includes(x))||h.detect.some(w=>hay.includes(w.toLowerCase())))out.add(h.key)}
if(/^free/i.test(p.p[1]))out.add('free');return HASHTAGS.map(h=>h.key).filter(k=>out.has(k))}
PLACES.forEach((src,i)=>{PL[i].ht=htOf(src,PL[i])});

/* ---------- search: words, phrases and typos ---------- */
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',JUNG='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ',JONG=['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'];
function jamo(s){let o='';for(const ch of s){const c=ch.charCodeAt(0);if(c>=0xAC00&&c<=0xD7A3){const i=c-0xAC00;o+=CHO[Math.floor(i/588)]+JUNG[Math.floor(i%588/28)]+JONG[i%28]}else o+=ch}return o}
const norm=s=>jamo(String(s||'').toLowerCase().normalize('NFC').replace(/ё/g,'е')).replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const isCJK=w=>/[぀-ヿ一-鿿]/.test(w),isJamo=w=>/[ㄱ-ㆎ]/.test(w);
function lev(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;let prev=[];for(let j=0;j<=b.length;j++)prev[j]=j;for(let i=1;i<=a.length;i++){const cur=[i];let best=i;for(let j=1;j<=b.length;j++){const v=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));cur[j]=v;if(v<best)best=v}if(best>max)return max+1;prev=cur}return prev[b.length]}
const tol=n=>n<=3?0:n<=6?1:2;
/* exact or prefix (handles endings like "пейзажи", "뷰가") */
function wExact(tk,w){if(!w||!tk)return false;if(isCJK(w))return tk.includes(w);if(tk===w)return true;if((w.length>=3||(isJamo(w)&&w.length>=2))&&tk.startsWith(w))return true;if(isJamo(w)&&w.length>=5&&tk.includes(w))return true;return false}
/* close enough with a typo ("хроший", "조흔", "pejzazh") */
function wFuzzy(tk,w){if(!w||!tk||isCJK(w))return false;const k=tol(w.length);if(!k)return false;if(lev(tk,w,k)<=k)return true;if(tk.length>w.length&&lev(tk.slice(0,w.length),w,k)<=k)return true;if(tk.length>w.length+1&&lev(tk.slice(0,w.length+1),w,k)<=k)return true;return false}
const STOPW=['good','nice','best','great','cool','place','places','spot','spots','where','what','the','and','for','with','some','want','show','me','хороший','хорошая','хорошее','хорошие','хорошим','классный','место','места','мест','где','куда','какое','какие','хочу','покажи','найди','с','в','и','на','для','좋은','좋다','곳','장소','추천','어디','보고','싶어','하는','好','的','地方','推荐','哪里','いい','場所','おすすめ','の','ところ'].map(norm);
const VOCAB=HASHTAGS.map(h=>({key:h.key,words:[...h.search,...h.label.map(l=>l.replace('#',''))].map(norm).filter(Boolean)}));
const PWORDS=PL.map(p=>{const hay=norm([p.name,p.loc,p.area[0],p.area[1],...p.ko,...p.en,...(CITY[p.c]||[])].join(' '));return {p,hay,words:[...new Set(hay.split(' ').filter(w=>w.length>=2))]}});
function searchPlaces(q){const nq=norm(q);const toks=nq.split(' ').filter(w=>w&&!(isJamo(w)&&w.length<2));const keys=new Set(),read=[],textT=[];
const used=new Set();for(const v of VOCAB)for(const w of v.words)if(w.includes(' ')&&nq.includes(w)){keys.add(v.key);w.split(' ').forEach(x=>used.add(x))}
for(const tk of toks){if(used.has(tk))continue;let hit=VOCAB.filter(v=>v.words.some(w=>!w.includes(' ')&&wExact(tk,w))).map(v=>v.key);
if(!hit.length){const isStop=STOPW.some(s=>tk===s||wFuzzy(tk,s));if(isStop){read.push([tk,null]);continue}hit=VOCAB.filter(v=>v.words.some(w=>!w.includes(' ')&&wFuzzy(tk,w))).map(v=>v.key)}
hit.forEach(k=>keys.add(k));read.push([tk,hit]);if(!hit.length&&(tk.length>=2))textT.push(tk)}
const K=HASHTAGS.map(h=>h.key).filter(k=>keys.has(k));const phrase=toks.filter(tk=>!STOPW.includes(tk)).join(' ');const res=[];
for(const {p,hay,words} of PWORDS){let sc=0;for(const k of K)if(p.ht.includes(k))sc+=10;if(phrase.length>=3&&hay.includes(phrase))sc+=8;
for(const tk of textT){if(words.some(w=>wExact(w,tk)||wExact(tk,w)))sc+=4;else if(tk.length>=4&&words.some(w=>wFuzzy(w,tk)))sc+=3}if(sc>0)res.push([p,sc])}
return {keys:K,read,list:res}}
const htl=k=>{const h=HT[k];return h?(h.label[LI]||h.label[0]):'#'+k};
let SR=null;
const TOURZ=TOURS.map(x=>({id:x.id,at:x.start,n:[x.name.ko,x.name.en],note:[x.note.ko,x.note.en],ids:x.stops}));
const SAMPLES=SAMPLE_NOTES.map((s,i)=>({id:'s'+i,pid:s.place,text:{ko:s.ko,en:s.en},ts:Date.UTC(2026,8,10+i*3),sample:true,tags:[]}));

const KEY='golmok.v2';
const DEF={lang:null,onb:false,joined:false,name:'',home:'',points:0,hist:[],unlocked:{},saved:[],helped:[],previews:0,plan:{layout:'grid',unlock:'points'},pass:0,mine:[],city:'seoul',cat:'all',tag:'',sort:'rank'};
let S;
try{S=Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){S=Object.assign({},DEF)}
if(!S.lang){const n=(navigator.language||'en').slice(0,2);S.lang=LANGS.includes(n)?n:'en'}
if((S.uiv||0)<2){S.plan=Object.assign({},S.plan,{layout:'grid'});S.uiv=2}
let LI=LANGS.indexOf(S.lang);
const t=(k,n)=>{const r=T[k];let s=r?(r[LI]||r[0]):k;return n!=null?s.replace('{n}',n):s};
const cn=c=>{const a=CITY[c];return a?(a[LI]||a[0]):String(c||'')};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pick=(o)=>S.lang==='ko'?o[0]:o[1];
const txt=(p)=>S.lang==='ko'?p.ko:p.en;
const hash=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
let DB=null,USER=null,AI=null,UID=null,ME=null,PDB=null,NET='local',VM=({cards:'feed',list:'grid'})[S.plan.layout]||S.plan.layout||'feed',Q='',AIIDS=null,AIWHY='',OPEN=null,SHEET=null,TR={},ASK={};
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
/* ---------- pictures ---------- */
const imgURL=(f,w)=>'https://commons.wikimedia.org/wiki/Special:FilePath/'+encodeURIComponent(String(f).replace(/ /g,'_'))+'?width='+w;
const fileURL=f=>'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(String(f).replace(/ /g,'_'));
function mapcover(p,dark){let sd=hash(p.id)||1;const r=()=>(sd=sd*16807%2147483647)/2147483647;const W=300,H=400,x0=p.x-15,y0=p.y-16,X=v=>(v-x0)/30*W,Y=v=>(v-y0)/40*H;
const C=dark?{land:'#1A2321',st:'#26312E',big:'#33413D',wat:'#27435A',txt:'#D9E2DE',pin:'#E8AEB7',dot:'#7E918C'}:{land:'#ECEFEA',st:'#FFFFFF',big:'#F7F3E6',wat:'#B9D3EC',txt:'#1F2A28',pin:'#3F7465',dot:'#8A9893'};
let g='';for(let i=0;i<11;i++){const y=i*40+r()*24-10,big=i%4===1;g+=`<path d="M-20 ${y.toFixed(0)}Q150 ${(y+r()*40-20).toFixed(0)} 320 ${(y+r()*30-15).toFixed(0)}" stroke="${big?C.big:C.st}" stroke-width="${big?11:5}" fill="none"/>`}
for(let i=0;i<9;i++){const x=i*38+r()*22-8,big=i%3===2;g+=`<path d="M${x.toFixed(0)} -20Q${(x+r()*36-18).toFixed(0)} 200 ${(x+r()*26-13).toFixed(0)} 420" stroke="${big?C.big:C.st}" stroke-width="${big?11:5}" fill="none"/>`}
g+=`<path d="M-20 ${(r()*120+260).toFixed(0)}L320 ${(r()*140).toFixed(0)}" stroke="${C.big}" stroke-width="9" fill="none"/>`;
const rv=RIVER[p.c]||[];let d='';rv.forEach((q,i)=>{d+=(i?'L':'M')+X(q[0]).toFixed(0)+' '+Y(q[1]).toFixed(0)});
const nb=PL.filter(o=>o.c===p.c&&o.id!==p.id&&Math.abs(o.x-p.x)<14&&Math.abs(o.y-p.y)<19).filter(o=>X(o.x)<210&&Y(o.y)<300).slice(0,3).map(o=>`<circle cx="${X(o.x).toFixed(0)}" cy="${Y(o.y).toFixed(0)}" r="4" fill="${C.dot}"/><text x="${(X(o.x)+8).toFixed(0)}" y="${(Y(o.y)+3).toFixed(0)}" font-size="9" fill="${C.txt}" opacity=".75">${esc(o.loc.length>12?o.name:o.loc)}</text>`).join('');
const px=X(p.x),py=Y(p.y);
return `<svg class="art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="${W}" height="${H}" fill="${C.land}"/>${g}${d?`<path d="${d}" stroke="${C.wat}" stroke-width="34" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`:''}${nb}<path d="M${px} ${py+2}c-7-9-13-14-13-21a13 13 0 0 1 26 0c0 7-6 12-13 21z" fill="${C.pin}"/><circle cx="${px}" cy="${py-19}" r="4.5" fill="${C.land}"/><text x="${px}" y="${py+20}" text-anchor="middle" font-size="13" font-weight="700" fill="${C.txt}" style="paint-order:stroke;stroke:${C.land};stroke-width:4px">${esc(p.loc.length>14?p.name:p.loc)}</text></svg>`}
function media(p,w,eager,dark){const a=mapcover(p,dark);if(!p.photo)return a;return a+`<img class="ph" src="${esc(imgURL(p.photo.file,w||900))}" alt="" ${eager?'':'loading="lazy"'} decoding="async" onerror="this.remove()">`}
function credit(p){if(!p.photo)return '';return `<a class="credit" href="${esc(fileURL(p.photo.file))}" target="_blank" rel="noopener">${t('photo_src')}${p.photo.near?' · '+t('near'):''}</a>`}
const ICON={
explore:'<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
trip:'<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15.5 8.5l-2 5-5 2 2-5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
course:'<path d="M7 20c-2.2 0-3-1.6-3-3s1-2.6 3-3h9c2 0 3-1.3 3-3s-1-3-3-3H9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="7" cy="5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17" cy="20" r="1.6" fill="currentColor"/>',
write:'<rect x="4" y="4" width="16" height="16" rx="4.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 8.5v7M8.5 12h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
me:'<circle cx="12" cy="8.5" r="3.8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M4.8 20c1.2-3.6 3.9-5.4 7.2-5.4s6 1.8 7.2 5.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
heart:'<path d="M12 20.3s-7.8-4.6-7.8-10.6A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.8 2.5c0 6-7.8 10.6-7.8 10.6z" fill="currentColor"/>',
heartO:'<path d="M12 20.3s-7.8-4.6-7.8-10.6A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.8 2.5c0 6-7.8 10.6-7.8 10.6z" fill="none" stroke="currentColor" stroke-width="1.9"/>',
chat:'<path d="M20 11.5c0 4.1-3.6 7.3-8 7.3-1.2 0-2.3-.2-3.3-.6L4 19.5l1.3-3.6C4.5 14.7 4 13.2 4 11.5 4 7.4 7.6 4.2 12 4.2s8 3.2 8 7.3z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
pin:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="12" cy="10" r="2.3" fill="currentColor"/>',
share:'<path d="M20.5 4 9.8 14.2M20.5 4l-6.8 16.5-3.9-6.3-6.3-3.9z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
search:'<circle cx="11" cy="11" r="6.3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 16l4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
grid:'<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
feed:'<rect x="6" y="3" width="12" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10.5 9.5v5l4-2.5z" fill="currentColor"/>',
map:'<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z M9 4v14M15 6v14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
x:'<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
down:'<path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
list:'<path d="M9 6.5h11M9 12h11M9 17.5h11" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="4.6" cy="6.5" r="1.3" fill="currentColor"/><circle cx="4.6" cy="12" r="1.3" fill="currentColor"/><circle cx="4.6" cy="17.5" r="1.3" fill="currentColor"/>',
gear:'<path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
chev:'<path d="M9.5 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
swap:'<path d="M4.5 9.5A7.5 7.5 0 0 1 18 6.5l1.5 1.5M19.5 4v4h-4M19.5 14.5A7.5 7.5 0 0 1 6 17.5L4.5 16M4.5 20v-4h4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
clock:'<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
spark:'<path d="M12 3.5c.7 4.4 2.2 6.4 7 8.5-4.8 2.1-6.3 4.1-7 8.5-.7-4.4-2.2-6.4-7-8.5 4.8-2.1 6.3-4.1 7-8.5z" fill="currentColor"/>'};
const ic=(k,s=20)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const BR=()=>S.lang==='ko'?`<span class="wm">잉나맵</span><span class="bsub">IngNaMap</span>`:`<span class="wm">IngNaMap</span>`;
const GLOGO='';
const LOGO=`<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><rect width="28" height="28" rx="7" fill="currentColor"/><path d="M14 22s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z" fill="var(--paper)"/><circle cx="14" cy="12" r="2.2" fill="currentColor"/></svg>`;

/* ---------- shell ---------- */
const VIEWS=['trip','explore','course','write','me'];
const view=()=>{const h=location.hash.slice(1);return VIEWS.includes(h)?h:'trip'};
function shell(){
const v=view();const nav=VIEWS.map(k=>`<button class="tab${v===k?' on':''}" data-a="go" data-v="${k}" aria-label="${t(k)}">${ic(k,24)}<span>${t(k)}</span></button>`).join('');
const pts=`<button class="pill" data-a="go" data-v="me" aria-label="${t('bal')}">${S.joined?S.points:0}P</button>`;
document.getElementById('tabs').innerHTML=nav;
document.getElementById('top').innerHTML=`<a class="logo" href="#trip">${LOGO}${BR()}</a><span class="sp"></span>${pts}<button class="pill" data-a="langs">${S.lang.toUpperCase()}</button>`;
document.getElementById('side').innerHTML=`<a class="logo" href="#trip">${LOGO}${BR()}</a><nav class="snav">${nav}</nav><div class="foot">${pts}<div class="row">${LANGS.map(l=>`<button class="chip xs${l===S.lang?' on':''}" data-a="lang" data-v="${l}">${l.toUpperCase()}</button>`).join('')}</div><span class="small mut">${DB&&UID?t('sync_on'):t('sync_off')}</span></div>`;
document.documentElement.lang=S.lang;document.title=S.lang==='ko'?'잉나맵 · IngNaMap':'IngNaMap';
document.body.className=(AI?'has-ai ':'')+'v-'+v+(v==='explore'?' vm-'+(Q?'grid':VM):'');
}
function render(){const f=document.getElementById('feed');const keep=f?f.scrollTop:0;const ws=window.scrollY;
shell();const v=view();const m=document.getElementById('main');m.innerHTML=v==='trip'?vTrip():v==='explore'?vExplore():v==='course'?vCourse():v==='write'?vWrite():vMe();
if(v==='explore'){const nf=document.getElementById('feed');if(nf&&keep)nf.scrollTop=keep;if(VM==='map'&&!Q)drawMap();watchFeed();if(!Q&&VM!=='feed')window.scrollTo(0,ws)}
if(v==='course'&&CV==='map'){const cm=document.getElementById('cmap');if(cm)pinMap(cm,CCITY,CSTOPS,true)}
if(SHEET)renderSheet(true);onb();names()}

/* ---------- explore ---------- */
let SO=false,CUR=null,FO=null;
function filtered(st){let L;SR=null;if(Q){SR=searchPlaces(Q);const sc=Object.fromEntries(SR.list.map(([p,v])=>[p.id,v]));L=SR.list.map(x=>x[0]);if(S.cat!=='all')L=L.filter(p=>p.cat===S.cat);if(S.tag)L=L.filter(p=>p.ht.includes(S.tag));L.sort((a,b)=>sc[b.id]-sc[a.id]||st[b.id].score-st[a.id].score);return L}
L=PL.filter(p=>p.c===S.city);if(S.cat!=='all')L=L.filter(p=>p.cat===S.cat);if(S.tag)L=L.filter(p=>p.ht.includes(S.tag));if(AIIDS)L=AIIDS.map(id=>PM[id]).filter(Boolean);else L.sort((a,b)=>S.sort==='new'?(st[b.id].last-st[a.id].last)||(st[b.id].score-st[a.id].score):st[b.id].score-st[a.id].score);return L}
function htChips(limit){const base=Q&&SR?SR.list.map(x=>x[0]):PL.filter(p=>p.c===S.city);const c={};for(const p of base)for(const k of p.ht)c[k]=(c[k]||0)+1;let ks=Object.keys(c).sort((a,b)=>c[b]-c[a]);if(limit)ks=ks.slice(0,limit);if(S.tag&&!ks.includes(S.tag))ks.unshift(S.tag);return ks.map(k=>`<button class="htx${S.tag===k?' on':''}" data-a="tag" data-v="${k}">${esc(htl(k))}<span>${c[k]||0}</span></button>`).join('')}
const catChips=()=>['all',...CATS].map(c=>`<button class="tx${S.cat===c?' on':''}" data-a="cat" data-v="${c}">${t(c)}</button>`).join('');
const cityChips=()=>Object.keys(CITY).map(c=>`<button class="tx${c===S.city&&!Q?' on':''}" data-a="city" data-v="${c}">${esc(cn(c))}</button>`).join('');
const vmSwitch=()=>`<div class="vmsw" role="group">${[['feed','feed'],['grid','grid'],['map','map']].map(([k,i])=>`<button class="${VM===k&&!Q?'on':''}" data-a="vm" data-v="${k}" aria-label="${t(k)}" title="${t(k)}">${ic(i,20)}</button>`).join('')}</div>`;
const qInput=(auto)=>`<form class="qform" data-q="1"><span class="qi">${ic('search',18)}</span><input class="qin" type="search" value="${esc(Q)}" placeholder="${esc(t('search'))}" aria-label="${esc(t('search'))}" autocomplete="off" ${auto?'autofocus':''}>${Q?`<button type="button" class="qx" data-a="clear" aria-label="${t('clear')}">${ic('x',16)}</button>`:''}</form>`;
function reel(p,st,i){const s=st[p.id];const sv=S.saved.includes(p.id);const c=txt(p);const g=`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.loc+' '+cn(p.c))}`;
return `<article class="reel" data-id="${p.id}"><div class="media" data-a="dbl" data-v="${p.id}">${media(p,900,i<2,true)}</div><div class="shade"></div>
<div class="rail"><button class="rb${sv?' on':''}" data-a="save" data-v="${p.id}" data-save="${p.id}" aria-label="${t('save')}">${ic(sv?'heart':'heartO',30)}<span>${s.saves}</span></button><button class="rb" data-a="open" data-v="${p.id}" aria-label="${t('reviews')}">${ic('chat',28)}<span>${s.notes}</span></button><a class="rb" href="${g}" target="_blank" rel="noopener" aria-label="${t('google')}">${ic('pin',28)}</a><button class="rb" data-a="share" data-v="${p.id}" aria-label="${t('shr')}">${ic('share',26)}</button></div>
<div class="cap"><div class="where">${ic('pin',14)}${esc(cn(p.c))} · ${esc(pick(p.area))}</div><h2>${esc(p.name)}</h2><p class="lead">${esc(c[0])}</p><div class="hts">${p.ht.slice(0,4).map(k=>`<button data-a="ht" data-v="${k}" data-c="${p.c}">${esc(htl(k))}</button>`).join('')}</div><button class="more" data-a="open" data-v="${p.id}">${t('details')}</button>${credit(p)}</div>
</article>`}
function adReel(i){const a=ADS[i%ADS.length];return `<article class="reel ad"><div class="adbox"><span class="adl">${t('ad')}</span><b>${t(a.k)}</b><span>${a.p} · ${t('sample_ad')}</span></div></article>`}
function tile(p,st){return `<button class="tile${p.photo?' hp':''}" data-a="open" data-v="${p.id}" aria-label="${esc(p.name)}">${media(p,480)}<span class="tl-cap"><b>${esc(p.name)}</b><span>${esc(cn(p.c))} · ${esc(pick(p.area))}</span></span>${S.saved.includes(p.id)?`<span class="tl-h">${ic('heart',16)}</span>`:''}</button>`}
function readBox(){if(!SR)return '';const parts=SR.keys.map(k=>`<button class="chip sm on" data-a="tag" data-v="${k}">${esc(htl(k))}</button>`).join('');
return `<div class="readbox q"><b>${esc(t('res').replace('{q}',Q))} · ${SR.list.length}</b>${parts?`<div class="row"><span class="small mut">${t('understood')}</span>${parts}</div>`:''}<span class="small mut">${t('allc')}</span><button class="btn gh ai" data-a="aisearch">${ic('spark',16)}${t('askai')}</button></div>`}
function vExplore(){const {st}=stats();const L=filtered(st);
const mode=Q?'grid':VM;
let body='';
if(!L.length)body=`<div class="empty"><p>${t('nores')}</p><div class="row" style="justify-content:center">${HASHTAGS.slice(0,6).map(h=>`<button class="chip" data-a="tag" data-v="${h.key}">${esc(htl(h.key))}</button>`).join('')}</div><button class="btn gh" data-a="clear">${t('clear')}</button></div>`;
else if(mode==='feed'){const parts=[];L.forEach((p,i)=>{parts.push(reel(p,st,i));if(i===5)parts.push(adReel(hash(S.city)))});body=`<div class="feed" id="feed">${parts.join('')}</div>`}
else if(mode==='map')body=`<div class="mapwrap"><div class="fig card" id="fig"><svg id="map"></svg></div><div class="card list">${L.map((p,i)=>row(p,i+1,st)).join('')}</div></div>`;
else body=`<div class="tiles">${L.map(p=>tile(p,st)).join('')}</div>`;
const aibox=AIIDS?`<div class="readbox"><b>${t('ai_found')}</b><span>${esc(AIWHY)}</span><button class="btn gh" data-a="clear">${t('clear')}</button></div>`:'';
const filters=aibox+`<div class="flt"><div class="scrollx">${cityChips()}</div><div class="scrollx">${catChips()}</div><div class="scrollx">${htChips(14)}</div></div>`;
const head=mode==='feed'
?`<header class="ov"><button class="cityb" data-a="cities">${esc(cn(S.city))}${ic('down',18)}</button><span class="sp"></span>${vmSwitch()}<button class="ib" data-a="srch" aria-label="${t('search')}">${ic('search',22)}</button></header><div class="ovchips scrollx">${catChips()}</div>`
:`<header class="gh-head">${Q||SO?qInput(SO&&!Q):`<button class="cityb dark" data-a="cities">${esc(cn(S.city))}${ic('down',18)}</button><span class="sp"></span><button class="ib dark" data-a="srch" aria-label="${t('search')}">${ic('search',22)}</button>`}${Q?'':vmSwitch()}</header>${Q?readBox():filters}`;
const srch=SO&&mode==='feed'?`<div class="sover">${qInput(true)}<div class="sug"><b class="small">${t('suggest')}</b><div class="row">${['view','sunset','vintage','rain','cafe','beach','nightmarket','quiet'].map(k=>`<button class="chip" data-a="tag" data-v="${k}">${esc(htl(k))}</button>`).join('')}</div><b class="small">${t('cities')}</b><div class="row">${cityChips()}</div></div><button class="btn gh" data-a="srchx">${t('close')}</button></div>`:'';
const panel=`<aside class="panel">${qInput(false)}${Q?readBox():''}<div class="pblock"><b class="small">${t('cities')}</b><div class="wrap">${cityChips()}</div></div><div class="pblock"><b class="small">${t('cats')}</b><div class="wrap">${catChips()}</div></div><div class="pblock"><b class="small">${t('matched')}</b><div class="wrap">${htChips(16)}</div></div><div class="pblock"><b class="small">${t('lay')}</b>${vmSwitch()}</div>${mode==='feed'&&L.length?`<div class="pcur" id="pcur">${curBlock(CUR&&L.some(p=>p.id===CUR)?CUR:L[0].id)}</div>`:''}<p class="note">${t('fine')}</p></aside>`;
return `<div class="ex m-${mode}"><section class="stage">${head}${srch}${body}</section>${panel}</div>`}
function curBlock(id){const p=PM[id];if(!p)return '';return `<b class="small">${t('now')}</b><div class="pc-h"><h3>${esc(p.name)}</h3><span class="small mut">${esc(p.loc)} · ${esc(cn(p.c))}</span></div><div class="qa">${qaHTML(p,txt(p))}</div><button class="btn" data-a="open" data-v="${id}">${t('reviews')} · ${t('details')}</button>`}
function row(p,i,st){return `<button class="lrow" data-a="open" data-v="${p.id}"><span class="num">${i}</span><span><b>${esc(p.name)}</b><br><span class="small mut">${Q?esc(cn(p.c))+' · ':''}${esc(pick(p.area))} · ${t(p.cat)} · ${t(p.slot)}</span></span><span class="small mut" style="white-space:nowrap">${t('score')} ${st[p.id].score}</span></button>`}
const ROS={};
function drawMap(){const s=document.getElementById('map');if(!s)return;const {st}=stats();pinMap(s,S.city,filtered(st),false)}
function watchFeed(){if(FO){FO.disconnect();FO=null}const f=document.getElementById('feed');if(!f||!('IntersectionObserver' in window))return;FO=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting&&e.target.dataset.id){CUR=e.target.dataset.id;const pc=document.getElementById('pcur');if(pc)pc.innerHTML=curBlock(CUR)}},{root:f,threshold:.6});f.querySelectorAll('.reel[data-id]').forEach(r=>FO.observe(r))}
function setSaved(id){const on=S.saved.includes(id);const {st}=stats();document.querySelectorAll(`[data-save="${id}"]`).forEach(b=>{b.classList.toggle('on',on);b.innerHTML=`${ic(on?'heart':'heartO',30)}<span>${st[id].saves}</span>`})}
function burst(el){const h=document.createElement('span');h.className='burst';h.innerHTML=ic('heart',96);el.appendChild(h);setTimeout(()=>h.remove(),700)}

/* ---------- sheets ---------- */
function openSheet(kind,v){SHEET={kind,v};renderSheet();document.getElementById('sheet').classList.add('on');document.getElementById('scrim').classList.add('on')}
function closeSheet(){SHEET=null;document.getElementById('sheet').classList.remove('on');document.getElementById('scrim').classList.remove('on')}
function renderSheet(keep){const el=document.getElementById('sheet');const top=el.scrollTop;el.innerHTML=SHEET.kind==='place'?sPlace(SHEET.v):SHEET.kind==='buy'?sBuy():SHEET.kind==='report'?sReport(SHEET.v):SHEET.kind==='cities'?sCities():SHEET.kind==='settings'?sSettings():sLang();if(keep)el.scrollTop=top}
function sCities(){return `<div class="sh" style="padding-top:20px"><div class="row" style="justify-content:space-between"><h2>${t('cities')}</h2><button class="x" style="position:static" data-a="close" aria-label="${t('close')}">${ic('x')}</button></div><div class="clist">${Object.keys(CITY).map(c=>{const f=PL.find(p=>p.c===c&&p.photo)||PL.find(p=>p.c===c);return `<button class="cit${c===S.city?' on':''}" data-a="city" data-v="${c}">${f?media(f,240):''}<span><b>${esc(cn(c))}</b><span>${t('places_n',PL.filter(p=>p.c===c).length)}</span></span></button>`}).join('')}</div></div>`}
function qaHTML(p,show){const hrs=p.h?pick(p.h):'';return `<div class="q w"><b>${t('what')}</b>${esc(show[0])}</div><div class="q"><b>${t('how')}</b>${esc(show[1])}</div><div class="q"><b>${t('when')}</b>${t('best')}: ${t(p.slot)}${hrs?`<br>${esc(hrs)}`:''}</div><div class="q"><b>${t('cost')}</b>${esc(pick(p.p))}<br>~${p.dur} ${t('min')}</div><div class="q w note-q"><b>${t('tip')}</b>${esc(show[2])}</div>`}
function sPlace(id){const p=PM[id];if(!p)return '';const {st,R,H}=stats();const s=st[id];const c=txt(p);const tr=TR['p:'+id+':'+S.lang];const show=tr||c;const sv=S.saved.includes(id);
const notes=R.filter(r=>r.pid===id).sort((a,b)=>(b.ts||0)-(a.ts||0));const vis=notes.filter(r=>canSee(id,r)),hid=notes.length-vis.length;
const q=encodeURIComponent(p.loc+' '+cn(p.c));const needTr=!['ko','en'].includes(S.lang);
const lock=hid?`<div class="lock"><b>${t('locked',hid)}</b>${S.plan.unlock==='delay'?`<span class="small mut">${t('delay_note')}</span>`:''}${!S.joined?(S.previews<3?`<button class="btn" data-a="preview" data-v="${id}">${t('preview',3-S.previews)}</button>`:'')+`<button class="btn gh" data-a="join">${t('join')}</button>`:S.plan.unlock==='pass'?`<button class="btn" data-a="pass">${t('pass_buy')}</button>`:`<button class="btn" data-a="unlock" data-v="${id}">${t('unlock')}</button>`}<span class="small mut">${t('bal')}: ${S.joined?S.points:0}P</span></div>`:'';
const list=vis.map(r=>rv(r,H)).join('')||(!hid?`<p class="mut">${t('no_notes')}</p>`:'');
return `<div class="shart">${media(p,1000,true)}<button class="x" data-a="close" aria-label="${t('close')}">${ic('x')}</button>${credit(p)}</div><div class="sh">
<div style="display:grid;gap:8px"><div class="meta"><span>${esc(cn(p.c))} · ${esc(pick(p.area))}</span><span>${t(p.cat)}</span></div><h2>${esc(p.name)}</h2><span class="mut">${esc(p.loc)}</span><div class="row">${p.ht.map(k=>`<button class="chip sm" data-a="ht" data-v="${k}" data-c="${p.c}">${esc(htl(k))}</button>`).join('')}</div>${TOURZ.filter(x=>x.ids.includes(id)).map(x=>`<button class="chip" data-a="tour" data-v="${x.id}" style="justify-self:start">${ic('course',16)}${esc(pick(x.n))}</button>`).join('')}</div>
<div class="row"><button class="btn${sv?'':' gh'}" data-a="save" data-v="${id}">${ic(sv?'heart':'heartO',18)}${sv?t('saved'):t('save')}</button><a class="btn gh" href="https://map.naver.com/p/search/${q}" target="_blank" rel="noopener">${t('naver')}</a><a class="btn gh" href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">${t('google')}</a>${needTr?`<button class="btn gh ai" data-a="trp" data-v="${id}">${tr?t('original'):t('translate')}</button>`:''}</div>
<div class="qa">${qaHTML(p,show)}</div>
<div class="box"><h3>${t('reviews')}</h3>${list}${lock}</div>
<div class="box ai"><h3>${t('ask_t')}</h3><form id="askf" data-v="${id}" class="row" style="flex-wrap:nowrap"><input class="in" id="askq" placeholder="${t('ask_ph')}" aria-label="${t('ask_t')}"><button class="btn">${t('send')}</button></form><div class="ans" id="ans">${esc(ASK[id]||'')}</div><span class="small mut">${t('ai_note')}</span></div>
<div class="box"><h3>${t('why')}</h3><div class="rk"><span>${t('seed')}</span><span>${s.seed}</span><span>${t('saves_l')} ${s.saves} ×2</span><span>${s.saves*2}</span><span>${t('helpful')} ${s.help} ×3</span><span>${s.help*3}</span><span>${t('receipts')} ${s.rc} ×2</span><span>${s.rc*2}</span><span>${t('notes')}</span><span>${s.notes}</span><span class="tot">${t('score')}</span><span class="tot">${s.score}</span></div><span class="small mut">${t('why_note')}</span></div>
<button class="btn gh" data-a="report" data-v="${id}">${t('report')}</button></div>`}
function pinMap(s,city,L,route){const R=L.length>14?11:15,FS=L.length>14?11:13;const fit=(vs)=>{if(!vs.length)return [0,100];let lo=Math.min(...vs)-6,hi=Math.max(...vs)+6;if(hi-lo<24){const c=(lo+hi)/2;lo=c-12;hi=c+12}return [lo,hi]};const bx=fit(L.map(p=>p.x)),by=fit(L.map(p=>p.y));
const draw=()=>{const W=s.clientWidth,H=s.clientHeight;if(!W)return;const m=36,nx=v=>(v-bx[0])/(bx[1]-bx[0]),ny=v=>(v-by[0])/(by[1]-by[0]),X=v=>m+nx(v)*(W-2*m),Y=v=>m+ny(v)*(H-2*m),RX=v=>nx(v)*W,RY=v=>ny(v)*H;const rv=RIVER[city]||[];let d='';rv.forEach((pt,i)=>{const x=RX(pt[0]),y=RY(pt[1]);if(!i)d+=`M${x} ${y}`;else{const pp=rv[i-1];const px=RX(pp[0]),py=RY(pp[1]);d+=` Q${px} ${py} ${(px+x)/2} ${(py+y)/2}`}});if(rv.length){const l=rv[rv.length-1];d+=` T${RX(l[0])} ${RY(l[1])}`}
let g='';for(let i=1;i<6;i++)g+=`<path d="M${W*i/6} 0V${H}M0 ${H*i/6}H${W}" stroke="var(--ln)" stroke-width="1"/>`;
const line=route&&L.length>1?`<path d="${L.map((p,i)=>(i?'L':'M')+X(p.x)+' '+Y(p.y)).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round" stroke-linejoin="round"/>`:'';
const pins=L.map((p,i)=>`<g data-a="open" data-v="${p.id}" style="cursor:pointer"><circle cx="${X(p.x)}" cy="${Y(p.y)+3}" r="${R}" fill="#000" opacity=".1"/><circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${R}" fill="var(--acc)" stroke="#fff" stroke-width="2.5"/><text x="${X(p.x)}" y="${Y(p.y)+FS/3}" text-anchor="middle" font-size="${FS}" font-weight="700" fill="var(--on)" style="stroke:none">${i+1}</text></g>`).join('');
s.innerHTML=`${g}<path d="${d}" fill="none" stroke="var(--b2)" stroke-width="${W<520?14:22}" stroke-linecap="round" opacity=".95"/>${line}<text x="${W-24}" y="30" text-anchor="middle" font-size="14" font-weight="700" fill="var(--mut)">N</text><path d="M${W-24} 36v14" stroke="var(--mut)" stroke-width="2"/>${pins}<text x="16" y="${H-14}" font-size="13" fill="var(--mut)">${esc(cn(city))} · schematic</text>`};
if(ROS[s.id])ROS[s.id].disconnect();ROS[s.id]=new ResizeObserver(draw);ROS[s.id].observe(s);draw()}

function rv(r,H){const who=r.sample?t('team'):isMine(r)?(S.name||ME&&ME.name||t('traveler')):(NAMES[r.uid]||t('traveler'));const p=PM[r.pid];const loc=!r.sample&&r.home&&p&&r.home===p.c;const body=r.sample?(S.lang==='ko'?r.text.ko:r.text.en):String(r.text||'');const tk='r:'+r.id+':'+S.lang;const trs=TR[tk];const lang=r.sample?(S.lang==='ko'?'ko':'en'):r.lang;const hc=H[r.id]||0;const hp=S.helped.includes(r.id);
return `<div class="rv"><div class="who">${esc(who)}${r.sample?`<span class="tg">${t('sample')}</span>`:''}${loc?`<span class="tg a">${t('local')}</span>`:''}${r.receipt?`<span class="tg a">${t('receipt')}</span>`:''}<span class="small mut" style="font-weight:400">${new Date(r.ts||0).toLocaleDateString(S.lang)}</span></div><div>${esc(trs||body)}</div>${(Array.isArray(r.tags)?r.tags:[]).length?`<div class="row">${r.tags.filter(x=>TAGS.includes(x)).map(g=>`<span class="tg">${t(g)}</span>`).join('')}</div>`:''}<div class="row">${!r.sample&&!isMine(r)?`<button class="chip${hp?' on':''}" data-a="help" data-v="${esc(r.id)}">${t('helpful_b',hc)}</button>`:`<span class="small mut">${t('helpful_b',hc)}</span>`}${lang&&lang!==S.lang?`<button class="chip ai" data-a="trr" data-v="${esc(r.id)}">${trs?t('original'):t('translate')}</button>`:''}</div></div>`}
function sReport(id){return `<div class="sh" style="padding-top:20px"><div class="row" style="justify-content:space-between"><h2>${t('r_t')}</h2><button class="x" style="position:static" data-a="close" aria-label="${t('close')}">${ic('x')}</button></div><b>${esc(PM[id].name)}</b>${['r_photo','r_menu','r_closed','r_hours'].map(k=>`<button class="btn gh" data-a="rep" data-v="${k}" style="justify-content:flex-start">${t(k)}</button>`).join('')}</div>`}
function sBuy(){return `<div class="sh" style="padding-top:20px"><div class="row" style="justify-content:space-between"><h2>${t('buy')}</h2><button class="x" style="position:static" data-a="close" aria-label="${t('close')}">${ic('x')}</button></div><div class="pk">${[[30,'₩3,000'],[100,'₩9,900']].map(([n,p])=>`<button data-a="pay" data-v="${n}"><b>${n}P</b><span>${p}</span></button>`).join('')}</div><p class="small mut">${t('test')}</p></div>`}
function sLang(){return `<div class="sh" style="padding-top:20px"><div class="row" style="justify-content:space-between"><h2>${t('lang')}</h2><button class="x" style="position:static" data-a="close" aria-label="${t('close')}">${ic('x')}</button></div>${LANGS.map(l=>`<button class="btn${l===S.lang?'':' gh'}" data-a="lang" data-v="${l}" style="justify-content:flex-start">${LNAME[l]}</button>`).join('')}</div>`}

/* ---------- trip: where → how long → what matters → a short plan ---------- */
const COUNTRIES=[
['kr',['Korea','한국','韩国','韓国','Корея'],['seoul']],
['jp',['Japan','일본','日本','日本','Япония'],['tokyo','nagoya']],
['tw',['Taiwan','대만','台湾','台湾','Тайвань'],['taipei']],
['th',['Thailand','태국','泰国','タイ','Таиланд'],['bangkok','phuket']],
['vn',['Vietnam','베트남','越南','ベトナム','Вьетнам'],['hanoi','hcmc']],
['id',['Indonesia','인도네시아','印度尼西亚','インドネシア','Индонезия'],['bali']],
['cn',['China','중국','中国','中国','Китай'],['shanghai','beijing']],
['za',['South Africa','남아프리카공화국','南非','南アフリカ','ЮАР'],['capetown']]];
const CO=Object.fromEntries(COUNTRIES.map(([k,n,c])=>[k,{n,c}]));
const coName=k=>CO[k]?(CO[k].n[LI]||CO[k].n[0]):'';
const coOf=city=>(COUNTRIES.find(x=>x[2].includes(city))||[])[0];
const BUDGET={short:180,half:300,day:600};
const WHEN={morning:570,afternoon:780,evening:1050};
const hm=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const toMin=s=>{const [h,m]=s.split(':').map(Number);return h*60+m};
let TW=null;
function tripPlan(tr,st){const start=WHEN[tr.when]||570,end=start+BUDGET[tr.time];
const sA=p=>toMin(SLOT_T[p.slot]),sB=p=>{const i=SLOTS.indexOf(p.slot);return i<SLOTS.length-1?toMin(SLOT_T[SLOTS[i+1]]):1560};
const likes=tr.likes||[],skip=tr.skip||[];
const match=p=>likes.filter(k=>p.ht.includes(k));
const sched=L=>{L=L.slice().sort((a,b)=>SLOTS.indexOf(a.slot)-SLOTS.indexOf(b.slot)||a.x-b.x);let cur=start,ok=true;const out=L.map(p=>{const at=Math.max(cur,sA(p)-30);if(at+Math.min(p.dur,60)>sB(p)+30)ok=false;cur=at+p.dur+25;return {p,at}});return {out,fin:cur-25,ok:ok&&cur-25<=end}};
let pool=PL.filter(p=>p.c===tr.city&&!skip.includes(p.id)&&sA(p)<end&&sB(p)>start);
const base=p=>st[p.id].score+match(p).length*8;
pool.sort((a,b)=>base(b)-base(a));
const chosen=[];
while(chosen.length<6){let best=null,bv=-1e9;const needMatch=likes.length&&chosen.length>=2;
for(const p of pool){if(chosen.includes(p))continue;if(!sched(chosen.concat([p])).ok)continue;
if(needMatch&&!match(p).length&&pool.some(q=>!chosen.includes(q)&&match(q).length&&sched(chosen.concat([q])).ok))continue;
const last=chosen[chosen.length-1];const d=last?Math.hypot(p.x-last.x,p.y-last.y):0;const v=base(p)-d*0.12;if(v>bv){bv=v;best=p}}
if(!best)break;chosen.push(best)}
const r=sched(chosen);const stops=r.out.map(x=>({p:x.p,tm:hm(x.at),m:match(x.p)}));
const rest=pool.filter(p=>!chosen.includes(p)).slice(0,4);
return {stops,start:r.out.length?r.out[0].at:start,finish:r.fin,rest}}
function vTrip(){if(TW||!S.trip){if(!TW)TW={step:1,likes:[],time:'half',when:'afternoon'};return tripWizard()}return tripResult()}
function tripWizard(){const w=TW;
if(w.step===1)return `<div class="pg trip"><header class="pghead"><h1>${t('trip')}</h1>${S.trip?`<span class="sp"></span><button class="lnk" data-a="tcancel">${t('close')}</button>`:''}</header>
<div class="tq"><h2>${t('q_where')}</h2><p class="mut">${t('q_where_s')}</p></div>
<div class="list">${COUNTRIES.map(([k,n,cs])=>{const cnt=PL.filter(p=>cs.includes(p.c)).length;return `<button class="pickrow${w.country===k?' on':''}" data-a="tc" data-v="${k}"><span><b>${esc(coName(k))}</b><span class="small mut">${cs.map(c=>esc(cn(c))).join(' · ')}</span></span><span class="cnt">${cnt}</span>${ic('chev',16)}</button>`}).join('')}</div></div>`;
if(w.step===2)return `<div class="pg trip"><header class="pghead"><button class="ib back" data-a="tback" aria-label="${t('back')}">${ic('chev',20)}</button><h1>${esc(coName(w.country))}</h1></header>
<div class="tq"><h2>${t('q_city')}</h2></div>
<div class="list">${CO[w.country].c.map(c=>`<button class="pickrow${w.city===c?' on':''}" data-a="tcity" data-v="${c}"><span><b>${esc(cn(c))}</b></span><span class="cnt">${PL.filter(p=>p.c===c).length}</span>${ic('chev',16)}</button>`).join('')}</div></div>`;
const cnt={};for(const p of PL.filter(p=>p.c===w.city))for(const k of p.ht)cnt[k]=(cnt[k]||0)+1;const ks=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]).slice(0,14);
return `<div class="pg trip"><header class="pghead"><button class="ib back" data-a="tback" aria-label="${t('back')}">${ic('chev',20)}</button><h1>${esc(cn(w.city))}</h1><span class="sp"></span><span class="small mut">${esc(coName(w.country))}</span></header>
<div class="tq"><h2>${t('q_time')}</h2><div class="opts">${['short','half','day'].map(k=>`<button class="opt${w.time===k?' on':''}" data-a="ttime" data-v="${k}">${t('t_'+k)}</button>`).join('')}</div></div>
<div class="tq"><h2>${t('q_when')}</h2><div class="opts">${['morning','afternoon','evening'].map(k=>`<button class="opt${w.when===k?' on':''}" data-a="twhen" data-v="${k}">${t('w_'+k)}<span>${hm(WHEN[k])}</span></button>`).join('')}</div></div>
<div class="tq"><h2>${t('q_like')}</h2><div class="toggles">${ks.map(k=>`<button class="tgl${w.likes.includes(k)?' on':''}" data-a="tlike" data-v="${k}" aria-pressed="${w.likes.includes(k)}">${esc(htl(k))}</button>`).join('')}</div></div>
<div class="pad stick"><button class="btn wide" data-a="tgo">${t('show_plan')}</button></div></div>`}
function tripResult(){const tr=S.trip;const {st}=stats();const P=tripPlan(tr,st);const all=PL.filter(p=>p.c===tr.city).length;
const sum=`<div class="tsum"><span>${t('t_'+tr.time)}</span><span>${t('w_'+tr.when)}</span>${(tr.likes||[]).map(k=>`<span>${esc(htl(k))}</span>`).join('')}</div>`;
if(!P.stops.length)return `<div class="pg trip"><header class="pghead"><h1>${esc(cn(tr.city))}</h1><span class="sp"></span><button class="lnk acc" data-a="tedit">${t('change')}</button></header>${sum}<div class="empty"><p class="mut">${t('no_fit')}</p><button class="btn" data-a="tedit">${t('change')}</button></div></div>`;
const c=tr.city;const S0=P.stops;
const route=S0.length>1?`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(S0[0].p.loc+' '+cn(c))}&destination=${encodeURIComponent(S0[S0.length-1].p.loc+' '+cn(c))}${S0.length>2?'&waypoints='+encodeURIComponent(S0.slice(1,-1).map(s=>s.p.loc+' '+cn(c)).join('|')):''}`:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(S0[0].p.loc+' '+cn(c))}`;
const allIn=S0.every(s=>S.saved.includes(s.p.id));
return `<div class="pg trip"><header class="pghead"><h1>${esc(cn(c))}</h1><span class="sp"></span><button class="lnk acc" data-a="tedit">${t('change')}</button></header>
${sum}
<div class="dayhead"><h2>${t('plan_for')}</h2><span class="mut small">${hm(P.start)}–${hm(P.finish)} · ${t('plan_sum',S0.length)} · ${t('incl_move')}</span></div>
<ol class="itin plan">${S0.map((s,i)=>{const cost=pick(s.p.p);return `<li><button data-a="open" data-v="${s.p.id}"><span class="tm">${s.tm}</span><span class="dot">${i+1}</span><span class="th">${media(s.p,160)}</span><span class="nm"><b>${esc(s.p.name)}</b><span class="small mut">${esc(pick(s.p.area))} · ~${s.p.dur} ${t('min')}</span><span class="small mut cost">${esc(cost)}</span>${s.m.length?`<span class="why">${s.m.map(k=>esc(htl(k))).join(' ')}</span>`:''}</span><span class="chev">${ic('chev',16)}</span></button><button class="swap" data-a="tswap" data-v="${s.p.id}" aria-label="${t('swap')}: ${esc(s.p.name)}" title="${t('swap')}">${ic('swap',18)}<span>${t('swap')}</span></button></li>`}).join('')}</ol>
<div class="pad acts"><button class="btn wide" data-a="tsave"${allIn?' disabled':''}>${ic(allIn?'heart':'heartO',18)}${allIn?t('plan_saved'):t('save_plan')}</button><a class="btn gh wide" href="${route}" target="_blank" rel="noopener">${ic('pin',18)}${t('c_route')}</a></div>
${P.rest.length?`<h2 class="sec">${t('also')}</h2><div class="list">${P.rest.map(p=>`<div class="li" data-a="open" data-v="${p.id}" role="button" tabindex="0"><span class="th">${media(p,160)}</span><div><b>${esc(p.name)}</b><span class="small mut">${esc(pick(p.area))} · ~${p.dur} ${t('min')} · ${t(p.slot)}</span></div></div>`).join('')}</div>`:''}
<div class="pad"><button class="lnk acc seeall" data-a="tall">${t('see_all',all)} ${ic('chev',14)}</button></div></div>`}

/* ---------- write ---------- */
let WC=null,WP=null;
function vWrite(){const c=WC||S.city;const L=PL.filter(p=>p.c===c);const wp=WP||(L[0]&&L[0].id);const mine=myNotes();const cur=PM[wp];
return `<div class="pg"><form id="wf" class="compose"><header class="pghead"><h1>${t('write')}</h1><span class="sp"></span><button class="lnk acc" type="submit">${t('postnow')}</button></header>
<div class="cmp-top"><span class="th">${cur?media(cur,200):''}</span><div><b>${t('w_t')}</b><span class="small mut">${t('w_sub')}</span></div></div>
<textarea id="wt" class="bare" maxlength="800" placeholder="${esc(t('note_ph'))}" aria-label="${esc(t('note'))}"></textarea>
<label class="frow"><span>${t('city')}</span><select id="wc">${Object.keys(CITY).map(k=>`<option value="${k}"${k===c?' selected':''}>${esc(cn(k))}</option>`).join('')}</select></label>
<label class="frow"><span>${t('place')}</span><select id="wp">${L.map(p=>`<option value="${p.id}"${p.id===wp?' selected':''}>${esc(p.name)}</option>`).join('')}<option value="new"${wp==='new'?' selected':''}>${t('newp')}</option></select></label>
<div id="wnew" class="${wp==='new'?'':'hide'}"><label class="frow"><span>${t('pname')}</span><input id="wn" maxlength="80"></label><label class="frow"><span>${t('parea')}</span><input id="wa" maxlength="60"></label></div>
<div class="frow col"><span>${t('vt')}</span><div class="toggles">${TAGS.map(g=>`<label><input type="checkbox" name="wtag" value="${g}"><span>${t(g)}</span></label>`).join('')}</div></div>
<label class="frow file"><span>${t('rc')}<small>${t('rc_h')}</small></span><span class="fbtn" id="wrn">${t('choose')}</span><input type="file" id="wr" accept="image/*" class="vh"></label>
<div class="pad"><button class="btn wide">${t('post')}</button></div></form>
<h2 class="sec">${t('notes')}<span class="mut">${mine.length}</span></h2>
<div class="list">${mine.slice(0,10).map(noteRow).join('')||`<p class="emptyline">${t('no_notes')}</p>`}</div></div>`}
function noteRow(r){const isNew=String(r.pid).startsWith('new:');const p=PM[r.pid];
return `<div class="li"${p?` data-a="open" data-v="${p.id}" role="button" tabindex="0"`:''}><span class="th">${p?media(p,160):''}</span><div><b>${esc(isNew?r.newName:(p||{}).name||'')}</b><p>${esc(r.text)}</p><span class="small mut">${new Date(r.ts).toLocaleDateString(S.lang)}${r.receipt?' · '+t('receipt'):''}${isNew?' · '+t('pend'):''}</span></div></div>`}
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
const sw=`<div class="vmsw" role="tablist">${[['sched','list'],['map','map']].map(([k,i])=>`<button class="${CV===k?'on':''}" data-a="cv" data-v="${k}" aria-label="${t(k)}" title="${t(k)}">${ic(i,18)}</button>`).join('')}</div>`;
const src=`<nav class="tabrow scrollx"><button class="tx${!tour?' on':''}" data-a="csrc" data-v="saved">${t('mysaves')} <span class="mut">${saved.length}</span></button>${TOURZ.map(x=>`<button class="tx${tour&&tour.id===x.id?' on':''}" data-a="csrc" data-v="${x.id}">${esc(pick(x.n))}</button>`).join('')}</nav>`;
let c,stops,ai=null,sub,cityrow='';
if(tour){c='seoul';let [h,m]=tour.at.split(':').map(Number),at=h*60+m;stops=tour.ids.map(id=>PM[id]).filter(Boolean).map(p=>{const tm=String(Math.floor(at/60)%24).padStart(2,'0')+':'+String(at%60).padStart(2,'0');at+=p.dur+15;return {p,tm}});sub=`${t('tour_l')} · ${esc(pick(tour.note))}`}
else{if(!saved.length)return `<div class="pg"><header class="pghead"><h1>${t('course')}</h1></header>${src}<div class="empty">${ic('heartO',40)}<h2>${t('c_t')}</h2><p class="mut">${t('c_empty')}</p><a class="btn" href="#trip">${t('show_plan')}</a></div>${ads()}</div>`;
c=cities.includes(CC)?CC:cities[0];const L=saved.filter(p=>p.c===c);ai=AIC[c+':'+S.lang];
if(ai)stops=ai.stops.map(s=>({p:PM[s.id],tm:s.time,note:s.note})).filter(s=>s.p&&s.p.c===c);
else{L.sort((a,b)=>SLOTS.indexOf(a.slot)-SLOTS.indexOf(b.slot)||a.x-b.x);let mins=0;stops=L.map(p=>{let [h,m]=SLOT_T[p.slot].split(':').map(Number);let at=h*60+m;if(at<mins)at=mins;mins=at+p.dur+30;return {p,tm:String(Math.floor(at/60)%24).padStart(2,'0')+':'+String(at%60).padStart(2,'0')}})}
sub=ai?esc(ai.summary||t('ai_found')):t('c_auto');
if(cities.length>1)cityrow=`<nav class="tabrow scrollx sm">${cities.map(k=>`<button class="tx${k===c?' on':''}" data-a="cc" data-v="${k}">${esc(cn(k))}</button>`).join('')}</nav>`}
CSTOPS=stops.map(x=>x.p);CCITY=c;
const route=stops.length>1?`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(stops[0].p.loc+' '+cn(c))}&destination=${encodeURIComponent(stops[stops.length-1].p.loc+' '+cn(c))}${stops.length>2?'&waypoints='+encodeURIComponent(stops.slice(1,-1).map(s=>s.p.loc+' '+cn(c)).join('|')):''}`:'';
const allSaved=tour&&tour.ids.every(id=>S.saved.includes(id));
const total=stops.reduce((n,s)=>n+s.p.dur,0);
return `<div class="pg"><header class="pghead"><h1>${t('course')}</h1><span class="sp"></span>${sw}</header>
${src}${cityrow}
<div class="dayhead"><h2>${tour?esc(pick(tour.n)):esc(cn(c))}</h2><span class="mut small">${stops.length} ${t('stops')} · ~${Math.round(total/6)/10}h</span><p class="small mut">${CV==='map'?t('order'):sub}</p></div>
${CV==='map'?'<div class="cmapbox"><svg id="cmap"></svg></div>':''}
<ol class="itin">${stops.map((s,i)=>`<li><button data-a="open" data-v="${s.p.id}"><span class="tm">${esc(s.tm)}</span><span class="dot">${i+1}</span><span class="th">${media(s.p,160)}</span><span class="nm"><b>${esc(s.p.name)}</b><span class="small mut">${esc(pick(s.p.area))} · ${t(s.p.cat)} · ~${s.p.dur} ${t('min')}</span>${s.note?`<span class="small">${esc(s.note)}</span>`:''}</span><span class="chev">${ic('chev',16)}</span></button></li>`).join('')}</ol>
<div class="pad acts">${route?`<a class="btn wide" href="${route}" target="_blank" rel="noopener">${ic('pin',18)}${t('c_route')}</a>`:''}${tour?`<button class="btn gh wide" data-a="saveall" data-v="${tour.id}"${allSaved?' disabled':''}>${ic(allSaved?'heart':'heartO',16)}${allSaved?t('saved'):t('saveall')}</button>`:`<div class="row center"><button class="lnk ai" data-a="aicourse" data-v="${c}">${ic('spark',14)} ${t('c_ai')}</button>${ai?`<button class="lnk" data-a="aiclear" data-v="${c}">${t('clear')}</button>`:''}</div>`}</div>
${ads()}</div>`}
function ads(){return `<div class="adline"><span class="small mut">${t('ad')}</span>${ADS.map(a=>`<div><b>${t(a.k)}</b><span class="small mut">${a.p} · ${t('sample_ad')}</span></div>`).join('')}</div>`}

/* ---------- me ---------- */
let MT='saved';
function vMe(){const mine=myNotes();const rcN=mine.filter(r=>r.receipt).length;const nm=S.name||(ME&&ME.name)||t('traveler');
const B=[['b_first',mine.length>=1],['b_guide',mine.length>=5],['b_rc',rcN>=3],['b_cur',S.saved.length>=10]];
const saved=S.saved.map(id=>PM[id]).filter(Boolean);const pts=S.joined?S.points:0;
const status=!S.joined?t('guest_m'):DB&&UID?t('sync_on'):t('sync_off');
const tabs=[['saved','grid'],['notes','chat'],['badges','spark'],['hist','clock']];
let body;
if(MT==='notes')body=`<div class="list">${mine.map(noteRow).join('')||`<div class="empty sm"><p class="mut">${t('no_notes')}</p><a class="btn" href="#write">${t('write')}</a></div>`}</div>`;
else if(MT==='badges')body=`<div class="list">${B.map(([k,on])=>`<div class="li bdrow${on?'':' off'}"><span class="bico">${ic('spark',20)}</span><div><b>${t(k)}</b><span class="small mut">${on?'✓':t('locked_b')}</span></div></div>`).join('')}</div>`;
else if(MT==='hist')body=`<div class="list">${S.hist.slice(0,30).map(h=>`<div class="li hrow"><div><b>${t(h.k)}</b><span class="small mut">${new Date(h.ts).toLocaleDateString(S.lang)}</span></div><span class="amt${h.n>0?' up':''}">${h.n>0?'+':''}${h.n}P</span></div>`).join('')||`<p class="emptyline">—</p>`}</div>`;
else{const {st}=stats();body=saved.length?`<div class="tiles">${saved.map(p=>tile(p,st)).join('')}</div>`:`<div class="empty sm">${ic('heartO',32)}<p class="mut">${t('c_empty')}</p><a class="btn" href="#explore">${t('explore')}</a></div>`}
return `<div class="pg"><header class="pghead"><h1>${esc(nm)}</h1><span class="sp"></span><button class="ib" data-a="settings" aria-label="${t('set')}">${ic('gear',22)}</button></header>
<div class="prof"><span class="avatar">${esc(nm.slice(0,1).toUpperCase())}</span><div class="stats">
<button data-a="buy"><b>${pts}</b><span>${t('bal')}</span></button><button data-a="mt" data-v="notes"><b>${mine.length}</b><span>${t('notes')}</span></button><button data-a="mt" data-v="saved"><b>${saved.length}</b><span>${t('saved')}</span></button></div></div>
<div class="bio"><span>${status}</span>${S.home?`<span>${ic('pin',13)} ${esc(cn(S.home))}</span>`:''}${S.plan.unlock==='pass'&&S.pass>Date.now()?`<span class="acc">${t('pass_on')}</span>`:''}</div>
<div class="pad two-b">${!S.joined?`<button class="btn" data-a="join">${t('join')}</button>`:`<button class="btn" data-a="buy">${t('buy')}</button>`}<a class="btn gh" href="#write">${t('write')} +2P</a></div>
${Backend.configured&&!UID?`<div class="pad"><button class="btn gh wide" data-a="signin">${t('google_in')}</button></div>`:''}
<nav class="mtabs">${tabs.map(([k,i])=>`<button class="${MT===k?'on':''}" data-a="mt" data-v="${k}" aria-label="${t(k)}" title="${t(k)}">${ic(i,22)}</button>`).join('')}</nav>
${body}</div>`}
function sSettings(){return `<div class="sh set"><div class="row" style="justify-content:space-between"><h2>${t('set')}</h2><button class="x" style="position:static" data-a="close" aria-label="${t('close')}">${ic('x')}</button></div>
<div class="grp"><span class="gl">${t('lang')}</span><div class="seg wrap">${LANGS.map(l=>`<button class="${l===S.lang?'on':''}" data-a="lang" data-v="${l}">${LNAME[l]}</button>`).join('')}</div></div>
<div class="grp"><span class="gl">${t('home')}</span><select id="home"><option value="">${t('none')}</option>${Object.keys(CITY).map(k=>`<option value="${k}"${S.home===k?' selected':''}>${esc(cn(k))}</option>`).join('')}</select><span class="small mut">${t('home_h')}</span></div>
<div class="grp"><span class="gl">${t('lay')}</span><div class="seg">${[['feed','A'],['map','B'],['grid','C']].map(([k,l])=>`<button class="${S.plan.layout===k?'on':''}" data-a="plan" data-v="layout:${k}">${l} · ${t(k)}</button>`).join('')}</div></div>
<div class="grp"><span class="gl">${t('um')}</span><div class="seg wrap">${[['points','um_p'],['pass','um_s'],['delay','um_d']].map(([k,l])=>`<button class="${S.plan.unlock===k?'on':''}" data-a="plan" data-v="unlock:${k}">${t(l)}</button>`).join('')}</div></div>
<div class="grp">${Backend.configured?(UID?`<button class="btn gh wide" data-a="signout">${t('signout')}</button>`:`<button class="btn gh wide" data-a="signin">${t('google_in')}</button>`):''}<button class="lnk danger" data-a="reset">${t('reset')}</button></div></div>`}

/* ---------- onboarding ---------- */
function onb(){const o=document.getElementById('onb');if(S.onb){o.innerHTML='';return}const nm=ME&&ME.name;const p=PM.naksan;
o.innerHTML=`<div class="onb"><div class="onb-bg">${media(p,1200,true,true)}</div><div class="onb-b"><a class="logo">${LOGO}${BR()}</a><h1>${t('tag')}</h1><p>${t('o_t')}</p><ol>${['o_1','o_2','o_3'].map(k=>`<li>${t(k)}</li>`).join('')}</ol><select class="in" aria-label="${t('lang')}" id="onblang">${LANGS.map(l=>`<option value="${l}"${l===S.lang?' selected':''}>${LNAME[l]}</option>`).join('')}</select>${nm?'':`<input class="in" id="nick" maxlength="24" placeholder="${esc(t('nick'))}" value="${esc(S.name)}">`}${Backend.configured&&!UID?`<button class="btn wide" data-a="signin">${t('google_in')}</button>`:''}<button class="btn wide${Backend.configured&&!UID?' gh':''}" data-a="start">${nm?t('as',esc(nm))+' · 10P':t('start')}</button><button class="lnk" data-a="guest">${t('guest')}</button></div></div>`}
function joinNow(){if(S.joined)return;S.joined=true;S.onb=true;addPts(10,'h_join')}

/* ---------- AI ---------- */
async function askJSON(prompt){if(AI.json){return await AI.json(prompt,{modelTier:'quick'})}const r=await AI(prompt,{modelTier:'quick'});const m=(r.text||'').match(/\{[\s\S]*\}/);return JSON.parse(m?m[0]:'{}')}
async function aiSearch(){const q=(Q||'').trim();if(!q||!AI)return;toast(t('ai_busy'));const list=PL.map(p=>`${p.id}|${p.name}|${p.c}|${p.area[1]}|${p.cat}|${p.slot}|${p.tags.join(',')}|${p.en[0]}`).join('\n');
try{const r=await askJSON(`You recommend hidden local places from a fixed list for a traveller. Request: "${q}". Prefer the city "${S.city}" unless the request names another. Return JSON only: {"ids":[up to 5 ids from the list, best first],"why":"one or two sentences in ${LNAME[S.lang]} explaining the picks"}.\nList (id|name|city|area|category|best time|tags|summary):\n${list}`);const ids=(Array.isArray(r.ids)?r.ids:[]).filter(id=>PM[id]);if(!ids.length){toast(t('nores'));return}AIIDS=ids;AIWHY=String(r.why||'');Q='';SO=false;VM='grid';render()}catch(e){toast(t('ai_err'))}}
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
let lastTap={id:null,t:0};
function toggleSave(v){const i=S.saved.indexOf(v);if(i<0)S.saved.push(v);else S.saved.splice(i,1);save();if(DB&&UID){REM.save[UID]={pids:S.saved.slice()};pushDoc('saves/'+UID,{pids:S.saved.slice()})}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;
if(drag.moved&&b.closest('.scrollx')){e.preventDefault();return}
if(a==='go'){e.preventDefault();location.hash=v;return}
if(a==='tc'){TW.country=v;const cs=CO[v].c;if(cs.length===1){TW.city=cs[0];TW.step=3}else TW.step=2;TW.likes=[];render();window.scrollTo(0,0);return}
if(a==='tcity'){TW.city=v;TW.step=3;TW.likes=[];render();window.scrollTo(0,0);return}
if(a==='tback'){TW.step=TW.step===3&&CO[TW.country].c.length>1?2:1;render();return}
if(a==='tcancel'){TW=null;render();return}
if(a==='ttime'){TW.time=v;render();return}
if(a==='twhen'){TW.when=v;render();return}
if(a==='tlike'){const i=TW.likes.indexOf(v);if(i>=0)TW.likes.splice(i,1);else{if(TW.likes.length>=3)TW.likes.shift();TW.likes.push(v)}render();return}
if(a==='tgo'){S.trip={country:TW.country,city:TW.city,time:TW.time,when:TW.when,likes:TW.likes.slice(),skip:[]};S.city=TW.city;S.cat='all';S.tag='';TW=null;save();render();window.scrollTo(0,0);return}
if(a==='tedit'){TW=Object.assign({},S.trip,{step:3,likes:(S.trip.likes||[]).slice()});render();window.scrollTo(0,0);return}
if(a==='tswap'){S.trip.skip=(S.trip.skip||[]).concat([v]);save();render();return}
if(a==='tsave'){const {st}=stats();const P=tripPlan(S.trip,st);for(const x of P.stops)if(!S.saved.includes(x.p.id))S.saved.push(x.p.id);save();if(DB&&UID){REM.save[UID]={pids:S.saved.slice()};pushDoc('saves/'+UID,{pids:S.saved.slice()})}
AIC[S.trip.city+':'+S.lang]={summary:t('fromtrip'),stops:P.stops.map(x=>({id:x.p.id,time:x.tm,note:''}))};CC=S.trip.city;CSRC='saved';CV='sched';toast(t('plan_saved'));location.hash='course';return}
if(a==='tall'){S.city=S.trip.city;S.cat='all';S.tag='';Q='';SO=false;save();location.hash='explore';return}
if(a==='open'){openSheet('place',v);return}
if(a==='dbl'){const now=Date.now();if(lastTap.id===v&&now-lastTap.t<320){if(!S.saved.includes(v)){toggleSave(v);setSaved(v)}burst(b);lastTap={id:null,t:0}}else lastTap={id:v,t:now};return}
if(a==='close'){closeSheet();return}
if(a==='cities'){openSheet('cities');return}
if(a==='srch'){SO=true;render();return}
if(a==='srchx'){SO=false;render();return}
if(a==='share'){const url=location.origin+location.pathname+'#explore';const p=PM[v];const txt2=p?p.name+' · '+cn(p.c)+'\n'+url:url;(navigator.clipboard?navigator.clipboard.writeText(txt2):Promise.reject()).then(()=>toast(t('copied'))).catch(()=>toast(url));return}
if(a==='city'){S.city=v;Q='';SO=false;AIIDS=null;CUR=null;save();if(SHEET&&SHEET.kind==='cities')closeSheet();render();const f=document.getElementById('feed');if(f)f.scrollTop=0;return}
if(a==='cat'){S.cat=v;AIIDS=null;save();render();const f=document.getElementById('feed');if(f)f.scrollTop=0;return}
if(a==='tag'){S.tag=S.tag===v?'':v;AIIDS=null;if(SO&&!Q){SO=false}save();render();const f=document.getElementById('feed');if(f)f.scrollTop=0;return}
if(a==='ht'){S.tag=v;S.city=b.dataset.c||S.city;Q='';SO=false;AIIDS=null;save();closeSheet();if(view()!=='explore')location.hash='explore';render();const f=document.getElementById('feed');if(f)f.scrollTop=0;window.scrollTo(0,0);return}
if(a==='vm'){VM=v;Q='';SO=false;render();return}
if(a==='sort'){S.sort=v;save();render();return}
if(a==='clear'){Q='';SO=false;AIIDS=null;S.cat='all';S.tag='';save();render();return}
if(a==='lang'){S.lang=v;LI=LANGS.indexOf(v);save();if(SHEET&&SHEET.kind==='lang')closeSheet();render();return}
if(a==='langs'){openSheet('lang');return}
if(a==='save'){toggleSave(v);if(view()==='explore'&&!SHEET){setSaved(v);shell();return}render();return}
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
if(a==='reset'){try{localStorage.removeItem(KEY)}catch(x){}S=Object.assign({},DEF,{lang:S.lang,hist:[],unlocked:{},saved:[],helped:[],mine:[],plan:{layout:'grid',unlock:'points'},trip:null,uiv:2});VM='grid';TW=null;save();closeSheet();render();return}
if(a==='cc'){CC=v;render();return}
if(a==='cv'){CV=v;render();return}
if(a==='mt'){MT=v;render();return}
if(a==='settings'){openSheet('settings');return}
if(a==='csrc'){CSRC=v;render();return}
if(a==='tour'){CSRC=v;closeSheet();location.hash='course';render();return}
if(a==='saveall'){const tr=TOURZ.find(x=>x.id===v);if(tr){for(const id of tr.ids)if(!S.saved.includes(id))S.saved.push(id);save();if(DB&&UID){REM.save[UID]={pids:S.saved.slice()};pushDoc('saves/'+UID,{pids:S.saved.slice()})}toast(t('saved'))}render();return}
if(a==='aicourse'){aiCourse(v);return}
if(a==='aiclear'){delete AIC[v+':'+S.lang];render();return}
if(a==='aisearch'){aiSearch();return}
if(a==='trp'){trPlace(v);return}
if(a==='trr'){trRev(v);return}
});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target;if(f.dataset.q){const i=f.querySelector('.qin');Q=i.value.trim();AIIDS=null;render();focusQ();return}if(f.id==='wf'){submitWrite();return}if(f.id==='askf'){const q=document.getElementById('askq').value.trim();if(q&&AI)ask(f.dataset.v,q)}});
function focusQ(){const qs=[...document.querySelectorAll('.qin')].filter(i=>i.offsetParent!==null);const q=qs[0];if(q){q.focus();const n=q.value.length;try{q.setSelectionRange(n,n)}catch(x){}}}
let qt;document.addEventListener('input',e=>{if(!e.target.classList||!e.target.classList.contains('qin')||e.isComposing)return;const v=e.target.value;clearTimeout(qt);qt=setTimeout(()=>{Q=v.trim();AIIDS=null;if(!Q)SO=true;render();focusQ()},v?300:0)});
document.addEventListener('compositionend',e=>{if(e.target.classList&&e.target.classList.contains('qin'))e.target.dispatchEvent(new Event('input',{bubbles:true}))});
document.addEventListener('change',e=>{const id=e.target.id;if(id==='onblang'){S.lang=e.target.value;LI=LANGS.indexOf(S.lang);save();render();return}if(id==='wc'){WC=e.target.value;WP=null;render()}else if(id==='wp'){WP=e.target.value;document.getElementById('wnew').classList.toggle('hide',WP!=='new')}else if(id==='wr'){const f=e.target.files[0];const n=document.getElementById('wrn');if(n){n.textContent=f?f.name:t('choose');n.classList.toggle('on',!!f)}}else if(id==='home'){S.home=e.target.value;save();if(DB&&UID&&REM.rev[UID]){const items=REM.rev[UID].items||[];pushDoc('reviews/'+UID,{home:S.home,items})}render()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(SHEET)closeSheet();else if(SO){SO=false;render()}}
const f=document.getElementById('feed');if(f&&!SHEET&&view()==='explore'&&!(e.target.closest&&e.target.closest('input,textarea,select'))&&(e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='j'||e.key==='k')){e.preventDefault();f.scrollBy({top:(e.key==='ArrowDown'||e.key==='j'?1:-1)*f.clientHeight,behavior:'smooth'})}});
window.addEventListener('hashchange',()=>{window.scrollTo(0,0);SO=false;render()});
/* chip rows: drag with the mouse and scroll with the wheel on a computer */
const drag={el:null,x:0,sl:0,moved:false};
document.addEventListener('pointerdown',e=>{const s=e.target.closest&&e.target.closest('.scrollx');if(!s||e.pointerType!=='mouse')return;drag.el=s;drag.x=e.clientX;drag.sl=s.scrollLeft;drag.moved=false});
document.addEventListener('pointermove',e=>{if(!drag.el)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>4){drag.moved=true;drag.el.scrollLeft=drag.sl-dx;drag.el.classList.add('dragging')}});
document.addEventListener('pointerup',()=>{if(drag.el)drag.el.classList.remove('dragging');drag.el=null;setTimeout(()=>{drag.moved=false},0)});
document.addEventListener('wheel',e=>{const s=e.target.closest&&e.target.closest('.scrollx');if(!s||Math.abs(e.deltaY)<=Math.abs(e.deltaX)||s.scrollWidth<=s.clientWidth)return;s.scrollLeft+=e.deltaY;e.preventDefault()},{passive:false});

/* ---------- boot ---------- */
function soft(){const a=document.activeElement;if(a&&(a.tagName==='TEXTAREA'||a.tagName==='SELECT'||(a.tagName==='INPUT'&&!['checkbox','file'].includes(a.type))))return;render()}
async function boot(){render();let B={};try{B=await Backend.init()}catch(e){B={}}USER=B.USER||null;DB=B.DB||null;AI=B.AI||null;PDB=B.PUBLIC_DB||null;if(AI)document.body.classList.add('has-ai');
if(USER){try{ME=await USER.me()}catch(e){}}
if(USER&&DB){try{UID=await USER.id()}catch(e){UID=null}}
const SRC=DB||PDB;let tm=null;
const sub=(col,key)=>SRC.collection(col).onSnapshot(snap=>{const o={};for(const doc of snap.docs){const v=doc.data();if(v&&typeof v==='object')o[doc.id]=v}REM[key]=o;if(!snap.metadata.fromCache&&NET==='wait'){NET='ok';clearTimeout(tm)}soft()},()=>{NET='err';clearTimeout(tm);render()});
if(SRC){NET='wait';tm=setTimeout(()=>{if(NET==='wait'){NET='err';toast(t('offline'));render()}},10000);sub('reviews','rev');sub('helpful','help');sub('saves','save')}
if(DB&&UID){
try{const st=await DB.collection('data/users/'+UID).doc('state').get();if(st.exists){const r=st.data()||{};for(const k of ['points','hist','unlocked','saved','helped','previews','plan','pass','joined','onb','name','home'])if(r[k]!=null)S[k]=r[k];VM=({cards:'feed',list:'grid'})[S.plan.layout]||S.plan.layout||'feed';try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}else if(S.joined)pushState()}catch(e){}
if(S.mine.length){/* carry notes written before sign-in */const items=((REM.rev[UID]&&REM.rev[UID].items)||[]).concat(S.mine).slice(-200);REM.rev[UID]={home:S.home,items};pushDoc('reviews/'+UID,{home:S.home,items}).then(ok=>{if(ok){S.mine=[];save()}})}
if(S.saved.length)pushDoc('saves/'+UID,{pids:S.saved.slice()});
}
render()}
boot();
}
