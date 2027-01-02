'use strict';
const path=require('node:path'),{randomUUID}=require('node:crypto');
const base='/api/ani910/';
function check(ok,message='Dữ liệu không hợp lệ.',status=400){if(!ok)throw Object.assign(Error(message),{ani910:status})}
async function run(sql,hv,text,args={}){
 const q=new sql.Request().input('hv',sql.VarChar(10),hv);
 for(const [k,v] of Object.entries(args))q.input(k,typeof v==='number'?sql.Int:sql.VarChar(20),v);
 return (await q.query(text)).recordset||[]
}
const scores=`SELECT TOP(2) k.MaKQKT,k.DiemNghe,k.DiemNoi,k.DiemViet,k.DiemDoc,
 CONVERT(char(10),k.NgayCham,23) Ngay,d.TenDe,l.MaLoTrinh,l.DangApDung,l.PhutMoiNgay,
 CONVERT(char(10),GETDATE(),23) HomNay
 FROM dbo.vw_DiemBonKyNang k JOIN dbo.DEKIEMTRA d ON d.MaDe=k.MaDe
 LEFT JOIN dbo.LOTRINHHOCTAP l ON l.MaKQKT=k.MaKQKT WHERE k.MaHV=@hv ORDER BY k.ThuTuGanNhat`;
const tasks=`SELECT CONVERT(varchar(20),n.MaNVHT) AS Id,CONVERT(char(10),n.NgayThucHien,23) Ngay,n.KyNang,n.NoiDung,n.ThoiLuong,n.ThoiGianDaHoc,n.DiemThuong,
 CASE WHEN n.NgayHoanThanh IS NULL THEN 0 ELSE 1 END AS Xong
 FROM dbo.NHIEMVUHOCTAP n JOIN dbo.LOTRINHHOCTAP l ON l.MaLoTrinh=n.MaLoTrinh
 JOIN dbo.vw_DiemBonKyNang k ON k.MaKQKT=l.MaKQKT
 WHERE k.MaHV=@hv AND k.ThuTuGanNhat=1 AND l.DangApDung=1 AND l.MaKQKT=@exam
 ORDER BY n.NgayThucHien,n.ThoiLuong DESC,n.MaNVHT`;
async function home(sql,hv){
 const [latest,previous]=await run(sql,hv,scores);
 if(!latest)return {tasks:[]};
 const list=await run(sql,hv,tasks,{exam:latest.MaKQKT});
 return {latest,previous,tasks:list}
}
const create=`SET XACT_ABORT ON;
 BEGIN TRY
 BEGIN TRANSACTION;
 IF NOT EXISTS(SELECT 1 FROM dbo.vw_DiemBonKyNang WHERE MaHV=@hv AND ThuTuGanNhat=1 AND MaKQKT=@exam)
 THROW 52010,N'Kết quả đã thay đổi.',1;
 EXEC dbo.sp_ANI_TaoLoTrinh @MaHV=@hv;
 IF NOT EXISTS(SELECT 1 FROM dbo.LOTRINHHOCTAP WHERE MaKQKT=@exam AND DangApDung=1)
 THROW 52010,N'Chưa thể kích hoạt lộ trình.',1;
 COMMIT TRANSACTION;
 END TRY BEGIN CATCH
 IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
 THROW;
 END CATCH;`;
