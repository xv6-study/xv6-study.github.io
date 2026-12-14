import {enter,reveal} from './ui-motion.js'
import {blank,hex,snapshot,byteText,echoBytes} from './model.js'
import {esc} from './steps.js'
import {revision,sources} from './sources.js'
import {base} from './learn.js'
import {repoPath} from './paths.js'
import {icon} from './icons.js'

export const groups=[
 {id:'uart',label:'UART Registers',kind:'UART · MMIO 8 bit',title:'Nhận và phát byte',rows:uartRegisters},
 {id:'plic',label:'PLIC Registers',kind:'PLIC · MMIO 32 bit',title:'Phân phối ngắt thiết bị',rows:plicRegisters},
 {id:'csr',label:'RISC-V CPU Registers (CSR)',kind:'CPU · CSR 64 bit',title:'Điều khiển và trạng thái trap',rows:cpuRegisters},
 {id:'gpr',label:'System Call Registers (GPR)',kind:'CPU · GPR 64 bit',title:'Gọi và nhận kết quả read()',rows:syscallRegisters}
]

// Simulation steps and old numeric bookmarks point to the same register.
export const registerTargets=['gpr/a7','uart/rhr','plic/plic_pending','csr/scause','uart/lsr','uart/thr','plic/plic_sclaim','gpr/a0']
const ref=file=>(a,b,h=a)=>[repoPath(file),a,b,h]
const u=ref('uart.c'),p=ref('plic.c'),t=ref('trap.c'),c=ref('console.c')
const sys=ref('syscall.c'),mem=ref('memlayout.h'),tramp=ref('trampoline.S'),call=ref('sysfile.c')
const offset=mem(20,26,21),flags=u(25,39,38)
const row=(name,value,where,title,detail,refs,bits=null)=>({name,value,where,title,detail,refs,bits})
const octet=(n,...active)=>Array.from({length:8},(_,i)=>[7-i,(n>>(7-i))&1,!active.length||active.includes(7-i)])

