import { supabase } from '../supabase/supabaseClient';
import { Supplier } from '../../types';

export const supplierService = {
  async getAll() {
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .order('name');
    if (error) throw error;
    return data as Supplier[];
  },

  async create(supplier: Partial<Supplier>) {
      const { data, error } = await supabase
        .from('suppliers')
        .insert(supplier)
        .select()
        .single();
      if (error) throw error;
      return data;
  },

  async update(id: string, updates: Partial<Supplier>) {
    const { data, error } = await supabase
      .from('suppliers')
      .update(updates)
      .eq('supplier_id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id: string) {
      const { error } = await supabase.from('suppliers').delete().eq('supplier_id', id);
      if (error) throw error;
  }
};