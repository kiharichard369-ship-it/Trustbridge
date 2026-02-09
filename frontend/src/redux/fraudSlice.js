import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiClient from '../utils/apiClient';

export const fetchFraudAlerts = createAsyncThunk(
  'fraud/fetchAlerts',
  async ({ status, minScore = 0, page = 1, limit = 20 }, { rejectWithValue }) => {
    try {
      let url = `/admin/fraud-alerts?min_score=${minScore}&page=${page}&limit=${limit}`;
      if (status) url += `&status=${status}`;

      const response = await apiClient.get(url);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to fetch fraud alerts');
    }
  }
);

export const flagMerchant = createAsyncThunk(
  'fraud/flagMerchant',
  async ({ merchantId, action, comment }, { rejectWithValue }) => {
    try {
      const response = await apiClient.put(
        `/admin/merchants/${merchantId}/flag`,
        { action, comment }
      );
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to flag merchant');
    }
  }
);

const initialState = {
  alerts: [],
  loading: false,
  error: null,
  pagination: { page: 1, limit: 20, total: 0, pages: 0 },
  filterStatus: null,
  filterMinScore: 0
};

const fraudSlice = createSlice({
  name: 'fraud',
  initialState,
  reducers: {
    setFilters: (state, action) => {
      state.filterStatus = action.payload.status;
      state.filterMinScore = action.payload.minScore;
    },
    clearError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFraudAlerts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFraudAlerts.fulfilled, (state, action) => {
        state.loading = false;
        state.alerts = action.payload.data;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchFraudAlerts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to fetch fraud alerts';
      })
      .addCase(flagMerchant.fulfilled, (state) => {
        state.loading = false;
      });
  }
});

export const { setFilters, clearError } = fraudSlice.actions;
export const selectFraudAlerts = (state) => state.fraud.alerts;
export const selectFraudLoading = (state) => state.fraud.loading;
export const selectFraudError = (state) => state.fraud.error;
export const selectFraudPagination = (state) => state.fraud.pagination;

export default fraudSlice.reducer;