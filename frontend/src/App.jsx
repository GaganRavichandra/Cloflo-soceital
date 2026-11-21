import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import LoginPage from './components/auth/LoginPage';
import AccountMenu from './components/auth/AccountMenu';
import Map3D from './components/Map3D';
import { supabase } from './lib/supabase';
import { signOut } from './services/authPlaceholder';

export default function App() {
  const [session, setSession] = useState(null);
  const [isCheckingSession, setIsCheckingSession] = useState(() => Boolean(supabase));
  const [enteredAsGuest, setEnteredAsGuest] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setIsCheckingSession(false);
      return undefined;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data?.session ?? null);
        setIsCheckingSession(false);
      })
      .catch(() => {
        if (!active) return;
        setIsCheckingSession(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      if (nextSession) {
        setEnteredAsGuest(false);
      }
      setIsCheckingSession(false);
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOut();
      setSession(null);
      setEnteredAsGuest(false);
    } finally {
      setIsSigningOut(false);
    }
  };

  if (isCheckingSession) {
    return (
      <main className="login-page" aria-label="Checking session">
        <div className="auth-loading-card" role="status" aria-live="polite">
          <Loader2 size={18} className="spin-icon" aria-hidden="true" />
          <span>Checking session…</span>
        </div>
      </main>
    );
  }

  if (!session && !enteredAsGuest) {
    return (
      <LoginPage
        onContinueAsGuest={() => setEnteredAsGuest(true)}
        onAuthSuccess={(nextSession) => setSession(nextSession ?? null)}
      />
    );
  }

  return (
    <>
      <Map3D />
      <AccountMenu
        session={session}
        isSigningOut={isSigningOut}
        onSignOut={handleSignOut}
        onBackToLogin={() => setEnteredAsGuest(false)}
      />
    </>
  );
}
