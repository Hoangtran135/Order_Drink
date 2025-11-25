import { query } from '../config/db';
import { Promotion } from '../types';

export interface PromotionDB {
  id: number;
  code: string;
  name: string;
  description: string | null;
  type: 'percentage' | 'fixed';
  value: number;
  min_order_amount: number;
  max_discount: number;
  start_date: Date;
  end_date: Date;
  is_active: number;
  usage_limit: number;
  used_count: number;
  created_at: Date;
}

/**
 * Lấy tất cả promotions đang active
 */
export async function getActivePromotions(): Promise<Promotion[]> {
  try {
    const now = new Date();
    const results = await query(
      `SELECT * FROM tbl_promotions 
       WHERE is_active = 1 
       AND start_date <= ? 
       AND end_date >= ?
       ORDER BY created_at DESC`,
      [now, now]
    ) as PromotionDB[];

    return results.map(mapPromotionDBToPromotion);
  } catch (error) {
    console.error('Error fetching active promotions:', error);
    throw error;
  }
}

/**
 * Lấy tất cả promotions (cho admin)
 */
export async function getAllPromotions(): Promise<Promotion[]> {
  try {
    const results = await query(
      'SELECT * FROM tbl_promotions ORDER BY created_at DESC',
      []
    ) as PromotionDB[];

    return results.map(mapPromotionDBToPromotion);
  } catch (error) {
    console.error('Error fetching all promotions:', error);
    throw error;
  }
}

/**
 * Lấy promotion theo code
 */
export async function getPromotionByCode(code: string): Promise<Promotion | null> {
  try {
    const results = await query(
      'SELECT * FROM tbl_promotions WHERE code = ?',
      [code.toUpperCase()]
    ) as PromotionDB[];

    if (results.length === 0) {
      return null;
    }

    return mapPromotionDBToPromotion(results[0]);
  } catch (error) {
    console.error('Error fetching promotion by code:', error);
    throw error;
  }
}

/**
 * Lấy promotion theo ID
 */
export async function getPromotionById(id: number): Promise<Promotion | null> {
  try {
    const results = await query(
      'SELECT * FROM tbl_promotions WHERE id = ?',
      [id]
    ) as PromotionDB[];

    if (results.length === 0) {
      return null;
    }

    return mapPromotionDBToPromotion(results[0]);
  } catch (error) {
    console.error('Error fetching promotion by id:', error);
    throw error;
  }
}

/**
 * Tạo promotion mới
 */
export async function createPromotion(promotion: {
  code: string;
  name: string;
  description?: string;
  type: 'percentage' | 'fixed';
  value: number;
  minOrderAmount: number;
  maxDiscount: number;
  startDate: Date;
  endDate: Date;
  usageLimit: number;
}): Promise<Promotion> {
  try {
    const result = await query(
      `INSERT INTO tbl_promotions 
       (code, name, description, type, value, min_order_amount, max_discount, start_date, end_date, is_active, usage_limit, used_count) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 0)`,
      [
        promotion.code.toUpperCase(),
        promotion.name,
        promotion.description || null,
        promotion.type,
        promotion.value,
        promotion.minOrderAmount,
        promotion.maxDiscount,
        promotion.startDate,
        promotion.endDate,
        promotion.usageLimit
      ]
    ) as any;

    return {
      id: result.insertId,
      code: promotion.code.toUpperCase(),
      name: promotion.name,
      description: promotion.description || '',
      type: promotion.type,
      value: promotion.value,
      minOrderAmount: promotion.minOrderAmount,
      maxDiscount: promotion.maxDiscount,
      startDate: promotion.startDate,
      endDate: promotion.endDate,
      isActive: true,
      usageLimit: promotion.usageLimit,
      usedCount: 0
    };
  } catch (error) {
    console.error('Error creating promotion:', error);
    throw error;
  }
}

/**
 * Cập nhật promotion
 */
