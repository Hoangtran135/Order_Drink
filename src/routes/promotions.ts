import express from 'express';
import {
  getActivePromotions,
  getAllPromotions,
  getPromotionByCode,
  createPromotion,
  updatePromotion,
  deletePromotion,
  validatePromotionCode,
  incrementPromotionUsage
} from '../services/promotionService';

const router = express.Router();

// Middleware to check authentication
const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập để sử dụng mã giảm giá' });
  }
  next();
};

// Get all active promotions
router.get('/', async (req, res) => {
  try {
    const activePromotions = await getActivePromotions();
    res.json(activePromotions);
  } catch (error) {
    console.error('Error fetching promotions:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách khuyến mãi' });
  }
});

// Get promotion by code
router.get('/code/:code', async (req, res) => {
  try {
    const code = req.params.code;
    const promotion = await getPromotionByCode(code);
    
    if (!promotion) {
      return res.status(404).json({ message: 'Mã giảm giá không tồn tại hoặc đã hết hạn' });
    }

    res.json(promotion);
  } catch (error) {
    console.error('Error fetching promotion by code:', error);
    res.status(500).json({ message: 'Lỗi khi lấy thông tin mã giảm giá' });
  }
});

// Validate promotion code
router.post('/validate', requireAuth, async (req, res) => {
  try {
    const { code, orderAmount } = req.body;
    
    if (!code) {
      return res.status(400).json({ message: 'Vui lòng cung cấp mã giảm giá' });
    }

    if (!orderAmount || orderAmount < 0) {
      return res.status(400).json({ message: 'Vui lòng cung cấp số tiền đơn hàng' });
    }

    const validation = await validatePromotionCode(code, orderAmount);
    
    if (!validation.valid) {
      return res.status(400).json({ 
        valid: false,
        message: validation.message 
      });
    }

    res.json({
      valid: true,
      promotion: validation.promotion,
      discount: validation.discount,
      finalAmount: orderAmount - (validation.discount || 0)
    });
  } catch (error) {
    console.error('Error validating promotion:', error);
    res.status(500).json({ message: 'Lỗi khi kiểm tra mã giảm giá' });
  }
});

// Apply promotion code
router.post('/apply', requireAuth, async (req, res) => {
  try {
    const { code, orderAmount } = req.body;
    
    if (!code) {
      return res.status(400).json({ message: 'Vui lòng cung cấp mã giảm giá' });
    }

    if (!orderAmount || orderAmount < 0) {
      return res.status(400).json({ message: 'Vui lòng cung cấp số tiền đơn hàng' });
    }

    const validation = await validatePromotionCode(code, orderAmount);
    
    if (!validation.valid) {
      return res.status(400).json({ 
        message: validation.message 
      });
    }

    // Increment usage count
    await incrementPromotionUsage(code);

    res.json({
      message: 'Áp dụng mã giảm giá thành công',
      promotion: validation.promotion,
      discount: validation.discount,
      finalAmount: orderAmount - (validation.discount || 0)
    });
  } catch (error) {
    console.error('Error applying promotion:', error);
    res.status(500).json({ message: 'Lỗi khi áp dụng mã giảm giá' });
  }
});

// Admin: Create promotion
router.post('/admin/create', requireAuth, async (req, res) => {
  try {
    const { code, name, description, type, value, minOrderAmount, maxDiscount, startDate, endDate, usageLimit } = req.body;

    if (!code || !name || !type || !value) {
      return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin' });
    }

    // Check if code already exists
    const existingPromotion = await getPromotionByCode(code);
    if (existingPromotion) {
      return res.status(400).json({ message: 'Mã giảm giá đã tồn tại' });
    }

    const newPromotion = await createPromotion({
      code,
      name,
      description,
      type,
      value,
      minOrderAmount: minOrderAmount || 0,
      maxDiscount: maxDiscount || 0,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      usageLimit: usageLimit || 0
    });

    res.json({
      message: 'Tạo mã giảm giá thành công',
      promotion: newPromotion
    });
  } catch (error) {
    console.error('Error creating promotion:', error);
    res.status(500).json({ message: 'Lỗi khi tạo mã giảm giá' });
  }
});

// Admin: Update promotion
router.put('/admin/:id', requireAuth, async (req, res) => {
  try {
    const promotionId = parseInt(req.params.id);
    const { name, description, isActive, usageLimit } = req.body;

    if (isNaN(promotionId)) {
      return res.status(400).json({ message: 'ID mã giảm giá không hợp lệ' });
    }

    const success = await updatePromotion(promotionId, {
      name,
      description,
      isActive,
      usageLimit
    });

    if (!success) {
      return res.status(404).json({ message: 'Không tìm thấy mã giảm giá' });
    }

    const promotion = await getPromotionByCode(''); // Need to get by ID instead
    res.json({
      message: 'Cập nhật mã giảm giá thành công'
    });
  } catch (error) {
    console.error('Error updating promotion:', error);
    res.status(500).json({ message: 'Lỗi khi cập nhật mã giảm giá' });
  }
});

// Admin: Delete promotion
router.delete('/admin/:id', requireAuth, async (req, res) => {
  try {
    const promotionId = parseInt(req.params.id);

    if (isNaN(promotionId)) {
      return res.status(400).json({ message: 'ID mã giảm giá không hợp lệ' });
    }

    const success = await deletePromotion(promotionId);
    
    if (!success) {
      return res.status(404).json({ message: 'Không tìm thấy mã giảm giá' });
    }

    res.json({ message: 'Xóa mã giảm giá thành công' });
  } catch (error) {
    console.error('Error deleting promotion:', error);
    res.status(500).json({ message: 'Lỗi khi xóa mã giảm giá' });
  }
});

// Admin: Get all promotions
router.get('/admin', requireAuth, async (req, res) => {
  try {
    const promotions = await getAllPromotions();
    res.json(promotions);
  } catch (error) {
    console.error('Error fetching all promotions:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách mã giảm giá' });
  }
});

export { router as promotionRoutes };
