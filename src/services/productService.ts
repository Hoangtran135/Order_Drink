import { query } from '../config/db';

// Interface cho Product từ database
export interface DrinkProduct {
  id: number;
  title: string;
  description: string;
  price: number;
  image_name: string;
  category_id: number;
  featured: string;
  active: string;
}

// Interface cho Product response (format API)
export interface ProductResponse {
  id: number;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  categoryId: number;
  available: boolean;
  featured: boolean;
}

// Interface cho Category
export interface Category {
  id: number;
  title: string;
  image_name: string;
  featured: string;
  active: string;
}

// Cache categories để tránh query nhiều lần
let categoriesCache: Map<number, Category> | null = null;

/**
 * Lấy danh sách categories và cache lại
 */
async function getCategories(): Promise<Map<number, Category>> {
  if (categoriesCache) {
    return categoriesCache;
  }

  try {
    const categories = await query('SELECT * FROM tbl_category WHERE active = ?', ['Yes']) as Category[];
    categoriesCache = new Map();
    categories.forEach(cat => {
      categoriesCache!.set(cat.id, cat);
    });
    return categoriesCache;
  } catch (error) {
    console.error('Error fetching categories:', error);
    return new Map();
  }
}

/**
 * Chuyển đổi DrinkProduct từ DB sang ProductResponse
 */
async function mapDrinkToProduct(drink: DrinkProduct): Promise<ProductResponse> {
  const categories = await getCategories();
  const category = categories.get(drink.category_id);
  
  // Xử lý đường dẫn ảnh - đảm bảo luôn có giá trị hợp lệ
  let imagePath = '';
  if (drink.image_name && drink.image_name.trim() !== '') {
    // Loại bỏ khoảng trắng và đảm bảo đường dẫn đúng format
    const imageName = drink.image_name.trim();
    // Nếu đã có /images/ thì giữ nguyên, nếu không thì thêm vào
    if (imageName.startsWith('/images/')) {
      imagePath = imageName;
    } else if (imageName.startsWith('images/')) {
      imagePath = '/' + imageName;
    } else {
      imagePath = `/images/${imageName}`;
    }
  } else {
    // Fallback nếu không có ảnh - có thể dùng ảnh mặc định hoặc để rỗng
    imagePath = ''; // Frontend sẽ xử lý fallback
  }
  
  return {
    id: drink.id,
    name: drink.title,
    description: drink.description,
    price: drink.price,
    image: imagePath, // Đường dẫn ảnh từ thư mục images
    category: category?.title || 'Khác',
    categoryId: drink.category_id,
    available: drink.active === 'Yes',
    featured: drink.featured === 'Yes'
  };
}

/**
 * Lấy tất cả sản phẩm
 */
export async function getAllProducts(): Promise<ProductResponse[]> {
  try {
    const drinks = await query(
      'SELECT * FROM tbl_drink WHERE active = ? ORDER BY id ASC',
      ['Yes']
    ) as DrinkProduct[];

    const products = await Promise.all(
      drinks.map(drink => mapDrinkToProduct(drink))
    );

    return products;
  } catch (error) {
    console.error('Error fetching all products:', error);
    throw error;
  }
}

/**
 * Lấy sản phẩm theo ID (chỉ lấy active)
 */
export async function getProductById(id: number): Promise<ProductResponse | null> {
  try {
    const drinks = await query(
      'SELECT * FROM tbl_drink WHERE id = ? AND active = ?',
      [id, 'Yes']
    ) as DrinkProduct[];

    if (drinks.length === 0) {
      return null;
    }

    return await mapDrinkToProduct(drinks[0]);
  } catch (error) {
    console.error('Error fetching product by id:', error);
    throw error;
  }
}

/**
 * Lấy sản phẩm theo ID (không kiểm tra active - dùng cho đơn hàng cũ)
 */
export async function getProductByIdIncludeInactive(id: number): Promise<ProductResponse | null> {
  try {
    const drinks = await query(
      'SELECT * FROM tbl_drink WHERE id = ?',
      [id]
    ) as DrinkProduct[];

    if (drinks.length === 0) {
      return null;
    }

    return await mapDrinkToProduct(drinks[0]);
  } catch (error) {
    console.error('Error fetching product by id (include inactive):', error);
    throw error;
  }
}

/**
 * Lấy sản phẩm theo category ID
 */
export async function getProductsByCategoryId(categoryId: number): Promise<ProductResponse[]> {
  try {
    const drinks = await query(
      'SELECT * FROM tbl_drink WHERE category_id = ? AND active = ? ORDER BY id ASC',
      [categoryId, 'Yes']
    ) as DrinkProduct[];

    const products = await Promise.all(
      drinks.map(drink => mapDrinkToProduct(drink))
    );

    return products;
  } catch (error) {
    console.error('Error fetching products by category:', error);
    throw error;
  }
}

/**
 * Lấy sản phẩm theo tên category
 */
export async function getProductsByCategoryName(categoryName: string): Promise<ProductResponse[]> {
  try {
    // Tìm category ID từ tên
    const categories = await getCategories();
    let categoryId: number | null = null;

    for (const [id, cat] of categories.entries()) {
      if (cat.title.toLowerCase() === categoryName.toLowerCase()) {
        categoryId = id;
        break;
      }
    }

    if (categoryId === null) {
      return [];
    }

    return await getProductsByCategoryId(categoryId);
  } catch (error) {
    console.error('Error fetching products by category name:', error);
    throw error;
  }
}

/**
 * Lấy sản phẩm featured
 */
export async function getFeaturedProducts(): Promise<ProductResponse[]> {
  try {
    const drinks = await query(
      'SELECT * FROM tbl_drink WHERE featured = ? AND active = ? ORDER BY id ASC',
      ['Yes', 'Yes']
    ) as DrinkProduct[];

    const products = await Promise.all(
      drinks.map(drink => mapDrinkToProduct(drink))
    );

    return products;
  } catch (error) {
    console.error('Error fetching featured products:', error);
    throw error;
  }
}

/**
 * Tìm kiếm sản phẩm
 */
export async function searchProducts(keyword: string): Promise<ProductResponse[]> {
  try {
    const drinks = await query(
      `SELECT * FROM tbl_drink 
       WHERE (title LIKE ? OR description LIKE ?) 
       AND active = ? 
       ORDER BY id ASC`,
      [`%${keyword}%`, `%${keyword}%`, 'Yes']
    ) as DrinkProduct[];

    const products = await Promise.all(
      drinks.map(drink => mapDrinkToProduct(drink))
    );

    return products;
  } catch (error) {
    console.error('Error searching products:', error);
    throw error;
  }
}

/**
 * Lấy tất cả categories
 */
export async function getAllCategories(): Promise<Category[]> {
  try {
    const categories = await query(
      'SELECT * FROM tbl_category WHERE active = ? ORDER BY id ASC',
      ['Yes']
    ) as Category[];

    return categories;
  } catch (error) {
    console.error('Error fetching categories:', error);
    throw error;
  }
}

/**
 * Clear cache categories (dùng khi có thay đổi category)
 */
export function clearCategoriesCache(): void {
  categoriesCache = null;
}

