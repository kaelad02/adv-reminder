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
  CriticalReminder,
  DeathSaveReminder,
  SkillReminder,
  InitiativeReminder,
  ConcentrationReminder,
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

/**
 * Setup the dnd5e.preRoll hooks for use with the core roller.
 */
export default class CoreRollerHooks {
  /**
   * Property name to indicate we've already processed this roll.
   */
  static PROCESSED_PROP = "adv-reminder-processed";

  /**
   * Initialize the hooks.
   */
  init() {
    // register all the dnd5e.pre hooks
    Hooks.on("dnd5e.preRollAttackV2", this.preRollAttackV2.bind(this));
    Hooks.on("dnd5e.preRollSavingThrowV2", this.preRollSavingThrowV2.bind(this));
    Hooks.on("dnd5e.preRollConcentrationV2", this.preRollConcentrationV2.bind(this));
    Hooks.on("dnd5e.preRollAbilityCheckV2", this.preRollAbilityCheckV2.bind(this));
    Hooks.on("dnd5e.preRollSkillV2", this.preRollSkillV2.bind(this));
    Hooks.on("dnd5e.preRollToolV2", this.preRollToolV2.bind(this));
    Hooks.on("dnd5e.preRollInitiativeDialogV2", this.preRollInitiativeDialogV2.bind(this));
    Hooks.on("dnd5e.preRollDeathSaveV2", this.preRollDeathSaveV2.bind(this));
    Hooks.on("dnd5e.preRollDamageV2", this.preRollDamageV2.bind(this));
  }

  /**
   * Returns a boolean to tell whether or not to handle Midi's flags
   * @returns true to register a hook to handle Midi's flags, false otherwise
   */
  shouldApplyMidiActiveEffect() {
    return true;
  }

  preRollAttackV2(config, dialog, message) {
    debug("preRollAttackV2 hook called", config, dialog, message);

    const { messages, reminder } = this.applyKeybindings(config, dialog);
    const target = getTarget();
    const distanceFn = getDistanceToTargetFn(message.data.speaker);
    const activity = config.subject;
    // copied from AttackActivity#rollAttack
    const rollData = activity.item.getRollData({ roll: { ability: activity.ability, attackMode: config.attackMode } });
    const rules = { category: "attack", actor: activity.actor, item: activity.item, rollData };

    if (messages) {
      new AttackMessage(activity.actor, rules, target, activity).addMessage(dialog);
      if (showSources) new AttackSource(activity.actor, rules, target, activity, distanceFn).updateOptions(dialog);
    }
    if (reminder) new AttackReminder(activity.actor, rules, target, activity, distanceFn).updateOptions(config.rolls[0].options);
  }

  preRollSavingThrowV2(config, dialog, message) {
    debug("preRollSavingThrowV2 hook called", config, dialog, message);

    // check if we've already processed this roll
    if (config[CoreRollerHooks.PROCESSED_PROP]) return;
    config[CoreRollerHooks.PROCESSED_PROP] = true;

    const actor = config.subject;
    const abilityId = config.ability;
    const failChecker = new AbilitySaveFail(actor, abilityId);
    if (failChecker.fails(config, dialog)) return;

    const { messages, reminder } = this.applyKeybindings(config, dialog);

    const messageId = config.event?.currentTarget?.dataset?.messageId;
    const activity = messageId ? game.messages.get(messageId).getAssociatedActivity() : undefined;
    // partially copied from Actor5e#rollD20Test, but reuse rollData
    const rollData = config.rolls?.[0]?.data;
    const rules = { category: "save", actor, rollData };

    if (messages) {
      new AbilitySaveMessage(actor, rules, abilityId).addMessage(dialog);
      if (showSources) new AbilitySaveSource(actor, rules, abilityId, activity).updateOptions(dialog);
    }
    if (reminder) new AbilitySaveReminder(actor, rules, abilityId, activity).updateOptions(config.rolls[0].options);
  }

