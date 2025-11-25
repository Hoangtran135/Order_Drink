import express from 'express';
import { Analytics } from '../types';
import { getAllOrders } from '../services/orderService';
import { getAllProducts } from '../services/productService';
import { query } from '../config/db';

const router = express.Router();

const requireAuth = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.session.userId) {
    return res.status(401).json({ message: 'Vui lòng đăng nhập để xem thống kê' });
  }
  next();
};

router.get('/overview', requireAuth, async (req, res) => {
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
      topProducts: Array.from(productSales.entries())
        .map(([productId, data]) => ({ productId, name: data.name, sales: data.sales }))
        .sort((a, b) => b.sales - a.sales)
        .slice(0, 5)
    });
  } catch (error) {
    console.error('Error fetching analytics overview:', error);
    res.status(500).json({ message: 'Lỗi tải thống kê' });
  }
});

// Get sales analytics
router.get('/sales', requireAuth, async (req, res) => {
  try {
    const { startDate, endDate, period } = req.query;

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

    // Sales by category
    const allProducts = await getAllProducts();
    const salesByCategory = allProducts.map((product: any) => {
      const productOrders = allOrders.filter((order: any) => 
        order.items.some((item: any) => item.productId === product.id)
      );
      const totalSales = productOrders.reduce((sum: number, order: any) => {
        const orderItems = order.items.filter((item: any) => item.productId === product.id);
        return sum + orderItems.reduce((itemSum: number, item: any) => itemSum + (item.quantity * (product.price || 0)), 0);
      }, 0);

      return {
        category: product.category,
        totalSales,
        orderCount: productOrders.length
      };
    });

    // Group by category
    const categorySales = salesByCategory.reduce((acc, item) => {
      if (!acc[item.category]) {
        acc[item.category] = { totalSales: 0, orderCount: 0 };
      }
      acc[item.category].totalSales += item.totalSales;
      acc[item.category].orderCount += item.orderCount;
      return acc;
    }, {} as { [key: string]: { totalSales: number; orderCount: number } });

    res.json({
      totalRevenue,
      totalOrders,
      averageOrderValue,
      salesByCategory: Object.entries(categorySales).map(([category, data]) => ({
        category,
        totalSales: data.totalSales,
        orderCount: data.orderCount
      })),
      dateRange: {
        startDate: startDate || null,
        endDate: endDate || null
      }
    });
  } catch (error) {
    console.error('Error fetching sales analytics:', error);
    res.status(500).json({ message: 'Lỗi tải thống kê doanh số' });
  }
});

// Get user analytics
router.get('/users', requireAuth, async (req, res) => {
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

    // User registration over time
    const usersResult = await query(
      'SELECT id, created_at FROM users ORDER BY created_at ASC',
      []
    ) as any[];
    
    const userRegistrations = usersResult.map(user => ({
      date: new Date(user.created_at),
      count: 1
    }));

    // Top customers
    const customerStats = allOrders.reduce((acc, order) => {
      if (!acc[order.userId]) {
        acc[order.userId] = { orderCount: 0, totalSpent: 0 };
      }
      acc[order.userId].orderCount++;
      acc[order.userId].totalSpent += order.totalAmount;
      return acc;
    }, {} as { [key: number]: { orderCount: number; totalSpent: number } });

    const userIds = Object.keys(customerStats).map(id => parseInt(id));
    const usersData = await query(
      `SELECT id, username, customer_name FROM users WHERE id IN (${userIds.map(() => '?').join(',')})`,
      userIds
    ) as any[];

    const usersMap = new Map(usersData.map(u => [u.id, u]));

    const topCustomers = Object.entries(customerStats)
      .map(([userId, stats]: [string, any]) => {
        const user = usersMap.get(parseInt(userId));
        return {
          userId: parseInt(userId),
          username: user?.username || 'Unknown',
          fullName: user?.customer_name || 'Unknown',
          orderCount: stats.orderCount,
          totalSpent: stats.totalSpent
        };
      })
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 10);

    res.json({
      totalUsers: usersResult.length,
      newUsers: userRegistrations.length,
      topCustomers,
      userRegistrations
    });
  } catch (error) {
    console.error('Error fetching user analytics:', error);
    res.status(500).json({ message: 'Lỗi tải thống kê người dùng' });
  }
});

