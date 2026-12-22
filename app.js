{
const $=id=>document.getElementById(id),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(n).toLocaleString('vi-VN')+'đ';
const num=s=>Number(String(s).replace(/\D/g,''))||0;
const dec=s=>parseFloat(String(s).replace(',','.'))||0;
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const today=()=>iso(new Date());
const plus=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return iso(d)};
const dm=s=>pad(parse(s).getDate())+'/'+pad(parse(s).getMonth()+1);
const dmy=s=>dm(s)+'/'+s.slice(0,4);
const plain=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').trim();
const okUrl=u=>/^https:\/\//.test(u||'');
const isDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&iso(parse(s))===s;
const WD=['Chủ nhật','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'];

/* ---------- Dữ liệu trên máy ---------- */
const LS='visale-data-v1',LD='visale-deals-v1';
const blank=()=>({expenses:[],incomes:{},budgets:{},profile:[],follow:[],sent:[],onlyMine:false,lastBackup:null,changes:0});
let S=blank(),storeOK=true;
const load=()=>{try{const j=JSON.parse(localStorage.getItem(LS));if(j)S={...blank(),...j}}catch(e){storeOK=false}};
const save=()=>{try{localStorage.setItem(LS,JSON.stringify(S));storeOK=true}catch(e){storeOK=false;toast('Máy không cho lưu dữ liệu. Hãy xuất file sao lưu ngay.')}};
const change=()=>{S.changes++;save()};
load();

let toastT,undoFn;
function toast(t,undo){const el=$('toast');el.firstChild.textContent=t;undoFn=undo;el.lastChild.hidden=!undo;el.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),undo?6000:3500)}
$('toast').lastChild.onclick=()=>{undoFn?.();$('toast').classList.remove('on')};

/* ---------- Tab ---------- */
function go(v){document.body.dataset.view=v;$$('[data-v]').forEach(x=>x.hidden=x.dataset.v!==v);
 $$('#nav button').forEach(b=>b.dataset.go===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
 scrollTo(0,0);({spend:drawSpend,sale:drawSale,find:drawFind,me:drawMe})[v]()}
$('nav').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.go)};

/* ---------- Chi tiêu ---------- */
const IC={an:'<path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 2-3 4-3 7h3v11"/>',di:'<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M9 17h6l-3-8H9M14 6h3l1 11"/>',ms:'<path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/>',gt:'<path d="M4 8a2 2 0 0 0 0 4v4h16v-4a2 2 0 0 1 0-4V4H4zM10 4v12"/>',kc:'<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>',tk:'<path d="M5 11a7 6 0 0 1 13-2h2v5h-2a7 7 0 0 1-3 3v3h-3v-2h-2v2H7v-3a6 6 0 0 1-2-6zM15 11h.01"/>',kh:'<circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/>'};
const CATS=[{k:'an',n:'Ăn uống',c:'#ff5b4a'},{k:'di',n:'Đi lại',c:'#2f9bff'},{k:'ms',n:'Mua sắm',c:'#a855f7'},{k:'gt',n:'Giải trí',c:'#ff9f1c'},{k:'kc',n:'Quỹ khẩn cấp',c:'#0ea5a4'},{k:'tk',n:'Tiết kiệm',c:'#16a34a'},{k:'kh',n:'Khác',c:'#8b8aa0'}];
const METHODS=['QR ngân hàng','Thẻ','Chuyển khoản','Tiền mặt','Ví điện tử'];
const catOf=k=>CATS.find(c=>c.k===k)||CATS[6];
const dot=(c,lg)=>`<span class="dot${lg?' lg':''}" style="background:${c.c}"><svg viewBox="0 0 24 24">${IC[c.k]}</svg></span>`;
const monthOf=s=>s.slice(0,7);
let cur=monthOf(today()),editing=false,editId=null,cat='an';
const shift=(m,n)=>{const[y,mm]=m.split('-').map(Number);return monthOf(iso(new Date(y,mm-1+n,1)))};
/* Tháng chưa nhập thì lấy tiền cố định, tỷ giá, khoản để riêng của tháng gần nhất trước đó. */
function incomeOf(m){if(S.incomes[m])return S.incomes[m];const p=Object.keys(S.incomes).filter(k=>k<m).sort().pop(),x=S.incomes[p]||{};return{fixed:x.fixed||0,usd:0,rate:x.rate||0,other:0,aside:x.aside||0}}
const total=x=>x.fixed+x.usd*x.rate+x.other;

