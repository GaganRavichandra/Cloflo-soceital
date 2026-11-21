import React, { useState, useEffect, useRef } from 'react';
import { User, LogIn, LogOut } from 'lucide-react';

/**
 * Extracts display name and single-letter initial from a Supabase session without modifying auth.
 */
export function getAccountIdentity(session) {
  const user = session?.user;
  if (!user) {
    return { isGuest: true, displayName: 'Guest', email: null, initial: null };
  }
  const metaName =
    (typeof user.user_metadata?.username === 'string' && user.user_metadata.username.trim()) ||
    (typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()) ||
    '';
  const email = typeof user.email === 'string' ? user.email.trim() : '';
  const displayName = metaName || email || 'Signed-in user';
  const initial = displayName.charAt(0).toUpperCase() || 'U';
  return {
    isGuest: false,
    displayName,
    email: email && email !== displayName ? email : null,
    initial,
  };
}

export function handleAccountMenuKeyDown(e, { setIsOpen, triggerEl }) {
  if (e?.key === 'Escape') {
    e.preventDefault?.();
    setIsOpen(false);
    triggerEl?.focus?.();
    return true;
  }
  return false;
}

export function handleAccountMenuOutsideClick(e, containerEl, setIsOpen) {
  if (containerEl && !containerEl.contains?.(e?.target)) {
    setIsOpen(false);
    return true;
  }
  return false;
}

export default function AccountMenu({
  session = null,
  isSigningOut = false,
  onSignOut,
  onBackToLogin,
  initialOpen = false,
}) {
  const [isOpen, setIsOpen] = useState(initialOpen);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const actionBtnRef = useRef(null);
  const identity = getAccountIdentity(session);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleMouseDown = (e) => {
      handleAccountMenuOutsideClick(e, containerRef.current, setIsOpen);
    };

    const handleKeyDown = (e) => {
      handleAccountMenuKeyDown(e, { setIsOpen, triggerEl: triggerRef.current });
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && actionBtnRef.current) {
      actionBtnRef.current.focus?.();
    }
  }, [isOpen]);

  return (
    <div ref={containerRef} className="account-menu-anchor">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={identity.isGuest ? 'Account menu (Guest)' : `Account menu (${identity.displayName})`}
        title={identity.isGuest ? 'Guest account' : identity.displayName}
        className={`account-avatar-btn ${identity.isGuest ? 'is-guest' : 'is-signed-in'}`}
      >
        {identity.isGuest ? (
          <User size={18} aria-hidden="true" />
        ) : (
          <span aria-hidden="true">{identity.initial}</span>
        )}
      </button>

      {isOpen && (
        <div className="account-dropdown" role="menu" aria-label="Account options">
          <div className="account-menu-identity">
            <div className="account-menu-name">{identity.displayName}</div>
            {identity.email && <div className="account-menu-sub">{identity.email}</div>}
          </div>

          <div className="account-menu-divider" />

          {identity.isGuest ? (
            <button
              ref={actionBtnRef}
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                onBackToLogin?.();
              }}
              className="account-menu-action"
            >
              <LogIn size={14} aria-hidden="true" />
              <span>Sign in / Sign up</span>
            </button>
          ) : (
            <button
              ref={actionBtnRef}
              type="button"
              role="menuitem"
              disabled={isSigningOut}
              onClick={() => {
                setIsOpen(false);
                onSignOut?.();
              }}
              className="account-menu-action is-signout"
            >
              <LogOut size={14} aria-hidden="true" />
              <span>{isSigningOut ? 'Signing out…' : 'Sign out'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
