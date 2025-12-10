import { supabase } from '../supabase/supabaseClient';
import { Order } from '../../types';

export interface CreateOrderItem {
  product_id: string;
  quantity: number;
  price_at_time: number;
}

export const orderService = {
  async getAll() {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data as Order[];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
        items:order_items(
          *,
          product:products(name)
        )
      `)
      .eq('order_id', id)
      .single();
    
    if (error) throw error;
    return data;
  },

  // Complex transaction: Create Order -> Add Items -> Decrement Stock
  async createOrder(customerName: string, items: CreateOrderItem[]) {
    // Calculate total
    const totalAmount = items.reduce((sum, item) => sum + (item.price_at_time * item.quantity), 0);

    // Call the RPC function defined in schema.sql for atomicity
    const { data, error } = await supabase.rpc('create_order_transaction', {
      p_customer_name: customerName,
      p_total_amount: totalAmount,
      p_items: items
    });

    if (error) throw error;
    return data;
  },
  
  async getStats() {
    // Helper to get dashboard stats
    const { data: orders } = await supabase.from('orders').select('total_amount');
    const totalRevenue = orders?.reduce((acc, curr) => acc + curr.total_amount, 0) || 0;
    const totalOrders = orders?.length || 0;
    
    const { count: lowStockCount } = await supabase
        .from('inventory')
        .select('*', { count: 'exact', head: true })
        .lt('quantity', 10);

    return {
        totalRevenue,
        totalOrders,
        lowStockCount: lowStockCount || 0
    };
  },

  async getRecentOrders(days: number) {
    const date = new Date();
    date.setDate(date.getDate() - days);
    date.setHours(0, 0, 0, 0); // Start from midnight of that day

    const { data, error } = await supabase
      .from('orders')
      .select('created_at, total_amount')
      .gte('created_at', date.toISOString())
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data;
  }
};