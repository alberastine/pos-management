export interface Profile {
  id: string;
  email: string;
  role: 'admin' | 'staff'; // We enforce admin check in UI/RLS
}

export interface Category {
  category_id: string;
  name: string;
  description: string | null;
}

export interface Supplier {
  supplier_id: string;
  name: string;
  contact_info: string | null;
}

export interface Product {
  product_id: string;
  name: string;
  description: string | null;
  price: number;
  category_id: string | null;
  supplier_id: string | null;
  category?: Category; // Joined view
  supplier?: Supplier; // Joined view
  inventory?: InventoryItem[]; // Joined view
}

export interface InventoryItem {
  inventory_id: string;
  product_id: string;
  quantity: number;
  product?: Product;
}

export interface Order {
  order_id: string;
  created_at: string;
  customer_name: string | null;
  total_amount: number;
  items?: OrderItem[];
}

export interface OrderItem {
  order_item_id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price_at_time: number;
  product?: Product;
}

export interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  lowStockCount: number;
  inventoryValue: number;
}