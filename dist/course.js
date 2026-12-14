import {lessons,markdown,roadmapSource,theory,questions} from './roadmap.js'
import {guides,parts,tasks} from './course-data.js'
import {courseProgress} from './course-progress.js'
import {blocks} from './blocks-data.js'
import {terms,base} from './learn.js'
import {icon} from './icons.js'
import {esc} from './steps.js'
import {courseDiagrams,diagramFigure,bindDiagrams} from './term-diagrams.js'

const inline=s=>esc(s).replace(/\x60([^\x60]+)\x60/g,'<code>$1</code>')
const glyphs=['book','code','terminal','detail']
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
function solution(text){
 return `<details class="solution"><summary>Xem đáp án${icon('down',16)}</summary><p>${inline(text)}</p></details>`
}
function practice(i){
 const g=guides[i]
 return `<h3>${g.samples.length?'Thử trong mô phỏng':'Quan sát trong QEMU'}</h3><p>${inline(g.observe)}</p>
   <div class="quick samples">${g.samples.map(([label],k)=>`<a href="#mo-phong/bai/${i}/${k}">${icon('play',15)}${label}</a>`).join('')}</div>
   <div class="exercise"><h3>${icon('terminal')} Kiểm chứng trong xv6</h3>
    <p>${inline(lessons[i].check)}</p><small>Chạy lệnh trong xv6 sau khi khởi động bằng <code>make qemu</code>.</small></div>`
}
function theoryView(i){
 const g=guides[i],t=lessons[i]
 const name='course-'+g.diagram
 const diagrams={[name]:courseDiagrams()[g.diagram]}
 const html=`<p>${inline(g.concept)}</p>
  ${diagramFigure(name,diagrams[name])}
  <div class="concepts">${icon('book',16)}${g.terms.map(word=>`<button data-word="${word}">${word}</button>`).join('')}</div>
  <div class="quick">
   ${i===0?'<a href="#thanh-ghi/uart">'+icon('chip',16)+'Registers</a>':''}
   ${[t.loc,t.more].map(loc=>`<a href="#so-do/${loc}">${icon('tree',16)}${blocks[loc.split('/')[1]].title}</a>`).join('')}
   ${g.samples.length?`<a class="sample" href="#mo-phong/bai/${i}/0">${icon('play',15)}${g.samples[0][0]}</a>`:''}
   ${i===0?'<a href="#mo-phong/1">'+icon('keyboard',16)+'Tự chọn phím</a>':''}
  </div>`
 return {html,diagrams}
}
function sourceView(i){
 return `<label class="select courseSelect"><select aria-label="Đoạn mã cần đọc">${guides[i].code.map(([unit,ref,name],k)=>{
  const [p,a,b]=blocks[unit].refs[ref]
  return `<option value="${k}">${name} · ${p} · L${a}–${b}</option>`
 }).join('')}</select>${icon('down')}</label>
 <p class="codePurpose"></p><div class="fileRef"><a class="githubline" target="_blank" rel="noreferrer"></a></div>
 <pre tabindex="0" aria-label="Mã nguồn của bài"></pre>`
}
function quiz(i){
 const t=lessons[i],g=guides[i]
 return `<div class="challenge"><h3>Câu chốt</h3><p>${inline(t.q)}</p>${solution(g.answer)}</div>
 <h3>Hỏi thêm</h3><p>${inline(g.follow)}</p>${solution(g.hint)}`
}
function session(done,all,index){
 const cards=lessons.flatMap((lesson,i)=>all||done[i]?[
  [i,lesson.q,guides[i].answer],[i,guides[i].follow,guides[i].hint]
 ]:[])
 const n=Math.min(index,Math.max(0,cards.length-1))
 const [i,q,answer]=cards[n]||[]
 return `<div class="reviewTop"><h2 id="reviewTitle">Ôn bảo vệ</h2><button class="bare" data-close aria-label="Đóng">${icon('x')}</button></div>
 <div class="reviewFilters"><button data-filter="done" aria-pressed="${!all}">Đã hoàn thành (${done.filter(Boolean).length})</button><button data-filter="all" aria-pressed="${all}">Cả 8 bước</button></div>
 ${cards.length?`<div class="meta">Câu ${n+1} / ${cards.length} · Bước ${i}</div>
 <h3>${lessons[i].title}</h3><p>${inline(q)}</p>${solution(answer)}
 <div class="reviewActions"><button data-card="${n-1}" ${!n?'disabled':''}>Câu trước</button>
 <button data-study="${i}">Xem bài</button>
 <button class="advance" data-card="${(n+1)%cards.length}">${n===cards.length-1?'Ôn lại':'Câu tiếp'}</button></div>`:
 '<p>Hoàn thành bốn phần của một bước hoặc chọn “Cả 8 bước” để ôn ngay.</p>'}`
}

