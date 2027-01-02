(()=>{
'use strict';
const $=(s,p=document)=>p.querySelector(s);
const node=(tag,cls='',text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e;};
const link=(url,text)=>{const a=node('a','',text);a.href=url;return a;};
const dateKey=d=>d.toISOString().slice(0,10);
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date());
const dateObj=s=>new Date(s+'T12:00:00Z');
const shift=(s,n)=>{const d=dateObj(s);d.setUTCDate(d.getUTCDate()+n);return dateKey(d);};
const time=s=>String(s||'').match(/(?:^|T)(\d{2}:\d{2})/)?.[1]||'--';
function mascot(size){const x=node('span');if(window.ANI99)x.innerHTML=window.ANI99.draw('Annie',[],size);else x.textContent='ANI';return x;}
function helper(){
 const wrap=node('div','gv-helper'),panel=node('div','gv-helper-panel');panel.id='gv-helper-panel';panel.hidden=true;
 panel.append(node('strong','','Annie · Hỗ trợ giảng viên'),node('p','small text-muted mt-2 mb-1','Chọn chức năng bạn cần sử dụng.'));
 for(const [u,t] of [['giangvien-lophoc.html','Lớp học phụ trách'],['giangvien-lichhoc.html','Lịch giảng dạy'],['giangvien-diemdanh.html?them=1','Điểm danh học viên'],['giangvien-ketquahoctap.html?nhap=1','Nhập kết quả học tập'],['giangvien.html?hoso=1','Thông tin cá nhân']])panel.append(link(u,t));
 const btn=node('button');btn.type='button';btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-controls',panel.id);btn.append(mascot(65),node('span','','Annie'));
 const toggle=()=>{panel.hidden=!panel.hidden;btn.setAttribute('aria-expanded',String(!panel.hidden));};btn.addEventListener('click',toggle);wrap.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){toggle();btn.focus();}});wrap.append(panel,btn);document.body.append(wrap);
}
function calendar(target){
 const panel=node('section','gv-week-panel'),head=node('div','gv-week-head'),a=link('giangvien-lichhoc.html','Xem lịch đầy đủ →');head.append(node('h2','','Lịch giảng dạy trong tuần'),a);
 const nav=node('div','gv-week-nav'),prev=node('button','btn btn-sm btn-outline-primary','‹ Tuần trước'),next=node('button','btn btn-sm btn-outline-primary','Tuần sau ›'),reset=node('button','btn btn-sm btn-light','Hôm nay'),label=node('strong','small');
 for(const b of [prev,next,reset])b.type='button';nav.append(prev,label,reset,next);
 const grid=node('div','gv-week-grid'),list=node('div','mt-3');list.setAttribute('aria-live','polite');panel.append(head,nav,grid,list);target.after(panel);
 let selected=today();const fmt=s=>s.split('-').reverse().join('/');
 function render(){const d=dateObj(selected),start=shift(selected,-((d.getUTCDay()+6)%7));label.textContent=fmt(start)+' – '+fmt(shift(start,6));grid.replaceChildren();list.replaceChildren();
 const rows=window.aniGvSchedule;const valid=Array.isArray(rows)?rows.filter(x=>x.TrangThai!=='Đã kết thúc'):[];
 for(let i=0;i<7;i++){const key=shift(start,i),b=node('button');b.type='button';b.setAttribute('aria-pressed',String(key===selected));b.setAttribute('aria-label',fmt(key));b.append(node('span','',['T2','T3','T4','T5','T6','T7','CN'][i]),node('strong','',key.slice(-2)));if(valid.some(x=>String(x.NgayHoc).slice(0,10)===key))b.classList.add('has-lesson');b.onclick=()=>{selected=key;render();grid.children[i]?.focus();};grid.append(b);}
 if(!Array.isArray(rows)){list.append(node('p','text-muted small',rows===null?'Không tải được lịch giảng dạy.':'Đang tải lịch giảng dạy…'));return;}
 const lessons=valid.filter(x=>String(x.NgayHoc).slice(0,10)===selected).sort((a,b)=>time(a.GioBatDau).localeCompare(time(b.GioBatDau)));
 if(!lessons.length)list.append(node('p','text-muted small mb-0','Không có buổi giảng dạy trong ngày '+fmt(selected)+'.'));
 for(const x of lessons){const row=node('div','gv-lesson'),detail=node('div');detail.append(node('strong','',x.TenLop||x.MaLop||'Lớp học'),node('small','',[x.MaLop,x.PhongHoc].filter(Boolean).join(' · ')));row.append(node('b','',time(x.GioBatDau)+' – '+time(x.GioKetThuc)),detail);list.append(row);}}
 prev.onclick=()=>{selected=shift(selected,-7);render();};next.onclick=()=>{selected=shift(selected,7);render();};reset.onclick=()=>{selected=today();render();};window.addEventListener('ani-gv-schedule',render);render();
}
function boot(){if(!document.body.classList.contains('gv-v2')||$('.gv-helper'))return;helper();if(location.pathname.split('/').pop()!=='giangvien.html')return;
 const hero=$('.hero10'),area=$('.main-content > .content-area'),stats=$('.stat-card',area||document)?.closest('.row');
 if(hero){hero.classList.add('gv-hero');const art=node('div','gv-mascot'),tag=node('div','tag10');tag.append(node('strong','','Annie'),node('span','','Đồng hành cùng giảng viên'));art.append(mascot(150),tag);hero.append(art);const actions=$('.actions10',hero), shortcuts=hero.nextElementSibling;if(actions&&shortcuts?.classList.contains('links10')){actions.append(...shortcuts.children);shortcuts.remove();}const area=hero.parentElement;for(const row of area.querySelectorAll(':scope > div.d-flex')){if(!row.textContent.trim()&&!row.children.length)row.hidden=true;} }
 if(stats){const icons=['mortarboard','people','calendar3','clipboard-check'];stats.querySelectorAll('.stat-icon').forEach((e,i)=>{e.replaceChildren(node('i','bi bi-'+icons[i]));});calendar(stats);}
}
if(document.readyState==='complete')boot();else window.addEventListener('load',boot,{once:true});
})();
