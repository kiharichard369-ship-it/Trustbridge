import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiClient from '../utils/apiClient';

export const fetchVerificationRequests = createAsyncThunk(
  'verification/fetchRequests',
  async ({ status = 'pending', page = 1, limit = 20 }, { rejectWithValue }) => {
    try {
      let url = `/admin/verification-requests?page=${page}&limit=${limit}`;
      if (status) url += `&status=${status}`;

      const response = await apiClient.get(url);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to fetch verification requests');
    }
  }
);

export const approveVerification = createAsyncThunk(
  'verification/approve',
  async ({ verificationId, comments }, { rejectWithValue }) => {
    try {
      const response = await apiClient.put(
        `/admin/verification-requests/${verificationId}/approve`,
        { verification_comments: comments }
      );
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to approve verification');
    }
  }
);

export const rejectVerification = createAsyncThunk(
  'verification/reject',
  async ({ verificationId, comments }, { rejectWithValue }) => {
    try {
      const response = await apiClient.put(
        `/admin/verification-requests/${verificationId}/reject`,
        { verification_comments: comments }
      );
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || 'Failed to reject verification');
    }
  }
);

const initialState = {
  requests: [],
  loading: false,
  error: null,
  pagination: { page: 1, limit: 20, total: 0, pages: 0 }
};

const verificationSlice = createSlice({
  name: 'verification',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchVerificationRequests.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchVerificationRequests.fulfilled, (state, action) => {
        state.loading = false;
        state.requests = action.payload.data;
        state.pagination = action.payload.pagination;
      })
      .addCase(fetchVerificationRequests.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to fetch verification requests';
      })
      .addCase(approveVerification.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(approveVerification.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(approveVerification.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to approve verification';
      })
      .addCase(rejectVerification.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(rejectVerification.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(rejectVerification.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Failed to reject verification';
      });
  }
});

export const { clearError } = verificationSlice.actions;
export const selectVerificationRequests = (state) => state.verification.requests;
export const selectVerificationLoading = (state) => state.verification.loading;
export const selectVerificationError = (state) => state.verification.error;
export const selectVerificationPagination = (state) => state.verification.pagination;

export default verificationSlice.reducer;