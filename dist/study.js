import {paths} from './kernel-map.js'
import {functions as ttyFunctions} from './tty-functions.js'
import {registerLab,registerTargets,registerIndex} from './registers.js'
import {icon} from './icons.js'
import {esc} from './steps.js'
import {base,renderGlossary,languages} from './learn.js'
import {revision,sources} from './sources.js'
import {extra} from './blocks-source.js'
import {blocks} from './blocks-data.js'
import {english} from './english.js'
import {views,diagrams} from './maps.js'
import {initCourse} from './course.js'
import {stages,route} from './roadmap.js'
import {guides} from './course-data.js'

const $=id=>document.getElementById(id)
const tabs=Object.keys(views)
const routes={sim:'mo-phong',blocks:'so-do',road:'lo-trinh',terms:'thuat-ngu'}
const short=revision.slice(0,7)
const blockLink=(ref,label)=>`<a href="#so-do/${ref}">${icon('tree',16)}${label||blocks[ref.split('/')[1]].title}</a>`
const simulation=(n,label="Mô phỏng bước")=>`<a href="#mo-phong/${n}">${icon('pulse',16)}${label} ${n}</a>`
let selectedView='ma-nguon',selected={}
let lang='vi',kernelPath='',selectedEvent=0
const t=(en,vi)=>lang==='en'?en:vi
const viewLabel=v=>t(({'ma-nguon':'Source Code','kien-truc':'Architecture',kernel:'Kernel Architecture','tty-functions':'TTY Functions'})[v]||views[v][0],views[v][0])
const mapTitles={'ma-nguon':'Source tree','kien-truc':'System architecture',kernel:'Kernel and hardware',tty:'Inside console.c','tty-functions':'TTY functional groups','user-space':'User space in xv6'}
function setup(){
 $('blocks').lang=lang
 renderGlossary($('terms'),lang,registerIndex)
 $('blocks').innerHTML=`
 <div class="heading studyhead"><h1>${t('Block Diagrams','Sơ đồ khối')}</h1>
 <div class="viewtabs">${tabs.map(v=>`<button data-view="${v}">${icon(views[v][1],17)}${viewLabel(v)}</button>`).join('')}</div></div>
 <div class="studygrid">
  <section class="box blueprints">
   <div class="bluehead">${icon('tree',19)}<h2 id="mapname"></h2>${languages(lang)}</div>
   <div id="mapcontent"></div>
  </section>
  <aside class="box explanation" id="unitinfo" aria-label="${t('Block details','Chi tiết khối')}"></aside>
 </div>
 <div class="foot"><span>${icon('github',16)}hedieuhanh-hust · ${short}</span><span>${t('Select a block to see its role and source code.','Chọn một khối để xem giải thích và mã nguồn.')}</span></div>
 <dialog id="unitdialog" aria-label="${t('Block details','Chi tiết khối')}"><div class="dialog-heading"><h2>${t('Block details','Chi tiết khối')}</h2><button class="bare" aria-label="${t('Close details','Đóng chi tiết')}">${icon('x')}</button></div><div id="compactinfo" class="explanation"></div></dialog>`
 $('unitdialog').querySelector('button').onclick=()=>$('unitdialog').close()
 $('unitdialog').onclick=e=>{if(e.target===$('unitdialog'))$('unitdialog').close()}
}
const names={'ma-nguon':'Cấu trúc mã nguồn','kien-truc':'Kiến trúc dự án',kernel:'Kernel và phần cứng',tty:'Bên trong console.c','tty-functions':'Các nhóm chức năng TTY','user-space':'User Space của đồ án'}
export function excerpt([p,a,b]){
 const lines=sources[p]?.split('\n')||[]
 return Array.from({length:b-a+1},(_,i)=>extra[p]?.[a+i]??lines[a+i-1])
}
function reference(card,id,index,highlight){
 const ref=blocks[id].refs[index], [p,a,b]=ref
 const src=card.querySelector('pre')
 card.querySelector('.githubline').href=base+p+'#L'+a+'-L'+b
 src.innerHTML=excerpt(ref).map((line,i)=>`<span><em>${a+i}</em>${highlight(line)}</span>`).join('')
 src.scrollTop=0
}
const ttyLabels=[
 ['Cấu trúc struct tty','TTY state'],
 ['Xử lý phím điều khiển','Control keys'],
 ['Flags và ioctl','Flags and ioctl'],
 ['Khởi tạo Console','Console initialization']
]
function referenceLabel(id,i){
 if(id==='tty')return ttyLabels[i][lang==='vi'?0:1]+' · '
 const label=guides.flatMap(g=>g.code).find(([unit,index])=>unit===id&&index===i)?.[2]
 return label&&lang==='vi'?label+' · ':''
}
function explain(card,id,highlight,index=0){
 const {refs,related}=blocks[id]
 const {title:vi,description:desc,example:ex}=blocks[id]
 const [title,description,example]=t(english[id],[vi,desc,ex])
 const also=typeof related==='number'?simulation(related,t('Simulation step','Mô phỏng bước')):related&&related!==selectedView?blockLink(related,viewLabel(related)):''
 const peer=ttyFunctions[id]?.peer
 const crossLink=peer?blockLink('tty/'+peer,t('See in console.c','Xem trong console.c')):
  id==='kTTY'?blockLink('tty-functions',viewLabel('tty-functions'))+blockLink('tty','console.c'):
  selectedView==='tty'?blockLink('tty-functions',viewLabel('tty-functions'))+blockLink('kernel/kTTY',viewLabel('kernel')):
  selectedView==='kien-truc'&&['drivers','syscall','memory','process','files','tty'].includes(id)?blockLink('kernel',viewLabel('kernel')):''
 card.innerHTML=`<div class="meta">${icon('detail',16)}${viewLabel(selectedView)}</div>
 <h2>${title}</h2><p>${description}</p><p class="subnote">${example}</p>
 <div class="source-head"><label class="select"><select aria-label="${t('Source lines','Dòng mã đối chiếu')}">${refs.map(([p,a,b],i)=>`<option value="${i}">${referenceLabel(id,i)}${p} · L${a}${a!==b?'–'+b:''}</option>`).join('')}</select>${icon('down')}</label>
 <a class="githubline" target="_blank" rel="noreferrer" aria-label="${t('View source on GitHub','Mở đoạn mã trên GitHub')}" title="${t('Open on GitHub','Mở trên GitHub')}">${icon('github',21)}</a></div>
 <pre tabindex="0"></pre>${also||crossLink?'<div class="quick">'+crossLink+also+'</div>':''}`
 const step=({uart:2,plic:3,cpu:4,driver:5,echo:6,syscall:1,reader:8,interrupt:4})[id]
 if(step)card.insertAdjacentHTML('beforeend','<div class="quick"><a href="#thanh-ghi/'+registerTargets[step-1]+'">'+icon('chip',16)+t('Explore registers','Xem Registers')+'</a></div>')
 card.querySelector('select').selectedIndex=index
 reference(card,id,index,highlight)
 card.querySelector('select').onchange=e=>reference(card,id,+e.target.value,highlight)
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
 legend.textContent=fields?name+' · '+t('R = read, W = write (depending on branch)','R = đọc, W = ghi (tùy nhánh)'):
  t('Select a function to see which fields it reads and writes.','Chọn hàm để xem những trường dữ liệu hàm đó đọc và ghi.')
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
 const units=[...$('mapcontent').querySelectorAll('[data-unit]')]
 const tracing=selectedView==='kernel'&&kernelPath
 const chosen=button||(tracing?units[selectedEvent]:units.find(b=>b.dataset.unit===id))||units[0]
 if(tracing)selectedEvent=units.indexOf(chosen)
 const index=Number(chosen.closest('[data-ref]')?.dataset.ref||0)
 units.forEach(e=>e.setAttribute('aria-pressed',e===chosen))
 if(selectedView==='tty')showFields(id,units,chosen)
 explain($('unitinfo'),id,highlight,index)
 $('unitinfo').scrollTop=0
 if(inspect&&matchMedia('(max-width: 1020px)').matches){
  explain($('compactinfo'),id,highlight,index)
  $('unitdialog').showModal()
  $('unitdialog').scrollTop=0
 }
}
function map(view,target,highlight){
 selectedView=view
 $('mapname').textContent=t(mapTitles[view],names[view])
 $('blocks').querySelectorAll('[data-view]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.view===view))
 $('mapcontent').innerHTML=diagrams(lang,kernelPath)[view]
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
 $('mapcontent').dataset.map=view
 const valid=target&&Array.from($('mapcontent').querySelectorAll('[data-unit]')).some(e=>e.dataset.unit===target)
 showUnit(valid?target:(selected[view]||views[view][2]),highlight,!!valid)
}
export function initStudy({navigate,jump,highlight,getSample,tryDemo,loadExample}){
 $('stageLinks').innerHTML=stages.map(({title},i)=>
  `<a href="${route(i,0)}"><span>${i+1}</span>${esc(title)}</a>`).join('')
 const course=initCourse(reference,highlight)
 const showRegisters=registerLab(getSample,highlight)
 try{if(localStorage.getItem('hust.tty.language')==='en')lang='en'}catch{}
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
 }
 function changeLanguage(e){
  const btn=e.target.closest('[data-lang]')
  if(!btn||lang===btn.dataset.lang)return
  const panel=e.currentTarget
  const ref=$('unitinfo').querySelector('select')?.selectedIndex||0
  lang=btn.dataset.lang
  try{localStorage.setItem('hust.tty.language',lang)}catch{}
  setup()
  map(selectedView,null,highlight)
  const select=$('unitinfo').querySelector('select')
  if(ref){select.selectedIndex=ref;select.onchange({target:select})}
  panel.querySelector('[data-lang="'+lang+'"]').focus({preventScroll:true})
 }
 for(const id of ['blocks','terms'])$(id).addEventListener('click',changeLanguage)
 const apply=()=>{
  if($('unitdialog').open)$('unitdialog').close()
  const [prefix,v,focus,pathName,eventNumber,returnIndex]=location.hash.slice(1).split('/')
  const registers=prefix==='thanh-ghi'
  const page=registers?'terms':Object.keys(routes).find(p=>routes[p]===prefix)||'sim'
  course.close()
  navigate(page)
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
   map(tabs.includes(v)?v:selectedView,focus,highlight)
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
 $('blocks').addEventListener('click',e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  if(btn.dataset.view)go('so-do/'+btn.dataset.view)
  if(btn.dataset.unit){
   showUnit(btn.dataset.unit,highlight,true,btn)
   history.replaceState(null,'','#so-do/'+selectedView+'/'+(selectedView==='kernel'&&kernelPath?'path/'+kernelPath+'/'+selectedEvent:btn.dataset.unit))
  }
 })
 window.addEventListener('hashchange',apply)
 apply()
}
