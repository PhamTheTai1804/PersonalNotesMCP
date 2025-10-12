# 📘 HƯỚNG DẪN SỬ DỤNG (GUIDE.md)

👉 [🎬 Nhấn để xem video demo chương trình trên Google Drive](https://drive.google.com/file/d/1ndtAeLbTe4YsjXcsGBvU6ipZVkoT-tNu/view?usp=sharing)
---

# 1. 🛠 Yêu cầu hệ thống

- **Node.js:** >= 18.x LTS (khuyến nghị 20.x để tương thích với Vite và MCP SDK).
- **Package Manager:** npm (hoặc yarn/pnpm).
- **MongoDB:** Local hoặc Atlas (phiên bản >= 6.x).
- **Model Llama 3.2:**  GPU hoặc CPU đủ mạnh để đáp ứng (dù Llama 3.2 rất nhẹ nhàng)

---

# 2. 🚀 Hướng dẫn chạy chương trình

### 2.1 Clone và cài đặt dependencies

git clone <REPO_URL>
cd <REPO_ROOT>

## Cài đặt client
```bash
cd client
npm install
cd ..
```
## Cài đặt server
```bash
cd server
npm install
cd ..
```
## 2.2 Cài đặt Llama 3.2
- **Tải Llama 3.2 tại trang Web chính thức của Ollama:** [llama 3.2](https://ollama.com/library/llama3.2)
- **chạy trong CMD:**
  ```bash
  ollama pull llama3.2
  ```
- **Server gọi Ollama API (mặc định http://localhost:11434).**
## 2.3 cấu hình tích hợp MCP cho Claude Desktop
- **Vào icon  ☰  góc trên cùng trái → file → Settings... → Developer → Edit Config**
- **Dán vào claude_desktop_config.json**
```bash
  {
  "mcpServers": {
    "personal-notes-mcp": {
      "command": "C:\\Program Files\\nodejs\\npx.cmd",
      "args": ["mcp-remote", "http://127.0.0.1:5000/mcp"]
    }
  }
}
```

### (file .env chứa cổng mặc định, model llama, connection string kết nối MongoDB đã được push lên git)
## 2.3 Chạy chương trình
- **Mở 2 terminal:**
```bash
# Terminal 1 - Server
cd server
npm run dev

# Terminal 2 - Client
cd client
npm run dev
```
# 3. ✨ Mô tả chức năng 
## Giao diện chính


<img width="1918" height="912" alt="image" src="https://github.com/user-attachments/assets/c12e87ad-744a-44e5-bc2b-63b7eb0e8671" />

## Các chức năng chính


<img width="2357" height="1088" alt="PersonalNotesMCP drawio" src="https://github.com/user-attachments/assets/8c78f353-cfac-4601-88b8-f572ccf56564" />

## Mô tả các chức năng 

- # Thêm, đọc, sửa, xóa một ghi chú:
  - ### Thêm một note tại nút Create Note
  - ### Chọn một note tại Note List để xem nội dung
  - ### Sửa trực tiếp một note tại Textarea
  - ### Xóa một note bằng cách hover vào nó tại Note List sẽ hiển thị icon thùng rác

- # Tìm kiếm, quản lý ghi chú :
  - ### Tìm kiếm một ghi chú trên thanh Searchbox
  - ### Xem các lưu trữ đã lưu tại Note List
  
- # Tóm tắt nội dung ghi chú bằng AI:
  - ### Sử dụng Model Llama 3.2 để tóm tắt nội dung ghi chú
  - ### Hiển thị nội dung tóm tắt trên mỗi ghi chú tại Note List
  - ### Hover vào 1 ghi chú trên Note List sẽ hiển thị toàn bộ nội dung tóm tắt

- # Tích hợp MCP cung cấp các công cụ 
  - ### 1. note_create - Tạo ghi chú mới
  - ### 2. note_read - Đọc một ghi chú
  - ### 3. note_update - Cập nhật ghi chú
  - ### 4. note_list - Liệt kê ghi chú
  - ### 5. note_search - Tìm kiếm ghi chú
  - ### 6. note_summarize - Tạo tóm tắt cho ghi chú
## Ví dụ : 
  <img width="1919" height="1018" alt="image" src="https://github.com/user-attachments/assets/b58f51f6-5933-4131-aa47-299844e139f5" />
  
## Ví dụ :
  <img width="1919" height="1022" alt="image" src="https://github.com/user-attachments/assets/7c3276ef-c5ce-4514-ab74-1828b28fd7eb" />
  
- # Các chức năng khác
  - ### Thanh công cụ hỗ trợ in đậm, in nghiêng, tô màu chữ
  - ### Ghim một ghi chú, những ghi chú được ghim sẽ được ưu tiên hiển thị trước trên Note List
  - ### Lưu trữ một ghi chú
  - ### Chế độ auto-save tự động lưu nội dung ghi chú mỗi 500ms
  - ### Bộ lọc ghi chú, sắp xếp ghi chú theo thời gian hoặc thứ tự bảng chữ cái
  - ### Cho phép xuất ghi chú thành file .txt tại nút Export
  - ### Chế độ giao diện nền tối
# 4. 🚀Kết quả và phương hướng phát triển
## Kết quả đạt được : 
- **Hiểu được nguyên lý và quy trình xây dựng một MCP provider hoàn chỉnh.**
- **Nắm vững cách kết nối và trao đổi dữ liệu giữa client và server qua giao thức Model Context Protocol.**
- **Xây dựng thành công Personal Note MCP, tích hợp với Claude Desktop giúp tăng đáng kể hiệu suất làm việc và học tập.**
- **Tích lũy thêm kinh nghiệm về tích hợp hệ thống AI với công cụ cá nhân hóa trong môi trường làm việc thông minh.**
- **Có được cái nhìn sâu sắc về giải quyết vấn đề thực tế bằng lập trình phần mềm.**
## Phương hướng phát triển thêm : 
- **Xây dựng thêm nhiều tool như thống kê dữ liệu từ các ghi chú, đánh giá hiệu quả ghi chú, ...**
- **Mở rộng tính năng đồng bộ dữ liệu với các nền tảng khác như Google Calendar, Notion hoặc Trello.**
- **Hướng đến khả năng chia sẻ hoặc cộng tác giữa nhiều người dùng trong cùng hệ thống ghi chú.**
- **Tối ưu hiệu suất xử lý dữ liệu, đảm bảo phản hồi nhanh và ổn định khi số lượng ghi chú tăng.**
- **Xây dựng khả năng nhắc việc thời gian thực.**