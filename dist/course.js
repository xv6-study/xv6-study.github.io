import {enter,resizePanel} from './ui-motion.js'
import {lessons,stages,route,total,resolveLesson,sampleLink,markdown,roadmapSource,questions} from './roadmap.js'
import {reading,reportFile,reportSource,versions} from './report.js'
import {guides} from './course-data.js'
import {courseProgress} from './course-progress.js'
import {blocks} from './blocks-data.js'
import {terms,base} from './learn.js'
import {icon} from './icons.js'
import {esc} from './steps.js'
import {courseDiagrams,diagramFigure,bindDiagrams} from './term-diagrams.js'

const inline=s=>esc(s).replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>')
const outside=(url,label)=>`<a href="${url}" target="_blank" rel="noreferrer">${icon('github',16)}${label}</a>`
const meanings={
 UART:'fifo',PLIC:'plic','read()':'read'
}
function termEntry(name){
 const targeted={
  'Output Buffer':['Output Buffer','Mỗi terminal dùng obuf để giữ tối đa 2.048 byte khi bị ẩn. ow trỏ đến chỗ ghi tiếp, or trỏ đến byte cũ nhất còn giữ. Khi chuyển sang terminal này, switchtty() phát các byte đang chờ.',blocks.out.refs[0]],
  'ISIG':['ISIG','Khi bật cờ ISIG, consoleintr() xử lý Ctrl+C và Ctrl+Z trước nhánh ICANON. Nó bỏ phần dòng đang soạn và gửi SIGINT hoặc SIGTSTP cho Foreground Process Group nếu có.',blocks.signals.refs[0]],
  'ECHO':['ECHO','Cờ điều khiển phản hồi phím trong nhánh Cooked. Khi tắt ECHO, read() vẫn có thể nhận dữ liệu và ứng dụng vẫn có thể tự in ra Terminal.',blocks.echo.refs[2]],
  'ICANON':['ICANON','Khi cờ này bật, TTY hỗ trợ sửa dòng và chốt dữ liệu theo dòng. Khi cờ tắt, mỗi byte thông thường được chốt ngay.',blocks.discipline.refs[1]],
  'SIGTTIN':['SIGTTIN','Tín hiệu gửi cho nhóm tiến trình chạy nền khi nhóm đó cố đọc terminal. Nếu chưa đọc được byte nào và không bỏ qua tín hiệu, tiến trình có thể dừng tại stopcheck().',blocks.reader.refs[2]]
 }
 if(targeted[name]){
  const [title,body,[p,a,b]]=targeted[name]
  return [title,body,p+'#L'+a+'-L'+b]
 }
 return terms.find(([title,,,id])=>meanings[name]?id===meanings[name]:title.includes(name))
}
const diagramSet=courseDiagrams()
function diagram(id){
 return diagramFigure('course-'+id,diagramSet[id])
}
function reveal(question,answer){
 return `<details class="solution"><summary><span>${inline(question)}</span>${icon('down',16)}</summary><p>${inline(answer)}</p></details>`
}
function foundation(item,i){
 const terminal=`<figure class="miniConsole">
  <figcaption>${icon('terminal')}xv6 · tty0</figcaption>
  <samp><b>$</b> echo a<br><span>a</span><br><b>$</b> <i></i></samp>
 </figure>`
 return `<p>${inline(item.intro)}</p>${i===0?terminal:''}
  <dl class="wordList">${item.terms.map(([word,body,glyph])=>
   `<div><dt>${icon(glyph,19)}${word}</dt><dd>${inline(body)}</dd></div>`).join('')}</dl>
  <div class="quick"><a href="#thuat-ngu">${icon('book',16)}Tra thuật ngữ</a>
  ${i===2?'<a href="#thanh-ghi/uart">'+icon('chip',16)+'Registers</a>':''}</div>
  <div class="recall"><h3>Thử giải thích</h3>${reveal(item.question,item.answer)}</div>`
}
function mechanism(item){
 const g=guides[item.topic],t=lessons[item.topic]
 return `<p>${inline(item.intro)}</p>${diagram(item.diagram)}
  <p>${inline(item.observe)}</p>
  <div class="concepts">${icon('book',16)}${g.terms.map(word=>`<button data-word="${word}">${word}</button>`).join('')}</div>
  <div class="quick">${[t.loc,t.more].map(loc=>`<a href="#so-do/${loc}">${icon('tree',16)}${blocks[loc.split('/')[1]].title}</a>`).join('')}</div>`
}
function samples(s,i,item){
 return `<div class="quick samples">${item.samples.map(pair=>
   `<a class="sample" href="${sampleLink(s,i,pair)}">${icon('play',15)}${guides[pair[0]].samples[pair[1]][0]}</a>`).join('')}</div>`
}
function architecture(item,i){
 return `<p>${inline(item.intro)}</p>${diagram(item.diagram)}
  <h3>Quan sát trong mô phỏng</h3><p>${inline(item.observe)}</p>
  ${samples(2,i,item)}
  <div class="quick"><a href="#so-do/${item.map}">${icon('tree',16)}Sơ đồ khối</a>
  ${i===0?'<a href="#mo-phong/1">'+icon('keyboard',16)+'Tự chọn phím</a>':''}</div>`
}
function sourceView(item){
 return `<p>${inline(item.intro)}</p>
 <label class="select courseSelect"><select aria-label="Đoạn mã cần đọc">${guides[item.topic].code.map(([,,name],k)=>{
  return `<option value="${k}">${k+1}. ${name}</option>`
 }).join('')}</select>${icon('down')}</label>
 <p class="codePurpose"></p><div class="fileRef"><a class="githubline" target="_blank" rel="noreferrer"></a></div>
 <pre tabindex="0" aria-label="Mã nguồn của bài"></pre>`
}
function practice(item,i){
 const g=guides[i],t=lessons[i]
 return `<div class="challenge"><h3>Dự đoán trước khi thử</h3><p>${inline(t.q)}</p></div>
  ${item.samples.length?`<h3>Thử trong mô phỏng</h3><p>${inline(g.observe)}</p>${samples(4,i,item)}`:
   `<p>${inline(g.observe)}</p>${diagram(g.diagram)}`}
  <div class="exercise"><h3>${icon('terminal')}Kiểm chứng trong QEMU</h3>
   <p>Khởi động xv6 bằng <code>make qemu</code>, rồi thử tại dấu nhắc <code>$</code> của Shell.</p>
   <p>${inline(item.check)}</p></div>
  <div class="recall"><h3>Đối chiếu kết quả</h3>
   ${reveal('Xem lời giải cho dự đoán',g.answer)}${reveal(g.follow,g.hint)}
   <label><input type="checkbox" id="answered">Tôi đã tự trả lời</label>
  </div>`
}
function limitation(item){
 return `<p>${inline(item.intro)}</p>
  <div class="recall"><h3>Thử trả lời trước khi mở gợi ý</h3>
   ${reveal(item.question,item.answer)}${reveal(item.follow,item.hint)}
  </div>
  <h3>Đối chiếu mã nguồn của báo cáo</h3>
  <div class="quick">${item.refs.map(([name,path])=>outside(reportSource(path),name)).join('')}</div>`
}
const views=[foundation,mechanism,architecture,sourceView,practice,limitation]

