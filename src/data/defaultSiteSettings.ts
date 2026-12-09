import type { RoundState, SiteSettings } from '../types/round';

export function createDefaultSiteSettings(): SiteSettings {
  return {
    contact: {
      headline: 'Parlons de vos collectes collectives.',
      intro:
        'Une question sur une cagnotte publique, un décaissement Mobile Money ou l’activation d’un compte Responsable ? Notre équipe basée à Kinshasa vous accompagne.',
      email: 'support@round.app',
      phone: '+243 81 900 4400',
      whatsapp: '+243 99 900 4400',
      address:
        'Immeuble Futur Tower, 6e niveau, Boulevard du 30 Juin, Gombe, Kinshasa (RDC)',
      hours: 'Lundi – Samedi · 08h00 à 18h00 (WAT)',
      responseTime: 'Réponse moyenne sous 2 heures ouvrées',
    },
    about: {
      headline:
        'Rendre la cotisation collective simple, vérifiée et transparente.',
      subtitle:
        'Round réunit associations, promotions, collectifs de quartier et citoyens autour d’une plateforme de cagnottes pensée pour le mobile en RDC.',
      mission:
        'Nous remplaçons les tableurs dispersés et les collectes informelles par un cadre clair : consentement explicite avant d’intégrer un groupe, paiements instantanés via M-Pesa, Airtel Money et Orange Money, grand livre immuable et modération humaine avant toute publication publique.',
      values: [
        {
          id: 'val-1',
          title: 'Consentement sans adhésion forcée',
          description:
            'Chaque membre choisit librement d’accepter ou de refuser une invitation avant d’être soumis aux fiches obligatoires d’un groupe.',
        },
        {
          id: 'val-2',
          title: 'Traçabilité financière intégrale',
          description:
            'Chaque crédit Mobile Money et chaque décaissement validé inscrit une écriture horodatée et immuable au Grand Livre.',
        },
        {
          id: 'val-3',
          title: 'Modération humaine des cagnottes',
          description:
            'Les collectes publiques sont vérifiées par nos administrateurs avant publication et repassent en contrôle à chaque modification.',
        },
        {
          id: 'val-4',
          title: 'Respect de la vie privée',
          description:
            'Sur toute fiche publique, les contributeurs peuvent choisir l’anonymat complet pour soutenir une cause en toute discrétion.',
        },
      ],
      stats: [
        {
          id: 'stat-1',
          value: '3 opérateurs',
          label: 'M-Pesa, Airtel & Orange Money',
        },
        {
          id: 'stat-2',
          value: 'USD & CDF',
          label: 'Portefeuilles natifs multi-devises',
        },
        {
          id: 'stat-3',
          value: '100 %',
          label: 'Cagnottes publiques modérées',
        },
        {
          id: 'stat-4',
          value: '2,5 %',
          label: 'Frais transparents tout compris',
        },
      ],
    },
  };
}

export function createEmptyRoundState(): RoundState {
  return {
    currentUserId: null,
    users: [],
    groups: [],
    groupMembers: [],
    sheets: [],
    contributions: [],
    wallets: {},
    ledger: [],
    withdrawals: [],
    notifications: [],
    siteSettings: createDefaultSiteSettings(),
    contactMessages: [],
  };
}
