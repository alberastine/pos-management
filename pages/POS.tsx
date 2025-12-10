import React, { useState, useEffect } from 'react';
import { productService } from '../backend/services/productService';
import { orderService, CreateOrderItem } from '../backend/services/orderService';
import { inventoryService } from '../backend/services/inventoryService';
import { Product } from '../types';
import { formatCurrency } from '../utils/formatCurrency';
import { Search, Plus, Minus, Trash, CheckCircle, ShoppingCart, RefreshCw, AlertCircle, X } from 'lucide-react';

interface CartItem extends Product {
  cartQty: number;
}

const POS = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [processing, setProcessing] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    setLoadingData(true);
    try {
      const data = await productService.getAll();
      console.log("Products Loaded in POS:", data); // Debugging line to check structure
      setProducts(data);
    } catch (err) {
      console.error("Failed to load products for POS", err);
    } finally {
      setLoadingData(false);
    }
  };

  // Helper to get total stock from DB safely
  const getDbStock = (product: Product) => {
    const inv: any = product.inventory;
    
    if (!inv) return 0;

    // Case 1: Array (Standard One-to-Many or Many-to-Many)
    if (Array.isArray(inv)) {
      if (inv.length > 0) {
        return inv[0].quantity ?? 0;
      }
      return 0;
    }

    // Case 2: Single Object (One-to-One inference)
    if (typeof inv === 'object') {
      return inv.quantity ?? 0;
    }

    return 0;
  };

  // Helper to calculate stock remaining after accounting for cart items
  const getRemainingStock = (product: Product) => {
    const dbStock = getDbStock(product);
    const cartItem = cart.find(item => item.product_id === product.product_id);
    const cartQty = cartItem ? cartItem.cartQty : 0;
    return dbStock - cartQty;
  };

  const addToCart = (product: Product) => {
    const dbStock = getDbStock(product);
    const remaining = getRemainingStock(product);

    // Explicit check: If DB stock is 0, we can never add it.
    if (dbStock <= 0) {
       alert(`This product is out of stock in the inventory (Qty: ${dbStock}).`);
       return;
    }

    // Check if we have enough remaining to add another one
    if (remaining <= 0) {
      alert(`Cannot add to cart. You have all ${dbStock} available items in your cart.`);
      return;
    }

    setCart(prev => {
      const existingInCart = prev.find(p => p.product_id === product.product_id);
      if (existingInCart) {
        return prev.map(p => p.product_id === product.product_id ? { ...p, cartQty: p.cartQty + 1 } : p);
      }
      return [...prev, { ...product, cartQty: 1 }];
    });
  };

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(p => p.product_id !== id));
  };

  const adjustQty = (id: string, delta: number) => {
    setCart(prev => {
      return prev.map(p => {
        if (p.product_id === id) {
          const product = products.find(prod => prod.product_id === id);
          if (!product) return p;

          const dbStock = getDbStock(product);
          const newQty = p.cartQty + delta;

          // Don't allow going below 1 via this button (use trash for removal)
          if (newQty < 1) return p;

          // Check stock limit when increasing
          if (delta > 0 && newQty > dbStock) {
             alert(`Insufficient stock! Only ${dbStock} available.`);
             return p;
          }

          return { ...p, cartQty: newQty };
        }
        return p;
      });
    });
  };

  // Calculate total safely by forcing numeric conversion
  const total = cart.reduce((sum, item) => sum + (Number(item.price) * item.cartQty), 0);

  const handleCheckoutClick = () => {
    if (cart.length === 0) return;
    setShowCheckoutModal(true);
  };

  const confirmCheckout = async () => {
    setShowCheckoutModal(false);
    setProcessing(true);
    
    // Prepare items with safe numeric types
    const orderItems: CreateOrderItem[] = cart.map(item => ({
      product_id: item.product_id,
      quantity: item.cartQty,
      price_at_time: Number(item.price)
    }));

    try {
      // 1. Create Order
      await orderService.createOrder(customerName, orderItems);

      // 2. Decrement Stock
      for (const item of cart) {
        try {
          await inventoryService.adjustStock(item.product_id, -item.cartQty);
        } catch (stockError) {
          console.error(`Failed to adjust stock for product ${item.name}`, stockError);
        }
      }

      alert('Order placed successfully!');
      setCart([]);
      setCustomerName('Walk-in Customer');
      // Reload products to get updated stock levels
      loadProducts();
    } catch (err: any) {
      console.error("Checkout error:", err);
      alert('Checkout Failed: ' + (err.message || 'Unknown error. Check console for details.'));
    } finally {
      setProcessing(false);
    }
  };

  const filteredProducts = products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    // Adjusted height to h-[calc(100vh-6rem)] to account for layout padding better
    <div className="flex flex-col md:flex-row h-[calc(100vh-6rem)] gap-6">
      {/* Product List */}
      <div className="md:w-2/3 flex flex-col space-y-4 h-full">
        {/* Search and Refresh Bar */}
        <div className="flex space-x-2 shrink-0">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              className="w-full pl-10 p-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none"
              placeholder="Search products..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
          <button 
            type="button"
            onClick={loadProducts} 
            disabled={loadingData}
            className="bg-white p-3 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-indigo-600 transition disabled:opacity-50"
            title="Refresh Stock"
          >
            <RefreshCw size={20} className={loadingData ? "animate-spin" : ""} />
          </button>
        </div>
        
        {/* Product Grid */}
        <div className="flex-1 overflow-y-auto bg-gray-50/50 rounded-xl p-2 border border-dashed border-gray-200 min-h-0">
           {filteredProducts.length === 0 && !loadingData && (
             <div className="h-full flex flex-col items-center justify-center text-gray-400">
               <AlertCircle size={48} className="mb-2 opacity-50"/>
               <p>No products found</p>
             </div>
           )}
           
           <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 pb-4">
            {filteredProducts.map(p => {
              const dbStock = getDbStock(p);
              const remaining = getRemainingStock(p);
              // Card is disabled only if DB says 0 stock
              const isOutOfStock = dbStock <= 0;
              // Add button is disabled if remaining (db - cart) is 0
              const canAdd = remaining > 0;

              return (
                <div key={p.product_id} 
                  onClick={() => canAdd && addToCart(p)}
                  className={`bg-white p-4 rounded-xl border border-gray-100 transition flex flex-col justify-between select-none shadow-sm relative
                    ${isOutOfStock ? 'opacity-60 grayscale' : 'hover:shadow-md cursor-pointer hover:border-indigo-200'}
                    ${!canAdd && !isOutOfStock ? 'opacity-90' : ''}`}
                >
                  <div>
                    <h3 className="font-bold text-gray-800 leading-tight">{p.name}</h3>
                    <div className="flex justify-between items-center mt-2">
                      <p className="text-xs text-gray-500 truncate max-w-[80px]">{p.category?.name || 'No Category'}</p>
                      <span className={`text-xs font-bold px-2 py-1 rounded-full ${remaining < 5 ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                        {remaining} left
                      </span>
                    </div>
                  </div>
                  <div className="mt-4 flex justify-between items-center border-t border-gray-50 pt-3">
                     <span className="font-mono text-indigo-600 font-bold text-lg">{formatCurrency(p.price)}</span>
                     <button 
                       type="button"
                       disabled={!canAdd}
                       onClick={(e) => {
                         e.stopPropagation();
                         if (canAdd) addToCart(p);
                       }}
                       className={`p-2 rounded-full transition-colors ${!canAdd ? 'bg-gray-100 text-gray-400' : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white'}`}
                     >
                       <Plus size={18} />
                     </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cart */}
      <div className="md:w-1/3 bg-white rounded-xl shadow-lg border border-gray-100 flex flex-col h-full shrink-0">
        <div className="p-4 border-b border-gray-100 bg-gray-50 rounded-t-xl shrink-0">
          <h2 className="text-lg font-bold flex items-center text-gray-800">
            <ShoppingCart className="mr-2 text-indigo-600" size={20} /> Current Order
          </h2>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400">
              <ShoppingCart size={48} className="mb-2 opacity-20" />
              <p className="text-sm">Cart is empty</p>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.product_id} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg border border-gray-100">
                <div className="flex-1">
                  <h4 className="font-bold text-sm text-gray-800">{item.name}</h4>
                  <p className="text-xs text-gray-500 font-mono mt-0.5">{formatCurrency(item.price)} x {item.cartQty}</p>
                </div>
                <div className="flex items-center space-x-2 bg-white rounded-lg border border-gray-200 p-1 shadow-sm">
                  <button type="button" onClick={() => adjustQty(item.product_id, -1)} className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"><Minus size={14}/></button>
                  <span className="text-sm font-bold w-6 text-center text-gray-800">{item.cartQty}</span>
                  <button type="button" onClick={() => adjustQty(item.product_id, 1)} className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"><Plus size={14}/></button>
                </div>
                <button type="button" onClick={() => removeFromCart(item.product_id)} className="ml-2 text-red-400 hover:text-red-600 p-1 hover:bg-red-50 rounded"><Trash size={16}/></button>
              </div>
            ))
          )}
        </div>

        <div className="p-6 bg-white border-t border-gray-100 space-y-4 shrink-0 relative z-10">
           <div>
             <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Customer Name</label>
             <input 
                value={customerName}
                onChange={e => setCustomerName(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none text-gray-800 transition"
                placeholder="Walk-in Customer"
             />
           </div>
           
           <div className="flex justify-between items-end border-t border-dashed border-gray-200 pt-4">
             <span className="text-gray-500 font-medium">Total Amount</span>
             <span className="text-2xl font-bold text-indigo-600">{formatCurrency(total)}</span>
           </div>

           <button 
             type="button"
             onClick={handleCheckoutClick}
             disabled={processing || cart.length === 0}
             className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-3.5 rounded-xl font-bold transition shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none flex items-center justify-center space-x-2 relative z-20"
           >
             {processing ? (
               <span className="flex items-center"><RefreshCw className="animate-spin mr-2" size={20}/> Processing...</span>
             ) : (
               <>
                 <CheckCircle size={20} />
                 <span>Complete Checkout</span>
               </>
             )}
           </button>
        </div>
      </div>

      {/* Checkout Confirmation Modal */}
      {showCheckoutModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl p-6 w-full max-w-sm shadow-2xl text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-indigo-100 mb-4">
              <CheckCircle className="h-6 w-6 text-indigo-600" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Confirm Checkout</h3>
            <p className="text-sm text-gray-500 mb-6">
              Process order for <strong>{customerName}</strong> with total <strong>{formatCurrency(total)}</strong>?
            </p>
            <div className="flex justify-center space-x-3">
              <button
                onClick={() => setShowCheckoutModal(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition"
              >
                Cancel
              </button>
              <button
                onClick={confirmCheckout}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-medium"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default POS;