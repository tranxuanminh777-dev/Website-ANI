'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),m=require('../services/game99');
const pets=new vm.Script(fs.readFileSync(__dirname+'/../public/js/pets99.js','utf8'));
const page=new vm.Script(fs.readFileSync(__dirname+'/../services/game99.html','utf8').split('<script>')[1].split('</script>')[0]);
const rows=Array.from({length:20},(_,i)=>({ChuDe:i<9?'Grammar':'School',NoiDung:'Test '+i,LuaChonA:'ok',LuaChonB:'no',LuaChonC:'no2',LuaChonD:'no3',DapAnDung:'A'}));
async function mock(){
 const routes={},app={get:(p,f)=>routes[p]=f,post:(p,f)=>routes[p]=f},writes=[];
 const sql={VarChar:Number,NVarChar:Number,Request:class{p={};input(k,type,v){this.p[k]=v;return this}
 async query(q){if(q===m.bank)return {recordset:rows};writes.push([this.p,q]);return {recordset:[]}}}};
 m(app,sql);
 const hv={VaiTro:'HocVien',MaNguoiDung:'HV1',MaTK:'TK1'},tn={VaiTro:'NhanVien',ChucVu:'Thu ngân',MaNguoiDung:'NV1',MaTK:'TK2'};
 async function hit(a,body,user=hv,want=200){
 let code=200,out;
 await routes['/api/ani99/'+a]({body,session:{user},is:()=>true,get:()=>null},{set(){},status(n){code=n;return this},json(x){out=x}});
 assert.equal(code,want,a+' '+out?.message);return out
 }
 await hit('all',{},null,401);await hit('all',{},{...hv,VaiTro:'GiangVien'},403);
 await hit('receive',{},hv,403);await hit('gift',{},tn,403);await hit('start',{mode:'INVALID'},hv,400);
 for(const mode of m.modes){
 const g=await hit('start',{mode});assert.equal(g.questions.length,10);
 assert(g.questions.every(x=>!('answer'in x)&&!('DapAnDung'in x)));
 const b={id:g.id,answers:Array(10).fill('ok'),correct:1000,hv:'HV2'};
 await hit('finish',{...b,answers:[]},hv,400);
 await hit('finish',b,{...hv,MaNguoiDung:'HV2'},409);
 const got=await hit('finish',b);
 assert.equal(got.correct,g.questions.filter(x=>x.prompt.startsWith('Test ')).length);
 assert.equal(writes.at(-1)[0].hv,'HV1');assert.equal(writes.at(-1)[0].correct,got.correct);
 await hit('finish',b,hv,409)
 }
 assert.equal(writes.length,6);
 await hit('gift',{item:'GMQ001',expected:500,cost:-1},hv,400);
 await hit('unlock',{item:'GMV011',expected:750,cost:700});
 assert(writes.at(-1)[1].includes('@cost<>@price'));
 await hit('gift',{item:'GMQ001',expected:500,cost:100});assert(writes.at(-1)[1].includes('sp_DoiQua'));
 await hit('receive',{id:'7',tk:'TK1'},tn);assert.equal(writes.at(-1)[0].tk,'TK2');
 await hit('cancel',{id:'8',why:' '},tn,400);await hit('cancel',{id:'8',why:'Kiểm tra'},tn);
 const dom={},document={getElementById:()=>null,querySelector:k=>dom[k]??={style:{}},documentElement:{style:{setProperty(){}}}};
 const d={items:['Annie','Lena','Miu'].map(TenVP=>({TenVP,LoaiVP:'Linh vật',ViTri:'Linh vật'})),score:{DiemKhaDung:100,TongXP:50,XepHang:1},slips:[],top:[],history:[],gifts:[]};
 const ctx=vm.createContext({document,location:{hash:''},fetch:async()=>({ok:true,json:async()=>d})});
 ctx.window=ctx;pets.runInContext(ctx);await page.runInContext(ctx);
 assert(dom.main.innerHTML.includes('Luyện nghe'));
 vm.runInContext("tab='pets';render()",ctx);for(const x of d.items)assert(dom.main.innerHTML.includes(x.TenVP));
 for(const t of ['rank','history','gifts'])vm.runInContext("tab='"+t+"';render()",ctx);
 console.log('OK 9.9 • Mô phỏng 6 trò chơi, chấm điểm, chặn nộp lặp, phân quyền, giao diện và yêu cầu đổi quà.')
}
async function db(){
 const {sql,connectDB}=require('../config/db');
 try{
 await connectDB();
 const [info]=await m.query(sql,{},`SELECT DB_NAME() CSDL,(SELECT TOP(1) MaHV FROM dbo.HOCVIEN ORDER BY MaHV) HV,
 (SELECT COUNT(*) FROM dbo.LUOTCHOI) LuotChoi,(SELECT COUNT(*) FROM dbo.QUATANG) Qua,
 (SELECT COUNT(*) FROM dbo.VATPHAM WHERE LoaiVP=N'Linh vật') LinhVat,
 (SELECT COUNT(*) FROM dbo.VATPHAM WHERE LoaiVP=N'Phụ kiện') PhuKien,
 (SELECT COUNT(*) FROM dbo.VATPHAM WHERE LoaiVP=N'Giao diện') GiaoDien,
 (SELECT COUNT(*) FROM sys.procedures WHERE schema_id=SCHEMA_ID('dbo') AND name IN ('sp_DoiQua','sp_XacNhanNhanQua','sp_HuyDoiQua')) ThuTuc`);
 console.table([info]);assert.equal(info.CSDL,'QL_TRUNG_TAM_ANH_NGU_ANI_V2');assert.equal(info.ThuTuc,3);
 const qs=await m.query(sql,{},m.bank);for(const mode of m.modes)assert.equal(m.make(mode,qs).length,10);
 const d=await m.data(sql,info.HV),cash=await m.data(sql,null);
 console.table(d.items.filter(x=>['Annie','Lena','Miu'].includes(x.TenVP)).map(({TenVP,DiemMoKhoa})=>({TenVP,DiemMoKhoa})));
 for(const n of ['Annie','Lena','Miu'])assert(d.items.some(x=>x.TenVP===n),n);
 const issues=await m.query(sql,{},`SELECT v.MaHV FROM dbo.vw_DiemVaXepHang v OUTER APPLY (SELECT SUM(CONVERT(bigint,BienDongDiem)) du,SUM(CONVERT(bigint,XPCong)) xp FROM dbo.LICHSUDIEM l WHERE l.MaHV=v.MaHV) x WHERE v.DiemKhaDung<0 OR v.DiemKhaDung<>ISNULL(x.du,0) OR v.TongXP<>ISNULL(x.xp,0)`);
 assert.equal(issues.length,0,'Cần kiểm tra sổ điểm');
 console.table([{CauHoi:qs.length,QuaDangMo:d.gifts.length,PhieuChoHienThi:cash.slips.length}]);
 console.log('OK 9.9 • Đọc SQL V2, câu hỏi, vật phẩm, phiếu quà và đối chiếu điểm. Không ghi SQL.')
 }finally{await sql.close()}
}
mock().then(()=>process.argv.includes('--db')&&db()).catch(e=>{console.error(e);process.exitCode=1});
