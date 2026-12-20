import {buildStages} from './curriculum.js'
import {guides} from './course-data.js'
import {blocks} from './blocks-data.js'
import {base} from './learn.js'
import {revision} from './sources.js'
import {reading,reportFile,reportSource,versions} from './report.js'
export const lessons=[
 {
  "title": "Từ Interrupt đến Shell",
  "sub": "Hardware Interrupt và System Call",
  "body": "Đọc các thanh ghi `RHR`, `LSR`, `PLIC_SCLAIM` và `scause`. Lần theo một byte từ UART đến `consoleintr()`. Xác định lúc PLIC báo ngắt, lúc `uartintr()` lấy byte và lúc `consoleread()` chép dữ liệu cho bên gọi.",
  "q": "Kể lại đường đi của phím `a` đến `read()` của shell. Khi nào xảy ra External Interrupt? Khi nào ứng dụng gọi System Call?",
  "check": "Chạy `ttydemo raw`, gõ `a` rồi nhấn `q` để thoát. Đối chiếu mã 97 với đường đi của byte và vẽ lại hai đường thực thi. Đánh dấu nơi UART giữ byte, nơi PLIC cung cấp ID và nơi tiến trình đang chờ dữ liệu.",
  "read": ["3.1 · Hình 3.1", "4.1", "3.5"],
  "demo": "5.2 · Hình 5.6",
  "test": "Câu 6, 17",
  "loc": "kien-truc/drivers",
  "more": "user-space/edit",
  "step": 1
 },
 {
  "title": "struct tty và Input Buffer",
  "sub": "Các chỉ số r, w, e",
  "body": "Phân biệt `buf`, `r`, `w`, `e`, `lflag` và `fgpgid`. Với Cooked, phần `[r, w)` đã chốt và phần `[w, e)` còn sửa được. Tại dấu nhắc, shell dùng Raw và tự sửa dòng trong `readline()`.",
  "q": "Trong `ttydemo cooked`, gõ `ls` khi Input Buffer đang trống và chưa nhấn Enter. `r`, `w`, `e` bằng bao nhiêu? Tại sao kết quả khác khi gõ tại dấu nhắc shell?",
  "check": "Chạy `ttydemo cooked`. Gõ `ls`, nhấn Ctrl+U, gõ `cat` rồi nhấn Enter. Lập bảng `r`, `w`, `e` từ trạng thái rỗng cho từng thao tác và sau khi ứng dụng đọc xong. Đối chiếu với mô phỏng.",
  "read": ["3.4", "2.1"],
  "demo": "5.2 · Hình 5.6",
  "test": "Câu 20",
  "loc": "tty/input",
  "more": "tty/struct",
  "step": 7
 },
 {
  "title": "consoleintr() và xử lý phím",
  "sub": "Line Discipline trong Interrupt Handler",
  "body": "Theo thứ tự xử lý Ctrl+T và Ctrl+P, sau đó đến `ISIG`, rồi mới đến Raw hoặc Cooked. Tìm ba điều kiện chốt dòng ở Cooked.",
  "q": "Vì sao Interrupt Handler không được ngủ? Ctrl+C đi đâu nếu `TTY_RAW = 0`? Nếu chỉ tắt `ICANON` và giữ `ISIG` thì sao?",
  "check": "Dự đoán rồi thử Backspace, Ctrl+U và Ctrl+W trong `ttydemo cooked`. Trong `ttydemo raw`, thử Ctrl+C để xem byte 3 rồi gõ `q` để thoát.",
  "read": ["3.4 · Bảng 3.4", "4.1"],
  "demo": "5.2 · Hình 5.6",
  "test": "Câu 6, 23, 25",
  "loc": "tty/discipline",
  "more": "tty/flags",
  "step": 6
 },
 {
  "title": "consoleread() và quyền đọc",
  "sub": "Chờ dữ liệu và SIGTTIN",
  "body": "Tách kiểm tra quyền đọc khỏi kiểm tra dữ liệu. Lần theo `SIGTTIN`, `stopcheck()`, `sleep_prepare()` và `sleep()`. Xét Ctrl+D khi chưa đọc và khi đã đọc một phần.",
  "q": "Sau khi chạy `cat &`, vì sao `jobs` báo “Stopped (tty input)”? Điều gì thay đổi khi chạy `fg`?",
  "check": "Chạy `cat &`, `jobs`, `fg`, gõ một dòng và nhấn Enter. Nhấn Ctrl+D ở đầu dòng mới để thoát.",
  "read": ["4.4", "2.2", "4.5"],
  "demo": "5.2 · Hình 5.5",
  "test": "Câu 4, 21, 22",
  "loc": "tty/reader",
  "more": "tty/fg",
  "step": 8
 },
 {
  "title": "Ghi ra màn hình",
  "sub": "Ghi từ tiến trình và echo",
  "body": "Đối chiếu đường `consolewrite()` gọi `uartwrite()` với đường `consputc()` gọi `uartputc_sync()`. Tìm nhánh ghi vào `obuf` khi terminal bị ẩn.",
  "q": "Vì sao `consolewrite()` có thể ngủ còn đường echo trong ngắt phải chờ bận?",
  "check": "Chạy `echo abc`. Sau đó chạy `ttydemo cooked` rồi gõ `a` mà chưa nhấn Enter. So sánh hai nguồn tạo Output. Xác định ngữ cảnh, khóa đang giữ và chỗ được phép ngủ.",
  "read": ["3.4", "3.1 · Hình 3.1", "4.8"],
  "demo": "5.2 · Hình 5.6",
  "test": "Câu 31",
  "loc": "tty/writer",
  "more": "tty/echo",
  "step": 0
 },
 {
  "title": "ioctl và các chế độ TTY",
  "sub": "TCSETS và TIOCSPGRP",
  "body": "Theo `tcsetattr()` qua `ioctl()`, `sys_ioctl()`, `fileioctl()` và `devsw[CONSOLE]` đến `consoleioctl()`. So sánh `TCSETS` khi tắt `ICANON` và `TIOCSPGRP`.",
  "q": "Khi chạy `ttydemo raw` rồi gõ `a`, đoạn mã nào giúp chương trình hiện ngay `key 'a' = 97`?",
  "check": "Dự đoán rồi thử `ttydemo cooked`, `ttydemo noecho` và `ttydemo raw`. Giải thích từng khác biệt bằng `ECHO`, `ICANON` và `ISIG`.",
  "read": ["2.1", "3.4", "4.5"],
  "demo": "5.2 · Hình 5.6",
  "test": "Câu 1, 17, 24",
  "loc": "tty/ioctl",
  "more": "user-space/ulib",
  "step": 6
 },
 {
  "title": "Hai terminal ảo",
  "sub": "Một UART, hai shell",
  "body": "Tìm nơi `init` tạo thiết bị, mở các fd và khởi chạy hai shell. Phân biệt `minor` với `cons.active`. Đọc `switchtty()` để thấy vai trò riêng của `obuf` và `line`.",
  "q": "Vì sao một UART phục vụ được hai terminal? Khi nào một phần đầu ra bị mất?",
  "check": "Nhấn Ctrl+T sang tty1, chạy `counter`, về tty0 rồi chờ một lúc. Chuyển lại tty1 để kiểm tra phần được giữ trong `obuf` (tối đa 2.048 byte cuối). Nhấn Ctrl+C ở tty1 để dừng.",
  "read": ["4.8", "3.4", "6.2"],
  "demo": "5.2 · Hình 5.9",
  "test": "Câu 28, 29, 30 · Sửa mã ở câu 39, 43",
  "loc": "tty/switch",
  "more": "user-space/sh1",
  "step": 0
 },
 {
  "title": "TTY, Signals và Shell",
  "sub": "Phối hợp xử lý job",
  "body": "Nối `ksignal()`, `sigdeliver()` và `stopcheck()` với `waitpid()`, `tcsetpgrp()` và việc lưu chế độ terminal của job. Kiểm tra tình huống tín hiệu đến giữa `sleep_prepare()` và `sleep()`.",
  "q": "Ctrl+Z khi chạy `counter` đi qua các hàm nào trong TTY, quản lý tiến trình và shell?",
  "check": "Thử `counter`, Ctrl+Z, `jobs`, `bg`, `fg`, Ctrl+C trong QEMU. Sau mỗi lệnh, chỉ ra nhóm giữ terminal và trạng thái của job.",
  "read": ["3.5", "4.1", "4.2", "4.3", "4.5"],
  "demo": "5.2 · Hình 5.2",
  "test": "Câu 7, 13, 26, 34 · Sửa mã ở câu 44",
  "loc": "user-space/jobs",
  "more": "tty/signals",
  "step": 0
 }
]
export const docs='https://github.com/kudohieu1209/20261/blob/b529af1ba2087596871cb0e952c42fc51bfdd926/HDH/src/subproject/docs/'
export const roadmapSource=docs+'hoc-tty/lo-trinh-tty.md'
export const questions=docs+'theory/cau_hoi_phan_bien.pdf'
export const stages=buildStages(lessons)
export const total=stages.reduce((n,s)=>n+s.items.length,0)
export const route=(s,i)=>'#lo-trinh/'+stages[s].id+'/'+(i+1)

