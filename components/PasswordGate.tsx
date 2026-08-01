import React, { useEffect, useState } from 'react';

interface PasswordGateProps {
  children: React.ReactNode;
}

export const PasswordGate: React.FC<PasswordGateProps> = ({ children }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);

  // Check existing session on mount
  useEffect(() => {
    let cancelled = false;
    async function checkSession() {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
        if (!cancelled && res.ok) {
          setIsAuthorized(true);
        }
      } catch {
        // Network error — show login
      }
      if (!cancelled) setChecking(false);
    }
    checkSession();
    return () => { cancelled = true; };
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ pin: password }),
      });

      if (res.ok) {
        setIsAuthorized(true);
        setPassword('');
      } else {
        const data = await res.json();
        setError(data.error || 'Pogrešna šifra. Pokušajte ponovno.');
      }
    } catch {
      setError('Greška pri prijavi. Pokušajte ponovno.');
    }
  };

  if (checking) {
    return (
      <div style={{ position: 'fixed', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(3,7,18,0.92)', zIndex: 9999 }}>
        <p style={{ color: '#94a3b8' }}>Provjera prijave...</p>
      </div>
    );
  }

  if (isAuthorized) {
    return <>{children}</>;
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(145deg, rgba(3,7,18,0.92), rgba(15,23,42,0.85))',
        zIndex: 9999,
        padding: '16px',
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: '100%',
          maxWidth: '420px',
          background: 'rgba(15,23,42,0.85)',
          borderRadius: '28px',
          border: '1px solid rgba(148,163,184,0.3)',
          boxShadow: '0 40px 75px rgba(2,6,23,0.65)',
          padding: '36px',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
          color: '#e2e8f0',
        }}
      >
        <div>
          <p style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '6px' }}>
            Unesite šifru za pristup
          </p>
          <p style={{ fontSize: '0.95rem', color: '#94a3b8' }}>
            Za nastavak rada potrebno je unijeti ispravnu šifru.
          </p>
        </div>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Šifra
          </span>
          <input
            type="password"
            value={password}
            autoFocus
            onChange={(event) => setPassword(event.target.value)}
            style={{
              padding: '14px 18px',
              borderRadius: '16px',
              border: '1px solid rgba(148,163,184,0.45)',
              background: 'rgba(15,23,42,0.65)',
              color: '#f8fafc',
              fontSize: '1rem',
            }}
          />
        </label>
        {error ? (
          <div
            role="alert"
            style={{
              padding: '10px 14px',
              borderRadius: '12px',
              background: 'rgba(220, 38, 38, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              color: '#fecaca',
              fontSize: '0.9rem',
            }}
          >
            {error}
          </div>
        ) : null}
        <button
          type="submit"
          style={{
            padding: '14px 18px',
            borderRadius: '9999px',
            border: 'none',
            background: 'linear-gradient(135deg, #22d3ee, #0ea5e9)',
            color: '#0f172a',
            fontWeight: 700,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            fontSize: '0.85rem',
            cursor: 'pointer',
          }}
        >
          Potvrdi
        </button>
      </form>
    </div>
  );
};