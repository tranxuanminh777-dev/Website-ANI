(()=>{
'use strict';
if(!window.ANI99||document.getElementById('ani-chat911'))return;
const host=document.createElement('div');host.id='ani-chat911';
const root=host.attachShadow({mode:'open'}),$=s=>root.querySelector(s);
root.innerHTML=`<style>
:host{all:initial;position:fixed;right:14px;bottom:14px;z-index:1040;font:14px/1.5 system-ui;color:#173558;--ink:#093c78;--sky:#e7f2ff}
*{box-sizing:border-box}[hidden]{display:none!important}button,textarea,select{font:inherit;color:inherit;border:1px solid #d4e1ed;background:white;border-radius:12px;padding:8px;max-width:100%;min-width:0}button{cursor:pointer;font-weight:650}button:disabled{cursor:wait;opacity:.55}
#launch{display:grid;justify-items:center;border:none;background:transparent;padding:0;filter:drop-shadow(0 6px 8px #19325c25);animation:run 5s ease-in-out infinite}#launch:hover,#launch:focus{animation-play-state:paused}#launch b{border-radius:16px;padding:5px 12px;color:white;background:var(--ink)}
@keyframes run{0%,100%{transform:translate(0)}25%{transform:translate(-16px,-7px) rotate(-4deg)}50%{transform:translate(-32px,0)}75%{transform:translate(-16px,-7px) rotate(4deg)}}
@media(prefers-reduced-motion:reduce){#launch{animation:none}}
section{width:min(396px,calc(100vw - 28px));height:min(650px,calc(100dvh - 32px));display:flex;flex-direction:column;background:white;border-radius:23px;box-shadow:0 14px 55px #0a285447;overflow:auto;border:1px solid #ccdeef}
header,.line,form{display:flex;gap:8px;align-items:center;padding:10px 14px}header{background:var(--ink);color:white}header strong{font-size:17px}header div{flex:1}header button{color:white;background:transparent;font-size:20px;border:0}small{font-size:12px}select,textarea{flex:1}#log{background:#f2f7fc;flex:1;min-height:120px;overflow:auto;padding:12px}p{max-width:91%;margin:7px 0;border-radius:14px 14px 14px 2px;background:white;padding:10px 12px;white-space:pre-wrap;overflow-wrap:anywhere}.user{background:var(--ink);color:white;margin-left:auto;border-radius:14px 14px 2px 14px}#tips{flex-wrap:wrap;padding-bottom:4px}#tips button{font-size:12px;background:var(--sky);color:var(--ink)}label,#privacy,#status{display:block;padding:3px 14px}#privacy{color:#536981}#status{color:#90400a;font-size:13px}#status:empty{display:none}form button{background:#ffd148;padding:12px 14px;border:0}textarea{resize:none}input{vertical-align:middle}
@media(max-height:540px){#tips{display:none}section{height:calc(100dvh - 30px)}}
</style>
<button id="launch" aria-expanded="false"><span></span><b></b></button>
<section hidden aria-label="Trợ lý AI học tiếng Anh"><header><span></span><div><strong></strong><br><small>AI cục bộ · Ollama</small></div><button id="close" aria-label="Thu nhỏ">×</button></header>
<div class="line"><select aria-label="Lịch sử trò chuyện"></select><button id="new">+ Chat mới</button></div>
<div id="log" role="log" aria-live="polite"></div>
<div class="line" id="tips"><button>Ngữ pháp</button><button>Hội thoại</button><button>Lịch học</button></div>
<label><input type="checkbox"> Dùng điểm và lịch hôm nay cho câu này</label>
<small id="privacy">Ollama trên máy chủ ANI xử lý câu hỏi và tối đa 2 tin gần nhất, có thể gồm điểm đã trao đổi. ANI lưu hội thoại. Tránh nhập thông tin riêng tư. AI có thể sai.</small>
<div role="status" id="status"></div>
<form><textarea maxlength="1200" rows="2" placeholder="Hỏi về tiếng Anh…" aria-label="Câu hỏi" required></textarea><button>Gửi</button></form></section>`;
let thread=null,busy=false,configured=false,initialized=false;
const box=$('section'),launch=$('#launch'),log=$('#log'),text=$('textarea'),list=$('select'),personal=$('input'),status=t=>$('#status').textContent=t;
function setBusy(v){
 busy=v;root.querySelectorAll('select,textarea,input,form button,#new,#tips button').forEach(x=>x.disabled=v||(!configured&&x.matches('textarea,input,form button,#tips button')))
}
async function api(path,b){
 const r=await fetch('/api/ani911/'+path,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{cache:'no-store'});
 if(r.status===401||r.status===403){host.remove();throw Error('Phiên đã thay đổi.')}
 const d=await r.json();if(!r.ok)throw Error(d.message);return d
}
function bubble(s,role='assistant'){
 const p=document.createElement('p');p.className=role;p.textContent=s;log.append(p);log.scrollTop=log.scrollHeight
}
function reset(){
 log.replaceChildren();thread=null;list.value='';personal.checked=false;text.value='';status(configured?'':'Chưa có khóa API. Bạn chỉ có thể xem lịch sử.');
 bubble('Bạn muốn luyện hội thoại, sửa một câu hay lên kế hoạch học hôm nay?')
}
function paint(items){
 const {name,active,colors}=ANI99.style(items);
 host.style.setProperty('--ink',colors[0]);host.style.setProperty('--sky',colors[1]);
 $('#launch span').innerHTML=ANI99.draw(name,active,78);$('#launch b').textContent='Hỏi '+name;
 $('header span').innerHTML=ANI99.draw(name,active,52);$('strong').textContent=name
}
async function refresh(){
 const d=await api('home');paint(d.items);configured=d.configured;
 list.replaceChildren(new Option('Cuộc trò chuyện mới',''));
 for(const t of d.threads)list.add(new Option(t.luc+' · '+t.soTin+' tin',t.id.toLowerCase()));
 if(thread)list.value=thread.toLowerCase();
 if(!initialized){initialized=true;reset();document.body.append(host)}
 setBusy(busy)
}
function toggle(open){
 box.hidden=!open;launch.hidden=open;launch.setAttribute('aria-expanded',String(open));
 if(open){log.scrollTop=log.scrollHeight;if(configured)text.focus();if(!busy)api('home').then(d=>paint(d.items)).catch(()=>{})}
 else launch.focus()
}
launch.onclick=()=>toggle(true);$('#close').onclick=()=>toggle(false);
root.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape')toggle(false)});
root.addEventListener('click',e=>e.stopPropagation());
$('#new').onclick=reset;
list.onchange=async()=>{
 const id=list.value;if(!id)return reset();setBusy(true);
 try{const rows=await api('history?id='+encodeURIComponent(id));thread=id;log.replaceChildren();text.value='';personal.checked=false;
 for(const r of rows)bubble(r.content,r.role);status(configured?'':'Chưa có khóa API. Chỉ xem lịch sử.')}
 catch(e){list.value=thread||'';status(e.message)}finally{setBusy(false)}
};
root.querySelectorAll('#tips button').forEach((b,i)=>b.onclick=()=>{
 text.value=['Giải thích sự khác nhau giữa since và for, rồi cho mình một câu luyện tập.','Luyện hội thoại tiếng Anh chủ đề trường học. Hãy hỏi từng câu và sửa lỗi cho mình.','Gợi ý thứ tự luyện bốn kỹ năng hôm nay.'][i];
 if(i===2&&!personal.checked)status('Để cá nhân hóa, hãy tích ô dùng điểm và lịch học trước khi gửi.');
 text.focus()
});
text.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('form').requestSubmit()}};
$('form').onsubmit=async e=>{
 e.preventDefault();const question=text.value.trim();if(!question||!configured||busy)return;
 setBusy(true);status('Đang soạn câu trả lời…');
 try{
 const d=await api('ask',{id:thread,text:question,personal:personal.checked});
 thread=d.id.toLowerCase();text.value='';personal.checked=false;bubble(question,'user');bubble(d.answer);status('');
 try{await refresh()}catch{status('Đã trả lời. Hãy tải lại nếu danh sách chat chưa cập nhật.')}
 }catch(err){status(err.message)}finally{setBusy(false);if(!box.hidden)text.focus()}
};
window.addEventListener('ani99-pet',e=>paint(e.detail));
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
refresh().catch(()=>{if(document.getElementById('ani99home')){paint([]);document.body.append(host);setBusy(false);status('Không tải được dữ liệu AI. Hãy kiểm tra kết nối SQL.')}});
})();
