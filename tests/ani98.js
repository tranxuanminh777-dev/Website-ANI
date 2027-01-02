'use strict';
const assert=require('node:assert/strict'),m=require('../services/bookstore98'),fs=require('node:fs'),vm=require('node:vm');
const ui=new vm.Script(fs.readFileSync(__dirname+'/../services/bookstore98.html','utf8').split('<script>')[1].split('</script>')[0]);
async function mock(){
 let commit=0,rollback=0,params={},stock=3;
 const routes={},app={get:(url,f)=>routes[url]=f,post:(url,f)=>routes[url]=f};
 const sql={VarChar:Number,NVarChar:Number,Decimal:Number,ISOLATION_LEVEL:{SERIALIZABLE:4},
 Transaction:class{async begin(){}async commit(){commit++}async rollback(){rollback++}},
 Request:class{input(k,t,v){params[k]=v;return this}async query(q){
 if(q===m.snapshot)return {recordset:[{MaSach:'S1',SoLuong:1,DonGiaBan:95000,GiaBan:95000,TrangThai:true,KhaDung:stock}]};
 if(q.includes('INSERT dbo.CTNHAPSACH')&&params.pn==='BAD')throw Object.assign(Error(),{number:2627});
 return {recordset:[]}
 }}};
 m(app,sql);
 const hv={MaNguoiDung:'HV001',MaTK:'TKHV001',VaiTro:'HocVien'},ql={...hv,VaiTro:'NhanVien',ChucVu:'Quản lý'},tn={...ql,ChucVu:'Thu ngân'};
 async function test(a,user,body,want){
 let status=200;
 await routes['/api/bookstore'+a]({body,session:{user},is:()=>true,get:()=>undefined},{set(){},status(n){status=n;return this},json(){}});
 assert.equal(status,want,a);
 }
 await test('',null,{},401);await test('',{...hv,VaiTro:'GiangVien'},{},403);
 await test('/save',hv,{},403);await test('/pay',ql,{},403);await test('/stock',tn,{},403);
 await test('/cart',hv,{book:'S1',qty:-1,old:0},400);
 await test('/cart',hv,{book:'S1',qty:1,old:0,price:95000,who:'HV002'},200);assert.equal(params.who,'HV001');
 const order={dh:'DH1',items:[['S1',1,95000]]};
 await test('/order',hv,{...order,items:[['S1',1,1]]},409);
 stock=0;await test('/order',hv,order,409);stock=3;await test('/order',hv,order,200);
 await test('/cancel',hv,order,200);
 const receipt={pn:'BAD',book:'S1',qty:2,cost:50000,vendor:'ANI'};
 await test('/stock',ql,receipt,409);
 await test('/stock',ql,{...receipt,pn:'PN1'},200);
 await test('/pay',tn,{pn:'PN1',amount:100000,method:'Tiền mặt'},200);
 await test('/save',ql,{book:'S2',title:'ANI',author:'',cat:'IELTS',price:120000,low:5,active:true,create:true},200);
 assert.equal(commit,6);assert.equal(rollback,3);
 for(const r of ['hv','ql','tn']){
  const dom={},document={querySelector:q=>dom[q]??={value:'',options:[]}};
  const x={MaSach:'S1',TenSach:'Ngữ pháp <test>',GiaBan:95000,LoaiSach:'IELTS',KhaDung:2,TrangThai:true,MaDH:'DH1',SoLuong:1,DonGiaBan:95000,ThanhTien:95000};
  const context=vm.createContext({document,fetch:async()=>({ok:true,json:async()=>({r,books:[x],categories:['IELTS'],slips:[],lines:[{...x,TrangThai:'Giỏ hàng'},{...x,TrangThai:'Hoàn thành'}]})})});
  await ui.runInContext(context);
  assert(dom.main.innerHTML.includes('&lt;test&gt;'));
  dom['#search'].value='ngu phap';vm.runInContext('render()',context);assert(dom.main.innerHTML.includes('S1'));
  dom['#max'].value='90000';vm.runInContext('render()',context);assert(!dom.main.innerHTML.includes('S1'));
  if(r==='hv'){vm.runInContext("tab='cart';render()",context);assert(dom.main.innerHTML.includes('Đặt sách'));vm.runInContext("tab='orders';render()",context);assert(dom.main.innerHTML.includes('DH1'))}
 }
 console.log('OK 9.8 • Mô phỏng phân quyền, lọc sách, giỏ, đơn, kho, chi và hoàn tác.');
}
async function db(){
 const {sql,connectDB}=require('../config/db');
 try{
 await connectDB();
 const [info]=await m.run(sql,null,{},`SELECT DB_NAME() AS CSDL,(SELECT COUNT(*) FROM dbo.SACH) Sach,(SELECT COUNT(*) FROM dbo.DONHANG) Don,(SELECT COUNT(*) FROM dbo.PHIEUNHAPSACH) PhieuNhap,(SELECT TOP(1) MaHV FROM dbo.HOCVIEN ORDER BY MaHV) HV`);
 assert.equal(info.CSDL,'QL_TRUNG_TAM_ANH_NGU_ANI_V2');
 const data=await m.read(sql,'ql',''),hv=await m.read(sql,'hv',info.HV);
 console.table([info]);console.table(await m.run(sql,null,{},`SELECT TrangThai,COUNT(*) SoDon FROM dbo.DONHANG GROUP BY TrangThai`));
 assert.equal(data.books.length,info.Sach);assert.equal(data.slips.length,info.PhieuNhap);
 assert(hv.books.every(x=>x.TrangThai));assert(!hv.slips.length);
 for(const x of data.books)assert(+x.KhaDung>=0&&+x.KhaDung===+x.TongNhap-x.DaBan-x.DaGiu,'Sai tồn kho '+x.MaSach);
 for(const x of data.slips)assert(['Khớp','Chưa lập phiếu chi'].includes(x.KetQua),'Kiểm tra phiếu '+x.MaPN);
 const mismatches=await m.run(sql,null,{},`SELECT k.MaSach FROM dbo.vw_TonKhoSach k WHERE k.DaGiu<>COALESCE((SELECT SUM(CONVERT(bigint,c.SoLuong)) FROM dbo.CTDONHANG c JOIN dbo.DONHANG d ON d.MaDH=c.MaDH WHERE c.MaSach=k.MaSach AND d.TrangThai=N'Chờ nhận sách'),0)`);
 assert.equal(mismatches.length,0,'Sai số sách giữ');
 console.log('OK 9.8 • Đọc danh mục, giỏ và đơn của một học viên, đối chiếu tồn kho và phiếu nhập. Không ghi SQL.');
 }finally{await sql.close()}
}
mock().then(()=>process.argv.includes('--db')&&db()).catch(e=>{console.error(e);process.exitCode=1});
