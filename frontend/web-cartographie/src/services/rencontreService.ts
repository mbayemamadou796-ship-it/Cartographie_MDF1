import { Rencontre, RencontreStatut, RencontreResponse, RencontreParticipation, RencontreDureePresence, Member, CustomZone, AppUser } from '@shared/types';

export const LOCAL_STORAGE_RENCONTRES_KEY = 'mbok_de_france_rencontres_v1';
export const LOCAL_STORAGE_RESPONSES_KEY = 'mbok_de_france_rencontre_responses_v1';
const RENCONTRES_INITIALIZED_KEY = 'mbok_de_france_rencontres_initialized_v1';
const RENCONTRES_DELETED_IDS_KEY = 'mbok_de_france_rencontres_deleted_v1';
const RESPONSES_INITIALIZED_KEY = 'mbok_de_france_rencontre_responses_initialized_v1';
const RESPONSES_DELETED_IDS_KEY = 'mbok_de_france_rencontre_responses_deleted_v1';
const LOCAL_STORAGE_ZONES_KEY = 'mbok_de_france_custom_zones_v1';
const LOCAL_STORAGE_USERS_KEY = 'mbok_de_france_users_v1';

export const INITIAL_RENCONTRES: Rencontre[] = [
  {
    id: 'rencontre-2026',
    nom: 'Rencontre MDF 2026',
    annee: 2026,
    description: "Grande rencontre annuelle nationale des membres et sympathisants de l'association Mbok de France (MDF). Un moment privilégié de fraternité, d'échanges, d'ateliers et de partage.",
    messageAccueil: `السلام عليكم ورحمة الله وبركاته

Nous avons le plaisir de vous annoncer que la rencontre MDF 2026 se tiendra du 25 au 27 décembre à Toulouse.

Afin de bien préparer l'événement, nous vous invitons à répondre à ce formulaire.

Votre réponse nous permettra d'organiser au mieux la rencontre et d'anticiper les besoins logistiques.`,
    dateDebut: '2026-12-25',
    dateFin: '2026-12-27',
    dateAffichage: 'Du 25 au 27 décembre 2026',
    lieu: 'Toulouse',
    adresse: '424 Montgay, 31560 Nailloux, Toulouse',
    dateLimite: '2026-12-31',
    dateLimiteAffichage: '31 décembre 2026',
    statut: 'SONDAGE_OUVERT',
    isDefault: true,
    bureauNotes: "Objectif de 150 participants. Coordination logistique avec l'antenne Occitanie et les référents régionaux.",
    createdAt: '2026-08-01T10:00:00Z',
    updatedAt: '2026-08-20T14:30:00Z'
  },
  {
    id: 'rencontre-2025',
    nom: 'Rencontre MDF 2025',
    annee: 2025,
    description: 'Rencontre annuelle MDF 2025 organisée à Rennes (Bretagne). Bilan moral, assemblée générale et ateliers de cohésion.',
    messageAccueil: 'Rencontre annuelle tenue avec succès à Rennes du 26 au 28 décembre 2025.',
    dateDebut: '2025-12-26',
    dateFin: '2025-12-28',
    dateAffichage: 'Du 26 au 28 décembre 2025',
    lieu: 'Rennes',
    adresse: 'Espace Associatif & Culturel, 35000 Rennes',
    dateLimite: '2025-11-30',
    dateLimiteAffichage: '30 novembre 2025',
    statut: 'TERMINEE',
    isDefault: false,
    createdAt: '2025-08-01T10:00:00Z',
    updatedAt: '2025-12-29T18:00:00Z'
  }
];

