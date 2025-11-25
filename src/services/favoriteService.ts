import { query } from '../config/db';
import { Favorite } from '../types';
import { getAllProducts } from './productService';

export interface FavoriteDB {
  id: number;
  user_id: number;
  drink_id: number;
  created_at: Date;
}

/**
 * Lấy tất cả favorites của user
 */
export async function getFavoritesByUserId(userId: number): Promise<Favorite[]> {
  try {
    const results = await query(
      'SELECT * FROM tbl_favorites WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    ) as FavoriteDB[];

    const favorites: Favorite[] = [];
    const products = await getAllProducts();

    for (const favDB of results) {
      const product = products.find(p => p.id === favDB.drink_id);
      favorites.push({
        id: favDB.id,
        userId: favDB.user_id,
        productId: favDB.drink_id,
        createdAt: favDB.created_at,
        product: product || undefined
      });
    }

    return favorites;
  } catch (error) {
    console.error('Error fetching favorites by user id:', error);
    throw error;
  }
}

/**
 * Kiểm tra sản phẩm có trong favorites không
 */
export async function isFavorite(userId: number, productId: number): Promise<boolean> {
  try {
    const results = await query(
      'SELECT COUNT(*) as count FROM tbl_favorites WHERE user_id = ? AND drink_id = ?',
      [userId, productId]
    ) as any[];

    return results[0].count > 0;
  } catch (error) {
    console.error('Error checking if favorite:', error);
    throw error;
  }
}

/**
 * Thêm vào favorites
 */
export async function addFavorite(userId: number, productId: number): Promise<Favorite> {
  try {
    // Kiểm tra đã tồn tại chưa
    const existing = await isFavorite(userId, productId);
    if (existing) {
      throw new Error('Sản phẩm đã có trong danh sách yêu thích');
    }

    const result = await query(
      'INSERT INTO tbl_favorites (user_id, drink_id, created_at) VALUES (?, ?, NOW())',
      [userId, productId]
    ) as any;

    const products = await getAllProducts();
    const product = products.find(p => p.id === productId);

    return {
      id: result.insertId,
      userId,
      productId,
      createdAt: new Date(),
      product: product || undefined
    };
  } catch (error) {
    console.error('Error adding favorite:', error);
    throw error;
  }
}

/**
 * Xóa khỏi favorites
 */
export async function removeFavorite(userId: number, productId: number): Promise<boolean> {
  try {
    await query(
      'DELETE FROM tbl_favorites WHERE user_id = ? AND drink_id = ?',
      [userId, productId]
    );
    return true;
  } catch (error) {
    console.error('Error removing favorite:', error);
    throw error;
  }
}

/**
 * Toggle favorite (thêm nếu chưa có, xóa nếu đã có)
 */
export async function toggleFavorite(userId: number, productId: number): Promise<{ isFavorite: boolean; favorite?: Favorite }> {
  try {
    const existing = await isFavorite(userId, productId);
    
    if (existing) {
      await removeFavorite(userId, productId);
      return { isFavorite: false };
    } else {
      const favorite = await addFavorite(userId, productId);
      return { isFavorite: true, favorite };
    }
  } catch (error) {
    console.error('Error toggling favorite:', error);
    throw error;
  }
}

