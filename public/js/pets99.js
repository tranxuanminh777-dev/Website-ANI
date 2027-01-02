window.ANI99=(()=>{
const themes={'Đại dương':['#005a82','#d7f5fc'],'Rừng xanh':['#096454','#dbf6dd'],'Vũ trụ':['#412581','#efe5ff'],'ANI cổ điển':['#093c78','#dfeeff']};
const icons={Mimi:'🐱',Buddy:'🐶',Bunny:'🐰',Pandy:'🐼',Foxy:'🦊',Pingu:'🐧',Oliver:'🦉',Draco:'🐲',Luna:'🦄'};
function style(items){
 const active=items.filter(x=>x.DangSuDung),get=k=>active.find(x=>x.ViTri===k)?.TenVP;
 return {active,name:get('Linh vật')||'Annie',colors:themes[get('Giao diện')]||themes['ANI cổ điển']}
}
function draw(name='Annie',active=[],size=130){
 const has=t=>active.some(x=>x.TenVP===t);
 const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
 const pair=fn=>fn(1)+'<g transform="translate(200 0) scale(-1 1)">'+fn(-1)+'</g>';
 const txt=(s,y,n)=>`<text x="100" y="${y}" font-size="${n}" text-anchor="middle">${s}</text>`;
 const bot=name==='Annie',miu=name==='Miu',lena=name==='Lena',ink='#172956';
 let face='';
 if(bot||miu||lena){
 face=bot?`<path d="M100 65V30" stroke="${ink}" stroke-width="6"/>${circle(100,30,10,'#ffc42d')}<rect x="66" y="120" width="68" height="59" rx="25" fill="white" stroke="#639bee" stroke-width="4"/>${circle(100,159,9,'#ffcc36')}<rect x="20" y="76" width="160" height="46" rx="21" fill="#338df6"/><rect x="33" y="48" width="134" height="98" rx="43" fill="white" stroke="#91c8fc" stroke-width="4"/><rect x="45" y="64" width="110" height="69" rx="30" fill="${ink}"/>`:miu?`${pair(()=>circle(53,63,26,'#915436')+circle(53,63,14,'#ffc39f'))}<ellipse cx="100" cy="145" rx="43" ry="35" fill="#b77649"/><rect x="36" y="47" width="128" height="108" rx="52" fill="#d69561"/>${circle(100,118,20,'#ffdfb1')}<ellipse cx="100" cy="110" rx="8" ry="5" fill="${ink}"/>`:`${pair(()=>'<path d="M95 100C-5 -54 -18 89 41 110C-5 164 55 204 98 133" fill="#a580fa" stroke="#7852d0" stroke-width="4"/><path d="M54 95Q8 64 28 47Q50 44 67 83" fill="#8ff0f7"/>'+circle(45,138,15,'#ffbcf0')+'<path d="M93 85Q90 32 74 29" stroke="#493573" stroke-width="4" fill="none"/>'+circle(74,29,6,'#714dc1'))}<ellipse cx="100" cy="141" rx="21" ry="35" fill="#8968da"/>${circle(100,101,47,'#f7e9ff')}`;
 face+=pair(()=>circle(78,96,8,bot?'#64f5ff':ink)+circle(80,93,2.7,'white')+`<ellipse cx="66" cy="111" rx="8" ry="4" fill="#ff8fa4"/>`)+`<path d="M92 ${miu?120:110}q8 10 16 0" fill="none" stroke="${bot?'white':ink}" stroke-width="4" stroke-linecap="round"/>`;
 }else face=txt(icons[name]||'🌟',144,114);
 if(has('Kính tròn'))face+=pair(()=>'<circle cx="78" cy="96" r="18" fill="#92eaff33" stroke="#e69f12" stroke-width="4"/>')+'<path d="M96 96h8" stroke="#e69f12" stroke-width="4"/>';
 if(has('Kính sao'))face+=pair(()=>'<path d="M78 76l6 13 15 2-11 10 3 15-13-8-14 8 3-15-11-10 15-2Z" fill="#ffd14d" stroke="#bb781a"/>');
 if(has('Tai nghe'))face+='<path d="M36 104V90a64 56 0 0 1 128 0v14" stroke="#435fea" fill="none" stroke-width="10"/>'+pair(()=>circle(36,104,14,'#747fff'));
 if(has('Mũ tốt nghiệp'))face+=txt('🎓',67,62);
 if(has('Vương miện'))face+=txt('👑',65,55);
 if(has('Mũ len'))face+='<path d="M54 60a46 39 0 0 1 92 0Z" fill="#e33f76"/>'+circle(100,20,10,'white')+'<rect x="50" y="52" width="100" height="14" fill="#f98398" rx="7"/>';
 if(has('Nơ xanh'))face+='<path d="M76 140l48 24v-24l-48 24Z" fill="#127adf"/>'+circle(100,152,7,'#66bfff');
 if(has('Khăn quàng'))face+=txt('🧣',179,49);
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 200 200"><ellipse cx="100" cy="187" rx="53" ry="7" fill="#123b7320"/>${face}</svg>`
}
const root=document.getElementById('ani99home');
if(root){
 const refresh=()=>fetch('/api/ani99/home',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{
 if(!d)return;const {active,name,colors}=style(d.items);
 root.style.background='linear-gradient(115deg,'+colors[1]+',#fff8df)';root.style.color=colors[0];
 document.getElementById('ani99score').textContent=name+' · '+d.score.DiemKhaDung+' điểm · '+d.score.TongXP+' XP';
 document.getElementById('ani99face').innerHTML=draw(name,active,122)
 }).catch(()=>{});
 refresh();window.addEventListener('pageshow',e=>{if(e.persisted)refresh()})
}
return {draw,style,themes}
})();

