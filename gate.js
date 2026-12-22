/* Chạy trước khi vẽ trang: đặt giao diện đã chọn, và mở trong trình duyệt thì chuyển sang trang cài đặt. */
'use strict';
(()=>{const q=new URLSearchParams(location.search),ok=['goc','thong','den','meo'];
let saved=null,web=false;
try{saved=localStorage.getItem('visale-skin');if(q.has('web')){(q.get('web')==='phien'?sessionStorage:localStorage).setItem('visale-web','1')}web=!!(localStorage.getItem('visale-web')||sessionStorage.getItem('visale-web'))}catch(e){web=q.has('web')}
const asked=ok.includes(q.get('giao-dien'))?q.get('giao-dien'):null;let first=asked;
/* 'visale-skin' là giao diện người dùng tự chọn trong app, luôn được ưu tiên. 'visale-skin-dau' là giao diện đi kèm icon lúc cài. */
try{if(asked)localStorage.setItem('visale-skin-dau',asked);else first=localStorage.getItem('visale-skin-dau')}catch(e){}
const skin=ok.includes(saved)?saved:ok.includes(first)?first:'goc';
self.SKIN0=skin;self.SKINASK=asked;const d=document.documentElement;d.dataset.skin=skin;if(skin!=='goc')d.dataset.art='';
const alone=navigator.standalone||['standalone','fullscreen','minimal-ui'].some(m=>matchMedia(`(display-mode:${m})`).matches);
self.ALONE=!!alone;if(!alone&&!web)location.replace('cai-'+skin+'.html')})();
