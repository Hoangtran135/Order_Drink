import { query } from '../config/db';
import { Notification } from '../types';

export interface NotificationDB {
  id: number;
  user_id: number;
  title: string;
  message: string | null;
  type: string | null;
  is_read: number;
  created_at: Date;
  data: string | null; // JSON string
}

/**
 * Lấy tất cả notifications của user
 */
export async function getNotificationsByUserId(
  userId: number,
  options?: {
    page?: number;
    limit?: number;
    unreadOnly?: boolean;
  }
): Promise<{ notifications: Notification[]; total: number; unreadCount: number }> {
  try {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const offset = (page - 1) * limit;

    let sql = 'SELECT * FROM tbl_notifications WHERE user_id = ?';
    const params: any[] = [userId];

    if (options?.unreadOnly) {
      sql += ' AND is_read = 0';
    }

    sql += ' ORDER BY created_at DESC';

    // Get total count
    const countSql = sql.replace('SELECT *', 'SELECT COUNT(*) as total');
    const countResult = await query(countSql, params) as any[];
    const total = countResult[0].total;

    // Get unread count
    const unreadCountResult = await query(
      'SELECT COUNT(*) as total FROM tbl_notifications WHERE user_id = ? AND is_read = 0',
      [userId]
    ) as any[];
    const unreadCount = unreadCountResult[0].total;

    // Get paginated results - MySQL2 requires LIMIT/OFFSET as integers, not parameters
    sql += ` LIMIT ${parseInt(limit.toString())} OFFSET ${parseInt(offset.toString())}`;

    const results = await query(sql, params) as NotificationDB[];

    const notifications = results.map(mapNotificationDBToNotification);

    return {
      notifications,
      total,
      unreadCount
    };
  } catch (error) {
    console.error('Error fetching notifications by user id:', error);
    throw error;
  }
}

/**
 * Lấy số lượng notifications chưa đọc
 */
export async function getUnreadCount(userId: number): Promise<number> {
  try {
    const results = await query(
      'SELECT COUNT(*) as total FROM tbl_notifications WHERE user_id = ? AND is_read = 0',
      [userId]
    ) as any[];

    return results[0].total;
  } catch (error) {
    console.error('Error fetching unread count:', error);
    throw error;
  }
}

/**
 * Tạo notification mới
 */
export async function createNotification(
  userId: number,
  title: string,
  message: string,
  type: 'info' | 'success' | 'warning' | 'error' = 'info',
  data?: any
): Promise<Notification> {
  try {
    const dataJson = data ? JSON.stringify(data) : null;
    const result = await query(
      `INSERT INTO tbl_notifications (user_id, title, message, type, is_read, data, created_at) 
       VALUES (?, ?, ?, ?, 0, ?, NOW())`,
      [userId, title, message, type, dataJson]
    ) as any;

    return {
      id: result.insertId,
      userId,
      title,
      message,
      type,
      isRead: false,
      createdAt: new Date(),
      data
    };
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
}

/**
 * Đánh dấu notification là đã đọc
 */
export async function markAsRead(notificationId: number, userId: number): Promise<boolean> {
  try {
    await query(
      'UPDATE tbl_notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
      [notificationId, userId]
    );
    return true;
  } catch (error) {
    console.error('Error marking notification as read:', error);
    throw error;
  }
}

/**
 * Đánh dấu tất cả notifications là đã đọc
 */
export async function markAllAsRead(userId: number): Promise<boolean> {
  try {
    await query(
      'UPDATE tbl_notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0',
      [userId]
    );
    return true;
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    throw error;
  }
}

/**
 * Xóa notification
 */
export async function deleteNotification(notificationId: number, userId: number): Promise<boolean> {
  try {
    await query(
      'DELETE FROM tbl_notifications WHERE id = ? AND user_id = ?',
      [notificationId, userId]
    );
    return true;
  } catch (error) {
    console.error('Error deleting notification:', error);
    throw error;
  }
}

/**
 * Xóa tất cả notifications của user
 */
export async function deleteAllNotifications(userId: number): Promise<boolean> {
  try {
    await query(
      'DELETE FROM tbl_notifications WHERE user_id = ?',
      [userId]
    );
    return true;
  } catch (error) {
    console.error('Error deleting all notifications:', error);
    throw error;
  }
}

/**
 * Map NotificationDB to Notification
 */
function mapNotificationDBToNotification(notifDB: NotificationDB): Notification {
  let data: any = null;
  if (notifDB.data) {
    try {
      data = JSON.parse(notifDB.data);
    } catch (e) {
      // Ignore parse error
    }
  }

  return {
    id: notifDB.id,
    userId: notifDB.user_id,
    title: notifDB.title,
    message: notifDB.message || '',
    type: (notifDB.type as 'info' | 'success' | 'warning' | 'error') || 'info',
    isRead: notifDB.is_read === 1,
    createdAt: notifDB.created_at,
    data
  };
}

