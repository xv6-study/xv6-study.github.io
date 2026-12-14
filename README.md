# TTY Lab HUST

[Mở TTY Lab](https://xv6-study.github.io/) · [Sơ đồ khối](https://xv6-study.github.io/#so-do) · [Lộ trình](https://xv6-study.github.io/#lo-trinh) · [Thuật ngữ](https://xv6-study.github.io/#thuat-ngu)

GitHub Actions chạy kiểm thử mô hình và nội dung mỗi khi có thay đổi trên nhánh `main` của [xv6-study/xv6-study.github.io](https://github.com/xv6-study/xv6-study.github.io). Khi kiểm thử thành công, GitHub Pages xuất bản thư mục `dist/`.

## Cài TTY Lab trên điện thoại và tablet

Mở [TTY Lab](https://xv6-study.github.io/) trong trình duyệt rồi chọn **Cài app** ở đầu trang hoặc biểu tượng tải xuống trên màn hình hẹp. Trên iPhone và iPad, dùng Safari, chọn **Chia sẻ → Thêm vào màn hình chính** và bật **Mở dưới dạng ứng dụng web** nếu có. Trên Android, chọn **Cài ứng dụng** trong Chrome.

Mở từ biểu tượng mới khi còn mạng để thiết bị lưu nội dung. Cả bốn tab hoạt động ngoại tuyến sau khi tải xong. Các liên kết GitHub cần mạng. Tiến độ lưu trên thiết bị và có thể tách biệt giữa trình duyệt và ứng dụng. Bản mới tải ngầm khi có mạng và áp dụng sau khi đóng mọi cửa sổ TTY Lab rồi mở lại.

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

Giao diện mặc định dùng tiếng Việt và giữ tên kỹ thuật bằng tiếng Anh, chẳng hạn `Input Buffer`, `UART Driver` và `System Call`. Nút VI/EN đổi ngôn ngữ nội dung trong Sơ đồ khối và Thuật ngữ. Trình duyệt lưu lựa chọn này.

Sơ đồ tự chuyển giữa Input và Output khi mô phỏng. Chọn một trong hai để tạm dừng và xem luồng tương ứng. Nét đứt màu vàng biểu diễn tín hiệu ngắt. Trong Input Buffer, số phía trên mỗi ô là chỉ số vật lý, các nhãn bên dưới cho biết vị trí của `r`, `w` và `e`. Mở rộng để xem đủ 128 ô.

## Lộ trình

Mở [Lộ trình](http://127.0.0.1:8080/#lo-trinh) để học 8 bước. Mỗi bước có bốn phần được đánh dấu riêng. Có thể mở thẳng [Mã nguồn của bước 1](http://127.0.0.1:8080/#lo-trinh/1/1) hoặc [ví dụ Raw của bước 5](http://127.0.0.1:8080/#mo-phong/bai/5/0). Ví dụ chạy trong phiên riêng, quay lại Mô phỏng để tiếp tục phiên tự do.

Tiến độ lưu theo trình duyệt và địa chỉ trang. Tệp Markdown xuất cả các phần đã làm dở. Ôn bảo vệ cho phép chọn các bước đã hoàn thành hoặc toàn bộ 16 câu. Kho tài liệu riêng chỉ dùng để đọc thêm.

## Kiểm thử

Dùng Node.js 22 và Google Chrome. Có thể đặt biến môi trường `CHROME_PATH` trỏ đến tệp thực thi Chrome hoặc Chromium nếu cài ở vị trí tùy chỉnh.

```sh
npm ci
npm test
```

Chạy riêng các kiểm thử mô hình và dữ liệu bằng `npm run test:unit`. Lệnh `npm run test:ui` dùng Playwright để kiểm tra tương tác trên Chrome, không cần khởi động máy chủ trước.
