'use strict';
const assert=require('node:assert/strict'),m=require('../services/hocvien97'),fs=require('node:fs');
for(const name of ['hoctap97','giangday96']){
 const html=fs.readFileSync(__dirname+'/../services/'+name+'.html','utf8');
 new (require('node:vm').Script)(html.split('<script>')[1].split('</script>')[0]);
}
async function mock(){
 const items=[{MaCH:'Q1',LoaiCau:'Trắc nghiệm'},{MaCH:'Q2',LoaiCau:'Tự luận'}];
 const input=[{MaCH:'Q1',LuaChon:'A',DiemDat:10},{MaCH:'Q2',TraLoi:'English'}];
 assert.deepEqual(m.answers(items,input),[{ch:'Q1',pick:'A',body:null},{ch:'Q2',pick:null,body:'English'}]);
 for(const wrong of [[input[0],input[0]],[{MaCH:'Q3'}],[{MaCH:'Q1',LuaChon:'E'}]])assert.throws(()=>m.answers(items,wrong));
 assert.throws(()=>m.audioExt(Buffer.alloc(25)));
 const audio=Buffer.alloc(25);audio.write('OggS');assert.equal(m.audioExt(audio),'ogg');
 assert(!/DapAnDung|DapAnMau|GiaiThich/.test(m.questionSQL));
 let state='ready',starts=0,submitted=0,updated=0,rollback=0,allowed=true;
 const sql={ISOLATION_LEVEL:{SERIALIZABLE:4},NVarChar:Number,VarChar:Number,
 Transaction:class{async begin(){}async commit(){}async rollback(){rollback++}},
 Request:class{
  constructor(){this.params={}}
  input(k,t,v){this.params[k]=v;return this}
  async query(q){
    const p=this.params;
    if(q.includes('DuocXem'))return {recordset:allowed?[{}]:[]};
    assert.equal(p.hv,'HV1');
    if(q.includes('State97')){
     assert(q.includes('k.DaCongBo=1')&&q.includes('p.MaHV=@hv')&&q.includes('d.DaPhatHanh=1'));
     return {recordset:state==='forbidden'?[]:[{State97:state,MaBaiLam:state==='ready'?null:'B1'}]};
    }
    if(q.includes('INSERT dbo.BAILAM')){starts++;state='draft'}
    if(q===m.questionSQL)return {recordset:items};
    if(q.includes('OPENJSON'))updated++;
    if(q.includes('UPDATE b SET NgayNop')){submitted++;state='submitted'}
    return {recordset:[]};
  }
 }};
 const user={MaNguoiDung:'HV1',VaiTro:'HocVien'};
 const call=(op,params={})=>m.attempt(sql,user,op,{MaDe:'D1',MaHV:'HV2',MaBaiLam:'B1',answers:input,...params});
 await call('start');await call('start');assert.equal(starts,1);
 await assert.rejects(call('save',{MaBaiLam:'B2'}),{ani97:409});
 await call('save');await call('submit');assert.equal(updated,2);
 await assert.rejects(call('submit'),{ani97:409});assert.equal(submitted,1);
 for(state of ['future','closed','forbidden'])await assert.rejects(call('start'),{ani97:state==='forbidden'?403:409});
 assert.equal(rollback,5);
 const name='a'.repeat(32)+'.webm';
 await m.allowAudio(sql,user,name);allowed=false;
 await assert.rejects(m.allowAudio(sql,user,name),{ani97:404});
 await assert.rejects(m.allowAudio(sql,user,'../x'),{ani97:404});
 console.log('OK 9.7 • Mô phỏng làm tiếp, hạn giờ, quyền lớp, lưu, nộp một lần và quyền nghe.');
}
async function real(){
 const {sql,connectDB}=require('../config/db');
 try{
  await connectDB();
  const check=(await sql.query`SELECT DB_NAME() AS Ten,compatibility_level AS Cap FROM sys.databases WHERE database_id=DB_ID()`).recordset[0];
  assert.equal(check.Ten,'QL_TRUNG_TAM_ANH_NGU_ANI_V2');assert(check.Cap>=130,'OPENJSON cần compatibility_level từ 130.');
  const list=(await sql.query`SELECT h.MaHV MaNguoiDung FROM dbo.HOCVIEN h JOIN dbo.TAIKHOAN t ON t.MaTK=h.MaTK
    WHERE t.VaiTro='HocVien' AND t.TrangThai=1 AND t.YeuCauDoiMatKhau=0 ORDER BY h.MaHV`).recordset;
  assert(list.length,'Không có học viên hoạt động.');
  const counts={HocVien:list.length,LuotTaiLieu:0,LuotDe:0,DaNop:0,CongBo:0,ChiTiet:0};
  for(const u of list){
    const {files,exams}=await m.home(sql,u);
    counts.LuotTaiLieu+=files.length;counts.LuotDe+=exams.length;
    for(const ex of exams){
     if(ex.MaKQKT)counts.CongBo++;
     else for(const field of ['DiemTong','DiemNghe','DiemNoi','DiemViet','DiemDoc','NhanXet'])assert(ex[field]==null,'Lộ điểm nháp.');
     if(!ex.NgayNop)continue;
     counts.DaNop++;
     const r=await new sql.Request().input('hv',sql.VarChar(10),u.MaNguoiDung).input('bl',sql.VarChar(10),ex.MaBaiLam).input('de',sql.VarChar(10),ex.MaDe).query(m.questionSQL);
     for(const c of r.recordset){
      assert(!('DapAnDung'in c||'DapAnMau'in c||'GiaiThich'in c));counts.ChiTiet++;
      if(!ex.MaKQKT)assert(c.DiemDat==null&&c.NhanXet==null);
     }
     if(ex.MaBaiLam==='A86B1')assert.equal(Number(ex.DiemTong),8.25);
    }
  }
  console.table([counts]);
  if(!counts.ChiTiet)console.warn('Chưa có bài đã nộp để kiểm tra câu trả lời.');
  console.log('OK 9.7 • Đọc dữ liệu học viên, đề và điểm. Không bắt đầu bài hoặc ghi SQL.');
 }finally{await sql.close()}
}
(process.argv.includes('--db')?real():mock()).catch(e=>{console.error(e.message);process.exitCode=1});