function drawSpend(){
 const[y,m]=cur.split('-').map(Number),inc=incomeOf(cur),income=total(inc);
 $('perLabel').textContent=`${m}/${y}`;$('incM').textContent=`${m}/${y}`;
 const list=S.expenses.filter(e=>monthOf(e.date)===cur).sort((a,b)=>b.date.localeCompare(a.date)||b.ts-a.ts);
 const spent=list.reduce((s,e)=>s+e.amt,0),left=income-spent,p=income?spent/income*100:0;
 $('left').textContent=fmt(left);$('left').classList.toggle('neg',left<0);
 $('meter').style.width=Math.min(100,p)+'%';$('pct').textContent=income?`Đã dùng ${Math.round(p)}%`:'Nhập thu nhập ở phần Thu nhập';
 $('sSpent').textContent=fmt(spent);$('sInc').textContent=fmt(income);$('sFix').textContent=fmt(inc.aside);
 const last=new Date(y,m,0).getDate(),days=cur===monthOf(today())?last-new Date().getDate()+1:0;
 $('sDay').textContent=days&&income?`${fmt(Math.max(0,left)/days)}/ngày · còn ${days} ngày`:'';
 const by={};list.forEach(e=>{const k=catOf(e.cat).k;by[k]=(by[k]||0)+e.amt});
 const rows=CATS.filter(c=>editing||S.budgets[c.k]||by[c.k]);
 $('cats').innerHTML=rows.map(c=>{const s=by[c.k]||0,b=S.budgets[c.k]||0,q=b?s/b*100:0;
  return `<div class="crow">${dot(c,1)}<div><div class="row"><span>${c.n}</span>${editing?`<input data-b="${c.k}" inputmode="numeric" value="${b?b.toLocaleString('vi-VN'):''}" placeholder="0" aria-label="Ngân sách ${c.n}">`:`<em class="${b&&q>100?'over':''}">${fmt(s)}${b?' / '+fmt(b):''}</em>`}</div>${b?`<div class="bar"><i style="width:${Math.min(100,q)}%;background:${q>100?'var(--bad)':c.c}"></i></div>`:''}</div></div>`}).join('')||'<p class="note">Chưa đặt ngân sách. Bấm Sửa để đặt mức cho từng mục.</p>';
 $('editB').textContent=editing?'Lưu':'Sửa';
 const parts=CATS.filter(c=>by[c.k]).sort((a,b)=>by[b.k]-by[a.k]);let acc=0;
 $('donut').style.background=spent?'conic-gradient('+parts.map(c=>{const a=acc/spent*360;acc+=by[c.k];return`${c.c} ${a}deg ${acc/spent*360}deg`}).join()+')':'var(--soft)';
 $('donutC').innerHTML=spent?`<b>${fmt(spent)}</b>đã tiêu`:'Chưa có<br>khoản chi';
 $('leg').innerHTML=parts.map(c=>`<li>${dot(c)}<span>${c.n}<em>${fmt(by[c.k])} · ${Math.round(by[c.k]/spent*100)}%</em></span></li>`).join('')||'<li class="sub">Bấm nút + để ghi khoản chi đầu tiên của tháng.</li>';
 $('pieT').textContent=parts.length?`${parts[0].n} chiếm ${Math.round(by[parts[0].k]/spent*100)}% tháng này`:'Tiền đi đâu trong tháng';
 const q=plain($('txq').value),shown=list.filter(e=>!q||plain(e.note+' '+catOf(e.cat).n+' '+e.method).includes(q));
 let day='',h='';
 for(const e of shown){if(e.date!==day){day=e.date;h+=`<li class="day"><span>${WD[parse(day).getDay()]}, ${dm(day)}</span><span>${fmt(shown.filter(x=>x.date===day).reduce((s,x)=>s+x.amt,0))}</span></li>`}
  const c=catOf(e.cat);h+=`<li><button class="ed" data-id="${esc(e.id)}" aria-label="Sửa ${esc(e.note)}, ${fmt(e.amt)}">${dot(c,1)}<span><b>${esc(e.note)}</b><small>${c.n} · ${esc(e.method)}</small></span><span class="a">-${fmt(e.amt)}</span></button><button class="del" data-id="${esc(e.id)}" aria-label="Xoá ${esc(e.note)}">×</button></li>`}
 $('rows').innerHTML=h||`<li class="empty">${q?'Không có khoản nào khớp.':'Chưa có khoản chi nào trong tháng này.'}</li>`;
}
function fillInc(){const x=incomeOf(cur),v=n=>n?n.toLocaleString('vi-VN'):'';$('fixed').value=v(x.fixed);$('usd').value=x.usd||'';$('rate').value=v(x.rate);$('other').value=v(x.other);$('aside').value=v(x.aside);sumInc()}
const readInc=()=>({fixed:num($('fixed').value),usd:dec($('usd').value),rate:num($('rate').value),other:num($('other').value),aside:num($('aside').value)});
const sumInc=()=>$('incSum').textContent=fmt(total(readInc()));
const move=n=>{cur=shift(cur,n);editing=false;fillInc();drawSpend()};
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('seg').onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('#seg button').forEach(x=>x.setAttribute('aria-pressed',x===b));$$('div[data-s]').forEach(x=>x.hidden=x.dataset.s!==b.dataset.s)};
const group=i=>{const v=num(i.value);i.value=v?v.toLocaleString('vi-VN'):''};
$('inc').oninput=e=>{if(e.target.id!=='usd')group(e.target);sumInc()};
$('inc').onsubmit=e=>{e.preventDefault();const x=readInc();if(x.usd&&!x.rate){toast('Nhập tỷ giá để quy đổi USD.');$('rate').focus();return}
 S.incomes[cur]=x;change();drawSpend();document.activeElement.blur();toast('Đã lưu thu nhập.')};
