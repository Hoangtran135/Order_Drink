import express from 'express';
import { Product } from '../types';
import { getAllProducts } from '../services/productService';
import { query } from '../config/db';

const router = express.Router();

const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập để xem gợi ý' });
  }
  next();
};

router.get('/personalized', requireAuth, async (req, res) => {
  try {
    const recommendations = await getPersonalizedRecommendations(req.session.userId!, parseInt(req.query.limit as string) || 6);
    res.json({ recommendations, total: recommendations.length });
  } catch (error) {
    console.error('Error fetching personalized recommendations:', error);
    res.status(500).json({ message: 'Lỗi tải gợi ý cá nhân' });
  }
});

router.get('/trending', async (req, res) => {
  try {
    const trendingProducts = await getTrendingProducts(parseInt(req.query.limit as string) || 6);
    res.json({ trending: trendingProducts, total: trendingProducts.length });
  } catch (error) {
    console.error('Error fetching trending products:', error);
    res.status(500).json({ message: 'Lỗi tải sản phẩm trending' });
  }
});

router.get('/similar/:productId', async (req, res) => {
  try {
    const productId = parseInt(req.params.productId);
    const allProducts = await getAllProducts();
    const product = allProducts.find(p => p.id === productId);
    if (!product) {
      return res.status(404).json({ message: 'Sản phẩm không tồn tại' });
    }
    const similarProducts = await getSimilarProducts(productId, parseInt(req.query.limit as string) || 4);
    res.json({ product, similar: similarProducts, total: similarProducts.length });
  } catch (error) {
    console.error('Error fetching similar products:', error);
    res.status(500).json({ message: 'Lỗi tải sản phẩm tương tự' });
  }
});

router.get('/category/:category', async (req, res) => {
  try {
    const category = req.params.category;
    const limit = parseInt(req.query.limit as string) || 6;
    const allProducts = await getAllProducts();
    const categoryProducts = allProducts.filter(p => p.category === category && p.available).slice(0, limit);
    res.json({ category, products: categoryProducts, total: categoryProducts.length });
  } catch (error) {
    console.error('Error fetching category recommendations:', error);
    res.status(500).json({ message: 'Lỗi tải gợi ý theo danh mục' });
  }
});

// Get frequently bought together
router.get('/frequently-bought-together/:productId', async (req, res) => {
  try {
    const productId = parseInt(req.params.productId);
    const limit = parseInt(req.query.limit as string) || 4;

    const frequentlyBoughtTogether = await getFrequentlyBoughtTogether(productId, limit);

    res.json({
      productId,
      products: frequentlyBoughtTogether,
      total: frequentlyBoughtTogether.length
    });
  } catch (error) {
    console.error('Error fetching frequently bought together:', error);
    res.status(500).json({ message: 'Lỗi tải sản phẩm thường mua cùng' });
  }
});


// Helper functions
async function getPersonalizedRecommendations(userId: number, limit: number): Promise<Product[]> {
  const [allProducts, favoritesResult, ordersResult] = await Promise.all([
    getAllProducts(),
    query('SELECT drink_id FROM tbl_favorites WHERE user_id = ?', [userId]) as Promise<any[]>,
    query('SELECT DISTINCT od.food_id FROM tbl_order o JOIN tbl_order_details od ON o.id = od.order_id WHERE o.u_id = ?', [userId]) as Promise<any[]>
  ]);
  
  const favoriteProductIds = favoritesResult.map(f => f.drink_id);
  const purchaseHistory = ordersResult.map(o => o.food_id);
  const favoriteCategories = [...new Set(allProducts.filter(p => favoriteProductIds.includes(p.id)).map(p => p.category))];
  const similarCategories = await getSimilarCategories(favoriteCategories);
  
  const recommendedProducts = allProducts.filter(p => 
    p.available && 
    !purchaseHistory.includes(p.id) &&
    (favoriteCategories.includes(p.category) || similarCategories.includes(p.category))
  );
  
  return [...new Map(recommendedProducts.map(p => [p.id, p])).values()].slice(0, limit);
}

