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
const LS='visale-data-v1',LD='visale-deals-v1';
const blank=()=>({expenses:[],groups:[],inc:null,rate:0,wallets:[{id:'chinh',name:'Ví chính',open:0}],moves:[],lastW:'chinh',budgets:{},profile:[],follow:[],sent:[],onlyMine:false,skin:null,noFresh:false,lastBackup:null,changes:0});
let S=blank(),storeOK=true,toastT,undoFn;
let broken=false;
/* Dữ liệu hỏng thì cất nguyên bản sang khoá khác rồi mới dùng sổ trống, để không bao giờ ghi đè mất. */
const load=()=>{let raw;try{raw=localStorage.getItem(LS)}catch(e){storeOK=false;return}if(!raw)return;
 try{const j=JSON.parse(raw);if(!j||typeof j!=='object'||Array.isArray(j))throw 0;S={...blank(),...j}}catch(e){broken=true;try{if(!Object.keys(localStorage).some(k=>k.startsWith(LS+'-loi-')&&localStorage.getItem(k)===raw))localStorage.setItem(LS+'-loi-'+Date.now(),raw)}catch(x){}return}
 for(const k of['expenses','groups','moves','profile','follow','sent'])if(!Array.isArray(S[k]))S[k]=[];if(!S.budgets||typeof S.budgets!=='object')S.budgets={};
 const amt=x=>Number.isFinite(x.amt);
 S.expenses=S.expenses.filter(x=>x&&x.id&&isDate(x.date)&&amt(x));S.moves=S.moves.filter(x=>x&&x.id&&isDate(x.date)&&amt(x));if(Array.isArray(S.inc))S.inc=S.inc.filter(x=>x&&x.id&&x.from&&amt(x));
 S.groups=S.groups.filter(g=>g&&g.id&&Array.isArray(g.members)&&Array.isArray(g.bills)&&Array.isArray(g.pays));S.wallets=(Array.isArray(S.wallets)?S.wallets:[]).filter(w=>w&&w.id&&w.name&&Number.isFinite(w.open));
if(!S.wallets.some(w=>w.id==='chinh'))S.wallets.unshift(blank().wallets[0])};
/* Bản cũ lưu mỗi tháng một bộ số trong S.incomes. Đổi sang từng khoản, giữ nguyên tổng của mọi tháng. S.incomes được để lại làm bản dự phòng. */
function fromMonths(inc){const out=[],ms=Object.keys(inc||{}).filter(k=>/^\d{4}-\d{2}$/.test(k)&&inc[k]).sort(),n=v=>Math.max(0,Number(v)||0);let rate=0;
 for(const kind of['fixed','aside']){let last=null;for(const m of ms){const v=Math.round(n(inc[m][kind]));if(last&&last.amt===v)continue;if(last)last.to=m;last=v?{id:`cu-${kind}-${m}`,kind,from:m,to:null,amt:v}:null;if(last)out.push(last)}}
 for(const m of ms){const x=inc[m],usd=n(x.usd),r=n(x.rate);if(r)rate=r;if(usd&&r)out.push({id:'cu-usd-'+m,kind:'usd',from:m,usd,rate:r,amt:Math.round(usd*r)});if(n(x.other))out.push({id:'cu-other-'+m,kind:'other',from:m,amt:Math.round(n(x.other))})}
 return{list:out,rate}}
const save=()=>{try{localStorage.setItem(LS,JSON.stringify(S));storeOK=true}catch(e){storeOK=false;toast('Máy không cho lưu dữ liệu. Hãy xuất file sao lưu ngay.')}};
/* Đã có thay đổi mới thì nút Hoàn tác của lần trước không còn đúng nữa. */
const change=()=>{S.changes++;undoFn=null;$('toast').lastChild.hidden=true;save()};
load();
if(!Array.isArray(S.inc)){const o=fromMonths(S.incomes);S.inc=o.list;S.rate=o.rate;if(o.list.length)save()}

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
/* Khoản "fixed" và "aside" lặp lại từ tháng from đến trước tháng to. "usd" và "other" chỉ tính trong tháng from. */
const loops=x=>x.kind==='fixed'||x.kind==='aside';
const incIn=m=>S.inc.filter(x=>loops(x)?x.from<=m&&(!x.to||m<x.to):x.from===m);
function incomeOf(m){const l=incIn(m),add=f=>l.filter(f).reduce((s,x)=>s+x.amt,0);return{total:add(x=>x.kind!=='aside'),aside:add(x=>x.kind==='aside')}}

