import {revision} from './sources.js'

export const reportFile='Bao_cao_cuoi_ky_26126.pdf'
const reportRevision='e2252d13799730af38c66bc1b1422267c7ea8c59'
export const versions='Báo cáo dùng '+reportRevision.slice(0,7)+' · Mô phỏng dùng '+revision.slice(0,7)
export const reportSource=path=>'https://github.com/kudohieu1209/hedieuhanh-hust/blob/'+reportRevision+'/'+path

// Physical PDF pages. Figures in the same section can start on different pages.
const sections={
 '1.3':['Phạm vi và hướng tiếp cận',6],
 '2.1':['Terminal và các chế độ nhập',7],
 '2.2':['Process group, job và foreground group',7],
 '2.3':['Tín hiệu và trạng thái dừng',8],
 '3.1':['Kiến trúc tổng thể',8],
 '3.1 · Hình 3.1':['Kiến trúc tổng thể',9],
 '3.2':['Mở rộng cấu trúc tiến trình',9],
 '3.3':['Tín hiệu thu nhỏ',10],
 '3.4':['TTY Layer',10],
 '3.4 · Bảng 3.4':['Phím đặc biệt',11],
 '3.5':['Shell có job control',11],
 '4.1':['Đường đi của phím Ctrl-Z',11],
 '4.2':['Gửi tín hiệu và điểm dừng an toàn',12],
 '4.3':['Lời gọi waitpid',13],
 '4.4':['Chặn tiến trình background đọc terminal',13],
 '4.5':['Shell trao và lấy lại terminal',14],
 '4.8':['Tính năng mở rộng',15],
 '5.2 · Hình 5.2':['Ctrl-Z, jobs, bg, fg và Ctrl-C',16],
 '5.2 · Hình 5.5':['cat & và SIGTTIN',17],
 '5.2 · Hình 5.6':['Ba chế độ của ttydemo',18],
 '5.2 · Hình 5.9':['Terminal thứ hai',19],
 '6.2':['Hạn chế',21],
 '6.3':['Hướng phát triển',21]
}
export function reading(item){
 return item.read.map(id=>{
  const [title,page]=sections[id]
  return {page,label:id+' · '+title}
 })
}