$('editB').onclick=()=>{if(editing){$$('[data-b]').forEach(i=>S.budgets[i.dataset.b]=num(i.value));change();toast('Đã lưu ngân sách.')}editing=!editing;drawSpend()};
$('cats').oninput=e=>group(e.target);
$('txq').oninput=drawSpend;

const catChips=()=>$('catChips').innerHTML=CATS.map(c=>`<button type="button" data-k="${c.k}" aria-pressed="${c.k===cat}">${dot(c)}${c.n}</button>`).join('');
$('quick').innerHTML=[20,35,50,100,200,500].map(v=>`<button type="button" data-a="${v}000">${v}k</button>`).join('');
$('method').innerHTML=METHODS.map(m=>`<option>${m}</option>`).join('');
let back;
function openSheet(x){back=document.activeElement;editId=x?.id||null;cat=x?.cat||cat;$('shT').textContent=x?'Sửa khoản chi':'Thêm khoản chi';
 $('amt').value=x?x.amt.toLocaleString('vi-VN'):'';$('note').value=x?.note||'';$('date').value=x?.date||today();
 if(x){if(!METHODS.includes(x.method)&&![...$('method').options].some(o=>o.value===x.method))$('method').add(new Option(x.method));$('method').value=x.method}
 catChips();$('sheet').inert=false;$('sheet').classList.add('open');$('scrim').classList.add('on');$('amt').focus({preventScroll:true})}
