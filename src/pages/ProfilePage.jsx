import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../config/api';
import AddressEditorModal from '../components/customer/AddressEditorModal';
import Modal from '../components/common/Modal';
import { MapPin, Edit2, ShieldCheck, CheckCircle2, Phone, Mail, AlertCircle, Link2, Trash2, RefreshCw } from 'lucide-react';

export default function ProfilePage({ onAccountDeleted }) {
  const { user, address, logout, updateProfile, requestLinkOtp, verifyLinkOtp } = useAuth();
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  // Account Deletion with real Gmail/Email OTP state
  const [delModalOpen, setDelModalOpen] = useState(false);
  const [delConfirmedCheck, setDelConfirmedCheck] = useState(false);
  const [delOtpSent, setDelOtpSent] = useState(false);
  const [delOtp, setDelOtp] = useState('');
  const [delCooldown, setDelCooldown] = useState(0);
  const [delLoading, setDelLoading] = useState(false);
  const [delError, setDelError] = useState('');
  const [delNotice, setDelNotice] = useState('');

  useEffect(() => {
    if (delCooldown <= 0) return;
    const t = setTimeout(() => setDelCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [delCooldown]);

  const handleRequestDeleteOtp = async () => {
    setDelError('');
    setDelNotice('');
    setDelLoading(true);
    try {
      const res = await apiFetch('/auth/delete-account/request-otp', { method: 'POST' });
      setDelOtpSent(true);
      setDelCooldown(res.resendCooldownSeconds || 60);
      setDelNotice(res.message);
    } catch (err) {
      if (err.retryAfter) setDelCooldown(err.retryAfter);
      setDelError(err.message || 'Unable to send deletion OTP.');
    } finally {
      setDelLoading(false);
    }
  };

  const handleConfirmDeleteAccount = async (e) => {
    e.preventDefault();
    setDelError('');
    setDelNotice('');
    setDelLoading(true);
    try {
      const res = await apiFetch('/auth/delete-account/confirm', {
        method: 'POST',
        body: { otp: delOtp, confirmation: delConfirmedCheck }
      });
      if (res.success) {
        setDelModalOpen(false);
        await logout();
        if (onAccountDeleted) onAccountDeleted(res.message);
      }
    } catch (err) {
      setDelError(err.message || 'Account deletion failed.');
    } finally {
      setDelLoading(false);
    }
  };

  // Identity Linking State
  const [linkChannel, setLinkChannel] = useState(user?.phone ? 'email' : 'sms');
  const [linkTarget, setLinkTarget] = useState('');
  const [linkOtp, setLinkOtp] = useState('');
  const [linkSent, setLinkSent] = useState(false);
  const [linkLoading, setLinkLoading] = useState(false);
  const [linkNotice, setLinkNotice] = useState('');
  const [linkError, setLinkError] = useState('');

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setErrMsg('');
    setSavedMsg('');
    setSaving(true);
    const res = await updateProfile({ name });
    setSaving(false);
    if (res.success) {
      setSavedMsg('Profile name updated.');
      setTimeout(() => setSavedMsg(''), 3000);
    } else {
      setErrMsg(res.message || 'Unable to update profile.');
    }
  };

  const handleSendLinkOtp = async () => {
    setLinkError('');
    setLinkNotice('');
    setLinkLoading(true);
    const res = await requestLinkOtp(linkChannel, linkTarget);
    setLinkLoading(false);
    if (!res.success) {
      setLinkError(res.message || 'Failed to send verification OTP.');
      return;
    }
    setLinkSent(true);
    setLinkNotice(res.message);
  };

  const handleVerifyLink = async (e) => {
    e.preventDefault();
    setLinkError('');
    setLinkNotice('');
    setLinkLoading(true);
    const res = await verifyLinkOtp(linkChannel, linkTarget, linkOtp);
    setLinkLoading(false);
    if (!res.success) {
      setLinkError(res.message || 'Verification failed.');
      return;
    }
    setLinkSent(false);
    setLinkOtp('');
    setLinkTarget('');
    setLinkNotice(res.message);
  };

  return (
    <div className="max-w-4xl mx-auto py-6 pb-20 space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">Account & Shipping Settings</h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">Manage your profile, verified login identities, and saved delivery addresses</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-6 space-y-6">
          {/* Profile Card */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
              <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-xl shadow-md">
                {(user?.name || 'U').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h3 className="font-extrabold text-slate-900 text-lg truncate">{user?.name}</h3>
                <span className="inline-block mt-0.5 px-2.5 py-0.5 text-[10px] font-black uppercase rounded bg-emerald-100 text-emerald-800">
                  {user?.role?.replace('_', ' ')} Account
                </span>
              </div>
            </div>

            {savedMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{savedMsg}</span>
              </div>
            )}
            {errMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <span>{errMsg}</span>
              </div>
            )}

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2 min-w-0">
                    <Mail className="w-4 h-4 text-slate-400" />
                    <span className="truncate font-semibold text-slate-800">{user?.email || 'No email linked'}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${user?.email_verified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                    {user?.email ? (user.email_verified ? 'Verified' : 'Unverified') : 'Missing'}
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2 min-w-0">
                    <Phone className="w-4 h-4 text-slate-400" />
                    <span className="truncate font-semibold text-slate-800">{user?.phone || 'No mobile linked'}</span>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${user?.phone_verified ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                    {user?.phone ? (user.phone_verified ? 'Verified' : 'Unverified') : 'Missing'}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl transition-all shadow-md"
              >
                {saving ? 'Saving...' : 'Save Display Name'}
              </button>
            </form>
          </div>

          {/* Link / Verify Mobile or Email */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Link2 className="w-4 h-4 text-emerald-600" />
              <h3 className="font-extrabold text-slate-900 text-sm">Link & Verify Mobile / Email</h3>
            </div>
            <p className="text-xs text-slate-500">
              Link both your +91 mobile number and email address to the same account so you never create duplicate accounts.
            </p>

            <div className="flex gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => { setLinkChannel('sms'); setLinkSent(false); setLinkError(''); setLinkNotice(''); }}
                className={`flex-1 py-2 rounded-xl border ${linkChannel === 'sms' ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600'}`}
              >
                Link +91 Mobile
              </button>
              <button
                type="button"
                onClick={() => { setLinkChannel('email'); setLinkSent(false); setLinkError(''); setLinkNotice(''); }}
                className={`flex-1 py-2 rounded-xl border ${linkChannel === 'email' ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-600'}`}
              >
                Link Email
              </button>
            </div>

            {linkError && <p className="text-xs text-rose-600 font-semibold">{linkError}</p>}
            {linkNotice && <p className="text-xs text-emerald-700 font-semibold">{linkNotice}</p>}

            <form onSubmit={handleVerifyLink} className="space-y-3">
              <input
                type={linkChannel === 'email' ? 'email' : 'tel'}
                required
                disabled={linkSent}
                value={linkTarget}
                onChange={(e) => setLinkTarget(e.target.value)}
                placeholder={linkChannel === 'email' ? 'you@domain.com' : '+91 98765 43210'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
              />
              {!linkSent ? (
                <button
                  type="button"
                  disabled={linkLoading || !linkTarget.trim()}
                  onClick={handleSendLinkOtp}
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl disabled:opacity-50"
                >
                  {linkLoading ? 'Sending OTP...' : 'Send Verification OTP'}
                </button>
              ) : (
                <>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={linkOtp}
                    onChange={(e) => setLinkOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit OTP"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono text-center tracking-widest"
                  />
                  <button
                    type="submit"
                    disabled={linkLoading || linkOtp.length !== 6}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl disabled:opacity-50"
                  >
                    {linkLoading ? 'Verifying...' : 'Verify & Link'}
                  </button>
                </>
              )}
            </form>
          </div>
        </div>

        {/* Right: Saved Address */}
        <div className="md:col-span-6 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5 flex flex-col justify-between self-start">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-emerald-600" />
                <h3 className="font-extrabold text-slate-900 text-base">Default Delivery Address</h3>
              </div>
              <button
                onClick={() => setAddressModalOpen(true)}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1.5"
              >
                <Edit2 className="w-3.5 h-3.5" />
                <span>{address ? 'Edit Address' : 'Add Address'}</span>
              </button>
            </div>

            {address ? (
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded text-[10px] uppercase tracking-wider">Primary Destination</span>
                  <span className="text-slate-400 font-mono">PIN: {address.postal_code}</span>
                </div>
                <p className="font-bold text-slate-900 text-sm pt-1">{address.house_number}</p>
                <p className="text-slate-600">{address.street}, {address.area}</p>
                <p className="text-slate-600 font-semibold">{address.city}, {address.state} ({address.country})</p>
                {address.landmark && <p className="text-slate-500 pt-1">Landmark: <strong className="text-slate-800">{address.landmark}</strong></p>}
              </div>
            ) : (
              <div className="p-8 border-2 border-dashed border-slate-200 rounded-2xl text-center text-slate-400 space-y-2">
                <MapPin className="w-8 h-8 mx-auto opacity-40" />
                <p className="text-xs font-medium">No saved address yet.</p>
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/70 text-xs text-emerald-900 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <p>Your addresses are persisted in SQLite and automatically loaded at checkout.</p>
          </div>
        </div>
      </div>

      <AddressEditorModal isOpen={addressModalOpen} onClose={() => setAddressModalOpen(false)} />

      {/* Danger Zone: Customer Account Deletion with Real Gmail OTP */}
      {user?.role === 'customer' && (
        <div className="bg-rose-50/60 rounded-3xl p-6 border border-rose-200 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-extrabold text-rose-900 text-base flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-600" />
                <span>Danger Zone — Delete My Account</span>
              </h3>
              <p className="text-xs text-rose-800/80 mt-0.5">
                Permanently anonymizes your profile, removes saved addresses/wishlist/cart, and revokes all active sessions. Financial order records are retained only as required by law.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDelError('');
                setDelNotice('');
                setDelOtp('');
                setDelOtpSent(false);
                setDelConfirmedCheck(false);
                setDelModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs whitespace-nowrap shadow-sm"
            >
              Delete My Account
            </button>
          </div>
        </div>
      )}

      <Modal isOpen={delModalOpen} onClose={() => setDelModalOpen(false)} title="Confirm Account Deletion" maxWidth="max-w-md">
        <form onSubmit={handleConfirmDeleteAccount} className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 space-y-1.5">
            <p className="font-extrabold">This action cannot be undone.</p>
            <ul className="list-disc pl-4 space-y-0.5 text-[11px]">
              <li>Your name, email, phone, and saved addresses will be permanently deleted/anonymized.</li>
              <li>Your cart, wishlist, and notifications will be cleared.</li>
              <li>All active login sessions will be revoked immediately.</li>
              <li>Past invoices and payment records remain anonymized for legal & accounting compliance.</li>
            </ul>
          </div>

          {(!user?.email || !user?.email_verified) && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
              You must link and verify your Gmail/email address first using the <strong>Link & Verify Mobile / Email</strong> panel on this page before deleting your account.
            </div>
          )}

          {delError && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 font-semibold rounded-xl flex items-center gap-2"><AlertCircle className="w-4 h-4 flex-shrink-0" /><span>{delError}</span></div>}
          {delNotice && <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold rounded-xl flex items-center gap-2"><CheckCircle2 className="w-4 h-4 flex-shrink-0" /><span>{delNotice}</span></div>}

          <label className="flex items-start gap-2 font-semibold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={delConfirmedCheck}
              onChange={(e) => setDelConfirmedCheck(e.target.checked)}
              className="mt-0.5 rounded text-rose-600"
            />
            <span>I understand my account will be permanently deleted and cannot be recovered.</span>
          </label>

          {!delOtpSent ? (
            <button
              type="button"
              disabled={!delConfirmedCheck || delLoading || !user?.email || !user?.email_verified}
              onClick={handleRequestDeleteOtp}
              className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold disabled:opacity-50"
            >
              {delLoading ? 'Sending Gmail OTP...' : `Send Deletion OTP to ${user?.email || 'verified email'}`}
            </button>
          ) : (
            <>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={delOtp}
                onChange={(e) => setDelOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit OTP"
                className="w-full px-4 py-3 text-center font-mono text-lg tracking-[0.45em] rounded-xl border border-slate-300"
              />
              <button
                type="submit"
                disabled={delLoading || delOtp.length !== 6 || !delConfirmedCheck}
                className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold disabled:opacity-50"
              >
                {delLoading ? 'Deleting Account...' : 'Verify OTP & Permanently Delete'}
              </button>
              <button
                type="button"
                disabled={delCooldown > 0 || delLoading}
                onClick={handleRequestDeleteOtp}
                className="w-full text-center text-rose-700 font-bold hover:underline disabled:text-slate-400 flex items-center justify-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                {delCooldown > 0 ? `Resend OTP in ${delCooldown}s` : 'Resend OTP'}
              </button>
            </>
          )}
        </form>
      </Modal>
    </div>
  );
}
