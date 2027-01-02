'use strict';
const path=require('node:path');
function role(u){
 if(!u?.MaTK||!u.MaNguoiDung)return '';
 if(u.VaiTro==='HocVien')return 'hocvien';
 if(u.VaiTro==='GiangVien')return 'giangvien';
 if(u.VaiTro==='NhanVien')return new Map([['Quản lý','quanly'],['Tư vấn viên','tuvan'],['Thu ngân','thungan']]).get(u.ChucVu)||'';
 return ''
}
function check(x,msg='Dữ liệu không hợp lệ.',status=400){if(!x)throw Object.assign(Error(msg),{ani912:status})}
const id=v=>typeof v==='string'&&/^[a-z0-9]{1,10}$/i.test(v);
const valid=v=>typeof v==='string'&&/^[1-9]\d{0,18}$/.test(v)&&BigInt(v)<=9223372036854775807n;
function content(s,max,optional=false){check(typeof s==='string'&&s.length<=max&&(optional||s.trim()),'Kiểm tra lại nội dung và độ dài.');return s.trim()}
const sender=r=>r==='quanly'||r==='giangvien';
const countSQL='SELECT COUNT(*) AS n FROM dbo.THONGBAO WHERE MaTKNhan=@tk AND NgayDoc IS NULL';
const inbox=sent=>`SELECT CONVERT(varchar(20),b.MaTB) AS Id,b.TieuDe,b.NoiDung,
 CONVERT(char(16),b.NgayGui,120) AS Gui,CONVERT(char(16),b.NgayDoc,120) AS Doc,
 COALESCE(h.HoTen,g.HoTen,n.HoTen,N'Hệ thống ANI') AS Ten
 FROM dbo.THONGBAO b LEFT JOIN dbo.HOCVIEN h ON h.MaTK=b.${sent?'MaTKNhan':'MaTKGui'}
 LEFT JOIN dbo.GIANGVIEN g ON g.MaTK=b.${sent?'MaTKNhan':'MaTKGui'}
 LEFT JOIN dbo.NHANVIEN n ON n.MaTK=b.${sent?'MaTKNhan':'MaTKGui'}
 WHERE b.${sent?'MaTKGui':'MaTKNhan'}=@tk ORDER BY b.MaTB DESC`;
const directory=r=>`SELECT DISTINCT t.MaTK,h.HoTen,l.MaLop,l.TenLop,N'Học viên' AS Nhom
 FROM dbo.TAIKHOAN t JOIN dbo.HOCVIEN h ON h.MaTK=t.MaTK
 LEFT JOIN dbo.PHIEUDK d ON d.MaHV=h.MaHV LEFT JOIN dbo.LOPHOC l ON l.MaLop=d.MaLop
 WHERE t.TrangThai=1 AND t.VaiTro=N'HocVien' ${r==='quanly'?`
 UNION ALL SELECT t.MaTK,g.HoTen,NULL,NULL,N'Giảng viên' FROM dbo.GIANGVIEN g JOIN dbo.TAIKHOAN t ON g.MaTK=t.MaTK WHERE t.TrangThai=1 AND t.VaiTro=N'GiangVien'
 UNION ALL SELECT t.MaTK,n.HoTen,NULL,NULL,n.ChucVu FROM dbo.NHANVIEN n JOIN dbo.TAIKHOAN t ON n.MaTK=t.MaTK WHERE t.TrangThai=1 AND t.VaiTro=N'NhanVien' AND t.MaTK<>@tk`:'AND l.MaGV=@who'} ORDER BY 2,1`;
const review=r=>`SELECT l.MaLop,l.TenLop,k.MaKH,k.TenKH,g.MaGV,g.HoTen AS GiangVien,
 a.DiemKhoaHoc,a.DiemGiangVien,a.NhanXet,CONVERT(char(10),a.NgayDanhGia,23) AS Ngay
 ${r==='hocvien'?',d.MaDK':''}
 FROM dbo.PHIEUDK d JOIN dbo.LOPHOC l ON d.MaLop=l.MaLop
 JOIN dbo.KHOAHOC k ON k.MaKH=l.MaKH JOIN dbo.GIANGVIEN g ON g.MaGV=l.MaGV
 ${r==='hocvien'?'LEFT ':''}JOIN dbo.DANHGIA a ON a.MaDK=d.MaDK
 WHERE l.TrangThai=N'Đã kết thúc' ${r==='hocvien'?'AND d.MaHV=@who':r==='giangvien'?'AND l.MaGV=@who':''}
 ORDER BY a.NgayDanhGia DESC,l.MaLop`;