  preRollConcentrationV2(config, dialog, message) {
    debug("preRollConcentrationV2 hook called", config, dialog, message);

    // check if we've already processed this roll
    if (config[CoreRollerHooks.PROCESSED_PROP]) return;
    config[CoreRollerHooks.PROCESSED_PROP] = true;

    const actor = config.subject;
    const abilityId = config.ability;
    const failChecker = new AbilitySaveFail(actor, abilityId);
    if (failChecker.fails(config, dialog)) return;

    const { messages, reminder } = this.applyKeybindings(config, dialog);

    // partially copied from Actor5e#rollD20Test, but reuse rollData
    const rollData = config.rolls?.[0]?.data;
    const rules = { category: "save", actor, rollData };

    if (messages) {
      new ConcentrationMessage(actor, rules, abilityId).addMessage(dialog);
      if (showSources) new ConcentrationSource(actor, rules, abilityId).updateOptions(dialog);
    }
    if (reminder) new ConcentrationReminder(actor, rules, abilityId).updateOptions(config.rolls[0].options);
  }

  preRollAbilityCheckV2(config, dialog, message) {
    debug("preRollAbilityCheckV2 hook called", config, dialog, message);

    // check if we've already processed this roll
    if (config[CoreRollerHooks.PROCESSED_PROP]) return;
    config[CoreRollerHooks.PROCESSED_PROP] = true;

    const { messages, reminder } = this.applyKeybindings(config, dialog);

    const actor = config.subject;
    const abilityId = config.ability;
    // partially copied from Actor5e#rollD20Test, but reuse rollData
    const rollData = config.rolls?.[0]?.data;
    const rules = { category: "check", actor, rollData };

    if (messages) {
      new AbilityCheckMessage(actor, rules, abilityId).addMessage(dialog);
      if (showSources) new AbilityCheckSource(actor, rules, abilityId).updateOptions(dialog);
    }
    if (reminder) new AbilityCheckReminder(actor, rules, abilityId).updateOptions(config.rolls[0].options);
  }

  preRollSkillV2(config, dialog, message) {
    debug("preRollSkillV2 hook called", config, dialog, message);

    // check if we've already processed this roll
    if (config[CoreRollerHooks.PROCESSED_PROP]) return;
    config[CoreRollerHooks.PROCESSED_PROP] = true;

    const { messages, reminder } = this.applyKeybindings(config, dialog);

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

    if (messages) {
      new SkillMessage(actor, rules, ability, skillId).addMessage(dialog);
      if (showSources) new SkillSource(actor, rules, ability, skillId, doubleProf, pace).updateOptions(dialog);
    }
    if (reminder) new SkillReminder(actor, rules, ability, skillId, doubleProf, pace).updateOptions(config.rolls[0].options);
  }

  preRollToolV2(config, dialog, message) {
    debug("preRollToolV2 hook called", config, dialog, message);

    // check if we've already processed this roll
    if (config[CoreRollerHooks.PROCESSED_PROP]) return;
    config[CoreRollerHooks.PROCESSED_PROP] = true;

    const { messages, reminder } = this.applyKeybindings(config, dialog);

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

    if (messages) {
      new ToolMessage(actor, rules, ability, toolId).addMessage(dialog);
      if (showSources) new ToolSource(actor, rules, ability, toolId, doubleProf).updateOptions(dialog);
    }
    if (reminder) new ToolReminder(actor, rules, ability, toolId, doubleProf).updateOptions(config.rolls[0].options);
  }

