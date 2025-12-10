import { supabase } from '../supabase/supabaseClient';
import { Category } from '../../types';

export const categoryService = {
  async getAll() {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name');
    if (error) throw error;
    return data as Category[];
  },
  
  async create(category: Partial<Category>) {
      const { data, error } = await supabase
        .from('categories')
        .insert(category)
        .select()
        .single();
      if (error) throw error;
      return data;
  },

  async update(id: string, updates: Partial<Category>) {
    const { data, error } = await supabase
      .from('categories')
      .update(updates)
      .eq('category_id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async delete(id: string) {
      const { error } = await supabase.from('categories').delete().eq('category_id', id);
      if (error) throw error;
  }
};