function uartRegisters({byte,op,m}){
 const sent=echoBytes(m,op).length>0
 const sequence=!sent?'Không ghi':op.erase?'08 20 08 × '+op.erase:hex(op.c)
 const echo=!m.canon?c(317,324,319):op.add?c(353,363,358):c(247,252,251)
 return [
  row('RHR',hex(byte),'0x10000000 · đọc','Receive Holding Register',
   'Khi DLAB = 0, uartgetc() đọc RHR để lấy byte đầu FIFO nhận. Trong ví dụ chỉ có một byte, nên FIFO rỗng sau lần đọc này. Ghi cùng địa chỉ sẽ truy cập THR.',
   [u(124,133,129),u(14,26,25),offset],octet(byte)),
  row('THR',sequence,'0x10000000 · ghi','Transmit Holding Register',
   !sent?'TTY không gửi echo cho thao tác này. Khi cần gửi, uartputc_sync() đợi LSR[5] rồi ghi byte vào THR.':
   op.erase?'Để xóa một ký tự, consputc() gửi ba byte qua THR. 0x08 lùi con trỏ, 0x20 ghi khoảng trắng và 0x08 lùi lần nữa.':
   'uartputc_sync() đợi LSR[5] rồi ghi byte vào THR. '+(byte===13?'TTY đổi CR (0x0D) thành LF (0x0A) trước khi echo.':'Đây là byte echo do kernel gửi ra terminal.'),
   [u(113,118,116),c(25,36,op.erase?30:34),echo],sent&&!op.erase?octet(op.c):null),
  row('LSR','RX 1 → 0','0x10000005 · bit 0 và 5','Line Status Register',
   'Lưới bit mô tả lúc có dữ liệu. LSR[0] (RX_READY) bằng 1 trước khi đọc RHR và về 0 khi FIFO rỗng. LSR[5] (TX_IDLE) báo THR sẵn sàng nhận byte.'+(sent?' Driver chờ bit 5 bằng 1 trước mỗi lần ghi echo.':'')+' Dấu ? chỉ bit chưa biết tại thời điểm nhận.',
   [u(124,133,128),flags,u(113,117,114),u(148,155,150)],Array.from({length:8},(_,i)=>[7-i,i===7?1:'?',i===7])),
  row('ISR','Đã đọc','0x10000002 · đọc','Interrupt Status Register',
   'uartintr() đọc ISR để xác nhận ngắt bên trong UART rồi kiểm tra LSR. Driver đọc byte từ RHR. Mô hình không giả định giá trị cụ thể của ISR.',
   [u(138,154,141),u(30,39,33)]),
  row('IER','0x03','0x10000001 · DLAB = 0','Interrupt Enable Register',
   'uartinit() bật ngắt nhận (bit 0) và ngắt truyền (bit 1). IER cho phép báo ngắt. LSR cho biết dữ liệu đang sẵn sàng hay chưa.',
   [u(63,72,71),u(25,30,28)],octet(3,0,1)),
  row('FCR','Ghi 0x07','0x10000002 · ghi','FIFO Control Register',
   'Khi khởi tạo, driver ghi 0x07 để bật FIFO và xóa hai hàng đợi. Đây là giá trị ghi lúc khởi động. Đọc offset 2 sẽ truy cập ISR.',
   [u(63,71,68),u(30,36,30)],octet(7,0,1,2)),
  row('LCR','0x03','0x10000003 · bit 7','Line Control Register',
   'uartinit() đặt DLAB = 1 để ghi bộ chia tốc độ qua offset 0 và 1. Sau đó driver ghi 0x03 để chọn 8 bit dữ liệu và đưa DLAB về 0.',
   [u(51,65,65),u(34,39,36)],octet(3,7))
 ]
}
function plicRegisters(){
 return [
  row('PLIC_PENDING','Bit 10 · 1 → 0','0x0C001000 · bit 10','Yêu cầu đang chờ',
   'Bit 10 trong PLIC_PENDING bật khi UART0 yêu cầu ngắt và tắt khi hart nhận ID 10 qua claim. Lưới minh họa trước khi claim. xv6 đọc PLIC_SCLAIM để nhận ID, không đọc trực tiếp bit pending.',
   [mem(32,38,35),t(197,206,203)],[['31…11','?',false],[10,1,true],['9…0','?',false]]),
  row('PLIC_PRIORITY','IRQ 10 · 1','0x0C000028 · nguồn 10','Ưu tiên của UART0',
   'Mỗi nguồn có một ô 4 byte. Với ID 10, địa chỉ là 0x0C000000 + 10 × 4. plicinit() đặt mức ưu tiên 1 cho cả UART và VirtIO.',
   [p(11,17,15),mem(32,38,34),mem(20,26,22)]),
  row('PLIC_SENABLE','0x00000402','0x0C002080 · hart 0','Cho phép nguồn ngắt',
   'plicinithart() bật bit 10 cho UART và bit 1 cho VirtIO. Phép OR giữa 0x400 và 0x002 tạo ra 0x402. Kernel ghi cấu hình này trước khi gõ phím.',
   [p(19,30,26),mem(32,38,36),mem(20,26,22)],[['31…11',0,false],[10,1,true],['9…2',0,false],[1,1,true],[0,0,false]]),
  row('PLIC_SPRIORITY','0','0x0C201000 · hart 0','Ngưỡng nhận ngắt',
   'PLIC_SPRIORITY(hart) đặt ngưỡng S-mode của hart. UART0 đã được bật và có ưu tiên 1 lớn hơn ngưỡng 0 nên đủ điều kiện báo ngắt.',
   [p(19,30,29),mem(32,38,37)]),
  row('PLIC_SCLAIM','Đọc 10 · Ghi 10','0x0C201004 · hart 0','Claim và complete',
   'plic_claim() đọc ID 10 và xóa trạng thái chờ của UART0. Sau khi uartintr() xử lý xong, plic_complete(10) ghi lại ID vào cùng địa chỉ để PLIC có thể nhận yêu cầu mới từ nguồn này.',
   [p(32,39,37),p(41,47,46),t(202,218,217),mem(32,38,38)])
 ]
}
function cpuRegisters(){
 return [
  row('scause','0x8000000000000009','Supervisor cause','External Interrupt hay System Call?',
   'Với ngắt ngoài ở S-mode, bit 63 bằng 1 và mã nguyên nhân là 9. devintr() phải hỏi PLIC mới biết nguồn là UART0. Khi ứng dụng gọi read() bằng ecall từ U-mode, bit 63 bằng 0 và scause bằng 8.',
   [t(195,206,199),t(52,68,54)],[[63,1,true],['62…4',0,false],[3,1,true],[2,0,true],[1,0,true],[0,1,true]]),
  row('sepc','PC bị ngắt','Supervisor exception PC','Địa chỉ tiếp tục thực thi',
   'kerneltrap() lưu rồi khôi phục sepc để tiếp tục công việc bị ngắt. Riêng với ecall, usertrap() cộng 4 vào PC đã lưu trong trapframe. prepare_return() nạp lại sepc để sret trở về lệnh sau ecall.',
   [t(141,156,147),t(165,171,169),t(51,68,62),t(135,139,138),tramp(148,153,153)]),
  row('stvec','kernelvec','Supervisor trap vector','Điểm vào xử lý trap',
   'Khi chạy kernel, xv6 đặt stvec trỏ tới kernelvec. Trước khi trở về U-mode, xv6 đổi sang uservec trong trampoline. Địa chỉ cụ thể phụ thuộc bản biên dịch.',
   [t(24,30,29),t(115,120,119),ref('kernelvec.S')(31,41,38)]),
  row('sie','SEIE = 1','Supervisor interrupt enable','Cho phép ngắt ngoài',
   'start() bật bit SEIE trong sie để hart nhận ngắt ngoài ở S-mode. PLIC chọn nguồn ngắt, còn sie thuộc CPU và cho phép từng loại ngắt.',
   [ref('start.c')(27,34,33),t(195,206,199)]),
  row('sstatus','SIE 1 → 0','Supervisor status','Cho phép ngắt khi chạy kernel',
   'Trong ví dụ, SIE bằng 1 trước ngắt. Khi vào trap, CPU xóa SIE và ghi chế độ trước đó vào SPP. kerneltrap() kiểm tra SPP và trạng thái ngắt. Trước khi trở về user, prepare_return() xóa SPP và đặt SPIE.',
   [t(147,156,153),t(165,171,170),t(129,139,135)])
 ]
}
function syscallRegisters({m,results}){
 const out=results.map(a=>a.length).join(' rồi ')
 const demo=!m.canon?59:m.echo?32:48
 return [
  row('a7','5','Số hiệu syscall','SYS_read',
   'Đoạn mã do usys.pl sinh nạp SYS_read vào a7 rồi chạy ecall. Kernel đọc bản sao a7 trong trapframe để chọn hàm xử lý số 5.',
   [ref('user/usys.pl')(19,28,19),ref('syscall.h')(2,10,6),sys(148,159,154),tramp(49,55,55)]),
  row('a0',out||'Chưa trả','Khi gọi · fd = 0','Đối số đầu tiên và giá trị trả về',
   'Khi gọi, a0 chứa fd 0 (stdin). '+(!out?'Tiến trình còn chờ dữ liệu. Chưa có kết quả trả về. Giá trị trả về 0 sẽ biểu thị EOF trong ví dụ này.':
    results.length>1&&results[1].length?'Dòng đầy 128 byte. ttydemo đọc 127 byte trước rồi lấy byte còn lại ở lần kế tiếp.':results.length>1?'Ctrl+D theo sau dữ liệu. Lần đọc đầu trả số byte đã chép, lần kế tiếp trả 0 khi gặp EOF.':
    out==='0'?'Ctrl+D ở đầu dòng tạo EOF nên read() trả 0.':
    'syscall() ghi số byte đã chép ('+out+') vào trapframe->a0. Trampoline khôi phục a0 trước khi trở về User Space.'),
   [out?sys(148,159,158):c(147,166,162),sys(34,45,40),call(68,80,77),c(169,197,results.length>1||out==='0'?171:196),tramp(148,153,149)]),
  row('a1','buf','Đối số 2 · địa chỉ','User Buffer',
   'a1 chứa địa chỉ của User Buffer trong User Space. sys_read() lấy con trỏ qua argaddr(1, &p). Khi có dữ liệu, consoleread() dùng either_copyout() để chép từng byte tới đó.',
   [call(68,80,75),sys(34,45,42),c(169,194,182)]),
  row('a2',String(m.count),'Đối số 3 · số byte tối đa','Giới hạn cho một lần đọc',
   'sys_read() lấy n qua argint(2, &n). '+(!m.canon?'Ở Raw, ứng dụng mẫu đọc từng byte như ttydemo raw.':
   'Trong ttydemo, '+(m.echo?'cooked chỉ yêu cầu 127 byte để dành một ô cho ký tự kết thúc chuỗi.':'noecho dùng User Buffer 64 byte.'))+' Số byte thực đọc được trả qua a0.',
   [call(68,80,76),sys(34,45,44),ref('user/ttydemo.c')(demo-5,demo+3,demo)])
 ]
}

