/* Kho dự phòng: tự cất bản sao dữ liệu vào IndexedDB, để cập nhật app hay hỏng localStorage cũng không mất gì.
   Mọi hàm của KHO không bao giờ báo lỗi ra ngoài: máy không có hoặc chặn IndexedDB thì trả null, [] hoặc false. */
'use strict';
(()=>{const TEN='vi-sale-kho',BANG='ban',CHO=600,CHO_MAX=3000,MO_MAX=2000,GHI_MAX=4000,SO_NGAY=7,SO_BAN=5;
let db=null,dangMo=null,nghi=0,hetCho=false;      // kết nối, lần mở đang chờ, mốc nghỉ sau khi mở bị treo, vừa hết dung lượng
let cho=null,dang=null,hen=0,moc=0,hang=Promise.resolve(); // bản chờ ghi, bản đang ghi, hẹn giờ, lúc bắt đầu chờ, hàng đợi
const hoi=r=>new Promise((ok,hong)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>hong(r.error)});
const homNay=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())};
const doc=raw=>{try{const o=JSON.parse(raw);return o&&typeof o==='object'&&!Array.isArray(o)?o:null}catch(e){return null}};
/* Đếm số khoản trong một bản, -1 là bản hỏng. Nhớ kết quả gần nhất để khỏi đọc lại bản lớn. */
let demRaw=null,demSo=0;
const dem=raw=>{if(raw!==demRaw){const o=doc(raw);demSo=o?['expenses','inc','groups','funds','moves'].reduce((n,k)=>n+(Array.isArray(o[k])?o[k].length:0),0):-1;demRaw=raw}return demSo};

/* Mở kho. iPhone đôi khi lỗi hoặc treo ở lần mở đầu: lỗi thì mở lại, treo 1 giây thì mở thêm lần nữa, quá 2 giây thì thôi. */
const nhan=d=>{if(db){d.close();return}db=d;nghi=0;const bo=()=>{if(db===d)db=null};
 d.onclose=bo;d.onversionchange=()=>{bo();d.close()}};
const mo=()=>{if(db)return Promise.resolve(db);if(dangMo)return dangMo;if(performance.now()<nghi)return Promise.resolve(null);
 return dangMo=new Promise(ok=>{let lan=0,xong=false;
  const het=treo=>{if(xong)return;xong=true;clearTimeout(t1);clearTimeout(t2);dangMo=null;if(treo&&!db)nghi=performance.now()+10000;ok(db)};
  const loi=()=>lan<2?setTimeout(thu,50):het();
  const thu=()=>{if(xong||lan>1)return;lan++;let r;try{r=indexedDB.open(TEN,1)}catch(e){loi();return}
   r.onupgradeneeded=()=>{r.result.createObjectStore(BANG,{keyPath:'key'})};
   r.onerror=e=>{e.preventDefault();loi()};
   r.onsuccess=()=>{const tre=xong;nhan(r.result);het();if(tre&&cho)flush()}}; // mở được muộn vẫn dùng
  const t1=setTimeout(thu,MO_MAX/2),t2=setTimeout(()=>het(true),MO_MAX);thu()})};

/* Một giao dịch: chỉ xong khi máy báo đã ghi trọn, lỗi giữa chừng thì không đổi gì. */
const giao=(d,kieu,viec,them)=>new Promise((ok,hong)=>{const t=d.transaction(BANG,kieu,them);let kq;
 const huy=e=>{clearTimeout(h);try{t.abort()}catch(_){}hong(e)},h=setTimeout(()=>huy(new Error('treo')),GHI_MAX);
 t.oncomplete=()=>{clearTimeout(h);ok(kq)};t.onabort=()=>{clearTimeout(h);hong(t.error)};
 viec(t.objectStore(BANG)).then(v=>{kq=v},e=>huy(t.error||e))});
/* Mất kết nối khi app nằm nền thì mở lại và làm lại một lần. */
const chay=async(kieu,viec,them={})=>{hetCho=false;for(let i=0;i<2;i++){const d=await mo();if(!d)return null;
 try{return await giao(d,kieu,viec,them)}catch(e){if(e&&e.name==='QuotaExceededError'){hetCho=true;return null}if(db===d)db=null;try{d.close()}catch(_){}}}return null};
const xep=f=>hang=hang.then(f).catch(()=>null);

