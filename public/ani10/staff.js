/* ANI V2 — Trang nhân viên tư vấn và thu ngân */
window.ANIStaff = (() => {
  'use strict'
  const $ = (q, root=document) => root.querySelector(q)
  const tv = location.pathname.includes('/tuvan')
  const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date())
  const year = Number(today.slice(0,4))
  const fmt = n => n.toLocaleString('vi-VN',{maximumFractionDigits:2})
  const cash = n => fmt(n)+' ₫'
  function el(tag,cls='',txt=''){
    const node=document.createElement(tag)
    node.className=cls
    node.textContent=txt
    return node
  }
  const symbols={
    grid:'M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z',
    person:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2q0-4 8-4t8 4v2',
    people:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2q0-4 7-4t7 4v2M17 5q5 3 0 6m2 4q3 1 3 5',
    'person-plus':'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2q0-4 7-4t7 4v2M19 7v6m-3-3h6',
    book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    building:'M4 21V3h16v18H4M8 7h1m6 0h1M8 11h1m6 0h1M10 21v-6h4v6',
    'arrow-left-right':'M3 7h18l-4-4M21 17H3l4 4',
    'clipboard-check':'M8 5H4v16h16V5h-4M8 3h8v4H8zM8 14l3 3 5-6',
    'graph-up':'M3 3v18h18M6 15l5-5 3 3 7-8',
    wallet2:'M20 8V4L4 7v14h17V8H4m17 5h-6v4h6',
    receipt:'M4 21V3h16v18l-4-2-4 2-4-2zM8 8h8m-8 5h6',
    bookshelf:'M4 4v16m5-16v16m5-15 6 15',bag:'M4 8h16l1 13H3zM8 10V6a4 4 0 0 1 8 0v4',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',
    'bar-chart':'M4 20v-8m7 8V4m7 16V9',
    printer:'M6 9V3h12v6M6 17H2V9h20v8h-4M6 14h12v7H6z',
    gift:'M3 8h18v4H3zM5 12v9h14v-9M12 21V8Q1 8 6 3q3-2 6 5 3-7 6-5 5 5-6 5',
    'house-door':'M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9',
    'check-circle':'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6',
    'hourglass-split':'M5 3h14M5 21h14M7 3v5l10 8v5M17 3v5L7 16v5'
  }
  function icon(name){
    const node=el('i','staff-symbol')
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox','0 0 24 24')
    const path=document.createElementNS(svg.namespaceURI,'path')
    path.setAttribute('d',symbols[name]||symbols[name==='clipboard'?'clipboard-check':'clock'])
    svg.append(path);node.append(svg)
    node.setAttribute('aria-hidden','true')
    return node
  }
  function link([path,label,symbol],cls=''){
    const a=el('a',cls)
    a.href='/'+path
    if(symbol)a.append(icon(symbol))
    a.append(el('span','menu-text',label))
    return a
  }
  const students=['tuvan-hocvien.html','Học viên','people']
  const registration=['tuvan-dangky.html?them=1','Đăng ký học','person-plus']
  const transfer=['tuvan-dangky.html?chuyen=1','Chuyển lớp','arrow-left-right']
  const list=['tuvan-dangky.html','Danh sách đăng ký','clipboard-check']
  const courses=['tuvan-khoahoc.html','Khóa học','book']
  const classes=['tuvan-lophoc.html','Lớp học','building']
  const pay=['thungan-hocphi.html?thu=1','Thu học phí','wallet2']
  const fees=['thungan-hocphi.html','Học phí & công nợ','receipt']
  const store=['ani-bookstore.html','Sách & nhập kho','bookshelf']
  const orders=['thungan-taichinh.html#orders','Đơn sách','bag']
  const historyLink=['thungan-phieuthu.html?lichsu=1','Lịch sử thu','clock-history']
  const report=['thungan-taichinh.html','Báo cáo tài chính','bar-chart']
  const expense=['thungan-taichinh.html?lapPhieuChi=1','Lập phiếu chi','receipt-cutoff']
  const receipts=['thungan-phieuthu.html','Phiếu thu','printer']
  const gifts=['ani-play.html','Giao quà','gift']
  const groups=tv?[
    [['tuvan.html','Tổng quan','grid'],students,registration,courses,classes],
    [transfer,list,['tuvan.html#enrolment','Thống kê','graph-up']]
  ]:[
    [['thungan.html','Tổng quan','grid'],pay,fees,store],
    [orders,receipts,historyLink,report,gifts],
    [['thungan-hocvien.html','Học viên','people'],['thungan-dangky.html','Đăng ký','clipboard']]
  ]
  function sidebar(side){
    const logout=$('#btnLogout',side)
    const nav=el('nav','staff-nav teacher-nav10')
    nav.setAttribute('aria-label',tv?'Tư vấn':'Thu ngân')
    const old=[...side.querySelectorAll('a.menu-item:not(#btnLogout)')]
    for(const [i,items] of groups.entries()){
      nav.append(el('div','menu-group-title',['KHÔNG GIAN LÀM VIỆC',tv?'TƯ VẤN':'GIAO DỊCH','TRA CỨU'][i]))
      for(const item of items){
        const styled=link(item,'menu-item')
        // Giữ phần tử gốc để các ID và sự kiện của nghiệp vụ vẫn hoạt động.
        const index=old.findIndex(a=>a.href===styled.href)
        const a=index===-1?styled:old.splice(index,1)[0]
        if(a!==styled)a.replaceChildren(...styled.childNodes)
        a.title=item[1]
        nav.append(a)
      }
    }
    nav.append(link(['index.html','Trang chủ ANI','house-door'],'menu-item staff-home'))
    for(const a of old){
      if([...nav.querySelectorAll('a')].some(b=>a.href===b.href))a.remove()
      else nav.append(a)
    }
    side.querySelectorAll('.menu-group-title,.sidebar-heading').forEach(n=>n.remove())
    if(logout)logout.before(nav)
    else side.append(nav)
    function active(){
      for(const a of nav.querySelectorAll('a')){
        const selected=a.pathname===location.pathname && a.search===location.search && a.hash===(location.hash==='#enrolment'?location.hash:'')
        a.classList.toggle('active',selected)
        if(selected)a.setAttribute('aria-current','page')
        else a.removeAttribute('aria-current')
      }
    }
    active();addEventListener('hashchange',active)
    if(location.pathname.endsWith('/tuvan-dangky.html') && new URLSearchParams(location.search).get('chuyen')==='1'){
      document.title='Chuyển lớp - ANI English Center'
      const top=$('.topbar h4'),heading=$('.content-area > h3')
      if(top)top.textContent='Chuyển lớp'
      if(heading)heading.textContent='Chuyển lớp'
      const stats=$('#tongDangKy')?.closest('.row')
      if(stats)stats.hidden=true
      const description=$('.content-area > h3 + p')
      if(description)description.textContent='Tìm đăng ký của học viên, chọn “Chuyển lớp” ở cột Thao tác rồi chọn lớp mới cùng khóa học.'
    }
  }

  function panel(title,destination){
    const box=el('section','staff-box'),head=el('div','staff-head')
    head.append(el('h4','',title))
    if(destination)head.append(link([destination[0],'Xem tất cả →']))
    box.append(head)
    return box
  }
  function ring(box,items,unit){
    const total=items.reduce((s,[,n])=>s+n,0)
    if(!total){box.append(el('p','','Chưa có dữ liệu trong kỳ này.'));return}
    const palette=['#2576c7','#9982ef','#f2aa44','#2eac9c','#d46686']
    const disk=el('div','staff-donut'),stops=[]
    let angle=0
    items.forEach(([label,value],i)=>{
      const color=palette[i%palette.length],pct=value/total*100
      stops.push(color+' '+angle+'% '+(angle+pct)+'%')
      angle+=pct
      const row=el('div','staff-legend'),dot=el('i')
      dot.style.background=color
      row.append(dot,el('span','',label),el('strong','',fmt(pct)+'%'))
      row.title=unit?cash(value):fmt(value)+' phiếu'
      box.append(row)
    })
    disk.style.background='conic-gradient('+stops.join(',')+')'
    const center=el('div')
    center.append(el('strong','',fmt(unit?total/1e6:total)),el('small','',unit||'phiếu'))
    disk.append(center);box.children[0].after(disk)
  }
  function graph(box,values,unit){
    const ceiling=Math.max(1,...values)
    const points=values.map((n,i)=>[44+i*500/11,189-158*n/ceiling])
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox','0 0 575 225')
    svg.setAttribute('role','img')
    svg.setAttribute('aria-label',unit+' · '+values.map((n,i)=>'Tháng '+(i+1)+': '+fmt(n)).join(', '))
    function add(tag,attrs,txt='',parent=svg){
      const node=document.createElementNS(svg.namespaceURI,tag)
      for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v)
      node.textContent=txt;parent.append(node);return node
    }
    for(let i=0;i<=4;i++){
      const y=189-i*39.5
      add('path',{d:'M44 '+y+'H544',stroke:'#dae6f3','stroke-dasharray':'4 4'})
      add('text',{x:37,y:y+4,'text-anchor':'end'},fmt(i*ceiling/4))
    }
    const d='M'+points.join(' L')
    add('path',{d:d+' V189 H44Z',fill:'#e2efff','fill-opacity':.75})
    add('path',{d,fill:'none',stroke:'#2576c7','stroke-width':3,'stroke-linejoin':'round'})
    points.forEach(([x,y],i)=>{
      const dot=add('circle',{cx:x,cy:y,r:4,fill:'white',stroke:'#2576c7','stroke-width':2})
      add('title',{},'Tháng '+(i+1)+' · '+fmt(values[i])+' '+unit,dot)
      add('text',{x,y:212,'text-anchor':'middle'},'T'+(i+1))
      if(values[i]>0)add('text',{x,y:y-10,'text-anchor':'middle'},fmt(values[i]))
    })
    box.append(svg)
  }
  function admissions(panel,rows){
    panel.id='enrolment'
    panel.classList.add('staff-box')
    const original=panel.querySelector('[data-bars]').parentElement
    let details=panel.querySelector('details')
    if(!details){
      details=el('details')
      details.append(el('summary','','Xem biểu đồ cột và học phí từng tháng'))
      original.before(details);details.append(original)
    }
    panel.querySelector('.staff-line')?.remove()
    const chart=el('div','staff-line')
    chart.append(el('h5','','Lượt đăng ký theo tháng'))
    graph(chart,rows.map(r=>Number(r.SoDangKy)),'lượt')
    details.before(chart)
    if(location.hash==='#enrolment')panel.scrollIntoView({block:'start'})
  }
  // Chỉ vẽ xu hướng khi có ngày giao dịch thật. So sánh hai tháng đã kết thúc.
  function trend(id,events,label){
    const card=document.getElementById(id)?.closest('.stat-card')
    if(!card)return
    card.querySelector('.staff-trend')?.remove()
    const monthKey=date=>Number(date.slice(0,4))*12+Number(date.slice(5,7))-1
    const current=monthKey(today)
    const series=Array(6).fill(0)
    for(const [date,value] of events){
      if(!date)continue
      const index=monthKey(String(date))-current+6
      if(index>=0&&index<6&&Number.isFinite(value))series[index]+=value
    }
    const max=Math.max(...series)
    if(!max)return
    const strip=el('div','staff-trend')
    const delta=series[4]?(series[5]/series[4]-1)*100:null
    const summary=delta===null?'6 tháng qua':(delta>0?'+':'')+fmt(delta)+'% · T'+((current-1)%12+1)+'/T'+((current-2)%12+1)
    strip.append(el('small',delta<0?'fall':'',summary))
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
    svg.setAttribute('viewBox','0 0 84 28')
    const line=document.createElementNS(svg.namespaceURI,'polyline')
    line.setAttribute('points',series.map((n,i)=>(2+16*i)+','+(25-22*n/max)).join(' '))
    svg.append(line);strip.append(svg)
    strip.title=label+' · 6 tháng trọn vẹn gần nhất: '+series.map(fmt).join(' / ')+(delta===null?'':' · So sánh hai tháng cuối')
    strip.setAttribute('aria-label',strip.title)
    card.append(strip)
  }
  function registrations(rows){
    trend('tongDangKy',rows.map(x=>[x.NgayDangKy,1]),'Lượt đăng ký')
    const box=panel('Tình trạng đăng ký',list)
    const counts=new Map()
    rows.forEach(r=>{const state=r.TrangThai||'Khác';counts.set(state,(counts.get(state)||0)+1)})
    ring(box,[...counts],null)
    $('#staffRing').replaceChildren(box)
    const recent=panel('Hồ sơ gần đây',students)
    const seen=new Set()
    for(const r of [...rows].sort((a,b)=>String(b.NgayDangKy).localeCompare(String(a.NgayDangKy)))){
      if(seen.has(r.MaHV))continue
      seen.add(r.MaHV)
      const a=link(['tuvan-hocvien.html',r.TenHocVien||r.MaHV,'person'],'staff-entry')
      a.append(el('small','',r.MaHV));recent.append(a)
      if(seen.size===5)break
    }
    if(!seen.size)recent.append(el('p','','Chưa có hồ sơ đăng ký.'))
    $('#staffSide').replaceChildren(recent)
  }

  function finance(data,legacy){
    if(!data){
      $('#staffGraph').textContent='Chưa tải được dòng tiền thực thu.'
      $('#staffRing').textContent='Chưa tải được phương thức thu.'
      return
    }
    const details=el('details','staff-extra')
    details.append(el('summary','','Cơ cấu thu và chi · Xem tổng hợp tài chính'),legacy)
    $('.content-area').append(details)
    trend('tongDaThu',data.hp.map(x=>[x.Ngay,Number(x.SoTien)]),'Thu học phí (đồng)')
    trend('tongPhieuThu',data.hp.map(x=>[x.Ngay,1]),'Số phiếu thu')
    const payments=[...data.hp.map(x=>[x.Ngay,x.PhuongThuc,Number(x.SoTien)]),
                    ...data.sach.map(x=>[x.Ngay,x.PhuongThuc,Number(x.ThanhTien)])]
    const years=[...new Set([year,...payments.map(([date])=>Number(date.slice(0,4)))])].sort((a,b)=>b-a)
    const select=el('select','form-select form-select-sm')
    select.setAttribute('aria-label','Năm thu tiền')
    years.forEach(y=>select.add(new Option('Năm '+y,y)))
    const flow=panel('Dòng tiền thực thu')
    flow.firstChild.append(select)
    const body=el('div')
    flow.append(body,link([report[0],'Xem báo cáo thu chi →']))
    $('#staffGraph').replaceChildren(flow)
    function draw(){
      const months=Array(12).fill(0),methods=new Map()
      for(const [date,type,value] of payments){
        if(date.slice(0,4)!==select.value)continue
        months[Number(date.slice(5,7))-1]+=value
        methods.set(type||'Khác',(methods.get(type||'Khác')||0)+value)
      }
      body.replaceChildren(el('p','','Học phí và bán sách · Đơn vị triệu đồng'))
      graph(body,months.map(n=>n/1e6),'triệu đồng')
      const method=panel('Phương thức thu',historyLink)
      method.append(el('small','','Theo số tiền · Năm '+select.value))
      ring(method,[...methods],'triệu đồng')
      $('#staffRing').replaceChildren(method)
    }
    select.onchange=draw;draw()
  }
  async function pending(){
    const host=$('#staffSide')
    const box=panel('Đơn sách chờ xác nhận',orders)
    try{
      const res=await fetch('/api/thungan/don-hang',{cache:'no-store'})
      if(!res.ok)throw Error()
      const rows=(await res.json()).filter(x=>x.TrangThai==='Chờ xác nhận')
      for(const item of rows.slice(0,5)){
        const a=link([orders[0],item.Sach,'bag'],'staff-entry')
        a.append(el('small','',item.MaDH));box.append(a)
      }
      if(!rows.length)box.append(el('p','','Không có đơn chờ xác nhận.'))
      $('.hero10 p').textContent='Có '+rows.length+' đơn sách đang chờ xác nhận.'
    }catch{box.append(el('p','','Chưa tải được đơn sách. Mở danh sách để kiểm tra.'))}
    host.replaceChildren(box)
  }
  function prepare(){
    const recent=$('.recent-activity'),stats=$('.stat-card')?.closest('.row')
    if(!recent||!stats)return
    stats.classList.add('staff-stats')
    const charts=el('div','staff-pair'),activity=el('div','staff-pair')
    for(const id of ['staffGraph','staffRing','staffSide']){
      const slot=el('div','staff-slot','Đang tải…')
      slot.id=id
      ;(id==='staffSide'?activity:charts).append(slot)
    }
    recent.before(charts,activity)
    activity.prepend(recent)
    $('h4',recent).textContent=tv?'Đăng ký mới nhất':'Giao dịch gần đây'
    const metricIcons=tv?['people','building','clipboard-check','hourglass-split']:['wallet2','check-circle','clock','receipt']
    stats.querySelectorAll('.stat-icon').forEach((node,i)=>node.replaceChildren(icon(metricIcons[i])))
    if(tv){
      const notice=$('#thongBaoThongKe')
      if(notice)new MutationObserver(()=>{
        if(!notice.classList.contains('d-none')){
          $('#staffRing').textContent='Chưa tải được tình trạng đăng ký.'
          $('#staffSide').textContent='Chưa tải được hồ sơ.'
        }
      }).observe(notice,{attributes:true,attributeFilter:['class']})
    }
  }
  function dashboard(hero,row){
    const actions=$('.actions10',hero)
    actions.replaceChildren(...(tv?[registration,transfer]:[pay,orders,expense]).map(item=>link(item,'quick10')))
    const excel=$('[data-bs-target="#modalBaoCaoTaiChinh"]')
    row.replaceChildren(...(tv?[students,courses,classes,list]:[fees,historyLink,receipts,store,gifts]).map(item=>link(item,'quick10')),...(excel?[excel]:[]))
    if(excel)document.querySelector('.ani-report-header')?.setAttribute('hidden','')
    if(tv){
      $('p',hero).textContent='Chọn lớp phù hợp và đăng ký học tại trung tâm.'
      if(location.hash==='#enrolment')$('#enrolment')?.scrollIntoView({block:'start'})
    }
    else pending()
  }
  if(['/tuvan.html','/thungan.html'].includes(location.pathname))prepare()
  return {sidebar,dashboard,finance,registrations,admissions}
})()
