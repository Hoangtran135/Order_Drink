import express from 'express';
import { query } from '../config/db';

const router = express.Router();

router.post('/process', async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId) {
      return res.status(400).json({ message: 'Thiếu thông tin đơn hàng' });
    }
    await query('UPDATE tbl_order SET status = ? WHERE id = ?', [1, orderId]);
    res.json({ success: true, message: 'Thanh toán thành công', orderId });
  } catch (error) {
    console.error('Error processing payment:', error);
    res.status(500).json({ message: 'Lỗi xử lý thanh toán' });
  }
});

router.get('/methods', async (req, res) => {
  try {
    const paymentMethods = await query('SELECT pm_id, pm_name, STATUS FROM tbl_payment WHERE STATUS = 1', []) as any[];
    const methods = paymentMethods.map(pm => ({
      id: pm.pm_id.toString(),
      name: pm.pm_name,
      description: pm.pm_name
    }));
    res.json({ methods });
  } catch (error) {
    console.error('Error fetching payment methods:', error);
    res.status(500).json({ message: 'Lỗi tải phương thức thanh toán' });
  }
});

export { router as paymentRoutes };
