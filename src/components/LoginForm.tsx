'use client';

import React, { useState } from 'react';
import { Lock, User, ShieldAlert, Sparkles } from 'lucide-react';

interface LoginFormProps {
  tenantId: string;
  onLoginSuccess: (token: string, user: { username: string; name: string; role: string }) => void;
  showToast: (message: string, type: 'success' | 'error') => void;
}

export default function LoginForm({ tenantId, onLoginSuccess, showToast }: LoginFormProps) {
  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shake, setShake] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      showToast('Por favor completa todos los campos', 'error');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('http://localhost:3001/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-tenant-id': tenantId,
        },
        body: JSON.stringify({
          username,
          passwordPlain: password,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        showToast(`¡Sesión iniciada! Bienvenido, ${data.user.name}.`, 'success');
        onLoginSuccess(data.token, data.user);
      } else {
        // Trigger error shake animation
        setShake(true);
        setErrorMsg(data.message || 'Usuario o contraseña incorrectos.');
        showToast(data.message || 'Error de autenticación.', 'error');
        setTimeout(() => setShake(false), 500);
      }
    } catch (err) {
      console.error('Error logging in:', err);
      setErrorMsg('Error de red al intentar conectar con el servidor.');
      showToast('Error de red al conectar.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Get clinic clean title based on tenantId
  const getClinicName = (id: string) => {
    switch (id) {
      case 'tenant-1': return 'Clínica San Borja';
      case 'tenant-2': return 'Centro Médico Miraflores';
      case 'tenant-3': return 'Consultorio Dental Sur';
      default: return 'Portal Clínico';
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '3rem 1rem' }}>
      <div
        className="glass-panel"
        style={{
          width: '100%',
          maxWidth: '400px',
          padding: '2.5rem',
          boxShadow: 'var(--shadow-xl)',
          transform: shake ? 'translateX(0)' : 'none',
          animation: shake ? 'shake 0.4s ease-in-out' : 'fadeIn 0.3s ease-out',
        }}
      >
        {/* Style block for shake keyframes */}
        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes shake {
            0%, 100% { transform: translateX(0); }
            20%, 60% { transform: translateX(-8px); }
            40%, 80% { transform: translateX(8px); }
          }
        `}} />

        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div
            style={{
              width: '60px',
              height: '60px',
              borderRadius: '50%',
              backgroundColor: 'var(--accent-light)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem auto',
              boxShadow: 'var(--shadow-md)',
            }}
          >
            <Lock size={28} style={{ color: 'var(--accent-color)' }} />
          </div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: '700', marginBottom: '0.25rem' }}>
            Acceso Administrativo
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Inicia sesión en <strong>{getClinicName(tenantId)}</strong>
          </p>
        </div>

        {errorMsg && (
          <div
            style={{
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              backgroundColor: 'var(--status-cancelled-bg)',
              color: 'var(--status-cancelled-text)',
              fontSize: '0.8rem',
              fontWeight: '500',
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              border: '1px solid var(--status-cancelled)',
              animation: 'fadeIn 0.2s ease-out',
            }}
          >
            <ShieldAlert size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <User size={14} /> Usuario (Correo)
            </label>
            <input
              type="email"
              placeholder="nombre@clinica.com"
              required
              className="text-input"
              style={{ width: '100%' }}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: '1.5rem' }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Lock size={14} /> Contraseña
            </label>
            <input
              type="password"
              placeholder="••••••••"
              required
              className="text-input"
              style={{ width: '100%' }}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary"
            style={{ width: '100%', padding: '0.75rem', fontSize: '0.95rem' }}
          >
            {loading ? 'Validando...' : 'Ingresar al Tablero'}
          </button>
        </form>

        <div style={{ marginTop: '1.5rem', padding: '0.75rem', borderRadius: '8px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
          <Sparkles size={16} style={{ color: 'var(--status-pending)', flexShrink: 0, marginTop: '1px' }} />
          <div>
            <strong>Cuenta Demo Sembrada:</strong>
            <div style={{ marginTop: '0.2rem' }}>Usuario: <code style={{ fontWeight: '600' }}>recepcion@clinica.com</code></div>
            <div>Clave: <code style={{ fontWeight: '600' }}>recepcion123</code></div>
            <div style={{ marginTop: '0.3rem', fontSize: '0.7rem', fontStyle: 'italic' }}>
              *Asegúrate de sembrar datos de médicos primero para activar la cuenta de usuario.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
