# Order Drink - Ứng dụng đặt đồ uống trực tuyến

Ứng dụng web đặt đồ uống trực tuyến được xây dựng bằng TypeScript và Node.js với Express framework. Giao diện hiện đại, responsive và tối ưu cho trải nghiệm người dùng. Hệ thống hỗ trợ đầy đủ các chức năng từ xem sản phẩm, quản lý giỏ hàng, đặt hàng đến quản trị hệ thống.

## Tính năng chính

### Người dùng chưa đăng nhập
- Xem danh sách sản phẩm với phân trang và tìm kiếm
- Xem chi tiết sản phẩm với hình ảnh và mô tả
- Tìm kiếm sản phẩm theo tên
- Lọc sản phẩm theo danh mục
- Xem sản phẩm nổi bật
- Trang đăng nhập/đăng ký riêng biệt

### Người dùng đã đăng nhập
- Tất cả tính năng của người dùng chưa đăng nhập
- Thêm sản phẩm vào giỏ hàng
- Quản lý giỏ hàng (thêm, xóa, cập nhật số lượng)
- Xem lịch sử đơn hàng với chi tiết đầy đủ
- Theo dõi trạng thái đơn hàng
- Danh sách yêu thích (thêm/xóa sản phẩm yêu thích)
- Đánh giá và bình luận sản phẩm
- Quản lý thông tin cá nhân (xem/chỉnh sửa)
- Đổi mật khẩu với xác thực
- Nhận thông báo về đơn hàng
- Đăng xuất

### Quản trị viên
- Dashboard quản trị với thống kê tổng quan
- Quản lý sản phẩm (thêm, sửa, xóa, upload hình ảnh)
- Quản lý đơn hàng (xem danh sách, cập nhật trạng thái)
- Quản lý người dùng (xem danh sách, thông tin chi tiết)
- Thống kê doanh thu theo ngày/tháng/năm
- Thống kê sản phẩm bán chạy
- Thống kê người dùng và đơn hàng
- Gửi thông báo đến người dùng

## Yêu cầu hệ thống

- **Node.js** >= 16.0.0
- **npm** >= 8.0.0
- **TypeScript** >= 5.0.0
- **MySQL** >= 5.7 hoặc MySQL 8.0+
- **Git** (để clone repository)

## Cài đặt và chạy

### 1. Clone repository
```bash
git clone https://github.com/Hoangtran135/Order_Drink.git
cd Order_Drink-main
```

### 2. Cài đặt dependencies
```bash
npm install
```

### 3. Cấu hình database

#### Tạo database MySQL:
```sql
CREATE DATABASE orderdrink CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

#### Import database schema (nếu có file SQL):
```bash
mysql -u root -p orderdrink < orderdrink3.sql
```

#### Cấu hình kết nối database

Tạo file `.env` trong thư mục gốc:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=12345678
DB_NAME=orderdrink
PORT=3000
NODE_ENV=development
```

Hoặc chỉnh sửa trực tiếp trong `src/config/db.config.ts` nếu không dùng `.env`.

#### Test kết nối database:
```bash
npm run test-db
```

**Lưu ý**: Đảm bảo MySQL đã được cài đặt và đang chạy. Nếu database chưa có bảng, bạn cần import file SQL hoặc tạo các bảng cần thiết.

### 4. Build TypeScript
```bash
npm run build
```

### 5. Chạy ứng dụng

#### Development mode (tự động reload khi code thay đổi):
```bash
npm run dev
```

#### Production mode:
```bash
npm start
```

#### Các scripts khác:
```bash
npm run watch          # Watch mode cho TypeScript (tự động compile)
npm run test-db        # Test kết nối database
npm run kill-port      # Dừng process trên port 3000 (Windows)
npm run restart        # Restart server
```

## Truy cập ứng dụng

Mở trình duyệt và truy cập: `http://localhost:3000`

## Tài khoản mẫu

**Admin:**
- Username: `admin`
- Password: `12345678`

**User:**
- Username: `user`
- Password: `12345678`

## Cấu trúc dự án

