'use strict';
const m=require('../services/plan910'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const ui=new vm.Script(fs.readFileSync(__dirname+'/../services/plan910.html','utf8').split('<script>')[1].split('</script>')[0]);
async function mock(){
 const routes={},app={get:(p,f)=>routes[p]=f,post:(p,f)=>routes[p]=f};
 const latest={MaKQKT:'K1',MaLoTrinh:'LT1',Ngay:'2027-01-01',HomNay:'2027-01-02',PhutMoiNgay:45,DiemNghe:7,DiemNoi:9,DiemViet:7,DiemDoc:10,TenDe:'Test <ANI>'};
 const tasks=['Nghe','Nói','Viết','Đọc'].map((KyNang,i)=>({Ngay:latest.HomNay,KyNang,Id:String(i+1),ThoiLuong:[20,5,10,10][i],ThoiGianDaHoc:0,Xong:0,DiemThuong:10}));
 tasks[1].ThoiGianDaHoc=4;tasks.push({...tasks[0],Id:'5',Ngay:'2027-01-03'});
 let time=0,writes=0;
 const sql={VarChar:Number,Request:class{p={};input(k,t,v){this.p[k]=v;return this}
 async query(q){
 if(q===m.scores)return {recordset:this.p.hv==='HV1'?[latest]:[]};
 if(q===m.tasks)return {recordset:tasks};
 assert(q.includes('INSERT dbo.LICHSUDIEM'));assert.equal(this.p.old,4);assert.equal(this.p.hv,'HV1');writes++;return {recordset:[{Phut:5,Xong:1,Thuong:10}]}
 }}};
 m(app,sql,()=>time);
 const u={VaiTro:'HocVien',MaNguoiDung:'HV1'};
 async function hit(a,body={},user=u,status=200){
 let result,n=200;
 await routes['/api/ani910/'+a]({body,session:{user},is:()=>true,get:()=>null},{set(){},status(x){n=x;return this},json(x){result=x}});
 assert.equal(n,status,a);return result
 }
 await hit('home',{},null,401);await hit('home',{},{...u,VaiTro:'GiangVien'},403);
 await hit('start',{task:'5'},u,409);await hit('start',{task:'2'},{...u,MaNguoiDung:'HV2'},409);
 const {token}=await hit('start',{task:'2',hv:'HV2'});
 time=30000;await hit('tick',{token,minutes:1000});assert.equal(writes,0);
 time+=30000;assert.equal((await hit('tick',{token})).Thuong,10);await hit('tick',{token},u,409);assert.equal(writes,1);
 const next=await hit('start',{task:'1'});time+=50000;await hit('tick',next,u,409);
 const dom={},document={querySelector:q=>dom[q]??={},addEventListener(){}};
 const d=await hit('home');
 const ctx=vm.createContext({document,window:{addEventListener(){}},fetch:async()=>({ok:true,json:async()=>d})});
 await ui.runInContext(ctx);assert(dom.main.innerHTML.includes('20 phút'));assert(dom.main.innerHTML.includes('&lt;ANI&gt;'));
 for(let i=0;i<4;i++)vm.runInContext('lesson(D.tasks['+i+'])',ctx);
 vm.runInContext('init({tasks:[]})',ctx);assert(dom.main.innerHTML.includes('Chờ điểm'));
 console.log('OK 9.10 • Mô phỏng giao diện, quyền, thời gian, nhiệm vụ tương lai, phiên hết hạn và nộp trùng.')
}
async function db(){
 const {sql,connectDB}=require('../config/db');
 try{
 await connectDB();
 const [d]=await m.run(sql,'',`SELECT DB_NAME() CSDL,
 (SELECT COUNT(*) FROM dbo.vw_DiemBonKyNang WHERE ThuTuGanNhat=1) SoHV,
 (SELECT COUNT(*) FROM dbo.LOTRINHHOCTAP WHERE DangApDung=1) DangApDung,
 (SELECT TOP(1) k.MaHV FROM dbo.vw_DiemBonKyNang k LEFT JOIN dbo.LOTRINHHOCTAP l ON l.MaKQKT=k.MaKQKT WHERE k.ThuTuGanNhat=1 ORDER BY l.DangApDung DESC,k.MaHV) MaHV`);
 console.table([d]);assert.equal(d.CSDL,'QL_TRUNG_TAM_ANH_NGU_ANI_V2');
 const example=await m.run(sql,'','SELECT KyNang,PhutHoc FROM dbo.fn_ANI_PhanBoPhutHoc(7,9,7,10,45) ORDER BY STT');
 console.table(example);assert.deepEqual(example.map(x=>+x.PhutHoc),[20,5,10,10]);
 const bad=await m.run(sql,'',`SELECT l.MaLoTrinh FROM dbo.LOTRINHHOCTAP l LEFT JOIN dbo.NHIEMVUHOCTAP n ON l.MaLoTrinh=n.MaLoTrinh
 WHERE l.DangApDung=1 GROUP BY l.MaLoTrinh,l.NgayBatDau,l.NgayKetThuc,l.PhutMoiNgay
 HAVING COUNT(DISTINCT n.NgayThucHien)<>DATEDIFF(day,l.NgayBatDau,l.NgayKetThuc)+1
 UNION ALL SELECT l.MaLoTrinh FROM dbo.LOTRINHHOCTAP l JOIN dbo.NHIEMVUHOCTAP n ON l.MaLoTrinh=n.MaLoTrinh
 WHERE l.DangApDung=1 GROUP BY l.MaLoTrinh,n.NgayThucHien,l.PhutMoiNgay
 HAVING COUNT(*)<>4 OR COUNT(DISTINCT n.KyNang)<>4 OR SUM(n.ThoiLuong)<>l.PhutMoiNgay`);
 assert.equal(bad.length,0,'Lịch đang áp dụng thiếu ngày, kỹ năng hoặc sai tổng phút.');
 if(d.MaHV){const plan=await m.home(sql,d.MaHV);console.table(plan.tasks.slice(0,4));if(!plan.tasks.length)console.warn('Chưa có lịch đang áp dụng cho kết quả này.')}
 else console.warn('Chưa có bài công bố đủ 4 kỹ năng.');
 console.log('OK 9.10 • Đối chiếu công thức và lịch. Không ghi SQL.')
 }finally{await sql.close()}
}
mock().then(()=>process.argv.includes('--db')&&db()).catch(e=>{console.error(e);process.exitCode=1});