export function registerGroup(id,byte,prior,mode,step=1){
 const group=groups.find(g=>g.id===id) || groups[0]
 const {op,m,results,program}=snapshot(prior,byte,mode,8)
 const summary={
  uart:'UART0 nhận “'+byteText(byte)+'” ('+hex(byte)+'). Driver đọc dữ liệu, kiểm tra trạng thái và cấu hình thiết bị qua MMIO.',
  plic:'PLIC báo ngắt ngoài cho hart 0. Kernel đọc ID 10 để nhận diện UART0. Byte '+hex(byte)+' vẫn nằm ở UART khi ngắt được báo.',
  csr:'Các CSR của mỗi hart điều khiển ngắt và lưu thông tin trap. Ví dụ xét ngắt ngoài khi CPU đang chạy kernel.',
  gpr:'Ứng dụng dùng các thanh ghi đa dụng của CPU để gọi read(0, buf, '+m.count+'). '+(results.length?'Kết quả trả về qua a0.':'Tiến trình đang chờ dữ liệu.')
 }
 let rows=group.rows({byte,op,m,results})
 if(step>=10&&program.text){
  const first=program.text.charCodeAt(0),length=program.chunks[0].length
  summary.gpr='Lần gọi write(1, obuf, '+length+') đầu tiên của ttydemo. Đây là giá trị lúc vào system call.'
  const flush=ref('user/printf.c')(9,21,19)
  if(group.id==='gpr')rows=[
   row('a7','16','Số hiệu syscall','SYS_write','Stub write nạp số hiệu SYS_write trước khi thực hiện ecall.',[ref('syscall.h')(12,20,17),ref('user/usys.pl')(14,30,29)]),
   row('a0','1','Đối số đầu tiên','Đầu ra chuẩn','fd 1 trỏ đến console của tty0 trong mô hình. Khi trở về, a0 nhận kết quả của write().',[flush,call(82,95,91)]),
   row('a1','obuf','Đối số thứ hai','Địa chỉ nguồn','Địa chỉ vùng nhớ chứa chuỗi mà printf đã chuẩn bị trong user space.',[flush,call(82,95,89)]),
   row('a2',String(length),'Đối số thứ ba','Số byte cần ghi','Buffer của printf có 128 byte. Một phản hồi dài có thể cần nhiều lần write().',[flush,call(82,95,90)])
  ]
  if(group.id==='uart'){
   summary.uart='Lượt nhận phím và lượt phát đầu ra ứng dụng. THR hiển thị byte đầu của chuỗi '+program.text.length+' byte.'
   rows[1]=row('THR',hex(first),'0x10000000 · ghi','Transmit Holding Register','uartwrite() chờ LSR[5] rồi gửi lần lượt từng byte do ứng dụng in. Lưới bit mô tả byte đầu tiên.',[u(80,96,88),c(93,106,103)],octet(first))
  }
 }
 return {...group,title:group.id==='gpr'&&step>=10&&program.text?'Gọi write() từ ttydemo':group.title,summary:summary[group.id],rows}
}

