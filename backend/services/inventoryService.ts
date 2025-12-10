import { supabase } from '../supabase/supabaseClient';
import { InventoryItem } from '../../types';

export const inventoryService = {
  async getAll() {
    const { data, error } = await supabase
      .from('inventory')
      .select(`
        *,
        product:products(name, price, category:categories(name))
      `)
      .order('quantity', { ascending: true }); // Show low stock first

    if (error) throw error;
    return data as InventoryItem[];
  },

  async updateStock(productId: string, newQuantity: number) {
    const { data, error } = await supabase
      .from('inventory')
      .update({ quantity: newQuantity })
      .eq('product_id', productId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },
  
  async adjustStock(productId: string, adjustment: number) {
    // This is better handled via RPC to avoid race conditions, 
    // but for this JS-logic scope:
    const { data: current, error: fetchError } = await supabase
        .from('inventory')
        .select('quantity')
        .eq('product_id', productId)
        .single();
    
    if (fetchError) throw fetchError;
    
    const newQty = (current?.quantity || 0) + adjustment;
    
    return this.updateStock(productId, newQty);
  }
};