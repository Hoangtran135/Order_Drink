import express from 'express';
import { CartItem } from '../types';
import {
  getOrdersByUserId,
  getOrderById,
  createOrder,
  updateOrderStatus
} from '../services/orderService';
import { getProductById } from '../services/productService';
import { query } from '../config/db';

const router = express.Router();

const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập để xem đơn hàng' });
  }
  next();
};

router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const userOrders = await getOrdersByUserId(userId);
    
    res.json(userOrders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách đơn hàng' });
  }
});

router.get('/:id', requireAuth, async (req, res) => {
  try {
    const orderId = parseInt(req.params.id);
    const userId = req.session.userId!;

    if (isNaN(orderId)) {
      return res.status(400).json({ message: 'ID đơn hàng không hợp lệ' });
    }

    const order = await getOrderById(orderId, userId);
    
    if (!order) {
      return res.status(404).json({ message: 'Đơn hàng không tồn tại' });
    }
    
    res.json(order);
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({ message: 'Lỗi khi lấy thông tin đơn hàng' });
  }
});

router.post('/', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const { deliveryAddress, phone, discount } = req.body;
    const cart: CartItem[] = req.session.cart || [];
    if (cart.length === 0) {
      return res.status(400).json({ message: 'Giỏ hàng trống' });
    }
    let totalAmount = 0;
    for (const item of cart) {
      const product = await getProductById(item.productId);
      if (product) totalAmount += product.price * item.quantity;
    }
    const discountAmount = discount || 0;
    const finalAmount = totalAmount - discountAmount;
    const newOrder = await createOrder(userId, cart, totalAmount, '1', deliveryAddress, phone, discountAmount);
    await query('UPDATE tbl_order SET total_amount = ?, status = ? WHERE id = ?', [finalAmount, 1, newOrder.id]);
    req.session.cart = [];
    res.json({
      message: 'Đặt hàng và thanh toán thành công',
      order: {
        ...newOrder,
        totalAmount: finalAmount,
        status: 'confirmed',
        paymentStatus: 'paid',
        finalAmount
      }
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ message: 'Lỗi khi tạo đơn hàng' });
  }
});

router.put('/:id/status', requireAuth, async (req, res) => {
  try {
    const orderId = parseInt(req.params.id);
    const { status } = req.body;
    
    if (isNaN(orderId) || !status) {
      return res.status(400).json({ message: 'Thông tin không hợp lệ' });
    }

    const validStatuses = ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Trạng thái không hợp lệ' });
    }

    const order = await getOrderById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Đơn hàng không tồn tại' });
    }

    await updateOrderStatus(orderId, status, req.session.userId);
    const updatedOrder = await getOrderById(orderId, req.session.userId);
    
    res.json({
      message: 'Đã cập nhật trạng thái đơn hàng',
      order: updatedOrder
    });
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ message: 'Lỗi khi cập nhật trạng thái đơn hàng' });
  }
});

router.put('/:id/cancel', requireAuth, async (req, res) => {
  try {
    const orderId = parseInt(req.params.id);
    const userId = req.session.userId!;

    if (isNaN(orderId)) {
      return res.status(400).json({ message: 'ID đơn hàng không hợp lệ' });
    }

    const order = await getOrderById(orderId, userId);
    if (!order) {
      return res.status(404).json({ message: 'Đơn hàng không tồn tại' });
    }
    
    if (order.status === 'delivered' || order.status === 'cancelled') {
      return res.status(400).json({ message: 'Không thể hủy đơn hàng này' });
    }
    
    await updateOrderStatus(orderId, 'cancelled', userId);
    const cancelledOrder = await getOrderById(orderId, userId);
    
    res.json({
      message: 'Đã hủy đơn hàng',
      order: cancelledOrder
    });
  } catch (error) {
    console.error('Error cancelling order:', error);
    res.status(500).json({ message: 'Lỗi khi hủy đơn hàng' });
  }
});

export { router as orderRoutes };