// Get product analytics
router.get('/products', requireAuth, async (req, res) => {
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

    const allProducts = await getAllProducts();

    // Product performance
    const productStats = allProducts.map((product: any) => {
      const productOrders = allOrders.filter((order: any) => 
        order.items.some((item: any) => item.productId === product.id)
      );
      
      const totalQuantity = productOrders.reduce((sum: number, order: any) => {
        const orderItems = order.items.filter((item: any) => item.productId === product.id);
        return sum + orderItems.reduce((itemSum: number, item: any) => itemSum + item.quantity, 0);
      }, 0);

      const totalRevenue = productOrders.reduce((sum: number, order: any) => {
        const orderItems = order.items.filter((item: any) => item.productId === product.id);
        return sum + orderItems.reduce((itemSum: number, item: any) => itemSum + (item.quantity * (product.price || 0)), 0);
      }, 0);

      return {
        productId: product.id,
        name: product.name,
        category: product.category,
        totalQuantity,
        totalRevenue,
        orderCount: productOrders.length,
        averagePrice: product.price,
        available: product.available
      };
    });

    // Category performance
    const categoryStats = allProducts.reduce((acc, product) => {
      if (!acc[product.category]) {
        acc[product.category] = { totalRevenue: 0, totalQuantity: 0, productCount: 0 };
      }
      
      const productStat = productStats.find(stat => stat.productId === product.id);
      if (productStat) {
        acc[product.category].totalRevenue += productStat.totalRevenue;
        acc[product.category].totalQuantity += productStat.totalQuantity;
        acc[product.category].productCount++;
      }
      
      return acc;
    }, {} as { [key: string]: { totalRevenue: number; totalQuantity: number; productCount: number } });

    res.json({
      productStats: productStats.sort((a, b) => b.totalRevenue - a.totalRevenue),
      categoryStats: Object.entries(categoryStats).map(([category, stats]: [string, any]) => ({
        category,
        totalRevenue: stats.totalRevenue,
        totalQuantity: stats.totalQuantity,
        productCount: stats.productCount
      })),
      totalProducts: allProducts.length,
      availableProducts: allProducts.filter(p => p.available).length
    });
  } catch (error) {
    console.error('Error fetching product analytics:', error);
    res.status(500).json({ message: 'Lỗi tải thống kê sản phẩm' });
  }
});

