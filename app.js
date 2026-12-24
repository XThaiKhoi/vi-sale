{
const $=id=>document.getElementById(id),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NF=new Intl.NumberFormat('vi-VN'),fmt=n=>NF.format(Math.round(n))+'đ';
const num=s=>Number(String(s).replace(/\D/g,''))||0;
/* "1.500" và "1.234,5" là cách viết kiểu Việt Nam, "99.5" vẫn hiểu là chín mươi chín rưỡi. */
const dec=s=>{s=String(s).replace(/[^\d.,]/g,'');if(/^\d{1,3}(\.\d{3})+(,\d*)?$/.test(s))s=s.replace(/\./g,'');else if(/^\d{1,3}(,\d{3})+\.\d*$/.test(s))s=s.replace(/,/g,'');return parseFloat(s.replace(',','.'))||0};
/* Đọc số tiền được dán vào: "45.000,00", "45k", "1,5 triệu". */
const money=t=>{t=String(t).toLowerCase().trim();const m=t.match(/(\d[\d.,]*)\s*(?:(k|nghìn|ngàn|ng|triệu|tr|m)(\d{1,3})?(?![a-zà-ỹ\d]))?/);if(!m)return 0;return m[2]?(dec(m[1])+(m[3]?+('0.'+m[3]):0))*(/^(tr|m)/.test(m[2])?1e6:1e3):num(m[1].replace(/[.,]\d{1,2}$/,''))};
/* Chỗ hẹp: từ một tỷ trở lên thì viết gọn. */
const brief=n=>n>=1e9?(n/1e9).toLocaleString('vi-VN',{maximumFractionDigits:2})+' tỷ':fmt(n);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>iso(new Date());
const plus=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return iso(d)};
const dm=s=>pad(parse(s).getDate())+'/'+pad(parse(s).getMonth()+1);
const dmy=s=>dm(s)+'/'+s.slice(0,4);
const plain=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').trim();
/* So khớp từ đầu chữ, tên ngắn thì khớp nguyên chữ: "be" không được khớp "beauty" hay "member". */
const wordy=s=>' '+plain(s).replace(/[^a-z0-9]+/g,' ').trim()+' ',inWords=(h,q)=>{const w=wordy(q).trim();return !!w&&(wordy(h).includes(' '+w+(w.length<4?' ':''))||w==='be'&&/ be(food|bike|car|delivery|ride) /.test(wordy(h)))};
const okUrl=u=>/^https:\/\//.test(u||'');
const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&iso(parse(s))===s;
const WD=['Chủ nhật','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'];

/* ---------- Dữ liệu trên máy ---------- */
/* Phải giống VERSION trong sw.js và data-ban trong index.html. */
const APP='v7';
/* Mở app đúng lúc đang lên bản mới có thể trộn trang cũ với mã mới. Gặp vậy thì tải lại một lần. */
let again=false;
if(document.documentElement.dataset.ban!==APP&&!self.PREVIEW_DEALS)try{if(sessionStorage.getItem('visale-lech')!==APP){sessionStorage.setItem('visale-lech',APP);again=true}}catch(e){}
if(again){location.reload();throw Error('Đang tải lại cho khớp bản '+APP)}
const LS='visale-data-v1',LD='visale-deals-v1';
const blank=()=>({expenses:[],groups:[],inc:null,rate:0,wallets:[{id:'chinh',name:'Ví chính',open:0}],moves:[],lastW:'chinh',budgets:{},profile:[],follow:[],sent:[],onlyMine:false,skin:null,noFresh:false,funds:[],rules:[],since:null,later:null,ver:null,t:0,lastBackup:null,changes:0});
let S=blank(),storeOK=true,toastT,undoFn;
let broken=false;
/* Dữ liệu hỏng thì cất nguyên bản sang khoá khác rồi mới dùng sổ trống, để không bao giờ ghi đè mất. */
const tidy=j=>{const o={...blank(),...j},amt=x=>Number.isFinite(x.amt);
 for(const k of['expenses','groups','moves','funds','rules','profile','follow','sent'])if(!Array.isArray(o[k]))o[k]=[];if(!o.budgets||typeof o.budgets!=='object')o.budgets={};
 o.expenses=o.expenses.filter(x=>x&&x.id&&isDate(x.date)&&amt(x));o.moves=o.moves.filter(x=>x&&x.id&&isDate(x.date)&&amt(x));if(Array.isArray(o.inc))o.inc=o.inc.filter(x=>x&&x.id&&/^\d{4}-\d{2}$/.test(x.from)&&amt(x));
 o.rules=o.rules.filter(x=>x&&x.id&&x.fund&&x.pct>0);o.funds=o.funds.filter(f=>f&&f.id&&f.name&&Array.isArray(f.log));o.funds.forEach(f=>f.log=f.log.filter(x=>x&&x.id&&isDate(x.date)&&amt(x)));
 o.groups=o.groups.filter(g=>g&&g.id&&Array.isArray(g.members)&&Array.isArray(g.bills)&&Array.isArray(g.pays));o.groups.forEach(g=>g.bills=g.bills.filter(b=>b&&b.id&&isDate(b.date)&&amt(b)&&(b.mode==='amt'||Array.isArray(b.who))));o.wallets=(Array.isArray(o.wallets)?o.wallets:[]).filter(w=>w&&w.id&&w.name&&Number.isFinite(w.open));
 if(!o.wallets.some(w=>w.id==='chinh'))o.wallets.unshift(blank().wallets[0]);
 if(!Array.isArray(o.inc)){const m=fromMonths(o.incomes);o.inc=m.list;o.rate=m.rate}return o};
const read=raw=>{const j=JSON.parse(raw);if(!j||typeof j!=='object'||Array.isArray(j))throw 0;return tidy(j)};
let raw0=null,lastT=0;
const load=()=>{let raw;try{raw=localStorage.getItem(LS)}catch(e){storeOK=false;return}raw0=raw;if(!raw){S=tidy({});return}
 try{S=read(raw);lastT=Math.max(lastT,S.t||0)}catch(e){broken=true;S=tidy({});try{if(!Object.keys(localStorage).some(k=>k.startsWith(LS+'-loi-')&&localStorage.getItem(k)===raw))localStorage.setItem(LS+'-loi-'+Date.now(),raw)}catch(x){}}};
/* Bản cũ lưu mỗi tháng một bộ số trong S.incomes. Đổi sang từng khoản, giữ nguyên tổng của mọi tháng. S.incomes được để lại làm bản dự phòng. */
function fromMonths(inc){const out=[],ms=Object.keys(inc||{}).filter(k=>/^\d{4}-\d{2}$/.test(k)&&inc[k]).sort(),n=v=>Math.max(0,Number(v)||0);let rate=0;
 for(const kind of['fixed','aside']){let last=null;for(const m of ms){const v=Math.round(n(inc[m][kind]));if(last&&last.amt===v)continue;if(last)last.to=m;last=v?{id:`cu-${kind}-${m}`,kind,from:m,to:null,amt:v}:null;if(last)out.push(last)}}
 for(const m of ms){const x=inc[m],usd=n(x.usd),r=n(x.rate);if(r)rate=r;if(usd&&r)out.push({id:'cu-usd-'+m,kind:'usd',from:m,usd,rate:r,amt:Math.round(usd*r)});if(n(x.other))out.push({id:'cu-other-'+m,kind:'other',from:m,amt:Math.round(n(x.other))})}
 return{list:out,rate}}
/* S.t luôn tăng, để biết bản nào mới hơn giữa bộ nhớ chính và kho dự phòng. */
const save=()=>{S.t=lastT=Math.max(Date.now(),lastT+1);const raw=JSON.stringify(S);self.KHO?.keep(raw,APP);try{localStorage.setItem(LS,raw);storeOK=true}catch(e){storeOK=false;toast('Máy không cho lưu dữ liệu. Hãy xuất file sao lưu ngay.')}};
/* Đã có thay đổi mới thì nút Hoàn tác của lần trước không còn đúng nữa. */
const change=()=>{S.changes++;undoFn=null;$('toast').lastChild.hidden=true;save()};
load();

function toast(t,undo){if(undo&&!storeOK)return;const el=$('toast');el.firstChild.textContent=t;undoFn=undo;el.lastChild.hidden=!undo;el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),undo?6000:3500)}
$('toast').lastChild.onclick=()=>{const f=undoFn;undoFn=null;$('toast').classList.remove('on');f?.()};

const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- Chuyển động ---------- */
const calm=matchMedia('(prefers-reduced-motion:reduce)');
/* Chỉ dùng transform và opacity để điện thoại vẽ mượt. */
const anim=(el,frames,ms=240,o={})=>el&&!calm.matches&&!document.hidden&&el.animate?el.animate(frames,{duration:ms,easing:'cubic-bezier(.2,.8,.2,1)',...o}):null;
const slide=(el,dir)=>anim(el,[{opacity:.4,transform:`translateX(${dir*18}px)`},{opacity:1,transform:'none'}],240);
/* Dòng bị xoá co lại rồi mới vẽ lại danh sách. */
const fold=async li=>{if(!li)return;li.inert=true;li.style.overflow='hidden';const a=anim(li,[{height:li.offsetHeight+'px',opacity:1},{height:0,opacity:0}],180,{fill:'forwards'});if(a)try{await a.finished}catch(e){}};
/* Thanh và hình chạy từ mức cũ đến mức mới. */
const levels=new Map();
const grow=(el,key,to,axis='X')=>{const from=levels.get(key)??0;levels.set(key,to);if(!el||from===to||!to)return;anim(el,[{transform:`scale${axis}(${from/to})`},{transform:'none'}],560)};

/* ---------- Giao diện ---------- */
const skinOf=()=>SKINS[S.skin]?S.skin:self.SKIN0||'goc';
let skin=null,sid=0;
const pic=svg=>svg.replaceAll('ID','g'+(++sid));
const tint=c=>SKINS[skin]?.cc?.[c.a||c.k]?.[0]||c.c;
const THEME=[...document.querySelectorAll('meta[name=theme-color]')],THEME0=THEME.map(m=>m.content);
function setSkin(k){skin=k;const s=SKINS[k],d=document.documentElement;d.dataset.skin=k;d.toggleAttribute('data-art',!!s.art);
 THEME.forEach((m,i)=>m.content=s.sky?s.sky[i]:THEME0[i]);$$('.scene').forEach(x=>x.innerHTML=s.art?pic(s[x.dataset.sc]):'');if(S.skin)try{localStorage.setItem('visale-skin',k)}catch(e){}}
function drawSkins(){$('skins').innerHTML=Object.entries(SKINS).map(([k,s])=>`<button type="button" data-k="${k}" aria-pressed="${k===skin}"><span class="shot">${pic(s.big)}</span><span>${s.n}</span></button>`).join('')}
$('skins').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.k===skin)return;S.skin=b.dataset.k;save();
 const swap=()=>{setSkin(S.skin);$$('#skins button').forEach(x=>x.setAttribute('aria-pressed',x===b));drawSpend();catChips()};
 document.startViewTransition&&!calm.matches?document.startViewTransition(swap):swap()};

/* ---------- Tab ---------- */
const TABS=['spend','sale','find','me'];
function go(v){const was=document.body.dataset.view;document.body.dataset.view=v;document.body.dataset.view=v;$$('[data-v]').forEach(x=>x.hidden=x.dataset.v!==v);
 $$('#nav button').forEach(b=>b.dataset.go===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 scrollTo(0,0);({spend:drawSpend,sale:drawSale,find:drawFind,me:drawMe})[v]();if(v==='spend'&&document.body.dataset.seg==='split')drawSplit();if(v!==was)slide(document.querySelector(`[data-v=${v}]`),TABS.indexOf(v)>TABS.indexOf(was)?1:-1)}
$('nav').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.go)};

/* ---------- Chi tiêu ---------- */
const IC={an:'<path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 2-3 4-3 7h3v11"/>',di:'<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h6l-3-8H9M14 6h3l1 11"/>',ms:'<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>',gt:'<path d="M4 8a2 2 0 0 0 0 4v4h16v-4a2 2 0 0 1 0-4V4H4zM10 4v12"/>',kc:'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',tk:'<path d="M5 11a7 6 0 0 1 13-2h2v5h-2a7 7 0 0 1-3 3v3h-3v-2h-2v2H7v-3a6 6 0 0 1-2-6zM15 11h.01"/>',kh:'<circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>'};
const CATS=[{k:'an',n:'Ăn uống',c:'#ff5b4a'},{k:'di',n:'Đi lại',c:'#2f9bff'},{k:'ms',n:'Mua sắm',c:'#a855f7'},{k:'gt',n:'Giải trí',c:'#ff9f1c'},{k:'kc',n:'Quỹ khẩn cấp',c:'#0ea5a4'},{k:'tk',n:'Tiết kiệm',c:'#16a34a'},{k:'kh',n:'Khác',c:'#8b8aa0'}];
const METHODS=['QR ngân hàng','Thẻ','Chuyển khoản','Tiền mặt','Ví điện tử'];
const catOf=k=>CATS.find(c=>c.k===k)||CATS[6];
const dot=(c,lg)=>`<span class="dot${lg?' lg':''}" style="background:${tint(c)}"><svg viewBox="0 0 24 24">${IC[c.k]}</svg></span>`;
const monthOf=s=>s.slice(0,7);
let cur=monthOf(today()),editing=false,editId=null,cat='an';
const shift=(m,n)=>{const[y,mm]=m.split('-').map(Number);return monthOf(iso(new Date(y,mm-1+n,1)))};
/* Khoản "fixed", "aside" và khoản có to (kể cả null) tính từ tháng from đến trước tháng to. Còn lại chỉ tính trong tháng from. */
const loops=x=>x.kind==='fixed'||x.kind==='aside'||'to'in x;
const incIn=m=>S.inc.filter(x=>loops(x)?x.from<=m&&(!x.to||m<x.to):x.from===m);
function incomeOf(m){const l=incIn(m),add=f=>l.filter(f).reduce((s,x)=>s+x.amt,0);return{total:add(x=>x.kind!=='aside'),aside:add(x=>x.kind==='aside')}}


/* ---------- Ví ---------- */
/* Khoản không có w (dữ liệu trước khi có nhiều ví) thuộc ví chính. Số dư = open + thu nhập đến tháng này - chi tiêu đến hôm nay ± chuyển ví. Khoản ghi trước cho ngày sau thì đến ngày đó mới trừ.
   Tiền bỏ vào quỹ rời ví ngay lúc bỏ vào, nên khoản mua bằng quỹ (x.fund) không trừ ví và không tính vào tiền đã tiêu lần nữa. */
const MAIN='chinh',wid=x=>S.wallets.some(w=>w.id===x?.w)?x.w:MAIN,wname=id=>S.wallets.find(w=>w.id===id)?.name||S.wallets[0].name;
const many=()=>S.wallets.length>1;
function wBal(){const o={},t=today(),now=monthOf(t),idx=m=>m.slice(0,4)*12+ +m.slice(5);S.wallets.forEach(w=>o[w.id]=w.open);
 S.inc.forEach(x=>{if(x.kind==='aside'||x.from>now)return;let n=1;if(loops(x))n=idx(x.to&&x.to<=now?shift(x.to,-1):now)-idx(x.from)+1;o[wid(x)]+=x.amt*Math.max(0,n)});
 S.expenses.forEach(x=>{if(x.date<=t&&!fundOf(x))o[wid(x)]-=x.amt});S.funds.forEach(f=>f.log.forEach(x=>o[wid(x)]-=x.amt));S.moves.forEach(x=>{o[wid({w:x.from})]-=x.amt;o[wid({w:x.to})]+=x.amt});return o}
