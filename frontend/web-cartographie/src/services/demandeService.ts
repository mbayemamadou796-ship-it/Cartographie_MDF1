import { DemandeMember, Member } from '../types';
import { isJobSeekingStatus, normalizeCommuneName } from '../../../../shared/utils/frenchCommunes';

const DEMANDES_STORAGE_KEY = 'mbok_de_france_demandes_v1';
const DEMANDES_INITIALIZED_KEY = 'mbok_de_france_demandes_initialized_v1';
const DEMANDES_REMOVED_IDS_KEY = 'mbok_de_france_demandes_removed_v1';
const MY_LAST_DEMANDE_KEY = 'mbok_de_france_my_last_demande_v1';
const MEMBERS_STORAGE_KEY = 'mbok_de_france_members_v1';

export class DemandeService {
  private static getRemovedIds(): Set<string> {
    try {
      const raw = localStorage.getItem(DEMANDES_REMOVED_IDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return new Set(parsed);
      }
    } catch {}
    return new Set();
  }

  private static markRemovedId(id: string): void {
    try {
      const set = this.getRemovedIds();
      set.add(id);
      const arr = Array.from(set).slice(-500);
      localStorage.setItem(DEMANDES_REMOVED_IDS_KEY, JSON.stringify(arr));
    } catch {}
  }

  private static readStoredMembers(): Member[] {
    try {
      const raw = localStorage.getItem(MEMBERS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  }

  private static memberToDemandeSnapshot(m: Member, originalCreatedAt?: string): DemandeMember {
    return {
      id: m.id,
      targetMemberId: m.id,
      type: 'MISE_A_JOUR',
      status: 'VALIDEE',
      createdAt: originalCreatedAt || new Date().toISOString(),
      nom: m.nom,
      prenom: m.prenom,
      email: m.email || '',
      telephone: m.telephone || '',
      adresse: m.adresse,
      codePostal: m.codePostal,
      ville: m.ville || '',
      departement: m.departement,
      region: m.region || m.zone,
      zone: m.zone || m.region,
      pays: m.pays || 'France',
      situationProfessionnelle: m.situationProfessionnelle,
      domaineEtude: m.domaineEtude,
      anneeArriveeFrance: m.anneeArriveeFrance,
      organisation: m.organisation,
      fonction: m.fonction,
      photo: m.photo,
      latitude: m.latitude,
      longitude: m.longitude,
      champsPersonnalises: m.champsPersonnalises || []
    };
  }

  static hasInitialized(): boolean {
    try {
      return (
        localStorage.getItem(DEMANDES_INITIALIZED_KEY) === 'true' ||
        localStorage.getItem(DEMANDES_STORAGE_KEY) !== null
      );
    } catch {
      return false;
    }
  }

  static getDemandes(): DemandeMember[] {
    try {
      const data = localStorage.getItem(DEMANDES_STORAGE_KEY);
      if (!data) return [];
      const parsed = JSON.parse(data);
      if (!Array.isArray(parsed)) return [];
      const removedIds = this.getRemovedIds();
      return parsed.filter((d: DemandeMember) => d && d.status !== 'VALIDEE' && !removedIds.has(d.id));
    } catch (e) {
      console.error("Erreur lors de la lecture des demandes", e);
      return [];
    }
  }

  static saveDemandes(demandes: DemandeMember[]): void {
    try {
      const removedIds = this.getRemovedIds();
      const cleaned = demandes.filter((d) => d && d.status !== 'VALIDEE' && !removedIds.has(d.id));
      localStorage.setItem(DEMANDES_STORAGE_KEY, JSON.stringify(cleaned));
      localStorage.setItem(DEMANDES_INITIALIZED_KEY, 'true');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('mbok_demandes_updated', { detail: cleaned }));
      }
    } catch (e) {
      console.error("Erreur lors de la sauvegarde des demandes", e);
    }
  }

