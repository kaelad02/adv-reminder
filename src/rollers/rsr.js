import { AbilitySaveFail } from "../fails.js";
import {
  AbilityCheckMessage,
  AbilitySaveMessage,
  AttackMessage,
  ConcentrationMessage,
  DamageMessage,
  DeathSaveMessage,
  InitiativeMessage,
  SkillMessage,
  ToolMessage,
} from "../messages.js";
import {
  AttackReminder,
  AbilityCheckReminder,
  AbilitySaveReminder,
  ConcentrationReminder,
  CriticalReminder,
  DeathSaveReminder,
  SkillReminder,
  InitiativeReminder,
  ToolReminder,
} from "../reminders.js";
import {
  AbilityCheckSource,
  AbilitySaveSource,
  AttackSource,
  ConcentrationSource,
  CriticalSource,
  DeathSaveSource,
  InitiativeSource,
  SkillSource,
  ToolSource,
} from "../sources.js";
import { showSources } from "../settings.js";
import { debug, getDistanceToTargetFn, getTarget } from "../util.js";
import CoreRollerHooks from "./core.js";

/**
 * Setup the dnd5e.preRoll hooks for use with Ready Set Roll.
 */
export default class ReadySetRollHooks extends CoreRollerHooks {
  init() {
    // delay registering these dnd5e hooks so they run after RSR's hooks
    Hooks.once("setup", () => {
      super.init();
    });

    // workaround to display crits properly in RSR's custom chat message
    Hooks.on("preUpdateChatMessage", this.preUpdateChatMessage.bind(this));
  }

  preRollAttackV2(config, dialog, message) {
    debug("preRollAttackV2 hook called");

    const target = getTarget();
    const distanceFn = getDistanceToTargetFn(message.data.speaker);
    const activity = config.subject;
    // copied from AttackActivity#rollAttack
    const rollData = activity.item.getRollData({ roll: { ability: activity.ability, attackMode: config.attackMode } });
    const rules = { category: "attack", actor: activity.actor, item: activity.item, rollData };

    if (this._doMessages(config, dialog)) {
      new AttackMessage(activity.actor, rules, target, activity).addMessage(dialog);
      if (showSources) new AttackSource(activity.actor, rules, target, activity, distanceFn).updateOptions(dialog);
    }

    if (this._doReminder(config, dialog, message))
      new AttackReminder(activity.actor, rules, target, activity, distanceFn).updateOptions(config.rolls[0].options);
  }

  preRollSavingThrowV2(config, dialog, message) {
    debug("preRollSavingThrowV2 hook called");

    // check if we've already processed this roll
    if (config[CoreRollerHooks.PROCESSED_PROP]) return;
    config[CoreRollerHooks.PROCESSED_PROP] = true;

    const actor = config.subject;
    const abilityId = config.ability;
    const failChecker = new AbilitySaveFail(actor, abilityId);
    if (failChecker.fails(config, dialog)) return;

    // partially copied from Actor5e#rollD20Test, but reuse rollData
    const rollData = config.rolls?.[0]?.data;
    const rules = { category: "save", actor, rollData };

    if (this._doMessages(config, dialog)) {
      new AbilitySaveMessage(actor, rules, abilityId).addMessage(dialog);
      if (showSources) new AbilitySaveSource(actor, rules, abilityId).updateOptions(dialog);
    }

    if (this._doReminder(config, dialog, message))
      new AbilitySaveReminder(actor, rules, abilityId).updateOptions(config.rolls[0].options);
  }

  preRollConcentrationV2(config, dialog, message) {
    debug("preRollConcentrationV2 hook called");

    // check if we've already processed this roll
    if (config[CoreRollerHooks.PROCESSED_PROP]) return;
    config[CoreRollerHooks.PROCESSED_PROP] = true;

    const actor = config.subject;
    const abilityId = config.ability;
    const failChecker = new AbilitySaveFail(actor, abilityId);
    if (failChecker.fails(config, dialog)) return;

    // partially copied from Actor5e#rollD20Test, but reuse rollData
    const rollData = config.rolls?.[0]?.data;
    const rules = { category: "save", actor, rollData };

    if (this._doMessages(config, dialog)) {
      new ConcentrationMessage(actor, rules, abilityId).addMessage(dialog);
      if (showSources) new ConcentrationSource(actor, rules, abilityId).updateOptions(dialog);
    }
    if (this._doReminder(config, dialog, message))
      new ConcentrationReminder(actor, rules, abilityId).updateOptions(config.rolls[0].options);
  }

