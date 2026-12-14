/**
 * Constantes du module Token Action HUD pour Nephilim 2E (Foundry V14)
 */
export const MODULE = {
  ID: 'nephilime2e-token-action-hud',
};

export const CORE_MODULE = {
  ID: 'token-action-hud-core',
};

export const SYSTEM = {
  ID: 'nephilim2e',
};

/**
 * Version minimale requise de Token Action HUD Core (2.1.x pour Foundry V13/V14)
 */
export const REQUIRED_CORE_MODULE_VERSION = '2.1';

/**
 * Types d'acteurs supportés par le système nephilim2e
 */
export const ACTOR_TYPES = ['nephilim', 'humain', 'creature'];

/**
 * Types d'objets du système nephilim2e (clic droit = ouvrir la fiche)
 */
export const ITEM_ACTION_TYPES = [
  'arme',
  'armure',
  'sortilege',
  'invocation',
  'formule',
  'incarnation',
  'equipement',
];

/**
 * Identifiants des types d'actions encodées dans encodedValue
 */
export const ACTION_TYPE = {
  VISION_KA: 'visionKa',
  KA_ELEMENT: 'kaElement',
  CREATURE_KA: 'creatureKa',
  KHAIBA: 'khaiba',
  NARCOSE: 'narcose',
  CARACTERISTIQUE: 'caracteristique',
  SUBSTAT: 'substat',
  SAUVEGARDE: 'sauvegarde',
  RESSOURCE: 'ressource',
  COMPETENCE: 'competence',
  SPECIALITE: 'specialite',
  COMPETENCE_HUMAIN: 'competenceHumain',
  SCIENCE_CERCLE: 'scienceCercle',
  SORTILEGE: 'sortilege',
  INVOCATION: 'invocation',
  FORMULE: 'formule',
  RESET_ALCHIMIE: 'resetAlchimie',
  ARME: 'arme',
  ARMURE: 'armure',
  RESISTANCE_DOULEUR: 'resistanceDouleur',
  RESOUDRE_DOMMAGES: 'resoudreDommages',
  TOGGLE_SOIGNE: 'toggleSoigne',
  INCARNATION: 'incarnation',
  EQUIPEMENT: 'equipement',
  ACTIVE_EFFECT: 'activeEffect',
  OUTIL: 'outil',
  UTILITY: 'utility',
};

/**
 * Groupes système disponibles dans le HUD
 */
export const GROUP = {
  // Pentacle & Caractéristiques
  kaElements: { id: 'kaElements', name: 'tokenActionHud.nephilim2e.groups.kaElements', type: 'system' },
  caracteristiques: { id: 'caracteristiques', name: 'tokenActionHud.nephilim2e.groups.caracteristiques', type: 'system' },
  sauvegardes: { id: 'sauvegardes', name: 'tokenActionHud.nephilim2e.groups.sauvegardes', type: 'system' },
  ressources: { id: 'ressources', name: 'tokenActionHud.nephilim2e.groups.ressources', type: 'system' },

  // Compétences
  favoris: { id: 'favoris', name: 'tokenActionHud.nephilim2e.groups.favoris', type: 'system' },
  confrontation: { id: 'confrontation', name: 'NEPHILIM2E.Groupes.Confrontation', type: 'system' },
  savoir: { id: 'savoir', name: 'NEPHILIM2E.Groupes.Savoir', type: 'system' },
  adaptation: { id: 'adaptation', name: 'NEPHILIM2E.Groupes.Adaptation', type: 'system' },
  societe: { id: 'societe', name: 'NEPHILIM2E.Groupes.Societe', type: 'system' },
  arts: { id: 'arts', name: 'NEPHILIM2E.Groupes.Arts', type: 'system' },
  techniques: { id: 'techniques', name: 'NEPHILIM2E.Groupes.Techniques', type: 'system' },
  discretion: { id: 'discretion', name: 'NEPHILIM2E.Groupes.Discretion', type: 'system' },
  tradition: { id: 'tradition', name: 'NEPHILIM2E.Groupes.Tradition', type: 'system' },
  langues: { id: 'langues', name: 'NEPHILIM2E.Groupes.Langues', type: 'system' },
  competencesHumain: { id: 'competencesHumain', name: 'tokenActionHud.nephilim2e.groups.competencesHumain', type: 'system' },

  // Combat & Santé
  armes: { id: 'armes', name: 'tokenActionHud.nephilim2e.groups.armes', type: 'system' },
  armures: { id: 'armures', name: 'tokenActionHud.nephilim2e.groups.armures', type: 'system' },
  defense: { id: 'defense', name: 'tokenActionHud.nephilim2e.groups.defense', type: 'system' },

  // Sciences Occultes
  cerclesOccultes: { id: 'cerclesOccultes', name: 'tokenActionHud.nephilim2e.groups.cerclesOccultes', type: 'system' },
  sortileges: { id: 'sortileges', name: 'tokenActionHud.nephilim2e.groups.sortileges', type: 'system' },
  invocations: { id: 'invocations', name: 'tokenActionHud.nephilim2e.groups.invocations', type: 'system' },
  formules: { id: 'formules', name: 'tokenActionHud.nephilim2e.groups.formules', type: 'system' },

  // Équipement & Incarnations
  incarnations: { id: 'incarnations', name: 'tokenActionHud.nephilim2e.groups.incarnations', type: 'system' },
  equipements: { id: 'equipements', name: 'tokenActionHud.nephilim2e.groups.equipements', type: 'system' },

  // Utilitaires & Effets
  outilsNephilim: { id: 'outilsNephilim', name: 'tokenActionHud.nephilim2e.groups.outilsNephilim', type: 'system' },
  activeEffects: { id: 'activeEffects', name: 'tokenActionHud.nephilim2e.groups.activeEffects', type: 'system' },
  utility: { id: 'utility', name: 'tokenActionHud.nephilim2e.groups.utility', type: 'system' },
};
