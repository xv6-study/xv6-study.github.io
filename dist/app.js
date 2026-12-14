import {viewport,reduced} from './ui-motion.js'
import {bufferHTML} from './buffer.js'
import {modes,blank,byteText,keyText,display,snapshot,bytes,traceFor,hex} from './model.js'
import {createPlayback} from './playback.js'
import {sources} from './sources.js'
import {lesson,esc,names,outputNames} from './steps.js'
import {animateStep} from './motion.js'
import {definitions,drawings} from './diagram.js'
import {icon} from './icons.js'
import {initStudy} from './study.js'
import {scope,base} from './learn.js'

const $=id=>document.getElementById(id)
const all=q=>[...document.querySelectorAll(q)]
const html=(id,x)=>$(id).innerHTML=x
let mode='cooked',prior=blank(),step=1,byte=97,playing=false,code=false,current,info,noticeTimer,page='sim'
// Only the initial A is a preview. An entered key stays pending even at step 1.
let phase='tty',end=8,preview=true
const queue=[]
const playback=createPlayback(advance)
let finished=false
const sourceByStep=new Map()
const position=()=>step===6&&phase!=='tty'?phase:step
function seek(target){
  const sub=target==='tx'||target==='display'
  phase=sub?target:'tty'
  step=sub?6:target
}
function adjacent(delta){
  const trace=traceFor(current.tx,end)
  const index=trace.indexOf(position())+delta
  return trace[index]??(index<0?1:end+1)
}
function terminalHTML(s){
  let i=0
  return (s.ink.match(/e+|p+/g)||[]).map(run=>{
    const content=s.screen.slice(i,i+run.length)
    i+=run.length
    return '<span class="'+(run[0]==='p'?'appColor':'echoColor')+'">'+esc(content)+'</span>'
  }).join('')
}
// Follow the current row and respect the navigation and safe areas.
function followStep(){
  const board=document.querySelector('.simulator')
  const wide=document.body.classList.contains('zoom')
  const mobile=matchMedia('(max-width:815px),(pointer:coarse)').matches
  if(!mobile&&!wide&&innerHeight>=850)return
  const active=document.querySelector('#nodes .on button,.lane [aria-pressed=true],#txNode[aria-pressed=true],#displayNode[aria-pressed=true]')
  if(!active||page!=='sim')return
  const view=viewport()
  const top=wide?board.querySelector('.keybar').getBoundingClientRect().bottom+6:view.top+6
  const bottom=(wide?board.getBoundingClientRect().bottom:view.bottom)-6
  const box=active.getBoundingClientRect()
  // Keep the whole Input or Output group in view where there is room.
  const group=active.closest('#nodes,#outputPath')||active
  const area=group.getBoundingClientRect()
  let target=area.height<=bottom-top?area:box
  if(step>=8||phase==='display'){
    const start=step===8?box.top:$('outputPath').getBoundingClientRect().top
    const end=$('displayNode').getBoundingClientRect().bottom
    if(end-start<=bottom-top){
      const note=$('flowNote').getBoundingClientRect()
      target={top:start,bottom:note.bottom-start<=bottom-top?note.bottom:end}
    }
  }
  // Follow the call and return together. On short screens start with the
  // branch, then bring the Terminal into view when the character appears.
  if((step===6||(step===7&&current.tx.length))&&phase!=='display'){
    const start=document.querySelector('#nodes [data-index="6"]').getBoundingClientRect().top
    const ends=[$('flowNote'),$('displayNode'),$('txNode')]
    if(phase!=='tx')ends.push(document.querySelector('.echoLane'),$('echoLink'))
    const last=ends.map(el=>el.getBoundingClientRect().bottom).find(y=>y-start<=bottom-top)
    if(last)target={top:start,bottom:last}
  }
  // Include the inline controls only if they fit alongside the current step.
  const controls=board.querySelector('.controls').getBoundingClientRect()
  if(controls.bottom-target.top<=bottom-top)target={top:target.top,bottom:controls.bottom}
  const dy=target.top<top?target.top-top:target.bottom>bottom?target.bottom-bottom:0
  if(dy)(wide?board:window).scrollBy({top:dy,behavior:reduced()||$('speed').value>=4?'instant':'smooth'})
}
function echoView(){
  const {s,op,m,tx,sent,shown,results}=current
  const active=position()
  const path=$('outputPath')
  path.dataset.stage=active
  path.classList.toggle('bypass',!tx.length)
  const {program}=current
  const fromApp=step>=13
  path.classList.toggle('sent',sent||fromApp)
  path.classList.toggle('shown',shown||step===14)
  path.classList.toggle('inactive',end===8)
  path.classList.toggle('appSending',step>=12)
  path.classList.toggle('echoActive',step===6&&!!tx.length)
  path.classList.toggle('appActive',step>=9&&!!program.text)
  const returning=step===7&&tx.length>0
  $('echoLink').className=!tx.length?'bypass':returning?'returning':step===6?'sending':''
  $('echoLabel').textContent=!m.echo?'ECHO off':!tx.length?'Bỏ qua':returning?'Về TTY':'ECHO on'
  $('echoFlag').textContent=!tx.length?'Không gửi':sent?'Đã gửi':active===6?'Đang gửi':'Chờ TTY'
  $('appFlag').textContent=!results.length?'Chờ read()':!program.text?'Không in':step===14?'Đã in':step>=10?'Đang ghi':results.reduce((total,part)=>total+part.length,0)+' byte'
  $('demoState').textContent=end===8?'Chờ':step<9?'User space':program.text?'printf()':'Thoát'
  $('sendCount').textContent=step>=10?program.text.length+' byte':'UART'
  $('tryDemo').textContent=mode==='raw'?'Thử phím A':'Thử abc + Enter'
  for(const btn of all('[data-out]')){
    const target=+btn.dataset.out
    btn.setAttribute('aria-pressed',target===step)
    btn.classList.toggle('passed',target<step)
    btn.classList.toggle('skipped',target>end)
  }
  $('consNode').setAttribute('aria-pressed',active===6&&!!tx.length)
  $('syncNode').setAttribute('aria-pressed',active==='tx')
  $('txNode').setAttribute('aria-pressed',active==='tx'||step===13)
  $('displayNode').setAttribute('aria-pressed',active==='display'||step===14)
  $('txValue').textContent=fromApp?'THR · '+hex(program.text.charCodeAt(0)):step>=9||!tx.length?'THR · —':!sent?'THR · chờ':op.erase?'THR · '+tx.length+' B':'THR · '+hex(op.c)
  $('txFunc').textContent=fromApp?'Application · byte đầu':step>=9?'Chờ ghi':sent&&op.erase?'08 20 08 × '+op.erase:sent?'Kernel Echo':'Dùng chung'
  html('screen',terminalHTML(s))
  $('screen').scrollTop=$('screen').scrollHeight
  const payload=results.map(a=>a.length?a.map(byteText).join(''):'EOF').join(' · ')
  $('appData').textContent=payload||'Chưa nhận dữ liệu'
  $('appData').classList.toggle('received',!!results.length)
  let note=m.echo?'TTY gửi echo qua UART TX trước khi chốt dòng cho read().':
    m.canon?'ECHO tắt. Terminal giữ nguyên, read() chờ kết thúc dòng.':'Raw tắt ECHO. ttydemo tự in mã phím sau khi đọc.'
  if(step<=5)note=[
    'Keyboard gửi byte '+hex(byte)+' tới UART RX.',
    'RX FIFO giữ byte '+hex(byte)+'. UART báo IRQ 10 cho PLIC.',
    'PLIC báo ngắt cho CPU. Byte '+hex(byte)+' vẫn nằm trong RX FIFO.',
    'CPU vào Trap. devintr() nhận IRQ 10 và gọi UART Driver.',
    'UART Driver đọc RHR và chuyển byte '+hex(byte)+' cho TTY.'
  ][step-1]
  if(step===6&&tx.length)note=active==='tx'?
    (op.erase?'Mỗi ký tự xóa dùng 3 byte · 08 20 08.':'Driver ghi '+hex(op.c)+' vào THR. UART phát byte tới Terminal.'):
    active==='display'?'Terminal nhận Echo. CPU trở về consoleintr() sau khi gửi.':'ECHO bật. TTY gọi consputc() để gửi ký tự tới Terminal.'
  if(step===6&&m.echo&&!tx.length)note='Không có ký tự để xóa. UART không gửi echo.'
  if(step===6&&active==='display'&&op.erase)note='Đã xóa '+op.erase+' ký tự trên Terminal. read() vẫn chờ.'
  if(step===7)note=op.commit?'Dữ liệu đã chốt. Tiến trình đọc được đánh thức.':'Đang sửa dòng trong Input Buffer. read() vẫn chờ.'
  if(step===7&&tx.length)note=op.erase?'Trở về TTY. Input Buffer đã bỏ '+op.erase+' ký tự.':
    'TTY ghi '+hex(op.c)+' vào Input Buffer.'+(op.commit?' TTY chốt dòng.':' read() vẫn chờ.')
  if(step===8&&!results.length)note=
    (shown&&op.add?'Ký tự đã hiện. ':'')+'read() vẫn chờ. Chọn Enter rồi Tự chạy để chốt dòng.'
  if(step===8&&results.length)note='read() trả về '+results.map(a=>a.length).join(' rồi ')+' byte. Bước tiếp theo là ttydemo.'
  if(step>8)note=[
    program.text?'ttydemo tạo chuỗi để in bằng printf().':'ttydemo kết thúc. Phím tiếp theo sẽ mở phiên mới.',
    'write() gửi dữ liệu tới fd 1, đầu ra chuẩn của ứng dụng.',
    'consolewrite() chuyển dữ liệu của tty0 cho driver UART.',
    'uartwrite() đợi THR sẵn sàng để ghi từng byte.',
    'UART TX phát '+program.text.length+' byte. Giá trị THR minh họa byte đầu tiên.',
    program.ended?'ttydemo đã in kết quả và thoát. Phím tiếp theo mở phiên mới.':'Chữ xanh lá do ttydemo in. '+(m.echo?'Chữ tím là echo của TTY.':'ECHO vẫn tắt.')
  ][step-9]
  $('flowNote').textContent=note
}
function state(){
  const {s,results,op}=current
  $('capacity').textContent=(s.e-s.r)+' / 128 byte'
  const count=$('cells').clientWidth<510?8:16
  $('cells').style.setProperty('--slots',count)
  html('cells',bufferHTML(s,prior,step,count))
  $('cells').title='Chỉ số ô = chỉ số logic % 128 · Mở rộng để xem toàn bộ'
  html('pointers',['r = '+s.r,'w = '+s.w,'e = '+s.e].map((v,i)=>`<span><code>${v}</code> ${['Đọc','Đã chốt','Đang sửa'][i]}</span>`).join(''))
  echoView()
  const status=results.length?'đã trả về '+results.map(a=>a.length).join(' rồi ')+' byte':step===7&&op.commit?'đã được đánh thức':'đang chờ dữ liệu'
  html('readout','<span><code>read()</code> '+status+'</span>')
  $('readout').className=step>=7&&op.commit?'ready':''
}
const linespec=r=>'L'+r[3]+(r[4]===r[3]?'':'–'+r[4])
function highlight(s){
  let [body,...comment]=s.split('//')
  return esc(body).replaceAll('&#39;',"'").replace(/\b(void|static|if|else|while|for|break|continue|int|return|struct|unsigned|char|case|uint64|uint32|define|uint)\b/g,'<b>$1</b>').replace(/\b([A-Z_]{2,}\w*|0x[\da-fA-F]+L?|\d+)\b/g,'<i>$1</i>')+(comment.length?'<u>//'+esc(comment.join('//'))+'</u>':'')
}
function showcode(i){
  const ref=info.refs[i], [p,a,b,h,j]=ref
  $('openSource').href=base+p+'#L'+h+'-L'+j
  $('openSource').title='Mở '+p+' trên GitHub'
  const lines=sources[p].split('\n')
  html('script',lines.slice(a-1,b).map((line,k)=>`<span class="${k+a>=h&&k+a<=j?'hit':''}"><em>${k+a}</em>${highlight(line)}</span>`).join(''))
  const active=$('script').querySelector('.hit')
  $('script').scrollTop=Math.max(0,active.offsetTop-36)
  $('script').scrollLeft=0
}
function inspect(){
  $('detail').scrollTop=$('codeview').scrollTop=0
  $('explain').setAttribute('aria-pressed',!code)
  $('source').setAttribute('aria-pressed',code)
  $('codeview').hidden=!code
  $('detail').hidden=code
  const ref=info.refs[0]
  if(code){
    html('codeview',`<div class="source-head"><label class="select"><select id="file" aria-label="Đoạn mã liên quan">${info.refs.map((r,i)=>`<option value="${i}">${r[0]} · ${linespec(r)}</option>`).join('')}</select>${icon('down')}</label><a id="openSource" target="_blank" rel="noreferrer" aria-label="Mở trên GitHub">${icon('github',21)}</a></div>
      <div class="codeblock"><pre tabindex="0" id="script"></pre></div><div class="code-caption">${info.note}</div>`)
    const selected=sourceByStep.get(position())
    const index=Math.max(0,info.refs.findIndex(r=>r.join(':')===selected))
    $('file').selectedIndex=index
    showcode(index)
    $('file').onchange=e=>{
      const i=e.target.selectedIndex
      sourceByStep.set(position(),info.refs[i].join(':'))
      showcode(i)
    }
  }else{
    html('detail',`<h2>${info.title}</h2><p>${info.body}</p><div class="data"><div class="data-title">${icon(step===1?'state':step===7?'memory':'chip',17)}${info.label}</div>${info.facts.map(([a,b])=>`<div class="fact"><span>${a}</span><code>${esc(b)}</code></div>`).join('')}</div>
    <button class="linkfile" id="inlinecode">${icon('file',17)}<span>${ref[0]}</span><span>${linespec(ref)}</span></button>`)
    if(step>=9&&current.program.text){
      const preview=document.createElement('div')
      preview.className='outputPreview'
      const title=document.createElement('strong')
      title.textContent='Đầu ra của ttydemo · '+current.program.text.length+' byte'
      const text=document.createElement('code')
      text.textContent=current.program.text.replaceAll('\n','\\n')
      preview.append(title,text)
      $('inlinecode').before(preview)
    }
    $('inlinecode').onclick=()=>{pause();sourceByStep.delete(position());code=true;inspect()}
  }
}
// Center the ink on the key's top face before applying its isometric transform.
const metrics=document.createElement('canvas').getContext('2d')
function keyLabel(letter){
  const label=$('keyLetter')
  const size=letter.length===1?31:letter.length===2?23:17
  label.textContent=letter
  label.setAttribute('font-size',size)
  if(!metrics)return
  metrics.font='750 '+size+'px Inter,sans-serif'
  metrics.textAlign='center'
  const m=metrics.measureText(letter)
  if(!Number.isFinite(m.actualBoundingBoxAscent))return
  label.setAttribute('x',(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2)
  label.setAttribute('y',(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)
}
function render(){
  current=snapshot(prior,byte,mode,step,phase)
  end=step>=8?current.program.end:snapshot(prior,byte,mode,8).program.end
  playback.reset()
  finished=!playing&&step===end&&!queue.length
  info=lesson(current,prior,byte,step)
  all('[data-byte]').forEach(btn=>{
    const selected=+btn.dataset.byte===byte
    btn.classList.toggle('selected',selected)
    btn.setAttribute('aria-pressed',selected)
  })
  $('more').classList.toggle('selected',!!$('morePanel').querySelector('.selected'))
  const letter=({3:'^C',127:'DEL',13:'CR',32:'␣',4:'^D',21:'^U',23:'^W'})[byte]||keyText(byte)
  keyLabel(letter)
  const active=position()
  const output=step>8||phase!=='tty'
  $('nodes').classList.toggle('current',!output)
  $('outputPath').classList.toggle('current',output)
  const hasOutput=step===6&&current.tx.length>0
  const {s}=current
  const pending=bytes(s).map(byteText).join('')
  if(pending)info.values[6]=pending.length>8?'…'+pending.slice(-7):pending
  else info.values[6]='Trống'
  all('.node').forEach((node,i)=>{
    node.classList.toggle('signal',i===1||i===2)
    node.classList.toggle('on',i+1===active)
    node.classList.toggle('echoing',i===5&&hasOutput)
    node.classList.toggle('waiting',i===6&&!current.op.commit)
    node.classList.toggle('past',i+1<step||i===5&&hasOutput&&active!==6)
    node.querySelector('button').setAttribute('aria-pressed',i+1===active)
    node.querySelector('.value').textContent=info.values[i]
  })
  const suffix=hasOutput?['a','b','c'][['tty','tx','display'].indexOf(phase)]:''
  $('counter').textContent='Bước '+String(step).padStart(2,'0')+suffix+' / '+String(end).padStart(2,'0')
  all('#ticks button').forEach((tick,i)=>{tick.hidden=i>=end;tick.classList.toggle('filled',i<step)})
  $('prev').disabled=step<=1
  $('next').disabled=step===end&&!queue.length
  $('announce').textContent='Bước '+step+suffix+' · '+info.title
  showPlay();inspect();state()
  if(playing)followStep()
  animateStep(playback.track,active,current,byte)
  for(const cell of all('#cells [data-change]:not([data-change=""]) .cell')){
    playback.track(cell,{transform:['scale(.82)','scale(1.06)','scale(1)']},0,.4,'ease-out')
  }
}
function showPlay(){
  const [glyph,label]=playing?['pause','Tạm dừng']:finished?['reset','Xem lại']:['play','Tự chạy']
  $('play').title=label
  $('play').setAttribute('aria-label',label)
  html('play',icon(glyph,21))
}
function pause(){
  playback.pause();playing=false;showPlay()
}
function takeQueuedKey(){
  prior=current.s.ended?blank():current.s;byte=queue.shift();seek(1)
  if(queue.length)tell('Còn '+queue.length+' phím chờ')
  else $('notice').hidden=true
}
function advance(){
  if(step===end){
    if(!queue.length){finished=true;pause();return}
    takeQueuedKey()
  }else seek(adjacent(1))
  render()
}
function togglePlay(){
  if(playing){pause();return}
  preview=false;playing=true
  if(finished){seek(1);render()}
  else {showPlay();followStep()}
  playback.start()
}
function jump(k){
  pause()
  if(k>end&&queue.length)takeQueuedKey()
  else seek(typeof k==='number'?Math.max(1,Math.min(end,k)):k)
  if(step>1)preview=false
  render()
  followStep()
  playback.start(true)
}
function tell(text){
  clearTimeout(noticeTimer);$('notice').textContent=text;$('notice').hidden=false
  noticeTimer=setTimeout(()=>$('notice').hidden=true,2400)
}
function key(b,physical=false){
  more(false)
  if(playing||queue.length){
    if(physical && document.activeElement?.matches('button'))document.activeElement.blur()
    if(queue.length>=128){tell('Hàng chờ phím đã đầy');return}
    queue.push(b);tell('Chờ ('+queue.length+') · '+queue.slice(-6).map(keyText).join('  '))
    $('next').disabled=false
    return
  }
  if(!preview){
    const final=step===end?current.s:snapshot(prior,byte,mode,end).s
    prior=final.ended?blank():final
    if(step<end)tell('Đã xử lý xong phím '+keyText(byte))
  }
  preview=false;byte=b;seek(1);render()
  if(!physical)playback.start(true)
  let el=document.querySelector('[data-byte="'+b+'"]')
  if(el){el.classList.remove('tap');void el.offsetWidth;el.classList.add('tap')}
  if(physical){if(document.activeElement?.matches('button'))document.activeElement.blur();togglePlay()}
}
// Lesson examples use a separate simulation. Keep the learner's pending input
// and queued keys for their next visit to the free simulator.
let freeSession
function loadExample(sample,lesson,back){
  const link=$('returnLesson')
  link.hidden=!sample
  if(!sample&&!freeSession)return
  $('notice').hidden=true
  if(sample){
    freeSession??={mode,prior,byte,preview,position:position(),queue:queue.slice(),code}
    const [label,preset,prefix,key,target]=sample
    mode=preset;prior=blank();byte=key;preview=false;code=false
    queue.length=0
    for(const c of prefix)prior=snapshot(prior,c.charCodeAt(0),mode,8).s
    seek(target)
    link.href=back||'#lo-trinh/'+lesson+'/2'
    link.textContent='← Về bài học · '+label
  }else{
    const saved=freeSession
    mode=saved.mode;prior=saved.prior;byte=saved.byte;preview=saved.preview;code=saved.code
    queue.splice(0,queue.length,...saved.queue)
    seek(saved.position)
    freeSession=null
  }
  $('mode').querySelector(`input[value="${mode}"]`).checked=true
  render()
}
function tryDemo(play=true){
  reset()
  if(mode!=='raw'){
    for(const b of [97,98,99])prior=snapshot(prior,b,mode,8).s
    byte=13
  }
  seek(8);preview=false;render()
  if(play)togglePlay()
  else followStep()
}
function reset(){
  pause();more(false);queue.length=0;prior=blank();seek(1);byte=97;preview=true;$('notice').hidden=true;render()
}
function more(show){
  const panel=$('morePanel')
  if(show===!panel.hidden)return
  if(!show&&panel.contains(document.activeElement))$('more').focus({preventScroll:true})
  panel.hidden=!show
  $('more').setAttribute('aria-expanded',show)
  if(show){
    panel.scrollTop=0
    panel.scrollIntoView({block:'nearest',behavior:reduced()?'instant':'smooth'})
  }
}
function dialog(title,body){
  pause();html('modtitle',title);html('modcontent',body);$('modal').showModal()
}
function zoom(){
  const wide=document.body.classList.toggle('zoom')
  for(const el of all('header,#sim>.heading,#sim>.foot,.inspector,.statebox'))el.inert=wide
  $('expand').setAttribute('aria-expanded',wide)
  document.querySelector('.simulator').scrollTop=0
  html('expand',icon(wide?'collapse':'expand'))
  $('expand').title=wide?'Thu nhỏ sơ đồ':'Phóng to sơ đồ'
  $('expand').setAttribute('aria-label',$('expand').title)
  $('expand').focus({preventScroll:true})
}
function navigate(next){
  if($('modal').open)$('modal').close()
  pause();more(false);$('notice').hidden=true
  if(document.body.classList.contains('zoom'))zoom()
  page=next
  all('[data-page]').forEach(b=>{
    const active=b.dataset.page===page
    $(b.dataset.page).hidden=!active
    if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
  })
  window.scrollTo(0,0)
}
function init(){
  all('i[data-icon]').forEach(item=>item.outerHTML=icon(item.dataset.icon))
  html('nodes',definitions+drawings.map((d,i)=>`<div class="node ${['host','hw','hw','hw','os','os','os','us'][i]}"><button data-index="${i+1}" title="Bước ${i+1} · ${names[i]}">${d}<span class="name">${names[i]}</span><span class="value"></span></button>${i<7?'<span class="wire" aria-hidden="true"><span class="packet"></span></span>':''}</div>`).join(''))
  document.querySelector('#nodes [data-index="6"]').parentElement.insertAdjacentHTML('beforeend',
    '<span id="echoLink" aria-hidden="true"><span id="echoLabel"></span><span class="packet"></span></span>')
  html('txChip',drawings[1])
  html('ticks',[...names,...outputNames].map((name,i)=>`<button data-index="${i+1}" aria-label="Bước ${i+1} · ${name}" title="${name}"></button>`).join(''))
  all('[data-index]').forEach(b=>b.onclick=()=>jump(+b.dataset.index))
  all('[data-byte]').forEach(b=>b.onclick=()=>key(+b.dataset.byte))
  $('prev').onclick=()=>jump(adjacent(-1));$('next').onclick=()=>jump(adjacent(1))
  $('tryDemo').onclick=()=>tryDemo(true)
  for(const btn of all('[data-out]'))btn.onclick=()=>{
    if(+btn.dataset.out<=end)return jump(+btn.dataset.out)
    if(end===9)return jump(9)
    dialog('read() đang chờ','<p>Chưa có dữ liệu được chốt nên ứng dụng chưa thể in. Chọn Enter sau khi chạy phím đầu tiên, hoặc chọn “Thử abc + Enter” để xem ví dụ có sẵn.</p>')
  }
  $('play').onclick=togglePlay;$('reset').onclick=reset
  $('speed').onchange=()=>{playback.setSpeed(+$('speed').value);$('speed').blur()}
  html('mode',Object.entries(modes).map(([value,{label}])=>
    `<label><input type="radio" name="ttyMode" value="${value}" ${value===mode?'checked':''}><span>${label}</span></label>`
  ).join(''))
  $('mode').onchange=e=>{mode=e.target.value;reset();tell('Phiên mới · '+modes[mode].label)}
  // Return typing to the simulator after a tap, but keep native arrow navigation.
  $('mode').onclick=e=>{if(e.detail&&e.target.matches('input'))e.target.blur()}
  $('explain').onclick=()=>{code=false;inspect()}
  $('source').onclick=()=>{code=true;inspect()}
  $('more').onclick=()=>more($('morePanel').hidden)
  $('scope').onclick=()=>dialog('Phạm vi mô phỏng',scope)
  $('close').onclick=()=>$('modal').close()
  $('modal').onclick=e=>{if(e.target===$('modal')&&!(e.clientX>e.target.getBoundingClientRect().left&&e.clientX<e.target.getBoundingClientRect().right&&e.clientY>e.target.getBoundingClientRect().top&&e.clientY<e.target.getBoundingClientRect().bottom))$('modal').close()}
  $('expand').onclick=zoom
  $('openBuffer').onclick=()=>{
    const {s}=current
    dialog('Input Buffer · 128 byte',`<p>Input Buffer là một Ring Buffer gồm 128 ô, đánh số từ 0 đến 127 theo từng hàng. Dùng phần dư khi chia chỉ số cho 128 để tìm ô tương ứng. Các ô đã đọc hoặc đã xóa được hiển thị trống.</p><div class="cells full">${bufferHTML(s,prior,step)}</div><div class="pointers">${$('pointers').innerHTML}</div><p>Đọc được (xanh) · <code>${esc(display(bytes(s,s.r,s.w)))||'∅'}</code></p><p>Đang sửa (tím) · <code>${esc(display(bytes(s,s.w,s.e)))||'∅'}</code></p><p>Vị trí tiếp theo để đọc là ô <code>${s.r%128}</code>. Vị trí thêm byte tiếp theo là ô <code>${s.e%128}</code>.</p>`)
  }
  const seeOutput=target=>{
    if(current.tx.length)return jump(target)
    const why=current.m.echo?'Chưa có ký tự trong phần đang sửa nên thao tác xóa không phát byte nào.':
      current.m.canon?'No-Echo vẫn giữ dữ liệu trong Input Buffer để giao cho read() khi chốt dòng.':'Raw giao byte trực tiếp cho ứng dụng. ttydemo dùng printf() để in mã phím sau khi đọc.'
    dialog('Không gửi echo',`<p>${why}</p><p>Trong lượt này, kernel không ghi echo vào THR. Chọn Cooked rồi thử phím A để xem nhánh phát.</p>`)
  }
  $('consNode').onclick=()=>seeOutput(6)
  $('syncNode').onclick=()=>seeOutput('tx')
  const appPath=()=>end===14&&(step>=8||!current.tx.length)
  $('txNode').onclick=()=>appPath()?jump(13):seeOutput('tx')
  $('displayNode').onclick=()=>appPath()?jump(14):seeOutput('display')
  $('openHistory').onclick=$('openTTY').onclick=()=>{
    const {s}=current
    dialog('Terminal · tty0',`<p>Tím là echo của kernel. Xanh lá là đầu ra của ttydemo. Cả hai cùng đi qua UART TX.</p><div class="screen large">${terminalHTML(s)}</div><h3>Kết quả của read()</h3><p>${s.reads.length?'Tối đa 40 lần trả về gần nhất, từ mới đến cũ.':'Chưa có dữ liệu trả về.'}</p>${s.reads.slice().reverse().map(a=>`<div class="history"><span>${a.length} byte</span><code>${esc(display(a))||'EOF'}</code></div>`).join('')}`)
  }
  document.addEventListener('click',e=>{if(!e.target.closest('#morePanel, #more'))more(false)})
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||page!=='sim'||e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return
    if(e.key==='Escape'){if(!$('morePanel').hidden)more(false);else if(document.body.classList.contains('zoom'))zoom();else pause();return}
    if(e.target.closest('select,input,textarea,pre'))return
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();jump(adjacent(e.key==='ArrowRight'?1:-1));return}
    if(e.target.closest('button,a')&&[' ','Enter'].includes(e.key)&&e.target.matches(':focus-visible'))return
    const b=({Enter:13,Backspace:127})[e.key]??(e.key.length===1?e.key.charCodeAt(0):0)
    if(b===13||b>=32&&b<=127){e.preventDefault();if(!e.repeat)key(b,true)}
  })
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)playback.pause()
    else if(playing)playback.start()
  })
  new ResizeObserver(()=>{
    const cells=$('cells')
    if(!$('sim').hidden&&+cells.style.getPropertyValue('--slots')!==(cells.clientWidth<510?8:16))state()
  }).observe($('cells'))
  render()
  document.fonts.ready.then(()=>keyLabel($('keyLetter').textContent))
  initStudy({navigate,jump,highlight,tryDemo,loadExample,getSample:()=>({byte,mode,prior,step})})
}
init()
