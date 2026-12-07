import { UserRole } from '../../types';

export const APP_METADATA = {
  appName: 'MDF Connect',
  associationName: 'Mbok de France',
  tagline: 'Un espace unique pour gérer, coordonner et connecter les membres de Mbok de France.',
  version: '1.0.0 MVP',
  contactEmail: 'contact@mbokdefrance.org'
};

export const MDF_CONNECT_APPS = {
  main: {
    title: 'MDF Connect',
    subtitle: 'Mbok de France',
    slogan: 'Un espace unique pour gérer, coordonner et connecter les membres de Mbok de France.'
  },
  members: {
    title: 'MDF Connect – Espace membres',
    shortLabel: 'Espace membres',
    slogan: 'Refonte, inscription et mise à jour de la base de données des membres de Mbok de France.'
  },
  rencontres: {
    title: 'MDF Connect – Rencontres',
    shortLabel: 'Rencontres',
    slogan: 'Sondages de participation et organisation des rencontres de Mbok de France.'
  }
} as const;

export const ROLE_LABELS: Record<UserRole, { label: string; badgeClass: string; description: string }> = {
  admin: {
    label: 'Administrateur',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    description: 'Accès complet au système, gestion des membres, zones, utilisateurs et paramètres.'
  },
  referent: {
    label: 'Référent Régional',
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-300',
    description: 'Accès restreint à sa zone géographique d’attribution.'
  },
  user: {
    label: 'Utilisateur / Membre',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    description: 'Consultation de l’annuaire et de la carte communautaire.'
  }
};

export const DOMAINES_ETUDE_OPTIONS = [
  'Informatique & Numérique',
  'Droit & Sciences Politiques',
  'Commerce & Management',
  'Santé & Médecine',
  'Ingénierie & Industrie',
  'Enseignement & Recherche',
  'Finance & Comptabilité',
  'Art & Culture',
  'Autre'
];

export const SITUATION_PRO_OPTIONS = [
  'Salarié(e)',
  'Étudiant(e)',
  'Indépendant(e) / Entrepreneur',
  'Cadre / Dirigeant',
  'Recherche d\'emploi',
  'Retraité(e)',
  'Autre'
];
