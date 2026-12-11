import {
  CommissionId,
  Mandat,
  MandatBilan,
  MandatCloture,
  MandatDocument,
  MandatRealisation
} from '../types';
import { deleteAttachmentFromDB, deleteAttachmentsFromDB } from '../utils/attachmentStorage';
import {
  buildResponsablesFromBureau,
  DEFAULT_COMMISSION_CATEGORIES,
  hasMandatBureauContent,
  inferCommissionForDocument,
  inferCommissionForRealisation,
  inferDocumentType,
  normalizeDocCategoryLabel,
  normalizeMandatBureau
} from '../modules/mandats/commissionConfig';

const MANDATS_STORAGE_KEY = 'mbok_de_france_mandats_v1';
const MANDATS_INITIALIZED_KEY = 'mbok_de_france_mandats_initialized_v1';
const MANDATS_DELETED_DOC_IDS_KEY = 'mbok_de_france_mandats_deleted_docs_v1';
const MANDATS_DELETED_REAL_IDS_KEY = 'mbok_de_france_mandats_deleted_reals_v1';
const MANDATS_DELETED_IDS_KEY = 'mbok_de_france_mandats_deleted_ids_v1';
const COMMISSION_CATEGORIES_KEY = 'mbok_de_france_commission_categories_v1';

