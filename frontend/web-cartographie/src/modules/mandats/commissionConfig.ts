import {
  CommissionId,
  Mandat,
  MandatBureau,
  MandatDocument,
  MandatDocumentType,
  MandatRealisation
} from '../../types';

export interface CommissionDefinition {
  id: CommissionId;
  label: string;
  shortLabel: string;
  description: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
  progressColor: string;
  defaultCategories: string[];
}

export const COMMISSIONS: CommissionDefinition[] = [
  {
    id: 'SECRETARIAT_COMMUNICATION',
    label: 'Secrétariat et Communication',
    shortLabel: 'Secrétariat & Comm.',
    description: 'Administration générale, procès-verbaux, coordination des antennes et communication officielle.',
    accentText: 'text-emerald-800',
    accentBg: 'bg-emerald-50',
    accentBorder: 'border-emerald-200',
    progressColor: 'bg-emerald-600',
    defaultCategories: [
      'Procès-verbaux',
      'Comptes rendus',
      'Feuilles de route',
      "Rapports d'activités",
      'Supports de communication'
    ]
  },
  {
    id: 'SOCIALE_FINANCE',
    label: 'Sociale et Finance',
    shortLabel: 'Sociale & Finance',
    description: 'Trésorerie, fonds de solidarité, accompagnement social des membres et gestion financière.',
    accentText: 'text-sky-800',
    accentBg: 'bg-sky-50',
    accentBorder: 'border-sky-200',
    progressColor: 'bg-sky-600',
    defaultCategories: [
      'Bilans financiers',
      'Rapports de solidarité',
      'Justificatifs',
      'Suivis des aides',
      'Comptes rendus'
    ]
  },
  {
    id: 'DA3WA',
    label: 'Da3wa',
    shortLabel: 'Da3wa',
    description: 'Programmes éducatifs, spirituels, conférences, séminaires et ressources pédagogiques.',
    accentText: 'text-amber-800',
    accentBg: 'bg-amber-50',
    accentBorder: 'border-amber-200',
    progressColor: 'bg-amber-600',
    defaultCategories: [
      "Programmes d'activités",
      'Comptes rendus',
      'Supports de conférences',
      'Documents pédagogiques',
      'Rapports'
    ]
  }
];

export const COMMISSION_MAP: Record<CommissionId, CommissionDefinition> = {
  SECRETARIAT_COMMUNICATION: COMMISSIONS[0],
  SOCIALE_FINANCE: COMMISSIONS[1],
  DA3WA: COMMISSIONS[2]
};

export const DEFAULT_COMMISSION_CATEGORIES: Record<CommissionId, string[]> = {
  SECRETARIAT_COMMUNICATION: [...COMMISSIONS[0].defaultCategories],
  SOCIALE_FINANCE: [...COMMISSIONS[1].defaultCategories],
  DA3WA: [...COMMISSIONS[2].defaultCategories]
};

const LEGACY_DOC_CATEGORY_MAP: Record<string, string> = {
  PROCES_VERBAL: 'Procès-verbaux',
  COMPTE_RENDU: 'Comptes rendus',
  FEUILLE_DE_ROUTE: 'Feuilles de route',
  RAPPORT: "Rapports d'activités",
  BILAN: 'Bilans financiers',
  PRESENTATION: 'Supports de communication',
  PHOTO: 'Supports de communication',
  PROJET: 'Feuilles de route',
  AUTRE: 'Comptes rendus'
};

export function normalizeDocCategoryLabel(category?: string, commission?: CommissionId): string {
  if (!category) {
    return commission ? DEFAULT_COMMISSION_CATEGORIES[commission][0] : 'Comptes rendus';
  }
  if (LEGACY_DOC_CATEGORY_MAP[category]) {
    if (commission === 'SOCIALE_FINANCE' && category === 'RAPPORT') return 'Rapports de solidarité';
    if (commission === 'DA3WA' && category === 'RAPPORT') return 'Rapports';
    if (commission === 'DA3WA' && category === 'PRESENTATION') return 'Supports de conférences';
    return LEGACY_DOC_CATEGORY_MAP[category];
  }
  return category;
}

export function inferCommissionForRealisation(r: Partial<MandatRealisation>): CommissionId {
  if (r.commission && COMMISSION_MAP[r.commission]) return r.commission;
  if (r.categorie === 'ACTIONS_SOCIALES') return 'SOCIALE_FINANCE';
  if (r.categorie === 'FORMATION') return 'DA3WA';
  return 'SECRETARIAT_COMMUNICATION';
}

