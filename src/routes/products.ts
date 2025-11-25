import express from 'express';
import {
  getAllProducts,
  getProductById,
  getProductsByCategoryName,
  getFeaturedProducts,
  searchProducts,
  getAllCategories
} from '../services/productService';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    res.json(await getAllProducts());
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách sản phẩm' });
  }
});

router.get('/featured', async (req, res) => {
  try {
    res.json(await getFeaturedProducts());
  } catch (error) {
    console.error('Error fetching featured products:', error);
    res.status(500).json({ message: 'Lỗi khi lấy sản phẩm nổi bật' });
  }
});

router.get('/search', async (req, res) => {
  try {
    const keyword = req.query.q as string;
    if (!keyword) {
      return res.status(400).json({ message: 'Vui lòng nhập từ khóa tìm kiếm' });
    }
    res.json(await searchProducts(keyword));
  } catch (error) {
    console.error('Error searching products:', error);
    res.status(500).json({ message: 'Lỗi khi tìm kiếm sản phẩm' });
  }
});

router.get('/categories', async (req, res) => {
  try {
    res.json(await getAllCategories());
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách danh mục' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: 'ID sản phẩm không hợp lệ' });
    }
    const product = await getProductById(id);
    if (!product) {
      return res.status(404).json({ message: 'Sản phẩm không tồn tại' });
    }
    res.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ message: 'Lỗi khi lấy thông tin sản phẩm' });
  }
});

router.get('/category/:category', async (req, res) => {
  try {
    res.json(await getProductsByCategoryName(req.params.category));
  } catch (error) {
    console.error('Error fetching products by category:', error);
    res.status(500).json({ message: 'Lỗi khi lấy sản phẩm theo danh mục' });
  }
});

export { router as productRoutes };