async function getTrendingProducts(limit: number): Promise<Product[]> {
  // Get trending products based on sales data from tbl_order_details
  const trendingResult = await query(
    `SELECT od.food_id, SUM(od.quantity) as total_sold 
     FROM tbl_order_details od 
     JOIN tbl_order o ON od.order_id = o.id 
     WHERE o.order_date >= DATE_SUB(NOW(), INTERVAL 30 DAY)
     GROUP BY od.food_id 
     ORDER BY total_sold DESC 
     LIMIT ?`,
    [limit * 2] // Get more to filter by available
  ) as any[];

  const trendingProductIds = trendingResult.map(r => r.food_id);
  const allProducts = await getAllProducts();
  
  return trendingProductIds
    .map(id => allProducts.find(p => p.id === id))
    .filter(p => p && p.available)
    .slice(0, limit) as Product[];
}

async function getSimilarProducts(productId: number, limit: number): Promise<Product[]> {
  const allProducts = await getAllProducts();
  const product = allProducts.find(p => p.id === productId);
  if (!product) return [];

  return allProducts
    .filter(p => 
      p.id !== productId && 
      p.category === product.category && 
      p.available
    )
    .slice(0, limit);
}

async function getFrequentlyBoughtTogether(productId: number, limit: number): Promise<Product[]> {
  // Get frequently bought together from order history
  const frequentlyBoughtResult = await query(
    `SELECT od2.food_id, COUNT(*) as count
     FROM tbl_order_details od1
     JOIN tbl_order_details od2 ON od1.order_id = od2.order_id
     WHERE od1.food_id = ? AND od2.food_id != ?
     GROUP BY od2.food_id
     ORDER BY count DESC
     LIMIT ?`,
    [productId, productId, limit]
  ) as any[];

  const relatedProductIds = frequentlyBoughtResult.map(r => r.food_id);
  const allProducts = await getAllProducts();
  
  return relatedProductIds
    .map(id => allProducts.find(p => p.id === id))
    .filter(p => p && p.available)
    .slice(0, limit) as Product[];
}

async function getSimilarCategories(categories: string[]): Promise<string[]> {
  if (categories.length === 0) return [];
  
  const placeholders = categories.map(() => '?').join(',');
  const categoryIdsResult = await query(
    `SELECT id, title FROM tbl_category WHERE title IN (${placeholders}) AND active = ?`,
    [...categories, 'Yes']
  ) as any[];
  
  if (categoryIdsResult.length === 0) return [];
  
  const categoryIds = categoryIdsResult.map(c => c.id);
  
  if (categoryIds.length === 0) return [];
  
  const idPlaceholders = categoryIds.map(() => '?').join(',');
  const similarResult = await query(
    `SELECT DISTINCT d2.category_id, COUNT(*) as co_purchase_count
     FROM tbl_order_details od1
     JOIN tbl_drink d1 ON od1.food_id = d1.id
     JOIN tbl_order_details od2 ON od1.order_id = od2.order_id
     JOIN tbl_drink d2 ON od2.food_id = d2.id
     WHERE d1.category_id IN (${idPlaceholders}) 
       AND d2.category_id NOT IN (${idPlaceholders})
       AND d1.active = 'Yes' 
       AND d2.active = 'Yes'
     GROUP BY d2.category_id
     ORDER BY co_purchase_count DESC
     LIMIT 5`,
    [...categoryIds, ...categoryIds]
  ) as any[];
  
  const similarCategoryIds = similarResult.map(r => r.category_id);
  
  if (similarCategoryIds.length === 0) return [];
  
  const similarPlaceholders = similarCategoryIds.map(() => '?').join(',');
  const similarCategoriesResult = await query(
    `SELECT title FROM tbl_category WHERE id IN (${similarPlaceholders}) AND active = ?`,
    [...similarCategoryIds, 'Yes']
  ) as any[];
  
  return similarCategoriesResult.map(c => c.title);
}


router.post('/preferences', requireAuth, async (req, res) => {
  try {
    const { productId } = req.body;
    if (productId) {
      const existing = await query('SELECT id FROM tbl_favorites WHERE user_id = ? AND drink_id = ?', [req.session.userId!, productId]) as any[];
      if (existing.length === 0) {
        await query('INSERT INTO tbl_favorites (user_id, drink_id) VALUES (?, ?)', [req.session.userId!, productId]);
      }
    }
    res.json({ message: 'Cập nhật sở thích thành công' });
  } catch (error) {
    console.error('Error updating preferences:', error);
    res.status(500).json({ message: 'Lỗi cập nhật sở thích' });
  }
});

export { router as recommendationRoutes };