export function inferCommissionForDocument(d: Partial<MandatDocument>): CommissionId {
  if (d.commission && COMMISSION_MAP[d.commission]) return d.commission;
  const cat = (d.category || '').toUpperCase();
  if (cat === 'BILAN' || cat.includes('FINANC') || cat.includes('SOLIDARIT') || cat.includes('AIDE') || cat.includes('JUSTIFICATIF')) {
    return 'SOCIALE_FINANCE';
  }
  if (cat.includes('CONFER') || cat.includes('PEDAGOG') || cat.includes('PROGRAMME') || cat.includes('DA3WA')) {
    return 'DA3WA';
  }
  return 'SECRETARIAT_COMMUNICATION';
}

export function inferDocumentType(filename: string = '', mimeType: string = '', explicit?: MandatDocumentType): MandatDocumentType {
  if (explicit) return explicit;
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  const mime = mimeType.toLowerCase();
  if (ext === 'pdf' || mime.includes('pdf')) return 'PDF';
  if (['doc', 'docx', 'odt'].includes(ext) || mime.includes('word') || mime.includes('document')) return 'WORD';
  if (['xls', 'xlsx', 'csv', 'ods'].includes(ext) || mime.includes('sheet') || mime.includes('excel') || mime.includes('csv')) return 'EXCEL';
  if (['ppt', 'pptx', 'odp'].includes(ext) || mime.includes('presentation') || mime.includes('powerpoint')) return 'PRESENTATION';
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext) || mime.startsWith('image/')) return 'IMAGE';
  return 'AUTRE';
}

export function getDocumentYear(doc: MandatDocument): string {
  const raw = doc.dateDocument || doc.dateAjout || '';
  const isoMatch = raw.match(/^(\d{4})-/);
  if (isoMatch) return isoMatch[1];
  const frMatch = raw.match(/(\d{4})$/);
  if (frMatch) return frMatch[1];
  return String(new Date().getFullYear());
}

export function formatDocumentDateDisplay(doc: MandatDocument): string {
  const raw = doc.dateDocument || doc.dateAjout || '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split('-');
    return `${d}/${m}/${y}`;
  }
  return raw || '—';
}

function cleanList(items?: string[]): string[] {
  return (items || []).map((s) => s.trim()).filter(Boolean);
}

export function normalizeMandatBureau(bureau?: MandatBureau): MandatBureau {
  return {
    amir: bureau?.amir?.trim() || '',
    viceAmir: bureau?.viceAmir?.trim() || '',
    secretaireGenerale: bureau?.secretaireGenerale?.trim() || '',
    secretaireGeneraleAdjoints: cleanList(bureau?.secretaireGeneraleAdjoints),
    amirSocialeFinance: bureau?.amirSocialeFinance?.trim() || '',
    socialeFinanceAdjoints: cleanList(bureau?.socialeFinanceAdjoints),
    amirDa3wa: bureau?.amirDa3wa?.trim() || '',
    da3waAdjoints: cleanList(bureau?.da3waAdjoints)
  };
}

export function hasMandatBureauContent(bureau?: MandatBureau): boolean {
  if (!bureau) return false;
  return Boolean(
    bureau.amir?.trim() ||
      bureau.viceAmir?.trim() ||
      bureau.secretaireGenerale?.trim() ||
      (bureau.secretaireGeneraleAdjoints && bureau.secretaireGeneraleAdjoints.some((s) => s.trim())) ||
      bureau.amirSocialeFinance?.trim() ||
      (bureau.socialeFinanceAdjoints && bureau.socialeFinanceAdjoints.some((s) => s.trim())) ||
      bureau.amirDa3wa?.trim() ||
      (bureau.da3waAdjoints && bureau.da3waAdjoints.some((s) => s.trim()))
  );
}

