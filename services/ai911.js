'use strict';
const {randomUUID}=require('node:crypto');
const plan=require('./plan910'),game=require('./game99');
const model='gpt-5.4-mini';
const guid=/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
function check(ok,status,message){if(!ok)throw Object.assign(Error(message),{ai911:status})}
function config(){
 const model=process.env.ANI_LOCAL_MODEL?.trim()||'qwen2.5:1.5b';
 check(['qwen2.5:1.5b','qwen2.5:0.5b'].includes(model),400,'ANI_LOCAL_MODEL không hợp lệ.');
 return {local:true,model}
}
let running=false;
async function localChat(cfg,input,instructions,transport){
 check(!running,429,'Máy đang trả lời. Hãy chờ một chút.');
 running=true;
 try{
 const last=input.at(-1);
 const past=input.slice(-3,-1).map(x=>({role:x.role,content:x.content.slice(0,240)}));
 const messages=[{role:'system',content:instructions},...past,last];
 let d,r;
 try{
 r=await transport('http://127.0.0.1:11434/api/chat',{method:'POST',redirect:'error',signal:AbortSignal.timeout(120000),
 headers:{'Content-Type':'application/json'},body:JSON.stringify({model:cfg.model,messages,stream:false,keep_alive:'2m',options:{num_ctx:2048,num_predict:200,temperature:0.3}})});
 if(r.ok)d=await r.json()
 }catch(e){check(false,503,e.name==='TimeoutError'?'Máy phản hồi quá chậm. Thử qwen2.5:0.5b.':'Không kết nối được Ollama. Hãy mở ứng dụng Ollama trên máy chạy ANI.')}
 check(r.status!==404,503,'Chưa có mô hình. Chạy ollama pull '+cfg.model);
 check(r.ok,503,'Ollama gặp lỗi '+r.status+'. Kiểm tra RAM và chạy ollama list.');
 const answer=d?.message?.content?.trim();
 check(d?.done&&answer,502,'Ollama chưa trả về nội dung.');
 return answer+(d.done_reason==='length'?'\n[Đã đạt giới hạn độ dài]':'')
 }finally{running=false}
}
async function ask(cfg,input,pet,context,transport=fetch){
 const instructions=`Bạn là ${pet}, trợ lý AI dạy tiếng Anh của ANI. Hỗ trợ học sinh luyện nghe nói đọc viết, từ vựng, ngữ pháp và lập kế hoạch. Trả lời ngắn bằng tiếng Việt, dùng ví dụ tiếng Anh. Khi luyện hội thoại hãy dùng tiếng Anh phù hợp trình độ, hỏi từng câu. Sửa lỗi nhẹ nhàng và giải thích. Không làm bài thi hộ. Không hỏi thông tin riêng tư, không tự nhận đã thay đổi điểm, lịch hay dữ liệu. Không bịa kết quả học. Không dùng HTML hoặc bảng. Tối đa 65 từ. ${context?'Dữ liệu học tập được phép dùng cho lượt này: '+JSON.stringify(context):'Không có dữ liệu học tập mới được chia sẻ cho lượt này.'}`;
 if(cfg.local)return localChat(cfg,input,instructions,transport);
 let r,d;
 try{
 r=await transport('https://api.openai.com/v1/responses',{method:'POST',redirect:'error',signal:AbortSignal.timeout(35000),
 headers:{Authorization:'Bearer '+cfg.key,'Content-Type':'application/json'},
 body:JSON.stringify({model:cfg.model,store:false,instructions,input,max_output_tokens:700})});
 if(r.ok)d=await r.json()
 }catch{check(false,504,'Không kết nối được dịch vụ AI. Hãy kiểm tra mạng rồi thử lại.')}
 check(r.ok,503,r.status===429?'API đang giới hạn lượt gọi hoặc hết hạn mức.':r.status===401?'Máy chủ cần kiểm tra khóa API.':r.status===403||r.status===404?'Kiểm tra quyền dùng mô hình API.':'Dịch vụ AI chưa trả lời. Hãy thử lại sau.');
 const answer=d?.output?.filter(x=>x.type==='message').flatMap(x=>x.content||[]).map(x=>x.type==='output_text'?x.text:x.type==='refusal'?x.refusal:'').join('\n').trim();
 check(d?.status==='completed'&&answer,502,'Phản hồi chưa hoàn chỉnh. Hãy đặt câu hỏi ngắn hơn.');
 return answer
}
function store(sql){
 const req=tk=>new sql.Request().input('tk',sql.VarChar(10),tk);
 const thread=(u,id)=>req(u.MaTK).input('sid',sql.UniqueIdentifier,id);
 return {
 async list(u){return (await req(u.MaTK).query(`SELECT TOP(30) MaPhien AS id,CONVERT(char(16),MAX(ThoiGian),120) AS luc,COUNT(*) AS soTin FROM dbo.TINNHANAI WHERE MaTK=@tk GROUP BY MaPhien ORDER BY MAX(MaTin) DESC`)).recordset},
 async history(u,id){
 const {recordset}=await thread(u,id).query('EXEC dbo.sp_ANI_XemHoiThoai @MaTK=@tk,@MaPhien=@sid,@SoTin=50');
 return recordset.map(t=>({role:t.VaiTro,content:t.NoiDung}))
 },
 async save(u,id,q,a){await thread(u,id).input('question',sql.NVarChar(sql.MAX),q).input('answer',sql.NVarChar(sql.MAX),a).query('EXEC dbo.sp_ANI_LuuHoiThoai @MaTK=@tk,@MaPhien=@sid,@CauHoi=@question,@TraLoi=@answer')},
 async pet(u){
 const {items}=await game.data(sql,u.MaNguoiDung,true);
 return items.filter(x=>x.DangSuDung).map(({TenVP,ViTri})=>({TenVP,ViTri,DangSuDung:true}))
 },
 async context(u){
 const {latest:x,tasks}=await plan.home(sql,u.MaNguoiDung);
 if(!x)return {ghiChu:'Chưa có kết quả đã công bố đủ bốn kỹ năng.'};
 return {diem:{nghe:x.DiemNghe,noi:x.DiemNoi,viet:x.DiemViet,doc:x.DiemDoc},
 homNay:tasks.filter(t=>t.Ngay===x.HomNay).map(t=>({kyNang:t.KyNang,phut:t.ThoiLuong,daHoc:t.ThoiGianDaHoc,xong:!!t.Xong}))}
 }
 }
}
function mount(app,sql,db=store(sql),cfg=config(),transport=fetch){
 const locks=new Set(),usage=new Map(),all=[];
 const base='/api/ani911/';
 function route(method,a,fn){
 app[method](base+a,async(req,res)=>{
 res.set('Cache-Control','no-store');const u=req.session?.user;
 if(!u||u.VaiTro!=='HocVien'||!u.MaTK||!u.MaNguoiDung)return res.status(u?403:401).json({message:'Cần đăng nhập học viên.'});
 try{
 if(method==='post')check(req.is('application/json')&&req.body&&req.get('Sec-Fetch-Site')!=='cross-site',400,'Yêu cầu không hợp lệ.');
 res.json(await fn(u,method==='post'?req.body:req.query))
 }catch(e){
 if(!e.ai911)console.error('ANI911',e.number,e.code);
 res.status(e.ai911||500).json({message:e.ai911?e.message:'Không thể đọc hoặc lưu hội thoại. Kiểm tra SQL trước khi gửi lại.'})
 }
 })
 }
 route('get','home',async u=>({configured:!!cfg.local||!!cfg.key,items:await db.pet(u),threads:await db.list(u)}));
 async function history(u,b){
 check(typeof b.id==='string'&&guid.test(b.id),400,'Mã cuộc trò chuyện không hợp lệ.');
 const rows=await db.history(u,b.id);
 check(rows.length,404,'Không tìm thấy cuộc trò chuyện của bạn.');return rows
 }
 route('get','history',history);
 route('post','ask',async(u,b)=>{
 check(cfg.local||cfg.key,503,'Chưa cấu hình OPENAI_API_KEY trên máy chủ.');
 check(typeof b.text==='string'&&b.text.trim()&&b.text.length<=1200&&typeof b.personal==='boolean',400,'Nhập từ 1 đến 1.200 ký tự.');
 const tk=u.MaTK;
 check(!locks.has(tk),409,'Hãy đợi câu trả lời trước.');
 locks.add(tk);
 try{
 const now=Date.now(),recent=(usage.get(tk)||[]).filter(t=>now-t<60000);
 while(all.length&&now-all[0]>=60000)all.shift();
 check(recent.length<6&&all.length<30,429,'Đã đạt giới hạn gửi trong một phút. Hãy chờ một chút.');
 const rows=b.id==null?[]:await history(u,b),id=b.id??randomUUID();
 const items=await db.pet(u),pet=items.find(x=>x.ViTri==='Linh vật')?.TenVP||'Annie';
 const context=b.personal?await db.context(u):null;
 const input=rows.slice(-8).map(x=>({role:x.role,content:x.content.slice(0,1600)}));
 input.push({role:'user',content:b.text.trim()});
 check(all.length<30,429,'Hãy thử lại sau một phút.');
 usage.set(tk,[...recent,now]);all.push(Date.now());
 const answer=await ask(cfg,input,pet,context,transport);
 await db.save(u,id,b.text.trim(),answer);
 return {id,answer}
 }finally{locks.delete(tk)}
 })
}
module.exports=Object.assign(mount,{ask,store,config});
