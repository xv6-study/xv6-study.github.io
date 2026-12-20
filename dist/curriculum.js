// Stable topic numbers refer to the original eight source and lab units.
// A learner now moves through a whole stage before opening the next one.
import {guides} from './course-data.js'
import {limits} from './report.js'

const foundations=[
 {
  title:'Terminal, Shell và TTY',
  read:['2.1','3.1 · Hình 3.1','3.5'],
  intro:'Bạn gõ `echo a`, nhấn Enter và thấy `a` ở dòng tiếp theo. Ai nhận phím, ai hiểu lệnh và ai hiển thị kết quả?',
  terms:[
   ['Terminal','Cửa sổ bạn dùng để gõ phím và xem kết quả. Trong bài này, Terminal kết nối với xv6 qua cổng nối tiếp của QEMU.','terminal'],
   ['Shell','Chương trình hiện dấu nhắc `$`, đọc dòng lệnh rồi chạy chương trình `echo` với đối số `a`.','process'],
   ['TTY Layer','Phần của Kernel quản lý việc nhận, lưu và trả dữ liệu cho chương trình. TTY xử lý ký tự theo chế độ mà chương trình chọn.','layers']
  ],
  question:'Khi bạn gõ echo a, thành phần nào hiểu echo là tên lệnh?',
  answer:'Shell tách tên lệnh và đối số. TTY chỉ chuyển các byte, còn Terminal hiển thị những gì nó nhận được.'
 },
 {
  title:'Từ ứng dụng đến Kernel',
  read:['1.3','3.1','3.4'],
  intro:'Một chương trình cần lấy ký tự từ bàn phím. Vì sao nó phải nhờ hệ điều hành?',
  terms:[
   ['User Space','Nơi Shell và các chương trình như `cat` chạy với quyền hạn chế. Chúng không trực tiếp điều khiển UART.','process'],
   ['Kernel','Phần lõi của hệ điều hành có quyền truy cập thiết bị, quản lý bộ nhớ và quyết định tiến trình nào được chạy.','chip'],
   ['System Call','Cách chương trình yêu cầu Kernel làm việc thay mình. Ví dụ, `read()` yêu cầu lấy dữ liệu và `write()` yêu cầu ghi dữ liệu.','flow'],
   ['Process','Một chương trình đang chạy cùng trạng thái của nó. Khi chờ dữ liệu, Process có thể ngủ để CPU chạy việc khác.','clock']
  ],
  question:'Nếu cat đang chờ một dòng, CPU có phải đứng yên không?',
  answer:'Không. Kernel có thể cho cat ngủ và xếp một Process khác lên CPU. Khi có dữ liệu, cat đủ điều kiện chạy lại.'
 },
 {
  title:'UART, FIFO và Registers',
  read:['3.1 · Hình 3.1','4.1'],
  intro:'Trong QEMU, phím `a` tương ứng với byte `0x61` (97). Byte này có thể đến trước khi CPU kịp xử lý.',
  terms:[
   ['UART','Thiết bị truyền nhận dữ liệu nối tiếp. RX nhận byte đi vào xv6, TX gửi byte ra Terminal.','chip'],
   ['FIFO','Hàng đợi lấy phần tử đến trước ra trước. RX FIFO giữ byte mới đến cho tới khi Driver đọc.','layers'],
   ['Registers','Những vị trí lưu giá trị trong CPU hoặc thiết bị. Trên UART, LSR cho biết trạng thái, còn RHR cho phép đọc byte tiếp theo.','state'],
   ['MMIO','Cách CPU truy cập Registers của thiết bị qua địa chỉ được ánh xạ. Đọc RHR qua MMIO sẽ lấy một byte khỏi RX FIFO.','memory']
  ],
  question:'Nếu a và b đến theo thứ tự đó, lần đọc RHR đầu tiên lấy byte nào?',
  answer:'Byte a. FIFO giữ đúng thứ tự nhận. RHR là Register để lấy byte, còn MMIO là cách CPU truy cập Register đó.'
 },
 {
  title:'Interrupt và Trap',
  read:['4.1','4.2'],
  intro:'CPU có thể đang chạy một chương trình khác khi UART nhận phím. Hãy phân biệt tín hiệu báo có dữ liệu với chính dữ liệu.',
  terms:[
   ['IRQ','Yêu cầu xử lý ngắt từ thiết bị. Trong mô hình này, UART0 dùng IRQ 10.','pulse'],
   ['PLIC','Bộ điều khiển chọn nguồn ngắt ngoài đủ điều kiện và báo cho CPU. Khi CPU hỏi nguồn, PLIC trả về ID.','chip'],
   ['Hardware Interrupt','Sự kiện phần cứng có thể ngắt luồng lệnh đang chạy. Nó không cần chờ ứng dụng gọi `read()`.','clock'],
   ['Trap','Cơ chế CPU chuyển sang xử lý ngắt hoặc ngoại lệ. Một Hardware Interrupt và một System Call đều có thể dẫn đến Trap.','flow']
  ],
  question:'Số 10 do PLIC trả về có phải mã của phím a không?',
  answer:'10 là ID của nguồn UART0. Mã của a là 97 và vẫn ở RX FIFO cho đến khi Driver lấy nó.'
 },
 {
  title:'Dữ liệu và quyền đọc',
  read:['2.2','3.4','4.4'],
  intro:'Khi đã nhận một byte, TTY còn phải quyết định lúc nào trả dữ liệu và trả cho ai.',
  terms:[
   ['Input Buffer','Vùng nhớ của TTY dành cho dữ liệu nhập. Nó giữ cả phần dòng còn đang sửa và phần đã sẵn sàng cho ứng dụng đọc.','memory'],
   ['Line Discipline','Quy tắc xử lý phím. Chẳng hạn, Backspace có thể sửa dòng trong Cooked hoặc được chuyển thẳng cho ứng dụng trong Raw.','state'],
   ['Echo','Ký tự được gửi trở lại Terminal khi bạn gõ. Nhìn thấy ký tự chưa chứng minh rằng ứng dụng đã đọc nó.','terminal'],
   ['Foreground Process Group','Nhóm tiến trình đang có quyền đọc Terminal. Shell có thể giao quyền này cho một chương trình rồi lấy lại khi chương trình dừng.','process']
  ],
  question:'Bạn thấy a trên màn hình. Liệu ứng dụng đã nhận được a?',
  answer:'Chưa chắc. Trong Cooked, TTY có thể Echo ký tự ngay nhưng vẫn giữ nó trong Input Buffer để bạn sửa.'
 }
]

