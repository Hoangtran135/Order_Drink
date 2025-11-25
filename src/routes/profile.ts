import express from 'express';
import { getUserById, updateUser, verifyPassword } from '../services/userService';

const router = express.Router();

const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.session.userId) {
    return res.status(401).json({ success: false, message: 'Chưa đăng nhập' });
  }
  next();
};

router.put('/profile', requireAuth, async (req, res) => {
  try {
    const { fullName, email, phone, address } = req.body;
    const success = await updateUser(req.session.userId!, { fullName, email, phone, address });
    if (!success) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }
    const user = await getUserById(req.session.userId!);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }
    res.json({
      success: true,
      message: 'Cập nhật thông tin thành công',
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        address: user.address
      }
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

router.post('/change-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await getUserById(req.session.userId!);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }
    if (!verifyPassword(currentPassword, user.password)) {
      return res.status(400).json({ success: false, message: 'Mật khẩu hiện tại không đúng' });
    }
    await updateUser(req.session.userId!, { password: newPassword });
    res.json({ success: true, message: 'Đổi mật khẩu thành công' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

router.get('/profile', requireAuth, async (req, res) => {
  try {
    const user = await getUserById(req.session.userId!);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng' });
    }
    res.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        address: user.address
      }
    });
  } catch (error) {
    console.error('Error getting profile:', error);
    res.status(500).json({ success: false, message: 'Lỗi server' });
  }
});

export default router;