function closeSheet(){$('sheet').classList.remove('open');$('scrim').classList.remove('on');document.activeElement?.blur();$('sheet').inert=true;back?.focus?.({preventScroll:true})}
$('fab').onclick=()=>openSheet();$('scrim').onclick=$('shX').onclick=closeSheet;
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('sheet').classList.contains('open'))closeSheet()});
$('amt').oninput=e=>group(e.target);
$('quick').onclick=e=>{const b=e.target.closest('button');if(b)$('amt').value=Number(b.dataset.a).toLocaleString('vi-VN')};
$('catChips').onclick=e=>{const b=e.target.closest('button');if(b){cat=b.dataset.k;$$('#catChips button').forEach(x=>x.setAttribute('aria-pressed',x===b))}};
$('f').onsubmit=e=>{e.preventDefault();const amt=num($('amt').value),note=$('note').value.trim(),date=$('date').value;
 if(!amt||!note||!isDate(date)){toast('Điền số tiền và khoản chi trước nhé.');return}
 const old=S.expenses.find(v=>v.id===editId);
 const x={id:old?.id||Date.now().toString(36)+Math.random().toString(36).slice(2,6),date,note,cat,method:$('method').value,amt,ts:old?.ts||Date.now()};
 S.expenses=S.expenses.filter(v=>v.id!==x.id).concat(x);change();
 if(monthOf(date)!==cur){cur=monthOf(date);fillInc()}
 closeSheet();drawSpend();if(storeOK)toast('Đã lưu: '+note);navigator.storage?.persist?.().catch(()=>{})};
$('rows').onclick=e=>{const b=e.target.closest('[data-id]');if(!b)return;const x=S.expenses.find(v=>v.id===b.dataset.id);if(!x)return;
 if(b.className==='ed')return openSheet(x);
 S.expenses=S.expenses.filter(v=>v!==x);change();drawSpend();toast('Đã xoá '+x.note,()=>{S.expenses.push(x);change();drawSpend()})};

/* ---------- Cá nhân hoá: danh mục lựa chọn ---------- */
const BANKS=[['tcb','Techcombank',[['priority-debit','Debit Priority Visa Signature'],['eco','Visa Eco'],['debit','Debit khác'],['credit','Thẻ tín dụng']]],
 ...[['vcb','Vietcombank'],['mb','MB Bank'],['acb','ACB'],['vpbank','VPBank'],['tpbank','TPBank'],['bidv','BIDV'],['vietin','VietinBank'],['sacombank','Sacombank'],['vib','VIB'],['hsbc','HSBC']].map(b=>[...b,[['debit','Thẻ debit'],['credit','Thẻ tín dụng']]])];
const GROUPS=[['wallet','Ví và app thanh toán',[['momo','MoMo'],['zalopay','ZaloPay'],['vnpay','VNPAY'],['shopeepay','ShopeePay'],['viettel','Viettel Money']]],
 ['app','Đặt xe và giao đồ ăn',[['grab','Grab'],['be','Be'],['shopeefood','ShopeeFood'],['xanhsm','Xanh SM']]],
 ['app','Sàn mua sắm',[['shopee','Shopee'],['lazada','Lazada'],['tiktok','TikTok Shop'],['tiki','Tiki']]]];
const LABEL={};BANKS.forEach(([k,n,cs])=>{LABEL['bank:'+k]=n;cs.forEach(([c,l])=>LABEL[k+':'+c]=l.includes(n)?l:l+' '+n)});
GROUPS.forEach(([p,,xs])=>xs.forEach(([k,n])=>LABEL[p+':'+k]=n));
const has=t=>S.profile.includes(t);