  preRollAbilityCheckV2(config, dialog, message) {
    debug("preRollAbilityCheckV2 hook called");

    // check if we've already processed this roll
    if (config[CoreRollerHooks.PROCESSED_PROP]) return;
    config[CoreRollerHooks.PROCESSED_PROP] = true;

    const actor = config.subject;
    const abilityId = config.ability;
    // partially copied from Actor5e#rollD20Test, but reuse rollData
    const rollData = config.rolls?.[0]?.data;
    const rules = { category: "check", actor, rollData };

    if (this._doMessages(config, dialog)) {
      new AbilityCheckMessage(actor, rules, abilityId).addMessage(dialog);
      if (showSources) new AbilityCheckSource(actor, rules, abilityId).updateOptions(dialog);
    }

    if (this._doReminder(config, dialog, message))
      new AbilityCheckReminder(actor, rules, abilityId).updateOptions(config.rolls[0].options);
  }

  preRollSkillV2(config, dialog, message) {
    debug("preRollSkillV2 hook called");

    // check if we've already processed this roll
    if (config[CoreRollerHooks.PROCESSED_PROP]) return;
    config[CoreRollerHooks.PROCESSED_PROP] = true;

    const actor = config.subject;
    const ability = config.ability;
    const skillId = config.skill;
    const doubleProf = this.isDoubleProf(config);
    const pace = dnd5e.dataModels.actor.TravelField.getTravelPaceMode(config.pace, config.skill);
    // copied from Actor5e#rollSkillTool
    const rollData = actor.getRollData({ roll: true });
    rollData.roll = {
      ability,
      proficient: dnd5e.dataModels.actor.CommonTemplate
        .calculateSkillToolProficiency(actor, ability, config).multiplier >= 1,
      skill: skillId,
      type: "skill",
    };
    const rules = { category: "check", actor, rollData };

    if (this._doMessages(config, dialog)) {
      new SkillMessage(actor, rules, ability, skillId).addMessage(dialog);
      if (showSources) new SkillSource(actor, rules, ability, skillId, doubleProf, pace).updateOptions(dialog);
    }

    if (this._doReminder(config, dialog, message))
      new SkillReminder(actor, rules, ability, skillId, doubleProf, pace).updateOptions(config.rolls[0].options);
  }

  preRollToolV2(config, dialog, message) {
    debug("preRollToolV2 hook called");

    // check if we've already processed this roll
    if (config[CoreRollerHooks.PROCESSED_PROP]) return;
    config[CoreRollerHooks.PROCESSED_PROP] = true;

    const actor = config.subject;
    const ability = config.ability;
    const toolId = config.tool;
    const doubleProf = this.isDoubleProf(config);
    // copied from Actor5e#rollSkillTool
    const rollData = actor.getRollData({ roll: true });
    rollData.roll = {
      ability,
      proficient: dnd5e.dataModels.actor.CommonTemplate
        .calculateSkillToolProficiency(actor, ability, config).multiplier >= 1,
      tool: toolId,
      type: "tool",
    };
    const rules = { category: "check", actor, rollData };

    if (this._doMessages(config, dialog)) {
      new ToolMessage(actor, rules, ability, toolId).addMessage(dialog);
      if (showSources) new ToolSource(actor, rules, ability, toolId, doubleProf).updateOptions(dialog);
    }

    if (this._doReminder(config, dialog, message))
      new ToolReminder(actor, rules, ability, toolId, doubleProf).updateOptions(config.rolls[0].options);
  }