const progress=`SET XACT_ABORT ON;
 SET ANSI_NULLS ON; SET QUOTED_IDENTIFIER ON; SET ANSI_PADDING ON; SET ANSI_WARNINGS ON;
 SET ARITHABORT ON; SET CONCAT_NULL_YIELDS_NULL ON; SET NUMERIC_ROUNDABORT OFF;
 BEGIN TRY
 BEGIN TRANSACTION;
 DECLARE @lock int,@mins int,@total int,@bonus int,@key bigint=TRY_CONVERT(bigint,@task);
 EXEC @lock=sys.sp_getapplock @Resource='ANI_GAMIFICATION',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
 IF @lock<0 THROW 52010,N'Hãy thử lại.',1;
 SELECT @mins=n.ThoiGianDaHoc,@total=n.ThoiLuong,@bonus=n.DiemThuong
 FROM dbo.NHIEMVUHOCTAP n WITH(UPDLOCK,HOLDLOCK)
 JOIN dbo.LOTRINHHOCTAP l WITH(HOLDLOCK) ON l.MaLoTrinh=n.MaLoTrinh
 JOIN dbo.vw_DiemBonKyNang k ON k.MaKQKT=l.MaKQKT
 WHERE n.MaNVHT=@key AND k.MaHV=@hv AND k.ThuTuGanNhat=1 AND l.DangApDung=1
 AND n.NgayThucHien<=CONVERT(date,GETDATE()) AND n.NgayHoanThanh IS NULL;
 IF @total IS NULL OR @mins<>@old THROW 52010,N'Nhiệm vụ đã thay đổi hoặc không thể học lúc này.',1;
 SET @mins=@mins+1;
 UPDATE dbo.NHIEMVUHOCTAP SET ThoiGianDaHoc=@mins,NgayHoanThanh=CASE WHEN @mins>=@total THEN SYSDATETIME() END WHERE MaNVHT=@key;
 IF @mins>=@total AND @bonus>0
 INSERT dbo.LICHSUDIEM(MaHV,MaSuKien,BienDongDiem,XPCong,LyDo,MaNVHT)
 VALUES(@hv,CONCAT('ANI910:',@key),@bonus,0,N'Hoàn thành nhiệm vụ cá nhân',@key);
 COMMIT TRANSACTION;
 SELECT @mins AS Phut,CASE WHEN @mins>=@total THEN 1 ELSE 0 END AS Xong,
 CASE WHEN @mins>=@total THEN @bonus ELSE 0 END AS Thuong;
 END TRY BEGIN CATCH
 IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
 THROW;
 END CATCH;`;
function mount(app,sql,now=()=>performance.now()){
 const timers=new Map();
 function route(method,url,fn){
 app[method](url,async(req,res)=>{
 res.set('Cache-Control','no-store');
 const u=req.session?.user;
 if(!u&&url.endsWith('.html'))return res.redirect('/login.html');
 if(!u||u.VaiTro!=='HocVien'||!u.MaNguoiDung)return res.status(u?403:401).json({message:'Hãy đăng nhập bằng tài khoản học viên.'});
 if(!fn)return res.sendFile(path.join(__dirname,'plan910.html'));
 try{
 if(method==='post')check(req.is('application/json')&&req.body&&req.get('Sec-Fetch-Site')!=='cross-site');
 res.json(await fn(u.MaNguoiDung,req.body))
 }catch(e){
 if(!e.ani910)console.error('ANI910',e.number,e.code);
 res.status(e.ani910||(e.number===52010?409:500)).json({message:e.ani910?e.message:'Hãy tải lại để kiểm tra tiến độ và lộ trình.'})
 }
 })
 }
 route('get','/hocvien-lotrinh.html');
 route('get',base+'home',h=>home(sql,h));
 route('post',base+'create',async(h,b)=>{
 check(typeof b.exam==='string'&&/^[A-Za-z0-9]{1,10}$/.test(b.exam));
 await run(sql,h,create,{exam:b.exam});return home(sql,h)
 });
 route('post',base+'start',async(h,b)=>{
 const d=await home(sql,h),x=d.tasks.find(t=>t.Id===b.task);
 check(x&&!x.Xong&&x.Ngay<=d.latest.HomNay,'Chỉ học được nhiệm vụ của bạn đã đến ngày và chưa hoàn tất.',409);
 check(!timers.get(h)?.busy,'Đang lưu tiến độ.',409);
 const token=randomUUID();timers.set(h,{token,task:x.Id,old:x.ThoiGianDaHoc,last:now(),ms:0});
 return {token,Phut:x.ThoiGianDaHoc}
 });
 route('post',base+'tick',async(h,b)=>{
 const t=timers.get(h),n=now();
 check(t&&t.token===b.token&&!t.busy&&n-t.last<=45000,'Phiên học đã dừng. Hãy tải lại và tiếp tục.',409);
 t.ms+=n-t.last;t.last=n;
 if(t.ms<60000)return {Phut:t.old,seconds:Math.floor(t.ms/1000)};
 t.busy=true;
 try{
 const [out]=await run(sql,h,progress,{task:t.task,old:t.old});
 t.old=out.Phut;t.ms-=60000;
 if(out.Xong)timers.delete(h);
 return {...out,seconds:Math.floor(t.ms/1000)}
 }catch(e){timers.delete(h);throw e}finally{t.busy=false}
 })
}
module.exports=Object.assign(mount,{home,run,scores,tasks});
