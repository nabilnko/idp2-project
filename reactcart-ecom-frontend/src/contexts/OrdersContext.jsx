import React, { createContext, useState, useContext, useEffect } from 'react';
import { useAuth } from './AuthContext';

const OrdersContext = createContext(null);
const API_URL = 'http://localhost:8080/api';

export const OrdersProvider = ({ children }) => {
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState([]);
  const { user } = useAuth();

  const toInt = (value, fallback = 0) => {
    const n = parseInt(value, 10);
    return Number.isFinite(n) ? n : fallback;
  };

  const getProductStock = (productLike) => {
    const stock = Number(productLike?.stock);
    return Number.isFinite(stock) ? stock : null;
  };

  const normalizeSize = (value) => {
    if (value == null) return null;
    const s = String(value).trim();
    return s.length ? s : null;
  };

  const hasSizeStock = (productLike) => {
    return (
      productLike?.sizeStock &&
      typeof productLike.sizeStock === 'object' &&
      !Array.isArray(productLike.sizeStock) &&
      Object.keys(productLike.sizeStock).length > 0
    );
  };

  const getStockForSelection = (productLike, size) => {
    const selectedSize = normalizeSize(size);
    if (hasSizeStock(productLike) && selectedSize) {
      const qty = Number(productLike.sizeStock[selectedSize]);
      return Number.isFinite(qty) ? qty : 0;
    }
    return getProductStock(productLike);
  };

  const getCartKey = (productId, size) => {
    const s = normalizeSize(size);
    return `${productId}::${s ?? ''}`;
  };

  // Load cart from localStorage
  useEffect(() => {
    const cartKey = user ? `cart_${user.id}` : 'cart_guest';
    const storedCart = localStorage.getItem(cartKey);
    if (storedCart) {
      try {
        const parsed = JSON.parse(storedCart);
        const normalized = Array.isArray(parsed)
          ? parsed.map((item) => {
              const productId = item?.productId ?? item?.id;
              const size = normalizeSize(item?.size);
              return {
                ...item,
                productId,
                size,
                cartKey: item?.cartKey ?? getCartKey(productId, size)
              };
            })
          : [];
        setCart(normalized);
      } catch {
        setCart([]);
      }
    }
  }, [user]);

  // Save cart to localStorage
  useEffect(() => {
    const cartKey = user ? `cart_${user.id}` : 'cart_guest';
    localStorage.setItem(cartKey, JSON.stringify(cart));
  }, [cart, user]);

  // Fetch orders (for admin or logged-in user)
  // Fetch orders (for admin or logged-in user)
const fetchOrders = async () => {
  try {
    if (!user) {
      console.log('No user logged in, skipping order fetch');
      return;
    }

    const token = localStorage.getItem('token');
    if (!token) {
      console.log('No token found, skipping order fetch');
      return;
    }

    // ✅ FIX: Admin fetches ALL orders, Customer fetches their own
    let url = `${API_URL}/orders/my-orders`;  // Default for customers
    
    if (user.role === 'ADMIN' || user.role === 'admin') {
      url = `${API_URL}/orders/admin/all`;
    }

    console.log(`📡 Fetching orders from: ${url} (Role: ${user.role})`);

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (response.ok) {
      const data = await response.json();
      console.log(`✅ Fetched ${data.length} orders:`, data);
      setOrders(data);
    } else {
      console.error(`❌ Failed to fetch orders: ${response.status} ${response.statusText}`);
      const errorText = await response.text();
      console.error('Error details:', errorText);
    }
  } catch (error) {
    console.error('Error fetching orders:', error);
  }
};

// ✅ FIX: Fetch orders whenever user changes
useEffect(() => {
  if (user) {
    console.log('User changed, fetching orders...');
    fetchOrders();
  } else {
    console.log('User logged out, clearing orders');
    setOrders([]);
  }
}, [user]);  // Re-fetch when user changes


  const addToCart = (product, quantity = 1, size = null) => {
    const qtyToAdd = Math.max(1, toInt(quantity, 1));

    if (!product || product.id == null) {
      alert('Unable to add this item to cart.');
      return false;
    }

    const selectedSize = normalizeSize(size);
    const requiresSize = hasSizeStock(product);
    if (requiresSize && !selectedSize) {
      alert('Please select a size.');
      return false;
    }

    const cartKey = getCartKey(product.id, selectedSize);

    const existingItem = cart.find(item => item.cartKey === cartKey);
    const currentQty = existingItem ? Math.max(0, toInt(existingItem.quantity, 0)) : 0;
    const requestedTotal = currentQty + qtyToAdd;

    const stock = getStockForSelection(product, selectedSize);
    if (stock != null) {
      if (stock <= 0) {
        alert(requiresSize ? 'This size is out of stock.' : 'This product is out of stock.');
        return false;
      }
      if (requestedTotal > stock) {
        const suffix = requiresSize && selectedSize ? ` for size ${selectedSize}` : '';
        alert(`You are trying to order ${requestedTotal}${suffix}, but only ${stock} unit(s) are available.`);
        return false;
      }
    }

    if (existingItem) {
      setCart(cart.map(item =>
        item.cartKey === cartKey
          ? { ...item, quantity: requestedTotal }
          : item
      ));
    } else {
      setCart([
        ...cart,
        {
          ...product,
          productId: product.id,
          size: selectedSize,
          cartKey,
          quantity: qtyToAdd
        }
      ]);
    }

    return true;
  };

  const removeFromCart = (cartKey) => {
    setCart(cart.filter(item => item.cartKey !== cartKey));
  };

  const updateCartQuantity = (cartKey, quantity) => {
    const nextQty = toInt(quantity, 0);
    if (nextQty <= 0) {
      removeFromCart(cartKey);
      return;
    }

    const existingItem = cart.find(item => item.cartKey === cartKey);
    if (!existingItem) return;

    const stock = getStockForSelection(existingItem, existingItem.size);
    if (stock != null && nextQty > stock) {
      const suffix = hasSizeStock(existingItem) && existingItem.size ? ` for size ${existingItem.size}` : '';
      alert(`You are trying to order ${nextQty}${suffix}, but only ${stock} unit(s) are available.`);
      return;
    }

    setCart(cart.map(item =>
      item.cartKey === cartKey ? { ...item, quantity: nextQty } : item
    ));
  };

  const clearCart = () => {
    setCart([]);
  };

  const placeOrder = async (orderDetails) => {
  try {
    const token = localStorage.getItem('token');
    
    // Validate cart has items
    if (cart.length === 0) {
      throw new Error('Cart is empty');
    }

    // Prepare order data
    const orderData = {
      firstName: orderDetails.firstName,
      lastName: orderDetails.lastName,
      email: orderDetails.email,
      phone: orderDetails.phone,
      address: orderDetails.address,
      district: orderDetails.district,
      paymentMethod: orderDetails.paymentMethod,
      deliveryMethod: orderDetails.deliveryMethod,
      deliveryCharge: orderDetails.deliveryCharge,
      comment: orderDetails.comment || '',
      items: cart.map(item => ({
        productId: item.productId ?? item.id,
        quantity: item.quantity,
        size: item.size || null
      }))
    };

    // ===== ADD THESE DEBUG LOGS =====
    console.log('=== ORDER DEBUG ===');
    console.log('Cart items:', cart);
    console.log('Order data:', orderData);
    console.log('Product IDs being sent:', orderData.items.map(i => i.productId));
    console.log('==================');
    // ================================

    // Choose endpoint based on authentication
    const endpoint = user 
      ? `${API_URL}/orders` 
      : `${API_URL}/orders/guest`;

    const headers = {
      'Content-Type': 'application/json'
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    console.log('Sending request to:', endpoint);

    const response = await fetch(endpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(orderData)
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Server error response:', errorText);
      throw new Error(errorText || 'Failed to place order');
    }

    const newOrder = await response.json();
    console.log('Order placed successfully:', newOrder);
    
    setOrders([newOrder, ...orders]);
    clearCart();
    return newOrder;

  } catch (error) {
    console.error('Error placing order:', error);
    throw error;
  }
};


  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/orders/${orderId}/status?status=${newStatus}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const updatedOrder = await response.json();
        setOrders(orders.map(order => 
          order.id === orderId ? updatedOrder : order
        ));
      }
    } catch (error) {
      console.error('Error updating order status:', error);
    }
  };

  const getUserOrders = () => {
    if (!user) return [];
    return orders.filter(order => order.userId === user.id || order.userEmail === user.email);
  };

  const getCartTotal = () => {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  };

  const getCartCount = () => {
    return cart.reduce((sum, item) => sum + item.quantity, 0);
  };

  return (
    <OrdersContext.Provider value={{ 
      orders, 
      cart, 
      addToCart, 
      removeFromCart, 
      updateCartQuantity,
      clearCart,
      placeOrder,
      updateOrderStatus,
      getUserOrders,
      getCartTotal,
      getCartCount,
      refreshOrders: fetchOrders
    }}>
      {children}
    </OrdersContext.Provider>
  );
};

export const useOrders = () => {
  const context = useContext(OrdersContext);
  if (!context) {
    throw new Error('useOrders must be used within OrdersProvider');
  }
  return context;
};
