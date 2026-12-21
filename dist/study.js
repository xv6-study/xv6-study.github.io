import {showFullFile,fullSource,fileRows} from './file-viewer.js'
import {fileRefs,fileTarget,originLegend} from './source-tree.js'
import {previews} from './file-previews.js'
import {enter,reveal} from './ui-motion.js'
import {paths} from './kernel-map.js'
import {functions as ttyFunctions} from './tty-functions.js'
import {blockLessons} from './block-lessons.js'
import {repoPath} from './paths.js'
import {registerLab,registerTargets,registerIndex} from './registers.js'
import {icon} from './icons.js'
import {esc} from './steps.js'
import {base,renderGlossary} from './learn.js'
import {revision,sources} from './sources.js'
import {extra} from './blocks-source.js'
import {blocks} from './blocks-data.js'
import {views,diagrams,sessionTitle} from './maps.js'
import {initCourse} from './course.js'
import {guides} from './course-data.js'

const $=id=>document.getElementById(id)
const tabs=Object.keys(views)
const visibleTabs=tabs.filter(view=>view!=='kernel')
const kernelDetails={
 drivers:'kUART',syscall:'kTrap',memory:'kMem',process:'kProc',files:'kFile',tty:'kTTY',
 plic:'kPlic',uart:'kUART',disk:'kDisk',cpu:'hCPU'
}
const routes={sim:'mo-phong',blocks:'so-do',road:'lo-trinh',terms:'thuat-ngu'}
const short=revision.slice(0,7)
const blockLink=(ref,label)=>`<a href="#so-do/${ref}">${icon('tree',16)}${label||blocks[ref.split('/')[1]].title}</a>`
const simulation=(n,label="Mô phỏng bước")=>`<a href="#mo-phong/${n}">${icon('pulse',16)}${label} ${n}</a>`
let selectedView='ma-nguon',selected={}
let kernelPath='',selectedEvent=0
const viewLabel=v=>views[v][0]
function setup(){
 $('blocks').lang='vi'
 renderGlossary($('terms'),registerIndex)
 $('blocks').innerHTML=`
 <article id="filePage" class="box explanation" hidden></article>
 <div id="diagramPage">
 <div class="heading studyhead"><h1>Sơ đồ khối</h1>

 <div class="viewtabs">${visibleTabs.map(v=>`<button data-view="${v}">${icon(views[v][1],17)}${viewLabel(v)}</button>`).join('')}</div></div>
 <div class="studygrid">
  <section class="box blueprints">
   <div class="bluehead">
    <div class="diagramTitle">${icon('tree',19)}<h2 id="mapname"></h2>
     <div class="diagramTitleChevron">${icon('down',16)}</div><select id="diagramView" aria-label="Chọn sơ đồ khối">${visibleTabs.map(v=>`<option value="${v}">${viewLabel(v)}</option>`).join('')}<option value="kernel" hidden disabled>Luồng chi tiết Kernel</option></select>
    </div><div id="mapLegend"></div>
   </div>
   <div id="mapcontent"></div>
  </section>
  <aside class="box" id="unitinfo" aria-label="Chi tiết khối"><div id="unitbody" class="explanation"></div></aside>
 </div>
 <div class="foot"><span>${icon('github',16)}hedieuhanh-hust · ${short}</span><span>Chọn một khối để xem giải thích và mã nguồn.</span></div>
 </div>
 <dialog id="unitdialog" aria-label="Chi tiết khối"><div class="dialog-heading"><h2>Chi tiết khối</h2><button class="bare" aria-label="Đóng chi tiết">${icon('x')}</button></div><div id="compactinfo" class="explanation"></div></dialog>`
 $('unitdialog').querySelector('button').onclick=()=>$('unitdialog').close()
 $('unitdialog').onclick=e=>{if(e.target===$('unitdialog'))$('unitdialog').close()}
}
const names={'ma-nguon':'Cấu trúc mã nguồn','kien-truc':'Kiến trúc dự án',kernel:'Kernel và phần cứng',tty:'Bên trong console.c','tty-functions':'TTY Functions','user-space':'User Space của đồ án'}
export function excerpt([p,a,b]){
 const lines=(sources[p]??previews[p])?.split('\n')||[]
 return Array.from({length:b-a+1},(_,i)=>extra[p]?.[a+i]??lines[a+i-1])
}
const excerptSelection=new WeakMap()
function reference(card,id,index,highlight,refs=blocks[id].refs,allowFullLookup=false){
 const ref=refs[index], [p,a,b]=ref
 const src=card.querySelector('pre')
 card.querySelector('.githubline').href=base+p+'#L'+a+'-L'+b
 const path=card.querySelector('.refPath')
 if(path)path.textContent=p
 const ticket={}
 excerptSelection.set(src,ticket)
 src.removeAttribute('aria-busy')
 const render=lines=>{
  src.innerHTML=card.id==='filePage'?fileRows(p,lines,highlight,a):lines.map((line,i)=>`<span><em>${a+i}</em>${highlight(line)}</span>`).join('')
  src.scrollTop=src.scrollLeft=0
 }
 const preview=excerpt(ref)
 if(!allowFullLookup||preview.every(line=>typeof line==='string'&&line!=='')){
  render(preview)
  return
 }
 // Longer teaching excerpts may require the pinned source pack.
 src.setAttribute('aria-busy','true')
 if(preview.some(line=>typeof line==='string'&&line.trim()))render(preview.map(line=>line??''))
 else src.textContent='Đang tải đoạn mã…'
 fullSource(p).then(text=>{
  if(src.isConnected&&excerptSelection.get(src)===ticket){
   render(text.split('\n').slice(a-1,b))
   src.removeAttribute('aria-busy')
  }
 }).catch(()=>{
  if(src.isConnected&&excerptSelection.get(src)===ticket){
   src.textContent='Chưa tải đủ đoạn mã. Bạn có thể mở trên GitHub hoặc chọn lại đoạn.'
   src.removeAttribute('aria-busy')
  }
 })
}
const ttyLabels=['Cấu trúc struct tty','Xử lý phím điều khiển','Flags và ioctl','Khởi tạo Console']
function referenceLabel(id,i){
 if(id==='tty')return ttyLabels[i]+' · '
 const label=guides.flatMap(g=>g.code).find(([unit,index])=>unit===id&&index===i)?.[2]
 return label?label+' · ':''
}
// Follow the bytes, not the textual order of the four source excerpts.
const ttyInputStages=[
 ['uart.c',148,154,'uartintr()','Đọc byte UART và gọi consoleintr()'],
 ['console.c',353,371,'consoleintr()','Ghi vào buf[e], tăng e. Khi chốt: w = e'],
 ['console.c',38,46,'struct tty','Bộ đệm dùng chung: buf[128], r, w, e'],
 ['console.c',169,196,'consoleread()','Lấy byte đã chốt từ r đến trước w']
]
function ttyInputDiagram(refs){
 return `<figure class="ttyInputFlow">
  <figcaption>Luồng quản lý đầu vào</figcaption>
  <ol>${ttyInputStages.map(([file,a,b,name,note])=>{
   const i=refs.findIndex(([path,start,end])=>path.endsWith('/'+file)&&start===a&&end===b)
   return `<li><button type="button" data-tty-input-ref="${i}" aria-pressed="false">
    <code>${name}</code><span>${note}</span>
   </button></li>`
  }).join('')}</ol>
  <p><code>struct tty</code> là dữ liệu, không phải hàm. Chương trình gọi <code>read()</code> riêng; chỉ đọc được phần đã chốt.</p>
 </figure>`
}
const lessonText=value=>value.split('`').map((part,i)=>i%2?'<code>'+esc(part)+'</code>':esc(part)).join('')
const lessonSection=(id,title,html,cls='')=>
 `<section class="lessonSection ${cls}" data-lesson-section="${id}"><h3>${title}</h3>${html}</section>`
