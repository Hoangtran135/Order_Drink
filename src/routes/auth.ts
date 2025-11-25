import express from 'express';
import {
  getUserByUsername,
  getUserById,
  getUserByEmail,
  createUser,
  verifyPassword
} from '../services/userService';

const router = express.Router();

function formatUserResponse(user: any) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone || '',
    address: user.address || '',
    role: user.role !== undefined ? user.role : 0
  };
}

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu' });
    }
    const user = await getUserByUsername(username);
    if (!user) {
      return res.status(401).json({ message: 'Tên đăng nhập không tồn tại' });
    }
    if (!verifyPassword(password, user.password)) {
      return res.status(401).json({ message: 'Mật khẩu không đúng' });
    }
    req.session.userId = user.id;
    req.session.username = user.username;
    res.json({ message: 'Đăng nhập thành công', user: formatUserResponse(user) });
  } catch (error: any) {
    console.error('Login error:', error);
    if (error.code === 'ER_BAD_DB_ERROR') {
      return res.status(500).json({ message: 'Lỗi kết nối database. Vui lòng kiểm tra cấu hình database.' });
    }
    res.status(500).json({ message: 'Lỗi khi đăng nhập: ' + (error.message || 'Unknown error') });
  }
});

router.post('/register', async (req, res) => {
  try {
    const { username, email, password, fullName, phone, address } = req.body;
    if (await getUserByUsername(username)) {
      return res.status(400).json({ message: 'Tên đăng nhập đã tồn tại' });
    }
    if (await getUserByEmail(email)) {
      return res.status(400).json({ message: 'Email đã tồn tại' });
    }
    const newUser = await createUser(username, email, password, fullName, phone, address);
    req.session.userId = newUser.id;
    req.session.username = newUser.username;
    res.json({ message: 'Đăng ký thành công', user: formatUserResponse(newUser) });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: 'Lỗi khi đăng ký' });
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: 'Lỗi khi đăng xuất' });
    }
    res.json({ message: 'Đăng xuất thành công' });
  });
});

router.get('/me', async (req, res) => {
  try {
    if (req.session.userId) {
      const user = await getUserById(req.session.userId);
      if (user) {
        return res.json({ isAuthenticated: true, user: formatUserResponse(user) });
      }
    }
    res.json({ isAuthenticated: false });
  } catch (error) {
    console.error('Get me error:', error);
    res.json({ isAuthenticated: false });
  }
});

export { router as authRoutes };
