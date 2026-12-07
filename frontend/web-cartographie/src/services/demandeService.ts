import { DemandeMember } from '../types';
import { isJobSeekingStatus, lookupFrenchCommune, normalizeCommuneName } from '../../../../shared/utils/frenchCommunes';

const DEMANDES_STORAGE_KEY = 'mbok_de_france_demandes_v1';
const DEMANDES_INITIALIZED_KEY = 'mbok_de_france_demandes_initialized_v1';
const DEMANDES_REMOVED_IDS_KEY = 'mbok_de_france_demandes_removed_v1';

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

  static updateDemandeStatus(id: string, status: 'VALIDEE' | 'REFUSEE', validatedBy?: string, rejectionReason?: string): DemandeMember[] {
    if (status === 'VALIDEE') {
      return this.deleteDemande(id);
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

  static deleteDemande(id: string): DemandeMember[] {
    this.markRemovedId(id);
    const demandes = this.getDemandes().filter(d => d.id !== id);
    this.saveDemandes(demandes);
    return demandes;
  }
}

