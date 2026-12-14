import { MODULE } from './constants.js';

/**
 * Enregistre les paramètres spécifiques du module Token Action HUD pour Nephilim 2E.
 * @param {Function} coreUpdate Fonction de rafraîchissement fournie par TAH Core
 */
export function register(coreUpdate) {
  game.settings.register(MODULE.ID, 'showUntrainedSkills', {
    name: game.i18n.localize('tokenActionHud.nephilim2e.settings.showUntrainedSkills.name'),
    hint: game.i18n.localize('tokenActionHud.nephilim2e.settings.showUntrainedSkills.hint'),
    scope: 'client',
    config: true,
    type: Boolean,
    default: false,
    onChange: (value) => {
      coreUpdate(value);
    },
  });

  game.settings.register(MODULE.ID, 'showZeroOccultCircles', {
    name: game.i18n.localize('tokenActionHud.nephilim2e.settings.showZeroOccultCircles.name'),
    hint: game.i18n.localize('tokenActionHud.nephilim2e.settings.showZeroOccultCircles.hint'),
    scope: 'client',
    config: true,
    type: Boolean,
    default: false,
    onChange: (value) => {
      coreUpdate(value);
    },
  });

  game.settings.register(MODULE.ID, 'showCthulhuHack', {
    name: game.i18n.localize('tokenActionHud.nephilim2e.settings.showCthulhuHack.name'),
    hint: game.i18n.localize('tokenActionHud.nephilim2e.settings.showCthulhuHack.hint'),
    scope: 'client',
    config: true,
    type: Boolean,
    default: true,
    onChange: (value) => {
      coreUpdate(value);
    },
  });
}
