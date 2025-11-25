import { query } from '../config/db';
import { User } from '../types';
import bcrypt from 'bcryptjs';

export interface UserDB {
  id: number;
  username: string;
  password: string;
  customer_name: string;
  customer_image: string;
  created_at: Date;
  customer_email: string;
  customer_contact: string;
  customer_address: string;
  role?: number;
}

export async function getUserByUsername(username: string): Promise<User | null> {
  try {
    const results = await query(
      'SELECT * FROM users WHERE username = ?',
      [username]
    ) as UserDB[];

    if (results.length > 0) {
      const userDB = results[0];
      return {
        id: userDB.id,
        username: userDB.username,
        email: userDB.customer_email,
        password: userDB.password,
        fullName: userDB.customer_name,
        phone: userDB.customer_contact,
        address: userDB.customer_address,
        role: userDB.role !== undefined ? userDB.role : 0
      };
    }

    return null;
  } catch (error: any) {
    console.error('Error fetching user by username:', error.message);
    throw error;
  }
}

/**
 * Lấy user theo ID (chỉ tìm trong bảng users)
 */
export async function getUserById(id: number): Promise<User | null> {
  try {
    const results = await query(
      'SELECT * FROM users WHERE id = ?',
      [id]
    ) as UserDB[];

    if (results.length > 0) {
      const userDB = results[0];
      return {
        id: userDB.id,
        username: userDB.username,
        email: userDB.customer_email,
        password: userDB.password,
        fullName: userDB.customer_name,
        phone: userDB.customer_contact,
        address: userDB.customer_address,
        role: userDB.role !== undefined ? userDB.role : 0 // Default to user (0) if role not set
      };
    }

    return null;
  } catch (error) {
    console.error('Error fetching user by id:', error);
    throw error;
  }
}

/**
 * Lấy user theo email
 */
export async function getUserByEmail(email: string): Promise<User | null> {
  try {
    const results = await query(
      'SELECT * FROM users WHERE customer_email = ?',
      [email]
    ) as UserDB[];

    if (results.length === 0) {
      return null;
    }

    const userDB = results[0];
    return {
      id: userDB.id,
      username: userDB.username,
      email: userDB.customer_email,
      password: userDB.password,
      fullName: userDB.customer_name,
      phone: userDB.customer_contact,
      address: userDB.customer_address
    };
  } catch (error) {
    console.error('Error fetching user by email:', error);
    throw error;
  }
}

/**
 * Tạo user mới
 */
export async function createUser(
  username: string,
  email: string,
  password: string,
  fullName: string,
  phone: string,
  address: string,
  role: number = 0 // Default to user (0)
): Promise<User> {
  try {
    const hashedPassword = bcrypt.hashSync(password, 10);
    
    const result = await query(
      `INSERT INTO users (username, password, customer_name, customer_email, customer_contact, customer_address, customer_image, role) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [username, hashedPassword, fullName, email, phone, address, 'avt_default.jpg', role]
    ) as any;

    return {
      id: result.insertId,
      username,
      email,
      password: hashedPassword,
      fullName,
      phone,
      address,
      role
    };
  } catch (error) {
    console.error('Error creating user:', error);
    throw error;
  }
}

/**
 * Cập nhật thông tin user
 */
export async function updateUser(
  id: number,
  data: {
    fullName?: string;
    email?: string;
    phone?: string;
    address?: string;
    password?: string;
  }
): Promise<boolean> {
  try {
    const updates: string[] = [];
    const values: any[] = [];

    if (data.fullName) {
      updates.push('customer_name = ?');
      values.push(data.fullName);
    }
    if (data.email) {
      updates.push('customer_email = ?');
      values.push(data.email);
    }
    if (data.phone) {
      updates.push('customer_contact = ?');
      values.push(data.phone);
    }
    if (data.address) {
      updates.push('customer_address = ?');
      values.push(data.address);
    }
    if (data.password) {
      updates.push('password = ?');
      values.push(bcrypt.hashSync(data.password, 10));
    }

    if (updates.length === 0) {
      return false;
    }

    values.push(id);
    await query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    return true;
  } catch (error) {
    console.error('Error updating user:', error);
    throw error;
  }
}

/**
 * Xác thực password
 */
export function verifyPassword(plainPassword: string, hashedPassword: string): boolean {
  if (hashedPassword.startsWith('$2a$') || hashedPassword.startsWith('$2b$')) {
    return bcrypt.compareSync(plainPassword, hashedPassword);
  }
  
  return plainPassword === hashedPassword;
}