  static submitDemande(demandeData: Omit<DemandeMember, 'id' | 'status' | 'createdAt'>): DemandeMember {
    const existing = this.getDemandes();
    
    // Backend rule 1: If job seeking, organisation MUST be null / undefined
    const isJobSeeking = isJobSeekingStatus(demandeData.situationProfessionnelle);
    const cleanedOrganisation = isJobSeeking ? undefined : (demandeData.organisation?.trim() || undefined);

    // Backend rule 2: Normalized commune name
    const normalizedCity = normalizeCommuneName(demandeData.ville || '');

    const newDemande: DemandeMember = {
      ...demandeData,
      ville: normalizedCity || demandeData.ville,
      organisation: cleanedOrganisation,
      id: `dem-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      status: 'EN_ATTENTE',
      createdAt: new Date().toISOString()
    };

    existing.unshift(newDemande);
    this.saveDemandes(existing);
    return newDemande;
  }

  static updateDemande(id: string, updatedData: Partial<DemandeMember>): DemandeMember | null {
    const demandes = this.getDemandes();
    const index = demandes.findIndex((d) => d.id === id);
    if (index === -1) return null;

    const current = demandes[index];
    const nextSituation = updatedData.situationProfessionnelle ?? current.situationProfessionnelle;
    const isJobSeeking = isJobSeekingStatus(nextSituation);
    const rawOrg = updatedData.organisation !== undefined ? updatedData.organisation : current.organisation;
    const cleanedOrganisation = isJobSeeking ? undefined : (rawOrg?.trim() || undefined);
    const rawCity = updatedData.ville !== undefined ? updatedData.ville : current.ville;
    const normalizedCity = normalizeCommuneName(rawCity || '');

    const updated: DemandeMember = {
      ...current,
      ...updatedData,
      id: current.id,
      status: 'EN_ATTENTE',
      rejectionReason: undefined,
      ville: normalizedCity || rawCity || '',
      organisation: cleanedOrganisation,
      updatedAt: new Date().toISOString()
    };

    demandes[index] = updated;
    this.saveDemandes(demandes);
    return updated;
  }

  static saveMyDemandeSnapshot(demande: DemandeMember): void {
    try {
      localStorage.setItem(MY_LAST_DEMANDE_KEY, JSON.stringify(demande));
    } catch {}
  }

  static getMySavedDemande(): DemandeMember | null {
    try {
      const raw = localStorage.getItem(MY_LAST_DEMANDE_KEY);
      if (!raw) return null;
      const saved = JSON.parse(raw) as DemandeMember;
      if (!saved || !saved.id) return null;

      // 1. Check live pending/refused demande list first
      const liveDemande = this.getDemandes().find((d) => d.id === saved.id);
      if (liveDemande) return liveDemande;

      // 2. Check if it was validated and integrated into members
      const members = this.readStoredMembers();
      const matchedMember = members.find(
        (m) =>
          (saved.targetMemberId && m.id === saved.targetMemberId) ||
          (saved.email && m.email && m.email.trim().toLowerCase() === saved.email.trim().toLowerCase()) ||
          (saved.telephone && m.telephone && m.telephone.replace(/\s+/g, '') === saved.telephone.replace(/\s+/g, ''))
      );
      if (matchedMember) {
        return this.memberToDemandeSnapshot(matchedMember, saved.createdAt);
      }

      // 3. If it was removed and not integrated as member, return null
      if (this.getRemovedIds().has(saved.id)) {
        return null;
      }

      return saved;
    } catch {
      return null;
    }
  }

  static findMyRecord(query: string): DemandeMember | null {
    const clean = query.trim().toLowerCase();
    if (!clean) return null;
    const cleanTel = query.replace(/\s+/g, '');

    // 1. Search pending/refused demandes first (latest changes not yet validated)
    const demandes = this.getDemandes();
    const matchedDemande = demandes.find(
      (d) =>
        d.id.toLowerCase() === clean ||
        (d.email && d.email.trim().toLowerCase() === clean) ||
        (cleanTel.length >= 6 && d.telephone && d.telephone.replace(/\s+/g, '') === cleanTel) ||
        `${d.prenom} ${d.nom}`.trim().toLowerCase() === clean ||
        `${d.nom} ${d.prenom}`.trim().toLowerCase() === clean
    );
    if (matchedDemande) return matchedDemande;

    // 2. Search validated members directory
    const members = this.readStoredMembers();
    const matchedMember = members.find(
      (m) =>
        (m.email && m.email.trim().toLowerCase() === clean) ||
        (cleanTel.length >= 6 && m.telephone && m.telephone.replace(/\s+/g, '') === cleanTel) ||
        `${m.prenom} ${m.nom}`.trim().toLowerCase() === clean ||
        `${m.nom} ${m.prenom}`.trim().toLowerCase() === clean
    );
    if (matchedMember) {
      return this.memberToDemandeSnapshot(matchedMember);
    }

    return null;
  }

  static updateDemandeStatus(id: string, status: 'VALIDEE' | 'REFUSEE', validatedBy?: string, rejectionReason?: string): DemandeMember[] {
    if (status === 'VALIDEE') {
      return this.deleteDemande(id, false);
    }
    const demandes = this.getDemandes();
    const index = demandes.findIndex(d => d.id === id);
    if (index !== -1) {
      demandes[index].status = status;
      demandes[index].updatedAt = new Date().toISOString();
      if (status === 'REFUSEE') {
        demandes[index].rejectionReason = rejectionReason || 'Information incomplète ou non conforme.';
      }
      this.saveDemandes(demandes);
    }
    return demandes;
  }

  static deleteDemande(id: string, clearSnapshot = true): DemandeMember[] {
    this.markRemovedId(id);
    const demandes = this.getDemandes().filter(d => d.id !== id);
    this.saveDemandes(demandes);

    if (clearSnapshot) {
      try {
        const raw = localStorage.getItem(MY_LAST_DEMANDE_KEY);
        if (raw) {
          const saved = JSON.parse(raw) as DemandeMember;
          if (saved?.id === id) {
            localStorage.removeItem(MY_LAST_DEMANDE_KEY);
          }
        }
      } catch {}
    }

    return demandes;
  }
}

