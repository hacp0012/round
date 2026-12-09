import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Mail, Phone, User as UserIcon } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ActionButton, PhoneInput, SurfaceCard } from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';

type AuthMethod = 'phone' | 'email';

export const RegisterPage: React.FC = () => {
  usePageSeo({
    title: 'Inscription',
    description:
      'Créez votre compte Membre sur Round avec votre numéro de téléphone (+243) ou votre adresse e-mail.',
  });

  const { registerMember } = useRound();
  const navigate = useNavigate();
  const location = useLocation();
  const from =
    (location.state as { from?: string } | null)?.from ?? '/member';

  const [method, setMethod] = useState<AuthMethod>('phone');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+243 ');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);

    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setIsSubmitting(true);
    const res = await registerMember({
      name,
      phone:
        method === 'phone'
          ? phone
          : phone.trim().length > 5
            ? phone
            : undefined,
      email: method === 'email' ? email : email.trim() || undefined,
      password,
    });
    setIsSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? 'Impossible de créer le compte.');
      return;
    }
    navigate(from === '/register' ? '/member' : from, { replace: true });
  };

  return (
    <SurfaceCard tone="white" padding="lg" className="space-y-5">
      <div>
        <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
          Rejoignez vos groupes en un instant
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
          Créer un compte Round
        </h1>
        <p className="text-xs sm:text-sm text-[#202020]/55 dark:text-[#f5f5f7]/60 mt-1">
          Choisissez votre identifiant principal : téléphone ou e-mail.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Méthode d'inscription"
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

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label
            htmlFor="reg-name"
            className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5"
          >
            Nom complet
          </label>
          <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5 flex items-center gap-2.5 focus-within:ring-2 focus-within:ring-[#202020]/15 dark:focus-within:ring-[#c9f158]/30">
            <UserIcon className="w-4 h-4 text-[#202020]/45 dark:text-[#f5f5f7]/45 shrink-0" />
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex. Béatrice Mulumba"
              className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none"
            />
          </div>
        </div>

        {method === 'phone' ? (
          <>
            <PhoneInput
              id="reg-phone"
              label="Numéro de téléphone"
              value={phone}
              onChange={setPhone}
              required
            />
            <div>
              <label
                htmlFor="reg-email-opt"
                className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5"
              >
                Adresse e-mail (facultative)
              </label>
              <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5 flex items-center gap-2.5 focus-within:ring-2 focus-within:ring-[#202020]/15 dark:focus-within:ring-[#c9f158]/30">
                <Mail className="w-4 h-4 text-[#202020]/45 dark:text-[#f5f5f7]/45 shrink-0" />
                <input
                  id="reg-email-opt"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="beatrice@exemple.cd"
                  className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none"
                />
              </div>
            </div>
          </>
        ) : (
          <>
            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5"
              >
                Adresse e-mail
              </label>
              <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5 flex items-center gap-2.5 focus-within:ring-2 focus-within:ring-[#202020]/15 dark:focus-within:ring-[#c9f158]/30">
                <Mail className="w-4 h-4 text-[#202020]/45 dark:text-[#f5f5f7]/45 shrink-0" />
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="beatrice@exemple.cd"
                  className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none"
                />
              </div>
            </div>
            <PhoneInput
              id="reg-phone-opt"
              label="Numéro de téléphone (facultatif)"
              value={phone}
              onChange={setPhone}
            />
          </>
        )}

        <div>
          <label
            htmlFor="reg-password"
            className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5"
          >
            Mot de passe
          </label>
          <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5 flex items-center gap-2.5 focus-within:ring-2 focus-within:ring-[#202020]/15 dark:focus-within:ring-[#c9f158]/30">
            <Lock className="w-4 h-4 text-[#202020]/45 dark:text-[#f5f5f7]/45 shrink-0" />
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 6 caractères"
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

        <div>
          <label
            htmlFor="reg-confirm"
            className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5"
          >
            Confirmer le mot de passe
          </label>
          <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5 flex items-center gap-2.5 focus-within:ring-2 focus-within:ring-[#202020]/15 dark:focus-within:ring-[#c9f158]/30">
            <Lock className="w-4 h-4 text-[#202020]/45 dark:text-[#f5f5f7]/45 shrink-0" />
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Répétez le mot de passe"
              className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none"
            />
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
          {isSubmitting ? 'Création du compte...' : 'Créer mon compte Membre'}
        </ActionButton>
      </form>

      <p className="text-center text-xs text-[#202020]/60 dark:text-[#f5f5f7]/60">
        Déjà inscrit sur Round ?{' '}
        <Link
          to="/login"
          className="font-bold text-[#202020] dark:text-[#c9f158] hover:opacity-75"
        >
          Se connecter
        </Link>
      </p>
    </SurfaceCard>
  );
};