export const INITIAL_MANDATS: Mandat[] = [
  {
    id: 'mandat-2026-2028',
    intitule: 'Mandat MDF 2025 — 2026',
    dateDebut: '2025-01-01',
    dateFin: '2026-12-31',
    description:
      "Mandat axé sur la structuration territoriale des trois commissions, le déploiement de la plateforme numérique et le renforcement des pôles d'entraide et de formation pour la diaspora.",
    bureau: {
      amir: 'Mamadou Mbaye',
      viceAmir: 'Mouhamad Lamine Mbow',
      secretaireGenerale: 'Amina Diop',
      secretaireGeneraleAdjoints: ['Khadija Ndiaye'],
      amirSocialeFinance: 'Ousmane Traoré',
      socialeFinanceAdjoints: ['Fatou Ndiaye'],
      amirDa3wa: 'Cheikh Diagne',
      da3waAdjoints: ['Ibrahima Fall']
    },
    responsables: [
      'Amir : Mamadou Mbaye',
      'Vice-Amir : Mouhamad Lamine Mbow',
      'Secrétaire générale : Amina Diop',
      'Adjoint(s) Secrétariat : Khadija Ndiaye',
      'Amir Commission Sociale et Finance : Ousmane Traoré',
      'Adjoint(s) Sociale et Finance : Fatou Ndiaye',
      'Amir Commission Da3wa : Cheikh Diagne',
      'Adjoint(s) Da3wa : Ibrahima Fall'
    ],
    statut: 'EN_COURS',
    realisations: [
      // Secrétariat et Communication
      {
        id: 'real-2026-01',
        mandatId: 'mandat-2026-2028',
        commission: 'SECRETARIAT_COMMUNICATION',
        titre: 'Lancement du Portail Cartographique & Annuaire Connecté',
        description:
          'Mise en ligne de la plateforme de cartographie interactive avec géolocalisation des membres et pilotage des zones territoriales.',
        resultatsAttendus: 'Centraliser 100% des fiches membres et équiper toutes les zones d’un accès référent.',
        date: '2025-02-15',
        categorie: 'PROJETS_NUMERIQUES',
        responsable: 'Mamadou Mbaye',
        statut: 'TERMINE',
        indicateurs: 'Plus de 350 membres cartographiés et 12 référents territoriaux équipés.',
        createdAt: '2025-01-10T10:00:00.000Z',
        documents: [
          {
            id: 'doc-real-01',
            name: 'Spécifications_Fonctionnelles_Plateforme_MDF.pdf',
            commission: 'SECRETARIAT_COMMUNICATION',
            category: 'Feuilles de route',
            docType: 'PDF',
            size: 1450000,
            type: 'application/pdf',
            dateDocument: '2025-01-15',
            dateAjout: '15/01/2025'
          }
        ]
      },
      {
        id: 'real-2026-02',
        mandatId: 'mandat-2026-2028',
        commission: 'SECRETARIAT_COMMUNICATION',
        titre: "Tournée Régionale d'installation des 12 Référents Territoriaux",
        description:
          "Rencontres dans les 12 grandes régions de France pour formaliser les relais locaux, former les référents et distribuer les kits d'accueil.",
        resultatsAttendus: 'Installer un référent actif et un binôme administratif dans chacune des 12 zones.',
        date: '2025-04-20',
        categorie: 'ORGANISATION',
        responsable: 'Amina Diop',
        statut: 'EN_COURS',
        indicateurs: '8 régions visitées sur 12 au 1er semestre.',
        createdAt: '2025-01-20T10:00:00.000Z',
        documents: [
          {
            id: 'doc-real-02',
            name: 'Feuille_De_Route_Tournee_Regionale_2025.pdf',
            commission: 'SECRETARIAT_COMMUNICATION',
            category: 'Feuilles de route',
            docType: 'PDF',
            size: 890000,
            type: 'application/pdf',
            dateDocument: '2025-01-22',
            dateAjout: '22/01/2025'
          }
        ]
      },
      {
        id: 'real-2026-05',
        mandatId: 'mandat-2026-2028',
        commission: 'SECRETARIAT_COMMUNICATION',
        titre: 'Charte Éditoriale & Refonte des Supports de Communication',
        description:
          'Standardisation des visuels officiels, bulletins trimestriels et kits de présentation des rencontres nationales.',
        resultatsAttendus: 'Déployer une identité visuelle unifiée sur l’ensemble des antennes régionales.',
        date: '2025-03-10',
        categorie: 'COMMUNICATION',
        responsable: 'Amina Diop',
        statut: 'TERMINE',
        indicateurs: '12 antennes dotées du kit graphique et 3 bulletins publiés.',
        createdAt: '2025-02-05T10:00:00.000Z',
        documents: []
      },

      // Sociale et Finance
      {
        id: 'real-2026-03',
        mandatId: 'mandat-2026-2028',
        commission: 'SOCIALE_FINANCE',
        titre: 'Mise en place du Fonds Solidarité Nouveaux Arrivants & Étudiants',
        description:
          "Création d'un guichet d'orientation d'urgence et constitution d'une réserve solidaire pour les primo-arrivants.",
        resultatsAttendus: 'Accompagner au moins 30 membres en situation de vulnérabilité sur l’exercice.',
        date: '2025-06-10',
        categorie: 'ACTIONS_SOCIALES',
        responsable: 'Fatou Ndiaye',
        statut: 'EN_COURS',
        indicateurs: 'Convention signée avec 3 partenaires associatifs et 18 aides versées.',
        createdAt: '2025-02-01T10:00:00.000Z',
        documents: []
      },
      {
        id: 'real-2026-04',
        mandatId: 'mandat-2026-2028',
        commission: 'SOCIALE_FINANCE',
        titre: 'Digitalisation de la Trésorerie & Suivi des Cotisations',
        description:
          'Mise en place d’un suivi analytique mensuel des entrées/sorties et émission automatisée des reçus de cotisation.',
        resultatsAttendus: 'Assurer 100% de traçabilité comptable et un taux de recouvrement > 85%.',
        date: '2025-03-25',
        categorie: 'ORGANISATION',
        responsable: 'Ousmane Traoré',
        statut: 'TERMINE',
        indicateurs: '100% des écritures rapprochées mensuellement ; réserve de solidarité +22%.',
        createdAt: '2025-02-10T10:00:00.000Z',
        documents: []
      },
      {
        id: 'real-2026-06',
        mandatId: 'mandat-2026-2028',
        commission: 'SOCIALE_FINANCE',
        titre: 'Campagne Annuelle d’Entraide Logement & Insertion Professionnelle',
        description:
          'Mise en relation entre étudiants primo-arrivants, parrains professionnels et hébergeurs solidaires.',
        resultatsAttendus: 'Créer un vivier de 40 mentors et 15 logements relais d’urgence.',
        date: '2025-09-15',
        categorie: 'PARTENARIATS',
        responsable: 'Fatou Ndiaye',
        statut: 'A_FAIRE',
        indicateurs: 'Objectif : 40 binômes mentor-étudiant constitués avant la rentrée.',
        createdAt: '2025-03-01T10:00:00.000Z',
        documents: []
      },

      // Da3wa
      {
        id: 'real-2026-07',
        mandatId: 'mandat-2026-2028',
        commission: 'DA3WA',
        titre: 'Cycle Mensuel de Conférences Spirituelles & Éducatives',
        description:
          'Organisation de conférences thématiques mensuelles en présentiel et retransmises en ligne pour toutes les zones.',
        resultatsAttendus: 'Maintenir 10 conférences annuelles avec supports pédagogiques archivés.',
        date: '2025-05-18',
        categorie: 'FORMATION',
        responsable: 'Cheikh Diagne',
        statut: 'TERMINE',
        indicateurs: '6 sessions tenues, moyenne de 180 participants par session.',
        createdAt: '2025-01-25T10:00:00.000Z',
        documents: []
      },
      {
        id: 'real-2026-08',
        mandatId: 'mandat-2026-2028',
        commission: 'DA3WA',
        titre: 'Programme Pédagogique & Ateliers Jeunesse lors de la Rencontre MDF',
        description:
          'Conception des modules éducatifs, cercles d’échange et livrets de réflexion destinés aux jeunes et familles.',
        resultatsAttendus: 'Publier un recueil pédagogique complet avant la Rencontre Nationale.',
        date: '2025-11-20',
        categorie: 'EVENEMENTS',
        responsable: 'Cheikh Diagne',
        statut: 'TERMINE',
        indicateurs: '4 livrets rédigés et validés par l’équipe pédagogique.',
        createdAt: '2025-02-14T10:00:00.000Z',
        documents: []
      }
    ],
    documents: [
      {
        id: 'doc-m-01',
        name: 'PV_Assemblee_Generale_Elective_Mandat_2025_2026.pdf',
        commission: 'SECRETARIAT_COMMUNICATION',
        category: 'Procès-verbaux',
        docType: 'PDF',
        size: 1200000,
        type: 'application/pdf',
        dateDocument: '2025-01-05',
        dateAjout: '05/01/2025',
        description: "Procès-verbal de l'AG élective portant élection du Bureau National.",
        uploadedBy: 'Amina Diop'
      },
      {
        id: 'doc-m-02',
        name: 'Plan_Strategique_MDF_2025_2026.pdf',
        commission: 'SECRETARIAT_COMMUNICATION',
        category: 'Feuilles de route',
        docType: 'PDF',
        size: 2800000,
        type: 'application/pdf',
        dateDocument: '2025-01-12',
        dateAjout: '12/01/2025',
        description: "Feuille de route et priorités d'actions des antennes territoriales.",
        realisationId: 'real-2026-02',
        uploadedBy: 'Amina Diop'
      },
      {
        id: 'doc-m-03',
        name: 'Budget_Previsionnel_National_2025.xlsx',
        commission: 'SOCIALE_FINANCE',
        category: 'Bilans financiers',
        docType: 'EXCEL',
        size: 650000,
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        dateDocument: '2025-01-20',
        dateAjout: '20/01/2025',
        description: "Budget prévisionnel voté en conseil d'administration et répartition des aides.",
        realisationId: 'real-2026-04',
        uploadedBy: 'Ousmane Traoré'
      },
      {
        id: 'doc-m-04',
        name: 'Suivi_Aides_Solidarite_S1_2025.pdf',
        commission: 'SOCIALE_FINANCE',
        category: 'Suivis des aides',
        docType: 'PDF',
        size: 740000,
        type: 'application/pdf',
        dateDocument: '2025-06-15',
        dateAjout: '15/06/2025',
        description: 'Registre anonymisé des aides sociales accordées aux primo-arrivants.',
        realisationId: 'real-2026-03',
        uploadedBy: 'Fatou Ndiaye'
      },
      {
        id: 'doc-m-05',
        name: 'Programme_Conferences_Da3wa_2025.pdf',
        commission: 'DA3WA',
        category: "Programmes d'activités",
        docType: 'PDF',
        size: 920000,
        type: 'application/pdf',
        dateDocument: '2025-02-02',
        dateAjout: '02/02/2025',
        description: 'Calendrier annuel des conférences, séminaires et intervenants invités.',
        realisationId: 'real-2026-07',
        uploadedBy: 'Cheikh Diagne'
      },
      {
        id: 'doc-m-06',
        name: 'Support_Conference_Fraternite_Et_Engagement.pptx',
        commission: 'DA3WA',
        category: 'Supports de conférences',
        docType: 'PRESENTATION',
        size: 3150000,
        type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        dateDocument: '2025-04-12',
        dateAjout: '12/04/2025',
        description: 'Support visuel projeté lors de la conférence nationale de printemps.',
        realisationId: 'real-2026-07',
        uploadedBy: 'Cheikh Diagne'
      }
    ],
    bilanParCommission: {
      SECRETARIAT_COMMUNICATION: {
        commission: 'SECRETARIAT_COMMUNICATION',
        statut: 'PRET',
        objectifsInitiaux:
          '• Couvrir les 12 zones avec des référents formés.\n• Déployer la plateforme MDF Connect.\n• Harmoniser la communication interne.',
        objectifsRealises:
          '• Portail cartographique et annuaire mis en service.\n• Charte graphique et bulletins trimestriels diffusés.',
        objectifsNonRealises: '• Finalisation des visites dans 4 régions périphériques en cours.',
        difficultes: '• Délais de collecte des mises à jour dans certaines zones très étendues.',
        resultats: '• 350+ membres cartographiés, 12 zones structurées, 3 bulletins édités.',
        recommandationsSuivant:
          '• Pérenniser le calendrier mensuel des remontées des référents et former des binômes suppléants.',
        dateBilan: '2025-11-30',
        redigePar: 'Amina Diop (Secrétaire Générale)'
      },
      SOCIALE_FINANCE: {
        commission: 'SOCIALE_FINANCE',
        statut: 'BROUILLON',
        objectifsInitiaux:
          '• Constituer un fonds de solidarité opérationnel.\n• Assurer une comptabilité transparente et mensuelle.',
        objectifsRealises:
          '• Rapprochement comptable mensuel mis en œuvre.\n• 18 accompagnements financiers et d’orientation réalisés.',
        objectifsNonRealises: '• Programme de parrainage logement prévu pour la rentrée prochaine.',
        difficultes: '• Mobilisation irrégulière des justificatifs de dépenses locales.',
        resultats: '• Réserve de solidarité en hausse de 22% sur l’exercice.',
        recommandationsSuivant:
          '• Exiger le dépôt systématique des justificatifs sous 15 jours dans l’archive financière.',
        dateBilan: '2025-11-28',
        redigePar: 'Ousmane Traoré (Trésorier National)'
      },
      DA3WA: {
        commission: 'DA3WA',
        statut: 'VALIDE',
        objectifsInitiaux:
          '• Proposer un programme spirituel et éducatif régulier.\n• Capitaliser les supports pédagogiques pour les jeunes.',
        objectifsRealises:
          '• 6 conférences tenues avec forte participation.\n• 4 livrets pédagogiques édités pour les rencontres.',
        objectifsNonRealises: '• Aucun retard majeur sur la feuille de route annuelle.',
        difficultes: '• Coordination des créneaux de visioconférence inter-villes.',
        resultats: '• 180 participants en moyenne par conférence et bibliothèque pédagogique constituée.',
        recommandationsSuivant:
          '• Enregistrer systématiquement les synthèses vidéo et les classer dans la rubrique Supports de conférences.',
        dateBilan: '2025-12-01',
        redigePar: 'Cheikh Diagne (Commission Da3wa)'
      }
    },
    bilan: {
      statut: 'BROUILLON',
      objectifsInitiaux:
        "• Couvrir l'intégralité des 12 régions métropolitaines avec un référent actif.\n• Digitaliser la gestion des adhésions, la trésorerie et le reporting territorial.\n• Structurer l'accompagnement social et le programme Da3wa.",
      objectifsRealises:
        '• Plateforme numérique opérationnelle et adoptée.\n• Déploiement actif des 12 référents et cycle complet de conférences.',
      objectifsNonRealises:
        '• Finalisation du partenariat logement étudiant avec les résidences régionales.',
      principalesRealisations:
        '• Structuration des 3 commissions.\n• Numérisation complète des flux d’inscription et de validation.',
      difficultes: "• Hétérogénéité des temps de réponse selon les zones d'affluence.",
      resultats: '• 350+ membres enregistrés\n• 12 zones autonomes\n• Taux de satisfaction de 94%',
      recommandationsSuivant:
        "• Poursuivre l'automatisation des relances de cotisations et capitaliser sur les bilans par commission.",
      dateBilan: '2025-12-05',
      redigePar: 'Bureau Exécutif National'
    },
    cloture: {
      estCloture: false,
      realisationsVerifiees: false,
      documentsVerifies: false,
      bilansConsultes: false,
      mandatSourceId: 'mandat-2024-2026',
      mandatSourceIntitule: 'Mandat 2024 — 2026'
    },
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-12-05T14:30:00.000Z'
  },
  {
    id: 'mandat-2024-2026',
    intitule: 'Mandat 2023 — 2024',
    dateDebut: '2023-01-01',
    dateFin: '2024-12-31',
    description:
      "Mandat de consolidation post-création, structuration des statuts juridiques, déploiement des premières antennes locales et création du réseau d'entraide universitaire.",
    bureau: {
      amir: 'Abdoulaye Kane',
      viceAmir: '',
      secretaireGenerale: 'Mariama Diallo',
      secretaireGeneraleAdjoints: [],
      amirSocialeFinance: 'Cheikh Seck',
      socialeFinanceAdjoints: [],
      amirDa3wa: 'Abdoulaye Kane',
      da3waAdjoints: []
    },
    responsables: [
      'Amir : Abdoulaye Kane',
      'Secrétaire générale : Mariama Diallo',
      'Amir Commission Sociale et Finance : Cheikh Seck',
      'Amir Commission Da3wa : Abdoulaye Kane'
    ],
    statut: 'ARCHIVE',
    realisations: [
      {
        id: 'real-2024-01',
        mandatId: 'mandat-2024-2026',
        commission: 'SECRETARIAT_COMMUNICATION',
        titre: 'Refonte des Statuts & Règlement Intérieur v2.0',
        description:
          "Mise en conformité juridique de l'association loi 1901 et clarification des modalités d'adhésion.",
        resultatsAttendus: 'Déposer les statuts actualisés en préfecture et diffuser le règlement intérieur.',
        date: '2024-03-18',
        categorie: 'ORGANISATION',
        responsable: 'Abdoulaye Kane',
        statut: 'TERMINE',
        indicateurs: 'Adopté à 98% des voix en AG Extraordinaire.',
        createdAt: '2024-02-01T10:00:00.000Z',
        documents: [
          {
            id: 'doc-real-old-1',
            name: 'Statuts_Adoptes_AGE_2024.pdf',
            commission: 'SECRETARIAT_COMMUNICATION',
            category: 'Procès-verbaux',
            docType: 'PDF',
            size: 1100000,
            type: 'application/pdf',
            dateDocument: '2024-03-20',
            dateAjout: '20/03/2024'
          }
        ]
      },
      {
        id: 'real-2024-02',
        mandatId: 'mandat-2024-2026',
        commission: 'DA3WA',
        titre: "Création du Livret d'Accueil & Repères Spirituels de l'Adhérent",
        description:
          'Édition et distribution de 500 exemplaires du guide pratique pour accompagner les primo-arrivants.',
        resultatsAttendus: 'Diffuser le livret lors de la rentrée universitaire et des rencontres régionales.',
        date: '2024-09-01',
        categorie: 'FORMATION',
        responsable: 'Mariama Diallo',
        statut: 'TERMINE',
        indicateurs: '500 livrets distribués lors de la rentrée universitaire.',
        createdAt: '2024-06-15T10:00:00.000Z',
        documents: []
      },
      {
        id: 'real-2024-03',
        mandatId: 'mandat-2024-2026',
        commission: 'SOCIALE_FINANCE',
        titre: 'Partenariat Logement & Hébergement Temporaire',
        description:
          "Signature d'un accord avec 3 résidences étudiantes pour le dépannage d'urgence en début d'année.",
        resultatsAttendus: 'Garantir une solution de dépannage sous 48h pour les étudiants isolés.',
        date: '2024-10-12',
        categorie: 'ACTIONS_SOCIALES',
        responsable: 'Cheikh Seck',
        statut: 'TERMINE',
        indicateurs: '42 étudiants relogés en urgence.',
        createdAt: '2024-05-10T10:00:00.000Z',
        documents: []
      }
    ],
    documents: [
      {
        id: 'doc-m-old-01',
        name: 'Rapport_Moral_Mandat_2023_2024.pdf',
        commission: 'SECRETARIAT_COMMUNICATION',
        category: "Rapports d'activités",
        docType: 'PDF',
        size: 3400000,
        type: 'application/pdf',
        dateDocument: '2024-12-28',
        dateAjout: '28/12/2024',
        description: "Bilan d'activité exhaustif présenté lors de l'Assemblée Générale de fin de mandat.",
        uploadedBy: 'Mariama Diallo'
      },
      {
        id: 'doc-m-old-02',
        name: 'Bilan_Financier_Certifie_2023_2024.pdf',
        commission: 'SOCIALE_FINANCE',
        category: 'Bilans financiers',
        docType: 'PDF',
        size: 980000,
        type: 'application/pdf',
        dateDocument: '2024-12-30',
        dateAjout: '30/12/2024',
        description: 'Comptes de résultats et bilan financier certifié par la commission aux comptes.',
        uploadedBy: 'Cheikh Seck'
      }
    ],
    bilanParCommission: {
      SECRETARIAT_COMMUNICATION: {
        commission: 'SECRETARIAT_COMMUNICATION',
        statut: 'VALIDE',
        objectifsInitiaux: '• Mettre à jour les statuts juridiques.\n• Structurer les 3 premières antennes.',
        objectifsRealises: '• Statuts adoptés à 98%.\n• 3 antennes pilotes installées.',
        objectifsNonRealises: '• Outil numérique centralisé non encore développé.',
        difficultes: '• Gestion manuelle dispersée sur tableurs.',
        resultats: '• 150 membres recensés et PV archivés.',
        recommandationsSuivant: '• Déployer une plateforme web unifiée dès le début du prochain mandat.',
        dateBilan: '2024-12-30',
        redigePar: 'Mariama Diallo'
      },
      SOCIALE_FINANCE: {
        commission: 'SOCIALE_FINANCE',
        statut: 'VALIDE',
        objectifsInitiaux: '• Sécuriser la trésorerie et lancer l’aide d’urgence logement.',
        objectifsRealises: '• 42 étudiants relogés, comptes certifiés.',
        objectifsNonRealises: '• Automatisation des reçus fiscaux reportée.',
        difficultes: '• Suivi manuel des cotisations.',
        resultats: '• Solde positif de 14 500 € transmis.',
        recommandationsSuivant: '• Digitaliser l’encaissement et le classement des justificatifs.',
        dateBilan: '2024-12-30',
        redigePar: 'Cheikh Seck'
      },
      DA3WA: {
        commission: 'DA3WA',
        statut: 'VALIDE',
        objectifsInitiaux: '• Produire un premier support pédagogique pour les adhérents.',
        objectifsRealises: '• 500 livrets d’accueil distribués.',
        objectifsNonRealises: '• Extension des cercles aux villes secondaires.',
        difficultes: '• Manque d’intervenants locaux dans certaines régions.',
        resultats: '• Guide de référence adopté dans les 3 antennes.',
        recommandationsSuivant: '• Mettre en place un calendrier national de conférences en visioconférence.',
        dateBilan: '2024-12-30',
        redigePar: 'Abdoulaye Kane'
      }
    },
    bilan: {
      statut: 'VALIDE',
      objectifsInitiaux:
        "• Structurer juridiquement l'association.\n• Établir les premières antennes régionales (IDF, Auvergne-Rhône-Alpes, Bretagne).\n• Créer un livret d'accueil standardisé.",
      objectifsRealises:
        '• Statuts mis à jour et validés en préfecture.\n• 3 antennes régionales pilotes opérationnelles.\n• 150 membres actifs réguliers.',
      objectifsNonRealises:
        "• Pas d'outil informatique centralisé (gestion manuelle sous tableur Excel qui a montré ses limites).",
      principalesRealisations:
        "• Rédaction des livrets d'accueil et signature des premiers partenariats de solidarité.",
      difficultes:
        "• Lourdeur de la gestion manuelle sur fichiers partagés et dispersion des données d'adhésion.",
      resultats:
        "• Solde financier positif de 14 500 € transmis au mandat suivant.\n• 42 situations d'urgence résolues.",
      recommandationsSuivant:
        '• Impératif de développer une plateforme web sécurisée de cartographie et de gestion des membres.',
      dateBilan: '2024-12-31',
      redigePar: 'Abdoulaye Kane (Président sortant)'
    },
    cloture: {
      estCloture: true,
      dateCloture: '2024-12-31',
      cloturePar: 'Abdoulaye Kane',
      realisationsVerifiees: true,
      documentsVerifies: true,
      bilansConsultes: true
    },
    createdAt: '2023-01-01T00:00:00.000Z',
    updatedAt: '2024-12-31T23:59:59.000Z'
  }
];

