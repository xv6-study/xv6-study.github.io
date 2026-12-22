# TTY Lab HUST

[Mở TTY Lab](https://xv6-study.github.io/) · [Sơ đồ khối](https://xv6-study.github.io/#so-do) · [Lộ trình](https://xv6-study.github.io/#lo-trinh) · [Thuật ngữ](https://xv6-study.github.io/#thuat-ngu)

GitHub Actions chạy kiểm thử mô hình và nội dung mỗi khi có thay đổi trên nhánh `main` của [xv6-study/xv6-study.github.io](https://github.com/xv6-study/xv6-study.github.io). Khi kiểm thử thành công, GitHub Pages xuất bản thư mục `dist/`.

## Cài TTY Lab trên điện thoại và tablet

Trên máy tính, chọn **Cài app** ở đầu trang. Trên điện thoại và tablet, cài từ menu của trình duyệt. Trên iPhone và iPad, dùng Safari, chọn **Chia sẻ → Thêm vào màn hình chính** và bật **Mở dưới dạng ứng dụng web** nếu có. Trên Android, chọn **Cài ứng dụng** trong Chrome.

Mở từ biểu tượng mới khi còn mạng để thiết bị lưu nội dung. Cả bốn tab hoạt động ngoại tuyến sau khi tải xong. Các liên kết GitHub cần mạng. Tiến độ lưu trên thiết bị và có thể tách biệt giữa trình duyệt và ứng dụng.

Khi tải xong bản mới, TTY Lab hiện **Có phiên bản mới**. Chọn **Cập nhật ngay** để tải lại cửa sổ hiện tại. Lượt mô phỏng bắt đầu lại, tiến độ học và giao diện đã lưu được giữ nguyên. Chọn **Để sau** để tiếp tục phiên hiện tại. Bản mới sẽ tự áp dụng khi đóng tất cả cửa sổ TTY Lab rồi mở lại.

## Giao diện trên điện thoại và tablet

Ứng dụng cài từ biểu tượng TTY Lab vẫn giữ thanh trạng thái của máy, nên giờ và pin luôn hiện. Nội dung cuộn tràn tới mép màn hình. Chỉ có một dải mờ mỏng ở mép trên để chữ nhạt dần khi cuộn qua. Bốn tab nằm trên thanh nổi ở cạnh dưới, và đây là thanh điều khiển duy nhất. Công tắc mặt trời và mặt trăng chỉ hiện trong tab **Thuật ngữ** trên mọi thiết bị. Lựa chọn Light hoặc Dark được lưu trên trình duyệt này và đồng bộ giữa các tab.

## Toàn màn hình trên máy tính

Khi trình duyệt cho phép, dùng nút bốn góc cạnh nút đổi giao diện để bật hoặc thoát toàn màn hình cho cả bốn tab. Nút phóng to trong Mô phỏng chỉ mở rộng sơ đồ.

Nếu máy đã mở toàn màn hình hoặc trình duyệt không hỗ trợ chuyển chế độ, nút ở đầu trang cho phép thu gọn và hiện lại thanh công cụ. Một số thiết bị vẫn hiển thị thanh trạng thái và vùng cử chỉ hệ thống.

## Chạy trên máy

Trên máy mới, clone repo web và mở thư mục vừa clone làm thư mục gốc cho Agent. [AGENTS.md](AGENTS.md) ghi rõ nơi push, cách kiểm thử và kiểm tra bản live.

```sh
git clone https://github.com/xv6-study/xv6-study.github.io.git tty-lab-hust
cd tty-lab-hust
```

Nếu dùng nvm, chạy `nvm install` để chọn phiên bản Node.js trong `.nvmrc`.

Mã nguồn, phông chữ và giấy phép nằm trong `dist/`. Lệnh `npm run build:pwa` chỉ sinh `dist/sw.js` từ [scripts/sw.js](scripts/sw.js) và nội dung web. Chạy lại sau khi sửa để làm mới bản ngoại tuyến. GitHub Actions chạy bước này trước khi xuất bản.

```sh
npm run build:pwa
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Mở [TTY Lab](http://127.0.0.1:8080/). Trong **Thuật ngữ**, mở **Registers** để tra cứu. Mục **MMIO** có sơ đồ riêng cho hai thao tác load và store. Nếu nhập tên chính xác như `scause` trước khi mở, bảng sẽ chọn sẵn thanh ghi đó. Các liên kết dạng [#thanh-ghi/csr/scause](http://127.0.0.1:8080/#thanh-ghi/csr/scause) cũng mở thẳng bảng.

Giao diện dùng tiếng Việt và giữ tên kỹ thuật bằng tiếng Anh, chẳng hạn `Input Buffer`, `UART Driver` và `System Call`. Bạn vẫn có thể tìm thuật ngữ bằng tên tiếng Anh hoặc từ khóa tiếng Việt không dấu.

Trong **Mô phỏng**, chọn Cooked, Raw hoặc No-Echo ở **Terminal Modes**. Trên thanh điều khiển dưới Terminal, mở menu `…` cạnh phím A để chọn phím khác hoặc chạy ví dụ có sẵn từ bước `read()`. Ví dụ sẽ đặt lại lượt hiện tại.

Lưới Input ở trên mô tả đường đi từ Keyboard tới `read()`. Dải Output bên dưới gồm hai nhánh Application Output và Kernel Echo cùng đi qua UART TX tới Terminal. Trên điện thoại, trang tự cuộn tới phần đang chạy. Keyboard mang màu Host vì phím được gõ trên máy thật, ngoài máy ảo. Mũi tên nét đứt từ UART RX qua PLIC tới CPU biểu diễn tín hiệu ngắt IRQ. Trong nhánh Kernel Echo, mũi tên nét đứt `return` cho biết CPU quay về `consputc()` rồi tiếp tục chạy trong TTY Layer. Byte đi theo mũi tên liền từ UART TX tới Terminal. Trong Input Buffer, số phía trên mỗi ô là chỉ số vật lý, các nhãn bên dưới cho biết vị trí của `r`, `w` và `e`. Mở rộng để xem đủ 128 ô.

## Cây mã nguồn xv6

[Mã nguồn](https://xv6-study.github.io/#so-do/ma-nguon) hiển thị các thư mục và File theo commit ghi trong `dist/sources.js`. `kernel/` được nhóm theo phân hệ như trong Kiến trúc, chẳng hạn TTY Layer và Device Drivers nằm trong I/O Management. Các nhóm có ghi chú vai trò, cách đọc và liên kết sang khối tương ứng. `user/` được nhóm theo chức năng. Đây chỉ là nhóm hiển thị, đường dẫn Git vẫn là `kernel/<tên File>` và `user/<tên File>`. Trong trình duyệt, chọn file để mở mã trong tab mới. Khi dùng ứng dụng đã cài hoặc đang ở chế độ toàn màn hình, file mở ngay trong cửa sổ hiện tại. Chạm **Cấu trúc mã nguồn** hoặc dùng nút quay lại để trở về vị trí cũ trong cây thư mục. Trình đọc ẩn chú thích tiếng Anh và giữ số dòng gốc để đối chiếu với GitHub. Nền vàng đánh dấu các dòng thêm hoặc sửa so với xv6 gốc. Với File có đoạn mã đối chiếu, chọn một mục trong danh sách **Toàn bộ** để cuộn tới và tô sáng đoạn đó. Chọn **Toàn bộ** để trở về đầu file. Biểu tượng GitHub mở cùng phiên bản ở tab khác. Các sơ đồ và bài học vẫn dùng đoạn trích.

Trong cây File, **Mới** là file không có trong xv6 gốc; **Mở rộng** là file của xv6 có thay đổi nội dung ngoài cập nhật đường dẫn. File giữ nguyên hoặc chỉ đổi tên, chuyển thư mục hay cập nhật đường dẫn không gắn nhãn. Đối chiếu theo lịch sử Git với [mốc xv6-riscv gốc](https://github.com/mit-pdos/xv6-riscv/tree/06aad25c735fd3159bdfae5680be4eab7b1668b2); phân loại nằm trong `dist/file-provenance.js` và chỉ hiện với đúng commit tham chiếu.

Khi đổi commit tham chiếu, cập nhật các đoạn mã của bài học rồi chạy `node scripts/sync-tree.mjs /đường/dẫn/đến/hedieuhanh-hust`. Lệnh này kiểm tra từng đoạn mã với Git và tạo lại `dist/file-previews.js` từ danh sách File tại commit đó. Lệnh dùng Git để tạo các khoảng dòng thay đổi trong `dist/file-changes.js` theo hai commit ở `dist/file-provenance.js`. Lệnh cũng tạo `dist/file-index.js` và các gói `dist/source-pack-*.json` từ nội dung đầy đủ của các File. Dọn các gói của commit cũ khi đổi phiên bản. TTY Lab chỉ đọc gói của File được chọn. Sau khi lưu ngoại tuyến, mọi gói đều có sẵn trên thiết bị. Nếu tải thất bại, đoạn trích vẫn hiện cùng nút **Thử lại**. Chạy `npm test` để kiểm tra và tạo lại cache.

## Lộ trình

[Lộ trình](https://xv6-study.github.io/#lo-trinh) gồm 36 bài theo 6 giai đoạn. Mở mục lục bằng cách chạm tên giai đoạn trên màn hình nhỏ.

1. [Kiến thức nền tảng](https://xv6-study.github.io/#lo-trinh/nen-tang/1) giới thiệu thuật ngữ qua các tình huống trên Terminal.
2. [Lý thuyết chuyên sâu về TTY](https://xv6-study.github.io/#lo-trinh/tty/1) dùng sơ đồ tương tác để giải thích từng cơ chế.
3. [Kiến trúc hệ thống](https://xv6-study.github.io/#lo-trinh/kien-truc/1) theo dấu phím `a` từ UART đến ứng dụng và quay ra Terminal.
4. [Đọc và phân tích mã nguồn](https://xv6-study.github.io/#lo-trinh/ma-nguon/1) đối chiếu 32 đoạn mã với hành vi đã quan sát.
5. [Thực hành và kiểm chứng](https://xv6-study.github.io/#lo-trinh/thuc-hanh/1) kết hợp mô phỏng, thử nghiệm trong QEMU và câu hỏi tự kiểm tra.
6. [Hạn chế và phản biện](https://xv6-study.github.io/#lo-trinh/han-che/1) gồm 5 tình huống theo mục 6.2, trang 21 của báo cáo cuối kỳ.

**Chỗ cần đọc** trong mỗi bài ghi số mục và trang của báo cáo cuối kỳ. Chọn `Bao_cao_cuoi_ky_26126.pdf` trên thiết bị để mở từng mục trong trình xem PDF hỗ trợ `#page`. Tệp chỉ được dùng trong tab hiện tại và cần chọn lại sau khi tải lại trang. Các liên kết mã nguồn ở giai đoạn 6 dùng commit `e2252d1` của báo cáo. Mô phỏng và các trích đoạn ở giai đoạn 4 vẫn dùng `3d9398a`.

Đánh dấu bài đã học để lưu tiến độ trên thiết bị. Tệp Markdown xuất nội dung và tiến độ hiện tại. Liên kết cũ vẫn mở bài tương ứng. Mỗi ví dụ chạy trong phiên riêng, chọn Mô phỏng để tiếp tục phiên tự do.

## Kiểm thử

Dùng Node.js 22 và Google Chrome. Có thể đặt biến môi trường `CHROME_PATH` trỏ đến tệp thực thi Chrome hoặc Chromium nếu cài ở vị trí tùy chỉnh.

```sh
npm ci
npm test
```

Chạy riêng các kiểm thử mô hình và dữ liệu bằng `npm run test:unit`. Lệnh `npm run test:ui` dùng Playwright để kiểm tra tương tác trên Chrome, không cần khởi động máy chủ trước.