export function initCourse(reference,highlight){
 const host=document.getElementById('road')
 const progress=courseProgress(),checks=progress.checks
 let lesson=progress.active,part=0,url
 const get=s=>host.querySelector(s)
 const completed=()=>checks.map(row=>row.every(Boolean))
 const record=()=>progress.remember(lesson)
 function refresh(){
  const done=completed(),n=done.filter(Boolean).length
  const total=checks.flat().filter(Boolean).length
  get('.completion b').textContent=n+' / 8 bước'
  get('progress').value=total
  get('.completion small').textContent=total+' / 32 phần'
  get('.persistence').textContent=progress.saved?'Tiến độ lưu trên trình duyệt này.':'Chưa lưu được. Hãy tải tệp .md để giữ tiến độ.'
  get('.finished').hidden=n!==8
  host.querySelectorAll('.stepsmenu button').forEach((btn,i)=>{
   const count=checks[i].filter(Boolean).length
   btn.classList.toggle('completed',done[i])
   btn.setAttribute('aria-label','Bước '+i+' · '+lessons[i].title+' · '+count+'/4 phần')
   btn.querySelector('.stepcircle').innerHTML=done[i]?icon('check',16):i
   btn.querySelector('.tally').textContent=count&&!done[i]?count+'/4':''
  })
  host.querySelectorAll('[data-part]').forEach((btn,k)=>{
   const checked=checks[lesson][k]
   btn.querySelector('i').innerHTML=icon(checked?'check':glyphs[k],16)
   btn.classList.toggle('checked',checked)
   btn.setAttribute('aria-label',parts[k]+(checked?' · đã xong':''))
  })
  get('#passed').checked=checks[lesson][part]
  if(url)URL.revokeObjectURL(url)
  url=URL.createObjectURL(new Blob([markdown(done,checks)],{type:'text/markdown;charset=utf-8'}))
  get('.download').href=url
 }
 function render(focus=false){
  const t=lessons[lesson],g=guides[lesson]
  const theoryPanel=part===0?theoryView(lesson):null
  const content=theoryPanel?.html??[null,sourceView,practice,quiz][part](lesson)
  host.innerHTML=`<div class="heading studyhead"><h1>Lộ trình học đồ án</h1>
   <div class="courseTools"><a class="download" download="Lo-trinh-TTY.md">${icon('download',16)}Tải .md</a>
   <button class="advance" data-review>${icon('book',16)}Ôn bảo vệ</button></div></div>
   <div class="coursegrid">
   <section class="box checklist">
    <div class="completion"><h2>Tiến độ học</h2><b></b><progress max="32" aria-label="Số phần hoàn thành"></progress><small aria-live="polite"></small></div>
    <div class="stepsmenu">${lessons.map((x,i)=>`<button data-lesson="${i}" aria-pressed="${i===lesson}"><span class="stepcircle"></span><span>${x.title}<small>${x.sub}</small></span><span class="tally"></span></button>`).join('')}</div>
    <div class="persistence"></div>
   </section>
   <article class="box checkpoint" aria-labelledby="courseTitle">
    <div class="meta">Bước ${lesson} · ${lesson===0?'Nền tảng':lesson===7?'Tích hợp':'TTY Layer'}</div>
    <h2 tabindex="-1" id="courseTitle">${t.title}</h2>
    <div class="partNav" role="group" aria-label="Các phần trong bài">${parts.map((name,k)=>`<button data-part="${k}" aria-pressed="${k===part}"><i></i>${name}</button>`).join('')}</div>
    <div class="lessonBody">${content}</div>
    <div class="donebar"><label><input type="checkbox" id="passed">${tasks[part]}</label>
    <div class="lessonActions">${part||lesson?'<button data-back>Quay lại</button>':''}
    <button class="advance" ${part===3&&lesson===7?'data-review':'data-next'}>${parts[part+1]||(lesson<7?'Bước tiếp':'Ôn bảo vệ')}</button></div></div>
    <p class="finished" hidden>Đã hoàn thành 8 bước. Bạn có thể ôn cả 16 câu trong phần Ôn bảo vệ.</p>
    <details class="supplement"><summary>${icon('folder',16)} Tài liệu GitHub riêng ${icon('down',15)}</summary>
     <p>Các tài liệu bổ sung dưới đây cần quyền đọc kho 20261.</p>
     <div class="quick">${outside(theory,'Lý thuyết · Mục '+t.read)}${outside(questions,t.test)}${outside(roadmapSource,'Lộ trình gốc')}</div>
    </details>
   </article></div>
   <dialog class="courseDialog" aria-labelledby="reviewTitle"></dialog>`
  if(theoryPanel)bindDiagrams(get('.lessonBody'),theoryPanel.diagrams)
  if(part===1){
   const field=get('.courseSelect select')
   field.onchange=()=>{
    const [unit,k,name,note]=g.code[field.selectedIndex]
    const [p,a,b]=blocks[unit].refs[k]
    get('.codePurpose').innerHTML='<strong>'+esc(name)+'</strong> · '+esc(note)
    get('.githubline').innerHTML=icon('github',17)+'<span>'+p+'</span><span>L'+a+'–'+b+'</span>'
    reference(get('.lessonBody'),unit,k,highlight)
    get('pre').scrollLeft=0
   }
   field.onchange()
  }
  get('#passed').onchange=e=>{progress.check(lesson,part,e.target.checked);refresh()}
  refresh()
  const menu=get('.stepsmenu'),active=menu.querySelector('[aria-pressed=true]')
  if(menu.scrollHeight>menu.clientHeight){
   menu.scrollTop=active.getBoundingClientRect().top-menu.getBoundingClientRect().top-(menu.clientHeight-active.offsetHeight)/2
  }
  if(focus){
   const panel=get('.checkpoint')
   const bounds=panel.getBoundingClientRect()
   get('#courseTitle').focus({preventScroll:true})
   if(bounds.top<0||bounds.top>innerHeight*.32)panel.scrollIntoView({block:'start'})
  }
 }
 function change(i,k){
  lesson=i;part=k;record()
  history.replaceState(null,'','#lo-trinh/'+lesson+(part?'/'+part:''))
  render(true)
 }
 function review(all=!completed().some(Boolean),index=0){
  const dlg=get('dialog')
  dlg.innerHTML=session(completed(),all,index)
  if(!dlg.open)dlg.showModal()
  dlg.scrollTop=0
  dlg.querySelector('[data-close]').focus({preventScroll:true})
 }
 host.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if('lesson' in d)change(+d.lesson,0)
  if('part' in d)change(lesson,+d.part)
  if('next' in d)change(lesson+Number(part===3),(part+1)%4)
  if('back' in d)change(lesson-Number(!part),(part+3)%4)
  if('review' in d)review()
  if('close' in d)get('dialog').close()
  if('filter' in d)review(d.filter==='all')
  if('card' in d)review(get('[data-filter="all"]').getAttribute('aria-pressed')==='true',+d.card)
  if('study' in d){get('dialog').close();change(+d.study,0)}
  if(d.word){
   const [title,body,path]=termEntry(d.word)
   const dlg=get('dialog')
   dlg.innerHTML=`<div class="reviewTop"><h2 id="reviewTitle">${title}</h2><button class="bare" data-close aria-label="Đóng">${icon('x')}</button></div><p>${esc(body)}</p><div class="quick">${outside(base+path,path.split('#')[0])}</div>`
   dlg.showModal()
  }
 })
 window.addEventListener('storage',event=>{
  if(progress.sync(event)&&!host.hidden)refresh()
 })
 return {
  close(){if(get('dialog')?.open)get('dialog').close()},
  open(v,k){
   if(/^[0-7]$/.test(v)){lesson=+v;part=/^[0-3]$/.test(k)?+k:0;record()}
   render(!!v)
  }
 }
}