function cloneDefaultCategories(): Record<CommissionId, string[]> {
  return {
    SECRETARIAT_COMMUNICATION: [...DEFAULT_COMMISSION_CATEGORIES.SECRETARIAT_COMMUNICATION],
    SOCIALE_FINANCE: [...DEFAULT_COMMISSION_CATEGORIES.SOCIALE_FINANCE],
    DA3WA: [...DEFAULT_COMMISSION_CATEGORIES.DA3WA]
  };
}

export class MandatService {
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

  private static markDeleted(key: string, id: string): void {
    try {
      const set = this.getDeletedSet(key);
      set.add(id);
      localStorage.setItem(key, JSON.stringify(Array.from(set).slice(-500)));
    } catch {}
  }

  private static normalizeDocument(doc: MandatDocument): MandatDocument {
    const commission = inferCommissionForDocument(doc);
    return {
      ...doc,
      commission,
      category: normalizeDocCategoryLabel(doc.category, commission),
      docType: inferDocumentType(doc.name, doc.type, doc.docType),
      dateDocument:
        doc.dateDocument ||
        (/^\d{2}\/\d{2}\/\d{4}$/.test(doc.dateAjout || '')
          ? doc.dateAjout.split('/').reverse().join('-')
          : /^\d{4}-\d{2}-\d{2}$/.test(doc.dateAjout || '')
          ? doc.dateAjout
          : new Date().toISOString().split('T')[0])
    };
  }