function db(sql){
 async function run(u,statement,values={},tx){
 const q=tx?new sql.Request(tx):new sql.Request();
 q.input('tk',sql.VarChar(10),u.MaTK).input('who',sql.VarChar(10),u.MaNguoiDung);
 for(const [k,v] of Object.entries(values))q.input(k,typeof v==='number'?sql.Int:['title','body','comment'].includes(k)?sql.NVarChar(sql.MAX):sql.VarChar(20),v);
 return (await q.query(statement)).recordset||[]
 }
 return {
 count:async u=>(await run(u,countSQL))[0],
 async home(u){
 const r=role(u);check(r,'Sai quyền.',403);
 return {r,inbox:await run(u,inbox(false)),sent:sender(r)?await run(u,inbox(true)):[],people:sender(r)?await run(u,directory(r)):[],
 reviews:(sender(r)||r==='hocvien')?await run(u,review(r)):[]}
 },
 read:(u,key)=>run(u,'EXEC dbo.sp_ANI_DocThongBao @MaTK=@tk,@MaTB=@key',{key}),
 rate:(u,v)=>run(u,'EXEC dbo.sp_ANI_DanhGia @MaTK=@tk,@MaDK=@dk,@DiemKH=@course,@DiemGV=@teacher,@NhanXet=@comment',v),
 async send(u,b){
 const tx=new sql.Transaction();await tx.begin(sql.ISOLATION_LEVEL.SERIALIZABLE);
 try{
 const people=await run(u,directory(role(u)),{},tx);
 const recipients=targets(people,b);
 for(const target of recipients)await run(u,'EXEC dbo.sp_ANI_GuiThongBao @MaTKGui=@tk,@MaTKNhan=@target,@TieuDe=@title,@NoiDung=@body',{target,title:b.title,body:b.body},tx);
 await tx.commit();return recipients.length
 }catch(e){try{await tx.rollback()}catch{}throw e}
 }
 }
}
function targets(people,b){
 const ids=[...new Set(people.filter(x=>b.kind==='class'?x.MaLop===b.key:x.MaTK===b.key).map(x=>x.MaTK))].sort();
 check(ids.length&&JSON.stringify(ids)===JSON.stringify(b.expected),'Danh sách nhận đã thay đổi hoặc ngoài quyền gửi. Hãy tải lại.',409);
 return ids
}
function mount(app,sql,store=db(sql)){
 function route(method,a,fn,allowed=()=>true){
 const url=a?'/api/ani912/'+a:'/ani-thongbao.html';
 app[method](url,async(req,res)=>{
 res.set('Cache-Control','no-store');const u=req.session?.user,r=role(u);
 if(!u&&!a)return res.redirect('/login.html');
 if(!r||!allowed(r))return res.status(u?403:401).json({message:'Cần đăng nhập đúng vai trò.'});
 if(!a)return res.sendFile(path.join(__dirname,'notice912.html'));
 try{
 if(method==='post')check(req.is('application/json')&&req.body&&req.get('Sec-Fetch-Site')!=='cross-site');
 res.json(await fn(u,req.body))
 }catch(e){
 const conflict=[50000,51962,2601,2627,1205].includes(e.number);
 if(!e.ani912)console.error('ANI912',e.number,e.code);
 res.status(e.ani912||(conflict?409:500)).json({message:e.ani912?e.message:conflict?'Dữ liệu hoặc quyền đã thay đổi. Hãy tải lại để đối chiếu.':'Không xác nhận được kết quả. Hãy tải lại trước khi thử lại.'})
 }
 })
 }
 route('get','');route('get','count',u=>store.count(u));route('get','home',u=>store.home(u));
 route('post','read',async(u,b)=>{check(valid(b.id));await store.read(u,b.id);return {ok:true}});
 route('post','rate',async(u,b)=>{
 check(id(b.dk)&&[b.course,b.teacher].every(x=>Number.isInteger(x)&&x>=1&&x<=5),'Hãy chấm đủ hai mục từ 1 đến 5 sao.');
 await store.rate(u,{dk:b.dk,course:b.course,teacher:b.teacher,comment:content(b.comment,1000,true)||null});return {ok:true}
 },r=>r==='hocvien');
 route('post','send',async(u,b)=>{
 check(['class','person'].includes(b.kind)&&id(b.key)&&Array.isArray(b.expected)&&b.expected.length&&b.expected.every(id));
 const n=await store.send(u,{kind:b.kind,key:b.key,expected:b.expected,title:content(b.title,200),body:content(b.body,4000)});return {n}
 },sender)
}
module.exports=Object.assign(mount,{db,role,targets,review,directory});
