import React, { createContext, useContext, useReducer, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import api from '../config/api';

const AuthContext = createContext();

const initialState = {
  user: null,
  token: null,
  isAuthenticated: false,
  loading: true,
  bankAccount: null,
};

const authReducer = (state, action) => {
  switch (action.type) {
    case 'LOGIN_SUCCESS':
      return {
        ...state,
        user: action.payload.user,
        token: action.payload.token,
        bankAccount: action.payload.user?.bankAccount || null,
        isAuthenticated: true,
        loading: false,
      };
    case 'LOGOUT':
      return {
        ...state,
        user: null,
        token: null,
        bankAccount: null,
        isAuthenticated: false,
        loading: false,
      };
    case 'SET_LOADING':
      return {
        ...state,
        loading: action.payload,
      };
    case 'UPDATE_USER':
      return {
        ...state,
        user: { ...state.user, ...action.payload },
        bankAccount: action.payload.bankAccount !== undefined ? action.payload.bankAccount : state.bankAccount,
      };
    default:
      return state;
  }
};

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  useEffect(() => {
    checkAuthState();
  }, []);

  const checkAuthState = async () => {
    try {
      const token = await SecureStore.getItemAsync('token');
      if (token) {
        const response = await api.get('/auth/me');
        dispatch({
          type: 'LOGIN_SUCCESS',
          payload: {
            user: response.data.user,
            token,
          },
        });
      } else {
        dispatch({ type: 'SET_LOADING', payload: false });
      }
    } catch (error) {
      console.log('Auth check failed:', error);
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const login = async (email, password) => {
    try {
      console.log('Logging in user:', { email, password: '***' });
      const response = await api.post('/auth/login', { email, password });
      console.log('Login response:', response.data);
      const { user, token } = response.data;
      
      await SecureStore.setItemAsync('token', token);
      dispatch({
        type: 'LOGIN_SUCCESS',
        payload: { user, token },
      });
      
      return { success: true };
    } catch (error) {
      console.log('Login error:', error);
      console.log('Error response:', error.response?.data);
      return {
        success: false,
        message: error.response?.data?.message || 'Đăng nhập thất bại',
      };
    }
  };

  const register = async (userData) => {
    try {
      console.log('Registering user:', userData);
      const response = await api.post('/auth/register', userData);
      console.log('Register response:', response.data);
      const { user, token } = response.data;
      
      await SecureStore.setItemAsync('token', token);
      dispatch({
        type: 'LOGIN_SUCCESS',
        payload: { user, token },
      });
      
      return { success: true };
    } catch (error) {
      console.log('Register error:', error);
      console.log('Error response:', error.response?.data);
      return {
        success: false,
        message: error.response?.data?.message || 'Đăng ký thất bại',
      };
    }
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (error) {
      console.log('Logout error:', error);
    } finally {
      await SecureStore.deleteItemAsync('token');
      dispatch({ type: 'LOGOUT' });
    }
  };

  const forgotPassword = async (email) => {
    try {
      console.log('Sending OTP to:', email);
      const response = await api.post('/auth/forgot-password', { email });
      console.log('Forgot password response:', response.data);
      return { success: true, message: response.data.message, email: response.data.email };
    } catch (error) {
      console.log('Forgot password error:', error);
      console.log('Error response:', error.response?.data);
      return {
        success: false,
        message: error.response?.data?.message || 'Gửi OTP thất bại',
      };
    }
  };

  const verifyOtp = async (email, otp) => {
    try {
      console.log('Verifying OTP for:', email);
      const response = await api.post('/auth/verify-otp', { email, otp });
      console.log('Verify OTP response:', response.data);
      return { success: true, message: response.data.message };
    } catch (error) {
      console.log('Verify OTP error:', error);
      console.log('Error response:', error.response?.data);
      return {
        success: false,
        message: error.response?.data?.message || 'Xác thực OTP thất bại',
      };
    }
  };

  const resetPassword = async (email, otp, password) => {
    try {
      console.log('Resetting password for:', email);
      const response = await api.put('/auth/reset-password', { email, otp, password });
      console.log('Reset password response:', response.data);
      return { success: true, message: response.data.message };
    } catch (error) {
      console.log('Reset password error:', error);
      console.log('Error response:', error.response?.data);
      return {
        success: false,
        message: error.response?.data?.message || 'Đặt lại mật khẩu thất bại',
      };
    }
  };

  const updateUser = (userData) => {
    dispatch({ type: 'UPDATE_USER', payload: userData });
  };

  const updateProfile = async (profileData) => {
    try {
      console.log('AuthContext: Sending profile data:', profileData);
      const response = await api.put('/user/profile', profileData);
      console.log('AuthContext: Received response:', response.data);
      if (response.data.success) {
        updateUser(response.data.user);
        return { success: true, message: response.data.message };
      }
    } catch (error) {
      console.log('AuthContext: Error updating profile:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Cập nhật thông tin thất bại',
      };
    }
  };

  const uploadAvatar = async (avatar) => {
    try {
      const response = await api.put('/user/avatar', { avatar });
      if (response.data.success) {
        updateUser({ ...state.user, avatar: response.data.avatar });
        return { success: true, message: response.data.message, avatar: response.data.avatar };
      }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Cập nhật avatar thất bại',
      };
    }
  };

  const changePassword = async (currentPassword, newPassword) => {
    try {
      const response = await api.put('/user/change-password', {
        currentPassword,
        newPassword,
      });
      if (response.data.success) {
        return { success: true, message: response.data.message };
      }
    } catch (error) {
      return {
        success: false,
        message: error.response?.data?.message || 'Đổi mật khẩu thất bại',
      };
    }
  };

  const value = {
    ...state,
    login,
    register,
    logout,
    forgotPassword,
    verifyOtp,
    resetPassword,
    updateUser,
    updateProfile,
    uploadAvatar,
    changePassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