```
Order_Drink-main/
├── src/                      # Source code TypeScript
│   ├── server.ts            # Server chính (Express app)
│   ├── config/              # Cấu hình
│   │   ├── db.config.ts    # Cấu hình database
│   │   └── db.ts           # Kết nối MySQL pool
│   ├── types/               # Định nghĩa types
│   │   └── index.ts        # TypeScript interfaces
│   ├── routes/              # API routes
│   │   ├── auth.ts         # Xác thực (login, register, logout)
│   │   ├── profile.ts      # Quản lý profile
│   │   ├── products.ts     # Sản phẩm
│   │   ├── cart.ts         # Giỏ hàng
│   │   ├── orders.ts       # Đơn hàng
│   │   ├── payment.ts      # Thanh toán
│   │   ├── reviews.ts      # Đánh giá
│   │   ├── favorites.ts    # Yêu thích
│   │   ├── notifications.ts # Thông báo
│   │   ├── promotions.ts   # Khuyến mãi
│   │   ├── delivery.ts     # Giao hàng
│   │   ├── recommendations.ts # Gợi ý
│   │   ├── admin.ts        # Quản trị
│   │   └── analytics.ts    # Thống kê
│   ├── services/            # Business logic
│   │   ├── userService.ts  # Service người dùng
│   │   ├── productService.ts # Service sản phẩm
│   │   ├── orderService.ts # Service đơn hàng
│   │   ├── reviewService.ts # Service đánh giá
│   │   ├── favoriteService.ts # Service yêu thích
│   │   ├── notificationService.ts # Service thông báo
│   │   └── promotionService.ts # Service khuyến mãi
│   ├── scripts/             # Scripts tiện ích
│   │   └── test-connection.ts # Test kết nối database
│   └── images/              # Hình ảnh sản phẩm
│       └── *.jpg           # Các file ảnh sản phẩm
├── public/                   # Frontend static files
│   ├── index.html          # Trang chủ (SPA)
│   ├── styles.css          # CSS chính
│   ├── assets/             # Tài nguyên
│   │   └── images/        # Hình ảnh frontend
│   └── js/                 # JavaScript modules
│       ├── api.js          # API client (centralized)
│       ├── auth.js         # Xử lý đăng nhập/đăng ký
│       ├── cart.js         # Quản lý giỏ hàng
│       ├── products.js     # Hiển thị sản phẩm
│       ├── orders.js       # Quản lý đơn hàng
│       ├── admin.js        # Giao diện admin
│       ├── profile.js      # Quản lý profile
│       ├── favorites.js    # Danh sách yêu thích
│       ├── notifications.js # Thông báo
│       ├── navigation.js   # Điều hướng và routing
│       ├── state.js        # State management
│       ├── ui.js           # UI utilities
│       ├── utils.js        # Utilities
│       ├── validation.js   # Validation forms
│       └── events.js       # Event handlers
├── dist/                    # Build output (compiled JavaScript)
├── node_modules/            # Dependencies
├── package.json            # Dependencies và scripts
├── tsconfig.json           # TypeScript configuration
├── .gitignore             # Git ignore rules
└── README.md              # Documentation
```

## Công nghệ sử dụng

### Backend
- **Node.js** - Runtime environment
- **TypeScript** - Type-safe JavaScript
- **Express.js** - Web framework
- **Express Session** - Session management
- **MySQL2** - MySQL database driver với connection pooling
- **bcryptjs** - Mã hóa mật khẩu
- **CORS** - Cross-Origin Resource Sharing
- **dotenv** - Environment variables
- **jsonwebtoken** - JWT authentication (nếu cần)
- **moment** - Date/time manipulation
- **socket.io** - Real-time communication (nếu cần)

### Frontend
- **HTML5** - Markup
- **CSS3** - Styling với responsive design
- **Vanilla JavaScript** - No framework, pure JS
- **Modular Architecture** - Tách biệt các module JS
- **SPA (Single Page Application)** - Không reload trang

### Database
- **MySQL** - Relational database
  - Bảng users (người dùng)
  - Bảng products (sản phẩm)
  - Bảng orders (đơn hàng)
  - Bảng cart (giỏ hàng)
  - Bảng reviews (đánh giá)
  - Bảng favorites (yêu thích)
  - Bảng notifications (thông báo)
  - Và các bảng khác

## API Endpoints

### Authentication
- `POST /api/auth/login` - Đăng nhập
- `POST /api/auth/register` - Đăng ký
- `POST /api/auth/logout` - Đăng xuất
- `GET /api/auth/me` - Kiểm tra trạng thái đăng nhập
- `GET /api/auth/profile` - Lấy thông tin profile
- `PUT /api/auth/profile` - Cập nhật thông tin profile
- `POST /api/auth/change-password` - Đổi mật khẩu

### Products
- `GET /api/products` - Lấy danh sách sản phẩm
- `GET /api/products/:id` - Lấy chi tiết sản phẩm
- `GET /api/products/category/:category` - Lọc theo danh mục
- `GET /api/products/search?q=keyword` - Tìm kiếm
- `GET /api/products/featured` - Sản phẩm nổi bật

### Cart (Yêu cầu đăng nhập)
- `GET /api/cart` - Lấy giỏ hàng
- `POST /api/cart/add` - Thêm sản phẩm vào giỏ
- `PUT /api/cart/update` - Cập nhật số lượng
- `DELETE /api/cart/remove/:productId` - Xóa khỏi giỏ
- `DELETE /api/cart/clear` - Xóa toàn bộ giỏ hàng

### Orders (Yêu cầu đăng nhập)
- `GET /api/orders` - Lấy danh sách đơn hàng
- `GET /api/orders/:id` - Lấy chi tiết đơn hàng
- `POST /api/orders` - Tạo đơn hàng mới
- `PUT /api/orders/:id/status` - Cập nhật trạng thái
- `PUT /api/orders/:id/cancel` - Hủy đơn hàng

### Reviews (Yêu cầu đăng nhập)
- `GET /api/reviews/product/:productId` - Lấy đánh giá sản phẩm
- `POST /api/reviews` - Thêm đánh giá
- `PUT /api/reviews/:reviewId` - Cập nhật đánh giá
- `DELETE /api/reviews/:reviewId` - Xóa đánh giá

