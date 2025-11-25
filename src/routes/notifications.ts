import express from 'express';
import {
  getNotificationsByUserId,
  getUnreadCount,
  createNotification,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  deleteAllNotifications
} from '../services/notificationService';

const router = express.Router();

// Middleware to check authentication
const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập để xem thông báo' });
  }
  next();
};

// Get user notifications
router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const unreadOnly = req.query.unread === 'true';

    const result = await getNotificationsByUserId(userId, {
      page,
      limit,
      unreadOnly
    });

    res.json({
      notifications: result.notifications,
      unreadCount: result.unreadCount,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(result.total / limit),
        totalItems: result.total,
        itemsPerPage: limit
      }
    });
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Lỗi khi lấy thông báo' });
  }
});

// Mark notification as read
router.put('/:notificationId/read', requireAuth, async (req, res) => {
  try {
    const notificationId = parseInt(req.params.notificationId);
    const userId = req.session.userId!;

    if (isNaN(notificationId)) {
      return res.status(400).json({ message: 'ID thông báo không hợp lệ' });
    }

    const success = await markAsRead(notificationId, userId);
    
    if (!success) {
      return res.status(404).json({ message: 'Không tìm thấy thông báo' });
    }

    res.json({
      message: 'Đã đánh dấu thông báo là đã đọc'
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    res.status(500).json({ message: 'Lỗi khi đánh dấu thông báo' });
  }
});

// Mark all notifications as read
router.put('/read-all', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    await markAllAsRead(userId);

    res.json({ message: 'Đã đánh dấu tất cả thông báo là đã đọc' });
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    res.status(500).json({ message: 'Lỗi khi đánh dấu tất cả thông báo' });
  }
});

// Delete notification
router.delete('/:notificationId', requireAuth, async (req, res) => {
  try {
    const notificationId = parseInt(req.params.notificationId);
    const userId = req.session.userId!;

    if (isNaN(notificationId)) {
      return res.status(400).json({ message: 'ID thông báo không hợp lệ' });
    }

    const success = await deleteNotification(notificationId, userId);
    
    if (!success) {
      return res.status(404).json({ message: 'Không tìm thấy thông báo' });
    }

    res.json({ message: 'Đã xóa thông báo' });
  } catch (error) {
    console.error('Error deleting notification:', error);
    res.status(500).json({ message: 'Lỗi khi xóa thông báo' });
  }
});

// Delete all notifications
router.delete('/all', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    await deleteAllNotifications(userId);

    res.json({ message: 'Đã xóa tất cả thông báo' });
  } catch (error) {
    console.error('Error deleting all notifications:', error);
    res.status(500).json({ message: 'Lỗi khi xóa tất cả thông báo' });
  }
});

// Get unread count
router.get('/unread-count', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const unreadCount = await getUnreadCount(userId);

    res.json({ unreadCount });
  } catch (error) {
    console.error('Error fetching unread count:', error);
    res.status(500).json({ message: 'Lỗi khi lấy số lượng thông báo chưa đọc' });
  }
});

// Create notification (for admin or system)
router.post('/create', requireAuth, async (req, res) => {
  try {
    const { userId, title, message, type, data } = req.body;

    if (!userId || !title || !message) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin' });
    }

    const newNotification = await createNotification(
      userId,
      title,
      message,
      type || 'info',
      data
    );

    res.json({
      message: 'Tạo thông báo thành công',
      notification: newNotification
    });
  } catch (error) {
    console.error('Error creating notification:', error);
    res.status(500).json({ message: 'Lỗi khi tạo thông báo' });
  }
});

export { router as notificationRoutes };
