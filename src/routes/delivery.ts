import express from 'express';
import { Order } from '../types';
import { getOrdersByUserId, getOrderById } from '../services/orderService';
import { query } from '../config/db';

const router = express.Router();

function getOrderTracking(orderStatus: number, orderDate: Date): any[] {
  const tracking: any[] = [];
  const baseTime = new Date(orderDate);
  const statusConfig: { [key: string]: { message: string; location: string } } = {
    pending: { message: 'Đơn hàng đang chờ xử lý', location: 'Cửa hàng' },
    confirmed: { message: 'Đơn hàng đã được xác nhận', location: 'Cửa hàng' },
    preparing: { message: 'Đang chuẩn bị đồ uống', location: 'Cửa hàng' },
    ready: { message: 'Đồ uống đã sẵn sàng', location: 'Cửa hàng' },
    delivered: { message: 'Đã giao hàng thành công', location: 'Địa chỉ giao hàng' },
    cancelled: { message: 'Đơn hàng đã bị hủy', location: 'Cửa hàng' }
  };

  tracking.push({ id: 1, status: 'pending', ...statusConfig.pending, timestamp: baseTime });

  if (orderStatus >= 1) {
    tracking.push({ id: 2, status: 'confirmed', ...statusConfig.confirmed, timestamp: baseTime });
  }

  if (orderStatus >= 1 && orderStatus < 2) {
    tracking.push({ id: 3, status: 'preparing', ...statusConfig.preparing, timestamp: baseTime });
    tracking.push({ id: 4, status: 'ready', ...statusConfig.ready, timestamp: baseTime });
  }

  if (orderStatus === 2) {
    tracking.push({ id: 5, status: 'delivered', ...statusConfig.delivered, timestamp: baseTime });
  }

  if (orderStatus === 3) {
    tracking.push({ id: 6, status: 'cancelled', ...statusConfig.cancelled, timestamp: baseTime });
  }

  return tracking;
}

const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập để theo dõi giao hàng' });
  }
  next();
};

router.get('/track/:orderId', requireAuth, async (req, res) => {
  try {
    const orderId = parseInt(req.params.orderId);
    const userId = req.session.userId!;
    const order = await getOrderById(orderId, userId);
    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }
    const orderResult = await query('SELECT status, order_date FROM tbl_order WHERE id = ?', [orderId]) as any[];
    if (orderResult.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }
    const tracking = getOrderTracking(orderResult[0].status, orderResult[0].order_date);
    res.json({ order, tracking, currentStatus: order.status });
  } catch (error) {
    console.error('Error fetching delivery tracking:', error);
    res.status(500).json({ message: 'Lỗi tải thông tin giao hàng' });
  }
});

router.get('/my-deliveries', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const userOrders = await getOrdersByUserId(userId);
    const deliveries = await Promise.all(
      userOrders.map(async (order) => {
        const orderResult = await query('SELECT status, order_date FROM tbl_order WHERE id = ?', [order.id]) as any[];
        const orderStatus = orderResult[0]?.status || 0;
        const orderDate = orderResult[0]?.order_date || order.createdAt;
        return {
          order,
          tracking: getOrderTracking(orderStatus, orderDate),
          currentStatus: order.status
        };
      })
    );
    res.json(deliveries);
  } catch (error) {
    console.error('Error fetching user deliveries:', error);
    res.status(500).json({ message: 'Lỗi tải danh sách giao hàng' });
  }
});

router.put('/update-status/:orderId', requireAuth, async (req, res) => {
  try {
    const orderId = parseInt(req.params.orderId);
    const { status } = req.body;
    const order = await getOrderById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }
    const { updateOrderStatus } = await import('../services/orderService');
    await updateOrderStatus(orderId, status);
    const updatedOrder = await getOrderById(orderId);
    if (!updatedOrder) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }
    const orderResult = await query('SELECT status, order_date FROM tbl_order WHERE id = ?', [orderId]) as any[];
    const tracking = getOrderTracking(orderResult[0]?.status || 0, orderResult[0]?.order_date || updatedOrder.createdAt);
    res.json({ message: 'Cập nhật trạng thái giao hàng thành công', order: updatedOrder, tracking });
  } catch (error) {
    console.error('Error updating delivery status:', error);
    res.status(500).json({ message: 'Lỗi cập nhật trạng thái giao hàng' });
  }
});

router.get('/stats', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const userOrders = await getOrdersByUserId(userId);
    const deliveredOrders = userOrders.filter(o => o.status === 'delivered');
    const stats = {
      totalOrders: userOrders.length,
      deliveredOrders: deliveredOrders.length,
      pendingOrders: userOrders.filter(o => ['pending', 'confirmed', 'preparing', 'ready'].includes(o.status)).length,
      cancelledOrders: userOrders.filter(o => o.status === 'cancelled').length,
      averageDeliveryTime: deliveredOrders.length === 0 ? 0 : Math.round(
        deliveredOrders.reduce((sum, order) => sum + (new Date().getTime() - new Date(order.createdAt).getTime()), 0) /
        deliveredOrders.length / (1000 * 60)
      )
    };
    res.json(stats);
  } catch (error) {
    console.error('Error fetching delivery stats:', error);
    res.status(500).json({ message: 'Lỗi tải thống kê giao hàng' });
  }
});

export { router as deliveryRoutes };
