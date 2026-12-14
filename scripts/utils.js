import { MODULE } from './constants.js';

export let Utils = null;

Hooks.once('tokenActionHudCoreApiReady', async (coreModule) => {
  Utils = class Utils {
    /**
     * Récupère un paramètre du module
     * @param {string} key
     * @param {*} defaultValue
     * @returns {*}
     */
    static getSetting(key, defaultValue = null) {
      let value = defaultValue ?? null;
      try {
        value = game.settings.get(MODULE.ID, key);
      } catch {
        coreModule.api.Logger.debug(`Paramètre '${key}' introuvable`);
      }
      return value;
    }

    /**
     * Modifie un paramètre du module
     * @param {string} key
     * @param {*} value
     */
    static async setSetting(key, value) {
      try {
        await game.settings.set(MODULE.ID, key, value);
        coreModule.api.Logger.debug(`Paramètre '${key}' défini à '${value}'`);
      } catch {
        coreModule.api.Logger.debug(`Paramètre '${key}' introuvable`);
      }
    }

    /**
     * Localise une clé i18n avec repli propre
     * @param {string} key
     * @param {string} [fallback='']
     * @returns {string}
     */
    static i18n(key, fallback = '') {
      if (key && game.i18n?.has?.(key)) {
        return game.i18n.localize(key);
      }
      return fallback || coreModule.api.Utils.i18n(key);
    }
  };
});
