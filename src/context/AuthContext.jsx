import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiFetch, connectAuthenticatedSocket, disconnectSocket } from '../config/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [address, setAddress] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [providers, setProviders] = useState({
    smsConfigured: false,
    emailConfigured: false,
    firebaseConfigured: false,
    razorpayConfigured: false,
    deliveryFee: 50,
    freeDeliveryThreshold: 1000,
    otpExpiryMinutes: 5,
    otpResendCooldownSeconds: 60
  });
  const [loading, setLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('mobile_otp'); // 'mobile_otp' | 'email_otp' | 'password' | 'manager_login' | 'worker_login' | 'register' | 'forgot'

  useEffect(() => {
    async function init() {
      // Load live provider capabilities (non-secret booleans)
      apiFetch('/auth/providers')
        .then((res) => {
          if (res.success && res.providers) {
            setProviders(res.providers);
          }
        })
        .catch(() => {});

      const token = localStorage.getItem('getit_token');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const data = await apiFetch('/auth/me');
        if (data.success && data.user) {
          setUser(data.user);
          setAddress(data.address || null);
          setAddresses(data.addresses || []);
          connectAuthenticatedSocket(token);
        } else {
          clearLocalAuth();
        }
      } catch (err) {
        clearLocalAuth();
      } finally {
        setLoading(false);
      }
    }

    init();
  }, []);

  const clearLocalAuth = () => {
    localStorage.removeItem('getit_token');
    disconnectSocket();
    setUser(null);
    setAddress(null);
    setAddresses([]);
  };

  const applyAuthSuccess = (data) => {
    if (data.token) {
      localStorage.setItem('getit_token', data.token);
      connectAuthenticatedSocket(data.token);
    }
    setUser(data.user);
    setAddress(data.address || null);
    setAddresses(data.addresses || []);
    setAuthModalOpen(false);
  };

  const requestOtp = async (channel, identifier, purpose = 'login') => {
    try {
      const data = await apiFetch('/auth/otp/request', {
        method: 'POST',
        body: { channel, identifier, purpose }
      });
      return { success: true, ...data };
    } catch (err) {
      return { success: false, message: err.message, code: err.code, retryAfter: err.retryAfter };
    }
  };

  const verifyOtp = async (channel, identifier, otp, name, role) => {
    try {
      const data = await apiFetch('/auth/otp/verify', {
        method: 'POST',
        body: { channel, identifier, otp, name, role }
      });
      if (data.success && data.token) {
        applyAuthSuccess(data);
        return { success: true, user: data.user, message: data.message };
      }
      return { success: false, message: data.message || 'Verification failed.' };
    } catch (err) {
      return { success: false, message: err.message, code: err.code };
    }
  };

  const verifyFirebaseToken = async (idToken, name) => {
    try {
      const data = await apiFetch('/auth/firebase/verify', {
        method: 'POST',
        body: { idToken, name }
      });
      if (data.success && data.token) {
        applyAuthSuccess(data);
        return { success: true, user: data.user };
      }
      return { success: false, message: data.message || 'Firebase verification failed.' };
    } catch (err) {
      return { success: false, message: err.message };
    }
  };

  const resetPasswordWithOtp = async ({ channel, identifier, otp, newPassword, confirmPassword }) => {
    try {
      const data = await apiFetch('/auth/password/reset', {
        method: 'POST',
        body: { channel, identifier, otp, newPassword, confirmPassword }
      });
      return { success: true, message: data.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  };

  const requestLinkOtp = async (channel, identifier) => {
    try {
      const data = await apiFetch('/auth/link/request-otp', {
        method: 'POST',
        body: { channel, identifier }
      });
      return { success: true, ...data };
    } catch (err) {
      return { success: false, message: err.message, retryAfter: err.retryAfter };
    }
  };

  const verifyLinkOtp = async (channel, identifier, otp) => {
    try {
      const data = await apiFetch('/auth/link/verify-otp', {
        method: 'POST',
        body: { channel, identifier, otp }
      });
      if (data.success && data.user) {
        setUser(data.user);
      }
      return { success: true, ...data };
    } catch (err) {
      return { success: false, message: err.message };
    }
  };

  const login = async (identifier, password, role) => {
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: { identifier, password, role }
      });
      if (data.success && data.token) {
        applyAuthSuccess(data);
        return { success: true, user: data.user };
      }
      return { success: false, message: data.message || 'Login failed' };
    } catch (err) {
      return { success: false, message: err.message || 'Login failed' };
    }
  };

  const register = async (formData) => {
    try {
      const data = await apiFetch('/auth/register', {
        method: 'POST',
        body: formData
      });
      if (data.success && data.token) {
        applyAuthSuccess(data);
        return { success: true, user: data.user };
      }
      return { success: false, message: data.message || 'Registration failed' };
    } catch (err) {
      return { success: false, message: err.message || 'Registration failed' };
    }
  };

  const logout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } catch (e) {
      // Ignore network errors during logout cleanup
    }
    clearLocalAuth();
  };

  const updateAddress = async (addressData) => {
    try {
      const data = await apiFetch('/auth/address', {
        method: 'POST',
        body: addressData
      });
      if (data.success && data.address) {
        setAddress(data.address);
        if (data.addresses) setAddresses(data.addresses);
        return { success: true, address: data.address };
      }
      return { success: false, message: data.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  };

  const updateProfile = async (profileData) => {
    try {
      const data = await apiFetch('/auth/profile', {
        method: 'PUT',
        body: profileData
      });
      if (data.success && data.user) {
        setUser((prev) => ({ ...prev, ...data.user }));
        return { success: true, user: data.user };
      }
      return { success: false, message: data.message };
    } catch (err) {
      return { success: false, message: err.message };
    }
  };

  const openAuthModal = (tab = 'mobile_otp') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => setAuthModalOpen(false);

  return (
    <AuthContext.Provider
      value={{
        user,
        address,
        addresses,
        providers,
        loading,
        authModalOpen,
        authModalTab,
        login,
        register,
        requestOtp,
        verifyOtp,
        verifyFirebaseToken,
        resetPasswordWithOtp,
        requestLinkOtp,
        verifyLinkOtp,
        logout,
        updateAddress,
        updateProfile,
        openAuthModal,
        closeAuthModal,
        setAuthModalTab,
        isAuthenticated: !!user,
        isCustomer: user?.role === 'customer',
        isManager: user?.role === 'manager',
        isDeliveryWorker: user?.role === 'delivery_worker'
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