export async function updatePromotion(
  id: number,
  data: {
    name?: string;
    description?: string;
    isActive?: boolean;
    usageLimit?: number;
  }
): Promise<boolean> {
  try {
    const updates: string[] = [];
    const values: any[] = [];

    if (data.name) {
      updates.push('name = ?');
      values.push(data.name);
    }
    if (data.description !== undefined) {
      updates.push('description = ?');
      values.push(data.description);
    }
    if (data.isActive !== undefined) {
      updates.push('is_active = ?');
      values.push(data.isActive ? 1 : 0);
    }
    if (data.usageLimit) {
      updates.push('usage_limit = ?');
      values.push(data.usageLimit);
    }

    if (updates.length === 0) {
      return false;
    }

    values.push(id);
    await query(
      `UPDATE tbl_promotions SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    return true;
  } catch (error) {
    console.error('Error updating promotion:', error);
    throw error;
  }
}

/**
 * Xóa promotion
 */
export async function deletePromotion(id: number): Promise<boolean> {
  try {
    await query('DELETE FROM tbl_promotions WHERE id = ?', [id]);
    return true;
  } catch (error) {
    console.error('Error deleting promotion:', error);
    throw error;
  }
}

/**
 * Tăng số lần sử dụng promotion
 */
export async function incrementPromotionUsage(code: string): Promise<boolean> {
  try {
    await query(
      'UPDATE tbl_promotions SET used_count = used_count + 1 WHERE code = ?',
      [code.toUpperCase()]
    );
    return true;
  } catch (error) {
    console.error('Error incrementing promotion usage:', error);
    throw error;
  }
}

/**
 * Validate promotion code
 */
export async function validatePromotionCode(
  code: string,
  orderAmount: number
): Promise<{ valid: boolean; promotion?: Promotion; discount?: number; message?: string }> {
  try {
    const promotion = await getPromotionByCode(code);
    
    if (!promotion) {
      return { valid: false, message: 'Mã giảm giá không tồn tại' };
    }

    if (!promotion.isActive) {
      return { valid: false, message: 'Mã giảm giá đã bị vô hiệu hóa' };
    }

    const now = new Date();
    if (now < promotion.startDate) {
      return { valid: false, message: 'Mã giảm giá chưa có hiệu lực' };
    }

    if (now > promotion.endDate) {
      return { valid: false, message: 'Mã giảm giá đã hết hạn' };
    }

    if (promotion.usedCount >= promotion.usageLimit) {
      return { valid: false, message: 'Mã giảm giá đã hết lượt sử dụng' };
    }

    if (orderAmount < promotion.minOrderAmount) {
      return {
        valid: false,
        message: `Đơn hàng phải tối thiểu ${promotion.minOrderAmount.toLocaleString('vi-VN')} VNĐ`
      };
    }

    // Tính discount
    let discount = 0;
    if (promotion.type === 'percentage') {
      discount = Math.min(
        (orderAmount * promotion.value) / 100,
        promotion.maxDiscount
      );
    } else {
      discount = Math.min(promotion.value, promotion.maxDiscount);
    }

    return {
      valid: true,
      promotion,
      discount: Math.round(discount)
    };
  } catch (error) {
    console.error('Error validating promotion code:', error);
    throw error;
  }
}

/**
 * Map PromotionDB to Promotion
 */
function mapPromotionDBToPromotion(promoDB: PromotionDB): Promotion {
  return {
    id: promoDB.id,
    code: promoDB.code,
    name: promoDB.name,
    description: promoDB.description || '',
    type: promoDB.type,
    value: promoDB.value,
    minOrderAmount: promoDB.min_order_amount,
    maxDiscount: promoDB.max_discount,
    startDate: promoDB.start_date,
    endDate: promoDB.end_date,
    isActive: promoDB.is_active === 1,
    usageLimit: promoDB.usage_limit,
    usedCount: promoDB.used_count
  };
}