/* Phải giống VERSION trong sw.js. */
const APP='v6';

/* ---------- Ví ---------- */
/* Khoản không có w (dữ liệu trước khi có nhiều ví) thuộc ví chính. Số dư = open + thu nhập đến tháng này - chi tiêu đến hôm nay ± chuyển ví. Khoản ghi trước cho ngày sau thì đến ngày đó mới trừ. */
const MAIN='chinh',wid=x=>S.wallets.some(w=>w.id===x?.w)?x.w:MAIN,wname=id=>S.wallets.find(w=>w.id===id)?.name||S.wallets[0].name;
const many=()=>S.wallets.length>1;
function wBal(){const o={},t=today(),now=monthOf(t),idx=m=>m.slice(0,4)*12+ +m.slice(5);S.wallets.forEach(w=>o[w.id]=w.open);
 S.inc.forEach(x=>{if(x.kind==='aside'||x.from>now)return;let n=1;if(loops(x))n=idx(x.to&&x.to<=now?shift(x.to,-1):now)-idx(x.from)+1;o[wid(x)]+=x.amt*Math.max(0,n)});
 S.expenses.forEach(x=>{if(x.date<=t)o[wid(x)]-=x.amt});S.moves.forEach(x=>{o[wid({w:x.from})]-=x.amt;o[wid({w:x.to})]+=x.amt});return o}
const pick={fW:MAIN,iW:MAIN,bW:MAIN};
function wChips(id,sel){const box=$(id);if(sel!==undefined)pick[id]=wid({w:sel});box.hidden=!many();const o=wBal();
 box.querySelector('.chips').innerHTML=S.wallets.map(w=>`<button type="button" class="wchip" data-w="${esc(w.id)}" aria-pressed="${w.id===pick[id]}">${esc(w.name)}<small>${fmt(o[w.id])}</small></button>`).join('')}
for(const id in pick)$(id).onclick=e=>{const b=e.target.closest('button');if(b){pick[id]=b.dataset.w;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))}};
function drawWallets(){const o=wBal(),sum=Object.values(o).reduce((a,b)=>a+b,0);setNum('wSum',sum);$('wSum').classList.toggle('over',sum<0);$('wMove').hidden=!many();
 $('wList').innerHTML=S.wallets.map(w=>`<li><button type="button" data-id="${esc(w.id)}" aria-label="Sửa ${esc(w.name)}"><span>${esc(w.name)}</span><b id="w-${esc(w.id)}" class="${o[w.id]<0?'over':''}"></b></button></li>`).join('');S.wallets.forEach(w=>setNum('w-'+w.id,o[w.id]))}

/* ---------- Hiệu ứng khi lưu: ô nhập chạy về 0, số tổng chạy lên ---------- */
let busy=false,glide=false;
const run=(ms,step)=>new Promise(ok=>{if(calm.matches||document.hidden){step(1);return ok()}const t0=performance.now();let end=false;const fin=()=>{if(!end){end=true;step(1);ok()}};
 const f=t=>{if(end)return;const p=Math.min(1,Math.max(0,(t-t0)/ms));if(p===1)return fin();step(1-(1-p)**3);requestAnimationFrame(f)};requestAnimationFrame(f);setTimeout(fin,ms+300)});