// Get order analytics
router.get('/orders', requireAuth, async (req, res) => {
  try {
    const { startDate, endDate, status } = req.query;

    let allOrders = await getAllOrders();
    
    if (startDate && endDate) {
      const start = new Date(startDate as string);
      const end = new Date(endDate as string);
      allOrders = allOrders.filter(order => {
        const orderDate = new Date(order.createdAt);
        return orderDate >= start && orderDate <= end;
      });
    }

    if (status) {
      allOrders = allOrders.filter(order => order.status === status);
    }

    // Order status distribution
    const statusDistribution = allOrders.reduce((acc, order) => {
      acc[order.status] = (acc[order.status] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    // Orders by hour
    const ordersByHour = Array.from({ length: 24 }, (_, hour) => {
      const hourOrders = allOrders.filter(order => 
        new Date(order.createdAt).getHours() === hour
      );
      return {
        hour,
        count: hourOrders.length,
        revenue: hourOrders.reduce((sum, order) => sum + order.totalAmount, 0)
      };
    });

    // Average order value by status
    const avgOrderValueByStatus = Object.keys(statusDistribution).map(status => {
      const statusOrders = allOrders.filter(order => order.status === status);
      const totalRevenue = statusOrders.reduce((sum, order) => sum + order.totalAmount, 0);
      return {
        status,
        count: statusOrders.length,
        averageValue: statusOrders.length > 0 ? totalRevenue / statusOrders.length : 0,
        totalRevenue
      };
    });

    res.json({
      totalOrders: allOrders.length,
      totalRevenue: allOrders.reduce((sum, order) => sum + order.totalAmount, 0),
      averageOrderValue: allOrders.length > 0 ? 
        allOrders.reduce((sum, order) => sum + order.totalAmount, 0) / allOrders.length : 0,
      statusDistribution,
      ordersByHour,
      avgOrderValueByStatus
    });
  } catch (error) {
    console.error('Error fetching order analytics:', error);
    res.status(500).json({ message: 'Lỗi tải thống kê đơn hàng' });
  }
});

// Get revenue analytics
router.get('/revenue', requireAuth, async (req, res) => {
  try {
    const { period = 'month' } = req.query;
    const allOrders = await getAllOrders();

    let revenueData: { period: string; revenue: number; orders: number }[] = [];
    const now = new Date();

    if (period === 'day') {
      // Lấy 30 ngày gần nhất
      for (let i = 29; i >= 0; i--) {
        const dayDate = new Date(now);
        dayDate.setDate(dayDate.getDate() - i);
        dayDate.setHours(0, 0, 0, 0);
        const dayEnd = new Date(dayDate);
        dayEnd.setHours(23, 59, 59, 999);

        const dayOrders = allOrders.filter(order => {
          const orderDate = new Date(order.createdAt);
          return orderDate >= dayDate && orderDate <= dayEnd;
        });

        const dayRevenue = dayOrders.reduce((sum, order) => sum + order.totalAmount, 0);
        revenueData.push({
          period: dayDate.toISOString().split('T')[0],
          revenue: dayRevenue,
          orders: dayOrders.length
        });
      }
    } else if (period === 'week') {
      // Lấy 12 tuần gần nhất
      for (let i = 11; i >= 0; i--) {
        const weekStart = new Date(now);
        weekStart.setDate(weekStart.getDate() - (i * 7) - weekStart.getDay());
        weekStart.setHours(0, 0, 0, 0);
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);
        weekEnd.setHours(23, 59, 59, 999);

        const weekOrders = allOrders.filter(order => {
          const orderDate = new Date(order.createdAt);
          return orderDate >= weekStart && orderDate <= weekEnd;
        });

        const weekRevenue = weekOrders.reduce((sum, order) => sum + order.totalAmount, 0);
        revenueData.push({
          period: `Tuần ${12 - i}`,
          revenue: weekRevenue,
          orders: weekOrders.length
        });
      }
    } else {
      // Lấy 12 tháng gần nhất
      for (let i = 11; i >= 0; i--) {
        const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
        monthEnd.setHours(23, 59, 59, 999);

        const monthOrders = allOrders.filter(order => {
          const orderDate = new Date(order.createdAt);
          return orderDate >= monthDate && orderDate <= monthEnd;
        });

        const monthRevenue = monthOrders.reduce((sum, order) => sum + order.totalAmount, 0);
        revenueData.push({
          period: `Tháng ${monthDate.getMonth() + 1}/${monthDate.getFullYear()}`,
          revenue: monthRevenue,
          orders: monthOrders.length
        });
      }
    }

    const totalRevenue = revenueData.reduce((sum, item) => sum + item.revenue, 0);
    const totalOrders = revenueData.reduce((sum, item) => sum + item.orders, 0);
    const averageRevenue = revenueData.length > 0 ? totalRevenue / revenueData.length : 0;

    res.json({
      revenueData,
      totalRevenue,
      totalOrders,
      averageRevenue,
      period,
      growth: calculateGrowth(revenueData)
    });
  } catch (error) {
    console.error('Error fetching revenue analytics:', error);
    res.status(500).json({ message: 'Lỗi tải thống kê doanh thu' });
  }
});

// Helper function to calculate growth
function calculateGrowth(data: { revenue: number }[]): number {
  if (data.length < 2) return 0;
  
  const latest = data[data.length - 1].revenue;
  const previous = data[data.length - 2].revenue;
  
  return previous > 0 ? ((latest - previous) / previous) * 100 : 0;
}

export { router as analyticsRoutes };
