import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiClient from '../utils/apiClient';

export const fetchCart = createAsyncThunk('cart/fetchCart', async (_, { rejectWithValue }) => {
  try {
    console.log('📥 Fetching cart...');
    const response = await apiClient.get('/cart');
    console.log('✅ Cart fetched:', response.data);
    
    // Backend returns { success: true, data: { cart object } }
    // Extract the actual cart data
    return response.data.data || response.data;
  } catch (error) {
    console.error('❌ Cart fetch error:', error);
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch cart');
  }
});

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async ({ product_id, item_quantity }, { rejectWithValue }) => {
    try {
      console.log('📥 Adding to cart:', { product_id, item_quantity });
      const response = await apiClient.post('/cart/items', { product_id, item_quantity });
      console.log('✅ Item added:', response.data);
      
      // Backend returns { success: true, data: { cart object } }
      return response.data.data || response.data;
    } catch (error) {
      console.error('❌ Add to cart error:', error);
      return rejectWithValue(error.response?.data || 'Failed to add to cart');
    }
  }
);

export const updateCartItem = createAsyncThunk(
  'cart/updateCartItem',
  async ({ item_id, item_quantity }, { rejectWithValue }) => {
    try {
      console.log('📥 Updating cart item:', { item_id, item_quantity });
      const response = await apiClient.put(`/cart/items/${item_id}`, { item_quantity });
      console.log('✅ Item updated:', response.data);
      
      // Backend returns { success: true, data: { cart object } }
      return response.data.data || response.data;
    } catch (error) {
      console.error('❌ Update item error:', error);
      return rejectWithValue(error.response?.data || 'Failed to update item');
    }
  }
);

export const removeCartItem = createAsyncThunk(
  'cart/removeCartItem',
  async (item_id, { rejectWithValue }) => {
    try {
      console.log('📥 Removing cart item:', item_id);
      const response = await apiClient.delete(`/cart/items/${item_id}`);
      console.log('✅ Item removed:', response.data);
      
      // Backend returns { success: true, data: { cart object } }
      return response.data.data || response.data;
    } catch (error) {
      console.error('❌ Remove item error:', error);
      return rejectWithValue(error.response?.data || 'Failed to remove item');
    }
  }
);

export const clearCart = createAsyncThunk('cart/clearCart', async (_, { rejectWithValue }) => {
  try {
    console.log('📥 Clearing cart...');
    const response = await apiClient.delete('/cart');
    console.log('✅ Cart cleared:', response.data);
    
    // Backend returns { success: true, data: { cart object } }
    return response.data.data || response.data;
  } catch (error) {
    console.error('❌ Clear cart error:', error);
    return rejectWithValue(error.response?.data?.message || 'Failed to clear cart');
  }
});

const initialState = {
  cart: {
    cart_id: null,
    cart_item_count: 0,
    cart_total_price: 0,
    cart_items: []
  },
  loading: false,
  error: null,
  success: false
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearSuccess: (state) => {
      state.success = false;
    }
  },
  extraReducers: (builder) => {
    // Fetch Cart
    builder
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false;
        console.log('🔄 Cart state updated:', action.payload);
        state.cart = action.payload;
        state.error = null;
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('❌ Cart fetch rejected:', action.payload);
      });

    // Add to Cart
    builder
      .addCase(addToCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        state.loading = false;
        console.log('🔄 Cart updated after add:', action.payload);
        state.cart = action.payload;
        state.success = true;
        state.error = null;
      })
      .addCase(addToCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('❌ Add to cart rejected:', action.payload);
      });

    // Update Cart Item
    builder
      .addCase(updateCartItem.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateCartItem.fulfilled, (state, action) => {
        state.loading = false;
        console.log('🔄 Cart updated after item update:', action.payload);
        state.cart = action.payload;
        state.success = true;
      })
      .addCase(updateCartItem.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('❌ Update item rejected:', action.payload);
      });

    // Remove Cart Item
    builder
      .addCase(removeCartItem.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(removeCartItem.fulfilled, (state, action) => {
        state.loading = false;
        console.log('🔄 Cart updated after item removal:', action.payload);
        state.cart = action.payload;
        state.success = true;
      })
      .addCase(removeCartItem.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('❌ Remove item rejected:', action.payload);
      });

    // Clear Cart
    builder
      .addCase(clearCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(clearCart.fulfilled, (state, action) => {
        state.loading = false;
        console.log('🔄 Cart cleared:', action.payload);
        state.cart = action.payload;
        state.success = true;
      })
      .addCase(clearCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        console.error('❌ Clear cart rejected:', action.payload);
      });
  }
});

export const { clearError, clearSuccess } = cartSlice.actions;
export const selectCart = (state) => state.cart.cart;
export const selectCartItems = (state) => state.cart.cart.cart_items;
export const selectCartTotal = (state) => state.cart.cart.cart_total_price;
export const selectCartItemCount = (state) => state.cart.cart.cart_item_count;
export const selectCartLoading = (state) => state.cart.loading;
export const selectCartError = (state) => state.cart.error;
export const selectCartSuccess = (state) => state.cart.success;

export default cartSlice.reducer;