/* ---------- Săn sale ---------- */
const SC=[['all','Tất cả'],['san','Sàn mua sắm'],['thoitrang','Thời trang'],['lamdep','Làm đẹp'],['congnghe','Công nghệ'],['anuong','Ăn uống'],['dilai','Đi lại'],['giaitri','Giải trí'],['nganhang','Ngân hàng']];
let D={updated:null,watch:[],events:[],deals:[]},sc='all',offline=false;
const valid=d=>d&&Array.isArray(d.deals)&&isDate(d.updated);
const clean=d=>({updated:d.updated,watch:(d.watch||[]).map(String),events:(d.events||[]).filter(e=>isDate(e.start)&&isDate(e.end)),deals:d.deals.filter(x=>x&&x.id&&x.title)});
try{const j=JSON.parse(localStorage.getItem(LD));if(valid(j))D=clean(j)}catch(e){}
const live=()=>D.deals.filter(d=>!d.end||d.end>=today());
const missing=d=>(d.need||[]).filter(g=>!g.some(has));
const usable=d=>!missing(d).length;
const follows=d=>S.follow.some(f=>plain(d.brand+' '+d.title).includes(plain(f)));
const nextDay=d=>{for(let i=0;i<7;i++){const s=plus(today(),i);if(d.days.includes(parse(s).getDay())&&(!d.end||s<=d.end)&&(!d.start||s>=d.start))return s}};
function when(d){const t=today();
 if(d.start&&d.start>t)return[`${d.start===d.end?'Chỉ ngày '+dm(d.start):'Từ '+dm(d.start)+(d.end?' đến '+dm(d.end):'')}`,0];
 let a=d.end===t?'Hết hạn hôm nay':d.end===plus(t,1)?'Hết hạn ngày mai':d.end?'Đến '+dmy(d.end):'Nguồn không ghi hạn';
 if(d.days){const n=nextDay(d);if(n)a+=n===t?' · dùng được hôm nay':' · lần tới '+dm(n)}
 return[a,d.end&&d.end<=plus(t,2)]}
const VC={san:'#a855f7',thoitrang:'#ff5b4a',lamdep:'#e0529c',congnghe:'#2f7bff',anuong:'#ff5b4a',dilai:'#1c8fe0',giaitri:'#e07a00',nganhang:'#168a52'};
function card(d){const miss=missing(d),[w,soon]=when(d);
 const st=d.who?`<span class="need">${esc(d.who)}</span>`:!(d.need||[]).length?'<span class="ok">Ai cũng dùng được</span>':!miss.length?'<span class="ok">✓ Bạn dùng được</span>':`<span class="need">Cần ${esc(miss.map(g=>g.map(t=>LABEL[t]||t).join(' hoặc ')).join(' và '))}</span>`;
 return `<article class="deal"><div class="l1"><span>${esc(d.brand)}</span>${st}</div><div class="val" style="color:light-dark(color-mix(in srgb,${VC[d.cat]||'#2f5bff'} 78%,#000),color-mix(in srgb,${VC[d.cat]||'#2f5bff'} 65%,#fff))">${esc(d.value)}</div><h3>${esc(d.title)}</h3><p>${esc(d.desc)}</p><div class="l3"><span class="${soon?'soon':''}">${esc(w)}</span>${d.code?`<button type="button" class="code" data-copy="${esc(d.code)}">Chép mã ${esc(d.code)}</button>`:''}</div><div class="l3">${okUrl(d.src)?`<a class="srcl" href="${esc(d.src)}" target="_blank" rel="noopener noreferrer">Xem nguồn</a>`:'<span></span>'}${okUrl(d.url)?`<a class="go" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Mở ${esc(d.brand)}</a>`:''}</div></article>`}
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
 try{const r=await fetch('deals.json',{cache:'no-cache'});if(!r.ok)throw 0;const j=await r.json();if(!valid(j))throw 0;D=clean(j);offline=!navigator.onLine;try{localStorage.setItem(LD,JSON.stringify(j))}catch(e){}}catch(e){offline=true}
 redraw()}
const redraw=()=>{const v=document.body.dataset.view;if(v==='sale')drawSale();if(v==='find')drawFind();if(v==='me')drawFollow()};

