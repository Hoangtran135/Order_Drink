import { query } from '../config/db';
import { Review, User } from '../types';
import { getUserById } from './userService';

export interface ReviewDB {
  id: number;
  comment: string;
  rating: number;
  create_at: Date;
  u_id: number;
  f_id: number;
  image_name: string | null;
}

/**
 * Lấy tất cả reviews của một sản phẩm
 */
export async function getReviewsByProductId(productId: number): Promise<Review[]> {
  try {
    const results = await query(
      'SELECT * FROM tbl_review WHERE f_id = ? ORDER BY create_at DESC',
      [productId]
    ) as ReviewDB[];

    const reviews: Review[] = [];
    for (const reviewDB of results) {
      const user = await getUserById(reviewDB.u_id);
      reviews.push({
        id: reviewDB.id,
        userId: reviewDB.u_id,
        productId: reviewDB.f_id,
        rating: reviewDB.rating,
        comment: reviewDB.comment,
        createdAt: reviewDB.create_at,
        user: user || undefined
      });
    }

    return reviews;
  } catch (error) {
    console.error('Error fetching reviews by product id:', error);
    throw error;
  }
}

/**
 * Lấy tất cả reviews của một user
 */
export async function getReviewsByUserId(userId: number): Promise<Review[]> {
  try {
    const results = await query(
      'SELECT * FROM tbl_review WHERE u_id = ? ORDER BY create_at DESC',
      [userId]
    ) as ReviewDB[];

    const reviews: Review[] = [];
    for (const reviewDB of results) {
      const user = await getUserById(reviewDB.u_id);
      reviews.push({
        id: reviewDB.id,
        userId: reviewDB.u_id,
        productId: reviewDB.f_id,
        rating: reviewDB.rating,
        comment: reviewDB.comment,
        createdAt: reviewDB.create_at,
        user: user || undefined
      });
    }

    return reviews;
  } catch (error) {
    console.error('Error fetching reviews by user id:', error);
    throw error;
  }
}

/**
 * Tạo review mới
 */
export async function createReview(
  userId: number,
  productId: number,
  rating: number,
  comment: string,
  imageName?: string
): Promise<Review> {
  try {
    const result = await query(
      `INSERT INTO tbl_review (u_id, f_id, rating, comment, image_name, create_at) 
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [userId, productId, rating, comment, imageName || null]
    ) as any;

    const user = await getUserById(userId);
    return {
      id: result.insertId,
      userId,
      productId,
      rating,
      comment,
      createdAt: new Date(),
      user: user || undefined
    };
  } catch (error) {
    console.error('Error creating review:', error);
    throw error;
  }
}

/**
 * Cập nhật review
 */
export async function updateReview(
  reviewId: number,
  userId: number,
  rating: number,
  comment: string
): Promise<boolean> {
  try {
    await query(
      'UPDATE tbl_review SET rating = ?, comment = ? WHERE id = ? AND u_id = ?',
      [rating, comment, reviewId, userId]
    );
    return true;
  } catch (error) {
    console.error('Error updating review:', error);
    throw error;
  }
}

/**
 * Xóa review
 */
export async function deleteReview(reviewId: number, userId: number): Promise<boolean> {
  try {
    await query(
      'DELETE FROM tbl_review WHERE id = ? AND u_id = ?',
      [reviewId, userId]
    );
    return true;
  } catch (error) {
    console.error('Error deleting review:', error);
    throw error;
  }
}

/**
 * Kiểm tra user đã review sản phẩm chưa
 */
export async function hasUserReviewed(userId: number, productId: number): Promise<boolean> {
  try {
    const results = await query(
      'SELECT COUNT(*) as count FROM tbl_review WHERE u_id = ? AND f_id = ?',
      [userId, productId]
    ) as any[];

    return results[0].count > 0;
  } catch (error) {
    console.error('Error checking if user reviewed:', error);
    throw error;
  }
}