function readingPanel(item,pdf){
 const rows=reading(item).map(({page,label})=>{
  const text=`<span>${label}</span><b>tr. ${page}</b>`
  return pdf?`<a href="${pdf.url}#page=${page}" target="_blank" rel="noopener noreferrer">${text}</a>`:`<div>${text}</div>`
 })
 return `<div class="readingHead"><h3>${icon('book',17)}Chỗ cần đọc</h3>
   <label>${pdf?'Đổi PDF':'Chọn PDF'}<input type="file" accept=".pdf,application/pdf" aria-label="Chọn PDF báo cáo cuối kỳ"></label>
  </div>
  <strong>Báo cáo cuối kỳ</strong>
  <div class="readingList">${rows.join('')}</div>
  <p>${pdf?'Chọn một mục để mở trong '+esc(pdf.name)+'.':'Chọn '+reportFile+' để mở theo trang. Tệp chỉ dùng trong tab này.'}</p>
  <small>${versions}</small>`
}
function syllabus(s,i){
 return stages.map(({title,items},index)=>`
  <button data-stage-id="${index}" aria-pressed="${s===index}">
   <span class="stepcircle">${index+1}</span><span>${title}</span><span class="tally"></span>
  </button>
  ${index===s?`<div class="lessonList">${items.map(({title},n)=>`
    <button data-lesson="${n}" aria-current="${n===i?'step':'false'}"><i></i><span>${title}</span></button>`).join('')}</div>`:''}`).join('')
}

