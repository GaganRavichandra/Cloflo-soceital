import React, { useState } from 'react';
import { X, Mail, Lock, User, LogOut, CheckCircle2, AlertCircle } from 'lucide-react';
import { 
  signInWithPassword, 
  signUpWithPassword, 
  signInAnonymously, 
  signOut,
  isSupabaseConfigured 
} from '../../lib/supabase';

export default function AuthModal({ isOpen, onClose, user, onUserChange }) {
  if (!isOpen) return null;

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const isGuest = user?.user_metadata?.is_anonymous || user?.app_metadata?.provider === 'anonymous';

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (isSignUp) {
        const { data, error } = await signUpWithPassword(email, password);
        if (error) throw error;
        setSuccessMsg('Account created successfully! Session linked.');
        if (data.user) onUserChange(data.user);
      } else {
        const { data, error } = await signInWithPassword(email, password);
        if (error) throw error;
        setSuccessMsg('Signed in successfully.');
        if (data.user) onUserChange(data.user);
      }
      setTimeout(() => onClose(), 1200);
    } catch (err) {
      setErrorMsg(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGuestSignIn = async () => {
    setLoading(true);
    const guestUser = await signInAnonymously();
    onUserChange(guestUser);
    setLoading(false);
    onClose();
  };

  const handleSignOut = async () => {
    await signOut();
    const guest = await signInAnonymously();
    onUserChange(guest);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="apple-glass w-full max-w-md p-6 shadow-2xl relative border border-white/20">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-white/10 text-[#EBEBF5]/60 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[#0A84FF]/20 border border-[#0A84FF]/40 flex items-center justify-center text-[#0A84FF]">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              {user && !isGuest ? 'Account Profile' : isGuest ? 'Guest Session' : 'Citizen Sign In'}
            </h2>
            <p className="text-xs text-[#EBEBF5]/60">
              {isGuest
                ? 'You are active as an anonymous guest. Upgrade to persist reports.'
                : 'Supabase Auth & Citizen Awareness Network'}
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-[#FF453A]/15 border border-[#FF453A]/30 text-xs text-[#FF453A] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-4 p-3 rounded-lg bg-[#30D158]/15 border border-[#30D158]/30 text-xs text-[#30D158] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {user && !isGuest ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-[#2C2C2E] border border-white/10 space-y-2">
              <div className="text-xs text-[#EBEBF5]/50">Signed in as</div>
              <div className="text-sm font-medium text-white">{user.email}</div>
              <div className="text-[10px] text-[#30D158] flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Verified Citizen Reporter</span>
              </div>
            </div>

            <button
              onClick={handleSignOut}
              className="w-full py-2.5 rounded-xl bg-[#FF453A]/20 hover:bg-[#FF453A]/30 text-[#FF453A] text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-[#FF453A]/30"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div>
            {!isSupabaseConfigured && (
              <div className="mb-4 p-3 rounded-lg bg-[#FF9F0A]/15 border border-[#FF9F0A]/30 text-[11px] text-[#FF9F0A]">
                Supabase credentials not configured in <code className="text-white">.env</code>. You are using the deterministic offline guest profile.
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-[#EBEBF5]/70 mb-1">Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-3 text-[#EBEBF5]/40" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full pl-9 pr-3 py-2.5 bg-[#2C2C2E] border border-white/10 rounded-xl text-xs text-white placeholder-[#EBEBF5]/40 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#EBEBF5]/70 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-3 text-[#EBEBF5]/40" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2.5 bg-[#2C2C2E] border border-white/10 rounded-xl text-xs text-white placeholder-[#EBEBF5]/40 focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-2.5 rounded-xl bg-[#0A84FF] hover:bg-[#0071E3] text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {loading ? 'Processing...' : isSignUp ? 'Create Account & Upgrade' : 'Sign In'}
              </button>
            </form>

            <div className="mt-4 flex items-center justify-between text-xs text-[#EBEBF5]/60 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setIsSignUp(!isSignUp)}
                className="text-[#0A84FF] hover:underline"
              >
                {isSignUp ? 'Already have an account? Sign in' : 'New citizen? Create account'}
              </button>

              <button
                type="button"
                onClick={handleGuestSignIn}
                className="hover:text-white"
              >
                Continue as Guest
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
