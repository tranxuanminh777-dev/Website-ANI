(()=>{
 const b=document.getElementById('ani912badge');
 if(!b)return;
 let busy=false;
 async function refresh(){
 if(document.hidden||busy)return;
 busy=true;
 try{
 const r=await fetch('/api/ani912/count',{cache:'no-store'});
 if(!r.ok)throw Error();
 const {n}=await r.json();b.textContent=n?' · '+n+' chưa đọc':'';b.style.color='#b83225'
 }catch{b.textContent=''}finally{busy=false}
 }
 refresh();setInterval(refresh,45000);window.addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',refresh)
})();
