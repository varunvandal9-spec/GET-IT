import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';
import { useAuth } from '../../context/AuthContext';
import {
  ShieldCheck,
  Truck,
  User,
  ArrowRight,
  Lock,
  Mail,
  Phone,
  MapPin,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  RefreshCw
} from 'lucide-react';

export default function AuthModal() {
  const {
    authModalOpen,
    authModalTab,
    setAuthModalTab,
    closeAuthModal,
    providers,
    login,
    register,
    requestOtp,
    verifyOtp,
    resetPasswordWithOtp
  } = useAuth();

  // Shared UI state
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  // OTP Login state (Mobile +91 & Email)
  const [otpTarget, setOtpTarget] = useState('');
  const [otpName, setOtpName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // Password Login state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Forgot Password (real OTP reset) state
  const [resetChannel, setResetChannel] = useState('email');
  const [resetTarget, setResetTarget] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Registration state
  const [regOtpSent, setRegOtpSent] = useState(false);
  const [regOtpCode, setRegOtpCode] = useState('');
  const [regForm, setRegForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    house_number: '',
    street: '',
    area: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'India',
    landmark: '',
    delivery_instructions: ''
  });

  useEffect(() => {
    setError('');
    setNotice('');
    setOtpSent(false);
    setOtpCode('');
    setResetSent(false);
    setResetOtp('');
    setRegOtpSent(false);
    setRegOtpCode('');
  }, [authModalTab, authModalOpen]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleRequestOtp = async (channel) => {
    setError('');
    setNotice('');
    setLoading(true);
    const res = await requestOtp(channel, otpTarget, 'login');
    setLoading(false);

    if (!res.success) {
      if (res.retryAfter) setCooldown(res.retryAfter);
      setError(res.message || 'Unable to send OTP.');
      return;
    }

    setOtpSent(true);
    setCooldown(res.resendCooldownSeconds || 60);
    setNotice(res.message);
  };

  const handleVerifyOtp = async (e, channel) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    const res = await verifyOtp(channel, otpTarget, otpCode, otpName, 'customer');
    setLoading(false);
    if (!res.success) {
      setError(res.message || 'Invalid or expired OTP.');
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    let role = null;
    if (authModalTab === 'manager_login') role = 'manager';
    else if (authModalTab === 'worker_login') role = 'delivery_worker';
    const res = await login(loginIdentifier, loginPassword, role);
    setLoading(false);
    if (!res.success) {
      setError(res.message || 'Invalid credentials.');
    }
  };

  const handleSendRegOtp = async () => {
    setError('');
    setNotice('');
    if (!regForm.name.trim() || !regForm.email.trim() || !regForm.phone.trim()) {
      setError('Please enter your full name, email address, and +91 mobile number first.');
      return;
    }
    if (regForm.password !== regForm.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (regForm.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setLoading(true);
    const res = await requestOtp('email', regForm.email, 'register');
    setLoading(false);
    if (!res.success) {
      if (res.retryAfter) setCooldown(res.retryAfter);
      setError(res.message || 'Unable to send verification OTP to your email.');
      return;
    }
    setRegOtpSent(true);
    setCooldown(res.resendCooldownSeconds || 60);
    setNotice(res.message);
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (regForm.password !== regForm.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (regForm.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    // If Email OTP is configured, send OTP on step 1 and verify on step 2
    if (providers.emailConfigured && !regOtpSent) {
      await handleSendRegOtp();
      return;
    }

    if (providers.emailConfigured && regOtpCode.length !== 6) {
      setError('Please enter the 6-digit verification OTP sent to your email.');
      return;
    }

    setLoading(true);
    const res = await register(providers.emailConfigured ? { ...regForm, emailOtp: regOtpCode } : regForm);
    setLoading(false);
    if (!res.success) {
      setError(res.message || 'Unable to complete registration.');
    }
  };

  const handleRequestResetOtp = async () => {
    setError('');
    setNotice('');
    setLoading(true);
    const res = await requestOtp(resetChannel, resetTarget, 'reset_password');
    setLoading(false);
    if (!res.success) {
      if (res.retryAfter) setCooldown(res.retryAfter);
      setError(res.message || 'Unable to send reset code.');
      return;
    }
    setResetSent(true);
    setCooldown(res.resendCooldownSeconds || 60);
    setNotice(res.message);
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    const res = await resetPasswordWithOtp({
      channel: resetChannel,
      identifier: resetTarget,
      otp: resetOtp,
      newPassword,
      confirmPassword: confirmNewPassword
    });
    setLoading(false);
    if (!res.success) {
      setError(res.message || 'Password reset failed.');
      return;
    }
    setNotice(res.message);
    setTimeout(() => setAuthModalTab('password'), 1200);
  };

  const isMobileOtp = authModalTab === 'mobile_otp';
  const isEmailOtp = authModalTab === 'email_otp';
  const isPasswordTab = ['password', 'manager_login', 'worker_login'].includes(authModalTab);

  return (
    <Modal
      isOpen={authModalOpen}
      onClose={closeAuthModal}
      title="GET IT Account"
      maxWidth={authModalTab === 'register' ? 'max-w-2xl' : 'max-w-md'}
    >
      {/* Primary Auth Tabs */}
      <div className="grid grid-cols-4 p-1 bg-slate-100 rounded-xl mb-5 text-[11px] font-bold gap-1">
        <button
          type="button"
          onClick={() => setAuthModalTab('mobile_otp')}
          className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1 ${
            isMobileOtp ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Phone className="w-3.5 h-3.5" />
          <span>+91 OTP</span>
        </button>
        <button
          type="button"
          onClick={() => setAuthModalTab('email_otp')}
          className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1 ${
            isEmailOtp ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          <span>Email OTP</span>
        </button>
        <button
          type="button"
          onClick={() => setAuthModalTab('password')}
          className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1 ${
            isPasswordTab ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Password</span>
        </button>
        <button
          type="button"
          onClick={() => setAuthModalTab('register')}
          className={`py-2 rounded-lg transition-all flex items-center justify-center gap-1 ${
            authModalTab === 'register' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>Register</span>
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold rounded-xl flex items-start gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      {/* ── Option A: Indian Mobile (+91) SMS OTP Login ── */}
      {isMobileOtp && (
        <div className="space-y-4">
          <div>
            <h4 className="text-lg font-extrabold text-slate-900">Sign in with Mobile Number</h4>
            <p className="text-xs text-slate-500 mt-0.5">Receive a real 6-digit SMS OTP on your Indian (+91) mobile number.</p>
          </div>

          {!providers.smsConfigured && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 leading-relaxed">
              <strong>SMS Provider Not Configured:</strong> Configure <code className="bg-amber-100 px-1 rounded">SMS_PROVIDER</code> (Twilio, MSG91, or Firebase Phone Auth) in your server <code className="bg-amber-100 px-1 rounded">.env</code> to send real SMS OTPs. No fake OTPs are accepted.
            </div>
          )}

          <form onSubmit={(e) => handleVerifyOtp(e, 'sms')} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Indian Mobile Number
              </label>
              <div className="flex">
                <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-slate-200 bg-slate-50 text-xs font-bold text-slate-700">
                  +91
                </span>
                <input
                  type="tel"
                  required
                  disabled={otpSent}
                  maxLength={14}
                  value={otpTarget}
                  onChange={(e) => setOtpTarget(e.target.value)}
                  placeholder="98765 43210"
                  className="flex-1 px-3.5 py-2.5 rounded-r-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-50"
                />
              </div>
            </div>

            {!otpSent ? (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Full Name <span className="font-normal text-slate-400">(for new accounts)</span>
                  </label>
                  <input
                    type="text"
                    value={otpName}
                    onChange={(e) => setOtpName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <button
                  type="button"
                  disabled={loading || !otpTarget.trim()}
                  onClick={() => handleRequestOtp('sms')}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <span>{loading ? 'Sending SMS OTP...' : 'Send OTP via SMS'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Enter 6-Digit SMS OTP
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    className="w-full px-4 py-3 text-center font-mono text-xl tracking-[0.5em] rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl shadow-md disabled:opacity-50"
                >
                  {loading ? 'Verifying...' : 'Verify & Continue'}
                </button>
                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => { setOtpSent(false); setOtpCode(''); }}
                    className="text-slate-500 hover:text-slate-800 font-semibold"
                  >
                    Change number
                  </button>
                  <button
                    type="button"
                    disabled={cooldown > 0 || loading}
                    onClick={() => handleRequestOtp('sms')}
                    className="text-emerald-700 font-bold hover:underline disabled:text-slate-400 disabled:no-underline flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}

      {/* ── Option B: Email OTP Login ── */}
      {isEmailOtp && (
        <div className="space-y-4">
          <div>
            <h4 className="text-lg font-extrabold text-slate-900">Sign in with Email OTP</h4>
            <p className="text-xs text-slate-500 mt-0.5">Receive a one-time verification code directly in your inbox.</p>
          </div>

          {!providers.emailConfigured && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 leading-relaxed">
              <strong>Free Gmail OTP Not Configured Yet:</strong> Add <code className="bg-amber-100 px-1 rounded">EMAIL_PROVIDER=gmail</code>, <code className="bg-amber-100 px-1 rounded">GMAIL_USER</code>, and <code className="bg-amber-100 px-1 rounded">GMAIL_APP_PASSWORD</code> (16-char Google App Password) to <code className="bg-amber-100 px-1 rounded">.env</code> and restart the server. No fake OTPs are accepted.
            </div>
          )}

          <form onSubmit={(e) => handleVerifyOtp(e, 'email')} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  disabled={otpSent}
                  value={otpTarget}
                  onChange={(e) => setOtpTarget(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-50"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {!otpSent ? (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Full Name <span className="font-normal text-slate-400">(for new accounts)</span>
                  </label>
                  <input
                    type="text"
                    value={otpName}
                    onChange={(e) => setOtpName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <button
                  type="button"
                  disabled={loading || !otpTarget.trim()}
                  onClick={() => handleRequestOtp('email')}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <span>{loading ? 'Sending Email OTP...' : 'Send Verification OTP'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Enter 6-Digit Email OTP
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    className="w-full px-4 py-3 text-center font-mono text-xl tracking-[0.5em] rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading || otpCode.length !== 6}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl shadow-md disabled:opacity-50"
                >
                  {loading ? 'Verifying...' : 'Verify & Sign In'}
                </button>
                <div className="flex items-center justify-between text-xs pt-1">
                  <button
                    type="button"
                    onClick={() => { setOtpSent(false); setOtpCode(''); }}
                    className="text-slate-500 hover:text-slate-800 font-semibold"
                  >
                    Change email
                  </button>
                  <button
                    type="button"
                    disabled={cooldown > 0 || loading}
                    onClick={() => handleRequestOtp('email')}
                    className="text-emerald-700 font-bold hover:underline disabled:text-slate-400 disabled:no-underline flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                  </button>
                </div>
              </>
            )}
          </form>
        </div>
      )}

      {/* ── Password Login (Customer / Admin / Delivery Worker) ── */}
      {isPasswordTab && (
        <div className="space-y-4">
          <div className="flex gap-1.5 text-[11px] font-bold">
            {[
              { id: 'password', label: 'Customer', icon: User },
              { id: 'manager_login', label: 'Admin / Manager', icon: ShieldCheck },
              { id: 'worker_login', label: 'Delivery Worker', icon: Truck }
            ].map((p) => {
              const Icon = p.icon;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setAuthModalTab(p.id)}
                  className={`flex-1 py-1.5 px-2 rounded-lg border text-[11px] flex items-center justify-center gap-1 transition-all ${
                    authModalTab === p.id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Email or +91 Mobile Number
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="you@domain.com or 9876543210"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Password</label>
                <button
                  type="button"
                  onClick={() => setAuthModalTab('forgot')}
                  className="text-xs text-emerald-600 hover:underline font-semibold"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {authModalTab === 'worker_login' && (
            <div className="pt-2 text-center border-t border-slate-100">
              <button
                type="button"
                onClick={() => setAuthModalTab('worker_apply')}
                className="text-xs font-bold text-indigo-600 hover:underline"
              >
                New delivery partner? Apply for an account →
              </button>
            </div>
          )}
        </div>
      )}

      {/* ── Delivery Worker Self-Registration Application (Pending Admin Approval) ── */}
      {authModalTab === 'worker_apply' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setError('');
            setNotice('');
            if (regForm.password !== regForm.confirmPassword) {
              setError('Passwords do not match.');
              return;
            }
            if (regForm.password.length < 8) {
              setError('Password must be at least 8 characters long.');
              return;
            }
            setLoading(true);
            try {
              const res = await fetch('/api/auth/worker/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  name: regForm.name,
                  email: regForm.email,
                  phone: regForm.phone,
                  password: regForm.password,
                  confirmPassword: regForm.confirmPassword
                })
              });
              const data = await res.json();
              if (!res.ok || !data.success) {
                setError(data.message || 'Application failed.');
              } else {
                setNotice(data.message);
                setRegForm((p) => ({ ...p, name: '', email: '', phone: '', password: '', confirmPassword: '' }));
              }
            } catch (err) {
              setError(err.message || 'Unable to submit application.');
            } finally {
              setLoading(false);
            }
          }}
          className="space-y-3"
        >
          <div>
            <h4 className="text-lg font-extrabold text-slate-900">Apply as Delivery Partner</h4>
            <p className="text-xs text-slate-500 mt-0.5">Submit your details. An admin will review and activate your delivery dashboard.</p>
          </div>

          <input type="text" required placeholder="Full Name *" value={regForm.name} onChange={(e) => setRegForm({ ...regForm, name: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
          <input type="email" required placeholder="Email Address *" value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
          <input type="tel" required placeholder="Indian Mobile (+91 98765 43210) *" value={regForm.phone} onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
          <input type="password" required minLength={8} placeholder="Password (min 8 chars) *" value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
          <input type="password" required minLength={8} placeholder="Confirm Password *" value={regForm.confirmPassword} onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />

          <button type="submit" disabled={loading} className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm rounded-xl shadow-md disabled:opacity-50">
            {loading ? 'Submitting application...' : 'Submit Application'}
          </button>

          <button type="button" onClick={() => setAuthModalTab('worker_login')} className="w-full text-center text-xs font-bold text-slate-500 hover:text-slate-900">
            ← Back to Delivery Worker Login
          </button>
        </form>
      )}

      {/* ── Forgot Password (Real OTP Account Recovery) ── */}
      {authModalTab === 'forgot' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-emerald-600" />
            <h4 className="text-lg font-extrabold text-slate-900">Recover Account Access</h4>
          </div>
          <p className="text-xs text-slate-500">Verify your identity using a real OTP sent to your registered email or +91 mobile number.</p>

          <div className="flex gap-2 text-xs font-bold">
            <button
              type="button"
              onClick={() => { setResetChannel('email'); setResetSent(false); }}
              className={`flex-1 py-2 rounded-xl border ${resetChannel === 'email' ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600'}`}
            >
              Email OTP
            </button>
            <button
              type="button"
              onClick={() => { setResetChannel('sms'); setResetSent(false); }}
              className={`flex-1 py-2 rounded-xl border ${resetChannel === 'sms' ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600'}`}
            >
              Mobile (+91) OTP
            </button>
          </div>

          <form onSubmit={handleResetSubmit} className="space-y-3">
            <input
              type={resetChannel === 'email' ? 'email' : 'tel'}
              required
              disabled={resetSent}
              value={resetTarget}
              onChange={(e) => setResetTarget(e.target.value)}
              placeholder={resetChannel === 'email' ? 'you@domain.com' : '+91 98765 43210'}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />

            {!resetSent ? (
              <button
                type="button"
                disabled={loading || !resetTarget.trim()}
                onClick={handleRequestResetOtp}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl disabled:opacity-50"
              >
                {loading ? 'Sending recovery code...' : 'Send Recovery OTP'}
              </button>
            ) : (
              <>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={6}
                  value={resetOtp}
                  onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="6-digit OTP"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono tracking-widest text-center"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New Password (min 8 characters)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Confirm New Password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl disabled:opacity-50"
                >
                  {loading ? 'Resetting...' : 'Reset Password'}
                </button>
              </>
            )}
          </form>

          <button
            type="button"
            onClick={() => setAuthModalTab('password')}
            className="text-xs font-bold text-slate-500 hover:text-slate-900"
          >
            ← Back to Sign In
          </button>
        </div>
      )}

      {/* ── Customer Registration ── */}
      {authModalTab === 'register' && (
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <div>
            <h4 className="text-lg font-extrabold text-slate-900">Create Customer Account</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {providers.emailConfigured
                ? 'We will send a real 6-digit OTP to your email to verify your account.'
                : 'Save your delivery address, wishlist, and order history securely.'}
            </p>
          </div>

          {!providers.emailConfigured && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[11px] text-amber-900 leading-relaxed">
              <strong>Registration Email OTP Inactive:</strong> Add <code className="bg-amber-100 px-1 rounded">GMAIL_USER</code> and <code className="bg-amber-100 px-1 rounded">GMAIL_APP_PASSWORD</code> to <code className="bg-amber-100 px-1 rounded">.env</code> and restart to send real Gmail OTPs during registration.
            </div>
          )}

          {!regOtpSent ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                  <input type="text" required value={regForm.name} onChange={(e) => setRegForm({ ...regForm, name: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email Address *</label>
                  <input type="email" required value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Indian Mobile (+91) *</label>
                  <input type="tel" required placeholder="+91 98765 43210" value={regForm.phone} onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Password (min 8 chars) *</label>
                  <input type="password" required minLength={8} value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Confirm Password *</label>
                  <input type="password" required minLength={8} value={regForm.confirmPassword} onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-emerald-600" />
                  Default Delivery Address (Optional)
                </h5>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <input type="text" placeholder="Flat / House / Building No." value={regForm.house_number} onChange={(e) => setRegForm({ ...regForm, house_number: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                  </div>
                  <input type="text" placeholder="Street / Area" value={regForm.street} onChange={(e) => setRegForm({ ...regForm, street: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                  <input type="text" placeholder="City" value={regForm.city} onChange={(e) => setRegForm({ ...regForm, city: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                  <input type="text" placeholder="State" value={regForm.state} onChange={(e) => setRegForm({ ...regForm, state: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                  <input type="text" placeholder="6-digit PIN Code" maxLength={6} value={regForm.postal_code} onChange={(e) => setRegForm({ ...regForm, postal_code: e.target.value })} className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm" />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl shadow-md shadow-emerald-600/20 disabled:opacity-50"
              >
                {loading
                  ? (providers.emailConfigured ? 'Sending verification OTP...' : 'Creating account...')
                  : (providers.emailConfigured ? 'Send Email OTP & Continue' : 'Create Account')}
              </button>
            </>
          ) : (
            <div className="space-y-4">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700">
                Enter the 6-digit verification code sent to <strong>{regForm.email}</strong>.
              </div>
              <input
                type="text"
                inputMode="numeric"
                required
                maxLength={6}
                value={regOtpCode}
                onChange={(e) => setRegOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="••••••"
                className="w-full px-4 py-3 text-center font-mono text-xl tracking-[0.5em] rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                disabled={loading || regOtpCode.length !== 6}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl shadow-md disabled:opacity-50"
              >
                {loading ? 'Verifying & Creating Account...' : 'Verify OTP & Create Account'}
              </button>
              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => { setRegOtpSent(false); setRegOtpCode(''); }}
                  className="text-slate-500 hover:text-slate-800 font-semibold"
                >
                  ← Edit details
                </button>
                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={handleSendRegOtp}
                  className="text-emerald-700 font-bold hover:underline disabled:text-slate-400 disabled:no-underline flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                </button>
              </div>
            </div>
          )}
        </form>
      )}
    </Modal>
  );
}
