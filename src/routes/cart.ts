import express from 'express';
import { CartItem } from '../types';
import { getProductById } from '../services/productService';

const router = express.Router();

const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập để sử dụng giỏ hàng' });
  }
  next();
};

router.get('/', requireAuth, async (req, res) => {
  try {
    const cart: CartItem[] = req.session.cart || [];
    const cartWithProducts = await Promise.all(
      cart.map(async (item) => ({
        ...item,
        product: await getProductById(item.productId) || undefined
      }))
    );
    res.json(cartWithProducts);
  } catch (error) {
    console.error('Error fetching cart:', error);
    res.status(500).json({ message: 'Lỗi khi lấy giỏ hàng' });
  }
});

router.post('/add', requireAuth, async (req, res) => {
  try {
    const { productId, quantity } = req.body;
    const product = await getProductById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Sản phẩm không tồn tại' });
    }
    if (!product.available) {
      return res.status(400).json({ message: 'Sản phẩm hiện không có sẵn' });
    }
    let cart: CartItem[] = req.session.cart || [];
    const existingItem = cart.find(item => item.productId === productId);
    if (existingItem) {
      existingItem.quantity += quantity || 1;
    } else {
      cart.push({ productId, quantity: quantity || 1 });
    }
    req.session.cart = cart;
    res.json({ message: 'Đã thêm vào giỏ hàng', cart });
  } catch (error) {
    console.error('Error adding to cart:', error);
    res.status(500).json({ message: 'Lỗi khi thêm vào giỏ hàng' });
  }
});

router.put('/update', requireAuth, (req, res) => {
  const { productId, quantity } = req.body;
  let cart: CartItem[] = req.session.cart || [];
  const item = cart.find(item => item.productId === productId);
  if (!item) {
    return res.status(404).json({ message: 'Sản phẩm không có trong giỏ hàng' });
  }
  if (quantity <= 0) {
    cart = cart.filter(item => item.productId !== productId);
  } else {
    item.quantity = quantity;
  }
  req.session.cart = cart;
  res.json({ message: 'Đã cập nhật giỏ hàng', cart });
});

router.delete('/remove/:productId', requireAuth, (req, res) => {
  const productId = parseInt(req.params.productId);
  req.session.cart = (req.session.cart || []).filter(item => item.productId !== productId);
  res.json({ message: 'Đã xóa sản phẩm khỏi giỏ hàng', cart: req.session.cart });
});

router.delete('/clear', requireAuth, (req, res) => {
  req.session.cart = [];
  res.json({ message: 'Đã xóa toàn bộ giỏ hàng' });
});

export { router as cartRoutes };