  preRollInitiativeDialogV2(config, dialog, message) {
    debug("preRollInitiativeDialogV2 hook called");

    // check if we've already processed this roll
    if (config[CoreRollerHooks.PROCESSED_PROP]) return;
    config[CoreRollerHooks.PROCESSED_PROP] = true;

    const actor = config.subject;
    const abilityId = actor.system.attributes?.init?.ability || CONFIG.DND5E.defaultAbilities.initiative;
    // partially copied from Actor5e#rollD20Test, but reuse rollData
    const rollData = config.rolls?.[0]?.data;
    const rules = { category: "check", actor, rollData };

    if (this._doMessages(config, dialog)) {
      new InitiativeMessage(actor, rules, abilityId).addMessage(dialog);
      if (showSources) new InitiativeSource(actor, rules, abilityId).updateOptions(dialog);
    }

    if (this._doReminder(config, dialog, message))
      new InitiativeReminder(actor, rules, abilityId).updateOptions(config.rolls[0].options);
  }

  preRollDeathSaveV2(config, dialog, message) {
    debug("preRollDeathSaveV2 hook called");

    // check if we've already processed this roll
    if (config[CoreRollerHooks.PROCESSED_PROP]) return;
    config[CoreRollerHooks.PROCESSED_PROP] = true;

    const actor = config.subject;
    // partially copied from Actor5e#rollD20Test, but reuse rollData
    const rollData = config.rolls?.[0]?.data;
    const rules = { category: "save", actor, rollData };

    if (this._doMessages(config, dialog)) {
      new DeathSaveMessage(actor, rules).addMessage(dialog);
      if (showSources) new DeathSaveSource(actor, rules).updateOptions(dialog);
    }

    if (this._doReminder(config, dialog, message))
      new DeathSaveReminder(actor, rules).updateOptions(config.rolls[0].options);
  }

  preRollDamageV2(config, dialog, message) {
    debug("preRollDamageV2 hook called");

    const target = getTarget();
    const distanceFn = getDistanceToTargetFn(message.data.speaker);
    const activity = config.subject;

    // damage/healing enricher doesn't have an activity, skip
    if (!activity) return;

    const rollData = config.rolls?.[0]?.data;
    const rules = { category: message.data.type, actor: activity.actor, item: activity.item, rollData };

    if (this._doReminder(config, dialog, message)) {
      new CriticalReminder(activity.actor, target, activity, distanceFn).updateOptions(config);
      // update rules roll data
      rollData.roll.isCritical = config.isCritical;
      // for RSR, copy to rolls too
      for (const roll of config.rolls) {
        roll.options.isCritical = config.isCritical;
      }
    }
    if (this._doMessages(config, dialog)) {
      new DamageMessage(activity.actor, rules, target, activity).addMessage(dialog);
      if (showSources) new CriticalSource(activity.actor, target, activity, distanceFn, config.event).updateOptions(dialog);
    }
  }

  preUpdateChatMessage(message, changed, options, userId) {
    debug("preUpdateChatMessage hook called");

    // update rsr flags with roll settings
    if (changed.rolls) {
      for (const roll of changed.rolls) {
        if (roll instanceof dnd5e.dice.D20Roll) {
          foundry.utils.setProperty(changed, "flags.rsr5e.advantage", roll.hasAdvantage);
          foundry.utils.setProperty(changed, "flags.rsr5e.disadvantage", roll.hasDisadvantage);
        }
        if (roll instanceof dnd5e.dice.DamageRoll)
          foundry.utils.setProperty(changed, "flags.rsr5e.isCritical", roll.isCritical);
      }
    }
  }

  _doMessages(config, dialog) {
    // normal FF check works if RSR Quick roll is enabled or not
    return this.applyKeybindings(config, dialog).messages;
  }

  _doReminder(config, dialog, message) {
    const rsrFlags = message.data?.flags?.rsr5e;
    if (rsrFlags) {
      // RSR Quick roll enabled, do reminders if adv/dis was not set
      if (config.advantage || rsrFlags.advantage) {
        debug("advantage already set, skip reminder checks");
        return false;
      } else if (config.disadvantage || rsrFlags.disadvantage) {
        debug("disadvantage already set, skip reminder checks");
        return false;
      } else return true;
    } else {
      // RSR quick roll not enabled, do normal FF check
      return this.applyKeybindings(config, dialog).reminder;
    }
  }
}
