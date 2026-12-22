/* Trang cài đặt: chọn biểu tượng rồi làm theo các bước hợp với máy đang dùng.
   Mỗi biểu tượng là một trang riêng vì iPhone lấy biểu tượng ghi sẵn trong trang lúc thêm vào màn hình chính. */
'use strict';
(()=>{
const skin=document.body.dataset.icon,ua=navigator.userAgent;
if(navigator.standalone||['standalone','fullscreen','minimal-ui'].some(m=>matchMedia(`(display-mode:${m})`).matches)){location.replace('./?giao-dien='+skin);return}

let ask=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;showInstall()});
addEventListener('appinstalled',()=>{ask=null;showInstall(true)});

const $=id=>document.getElementById(id);
const ipad=/iPad/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1),ios=ipad||/iPhone|iPod/.test(ua),android=!ios&&/Android/.test(ua);
const inApp=/Zalo|FBAN|FBAV|FB_IAB|Messenger|Instagram|\bLine\/|musical_ly|TikTok|BytedanceWebview|trill/i.test(ua),otherIos=ios&&/CriOS|FxiOS|EdgiOS|OPT\//.test(ua);

/* Chỉ đọc, không bao giờ sửa dữ liệu của app. */
function hasData(){try{const d=JSON.parse(localStorage.getItem('visale-data-v1'));if(!d)return false;
 const some=x=>Array.isArray(x)&&x.length>0;
 return some(d.expenses)||some(d.groups)||some(d.inc)||some(d.moves)||Object.values(d.incomes||{}).some(m=>m&&Object.values(m).some(v=>Number(v)>0))||(Array.isArray(d.wallets)&&(d.wallets.length>1||d.wallets.some(w=>w&&Number(w.open))))}catch(e){return false}}