### Favorites (Yêu cầu đăng nhập)
- `GET /api/favorites` - Lấy danh sách yêu thích
- `POST /api/favorites/add` - Thêm vào yêu thích
- `DELETE /api/favorites/remove/:productId` - Xóa khỏi yêu thích
- `POST /api/favorites/toggle` - Bật/tắt yêu thích

### Admin (Yêu cầu quyền admin)
- `GET /api/admin/analytics` - Thống kê tổng quan
- `GET /api/admin/orders` - Quản lý đơn hàng
- `PUT /api/admin/orders/:orderId/status` - Cập nhật trạng thái đơn hàng
- `GET /api/admin/users` - Quản lý người dùng
- `GET /api/admin/products` - Quản lý sản phẩm
- `POST /api/admin/products` - Tạo sản phẩm mới
- `PUT /api/admin/products/:productId` - Cập nhật sản phẩm
- `DELETE /api/admin/products/:productId` - Xóa sản phẩm

### Analytics
- `GET /api/analytics/overview` - Tổng quan thống kê
- `GET /api/analytics/sales` - Thống kê doanh số
- `GET /api/analytics/revenue` - Thống kê doanh thu

## Kiến trúc và thiết kế

### Backend Architecture
- **MVC Pattern**: Routes (Controller) → Services (Model) → Database
- **Separation of Concerns**: Tách biệt routes, services, và database logic
- **Connection Pooling**: Sử dụng MySQL2 connection pool để tối ưu hiệu suất
- **Session-based Authentication**: Sử dụng express-session để quản lý phiên đăng nhập
- **Error Handling**: Xử lý lỗi tập trung với try-catch và error middleware

### Frontend Architecture
- **Modular JavaScript**: Mỗi module xử lý một chức năng cụ thể
- **SPA Navigation**: Điều hướng không reload trang
- **State Management**: Quản lý state tập trung trong `state.js`
- **API Client**: Tập trung tất cả API calls trong `api.js`
- **Event-driven**: Sử dụng event listeners để xử lý tương tác

### Database Design
- **Normalized Schema**: Database được chuẩn hóa để tránh dữ liệu trùng lặp
- **Foreign Keys**: Sử dụng foreign keys để đảm bảo tính toàn vẹn dữ liệu
- **Indexes**: Các trường thường xuyên query được đánh index

## Bảo mật

- **Password Hashing**: Mật khẩu được mã hóa bằng bcrypt với salt rounds = 10
- **Session Security**: Session được quản lý an toàn với express-session
- **Input Validation**: Kiểm tra dữ liệu đầu vào ở cả frontend và backend
- **SQL Injection Prevention**: Sử dụng parameterized queries
- **CORS Configuration**: Cấu hình CORS để bảo vệ API
- **Role-based Access Control**: Kiểm tra quyền truy cập cho các API admin

## Responsive Design

Ứng dụng được thiết kế responsive, hoạt động tốt trên:
- **Desktop** (1200px+): Layout đầy đủ với sidebar và nhiều cột
- **Tablet** (768px - 1199px): Layout điều chỉnh với ít cột hơn
- **Mobile** (320px - 767px): Layout dọc, menu hamburger, cards xếp chồng

## Troubleshooting

### Lỗi kết nối database
```bash
# Kiểm tra MySQL đã chạy chưa
# Windows: Services > MySQL
# Linux/Mac: sudo systemctl status mysql

# Test kết nối
npm run test-db
```

### Port đã được sử dụng
```bash
# Windows: Dừng process trên port 3000
npm run kill-port

# Hoặc thay đổi port trong .env
PORT=3001
```

### Lỗi TypeScript compilation
```bash
# Xóa dist folder và build lại
# Windows PowerShell
Remove-Item -Recurse -Force dist
npm run build

# Linux/Mac
rm -rf dist
npm run build
```

### Lỗi dependencies
```bash
# Xóa node_modules và cài lại
# Windows PowerShell
Remove-Item -Recurse -Force node_modules
npm install

# Linux/Mac
rm -rf node_modules
npm install
```

## Deployment

### Environment Variables
Tạo file `.env` trong thư mục gốc:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=orderdrink
PORT=3000
NODE_ENV=production
```

### Production Build
```bash
npm run build
npm start
```

### Lưu ý khi deploy
- Đảm bảo MySQL database đã được tạo và cấu hình đúng
- Cập nhật các biến môi trường trong `.env`
- Cấu hình firewall để mở port 3000 (hoặc port bạn sử dụng)
- Sử dụng process manager như PM2 cho production:
  ```bash
  npm install -g pm2
  pm2 start dist/server.js --name order-drink
  ```

## Repository

- **GitHub**: https://github.com/Hoangtran135/Order_Drink.git
- **Clone URL**: `git clone https://github.com/Hoangtran135/Order_Drink.git`

## License

MIT License

## Tác giả

**Hoangtran135** - Full Stack Developer
