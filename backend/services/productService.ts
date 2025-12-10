import { supabase } from '../supabase/supabaseClient';
import { Product } from '../../types';

export const productService = {
  async getAll() {
    const { data, error } = await supabase
      .from('products')
      .select(`
        *,
        category:categories(*),
        supplier:suppliers(*),
        inventory:inventory(*)
      `)
      .order('name');
    
    if (error) throw error;
    return data as Product[];
  },

  async getById(id: string) {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('product_id', id)
      .single();
    
    if (error) throw error;
    return data as Product;
  },

  async create(product: Partial<Product>) {
    // 1. Create Product
    const { data: prodData, error: prodError } = await supabase
      .from('products')
      .insert(product)
      .select()
      .single();

    if (prodError) throw prodError;

    // 2. Initialize Inventory to 0
    const { error: invError } = await supabase
      .from('inventory')
      .insert({ product_id: prodData.product_id, quantity: 0 });

    if (invError) {
      // Cleanup product if inventory fails (simple rollback logic)
      await supabase.from('products').delete().eq('product_id', prodData.product_id);
      throw invError;
    }

    return prodData;
  },

  async update(id: string, updates: Partial<Product>) {
    const { data, error } = await supabase
      .from('products')
      .update(updates)
      .eq('product_id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async delete(id: string) {
    // Inventory usually has foreign key cascade delete, but we can be explicit
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('product_id', id);

    if (error) throw error;
  }
};