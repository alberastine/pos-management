import React, { useEffect, useState } from 'react';
import { productService } from '../backend/services/productService';
import { categoryService } from '../backend/services/categoryService';
import { supplierService } from '../backend/services/supplierService';
import { Product, Category, Supplier } from '../types';
import { Plus, Edit2, Trash2, Search, X, AlertTriangle } from 'lucide-react';
import { formatCurrency } from '../utils/formatCurrency';

const Products = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modals
  const [showModal, setShowModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  
  // Form & Action State
  const [formData, setFormData] = useState<Partial<Product>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [prods, cats, supps] = await Promise.all([
        productService.getAll(),
        categoryService.getAll(),
        supplierService.getAll()
      ]);
      setProducts(prods);
      setCategories(cats);
      setSuppliers(supps);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddClick = () => {
    setFormData({});
    setEditingId(null);
    setShowModal(true);
  };

  const handleEditClick = (product: Product) => {
    setFormData({
      name: product.name,
      price: product.price,
      category_id: product.category_id,
      supplier_id: product.supplier_id,
      description: product.description || ''
    });
    setEditingId(product.product_id);
    setShowModal(true);
  };

  const handleDeleteClick = (product: Product) => {
    setProductToDelete(product);
    setShowDeleteModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await productService.update(editingId, formData);
      } else {
        await productService.create(formData);
      }
      setShowModal(false);
      setFormData({});
      setEditingId(null);
      fetchData();
    } catch (err) {
      alert('Error saving product');
      console.error(err);
    }
  };

  const confirmDelete = async () => {
    if (!productToDelete) return;
    try {
      await productService.delete(productToDelete.product_id);
      setShowDeleteModal(false);
      setProductToDelete(null);
      fetchData();
    } catch (err) {
      alert('Error deleting product');
      console.error(err);
    }
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Products</h1>
        <button 
          onClick={handleAddClick}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2 transition"
        >
          <Plus size={18} />
          <span>Add Product</span>
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
        <input 
          type="text"
          placeholder="Search products..."
          className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 text-sm">
            <tr>
              <th className="px-6 py-3 font-medium">Name</th>
              <th className="px-6 py-3 font-medium">Category</th>
              <th className="px-6 py-3 font-medium">Price</th>
              <th className="px-6 py-3 font-medium">Supplier</th>
              <th className="px-6 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={5} className="px-6 py-4 text-center">Loading...</td></tr>
            ) : filteredProducts.length === 0 ? (
              <tr><td colSpan={5} className="px-6 py-4 text-center">No products found.</td></tr>
            ) : (
              filteredProducts.map((p) => (
                <tr key={p.product_id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4 font-medium text-gray-800">
                    <div>{p.name}</div>
                    {p.description && <div className="text-xs text-gray-400 truncate max-w-xs">{p.description}</div>}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">
                      {p.category?.name || 'Uncategorized'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600 font-mono">{formatCurrency(p.price)}</td>
                  <td className="px-6 py-4 text-gray-600 text-sm">{p.supplier?.name || '-'}</td>
                  <td className="px-6 py-4 flex space-x-3">
                    <button 
                      onClick={() => handleEditClick(p)}
                      className="text-gray-400 hover:text-indigo-600 transition"
                      title="Edit"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button 
                      onClick={() => handleDeleteClick(p)}
                      className="text-gray-400 hover:text-red-600 transition"
                      title="Delete"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl p-6 w-full max-w-lg shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-800">{editingId ? 'Edit Product' : 'Add New Product'}</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X size={24} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Product Name</label>
                <input 
                  required 
                  className="w-full border border-gray-300 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition text-gray-900" 
                  value={formData.name || ''}
                  onChange={e => setFormData({...formData, name: e.target.value})} 
                  placeholder="e.g. Wireless Mouse"
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                <textarea 
                  className="w-full border border-gray-300 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none resize-none h-20 transition text-gray-900" 
                  value={formData.description || ''}
                  onChange={e => setFormData({...formData, description: e.target.value})} 
                  placeholder="Product details..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Price</label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-gray-500">$</span>
                    <input 
                      required 
                      type="number" 
                      step="0.01" 
                      className="w-full border border-gray-300 p-2 pl-6 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition text-gray-900"
                      value={formData.price || ''}
                      onChange={e => setFormData({...formData, price: parseFloat(e.target.value)})} 
                      placeholder="0.00"
                    />
                  </div>
                </div>
                <div>
                   <label className="block text-sm font-semibold text-gray-700 mb-1">Category</label>
                   <select 
                     className="w-full border border-gray-300 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition bg-white text-gray-900"
                     value={formData.category_id || ''}
                     onChange={e => setFormData({...formData, category_id: e.target.value})}
                   >
                     <option value="">Select Category...</option>
                     {categories.map(c => <option key={c.category_id} value={c.category_id}>{c.name}</option>)}
                   </select>
                </div>
              </div>
              <div>
                 <label className="block text-sm font-semibold text-gray-700 mb-1">Supplier</label>
                 <select 
                   className="w-full border border-gray-300 p-2 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none transition bg-white text-gray-900"
                   value={formData.supplier_id || ''}
                   onChange={e => setFormData({...formData, supplier_id: e.target.value})}
                 >
                   <option value="">Select Supplier...</option>
                   {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.name}</option>)}
                 </select>
              </div>
              <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-100">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)} 
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-medium"
                >
                  {editingId ? 'Update Product' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-2xl text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete Product</h3>
            <p className="text-sm text-gray-500 mb-6">
              Are you sure you want to delete <strong>{productToDelete?.name}</strong>? This action cannot be undone and will remove stock records.
            </p>
            <div className="flex justify-center space-x-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Products;