;(function(){
const pets=[
['Annie','Robot','#448aff','#1550b6',0],['Mimi','Mèo','#ffc582','#c27542',0],['Buddy','Cún','#e7ad76','#994624',0],['Bunny','Thỏ','#fff6fa','#eba5c5',200],['Pandy','Gấu trúc','#fff','#242a47',300],['Foxy','Cáo','#ff9a42','#cd4d22',400],['Pingu','Cánh cụt','#405378','#17263f',500],['Draco','Rồng','#6addb5','#189883',800],['Luna','Kỳ lân','#f7e5ff','#b489ef',1000],['Oliver','Cú mèo','#efb774','#9f6037',600],['Lena','Bướm','#e6c1ff','#9054ec',700],['Miu','Gấu','#dda16b','#924b31',350]]
const gear=[['Không đeo',0],['Nơ xanh',100],['Kính tròn',100],['Mũ len',180],['Tai nghe',250],['Khăn quàng',150],['Mũ tốt nghiệp',200],['Vương miện',500],['Kính sao',150]]
const scenes=[['ANI cổ điển','#2576c7','#cbeaff','#fff5ce'],['Rừng xanh','#08786c','#bef2df','#fdfbd1'],['Vũ trụ','#7450bb','#e2d6ff','#ffe4ec'],['Đại dương','#007298','#aff6fa','#cceaff']]
let uid=0
function drawPet(p,g=0){
 const [name,,c,d]=pets[p],id='ani101pet'+ ++uid,ink='#172747',white='#fff',fill='url(#'+id+')',metal='url(#'+id+'w)'
 const e=(x,y,a,b,f)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"/>`,path=(a,f,s='none',w=0)=>`<path d="${a}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`,mirror=x=>x+'<g transform="translate(240 0) scale(-1 1)">'+x+'</g>',stroke=(a,s,w)=>path(a,'none',s,w)
 const ears=p===0?stroke('M120 59V37',d,6)+e(120,30,10,10,'#ffb62d')+e(117,26,3,3,white):mirror(
 p===11?e(64,62,27,27,d)+e(64,62,17,17,'#ffb7a0'):p===10?path('M84 99Q-21 -2 12 114Q13 134 40 137Q-21 227 87 182Z','#9f78ef','#653bb6',4)+e(29,96,15,27,'#5ee9ed')+e(37,165,16,16,'#ffc456')+stroke('M98 62Q91 23 69 23',d,4)+e(68,23,7,7,d):p===9?e(83,94,28,30,white):p===3?e(87,55,17,43,metal)+e(87,51,9,32,'#ffabc4'):
 p===2?path('M95 61Q26 35 39 129Q51 150 74 123Z',d):
 p===4?e(66,71,22,22,d):p===6?stroke('M121 59Q124 38 101 41',d,7):
 p===7||p===9?path('M96 69Q66 65 64 22Q82 44 103 48Z','#ffd38a','#e29642',2)+path('M63 122L28 86L70 91Z',d):
 path('M49 99Q42 57 55 31Q82 37 100 67Z',fill)+path('M60 79L61 48L86 67Z','#ff939e'))
 const eye=p===0?e(93,106,7,13,'#73faff'):e(93,106,10,13,ink)+e(90,101,4,4,white)+e(96,111,2,2,'#91baff')
 const ornaments=[
 '',mirror(path('M120 166Q78 134 91 179Q93 187 120 170Z','#317aff'))+e(120,167,9,9,'#71d5ff'),
 mirror(`<circle cx="93" cy="106" r="21" fill="#94ddff22" stroke="#583882" stroke-width="4"/>`)+stroke('M114 105Q120 102 126 105','#583882',4),
 path('M56 74Q64 17 128 28Q178 28 183 76Z','#5566eb')+path('M48 74Q97 44 181 70Q189 87 127 78Q69 80 48 74','#3648b6')+e(120,29,8,4,'#ffca51'),
 stroke('M43 102C30 5 210 5 197 102','#50319e',10)+mirror(e(43,105,16,28,'#7459ed')+e(38,104,8,18,'#b09bff')),
 mirror(e(73,182,12,25,'#d55722')+stroke('M92 156L96 194','#fa8c40',9))+path('M102 177H138V196Q120 203 102 196Z','#f6793e'),
 path('M68 44H172V71Q120 83 68 71Z','#223b61')+path('M23 41L120 11L217 41L120 64Z','#27395a')+stroke('M120 40L194 48V84','#ffbd29',4)+e(194,86,5,8,'#ffbf23'),
 path('M83 63L74 27L101 42L120 14L139 42L166 27L157 63Z','#ffcb31','#e58e10',3)+e(120,45,7,8,'#e95e72'),
 mirror(path('M76 192Q25 201 15 153L35 161L14 129Q59 132 84 177Z',white,'#9ed3eb',3))]
 ornaments[3]=path('M56 68Q58 18 120 18Q181 18 184 68Z','#357eea')+e(120,18,13,13,white)+path('M53 62Q120 49 187 62V78Q120 65 53 78Z','#ceeaff')
 ornaments[5]=path('M78 148Q120 169 162 148L159 164Q120 183 81 164Z','#e7434f')+path('M91 164L103 167L93 201L79 192Z','#e7434f')
 ornaments[8]=mirror(path('M93 83L101 97L118 99L106 111L109 128L93 120L77 128L80 111L68 99L85 97Z','#243777','#ffba1e',4))+stroke('M113 103H127','#ffba1e',4)
 if(p===10){
 const wing=path('M112 113C87 60 35 16 15 29C4 65 17 105 57 125C19 124 22 176 49 194C75 211 101 164 112 135Z','#087bbd','#142c46',5)+path('M105 111C75 67 38 39 23 40C17 72 34 106 66 117Z','#38c9fa','#075c9e',2)+path('M104 132C77 122 43 137 39 157C35 181 55 190 68 177Z','#16b9ed','#075c9e',2)+stroke('M26 48Q63 80 104 119M43 157L105 130','#174e7a',2)+e(27,58,3,5,white)+e(38,85,3,4,white);
 return `<svg class="buddy" viewBox="0 0 240 240" role="img" aria-label="Lena">${e(120,222,45,6,'#18346c23')}<g class="hoverPet">${mirror(wing)}${e(120,155,15,43,'#17486a')}${mirror(stroke('M111 80Q102 46 88 43','#172747',4)+e(88,43,5,5,'#172747'))}${e(120,105,36,35,'#a9eaff')}${mirror(eye+e(84,125,6,4,'#ff96aa'))}${stroke('M112 124Q120 132 128 124',ink,3)}<text x="120" y="170" text-anchor="middle" font-size="10" fill="white" font-weight="700">ANI</text>${g.map(i=>ornaments[i]).join('')}</g></svg>`
 }
 return `<svg class="buddy" viewBox="0 0 240 240" role="img" aria-label="${name}"><defs><radialGradient id="${id}" cx="42%" cy="27%" r="80%"><stop stop-color="${c}"/><stop offset=".69" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></radialGradient><radialGradient id="${id}w" cx="45%" cy="30%" r="72%"><stop stop-color="white"/><stop offset=".64" stop-color="#f3f8ff"/><stop offset="1" stop-color="#b1c9ec"/></radialGradient></defs>
${e(120,222,64,8,'#18346c23')}<g class="hoverPet">
${mirror(e(94,209,19,12,p?fill:d))}${e(120,171,44,42,p?fill:metal)}${e(120,180,28,24,white)}
<g transform="rotate(22 69 174)">${e(69,174,14,24,p?fill:metal)}</g><g class="wave">${e(174,159,14,24,p?fill:metal)}${e(174,150,8,9,p?'#ffb0b2':c)}</g>
${ears}${p===0?mirror(e(46,103,15,28,fill)):''}
<rect x="46" y="48" width="148" height="112" rx="55" fill="${p?fill:metal}"/>
${p===0?'<rect x="58" y="68" width="124" height="78" rx="38" fill="#142d59"/>':p===11?e(120,129,25,19,'#ffebcb'):p===9?mirror(e(92,106,28,30,white)):p===4?mirror(e(93,108,20,24,d)):p===6?mirror(e(98,115,32,40,white)):p===5?mirror(path('M49 102Q91 110 120 136V157Q61 162 49 102',white)):p===8?path('M106 61L120 8L134 61Z','#ffc04d')+path('M130 47Q186 51 151 91Q147 65 106 72Z','#d194f5'):p===1?mirror(stroke('M94 55L100 69',d,5))+stroke('M120 54V72',d,6):''}
${mirror(eye+e(78,125,9,5,'#ff96aa'))}${p===6?path('M110 124L120 118L130 124L120 132Z','#ff9920'):p===0?stroke('M110 120Q120 132 130 120','#88f6ff',5):e(120,119,6,4,ink)+stroke('M109 126Q114 133 120 126Q126 133 131 126',ink,3)}
<text x="120" y="187" text-anchor="middle" font-size="15" fill="#195496" font-weight="700">ANI</text>${g.map(i=>ornaments[i]).join('')}</g></svg>`}


const old=window.ANI99.draw
window.ANI99.draw=function(name='Annie',active=[],size=130){
 const p=pets.findIndex(x=>x[0]===name)
 if(p<0)return old(name,active,size)
 const selected=gear.map((item,i)=>active.some(x=>x.TenVP===item[0])?i:0).filter(Boolean)
 return drawPet(p,selected).replace('<svg ', '<svg width="'+Number(size)+'" height="'+Number(size)+'" ')
}
window.ANI99.themes['Vũ trụ']=['#7651b6','#e7ddff']
})()

// ANI-STUDENT-101