  preRollInitiativeDialogV2(config, dialog, message) {
    debug("preRollInitiativeDialogV2 hook called", config, dialog, message);

    // check if we've already processed this roll
    if (config[CoreRollerHooks.PROCESSED_PROP]) return;
    config[CoreRollerHooks.PROCESSED_PROP] = true;

    const { messages, reminder } = this.applyKeybindings(config, dialog);

    const actor = config.subject;
    const abilityId = actor.system.attributes?.init?.ability || CONFIG.DND5E.defaultAbilities.initiative;
    // partially copied from Actor5e#rollD20Test, but reuse rollData
    const rollData = config.rolls?.[0]?.data;
    const rules = { category: "check", actor, rollData };

    if (messages) {
      new InitiativeMessage(actor, rules, abilityId).addMessage(dialog);
      if (showSources) new InitiativeSource(actor, rules, abilityId).updateOptions(dialog);
    }
    if (reminder) new InitiativeReminder(actor, rules, abilityId).updateOptions(config.rolls[0].options);
  }

  preRollDeathSaveV2(config, dialog, message) {
    debug("preRollDeathSaveV2 hook called", config, dialog, message);

    // check if we've already processed this roll
    if (config[CoreRollerHooks.PROCESSED_PROP]) return;
    config[CoreRollerHooks.PROCESSED_PROP] = true;

    const { messages, reminder } = this.applyKeybindings(config, dialog);

    const actor = config.subject;
    // partially copied from Actor5e#rollD20Test, but reuse rollData
    const rollData = config.rolls?.[0]?.data;
    const rules = { category: "save", actor, rollData };

    if (messages) {
      new DeathSaveMessage(actor, rules).addMessage(dialog);
      if (showSources) new DeathSaveSource(actor, rules).updateOptions(dialog);
    }
    if (reminder) new DeathSaveReminder(actor, rules).updateOptions(config.rolls[0].options);
  }

  preRollDamageV2(config, dialog, message) {
    debug("preRollDamageV2 hook called", config, dialog, message);

    const { messages, reminder } = this.applyKeybindings(config, dialog);
    const target = getTarget();
    const distanceFn = getDistanceToTargetFn(message.data.speaker);
    const activity = config.subject;

    // damage/healing enricher doesn't have an activity, skip
    if (!activity) return;

    const rollData = config.rolls?.[0]?.data;
    const rules = { category: message.data.type, actor: activity.actor, item: activity.item, rollData };

    if (reminder) {
      new CriticalReminder(activity.actor, target, activity, distanceFn).updateOptions(config);
      // update rules roll data
      rollData.roll.isCritical = config.isCritical;
    }
    if (messages) {
      new DamageMessage(activity.actor, rules, target, activity).addMessage(dialog);
      if (showSources) new CriticalSource(activity.actor, target, activity, distanceFn, config.event).updateOptions(dialog);
    }
  }

  /**
   * Determine if messages will be shown or if reminders should be processed.
   * Copied from the system's D20Roll#applyKeybindings function.
   * @param {Event} event the triggering event
   * @param {boolean} configure whether or not to show the dialog
   * @returns {{messages: boolean, reminder: boolean}}
   */
  applyKeybindings({ event }, { configure }) {
    debug("before checking FF, configure:", configure);
    const keys = {
      normal: dnd5e.utils.areKeysPressed(event, "skipDialogNormal"),
      advantage: dnd5e.utils.areKeysPressed(event, "skipDialogAdvantage"),
      disadvantage: dnd5e.utils.areKeysPressed(event, "skipDialogDisadvantage")
    };
    configure ??= !Object.values(keys).some(k => k);
    if (!configure) debug("fast-forwarding the roll, skip messages");

    // check for forced advantage, disadvantage, or normal with combinations of two keys
    const forcedRollMode = (keys.normal && keys.advantage) || (keys.normal && keys.disadvantage) ||
      (keys.advantage && keys.disadvantage);
    if (forcedRollMode) debug("forced adv/dis/norm, skip reminders");

    return { messages: configure, reminder: !forcedRollMode };
  }

  isDoubleProf(config) {
    const actor = config.subject;
    const skill = actor.system.skills?.[config.skill];
    const tool = actor.system.tools?.[config.tool];
    debug("isDoubleProf", skill, tool);
    return !!skill?.prof.hasProficiency && !!tool?.prof.hasProficiency;
  }
}
