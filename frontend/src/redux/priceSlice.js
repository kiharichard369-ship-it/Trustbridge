import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export const fetchPriceComparison = createAsyncThunk(
  'price/fetchComparison',
  async ({ product_name, category }, { rejectWithValue }) => {
    try {
      let url = `${API_URL}/prices/compare?product_name=${product_name}`;
      if (category) url += `&category=${category}`;
      
      const response = await axios.get(url);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

const priceSlice = createSlice({
  name: 'price',
  initialState: {
    comparisons: [],
    loading: false,
    error: null
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPriceComparison.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPriceComparison.fulfilled, (state, action) => {
        state.loading = false;
        state.comparisons = action.payload;
      })
      .addCase(fetchPriceComparison.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export default priceSlice.reducer;