/* ---------- Tìm kiếm ---------- */
const isF=b=>S.follow.some(f=>plain(f)===plain(b));
const watched=b=>D.watch.some(w=>plain(w)===plain(b));
function ask(q){const mine=S.profile.map(t=>LABEL[t]).filter(Boolean);
 return `Tìm trên web ưu đãi, mã giảm giá và đợt sale mới nhất còn hạn của "${q}" tại TP.HCM, Việt Nam. Hôm nay là ${dmy(today())}.${mine.length?` Tôi đang dùng: ${mine.join(', ')}. Ưu tiên ưu đãi tôi dùng được.`:''} Trả lời bằng tiếng Việt, ghi mức giảm, điều kiện, hạn dùng và link nguồn. Nếu không thấy ưu đãi còn hạn thì nói rõ.`}
function drawFind(){const raw=$('q').value.trim(),q=plain(raw);
 if(!q){const names=[...new Set([...S.follow,...live().map(d=>d.brand)])];
  $('found').innerHTML=names.length?`<p class="note">Đang có trong danh sách</p><div class="chips wrap">${names.map(n=>`<button type="button" data-q="${esc(n)}" style="background:var(--card)">${esc(n)}</button>`).join('')}</div>`:'';return}
 const ws=q.split(/\s+/),hit=live().filter(d=>{const h=plain([d.brand,d.title,d.desc,d.value,SC.find(c=>c[0]===d.cat)?.[1]].join(' '));return ws.every(w=>h.includes(w))}).sort(rank);
 $('found').innerHTML=`<div class="card"><h2>${hit.length?`${hit.length} ưu đãi khớp “${esc(raw)}”`:`Chưa có “${esc(raw)}” trong danh sách`}</h2><p class="note">${hit.length?'Muốn tìm thêm thì hỏi Claude.':'Hỏi Claude để tìm sale mới nhất, hoặc theo dõi để đánh dấu brand này.'} Cần có mạng và tài khoản Claude của bạn.</p><div class="btns"><a class="go" href="https://claude.ai/new?q=${encodeURIComponent(ask(raw))}" target="_blank" rel="noopener noreferrer">Tìm bằng Claude</a><button type="button" data-f="${esc(raw)}">${isF(raw)?'Bỏ theo dõi':'Theo dõi'}</button><button type="button" data-copy="${esc(ask(raw))}">Chép câu hỏi</button></div></div>`+hit.map(card).join('')}
$('q').oninput=drawFind;$('ff').onsubmit=e=>{e.preventDefault();$('q').blur()};
$('found').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.q){$('q').value=b.dataset.q;drawFind()}if(b.dataset.f){follow(b.dataset.f);drawFind()}};
function follow(n){n=n.trim().slice(0,40);if(!n)return;if(isF(n)){S.follow=S.follow.filter(f=>plain(f)!==plain(n));S.sent=S.sent.filter(f=>plain(f)!==plain(n));toast('Đã bỏ theo dõi '+n)}
 else{S.follow.push(n);toast(watched(n)?'Đã theo dõi '+n:'Đã thêm '+n+'. Gửi danh sách ở mục Cá nhân hoá.')}change()}

/* ---------- Cá nhân hoá ---------- */
const chip=(t,n)=>`<button type="button" data-t="${t}" aria-pressed="${has(t)}">${n}</button>`;
function drawMe(){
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
$('sendF').onclick=async e=>{if(e.target.id!=='sendB')return;const w=waiting(),t='Thêm các brand này vào danh sách sale cập nhật hằng tuần: '+w.join(', ');
 try{await navigator.clipboard.writeText(t);S.sent=w;save();drawFollow();toast('Đã chép. Dán vào dự án trên Claude nhé.')}catch(x){toast('Máy không cho chép tự động. Hãy nhắn tên brand cho Claude.')}};

/* ---------- Sao lưu ---------- */
async function give(name,type,text){if(self.PREVIEW_DEALS){toast('Bản xem thử không xuất file được, app thật thì có.');return false}const file=new File([text],name,{type});
 if(navigator.canShare?.({files:[file]})&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({files:[file]});return true}catch(e){if(e.name==='AbortError')return false}}
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);return true}
$('exp').onclick=async()=>{const{expenses,incomes,budgets,profile,follow}=S;
 if(await give(`vi-sale-${today()}.json`,'application/json',JSON.stringify({app:'vi-sale',version:1,exported:today(),expenses,incomes,budgets,profile,follow},null,1))){S.lastBackup=today();S.changes=0;save();drawMe()}};
