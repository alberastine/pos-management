import React, { useEffect, useState } from 'react';
import { inventoryService } from '../backend/services/inventoryService';
import { InventoryItem } from '../types';
import { RefreshCw, AlertCircle, X, Plus, Minus, Hash, ArrowRight } from 'lucide-react';

const Inventory = () => {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [adjustType, setAdjustType] = useState<'add' | 'remove' | 'set'>('add');
  const [quantityInput, setQuantityInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchInventory();
  }, []);

  const fetchInventory = async () => {
    try {
      const data = await inventoryService.getAll();
      setInventory(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openAdjustModal = (item: InventoryItem) => {
    setSelectedItem(item);
    setAdjustType('add');
    setQuantityInput('');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedItem(null);
    setQuantityInput('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || !quantityInput) return;

    const value = parseInt(quantityInput);
    if (isNaN(value) || value < 0) {
      alert("Please enter a valid positive number");
      return;
    }

    setSubmitting(true);
    try {
      if (adjustType === 'set') {
        await inventoryService.updateStock(selectedItem.product_id, value);
      } else if (adjustType === 'add') {
        await inventoryService.adjustStock(selectedItem.product_id, value);
      } else if (adjustType === 'remove') {
        if (selectedItem.quantity - value < 0) {
           alert("Cannot remove more stock than available.");
           setSubmitting(false);
           return;
        }
        await inventoryService.adjustStock(selectedItem.product_id, -value);
      }
      
      closeModal();
      fetchInventory();
    } catch (err) {
      console.error(err);
      alert("Failed to update stock");
    } finally {
      setSubmitting(false);
    }
  };

  // Calculate preview for UI
  const getPreviewValue = () => {
    if (!selectedItem || !quantityInput) return null;
    const val = parseInt(quantityInput);
    if (isNaN(val)) return null;
    
    if (adjustType === 'add') return selectedItem.quantity + val;
    if (adjustType === 'remove') return Math.max(0, selectedItem.quantity - val);
    if (adjustType === 'set') return val;
    return null;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">Inventory Management</h1>
        <button onClick={fetchInventory} className="text-indigo-600 hover:bg-indigo-50 p-2 rounded-full transition">
          <RefreshCw size={20} />
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 text-sm">
            <tr>
              <th className="px-6 py-3 font-medium">Product</th>
              <th className="px-6 py-3 font-medium">Category</th>
              <th className="px-6 py-3 font-medium">Current Stock</th>
              <th className="px-6 py-3 font-medium">Status</th>
              <th className="px-6 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
             {loading ? <tr><td colSpan={5} className="p-4 text-center">Loading...</td></tr> : 
              inventory.map((item) => {
               const isLow = item.quantity < 10;
               return (
                <tr key={item.inventory_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-gray-900">{item.product?.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{item.product?.category?.name}</td>
                  <td className="px-6 py-4 font-mono font-bold text-gray-700">{item.quantity}</td>
                  <td className="px-6 py-4">
                    {isLow ? (
                      <span className="inline-flex items-center text-red-600 text-xs font-bold bg-red-100 px-2 py-1 rounded">
                        <AlertCircle size={12} className="mr-1" /> Low Stock
                      </span>
                    ) : (
                      <span className="text-green-600 text-xs font-bold bg-green-100 px-2 py-1 rounded">In Stock</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => openAdjustModal(item)}
                      className="text-indigo-600 hover:text-indigo-800 text-sm font-medium px-3 py-1 rounded hover:bg-indigo-50 transition"
                    >
                      Update Stock
                    </button>
                  </td>
                </tr>
               );
             })}
          </tbody>
        </table>
      </div>

      {/* Stock Adjustment Modal */}
      {showModal && selectedItem && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-bold text-gray-800">Update Stock</h2>
                <p className="text-sm text-gray-500">{selectedItem.product?.name}</p>
              </div>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 transition p-1 rounded-full hover:bg-gray-100">
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSave}>
              {/* Current Stock Badge */}
              <div className="flex justify-center mb-6">
                <div className="bg-gray-50 px-6 py-3 rounded-lg border border-gray-200 text-center">
                  <span className="block text-xs font-bold text-gray-400 uppercase tracking-wide">Current Stock</span>
                  <span className="block text-3xl font-bold text-gray-800">{selectedItem.quantity}</span>
                </div>
              </div>

              {/* Action Type Tabs */}
              <div className="bg-gray-100 p-1 rounded-lg flex mb-6">
                <button
                  type="button"
                  onClick={() => setAdjustType('add')}
                  className={`flex-1 py-2 text-sm font-medium rounded-md flex items-center justify-center space-x-2 transition-all ${
                    adjustType === 'add' ? 'bg-white text-green-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Plus size={16} /> <span>Add</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustType('remove')}
                  className={`flex-1 py-2 text-sm font-medium rounded-md flex items-center justify-center space-x-2 transition-all ${
                    adjustType === 'remove' ? 'bg-white text-red-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Minus size={16} /> <span>Remove</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustType('set')}
                  className={`flex-1 py-2 text-sm font-medium rounded-md flex items-center justify-center space-x-2 transition-all ${
                    adjustType === 'set' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <Hash size={16} /> <span>Set Total</span>
                </button>
              </div>

              {/* Input Field */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {adjustType === 'add' ? 'Quantity to Add' : 
                   adjustType === 'remove' ? 'Quantity to Remove' : 
                   'New Total Quantity'}
                </label>
                <input 
                  type="number"
                  min="0"
                  required
                  autoFocus
                  className="w-full text-center text-2xl font-bold p-3 border-2 border-indigo-100 rounded-xl focus:border-indigo-500 focus:ring-0 outline-none text-gray-700 placeholder-gray-300"
                  placeholder="0"
                  value={quantityInput}
                  onChange={(e) => setQuantityInput(e.target.value)}
                />
              </div>

              {/* Preview Calculation */}
              {quantityInput && (
                 <div className="flex items-center justify-center space-x-4 text-sm text-gray-500 mb-6 bg-gray-50 p-2 rounded-lg">
                    <span className="font-medium">Old: {selectedItem.quantity}</span>
                    <ArrowRight size={14} />
                    <span className="font-bold text-gray-900 text-lg">New: {getPreviewValue()}</span>
                 </div>
              )}

              {/* Action Buttons */}
              <div className="flex space-x-3">
                <button 
                  type="button" 
                  onClick={closeModal} 
                  className="flex-1 py-3 text-gray-600 font-medium hover:bg-gray-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={submitting || !quantityInput}
                  className={`flex-1 py-3 text-white font-bold rounded-xl shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed ${
                    adjustType === 'remove' ? 'bg-red-500 hover:bg-red-600' : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {submitting ? 'Saving...' : 'Confirm Update'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;