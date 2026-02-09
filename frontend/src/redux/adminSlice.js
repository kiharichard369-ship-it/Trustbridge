import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiClient from '../utils/apiClient';

// Async thunks
export const fetchAdminStats = createAsyncThunk(
  'admin/fetchStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get('/admin/stats');
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to fetch stats');
    }
  }
);

export const fetchAllUsers = createAsyncThunk(
  'admin/fetchUsers',
  async ({ role, status, search, page = 1, limit = 20 }, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      if (role) params.append('role', role);
      if (status) params.append('status', status);
      if (search) params.append('search', search);
      params.append('page', page);
      params.append('limit', limit);

      const response = await apiClient.get(`/admin/users?${params}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to fetch users');
    }
  }
);

export const grantAdminPrivileges = createAsyncThunk(
  'admin/grantAdmin',
  async (userId, { rejectWithValue }) => {
    try {
      const response = await apiClient.post(`/admin/users/${userId}/grant-admin`, {});
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to grant admin privileges');
    }
  }
);

export const fetchMarketStats = createAsyncThunk(
  'admin/fetchMarketStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await apiClient.get('/admin/market-stats');
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to fetch market stats');
    }
  }
);

export const fetchAnalyticsTrends = createAsyncThunk(
  'admin/fetchTrends',
  async ({ type, days = 30 }, { rejectWithValue }) => {
    try {
      const response = await apiClient.get(`/admin/analytics/trends?type=${type}&days=${days}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to fetch trends');
    }
  }
);

const initialState = {
  stats: null,
  users: [],
  marketStats: null,
  trends: {},
  loading: false,
  error: null,
  usersPagination: { page: 1, limit: 20, total: 0, pages: 0 }
};

const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    // Fetch Stats
    builder
      .addCase(fetchAdminStats.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAdminStats.fulfilled, (state, action) => {
        state.loading = false;
        state.stats = action.payload;
      })
      .addCase(fetchAdminStats.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to fetch stats';
      });

    // Fetch Users
    builder
      .addCase(fetchAllUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.users = action.payload.data;
        state.usersPagination = action.payload.pagination;
      })
      .addCase(fetchAllUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to fetch users';
      });

    // Grant Admin
    builder
      .addCase(grantAdminPrivileges.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(grantAdminPrivileges.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(grantAdminPrivileges.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to grant admin privileges';
      });

    // Fetch Market Stats
    builder
      .addCase(fetchMarketStats.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMarketStats.fulfilled, (state, action) => {
        state.loading = false;
        state.marketStats = action.payload;
      })
      .addCase(fetchMarketStats.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to fetch market stats';
      });

    // Fetch Trends
    builder
      .addCase(fetchAnalyticsTrends.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAnalyticsTrends.fulfilled, (state, action) => {
        state.loading = false;
        state.trends[action.payload.type] = action.payload.data;
      })
      .addCase(fetchAnalyticsTrends.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to fetch trends';
      });
  }
});

export const { clearError } = adminSlice.actions;
export const selectAdminStats = (state) => state.admin.stats;
export const selectUsers = (state) => state.admin.users;
export const selectMarketStats = (state) => state.admin.marketStats;
export const selectTrends = (state) => state.admin.trends;
export const selectAdminLoading = (state) => state.admin.loading;
export const selectAdminError = (state) => state.admin.error;
export const selectUsersPagination = (state) => state.admin.usersPagination;

export default adminSlice.reducer;