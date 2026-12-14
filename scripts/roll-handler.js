import { ACTION_TYPE, ITEM_ACTION_TYPES } from './constants.js';
import { Utils } from './utils.js';

import {
  lancerDeRessource,
  lancerJetCaracteristique,
  lancerJetD100,
  lancerJetPotentiel,
  lancerSauvegarde,
  ouvrirTableUniverselle,
  testerKhaiba,
  testerNarcose,
} from '../../../systems/nephilim2e/module/helpers/rolls.mjs';
import {
  lancerFormuleAlchimie,
  lancerInvocation,
  lancerSortilege,
  tirerMaladresseAlchimie,
  tirerMaladresseMagie,
} from '../../../systems/nephilim2e/module/helpers/occulte.mjs';
import {
  lancerAttaqueArme,
  lancerResistanceDouleur,
  resoudreDommages,
} from '../../../systems/nephilim2e/module/helpers/combat.mjs';

export let RollHandler = null;

Hooks.once('tokenActionHudCoreApiReady', async (coreModule) => {
  RollHandler = class RollHandler extends coreModule.api.RollHandler {
    /**
     * Gère les clics gauche/droit sur les boutons du HUD.
     * @override
     */
    async handleActionClick(event, encodedValue) {
      if (!encodedValue) return;

      const [actionTypeId, actionId, ...extra] = encodedValue.split(this.delimiter);

      // Clic droit sur un item : ouvre directement sa fiche
      if (this.actor && ITEM_ACTION_TYPES.includes(actionTypeId) && this.isRenderItem()) {
        return this.renderItem(this.actor, actionId);
      }

      // Actions utilitaires (compatibles multi-tokens)
      if (actionTypeId === ACTION_TYPE.UTILITY) {
        await this.#handleUtility(actionId);
        return;
      }

      if (actionTypeId === ACTION_TYPE.OUTIL) {
        await this.#handleOutil(this.actor, actionId);
        return;
      }

      if (!this.actor) return;

      await this.#handleActorAction(this.actor, actionTypeId, actionId, extra);
    }

    async #handleActorAction(actor, actionTypeId, actionId, extra) {
      switch (actionTypeId) {
        case ACTION_TYPE.VISION_KA:
          return lancerJetD100(actor, {
            label: 'Vision-Ka',
            seuilBase: actor.system.ka?.visionKa ?? 0,
            detail: `Ka (${actor.system.ka?.valeur ?? 0}) × 3`,
          });

        case ACTION_TYPE.KA_ELEMENT:
          return this.#rollKaElement(actor, actionId);

        case ACTION_TYPE.CREATURE_KA:
          return this.#rollCreatureKa(actor, actionId);

        case ACTION_TYPE.KHAIBA:
          return testerKhaiba(actor);

        case ACTION_TYPE.NARCOSE:
          return testerNarcose(actor);

        case ACTION_TYPE.CARACTERISTIQUE:
          return this.#rollCaracteristique(actor, actionId);

        case ACTION_TYPE.SUBSTAT: {
          const label = extra[0] || actionId;
          const pot = actor.type === 'nephilim'
            ? Number(actor.system.simulacre?.[actionId]) || 0
            : Number(actor.system.caracteristiques?.[actionId]) || 0;
          return lancerJetPotentiel(actor, { label, potentiel: pot });
        }

        case ACTION_TYPE.SAUVEGARDE:
          return lancerSauvegarde(actor, actionId);

        case ACTION_TYPE.RESSOURCE:
          return lancerDeRessource(actor, actionId);

        case ACTION_TYPE.COMPETENCE:
          return this.#rollNephilimCompetence(actor, actionId, extra[0]);

        case ACTION_TYPE.SPECIALITE:
          return this.#rollNephilimSpecialite(actor, Number(actionId));

        case ACTION_TYPE.COMPETENCE_HUMAIN:
          return this.#rollHumainCompetence(actor, Number(actionId));

        case ACTION_TYPE.SCIENCE_CERCLE: {
          const [cercle, label] = extra;
          const score = Number(actor.system.sciencesOccultes?.[actionId]?.[cercle]) || 0;
          return lancerJetD100(actor, {
            label: label || cercle,
            seuilBase: score,
            modificateur: Number(actor.system.sante?.malusGlobal) || 0,
            detail: `Cercle occulte (${score}%)`,
          });
        }

        case ACTION_TYPE.SORTILEGE: {
          const item = actor.items.get(actionId);
          if (item) return lancerSortilege(actor, item);
          break;
        }

        case ACTION_TYPE.INVOCATION: {
          const item = actor.items.get(actionId);
          if (item) return lancerInvocation(actor, item);
          break;
        }

        case ACTION_TYPE.FORMULE: {
          const item = actor.items.get(actionId);
          if (item) return lancerFormuleAlchimie(actor, item);
          break;
        }

        case ACTION_TYPE.RESET_ALCHIMIE:
          return this.#resetAlchimieJour(actor);

        case ACTION_TYPE.ARME: {
          const item = actor.items.get(actionId);
          if (item) return lancerAttaqueArme(actor, item);
          break;
        }

        case ACTION_TYPE.ARMURE: {
          const item = actor.items.get(actionId);
          if (item) {
            await item.update({ 'system.equipe': !item.system.equipe });
            Hooks.callAll('forceUpdateTokenActionHud');
          }
          break;
        }

        case ACTION_TYPE.RESISTANCE_DOULEUR:
          return lancerResistanceDouleur(actor);

        case ACTION_TYPE.RESOUDRE_DOMMAGES:
          return resoudreDommages(actor);

        case ACTION_TYPE.TOGGLE_SOIGNE:
          if (actor.system.sante) {
            await actor.update({ 'system.sante.soigne': !actor.system.sante.soigne });
            Hooks.callAll('forceUpdateTokenActionHud');
          }
          break;

        case ACTION_TYPE.INCARNATION: {
          const item = actor.items.get(actionId);
          if (!item) break;
          const culture = Number(item.system?.culture) || 0;
          return lancerJetD100(actor, {
            label: `Culture — ${item.name}`,
            seuilBase: culture,
            modificateur: Number(actor.system.sante?.malusGlobal) || 0,
            detail: `Incarnation (${item.system?.epoque || item.name}) : Vécu ${item.system?.vecu ?? 0} × 3`,
          });
        }

        case ACTION_TYPE.EQUIPEMENT:
          return this.renderItem(actor, actionId);

        case ACTION_TYPE.ACTIVE_EFFECT: {
          const effect = actor.effects.get(actionId);
          if (effect) {
            await effect.update({ disabled: !effect.disabled });
            Hooks.callAll('forceUpdateTokenActionHud');
          }
          break;
        }
      }
    }

    async #rollKaElement(actor, elemKey) {
      const elCfg = CONFIG.NEPHILIM2E?.kaElements?.[elemKey];
      const elData = actor.system.pentacle?.elements?.[elemKey];
      if (!elCfg || !elData) return;

      const modAstro = typeof actor.getModificateurAstrologique === 'function'
        ? actor.getModificateurAstrologique(elemKey)
        : 0;
      const labelElem = Utils.i18n(elCfg.label, elemKey);
      const kaEffectif = Math.max(0, elData.valeur + modAstro);

      const mult = await foundry.applications.api.DialogV2.wait({
        window: { title: `Jet de Ka-${labelElem}` },
        content: `<p>Ka-${labelElem} : <strong>${elData.valeur}</strong> (${elData.rangLabel ?? ''}) | Conjonction : <strong>${modAstro >= 0 ? '+' : ''}${modAstro}</strong></p>`,
        buttons: [
          { action: '3', label: '× 3 (Basse Magie / Résistance)', default: true },
          { action: '2', label: '× 2 (Haute Magie)' },
          { action: '1', label: '× 1 (Grand Secret)' },
          { action: 'tu', label: 'Table Universelle', icon: 'fa-solid fa-scale-balanced' },
        ],
        rejectClose: false,
      });
      if (!mult) return;

      if (mult === 'tu') {
        return ouvrirTableUniverselle(actor, {
          actifDefaut: kaEffectif,
          labelActif: `Ka-${labelElem} (${kaEffectif})`,
        });
      }

      const m = Number(mult);
      return lancerJetD100(actor, {
        label: `Ka-${labelElem} (×${m})`,
        seuilBase: kaEffectif * m,
        detail: `(${elData.valeur} ${modAstro >= 0 ? '+' : ''}${modAstro} astro) × ${m}`,
      });
    }

    async #rollCreatureKa(actor, mode) {
      const kaVal = Number(actor.system.ka?.valeur) || 0;
      const elCfg = CONFIG.NEPHILIM2E?.kaElements?.[actor.system.element];
      const elLabel = elCfg ? Utils.i18n(elCfg.label, actor.system.element) : '';

      if (mode === 'tu') {
        return ouvrirTableUniverselle(actor, {
          actifDefaut: kaVal,
          labelActif: `Ka-${elLabel} (${kaVal})`,
        });
      }

      const m = Number(mode) || 3;
      return lancerJetD100(actor, {
        label: `Ka-${elLabel} (×${m})`,
        seuilBase: kaVal * m,
        detail: `Ka (${kaVal}) × ${m}`,
      });
    }

    async #rollCaracteristique(actor, caracKey) {
      if (actor.type === 'nephilim') {
        return lancerJetCaracteristique(actor, caracKey);
      }

      // Pour Humain / PNJ : dialogue multiplicateur standard (×1/2..×5)
      const cCfg = CONFIG.NEPHILIM2E?.caracteristiques?.[caracKey];
      const val = Number(actor.system.caracteristiques?.[caracKey]) || 10;
      const label = cCfg ? `${cCfg.abbr} — ${cCfg.jetNom}` : caracKey.toUpperCase();

      const mult = await foundry.applications.api.DialogV2.wait({
        window: { title: `Jet de ${label}` },
        content: `<p>${label} : <strong>${val}</strong></p>`,
        buttons: [
          { action: '0.5', label: '× 1/2' },
          { action: '1', label: '× 1' },
          { action: '2', label: '× 2 (Défaut)', default: true },
          { action: '3', label: '× 3' },
          { action: '4', label: '× 4' },
          { action: '5', label: '× 5' },
        ],
        rejectClose: false,
      });
      if (!mult) return;

      const m = Number(mult);
      return lancerJetD100(actor, {
        label: `${label} (×${m})`,
        seuilBase: Math.round(val * m),
        modificateur: Number(actor.system.sante?.malusGlobal) || 0,
        detail: `${val} × ${m}`,
      });
    }

    async #demanderSourceCompetence({ label, totalNep, totalSim, malusSante }) {
      // Maj + clic : jet rapide avec le meilleur score sans boîte de dialogue
      if (this.isShift) {
        return {
          source: totalSim > totalNep ? 'sim' : 'nep',
          mod: 0,
        };
      }

      const malusHtml = malusSante
        ? `<p class="dialog-hint">Malus de santé appliqué : <strong>${malusSante}%</strong></p>`
        : '';

      const content = `
        <form class="neph-dialog-form">
          <p>Avec quelle compétence souhaitez-vous effectuer le jet de <strong>${label}</strong> ?</p>
          ${malusHtml}
          <div class="neph-dialog-row">
            <label>Modificateur de situation (%)</label>
            <input type="number" name="mod" value="0" />
          </div>
        </form>
      `;

      return foundry.applications.api.DialogV2.wait({
        window: { title: `Jet de compétence — ${label}` },
        content,
        buttons: [
          {
            action: 'nep',
            label: `Nephilim (${totalNep}%)`,
            icon: 'fa-solid fa-star',
            default: totalNep >= totalSim,
            callback: (event, button) => ({
              source: 'nep',
              mod: Number(button.form?.elements?.mod?.value) || 0,
            }),
          },
          {
            action: 'sim',
            label: `Simulacre (${totalSim}%)`,
            icon: 'fa-solid fa-user',
            default: totalSim > totalNep,
            callback: (event, button) => ({
              source: 'sim',
              mod: Number(button.form?.elements?.mod?.value) || 0,
            }),
          },
        ],
        rejectClose: false,
      });
    }

    async #rollNephilimCompetence(actor, group, skill) {
      const gCfg = CONFIG.NEPHILIM2E?.groupesCompetences?.[group];
      const sData = actor.system.competences?.[group]?.[skill];
      if (!gCfg || !sData) return;

      const base = Number(actor.system.bases?.[group]) || 0;
      const totalNep = base + (Number(sData.nephilim) || 0);
      const totalSim = base + (Number(sData.simulacre) || 0);
      const malusSante = gCfg.physique
        ? Number(actor.system.sante?.malusPhysique) || 0
        : Number(actor.system.sante?.malusGlobal) || 0;
      const skillLabel = Utils.i18n(`NEPHILIM2E.Competences.${skill}`, skill);

      const choix = await this.#demanderSourceCompetence({
        label: skillLabel,
        totalNep,
        totalSim,
        malusSante,
      });
      if (!choix) return;

      const isSim = choix.source === 'sim';
      const score = isSim ? Number(sData.simulacre) || 0 : Number(sData.nephilim) || 0;
      const originLabel = isSim ? 'Simulacre' : 'Nephilim';
      const modSit = choix.mod || 0;

      const details = [`Base ${base} + ${originLabel} ${score}`];
      if (malusSante) details.push(`Santé ${malusSante}%`);
      if (modSit) details.push(`Situation ${modSit > 0 ? '+' : ''}${modSit}%`);

      return lancerJetD100(actor, {
        label: `${skillLabel} (${originLabel})`,
        seuilBase: base + score,
        modificateur: malusSante + modSit,
        detail: details.join(' | '),
        origineSimulacre: isSim,
        xpTarget: (base + score > 0)
          ? { kind: 'comp', group, skill, label: skillLabel }
          : null,
      });
    }

    async #rollNephilimSpecialite(actor, index) {
      const sp = actor.system.specialites?.[index];
      if (!sp) return;

      const gCfg = CONFIG.NEPHILIM2E?.groupesCompetences?.[sp.groupe];
      const base = Number(actor.system.bases?.[sp.groupe]) || 0;
      const totalNep = base + (Number(sp.nephilim) || 0);
      const totalSim = base + (Number(sp.simulacre) || 0);
      const malusSante = gCfg?.physique
        ? Number(actor.system.sante?.malusPhysique) || 0
        : Number(actor.system.sante?.malusGlobal) || 0;
      const spLabel = sp.nom || 'Spécialité';

      const choix = await this.#demanderSourceCompetence({
        label: spLabel,
        totalNep,
        totalSim,
        malusSante,
      });
      if (!choix) return;

      const isSim = choix.source === 'sim';
      const score = isSim ? Number(sp.simulacre) || 0 : Number(sp.nephilim) || 0;
      const originLabel = isSim ? 'Simulacre' : 'Nephilim';
      const modSit = choix.mod || 0;

      const details = [`Base ${base} + ${originLabel} ${score}`];
      if (malusSante) details.push(`Santé ${malusSante}%`);
      if (modSit) details.push(`Situation ${modSit > 0 ? '+' : ''}${modSit}%`);

      return lancerJetD100(actor, {
        label: `${spLabel} (${originLabel})`,
        seuilBase: base + score,
        modificateur: malusSante + modSit,
        detail: details.join(' | '),
        origineSimulacre: isSim,
        xpTarget: (base + score > 0)
          ? { kind: 'spec', index, label: spLabel }
          : null,
      });
    }

    async #rollHumainCompetence(actor, index) {
      const comp = actor.system.competences?.[index];
      if (!comp) return;
      return lancerJetD100(actor, {
        label: comp.nom || 'Compétence',
        seuilBase: Number(comp.valeur) || 0,
        modificateur: Number(actor.system.sante?.malusGlobal) || 0,
      });
    }

    async #resetAlchimieJour(actor) {
      const formules = actor.items.filter((i) => i.type === 'formule');
      if (!formules.length) return;
      const updates = formules.map((item) => {
        const cfg = CONFIG.NEPHILIM2E.cerclesAlchimie[item.system.cercle]
          ?? CONFIG.NEPHILIM2E.cerclesAlchimie.oeuvreNoir;
        return { _id: item.id, 'system.multiplicateurJour': cfg.multiplicateur };
      });
      await actor.updateEmbeddedDocuments('Item', updates);
      ui.notifications.info("Multiplicateurs journaliers d'Alchimie réinitialisés.");
      Hooks.callAll('forceUpdateTokenActionHud');
    }

    async #handleOutil(actor, actionId) {
      switch (actionId) {
        case 'tableUniverselle':
          return ouvrirTableUniverselle(actor ?? null, actor?.system?.ka?.valeur
            ? { actifDefaut: actor.system.ka.valeur, labelActif: `Ka (${actor.system.ka.valeur})` }
            : {});
        case 'jetPotentiel':
          return lancerJetPotentiel(actor ?? null, { label: 'Potentiel', potentiel: 10 });
        case 'progression':
          return game.nephilim2e?.ouvrirProgression?.(actor);
        case 'ephemerides':
          return game.nephilim2e?.ouvrirEphemerides?.();
        case 'maladresseMagie':
          return tirerMaladresseMagie(actor ?? null);
        case 'maladresseAlchimie':
          return tirerMaladresseAlchimie(actor ?? null);
      }
    }

    async #handleUtility(actionId) {
      const controlled = canvas.tokens?.controlled ?? [];
      switch (actionId) {
        case 'initiative': {
          if (!controlled.length) return;
          for (const token of controlled) {
            if (!token.inCombat) {
              await token.document.toggleCombatant();
            }
          }
          if (game.combat) {
            const ids = controlled
              .map((t) => game.combat.combatants.find((c) => c.tokenId === t.id)?.id)
              .filter(Boolean);
            if (ids.length) {
              await game.combat.rollInitiative(ids);
            }
          }
          Hooks.callAll('forceUpdateTokenActionHud');
          break;
        }
        case 'endTurn': {
          if (game.combat?.current?.tokenId === this.token?.id) {
            await game.combat.nextTurn();
          }
          break;
        }
        case 'toggleVisibility': {
          if (!game.user.isGM || !controlled.length) return;
          const updates = controlled.map((t) => ({
            _id: t.id,
            hidden: !t.document.hidden,
          }));
          await canvas.scene?.updateEmbeddedDocuments('Token', updates);
          Hooks.callAll('forceUpdateTokenActionHud');
          break;
        }
      }
    }
  };
});