export const limits=[
 {
  title:'Chưa có Signal Handler ở user space',
  intro:'Một chương trình muốn lưu dữ liệu rồi mới thoát khi nhận `SIGINT`. Nó có thể đăng ký hàm riêng để chạy lúc người dùng nhấn Ctrl+C không?',
  question:'Ứng dụng có những lựa chọn nào?',
  answer:'Với `SIGINT`, `ksigdisp()` chỉ nhận `SIG_DFL` để dùng hành động mặc định hoặc `SIG_IGN` để bỏ qua. Chương trình chưa thể đăng ký hàm bằng `sigaction()` rồi dùng `sigreturn()` để khôi phục ngữ cảnh. Riêng `SIGKILL` và `SIGSTOP` thì không được bỏ qua.',
  follow:'Vậy Shell biết một job nền đã kết thúc bằng cách nào?',
  hint:'Trước mỗi dấu nhắc, Shell gọi `waitpid(-1, &status, WNOHANG | WUNTRACED)` trong vòng lặp. Nếu job kết thúc khi người dùng đang gõ, thông báo có thể đến muộn. Mục 6.3 đề xuất thêm Signal Handler và `SIGCHLD`.',
  refs:[['ksigdisp','kernel/proc.c#L887-L908'],['waitpid','user/sh.c#L258-L274']],
  read:['6.2','3.3','3.5','6.3']
 },
 {
  title:'Session và Controlling Terminal chưa đầy đủ',
  intro:'Hai Shell chạy trên hai Terminal. Mỗi Terminal nhớ một `fgpgid`. Chỉ lưu con số này đã đủ để xác định Terminal thuộc về Session nào chưa?',
  question:'Kernel đang kiểm tra quyền đọc thế nào?',
  answer:'Khi `fgpgid` khác 0, `consoleread()` so sánh `pgid` của tiến trình với `fgpgid` của Terminal. Nếu khác nhóm, tiến trình có thể bị dừng bởi `SIGTTIN`. Phép so sánh này chưa ràng buộc một Controlling Terminal với một Session.',
  follow:'Nếu gọi `setpgid()` với nhóm đích chưa tồn tại thì sao?',
  hint:'`ksetpgid()` kiểm tra ID, trạng thái và quan hệ giữa người gọi với tiến trình đích. Tuy nhiên, nó có thể gán một `pgid` dương tùy chọn mà chưa kiểm tra nhóm đó tồn tại. Khi mở rộng, cần phân biệt tạo nhóm mới theo PID của tiến trình với gia nhập một nhóm đã tồn tại trong cùng Session.',
  refs:[['consoleread','kernel/console.c#L132-L145'],['ksetpgid','kernel/proc.c#L842-L866']],
  read:['6.2','2.2','4.4','6.3']
 },
 {
  title:'Ctrl+Z có thể dừng tiến trình muộn',
  intro:'Người dùng nhấn Ctrl+Z khi tiến trình foreground đang chờ đĩa. TTY đã gửi `SIGTSTP` nhưng Shell vẫn chưa thấy trạng thái `STOPPED`.',
  question:'Tín hiệu có bị mất không?',
  answer:'Với hành động mặc định, `sigdeliver()` ghi yêu cầu vào `pendstop` và có thể đánh thức tiến trình. Vòng chờ đĩa có thể ngủ lại nếu I/O chưa xong. Nếu không gặp điểm dừng nào sớm hơn, tiến trình xử lý yêu cầu tại `stopcheck()` ngay trước khi trở về user space.',
  follow:'Vì sao không chuyển sang `STOPPED` ngay trong lúc gửi tín hiệu?',
  hint:'Tiến trình có thể đang giữ khóa mà tiến trình khác cần. Dừng nó tại đó có thể khiến cả hệ thống chờ theo. Kernel chọn điểm dừng an toàn. Ví dụ, `consoleread()` nhả `cons.lock` trước khi gọi `stopcheck()`.',
  refs:[['sigdeliver','kernel/proc.c#L699-L723'],['usertrap','kernel/trap.c#L84-L87'],['consoleread','kernel/console.c#L154-L165']],
  read:['6.2','2.3','3.2','4.2']
 },
 {
  title:'TTY chưa gửi SIGTTOU cho job nền',
  intro:'Chạy `cat &` có thể làm job dừng khi đọc. Trong khi đó, một job nền liên tục in số vẫn có thể xen chữ vào dòng lệnh đang gõ.',
  question:'Vì sao có `SIGTTIN` mà job nền vẫn ghi được?',
  answer:'`consoleread()` kiểm tra nhóm foreground và có thể gửi `SIGTTIN`. Đường `consolewrite()` chưa kiểm tra nhóm để gửi `SIGTTOU`. Mã nguồn đã định nghĩa số hiệu `SIGTTOU`, nhưng TTY chưa phát tín hiệu này khi job nền ghi.',
  follow:'Job nền có gọi được `tcsetpgrp()` không?',
  hint:'Có. Nhánh `TIOCSPGRP` kiểm tra việc đọc tham số và yêu cầu `pgid` dương, rồi cập nhật `fgpgid`. Nó chưa kiểm tra người gọi có thuộc nhóm foreground hay không. Vì vậy job nền có thể đổi nhóm giữ Terminal.',
  refs:[['SIGTTOU','kernel/signal.h#L14-L15'],['consolewrite','kernel/console.c#L69-L107'],['TIOCSPGRP','kernel/console.c#L235-L242']],
  read:['6.2','4.4','4.5','6.3']
 },
 {
  title:'Terminal ảo chỉ giữ 2 KB Output',
  intro:'Bạn chuyển từ tty1 sang tty0 bằng Ctrl+T. Trong lúc tty1 bị ẩn, một chương trình ghi 3.000 byte vào Output Buffer vốn đang trống.',
  question:'Khi quay lại tty1, còn bao nhiêu byte?',
  answer:'Còn 2.048 byte cuối. Khi `ow - or` vượt kích thước `obuf`, `consolewrite()` đẩy `or` lên để bỏ dữ liệu cũ. Trong ví dụ này, 952 byte đầu bị ghi đè.',
  follow:'Tăng dung lượng `obuf` có khôi phục được cả màn hình không?',
  hint:'Tăng dung lượng chỉ giúp giữ thêm Output lúc Terminal bị ẩn. `switchtty()` phát các byte đang chờ. Nếu hàng đợi trống, nó vẽ lại dòng hiện tại từ `line`. Muốn phục hồi cả màn hình phải lưu thêm nội dung từng hàng và vị trí con trỏ.',
  refs:[['consolewrite','kernel/console.c#L93-L104'],['switchtty','kernel/console.c#L262-L279']],
  read:['6.2','3.4','4.8','5.2 · Hình 5.9']
 }
]
