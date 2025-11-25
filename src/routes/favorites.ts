import express from 'express';
import {
  getFavoritesByUserId,
  isFavorite,
  addFavorite,
  removeFavorite,
  toggleFavorite
} from '../services/favoriteService';

const router = express.Router();

// Middleware to check authentication
const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập để sử dụng danh sách yêu thích' });
  }
  next();
};

// Get user's favorites
router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const userFavorites = await getFavoritesByUserId(userId);
    res.json(userFavorites);
  } catch (error) {
    console.error('Error fetching favorites:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách yêu thích' });
  }
});

// Add to favorites
router.post('/add', requireAuth, async (req, res) => {
  try {
    const { productId } = req.body;
    const userId = req.session.userId!;

    if (!productId) {
      return res.status(400).json({ message: 'Vui lòng cung cấp productId' });
    }

    const favorite = await addFavorite(userId, productId);

    res.json({
      message: 'Đã thêm vào danh sách yêu thích',
      favorite
    });
  } catch (error: any) {
    console.error('Error adding favorite:', error);
    if (error.message === 'Sản phẩm đã có trong danh sách yêu thích') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Lỗi khi thêm vào danh sách yêu thích' });
  }
});

// Remove from favorites
router.delete('/remove/:productId', requireAuth, async (req, res) => {
  try {
    const productId = parseInt(req.params.productId);
    const userId = req.session.userId!;

    if (isNaN(productId)) {
      return res.status(400).json({ message: 'ID sản phẩm không hợp lệ' });
    }

    await removeFavorite(userId, productId);

    res.json({ message: 'Đã xóa khỏi danh sách yêu thích' });
  } catch (error) {
    console.error('Error removing favorite:', error);
    res.status(500).json({ message: 'Lỗi khi xóa khỏi danh sách yêu thích' });
  }
});

// Check if product is in favorites
router.get('/check/:productId', requireAuth, async (req, res) => {
  try {
    const productId = parseInt(req.params.productId);
    const userId = req.session.userId!;

    if (isNaN(productId)) {
      return res.status(400).json({ message: 'ID sản phẩm không hợp lệ' });
    }

    const favoriteStatus = await isFavorite(userId, productId);

    res.json({ isFavorite: favoriteStatus });
  } catch (error) {
    console.error('Error checking favorite:', error);
    res.status(500).json({ message: 'Lỗi khi kiểm tra trạng thái yêu thích' });
  }
});

// Toggle favorite status
router.post('/toggle', requireAuth, async (req, res) => {
  try {
    const { productId } = req.body;
    const userId = req.session.userId!;

    if (!productId) {
      return res.status(400).json({ message: 'Vui lòng cung cấp productId' });
    }

    const result = await toggleFavorite(userId, productId);

    res.json({
      message: result.isFavorite 
        ? 'Đã thêm vào danh sách yêu thích' 
        : 'Đã xóa khỏi danh sách yêu thích',
      isFavorite: result.isFavorite,
      favorite: result.favorite
    });
  } catch (error) {
    console.error('Error toggling favorite:', error);
    res.status(500).json({ message: 'Lỗi khi thay đổi trạng thái yêu thích' });
  }
});

// Get favorite products with pagination
router.get('/products', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const userFavorites = await getFavoritesByUserId(userId);

    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedFavorites = userFavorites.slice(startIndex, endIndex);

    res.json({
      products: paginatedFavorites,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(userFavorites.length / limit),
        totalItems: userFavorites.length,
        itemsPerPage: limit
      }
    });
  } catch (error) {
    console.error('Error fetching favorite products:', error);
    res.status(500).json({ message: 'Lỗi khi lấy danh sách sản phẩm yêu thích' });
  }
});

export { router as favoriteRoutes };
