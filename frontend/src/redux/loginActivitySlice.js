import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiClient from '../utils/apiClient';

export const fetchLoginActivity = createAsyncThunk(
  'loginActivity/fetch',
  async ({ userId, status, date, page = 1, limit = 50 }, { rejectWithValue }) => {
    try {
      let url = `/admin/login-activity?page=${page}&limit=${limit}`;
      if (userId) url += `&user_id=${userId}`;
      if (status) url += `&status=${status}`;
      if (date) url += `&date=${date}`;

      const response = await apiClient.get(url);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to fetch login activity');
    }
  }
);

const initialState = {
  activities: [],
  loading: false,
  error: null,
  pagination: { page: 1, limit: 50, total: 0, pages: 0 }
};

const loginActivitySlice = createSlice({
  name: 'loginActivity',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLoginActivity.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchLoginActivity.fulfilled, (state, action) => {
        state.loading = false;
        state.activities = action.payload.data;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchLoginActivity.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to fetch login activity';
      });
  }
});

export const { clearError } = loginActivitySlice.actions;
export const selectLoginActivities = (state) => state.loginActivity.activities;
export const selectLoginActivityLoading = (state) => state.loginActivity.loading;
export const selectLoginActivityError = (state) => state.loginActivity.error;
export const selectLoginActivityPagination = (state) => state.loginActivity.pagination;

export default loginActivitySlice.reducer;