async function drain(els){els=els.filter(i=>num(i.value));if(!els.length)return;busy=true;document.activeElement?.blur();const from=els.map(i=>i.id==='usd'?dec(i.value):num(i.value));els.forEach(i=>i.classList.add('drain'));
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
 const list=S.expenses.filter(e=>monthOf(e.date)===cur).sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts);
 const spent=list.reduce((s,e)=>s+e.amt,0),left=income-spent,p=income?spent/income*100:0;
 setNum('left',left);$('left').classList.toggle('neg',left<0);
 $('meter').style.width=Math.min(100,p)+'%';grow($('meter'),'meter',Math.min(100,p));$('pct').textContent=income?`Đã dùng ${Math.round(p)}%`:'Nhập thu nhập ở phần Thu nhập';
 setNum('sSpent',spent);setNum('sInc',income);setNum('sFix',inc.aside);setNum('incSum',income);$('incFix').textContent=inc.aside?`Để riêng ${fmt(inc.aside)}`:'';drawWallets();if(S.expenses.length||S.inc.length||S.groups.length||S.moves.length||many()||S.wallets[0].open)S.noFresh=true;$('fresh').hidden=S.noFresh;
 const last=new Date(y,m,0).getDate(),days=cur===monthOf(today())?last-new Date().getDate()+1:0;
 $('sDay').textContent=days&&income?`${fmt(Math.max(0,left)/days)}/ngày · còn ${days} ngày`:'';
 const seg=document.body.dataset.seg;if(seg==='inc'){drawInc();wChips('iW')}if(seg==='tx')drawTx(list);if(seg==='home')drawHome(list,spent)}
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
 const q=plain($('txq').value),moves=S.moves.filter(x=>monthOf(x.date)===cur).map(x=>({...x,mv:1,note:`${wname(wid({w:x.from}))} sang ${wname(wid({w:x.to}))}`})),shown=[...list,...moves].sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts).filter(e=>!q||plain(e.mv?e.note+' chuyển tiền':e.note+' '+catOf(e.cat).n+' '+e.method+(many()?' '+wname(wid(e)):'')).includes(q));
 const rest=shown.length-most;let day='',h='';
 const sums={};for(const x of shown)if(!x.mv)sums[x.date]=(sums[x.date]||0)+x.amt;
 for(const e of shown.slice(0,most)){if(e.date!==day){day=e.date;h+=`<li class="day"><span>${WD[parse(day).getDay()]}, ${dm(day)}</span><span>${fmt(sums[day]||0)}</span></li>`}
  if(e.mv){h+=`<li><div class="ed">${dot({k:'gt',a:'kc',c:'#2f5bff'},1)}<span><b>${esc(e.note)}</b><small>Chuyển giữa các ví</small></span><span class="a">${fmt(e.amt)}</span></div><button class="del" data-mv="${esc(e.id)}" aria-label="Xoá lần chuyển này">×</button></li>`;continue}
  const c=catOf(e.cat);h+=`<li${e.id===newest?' class="new"':''}><button class="ed" data-id="${esc(e.id)}" aria-label="Sửa ${esc(e.note)}, ${fmt(e.amt)}">${dot(c,1)}<span><b>${esc(e.note)}</b><small>${c.n} · ${esc(many()?wname(wid(e)):e.method)}</small></span><span class="a">-${fmt(e.amt)}</span></button><button class="del" data-id="${esc(e.id)}" aria-label="Xoá ${esc(e.note)}">×</button></li>`}
 if(rest>0)h+=`<li class="empty"><button type="button" id="more">Xem thêm ${rest} khoản</button></li>`;
 $('rows').innerHTML=h||`<li class="empty">${q?'Không có khoản nào khớp.':'Chưa có khoản chi nào trong tháng này.'}</li>`;newest=null;
}
const KN={fixed:'Tiền cố định',usd:'Tiền tự tay kiếm',other:'Thu nhập khác',aside:'Để riêng'},KC={fixed:'#2f5bff',usd:'#168a52',other:'#ff9f1c',aside:'#8b8aa0'};
const mName=m=>`${+m.slice(5)}/${m.slice(0,4)}`;
let incId=null;
function drawInc(){const l=incIn(cur).sort((a,b)=>Object.keys(KN).indexOf(a.kind)-Object.keys(KN).indexOf(b.kind));
 $('incL').innerHTML=l.map(x=>`<li><button class="ed" data-id="${esc(x.id)}" aria-label="Sửa ${KN[x.kind]}, ${fmt(x.amt)}">${dot({k:x.kind==='aside'?'kc':'tk',a:{fixed:'tk',usd:'di',other:'ms',aside:'kh'}[x.kind],c:KC[x.kind]},1)}<span><b>${KN[x.kind]}</b><small>${loops(x)?'Lặp lại mỗi tháng':x.kind==='usd'?`${x.usd.toLocaleString('vi-VN')} USD × ${fmt(x.rate)}`:'Chỉ tháng này'}${many()&&x.kind!=='aside'?' · '+esc(wname(wid(x))):''}</small></span><span class="a">${fmt(x.amt)}</span></button><button class="del" data-id="${esc(x.id)}" aria-label="Xoá ${KN[x.kind]}">×</button></li>`).join('')||'<li class="empty">Chưa ghi khoản thu nào.</li>'}
/* x là khoản đang sửa. Không có x thì form về trạng thái thêm mới. */
function fillInc(x){incId=x?.id||null;['fixed','usd','other','aside'].forEach(k=>$(k).value='');$('rate').value=(x?.rate||S.rate||0)?(x?.rate||S.rate).toLocaleString('vi-VN'):'';
 if(x)$(x.kind).value=x.kind==='usd'?String(x.usd).replace('.',','):x.amt.toLocaleString('vi-VN');
 $$('#inc [data-k]').forEach(l=>l.hidden=!!x&&l.dataset.k!==x.kind);$('incT').textContent=x?'Sửa '+KN[x.kind].toLowerCase():'Thêm thu nhập';$('incB').textContent=x?'Lưu thay đổi':'Lưu thu nhập';$('incX').hidden=!x;
 $('incN').hidden=!!x&&!loops(x);wChips('iW',x?x.w:undefined);if(x?.kind==='aside')$('iW').hidden=true}