export function parseBureauFromResponsables(responsables: string[] = []): MandatBureau {
  const parsed: MandatBureau = {
    amir: '',
    viceAmir: '',
    secretaireGenerale: '',
    secretaireGeneraleAdjoints: [],
    amirSocialeFinance: '',
    socialeFinanceAdjoints: [],
    amirDa3wa: '',
    da3waAdjoints: []
  };

  responsables.forEach((rawLine) => {
    const line = (rawLine || '').trim();
    if (!line) return;
    const lower = line.toLowerCase();

    const extractValue = () => {
      const colonIdx = line.indexOf(':');
      if (colonIdx !== -1) {
        return line.slice(colonIdx + 1).trim();
      }
      const parenMatch = line.match(/^([^(]+)\s*\([^)]+\)\s*$/);
      if (parenMatch) return parenMatch[1].trim();
      return line;
    };

    const splitPeople = (val: string) =>
      val
        .split(/[,;/]+/)
        .map((s) => s.trim())
        .filter(Boolean);

    if (lower.includes('vice-amir') || lower.includes('vice amir') || lower.includes('vice-président') || lower.includes('vice président')) {
      const val = extractValue();
      if (val && !parsed.viceAmir) parsed.viceAmir = val;
    } else if (lower.includes('adjoint') && (lower.includes('secrét') || lower.includes('secret'))) {
      parsed.secretaireGeneraleAdjoints!.push(...splitPeople(extractValue()));
    } else if (lower.includes('secrét') || lower.includes('secret')) {
      const val = extractValue();
      if (val && !parsed.secretaireGenerale) parsed.secretaireGenerale = val;
    } else if (lower.includes('adjoint') && (lower.includes('social') || lower.includes('financ') || lower.includes('trésor'))) {
      parsed.socialeFinanceAdjoints!.push(...splitPeople(extractValue()));
    } else if (lower.includes('social') || lower.includes('financ') || lower.includes('trésor')) {
      const val = extractValue();
      if (val && !parsed.amirSocialeFinance) parsed.amirSocialeFinance = val;
    } else if (lower.includes('adjoint') && (lower.includes('da3wa') || lower.includes('dawa'))) {
      parsed.da3waAdjoints!.push(...splitPeople(extractValue()));
    } else if (lower.includes('da3wa') || lower.includes('dawa')) {
      const val = extractValue();
      if (val && !parsed.amirDa3wa) parsed.amirDa3wa = val;
    } else if (lower.includes('amir') || lower.includes('président')) {
      const val = extractValue();
      if (val && !parsed.amir) parsed.amir = val;
    }
  });

  return normalizeMandatBureau(parsed);
}

export function resolveMandatBureau(mandat: Pick<Mandat, 'bureau' | 'responsables'>): MandatBureau {
  if (mandat.bureau && hasMandatBureauContent(mandat.bureau)) {
    return normalizeMandatBureau(mandat.bureau);
  }
  return parseBureauFromResponsables(mandat.responsables);
}

export function buildResponsablesFromBureau(bureau?: MandatBureau): string[] {
  if (!bureau) return [];
  const norm = normalizeMandatBureau(bureau);
  const lines: string[] = [];
  if (norm.amir) lines.push(`Amir : ${norm.amir}`);
  if (norm.viceAmir) lines.push(`Vice-Amir : ${norm.viceAmir}`);
  if (norm.secretaireGenerale) lines.push(`Secrétaire générale : ${norm.secretaireGenerale}`);
  if (norm.secretaireGeneraleAdjoints && norm.secretaireGeneraleAdjoints.length > 0) {
    lines.push(`Adjoint(s) Secrétariat : ${norm.secretaireGeneraleAdjoints.join(', ')}`);
  }
  if (norm.amirSocialeFinance) {
    lines.push(`Amir Commission Sociale et Finance : ${norm.amirSocialeFinance}`);
  }
  if (norm.socialeFinanceAdjoints && norm.socialeFinanceAdjoints.length > 0) {
    lines.push(`Adjoint(s) Sociale et Finance : ${norm.socialeFinanceAdjoints.join(', ')}`);
  }
  if (norm.amirDa3wa) lines.push(`Amir Commission Da3wa : ${norm.amirDa3wa}`);
  if (norm.da3waAdjoints && norm.da3waAdjoints.length > 0) {
    lines.push(`Adjoint(s) Da3wa : ${norm.da3waAdjoints.join(', ')}`);
  }
  return lines;
}

export function getCommissionLeadershipFromBureau(
  bureau: MandatBureau | undefined,
  commission: CommissionId
): { headLabel: string; headName?: string; adjoints: string[] } {
  const norm = normalizeMandatBureau(bureau);
  if (commission === 'SECRETARIAT_COMMUNICATION') {
    return {
      headLabel: 'Secrétaire générale',
      headName: norm.secretaireGenerale || undefined,
      adjoints: norm.secretaireGeneraleAdjoints || []
    };
  }
  if (commission === 'SOCIALE_FINANCE') {
    return {
      headLabel: 'Amir Commission Sociale et Finance',
      headName: norm.amirSocialeFinance || undefined,
      adjoints: norm.socialeFinanceAdjoints || []
    };
  }
  return {
    headLabel: 'Amir Commission Da3wa',
    headName: norm.amirDa3wa || undefined,
    adjoints: norm.da3waAdjoints || []
  };
}

