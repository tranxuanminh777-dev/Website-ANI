const assert=require('node:assert/strict'),bcrypt=require('bcryptjs');
const app=require('express')();
app.use(require('express').json());
let time=Date.now(),otp,stored;
const user={MaTK:'test',Email:'demo@example.org'};
require('../services/reset')(app,null,{now:()=>time,db:{
 async lookup(e){return e===user.Email?user:null},
 async update(e,u,h){stored=h;return u===user}
},mail:{async sendMail(m){otp=m.text.match(/\d{6}/)[0]}}});
const server=app.listen(0,'127.0.0.1',async()=>{
 try{
 const call=async (path,body,status)=>{
 const r=await fetch('http://127.0.0.1:'+server.address().port+'/api/reset/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 assert.equal(r.status,status);return r.json()};
 const email=user.Email;
 await call('request',{email:'unknown@example.org'},202);
 await new Promise(setImmediate);assert(!otp);
 await call('request',{email},202);await new Promise(setImmediate);assert(otp);
 await call('request',{email},429);
 time+=301000;
 await call('verify',{email,otp},400);
 await call('request',{email},202);await new Promise(setImmediate);
 for(let i=0;i<5;i++)await call('verify',{email,otp:'bad'},400);
 await call('verify',{email,otp},400);
 time+=61000;
 await call('request',{email},202);await new Promise(setImmediate);
 const {token}=await call('verify',{email,otp},200);
 await call('verify',{email,otp},400);
 await call('finish',{token,password:'short'},400);
 const password='example-Testing-123';
 await call('finish',{token,password},200);
 assert(await bcrypt.compare(password,stored));
 await call('finish',{token,password},410);
 assert.equal(app.locals.aniVersion('test'),1);
 console.log('OK');
 }finally{server.close()}
});