const mechanisms=[
 [1,'Input Buffer và ba chỉ số','Khi bạn gõ `a` trong Cooked, TTY cho phép sửa trước khi gửi. `r` là vị trí đọc tiếp, `w` ngăn phần đã chốt với phần còn sửa, `e` là vị trí ghi tiếp. Enter thêm một byte xuống dòng rồi đưa `w` tới `e`.','Chuyển từ nhập sang Enter rồi đọc. Quan sát cách các chỉ số đi qua ô 127 và quay về ô 0.'],
 [2,'Line Discipline xử lý phím','Phím thông thường, phím sửa dòng và phím điều khiển có thể có ba kết quả khác nhau. Khi ISIG bật, TTY xét Ctrl+C và Ctrl+Z trước khi xét chế độ sửa dòng.','Đổi loại phím trên sơ đồ. Khi nào TTY thay đổi Input Buffer, khi nào nó gửi Signal cho một nhóm tiến trình?'],
 [5,'Cooked, No-Echo và Raw','ICANON điều khiển việc chờ và sửa dòng. ECHO điều khiển phản hồi lên Terminal. ISIG cho phép chuyển một số phím thành Signal. Ba cờ này có tác dụng riêng.','So sánh cùng phím a. No-Echo vẫn chờ một dòng như Cooked. Trong Raw của dự án, cả ba cờ đều tắt và byte được chốt ngay.'],
 [3,'Quyền đọc và chờ dữ liệu','TTY kiểm tra nhóm của tiến trình đọc trước khi xét dữ liệu. Nhóm chạy nền có thể nhận SIGTTIN. Nhóm có quyền đọc vẫn phải chờ nếu chưa có byte nào được chốt.','So sánh Foreground và Background. Hãy giải thích vì sao Input Buffer có dữ liệu nhưng tiến trình vẫn chưa đọc được.'],
 [4,'Echo và Output','Có hai nguồn tạo ký tự trên màn hình. Kernel có thể Echo ngay khi nhận phím. Ứng dụng cũng có thể tự ghi kết quả sau khi đọc dữ liệu. Cả hai đều dùng UART TX khi Terminal đang hiện.','Đổi nguồn ghi trên sơ đồ. Tìm trường hợp Output phải chờ trong bộ nhớ thay vì xuất hiện ngay.'],
 [6,'Hai Terminal dùng chung UART','Mỗi TTY có Shell, Input Buffer và trạng thái riêng. TTY đang hiển thị nhận phím. Khi ứng dụng ghi vào TTY ẩn, Output Buffer giữ tối đa 2.048 byte mới nhất.','Đổi giữa tty0 và tty1. Xác định nơi nhận phím sau khi chuyển và chuyện gì xảy ra với dữ liệu đang chờ.'],
 [7,'Signals và Job Control','TTY chọn nhóm nhận Signal, Kernel quản lý trạng thái của Process, còn Shell theo dõi Job. Ctrl+Z có thể tạm dừng Job và trả quyền dùng Terminal cho Shell.','Theo dõi cùng một Job qua Ctrl+Z, bg và fg. Ở mỗi trạng thái, nhóm nào có quyền đọc?']
].map(([topic,title,intro,observe])=>({topic,title,intro,observe,diagram:guides[topic].diagram}))

