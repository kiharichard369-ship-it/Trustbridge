import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import cartReducer from './cartSlice';
import adminReducer from './adminSlice';
import verificationReducer from './verificationSlice';
import fraudReducer from './fraudSlice';
import loginActivityReducer from './loginActivitySlice';

const store = configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
    admin: adminReducer,
    verification: verificationReducer,
    fraud: fraudReducer,
    loginActivity: loginActivityReducer
  }
});

export default store;