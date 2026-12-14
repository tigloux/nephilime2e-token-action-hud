import { ACTION_TYPE, GROUP } from './constants.js';
import { Utils } from './utils.js';

export let ActionHandler = null;

const CERCLE_ORDER = {
  basse: 1,
  haute: 2,
  grandSecret: 3,
  premier: 1,
  deuxieme: 2,
  troisieme: 3,
  oeuvreNoir: 1,
  oeuvreBlanc: 2,
  oeuvreRouge: 3,
};

Hooks.once('tokenActionHudCoreApiReady', async (coreModule) => {
  ActionHandler = class ActionHandler extends coreModule.api.ActionHandler {
    /**
     * Construit les actions du HUD pour le ou les tokens sélectionnés.
     * @override
     */
    async buildSystemActions(groupIds) {
      const controlled = game.canvas.tokens?.controlled ?? [];
      if (controlled.length > 1) {
        await this.#buildMultipleTokenActions();
        return;
      }

      if (!this.actor) return;

      this.showUntrainedSkills = Utils.getSetting('showUntrainedSkills', false);
      this.showZeroOccultCircles = Utils.getSetting('showZeroOccultCircles', false);
      this.showCthulhuHack = Utils.getSetting('showCthulhuHack', true);

      switch (this.actor.type) {
        case 'nephilim':
          this.#buildNephilimActions();
          break;
        case 'humain':
          this.#buildHumainActions();
          break;
        case 'creature':
          this.#buildCreatureActions();
          break;
      }
    }

    /* -------------------------------------------- */
    /* Actions Multi-tokens                         */
    /* -------------------------------------------- */

    async #buildMultipleTokenActions() {
      const actions = [
        {
          id: 'multi-initiative',
          name: Utils.i18n('tokenActionHud.nephilim2e.actions.initiative', 'Initiative'),
          encodedValue: [ACTION_TYPE.UTILITY, 'initiative'].join(this.delimiter),
        },
      ];

      if (game.user.isGM) {
        actions.push({
          id: 'multi-visibility',
          name: Utils.i18n('tokenActionHud.nephilim2e.actions.toggleVisibility', 'Basculer visibilité'),
          encodedValue: [ACTION_TYPE.UTILITY, 'toggleVisibility'].join(this.delimiter),
        });
      }

      this.addActions(actions, { id: GROUP.utility.id, type: 'system' });
      this.#buildOutilsNephilim(false);
    }

    /* -------------------------------------------- */
    /* Acteur : Nephilim                            */
    /* -------------------------------------------- */

    #buildNephilimActions() {
      this.#buildNephilimKaElements();
      this.#buildNephilimCaracteristiques();
      if (this.showCthulhuHack) {
        this.#buildNephilimSauvegardes();
        this.#buildNephilimRessources();
      }
      this.#buildNephilimCompetences();
      this.#buildArmes();
      this.#buildArmures();
      this.#buildDefenseEtSante(true);
      this.#buildCerclesOccultes();
      this.#buildSortileges();
      this.#buildInvocations();
      this.#buildFormules();
      this.#buildIncarnations();
      this.#buildEquipements();
      this.#buildOutilsNephilim(true);
      this.#buildActiveEffects();
      this.#buildTokenUtility();
    }

    #buildNephilimKaElements() {
      const cfg = CONFIG.NEPHILIM2E;
      const sys = this.actor.system;
      const actions = [];

      // Vision-Ka
      actions.push({
        id: 'vision-ka',
        name: 'Vision-Ka',
        info1: { text: `${sys.ka?.visionKa ?? 0}%` },
        encodedValue: [ACTION_TYPE.VISION_KA, 'visionKa'].join(this.delimiter),
        tooltip: `Ka (${sys.ka?.valeur ?? 0}) × 3`,
      });

      // 5 Ka-éléments du Pentacle
      const dominant = sys.pentacle?.dominant;
      for (const [elemKey, elCfg] of Object.entries(cfg.kaElements ?? {})) {
        const elData = sys.pentacle?.elements?.[elemKey];
        if (!elData) continue;
        const label = Utils.i18n(elCfg.label, elemKey);
        const modAstro = typeof this.actor.getModificateurAstrologique === 'function'
          ? this.actor.getModificateurAstrologique(elemKey)
          : 0;
        const astroText = modAstro > 0 ? `+${modAstro}` : (modAstro < 0 ? `${modAstro}` : '');
        const star = dominant === elemKey ? '★ ' : '';

        actions.push({
          id: `ka-${elemKey}`,
          name: `${star}${label}`,
          info1: { text: `${elData.valeur}` },
          info2: astroText ? { text: astroText } : undefined,
          encodedValue: [ACTION_TYPE.KA_ELEMENT, elemKey].join(this.delimiter),
          tooltip: `Ka-${label} (${elData.rangLabel ?? ''})${astroText ? ` | Astro ${astroText}` : ''}`,
        });
      }

      // Khaïba & Narcose
      actions.push({
        id: 'khaiba',
        name: 'Khaïba',
        info1: { text: `${sys.khaiba?.valeur ?? 0}%` },
        encodedValue: [ACTION_TYPE.KHAIBA, 'khaiba'].join(this.delimiter),
      });

      actions.push({
        id: 'narcose',
        name: 'Narcose',
        encodedValue: [ACTION_TYPE.NARCOSE, 'narcose'].join(this.delimiter),
      });

      this.addActions(actions, { id: GROUP.kaElements.id, type: 'system' });
    }

    #buildNephilimCaracteristiques() {
      const cfg = CONFIG.NEPHILIM2E;
      const sys = this.actor.system;
      const actions = [];

      for (const [key, cCfg] of Object.entries(cfg.caracteristiques ?? {})) {
        const cData = sys.simulacre?.caracteristiques?.[key];
        if (!cData) continue;
        actions.push({
          id: `carac-${key}`,
          name: `${cCfg.abbr} (${cCfg.jetNom})`,
          info1: { text: `${cData.total}` },
          encodedValue: [ACTION_TYPE.CARACTERISTIQUE, key].join(this.delimiter),
          tooltip: `${Utils.i18n(cCfg.label, cCfg.abbr)} : base ${cData.base} + Ka ${cData.bonusKa} = ${cData.total}`,
        });
      }

      // Potentiels du Simulacre (Ka-Soleil, Niveau Social, Éducation)
      const substats = [
        { field: 'kaSoleil', label: 'Ka-Soleil' },
        { field: 'niveauSocial', label: 'Niv. Social' },
        { field: 'education', label: 'Éducation' },
      ];
      for (const st of substats) {
        const val = Number(sys.simulacre?.[st.field]) || 0;
        actions.push({
          id: `substat-${st.field}`,
          name: st.label,
          info1: { text: `${val}` },
          encodedValue: [ACTION_TYPE.SUBSTAT, st.field, st.label].join(this.delimiter),
          tooltip: `Jet de Potentiel ${st.label} (${val} × 3 = ${val * 3}%)`,
        });
      }

      this.addActions(actions, { id: GROUP.caracteristiques.id, type: 'system' });
    }

    #buildNephilimSauvegardes() {
      const cfg = CONFIG.NEPHILIM2E;
      const sys = this.actor.system;
      const actions = [];

      for (const [key, cCfg] of Object.entries(cfg.caracteristiques ?? {})) {
        const cData = sys.simulacre?.caracteristiques?.[key];
        if (!cData) continue;
        actions.push({
          id: `save-${key}`,
          name: `Sauv. ${cCfg.abbr}`,
          info1: { text: `${cData.total}` },
          encodedValue: [ACTION_TYPE.SAUVEGARDE, key].join(this.delimiter),
          tooltip: `Sauvegarde 1d20 ≤ ${cData.total} (${cCfg.abbr})`,
        });
      }

      this.addActions(actions, { id: GROUP.sauvegardes.id, type: 'system' });
    }

    #buildNephilimRessources() {
      const cfg = CONFIG.NEPHILIM2E;
      const sys = this.actor.system;
      const actions = [];

      for (const [key, rCfg] of Object.entries(cfg.ressourcesCthulhu ?? {})) {
        const rData = sys.ressources?.[key];
        if (!rData) continue;
        const label = Utils.i18n(rCfg.label, key);
        const de = rData.de ?? '0';
        actions.push({
          id: `res-${key}`,
          name: label,
          info1: { text: de === '0' ? 'Épuisé' : de },
          encodedValue: [ACTION_TYPE.RESSOURCE, key].join(this.delimiter),
          tooltip: `Dé de Ressource ${label} (${de}) — Dégrade sur 1-2`,
        });
      }

      this.addActions(actions, { id: GROUP.ressources.id, type: 'system' });
    }

    #buildNephilimCompetences() {
      const cfg = CONFIG.NEPHILIM2E;
      const sys = this.actor.system;
      const favorisActions = [];

      for (const [groupKey, gCfg] of Object.entries(cfg.groupesCompetences ?? {})) {
        const base = Number(sys.bases?.[groupKey]) || 0;
        const groupActions = [];

        // Compétences fixes
        for (const skillKey of gCfg.competences ?? []) {
          const sData = sys.competences?.[groupKey]?.[skillKey];
          if (!sData) continue;

          const nep = Number(sData.nephilim) || 0;
          const sim = Number(sData.simulacre) || 0;
          const isFav = Boolean(sData.favori);

          const totalNep = base + nep;
          const totalSim = base + sim;
          const label = Utils.i18n(`NEPHILIM2E.Competences.${skillKey}`, skillKey);
          const infoText = totalNep === totalSim ? `${totalNep}%` : `${totalNep}/${totalSim}%`;

          const action = {
            id: `comp-${groupKey}-${skillKey}`,
            name: isFav ? `★ ${label}` : label,
            info1: { text: infoText },
            encodedValue: [ACTION_TYPE.COMPETENCE, groupKey, skillKey].join(this.delimiter),
            tooltip: `${label} — Nephilim : ${totalNep}% | Simulacre : ${totalSim}% (Maj+clic = jet rapide)`,
          };

          if (isFav) {
            favorisActions.push({ ...action, id: `fav-${action.id}` });
          }

          if (this.showUntrainedSkills || nep > 0 || sim > 0 || isFav) {
            groupActions.push(action);
          }
        }

        // Spécialités du groupe
        const specialites = (sys.specialites ?? [])
          .map((sp, index) => ({ sp, index }))
          .filter(({ sp }) => sp.groupe === groupKey);

        for (const { sp, index } of specialites) {
          const nep = Number(sp.nephilim) || 0;
          const sim = Number(sp.simulacre) || 0;
          const isFav = Boolean(sp.favori);
          const totalNep = base + nep;
          const totalSim = base + sim;
          const label = sp.nom || 'Spécialité';
          const infoText = totalNep === totalSim ? `${totalNep}%` : `${totalNep}/${totalSim}%`;

          const action = {
            id: `spec-${index}`,
            name: isFav ? `★ ${label}` : label,
            info1: { text: infoText },
            encodedValue: [ACTION_TYPE.SPECIALITE, String(index)].join(this.delimiter),
            tooltip: `${label} — Nephilim : ${totalNep}% | Simulacre : ${totalSim}% (Maj+clic = jet rapide)`,
          };

          if (isFav) {
            favorisActions.push({ ...action, id: `fav-${action.id}` });
          }

          if (this.showUntrainedSkills || nep > 0 || sim > 0 || isFav) {
            groupActions.push(action);
          }
        }

        if (groupActions.length && GROUP[groupKey]) {
          this.addActions(groupActions, { id: GROUP[groupKey].id, type: 'system' });
        }
      }

      if (favorisActions.length) {
        favorisActions.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
        this.addActions(favorisActions, { id: GROUP.favoris.id, type: 'system' });
      }
    }

    #buildCerclesOccultes() {
      const sys = this.actor.system;
      const circles = [
        { science: 'magie', cercle: 'basse', label: 'Basse Magie' },
        { science: 'magie', cercle: 'haute', label: 'Haute Magie' },
        { science: 'magie', cercle: 'grandSecret', label: 'Grand Secret' },
        { science: 'kabbale', cercle: 'premier', label: 'Kabbale — Sceaux' },
        { science: 'kabbale', cercle: 'deuxieme', label: 'Kabbale — Pentacles' },
        { science: 'kabbale', cercle: 'troisieme', label: 'Kabbale — Clés' },
        { science: 'alchimie', cercle: 'oeuvreNoir', label: 'Œuvre au Noir' },
        { science: 'alchimie', cercle: 'oeuvreBlanc', label: 'Œuvre au Blanc' },
        { science: 'alchimie', cercle: 'oeuvreRouge', label: 'Œuvre au Rouge' },
      ];

      const actions = [];
      for (const c of circles) {
        const val = Number(sys.sciencesOccultes?.[c.science]?.[c.cercle]) || 0;
        if (!this.showZeroOccultCircles && val <= 0) continue;
        actions.push({
          id: `science-${c.science}-${c.cercle}`,
          name: c.label,
          info1: { text: `${val}%` },
          encodedValue: [ACTION_TYPE.SCIENCE_CERCLE, c.science, c.cercle, c.label].join(this.delimiter),
        });
      }

      if (actions.length) {
        this.addActions(actions, { id: GROUP.cerclesOccultes.id, type: 'system' });
      }
    }

    #sortOccultItems(items) {
      return [...items].sort((a, b) => {
        const ca = CERCLE_ORDER[a.system?.cercle] ?? 9;
        const cb = CERCLE_ORDER[b.system?.cercle] ?? 9;
        if (ca !== cb) return ca - cb;
        const sa = Number(a.system?.seuil) || 0;
        const sb = Number(b.system?.seuil) || 0;
        if (sa !== sb) return sa - sb;
        return a.name.localeCompare(b.name, 'fr');
      });
    }

    #buildSortileges() {
      const items = this.#sortOccultItems(this.actor.items.filter((i) => i.type === 'sortilege'));
      if (!items.length) return;
      const cfg = CONFIG.NEPHILIM2E;

      const actions = items.map((item) => {
        const elCfg = cfg.kaElements?.[item.system?.element];
        const elLabel = elCfg ? Utils.i18n(elCfg.label, item.system.element) : '';
        return {
          id: item.id,
          name: item.name,
          img: coreModule.api.Utils.getImage(item),
          info1: { text: `${item.system?.seuil ?? 0}%` },
          info2: elLabel ? { text: elLabel } : undefined,
          encodedValue: [ACTION_TYPE.SORTILEGE, item.id].join(this.delimiter),
          tooltip: `Lancer ${item.name} (${elLabel} | Seuil ${item.system?.seuil ?? 0}%) — Clic droit : fiche`,
        };
      });

      this.addActions(actions, { id: GROUP.sortileges.id, type: 'system' });
    }

    #buildInvocations() {
      const items = this.#sortOccultItems(this.actor.items.filter((i) => i.type === 'invocation'));
      if (!items.length) return;

      const actions = items.map((item) => ({
        id: item.id,
        name: item.name,
        img: coreModule.api.Utils.getImage(item),
        info1: { text: `${item.system?.seuil ?? 0}%` },
        info2: item.system?.contrat ? { text: `C.${item.system.contrat}` } : undefined,
        encodedValue: [ACTION_TYPE.INVOCATION, item.id].join(this.delimiter),
        tooltip: `Invoquer ${item.name} (Contrat ${item.system?.contrat ?? '?'} | Seuil ${item.system?.seuil ?? 0}%) — Clic droit : fiche`,
      }));

      this.addActions(actions, { id: GROUP.invocations.id, type: 'system' });
    }

    #buildFormules() {
      const items = this.#sortOccultItems(this.actor.items.filter((i) => i.type === 'formule'));
      if (!items.length) return;

      const actions = items.map((item) => ({
        id: item.id,
        name: item.name,
        img: coreModule.api.Utils.getImage(item),
        info1: { text: `×${item.system?.multiplicateurJour ?? 3}` },
        info2: { text: `D:${item.system?.dosesDisponibles ?? 0}` },
        encodedValue: [ACTION_TYPE.FORMULE, item.id].join(this.delimiter),
        tooltip: `Transmuter ${item.name} (Seuil ${item.system?.seuil ?? 0}% | Doses ${item.system?.dosesDisponibles ?? 0}) — Clic droit : fiche`,
      }));

      actions.push({
        id: 'reset-alchimie-jour',
        name: Utils.i18n('tokenActionHud.nephilim2e.actions.resetAlchimieJour', 'Nouveau jour (Alchimie)'),
        encodedValue: [ACTION_TYPE.RESET_ALCHIMIE, 'reset'].join(this.delimiter),
        tooltip: 'Réinitialiser les multiplicateurs journaliers de toutes les formules',
      });

      this.addActions(actions, { id: GROUP.formules.id, type: 'system' });
    }

    /* -------------------------------------------- */
    /* Acteur : Humain / PNJ                        */
    /* -------------------------------------------- */

    #buildHumainActions() {
      const cfg = CONFIG.NEPHILIM2E;
      const sys = this.actor.system;

      // Caractéristiques humaines
      const caracActions = [];
      for (const [key, cCfg] of Object.entries(cfg.caracteristiques ?? {})) {
        const val = Number(sys.caracteristiques?.[key]) || 0;
        caracActions.push({
          id: `humain-carac-${key}`,
          name: `${cCfg.abbr} (${cCfg.jetNom})`,
          info1: { text: `${val}` },
          encodedValue: [ACTION_TYPE.CARACTERISTIQUE, key].join(this.delimiter),
        });
      }
      const extraCaracs = [
        { key: 'kaSoleil', label: 'Ka-Soleil' },
        { key: 'niveauSocial', label: 'Niv. Social' },
        { key: 'education', label: 'Éducation' },
      ];
      for (const ec of extraCaracs) {
        const val = Number(sys.caracteristiques?.[ec.key]) || 0;
        caracActions.push({
          id: `humain-substat-${ec.key}`,
          name: ec.label,
          info1: { text: `${val}` },
          encodedValue: [ACTION_TYPE.SUBSTAT, ec.key, ec.label].join(this.delimiter),
        });
      }
      this.addActions(caracActions, { id: GROUP.caracteristiques.id, type: 'system' });

      // Compétences PNJ
      const comps = sys.competences ?? [];
      if (comps.length) {
        const compActions = comps.map((c, idx) => ({
          id: `humain-comp-${idx}`,
          name: c.nom || 'Compétence',
          info1: { text: `${c.valeur}%` },
          encodedValue: [ACTION_TYPE.COMPETENCE_HUMAIN, String(idx)].join(this.delimiter),
        }));
        this.addActions(compActions, { id: GROUP.competencesHumain.id, type: 'system' });
      }

      this.#buildArmes();
      this.#buildArmures();
      this.#buildDefenseEtSante(false);
      this.#buildEquipements();
      this.#buildOutilsNephilim(false);
      this.#buildActiveEffects();
      this.#buildTokenUtility();
    }

    /* -------------------------------------------- */
    /* Acteur : Créature                            */
    /* -------------------------------------------- */

    #buildCreatureActions() {
      const sys = this.actor.system;
      const kaVal = Number(sys.ka?.valeur) || 0;
      const elCfg = CONFIG.NEPHILIM2E?.kaElements?.[sys.element];
      const elLabel = elCfg ? Utils.i18n(elCfg.label, sys.element) : (sys.element ?? '');

      const kaActions = [
        {
          id: 'creature-ka-3',
          name: `Ka-${elLabel} (×3)`,
          info1: { text: `${kaVal * 3}%` },
          encodedValue: [ACTION_TYPE.CREATURE_KA, '3'].join(this.delimiter),
        },
        {
          id: 'creature-ka-2',
          name: `Ka-${elLabel} (×2)`,
          info1: { text: `${kaVal * 2}%` },
          encodedValue: [ACTION_TYPE.CREATURE_KA, '2'].join(this.delimiter),
        },
        {
          id: 'creature-ka-1',
          name: `Ka-${elLabel} (×1)`,
          info1: { text: `${kaVal}%` },
          encodedValue: [ACTION_TYPE.CREATURE_KA, '1'].join(this.delimiter),
        },
        {
          id: 'creature-ka-tu',
          name: `Contrat / TU (Ka ${kaVal})`,
          info1: { text: `${kaVal}` },
          encodedValue: [ACTION_TYPE.CREATURE_KA, 'tu'].join(this.delimiter),
        },
      ];
      this.addActions(kaActions, { id: GROUP.kaElements.id, type: 'system' });

      this.#buildArmes();
      this.#buildOutilsNephilim(false);
      this.#buildActiveEffects();
      this.#buildTokenUtility();
    }

    /* -------------------------------------------- */
    /* Blocs partagés (Combat, Équipement, Outils)  */
    /* -------------------------------------------- */

    #buildArmes() {
      const armes = this.actor.items
        .filter((i) => i.type === 'arme')
        .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
      if (!armes.length) return;

      const actions = armes.map((item) => {
        const sys = item.system;
        const pot = sys.armeNaturelle ? 'FOR' : `${sys.potGravite ?? 0}`;
        const mun = sys.munitionsMax ? `${sys.munitions ?? 0}/${sys.munitionsMax}` : '';
        return {
          id: item.id,
          name: item.name,
          img: coreModule.api.Utils.getImage(item),
          info1: { text: `D.${sys.dommagesBase ?? 0}/P.${pot}` },
          info2: mun ? { text: mun } : undefined,
          encodedValue: [ACTION_TYPE.ARME, item.id].join(this.delimiter),
          tooltip: `Attaquer avec ${item.name} — Clic droit : fiche`,
        };
      });

      this.addActions(actions, { id: GROUP.armes.id, type: 'system' });
    }

    #buildArmures() {
      const armures = this.actor.items
        .filter((i) => i.type === 'armure')
        .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
      if (!armures.length) return;

      const actions = armures.map((item) => {
        const sys = item.system;
        const active = Boolean(sys.equipe);
        return {
          id: item.id,
          name: item.name,
          img: coreModule.api.Utils.getImage(item),
          info1: { text: `${sys.protectionPhysique ?? 0}/${sys.protectionFeu ?? 0}/${sys.protectionMagique ?? 0}` },
          cssClass: `toggle${active ? ' active' : ''}`,
          encodedValue: [ACTION_TYPE.ARMURE, item.id].join(this.delimiter),
          tooltip: `${item.name} (${active ? 'Équipée' : 'Non équipée'}) — Clic : équiper/retirer | Clic droit : fiche`,
        };
      });

      this.addActions(actions, { id: GROUP.armures.id, type: 'system' });
    }

    #buildDefenseEtSante(isNephilim) {
      const sys = this.actor.system;
      const actions = [];

      if (isNephilim) {
        const baseConf = Number(sys.bases?.confrontation) || 0;
        const esq = sys.competences?.confrontation?.esquive;
        if (esq) {
          const tNep = baseConf + (Number(esq.nephilim) || 0);
          const tSim = baseConf + (Number(esq.simulacre) || 0);
          actions.push({
            id: 'quick-esquive',
            name: 'Esquive',
            info1: { text: tNep === tSim ? `${tNep}%` : `${tNep}/${tSim}%` },
            encodedValue: [ACTION_TYPE.COMPETENCE, 'confrontation', 'esquive'].join(this.delimiter),
          });
        }
      }

      actions.push({
        id: 'resistance-douleur',
        name: Utils.i18n('tokenActionHud.nephilim2e.actions.resistanceDouleur', 'Résistance douleur'),
        encodedValue: [ACTION_TYPE.RESISTANCE_DOULEUR, 'douleur'].join(this.delimiter),
      });

      actions.push({
        id: 'resoudre-dommages',
        name: Utils.i18n('tokenActionHud.nephilim2e.actions.resoudreDommages', 'Résoudre dommages'),
        encodedValue: [ACTION_TYPE.RESOUDRE_DOMMAGES, 'dommages'].join(this.delimiter),
      });

      if (sys.sante) {
        const soigne = Boolean(sys.sante.soigne);
        const santeLabel = sys.sante.label ? Utils.i18n(sys.sante.label, '') : '';
        actions.push({
          id: 'toggle-soigne',
          name: soigne ? 'Blessures soignées' : 'Blessures non soignées',
          info1: santeLabel ? { text: santeLabel } : undefined,
          cssClass: `toggle${soigne ? ' active' : ''}`,
          encodedValue: [ACTION_TYPE.TOGGLE_SOIGNE, 'soigne'].join(this.delimiter),
          tooltip: 'Basculer l’état Soigné (réduit les malus de santé)',
        });
      }

      this.addActions(actions, { id: GROUP.defense.id, type: 'system' });
    }

    #buildIncarnations() {
      const items = this.actor.items.filter((i) => i.type === 'incarnation');
      if (!items.length) return;

      const actions = items.map((item) => ({
        id: item.id,
        name: item.name,
        img: coreModule.api.Utils.getImage(item),
        info1: { text: `Cult. ${item.system?.culture ?? 0}%` },
        encodedValue: [ACTION_TYPE.INCARNATION, item.id].join(this.delimiter),
        tooltip: `Jet de Culture d'époque (${item.name} : ${item.system?.culture ?? 0}%) — Clic droit : fiche`,
      }));

      this.addActions(actions, { id: GROUP.incarnations.id, type: 'system' });
    }

    #buildEquipements() {
      const items = this.actor.items
        .filter((i) => i.type === 'equipement')
        .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
      if (!items.length) return;

      const actions = items.map((item) => ({
        id: item.id,
        name: item.name,
        img: coreModule.api.Utils.getImage(item),
        info1: item.system?.quantite > 1 ? { text: `×${item.system.quantite}` } : undefined,
        encodedValue: [ACTION_TYPE.EQUIPEMENT, item.id].join(this.delimiter),
        tooltip: `${item.name} — Clic : ouvrir la fiche`,
      }));

      this.addActions(actions, { id: GROUP.equipements.id, type: 'system' });
    }

    #buildOutilsNephilim(isNephilim) {
      const actions = [
        {
          id: 'outil-tu',
          name: Utils.i18n('tokenActionHud.nephilim2e.actions.tableUniverselle', 'Table Universelle'),
          encodedValue: [ACTION_TYPE.OUTIL, 'tableUniverselle'].join(this.delimiter),
        },
        {
          id: 'outil-potentiel',
          name: Utils.i18n('tokenActionHud.nephilim2e.actions.jetPotentiel', 'Jet de Potentiel'),
          encodedValue: [ACTION_TYPE.OUTIL, 'jetPotentiel'].join(this.delimiter),
        },
      ];

      if (isNephilim) {
        actions.push({
          id: 'outil-progression',
          name: Utils.i18n('tokenActionHud.nephilim2e.actions.progression', 'Progression XP'),
          encodedValue: [ACTION_TYPE.OUTIL, 'progression'].join(this.delimiter),
        });
      }

      if (game.user.isGM || game.settings.get('nephilim2e', 'activerConjonctions')) {
        actions.push({
          id: 'outil-ephemerides',
          name: Utils.i18n('tokenActionHud.nephilim2e.actions.ephemerides', 'Éphémérides'),
          encodedValue: [ACTION_TYPE.OUTIL, 'ephemerides'].join(this.delimiter),
        });
      }

      actions.push(
        {
          id: 'outil-maladresse-magie',
          name: Utils.i18n('tokenActionHud.nephilim2e.actions.maladresseMagie', 'Maladresse Magie'),
          encodedValue: [ACTION_TYPE.OUTIL, 'maladresseMagie'].join(this.delimiter),
        },
        {
          id: 'outil-maladresse-alchimie',
          name: Utils.i18n('tokenActionHud.nephilim2e.actions.maladresseAlchimie', 'Maladresse Alchimie'),
          encodedValue: [ACTION_TYPE.OUTIL, 'maladresseAlchimie'].join(this.delimiter),
        }
      );

      this.addActions(actions, { id: GROUP.outilsNephilim.id, type: 'system' });
    }

    #buildActiveEffects() {
      const effects = Array.from(this.actor.effects ?? []);
      if (!effects.length) return;

      const actions = effects.map((effect) => {
        const active = !effect.disabled;
        return {
          id: `effect-${effect.id}`,
          name: effect.name,
          img: coreModule.api.Utils.getImage(effect.img),
          cssClass: `toggle${active ? ' active' : ''}`,
          encodedValue: [ACTION_TYPE.ACTIVE_EFFECT, effect.id].join(this.delimiter),
        };
      });

      this.addActions(actions, { id: GROUP.activeEffects.id, type: 'system' });
    }

    #buildTokenUtility() {
      const actions = [];
      const combatant = game.combat?.combatants?.find((c) => c.tokenId === this.token?.id);

      actions.push({
        id: 'util-initiative',
        name: Utils.i18n('tokenActionHud.nephilim2e.actions.initiative', 'Initiative'),
        info1: combatant?.initiative != null ? { text: `${combatant.initiative}` } : undefined,
        encodedValue: [ACTION_TYPE.UTILITY, 'initiative'].join(this.delimiter),
      });

      if (game.combat?.combatant && game.combat.combatant.tokenId === this.token?.id) {
        actions.push({
          id: 'util-end-turn',
          name: Utils.i18n('tokenActionHud.nephilim2e.actions.endTurn', 'Fin du tour'),
          encodedValue: [ACTION_TYPE.UTILITY, 'endTurn'].join(this.delimiter),
        });
      }

      if (game.user.isGM && this.token) {
        const hidden = Boolean(this.token.document?.hidden);
        actions.push({
          id: 'util-visibility',
          name: Utils.i18n('tokenActionHud.nephilim2e.actions.toggleVisibility', 'Visibilité'),
          cssClass: `toggle${!hidden ? ' active' : ''}`,
          encodedValue: [ACTION_TYPE.UTILITY, 'toggleVisibility'].join(this.delimiter),
        });
      }

      this.addActions(actions, { id: GROUP.utility.id, type: 'system' });
    }
  };
});
