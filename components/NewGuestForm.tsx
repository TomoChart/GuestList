import React, { useEffect, useMemo, useRef, useState } from 'react';

type FormState = {
  guestName: string;
  guestSurname: string;
  email: string;
  company: string;
  organization: string;
  qrCode: string;
};

type CreatePayload = {
  guest: string;
  guestSurname: string;
  email?: string;
  company?: string;
  organization?: string;
  qrCode?: string;
};

type NewGuestFormProps = {
  onCreated: (row: {
    id: string;
    organization?: string;
    company?: string;
    guest: string;
    guestSurname?: string;
    email?: string;
    qrCode?: string;
  }) => void;
  onCancel?: () => void;
};

const initialState: FormState = {
  guestName: '',
  guestSurname: '',
  email: '',
  company: '',
  organization: '',
  qrCode: '',
};

export function NewGuestForm({ onCreated, onCancel }: NewGuestFormProps) {
  const [form, setForm] = useState<FormState>(initialState);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const guestInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    guestInputRef.current?.focus();
  }, []);

  const trimmedForm = useMemo(() => ({
    guestName: form.guestName.trim(),
    guestSurname: form.guestSurname.trim(),
    email: form.email.trim(),
    company: form.company.trim(),
    organization: form.organization.trim(),
    qrCode: form.qrCode.trim(),
  }), [form]);

  const handleChange = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
    if (error) {
      setError(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!trimmedForm.guestName || !trimmedForm.guestSurname) {
      setError('Guest name is required.');
      guestInputRef.current?.focus();
      return;
    }

    setError(null);
    setIsLoading(true);

    const payload: CreatePayload = {
      guest: trimmedForm.guestName,
      guestSurname: trimmedForm.guestSurname,
      email: trimmedForm.email || undefined,
      company: trimmedForm.company || undefined,
      organization: trimmedForm.organization || undefined,
      qrCode: trimmedForm.qrCode || undefined,
    };

    try {
      const response = await fetch('/api/guests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok || !data?.ok) {
        const message = data?.error || data?.body || data?.message || 'Create failed';
        setError(typeof message === 'string' ? message : 'Create failed');
        if (response.status === 400) {
          guestInputRef.current?.focus();
        }
        return;
      }

      onCreated({
        id: data.id as string,
        guest: trimmedForm.guestName,
        guestSurname: trimmedForm.guestSurname,
        email: trimmedForm.email || undefined,
        company: trimmedForm.company || undefined,
        organization: trimmedForm.organization || undefined,
        qrCode: trimmedForm.qrCode || undefined,
      });

      setForm(initialState);
      setError(null);
      guestInputRef.current?.focus();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Create failed';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onCancel?.();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      className="bg-white/10 backdrop-blur border border-white/30 rounded-xl p-4"
      style={{ display: 'grid', gap: '12px' }}
    >
      <div style={{ display: 'grid', gap: '8px' }}>
        <label className="text-sm font-medium text-white" htmlFor="new-guest-name">
          Guest name
        </label>
        <input
          id="new-guest-name"
          ref={guestInputRef}
          value={form.guestName}
          onChange={(event) => handleChange('guestName', event.target.value)}
          placeholder="Enter guest name"
          className="rounded-lg bg-white/20 border border-white/30 text-white placeholder-white/70 px-3 py-2"
          required
          autoFocus
        />
        {error && (
          <p className="text-sm text-red-200" role="alert">
            {error}
          </p>
        )}
      </div>
      <div style={{ display: 'grid', gap: '8px' }}>
        <label className="text-sm font-medium text-white" htmlFor="new-guest-surname">
          Guest surname
        </label>
        <input
          id="new-guest-surname"
          value={form.guestSurname}
          onChange={(event) => handleChange('guestSurname', event.target.value)}
          placeholder="Enter guest surname"
          className="rounded-lg bg-white/20 border border-white/30 text-white placeholder-white/70 px-3 py-2"
          required
        />
      </div>
      <div style={{ display: 'grid', gap: '8px' }}>
        <label className="text-sm font-medium text-white" htmlFor="new-guest-email">
          Email <span className="text-white text-xs">(optional)</span>
        </label>
        <input
          id="new-guest-email"
          type="email"
          value={form.email}
          onChange={(event) => handleChange('email', event.target.value)}
          placeholder="Email"
          className="rounded-lg bg-white/20 border border-white/30 text-white placeholder-white/70 px-3 py-2"
        />
      </div>
      <div style={{ display: 'grid', gap: '8px' }}>
        <label className="text-sm font-medium text-white" htmlFor="new-guest-company">
          Company_name <span className="text-white text-xs">(optional)</span>
        </label>
        <input
          id="new-guest-company"
          value={form.company}
          onChange={(event) => handleChange('company', event.target.value)}
          placeholder="Company"
          className="rounded-lg bg-white/20 border border-white/30 text-white placeholder-white/70 px-3 py-2"
        />
      </div>
      <div style={{ display: 'grid', gap: '8px' }}>
        <label className="text-sm font-medium text-white" htmlFor="new-guest-organization">
          Organization <span className="text-white text-xs">(optional)</span>
        </label>
        <input
          id="new-guest-organization"
          value={form.organization}
          onChange={(event) => handleChange('organization', event.target.value)}
          placeholder="Organization"
          className="rounded-lg bg-white/20 border border-white/30 text-white placeholder-white/70 px-3 py-2"
        />
      </div>
      <div style={{ display: 'grid', gap: '8px' }}>
        <label className="text-sm font-medium text-white" htmlFor="new-guest-qr">
          QR kod <span className="text-white text-xs">(optional)</span>
        </label>
        <input
          id="new-guest-qr"
          value={form.qrCode}
          onChange={(event) => handleChange('qrCode', event.target.value)}
          placeholder="QR link"
          className="rounded-lg bg-white/20 border border-white/30 text-white placeholder-white/70 px-3 py-2"
        />
      </div>
      <button
        type="submit"
        disabled={isLoading}
        className="rounded-lg bg-white/20 border border-white/40 text-white px-4 py-2 font-semibold transition disabled:opacity-50"
      >
        {isLoading ? 'Adding…' : 'Add guest'}
      </button>
    </form>
  );
}

export default NewGuestForm;
