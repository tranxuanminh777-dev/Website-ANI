'use strict';
const m=require('../services/ai911'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
new vm.Script(fs.readFileSync(__dirname+'/../public/js/chat911.js','utf8'));
async function mock(){
 const lc=m.config();assert.equal(lc.local,true);assert(!lc.key);
 const result=await m.ask(lc,Array(6).fill({role:'user',content:'Hello'}),'Miu',null,async(url,opt)=>{
 assert.equal(url,'http://127.0.0.1:11434/api/chat');assert(!opt.headers.Authorization);
 const b=JSON.parse(opt.body);assert.equal(b.messages.length,4);assert.equal(b.stream,false);
 return {ok:true,status:200,json:async()=>({done:true,message:{content:'Hi'}})}
 });
 assert.equal(result,'Hi');
 await assert.rejects(m.ask(lc,[{role:'user',content:'Hi'}],'Annie',null,async()=>({ok:false,status:404})),/ollama pull/);
 console.log('OK • Ollama mô phỏng, chỉ gọi localhost.');
 const user={MaTK:'TKHV001',MaNguoiDung:'HV001',VaiTro:'HocVien'},routes={},app={get:(p,f)=>routes[p]=f,post:(p,f)=>routes[p]=f};
 const cfg={key:'fake-server-only',model:'mock'},data=new Map();
 let calls=0,context=0,payload,fail=false;
 const db={list:async()=>[],history:async(u,id)=>data.get(u.MaTK+id)||[],
 save:async(u,id,q,a)=>{const k=u.MaTK+id;data.set(k,[...data.get(k)||[],{role:'user',content:q},{role:'assistant',content:a}])},
 pet:async()=>[{ViTri:'Linh vật',TenVP:'Miu'}],context:async()=>{context++;return {nghe:7}}};
 m(app,null,db,cfg,async(url,opt)=>{
 calls++;payload=JSON.parse(opt.body);
 if(fail)return {ok:false,status:429};
 return {ok:true,json:async()=>({status:'completed',output:[{type:'message',content:[{type:'output_text',text:'Good morning!'}]}]})}
 });
 async function hit(a,b,u=user,want=200){
 let status=200,out;
 await routes['/api/ani911/'+a]({session:{user:u},get:()=>null,is:()=>true,body:b,query:b},{set(){},status(s){status=s;return this},json(x){out=x}});
 assert.equal(status,want,a);assert(!JSON.stringify(out).includes('fake-server-only'));return out
 }
 const q={text:'Chào buổi sáng tiếng Anh là gì?',personal:false};
 await hit('home',{},null,401);await hit('ask',q,{...user,VaiTro:'GiangVien'},403);
 await hit('ask',{text:' ',personal:false},user,400);assert.equal(calls,0);
 const {id}=await hit('ask',q);assert.equal(context,0);assert.equal(payload.store,false);assert(payload.instructions.includes('Miu'));assert(!JSON.stringify(payload).includes('HV001'));
 await hit('history',{id},{...user,MaTK:'TKHV002'},404);assert.equal((await hit('history',{id})).length,2);
 await hit('ask',{...q,id,personal:true});assert.equal(context,1);assert.equal(payload.input.length,3);assert(payload.instructions.includes('"nghe":7'));
 fail=true;await hit('ask',{...q,id},user,503);assert.equal((await hit('history',{id})).length,4);
 cfg.key='';await hit('ask',q,user,503);assert.equal(calls,3);
 console.log('OK 9.11 • Mô phỏng linh vật, quyền, ngữ cảnh tùy chọn, lịch sử, lỗi API và thiếu khóa.')
}
async function dbtest(){
 const {sql,connectDB}=require('../config/db');
 try{
 await connectDB();
 const [u]=(await sql.query`SELECT TOP(1) DB_NAME() AS CSDL,h.MaTK,h.MaHV AS MaNguoiDung FROM dbo.HOCVIEN h JOIN dbo.TAIKHOAN t ON t.MaTK=h.MaTK LEFT JOIN dbo.TINNHANAI a ON a.MaTK=t.MaTK WHERE t.TrangThai=1 AND t.VaiTro=N'HocVien' ORDER BY a.MaTin DESC`).recordset;
 assert.equal(u?.CSDL,'QL_TRUNG_TAM_ANH_NGU_ANI_V2');
 const db=m.store(sql),list=await db.list(u),items=await db.pet(u),ctx=await db.context(u);
 const rows=await db.history(u,list[0]?.id||require('node:crypto').randomUUID());
 const procs=(await sql.query`SELECT COUNT(*) AS So FROM sys.procedures WHERE schema_id=SCHEMA_ID('dbo') AND name IN ('sp_ANI_LuuHoiThoai','sp_ANI_XemHoiThoai')`).recordset;
 assert.equal(procs[0].So,2);console.table([{SoPhienHienThi:list.length,SoTinGanNhat:rows.length,LinhVat:items.find(x=>x.ViTri==='Linh vật')?.TenVP||'Annie',CoDiem:!!ctx.diem,Ollama:m.config().model}]);
 console.log('OK 9.11 • Đọc SQL thành công. Không ghi SQL, không gọi API.')
 }finally{await sql.close()}
}
async function live(){
 const cfg=m.config();assert(cfg.local);
 const s=await m.ask(cfg,[{role:'user',content:'Reply with only the English word for xin chào.'}],'Annie',null);
 console.log('OK 9.11 • Ollama đã trả lời với '+cfg.model,s.slice(0,80))
}
mock().then(()=>process.argv.includes('--db')?dbtest():process.argv.includes('--live')?live():null).catch(e=>{console.error(e.message);process.exitCode=1});
