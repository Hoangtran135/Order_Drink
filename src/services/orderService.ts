import { query } from '../config/db';
import { Order, CartItem } from '../types';
import { getProductByIdIncludeInactive } from './productService';

export interface OrderDB {
  id: number;
  order_date: Date;
  total_amount: number;
  payment_method: string;
  status: number;
  u_id: number;
}

export interface OrderDetailDB {
  id: number;
  order_id: number;
  food_id: number;
  size: string;
  note: string;
  quantity: number;
  price: number;
  status: number;
}

const statusMap: { [key: number]: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled' } = {
  0: 'pending',
  1: 'confirmed',
  2: 'delivered',
  3: 'cancelled',
};

export async function getOrdersByUserId(userId: number): Promise<Order[]> {
  try {
    const ordersDB = await query(
      'SELECT * FROM tbl_order WHERE u_id = ? ORDER BY order_date DESC',
      [userId]
    ) as OrderDB[];

    const orders: Order[] = [];
    for (const orderDB of ordersDB) {
      const orderDetails = await getOrderDetailsByOrderId(orderDB.id);
      const items: CartItem[] = await Promise.all(
        orderDetails.map(async (detail) => {
          try {
            const product = await getProductByIdIncludeInactive(detail.food_id);
            return {
              productId: detail.food_id,
              quantity: detail.quantity,
              product: product || undefined
            };
          } catch (error) {
            return {
              productId: detail.food_id,
              quantity: detail.quantity,
              product: undefined
            };
          }
        })
      );

      const userResult = await query(
        'SELECT customer_address, customer_contact FROM users WHERE id = ?',
        [userId]
      ) as any[];

      const user = userResult[0];

      orders.push({
        id: orderDB.id,
        userId: orderDB.u_id,
        items,
        totalAmount: orderDB.total_amount,
        status: statusMap[orderDB.status] || 'pending',
        createdAt: orderDB.order_date,
        deliveryAddress: user?.customer_address || '',
        phone: user?.customer_contact || '',
        paymentMethod: orderDB.payment_method,
        paymentStatus: orderDB.status === 2 ? 'paid' : 'pending',
        deliveryFee: 0,
        discount: 0,
        finalAmount: orderDB.total_amount
      });
    }

    return orders;
  } catch (error) {
    console.error('Error fetching orders by user id:', error);
    throw error;
  }
}

export async function getOrderById(orderId: number, userId?: number): Promise<Order | null> {
  try {
    let sql = 'SELECT * FROM tbl_order WHERE id = ?';
    const params: any[] = [orderId];

    if (userId) {
      sql += ' AND u_id = ?';
      params.push(userId);
    }

    const ordersDB = await query(sql, params) as OrderDB[];

    if (ordersDB.length === 0) {
      return null;
    }

    const orderDB = ordersDB[0];
    const orderDetails = await getOrderDetailsByOrderId(orderDB.id);
    const items: CartItem[] = await Promise.all(
      orderDetails.map(async (detail) => {
        try {
          const product = await getProductByIdIncludeInactive(detail.food_id);
          if (!product) {
            console.warn(`⚠️ Product not found for food_id: ${detail.food_id} in order ${orderDB.id}`);
          }
          return {
            productId: detail.food_id,
            quantity: detail.quantity,
            product: product || undefined
          };
        } catch (error) {
          console.error(`❌ Error fetching product ${detail.food_id}:`, error);
          return {
            productId: detail.food_id,
            quantity: detail.quantity,
            product: undefined
          };
        }
      })
    );

    const userResult = await query(
      'SELECT customer_address, customer_contact FROM users WHERE id = ?',
      [orderDB.u_id]
    ) as any[];

    const user = userResult[0];

    return {
      id: orderDB.id,
      userId: orderDB.u_id,
      items,
      totalAmount: orderDB.total_amount,
      status: statusMap[orderDB.status] || 'pending',
      createdAt: orderDB.order_date,
      deliveryAddress: user?.customer_address || '',
      phone: user?.customer_contact || '',
      paymentMethod: orderDB.payment_method,
      paymentStatus: orderDB.status === 2 ? 'paid' : 'pending',
      deliveryFee: 0,
      discount: 0,
      finalAmount: orderDB.total_amount
    };
  } catch (error) {
    console.error('Error fetching order by id:', error);
    throw error;
  }
}

