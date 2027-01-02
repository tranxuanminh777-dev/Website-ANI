'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),m=require('../services/notice912');
const ui=new vm.Script(fs.readFileSync(__dirname+'/../services/notice912.html','utf8').split('<script>')[1].split('</script>')[0]);
async function mock(){
 const hv={MaTK:'TKH',MaNguoiDung:'HV1',VaiTro:'HocVien'},gv={MaTK:'TKG',MaNguoiDung:'GV1',VaiTro:'GiangVien'};
 const nv=ChucVu=>({MaTK:'TKN',MaNguoiDung:'NV1',VaiTro:'NhanVien',ChucVu});
 const ql=nv('Quản lý'),tv=nv('Tư vấn viên'),tn=nv('Thu ngân');
 const people=[{MaTK:'H1',MaLop:'L1'},{MaTK:'H2',MaLop:'L1'},{MaTK:'H2',MaLop:'L2'}];
 const msg={title:'Hello',body:'Test',kind:'class',key:'L1',expected:['H1','H2']};
 const routes={},app={get:(p,f)=>routes[p]=f,post:(p,f)=>routes[p]=f};
 let rollback=0,commit=0,fail=true,who;
 const sql={VarChar:Number,NVarChar:Number,ISOLATION_LEVEL:{SERIALIZABLE:4},Transaction:class{async begin(){}async commit(){commit++}async rollback(){rollback++}},
 Request:class{input(k,t,v){this[k]=v;return this}async query(q){
 if(q.includes('SELECT DISTINCT'))return {recordset:people};
 who=this.tk;
 if(q.includes('sp_ANI_GuiThongBao')&&this.target==='H2'&&fail)throw Object.assign(Error(),{ani912:409});
 return {recordset:[]}
 }}};
 m(app,sql);
 async function hit(a,user,body,want){
 let code=200,out;
 await routes['/api/ani912/'+a]({session:{user},is:()=>true,get:()=>null,body},{set(){},status(n){code=n;return this},json(x){out=x}});
 assert.equal(code,want,a);return out
 }
 await hit('home',null,{},401);
 for(const u of [hv,tv,tn])await hit('send',u,msg,403);
 for(const u of [gv,ql,tv,tn])await hit('rate',u,{},403);
 await hit('send',gv,msg,409);assert.equal(rollback,1);assert.equal(commit,0);fail=false;
 await hit('send',gv,{...msg,expected:['H2']},409);
 assert.equal((await hit('send',ql,msg,200)).n,2);assert.equal(commit,1);
 assert.deepEqual(m.targets(people,{kind:'person',key:'H2',expected:['H2']}),['H2']);
 await hit('read',hv,{id:'1',tk:'TKG'},200);assert.equal(who,hv.MaTK);
 await hit('read',hv,{id:'-1'},400);
 const rating={dk:'DK1',course:4,teacher:5,comment:'Tốt'};
 for(const teacher of [0,6,1.5,'5'])await hit('rate',hv,{...rating,teacher},400);
 await hit('rate',hv,rating,200);
 assert(m.review('giangvien').includes('l.MaGV=@who'));assert(m.directory('giangvien').includes('l.MaGV=@who'));
 for(const u of [hv,tv,tn,ql,gv]){
 const dom={},document={querySelector:q=>dom[q]??={value:''}};
 const d={r:m.role(u),inbox:[{Id:'1',Ten:'ANI',TieuDe:'<test>',NoiDung:'abc'}],sent:[],people,reviews:[{...rating,Ngay:'2027-01-01',DiemKhoaHoc:4,DiemGiangVien:5}]};
 const ctx=vm.createContext({document,location:{hash:''},fetch:async()=>({ok:true,json:async()=>d})});
 await ui.runInContext(ctx);
 assert(dom['#list'].innerHTML.includes('&lt;test&gt;'));
 if(u===gv||u===ql){vm.runInContext("tab='reviews';render()",ctx);assert(dom['#results'].innerHTML.includes('4.00'));vm.runInContext("tab='write';render()",ctx)}
 }
 console.log('OK 9.12 • Mô phỏng 5 vai trò, gửi lớp, hoàn tác, đọc tin, điểm và báo cáo.')
}
async function real(){
 const {sql,connectDB}=require('../config/db');
 try{
 await connectDB();
 const q=await sql.query`SELECT DB_NAME() CSDL,(SELECT COUNT(*) FROM dbo.THONGBAO) SoTin,
 (SELECT COUNT(*) FROM dbo.DANHGIA) DanhGia,
 (SELECT COUNT(*) FROM sys.procedures WHERE schema_id=SCHEMA_ID('dbo') AND name IN ('sp_ANI_GuiThongBao','sp_ANI_DocThongBao','sp_ANI_DanhGia')) ThuTuc`;
 console.table(q.recordset);assert.equal(q.recordset[0].CSDL,'QL_TRUNG_TAM_ANH_NGU_ANI_V2');assert.equal(q.recordset[0].ThuTuc,3);
 const users=await sql.query`SELECT t.MaTK,t.VaiTro,n.ChucVu,COALESCE(h.MaHV,g.MaGV,n.MaNV) MaNguoiDung,
 (SELECT COUNT(*) FROM dbo.PHIEUDK d JOIN dbo.LOPHOC l ON l.MaLop=d.MaLop LEFT JOIN dbo.DANHGIA a ON a.MaDK=d.MaDK WHERE d.MaHV=h.MaHV AND l.TrangThai=N'Đã kết thúc' AND a.MaDK IS NULL) AS ChoDanhGia
 FROM dbo.TAIKHOAN t LEFT JOIN dbo.NHANVIEN n ON t.MaTK=n.MaTK LEFT JOIN dbo.HOCVIEN h ON t.MaTK=h.MaTK LEFT JOIN dbo.GIANGVIEN g ON t.MaTK=g.MaTK WHERE t.TrangThai=1 ORDER BY ChoDanhGia DESC,t.MaTK`;
 const seen=new Set(),rows=[],db=m.db(sql);
 for(const u of users.recordset){
 const r=m.role(u);if(!r||seen.has(r))continue;seen.add(r);
 const x=await db.home(u),c=await db.count(u);assert.equal(c.n,x.inbox.filter(t=>!t.Doc).length);
 if(r==='hocvien')assert.equal(u.ChoDanhGia,x.reviews.filter(t=>!t.Ngay).length);
 if(r==='giangvien')assert(x.reviews.every(t=>t.MaGV===u.MaNguoiDung));
 rows.push({VaiTro:r,MaMau:u.MaNguoiDung,ChuaDoc:c.n,DaGui:x.sent.length,DaDanhGia:x.reviews.filter(t=>t.Ngay).length,ChoDanhGia:u.ChoDanhGia})
 }
 console.table(rows);assert.equal(seen.size,5,'Chưa đủ 5 vai trò hoạt động');
 console.log('OK 9.12 • Đọc dữ liệu mẫu và đối chiếu hộp thư, đánh giá. Không gửi tin, không ghi SQL.')
 }finally{await sql.close()}
}
mock().then(()=>process.argv.includes('--db')&&real()).catch(e=>{console.error(e);process.exitCode=1});
