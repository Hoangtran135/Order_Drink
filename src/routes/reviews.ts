import express from 'express';
import {
  getReviewsByProductId,
  getReviewsByUserId,
  createReview,
  updateReview,
  deleteReview,
  hasUserReviewed
} from '../services/reviewService';

const router = express.Router();

// Middleware to check authentication
const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập để đánh giá' });
  }
  next();
};

// Get reviews for a product
router.get('/product/:productId', async (req, res) => {
  try {
    const productId = parseInt(req.params.productId);
    
    if (isNaN(productId)) {
      return res.status(400).json({ message: 'ID sản phẩm không hợp lệ' });
    }

    const productReviews = await getReviewsByProductId(productId);
    
    // Calculate average rating
    const averageRating = productReviews.length > 0 
      ? productReviews.reduce((sum, review) => sum + review.rating, 0) / productReviews.length 
      : 0;
    
    // Count ratings
    const ratingCounts = [1, 2, 3, 4, 5].map(rating => ({
      rating,
      count: productReviews.filter(r => r.rating === rating).length
    }));

    res.json({
      reviews: productReviews,
      averageRating: Math.round(averageRating * 10) / 10,
      totalReviews: productReviews.length,
      ratingCounts
    });
  } catch (error) {
    console.error('Error fetching reviews:', error);
    res.status(500).json({ message: 'Lỗi khi lấy đánh giá' });
  }
});

// Add a review
router.post('/', requireAuth, async (req, res) => {
  try {
    const { productId, rating, comment, imageName } = req.body;
    const userId = req.session.userId!;

    // Validate rating
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Đánh giá phải từ 1 đến 5 sao' });
    }

    if (!productId) {
      return res.status(400).json({ message: 'Vui lòng cung cấp productId' });
    }

    // Check if user already reviewed this product
    const existingReview = await hasUserReviewed(userId, productId);
    if (existingReview) {
      return res.status(400).json({ message: 'Bạn đã đánh giá sản phẩm này rồi' });
    }

    const newReview = await createReview(userId, productId, rating, comment, imageName);

    res.json({
      message: 'Đánh giá thành công',
      review: newReview
    });
  } catch (error) {
    console.error('Error creating review:', error);
    res.status(500).json({ message: 'Lỗi khi tạo đánh giá' });
  }
});

// Update a review
router.put('/:reviewId', requireAuth, async (req, res) => {
  try {
    const reviewId = parseInt(req.params.reviewId);
    const { rating, comment } = req.body;
    const userId = req.session.userId!;

    if (isNaN(reviewId)) {
      return res.status(400).json({ message: 'ID đánh giá không hợp lệ' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'Đánh giá phải từ 1 đến 5 sao' });
    }

    const success = await updateReview(reviewId, userId, rating, comment);
    
    if (!success) {
      return res.status(404).json({ message: 'Không tìm thấy đánh giá' });
    }

    res.json({
      message: 'Cập nhật đánh giá thành công'
    });
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(500).json({ message: 'Lỗi khi cập nhật đánh giá' });
  }
});

// Delete a review
router.delete('/:reviewId', requireAuth, async (req, res) => {
  try {
    const reviewId = parseInt(req.params.reviewId);
    const userId = req.session.userId!;

    if (isNaN(reviewId)) {
      return res.status(400).json({ message: 'ID đánh giá không hợp lệ' });
    }

    const success = await deleteReview(reviewId, userId);
    
    if (!success) {
      return res.status(404).json({ message: 'Không tìm thấy đánh giá' });
    }

    res.json({ message: 'Xóa đánh giá thành công' });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({ message: 'Lỗi khi xóa đánh giá' });
  }
});

// Get user's reviews
router.get('/user', requireAuth, async (req, res) => {
  try {
    const userId = req.session.userId!;
    const userReviews = await getReviewsByUserId(userId);

    res.json(userReviews);
  } catch (error) {
    console.error('Error fetching user reviews:', error);
    res.status(500).json({ message: 'Lỗi khi lấy đánh giá của người dùng' });
  }
});

export { router as reviewRoutes };