  private static normalizeRealisation(real: MandatRealisation): MandatRealisation {
    const commission = inferCommissionForRealisation(real);
    return {
      ...real,
      commission,
      documents: (real.documents || []).map((d) =>
        this.normalizeDocument({ ...d, commission: d.commission || commission })
      )
    };
  }

  private static sanitizeMandats(mandats: Mandat[]): Mandat[] {
    const deletedMandatIds = this.getDeletedSet(MANDATS_DELETED_IDS_KEY);
    const deletedRealIds = this.getDeletedSet(MANDATS_DELETED_REAL_IDS_KEY);
    const deletedDocIds = this.getDeletedSet(MANDATS_DELETED_DOC_IDS_KEY);
    return mandats
      .filter((m) => m && !deletedMandatIds.has(m.id))
      .map((m) => {
        const normalizedBureau = m.bureau ? normalizeMandatBureau(m.bureau) : undefined;
        const responsables =
          normalizedBureau && hasMandatBureauContent(normalizedBureau)
            ? buildResponsablesFromBureau(normalizedBureau)
            : m.responsables || [];
        return {
          ...m,
          bureau: normalizedBureau,
          responsables,
          documents: (m.documents || [])
            .filter((d) => d && !deletedDocIds.has(d.id))
            .map((d) => this.normalizeDocument(d)),
          realisations: (m.realisations || [])
            .filter((r) => r && !deletedRealIds.has(r.id))
            .map((r) => ({
              ...this.normalizeRealisation(r),
              documents: (r.documents || [])
                .filter((d) => d && !deletedDocIds.has(d.id))
                .map((d) => this.normalizeDocument({ ...d, commission: d.commission || inferCommissionForRealisation(r) }))
            })),
          bilanParCommission: m.bilanParCommission || {}
        };
      });
  }