const svg=(b,w=2)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
const g=b=>`<span class="g">${svg(b)}</span>`;
const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="1.6" fill="currentColor" stroke="none"/>`;
const SHARE=g('<path d="M12 15V3M8 6.5 12 3l4 3.500M7.500 10H5.500v11h13V10h-2"/>'),DOTS=g(dot(5,12)+dot(12,12)+dot(19,12)),MENU=g(dot(12,5)+dot(12,12)+dot(12,19));
const steps=a=>`<ol class="steps">${a.map(x=>`<li>${x}</li>`).join('')}</ol>`;
const name={goc:'Nguyên bản',thong:'Đồi thông',den:'Đèn lồng',meo:'Mèo thần tài'};
const here=location.origin+location.pathname;

const icons=Object.keys(name).map(k=>`<a href="cai-${k}.html" data-k="${k}"${k===skin?' aria-current="true"':''}><img src="icons/${k==='goc'?'icon':k}-192.png" alt="" width="92" height="92">${name[k]}${k===skin?`<span class="tick">${svg('<path d="m5 12.500 4.500 4.500L19 7.500"/>',3)}</span>`:''}</a>`).join('');

const data=!hasData()?'':`<div class="card" id="data"><h2>Trình duyệt này đang có dữ liệu của bạn</h2>${ios
 ?'<p>App ngoài màn hình chính lưu dữ liệu riêng, nên lúc đầu sẽ trống. Bạn mang dữ liệu sang như sau:</p>'
 :'<p>Bạn nên lưu một bản trước khi cài. Nếu app mới mở ra bị trống thì nhập lại từ file đó.</p>'}${steps(['Mở app tại đây, vào <b>Cá nhân hoá</b>, bấm <b>Xuất file sao lưu</b>.','Quay lại trang này và cài app theo các bước bên dưới.','Mở app mới, bấm <b>Nhập file sao lưu</b> và chọn file vừa lưu.'])}<a class="b" href="./?web=phien">Mở app để xuất dữ liệu</a></div>`;

const copy=(label,alt)=>`<button type="button" class="b${alt?' alt':''}" id="copy">${label}</button><p class="ok" id="copied" role="status"></p><input class="url" id="url" aria-label="Link trang này" readonly hidden>`;

const first=!inApp?'':`<div class="card"><h2>Mở bằng ${ios?'Safari':'trình duyệt'} trước</h2><p>Bạn đang xem trong một app khác nên chưa cài được. Chọn biểu tượng bên dưới, chép link, rồi dán vào ${ios?'Safari':'Chrome'}.</p>${copy('Chép link')}</div>`;

const iosSteps=()=>steps([
 otherIos?`Bấm nút Chia sẻ ${SHARE} cạnh thanh địa chỉ.<small>Nếu không thấy, bạn mở trang này bằng Safari nhé.</small>`
 :ipad?`Bấm nút Chia sẻ ${SHARE} ở góc trên bên phải.<small>Nếu không thấy, bấm ${DOTS} rồi chọn <b>Chia sẻ</b>.</small>`
 :`Bấm nút ${DOTS} ở góc dưới bên phải, rồi chọn <span class="nw"><b>Chia sẻ</b> ${SHARE}.</span><small>Nếu thấy sẵn nút ${SHARE} trên thanh công cụ thì bấm luôn nút đó.</small>`,
 `Chọn <b>Thêm vào MH chính</b>.<small>Nếu chưa thấy, kéo xuống hoặc bấm <span class="nw"><b>Thêm</b> ${DOTS}.</span></small>`,
 'Bấm <b>Thêm</b>.<small>Nếu có mục <b>Mở dưới dạng ứng dụng web</b>, bạn cứ để bật.</small>',
 'Mở <b>Ví &amp; Sale</b> từ màn hình chính.']);
const menuSteps=()=>android?steps([`Bấm nút ${MENU} của trình duyệt.`,'Chọn <b>Thêm vào màn hình chính</b> hoặc <b>Cài đặt ứng dụng</b>.','Bấm <b>Cài đặt</b> hoặc <b>Thêm</b>, rồi mở app từ màn hình chính.'])
 :`<p class="note">Trên Chrome hoặc Edge, bấm biểu tượng cài đặt ở cuối thanh địa chỉ. Trên Safari của máy Mac, mở menu <b>Tệp</b> rồi chọn <b>Thêm vào Dock</b>.</p>`;
const install=()=>`<div id="can" hidden><button type="button" class="b${android?'':' alt'}" id="go">Cài app</button></div><div id="how">${menuSteps()}</div><p class="note" id="done" role="status"></p>`;
const web=alt=>`<a class="b${alt?' alt':''}" href="./?web=1&giao-dien=${skin}">Dùng luôn trên trình duyệt</a>`;

const how=ios?`<section><h2>${inApp?'Rồi làm tiếp trong Safari':'Thêm vào màn hình chính'}</h2>${iosSteps()}</section>`
 :android?`<section><h2>${inApp?'Rồi làm tiếp trong Chrome':'Thêm vào màn hình chính'}</h2>${inApp?menuSteps():install()+web(true)}</section>`
 :`<section><h2>Dùng trên máy tính</h2>${web()}</section><section><h2>Cài lên máy tính</h2>${install()}</section><section><h2>Dùng trên điện thoại</h2><p class="note">App gọn nhất khi dùng trên điện thoại. Bạn mở link này trên điện thoại để cài.</p>${inApp?'':copy('Chép link',true)}</section>`;

/* Khung đầu trang thấp hơn cảnh gốc: cảnh có nền trời lấy phần dưới, bản gốc lấy trọn tấm thẻ. */
const art=SKINS[skin].big.replaceAll('ID','cai-sky');
$('scene').innerHTML=skin==='goc'?art.replace('viewBox="0 0 390 300"','viewBox="0 28 390 208"'):art.replace('<svg ','<svg preserveAspectRatio="xMidYMax slice" ');
$('main').innerHTML=`<h1>Cài Ví &amp; Sale</h1><p class="note">Chọn biểu tượng bạn thích, rồi thêm app vào màn hình chính.</p>${data}${first}
<section><h2>Chọn biểu tượng</h2><p class="note">Bạn chọn ngay bây giờ nhé. Sau này muốn đổi biểu tượng thì phải thêm lại app. Giao diện bên trong thì đổi lúc nào cũng được.</p><nav class="icons" aria-label="Biểu tượng">${icons}</nav></section>${how}`;

function showInstall(done){const c=$('can');if(!c)return;c.hidden=!ask;$('how').hidden=!!ask||!!done;if(done)$('done').textContent='Đã cài xong. Bạn mở app từ '+(android?'màn hình chính':'danh sách ứng dụng')+' nhé.'}
if($('go'))$('go').onclick=async()=>{const e=ask;if(!e)return;ask=null;try{await e.prompt();const r=await e.userChoice;if(r.outcome==='accepted'){$('can').hidden=true;$('done').textContent='Đang cài app…';return}}catch(x){}showInstall()};

if($('copy'))$('copy').onclick=async()=>{let ok=false;
 try{await navigator.clipboard.writeText(here);ok=true}catch(e){const t=document.createElement('textarea');t.value=here;t.readOnly=true;t.style.cssText='position:fixed;top:0;left:0;opacity:0;font-size:16px';document.body.append(t);t.select();t.setSelectionRange(0,here.length);try{ok=document.execCommand('copy')}catch(x){}t.remove();$('copy').focus({preventScroll:true})}
 $('copied').textContent=ok?`Đã chép link. Bạn dán vào ${ios?'Safari':android?'Chrome':'điện thoại'} nhé.`:'Máy không cho chép. Bạn nhấn giữ link dưới đây để chép.';
 const u=$('url');u.value=here;u.hidden=ok};

/* Đổi biểu tượng là sang trang khác, nên giữ lại chỗ đang cuộn để không bị giật. */
const Y='visale-cai-y';
document.querySelector('.icons').onclick=e=>{const a=e.target.closest('a');if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();if(a.dataset.k===skin)return;
 try{sessionStorage.setItem(Y,JSON.stringify([scrollY,e.detail===0]))}catch(x){}location.replace(a.href)};
try{const s=JSON.parse(sessionStorage.getItem(Y));sessionStorage.removeItem(Y);if(s){scrollTo(0,s[0]);if(s[1])document.querySelector('.icons [aria-current]').focus({preventScroll:true})}}catch(e){}
})();