export const INITIAL_RESPONSES: RencontreResponse[] = [
  {
    id: 'resp-001',
    rencontreId: 'rencontre-2026',
    memberId: 'mdf-001',
    nom: 'Diallo',
    prenom: 'Aïssatou',
    email: 'aissatou.diallo@mdf-france.org',
    telephone: '01 48 20 12 34',
    zone: 'Île-de-France',
    referentName: 'Aïssatou Diallo',
    ville: 'Saint-Denis',
    participation: 'OUI',
    dureePresence: 'TROIS_JOURS',
    aideOrganisation: true,
    domainesAide: ['Accueil', 'Logistique'],
    autrePrecision: '',
    remarques: "Je coordonnerai le groupe Île-de-France pour le départ groupé en train/covoiturage.",
    dateReponse: '2026-08-10T14:22:00Z',
    createdAt: '2026-08-10T14:22:00Z'
  },
  {
    id: 'resp-002',
    rencontreId: 'rencontre-2026',
    memberId: 'mdf-002',
    nom: 'Martin',
    prenom: 'Camille',
    email: 'camille.martin@mdf-france.org',
    telephone: '01 40 25 80 00',
    zone: 'Île-de-France',
    referentName: 'Aïssatou Diallo',
    ville: 'Paris',
    participation: 'OUI',
    dureePresence: 'WEEK_END',
    aideOrganisation: true,
    domainesAide: ['Accueil', 'Autre'],
    autrePrecision: 'Assistance médicale de premiers secours si besoin',
    remarques: 'Présente samedi matin à dimanche fin d’après-midi.',
    dateReponse: '2026-08-11T09:15:00Z',
    createdAt: '2026-08-11T09:15:00Z'
  },
  {
    id: 'resp-003',
    rencontreId: 'rencontre-2026',
    memberId: 'mdf-010',
    nom: 'Mbaye',
    prenom: 'Modou',
    email: 'modou.mbaye@mbokdefrance.org',
    telephone: '02 99 12 34 56',
    zone: 'Bretagne',
    referentName: 'Modou Mbaye',
    ville: 'Rennes',
    participation: 'OUI',
    dureePresence: 'TROIS_JOURS',
    aideOrganisation: true,
    domainesAide: ['Logistique', 'Transport', 'Installation / rangement'],
    autrePrecision: '',
    remarques: 'Départ en minibus depuis Rennes avec 8 places disponibles.',
    dateReponse: '2026-08-12T11:45:00Z',
    createdAt: '2026-08-12T11:45:00Z'
  },
  {
    id: 'resp-004',
    rencontreId: 'rencontre-2026',
    memberId: 'mdf-003',
    nom: 'Benali',
    prenom: 'Karim',
    email: 'karim.benali@mdf-france.org',
    telephone: '04 91 23 45 67',
    zone: "Provence-Alpes-Côte d'Azur",
    referentName: 'Bureau Central',
    ville: 'Marseille',
    participation: 'OUI',
    dureePresence: 'TROIS_JOURS',
    aideOrganisation: true,
    domainesAide: ['Communication', 'Accueil'],
    autrePrecision: '',
    remarques: 'Disponible pour animer les ateliers thématiques et prises de vue photo.',
    dateReponse: '2026-08-13T16:10:00Z',
    createdAt: '2026-08-13T16:10:00Z'
  },
  {
    id: 'resp-005',
    rencontreId: 'rencontre-2026',
    memberId: 'mdf-005',
    nom: 'Traoré',
    prenom: 'Fatou',
    email: 'fatou.traore@mdf-france.org',
    telephone: '05 61 22 33 44',
    zone: 'Occitanie',
    referentName: 'Bureau Central',
    ville: 'Toulouse',
    participation: 'OUI',
    dureePresence: 'TROIS_JOURS',
    aideOrganisation: true,
    domainesAide: ['Cuisine / repas', 'Installation / rangement', 'Accueil'],
    autrePrecision: 'Coordination locale sur Nailloux / Toulouse',
    remarques: 'Sur place à Toulouse, disponible dès la veille pour préparer la salle.',
    dateReponse: '2026-08-14T08:30:00Z',
    createdAt: '2026-08-14T08:30:00Z'
  },
  {
    id: 'resp-006',
    rencontreId: 'rencontre-2026',
    memberId: 'mdf-006',
    nom: 'Bernard',
    prenom: 'Julien',
    email: 'julien.bernard@mdf-france.org',
    telephone: '03 20 55 66 77',
    zone: 'Hauts-de-France',
    referentName: 'Bureau Central',
    ville: 'Lille',
    participation: 'OUI',
    dureePresence: 'WEEK_END',
    aideOrganisation: false,
    remarques: 'Arrivée samedi 9h en TGV.',
    dateReponse: '2026-08-15T18:00:00Z',
    createdAt: '2026-08-15T18:00:00Z'
  },
  {
    id: 'resp-007',
    rencontreId: 'rencontre-2026',
    memberId: 'mdf-004',
    nom: 'Nguyen',
    prenom: 'Thi Minh',
    email: 'thi.nguyen@mdf-france.org',
    telephone: '04 72 34 56 78',
    zone: 'Auvergne-Rhône-Alpes',
    referentName: 'Bureau Central',
    ville: 'Lyon',
    participation: 'INCERTAIN',
    aideOrganisation: false,
    remarques: 'En attente de confirmation de mon planning de garde professionnelle.',
    dateReponse: '2026-08-16T12:20:00Z',
    createdAt: '2026-08-16T12:20:00Z'
  },
  {
    id: 'resp-008',
    rencontreId: 'rencontre-2026',
    memberId: 'mdf-007',
    nom: 'Kone',
    prenom: 'Moussa',
    email: 'moussa.kone@mdf-france.org',
    telephone: '03 88 11 22 33',
    zone: 'Grand Est',
    referentName: 'Bureau Central',
    ville: 'Strasbourg',
    participation: 'NON',
    aideOrganisation: false,
    remarques: 'Malheureusement en voyage familial à cette période.',
    dateReponse: '2026-08-17T19:40:00Z',
    createdAt: '2026-08-17T19:40:00Z'
  },
  {
    id: 'resp-009',
    rencontreId: 'rencontre-2026',
    memberId: 'mdf-011',
    nom: 'Sow',
    prenom: 'Abdoulaye',
    email: 'abdoulaye.sow@mdf-france.org',
    telephone: '06 12 34 56 78',
    zone: 'Île-de-France',
    referentName: 'Aïssatou Diallo',
    ville: 'Montreuil',
    participation: 'OUI',
    dureePresence: 'TROIS_JOURS',
    aideOrganisation: true,
    domainesAide: ['Logistique', 'Cuisine / repas'],
    autrePrecision: '',
    remarques: 'Prêt à aider pour la restauration.',
    dateReponse: '2026-08-18T10:05:00Z',
    createdAt: '2026-08-18T10:05:00Z'
  },
  {
    id: 'resp-010',
    rencontreId: 'rencontre-2026',
    memberId: 'mdf-012',
    nom: 'Camara',
    prenom: 'Mariama',
    email: 'mariama.camara@mdf-france.org',
    telephone: '07 89 01 23 45',
    zone: 'Île-de-France',
    referentName: 'Aïssatou Diallo',
    ville: 'Créteil',
    participation: 'OUI',
    dureePresence: 'WEEK_END',
    aideOrganisation: true,
    domainesAide: ['Accueil', 'Communication'],
    autrePrecision: '',
    remarques: 'Je peux tenir le stand d’accueil et distribuer les badges.',
    dateReponse: '2026-08-19T15:30:00Z',
    createdAt: '2026-08-19T15:30:00Z'
  },
  {
    id: 'resp-011',
    rencontreId: 'rencontre-2026',
    memberId: 'mdf-013',
    nom: 'Diouf',
    prenom: 'Cheikh',
    email: 'cheikh.diouf@mdf-france.org',
    telephone: '06 55 44 33 22',
    zone: 'Occitanie',
    referentName: 'Bureau Central',
    ville: 'Montpellier',
    participation: 'OUI',
    dureePresence: 'TROIS_JOURS',
    aideOrganisation: true,
    domainesAide: ['Transport', 'Logistique'],
    autrePrecision: 'Covoiturage depuis Montpellier',
    remarques: '3 places disponibles dans ma voiture au départ de Montpellier.',
    dateReponse: '2026-08-20T17:15:00Z',
    createdAt: '2026-08-20T17:15:00Z'
  },
  {
    id: 'resp-012',
    rencontreId: 'rencontre-2026',
    memberId: 'mdf-014',
    nom: 'Ba',
    prenom: 'Ousmane',
    email: 'ousmane.ba@mdf-france.org',
    telephone: '06 77 88 99 00',
    zone: 'Bretagne',
    referentName: 'Modou Mbaye',
    ville: 'Brest',
    participation: 'OUI',
    dureePresence: 'TROIS_JOURS',
    aideOrganisation: true,
    domainesAide: ['Transport', 'Installation / rangement'],
    remarques: 'Je voyage avec l’équipe Bretagne.',
    dateReponse: '2026-08-21T11:00:00Z',
    createdAt: '2026-08-21T11:00:00Z'
  },
  {
    id: 'resp-013',
    rencontreId: 'rencontre-2026',
    memberId: 'mdf-015',
    nom: 'Gueye',
    prenom: 'Ibrahima',
    email: 'ibrahima.gueye@mdf-france.org',
    telephone: '06 22 11 00 33',
    zone: 'Nouvelle-Aquitaine',
    referentName: 'Bureau Central',
    ville: 'Bordeaux',
    participation: 'OUI',
    dureePresence: 'WEEK_END',
    aideOrganisation: false,
    remarques: 'Présent avec grand plaisir !',
    dateReponse: '2026-08-22T14:40:00Z',
    createdAt: '2026-08-22T14:40:00Z'
  },
  {
    id: 'resp-014',
    rencontreId: 'rencontre-2026',
    memberId: 'mdf-016',
    nom: 'Fall',
    prenom: 'Aminata',
    email: 'aminata.fall@mdf-france.org',
    telephone: '07 11 22 33 44',
    zone: 'Île-de-France',
    referentName: 'Aïssatou Diallo',
    ville: 'Cergy',
    participation: 'INCERTAIN',
    aideOrganisation: false,
    remarques: 'Validation en cours avec mon employeur.',
    dateReponse: '2026-08-23T09:20:00Z',
    createdAt: '2026-08-23T09:20:00Z'
  }
];