  static getMandats(): Mandat[] {
    try {
      const data = localStorage.getItem(MANDATS_STORAGE_KEY);
      if (data !== null) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          return this.sanitizeMandats(parsed);
        }
      }
      if (localStorage.getItem(MANDATS_INITIALIZED_KEY) === 'true') {
        return [];
      }
      const seeded = this.sanitizeMandats(INITIAL_MANDATS);
      this.saveMandats(seeded);
      return seeded;
    } catch (e) {
      console.error('Erreur lecture mandats', e);
    }
    if (localStorage.getItem(MANDATS_INITIALIZED_KEY) === 'true') {
      return [];
    }
    return this.sanitizeMandats(INITIAL_MANDATS);
  }

  static saveMandats(mandats: Mandat[]): void {
    try {
      const sanitized = this.sanitizeMandats(mandats);
      localStorage.setItem(MANDATS_STORAGE_KEY, JSON.stringify(sanitized));
      localStorage.setItem(MANDATS_INITIALIZED_KEY, 'true');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('mbok_mandats_updated', { detail: sanitized }));
      }
    } catch (e) {
      console.error('Erreur sauvegarde mandats', e);
    }
  }

  // Configurable Document Categories per Commission
  static getCommissionCategories(): Record<CommissionId, string[]> {
    try {
      const raw = localStorage.getItem(COMMISSION_CATEGORIES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const defaults = cloneDefaultCategories();
        return {
          SECRETARIAT_COMMUNICATION:
            Array.isArray(parsed?.SECRETARIAT_COMMUNICATION) && parsed.SECRETARIAT_COMMUNICATION.length > 0
              ? parsed.SECRETARIAT_COMMUNICATION
              : defaults.SECRETARIAT_COMMUNICATION,
          SOCIALE_FINANCE:
            Array.isArray(parsed?.SOCIALE_FINANCE) && parsed.SOCIALE_FINANCE.length > 0
              ? parsed.SOCIALE_FINANCE
              : defaults.SOCIALE_FINANCE,
          DA3WA:
            Array.isArray(parsed?.DA3WA) && parsed.DA3WA.length > 0
              ? parsed.DA3WA
              : defaults.DA3WA
        };
      }
    } catch {}
    return cloneDefaultCategories();
  }

  static saveCommissionCategories(categories: Record<CommissionId, string[]>): Record<CommissionId, string[]> {
    try {
      localStorage.setItem(COMMISSION_CATEGORIES_KEY, JSON.stringify(categories));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('mbok_commission_categories_updated', { detail: categories }));
      }
    } catch (e) {
      console.error('Erreur sauvegarde catégories commissions', e);
    }
    return categories;
  }

  static addCommissionCategory(commission: CommissionId, label: string): Record<CommissionId, string[]> {
    const trimmed = label.trim();
    const current = this.getCommissionCategories();
    if (!trimmed) return current;
    if (current[commission].some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      return current;
    }
    const next: Record<CommissionId, string[]> = {
      ...current,
      [commission]: [...current[commission], trimmed]
    };
    return this.saveCommissionCategories(next);
  }

  static renameCommissionCategory(
    commission: CommissionId,
    oldLabel: string,
    newLabel: string
  ): Record<CommissionId, string[]> {
    const trimmed = newLabel.trim();
    const current = this.getCommissionCategories();
    if (!trimmed) return current;
    const nextList = current[commission].map((c) => (c === oldLabel ? trimmed : c));
    const next: Record<CommissionId, string[]> = {
      ...current,
      [commission]: Array.from(new Set(nextList))
    };
    this.saveCommissionCategories(next);

    // Sync renamed category on existing documents of this commission
    const mandats = this.getMandats();
    let changed = false;
    const updatedMandats = mandats.map((m) => ({
      ...m,
      documents: (m.documents || []).map((d) => {
        if ((d.commission || 'SECRETARIAT_COMMUNICATION') === commission && d.category === oldLabel) {
          changed = true;
          return { ...d, category: trimmed };
        }
        return d;
      })
    }));
    if (changed) {
      this.saveMandats(updatedMandats);
    }
    return next;
  }

  static deleteCommissionCategory(commission: CommissionId, label: string): Record<CommissionId, string[]> {
    const current = this.getCommissionCategories();
    if (current[commission].length <= 1) return current;
    const next: Record<CommissionId, string[]> = {
      ...current,
      [commission]: current[commission].filter((c) => c !== label)
    };
    return this.saveCommissionCategories(next);
  }

  static resetCommissionCategories(commission?: CommissionId): Record<CommissionId, string[]> {
    const current = this.getCommissionCategories();
    const defaults = cloneDefaultCategories();
    if (commission) {
      return this.saveCommissionCategories({
        ...current,
        [commission]: defaults[commission]
      });
    }
    return this.saveCommissionCategories(defaults);
  }

  static createMandat(data: Omit<Mandat, 'id' | 'createdAt' | 'realisations' | 'documents'>): Mandat {
    const mandats = this.getMandats();
    const normalizedBureau = data.bureau ? normalizeMandatBureau(data.bureau) : undefined;
    const syncedResponsables =
      normalizedBureau && hasMandatBureauContent(normalizedBureau)
        ? buildResponsablesFromBureau(normalizedBureau)
        : data.responsables || [];

    const newMandat: Mandat = {
      ...data,
      bureau: normalizedBureau,
      responsables: syncedResponsables,
      id: `mandat-${Date.now()}`,
      realisations: [],
      documents: [],
      bilanParCommission: data.bilanParCommission || {},
      cloture: data.cloture || {
        estCloture: data.statut === 'ARCHIVE',
        realisationsVerifiees: false,
        documentsVerifies: false,
        bilansConsultes: false
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    mandats.unshift(newMandat);
    this.saveMandats(mandats);
    return newMandat;
  }

  static updateMandat(id: string, updates: Partial<Mandat>): Mandat[] {
    const mandats = this.getMandats();
    const idx = mandats.findIndex((m) => m.id === id);
    if (idx !== -1) {
      const normalizedBureau = updates.bureau
        ? normalizeMandatBureau(updates.bureau)
        : mandats[idx].bureau
        ? normalizeMandatBureau(mandats[idx].bureau)
        : undefined;
      const syncedResponsables =
        normalizedBureau && hasMandatBureauContent(normalizedBureau)
          ? buildResponsablesFromBureau(normalizedBureau)
          : updates.responsables ?? mandats[idx].responsables;

      mandats[idx] = {
        ...mandats[idx],
        ...updates,
        bureau: normalizedBureau,
        responsables: syncedResponsables,
        updatedAt: new Date().toISOString()
      };
      this.saveMandats(mandats);
    }
    return mandats;
  }

  static deleteMandat(id: string): Mandat[] {
    const current = this.getMandats();
    const target = current.find((m) => m.id === id);
    if (target) {
      const commissionBilanDocs = Object.values(target.bilanParCommission || {}).flatMap(
        (b) => (b?.documentsBilan || []).map((d) => d.id)
      );
      const docIds = [
        ...(target.documents || []).map((d) => d.id),
        ...(target.realisations || []).flatMap((r) => (r.documents || []).map((d) => d.id)),
        ...(target.bilan?.documentsBilan || []).map((d) => d.id),
        ...commissionBilanDocs
      ];
      (target.realisations || []).forEach((r) => this.markDeleted(MANDATS_DELETED_REAL_IDS_KEY, r.id));
      docIds.forEach((docId) => this.markDeleted(MANDATS_DELETED_DOC_IDS_KEY, docId));
      void deleteAttachmentsFromDB(docIds);
    }
    this.markDeleted(MANDATS_DELETED_IDS_KEY, id);
    const mandats = current.filter((m) => m.id !== id);
    this.saveMandats(mandats);
    return mandats;
  }

  // Realisations Sub-management
  static addRealisation(
    mandatId: string,
    realisation: Omit<MandatRealisation, 'id' | 'mandatId' | 'createdAt'>
  ): Mandat[] {
    const mandats = this.getMandats();
    const idx = mandats.findIndex((m) => m.id === mandatId);
    if (idx !== -1) {
      const commission = realisation.commission || inferCommissionForRealisation(realisation);
      const newReal: MandatRealisation = {
        ...realisation,
        commission,
        id: `real-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        mandatId,
        documents: (realisation.documents || []).map((d) => ({ ...d, commission })),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      mandats[idx].realisations = [newReal, ...(mandats[idx].realisations || [])];
      mandats[idx].bilan = this.buildSyncedGlobalBilan(mandats[idx]);
      mandats[idx].updatedAt = new Date().toISOString();
      this.saveMandats(mandats);
    }
    return mandats;
  }

  static updateRealisation(mandatId: string, realId: string, updates: Partial<MandatRealisation>): Mandat[] {
    const mandats = this.getMandats();
    const mIdx = mandats.findIndex((m) => m.id === mandatId);
    if (mIdx !== -1) {
      mandats[mIdx].realisations = (mandats[mIdx].realisations || []).map((r) => {
        if (r.id === realId) {
          if (updates.documents) {
            const nextDocIds = new Set(updates.documents.map((d) => d.id));
            const removedDocIds = (r.documents || []).filter((d) => !nextDocIds.has(d.id)).map((d) => d.id);
            removedDocIds.forEach((docId) => this.markDeleted(MANDATS_DELETED_DOC_IDS_KEY, docId));
            void deleteAttachmentsFromDB(removedDocIds);
          }
          return {
            ...r,
            ...updates,
            updatedAt: new Date().toISOString()
          };
        }
        return r;
      });
      mandats[mIdx].bilan = this.buildSyncedGlobalBilan(mandats[mIdx]);
      mandats[mIdx].updatedAt = new Date().toISOString();
      this.saveMandats(mandats);
    }
    return mandats;
  }

  static deleteRealisation(mandatId: string, realId: string): Mandat[] {
    this.markDeleted(MANDATS_DELETED_REAL_IDS_KEY, realId);
    const mandats = this.getMandats();
    const mIdx = mandats.findIndex((m) => m.id === mandatId);
    if (mIdx !== -1) {
      const targetReal = (mandats[mIdx].realisations || []).find((r) => r.id === realId);
      if (targetReal) {
        const docIds = (targetReal.documents || []).map((d) => d.id);
        docIds.forEach((docId) => this.markDeleted(MANDATS_DELETED_DOC_IDS_KEY, docId));
        void deleteAttachmentsFromDB(docIds);
      }
      mandats[mIdx].realisations = (mandats[mIdx].realisations || []).filter((r) => r.id !== realId);
      // Detach document links to deleted realisation
      mandats[mIdx].documents = (mandats[mIdx].documents || []).map((d) =>
        d.realisationId === realId ? { ...d, realisationId: undefined } : d
      );
      mandats[mIdx].bilan = this.buildSyncedGlobalBilan(mandats[mIdx]);
      mandats[mIdx].updatedAt = new Date().toISOString();
      this.saveMandats(mandats);
    }
    return mandats;
  }

  // Documents linked to Mandat
  static addDocumentToMandat(
    mandatId: string,
    doc: Omit<MandatDocument, 'id' | 'dateAjout'> & { id?: string }
  ): Mandat[] {
    return this.addMultipleDocumentsToMandat(mandatId, [doc]);
  }

  static addMultipleDocumentsToMandat(
    mandatId: string,
    docs: Array<Omit<MandatDocument, 'id' | 'dateAjout'> & { id?: string }>
  ): Mandat[] {
    const mandats = this.getMandats();
    const mIdx = mandats.findIndex((m) => m.id === mandatId);
    if (mIdx !== -1 && docs.length > 0) {
      const todayFr = new Date().toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
      const todayIso = new Date().toISOString().split('T')[0];

      const newDocs: MandatDocument[] = docs.map((doc, idx) => {
        const { url: _ignoredUrl, ...cleanDoc } = doc;
        const commission = cleanDoc.commission || inferCommissionForDocument(cleanDoc);
        return {
          ...cleanDoc,
          id: cleanDoc.id || `doc-m-${Date.now()}-${idx}-${Math.floor(Math.random() * 1000)}`,
          commission,
          category: normalizeDocCategoryLabel(cleanDoc.category, commission),
          docType: inferDocumentType(cleanDoc.name, cleanDoc.type, cleanDoc.docType),
          dateDocument: cleanDoc.dateDocument || todayIso,
          dateAjout: todayFr
        };
      });

      mandats[mIdx].documents = [...newDocs, ...(mandats[mIdx].documents || [])];
      mandats[mIdx].updatedAt = new Date().toISOString();
      this.saveMandats(mandats);
    }
    return mandats;
  }

  static updateDocumentInMandat(
    mandatId: string,
    docId: string,
    updates: Partial<MandatDocument>
  ): Mandat[] {
    const mandats = this.getMandats();
    const mIdx = mandats.findIndex((m) => m.id === mandatId);
    if (mIdx !== -1) {
      mandats[mIdx].documents = (mandats[mIdx].documents || []).map((d) => {
        if (d.id !== docId) return d;
        const { url: _ignoredUrl, ...cleanUpdates } = updates;
        const commission = cleanUpdates.commission || d.commission || 'SECRETARIAT_COMMUNICATION';
        const nextName = cleanUpdates.name || d.name;
        const nextType = cleanUpdates.type || d.type;
        return {
          ...d,
          ...cleanUpdates,
          commission,
          category: normalizeDocCategoryLabel(cleanUpdates.category || d.category, commission),
          docType: inferDocumentType(nextName, nextType, cleanUpdates.docType),
          updatedAt: new Date().toISOString()
        };
      });
      mandats[mIdx].updatedAt = new Date().toISOString();
      this.saveMandats(mandats);
    }
    return mandats;
  }

  static deleteDocumentFromMandat(mandatId: string, docId: string): Mandat[] {
    this.markDeleted(MANDATS_DELETED_DOC_IDS_KEY, docId);
    void deleteAttachmentFromDB(docId);
    const mandats = this.getMandats();
    const mIdx = mandats.findIndex((m) => m.id === mandatId);
    if (mIdx !== -1) {
      mandats[mIdx].documents = (mandats[mIdx].documents || []).filter((d) => d.id !== docId);
      mandats[mIdx].updatedAt = new Date().toISOString();
      this.saveMandats(mandats);
    }
    return this.getMandats();
  }

  static deleteDocumentFromRealisation(mandatId: string, realId: string, docId: string): Mandat[] {
    this.markDeleted(MANDATS_DELETED_DOC_IDS_KEY, docId);
    void deleteAttachmentFromDB(docId);
    const mandats = this.getMandats();
    const mIdx = mandats.findIndex((m) => m.id === mandatId);
    if (mIdx !== -1) {
      mandats[mIdx].realisations = (mandats[mIdx].realisations || []).map((r) => {
        if (r.id === realId) {
          return {
            ...r,
            documents: (r.documents || []).filter((d) => d.id !== docId),
            updatedAt: new Date().toISOString()
          };
        }
        return r;
      });
      mandats[mIdx].updatedAt = new Date().toISOString();
      this.saveMandats(mandats);
    }
    return this.getMandats();
  }

  static buildSyncedGlobalBilan(mandat: Mandat): MandatBilan {
    const existingGlobal = mandat.bilan;
    const perComm = mandat.bilanParCommission || {};
    const realisations = mandat.realisations || [];

    const commBlocks = [
      { id: 'SECRETARIAT_COMMUNICATION' as CommissionId, label: 'Secrétariat et Communication' },
      { id: 'SOCIALE_FINANCE' as CommissionId, label: 'Sociale et Finance' },
      { id: 'DA3WA' as CommissionId, label: 'Da3wa' }
    ];

    const collectSection = (
      getter: (b: MandatBilan | undefined, commId: CommissionId) => string | undefined
    ): string => {
      return commBlocks
        .map(({ id, label }) => {
          const text = getter(perComm[id], id)?.trim();
          return text ? `[${label}]\n${text}` : '';
        })
        .filter(Boolean)
        .join('\n\n');
    };

    const objectifsInitiaux = collectSection((b, commId) => {
      if (b?.objectifsInitiaux?.trim()) return b.objectifsInitiaux;
      const commReals = realisations.filter((r) => inferCommissionForRealisation(r) === commId);
      if (commReals.length === 0) return undefined;
      return commReals
        .map((r) => `• ${r.titre}${r.resultatsAttendus ? ` — ${r.resultatsAttendus}` : ''}`)
        .join('\n');
    });

    const objectifsRealises = collectSection((b, commId) => {
      if (b?.objectifsRealises?.trim()) return b.objectifsRealises;
      const doneReals = realisations.filter(
        (r) =>
          inferCommissionForRealisation(r) === commId &&
          (r.statut === 'TERMINE' || r.statut === 'ARCHIVE')
      );
      return doneReals.length > 0 ? doneReals.map((r) => `• ${r.titre}`).join('\n') : undefined;
    });

    const objectifsNonRealises = collectSection((b, commId) => {
      if (b?.objectifsNonRealises?.trim()) return b.objectifsNonRealises;
      const openReals = realisations.filter(
        (r) =>
          inferCommissionForRealisation(r) === commId &&
          r.statut !== 'TERMINE' &&
          r.statut !== 'ARCHIVE'
      );
      return openReals.length > 0
        ? openReals
            .map((r) => `• ${r.titre} (${r.statut === 'EN_COURS' ? 'En cours' : 'À faire'})`)
            .join('\n')
        : undefined;
    });

    const difficultes = collectSection((b) => b?.difficultes);

    const resultats = collectSection((b, commId) => {
      if (b?.resultats?.trim()) return b.resultats;
      const withInd = realisations.filter(
        (r) => inferCommissionForRealisation(r) === commId && Boolean(r.indicateurs?.trim())
      );
      return withInd.length > 0
        ? withInd.map((r) => `• ${r.titre} : ${r.indicateurs}`).join('\n')
        : undefined;
    });

    const recommandationsSuivant = collectSection((b) => b?.recommandationsSuivant);

    const statuses = commBlocks.map(({ id }) => perComm[id]?.statut);
    const allValidated = statuses.every((s) => s === 'VALIDE');
    const allReady = statuses.every((s) => s === 'PRET' || s === 'VALIDE');

    return {
      ...existingGlobal,
      statut: allValidated ? 'VALIDE' : allReady ? 'PRET' : 'BROUILLON',
      objectifsInitiaux: objectifsInitiaux || existingGlobal?.objectifsInitiaux || '',
      objectifsRealises: objectifsRealises || existingGlobal?.objectifsRealises || '',
      objectifsNonRealises: objectifsNonRealises || existingGlobal?.objectifsNonRealises || '',
      difficultes: difficultes || existingGlobal?.difficultes || '',
      resultats: resultats || existingGlobal?.resultats || '',
      recommandationsSuivant:
        recommandationsSuivant || existingGlobal?.recommandationsSuivant || '',
      dateBilan: new Date().toISOString().split('T')[0],
      redigePar: existingGlobal?.redigePar || 'Bureau Exécutif National (Synthèse synchronisée)'
    };
  }

  static syncGlobalBilan(mandatId: string): Mandat[] {
    const mandats = this.getMandats();
    const mIdx = mandats.findIndex((m) => m.id === mandatId);
    if (mIdx !== -1) {
      mandats[mIdx].bilan = this.buildSyncedGlobalBilan(mandats[mIdx]);
      mandats[mIdx].updatedAt = new Date().toISOString();
      this.saveMandats(mandats);
    }
    return mandats;
  }

  // Bilan saving (Global or Commission-specific)
  static saveBilan(mandatId: string, bilan: MandatBilan, commission?: CommissionId): Mandat[] {
    const targetCommission = commission || bilan.commission;
    if (targetCommission) {
      return this.saveCommissionBilan(mandatId, targetCommission, bilan);
    }
    const mandats = this.getMandats();
    const mIdx = mandats.findIndex((m) => m.id === mandatId);
    if (mIdx !== -1) {
      mandats[mIdx].bilan = {
        ...bilan,
        statut: bilan.statut || 'BROUILLON',
        dateBilan: bilan.dateBilan || new Date().toISOString().split('T')[0]
      };
      mandats[mIdx].updatedAt = new Date().toISOString();
      this.saveMandats(mandats);
    }
    return mandats;
  }

  static saveCommissionBilan(mandatId: string, commission: CommissionId, bilan: MandatBilan): Mandat[] {
    const mandats = this.getMandats();
    const mIdx = mandats.findIndex((m) => m.id === mandatId);
    if (mIdx !== -1) {
      mandats[mIdx].bilanParCommission = {
        ...(mandats[mIdx].bilanParCommission || {}),
        [commission]: {
          ...bilan,
          commission,
          statut: bilan.statut || 'BROUILLON',
          dateBilan: bilan.dateBilan || new Date().toISOString().split('T')[0]
        }
      };
      // Synchronize Global Mandat Bilan automatically with the 3 commissions
      mandats[mIdx].bilan = this.buildSyncedGlobalBilan(mandats[mIdx]);
      mandats[mIdx].updatedAt = new Date().toISOString();
      this.saveMandats(mandats);
    }
    return mandats;
  }

  // Mandat Closure & Transmission workflow
  static updateCloture(mandatId: string, updates: Partial<MandatCloture>): Mandat[] {
    const mandats = this.getMandats();
    const mIdx = mandats.findIndex((m) => m.id === mandatId);
    if (mIdx !== -1) {
      mandats[mIdx].cloture = {
        ...(mandats[mIdx].cloture || {}),
        ...updates
      };
      mandats[mIdx].updatedAt = new Date().toISOString();
      this.saveMandats(mandats);
    }
    return mandats;
  }

  static closeAndArchiveMandat(mandatId: string, cloturePar: string = 'Bureau National'): Mandat[] {
    const mandats = this.getMandats();
    const mIdx = mandats.findIndex((m) => m.id === mandatId);
    if (mIdx !== -1) {
      const todayIso = new Date().toISOString().split('T')[0];
      mandats[mIdx] = {
        ...mandats[mIdx],
        statut: 'ARCHIVE',
        bilan: mandats[mIdx].bilan
          ? { ...mandats[mIdx].bilan, statut: 'VALIDE', dateBilan: mandats[mIdx].bilan?.dateBilan || todayIso }
          : mandats[mIdx].bilan,
        cloture: {
          ...(mandats[mIdx].cloture || {}),
          estCloture: true,
          dateCloture: todayIso,
          cloturePar,
          realisationsVerifiees: true,
          documentsVerifies: true,
          bilansConsultes: true
        },
        updatedAt: new Date().toISOString()
      };
      this.saveMandats(mandats);
    }
    return mandats;
  }
}