// Reuse the row definitions so new registers also appear in glossary search.
export const registerIndex=new Map(groups.flatMap(({id})=>
 registerGroup(id,97,blank(),'cooked').rows.map(({name})=>[name.toLowerCase(),id])
))

// Read the current simulation without mutating its queue or input buffer.
export function registerLab(getSample,highlight){
 const get=id=>document.getElementById(id)
 const host=get('registers')
 let groupIndex,index,view,sample,mode,byte,prior
 const options=(items,value)=>items.map(([n,text])=>`<option value="${n}" ${n===value?'selected':''}>${esc(text)}</option>`).join('')
 function showSource(i){
  const [path,a,b,h]=view.rows[index].refs[i]
  const text=sources[path].split('\n').slice(a-1,b)
  get('regPath').textContent=path
  get('regGit').href=base+path+'#L'+a+'-L'+b
  const pre=get('regSource')
  pre.innerHTML=text.map((line,j)=>`<span class="${a+j===h?'hit':''}"><em>${a+j}</em>${highlight(line)}</span>`).join('')
  pre.scrollTop=Math.max(0,pre.querySelector('.hit').offsetTop-40)
 }
 function focusRegister(i){
  index=i
  const r=view.rows[i]
  host.dataset.target=view.id+'/'+r.name.toLowerCase()
  host.querySelectorAll('[data-reg]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.reg)===i))
  const bits=r.bits?`<div class="bitgrid" aria-label="Vị trí bit và giá trị">${r.bits.map(([n,v,on])=>`<div class="${on?'lit':''}"><span>${n}</span><strong>${v}</strong></div>`).join('')}</div>`:''
  get('regInspector').innerHTML=`<div class="regname"><h2>${esc(r.name)}</h2><code>${esc(r.value)}</code></div>
   <div class="regmeta"><span>${view.kind}</span><span>${esc(r.where)}</span></div>
   ${bits}<h3>${esc(r.title)}</h3><p>${esc(r.detail)}</p>
   <div class="refPath" id="regPath"></div><div class="source-head"><label class="select"><select id="regFile" aria-label="Mã nguồn liên quan đến Register">${options(r.refs.map(([p,a,b],k)=>[k,p.split('/').pop()+' · L'+a+'–'+b]),0)}</select>${icon('down')}</label>
   <a id="regGit" target="_blank" rel="noreferrer" aria-label="Mở mã trên GitHub" title="Mở mã trên GitHub">${icon('github',21)}</a></div>
   <pre id="regSource" tabindex="0" aria-label="Mã nguồn dự án"></pre>`
  showSource(0)
  get('regFile').onchange=e=>showSource(+e.target.value)
 }
 function render(selected){
  view=registerGroup(groups[groupIndex].id,byte,prior,mode,byte===sample.byte&&mode===sample.mode?sample.step:1)
  get('regBack').disabled=groupIndex===0
  get('regNext').disabled=groupIndex===groups.length-1
  host.querySelectorAll('[data-group]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.group===view.id))
  get('regGroup').textContent='Nhóm '+(groupIndex+1)+' / '+groups.length
  get('regEvent').innerHTML=`<h2>${esc(view.title)}</h2><p>${esc(view.summary)}</p>`
  get('regList').innerHTML=view.rows.map((r,i)=>`<button data-reg="${i}"><span>${esc(r.name)}</span><code>${esc(r.value)}</code></button>`).join('')
  get('regByte').textContent=hex(byte)
  const pos=view.rows.findIndex(r=>r.name.toLowerCase()===selected)
  focusRegister(Math.max(0,pos))
 }
 function move(n){
  groupIndex=n
  history.replaceState(null,'','#thanh-ghi/'+groups[n].id)
  render()
  enter(get('regEvent'))
  reveal(get('regEvent'),210,host.closest('details').querySelector('summary').offsetHeight)
 }
 const handy=(id,label,opts)=>`<label class="select"><select id="${id}" aria-label="${label}">${opts}</select>${icon('down')}</label>`
 return function open(id,focus){
  sample=getSample()
  byte=sample.byte
  mode=sample.mode
  prior=sample.prior
  if(/^[1-8]$/.test(id)) [id,focus]=registerTargets[Number(id)-1].split('/')
  groupIndex=Math.max(0,groups.findIndex(g=>g.id===id))
  const keys=[[97,'a'],[98,'b'],[13,'Enter'],[127,'Backspace'],[4,'Ctrl+D']]
  if(!keys.some(([v])=>v===byte))keys.push([byte,byteText(byte)])
  host.innerHTML=`
   <div class="heading studyhead"><h2>Tra cứu Registers</h2>
    <div class="regcontrols"><span>Phím</span>${handy('regKey','Phím mẫu',options(keys,byte))}
    <code id="regByte"></code>${handy('regMode','Chế độ TTY',options([['cooked','Cooked'],['raw','Raw'],['noecho','No-Echo']],mode))}</div></div>
   <div class="reggroups" role="group" aria-label="Nhóm Registers">${groups.map(({id,label},i)=>`<button data-group="${id}"><small>0${i+1}</small>${label}</button>`).join('')}</div>
   <div class="reggrid">
    <section class="box regpanel"><div class="reggroupbar"><span class="meta" id="regGroup"></span><button id="regBack" aria-label="Nhóm trước">${icon('prev',16)}</button><button id="regNext" aria-label="Nhóm tiếp">${icon('next',16)}</button></div>
     <div id="regEvent" aria-live="polite"></div><div id="regList"></div>
    </section>
    <article class="box regpanel" id="regInspector"></article>
   </div>
   <div class="regnote"><span>Mô hình minh họa · xv6-riscv · ${revision.slice(0,7)}</span><a href="#mo-phong">${icon('pulse',16)}Mô phỏng phím</a></div>
   <details class="box regguide"><summary>Đồ án cần hiểu Registers đến mức nào?${icon('down')}</summary>
    <p>Hãy bắt đầu với RHR, LSR[0], PLIC_SCLAIM và scause. Với mỗi tên, hãy trả lời ba câu hỏi. Nó nằm ở đâu? Ai đọc hay ghi? Sau thao tác đó, trạng thái nào thay đổi?</p>
    <p><b>Thiết bị · MMIO.</b> Thanh ghi là nơi phần cứng cung cấp dữ liệu, trạng thái hoặc cấu hình. QEMU mô phỏng UART và PLIC. Kernel dùng địa chỉ ánh xạ để giao tiếp với chúng. Chẳng hạn, UART0 + 5 bằng 0x10000005. Đọc địa chỉ này lấy LSR. Biểu thức <code>ReadReg(LSR) &amp; 1</code> kiểm tra bit 0 của giá trị đã đọc.</p>
    <p><b>CPU · CSR và GPR.</b> scause, sepc, stvec là thanh ghi điều khiển và trạng thái. a0, a1, a2, a7 là thanh ghi đa dụng mang đối số, kết quả và số hiệu syscall theo quy ước của xv6. Bản sao trong trapframe được lưu trong RAM.</p>
    <p><b>TTY · RAM.</b> console.c tổ chức buf, r, w, e và lflag trong struct tty. Các trường này do phần mềm quản lý. Với phần TTY, hãy ưu tiên hiểu thao tác đọc, mặt nạ bit và luồng điều khiển. Bạn có thể tra địa chỉ trong memlayout.h khi cần.</p>
    <p><b>Cách thử.</b> Chọn a ở Cooked, mở nhóm System Call Registers, chọn a0 rồi đổi sang Raw. Mỗi lần thử dùng một phím trên trạng thái Input Buffer trước khi nhận phím đang mô phỏng. Các chế độ khác dùng Input Buffer trống. Các thay đổi ở đây không ghi vào phiên mô phỏng. Giá trị được suy ra từ mã và giả định một byte đến, không đo trực tiếp trên QEMU.</p>
    <p><a href="https://docs.riscv.org/reference/isa/v20240411/_attachments/riscv-privileged.pdf#page=102" target="_blank" rel="noreferrer">RISC-V Supervisor ISA</a><a href="https://docs.riscv.org/reference/plic/plic-claims.html" target="_blank" rel="noreferrer">PLIC claim</a></p>
   </details>
   <details class="box regguide"><summary>Tự kiểm tra · 0x61, 10, 9 và 5 khác nhau thế nào?${icon('down')}</summary>
   <p>Với phím a, RHR cho byte <code>0x61</code>. PLIC trả ID <code>10</code> của UART0. Trong scause, mã <code>9</code> đi cùng bit ngắt bằng 1 để báo ngắt ngoài S-mode. Trước khi gõ phím, chương trình đặt số hiệu SYS_read là <code>5</code> vào a7 và chạy ecall, gây trap với scause bằng <code>8</code>.</p></details>`
  function refresh(){
   const row=view.rows[index]
   const ref=row.refs[get('regFile').selectedIndex].join(':')
   render(row.name.toLowerCase())
   const i=view.rows[index].refs.findIndex(r=>r.join(':')===ref)
   if(i>0){get('regFile').selectedIndex=i;showSource(i)}
  }
  get('regKey').onchange=e=>{byte=+e.target.value;refresh()}
  get('regMode').onchange=e=>{mode=e.target.value;prior=mode===sample.mode?sample.prior:blank();refresh()}
  get('regBack').onclick=()=>move(groupIndex-1)
  get('regNext').onclick=()=>move(groupIndex+1)
  host.onclick=e=>{
   const btn=e.target.closest('button')
   if(btn?.dataset.group)move(groups.findIndex(g=>g.id===btn.dataset.group))
   if(btn?.dataset.reg){
    focusRegister(+btn.dataset.reg)
    const panel=get('regInspector')
    enter(panel)
    if(matchMedia('(max-width:890px)').matches)
     reveal(panel,270,host.closest('details').querySelector('summary').offsetHeight)
    history.replaceState(null,'','#thanh-ghi/'+host.dataset.target)
   }
  }
  render(focus)
 }
}