export async function createOrder(
  userId: number,
  items: CartItem[],
  totalAmount: number,
  paymentMethod: string,
  deliveryAddress?: string,
  phone?: string,
  discount?: number
): Promise<Order> {
  try {
    const orderResult = await query(
      `INSERT INTO tbl_order (order_date, total_amount, payment_method, status, u_id) 
       VALUES (NOW(), ?, ?, 0, ?)`,
      [totalAmount, paymentMethod, userId]
    ) as any;

    const orderId = orderResult.insertId;

    for (const item of items) {
      const product = await getProductByIdIncludeInactive(item.productId);
      const itemPrice = product ? product.price : 0;
      await query(
        `INSERT INTO tbl_order_details (order_id, food_id, size, note, quantity, price, status) 
         VALUES (?, ?, ?, ?, ?, ?, 0)`,
        [orderId, item.productId, 'S', '', item.quantity, itemPrice]
      );
    }

    if (!deliveryAddress || !phone) {
      const userResult = await query(
        'SELECT customer_address, customer_contact FROM users WHERE id = ?',
        [userId]
      ) as any[];
      if (userResult.length > 0) {
        deliveryAddress = deliveryAddress || userResult[0].customer_address;
        phone = phone || userResult[0].customer_contact;
      }
    }

    return {
      id: orderId,
      userId,
      items,
      totalAmount,
      status: 'pending',
      createdAt: new Date(),
      deliveryAddress: deliveryAddress || '',
      phone: phone || '',
      paymentMethod,
      paymentStatus: 'pending',
      deliveryFee: 0,
      discount: discount || 0,
      finalAmount: totalAmount - (discount || 0)
    };
  } catch (error) {
    console.error('Error creating order:', error);
    throw error;
  }
}

export async function updateOrderStatus(
  orderId: number,
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled',
  userId?: number
): Promise<boolean> {
  try {
    const statusMapReverse: { [key: string]: number } = {
      'pending': 0,
      'confirmed': 1,
      'preparing': 1,
      'ready': 1,
      'delivered': 2,
      'cancelled': 3
    };

    const statusNum = statusMapReverse[status] ?? 0;

    let sql = 'UPDATE tbl_order SET status = ? WHERE id = ?';
    const params: any[] = [statusNum, orderId];

    if (userId) {
      sql += ' AND u_id = ?';
      params.push(userId);
    }

    await query(sql, params);
    return true;
  } catch (error) {
    console.error('Error updating order status:', error);
    throw error;
  }
}

async function getOrderDetailsByOrderId(orderId: number): Promise<OrderDetailDB[]> {
  try {
    const results = await query(
      'SELECT * FROM tbl_order_details WHERE order_id = ?',
      [orderId]
    ) as OrderDetailDB[];

    return results;
  } catch (error) {
    console.error('Error fetching order details:', error);
    throw error;
  }
}

export async function getAllOrders(): Promise<Order[]> {
  try {
    const ordersDB = await query(
      'SELECT * FROM tbl_order ORDER BY order_date DESC',
      []
    ) as OrderDB[];

    const orders: Order[] = [];
    for (const orderDB of ordersDB) {
      const orderDetails = await getOrderDetailsByOrderId(orderDB.id);
      const items: CartItem[] = await Promise.all(
        orderDetails.map(async (detail) => {
          try {
            const product = await getProductByIdIncludeInactive(detail.food_id);
            return {
              productId: detail.food_id,
              quantity: detail.quantity,
              product: product || undefined
            };
          } catch (error) {
            return {
              productId: detail.food_id,
              quantity: detail.quantity,
              product: undefined
            };
          }
        })
      );

      const userResult = await query(
        'SELECT customer_address, customer_contact FROM users WHERE id = ?',
        [orderDB.u_id]
      ) as any[];

      const user = userResult[0];

      orders.push({
        id: orderDB.id,
        userId: orderDB.u_id,
        items,
        totalAmount: orderDB.total_amount,
        status: statusMap[orderDB.status] || 'pending',
        createdAt: orderDB.order_date,
        deliveryAddress: user?.customer_address || '',
        phone: user?.customer_contact || '',
        paymentMethod: orderDB.payment_method,
        paymentStatus: orderDB.status === 2 ? 'paid' : 'pending',
        deliveryFee: 0,
        discount: 0,
        finalAmount: orderDB.total_amount
      });
    }

    return orders;
  } catch (error) {
    console.error('Error fetching all orders:', error);
    throw error;
  }
}