const fundOf=x=>x.fund&&S.funds.find(f=>f.id===x.fund)||null,fBal=f=>f.log.reduce((a,x)=>a+x.amt,0)-S.expenses.reduce((a,x)=>a+(x.fund===f.id?x.amt:0),0);
const inFunds=()=>S.funds.reduce((a,f)=>a+fBal(f),0);
const pick={fW:MAIN,iW:MAIN,bW:MAIN,qW:MAIN,pW:MAIN};
function wChips(id,sel){const box=$(id);if(sel!==undefined)pick[id]=wid({w:sel});box.hidden=!many();const o=wBal();
 box.querySelector('.chips').innerHTML=S.wallets.map(w=>`<button type="button" class="wchip" data-w="${esc(w.id)}" aria-pressed="${w.id===pick[id]}">${esc(w.name)}<small>${fmt(o[w.id])}</small></button>`).join('')}
for(const id in pick)$(id).onclick=e=>{const b=e.target.closest('button');if(b){pick[id]=b.dataset.w;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));if(id==='pW')payNote()}};
/* Màu đi theo thứ tự ví rồi quỹ. */
const HUES=['#ffc15c','#9ccf6e','#5cc4b8','#a77bf0','#f0628a','#6ea8ff','#f08a4b','#c9b458'];
let own=null;
const VI='<path d="M3 7a2 2 0 0 1 2-2h13v4M3 7v11a2 2 0 0 0 2 2h16V9H5a2 2 0 0 1-2-2zM17 14.5h.01"/>';
/* Phần trăm làm tròn luôn cộng lại đúng 100. */
function shares(v){const pos=v.map(x=>Math.max(0,x)),sum=pos.reduce((a,b)=>a+b,0);if(!sum)return v.map(()=>0);
 const raw=pos.map(x=>x/sum*100),out=raw.map(Math.floor);let rest=100-out.reduce((a,b)=>a+b,0);raw.map((x,i)=>[x-out[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,rest).forEach(([,i])=>out[i]++);return out}
function drawWallets(){const o=wBal(),list=[...S.wallets.map(w=>({id:'w-'+w.id,name:w.name,amt:o[w.id],note:'Ví'})),...S.funds.filter(f=>!f.hide||fBal(f)).map(f=>({id:'f-'+f.id,name:f.name,amt:fBal(f),note:f.goal?`Quỹ, cần ${fmt(f.goal)}`:'Quỹ',fund:1}))];
 const p=shares(list.map(x=>x.amt)),sum=list.reduce((a,x)=>a+x.amt,0),f=list.reduce((a,x,i)=>a+(x.fund?p[i]:0),0),any=p.some(Boolean);if(!list.some(x=>x.id===own))own=null;
 setNum('all',sum);$('all').classList.toggle('neg',sum<0);$('wMove').hidden=!many();
 $('splitB').innerHTML=list.map((x,i)=>x.amt>0?`<i data-o="${esc(x.id)}" style="flex-grow:${x.amt};background:${HUES[i%HUES.length]}"></i>`:'').join('');
 $('wList').innerHTML=list.map((x,i)=>`<li><button type="button" data-o="${esc(x.id)}" aria-expanded="${x.id===own}"><span class="dot lg" style="background:${HUES[i%HUES.length]}"><svg viewBox="0 0 24 24">${x.fund?IC.tk:VI}</svg></span><span><b>${esc(x.name)}</b><small>${esc(x.note)}</small></span><span class="a"><b>${x.amt<0?'Âm':x.amt&&!p[i]?'dưới 1%':p[i]+'%'}</b><small id="o-${esc(x.id)}" class="${x.amt<0?'over':''}"></small></span></button><div class="btns" ${x.id===own?'':'hidden'}><button type="button" data-open="${esc(x.id)}">${x.fund?'Bỏ vào, mua, rút':'Sửa ví này'}</button></div></li>`).join('');
 list.forEach(x=>setNum('o-'+x.id,x.amt));const pick=()=>{$$('#splitB i').forEach(i=>i.classList.toggle('dim',!!own&&i.dataset.o!==own));$$('#wList>li>button').forEach(b=>{const on=b.dataset.o===own;b.setAttribute('aria-expanded',on);b.nextElementSibling.hidden=!on});
  const k=list.findIndex(x=>x.id===own),x=list[k];$('splitN').textContent=x?`${x.name} giữ ${fmt(x.amt)}, ${x.amt<0?'đang âm':`bằng ${p[k]}% tổng tiền`}.`:!any?'Chưa có tiền trong ví nào. Ghi thu nhập hoặc sửa số dư ví để bắt đầu.':S.funds.length?`Trong ví ${100-f}%, trong quỹ ${f}%.`:'Bấm vào một ví để xem riêng.'};pick();drawWallets.pick=pick}
/* ---------- Nhắc sao lưu ---------- */
const drawRemind=()=>{const t=today(),from=S.lastBackup||S.since;$('remind').hidden=!(from&&S.changes&&plus(from,7)<t&&!(S.later&&S.later>t));$('remN').textContent=S.lastBackup?`Lần gần nhất là ${dmy(S.lastBackup)}. Lưu một file để lỡ mất máy hay xoá app vẫn còn dữ liệu.`:'Lưu một file để lỡ mất máy hay xoá app vẫn còn dữ liệu.'};
/* ---------- Hiệu ứng khi lưu: ô nhập chạy về 0, số tổng chạy lên ---------- */
let busy=false,glide=false;
const run=(ms,step)=>new Promise(ok=>{if(calm.matches||document.hidden){step(1);return ok()}const t0=performance.now();let end=false;const fin=()=>{if(!end){end=true;step(1);ok()}};
 const f=t=>{if(end)return;const p=Math.min(1,Math.max(0,(t-t0)/ms));if(p===1)return fin();step(1-(1-p)**3);requestAnimationFrame(f)};requestAnimationFrame(f);setTimeout(fin,ms+300)});
async function drain(els){els=els.filter(i=>num(i.value));if(!els.length)return;busy=true;document.activeElement?.blur();const from=els.map(i=>i.inputMode==='decimal'?dec(i.value):num(i.value));els.forEach(i=>i.classList.add('drain'));
 await run(420,p=>els.forEach((i,k)=>i.value=p===1?'0':NF.format(Math.round(from[k]*(1-p)))));
 await new Promise(r=>setTimeout(r,calm.matches?0:140));els.forEach(i=>{i.classList.remove('drain');i.value=''});busy=false}
/* Số đang chạy luôn dừng đúng giá trị mới nhất. */
const shown=new Map();
function setNum(id,v){const el=$(id),old=shown.get(id),from=old?.v;shown.set(id,{v});el.style.setProperty('--n',Math.max(fmt(v).length,fmt(from??v).length));const me=shown.get(id);
 if(!glide||from==null||from===v||calm.matches){el.textContent=fmt(v);return}
 el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');run(700,p=>{if(shown.get(id)===me)el.textContent=fmt(from+(v-from)*p)})}
const gliding=fn=>{glide=true;try{fn()}finally{glide=false}};

function drawSpend(){
 const[y,m]=cur.split('-').map(Number),inc=incomeOf(cur),income=inc.total;
 $('perLabel').textContent=`${m}/${y}`;$('incM').textContent=`${m}/${y}`;
 const all=S.expenses.filter(e=>monthOf(e.date)===cur).sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts),list=all.filter(e=>!fundOf(e));
 const spent=list.reduce((s,e)=>s+e.amt,0),put=S.funds.reduce((s,f)=>s+f.log.reduce((a,x)=>a+(monthOf(x.date)===cur?x.amt:0),0),0),left=income-spent-put,p=income?Math.max(0,spent+put)/income*100:0;
 setNum('left',left);$('left').classList.toggle('over',left<0);
 $('meter').style.width=Math.min(100,p)+'%';grow($('meter'),'meter',Math.min(100,p));$('pct').textContent=income?`Đã dùng ${Math.round(p)}%`:'Nhập thu nhập ở phần Thu nhập';
 setNum('sSpent',spent);setNum('sInc',income);setNum('sFix',inc.aside);setNum('sPut',put);$('pPut').hidden=!put;$('incK').textContent=cur>monthOf(today())?'Thu nhập dự kiến':'Thu nhập';setNum('incSum',income);$('incFix').textContent=inc.aside?`Để riêng ${fmt(inc.aside)}`:'';drawWallets();drawFunds();drawRemind();if(S.expenses.length||S.inc.length||S.groups.length||S.moves.length||many()||S.funds.length||S.wallets[0].open)S.noFresh=true;$('fresh').hidden=S.noFresh;
 const last=new Date(y,m,0).getDate(),days=cur===monthOf(today())?last-new Date().getDate()+1:0;
 $('sDay').textContent=days&&income?`${fmt(Math.max(0,left)/days)}/ngày · còn ${days} ngày`:'';
 const seg=document.body.dataset.seg;if(seg==='inc'){drawInc();drawRules();wChips('iW')}if(seg==='tx')drawTx(all);if(seg==='home')drawHome(list,spent)}
function drawHome(list,spent){
 const by={};list.forEach(e=>{const k=catOf(e.cat).k;by[k]=(by[k]||0)+e.amt});
 const rows=CATS.filter(c=>editing||S.budgets[c.k]||by[c.k]);
 /* Đang sửa ngân sách thì không vẽ lại, để số đang gõ không mất. */
 if(!editing||!$('cats').querySelector('[data-b]'))$('cats').innerHTML=rows.map(c=>{const s=by[c.k]||0,b=S.budgets[c.k]||0,q=b?s/b*100:0;
  return `<div class="crow">${dot(c,1)}<div><div class="row"><span>${c.n}</span>${editing?`<input data-b="${c.k}" inputmode="numeric" value="${b?b.toLocaleString('vi-VN'):''}" placeholder="0" aria-label="Ngân sách ${c.n}">`:`<em class="${b&&q>100?'over':''}">${fmt(s)}${b?' / '+fmt(b):''}</em>`}</div>${b?`<div class="bar"><i data-l="${c.k}" data-q="${Math.min(100,q)}" style="width:${Math.min(100,q)}%;background:${q>100?'var(--bad)':tint(c)}"></i></div>`:''}</div></div>`}).join('')||'<p class="note">Chưa đặt ngân sách. Bấm Sửa để đặt mức cho từng mục.</p>';
 $$('#cats [data-l]').forEach(i=>grow(i,'b-'+i.dataset.l,+i.dataset.q));$('editB').textContent=editing?'Lưu':'Sửa';
 const parts=CATS.filter(c=>by[c.k]).sort((a,b)=>by[b.k]-by[a.k]);let acc=0;
 $('donut').style.background=spent?'conic-gradient('+parts.map(c=>{const a=acc/spent*360;acc+=by[c.k];return`${c.c} ${a}deg ${acc/spent*360}deg`}).join()+')':'var(--soft)';
 $('donutC').innerHTML=spent?`<b>${brief(spent)}</b>đã tiêu`:'Chưa có<br>khoản chi';
 $('leg').innerHTML=parts.map(c=>`<li>${dot(c)}<span>${c.n}<em>${fmt(by[c.k])} · ${Math.round(by[c.k]/spent*100)}%</em></span></li>`).join('')||'<li class="sub">Bấm nút + để ghi khoản chi đầu tiên của tháng.</li>';
 $('pieT').textContent=parts.length?`${parts[0].n} chiếm ${Math.round(by[parts[0].k]/spent*100)}% tháng này`:'Tiền đi đâu trong tháng';
 const A=SKINS[skin].art,top=parts.length?by[parts[0].k]:1;
 /* Nhiều mục thì chia hai hàng cho cân, và cắt bớt khoảng trống theo hình cao nhất của mỗi hàng. */
 const n=parts.length,per=innerWidth<350?3:n<5?4:Math.ceil(n/2),fit=i=>{const v=by[parts[i-i%per].k]/top;return skin==='thong'?[84*(1-v),130-84*(1-v)]:skin==='den'?[0,130-60*(1-v)]:[0,130]};
 $('art').style.setProperty('--per',per);
 $('art').innerHTML=A?parts.map((c,i)=>{const v=by[c.k]/top,[y,h]=fit(i);return`<li><svg viewBox="0 ${y} 82 ${h}" data-l="${c.k}" data-q="${v}" aria-hidden="true">${pic(A(v,SKINS[skin].cc[c.k]))}</svg><b>${c.n}</b><small>${brief(by[c.k])}</small></li>`}).join('')||'<li class="note">Bấm nút + để ghi khoản chi đầu tiên của tháng.</li>':'';
 if(A)$$('#art svg').forEach((x,i)=>{const k='a-'+x.dataset.l,q=+x.dataset.q;if(levels.get(k)!==q)anim(x,levels.has(k)?[{transform:'scaleY(.94)'},{transform:'none'}]:[{transform:'scaleY(.2)',opacity:0},{transform:'none',opacity:1}],520,{delay:levels.has(k)?0:i*50,fill:'backwards'});levels.set(k,q)});
}
let newest=null,most=80;
function drawTx(list=S.expenses.filter(e=>monthOf(e.date)===cur)){
 const q=plain($('txq').value),moves=S.moves.filter(x=>monthOf(x.date)===cur).map(x=>({...x,mv:1,note:`${wname(wid({w:x.from}))} sang ${wname(wid({w:x.to}))}`})),logs=S.funds.flatMap(f=>f.log.filter(x=>monthOf(x.date)===cur).map(x=>({...x,lg:f.id,note:(x.amt>0?'Bỏ vào quỹ ':'Rút từ quỹ ')+f.name}))),shown=[...list,...moves,...logs].sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts).filter(e=>!q||plain(e.mv?e.note+' chuyển tiền':e.lg?e.note+' '+wname(wid(e)):e.note+' '+catOf(e.cat).n+' '+e.method+(fundOf(e)?' quỹ '+fundOf(e).name:many()?' '+wname(wid(e)):'')).includes(q));
 const rest=shown.length-most;let day='',h='';
 const sums={};for(const x of shown)if(!x.mv&&!x.lg&&!fundOf(x))sums[x.date]=(sums[x.date]||0)+x.amt;
 for(const e of shown.slice(0,most)){if(e.date!==day){day=e.date;h+=`<li class="day"><span>${WD[parse(day).getDay()]}, ${dm(day)}</span><span>${fmt(sums[day]||0)}</span></li>`}
  if(e.mv){h+=`<li><div class="ed">${dot({k:'gt',a:'kc',c:'#2f5bff'},1)}<span><b>${esc(e.note)}</b><small>Chuyển giữa các ví</small></span><span class="a">${fmt(e.amt)}</span></div><button class="del" data-mv="${esc(e.id)}" aria-label="Xoá lần chuyển này">×</button></li>`;continue}
  if(e.lg){h+=`<li><button class="ed" data-fund="${esc(e.lg)}" aria-label="${esc(e.note)}, ${fmt(Math.abs(e.amt))}">${dot({k:'tk',a:'tk',c:'#0ea5a4'},1)}<span><b>${esc(e.note)}</b><small>${e.amt>0?'Từ':'Về'} ${esc(wname(wid(e)))}</small></span><span class="a">${e.amt>0?'-':'+'}${fmt(Math.abs(e.amt))}</span></button><button class="del" data-lg="${esc(e.id)}" aria-label="Xoá: ${esc(e.note)}">×</button></li>`;continue}
  const c=catOf(e.cat),F=fundOf(e);h+=`<li${e.id===newest?' class="new"':''}><button class="ed" data-id="${esc(e.id)}" aria-label="Sửa ${esc(e.note)}, ${fmt(e.amt)}">${dot(c,1)}<span><b>${esc(e.note)}</b><small>${c.n} · ${esc(F?'Mua bằng quỹ '+F.name:many()?wname(wid(e)):e.method)}</small></span><span class="a">${F?'':'-'}${fmt(e.amt)}</span></button><button class="del" data-id="${esc(e.id)}" aria-label="Xoá ${esc(e.note)}">×</button></li>`}
 if(rest>0)h+=`<li class="empty"><button type="button" id="more">Xem thêm ${rest} khoản</button></li>`;
 $('rows').innerHTML=h||`<li class="empty">${q?'Không có khoản nào khớp.':'Chưa có khoản chi nào trong tháng này.'}</li>`;newest=null;
}
const KN={fixed:'Tiền cố định',usd:'Tiền tự tay kiếm',other:'Thu nhập khác',aside:'Để riêng'},KC={fixed:'#2f5bff',usd:'#168a52',other:'#ff9f1c',aside:'#8b8aa0'};
const mName=m=>`${+m.slice(5)}/${m.slice(0,4)}`,iName=x=>x.src||KN[x.kind];
/* Khoản lặp lại còn kéo sang tháng sau tháng đang xem. */
/* Sửa riêng một tháng thì khoản được tách ra, các phần cùng sid vẫn là một chuỗi. */
const sidOf=x=>x.sid||x.id,parts=x=>S.inc.filter(v=>sidOf(v)===sidOf(x));
const until=v=>loops(v)?v.to||'9999-12':shift(v.from,1);
const runsOn=x=>loops(x)&&parts(x).some(v=>until(v)>shift(cur,1));
let incId=null,unit='vnd';
function drawInc(){const l=incIn(cur).sort((a,b)=>Object.keys(KN).indexOf(a.kind)-Object.keys(KN).indexOf(b.kind));
 $('incL').innerHTML=l.map(x=>{const how=[x.usd?`${x.usd.toLocaleString('vi-VN')} USD × ${fmt(x.rate)}`:'',x.kind==='aside'?'Để riêng':'',runsOn(x)?x.to===shift(cur,1)&&x.from===cur&&parts(x).length>1?'Riêng tháng này, tháng khác vẫn lặp lại':'Lặp lại mỗi tháng':loops(x)&&x.from<cur?'Hết tháng này là dừng':`Chỉ tháng ${mName(cur)}`,many()&&x.kind!=='aside'?esc(wname(wid(x))):''].filter(Boolean).join(' · ');
  return`<li><button class="ed" data-id="${esc(x.id)}" aria-label="Sửa ${esc(iName(x))}, ${fmt(x.amt)}">${dot({k:x.kind==='aside'?'kc':'tk',a:{fixed:'tk',usd:'di',other:'ms',aside:'kh'}[x.kind],c:KC[x.kind]},1)}<span><b>${esc(iName(x))}</b><small>${how}</small></span><span class="a">${fmt(x.amt)}</span></button><button class="del" data-id="${esc(x.id)}" aria-label="Xoá ${esc(iName(x))}">×</button></li>`}).join('')||'<li class="empty">Chưa ghi khoản thu nào.</li>';
 /* Bản cũ tự lặp lại mọi khoản cố định mà không hỏi. Hỏi lại một lần cho từng khoản, dữ liệu chỉ đổi khi người dùng bấm. */
 const x=S.inc.find(x=>x.kind==='fixed'&&!x.to&&!x.ok&&x.from<=cur&&x.from>=shift(monthOf(today()),-1));
 $('loopQ').innerHTML=x?`<div class="card"><h2>${esc(iName(x))} ${fmt(x.amt)} có lặp lại không?</h2><p class="note">Khoản này đang được cộng vào mọi tháng từ ${mName(x.from)} trở đi, nên tháng sau hiện giống tháng này.</p><div class="btns"><button type="button" class="pri" data-one="${esc(x.id)}">Chỉ tính tháng ${mName(x.from)}</button><button type="button" data-all="${esc(x.id)}">Có, tháng nào cũng nhận</button></div></div>`:''}
let asked=0;
$('loopQ').onclick=e=>{const b=e.target.closest('button');if(!b||busy||Date.now()-asked<700)return;asked=Date.now();const x=S.inc.find(x=>x.id===(b.dataset.one||b.dataset.all));if(!x)return;
 const was=JSON.stringify([S.inc,S.rate]);x.ok=true;x.u=Date.now();if(b.dataset.one)x.to=shift(x.from,1);change();gliding(drawSpend);toast(b.dataset.one?`Đã chỉ tính cho tháng ${mName(x.from)}.`:'Khoản này vẫn lặp lại mỗi tháng.',incUndo(was))};
const setUnit=u=>{unit=u;$$('#iUnit button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.u===u));$('rateL').hidden=u!=='usd';$('iAmt').inputMode=u==='usd'?'decimal':'numeric'};
const incHint=()=>{$('incN').textContent=$('iLoop').checked?`Khoản này được cộng vào mọi tháng, từ ${mName(cur)} trở đi. Tháng nào khác thì bạn sang tháng đó sửa riêng.`:`Chỉ tính cho tháng ${mName(cur)}. Tiền nhận vào cuối tháng để tiêu tháng sau thì sang tháng sau rồi nhập.`;$('iW').hidden=!many()||$('iAside').checked};
/* x là khoản đang sửa. Không có x thì form về trạng thái thêm mới. */
function fillInc(x){incId=x?.id||null;setUnit(x?.usd?'usd':x?'vnd':unit);$('iSrc').value=x?.src||'';$('iAmt').value=!x?'':x.usd?String(x.usd).replace('.',','):NF.format(x.amt);
 const rate=x?.rate||S.rate;$('rate').value=rate?NF.format(rate):'';$('iLoop').checked=!!x&&runsOn(x);$('iAside').checked=x?.kind==='aside';
 $('incT').textContent=x?`Sửa ${iName(x)}, tháng ${mName(cur)}`:'Thêm thu nhập';$('incB').textContent=x?'Lưu thay đổi':'Lưu thu nhập';$('incX').hidden=!x;
 const src=[...new Set([...S.inc].reverse().map(v=>v.src).filter(Boolean).concat('Lương','Gia đình','Làm thêm','Thưởng','Bán đồ'))].slice(0,8);
 $('iSrcs').innerHTML=src.map(v=>`<button type="button">${esc(v)}</button>`).join('');wChips('iW',x?x.w:undefined);incHint()}
$('iSrcs').onclick=e=>{const b=e.target.closest('button');if(b)$('iSrc').value=b.textContent};
$('iUnit').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.u===unit)return;setUnit(b.dataset.u);$('iAmt').value=''};
$('iLoop').onchange=$('iAside').onchange=incHint;
/* Bỏ khoản x khỏi tháng đang xem. Các tháng trước giữ nguyên. only: các tháng sau cũng giữ nguyên, bằng cách tách phần sau thành khoản riêng. */
function cutInc(x,only){const next=shift(cur,1),u=Date.now(),sid=sidOf(x),all=only?[x]:parts(x),add=[];
 all.forEach(v=>{if(only&&loops(v)&&(!v.to||v.to>next))add.push({...v,id:uid()+'t',sid,u,from:next,to:v.to||null});if(loops(v)&&v.from<cur&&(!v.to||v.to>cur)){v.to=cur;v.u=u}});
 S.inc=S.inc.filter(v=>!all.includes(v)||v.from<cur).concat(add);parts(x).forEach(v=>v.u=u)}
const incUndo=was=>()=>{[S.inc,S.rate]=JSON.parse(was);change();fillInc();gliding(drawSpend)};
const move=n=>{if(busy)return;cur=shift(cur,n);editing=false;if(incId)fillInc();else incHint();drawSpend();slide(document.querySelector('div[data-s]:not([hidden])'),n)};
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
const SEGS=['home','tx','split','inc'];
const setSeg=s=>{const was=document.body.dataset.seg;document.body.dataset.seg=s;$$('#seg button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.s===s));$$('div[data-s]').forEach(x=>x.hidden=x.dataset.s!==s);s==='split'?drawSplit():drawSpend();if(s!==was)slide(document.querySelector(`div[data-s=${s}]`),SEGS.indexOf(s)>SEGS.indexOf(was)?1:-1)};
$('seg').onclick=e=>{const b=e.target.closest('button');if(b)setSeg(b.dataset.s)};
/* Thêm dấu chấm mà con trỏ vẫn đứng đúng chỗ đang gõ. Tối đa 12 chữ số. */
const group=i=>{const at=i.selectionStart??i.value.length,right=i.value.slice(at).replace(/\D/g,'').length,ds=i.value.replace(/\D/g,'').slice(0,12),v=num(ds);i.value=v?NF.format(v):right?ds:'';
 let p=i.value.length;for(let n=right;n>0&&p>0;)if(/\d/.test(i.value[--p]))n--;if(right&&i.value[p-1]==='.')p--;if(document.activeElement===i)i.setSelectionRange(p,p)};
document.addEventListener('paste',e=>{const i=e.target;if(!i.matches?.('input[inputmode=numeric]'))return;const v=Math.round(money(e.clipboardData?.getData('text')||''));e.preventDefault();if(!v)return;i.value=String(v).slice(0,12);i.setSelectionRange(i.value.length,i.value.length);i.dispatchEvent(new Event('input',{bubbles:true}))});
$('inc').oninput=e=>{if(e.target.inputMode==='numeric')group(e.target)};
$('inc').onsubmit=async e=>{e.preventDefault();if(busy)return;const usd=unit==='usd',v=usd?dec($('iAmt').value):num($('iAmt').value),rate=num($('rate').value),loop=$('iLoop').checked,aside=$('iAside').checked,src=$('iSrc').value.trim(),at=cur,next=shift(cur,1),amt=Math.round(usd?v*rate:v);
 if(!(v>0)){toast('Nhập số tiền trước nhé.');$('iAmt').focus();return}
 if(usd&&!rate){toast('Nhập tỷ giá để quy đổi USD.');$('rate').focus();return}
 let old=S.inc.find(x=>x.id===incId),only=false;if(amt>999999999999){toast('Số tiền lớn quá, bạn xem lại nhé.');return}
 if(old&&runsOn(old)){const a=await choose(...(loop?['Áp dụng cho tháng nào?',`Các tháng trước ${mName(at)} vẫn giữ nguyên.`,[`Chỉ tháng ${mName(at)}`,`Từ tháng ${mName(at)} trở đi`]]:['Dừng lặp lại?',`Khoản này chỉ còn tính đến hết tháng ${mName(at)}, từ tháng ${mName(next)} sẽ không có nữa.`,['Dừng lặp lại']]));if(a===null)return;cur=at;only=loop&&!a;old=S.inc.find(x=>x.id===incId);if(!old)return}
 const was=JSON.stringify([S.inc,S.rate]),ends=old&&runsOn(old)?parts(old).map(until).sort():[],last=ends.at(-1),end=last&&last<'9999'?last:null,x={id:old&&old.from>=cur?old.id:uid(),...(old?{sid:sidOf(old)}:{}),u:Date.now(),kind:aside?'aside':usd?'usd':loop?'fixed':'other',from:cur,amt,ok:true};
 if(src)x.src=src;if(usd){x.usd=v;x.rate=rate;if(!old)S.rate=rate}if(loop||aside)x.to=only||!loop?next:end&&end>next?end:null;if(!aside)x.w=pick.iW;
 if(old)cutInc(old,only);S.inc.push(x);if(old)parts(x).forEach(v=>{v.ok=true;v.u=x.u});
 change();if($('incSum').getBoundingClientRect().top<0)scrollTo({top:0,behavior:calm.matches?'auto':'smooth'});gliding(drawSpend);if(storeOK)await drain([$('iAmt')]);fillInc();
 if(storeOK)toast(old?'Đã lưu thay đổi.':aside?'Đã lưu khoản để riêng.':`Đã cộng ${fmt(amt)} vào thu nhập tháng ${mName(at)}.`,incUndo(was));
 if(storeOK&&!old&&!aside&&at<=monthOf(today())&&!openEl)suggest(x)};
$('incX').onclick=()=>fillInc();
$('incL').onclick=async e=>{const b=e.target.closest('[data-id]');let x=b&&S.inc.find(v=>v.id===b.dataset.id);const at=cur;if(!x||busy||b.closest('li').inert)return;
 if(b.className==='ed'){fillInc(x);$('inc').scrollIntoView({block:'center',behavior:calm.matches?'auto':'smooth'});$('iAmt').focus({preventScroll:true});return}
 let only=false;if(runsOn(x)){const a=await choose(`Bỏ ${iName(x)} ${fmt(x.amt)}?`,`Các tháng trước ${mName(cur)} vẫn giữ nguyên.`,[`Chỉ bỏ tháng ${mName(cur)}`,`Bỏ từ tháng ${mName(cur)} trở đi`]);if(a===null)return;cur=at;only=!a;x=S.inc.find(v=>v.id===b.dataset.id);if(!x)return}
 const was=JSON.stringify([S.inc,S.rate]),name=iName(x);const on=loops(x)&&(only||x.from<cur||parts(x).some(v=>v.from<cur));cutInc(x,only);change();await fold($('incL').querySelector(`[data-id="${x.id}"]`)?.closest('li'));fillInc();gliding(drawSpend);toast(only?`Đã bỏ ${name} trong tháng ${mName(cur)}.`:on?`Đã bỏ ${name} từ tháng ${mName(cur)}.`:`Đã xoá ${name}.`,incUndo(was))};
$('editB').onclick=async()=>{if(busy)return;if(!editing){editing=true;return drawSpend()}
 const ins=$$('#cats [data-b]');ins.forEach(i=>S.budgets[i.dataset.b]=num(i.value));change();if(storeOK){await drain(ins);toast('Đã lưu ngân sách.')}editing=false;drawSpend()};
$('cats').oninput=e=>group(e.target);
$('txq').oninput=()=>{most=80;drawTx()};

const catChips=()=>$('catChips').innerHTML=CATS.map(c=>`<button type="button" data-k="${c.k}" aria-pressed="${c.k===cat}">${dot(c)}${c.n}</button>`).join('');
$('quick').innerHTML=[20,35,50,100,200,500].map(v=>`<button type="button" data-a="${v}000">${v}k</button>`).join('');
$('method').innerHTML=METHODS.map(m=>`<option>${m}</option>`).join('');
let back,openEl;
const hold=on=>['main','nav','#fab'].forEach(q=>document.querySelector(q).inert=on);
function show(el,focus){if(openEl&&openEl!==el){openEl.classList.remove('open');openEl.inert=true;if(answer){answer(null);answer=null}}$('toast').classList.remove('on');back=document.activeElement;openEl=el;el.inert=false;el.scrollTop=0;el.style.transform='';el.classList.add('open');$('scrim').classList.add('on');document.documentElement.classList.add('lock');hold(true);focus.focus({preventScroll:true})}
function closeSheet(){if(!openEl||busy)return;const was=openEl;openEl.style.transform='';openEl.classList.remove('open');$('scrim').classList.remove('on');document.documentElement.classList.remove('lock');hold(false);document.activeElement?.blur();openEl.inert=true;openEl=null;back?.focus?.({preventScroll:true});if(answer){answer(null);answer=null}if(was===$('gSheet')&&offer){const x=offer;offer=null;toast(x.msg,x.undo)}rollover()}
/* Hỏi một câu có vài lựa chọn. Trả về số thứ tự đã bấm, hoặc null nếu đóng. */
let answer=null;
const choose=(t,n,btns)=>new Promise(ok=>{$('aT').textContent=t;$('aN').textContent=n;$('aBtns').innerHTML=btns.map((b,i)=>`<button type="button" class="full${i?'':' pri'}" data-i="${i}">${esc(b)}</button>`).join('');answer=ok;show($('aSheet'),$('aT'))});
$('aBtns').onclick=e=>{const b=e.target.closest('button');if(!b||!answer)return;const f=answer;answer=null;closeSheet();f(+b.dataset.i)};
let lastCat='an',lastM=METHODS[0];
function openSheet(x){editId=x?.id||null;cat=x?.cat||lastCat;if(!x)$('method').value=lastM;$('shT').textContent=x?'Sửa khoản chi':'Thêm khoản chi';
 $('amt').value=x?x.amt.toLocaleString('vi-VN'):'';$('note').value=x?.note||'';$('date').value=x?.date||today();
 if(x){if(!METHODS.includes(x.method)&&![...$('method').options].some(o=>o.value===x.method))$('method').add(new Option(x.method));$('method').value=x.method}
 wChips('fW',x?x.w:S.lastW);catChips();show($('sheet'),$('amt'))}
$('fab').onclick=()=>{if(!busy)openSheet()};$('scrim').onclick=$('shX').onclick=$('bX').onclick=closeSheet;
addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
/* Kéo phần đầu bảng xuống để đóng. */
$$('.sheet').forEach(el=>{let y0=null,t0=0,dy=0;
 el.addEventListener('touchstart',e=>{if(busy||e.touches.length>1||!e.target.closest('.grab,.head')||e.target.closest('button'))return;y0=e.touches[0].clientY;t0=e.timeStamp;dy=0;el.style.transition='none'},{passive:true});
 el.addEventListener('touchmove',e=>{if(y0===null)return;dy=Math.max(0,e.touches[0].clientY-y0);el.style.transform=`translateY(${dy}px)`},{passive:true});
 const end=e=>{if(y0===null)return;y0=null;el.style.transition='';if(dy>110||dy>30&&dy/(e.timeStamp-t0)>.6)closeSheet();else el.style.transform=''};
 el.addEventListener('touchend',end);el.addEventListener('touchcancel',end)});
$('amt').oninput=e=>group(e.target);
$('quick').onclick=e=>{const b=e.target.closest('button');if(b)$('amt').value=Number(b.dataset.a).toLocaleString('vi-VN')};
$('catChips').onclick=e=>{const b=e.target.closest('button');if(b){cat=b.dataset.k;$$('#catChips button').forEach(x=>x.setAttribute('aria-pressed',x===b))}};
$('f').onsubmit=async e=>{e.preventDefault();if(busy)return;const amt=num($('amt').value),note=$('note').value.trim(),date=$('date').value;
 if(!amt||!note||!isDate(date)){toast('Điền số tiền và khoản chi trước nhé.');return}
 const old=S.expenses.find(v=>v.id===editId);
 const x={id:old?.id||Date.now().toString(36)+Math.random().toString(36).slice(2,6),date,note,cat,method:$('method').value,amt,ts:old?.ts||Date.now(),w:pick.fW};S.lastW=pick.fW;if(!old){lastCat=cat;lastM=$('method').value}
 S.expenses=S.expenses.filter(v=>v.id!==x.id).concat(x);change();
 const stay=monthOf(date)===cur;if(!stay){cur=monthOf(date);if(incId)fillInc()}
 newest=x.id;if(storeOK)await drain([$('amt')]);closeSheet();stay?gliding(drawSpend):drawSpend();if(storeOK)toast('Đã lưu: '+note);navigator.storage?.persist?.().catch(()=>{})};
$('rows').onclick=async e=>{if(e.target.id==='more'){most+=400;return drawTx()}const mv=e.target.closest('[data-mv]');if(mv){const m=S.moves.find(x=>x.id===mv.dataset.mv);if(!m)return;S.moves=S.moves.filter(x=>x!==m);change();await fold(mv.closest('li'));gliding(drawSpend);toast('Đã xoá lần chuyển tiền.',()=>{S.moves.push(m);change();drawSpend()});return}
 const fb=e.target.closest('[data-fund]');if(fb){const f=S.funds.find(f=>f.id===fb.dataset.fund);return f?.hide?toast('Quỹ này đã xoá.'):openPay(f)}
 const lb=e.target.closest('[data-lg]');if(lb){const f=S.funds.find(f=>f.log.some(x=>x.id===lb.dataset.lg)),x=f?.log.find(x=>x.id===lb.dataset.lg);if(!x)return;
  if(x.amt>0&&fBal(f)<x.amt){toast(`Quỹ ${f.name} đã dùng số tiền này rồi, nên không xoá được.`);return}
  if(x.amt<0&&wBal()[wid(x)]<-x.amt){toast(`${wname(wid(x))} không còn đủ ${fmt(-x.amt)} để trả lại quỹ.`);return}
  const undo=wUndo();if(x.amt<0)delete f.hide;f.log=f.log.filter(v=>v!==x);change();await fold(lb.closest('li'));gliding(drawSpend);toast(x.amt>0?'Đã trả tiền về '+wname(wid(x))+'.':'Đã đưa tiền trở lại quỹ '+f.name+'.',undo);return}
 const b=e.target.closest('[data-id]');if(!b)return;const x=S.expenses.find(v=>v.id===b.dataset.id);if(!x)return;
 if(b.className==='ed'&&fundOf(x))return fundOf(x).hide?toast('Quỹ này đã xoá.'):openPay(fundOf(x));
 const g=S.groups.find(g=>g.bills.some(v=>'g-'+v.id===x.id)),bill=g?.bills.find(v=>'g-'+v.id===x.id);
 if(b.className==='ed'){if(!bill)return openSheet(x);gid=g.id;making=false;setSeg('split');return openBill(bill)}
 S.expenses=S.expenses.filter(v=>v!==x);if(bill)bill.mine=false;change();await fold(b.closest('li'));gliding(drawSpend);toast('Đã xoá '+x.note,()=>{S.expenses.push(x);if(bill)bill.mine=true;change();drawSpend()})};

/* ---------- Thêm, sửa, xoá, chuyển ví ---------- */
$$('.shut').forEach(b=>b.onclick=closeSheet);
let wEdit=null;
function openWallet(w){wEdit=w?.id||null;const b=w?wBal()[w.id]:0;$('wT').textContent=w?'Sửa ví':'Thêm ví';$('wName').value=w?.name||'';$('wAmt').value=b>0?b.toLocaleString('vi-VN'):'';$('wAmt').dataset.b=b;$('wDel').hidden=!w||w.id===MAIN;
 $('wN').textContent=w?'Sửa số này cho khớp với tiền thật bạn đang có. Thu nhập của tháng nào thì vào ví từ ngày 1 tháng đó.':'Số này được cộng thêm vào tổng. Nếu tiền lấy từ ví khác thì để 0, lưu ví rồi bấm Chuyển tiền.';show($('wSheet'),w?$('wAmt'):$('wName'))}
$('wAdd').onclick=()=>openWallet();
$('wList').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.open;if(k)return k[0]==='f'?openPay(S.funds.find(f=>'f-'+f.id===k)):openWallet(S.wallets.find(w=>'w-'+w.id===k));
 own=own===b.dataset.o?null:b.dataset.o;drawWallets.pick()};
$('wAmt').oninput=$('mAmt').oninput=e=>{delete e.target.dataset.b;group(e.target)};
const wUndo=()=>{const was=JSON.stringify([S.wallets,S.moves,S.expenses,S.inc,S.groups,S.lastW,S.funds,S.rules]);return()=>{[S.wallets,S.moves,S.expenses,S.inc,S.groups,S.lastW,S.funds,S.rules]=JSON.parse(was);change();fillInc();gliding(drawSpend)}};
$('wF').onsubmit=async e=>{e.preventDefault();if(busy)return;const name=$('wName').value.trim();if(!name){toast('Đặt tên cho ví nhé.');return}
 if(S.wallets.some(w=>w.id!==wEdit&&plain(w.name)===plain(name))){toast('Đã có ví tên này.');return}
 const back=wUndo(),w=S.wallets.find(w=>w.id===wEdit),v=num($('wAmt').value);
 if(w){w.name=name;if(!('b'in $('wAmt').dataset))w.open+=v-wBal()[w.id]}else S.wallets.push({id:uid(),name,open:v});
 change();if(storeOK)await drain([$('wAmt')]);closeSheet();fillInc();gliding(drawSpend);if(storeOK)toast(w?'Đã lưu '+name:'Đã thêm '+name,back)};
/* Xoá ví thì mọi khoản và số dư của ví đó dồn về ví chính, tổng tiền không đổi. */
$('wDel').onclick=()=>{const w=S.wallets.find(w=>w.id===wEdit);if(!w||w.id===MAIN||busy)return;const back=wUndo(),mv=x=>{if(x.w===w.id)x.w=MAIN};
 S.expenses.forEach(mv);S.inc.forEach(mv);S.groups.forEach(g=>g.bills.forEach(mv));S.funds.forEach(f=>f.log.forEach(mv));S.moves.forEach(x=>{if(x.from===w.id)x.from=MAIN;if(x.to===w.id)x.to=MAIN});S.moves=S.moves.filter(x=>x.from!==x.to);
 S.wallets.find(x=>x.id===MAIN).open+=w.open;S.wallets=S.wallets.filter(x=>x!==w);if(S.lastW===w.id)S.lastW=MAIN;pick.iW=MAIN;change();closeSheet();fillInc();gliding(drawSpend);toast(`Đã xoá ${w.name}, tiền dồn về ${wname(MAIN)}.`,back)};
$('wMove').onclick=()=>{const o=wBal(),op=S.wallets.map(w=>`<option value="${esc(w.id)}">${esc(w.name)} (${fmt(o[w.id])})</option>`).join('');$('mAmt').value='';$('mFrom').innerHTML=$('mTo').innerHTML=op;$('mFrom').value=S.wallets[0].id;$('mTo').value=S.wallets[1].id;show($('mSheet'),$('mAmt'))};
/* Chọn trùng ví thì đổi ví bên kia. */
$('mF').onchange=e=>{const a=$('mFrom'),b=$('mTo');if(a.value===b.value){const o=e.target===a?b:a;o.value=S.wallets.find(w=>w.id!==a.value).id}};
$('mF').onsubmit=async e=>{e.preventDefault();if(busy)return;const amt=num($('mAmt').value),from=$('mFrom').value,to=$('mTo').value;if(!amt||from===to){toast('Nhập số tiền cần chuyển.');return}
 const back=wUndo();S.moves.push({id:uid(),from,to,amt,date:today(),ts:Date.now()});change();if(storeOK)await drain([$('mAmt')]);closeSheet();gliding(drawSpend);if(storeOK)toast(`Đã chuyển ${fmt(amt)} sang ${wname(to)}`,back)};

/* ---------- Quỹ ---------- */
/* f.log: tiền bỏ vào (dương) và rút ra (âm), mỗi dòng ghi ví đi hoặc về. Tiền mua là khoản chi có x.fund. */
let fid=null,pay='in';
const Q=()=>S.funds.find(f=>f.id===fid),bought=f=>S.expenses.some(x=>x.fund===f.id);
const kilo=v=>Math.ceil(v/1000)*1000;
/* Mỗi tuần cần bỏ bao nhiêu để kịp ngày muốn mua. */
function plan(f){const b=fBal(f),lack=f.goal?f.goal-b:0;if(bought(f))return b>0?`Đã mua, quỹ còn dư ${fmt(b)}`:'Đã mua';if(!f.goal)return f.by?`Muốn mua ngày ${dmy(f.by)}. Nhập giá để biết mỗi tuần bỏ bao nhiêu.`:'';if(lack<=0)return'Đủ tiền rồi, bấm để mua';
 if(!f.by)return`Còn thiếu ${fmt(lack)} trên ${fmt(f.goal)}`;const days=Math.round((parse(f.by)-parse(today()))/864e5);if(days<0)return`Đã qua ngày ${dm(f.by)}, còn thiếu ${fmt(lack)}`;
 return days<7?`Còn thiếu ${fmt(lack)}, cần đủ trước ${dm(f.by)}`:`Mỗi tuần bỏ ${fmt(Math.min(lack,kilo(lack/Math.ceil(days/7))))} để kịp ${dm(f.by)}`}
/* Ngày sale đi lại chỉ hiện cho quỹ đi chơi. Mã chỉ hiện khi khớp tên quỹ. */
const trip=n=>['du lich','ve may bay','may bay','khach san','di choi','trip'].some(w=>inWords(n,w))||/^(đi|vé) /i.test(n.normalize('NFC'));
function salesFor(f){const t=today(),ev=D.events.filter(e=>e.end>=t&&(trip(f.name)||!/trip\.com/i.test(e.name))).sort((a,b)=>a.start.localeCompare(b.start)),on=f.by?ev.filter(e=>e.start<=f.by):ev,days=(on.length?on:ev).slice(0,3),skip=['quy','mua','moi','cai','chiec','tien','cho','di','va','the','do','mot','bo','dip'];
 /* So có dấu và khớp nguyên chữ, để quỹ "Quà" không ra "qua". Mã gọi xe chỉ hiện cho quỹ đi chơi. */
 const flat=v=>' '+String(v).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ',name=flat(f.name),ws=name.trim().split(' ').filter(w=>w.length>1&&!skip.includes(plain(w)));
 const deals=live().filter(d=>{if(!ws.length||d.cat==='dilai'&&!trip(f.name))return false;const t=flat([d.brand,d.title,d.desc].join(' ')),kw=flat(d.kw||'');return name.includes(flat(d.brand))||ws.every(w=>t.includes(' '+w+' ')||plain(w)===w&&kw.includes(' '+w+' '))||kw.includes(flat(plain(ws.join(' '))))&&ws.length>1}).sort(rank).slice(0,3);return{days,deals}}
function drawSaleFor(f){const{days,deals}=salesFor(f);
 $('pSale').innerHTML=(days.length?`<h3>Ngày sale sắp tới</h3><ul class="ws">${days.map(e=>`<li class="sd"><span>${esc(e.name)}<small>${e.sure?'Lịch chính thức':'Dự kiến'}</small></span><b>${e.start<=today()?'Hôm nay':e.start===e.end?dm(e.start):dm(e.start)+' đến '+dm(e.end)}</b></li>`).join('')}</ul>`:'')+(deals.length?`<h3>Mã hợp với món này</h3>${deals.map(card).join('')}`:'')}
function drawFunds(){const fs=S.funds.filter(f=>!f.hide);$('fNote').textContent=fs.length?`Đang để trong quỹ ${fmt(inFunds())}, đã trừ khỏi ví.`:'Muốn mua gì thì lập quỹ tên đó rồi bỏ tiền vào dần. Tiền được trừ thẳng vào ví bạn chọn.';
 $('fList').innerHTML=fs.map(f=>{const b=fBal(f),p=f.goal?Math.min(100,Math.max(0,b/f.goal*100)):0;return`<li><button type="button" data-id="${esc(f.id)}"><span class="row"><b>${esc(f.name)}</b><em id="q-${esc(f.id)}"></em></span>${f.goal?`<span class="bar"><i data-p="${p}" style="width:${p}%"></i></span>`:''}<small>${esc(plan(f))||'Bấm để bỏ tiền vào, mua hoặc rút về'}</small></button></li>`}).join('');
 fs.forEach((f,i)=>{setNum('q-'+f.id,fBal(f));const bar=$('fList').children[i].querySelector('i');if(bar)grow(bar,'q-'+f.id,+bar.dataset.p)})}
$('fList').onclick=e=>{const b=e.target.closest('button');if(b)openPay(S.funds.find(f=>f.id===b.dataset.id))};
function openFund(f){fid=f?.id||null;$('qT').textContent=f?'Sửa quỹ':'Lập quỹ';$('qName').value=f?.name||'';$('qGoal').value=f?.goal?NF.format(f.goal):'';$('qBy').value=f?.by||'';$('qAmt').value='';$('qAmtL').hidden=!!f;wChips('qW',S.lastW);if(f)$('qW').hidden=true;
 $('qB').textContent=f?'Lưu quỹ':'Lập quỹ';$('qDel').hidden=!f;if(f)$('qDel').textContent=fBal(f)>0?'Xoá quỹ, trả tiền về ví':'Xoá quỹ';show($('qSheet'),$('qName'))}
$('fAdd').onclick=()=>openFund();
$('qF').oninput=e=>{if(e.target.inputMode==='numeric')group(e.target)};
/* Quỹ chỉ nhận tiền có thật trong ví. */
const enough=(w,v)=>{const b=wBal()[w];if(b>=v)return true;toast(`${wname(w)} chỉ còn ${fmt(b)}. Bạn nhập ít hơn, chọn ví khác, hoặc sửa số dư ví.`);return false};
$('qF').onsubmit=async e=>{e.preventDefault();if(busy)return;const f=Q(),name=$('qName').value.trim(),goal=num($('qGoal').value),by=isDate($('qBy').value)?$('qBy').value:null,v=f?0:num($('qAmt').value),w=pick.qW;if(!name){toast('Đặt tên cho quỹ nhé.');return}
 if(S.funds.some(x=>x!==f&&!x.hide&&plain(x.name)===plain(name))){toast('Đã có quỹ tên này.');return}
 if(v&&!enough(w,v))return;const undo=wUndo();
 if(f){f.name=name;f.goal=goal;f.by=by}else S.funds.push({id:uid(),name,goal,by,ts:Date.now(),log:v?[{id:uid()+'q',w,amt:v,date:today(),ts:Date.now()}]:[]});
 change();if(storeOK&&!f)await drain([$('qAmt')]);closeSheet();gliding(drawSpend);if(storeOK)toast(f?'Đã lưu quỹ '+name:v?`Đã lập quỹ ${name}, trừ ${fmt(v)} vào ${wname(w)}.`:'Đã lập quỹ '+name,undo)};
/* Xoá quỹ là rút phần còn lại về các ví đã góp rồi cất quỹ đi, nên số dư từng ví và các tháng trước không bị đổi. */
$('qDel').onclick=()=>{const f=Q();if(!f||busy)return;const b=fBal(f),undo=wUndo(),net=new Map();let rest=b;f.log.forEach(x=>net.set(wid(x),(net.get(wid(x))||0)+x.amt));
 if(b>0){const l=[...net].filter(([,v])=>v>0).map(([w,v])=>{const amt=Math.min(v,rest);rest-=amt;return[w,amt]});if(rest>0)l.push([l[0]?.[0]||MAIN,rest]);l.forEach(([w,v],i)=>v&&f.log.push({id:uid()+'r'+i,w,amt:-v,date:today(),ts:Date.now()+i}))}
 if(f.log.length||bought(f))f.hide=true;else S.funds=S.funds.filter(x=>x!==f);S.rules=S.rules.filter(x=>x.fund!==f.id);
 change();closeSheet();gliding(drawSpend);toast(b>0?`Đã xoá quỹ ${f.name}, ${fmt(b)} đã về ví.`:'Đã xoá quỹ '+f.name,undo)};
$('pCat').innerHTML=CATS.map(c=>`<option value="${c.k}">${c.n}</option>`).join('');
function openPay(f){if(!f)return;fid=f.id;const b=fBal(f),last=f.log.at(-1);$('pT').textContent=f.name;$('pBal').textContent=fmt(b);$('pBal').classList.toggle('over',b<0);$('pGoal').textContent=f.goal&&b>=f.goal&&!bought(f)?`Đã đủ ${fmt(f.goal)}.`:plan(f)?plan(f).replace(/\.$/,'')+'.':'Tiền đang có trong quỹ.';drawSaleFor(f);
 $('pBar').hidden=!f.goal;$('pBar').firstChild.style.width=(f.goal?Math.min(100,Math.max(0,b/f.goal*100)):0)+'%';$('pCat').value='ms';pick.pW=wid({w:last?.w||S.lastW});setPay(f.goal&&b>=f.goal?'buy':'in');show($('pSheet'),$('pAmt'))}
function setPay(m){pay=m;const b=fBal(Q());$$('#pMode button').forEach(x=>{x.setAttribute('aria-pressed',x.dataset.m===m);x.disabled=x.dataset.m!=='in'&&b<=0});$('pAmt').value=m!=='in'&&b>0?NF.format(b):'';
 $('pAmtT').textContent={in:'Bỏ vào bao nhiêu',buy:'Giá mua thật',out:'Rút về bao nhiêu'}[m];$('pWT').textContent={in:'Trừ vào ví',buy:'Thiếu thì trừ thêm vào ví',out:'Trả về ví'}[m];$('pB').textContent={in:'Bỏ vào quỹ',buy:'Ghi là đã mua',out:'Rút về ví'}[m];$('pCatL').hidden=m!=='buy';wChips('pW',pick.pW);payNote()}
function payNote(){const f=Q();if(!f)return;const b=fBal(f),v=num($('pAmt').value),w=wname(pick.pW),o=wBal()[pick.pW];
 if(pay==='buy')$('pW').hidden=!many()||v<=b;
 $('pN').textContent=pay==='in'?`${w} đang có ${fmt(o)}${v&&v<=o?`, còn ${fmt(o-v)} sau khi bỏ vào quỹ`:''}.`:pay==='out'?`${fmt(v)} sẽ về lại ${w}.`:v>b?`Quỹ trả ${fmt(b)}, phần còn lại ${fmt(v-b)} trừ vào ${w} và tính vào tiền đã tiêu tháng này.`:v<b?`Mua xong quỹ còn dư ${fmt(b-v)}, bạn rút về ví lúc nào cũng được.`:'Quỹ trả đủ, ví không bị trừ thêm.'}
$('pMode').onclick=e=>{const b=e.target.closest('button');if(b&&b.dataset.m!==pay)setPay(b.dataset.m)};
$('pAmt').oninput=e=>{group(e.target);payNote()};
$('pEdit').onclick=()=>{if(busy)return;const f=Q();closeSheet();if(f)openFund(f)};
$('pF').onsubmit=async e=>{e.preventDefault();if(busy)return;const f=Q(),v=num($('pAmt').value),w=pick.pW,t={date:today(),ts:Date.now()};if(!f)return;if(!v){toast('Nhập số tiền trước nhé.');return}
 const b=fBal(f),undo=wUndo();if(pay==='in'&&!enough(w,v))return;if(pay==='out'&&v>b){toast(`Quỹ chỉ có ${fmt(b)}.`);return}
 let msg;if(pay==='in'){f.log.push({id:uid(),w,amt:v,...t});msg=`Đã bỏ ${fmt(v)} vào quỹ ${f.name}, trừ ${wname(w)}.`}
 else if(pay==='out'){f.log.push({id:uid(),w,amt:-v,...t});msg=`Đã rút ${fmt(v)} về ${wname(w)}.`}
 else{const x={note:f.name,cat:$('pCat').value,method:'Quỹ',w,...t};S.expenses.push({...x,id:uid(),amt:Math.min(v,b),fund:f.id});if(v>b)S.expenses.push({...x,id:uid()+'d',amt:v-b,note:(f.name+' (phần thêm)').slice(0,80),method:METHODS[0]});msg=`Đã ghi mua ${f.name}, ${fmt(v)}.`}
 change();if(storeOK)await drain([$('pAmt')]);closeSheet();gliding(drawSpend);if(storeOK)toast(msg,undo)};

/* ---------- Gợi ý bỏ vào quỹ khi có thu nhập ---------- */
const openFunds=()=>S.funds.filter(f=>!f.hide),ruleOn=x=>openFunds().find(f=>f.id===x.fund);
function drawRules(){const fs=openFunds(),rs=S.rules.filter(ruleOn),src=[...new Set([...S.inc].reverse().map(v=>v.src).filter(Boolean).concat('Lương','Gia đình','Làm thêm'))],a=$('rSrc').value,b=$('rFund').value;
 $('rF').hidden=!fs.length;$('rNote').textContent=fs.length?'Lưu thu nhập xong, app gợi ý số tiền. Bạn bấm đồng ý thì tiền mới rời ví.':'Lập một quỹ ở Tổng quan trước, rồi quay lại đây đặt phần trăm.';
 $('rList').innerHTML=rs.map(x=>`<li class="sd"><span>${esc(x.src||'Mọi nguồn')}<small>${NF.format(x.pct)}% vào quỹ ${esc(ruleOn(x).name)}</small></span><button type="button" class="del" data-id="${esc(x.id)}" aria-label="Bỏ gợi ý ${esc(x.src||'mọi nguồn')}">×</button></li>`).join('');
 $('rSrc').innerHTML='<option value="">Mọi nguồn</option>'+src.map(v=>`<option>${esc(v)}</option>`).join('');if(src.includes(a))$('rSrc').value=a;
 $('rFund').innerHTML=fs.map(f=>`<option value="${esc(f.id)}">${esc(f.name)}</option>`).join('');if(fs.some(f=>f.id===b))$('rFund').value=b}
$('rList').onclick=async e=>{const b=e.target.closest('button');if(!b||busy||b.closest('li').inert)return;const undo=wUndo();S.rules=S.rules.filter(x=>x.id!==b.dataset.id);change();await fold(b.closest('li'));drawRules();toast('Đã bỏ gợi ý.',undo)};
$('rF').onsubmit=e=>{e.preventDefault();const pct=/-/.test($('rPct').value)?0:Math.round(dec($('rPct').value)*10)/10,src=$('rSrc').value,fund=$('rFund').value;if(!(pct>0&&pct<=100)){toast('Nhập phần trăm từ 1 đến 100 nhé.');$('rPct').focus();return}
 const same=x=>plain(x.src)===plain(src),rest=S.rules.filter(x=>!(same(x)&&x.fund===fund)),used=rest.filter(x=>same(x)&&ruleOn(x)).reduce((a,x)=>a+x.pct,0);if(used+pct>100){toast(`Nguồn này đã đặt ${NF.format(used)}%, chỉ còn ${NF.format(100-used)}%.`);return}
 const undo=wUndo();S.rules=[...rest,{id:uid(),src,pct,fund}];$('rPct').value='';change();drawRules();toast('Đã lưu gợi ý.',undo)};
/* Nguồn có đặt riêng thì dùng phần riêng, không thì dùng phần cho mọi nguồn. Chỉ gợi ý, chưa trừ gì. */
let give2=null,offer=null;
function suggest(x){const on=S.rules.filter(ruleOn),mine=on.filter(r=>r.src&&plain(r.src)===plain(x.src||'')),rs=mine.length?mine:on.filter(r=>!r.src),have=Math.max(0,wBal()[wid(x)]||0);if(!rs.length||have<1000)return;
 let left=have;const l=rs.map(r=>{const v=Math.min(left,Math.floor(x.amt*r.pct/100/1000)*1000);left-=v;return{r,v}}).filter(y=>y.v>0);if(!l.length)return;give2={w:wid(x)};
 $('gN').textContent=`Vừa nhận ${fmt(x.amt)}${x.src?' từ '+x.src:''}. Số tiền dưới đây trừ vào ${wname(wid(x))}, bạn sửa được.`;
 $('gL').innerHTML=l.map(({r,v})=>`<label class="amt">${esc(ruleOn(r).name)}, ${NF.format(r.pct)}%<input inputmode="numeric" data-f="${esc(r.fund)}" value="${NF.format(v)}" autocomplete="off"></label>`).join('');const msg=$('toast').firstChild.textContent,undo=undoFn;show($('gSheet'),$('gT'));offer={msg,undo}}
$('gF').oninput=e=>group(e.target);$('gX').onclick=()=>closeSheet();
$('gF').onsubmit=async e=>{e.preventDefault();if(busy||!give2)return;const w=give2.w,ins=$$('#gL input'),l=ins.map(i=>({f:S.funds.find(f=>f.id===i.dataset.f),v:num(i.value)})).filter(x=>x.f&&x.v),sum=l.reduce((a,x)=>a+x.v,0);if(!sum){closeSheet();return}if(!enough(w,sum))return;
 offer=null;const undo=wUndo();l.forEach(({f,v},i)=>f.log.push({id:uid()+i,w,amt:v,date:today(),ts:Date.now()}));change();if(storeOK)await drain(ins);closeSheet();gliding(drawSpend);if(storeOK)toast(`Đã bỏ ${fmt(sum)} vào quỹ, trừ ${wname(w)}.`,undo)};

/* ---------- Chia tiền nhóm ---------- */
const ME='me';let gid=null,billId=null,mode='eq',making=false;
const low=n=>n==='Bạn'||n==='Mình'?n.toLowerCase():n;
const G=()=>S.groups.find(g=>g.id===gid);
const nm=(g,id)=>id===ME?'Bạn':g.members.find(m=>m.id===id)?.name||'?';
/* Chia đều theo đồng, phần lẻ dồn vào những người đầu danh sách để tổng luôn khớp. */
function sharesOf(b){if(b.mode==='amt')return b.shares;const n=b.who.length,q=Math.floor(b.amt/n),r=b.amt%n,o={};b.who.forEach((id,i)=>o[id]=q+(i<r?1:0));return o}
function balance(g){const o={};g.members.forEach(m=>o[m.id]=0);
 g.bills.forEach(b=>{o[b.payer]+=b.amt;for(const[id,v]of Object.entries(sharesOf(b)))o[id]-=v});
 g.pays.forEach(p=>{o[p.from]+=p.amt;o[p.to]-=p.amt});return o}
function settle(g){const o=Object.entries(balance(g)),minus=o.filter(x=>x[1]<0).map(x=>[x[0],-x[1]]),pos=o.filter(x=>x[1]>0),out=[];
 const top=a=>a.sort((x,y)=>y[1]-x[1])[0];
 while(minus.length&&pos.length){const a=top(minus),b=top(pos),v=Math.min(a[1],b[1]);out.push({from:a[0],to:b[0],amt:v});a[1]-=v;b[1]-=v;if(!a[1])minus.shift();if(!b[1])pos.shift()}return out}
function drawSplit(){
 if(!G())gid=S.groups[0]?.id||null;const g=G(),form=making||!g;
 $('gTabs').hidden=!g;$('gTabs').innerHTML=S.groups.map(x=>`<button type="button" data-g="${esc(x.id)}" aria-pressed="${!form&&x.id===gid}">${esc(x.name)}</button>`).join('')+`<button type="button" data-new aria-pressed="${form}">+ Nhóm mới</button>`;
 $('gNew').hidden=!form;$('gBody').hidden=form;if(form)return;
 const net=balance(g)[ME],st=settle(g),used=new Set([...g.bills.flatMap(b=>[b.payer,...Object.keys(sharesOf(b))]),...g.pays.flatMap(p=>[p.from,p.to])]);
 const log=[...g.bills.map(b=>({d:b.date,ts:b.ts,b})),...g.pays.map(p=>({d:p.date,ts:p.ts,p}))].sort((a,b)=>b.d.localeCompare(a.d)||b.ts-a.ts);
 $('gBody').innerHTML=`<div class="card"><div class="sub">${net>0?'Bạn được nhận lại':net<0?'Bạn cần trả':'Phần của bạn'}</div><div class="net ${net>0?'ok':net<0?'over':''} ${glide?'pop':''}">${net?fmt(Math.abs(net)):'Đã xong'}</div><p class="note">Cả nhóm đã chi ${fmt(g.bills.reduce((s,b)=>s+b.amt,0))}</p>
 ${st.map((x,i)=>`<div class="debt"><span>${esc(nm(g,x.from))} trả ${esc(low(nm(g,x.to)))}<b>${fmt(x.amt)}</b></span><button type="button" data-paid="${i}">Đã trả</button></div>`).join('')}
 <div class="btns"><button type="button" class="pri" data-act="add">Thêm khoản chung</button>${g.bills.length?'<button type="button" data-act="copy">Chép để gửi nhóm</button>':''}</div></div>
 <div class="card"><h2>Các khoản</h2><ul class="tx">${log.map(({b,p})=>b?`<li><button class="ed" data-b="${esc(b.id)}" aria-label="Sửa ${esc(b.note)}">${dot(catOf(b.cat),1)}<span><b>${esc(b.note)}</b><small>${dm(b.date)} · ${esc(nm(g,b.payer))} trả · ${Object.keys(sharesOf(b)).length} người</small></span><span class="a">${fmt(b.amt)}</span></button><button class="del" data-db="${esc(b.id)}" aria-label="Xoá ${esc(b.note)}">×</button></li>`:`<li><div class="ed">${dot({k:'tk',c:'#168a52'},1)}<span><b>${esc(nm(g,p.from))} đã trả ${esc(low(nm(g,p.to)))}</b><small>${dm(p.date)}</small></span><span class="a">${fmt(p.amt)}</span></div><button class="del" data-dp="${esc(p.id)}" aria-label="Xoá lần trả này">×</button></li>`).join('')||'<li class="empty">Chưa có khoản nào. Thêm bữa ăn, vé xe hay tiền phòng để app tính ai trả ai.</li>'}</ul></div>
 <div class="card"><h2>Thành viên</h2><div class="chips wrap">${g.members.map(m=>m.id===ME||used.has(m.id)?`<span class="mem">${esc(nm(g,m.id))}</span>`:`<button type="button" data-dm="${esc(m.id)}" aria-label="Bỏ ${esc(m.name)} khỏi nhóm">${esc(m.name)} ×</button>`).join('')}</div>
 <form class="inline" id="gAdd"><input id="gAddN" maxlength="30" placeholder="Thêm người" aria-label="Thêm người" autocomplete="off"><button class="pri">Thêm</button></form>
 <div class="btns"><button type="button" data-act="del">Xoá nhóm</button></div></div>`}
$('gTabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;making='new'in b.dataset;if(!making)gid=b.dataset.g;drawSplit();if(making)$('gName').focus()};
$('gNew').onsubmit=e=>{e.preventDefault();const seen=new Set(['ban']),ns=$('gMem').value.split(/[,;\n]/).map(s=>s.trim().slice(0,30)).filter(s=>s&&!seen.has(plain(s))&&seen.add(plain(s))),name=$('gName').value.trim();
 if(!name||!ns.length){toast('Cần tên nhóm và ít nhất một người nữa.');return}
 const g={id:uid(),name,members:[{id:ME,name:'Bạn'},...ns.map((n,i)=>({id:uid()+i,name:n}))],bills:[],pays:[]};S.groups.push(g);gid=g.id;making=false;change();e.target.reset();document.activeElement.blur();drawSplit()};
function linkExp(b){S.expenses=S.expenses.filter(x=>x.id!=='g-'+b.id);const v=b.mine&&sharesOf(b)[ME];
 if(v)S.expenses.push({id:'g-'+b.id,date:b.date,note:b.note,cat:b.cat,method:'Chia nhóm',amt:v,ts:b.ts,w:b.w})}
$('gBody').onclick=e=>{const el=e.target.closest('button');if(!el)return;const g=G(),k=el.dataset;
 const undoable=(msg,fn)=>{const was=JSON.stringify([S.groups,S.expenses]);fn();change();gliding(()=>{drawSplit();drawSpend()});toast(msg,()=>{[S.groups,S.expenses]=JSON.parse(was);change();drawSplit();drawSpend()})};
 if(k.b)return openBill(g.bills.find(b=>b.id===k.b));
 if(k.db){const b=g.bills.find(b=>b.id===k.db);return undoable('Đã xoá '+b.note,()=>{g.bills=g.bills.filter(x=>x!==b);S.expenses=S.expenses.filter(x=>x.id!=='g-'+b.id)})}
 if(k.dp)return undoable('Đã xoá lần trả này',()=>{g.pays=g.pays.filter(p=>p.id!==k.dp)});
 if(k.dm)return undoable('Đã bỏ khỏi nhóm',()=>{g.members=g.members.filter(m=>m.id!==k.dm)});
 if(k.paid){const x=settle(g)[k.paid];return undoable(`${nm(g,x.from)} đã trả ${low(nm(g,x.to))} ${fmt(x.amt)}`,()=>g.pays.push({id:uid(),...x,date:today(),ts:Date.now()}))}
 if(k.act==='add')openBill();
 if(k.act==='copy'){const my=id=>id===ME?'Mình':nm(g,id),st=settle(g);copy([`${g.name}: tổng ${fmt(g.bills.reduce((s,b)=>s+b.amt,0))}`,...g.bills.map(b=>`- ${b.note}: ${fmt(b.amt)} (${my(b.payer)} trả)`),'',...(st.length?st.map(x=>`${my(x.from)} trả ${low(my(x.to))}: ${fmt(x.amt)}`):['Mọi người đã xong.'])].join('\n'),'Đã chép. Dán vào Zalo hoặc Messenger nhé.')}
 if(k.act==='del')undoable('Đã xoá nhóm. Phần đã ghi vào sổ vẫn giữ.',()=>{S.groups=S.groups.filter(x=>x!==g)})};
$('gBody').onsubmit=e=>{e.preventDefault();const g=G(),n=$('gAddN').value.trim();if(!n)return;if(g.members.some(m=>plain(m.name)===plain(n))){toast('Nhóm đã có '+n+'.');return}g.members.push({id:uid(),name:n});change();drawSplit()};
$('bCat').innerHTML=CATS.map(c=>`<option value="${c.k}">${c.n}</option>`).join('');
function openBill(b){const g=G();billId=b?.id||null;mode=b?.mode||'eq';$('bT').textContent=b?'Sửa khoản chung':'Thêm khoản chung';
 $('bAmt').value=b?b.amt.toLocaleString('vi-VN'):'';$('bNote').value=b?.note||'';$('bDate').value=b?.date||today();
 $('bPayer').innerHTML=g.members.map(m=>`<option value="${esc(m.id)}">${esc(nm(g,m.id))}</option>`).join('');$('bPayer').value=b?.payer||ME;
 $('bMine').checked=b?b.mine:true;$('bCat').value=b?.cat||'an';
 const sh=b?sharesOf(b):null;
 $('bWho').innerHTML=g.members.map(m=>`<div class="who"><label class="ck"><input type="checkbox" data-w="${esc(m.id)}" ${!sh||m.id in sh?'checked':''}>${esc(nm(g,m.id))}</label><input data-s="${esc(m.id)}" inputmode="numeric" placeholder="0" aria-label="Phần của ${esc(nm(g,m.id))}" value="${b?.mode==='amt'&&sh[m.id]?sh[m.id].toLocaleString('vi-VN'):''}"><output data-o="${esc(m.id)}"></output></div>`).join('')+'<p class="note" id="bSum"></p>';
 wChips('bW',b?b.w:S.lastW);calc();show($('bSheet'),$('bAmt'))}
function readBill(){const g=G(),who=$$('#bWho [data-w]:checked').map(x=>x.dataset.w),shares={};
 if(mode==='amt')$$('#bWho input[data-s]').forEach(i=>{const v=num(i.value);if(v)shares[i.dataset.s]=v});
 return{amt:num($('bAmt').value),note:$('bNote').value.trim(),date:$('bDate').value,payer:$('bPayer').value,mode,who,shares,mine:$('bMine').checked,cat:$('bCat').value,w:pick.bW}}
function calc(){const b=readBill(),eq=mode==='eq',sh=eq&&b.who.length?sharesOf(b):{};
 $$('#bMode button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m===mode));
 $$('#bWho [data-w]').forEach(x=>x.hidden=!eq);$$('#bWho input[data-s]').forEach(x=>x.hidden=eq);
 $$('#bWho output').forEach(o=>{o.hidden=!eq;o.textContent=o.dataset.o in sh?fmt(sh[o.dataset.o]):'0đ'});
 const left=b.amt-Object.values(b.shares).reduce((s,v)=>s+v,0);
 $('bSum').textContent=eq?(b.who.length?'':'Chọn ít nhất một người.'):!left?(b.amt?'Đã khớp tổng.':''):left>0?`Còn ${fmt(left)} chưa chia.`:`Dư ${fmt(-left)} so với tổng.`;
 $('bSum').classList.toggle('warn',eq?!b.who.length:!!left);$('bCatL').hidden=!b.mine;$('bW').hidden=!b.mine||!many()}
$('bMode').onclick=e=>{const b=e.target.closest('button');if(!b||b.dataset.m===mode)return;const old=readBill();
 if(mode==='eq'&&old.amt&&old.who.length&&!$$('#bWho input[data-s]').some(i=>num(i.value))){const s=sharesOf(old);$$('#bWho input[data-s]').forEach(i=>i.value=s[i.dataset.s]?.toLocaleString('vi-VN')||'')}
 mode=b.dataset.m;calc()};
$('bF').oninput=e=>{if(e.target.id==='bAmt'||e.target.matches('input[data-s]'))group(e.target);calc()};
$('bF').onsubmit=async e=>{e.preventDefault();if(busy)return;const g=G(),b=readBill(),old=g.bills.find(x=>x.id===billId);
 if(!b.amt||!b.note||!isDate(b.date)){toast('Điền tổng tiền và khoản gì trước nhé.');return}
 if(mode==='eq'?!b.who.length:Object.values(b.shares).reduce((s,v)=>s+v,0)!==b.amt){toast(mode==='eq'?'Chọn người cùng chia.':'Tổng từng người chưa khớp.');return}
 b.id=old?.id||uid();b.ts=old?.ts||Date.now();if(old)g.bills[g.bills.indexOf(old)]=b;else g.bills.push(b);linkExp(b);change();if(storeOK)await drain([$('bAmt'),...$$('#bWho input[data-s]')]);closeSheet();gliding(()=>{drawSplit();drawSpend()});if(storeOK)toast('Đã lưu: '+b.note)};

/* ---------- Cá nhân hoá: danh mục lựa chọn ---------- */
const BANKS=[['tcb','Techcombank',[['priority-debit','Debit Priority Visa Signature'],['eco','Visa Eco'],['debit','Debit khác'],['credit','Thẻ tín dụng']]],
 ...[['vcb','Vietcombank'],['mb','MB Bank'],['acb','ACB'],['vpbank','VPBank'],['tpbank','TPBank'],['bidv','BIDV'],['vietin','VietinBank'],['sacombank','Sacombank'],['vib','VIB'],['hsbc','HSBC']].map(b=>[...b,[['debit','Thẻ debit'],['credit','Thẻ tín dụng']]])];
const GROUPS=[['wallet','Ví và app thanh toán',[['momo','MoMo'],['zalopay','ZaloPay'],['vnpay','VNPAY'],['shopeepay','ShopeePay'],['viettel','Viettel Money'],['applepay','Apple Pay']]],
 ['app','Đặt xe và giao đồ ăn',[['grab','Grab'],['be','Be'],['shopeefood','ShopeeFood'],['xanhsm','Green SM (Xanh SM)']]],
 ['app','Sàn mua sắm',[['shopee','Shopee'],['lazada','Lazada'],['tiktok','TikTok Shop'],['tiki','Tiki']]]];
const LABEL={};BANKS.forEach(([k,n,cs])=>{LABEL['bank:'+k]=n;cs.forEach(([c,l])=>LABEL[k+':'+c]=l.includes(n)?l:l+' '+n)});
GROUPS.forEach(([p,,xs])=>xs.forEach(([k,n])=>LABEL[p+':'+k]=n));
const has=t=>S.profile.includes(t);

/* ---------- Săn sale ---------- */
const SC=[['all','Tất cả'],['san','Sàn mua sắm'],['thoitrang','Thời trang'],['lamdep','Làm đẹp'],['congnghe','Công nghệ'],['anuong','Ăn uống'],['dilai','Đi lại'],['giaitri','Giải trí'],['nganhang','Ngân hàng']];
let seen=today(),D={updated:null,watch:[],events:[],deals:[]},sc='all',offline=false;
const valid=d=>d&&Array.isArray(d.deals)&&isDate(d.updated);
const clean=d=>({updated:d.updated,watch:(d.watch||[]).map(String),events:(d.events||[]).filter(e=>isDate(e.start)&&isDate(e.end)),deals:d.deals.filter(x=>x&&x.id&&x.title).map(x=>({...x,brand:String(x.brand||''),need:Array.isArray(x.need)?x.need.filter(Array.isArray):[],days:Array.isArray(x.days)?x.days:undefined}))});
try{const j=JSON.parse(localStorage.getItem(LD));if(valid(j))D=clean(j)}catch(e){}
const live=()=>D.deals.filter(d=>!d.end||d.end>=today());
const missing=d=>(d.need||[]).filter(g=>!g.some(has));
const usable=d=>!missing(d).length;
const follows=d=>S.follow.some(f=>inWords(d.brand+' '+d.title,f));
const nextDay=d=>{for(let i=0;i<7;i++){const s=plus(today(),i);if(d.days.includes(parse(s).getDay())&&(!d.end||s<=d.end)&&(!d.start||s>=d.start))return s}};
function when(d){const t=today();
 if(d.start&&d.start>t)return[`${d.start===d.end?'Chỉ ngày '+dm(d.start):'Từ '+dm(d.start)+(d.end?' đến '+dm(d.end):'')}`,0];
 let a=d.end===t?'Hết hạn hôm nay':d.end===plus(t,1)?'Hết hạn ngày mai':d.end?'Đến '+dmy(d.end):'Nguồn không ghi hạn';
 if(d.days){const n=nextDay(d);if(n)a+=n===t?' · dùng được hôm nay':' · lần tới '+dm(n)}
 return[a,d.end&&d.end<=plus(t,2)]}
const VC={san:'#a855f7',thoitrang:'#ff5b4a',lamdep:'#e0529c',congnghe:'#2f7bff',anuong:'#ff5b4a',dilai:'#1c8fe0',giaitri:'#e07a00',nganhang:'#168a52'};
function card(d){const miss=missing(d),[w,soon]=when(d);
 const st=d.who?`<span class="need">${esc(d.who)}</span>`:!(d.need||[]).length?'<span class="ok">Ai cũng dùng được</span>':!miss.length?'<span class="ok">✓ Bạn dùng được</span>':`<span class="need">Cần ${esc(miss.map(g=>g.map(t=>LABEL[t]||t).join(' hoặc ')).join(' và '))}</span>`;
 return `<article class="deal"><div class="l1"><span>${esc(d.brand)}</span>${st}</div><div class="val" style="--v:${VC[d.cat]||'#2f5bff'}">${esc(d.value)}</div><h3>${esc(d.title)}</h3><p>${esc(d.desc)}</p><div class="l3"><span class="${soon?'soon':''}">${esc(w)}</span>${d.code?`<button type="button" class="code" data-copy="${esc(d.code)}">Chép mã ${esc(d.code)}</button>`:''}</div><div class="l3">${okUrl(d.src)?`<a class="srcl" href="${esc(d.src)}" target="_blank" rel="noopener noreferrer">Xem nguồn</a>`:'<span></span>'}${okUrl(d.url)?`<a class="go" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Mở ${esc(d.brand)}</a>`:''}</div></article>`}
const rank=(a,b)=>(follows(b)-follows(a))||(usable(b)-usable(a))||(a.end||'9').localeCompare(b.end||'9');
function drawSale(){
 const t=today(),age=D.updated?Math.round((parse(t)-parse(D.updated))/864e5):0;
 $('upd').textContent=D.updated?`${offline?'Bản đã lưu':'Cập nhật'} ${dm(D.updated)}`:'';
 $('evs').innerHTML=D.events.filter(e=>e.end>=t).sort((a,b)=>a.start.localeCompare(b.start)).map(e=>`<a class="${e.start<=t?'now':''}" ${okUrl(e.url)?`href="${esc(e.url)}"`:''} target="_blank" rel="noopener noreferrer"><b>${e.start<=t?'Hôm nay':e.start===e.end?dm(e.start):(monthOf(e.start)===monthOf(e.end)?e.start.slice(8):dm(e.start))+'-'+dm(e.end)}</b>${esc(e.name)}<small>${e.sure?'Lịch chính thức':'Dự kiến'}</small></a>`).join('');
 const all=live().filter(d=>!S.onlyMine||usable(d));
 $('saleCats').innerHTML=SC.filter(([k])=>k==='all'||live().some(d=>d.cat===k)).map(([k,n])=>`<button type="button" data-c="${k}" aria-pressed="${k===sc}">${n}</button>`).join('');
 const list=all.filter(d=>sc==='all'||d.cat===sc).sort(rank);
 $('onlyMine').checked=S.onlyMine;
 $('saleCount').textContent=(D.updated?`${list.length} ưu đãi. Mã có thể hết lượt sớm, xem lại trong app trước khi trả tiền.`:'')+(age>10?` Danh sách đã ${age} ngày chưa cập nhật.`:'');
 $('deals').innerHTML=list.map(card).join('')||`<div class="empty">${!D.updated?'Cần có mạng ở lần mở đầu tiên để tải danh sách sale.':S.onlyMine?'Chưa có ưu đãi nào khớp. Hãy chọn thêm ngân hàng và app ở mục Cá nhân hoá.':'Mục này chưa có ưu đãi.'}</div>`}
$('saleCats').onclick=e=>{const b=e.target.closest('button');if(!b)return;sc=b.dataset.c;const x=$('saleCats').scrollLeft;drawSale();$('saleCats').scrollLeft=x};
$('onlyMine').onchange=e=>{S.onlyMine=e.target.checked;save();drawSale()};
async function copy(t,msg){try{await navigator.clipboard.writeText(t);toast(msg)}catch(e){toast('Máy không cho chép tự động: '+t)}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-copy]');if(b)copy(b.dataset.copy,'Đã chép.')});

async function pull(){
 if(self.PREVIEW_DEALS){D=clean(self.PREVIEW_DEALS);return redraw()}
 const before=JSON.stringify([D,offline]);
 try{const r=await fetch('deals.json',{cache:'no-cache'});if(!r.ok)throw 0;const j=await r.json();if(!valid(j))throw 0;D=clean(j);offline=!navigator.onLine;try{localStorage.setItem(LD,JSON.stringify(j))}catch(e){}}catch(e){offline=true}
 /* Danh sách không đổi thì không vẽ lại, khỏi giật khi đang xem. */
 if(JSON.stringify([D,offline])!==before)redraw()}
const redraw=()=>{const v=document.body.dataset.view;if(v==='sale')drawSale();if(v==='find')drawFind();if(v==='me')drawFollow()};

/* ---------- Tìm kiếm ---------- */
const isF=b=>S.follow.some(f=>plain(f)===plain(b));
const watched=b=>D.watch.some(w=>plain(w)===plain(b));
function ask(q){const mine=S.profile.map(t=>LABEL[t]).filter(Boolean);
 return `Tìm trên web ưu đãi, mã giảm giá và đợt sale mới nhất còn hạn của "${q}" tại TP.HCM, Việt Nam. Hôm nay là ${dmy(today())}.${mine.length?` Tôi đang dùng: ${mine.join(', ')}. Ưu tiên ưu đãi tôi dùng được.`:''} Trả lời bằng tiếng Việt, ghi mức giảm, điều kiện, hạn dùng và link nguồn. Nếu không thấy ưu đãi còn hạn thì nói rõ.`}
/* Bỏ các từ chung như "voucher", "mã giảm giá" để "voucher grab" vẫn ra Grab. */
const strip=s=>s.replace(/(^|\s)(mã giảm giá|mã khuyến mãi|ma giam gia|ma khuyen mai|khuyến mãi|khuyen mai|giảm giá|giam gia|ưu đãi|uu dai|voucher|coupon|sale|mã|deal|code)(?=\s|$)/gi,' ').replace(/\s+/g,' ').trim()||s;
const APPS=['Grab','Shopee','ShopeeFood','Be','Green SM','Lazada','TikTok Shop','MoMo'];
const WORDS=new WeakMap();
function drawFind(){const raw=$('q').value.trim(),q=plain(raw);
 if(!q||!/[\p{L}\p{N}]/u.test(raw)){const chipQ=n=>`<button type="button" data-q="${esc(n)}" style="background:var(--card)">${esc(n)}</button>`,apps=APPS.filter(a=>live().some(d=>inWords(d.brand+' '+d.title,a))),names=[...new Set([...S.follow,...live().map(d=>d.brand)])].filter(n=>!apps.includes(n));
  $('found').innerHTML=(apps.length?`<p class="note">Voucher theo app</p><div class="chips wrap">${apps.map(chipQ).join('')}</div>`:'')+(names.length?`<p class="note" style="margin-top:20px">Brand khác đang có sale</p><div class="chips wrap">${names.map(chipQ).join('')}</div>`:'');return}
 const core=strip(raw),ws=core.toLowerCase().normalize('NFC').split(/[^\p{L}\p{N}]+/u).filter(Boolean),words=d=>{if(!WORDS.has(d)){const t=' '+[d.brand,d.title,d.desc,d.value,SC.find(c=>c[0]===d.cat)?.[1]].join(' ').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu,' ');WORDS.set(d,[t,plain(t+' '+(d.kw||'')).replace(/^(?! )/,' '),' '+plain(d.kw||'')])}return WORDS.get(d)};
 /* Gõ có dấu thì so có dấu ("phở" không ra iPhone), gõ không dấu thì so không dấu. Từ khoá phụ kw luôn không dấu. */
 const fits=(d,w)=>{const p=plain(w),[acc,bare,kw]=words(d);return p===w?bare.includes(' '+p):acc.includes(' '+w)||kw.includes(' '+p)};
 const hit=live().filter(d=>ws.length&&(inWords(d.brand,core)||ws.every(w=>fits(d,w)))).sort((a,b)=>plain(b.brand).startsWith(plain(core))-plain(a.brand).startsWith(plain(core))||rank(a,b));
 const u=encodeURIComponent(core),out=[['Google','https://www.google.com/search?q='+encodeURIComponent(`mã giảm giá ${core} tháng ${new Date().getMonth()+1}/${new Date().getFullYear()}`)],['Shopee','https://shopee.vn/search?keyword='+u],['Lazada','https://www.lazada.vn/catalog/?q='+u],['TikTok','https://www.tiktok.com/search?q='+u]];
 $('found').innerHTML=`<div class="card"><h2>${hit.length?`${hit.length} ưu đãi khớp “${esc(raw)}”`:`Chưa có “${esc(raw)}” trong danh sách`}</h2><p class="note">Kết quả dưới đây lấy từ danh sách đã lưu trong app. Muốn mã mới nhất trên mạng thì mở Claude hoặc tìm thẳng trên sàn.</p><div class="btns"><a class="go" href="https://claude.ai/new?q=${encodeURIComponent(ask(core))}" target="_blank" rel="noopener noreferrer">Tìm bằng Claude</a><button type="button" data-f="${esc(core)}">${isF(core.slice(0,40).trim())?'Bỏ theo dõi':'Theo dõi'}</button><button type="button" data-copy="${esc(ask(core))}">Chép câu hỏi</button></div><p class="note" style="margin-top:16px">Tìm “${esc(core)}” trên</p><div class="chips wrap" style="margin-top:0">${out.map(([n,l])=>`<a class="go alt" href="${esc(l)}" target="_blank" rel="noopener noreferrer">${n}</a>`).join('')}</div></div>`+hit.map(card).join('')}
$('q').oninput=drawFind;$('ff').onsubmit=e=>{e.preventDefault();$('q').blur()};
$('found').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.q){$('q').value=b.dataset.q;drawFind()}if(b.dataset.f){follow(b.dataset.f);drawFind()}};
function follow(n){n=n.trim().slice(0,40);if(!n)return;if(isF(n)){S.follow=S.follow.filter(f=>plain(f)!==plain(n));S.sent=S.sent.filter(f=>plain(f)!==plain(n));toast('Đã bỏ theo dõi '+n)}
 else{S.follow.push(n);toast(watched(n)?'Đã theo dõi '+n:'Đã thêm '+n+'. Gửi danh sách ở mục Cá nhân hoá.')}change()}

/* ---------- Cá nhân hoá ---------- */
const chip=(t,n)=>`<button type="button" data-t="${t}" aria-pressed="${has(t)}">${n}</button>`;
const sums=(o=S)=>{const now=S;S=o;try{return`tổng các ví ${fmt(Object.values(wBal()).reduce((a,b)=>a+b,0))}${S.funds.length?`, trong quỹ ${fmt(inFunds())}`:''}, ${S.expenses.length} khoản chi`}finally{S=now}};
function drawMe(){
 drawSkins();$('mvSum').textContent=sums();drawAuto();
 $('prof').innerHTML=`<div class="card"><h2>Ngân hàng và thẻ</h2><div class="chips wrap">${BANKS.map(([k,n])=>chip('bank:'+k,n)).join('')}</div>${BANKS.filter(([k])=>has('bank:'+k)).map(([k,n,cs])=>`<div class="grp"><h3>Thẻ ${n} của bạn</h3><div class="chips wrap">${cs.map(([c,l])=>chip(k+':'+c,l)).join('')}</div></div>`).join('')}</div>`
  +GROUPS.map(([p,h,xs])=>`<div class="card"><h2>${h}</h2><div class="chips wrap">${xs.map(([k,n])=>chip(p+':'+k,n)).join('')}</div></div>`).join('');
 drawFollow();
 $('bk').textContent=S.lastBackup?`Sao lưu gần nhất: ${dmy(S.lastBackup)}. Có ${S.changes} thay đổi từ lúc đó.`:'Bạn chưa sao lưu lần nào.'}
$('prof').onclick=e=>{const b=e.target.closest('button');if(!b)return;const t=b.dataset.t;
 if(has(t)){S.profile=S.profile.filter(x=>x!==t&&!(t.startsWith('bank:')&&x.startsWith(t.slice(5)+':')))}else S.profile.push(t);
 change();drawMe();document.querySelector(`#prof [data-t="${t}"]`)?.focus({preventScroll:true})};
const waiting=()=>S.follow.filter(f=>!watched(f));
function drawFollow(){
 $('folls').innerHTML=S.follow.map(f=>`<button type="button" data-f="${esc(f)}" aria-label="Bỏ theo dõi ${esc(f)}">${esc(f)} ×</button>`).join('')||'<span class="sub">Chưa theo dõi brand nào.</span>';
 const w=waiting(),un=w.filter(f=>!S.sent.includes(f));
 $('sendF').innerHTML=w.length?`<p class="note">${un.length?`Chưa có trong đợt cập nhật: ${esc(w.join(', '))}. App không tự gửi được, nên bạn bấm nút dưới rồi dán vào dự án trên Claude.`:`Đã chép danh sách: ${esc(w.join(', '))}. Brand sẽ có sale ở đây sau khi được thêm vào đợt cập nhật.`}</p><button type="button" id="sendB" class="${un.length?'pri':''}">Chép danh sách để gửi</button>`:S.follow.length?'<p class="note">Các brand này đều đã nằm trong đợt cập nhật.</p>':''}
$('folls').onclick=e=>{const b=e.target.closest('button');if(b){follow(b.dataset.f);drawFollow()}};
$('addF').onsubmit=e=>{e.preventDefault();const n=$('newF').value.trim();if(n&&!isF(n))follow(n);$('newF').value='';drawFollow()};
$('sendF').onclick=async e=>{if(e.target.id!=='sendB')return;const w=waiting(),t='Cập nhật danh sách sale trong app và thêm các brand này: '+w.join(', ');
 try{await navigator.clipboard.writeText(t);S.sent=w;save();drawFollow();toast('Đã chép. Dán vào dự án trên Claude nhé.')}catch(x){toast('Máy không cho chép tự động. Hãy nhắn tên brand cho Claude.')}};

/* ---------- Sao lưu ---------- */
async function give(name,type,text){if(self.PREVIEW_DEALS){toast('Bản xem thử không xuất file được, app thật thì có.');return false}const file=new File([text],name,{type});
 if(navigator.canShare?.({files:[file]})&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({files:[file]});return true}catch(e){if(e.name==='AbortError')return false}}
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);return true}
$('mvExp').onclick=$('remB').onclick=$('exp').onclick=async()=>{const{expenses,groups,inc,rate,wallets,moves,funds,rules,budgets,profile,follow,sent,onlyMine}=S;
 if(await give(`vi-sale-${today()}.json`,'application/json',JSON.stringify({app:'vi-sale',version:4,exported:today(),expenses,groups,inc,rate,wallets,moves,funds,rules,budgets,profile,follow,sent,onlyMine,skin},null,1))){S.lastBackup=today();S.changes=0;S.later=null;save();drawMe();if(!$('remind').hidden){await fold($('remind'));unfold($('remind'));drawRemind();toast('Đã sao lưu.')}}};