// Channel for cross-tab and cross-iframe sync
const SYNC_CHANNEL_NAME = 'mdf_rencontres_sync_v1';
let syncChannel: BroadcastChannel | null = null;
try {
  if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    syncChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
  }
} catch (e) {
  // Graceful fallback
}

export class RencontreService {
  /**
   * Lit les zones personnalisées configurées dans l'application
   */
  private static readStoredZones(): CustomZone[] {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_ZONES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  }

  /**
   * Lit les utilisateurs (et référents) configurés par le super admin
   */
  private static readStoredUsers(): AppUser[] {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_USERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  }

  /**
   * Résout automatiquement le nom du référent attribué à une zone géographique
   * à partir de la configuration des utilisateurs/référents et des zones par le super admin.
   */
  static resolveReferentForZone(
    zoneName?: string,
    customZones?: CustomZone[],
    users?: AppUser[]
  ): string | null {
    const cleanZone = (zoneName || '').trim().toLowerCase();
    if (!cleanZone) return null;

    const zones = customZones && customZones.length > 0 ? customZones : this.readStoredZones();
    const appUsers = users && users.length > 0 ? users : this.readStoredUsers();

    const matchedZone = zones.find((z) => (z.name || '').trim().toLowerCase() === cleanZone);

    // 1. Priorité aux référents actifs configurés dans la gestion des utilisateurs
    if (appUsers.length > 0) {
      const activeReferents = appUsers.filter((u) => u.role === 'referent' && u.active !== false);

      const matchedReferents = activeReferents.filter((u) => {
        if (u.assignedZoneIds && u.assignedZoneIds.length > 0) {
          return matchedZone ? u.assignedZoneIds.includes(matchedZone.id) : false;
        }
        return Boolean(u.region && u.region.trim().toLowerCase() === cleanZone);
      });

      if (matchedReferents.length > 0) {
        const names = matchedReferents
          .map((u) => `${u.prenom || ''} ${u.nom || ''}`.trim() || u.name || u.username)
          .filter(Boolean);
        if (names.length > 0) {
          return Array.from(new Set(names)).join(', ');
        }
      }

      // 2. Sinon vérifier si la zone pointe explicitement vers un utilisateur actif (ex: admin assigné via Zones)
      if (matchedZone?.referentUserId) {
        const explicitUser = appUsers.find(
          (u) => u.id === matchedZone.referentUserId && u.active !== false && (u.role === 'admin' || u.role === 'referent')
        );
        if (explicitUser && explicitUser.role === 'admin') {
          return `${explicitUser.prenom || ''} ${explicitUser.nom || ''}`.trim() || explicitUser.name || explicitUser.username;
        }
      }

      return null;
    }

    // 3. Repli sur le nom enregistré sur la zone si les utilisateurs ne sont pas encore initialisés
    if (matchedZone?.referentName) {
      return matchedZone.referentName;
    }

    return null;
  }
  /**
   * Helper unifié pour synchroniser en temps réel n'importe quelle vue
   */
  static subscribe(callback: () => void): () => void {
    if (typeof window === 'undefined') return () => {};

    const handleSync = () => {
      try {
        callback();
      } catch (err) {
        console.error('Error in Rencontre sync callback:', err);
      }
    };

    window.addEventListener('mdf_rencontres_updated', handleSync);
    window.addEventListener('mdf_rencontre_responses_updated', handleSync);
    window.addEventListener('storage', handleSync);

    if (syncChannel) {
      syncChannel.onmessage = handleSync;
    }

    return () => {
      window.removeEventListener('mdf_rencontres_updated', handleSync);
      window.removeEventListener('mdf_rencontre_responses_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }

  /**
   * Émet les événements de synchronisation locaux et distants
   */
  private static notifySync(type: 'rencontres' | 'responses'): void {
    if (typeof window === 'undefined') return;
    try {
      if (type === 'rencontres') {
        window.dispatchEvent(new CustomEvent('mdf_rencontres_updated'));
      } else {
        window.dispatchEvent(new CustomEvent('mdf_rencontre_responses_updated'));
      }

      if (syncChannel) {
        syncChannel.postMessage({ type, timestamp: Date.now() });
      }
    } catch (e) {
      console.warn('Sync notification warning:', e);
    }
  }

  private static getDeletedSet(key: string): Set<string> {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return new Set(parsed);
      }
    } catch {}
    return new Set();
  }

  private static markDeletedIds(key: string, ids: string[]): void {
    if (ids.length === 0) return;
    try {
      const set = this.getDeletedSet(key);
      ids.forEach((id) => set.add(id));
      localStorage.setItem(key, JSON.stringify(Array.from(set).slice(-500)));
    } catch {}
  }

  static formatDateFr(isoDate?: string): string {
    if (!isoDate) return '';
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
    if (!match) return isoDate;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    if (Number.isNaN(date.getTime())) return isoDate;
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  static getEffectiveStatus(rencontre: Rencontre): RencontreStatut {
    return rencontre.statut;
  }

  static isSurveyClosed(rencontre: Rencontre): boolean {
    return rencontre.statut !== 'SONDAGE_OUVERT';
  }

  static getStatusLabel(rencontreOrStatut: Rencontre | RencontreStatut): string {
    const statut = typeof rencontreOrStatut === 'string'
      ? rencontreOrStatut
      : rencontreOrStatut.statut;

    switch (statut) {
      case 'SONDAGE_OUVERT':
        return 'Sondage ouvert';
      case 'SONDAGE_FERME':
        return 'Sondage fermé';
      case 'ARCHIVEE':
        return 'Archivé';
      case 'PREPARATION':
        return 'En préparation';
      case 'TERMINEE':
        return 'Terminée';
      case 'BROUILLON':
        return 'Brouillon';
      default:
        return statut;
    }
  }

  /**
   * Récupère la liste de toutes les rencontres
   */
  static getRencontres(): Rencontre[] {
    const deletedIds = this.getDeletedSet(RENCONTRES_DELETED_IDS_KEY);
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_RENCONTRES_KEY);
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const list: Rencontre[] = parsed.filter((r) => r && !deletedIds.has(r.id));
          const r2026 = list.find(r => r.id === 'rencontre-2026');
          if (r2026 && (!r2026.messageAccueil || r2026.messageAccueil.includes('Assalamou'))) {
            r2026.messageAccueil = INITIAL_RENCONTRES[0].messageAccueil;
            this.saveRencontres(list);
          }
          return list;
        }
      }
      if (localStorage.getItem(RENCONTRES_INITIALIZED_KEY) === 'true') {
        return [];
      }
    } catch (e) {
      console.error('Erreur lecture rencontres:', e);
    }
    if (localStorage.getItem(RENCONTRES_INITIALIZED_KEY) === 'true') {
      return [];
    }
    const seeded = INITIAL_RENCONTRES.filter((r) => !deletedIds.has(r.id));
    this.saveRencontres(seeded);
    return seeded;
  }

  /**
   * Sauvegarde la liste des rencontres
   */
  static saveRencontres(rencontres: Rencontre[]): void {
    try {
      const deletedIds = this.getDeletedSet(RENCONTRES_DELETED_IDS_KEY);
      const cleaned = rencontres.filter((r) => r && !deletedIds.has(r.id));
      localStorage.setItem(LOCAL_STORAGE_RENCONTRES_KEY, JSON.stringify(cleaned));
      localStorage.setItem(RENCONTRES_INITIALIZED_KEY, 'true');
      this.notifySync('rencontres');
    } catch (e) {
      console.error('Erreur sauvegarde rencontres:', e);
    }
  }

  /**
   * Récupère la rencontre active par défaut (ex: Rencontre 2026)
   */
  static getActiveRencontre(): Rencontre | null {
    const list = this.getRencontres();
    if (list.length === 0) return null;
    const active = list.find(r => r.isDefault && !this.isSurveyClosed(r))
      || list.find(r => !this.isSurveyClosed(r))
      || list.find(r => r.isDefault && r.statut !== 'ARCHIVEE')
      || list.find(r => r.isDefault)
      || list.find(r => r.id === 'rencontre-2026')
      || list.find(r => r.annee === 2026)
      || list.find(r => r.statut !== 'ARCHIVEE')
      || list[0];
    return active || null;
  }

  /**
   * Récupère une rencontre par son identifiant
   */
  static getRencontreById(id: string): Rencontre | undefined {
    return this.getRencontres().find(r => r.id === id);
  }

  /**
   * Crée ou met à jour une rencontre
   */
  static saveRencontre(rencontre: Rencontre): Rencontre[] {
    const list = this.getRencontres();
    const index = list.findIndex(r => r.id === rencontre.id);
    const normalized: Rencontre = {
      ...rencontre,
      dateLimiteAffichage: rencontre.dateLimiteAffichage?.trim() || this.formatDateFr(rencontre.dateLimite)
    };
    let updated: Rencontre[];

    if (index >= 0) {
      updated = [...list];
      updated[index] = { ...normalized, updatedAt: new Date().toISOString() };
    } else {
      updated = [normalized, ...list];
    }

    if (normalized.isDefault) {
      updated = updated.map(r => r.id === normalized.id ? r : { ...r, isDefault: false });
    }

    this.saveRencontres(updated);
    return updated;
  }

  /**
   * Action rapide Bureau : laisser ouvert, fermer ou archiver le sondage d'une rencontre
   */
  static setSurveyState(
    rencontreId: string,
    action: 'OPEN' | 'CLOSE' | 'ARCHIVE'
  ): Rencontre[] {
    const list = this.getRencontres();
    const target = list.find((r) => r.id === rencontreId);
    if (!target) return list;

    const now = new Date().toISOString();
    const nextStatus: RencontreStatut =
      action === 'OPEN'
        ? 'SONDAGE_OUVERT'
        : action === 'CLOSE'
        ? 'SONDAGE_FERME'
        : 'ARCHIVEE';

    const updated = list.map((r) =>
      r.id === rencontreId
        ? { ...r, statut: nextStatus, updatedAt: now }
        : r
    );
    this.saveRencontres(updated);
    return updated;
  }

  /**
   * Supprime définitivement une rencontre et toutes ses réponses associées
   */
  static deleteRencontre(id: string): Rencontre[] {
    this.markDeletedIds(RENCONTRES_DELETED_IDS_KEY, [id]);
    const list = this.getRencontres().filter(r => r.id !== id);
    this.saveRencontres(list);

    // Cascade delete all associated responses permanently
    const allResponses = this.getResponses();
    const removedResponseIds = allResponses.filter((r) => r.rencontreId === id).map((r) => r.id);
    this.markDeletedIds(RESPONSES_DELETED_IDS_KEY, removedResponseIds);
    const remainingResponses = allResponses.filter((r) => r.rencontreId !== id);
    this.saveResponses(remainingResponses);

    // Purge saved participant pointer for this rencontre
    try {
      const raw = localStorage.getItem(this.MY_RESPONSE_STORAGE_KEY);
      if (raw) {
        const map: Record<string, string> = JSON.parse(raw);
        if (map && id in map) {
          delete map[id];
          localStorage.setItem(this.MY_RESPONSE_STORAGE_KEY, JSON.stringify(map));
        }
      }
    } catch {}

    return list;
  }

  /**
   * Récupère les réponses à un sondage
   */
  static getResponses(rencontreId?: string): RencontreResponse[] {
    const deletedIds = this.getDeletedSet(RESPONSES_DELETED_IDS_KEY);
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_RESPONSES_KEY);
      let responses: RencontreResponse[];
      if (saved !== null) {
        const parsed = JSON.parse(saved);
        responses = Array.isArray(parsed) ? parsed.filter((r) => r && !deletedIds.has(r.id)) : [];
      } else if (localStorage.getItem(RESPONSES_INITIALIZED_KEY) === 'true') {
        responses = [];
      } else {
        responses = INITIAL_RESPONSES.filter((r) => !deletedIds.has(r.id));
        this.saveResponses(responses);
      }

      if (rencontreId) {
        return responses.filter(r => r.rencontreId === rencontreId);
      }
      return responses;
    } catch (e) {
      console.error('Erreur lecture réponses:', e);
      if (localStorage.getItem(RESPONSES_INITIALIZED_KEY) === 'true') {
        return [];
      }
      const fallback = INITIAL_RESPONSES.filter((r) => !deletedIds.has(r.id));
      return rencontreId ? fallback.filter((r) => r.rencontreId === rencontreId) : fallback;
    }
  }

  /**
   * Sauvegarde les réponses
   */
  static saveResponses(responses: RencontreResponse[]): void {
    try {
      const deletedIds = this.getDeletedSet(RESPONSES_DELETED_IDS_KEY);
      const cleaned = responses.filter((r) => r && !deletedIds.has(r.id));
      localStorage.setItem(LOCAL_STORAGE_RESPONSES_KEY, JSON.stringify(cleaned));
      localStorage.setItem(RESPONSES_INITIALIZED_KEY, 'true');
      this.notifySync('responses');
    } catch (e) {
      console.error('Erreur sauvegarde réponses:', e);
    }
  }

  /**
   * Vérifie si un membre a déjà répondu (Prévention des doublons)
   */
  static checkExistingResponse(rencontreId: string, memberId?: string, email?: string, telephone?: string): RencontreResponse | null {
    const responses = this.getResponses(rencontreId);
    
    // 1. Check by memberId if present
    if (memberId) {
      const found = responses.find(r => r.memberId === memberId);
      if (found) return found;
    }

    // 2. Check by cleaned email
    if (email && email.trim()) {
      const cleanEmail = email.trim().toLowerCase();
      const found = responses.find(r => r.email && r.email.trim().toLowerCase() === cleanEmail);
      if (found) return found;
    }

    // 3. Check by cleaned telephone
    if (telephone && telephone.trim()) {
      const cleanTel = telephone.replace(/\s+/g, '');
      const found = responses.find(r => r.telephone && r.telephone.replace(/\s+/g, '') === cleanTel);
      if (found) return found;
    }

    return null;
  }

  private static readonly MY_RESPONSE_STORAGE_KEY = 'mbok_de_france_my_rencontre_response_v1';

  /**
   * Récupère la réponse mémorisée sur ce navigateur pour une rencontre donnée
   */
  static getMyResponse(rencontreId: string): RencontreResponse | null {
    if (typeof window === 'undefined' || !rencontreId) return null;
    try {
      const raw = localStorage.getItem(this.MY_RESPONSE_STORAGE_KEY);
      if (!raw) return null;
      const map = JSON.parse(raw) as Record<string, string>;
      const savedId = map?.[rencontreId];
      if (!savedId) return null;
      return this.getResponses(rencontreId).find((r) => r.id === savedId) || null;
    } catch {
      return null;
    }
  }

  /**
   * Mémorise l'identifiant de la réponse du participant sur ce navigateur
   */
  static setMyResponseId(rencontreId: string, responseId: string): void {
    if (typeof window === 'undefined' || !rencontreId || !responseId) return;
    try {
      const raw = localStorage.getItem(this.MY_RESPONSE_STORAGE_KEY);
      const map: Record<string, string> = raw ? JSON.parse(raw) : {};
      map[rencontreId] = responseId;
      localStorage.setItem(this.MY_RESPONSE_STORAGE_KEY, JSON.stringify(map));
    } catch {}
  }

  /**
   * Enregistre une nouvelle réponse ou met à jour une réponse existante
   * Retourne un objet de résultat avec validation anti-doublon
   */
  static submitResponse(
    response: Omit<RencontreResponse, 'id' | 'createdAt' | 'dateReponse'> & { id?: string },
    options?: { bypassClosedCheck?: boolean }
  ): { success: boolean; isDuplicate?: boolean; isClosed?: boolean; isUpdated?: boolean; response?: RencontreResponse; error?: string } {
    if (!options?.bypassClosedCheck) {
      const targetRencontre = this.getRencontreById(response.rencontreId);
      if (targetRencontre && this.isSurveyClosed(targetRencontre)) {
        const errorMsg = targetRencontre.statut === 'ARCHIVEE'
          ? 'Ce formulaire de sondage a été archivé par le Bureau et n’accepte plus de réponses.'
          : 'Ce formulaire de sondage est actuellement fermé par le Bureau.';
        return {
          success: false,
          isClosed: true,
          error: errorMsg
        };
      }
    }

    const responses = this.getResponses();

    // Check duplicate if no specific id to edit
    if (!response.id) {
      const existing = this.checkExistingResponse(response.rencontreId, response.memberId, response.email, response.telephone);
      if (existing) {
        return {
          success: false,
          isDuplicate: true,
          response: existing,
          error: `Vous avez déjà répondu au sondage de cette rencontre le ${new Date(existing.dateReponse).toLocaleDateString('fr-FR')}.`
        };
      }
    }

    const now = new Date().toISOString();
    const autoReferent = this.resolveReferentForZone(response.zone) || 'Bureau MDF';
    let savedRecord: RencontreResponse;
    let isUpdated = false;

    if (response.id) {
      // Update existing
      const index = responses.findIndex(r => r.id === response.id);
      if (index >= 0) {
        isUpdated = true;
        savedRecord = {
          ...responses[index],
          ...response,
          referentName: autoReferent,
          updatedAt: now
        } as RencontreResponse;
        responses[index] = savedRecord;
      } else {
        savedRecord = {
          ...response,
          referentName: autoReferent,
          id: response.id,
          createdAt: now,
          dateReponse: now
        } as RencontreResponse;
        responses.unshift(savedRecord);
      }
    } else {
      // Create new
      savedRecord = {
        ...response,
        referentName: autoReferent,
        id: `resp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        createdAt: now,
        dateReponse: now
      } as RencontreResponse;
      responses.unshift(savedRecord);
    }

    this.saveResponses(responses);
    return { success: true, isUpdated, response: savedRecord };
  }

  /**
   * Supprime définitivement une réponse
   */
  static deleteResponse(id: string): RencontreResponse[] {
    this.markDeletedIds(RESPONSES_DELETED_IDS_KEY, [id]);
    const list = this.getResponses().filter(r => r.id !== id);
    this.saveResponses(list);

    try {
      const raw = localStorage.getItem(this.MY_RESPONSE_STORAGE_KEY);
      if (raw) {
        const map: Record<string, string> = JSON.parse(raw);
        let changed = false;
        Object.keys(map).forEach((k) => {
          if (map[k] === id) {
            delete map[k];
            changed = true;
          }
        });
        if (changed) {
          localStorage.setItem(this.MY_RESPONSE_STORAGE_KEY, JSON.stringify(map));
        }
      }
    } catch {}

    return list;
  }

  /**
   * Nombre de réponses pour la rencontre active
   */
  static getActiveRencontreResponsesCount(): number {
    const active = this.getActiveRencontre();
    if (!active) return 0;
    return this.getResponses(active.id).length;
  }

  /**
   * Calcule les indicateurs statistiques pour une rencontre
   */
  static getRencontreStats(rencontreId: string, customZones?: CustomZone[], users?: AppUser[]) {
    const responses = this.getResponses(rencontreId);
    const total = responses.length;

    const ouiList = responses.filter(r => r.participation === 'OUI');
    const nonList = responses.filter(r => r.participation === 'NON');
    const incertainList = responses.filter(r => r.participation === 'INCERTAIN');

    const ouiCount = ouiList.length;
    const nonCount = nonList.length;
    const incertainCount = incertainList.length;

    const troisJoursCount = ouiList.filter(r => r.dureePresence === 'TROIS_JOURS').length;
    const weekendCount = ouiList.filter(r => r.dureePresence === 'WEEK_END').length;

    const aideVolontaires = responses.filter(r => r.aideOrganisation);
    const aideCount = aideVolontaires.length;

    // Répartition par zone
    const zoneMap: Record<string, { total: number; participants: number; aide: number }> = {};
    responses.forEach(r => {
      const z = r.zone || 'Non renseignée';
      if (!zoneMap[z]) {
        zoneMap[z] = { total: 0, participants: 0, aide: 0 };
      }
      zoneMap[z].total += 1;
      if (r.participation === 'OUI') {
        zoneMap[z].participants += 1;
      }
      if (r.aideOrganisation) {
        zoneMap[z].aide += 1;
      }
    });

    const zoneStats = Object.entries(zoneMap)
      .map(([zone, data]) => ({ zone, ...data }))
      .sort((a, b) => b.participants - a.participants);

    // Répartition par référent (résolution dynamique selon l'attribution super admin)
    const referentMap: Record<string, { referent: string; zone: string; participants: number; aide: number }> = {};
    responses.forEach(r => {
      const ref = this.resolveReferentForZone(r.zone, customZones, users) || 'Aucun référent attribué';
      if (!referentMap[ref]) {
        referentMap[ref] = { referent: ref, zone: r.zone || '', participants: 0, aide: 0 };
      }
      if (r.participation === 'OUI') {
        referentMap[ref].participants += 1;
      }
      if (r.aideOrganisation) {
        referentMap[ref].aide += 1;
      }
    });

    const referentStats = Object.values(referentMap).sort((a, b) => b.participants - a.participants);

    // Répartition par domaine d'aide
    const domaineMap: Record<string, RencontreResponse[]> = {
      'Logistique': [],
      'Transport': [],
      'Installation / rangement': [],
      'Cuisine / repas': [],
      'Accueil': [],
      'Communication': [],
      'Autre': []
    };

    aideVolontaires.forEach(r => {
      if (r.domainesAide && r.domainesAide.length > 0) {
        r.domainesAide.forEach(dom => {
          if (domaineMap[dom]) {
            domaineMap[dom].push(r);
          } else {
            domaineMap[dom] = [r];
          }
        });
      } else if (r.autrePrecision) {
        domaineMap['Autre'].push(r);
      }
    });

    return {
      total,
      ouiCount,
      nonCount,
      incertainCount,
      troisJoursCount,
      weekendCount,
      aideCount,
      participationRate: total > 0 ? Math.round((ouiCount / total) * 100) : 0,
      aideRate: total > 0 ? Math.round((aideCount / total) * 100) : 0,
      zoneStats,
      referentStats,
      domaineMap
    };
  }
}