$('csv').onclick=()=>{const c=v=>{v=String(v);if(/^[=+\-@\t]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};
 give(`chi-tieu-${today()}.csv`,'text/csv','\ufeff'+[['Ngày','Tiêu gì','Danh mục','Trả bằng','Số tiền'].map(c).join(),...[...S.expenses].sort((a,b)=>a.date.localeCompare(b.date)).map(e=>[c(e.date),c(e.note),c(catOf(e.cat).n),c(e.method),e.amt].join())].join('\r\n'))};
$('imp').onclick=()=>$('impF').click();
$('impF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const j=JSON.parse(await f.text());if(j.app!=='vi-sale')throw 0;const before=JSON.stringify(S);
  const n=v=>Math.max(0,Number(v)||0),ex=(j.expenses||[]).filter(x=>x&&x.id&&isDate(x.date)&&n(x.amt)).map(x=>({id:String(x.id),date:x.date,note:String(x.note||'').slice(0,80),cat:catOf(x.cat).k,method:String(x.method||''),amt:n(x.amt),ts:n(x.ts)}));
  const m=new Map(S.expenses.map(x=>[x.id,x]));ex.forEach(x=>m.set(x.id,x));S.expenses=[...m.values()];
  for(const[k,v]of Object.entries(j.incomes||{}))if(/^\d{4}-\d{2}$/.test(k)&&v)S.incomes[k]={fixed:n(v.fixed),usd:n(v.usd),rate:n(v.rate),other:n(v.other),aside:n(v.aside)};
  CATS.forEach(c=>{if(j.budgets&&c.k in j.budgets)S.budgets[c.k]=n(j.budgets[c.k])});
  S.profile=[...new Set([...S.profile,...(j.profile||[]).filter(t=>LABEL[t])])];
  (j.follow||[]).forEach(b=>{b=String(b).slice(0,40);if(b&&!isF(b))S.follow.push(b)});
  change();fillInc();drawMe();toast(`Đã nhập file, ${ex.length} khoản chi.`,()=>{S=JSON.parse(before);save();fillInc();drawMe()});
 }catch(x){toast('File này không phải file sao lưu của app.')}};

/* ---------- Khởi động ---------- */
fillInc();go('spend');pull();
let seen=today();
addEventListener('online',pull);addEventListener('offline',()=>{offline=true;redraw()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;pull();
 if(seen!==today()){const old=monthOf(seen);seen=today();if(cur===old&&monthOf(seen)!==old&&!$('sheet').classList.contains('open')){cur=monthOf(seen);fillInc()}if(!editing)drawSpend()}});
const banner=(t,b,fn)=>{$('bannerT').textContent=t;$('bannerB').textContent=b;$('bannerB').onclick=fn;$('banner').hidden=false};
const ios=/iPhone|iPad/.test(navigator.userAgent),alone=navigator.standalone||matchMedia('(display-mode:standalone)').matches;
if(ios&&!alone&&!self.PREVIEW_DEALS)banner('Bấm Chia sẻ, chọn Thêm vào MH chính, rồi mới nhập dữ liệu trong app.','Đã hiểu',()=>$('banner').hidden=true);
if('serviceWorker'in navigator&&!self.PREVIEW_DEALS){let asked=false;
 navigator.serviceWorker.register('sw.js').then(r=>{const offer=w=>banner('Có bản mới của app.','Tải lại',()=>{asked=true;w.postMessage('update')});
  if(r.waiting&&navigator.serviceWorker.controller)offer(r.waiting);
  r.addEventListener('updatefound',()=>{const w=r.installing;w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)offer(w)})})}).catch(()=>{});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(asked)location.reload()})}
}
