import React, { useEffect, useState } from 'react';
import {
  ExternalLink,
  FileText,
  Mail,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import {
  ActionButton,
  EmptyStateCard,
  PhoneInput,
  SurfaceCard,
  ToastBanner,
} from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import { AboutSettings, ContactSettings } from '../../types/round';
import { formatShortDate, generateUuid } from '../../utils/format';

export const AdminSupportPage: React.FC = () => {
  const {
    state,
    currentUser,
    isSuperAdmin,
    updateContactSettings,
    updateAboutSettings,
  } = useRound();
  const location = useLocation();
  const navigate = useNavigate();

  const isAboutTab = location.pathname.endsWith('/about');

  usePageSeo({
    title: isAboutTab
      ? 'Support & Contenu À propos · Super Administration'
      : 'Support & Contact · Super Administration',
    description:
      'Administrez les coordonnées de support, la boîte de réception des messages et la page À propos de Round.',
    noIndex: true,
  });

  const [contactForm, setContactForm] = useState<ContactSettings>(
    () => state.siteSettings.contact
  );
  const [aboutForm, setAboutForm] = useState<AboutSettings>(
    () => state.siteSettings.about
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setContactForm(state.siteSettings.contact);
  }, [state.siteSettings.contact]);

  useEffect(() => {
    setAboutForm(state.siteSettings.about);
  }, [state.siteSettings.about]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4000);
  };

  if (!currentUser || !isSuperAdmin) {
    return (
      <div className="max-w-md mx-auto mt-8">
        <EmptyStateCard
          icon={<ShieldAlert className="w-8 h-8" />}
          title="Accès réservé au Super Administrateur"
          description="Seul le Super Administrateur peut modifier les paramètres Support, Contact et À propos."
          actionLabel="Retour à l’Espace Membre"
          onAction={() => navigate('/member')}
        />
      </div>
    );
  }

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateContactSettings(contactForm);
    showToast(
      res.ok
        ? 'Paramètres Contact enregistrés et publiés.'
        : (res.error ?? 'Impossible d’enregistrer les paramètres Contact.')
    );
  };

  const handleSaveAbout = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateAboutSettings(aboutForm);
    showToast(
      res.ok
        ? 'Contenu « À propos » enregistré et publié.'
        : (res.error ?? 'Impossible d’enregistrer la page À propos.')
    );
  };

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <ToastBanner message={feedback} onDismiss={() => setFeedback(null)} />

      <div>
        <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
          Relation membres & contenus institutionnels
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-0.5">
          Support & Contact
        </h1>
      </div>

      <div className="inline-flex bg-white dark:bg-[#1c1c1f] p-1 rounded-full gap-1">
        <button
          type="button"
          onClick={() => navigate('/admin/support')}
          className={`h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
            !isAboutTab
              ? 'bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416]'
              : 'text-[#202020]/65 hover:text-[#202020] dark:text-[#f5f5f7]/65 dark:hover:text-[#f5f5f7]'
          }`}
        >
          <Mail className="w-3.5 h-3.5" />
          <span>Contact & Boîte de réception</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/admin/support/about')}
          className={`h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
            isAboutTab
              ? 'bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416]'
              : 'text-[#202020]/65 hover:text-[#202020] dark:text-[#f5f5f7]/65 dark:hover:text-[#f5f5f7]'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Contenu À propos</span>
        </button>
      </div>

      {!isAboutTab ? (
        <div className="space-y-4 sm:space-y-5">
          <SurfaceCard tone="white" padding="lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#202020] dark:text-[#f5f5f7]">
                  Paramètres Contact
                </h2>
                <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60 mt-0.5">
                  Coordonnées affichées sur la page publique Contact.
                </p>
              </div>
              <Link
                to="/contact"
                className="h-9 px-3.5 rounded-full bg-[#f2f3f5] hover:bg-[#e7e9ed] dark:bg-[#252529] dark:hover:bg-[#313137] text-xs font-semibold text-[#202020] dark:text-[#f5f5f7] inline-flex items-center gap-1.5 transition-colors self-start sm:self-auto"
              >
                <span>Voir la page Contact</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            <form onSubmit={handleSaveContact} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5">
                  Titre principal
                </label>
                <input
                  type="text"
                  required
                  value={contactForm.headline}
                  onChange={(e) =>
                    setContactForm({ ...contactForm, headline: e.target.value })
                  }
                  className="w-full h-11 rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] px-4 text-sm text-[#202020] dark:text-[#f5f5f7] focus:outline-none focus:ring-2 focus:ring-[#202020]/20 dark:focus:ring-[#c9f158]/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5">
                  Texte d’introduction
                </label>
                <textarea
                  rows={2}
                  value={contactForm.intro}
                  onChange={(e) =>
                    setContactForm({ ...contactForm, intro: e.target.value })
                  }
                  className="w-full rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3 text-sm text-[#202020] dark:text-[#f5f5f7] focus:outline-none focus:ring-2 focus:ring-[#202020]/20 dark:focus:ring-[#c9f158]/30 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5">
                    Adresse e-mail officielle
                  </label>
                  <input
                    type="email"
                    required
                    value={contactForm.email}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, email: e.target.value })
                    }
                    className="w-full h-11 rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] px-4 text-sm text-[#202020] dark:text-[#f5f5f7] focus:outline-none focus:ring-2 focus:ring-[#202020]/20 dark:focus:ring-[#c9f158]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5">
                    Délai de réponse affiché
                  </label>
                  <input
                    type="text"
                    value={contactForm.responseTime}
                    onChange={(e) =>
                      setContactForm({
                        ...contactForm,
                        responseTime: e.target.value,
                      })
                    }
                    className="w-full h-11 rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] px-4 text-sm text-[#202020] dark:text-[#f5f5f7] focus:outline-none focus:ring-2 focus:ring-[#202020]/20 dark:focus:ring-[#c9f158]/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <PhoneInput
                  label="Numéro de téléphone"
                  value={contactForm.phone}
                  onChange={(phone) =>
                    setContactForm({ ...contactForm, phone })
                  }
                  required
                />
                <PhoneInput
                  label="Numéro WhatsApp"
                  value={contactForm.whatsapp}
                  onChange={(whatsapp) =>
                    setContactForm({ ...contactForm, whatsapp })
                  }
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5">
                    Adresse physique
                  </label>
                  <input
                    type="text"
                    value={contactForm.address}
                    onChange={(e) =>
                      setContactForm({
                        ...contactForm,
                        address: e.target.value,
                      })
                    }
                    className="w-full h-11 rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] px-4 text-sm text-[#202020] dark:text-[#f5f5f7] focus:outline-none focus:ring-2 focus:ring-[#202020]/20 dark:focus:ring-[#c9f158]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5">
                    Horaires d’ouverture
                  </label>
                  <input
                    type="text"
                    value={contactForm.hours}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, hours: e.target.value })
                    }
                    className="w-full h-11 rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] px-4 text-sm text-[#202020] dark:text-[#f5f5f7] focus:outline-none focus:ring-2 focus:ring-[#202020]/20 dark:focus:ring-[#c9f158]/30"
                  />
                </div>
              </div>

              <div className="pt-1 flex justify-end">
                <ActionButton type="submit" size="md">
                  <Save className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
                  <span>Enregistrer les coordonnées</span>
                </ActionButton>
              </div>
            </form>
          </SurfaceCard>

          <SurfaceCard tone="white" padding="md" className="space-y-3">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-[#202020] dark:text-[#f5f5f7]" />
              <h3 className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7]">
                Messages reçus ({state.contactMessages.length})
              </h3>
            </div>

            {state.contactMessages.length === 0 ? (
              <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-3">
                Aucun message envoyé depuis le formulaire Contact pour le
                moment.
              </p>
            ) : (
              <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
                {state.contactMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="py-3 first:pt-0 last:pb-0 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7]">
                        {msg.subject}
                      </p>
                      <span className="text-[11px] text-[#202020]/45 dark:text-[#f5f5f7]/45">
                        {formatShortDate(msg.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-[#202020]/60 dark:text-[#f5f5f7]/60">
                      De{' '}
                      <strong className="text-[#202020] dark:text-[#f5f5f7]">
                        {msg.name}
                      </strong>{' '}
                      ({msg.email}
                      {msg.phone ? ` · ${msg.phone}` : ''})
                    </p>
                    <p className="text-xs text-[#202020]/80 dark:text-[#f5f5f7]/80 bg-[#f2f3f5] dark:bg-[#252529] rounded-2xl p-3 mt-1.5">
                      {msg.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </SurfaceCard>
        </div>
      ) : (
        <form onSubmit={handleSaveAbout} className="space-y-4 sm:space-y-5">
          <SurfaceCard tone="white" padding="lg" className="space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-1">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#202020] dark:text-[#f5f5f7]">
                  Paramètres À propos
                </h2>
                <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60 mt-0.5">
                  Éditez les sections affichées sur la page publique À propos.
                </p>
              </div>
              <Link
                to="/about"
                className="h-9 px-3.5 rounded-full bg-[#f2f3f5] hover:bg-[#e7e9ed] dark:bg-[#252529] dark:hover:bg-[#313137] text-xs font-semibold text-[#202020] dark:text-[#f5f5f7] inline-flex items-center gap-1.5 transition-colors self-start sm:self-auto"
              >
                <span>Voir la page À propos</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5">
                Titre principal
              </label>
              <input
                type="text"
                required
                value={aboutForm.headline}
                onChange={(e) =>
                  setAboutForm({ ...aboutForm, headline: e.target.value })
                }
                className="w-full h-11 rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] px-4 text-sm text-[#202020] dark:text-[#f5f5f7] focus:outline-none focus:ring-2 focus:ring-[#202020]/20 dark:focus:ring-[#c9f158]/30"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5">
                Sous-titre
              </label>
              <textarea
                rows={2}
                value={aboutForm.subtitle}
                onChange={(e) =>
                  setAboutForm({ ...aboutForm, subtitle: e.target.value })
                }
                className="w-full rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3 text-sm text-[#202020] dark:text-[#f5f5f7] focus:outline-none focus:ring-2 focus:ring-[#202020]/20 dark:focus:ring-[#c9f158]/30 resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5">
                Notre mission
              </label>
              <textarea
                rows={3}
                required
                value={aboutForm.mission}
                onChange={(e) =>
                  setAboutForm({ ...aboutForm, mission: e.target.value })
                }
                className="w-full rounded-2xl bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3 text-sm text-[#202020] dark:text-[#f5f5f7] focus:outline-none focus:ring-2 focus:ring-[#202020]/20 dark:focus:ring-[#c9f158]/30 resize-none"
              />
            </div>
          </SurfaceCard>

          <SurfaceCard tone="white" padding="lg" className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
                Chiffres clés ({aboutForm.stats.length})
              </h3>
              <ActionButton
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setAboutForm((prev) => ({
                    ...prev,
                    stats: [
                      ...prev.stats,
                      {
                        id: `stat-${generateUuid().slice(0, 6)}`,
                        value: '',
                        label: '',
                      },
                    ],
                  }))
                }
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter</span>
              </ActionButton>
            </div>

            <div className="space-y-2.5">
              {aboutForm.stats.map((stat) => (
                <div
                  key={stat.id}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-[#f2f3f5] dark:bg-[#252529] rounded-2xl p-2.5"
                >
                  <input
                    type="text"
                    required
                    value={stat.value}
                    onChange={(e) =>
                      setAboutForm((prev) => ({
                        ...prev,
                        stats: prev.stats.map((s) =>
                          s.id === stat.id ? { ...s, value: e.target.value } : s
                        ),
                      }))
                    }
                    placeholder="Ex. 100 %"
                    className="sm:col-span-4 h-10 rounded-xl bg-white dark:bg-[#1c1c1f] px-3 text-sm font-bold text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={stat.label}
                    onChange={(e) =>
                      setAboutForm((prev) => ({
                        ...prev,
                        stats: prev.stats.map((s) =>
                          s.id === stat.id ? { ...s, label: e.target.value } : s
                        ),
                      }))
                    }
                    placeholder="Libellé"
                    className="sm:col-span-7 h-10 rounded-xl bg-white dark:bg-[#1c1c1f] px-3 text-sm text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
                  />
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        setAboutForm((prev) => ({
                          ...prev,
                          stats: prev.stats.filter((s) => s.id !== stat.id),
                        }))
                      }
                      aria-label="Supprimer ce chiffre clé"
                      className="w-9 h-9 rounded-xl bg-white dark:bg-[#1c1c1f] text-[#202020]/60 hover:text-red-600 flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </SurfaceCard>

          <SurfaceCard tone="white" padding="lg" className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
                Valeurs & Engagements ({aboutForm.values.length})
              </h3>
              <ActionButton
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setAboutForm((prev) => ({
                    ...prev,
                    values: [
                      ...prev.values,
                      {
                        id: `val-${generateUuid().slice(0, 6)}`,
                        title: '',
                        description: '',
                      },
                    ],
                  }))
                }
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Ajouter</span>
              </ActionButton>
            </div>

            <div className="space-y-2.5">
              {aboutForm.values.map((val, idx) => (
                <div
                  key={val.id}
                  className="bg-[#f2f3f5] dark:bg-[#252529] rounded-2xl p-3 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-white dark:bg-[#1c1c1f] text-[11px] font-bold text-[#202020] dark:text-[#c9f158] flex items-center justify-center shrink-0 tabular-nums">
                      0{idx + 1}
                    </span>
                    <input
                      type="text"
                      required
                      value={val.title}
                      onChange={(e) =>
                        setAboutForm((prev) => ({
                          ...prev,
                          values: prev.values.map((v) =>
                            v.id === val.id
                              ? { ...v, title: e.target.value }
                              : v
                          ),
                        }))
                      }
                      placeholder="Titre de la valeur"
                      className="flex-1 h-10 rounded-xl bg-white dark:bg-[#1c1c1f] px-3 text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setAboutForm((prev) => ({
                          ...prev,
                          values: prev.values.filter((v) => v.id !== val.id),
                        }))
                      }
                      aria-label="Supprimer cette valeur"
                      className="w-9 h-9 rounded-xl bg-white dark:bg-[#1c1c1f] text-[#202020]/60 hover:text-red-600 flex items-center justify-center shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={val.description}
                    onChange={(e) =>
                      setAboutForm((prev) => ({
                        ...prev,
                        values: prev.values.map((v) =>
                          v.id === val.id
                            ? { ...v, description: e.target.value }
                            : v
                        ),
                      }))
                    }
                    placeholder="Description..."
                    className="w-full rounded-xl bg-white dark:bg-[#1c1c1f] px-3 py-2 text-sm text-[#202020] dark:text-[#f5f5f7] focus:outline-none resize-none"
                  />
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end">
              <ActionButton type="submit" size="md">
                <Save className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
                <span>Enregistrer la page À propos</span>
              </ActionButton>
            </div>
          </SurfaceCard>
        </form>
      )}
    </div>
  );
};