export function initCourse(reference,highlight){
 const host=document.getElementById('road')
 const progress=courseProgress(),checks=progress.checks
 let [s,i]=progress.active
 let url,pdf
 const get=selector=>host.querySelector(selector)
 const small=matchMedia('(max-width:815px),(pointer:coarse) and (max-height:500px)')
 function refresh(){
  const count=checks.flat().filter(Boolean).length
  get('.completion b').textContent=count+' / '+total+' bài'
  get('progress').value=count
  get('.persistence').classList.toggle('unsaved',!progress.saved)
  get('.persistence').textContent=progress.saved?'Tiến độ lưu trên thiết bị này.':'Chưa lưu được. Hãy tải File .md để giữ tiến độ.'
  get('.finished').hidden=count!==total
  host.querySelectorAll('[data-stage-id]').forEach((button,j)=>{
   const n=checks[j].filter(Boolean).length
   const done=n===checks[j].length
   button.classList.toggle('completed',done)
   button.querySelector('.stepcircle').innerHTML=done?icon('check',16):j+1
   button.querySelector('.tally').textContent=n+'/'+checks[j].length
  })
  host.querySelectorAll('[data-lesson]').forEach((button,j)=>{
   const done=checks[s][j]
   button.classList.toggle('completed',done)
   button.querySelector('i').innerHTML=done?icon('check',14):''
   button.setAttribute('aria-label',stages[s].items[j].title+(done?' · đã xong':''))
  })
  get('#passed').checked=checks[s][i]
  if(get('#answered'))get('#answered').checked=progress.answers[i]
  if(url)URL.revokeObjectURL(url)
  url=URL.createObjectURL(new Blob([markdown(checks,progress.answers)],{type:'text/markdown;charset=utf-8'}))
  get('.download').href=url
 }
 function render(focus=false,oldQuestion=false){
  const stage=stages[s],item=stage.items[i],t=lessons[item.topic]
  const last=i===stage.items.length-1
  const final=last&&s===stages.length-1
  const next=final?'Về đầu lộ trình':last?'Giai đoạn '+(s+2):'Bài tiếp'
  host.innerHTML=`<div class="heading studyhead"><h1>Lộ trình học TTY</h1>
   <a class="download" aria-label="Tải Lộ trình dạng Markdown" download="Lo-trinh-TTY.md">${icon('download',16)}Tải .md</a></div>
   <div class="coursegrid">
   <aside class="box checklist" aria-label="Mục lục">
    <div class="completion"><h2>Tiến độ học</h2><b aria-live="polite"></b><progress max="${total}" aria-label="Số bài hoàn thành"></progress></div>
    <button class="menuToggle" aria-expanded="false" aria-controls="lessonsMenu">${icon('route',18)}<span>${s+1}. ${stage.title}</span>${icon('down',18)}</button>
    <div class="stepsmenu" id="lessonsMenu">${syllabus(s,i)}</div>
    <div class="persistence"></div>
   </aside>
   <article class="box checkpoint" aria-labelledby="courseTitle">
    <div class="meta">Giai đoạn ${s+1} / ${stages.length} <span>·</span> Bài ${i+1} / ${stage.items.length}</div>
    <h2 tabindex="-1" id="courseTitle">${item.title}</h2>
    <div class="lessonBody">${views[s](item,i)}</div>
    <section class="reading" aria-label="Báo cáo cuối kỳ">${readingPanel(item,pdf)}</section>
    <div class="donebar"><label><input type="checkbox" id="passed">${stage.task}</label>
    <div class="lessonActions">${s||i?'<button data-back>Quay lại</button>':''}
    <button class="advance" data-next>${next}${icon(final?'reset':'down',16)}</button></div></div>
    <p class="finished" hidden>Bạn đã hoàn thành cả ${stages.length} giai đoạn của Lộ trình TTY.</p>
    ${s>=3&&t?`<details class="supplement"><summary>${icon('folder',16)} Tài liệu GitHub riêng ${icon('down',15)}</summary>
     <p>Các tài liệu này cần quyền đọc kho 20261.</p>
     <div class="quick">${outside(questions,t.test)}${outside(roadmapSource,'Lộ trình gốc')}</div>
    </details>`:''}
   </article></div>
   <dialog class="courseDialog" aria-labelledby="termTitle"></dialog>`
  const id=item.diagram||(s===4&&!item.samples.length?guides[i].diagram:null)
  if(id)bindDiagrams(get('.lessonBody'),{['course-'+id]:diagramSet[id]})
  if(s===3){
   const field=get('.courseSelect select')
   field.onchange=()=>{
    const [unit,k,name,note]=guides[item.topic].code[field.selectedIndex]
    const [p,a,b]=blocks[unit].refs[k]
    get('.codePurpose').innerHTML='<strong>'+esc(name)+'</strong> · '+esc(note)
    get('.githubline').innerHTML=icon('github',17)+'<span>'+p+'</span><span>L'+a+'–'+b+'</span>'
    reference(get('.lessonBody'),unit,k,highlight)
    get('pre').scrollLeft=0
   }
   field.onchange()
  }
  const panel=get('.reading')
  panel.onchange=e=>{
   const file=e.target.files[0]
   if(!file)return
   if(file.type!=='application/pdf'&&!/\.pdf$/i.test(file.name)){
    panel.querySelector('p').textContent='Hãy chọn tệp PDF của báo cáo cuối kỳ.'
    return
   }
   if(pdf)URL.revokeObjectURL(pdf.url)
   pdf={url:URL.createObjectURL(file.slice(0,file.size,'application/pdf')),name:file.name}
   panel.innerHTML=readingPanel(item,pdf)
   panel.querySelector('a').focus({preventScroll:true})
  }
  get('#passed').onchange=e=>{progress.check(s,i,e.target.checked);refresh()}
  if(get('#answered'))get('#answered').onchange=e=>{progress.answer(i,e.target.checked);refresh()}
  get('.menuToggle').onclick=e=>{
   const button=e.currentTarget
   resizePanel(get('.checklist'),()=>{
    button.setAttribute('aria-expanded',button.getAttribute('aria-expanded')!=='true')
   })
  }
  refresh()
  if(!small.matches){
   const menu=get('.stepsmenu'),active=get('[aria-current="step"]')
   if(menu.scrollHeight>menu.clientHeight)
    menu.scrollTop=active.getBoundingClientRect().top-menu.getBoundingClientRect().top-(menu.clientHeight-active.offsetHeight)/2
  }
  if(oldQuestion){
   get('.recall').scrollIntoView({block:'center'})
  }else if(focus){
   enter(get('.lessonBody'))
   get('#courseTitle').focus({preventScroll:true})
   const top=get('.checkpoint').getBoundingClientRect().top
   if(top<0||top>innerHeight*.40)get('.checkpoint').scrollIntoView({block:'start'})
  }
 }
 function change(stage,index){
  s=stage;i=index
  progress.remember(s,i)
  history.replaceState(null,'',route(s,i))
  render(true)
 }
 host.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if('stageId' in d && +d.stageId!==s){
   const j=+d.stageId
   change(j,Math.max(0,checks[j].indexOf(false)))
  }
  if('lesson' in d)change(s,+d.lesson)
  if('next' in d){
   if(i+1<stages[s].items.length)change(s,i+1)
   else change((s+1)%stages.length,0)
  }
  if('back' in d){
   if(i)change(s,i-1)
   else change(s-1,stages[s-1].items.length-1)
  }
  if('close' in d)get('dialog').close()
  if(d.word){
   const [title,body,path]=termEntry(d.word)
   const dlg=get('dialog')
   dlg.innerHTML=`<div class="reviewTop"><h2 id="termTitle">${title}</h2><button class="bare" data-close aria-label="Đóng">${icon('x')}</button></div><p>${esc(body)}</p><div class="quick">${outside(base+path,path.split('#')[0])}</div>`
   dlg.showModal()
  }
 })
 window.addEventListener('storage',event=>{
  if(progress.sync(event)&&!host.hidden)refresh()
 })
 return {
  close(){if(get('dialog')?.open)get('dialog').close()},
  open(id,index){
   if(id){
    [s,i]=resolveLesson(id,index)
    progress.remember(s,i)
   }
   render(!!id,/^[0-7]$/.test(id)&&index==='3')
  }
 }
}