const lessonParagraph=value=>'<p>'+lessonText(value)+'</p>'
function lessonOverview(lesson,diagram){
 const steps=lesson.illustration?`<ol class="lessonExampleFlow" aria-label="Diễn tiến ví dụ">
  ${lesson.illustration.map(step=>'<li>'+lessonText(step)+'</li>').join('')}
 </ol>`:''
 const terms=`<dl class="lessonTerms">${lesson.terms.map(([name,definition])=>
  '<div><dt>'+lessonText(name)+'</dt><dd>'+lessonText(definition)+'</dd></div>').join('')}</dl>`
 return lessonSection('concept','Khái niệm',lessonParagraph(lesson.concept))+
  lessonSection('purpose','Mục đích',lessonParagraph(lesson.purpose))+
  lessonSection('example','Ví dụ trực quan',lessonParagraph(lesson.example))+
  lessonSection('operation','Nguyên lý hoạt động',lessonParagraph(lesson.operation)+steps+diagram)+
  lessonSection('terms','Thuật ngữ và cấu trúc dữ liệu',terms)
}
function lessonReferences(lesson,fallback){
 if(!lesson?.refs)return fallback
 return lesson.refs.split(' ').map(item=>{
  const [path,range]=item.split(':'), [a,b=a]=range.split('-').map(Number)
  return [repoPath(path),a,b]
 })
}
function explain(card,id,highlight,index=0,path){
 const {related,title:baseTitle,description,example}=blocks[id]||{}
 const title=selectedView==='kien-truc'&&id==='init'?sessionTitle.vi:baseTitle
 const lesson=!path&&['kien-truc','tty-functions'].includes(selectedView)?blockLessons[id]:null
 const refs=path?fileRefs(path):lessonReferences(lesson,blocks[id].refs)
 const diagram=id==='ttyIO'?ttyInputDiagram(refs):''
 const compact=card.id==='compactinfo'
 const also=typeof related==='number'?simulation(related):related&&related!==selectedView?blockLink(related,viewLabel(related)):''
 const {peer,peers}=ttyFunctions[id]||{}
 const crossLink=peers?peers.map(([target,label])=>blockLink('tty/'+target,label)).join(''):
  peer?blockLink('tty/'+peer,'Xem trong console.c'):
  id==='kTTY'?blockLink('tty-functions',viewLabel('tty-functions'))+blockLink('tty','console.c'):
  selectedView==='tty'?blockLink('tty-functions',viewLabel('tty-functions'))+blockLink('kernel/kTTY',viewLabel('kernel')):
  selectedView==='kien-truc'&&kernelDetails[id]?blockLink('kernel/'+kernelDetails[id],'Xem luồng chi tiết Kernel'):''
 const note=lesson?lessonOverview(lesson,diagram):title?`<p>${description}</p><p class="subnote">${example}</p>`:''
 const intro=note&&(compact||path)?`<details class="sourceNote" ${!path?'open':''}><summary>${title}${icon('down',16)}</summary>${note}</details>`:note
 const options=refs.map(([p,a,b],i)=>{
  const original=lesson?.refs?blocks[id].refs.findIndex(([file,from,to])=>file===p&&from===a&&to===b):path&&blocks[id]?blocks[id].refs.indexOf(refs[i]):i
  const label=original<0?'':referenceLabel(id,original)
  return `<option value="${i}">${label||(path?'':p.split('/').pop()+' · ')}L${a}${a!==b?'–'+b:''}</option>`
 }).join('')
 const [file,start,end]=refs[0]
 const range=path&&previews[file]!=null?`<span class="onlyRange">Xem trước · L${start}–${end}</span>`:
  `<label class="select"><select aria-label="Dòng mã đối chiếu">${options}</select>${icon('down')}</label>`
 const header=compact||path?'':'<div class="meta">'+icon('detail',16)+viewLabel(selectedView)+'</div><h2>'+title+'</h2>'
 const fileHeader=path?`<div class="fileTitle"><a href="#so-do/ma-nguon">${icon('tree',17)}Cấu trúc mã nguồn</a><h1 class="refPath"></h1></div>`:''
 const codePanel=`${path?'':'<div class="refPath"></div>'}<div class="source-head">${range}
 <a class="githubline" target="_blank" rel="noreferrer" aria-label="Mở đoạn mã trên GitHub" title="Mở trên GitHub">${icon('github',21)}</a></div>
 <pre tabindex="0"></pre>`
 const step=({uart:2,plic:3,cpu:4,driver:5,echo:6,syscall:1,reader:8,interrupt:4})[id]
 const regLink=step?'<a href="#thanh-ghi/'+registerTargets[step-1]+'">'+icon('chip',16)+'Xem Registers</a>':''
 const quick=html=>html?'<div class="quick">'+html+'</div>':''
 const otherLinks=crossLink+(path==='kernel/console.c'?'':also)
 if(lesson){
  const links=lesson.relations.filter(([route])=>!otherLinks.includes('href="#so-do/'+route+'"'))
   .map(([route,label])=>blockLink(route,esc(label))).join('')
  card.innerHTML=header+intro+
   lessonSection('source','Mã nguồn',lessonParagraph(lesson.source)+codePanel,'lessonSource')+
   lessonSection('relations','Mối liên hệ',quick(links+otherLinks+regLink),'lessonRelations')
 }else{
  card.innerHTML=fileHeader+header+intro+diagram+codePanel+quick(otherLinks)+quick(regLink)
 }
 const select=card.querySelector('select')
 if(select){
  const stages=[...card.querySelectorAll('[data-tty-input-ref]')]
  const markStage=i=>stages.forEach(button=>button.setAttribute('aria-pressed',Number(button.dataset.ttyInputRef)===i))
  const choose=i=>{
   reference(card,id,i,highlight,refs,!!lesson?.refs)
   markStage(i)
  }
  select.selectedIndex=index
  select.onchange=e=>choose(+e.target.value)
  markStage(index)
  stages.forEach(button=>button.onclick=()=>{
   const i=Number(button.dataset.ttyInputRef)
   if(i<0)return
   select.value=String(i)
   choose(i)
   const code=card.querySelector('pre'), box=code.getBoundingClientRect()
   if(box.top<0||box.top>innerHeight-60)code.scrollIntoView({block:'nearest'})
  })
 }
 reference(card,id,index,highlight,refs,!!lesson?.refs)
 if(path)showFullFile(card,path,refs,highlight)
}
// Direct accesses to the displayed fields, grouped by function. The input
// group includes all three indices, not only the bytes in buf.
export const fieldAccess={
 devsw:{flags:'W',switch:'W'},
 reader:{input:'R/W',flags:'R',fg:'R'},
 writer:{line:'R/W',out:'R/W',switch:'R'},
 ioctl:{flags:'R/W',fg:'R/W',input:'R/W'},
 discipline:{switch:'R',input:'R/W',flags:'R',fg:'R'},
 switch:{switch:'W',out:'R/W',line:'R',flags:'R',input:'R'}
}
function showFields(id,units,chosen){
 const fields=fieldAccess[id]
 const legend=$('mapcontent').querySelector('.cLegend')
 const name=id==='switch'?'switchtty()':chosen.querySelector('strong').textContent
 legend.textContent=fields?name+' · R = đọc, W = ghi (tùy nhánh)':
  'Chọn hàm để xem những trường dữ liệu hàm đó đọc và ghi.'
 for(const element of units){
  const access=fields?.[element.dataset.unit]
  element.querySelector('.cAccess')?.remove()
  if(access){
   const badge=document.createElement('span')
   badge.className='cAccess'
   badge.textContent=access
   element.querySelector('span').append(badge)
  }
 }
}
function showUnit(id,highlight,inspect,button){
 selected[selectedView]=id
 const units=[...$('mapcontent').querySelectorAll('button[data-unit]')]
 const tracing=selectedView==='kernel'&&kernelPath
 const chosen=button||(tracing?units[selectedEvent]:units.find(b=>b.dataset.unit===id))||units[0]
 if(tracing)selectedEvent=units.indexOf(chosen)
 const index=Number(chosen.closest('[data-ref]')?.dataset.ref||0)
 units.forEach(e=>e.setAttribute('aria-pressed',e===chosen))
 if(selectedView==='tty')showFields(id,units,chosen)
 explain($('unitbody'),id,highlight,index)
 $('unitbody').scrollTop=0
 $('unitinfo').scrollTop=0
 if(inspect&&matchMedia('(max-width: 1020px)').matches){
  explain($('compactinfo'),id,highlight,index)
  $('unitdialog').showModal()
  $('unitdialog').scrollTop=0
 }
}
function map(view,target,highlight,inspectTarget=true){
 // Old links to the separate input/output cards still open their shared card.
 if(view==='tty-functions'&&(target==='ttyInput'||target==='ttyOutput'))target='ttyIO'
 selectedView=view
 $('diagramView').value=view
 $('mapname').textContent=names[view]
 $('mapLegend').innerHTML=view==='kien-truc'?originLegend(false):''
 $('blocks').querySelectorAll('[data-view]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.view===view))
 $('mapcontent').innerHTML=diagrams('vi',kernelPath)[view]
 if(view==='kernel'){
  const switchPath=value=>{
   kernelPath=value;selectedEvent=0
   selected.kernel=value?paths[value][2][0][0]:views.kernel[2]
   history.replaceState(null,'','#so-do/kernel'+(value?'/path/'+value:''))
   map(view,null,highlight)
   $('kRoute').focus({preventScroll:true})
   if($('kRoute').getBoundingClientRect().top<0)$('kRoute').scrollIntoView({block:'center'})
  }
  $('kRoute').onchange=e=>switchPath(e.target.value)
  const back=$('mapcontent').querySelector('[data-overview]')
  if(back)back.onclick=()=>switchPath('')
 }
 const smallTree=view==='ma-nguon'&&$('mapcontent').clientWidth<=650
 if(view==='ma-nguon'){
  const dirs=$('mapcontent').querySelectorAll('.sourceDir')
  for(const dir of dirs){
   if(!smallTree&&['kernel/','user/'].includes(dir.dataset.dir))dir.open=true
   dir.querySelector('summary').onclick=()=>{
    if(!dir.open)requestAnimationFrame(()=>{if(dir.open)reveal(dir,220)})
   }
  }
 }
 $('mapcontent').dataset.map=view
 enter($('mapcontent'))
 const valid=target&&Array.from($('mapcontent').querySelectorAll('button[data-unit]')).some(e=>e.dataset.unit===target)
 showUnit(valid?target:(selected[view]||views[view][2]),highlight,!!valid&&inspectTarget)
}
export function initStudy({navigate,jump,highlight,getSample,tryDemo,loadExample}){
 const course=initCourse(reference,highlight)
 const showRegisters=registerLab(getSample,highlight)
 setup()
 const panel=$('registerPanel')
 panel.ontoggle=()=>{
  if($('terms').hidden)return
  if(!panel.open){
   if(location.hash.startsWith('#thanh-ghi'))history.replaceState(null,'','#'+routes.terms)
   if(panel.getBoundingClientRect().top<0)panel.scrollIntoView({block:'start'})
   return
  }
  if(location.hash.startsWith('#thanh-ghi'))return
  const name=$('search').value.trim().toLowerCase()
  const group=registerIndex.get(name)
  if(group||!$('registers').hasChildNodes())showRegisters(group,name)
  history.replaceState(null,'','#thanh-ghi/'+$('registers').dataset.target)
  reveal(panel,340)
 }
 // Mở tab mới trong ứng dụng đã cài sẽ làm hiện thanh địa chỉ của trình duyệt.
 const standalone=matchMedia('(display-mode: standalone)')
 const fullscreen=matchMedia('(display-mode: fullscreen)')
 const updateFileLinks=()=>{
  const inApp=standalone.matches||fullscreen.matches||navigator.standalone===true||
   !!(document.fullscreenElement||document.webkitFullscreenElement)
  for(const link of $('mapcontent').querySelectorAll('a.fileRow')){
   link.target=inApp?'_self':'_blank'
   const hint=link.querySelector('.sr')
   hint.hidden=inApp
   link.title=inApp?link.dataset.file:link.dataset.file+' · '+hint.textContent
  }
 }
 standalone.addEventListener('change',updateFileLinks)
 fullscreen.addEventListener('change',updateFileLinks)
 document.addEventListener('fullscreenchange',updateFileLinks)
 document.addEventListener('webkitfullscreenchange',updateFileLinks)
 let treeReturn
 const defaultTitle=document.title
 const apply=({inspectTarget=true}={})=>{
  if($('unitdialog').open)$('unitdialog').close()
  const [prefix,v,focus,pathName,eventNumber,returnIndex]=location.hash.slice(1).split('/')
  const registers=prefix==='thanh-ghi'
  const page=registers?'terms':Object.keys(routes).find(p=>routes[p]===prefix)||'sim'
  course.close()
  navigate(page)
  const file=page==='blocks'&&v==='ma-nguon'&&focus&&fileTarget(location.hash.split('/').slice(2).join('/'))
  $('diagramPage').hidden=!!file
  $('filePage').hidden=!file
  document.title=file?file.path+' · TTY Lab':defaultTitle
  if(file){
   selectedView='ma-nguon'
   explain($('filePage'),file.id,highlight,0,file.path)
   return
  }
  $('filePage').replaceChildren()
  const previous=treeReturn
  treeReturn=null
  if(previous&&(location.hash===previous.hash||location.hash==='#so-do/ma-nguon')){
   window.scrollTo(0,previous.y)
   previous.link.focus({preventScroll:true})
   return
  }
  if(page==='terms'){
   panel.open=registers
   if(registers){
    $('search').value=''
    $('search').oninput()
    showRegisters(v,focus)
    $('registers').scrollIntoView({block:'start'})
   }else $('registers').replaceChildren()
  }
  if(page==='blocks'){
   if(v==='kernel'){
    kernelPath=focus==='path'&&Object.hasOwn(paths,pathName)?pathName:''
    selectedEvent=0
    if(kernelPath){
     const list=paths[kernelPath][2]
     if(Number.isInteger(+eventNumber)&&list[+eventNumber])selectedEvent=+eventNumber
     selected.kernel=list[selectedEvent][0]
    }else if(!focus)selected.kernel=views.kernel[2]
   }
   map(tabs.includes(v)?v:selectedView,focus,highlight,inspectTarget)
   if(selectedView==='ma-nguon')updateFileLinks()
  }
  if(page==='road')course.open(v,focus)
  if(page==='sim'){
   const sample=v==='bai'&&/^[0-7]$/.test(focus)&&/^\d$/.test(pathName)?guides[focus].samples[pathName]:null
   const back=eventNumber==='kien-truc'&&/^[1-3]$/.test(returnIndex)?'#lo-trinh/kien-truc/'+returnIndex:null
   loadExample(sample,focus,back)
  }
  if(page==='sim'&&v==='output')tryDemo(false)
  if(page==='sim'&&/^[1-8]$/.test(v))jump(+v)
 }
 const go=route=>{if(location.hash==='#'+route)apply();else location.hash=route}
 document.querySelectorAll('[data-page]').forEach(btn=>btn.onclick=()=>go(routes[btn.dataset.page]+(btn.dataset.page==='blocks'?'/'+selectedView:'')))
 $('diagramView').onchange=e=>go('so-do/'+e.target.value)
 $('blocks').addEventListener('click',e=>{
  if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
   const link=e.target.closest('a.fileRow[target="_self"]')
   if(link)treeReturn={link,y:window.scrollY,hash:location.hash}
   if(treeReturn&&e.target.closest('.fileTitle a')){
    e.preventDefault()
    history.back()
    return
   }
  }
  const btn=e.target.closest('button')
  if(!btn)return
  if(btn.dataset.view)go('so-do/'+btn.dataset.view)
  if(btn.dataset.unit){
   showUnit(btn.dataset.unit,highlight,true,btn)
   history.replaceState(null,'','#so-do/'+selectedView+'/'+(selectedView==='kernel'&&kernelPath?'path/'+kernelPath+'/'+selectedEvent:btn.dataset.unit))
  }
 })
 window.addEventListener('hashchange',()=>apply())
 // A reload keeps the selected block, but must not reopen the compact dialog.
 const reloading=performance.getEntriesByType('navigation')[0]?.type==='reload'
 apply({inspectTarget:!reloading})
}