/* Sửa hay xoá khoản lặp lại chỉ tính từ tháng đang xem, các tháng trước giữ nguyên. */
function cutInc(x){if(loops(x)&&x.from<cur)x.to=cur;else S.inc=S.inc.filter(v=>v!==x)}
const incUndo=was=>()=>{[S.inc,S.rate]=JSON.parse(was);change();fillInc();gliding(drawSpend)};
const move=n=>{if(busy)return;cur=shift(cur,n);editing=false;if(incId)fillInc();drawSpend();slide(document.querySelector('div[data-s]:not([hidden])'),n)};
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
const SEGS=['home','tx','split','inc'];
const setSeg=s=>{const was=document.body.dataset.seg;document.body.dataset.seg=s;$$('#seg button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.s===s));$$('div[data-s]').forEach(x=>x.hidden=x.dataset.s!==s);s==='split'?drawSplit():drawSpend();if(s!==was)slide(document.querySelector(`div[data-s=${s}]`),SEGS.indexOf(s)>SEGS.indexOf(was)?1:-1)};
$('seg').onclick=e=>{const b=e.target.closest('button');if(b)setSeg(b.dataset.s)};
/* Thêm dấu chấm mà con trỏ vẫn đứng đúng chỗ đang gõ. Tối đa 12 chữ số. */
const group=i=>{const at=i.selectionStart??i.value.length,right=i.value.slice(at).replace(/\D/g,'').length,ds=i.value.replace(/\D/g,'').slice(0,12),v=num(ds);i.value=v?NF.format(v):right?ds:'';
 let p=i.value.length;for(let n=right;n>0&&p>0;)if(/\d/.test(i.value[--p]))n--;if(right&&i.value[p-1]==='.')p--;if(document.activeElement===i)i.setSelectionRange(p,p)};
document.addEventListener('paste',e=>{const i=e.target;if(!i.matches?.('input[inputmode=numeric]'))return;const v=Math.round(money(e.clipboardData?.getData('text')||''));e.preventDefault();if(!v)return;i.value=String(v).slice(0,12);i.setSelectionRange(i.value.length,i.value.length);i.dispatchEvent(new Event('input',{bubbles:true}))});
$('inc').oninput=e=>{if(e.target.id!=='usd')group(e.target)};
$('inc').onsubmit=async e=>{e.preventDefault();if(busy)return;const v={fixed:num($('fixed').value),usd:dec($('usd').value),other:num($('other').value),aside:num($('aside').value)},rate=num($('rate').value),ks=Object.keys(v).filter(k=>v[k]>0);
 if(!ks.length){toast('Nhập số tiền trước nhé.');return}
 if(v.usd&&!rate){toast('Nhập tỷ giá để quy đổi USD.');$('rate').focus();return}
 const was=JSON.stringify([S.inc,S.rate]),old=S.inc.find(x=>x.id===incId),at=cur;if(rate&&!old)S.rate=rate;
 if(old){const to=old.to||null,same=!loops(old)||old.from>=cur;cutInc(old);S.inc.push(mk(old.kind,same?old.id:null,same?old.from:cur,to))}else ks.forEach(k=>S.inc.push(mk(k)));
 function mk(kind,id,from=cur,to=null){const x={id:id||uid(),kind,from,amt:kind==='usd'?Math.round(v.usd*rate):v[kind]};if(kind==='usd'){x.usd=v.usd;x.rate=rate}if(loops(x))x.to=to;if(kind!=='aside')x.w=pick.iW;return x}
 change();if($('incSum').getBoundingClientRect().top<0)scrollTo({top:0,behavior:calm.matches?'auto':'smooth'});gliding(drawSpend);if(storeOK)await drain(['fixed','usd','other','aside'].map($));
 fillInc();const gain=ks.filter(k=>k!=='aside').reduce((s,k)=>s+(k==='usd'?Math.round(v.usd*rate):v[k]),0);
 if(storeOK)toast(old?'Đã lưu thay đổi.':gain?`Đã cộng ${fmt(gain)} vào thu nhập tháng ${mName(at)}.`:'Đã lưu khoản để riêng.',incUndo(was))};
$('incX').onclick=()=>fillInc();
$('incL').onclick=async e=>{const b=e.target.closest('[data-id]'),x=b&&S.inc.find(v=>v.id===b.dataset.id);if(!x||busy||b.closest('li').inert)return;
 if(b.className==='ed'){fillInc(x);$('inc').scrollIntoView({block:'center',behavior:calm.matches?'auto':'smooth'});$(x.kind).focus({preventScroll:true});return}
 const was=JSON.stringify([S.inc,S.rate]);cutInc(x);change();await fold(b.closest('li'));fillInc();gliding(drawSpend);toast(loops(x)&&x.to?`Đã bỏ ${KN[x.kind].toLowerCase()} từ tháng ${mName(cur)}.`:'Đã xoá '+KN[x.kind].toLowerCase()+'.',incUndo(was))};
$('editB').onclick=async()=>{if(busy)return;if(!editing){editing=true;return drawSpend()}
 const ins=$$('#cats [data-b]');ins.forEach(i=>S.budgets[i.dataset.b]=num(i.value));change();if(storeOK){await drain(ins);toast('Đã lưu ngân sách.')}editing=false;drawSpend()};
$('cats').oninput=e=>group(e.target);
$('txq').oninput=()=>{most=80;drawTx()};

const catChips=()=>$('catChips').innerHTML=CATS.map(c=>`<button type="button" data-k="${c.k}" aria-pressed="${c.k===cat}">${dot(c)}${c.n}</button>`).join('');
$('quick').innerHTML=[20,35,50,100,200,500].map(v=>`<button type="button" data-a="${v}000">${v}k</button>`).join('');
$('method').innerHTML=METHODS.map(m=>`<option>${m}</option>`).join('');
let back,openEl;
const hold=on=>['main','nav','#fab'].forEach(q=>document.querySelector(q).inert=on);
function show(el,focus){back=document.activeElement;openEl=el;el.inert=false;el.scrollTop=0;el.style.transform='';el.classList.add('open');$('scrim').classList.add('on');document.documentElement.classList.add('lock');hold(true);focus.focus({preventScroll:true})}
function closeSheet(){if(!openEl||busy)return;openEl.style.transform='';openEl.classList.remove('open');$('scrim').classList.remove('on');document.documentElement.classList.remove('lock');hold(false);document.activeElement?.blur();openEl.inert=true;openEl=null;back?.focus?.({preventScroll:true});rollover()}
let lastCat='an',lastM=METHODS[0];
function openSheet(x){editId=x?.id||null;cat=x?.cat||lastCat;if(!x)$('method').value=lastM;$('shT').textContent=x?'Sửa khoản chi':'Thêm khoản chi';
 $('amt').value=x?x.amt.toLocaleString('vi-VN'):'';$('note').value=x?.note||'';$('date').value=x?.date||today();
 if(x){if(!METHODS.includes(x.method)&&![...$('method').options].some(o=>o.value===x.method))$('method').add(new Option(x.method));$('method').value=x.method}
 wChips('fW',x?x.w:S.lastW);catChips();show($('sheet'),$('amt'))}
$('fab').onclick=()=>openSheet();$('scrim').onclick=$('shX').onclick=$('bX').onclick=closeSheet;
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
 const b=e.target.closest('[data-id]');if(!b)return;const x=S.expenses.find(v=>v.id===b.dataset.id);if(!x)return;
 const g=S.groups.find(g=>g.bills.some(v=>'g-'+v.id===x.id)),bill=g?.bills.find(v=>'g-'+v.id===x.id);
 if(b.className==='ed'){if(!bill)return openSheet(x);gid=g.id;making=false;setSeg('split');return openBill(bill)}
 S.expenses=S.expenses.filter(v=>v!==x);if(bill)bill.mine=false;change();await fold(b.closest('li'));gliding(drawSpend);toast('Đã xoá '+x.note,()=>{S.expenses.push(x);if(bill)bill.mine=true;change();drawSpend()})};

/* ---------- Thêm, sửa, xoá, chuyển ví ---------- */
$$('.shut').forEach(b=>b.onclick=closeSheet);
let wEdit=null;
function openWallet(w){wEdit=w?.id||null;const b=w?wBal()[w.id]:0;$('wT').textContent=w?'Sửa ví':'Thêm ví';$('wName').value=w?.name||'';$('wAmt').value=b>0?b.toLocaleString('vi-VN'):'';$('wAmt').dataset.b=b;$('wDel').hidden=!w||w.id===MAIN;
 $('wN').textContent=w?'Sửa số này cho khớp với tiền thật bạn đang có. Thu nhập của tháng nào thì vào ví từ ngày 1 tháng đó.':'Số này được cộng thêm vào tổng. Nếu tiền lấy từ ví khác thì để 0, lưu ví rồi bấm Chuyển tiền.';show($('wSheet'),w?$('wAmt'):$('wName'))}
$('wAdd').onclick=()=>openWallet();
$('wList').onclick=e=>{const b=e.target.closest('button');if(b)openWallet(S.wallets.find(w=>w.id===b.dataset.id))};
$('wAmt').oninput=$('mAmt').oninput=e=>{delete e.target.dataset.b;group(e.target)};
const wUndo=()=>{const was=JSON.stringify([S.wallets,S.moves,S.expenses,S.inc,S.groups,S.lastW]);return()=>{[S.wallets,S.moves,S.expenses,S.inc,S.groups,S.lastW]=JSON.parse(was);change();fillInc();gliding(drawSpend)}};
$('wF').onsubmit=async e=>{e.preventDefault();if(busy)return;const name=$('wName').value.trim();if(!name){toast('Đặt tên cho ví nhé.');return}
 if(S.wallets.some(w=>w.id!==wEdit&&plain(w.name)===plain(name))){toast('Đã có ví tên này.');return}
 const back=wUndo(),w=S.wallets.find(w=>w.id===wEdit),v=num($('wAmt').value);
 if(w){w.name=name;if(!('b'in $('wAmt').dataset))w.open+=v-wBal()[w.id]}else S.wallets.push({id:uid(),name,open:v});
 change();if(storeOK)await drain([$('wAmt')]);closeSheet();fillInc();gliding(drawSpend);if(storeOK)toast(w?'Đã lưu '+name:'Đã thêm '+name,back)};
/* Xoá ví thì mọi khoản và số dư của ví đó dồn về ví chính, tổng tiền không đổi. */
$('wDel').onclick=()=>{const w=S.wallets.find(w=>w.id===wEdit);if(!w||w.id===MAIN||busy)return;const back=wUndo(),mv=x=>{if(x.w===w.id)x.w=MAIN};
 S.expenses.forEach(mv);S.inc.forEach(mv);S.groups.forEach(g=>g.bills.forEach(mv));S.moves.forEach(x=>{if(x.from===w.id)x.from=MAIN;if(x.to===w.id)x.to=MAIN});S.moves=S.moves.filter(x=>x.from!==x.to);
 S.wallets.find(x=>x.id===MAIN).open+=w.open;S.wallets=S.wallets.filter(x=>x!==w);if(S.lastW===w.id)S.lastW=MAIN;pick.iW=MAIN;change();closeSheet();fillInc();gliding(drawSpend);toast(`Đã xoá ${w.name}, tiền dồn về ${wname(MAIN)}.`,back)};
$('wMove').onclick=()=>{const o=wBal(),op=S.wallets.map(w=>`<option value="${esc(w.id)}">${esc(w.name)} (${fmt(o[w.id])})</option>`).join('');$('mAmt').value='';$('mFrom').innerHTML=$('mTo').innerHTML=op;$('mFrom').value=S.wallets[0].id;$('mTo').value=S.wallets[1].id;show($('mSheet'),$('mAmt'))};
/* Chọn trùng ví thì đổi ví bên kia. */
$('mF').onchange=e=>{const a=$('mFrom'),b=$('mTo');if(a.value===b.value){const o=e.target===a?b:a;o.value=S.wallets.find(w=>w.id!==a.value).id}};
$('mF').onsubmit=async e=>{e.preventDefault();if(busy)return;const amt=num($('mAmt').value),from=$('mFrom').value,to=$('mTo').value;if(!amt||from===to){toast('Nhập số tiền cần chuyển.');return}
 const back=wUndo();S.moves.push({id:uid(),from,to,amt,date:today(),ts:Date.now()});change();if(storeOK)await drain([$('mAmt')]);closeSheet();gliding(drawSpend);if(storeOK)toast(`Đã chuyển ${fmt(amt)} sang ${wname(to)}`,back)};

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
function drawMe(){
 drawSkins();$('mvSum').textContent=`tổng các ví ${fmt(Object.values(wBal()).reduce((a,b)=>a+b,0))}, ${S.expenses.length} khoản chi`;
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
$('mvExp').onclick=$('exp').onclick=async()=>{const{expenses,groups,inc,rate,wallets,moves,budgets,profile,follow,sent,onlyMine}=S;
 if(await give(`vi-sale-${today()}.json`,'application/json',JSON.stringify({app:'vi-sale',version:3,exported:today(),expenses,groups,inc,rate,wallets,moves,budgets,profile,follow,sent,onlyMine,skin},null,1))){S.lastBackup=today();S.changes=0;save();drawMe()}};
$('csv').onclick=()=>{const c=v=>{v=String(v);if(/^[=+\-@\t]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 give(`chi-tieu-${today()}.csv`,'text/csv','\ufeff'+[['Ngày','Tiêu gì','Danh mục','Trả bằng','Ví','Số tiền'].map(c).join(),...[...S.expenses].sort((a,b)=>a.date.localeCompare(b.date)).map(e=>[c(e.date),c(e.note),c(catOf(e.cat).n),c(e.method),c(wname(wid(e))),e.amt].join())].join('\r\n'))};
$('freshX').onclick=async()=>{S.noFresh=true;save();await fold($('fresh'));$('fresh').hidden=true;$('fresh').inert=false;$('fresh').getAnimations().forEach(a=>a.cancel());toast('Đã ẩn. Khi cần, bạn vào Cá nhân hoá rồi bấm Nhập file.')};
$('imp').onclick=$('freshB').onclick=()=>$('impF').click();
$('mvLink').onclick=()=>copy(new URL('./',location.href).href.split('?')[0],'Đã chép link. Mở Safari rồi dán vào nhé.');
$('impF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 const before=JSON.stringify(S);try{const j=JSON.parse(await f.text());if(j?.app!=='vi-sale')throw 0;
  const int0=v=>Math.round(Number(v)||0),wm=new Map(S.wallets.map(w=>[w.id,w]));(Array.isArray(j.wallets)?j.wallets:[]).forEach(w=>{if(w?.id&&w.name)wm.set(String(w.id),{id:String(w.id),name:String(w.name).slice(0,24),open:int0(w.open)})});S.wallets=[...wm.values()];
  const W=x=>({w:wid({w:String(x.w||MAIN)})}),mm=new Map(S.moves.map(x=>[x.id,x]));(Array.isArray(j.moves)?j.moves:[]).forEach(x=>{if(x?.id&&isDate(x.date)&&int0(x.amt)>0&&wm.has(x.from)&&wm.has(x.to)&&x.from!==x.to)mm.set(String(x.id),{id:String(x.id),from:x.from,to:x.to,amt:int0(x.amt),date:x.date,ts:int0(x.ts)})});S.moves=[...mm.values()];
  const n=v=>Math.max(0,Number(v)||0),ex=(j.expenses||[]).filter(x=>x&&x.id&&isDate(x.date)&&n(x.amt)).map(x=>({id:String(x.id),date:x.date,note:String(x.note||'').slice(0,80),cat:catOf(x.cat).k,method:String(x.method||''),amt:Math.round(n(x.amt)),ts:n(x.ts),...W(x)}));
  const m=new Map(S.expenses.map(x=>[x.id,x]));ex.forEach(x=>m.set(x.id,x));S.expenses=[...m.values()];
  for(const g of Array.isArray(j.groups)?j.groups:[]){if(!g?.id||!g.name||!Array.isArray(g.members))continue;
   const mem=g.members.filter(p=>p?.id&&p.name).map(p=>({id:String(p.id),name:String(p.name).slice(0,30)}));if(!mem.some(p=>p.id===ME))mem.unshift({id:ME,name:'Bạn'});
   const ok=id=>mem.some(p=>p.id===id),int=v=>Math.round(n(v));
   const bills=(g.bills||[]).filter(b=>b?.id&&isDate(b.date)&&int(b.amt)&&ok(b.payer)).map(b=>({id:String(b.id),amt:int(b.amt),note:String(b.note||'').slice(0,80),date:b.date,payer:b.payer,mode:b.mode==='amt'?'amt':'eq',who:(b.who||[]).filter(ok),shares:Object.fromEntries(Object.entries(b.shares||{}).filter(([i,v])=>ok(i)&&int(v)).map(([i,v])=>[i,int(v)])),mine:!!b.mine,cat:catOf(b.cat).k,ts:n(b.ts),...W(b)})).filter(b=>b.mode==='eq'?b.who.length:Object.values(b.shares).reduce((s,v)=>s+v,0)===b.amt);
   const pays=(g.pays||[]).filter(p=>p?.id&&isDate(p.date)&&ok(p.from)&&ok(p.to)&&int(p.amt)).map(p=>({id:String(p.id),from:p.from,to:p.to,amt:int(p.amt),date:p.date,ts:n(p.ts)}));
   const o=S.groups.find(x=>x.id===String(g.id)),both=(a,b)=>[...new Map([...(a||[]),...b].map(x=>[x.id,x])).values()],ng={id:String(g.id),name:String(g.name).slice(0,40),members:both(o?.members,mem),bills:both(o?.bills,bills),pays:both(o?.pays,pays)};
   if(o)S.groups[S.groups.indexOf(o)]=ng;else S.groups.push(ng)}
  /* File bản cũ (j.incomes): tiền cố định và khoản để riêng trong file thay cho khoản đang chạy, để không bị cộng đôi. */
  const v1=!Array.isArray(j.inc),got=v1?fromMonths(j.incomes):{list:j.inc,rate:n(j.rate)},mon=v=>/^\d{4}-\d{2}$/.test(v||'');
  const inc=got.list.filter(x=>x?.id&&KN[x.kind]&&mon(x.from)&&n(x.amt)).map(x=>({id:String(x.id),kind:x.kind,from:x.from,amt:Math.round(n(x.amt)),...(x.kind==='usd'?{usd:n(x.usd),rate:n(x.rate)}:{}),...(loops(x)?{to:mon(x.to)?x.to:null}:{}),...(x.kind==='aside'?{}:W(x))}));
  if(v1)for(const k of['fixed','aside']){const at=inc.filter(x=>x.kind===k).map(x=>x.from).sort()[0];if(!at)continue;S.inc=S.inc.filter(x=>x.kind!==k||x.from<at);S.inc.forEach(x=>{if(x.kind===k&&(!x.to||x.to>at))x.to=at})}
  /* Khoản lặp lại đã bị cắt ở một trong hai bên thì giữ chỗ cắt sớm hơn. Nếu máy này có khoản lặp lại đang chạy mà file không biết, còn file lại mang khoản mới sang, thì lấy theo file để không cộng đôi. */
  const im=new Map(S.inc.map(x=>[x.id,x]));
  if(!v1)for(const k of['fixed','aside']){const here=S.inc.filter(x=>x.kind===k),there=inc.filter(x=>x.kind===k),known=new Set(there.map(x=>x.id));if(there.some(x=>!im.has(x.id)&&!x.to)&&here.some(x=>!x.to&&!known.has(x.id))){const at=there.filter(x=>!im.has(x.id)).map(x=>x.from).sort()[0];here.forEach(x=>{if(known.has(x.id))return;if(x.from>=at)im.delete(x.id);else if(!x.to||x.to>at)x.to=at})}}
  inc.forEach(x=>{const o=im.get(x.id),to=[o?.to,x.to].filter(Boolean).sort()[0]||null;im.set(x.id,loops(x)?{...x,to}:x)});S.inc=[...im.values()];if(got.rate)S.rate=got.rate;
  CATS.forEach(c=>{if(j.budgets&&c.k in j.budgets)S.budgets[c.k]=n(j.budgets[c.k])});
  S.profile=[...new Set([...S.profile,...(j.profile||[]).filter(t=>LABEL[t])])];
  (j.follow||[]).forEach(b=>{b=String(b).slice(0,40);if(b&&!isF(b))S.follow.push(b)});
  (Array.isArray(j.sent)?j.sent:[]).forEach(b=>{b=String(b);if(isF(b)&&!S.sent.includes(b))S.sent.push(b)});if(j.onlyMine===true)S.onlyMine=true;
  /* App cài với icon nào thì giữ giao diện của icon đó, trừ khi máy này chưa chọn gì. */
  if(!S.skin&&!self.SKINASK&&SKINS[j.skin])S.skin=j.skin;
  const after=()=>{setSkin(skinOf());fillInc();go(document.body.dataset.view)};
  change();after();toast(`Đã nhập ${ex.length} khoản chi. Tổng các ví: ${fmt(Object.values(wBal()).reduce((a,b)=>a+b,0))}.`,()=>{S=JSON.parse(before);save();after()});
 }catch(x){S=JSON.parse(before);toast('File này không phải file sao lưu của app, hoặc đã bị hỏng.')}};

/* ---------- Khởi động ---------- */
setSkin(skinOf());fillInc();go('spend');pull();if(broken)toast('Dữ liệu trên máy bị lỗi. App đã cất riêng bản lỗi, bạn hãy nhập file sao lưu gần nhất.');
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