/* Cất bản 'ban-', giữ 5 bản mới nhất. Trùng bản đã có thì không thêm; lamMoi thì đưa bản đó lên mới nhất. */
const catBan=async(st,raw,ver,at,lamMoi)=>{const xs=await hoi(st.getAll(IDBKeyRange.bound('ban-','ban-\uffff'))),cu=xs.find(x=>x.raw===raw);
 if(cu&&!lamMoi)return;if(cu)st.delete(cu.key);
 const cuoi=xs.length?+xs[xs.length-1].key.slice(4)||0:0,con=xs.filter(x=>x!==cu);
 st.put({key:'ban-'+Math.max(Date.now(),cuoi+1),kind:'ban',at,ver,raw});
 con.slice(0,Math.max(0,con.length-SO_BAN+1)).forEach(x=>st.delete(x.key))};
const banNow=p=>({key:'now',kind:'now',at:Date.now(),ver:p.ver,raw:p.raw});
const ghi=async()=>{let p=null,r=await chay('readwrite',async st=>{if(cho){p=cho;cho=null}dang=p;
  const nay='ngay-'+homNay(),[now,ks]=await Promise.all([hoi(st.get('now')),hoi(st.getAllKeys())]),ngay=ks.filter(k=>k.startsWith('ngay-'));
  const kc=ngay.includes(nay)?nay:ngay[ngay.length-1],c=kc?await hoi(st.get(kc)):null;
  if(now&&c&&now.raw===p.raw&&c.raw===p.raw)return true;
  const n=c?dem(c.raw):0,m=dem(p.raw);if(m<0)return 'hong'; // không để bản hỏng đè bản lành
  if(n>=5&&m*2<n)await catBan(st,c.raw,c.ver,c.at);         // vơi đi quá nửa: cất bản đầy trước
  st.put(banNow(p));st.put({...banNow(p),key:nay,kind:'ngay'});
  const cu=ngay.filter(k=>k!==nay);cu.slice(0,Math.max(0,cu.length-SO_NGAY+1)).forEach(k=>st.delete(k));return true});
 if(!r&&hetCho&&p)r=await chay('readwrite',async st=>{st.put(banNow(p));return true}); // hết chỗ: ít nhất giữ bản hiện tại
 dang=null;if(!r&&p&&!cho)cho=p;return r===true};

const keep=async(raw,ver='')=>{if(typeof raw!=='string'||raw[0]!=='{')return false;
 const t=performance.now();if(!cho||!hen)moc=t;cho={raw,ver:String(ver)};clearTimeout(hen);hen=setTimeout(flush,Math.max(0,Math.min(CHO,moc+CHO_MAX-t)));return true};
const flush=()=>{clearTimeout(hen);hen=0;return xep(()=>cho?ghi():true).then(r=>r===true)};
const before=async(raw,label='')=>typeof raw==='string'&&raw?(await xep(()=>chay('readwrite',async st=>{await catBan(st,raw,String(label),Date.now(),true);return true},{durability:'strict'})))===true:false;
const moiTruoc=(a,b)=>b.at-a.at||(a.key<b.key?1:-1);
const last=()=>xep(()=>chay('readonly',async st=>{const n=await hoi(st.get('now'));if(n&&doc(n.raw))return n.raw;
 const x=(await hoi(st.getAll())).filter(x=>x.key!=='now').sort(moiTruoc).find(x=>doc(x.raw));return x?x.raw:null}));
const list=async()=>(await xep(()=>chay('readonly',async st=>(await hoi(st.getAll())).filter(x=>x.key!=='now').sort(moiTruoc))))||[];

/* App bị ẩn hoặc đóng: ghi ngay bản 'now' trong một lệnh không chờ đọc (trang tắt liền vẫn kịp), rồi mới làm đủ các bước. */
const an=dong=>{const p=cho||dang;if(!p)return;if(db)try{const t=db.transaction(BANG,'readwrite');t.objectStore(BANG).put(banNow(p));if(t.commit)t.commit();
 if(dong){const z=performance.now();while(performance.now()-z<10);}}catch(e){}flush()}; // trang sắp tắt: nán 10ms cho máy nhận lệnh, không thì đôi khi mất
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')an();else if(cho)flush()});
addEventListener('pagehide',()=>an(true));
self.KHO={keep,before,last,list,flush};mo()})();
