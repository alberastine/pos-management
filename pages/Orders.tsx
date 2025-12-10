import React, { useEffect, useState } from 'react';
import { orderService } from '../backend/services/orderService';
import { Order, OrderItem } from '../types';
import { Eye, Search, Calendar, X, FileText, ChevronRight } from 'lucide-react';
import { formatCurrency } from '../utils/formatCurrency';
import { formatDate } from '../utils/formatDate';

const Orders = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  
  // Modal State
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const data = await orderService.getAll();
      setOrders(data);
    } catch (err) {
      console.error("Failed to fetch orders", err);
    } finally {
      setLoading(false);
    }
  };

  const handleViewOrder = async (orderId: string) => {
    setLoadingDetails(true);
    setShowModal(true);
    try {
      const details = await orderService.getById(orderId);
      setSelectedOrder(details);
    } catch (err) {
      console.error("Failed to fetch order details", err);
      alert("Could not load order details.");
      setShowModal(false);
    } finally {
      setLoadingDetails(false);
    }
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedOrder(null);
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch = 
      (order.customer_name?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      order.order_id.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesDate = dateFilter ? order.created_at.startsWith(dateFilter) : true;

    return matchesSearch && matchesDate;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-2xl font-bold text-gray-800">Orders History</h1>
        
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text"
              placeholder="Search customer or ID..."
              className="w-full sm:w-64 pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Date Input */}
          <div className="relative">
            <input 
              type="date"
              className="w-full sm:w-auto pl-4 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-600"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 text-sm">
            <tr>
              <th className="px-6 py-3 font-medium">Order ID</th>
              <th className="px-6 py-3 font-medium">Date</th>
              <th className="px-6 py-3 font-medium">Customer</th>
              <th className="px-6 py-3 font-medium">Total</th>
              <th className="px-6 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">Loading orders...</td></tr>
            ) : filteredOrders.length === 0 ? (
              <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-500">No orders found matching your criteria.</td></tr>
            ) : (
              filteredOrders.map((order) => (
                <tr key={order.order_id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4 font-mono text-xs text-gray-500">
                    #{order.order_id.slice(0, 8)}...
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-700">
                    <div className="flex items-center">
                        <Calendar size={14} className="mr-2 text-gray-400" />
                        {formatDate(order.created_at)}
                    </div>
                  </td>
                  <td className="px-6 py-4 font-medium text-gray-800">
                    {order.customer_name || 'Walk-in Customer'}
                  </td>
                  <td className="px-6 py-4 font-bold text-indigo-600">
                    {formatCurrency(order.total_amount)}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button 
                      onClick={() => handleViewOrder(order.order_id)}
                      className="text-gray-400 hover:text-indigo-600 transition flex items-center justify-end w-full"
                    >
                      <span className="mr-2 text-xs font-medium">View</span>
                      <Eye size={18} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Order Details Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Header */}
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <div>
                <h2 className="text-xl font-bold text-gray-800 flex items-center">
                  <FileText className="mr-2 text-indigo-600" /> 
                  Order Details
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                   ID: <span className="font-mono">{selectedOrder?.order_id}</span>
                </p>
              </div>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600 transition p-2 hover:bg-gray-200 rounded-full">
                <X size={24} />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 overflow-y-auto">
              {loadingDetails ? (
                <div className="flex justify-center items-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
              ) : selectedOrder ? (
                <div className="space-y-6">
                  {/* Meta Data */}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="bg-indigo-50 p-3 rounded-lg">
                      <span className="block text-indigo-400 text-xs uppercase font-bold">Customer</span>
                      <span className="font-medium text-indigo-900 text-lg">
                        {selectedOrder.customer_name || 'Walk-in Customer'}
                      </span>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg text-right">
                      <span className="block text-gray-400 text-xs uppercase font-bold">Date</span>
                      <span className="font-medium text-gray-800">
                        {formatDate(selectedOrder.created_at)}
                      </span>
                    </div>
                  </div>

                  {/* Items Table */}
                  <div className="border rounded-lg overflow-hidden">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-gray-50 text-gray-500 border-b">
                        <tr>
                          <th className="px-4 py-2 font-medium">Product</th>
                          <th className="px-4 py-2 font-medium text-center">Qty</th>
                          <th className="px-4 py-2 font-medium text-right">Unit Price</th>
                          <th className="px-4 py-2 font-medium text-right">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {selectedOrder.items?.map((item) => (
                          <tr key={item.order_item_id}>
                            <td className="px-4 py-3 font-medium">{item.product?.name || 'Unknown Product'}</td>
                            <td className="px-4 py-3 text-center text-gray-600">x{item.quantity}</td>
                            <td className="px-4 py-3 text-right text-gray-600">{formatCurrency(item.price_at_time)}</td>
                            <td className="px-4 py-3 text-right font-medium text-gray-800">
                              {formatCurrency(item.price_at_time * item.quantity)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Total Footer */}
                  <div className="flex justify-end pt-4 border-t border-gray-100">
                    <div className="text-right">
                      <span className="text-gray-500 mr-4 text-lg">Total Amount</span>
                      <span className="text-3xl font-bold text-indigo-600">
                        {formatCurrency(selectedOrder.total_amount)}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center text-red-500">Failed to load details.</div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end">
              <button 
                onClick={closeModal}
                className="px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm hover:bg-gray-50 transition text-gray-700 font-medium"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;