const architecture=[
 {
  topic:0,title:'Đường đi của một phím bấm',diagram:'irq',
  read:['3.1 · Hình 3.1','4.1'],
  intro:'Gõ `a` khi ứng dụng đang chờ trong Raw. UART nhận byte `0x61`. Từ đây, đường báo ngắt và đường đi của byte tách nhau.',
  observe:'Chuyển giữa IRQ và Byte trên sơ đồ. Trong mô phỏng, đi từ UART RX qua PLIC và CPU tới UART Driver. Chỉ khi Driver đọc RHR thì byte mới rời RX FIFO để vào TTY.',
  samples:[[0,0]],map:'kien-truc/drivers'
 },
 {
  title:'Từ TTY đến ứng dụng',diagram:'sleep',
  read:['3.4','4.4'],
  intro:'Driver đã chuyển `a` cho TTY. Ứng dụng gọi `read()` có thể đang ngủ. TTY phải chốt dữ liệu trước khi đánh thức bên đọc.',
  observe:'So sánh Raw với Cooked rồi thử thêm Enter. Theo dõi Input Buffer và bước read(). Đánh thức chỉ làm tiến trình sẵn sàng chạy, Scheduler mới quyết định lúc nó chạy tiếp.',
  samples:[[5,0],[3,0],[3,1]],map:'tty/reader'
 },
 {
  title:'Từ ứng dụng trở lại Terminal',diagram:'output',
  read:['3.1 · Hình 3.1','3.4','4.8'],
  intro:'Khi `ttydemo` nhận dữ liệu, nó có thể tạo Output. Hãy lần ngược từ chữ nhìn thấy trên Terminal về nơi sinh ra từng byte.',
  observe:'Chọn Kernel Echo rồi Application Output. Trong mô phỏng, theo dõi UART TX. Màu tím là phản hồi của Kernel, màu xanh lá là phần ứng dụng ghi sau khi đọc.',
  samples:[[4,0],[4,1]],map:'tty/writer'
 }
]

const labs=[
 'Theo dấu phím a','Quan sát Input Buffer','Thử các phím điều khiển','Kiểm tra quyền đọc',
 'Phân biệt Echo và Output','So sánh ba chế độ TTY','Chuyển giữa hai Terminal','Dừng và tiếp tục một Job'
]

export function buildStages(lessons){
 const code=lessons.map((lesson,topic)=>({topic,title:lesson.title,intro:lesson.body,read:lesson.read}))
 const theory=mechanisms.map(item=>({...item,read:lessons[item.topic].read}))
 const practice=labs.map((title,topic)=>({
  title,topic,check:lessons[topic].check,
  read:[lessons[topic].demo,...lessons[topic].read],
  samples:guides[topic].samples.map((_,index)=>[topic,index])
 }))
 return [
  {id:'nen-tang',title:'Kiến thức nền tảng',task:'Tôi giải thích được các thuật ngữ',items:foundations},
  {id:'tty',title:'Lý thuyết chuyên sâu về TTY',task:'Tôi hiểu cơ chế trên sơ đồ',items:theory},
  {id:'kien-truc',title:'Kiến trúc hệ thống',task:'Tôi lần theo được luồng xử lý',items:architecture},
  {id:'ma-nguon',title:'Đọc và phân tích mã nguồn',task:'Tôi đã đối chiếu mã nguồn',items:code},
  {id:'thuc-hanh',title:'Thực hành và kiểm chứng',task:'Tôi đã kiểm chứng dự đoán',items:practice},
  {id:'han-che',title:'Hạn chế và phản biện',task:'Tôi giải thích được hạn chế này',items:limits}
 ]
}
