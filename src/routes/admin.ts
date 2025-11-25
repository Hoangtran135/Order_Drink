import express from 'express';
import { Analytics, Order, User, Product } from '../types';
import { getUserById } from '../services/userService';
import { getAllOrders, updateOrderStatus } from '../services/orderService';
import { getAllProducts } from '../services/productService';
import { query } from '../config/db';

const router = express.Router();

const requireAdmin = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập' });
  }
  try {
    const user = await getUserById(req.session.userId);
    if (!user || user.role !== 1) {
      return res.status(403).json({ message: 'Không có quyền truy cập' });
    }
    next();
  } catch (error) {
    console.error('Error checking admin:', error);
    return res.status(500).json({ message: 'Lỗi kiểm tra quyền truy cập' });
  }
};

router.get('/analytics', requireAdmin, async (req, res) => {
  try {
    const [allOrders, allProducts, usersResult] = await Promise.all([
      getAllOrders(),
      getAllProducts(),
      query('SELECT COUNT(*) as count FROM users', []) as Promise<any[]>
    ]);
    const totalUsers = usersResult[0]?.count || 0;
    const now = new Date();
    const revenueByMonth = [];
    for (let i = 5; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
      const monthOrders = allOrders.filter(order => {
        const orderDate = new Date(order.createdAt);
        return orderDate >= monthDate && orderDate <= monthEnd;
      });
      revenueByMonth.push({
        month: `Tháng ${monthDate.getMonth() + 1}`,
        revenue: monthOrders.reduce((sum, order) => sum + order.totalAmount, 0)
      });
    }
    const productSales = new Map<number, { name: string; sales: number }>();
    allOrders.forEach(order => {
      order.items.forEach(item => {
        const product = allProducts.find(p => p.id === item.productId);
        if (product) {
          const current = productSales.get(item.productId) || { name: product.name, sales: 0 };
          current.sales += item.quantity;
          productSales.set(item.productId, current);
        }
      });
    });
    const topProducts = Array.from(productSales.entries())
      .map(([productId, data]) => ({ productId, name: data.name, sales: data.sales }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5);
    const statusCounts = allOrders.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    res.json({
      totalOrders: allOrders.length,
      totalRevenue: allOrders.reduce((sum, order) => sum + order.totalAmount, 0),
      totalUsers,
      totalProducts: allProducts.length,
      ordersByStatus: {
        pending: statusCounts.pending || 0,
        confirmed: statusCounts.confirmed || 0,
        preparing: statusCounts.preparing || 0,
        ready: statusCounts.ready || 0,
        delivered: statusCounts.delivered || 0,
        cancelled: statusCounts.cancelled || 0
      },
      revenueByMonth,
      topProducts
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({ message: 'Lỗi tải thống kê' });
  }
});

router.get('/orders', requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const status = req.query.status as string;

    let allOrders = await getAllOrders();
    
    if (status) {
      allOrders = allOrders.filter(order => order.status === status);
    }

    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedOrders = allOrders.slice(startIndex, endIndex);

    res.json({
      orders: paginatedOrders,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(allOrders.length / limit),
        totalItems: allOrders.length,
        itemsPerPage: limit
      }
    });
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ message: 'Lỗi tải danh sách đơn hàng' });
  }
});

router.put('/orders/:orderId/status', requireAdmin, async (req, res) => {
  try {
    const orderId = parseInt(req.params.orderId);
    const { status } = req.body;

    if (!status || !['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'].includes(status)) {
      return res.status(400).json({ message: 'Trạng thái không hợp lệ' });
    }

    const success = await updateOrderStatus(orderId, status);
    
    if (!success) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    }

    const allOrders = await getAllOrders();
    const updatedOrder = allOrders.find(o => o.id === orderId);

    res.json({
      message: 'Cập nhật trạng thái đơn hàng thành công',
      order: updatedOrder
    });
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ message: 'Lỗi cập nhật trạng thái đơn hàng' });
  }
});

router.get('/users', requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const usersResult = await query(
      'SELECT id, username, customer_name, customer_email, customer_contact, customer_address, customer_image, created_at, role FROM users ORDER BY id DESC',
      []
    ) as any[];

    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedUsers = usersResult.slice(startIndex, endIndex);

    const safeUsers = paginatedUsers.map(user => ({
      id: user.id,
      username: user.username,
      fullName: user.customer_name,
      email: user.customer_email,
      phone: user.customer_contact,
      address: user.customer_address,
      image: user.customer_image,
      createdAt: user.created_at,
      role: user.role || 0
    }));

    res.json({
      users: safeUsers,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(usersResult.length / limit),
        totalItems: usersResult.length,
        itemsPerPage: limit
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ message: 'Lỗi tải danh sách người dùng' });
  }
});

router.get('/users/:userId', requireAdmin, async (req, res) => {
  try {
    const userId = parseInt(req.params.userId);
    const user = await getUserById(userId);

    if (!user) {
      return res.status(404).json({ message: 'Không tìm thấy người dùng' });
    }

    const allOrders = await getAllOrders();
    const userOrders = allOrders.filter(o => o.userId === userId);

    const safeUser = {
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      address: user.address,
      role: user.role || 0
    };

    res.json({
      user: safeUser,
      orders: userOrders,
      totalOrders: userOrders.length,
      totalSpent: userOrders.reduce((sum, order) => sum + order.totalAmount, 0)
    });
  } catch (error) {
    console.error('Error fetching user details:', error);
    res.status(500).json({ message: 'Lỗi tải thông tin người dùng' });
  }
});