const unfold=el=>{el.inert=false;el.style.overflow='';el.getAnimations().forEach(a=>a.cancel())};
$('remX').onclick=async()=>{S.later=plus(today(),7);save();await fold($('remind'));unfold($('remind'));drawRemind();toast('Tuần sau app nhắc lại.')};
$('csv').onclick=()=>{const c=v=>{v=String(v);if(/^[=+\-@\t]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 give(`chi-tieu-${today()}.csv`,'text/csv','\ufeff'+[['Ngày','Tiêu gì','Danh mục','Trả bằng','Ví','Số tiền'].map(c).join(),...[...S.expenses].sort((a,b)=>a.date.localeCompare(b.date)).map(e=>[c(e.date),c(e.note),c(catOf(e.cat).n),c(e.method),c(fundOf(e)?'Quỹ '+fundOf(e).name:wname(wid(e))),e.amt].join())].join('\r\n'))};
$('freshX').onclick=async()=>{S.noFresh=true;save();await fold($('fresh'));$('fresh').hidden=true;$('fresh').inert=false;$('fresh').getAnimations().forEach(a=>a.cancel());toast('Đã ẩn. Khi cần, bạn vào Cá nhân hoá rồi bấm Nhập file.')};
$('imp').onclick=$('freshB').onclick=()=>$('impF').click();
$('mvLink').onclick=()=>copy(new URL('./',location.href).href.split('?')[0],'Đã chép link. Mở Safari rồi dán vào nhé.');
$('impF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 const before=JSON.stringify(S);try{const j=JSON.parse(await f.text());if(j?.app!=='vi-sale')throw 0;if(some(S))await Promise.race([self.KHO?.before(before,'Trước khi nhập file'),new Promise(r=>setTimeout(r,2500))]);
  const int0=v=>Math.round(Number(v)||0),wm=new Map(S.wallets.map(w=>[w.id,w]));(Array.isArray(j.wallets)?j.wallets:[]).forEach(w=>{if(w?.id&&w.name)wm.set(String(w.id),{id:String(w.id),name:String(w.name).slice(0,24),open:int0(w.open)})});S.wallets=[...wm.values()];
  const W=x=>({w:wid({w:String(x.w||MAIN)})}),mm=new Map(S.moves.map(x=>[x.id,x]));(Array.isArray(j.moves)?j.moves:[]).forEach(x=>{if(x?.id&&isDate(x.date)&&int0(x.amt)>0&&wm.has(x.from)&&wm.has(x.to)&&x.from!==x.to)mm.set(String(x.id),{id:String(x.id),from:x.from,to:x.to,amt:int0(x.amt),date:x.date,ts:int0(x.ts)})});S.moves=[...mm.values()];
  const n=v=>Math.max(0,Number(v)||0),ex=(j.expenses||[]).filter(x=>x&&x.id&&isDate(x.date)&&n(x.amt)).map(x=>({id:String(x.id),date:x.date,note:String(x.note||'').slice(0,80),cat:catOf(x.cat).k,method:String(x.method||''),amt:Math.round(n(x.amt)),ts:n(x.ts),...W(x),...(x.fund?{fund:String(x.fund)}:{})}));
  const m=new Map(S.expenses.map(x=>[x.id,x]));ex.forEach(x=>m.set(x.id,x));S.expenses=[...m.values()];
  for(const f of Array.isArray(j.funds)?j.funds:[]){if(!f?.id||!f.name)continue;const o=S.funds.find(x=>x.id===String(f.id)),log=(Array.isArray(f.log)?f.log:[]).filter(x=>x?.id&&isDate(x.date)&&int0(x.amt)).map(x=>({id:String(x.id),amt:int0(x.amt),date:x.date,ts:int0(x.ts),...W(x)}));
   const nf={id:String(f.id),name:String(f.name).slice(0,40),goal:Math.max(0,int0(f.goal)),by:isDate(f.by)?f.by:null,ts:int0(f.ts),...(f.hide||o?.hide?{hide:true}:{}),log:[...new Map([...(o?.log||[]),...log].map(x=>[x.id,x])).values()]};if(o)S.funds[S.funds.indexOf(o)]=nf;else S.funds.push(nf)}
  for(const x of Array.isArray(j.rules)?j.rules:[]){const y={id:String(x?.id||uid()),src:String(x?.src||'').slice(0,40),pct:Math.min(100,Math.round((Number(x?.pct)||0)*10)/10),fund:String(x?.fund)};if(y.pct>0&&S.funds.some(f=>f.id===y.fund)&&!S.rules.some(z=>z.id===y.id||(z.src===y.src&&z.fund===y.fund)))S.rules.push(y)}
  for(const g of Array.isArray(j.groups)?j.groups:[]){if(!g?.id||!g.name||!Array.isArray(g.members))continue;
   const mem=g.members.filter(p=>p?.id&&p.name).map(p=>({id:String(p.id),name:String(p.name).slice(0,30)}));if(!mem.some(p=>p.id===ME))mem.unshift({id:ME,name:'Bạn'});
   const ok=id=>mem.some(p=>p.id===id),int=v=>Math.round(n(v));
   const bills=(g.bills||[]).filter(b=>b?.id&&isDate(b.date)&&int(b.amt)&&ok(b.payer)).map(b=>({id:String(b.id),amt:int(b.amt),note:String(b.note||'').slice(0,80),date:b.date,payer:b.payer,mode:b.mode==='amt'?'amt':'eq',who:(b.who||[]).filter(ok),shares:Object.fromEntries(Object.entries(b.shares||{}).filter(([i,v])=>ok(i)&&int(v)).map(([i,v])=>[i,int(v)])),mine:!!b.mine,cat:catOf(b.cat).k,ts:n(b.ts),...W(b)})).filter(b=>b.mode==='eq'?b.who.length:Object.values(b.shares).reduce((s,v)=>s+v,0)===b.amt);
   const pays=(g.pays||[]).filter(p=>p?.id&&isDate(p.date)&&ok(p.from)&&ok(p.to)&&int(p.amt)).map(p=>({id:String(p.id),from:p.from,to:p.to,amt:int(p.amt),date:p.date,ts:n(p.ts)}));
   const o=S.groups.find(x=>x.id===String(g.id)),both=(a,b)=>[...new Map([...(a||[]),...b].map(x=>[x.id,x])).values()],ng={id:String(g.id),name:String(g.name).slice(0,40),members:both(o?.members,mem),bills:both(o?.bills,bills),pays:both(o?.pays,pays)};
   if(o)S.groups[S.groups.indexOf(o)]=ng;else S.groups.push(ng)}
  /* File bản cũ (j.incomes): tiền cố định và khoản để riêng trong file thay cho khoản đang chạy, để không bị cộng đôi. */
  const v1=!Array.isArray(j.inc),got=v1?fromMonths(j.incomes):{list:j.inc,rate:n(j.rate)},mon=v=>/^\d{4}-\d{2}$/.test(v||'');
  const inc=got.list.filter(x=>x?.id&&KN[x.kind]&&mon(x.from)&&n(x.amt)).map(x=>({id:String(x.id),kind:x.kind,from:x.from,amt:Math.round(n(x.amt)),...(n(x.usd)?{usd:n(x.usd),rate:n(x.rate)}:{}),...(x.src?{src:String(x.src).slice(0,40)}:{}),...(x.ok?{ok:true}:{}),...(x.sid?{sid:String(x.sid)}:{}),...(n(x.u)?{u:n(x.u)}:{}),...(loops(x)?{to:mon(x.to)?x.to:null}:{}),...(x.kind==='aside'?{}:W(x))}));
  /* Chỉ khoản cùng loại, cùng nguồn mới coi là một. Khoản nguồn khác trên máy này giữ nguyên. */
  const key=x=>[x.kind==='aside',!!x.usd,plain(x.src||'')].join(),runs=l=>l.some(x=>loops(x)&&!x.to),stop=(l,at)=>l.filter(x=>x.from<at).map(x=>x.to&&x.to<=at?x:{...x,to:at}),bySid=l=>l.reduce((m,x)=>m.set(sidOf(x),[...(m.get(sidOf(x))||[]),x]),new Map()),newest=l=>Math.max(0,...l.map(x=>x.u||0));
  if(v1){const at=new Map();inc.filter(loops).forEach(x=>{const k=key(x);if(!at.has(k)||x.from<at.get(k))at.set(k,x.from)});S.inc=S.inc.flatMap(x=>loops(x)&&at.has(key(x))?stop([x],at.get(key(x))):[x])}
  /* Cùng một chuỗi: bên nào sửa sau thì lấy cả chuỗi của bên đó. Không biết bên nào sửa sau thì gộp, và giữ chỗ cắt sớm hơn. */
  const A=bySid(S.inc),B=bySid(inc);
  const out=new Map([...new Set([...A.keys(),...B.keys()])].map(k=>{const a=A.get(k),b=B.get(k);if(!a||!b)return[k,a||b];if(newest(a)!==newest(b))return[k,newest(a)>newest(b)?a:b];
   const m=new Map(a.map(x=>[x.id,x]));b.forEach(x=>{const o=m.get(x.id),to=[o?.to,x.to].filter(Boolean).sort()[0]||null;m.set(x.id,loops(x)?{...x,to}:x)});return[k,[...m.values()]]}));
  /* Hai máy tự ghi cùng một khoản lặp lại: lấy theo file từ lúc khoản trong file bắt đầu, để không cộng đôi. */
  if(!v1)for(const[k,b]of B){if(A.has(k)||!runs(b))continue;const at=b.map(x=>x.from).sort()[0];for(const[i,a]of A)if(!B.has(i)&&runs(a)&&key(a[0])===key(b[0]))out.set(i,stop(a,at))}
  S.inc=[...out.values()].flat();if(got.rate)S.rate=got.rate;
  CATS.forEach(c=>{if(j.budgets&&c.k in j.budgets)S.budgets[c.k]=n(j.budgets[c.k])});
  S.profile=[...new Set([...S.profile,...(j.profile||[]).filter(t=>LABEL[t])])];
  (j.follow||[]).forEach(b=>{b=String(b).slice(0,40);if(b&&!isF(b))S.follow.push(b)});
  (Array.isArray(j.sent)?j.sent:[]).forEach(b=>{b=String(b);if(isF(b)&&!S.sent.includes(b))S.sent.push(b)});if(j.onlyMine===true)S.onlyMine=true;
  /* App cài với icon nào thì giữ giao diện của icon đó, trừ khi máy này chưa chọn gì. */
  if(!S.skin&&!self.SKINASK&&SKINS[j.skin])S.skin=j.skin;
  const after=()=>{setSkin(skinOf());fillInc();go(document.body.dataset.view)};
  change();after();toast(`Đã nhập ${ex.length} khoản chi. Tổng các ví: ${fmt(Object.values(wBal()).reduce((a,b)=>a+b,0))}.`,()=>{S=JSON.parse(before);save();after()});
 }catch(x){S=JSON.parse(before);toast('File này không phải file sao lưu của app, hoặc đã bị hỏng.')}};

/* ---------- Bản lưu tự động ---------- */
let autos=[];
async function drawAuto(){autos=await self.KHO?.list()||[];$('autoB').hidden=!autos.length;
 $('autoL').innerHTML=autos.map((x,i)=>{let t='';try{t=sums(read(x.raw))}catch(e){return''}const d=new Date(x.at),when=`${dm(iso(d))}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;return`<li><button type="button" data-i="${i}"><span>${when}<small>${x.kind==='ban'?esc(x.ver)+' · ':''}${t}</small></span><b>Khôi phục</b></button></li>`}).join('')}
$('autoL').onclick=async e=>{const b=e.target.closest('button'),x=b&&autos[b.dataset.i];if(!x||busy)return;let o;try{o=read(x.raw)}catch(e){return}
 if(await choose('Khôi phục bản này?',`Bản lưu có ${sums(o)}. Hiện tại là ${sums()}. Dữ liệu hiện tại được cất thành một bản lưu trước khi đổi.`,['Khôi phục'])===null)return;
 const was=JSON.stringify(S);await self.KHO.before(was,'Trước khi khôi phục');S=o;const after=()=>{setSkin(skinOf());fillInc();go('me')};change();after();toast('Đã khôi phục.',()=>{S=read(was);change();after()})};

/* ---------- Khởi động ---------- */
/* Lần đầu chạy bản mới: cất nguyên dữ liệu của bản cũ trước khi ghi bất cứ thứ gì.
   Sau đó so với kho dự phòng: dữ liệu chính mất, hỏng, hoặc cũ hơn kho (lần trước máy hết chỗ) thì lấy lại từ kho. */
const some=o=>o.expenses.length||o.inc.length||o.groups.length||o.funds.length||o.moves.length||o.wallets.length>1||o.wallets[0].open;
async function boot(){const t0=lastT,fine=!!raw0&&!broken,old=fine&&S.ver!==APP;let kept=false;
 if(old)self.KHO?.before(raw0,'Trước khi lên '+APP);if(broken)kept=await self.KHO?.before(raw0,'Bản bị lỗi')||Object.keys(localStorage).some(k=>k.startsWith(LS+'-loi-')&&localStorage.getItem(k)===raw0);
 const raw=await self.KHO?.last();if(lastT!==t0)return;let o=null;if(raw&&raw!==raw0)try{const j=read(raw);if(fine?(j.t||0)>t0:some(j))o=j}catch(e){}
 if(o){S=o;S.ver=APP;S.since??=today();save();setSkin(skinOf());fillInc();go(document.body.dataset.view);if(storeOK)toast(fine?'Đã lấy lại thay đổi lần trước chưa lưu được vào máy.':'Đã lấy lại dữ liệu từ bản lưu tự động.')}
 else if(old)save();else if(fine)self.KHO?.keep(raw0,APP);
 else if(broken)toast('Dữ liệu trên máy bị lỗi. '+(kept?'App đã cất riêng bản lỗi, bạn':'Bạn')+' hãy nhập file sao lưu gần nhất.')}
setSkin(skinOf());fillInc();go('spend');pull();if(storeOK){const p=boot();S.ver=APP;S.since??=today();p.catch(()=>{})}
addEventListener('online',pull);addEventListener('offline',()=>{offline=true;redraw()});
/* Qua ngày hoặc qua tháng khi app đang mở. Đang mở bảng nhập thì chờ đóng rồi mới đổi. */
let stale=false;
function rollover(){const t=today();if(openEl||busy)return;if(stale){stale=false;drawSpend();if(document.body.dataset.seg==='split')drawSplit()}if(seen===t)return;const old=monthOf(seen);seen=t;if(cur===old&&monthOf(t)!==old){cur=monthOf(t);if(incId)fillInc()}drawSpend();redraw()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;rollover();pull()});
setInterval(()=>{if(!document.hidden)rollover()},3e4);
/* App mở ở hai cửa sổ: bên này lấy ngay dữ liệu bên kia vừa lưu, để không ghi đè nhau. */
addEventListener('storage',e=>{if(e.key!==LS||!e.newValue)return;load();if(openEl||editing){stale=true;return}setSkin(skinOf());fillInc();const y=scrollY;go(document.body.dataset.view);scrollTo(0,y)});
const banner=(t,b,fn)=>{$('bannerT').textContent=t;$('bannerB').textContent=b;$('bannerB').onclick=fn;$('banner').hidden=false};
const ios=/iPhone|iPad/.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1;
if(ios&&!self.ALONE&&!self.PREVIEW_DEALS){go('me');banner('Đây là dữ liệu trong trình duyệt. Xuất file sao lưu rồi nhập vào app ngoài màn hình chính.','Đã hiểu',()=>$('banner').hidden=true)}
/* ---------- Tự lên bản mới ---------- */
/* Trên iPhone, mở lại app thường chỉ là hiện lại trang cũ, nên phải tự hỏi máy chủ mỗi lần app hiện lên.
   Có bản mới thì tự tải lại khi không có gì đang nhập dở; đang nhập dở thì hiện nút và chờ. */
$('ver').textContent='Phiên bản '+APP;
const KEEP='visale-back';
try{const b=JSON.parse(sessionStorage.getItem(KEEP)||'null');sessionStorage.removeItem(KEEP);if(b){go(b.v);if(b.v==='spend')setSeg(b.s);cur=b.m;$('q').value=b.q||'';if(b.v==='find')drawFind();fillInc();drawSpend();scrollTo(0,b.y);toast('App đã lên bản mới '+APP+'.')}}catch(e){}
if('serviceWorker'in navigator&&!self.PREVIEW_DEALS){const sw=navigator.serviceWorker;let had=!!sw.controller,ready=false,reg,last=0;
 const rate0=()=>S.rate?S.rate.toLocaleString('vi-VN'):'';
 const typing=()=>openEl||busy||editing||incId||$('toast').classList.contains('on')||$$('main input').some(i=>!/checkbox|radio|file|date|search/.test(i.type)&&i.value!==(i.id==='rate'?rate0():''));
 const reload=()=>{try{sessionStorage.setItem(KEEP,JSON.stringify({v:$('nav').querySelector('[aria-current]')?.dataset.go||'spend',s:document.body.dataset.seg||'home',m:cur,q:$('q').value,y:scrollY}))}catch(e){}location.reload()};
 const apply=()=>{if(!ready)return;if(!typing())return reload();banner('Có bản mới của app.','Tải lại',reload)};
 const check=async()=>{if(!reg||Date.now()-last<3e4)return;last=Date.now();try{await reg.update()}catch(e){}};
 sw.addEventListener('controllerchange',()=>{if(had){ready=true;apply()}had=true});
 sw.register('sw.js').then(r=>{reg=r;check()}).catch(()=>{});
 document.addEventListener('visibilitychange',()=>{apply();if(!document.hidden)check()});
 addEventListener('pageshow',check);addEventListener('online',check);setInterval(()=>{if(document.hidden)return;apply();if(Date.now()-last>9e5)check()},4000);
 $('verB').onclick=async()=>{if(!reg){toast('Chưa kiểm tra được, bạn xem lại mạng nhé.');return}
  $('verB').disabled=true;try{await reg.update();if(!reg.installing&&!reg.waiting&&!ready)toast('Bạn đang dùng bản mới nhất.')}catch(e){toast('Chưa kiểm tra được, bạn xem lại mạng nhé.')}$('verB').disabled=false};
}else $('verB').hidden=true;
}
