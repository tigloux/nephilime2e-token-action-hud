import { GROUP } from './constants.js';

export let DEFAULTS = null;

Hooks.once('tokenActionHudCoreApiReady', async (coreModule) => {
  const groups = foundry.utils.deepClone(GROUP);
  Object.values(groups).forEach((group) => {
    group.name = coreModule.api.Utils.i18n(group.name);
    group.listName = `Groupe : ${coreModule.api.Utils.i18n(group.listName ?? group.name)}`;
  });

  const groupsArray = Object.values(groups);

  DEFAULTS = {
    layout: [
      {
        nestId: 'pentacle',
        id: 'pentacle',
        name: coreModule.api.Utils.i18n('tokenActionHud.nephilim2e.tabs.pentacle'),
        groups: [
          { ...groups.kaElements, nestId: 'pentacle_kaElements' },
          { ...groups.caracteristiques, nestId: 'pentacle_caracteristiques' },
          { ...groups.sauvegardes, nestId: 'pentacle_sauvegardes' },
          { ...groups.ressources, nestId: 'pentacle_ressources' },
        ],
      },
      {
        nestId: 'competences',
        id: 'competences',
        name: coreModule.api.Utils.i18n('tokenActionHud.nephilim2e.tabs.competences'),
        groups: [
          { ...groups.favoris, nestId: 'competences_favoris' },
          { ...groups.competencesHumain, nestId: 'competences_competencesHumain' },
          { ...groups.confrontation, nestId: 'competences_confrontation' },
          { ...groups.savoir, nestId: 'competences_savoir' },
          { ...groups.adaptation, nestId: 'competences_adaptation' },
          { ...groups.societe, nestId: 'competences_societe' },
          { ...groups.arts, nestId: 'competences_arts' },
          { ...groups.techniques, nestId: 'competences_techniques' },
          { ...groups.discretion, nestId: 'competences_discretion' },
          { ...groups.tradition, nestId: 'competences_tradition' },
          { ...groups.langues, nestId: 'competences_langues' },
        ],
      },
      {
        nestId: 'combat',
        id: 'combat',
        name: coreModule.api.Utils.i18n('tokenActionHud.nephilim2e.tabs.combat'),
        groups: [
          { ...groups.armes, nestId: 'combat_armes' },
          { ...groups.armures, nestId: 'combat_armures' },
          { ...groups.defense, nestId: 'combat_defense' },
        ],
      },
      {
        nestId: 'occulte',
        id: 'occulte',
        name: coreModule.api.Utils.i18n('tokenActionHud.nephilim2e.tabs.occulte'),
        groups: [
          { ...groups.cerclesOccultes, nestId: 'occulte_cerclesOccultes' },
          { ...groups.sortileges, nestId: 'occulte_sortileges' },
          { ...groups.invocations, nestId: 'occulte_invocations' },
          { ...groups.formules, nestId: 'occulte_formules' },
        ],
      },
      {
        nestId: 'equipement',
        id: 'equipement',
        name: coreModule.api.Utils.i18n('tokenActionHud.nephilim2e.tabs.equipement'),
        groups: [
          { ...groups.incarnations, nestId: 'equipement_incarnations' },
          { ...groups.equipements, nestId: 'equipement_equipements' },
        ],
      },
      {
        nestId: 'utility',
        id: 'utility',
        name: coreModule.api.Utils.i18n('tokenActionHud.nephilim2e.tabs.utility'),
        groups: [
          { ...groups.outilsNephilim, nestId: 'utility_outilsNephilim' },
          { ...groups.activeEffects, nestId: 'utility_activeEffects' },
          { ...groups.utility, nestId: 'utility_utility' },
        ],
      },
    ],
    groups: groupsArray,
  };
});