// Keep bookmarked theory, code, experiment and question links usable.
export function resolveLesson(id,item){
 if(/^[0-7]$/.test(id)){
  if(item==='1')return [3,+id]
  if(item==='2'||item==='3')return [4,+id]
  return id==='0'?[2,0]:[1,stages[1].items.findIndex(x=>x.topic===+id)]
 }
 const stage=stages.findIndex(x=>x.id===id)
 if(stage<0)return [0,0]
 return [stage,stages[stage].items[Number(item)-1]?Number(item)-1:0]
}

export function sampleLink(s,i,[topic,index]){
 return '#mo-phong/bai/'+topic+'/'+index+(s===2?'/kien-truc/'+(i+1):'')
}

const root=typeof location==='undefined'?'https://xv6-study.github.io/':
 location.protocol==='file:'?'./'+location.pathname.split('/').pop():location.origin+location.pathname
export function markdown(checks,answers){
 const count=checks.flat().filter(Boolean).length
 const lines=['# Lộ trình học TTY trên xv6','',count+'/'+total+' bài hoàn thành','']
 stages.forEach(({title,items},s)=>{
  lines.push('## '+(s+1)+'. '+title,'')
  items.forEach((item,i)=>{
   const {topic,terms,intro,observe,check,question,answer,samples}=item
   const t=lessons[topic],g=guides[topic]
   lines.push('- ['+(checks[s][i]?'x':' ')+'] ['+item.title+']('+root+route(s,i)+')','')
   if(intro)lines.push(intro,'')
   if(terms){
    for(const [word,text] of terms)lines.push('- **'+word+'** — '+text)
    lines.push('',question,answer)
   }
   if(observe)lines.push(observe)
   if(item.diagram)lines.push('[Sơ đồ khối]('+root+'#so-do/'+(item.map||t.loc)+')')
   if(s===3){
    for(const [unit,index,name,note] of g.code){
     const [path,a,b]=blocks[unit].refs[index]
     lines.push('- ['+name+' · '+path+' (L'+a+'–'+b+')]('+base+path+'#L'+a+'-L'+b+') — '+note)
    }
   }
   for(const pair of samples||[]){
    const [id,k]=pair
    lines.push('- ['+guides[id].samples[k][0]+']('+root+sampleLink(s,i,pair)+')')
   }
   if(check)lines.push('Chạy trong xv6 sau khi khởi động bằng `make qemu`.','',check,'',
    '**Dự đoán** — '+t.q,g.answer,'',g.follow,g.hint,answers[i]?'Đã tự trả lời.':'')
   if(item.refs){
    lines.push(question,answer,'',item.follow,item.hint,'')
    for(const [name,path] of item.refs)lines.push('- ['+name+' · '+path+']('+reportSource(path)+')')
   }
   lines.push('','**Chỗ cần đọc · Báo cáo cuối kỳ**','')
   for(const {label,page} of reading(item))lines.push('- '+label+' (tr. '+page+')')
   lines.push('')
  })
 })
 lines.push('## Nguồn đối chiếu',reportFile+' · '+versions,'','[Mã nguồn xv6 · '+revision.slice(0,7)+']('+base+'README.md) · [Tài liệu riêng]('+roadmapSource+')')
 return lines.join('\n')+'\n'
}
