'use strict';
const assert=require('node:assert/strict'),m=require('../services/giangvien96');
new (require('node:vm').Script)(require('node:fs').readFileSync(__dirname+'/../services/giangday96.html','utf8').split('<script>')[1].split('</script>')[0]);
async function mock(){
 const u={MaTK:'TKGV001',MaNguoiDung:'GV001',VaiTro:'GiangVien'},rows=['Nghe','Nói','Viết','Đọc'].map((KyNang,i)=>({KyNang,MaCH:'CH'+i,DiemToiDa:10}));
 const marks=rows.map((r,i)=>({MaCH:r.MaCH,DiemDat:[7,9,7,10][i]}));
 assert.deepEqual(m.grade(rows,marks),[7,9,7,10,8.25]);
 assert.deepEqual(m.grade(rows.slice(0,1),[{MaCH:'CH0',DiemDat:0}]),[0,null,null,null,0]);
 assert.deepEqual(m.grade([rows[0],{...rows[1],KyNang:'Nghe'}],marks.slice(0,2)),[8,null,null,null,8]);
 assert.throws(()=>m.grade(rows,marks.slice(1)));
 assert.throws(()=>m.grade(rows,marks.map(r=>({...r,DiemDat:11}))));
 assert.throws(()=>m.grade(rows,[...marks.slice(0,3),marks[0]]));
 assert.throws(()=>m.link('javascript:void(0)'));
 assert.throws(()=>m.link('/ani86/../config'));
 assert.equal(m.link('/ani86/bai-01.html'),'/ani86/bai-01.html');
 const ex={MaLop:'L1',TenDe:'Hello',LoaiBai:'Bài tập về nhà',ThoiLuongPhut:30,questions:rows.map(r=>({...r,NoiDung:'Test',LoaiCau:'Tự luận'}))};
 assert.equal(m.exam(ex).questions.length,4);
 assert.throws(()=>m.exam({...ex,questions:[{...ex.questions[0],LoaiCau:'Trắc nghiệm'}]}));
 let rollback=0,commits=0,locked=false,disabled=false,fail=false,last;
 const sql={VarChar:Number,NVarChar:Number,Decimal:Number,ISOLATION_LEVEL:{SERIALIZABLE:4},
 Transaction:class{async begin(){}async commit(){commits++}async rollback(){rollback++}},
 Request:class{
 constructor(){this.v={}}
 input(k,t,v){this.v[k]=v;return this}
 async query(q){
  const v=this.v;assert.equal(v.gv,'GV001');
  if(q.includes('SELECT l.MaLop,l.TrangThai'))return {recordset:v.lop==='L1'?[{}]:[]};
  if(q.includes('SELECT b.MaBaiLam,b.MaDe'))return {recordset:[{MaDe:'D1',DaCongBo:locked}]};
  if(q.includes('SELECT c.MaCH'))return {recordset:rows};
  if(q.includes('FROM sys.triggers'))return {recordset:disabled?[]:[{}]};
  if(fail&&q.includes('INSERT dbo.CAUHOI'))throw Error('test');
  last=v;return {recordset:[{}]};
 }
 }};
 const routes={};
 m({get:(k,f)=>routes[k]=f,post:(k,f)=>routes[k]=f},sql);
 for(const k in routes)for(const user of [null,{VaiTro:'HocVien'},{VaiTro:'NhanVien'}]){
  let status;
  await routes[k]({session:{user}},{set(){},status(n){status=n;return this},json(){},redirect(){status=302}});
  assert.equal(status,user?403:k.endsWith('.html')?302:401);
 }
 const b={MaLop:'L1',MaBaiLam:'B1',marks,congBo:true,MaGV:'GV002'};
 await assert.rejects(m.write(sql,u,'cham',{...b,MaLop:'L2'}),{ani96:403});
 locked=true;await assert.rejects(m.write(sql,u,'cham',b),{ani96:409});locked=false;
 await m.write(sql,u,'cham',{...b,congBo:false});assert.equal(last.publish,false);
 disabled=true;await assert.rejects(m.write(sql,u,'cham',b),{ani96:409});disabled=false;
 const r=await m.write(sql,u,'cham',b);assert.equal(r.DiemTong,8.25);assert.equal(last.publish,true);
 fail=true;await assert.rejects(m.write(sql,u,'tao-de',ex),/test/);fail=false;
 await m.write(sql,u,'tao-de',ex);
 await m.write(sql,u,'phat-hanh',{MaLop:'L1',MaDe:'DE1'});
 await m.write(sql,u,'tai-lieu',{MaLop:'L1',TieuDe:'Ví dụ',DuongDan:'https://example.org'});
 await m.write(sql,u,'hien-thi',{MaLop:'L1',MaTL:'TL1',hien:true});
 assert.equal(commits,6);assert.equal(rollback,4);
 console.log('OK 9.6 • Mô phỏng phân quyền, tài liệu, giao bài, điểm, khóa kết quả và hoàn tác.');
}
async function real(){
 const {sql,connectDB}=require('../config/db');
 try{
  await connectDB();
  const db=(await sql.query`SELECT DB_NAME() Ten,(SELECT CAST(is_disabled AS int) FROM sys.triggers WHERE object_id=OBJECT_ID('dbo.trg_ANI_LoTrinhKhiCongBo','TR')) Tat,
    OBJECT_ID('dbo.sp_ANI_TaoLoTrinh','P') Tao`).recordset[0];
  assert.equal(db.Ten,'QL_TRUNG_TAM_ANH_NGU_ANI_V2');
  assert(db.Tao&&db.Tat===0,'Kiểm tra lại trigger và thủ tục tạo lộ trình 8.6.');
  const users=(await sql.query`SELECT g.MaGV AS MaNguoiDung,g.MaTK FROM dbo.GIANGVIEN g JOIN dbo.TAIKHOAN t ON t.MaTK=g.MaTK
   WHERE t.VaiTro='GiangVien' AND t.TrangThai=1 AND t.YeuCauDoiMatKhau=0 ORDER BY g.MaGV`).recordset;
  const totals={GiangVien:users.length,Lop:0,TaiLieu:0,De:0,DaNop:0,CongBo:0,ChiTiet:0};
  const seen=new Set();
  for(const u of users){
   const list=await m.classes(sql,u);
   for(const l of list){
    assert(!seen.has(l.MaLop));seen.add(l.MaLop);totals.Lop++;
    const d=await m.read(sql,u,l.MaLop);
    totals.TaiLieu+=d.files.length;totals.De+=d.exams.length;totals.DaNop+=d.submissions.length;
    for(const b of d.submissions){
     if(b.DaCongBo)totals.CongBo++;
     const r=await m.read(sql,u,l.MaLop,b.MaBaiLam);
     totals.ChiTiet+=r.items.length;
     if(b.MaBaiLam==='A86B1')assert.deepEqual([r.DiemNghe,r.DiemNoi,r.DiemViet,r.DiemDoc,r.DiemTong].map(Number),[7,9,7,10,8.25]);
    }
   }
  }
  console.table([totals]);assert(totals.Lop>0,'Không có lớp thuộc giảng viên đang hoạt động.');
  if(!totals.DaNop)console.warn('Chưa có bài đã nộp để kiểm tra phần chi tiết.');
  console.log('OK 9.6 • Đã đọc dữ liệu lớp và kiểm tra cấu hình lộ trình. Không ghi SQL.');
 }finally{await sql.close()}
}
(process.argv.includes('--db')?real():mock()).catch(e=>{console.error(e.message);process.exitCode=1});
