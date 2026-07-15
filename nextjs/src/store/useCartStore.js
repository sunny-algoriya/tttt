import { create } from 'zustand';
import API from '../services/api';

const useCartStore = create((set, get) => ({
  cart: null,
  loading: false,
  error: null,

  // Fetch current user or session cart
  fetchCart: async () => {
    set({ loading: true, error: null });
    try {
      const res = await API.get('/storefront/cart/');
      set({ cart: res.data, loading: false });
    } catch (err) {
      set({ error: err.response?.data?.detail || 'Failed to fetch cart', loading: false });
    }
  },

  // Add a variant to the cart
  addItem: async (variantId, quantity = 1) => {
    set({ loading: true, error: null });
    try {
      const res = await API.post('/storefront/cart/items/', {
        variant: variantId,
        quantity,
      });
      set({ cart: res.data, loading: false });
      return { success: true };
    } catch (err) {
      const errorMsg = err.response?.data?.detail || 'Failed to add item to cart';
      set({ error: errorMsg, loading: false });
      return { success: false, error: errorMsg };
    }
  },

  // Update item quantity
  updateItemQuantity: async (itemId, quantity) => {
    set({ loading: true, error: null });
    try {
      const res = await API.patch(`/storefront/cart/items/${itemId}/`, {
        quantity,
      });
      set({ cart: res.data, loading: false });
      return { success: true };
    } catch (err) {
      const errorMsg = err.response?.data?.detail || 'Failed to update quantity';
      set({ error: errorMsg, loading: false });
      return { success: false, error: errorMsg };
    }
  },

  // Delete item from cart
  removeItem: async (itemId) => {
    set({ loading: true, error: null });
    try {
      const res = await API.delete(`/storefront/cart/items/${itemId}/`);
      set({ cart: res.data, loading: false });
      return { success: true };
    } catch (err) {
      const errorMsg = err.response?.data?.detail || 'Failed to remove item';
      set({ error: errorMsg, loading: false });
      return { success: false, error: errorMsg };
    }
  },

  // Clear all items in cart
  clearCart: async () => {
    set({ loading: true, error: null });
    try {
      const res = await API.post('/storefront/cart/clear/');
      set({ cart: res.data, loading: false });
      return { success: true };
    } catch (err) {
      const errorMsg = err.response?.data?.detail || 'Failed to clear cart';
      set({ error: errorMsg, loading: false });
      return { success: false, error: errorMsg };
    }
  },
}));

export default useCartStore;
