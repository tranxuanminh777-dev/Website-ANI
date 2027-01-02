'use strict';
const names=['sp_DangKyLopHoc','sp_ChuyenLopHocVien'];
const id=v=>typeof v==='string'&&/^[A-Za-z0-9]{1,10}$/.test(v);
const date=v=>typeof v==='string'&&/^[1-9]\d{3}-\d\d-\d\d$/.test(v)&&
    Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
function today(){
    const d=new Date(Date.now()+7*3600000);
    return d.toISOString().slice(0,10);
}
const bad=(message,status=400)=>{throw Object.assign(new Error(message),{ani93:status})};
async function plan(sql,move){
    const name=names[+move];
    const r=await new sql.Request().input('proc',sql.NVarChar(128),'dbo.'+name).query(`
      SELECT name AS Ten,is_output AS DauRa,TYPE_NAME(user_type_id) AS Kieu
      FROM sys.parameters WHERE object_id=OBJECT_ID(@proc,'P') AND parameter_id>0 ORDER BY parameter_id`);
    const aliases={madk:'MaDK',mahv:'MaHV',manv:'MaNV',matk:'MaTK',manvtuvan:'MaNV',manvthuchien:'MaNV',
      malop:move?'MaLopMoi':'MaLop',malopmoi:'MaLopMoi',malopdich:'MaLopMoi',malopcu:'MaLopCu',
      ngaydangky:'NgayDangKy',hanthanhtoan:'HanThanhToan',lydo:'LyDo',lydochuyen:'LyDo',ghichu:'LyDo'};
    const slots=r.recordset.map(x=>{
        const k=aliases[x.Ten.slice(1).toLowerCase()];
        if(x.DauRa||!/^@[a-z0-9_]+$/i.test(x.Ten)||typeof k!=='string'||
           !['varchar','char','nvarchar','nchar','date'].includes(x.Kieu))
            bad(name+' chưa hỗ trợ tham số '+x.Ten+' ('+x.Kieu+').',503);
        return [x.Ten,k];
    });
    const fields=slots.map(x=>x[1]);
    const required=move?['MaDK','MaLopMoi']:['MaDK','MaHV','MaLop','NgayDangKy','HanThanhToan'];
    if(!required.every(k=>fields.includes(k))||(!move&&!fields.some(k=>['MaTK','MaNV'].includes(k))))
        bad('Kiểm tra tham số và quyền xem dbo.'+name+' '+fields.join(', '),503);
    return {name,slots};
}
async function write(sql,u,form,move){
    const b=form||{};
    if(![b.MaDK,b.MaHV,move?b.MaLopMoi:b.MaLop].every(id))bad('Mã phiếu, học viên hoặc lớp không hợp lệ.');
    if(move){
        if(!id(b.MaLopCu)||b.MaLopCu===b.MaLopMoi)bad('Hãy chọn lớp khác lớp hiện tại.');
        if(typeof b.LyDo!=='string'||!b.LyDo.trim()||b.LyDo.length>200)bad('Nhập lý do chuyển lớp từ 1 đến 200 ký tự.');
    }else if(!date(b.NgayDangKy)||!date(b.HanThanhToan)||b.NgayDangKy>today()||b.HanThanhToan<b.NgayDangKy)
        bad('Ngày đăng ký hoặc hạn thanh toán không hợp lệ.');
    const {name,slots}=await plan(sql,move);
    const data={MaDK:b.MaDK,MaHV:b.MaHV,MaNV:u.MaNguoiDung,MaTK:u.MaTK,...(move?
        {MaLopMoi:b.MaLopMoi,MaLopCu:b.MaLopCu,LyDo:b.LyDo.trim()}:
        {MaLop:b.MaLop,NgayDangKy:b.NgayDangKy,HanThanhToan:b.HanThanhToan})};
    const tx=new sql.Transaction();
    await tx.begin();
    try{
        const q=new sql.Request(tx);
        for(const [k,v] of Object.entries(data)){
            q.input('ani'+k,k==='LyDo'?sql.NVarChar(200):sql.VarChar(10),v);
        }
        const args=slots.map(([key,k])=>{
            if(!Object.hasOwn(data,k))bad('Chưa hỗ trợ tham số '+key,503);
            return key+'=@ani'+k;
        });
        const target=move?'@aniMaLopMoi':'@aniMaLop';
        await q.query(`
          SET XACT_ABORT ON;
          DECLARE @lk int;
          EXEC @lk=sys.sp_getapplock @Resource='ANI_LICHHOC',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
          IF @lk<0 THROW 51930,N'Lịch đang được cập nhật. Vui lòng thử lại.',1;
          IF NOT EXISTS (SELECT 1 FROM dbo.NHANVIEN n JOIN dbo.TAIKHOAN t ON n.MaTK=t.MaTK
             WHERE n.MaNV=@aniMaNV AND n.MaTK=@aniMaTK AND n.ChucVu=N'Tư vấn viên' AND t.TrangThai=1 AND t.VaiTro='NhanVien')
             THROW 51931,N'Phiên tư vấn không còn hợp lệ.',1;
          ${move?`
          IF NOT EXISTS(SELECT 1 FROM dbo.PHIEUDK WITH(UPDLOCK,HOLDLOCK)
             WHERE MaDK=@aniMaDK AND MaHV=@aniMaHV AND MaLop=@aniMaLopCu)
             THROW 51932,N'Phiếu đã thay đổi. Hãy tải lại danh sách.',1;`:''}
          DECLARE @rc int;
          EXEC @rc=dbo.${name} ${args.join(',')};
          IF @rc<>0 OR NOT EXISTS(SELECT 1 FROM dbo.PHIEUDK WHERE MaDK=@aniMaDK AND MaHV=@aniMaHV AND MaLop=${target}
             ${move?'':'AND MaNV=@aniMaNV'})
             THROW 51933,N'Chưa xác nhận được kết quả lưu phiếu.',1;`);
        await tx.commit();
    }catch(e){try{await tx.rollback()}catch{}throw e}
}
function mount(app,sql){
 const route=(verb,url,fn)=>app[verb](url,async(req,res)=>{
    const u=req.session?.user;
    if(!u)return res.status(401).json({message:'Hãy đăng nhập.'});
    if(u.VaiTro!=='NhanVien'||u.ChucVu!=='Tư vấn viên'||!id(u.MaNguoiDung)||!id(u.MaTK))
        return res.status(403).json({message:'Chức năng dành cho tư vấn viên.'});
    try{await fn(req,res,u)}
    catch(e){
        if(e.ani93)return res.status(e.ani93).json({message:e.message});
        const n=Number(e.number||e.originalError?.info?.number);
        if(n>=51000&&n<=51999)return res.status(409).json({message:e.message});
        if([2601,2627].includes(n))return res.status(409).json({message:'Trùng mã phiếu hoặc học viên đã đăng ký lớp này.'});
        console.error('ANI 9.3',e.code,n,e.procName,e.lineNumber);
        res.status(500).json({message:'Không xử lý được yêu cầu tư vấn. Kiểm tra Terminal.'});
    }
 });
 route('post','/api/dangky',async(req,res,u)=>{
    await write(sql,u,req.body,false);
    res.status(201).json({message:'Đăng ký học thành công!',MaDK:req.body.MaDK});
 });
 route('post','/api/tuvan/chuyen-lop',async(req,res,u)=>{
    await write(sql,u,req.body,true);
    res.json({message:'Đã chuyển lớp.',MaDK:req.body.MaDK});
 });
 route('get','/api/tuvan/dang-ky',async(req,res)=>{
    const result=await sql.query`
      SELECT d.MaDK,d.MaHV,d.MaNV,d.MaLop,d.NgayDangKy,d.HanThanhToan,d.TrangThai,d.TongHocPhi,
      v.HoTen AS TenHocVien,v.TenLop,k.TenKH,n.HoTen AS TenNhanVien,v.MaKH,v.DaThu,v.ConNo,v.TinhTrang,v.MaPhieuThu,v.NgayThanhToan
      FROM dbo.PHIEUDK d JOIN dbo.vw_CongNoHocPhi v ON d.MaDK=v.MaDK
      JOIN dbo.KHOAHOC k ON k.MaKH=v.MaKH JOIN dbo.NHANVIEN n ON n.MaNV=d.MaNV
      ORDER BY d.NgayDangKy DESC,d.MaDK DESC`;
    res.json(result.recordset);
 });
 route('get','/api/tuvan/tuyen-sinh',async(req,res,u)=>{
    const year=req.query.nam??today().slice(0,4);
    if(typeof year!=='string'||!/^[1-9]\d{3}$/.test(year))bad('Năm phải có 4 chữ số.');
    const result=await new sql.Request().input('nam',sql.Int,+year).input('nv',sql.VarChar(10),u.MaNguoiDung).query(`
     SELECT m.Thang,ISNULL(v.SoDangKy,0) SoDangKy,ISNULL(v.SoPhieuDaThu,0) DaDong,
       ISNULL(v.TongHocPhi,0) TongHocPhi,ISNULL(v.DaThu,0) DaThu,ISNULL(v.ConNo,0) ConNo
     FROM (VALUES (1),(2),(3),(4),(5),(6),(7),(8),(9),(10),(11),(12)) m(Thang)
     LEFT JOIN dbo.vw_TuyenSinhTheoThang v ON v.Thang=m.Thang AND v.Nam=@nam AND v.MaTuVan=@nv
     ORDER BY m.Thang`);
    res.json(result.recordset);
 });
}
module.exports=mount;
module.exports.plan=plan;