router.get('/products', requireAdmin, async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;

    const allProducts = await getAllProducts();

    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedProducts = allProducts.slice(startIndex, endIndex);

    res.json({
      products: paginatedProducts,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(allProducts.length / limit),
        totalItems: allProducts.length,
        itemsPerPage: limit
      }
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ message: 'Lỗi tải danh sách sản phẩm' });
  }
});

router.post('/products', requireAdmin, async (req, res) => {
  try {
    const { name, description, price, image, category, available } = req.body;

    // Tìm category_id từ category name
    const categories = await query(
      'SELECT id FROM tbl_category WHERE title = ? LIMIT 1',
      [category]
    ) as any[];

    if (categories.length === 0) {
      return res.status(400).json({ message: 'Danh mục không tồn tại' });
    }

    const categoryId = categories[0].id;
    const imageName = image ? image.replace('/images/', '') : 'Drink_default.jpg';
    const active = available !== false ? 'Yes' : 'No';
    const featured = 'No';

    const result = await query(
      `INSERT INTO tbl_drink (title, description, price, image_name, category_id, featured, active) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, description, price, imageName, categoryId, featured, active]
    ) as any;

    const newProduct = {
      id: result.insertId,
      name,
      description,
      price,
      image: image || `/images/${imageName}`,
      category,
      categoryId,
      available: available !== false,
      featured: false
    };

    res.json({
      message: 'Tạo sản phẩm thành công',
      product: newProduct
    });
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({ message: 'Lỗi tạo sản phẩm' });
  }
});

router.put('/products/:productId', requireAdmin, async (req, res) => {
  try {
    const productId = parseInt(req.params.productId);
    const { name, description, price, image, category, available } = req.body;

    // Kiểm tra sản phẩm có tồn tại không
    const existingProduct = await query(
      'SELECT * FROM tbl_drink WHERE id = ?',
      [productId]
    ) as any[];

    if (existingProduct.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }

    const updates: string[] = [];
    const values: any[] = [];

    if (name) {
      updates.push('title = ?');
      values.push(name);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      values.push(description);
    }
    if (price !== undefined) {
      updates.push('price = ?');
      values.push(price);
    }
    if (image) {
      const imageName = image.replace('/images/', '');
      updates.push('image_name = ?');
      values.push(imageName);
    }
    if (category) {
      const categories = await query(
        'SELECT id FROM tbl_category WHERE title = ? LIMIT 1',
        [category]
      ) as any[];
      if (categories.length > 0) {
        updates.push('category_id = ?');
        values.push(categories[0].id);
      }
    }
    if (available !== undefined) {
      updates.push('active = ?');
      values.push(available ? 'Yes' : 'No');
    }

    if (updates.length > 0) {
      values.push(productId);
      await query(
        `UPDATE tbl_drink SET ${updates.join(', ')} WHERE id = ?`,
        values
      );
    }

    const allProducts = await getAllProducts();
    const updatedProduct = allProducts.find(p => p.id === productId);

    res.json({
      message: 'Cập nhật sản phẩm thành công',
      product: updatedProduct
    });
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({ message: 'Lỗi cập nhật sản phẩm' });
  }
});

router.delete('/products/:productId', requireAdmin, async (req, res) => {
  try {
    const productId = parseInt(req.params.productId);

    // Kiểm tra sản phẩm có tồn tại không
    const existingProduct = await query(
      'SELECT * FROM tbl_drink WHERE id = ?',
      [productId]
    ) as any[];

    if (existingProduct.length === 0) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    }

    // Soft delete: set active = 'No' thay vì xóa thật
    await query(
      'UPDATE tbl_drink SET active = ? WHERE id = ?',
      ['No', productId]
    );

    res.json({ message: 'Xóa sản phẩm thành công' });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ message: 'Lỗi xóa sản phẩm' });
  }
});

router.get('/activities', requireAdmin, (req, res) => {
  const activities = [
    {
      id: 1,
      type: 'order',
      message: 'Đơn hàng mới #12345',
      timestamp: new Date('2024-01-15T10:30:00'),
      user: 'John Doe'
    },
    {
      id: 2,
      type: 'user',
      message: 'Người dùng mới đăng ký',
      timestamp: new Date('2024-01-15T09:15:00'),
      user: 'Jane Smith'
    },
    {
      id: 3,
      type: 'product',
      message: 'Sản phẩm mới được thêm',
      timestamp: new Date('2024-01-15T08:45:00'),
      user: 'Admin'
    }
  ];

  res.json(activities);
});

router.get('/sales-report', requireAdmin, async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    let allOrders = await getAllOrders();
    
    if (startDate && endDate) {
      const start = new Date(startDate as string);
      const end = new Date(endDate as string);
      allOrders = allOrders.filter(order => {
        const orderDate = new Date(order.createdAt);
        return orderDate >= start && orderDate <= end;
      });
    }

    const totalRevenue = allOrders.reduce((sum, order) => sum + order.totalAmount, 0);
    const totalOrders = allOrders.length;
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    const ordersByStatus = {
      pending: allOrders.filter(o => o.status === 'pending').length,
      confirmed: allOrders.filter(o => o.status === 'confirmed').length,
      preparing: allOrders.filter(o => o.status === 'preparing').length,
      ready: allOrders.filter(o => o.status === 'ready').length,
      delivered: allOrders.filter(o => o.status === 'delivered').length,
      cancelled: allOrders.filter(o => o.status === 'cancelled').length
    };

    res.json({
      totalRevenue,
      totalOrders,
      averageOrderValue,
      ordersByStatus,
      dateRange: {
        startDate: startDate || null,
        endDate: endDate || null
      }
    });
  } catch (error) {
    console.error('Error fetching sales report:', error);
    res.status(500).json({ message: 'Lỗi tải báo cáo doanh số' });
  }
});

export { router as adminRoutes };
