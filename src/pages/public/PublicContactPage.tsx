import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Send,
} from 'lucide-react';
import { Link } from 'react-router';
import { ActionButton, PhoneInput, SurfaceCard } from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';

export const PublicContactPage: React.FC = () => {
  const { state, currentUser, isSuperAdmin, submitContactMessage } = useRound();
  const contact = state.siteSettings.contact;

  usePageSeo({
    title: 'Contact',
    description: contact.intro,
    canonicalPath: '/contact',
  });

  const [name, setName] = useState(currentUser?.name ?? '');
  const [email, setEmail] = useState(currentUser?.email ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const res = submitContactMessage({
      name,
      email,
      phone: phone.trim() || undefined,
      subject,
      message,
    });

    if (!res.ok) {
      setError(res.error ?? 'Impossible d’envoyer votre message.');
      return;
    }

    setSent(true);
    setSubject('');
    setMessage('');
  };

  const infoItems = [
    {
      icon: Mail,
      label: 'Adresse e-mail',
      value: contact.email,
      href: contact.email ? `mailto:${contact.email}` : undefined,
    },
    {
      icon: Phone,
      label: 'Téléphone',
      value: contact.phone,
      href: contact.phone
        ? `tel:${contact.phone.replace(/\s+/g, '')}`
        : undefined,
    },
    {
      icon: MessageCircle,
      label: 'WhatsApp',
      value: contact.whatsapp,
      href: contact.whatsapp
        ? `https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`
        : undefined,
      external: true,
    },
    {
      icon: MapPin,
      label: 'Adresse',
      value: contact.address,
    },
    {
      icon: Clock,
      label: 'Horaires d’ouverture',
      value: contact.hours,
    },
  ].filter((item) => item.value && item.value.trim().length > 0);

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#202020]/50 dark:text-[#f5f5f7]/55">
            Support & Assistance Round
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
            {contact.headline}
          </h1>
          <p className="text-sm text-[#202020]/65 dark:text-[#f5f5f7]/65 mt-1.5 leading-relaxed">
            {contact.intro}
          </p>
        </div>

        {isSuperAdmin && (
          <Link
            to="/admin/support"
            className="h-10 px-4 rounded-full bg-white dark:bg-[#1c1c1f] text-xs font-semibold text-[#202020] dark:text-[#f5f5f7] inline-flex items-center gap-1.5 hover:bg-[#e7e9ed] dark:hover:bg-[#252529] transition-colors shrink-0 self-start sm:self-auto"
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Modifier les coordonnées</span>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-start">
        <div className="lg:col-span-5 space-y-3 sm:space-y-4">
          <SurfaceCard tone="dark" padding="md" className="space-y-1.5">
            <p className="text-xs font-semibold text-[#c9f158]">
              Délai de réponse habituel
            </p>
            <p className="text-lg font-bold text-white">
              {contact.responseTime || 'Sous 24 heures ouvrées'}
            </p>
            <p className="text-xs text-white/60">
              Pour un suivi de paiement Mobile Money, pensez à indiquer votre
              référence de reçu (RND-...).
            </p>
          </SurfaceCard>

          <SurfaceCard
            tone="white"
            padding="md"
            className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]"
          >
            {infoItems.map((item) => {
              const Icon = item.icon;
              const inner = (
                <div className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="w-10 h-10 rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] text-[#202020] dark:text-[#f5f5f7] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
                      {item.label}
                    </p>
                    <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] break-words mt-0.5">
                      {item.value}
                    </p>
                  </div>
                </div>
              );

              if (item.href) {
                return (
                  <a
                    key={item.label}
                    href={item.href}
                    target={item.external ? '_blank' : undefined}
                    rel={item.external ? 'noopener noreferrer' : undefined}
                    className="block hover:opacity-75 transition-opacity"
                  >
                    {inner}
                  </a>
                );
              }
              return <div key={item.label}>{inner}</div>;
            })}
          </SurfaceCard>
        </div>

        <div className="lg:col-span-7">
          <SurfaceCard tone="white" padding="lg">
            {sent ? (
              <div className="py-6 text-center space-y-3">
                <div className="w-14 h-14 rounded-full bg-[#c9f158] text-[#202020] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h2 className="text-lg font-bold text-[#202020] dark:text-[#f5f5f7]">
                  Message envoyé avec succès
                </h2>
                <p className="text-sm text-[#202020]/60 dark:text-[#f5f5f7]/60 max-w-sm mx-auto">
                  Merci pour votre message. L’équipe Round vous répondra à{' '}
                  <strong className="text-[#202020] dark:text-[#f5f5f7]">
                    {email}
                  </strong>{' '}
                  dans les meilleurs délais.
                </p>
                <div className="pt-2">
                  <ActionButton
                    variant="secondary"
                    size="md"
                    onClick={() => setSent(false)}
                  >
                    Envoyer un autre message
                  </ActionButton>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-[#202020] dark:text-[#f5f5f7]">
                    Envoyez-nous un message
                  </h2>
                  <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55 mt-0.5">
                    Tous les champs marqués sont requis pour vous répondre
                    efficacement.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5">
                      Nom complet
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex. Grace Lukusa"
                      className="w-full h-11 rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] px-4 text-sm text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none focus:ring-2 focus:ring-[#202020]/20 dark:focus:ring-[#c9f158]/30"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5">
                      Adresse e-mail
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="vous@exemple.cd"
                      className="w-full h-11 rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] px-4 text-sm text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none focus:ring-2 focus:ring-[#202020]/20 dark:focus:ring-[#c9f158]/30"
                    />
                  </div>
                </div>

                <PhoneInput
                  label="Téléphone (optionnel)"
                  value={phone}
                  onChange={setPhone}
                  placeholder="81 234 5678"
                />

                <div>
                  <label className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5">
                    Objet
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Ex. Question sur une cagnotte publique"
                    className="w-full h-11 rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] px-4 text-sm text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none focus:ring-2 focus:ring-[#202020]/20 dark:focus:ring-[#c9f158]/30"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5">
                    Message
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Décrivez votre demande..."
                    className="w-full rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3 text-sm text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none focus:ring-2 focus:ring-[#202020]/20 dark:focus:ring-[#c9f158]/30 resize-none"
                  />
                </div>

                {error && (
                  <p className="text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/15 rounded-2xl px-3.5 py-2.5">
                    {error}
                  </p>
                )}

                <ActionButton type="submit" size="lg" fullWidth>
                  <Send className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
                  <span>Envoyer le message</span>
                </ActionButton>
              </form>
            )}
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
};
