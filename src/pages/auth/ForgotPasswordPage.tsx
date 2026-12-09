import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Lock, Mail, Phone } from 'lucide-react';
import { Link } from 'react-router';
import { ActionButton, SurfaceCard } from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';

export const ForgotPasswordPage: React.FC = () => {
  usePageSeo({
    title: 'Mot de passe oublié',
    description:
      'Réinitialisez le mot de passe de votre compte Round par adresse e-mail.',
    noIndex: true,
  });

  const { requestPasswordReset, resetPassword } = useRound();

  const [step, setStep] = useState<'request' | 'verify' | 'done'>('request');
  const [email, setEmail] = useState('');
  const [resolvedAuthEmail, setResolvedAuthEmail] = useState('');
  const [targetLabel, setTargetLabel] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setIsSubmitting(true);
    const res = await requestPasswordReset({
      method: 'email',
      identifier: email,
    });
    setIsSubmitting(false);
    if (!res.ok || !res.data) {
      setError(res.error ?? 'Impossible de retrouver ce compte.');
      return;
    }
    setResolvedAuthEmail(res.data.authEmail);
    setTargetLabel(res.data.maskedTarget);
    setStep('verify');
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);
    if (codeInput.trim().length < 6) {
      setError('Veuillez saisir le code à 6 chiffres reçu par e-mail.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Le nouveau mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    setIsSubmitting(true);
    const res = await resetPassword({
      authEmail: resolvedAuthEmail,
      code: codeInput.trim(),
      newPassword,
    });
    setIsSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'Erreur lors de la réinitialisation.');
      return;
    }
    setStep('done');
  };

  return (
    <SurfaceCard tone="white" padding="lg" className="space-y-5">
      {step === 'request' && (
        <>
          <div>
            <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
              Récupération de compte
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
              Mot de passe oublié
            </h1>
            <p className="text-xs sm:text-sm text-[#202020]/55 dark:text-[#f5f5f7]/60 mt-1">
              Recevez un code de vérification à 6 chiffres par adresse e-mail
              pour définir un nouveau mot de passe.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Canal de récupération"
            className="grid grid-cols-2 gap-1.5 p-1 rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={true}
              className="h-10 rounded-[14px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416] transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>E-mail</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={false}
              aria-disabled="true"
              disabled
              title="La récupération par SMS / téléphone sera bientôt disponible"
              className="h-10 rounded-[14px] text-xs font-semibold inline-flex items-center justify-center gap-1.5 text-[#202020]/40 dark:text-[#f5f5f7]/35 opacity-60 cursor-not-allowed select-none"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Téléphone</span>
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-[#202020]/8 dark:bg-white/10">
                Bientôt
              </span>
            </button>
          </div>

          <form onSubmit={handleRequest} className="space-y-4">
            <div>
              <label
                htmlFor="forgot-email"
                className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5"
              >
                E-mail associé au compte
              </label>
              <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5 flex items-center gap-2.5 focus-within:ring-2 focus-within:ring-[#202020]/15 dark:focus-within:ring-[#c9f158]/30">
                <Mail className="w-4 h-4 text-[#202020]/45 dark:text-[#f5f5f7]/45 shrink-0" />
                <input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  required
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@exemple.com"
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
              {isSubmitting
                ? 'Envoi en cours...'
                : 'Envoyer le code de vérification'}
            </ActionButton>
          </form>
        </>
      )}

      {step === 'verify' && (
        <>
          <div>
            <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
              Vérification · Étape 2 sur 2
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
              Nouveau mot de passe
            </h1>
            <p className="text-xs sm:text-sm text-[#202020]/60 dark:text-[#f5f5f7]/60 mt-1">
              Un code à 6 chiffres a été envoyé à{' '}
              <strong className="text-[#202020] dark:text-[#f5f5f7] tabular-nums">
                {targetLabel}
              </strong>
              .
            </p>
          </div>

          <div className="rounded-[18px] bg-[#c9f158]/35 dark:bg-[#c9f158]/15 px-3.5 py-2.5 text-xs text-[#202020] dark:text-[#c9f158]">
            Vérifiez votre boîte de réception pour récupérer le code à 6 chiffres
            (valide 15 minutes).
          </div>

          <form onSubmit={handleReset} className="space-y-3.5">
            <div>
              <label
                htmlFor="reset-code"
                className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5"
              >
                Code de vérification
              </label>
              <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5 flex items-center gap-2.5 focus-within:ring-2 focus-within:ring-[#202020]/15 dark:focus-within:ring-[#c9f158]/30">
                <KeyRound className="w-4 h-4 text-[#202020]/45 dark:text-[#f5f5f7]/45 shrink-0" />
                <input
                  id="reset-code"
                  type="text"
                  inputMode="numeric"
                  required
                  autoFocus
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  placeholder="123456"
                  className="w-full bg-transparent text-sm font-bold tracking-widest tabular-nums text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reset-pass"
                className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5"
              >
                Nouveau mot de passe
              </label>
              <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5 flex items-center gap-2.5 focus-within:ring-2 focus-within:ring-[#202020]/15 dark:focus-within:ring-[#c9f158]/30">
                <Lock className="w-4 h-4 text-[#202020]/45 dark:text-[#f5f5f7]/45 shrink-0" />
                <input
                  id="reset-pass"
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min. 6 caractères"
                  className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reset-confirm"
                className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5"
              >
                Confirmer le nouveau mot de passe
              </label>
              <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-2.5 flex items-center gap-2.5 focus-within:ring-2 focus-within:ring-[#202020]/15 dark:focus-within:ring-[#c9f158]/30">
                <Lock className="w-4 h-4 text-[#202020]/45 dark:text-[#f5f5f7]/45 shrink-0" />
                <input
                  id="reset-confirm"
                  type="password"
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
              {isSubmitting
                ? 'Enregistrement...'
                : 'Enregistrer le mot de passe'}
            </ActionButton>
            <ActionButton
              variant="secondary"
              size="md"
              fullWidth
              onClick={() => {
                setStep('request');
                setError(null);
              }}
            >
              Modifier l’adresse e-mail
            </ActionButton>
          </form>
        </>
      )}

      {step === 'done' && (
        <div className="text-center space-y-4 py-2">
          <div className="w-14 h-14 rounded-full bg-[#c9f158] text-[#202020] mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#202020] dark:text-[#f5f5f7]">
              Mot de passe mis à jour
            </h1>
            <p className="text-sm text-[#202020]/60 dark:text-[#f5f5f7]/60 mt-1">
              Vous pouvez maintenant vous connecter avec votre nouveau mot de
              passe.
            </p>
          </div>
          <Link to="/login" className="block">
            <ActionButton variant="primary" size="lg" fullWidth>
              Retour à la connexion
            </ActionButton>
          </Link>
        </div>
      )}

      {step !== 'done' && (
        <p className="text-center text-xs text-[#202020]/60 dark:text-[#f5f5f7]/60">
          Vous vous souvenez de vos identifiants ?{' '}
          <Link
            to="/login"
            className="font-bold text-[#202020] dark:text-[#c9f158] hover:opacity-75"
          >
            Connexion
          </Link>
        </p>
      )}
    </SurfaceCard>
  );
};
