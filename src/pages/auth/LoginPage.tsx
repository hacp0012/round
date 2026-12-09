import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, Phone } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ActionButton, PhoneInput, SurfaceCard } from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';

type AuthMethod = 'phone' | 'email';

export const LoginPage: React.FC = () => {
  usePageSeo({
    title: 'Connexion',
    description:
      'Connectez-vous à votre compte Round par numéro de téléphone (+243) ou adresse e-mail pour gérer vos groupes et cotisations.',
  });

  const { loginWithCredentials, logout } = useRound();
  const navigate = useNavigate();
  const location = useLocation();
  const from =
    (location.state as { from?: string } | null)?.from ?? '/member';

  const [method, setMethod] = useState<AuthMethod>('phone');
  const [phone, setPhone] = useState('+243 ');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setIsSubmitting(true);
    const identifier = method === 'phone' ? phone : email;
    const res = await loginWithCredentials({ method, identifier, password });
    setIsSubmitting(false);
    if (!res.ok || !res.data) {
      setError(res.error ?? 'Connexion impossible.');
      return;
    }
    const targetRoute =
      res.data.role === 'super_admin' && from === '/member'
        ? '/admin'
        : from === '/login'
          ? '/member'
          : from;
    navigate(targetRoute, { replace: true });
  };

  const handleContinueAsVisitor = async () => {
    if (isSubmitting) return;
    await logout();
    navigate('/public', { replace: true });
  };

  return (
    <SurfaceCard tone="white" padding="lg" className="space-y-5">
      <div>
        <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
          Content de vous revoir
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
          Connexion à Round
        </h1>
        <p className="text-xs sm:text-sm text-[#202020]/55 dark:text-[#f5f5f7]/60 mt-1">
          Identifiez-vous par téléphone ou par adresse e-mail.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Méthode de connexion"
        className="grid grid-cols-2 gap-1.5 p-1 rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={method === 'phone'}
          onClick={() => {
            setMethod('phone');
            setError(null);
          }}
          className={`h-10 rounded-[14px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
            method === 'phone'
              ? 'bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416]'
              : 'text-[#202020]/65 hover:text-[#202020] dark:text-[#f5f5f7]/65 dark:hover:text-[#f5f5f7]'
          }`}
        >
          <Phone className="w-3.5 h-3.5" />
          <span>Téléphone</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={method === 'email'}
          onClick={() => {
            setMethod('email');
            setError(null);
          }}
          className={`h-10 rounded-[14px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
            method === 'email'
              ? 'bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416]'
              : 'text-[#202020]/65 hover:text-[#202020] dark:text-[#f5f5f7]/65 dark:hover:text-[#f5f5f7]'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          <span>E-mail</span>
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        method="post"
        autoComplete="on"
        className="space-y-3.5"
      >
        {method === 'phone' ? (
          <PhoneInput
            id="login-phone"
            name="username"
            autoComplete="username tel"
            label="Numéro de téléphone"
            value={phone}
            onChange={setPhone}
            required
            autoFocus
          />
        ) : (
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5"
            >
              Adresse e-mail
            </label>
            <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5 flex items-center gap-2.5 focus-within:ring-2 focus-within:ring-[#202020]/15 dark:focus-within:ring-[#c9f158]/30">
              <Mail className="w-4 h-4 text-[#202020]/45 dark:text-[#f5f5f7]/45 shrink-0" />
              <input
                id="login-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="username email"
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.com"
                className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none"
              />
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="login-password"
              className="text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70"
            >
              Mot de passe
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-[#202020]/60 hover:text-[#202020] dark:text-[#f5f5f7]/60 dark:hover:text-[#f5f5f7] transition-colors"
            >
              Mot de passe oublié ?
            </Link>
          </div>
          <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5 flex items-center gap-2.5 focus-within:ring-2 focus-within:ring-[#202020]/15 dark:focus-within:ring-[#c9f158]/30">
            <Lock className="w-4 h-4 text-[#202020]/45 dark:text-[#f5f5f7]/45 shrink-0" />
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={
                showPassword
                  ? 'Masquer le mot de passe'
                  : 'Afficher le mot de passe'
              }
              className="text-[#202020]/45 hover:text-[#202020] dark:text-[#f5f5f7]/45 dark:hover:text-[#f5f5f7] p-1"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {error && (
          <p className="text-xs font-medium text-[#dc2626] dark:text-red-400 bg-[#fef2f2] dark:bg-red-500/15 rounded-[16px] px-3.5 py-2.5">
            {error}
          </p>
        )}

        <ActionButton
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={isSubmitting}
        >
          {isSubmitting ? 'Connexion en cours...' : 'Se connecter'}
        </ActionButton>
      </form>

      <div className="space-y-2.5 pt-1">
        <p className="text-center text-xs text-[#202020]/60 dark:text-[#f5f5f7]/60">
          Nouveau sur Round ?{' '}
          <Link
            to="/register"
            className="font-bold text-[#202020] dark:text-[#c9f158] hover:opacity-75"
          >
            Créer un compte
          </Link>
        </p>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => void handleContinueAsVisitor()}
          className="w-full h-9 rounded-[14px] text-xs font-semibold text-[#202020]/55 hover:text-[#202020] hover:bg-[#f2f3f5] dark:text-[#f5f5f7]/55 dark:hover:text-[#f5f5f7] dark:hover:bg-[#252529] disabled:opacity-60 transition-colors"
        >
          Explorer les cagnottes publiques sans compte
        </button>
      </div>
    </SurfaceCard>
  );
};
