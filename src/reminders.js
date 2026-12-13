import { debug, getApplicableChanges } from "./util.js";

/**
 * @typedef AdvantageModeData
 * @property {number|null} override               Whether the mode has been entirely overridden.
 * @property {AdvantageModeCounts} advantages     The advantage counts.
 * @property {AdvantageModeCounts} disadvantages  The disadvantage counts.
 */

/**
 * @typedef AdvantageModeCounts
 * @property {number} count          The number of applications of this mode.
 * @property {boolean} suppressed  Whether this mode is suppressed.
 */

/**
 * @typedef CriticalModeData
 * @property {AdvantageModeCounts} critical  The critical counts.
 */

export class AdvantageAccumulator {
  /**
   * @param {AdvantageModeData} counts
   */
  constructor(counts) {
    this.counts = counts;
  }

  /**
   * Apply labels from active effects that use the Midi flags.
   * @param {Object.<string, boolean>} actorFlags
   * @param {string[]} advKeys
   * @param {string[]} disKeys
   */
  applyFlags(actorFlags, advKeys, disKeys) {
    this.counts.advantages.count += advKeys.filter(key => actorFlags[key]).length;
    this.counts.disadvantages.count += disKeys.filter(key => actorFlags[key]).length;
  }

  /**
   * Apply labels from conditions the actor has.
   * @param {Actor5e} actor
   * @param {string[]} advConditions
   * @param {string[]} disConditions
   */
  applyConditions(actor, advConditions, disConditions) {
    if (!actor) return;
    this.counts.advantages.count += advConditions.flatMap(c => this._getConditionForEffect(actor, c)).length;
    this.counts.disadvantages.count += disConditions.flatMap(c => this._getConditionForEffect(actor, c)).length;
  }

  /**
   * Modeled after Actor5e#hasConditionEffect, check to see if the actor is under the effect of
   * this property from some status or due to its level of exhaustion. But instead of a true/false,
   * it returns the ID of the condition.
   * @param {Actor5e} actor
   * @param {string} key
   * @returns {string[]}
   */
  _getConditionForEffect(actor, key) {
    const props = CONFIG.DND5E.conditionEffects[key] ?? new Set();
    const level = actor.system.attributes?.exhaustion ?? null;
    const imms = actor.system.traits?.ci?.value ?? new Set();
    const statuses = actor.statuses;
    return props
      .filter(k => {
        const l = Number(k.split("-").pop());
        return (statuses.has(k) && !imms.has(k))
          || (!imms.has("exhaustion") && (level !== null) && Number.isInteger(l) && (level >= l));
      })
      .toObject();
  }

  /**
   * Apply active effects with roll modes.
   * @param {Actor5e} actor
   * @param {string[]} rollModes
   */
  applyRollModeEffects(actor, rollModes) {
    // copied parts from DataField#applyChange, and AdvantageModeField

    const changes = getApplicableChanges(actor, change => rollModes.includes(change.key));

    // Apply the roll mode changes
    for ( let change of changes ) {
      const delta = Number(change.value);
      switch ( change.type ) {
        case "add":
          this._applyChangeAdd(delta, change);
          break;
        case "subtract":
          this._applyChangeSubtract(delta, change);
          break;
        case "override":
          this._applyChangeOverride(delta, change);
          break;
        case "upgrade":
          this._applyChangeUpgrade(delta, change);
          break;
        case "downgrade":
          this._applyChangeDowngrade(delta, change);
          break;
      }
    }
  }

  _applyChangeAdd(delta, change) {
    // Add a source of advantage or disadvantage.
    if (delta === 1) this.counts.advantages.count++;
    else if (delta === -1) this.counts.disadvantages.count++;
  }

  _applyChangeSubtract(delta, change) {
    // Remove a source of advantage or disadvantage
    if (delta === 1) this.counts.advantages.count--;
    else if (delta === -1) this.counts.disadvantages.count--;
  }

  _applyChangeOverride(delta, change) {
    // Force a given roll mode.
    if (delta === -1 || delta === 0 || delta === 1)
      this.counts.override = delta;
  }

  _applyChangeUpgrade(delta, change) {
    // Upgrade the roll so that it can no longer be penalised by disadvantage.
    if (delta !== 1 && delta !== 0) return;
    this.counts.disadvantages.suppressed = true;
    if (delta === 1) this.counts.advantages.count++;
  }

  _applyChangeDowngrade(delta, change) {
    // Downgrade the roll so that it can no longer benefit from advantage.
    if (delta !== -1 && delta !== 0) return;
    this.counts.advantages.suppressed = true;
    if (delta === -1) this.counts.disadvantages.count++;
  }

  /**
   * Set advantage if the label exists.
   * @param {string} label
   */
  advantage(label) {
    if (label) this.counts.advantages.count++;
  }

  /**
   * Set disadvantage if the label exists.
   * @param {string} label
   */
  disadvantage(label) {
    if (label) this.counts.disadvantages.count++;
  }

  /**
   * Update the options with the advantage and disadvantage properties
   * @param {Object} options
   */
  update(options) {
    const mode = dnd5e.dataModels.fields.AdvantageModeField.resolveMode({}, {}, this.counts);
    debug("updating options with roll mode", mode);
    options.advantage = (mode === 1);
    options.disadvantage = (mode === -1);
  }
}

class BaseReminder {
  constructor(actor, rules) {
    /** @type {Actor5e} */
    this.actor = actor;
    /** @type {object} */
    this.actorFlags = this._getFlags(actor);
    /** @type {object} */
    this.rules = rules;
  }

  /**
   * Get the midi-qol flags on the actor, flattened.
   * @param {Actor5e} actor
   * @returns {object} the midi-qol flags on the actor, flattened
   */
  _getFlags(actor) {
    const midiFlags = actor?.flags["midi-qol"] || {};
    const flat = foundry.utils.flattenObject(midiFlags);
    // only keep flags with a true value
    Object.keys(flat).forEach(key => {
      if (flat[key] !== true) delete flat[key];
    });
    return flat;
  }

  static AccumulatorClass = AdvantageAccumulator;

  static UpdateMessage = "checking for adv/dis effects for the roll";

  updateOptions(options) {
    debug(this.constructor.UpdateMessage);

    // get the active effect keys applicable for this roll
    const advKeys = this.advantageKeys;
    const disKeys = this.disadvantageKeys;
    debug("advKeys", advKeys, "disKeys", disKeys);
    const advConditions = this.advantageConditions;
    const disConditions = this.disadvantageConditions;
    debug("advConditions", advConditions, "disConditions", disConditions);

    // get the underlying adv/dis counts to initialize the accumulator
    const counts = this._rollModeCounts(this.rollModes, this.rules);

    // find matching keys, status effects, and update options
    const accumulator = new this.constructor.AccumulatorClass(counts);
    accumulator.applyFlags(this.actorFlags, advKeys, disKeys);
    accumulator.applyConditions(this.actor, advConditions, disConditions);
    this._customUpdateOptions(accumulator);
    accumulator.update(options);
  }

  _rollModeCounts(rollModes, rules) {
    debug("_rollModeCounts: rollModes and rules", rollModes, rules);

    // start counts with the AE Rules
    const counts = dnd5e.documents.AppliedRules.collect(`${rules.category}:advantage`, rules.actor, rules.item)
      .filterWith(rules.rollData)
      .toAdvantageCounts();

    // copied from AdvantageModeField#combineFields
    for (const kp of Object.keys(rollModes)) {
      const c = dnd5e.dataModels.fields.AdvantageModeField.getCounts(this.actor, kp);
      const src = foundry.utils.getProperty(this.actor._source, kp) ?? 0;
      if (c.override !== null) counts.override = c.override;
      if (c.advantages.suppressed) counts.advantages.suppressed = true;
      if (c.disadvantages.suppressed) counts.disadvantages.suppressed = true;
      counts.advantages.count += c.advantages.count + Number(src === 1);
      counts.disadvantages.count += c.disadvantages.count + Number(src === -1);
    }
    return counts;
  }

  _customUpdateOptions(accumulator) {}
}

export class AttackReminder extends BaseReminder {
  constructor(actor, rules, targetActor, activity, distanceFn) {
    super(actor, rules);

    /** @type {Actor5e} */
    this.targetActor = targetActor;
    /** @type {object} */
    this.targetFlags = this._getFlags(targetActor);
    /** @type {string} */
    this.actionType = activity.actionType;
    /** @type {string} */
    this.abilityId = activity.ability;
    /** @type {function} */
    this.distanceFn = distanceFn;
  }

  get advantageKeys() {
    return [
      "advantage.all",
      "advantage.attack.all",
      `advantage.attack.${this.actionType}`,
      `advantage.attack.${this.abilityId}`,
    ];
  }

  get disadvantageKeys() {
    return [
      "disadvantage.all",
      "disadvantage.attack.all",
      `disadvantage.attack.${this.actionType}`,
      `disadvantage.attack.${this.abilityId}`,
    ];
  }

  get advantageConditions() {
    return ["advReminderAdvantageAttack"];
  }

  get disadvantageConditions() {
    const conditions = ["advReminderDisadvantageAttack"];
    if (this.abilityId === "str" || this.abilityId === "dex" || this.abilityId === "con")
      conditions.push("advReminderDisadvantagePhysicalRolls");
    return conditions;
  }

  get rollModes() {
    const abilityLabel = CONFIG.DND5E.abilities[this.abilityId]?.label ?? "";

    const modes = {};
    modes["system.rolls.attack.mode"] = "DND5E.ROLL.FIELDS.rolls.attack.mode.label";
    modes[`system.rolls.attack.${this.actionType}.mode`] = `DND5E.ROLL.FIELDS.rolls.attack.${this.actionType}.mode.label`;
    modes[`system.abilities.${this.abilityId}.attack.roll.mode`] = {
      stringId: "DND5E.ABILITY.Formatter.Attack.AdvantageMode",
      data: { name: abilityLabel }
    };
    return modes;
  }

  _customUpdateOptions(accumulator) {
    // process target flags
    const grantsAdvKeys = [
      "grants.advantage.attack.all",
      `grants.advantage.attack.${this.actionType}`,
    ];
    const grantsDisKeys = [
      "grants.disadvantage.attack.all",
      `grants.disadvantage.attack.${this.actionType}`,
    ];
    accumulator.applyFlags(this.targetFlags, grantsAdvKeys, grantsDisKeys);

    // process target's conditions
    const grantsAdvConditions = ["advReminderGrantAdvantageAttack"];
    const grantsDisConditions = ["advReminderGrantDisadvantageAttack"];
    accumulator.applyConditions(this.targetActor, grantsAdvConditions, grantsDisConditions);

    // process distance-based status effects
    if (this.targetActor) {
      const grantAdjacentAttack = accumulator._getConditionForEffect(this.targetActor, "advReminderGrantAdjacentAttack");
      if (grantAdjacentAttack.length) {
        const distance = this.distanceFn();
        const accumFn = distance <= 5 ? accumulator.advantage.bind(accumulator) : accumulator.disadvantage.bind(accumulator);
        grantAdjacentAttack.forEach(accumFn);
      }
    }
  }
}

class AbilityBaseReminder extends BaseReminder {
  constructor(actor, rules, abilityId) {
    super(actor, rules);

    /** @type {string} */
    this.abilityId = abilityId;
  }

  get advantageKeys() {
    return ["advantage.all", "advantage.ability.all"];
  }

  get disadvantageKeys() {
    return ["disadvantage.all", "disadvantage.ability.all"];
  }

  get advantageConditions() {
    return [];
  }

  get disadvantageConditions() {
    if (this.abilityId === "str" || this.abilityId === "dex" || this.abilityId === "con")
      return ["advReminderDisadvantagePhysicalRolls"];
    return [];
  }
}

export class AbilityCheckReminder extends AbilityBaseReminder {
  /** @override */
  get advantageKeys() {
    return super.advantageKeys.concat([
      "advantage.check.all",
      `advantage.check.${this.abilityId}`,
    ]);
  }

  /** @override */
  get disadvantageKeys() {
    return super.disadvantageKeys.concat([
      "disadvantage.check.all",
      `disadvantage.check.${this.abilityId}`,
    ]);
  }

  get rollModes() {
    const abilityLabel = CONFIG.DND5E.abilities[this.abilityId]?.label ?? "";

    const modes = {};
    modes["system.rolls.ability.check.mode"] = "DND5E.ROLL.FIELDS.rolls.ability.check.mode.label";
    modes[`system.abilities.${this.abilityId}.check.roll.mode`] = {
      stringId: "DND5E.ABILITY.Formatter.Check.AdvantageMode",
      data: { name: abilityLabel }
    };
    return modes;
  }
}

export class AbilitySaveReminder extends AbilityBaseReminder {
  constructor(actor, rules, abilityId, activity) {
    super(actor, rules, abilityId);

    /** @type {string[]} */
    this.statuses = this._getStatuses(activity);
  }

  _getStatuses(activity) {
    if (!activity) return [];

    return activity.effects
      .map(e => e.effect)
      .flatMap(e => [...e.statuses, ...e.flags?.dnd5e?.riders?.statuses || []]);
  }

  /** @override */
  get advantageKeys() {
    return super.advantageKeys.concat([
      "advantage.save.all",
      `advantage.save.${this.abilityId}`,
    ]);
  }

  /** @override */
  get disadvantageKeys() {
    return super.disadvantageKeys.concat([
      "disadvantage.save.all",
      `disadvantage.save.${this.abilityId}`,
    ]);
  }

  /** @override */
  get advantageConditions() {
    const conditions = [];
    if (this.abilityId === "dex") conditions.push("advReminderAdvantageDexSave");
    return conditions;
  }

  get rollModes() {
    const abilityLabel = CONFIG.DND5E.abilities[this.abilityId]?.label ?? "";

    const modes = {};
    modes["system.rolls.ability.save.mode"] = "DND5E.ROLL.FIELDS.rolls.ability.save.mode.label";
    modes[`system.abilities.${this.abilityId}.save.roll.mode`] = {
      stringId: "DND5E.ABILITY.Formatter.Save.AdvantageMode",
      data: { name: abilityLabel }
    };
    return modes;
  }

  get statusRollModes() {
    return this.statuses.map(status => `flags.adv-reminder.statuses.${status}.save.roll.mode`);
  }

  _customUpdateOptions(accumulator) {
    super._customUpdateOptions(accumulator);

    // check for advantage based on a status effect
    const statusRollModes = this.statusRollModes;
    debug("statusRollModes", statusRollModes);
    accumulator.applyRollModeEffects(this.actor, statusRollModes);
  }
}

export class ConcentrationReminder extends AbilitySaveReminder {
  get rollModes() {
    const modes = super.rollModes;
    modes["system.attributes.concentration.roll.mode"] = "DND5E.CONCENTRATION.FIELDS.attributes.concentration.roll.mode.label";
    return modes;
  }
}

export class SkillReminder extends AbilityCheckReminder {
  constructor(actor, rules, abilityId, skillId, doubleProf, pace) {
    super(actor, rules, abilityId);

    /** @type {string} */
    this.skillId = skillId;
    /** @type {boolean} */
    this.doubleProf = doubleProf;
    /** @type {{ advantage: boolean, disadvantage: boolean }} */
    this.pace = pace;
  }

  /** @override */
  get advantageKeys() {
    return super.advantageKeys.concat(["advantage.skill.all", `advantage.skill.${this.skillId}`]);
  }

  /** @override */
  get disadvantageKeys() {
    return super.disadvantageKeys.concat([
      "disadvantage.skill.all",
      `disadvantage.skill.${this.skillId}`,
    ]);
  }

  get rollModes() {
    const skillLabel = CONFIG.DND5E.skills[this.skillId]?.label ?? "";

    const modes = super.rollModes;
    modes["system.rolls.ability.skill.mode"] = "DND5E.ROLL.FIELDS.rolls.ability.skill.mode.label";
    modes[`system.skills.${this.skillId}.roll.mode`] = {
      stringId: "DND5E.ABILITY.Formatter.Check.AdvantageMode",
      data: { name: skillLabel }
    };
    return modes;
  }

  _customUpdateOptions(accumulator) {
    super._customUpdateOptions(accumulator);

    if (this.doubleProf) {
      const label = game.i18n.localize("adv-reminder.Source.Advantage.doubleProf");
      accumulator.advantage(label);
    }
    if (this.pace?.advantage) accumulator.advantage("&Reference[travelpace]");
    if (this.pace?.disadvantage) accumulator.disadvantage("&Reference[travelpace]");
  }
}

export class ToolReminder extends AbilityCheckReminder {
  constructor(actor, rules, abilityId, toolId, doubleProf) {
    super(actor, rules, abilityId);

    /** @type {string} */
    this.toolId = toolId;
    /** @type {boolean} */
    this.doubleProf = doubleProf;
  }

  get rollModes() {
    const toolLabel = dnd5e.documents.Trait.keyLabel(this.toolId, { trait: "tool" });

    const modes = super.rollModes;
    modes["system.rolls.ability.tool.mode"] = "DND5E.ROLL.FIELDS.rolls.ability.tool.mode.label";
    modes[`system.tools.${this.toolId}.roll.mode`] = {
      stringId: "DND5E.ABILITY.Formatter.Check.AdvantageMode",
      data: { name: toolLabel }
    };
    return modes;
  }

  _customUpdateOptions(accumulator) {
    super._customUpdateOptions(accumulator);

    if (this.doubleProf) {
      const label = game.i18n.localize("adv-reminder.Source.Advantage.doubleProf");
      accumulator.advantage(label);
    }
  }
}

export class InitiativeReminder extends AbilityCheckReminder {
  get rollModes() {
    const modes = super.rollModes;
    modes["system.attributes.init.roll.mode"] = "DND5E.INITIATIVE.FIELDS.attributes.init.roll.mode.label";
    return modes;
  }
}

export class DeathSaveReminder extends AbilityBaseReminder {
  constructor(actor, rules) {
    super(actor, rules, null);
  }

  /** @override */
  get advantageKeys() {
    return super.advantageKeys.concat([
      "advantage.save.all",
      "advantage.deathSave",
    ]);
  }

  /** @override */
  get disadvantageKeys() {
    return super.disadvantageKeys.concat([
      "disadvantage.save.all",
      "disadvantage.deathSave",
    ]);
  }

  get rollModes() {
    return {
      "system.rolls.ability.save.mode": "DND5E.ROLL.FIELDS.rolls.ability.save.mode.label",
      "system.attributes.death.roll.mode": "DND5E.DEATH.FIELDS.attributes.death.roll.mode.label",
    };
  }
}

export class CriticalAccumulator extends AdvantageAccumulator {
  /**
   * @param {CriticalModeData} counts
   */
  constructor(counts) {
    super();
    this.counts = counts;
  }

  applyFlags(actorFlags, critKeys, normalKeys) {
    this.counts.critical.count += critKeys.filter(key => actorFlags[key]).length;
    this.counts.critical.suppressed ||= normalKeys.some(key => actorFlags[key]);
  }

  critical(label) {
    if (label) this.counts.critical.count++;
  }

  update(options) {
    // a normal hit overrides a crit
    const critical = this.counts.critical.suppressed ? false : (this.counts.critical.count > 0);
    debug("updating isCritical", critical);
    options.isCritical = critical;
  }
}

export class CriticalReminder extends BaseReminder {
  constructor(actor, targetActor, activity, distanceFn) {
    super(actor);

    /** @type {Actor5e} */
    this.targetActor = targetActor;
    /** @type {object} */
    this.targetFlags = this._getFlags(targetActor);
    /** @type {string} */
    this.actionType = activity.actionType;
    /** @type {function} */
    this.distanceFn = distanceFn;

    // get the Range directly from the actor's flags
    if (targetActor) {
      const grantsCriticalRange = foundry.utils.getProperty(targetActor, "flags.midi-qol.grants.critical.range");
      if (grantsCriticalRange) this._adjustRange(distanceFn, grantsCriticalRange);
    }
  }

  _adjustRange(distanceFn, grantsCriticalRange) {
    // set the Range flag to look like a boolean like the rest
    this.targetFlags["grants.critical.range"] = distanceFn() <= grantsCriticalRange;
  }

  static AccumulatorClass = CriticalAccumulator;

  static UpdateMessage = "checking for critical/normal effects for the roll";

  updateOptions(options) {
    debug(this.constructor.UpdateMessage);

    // build the active effect keys applicable for this roll
    const critKeys = ["critical.all", `critical.${this.actionType}`];
    const normalKeys = ["noCritical.all", `noCritical.${this.actionType}`];
    const grantsCritKeys = [
      "grants.critical.all",
      `grants.critical.${this.actionType}`,
      "grants.critical.range",
    ];
    const grantsNormalKeys = ["fail.critical.all", `fail.critical.${this.actionType}`];

    // initialize the critical counts
    const counts = this._initCounts(options.isCritical);

    // find matching keys and update options
    const accumulator = new this.constructor.AccumulatorClass(counts);
    accumulator.applyFlags(this.actorFlags, critKeys, normalKeys);
    accumulator.applyFlags(this.targetFlags, grantsCritKeys, grantsNormalKeys);
    // handle distance-based status effects
    if (this.targetActor) {
      const grantAdjacentCritical = accumulator._getConditionForEffect(this.targetActor, "advReminderGrantAdjacentCritical");
      if (grantAdjacentCritical.length) {
        const distance = this.distanceFn();
        if (distance <= 5) grantAdjacentCritical.forEach(accumulator.critical.bind(accumulator));
      }
    }
    this._customUpdateOptions(accumulator);
    accumulator.update(options);
  }

  /**
   * @returns {CriticalModeData}
   */
  _initCounts(isCritical) {
    const counts = {
      critical: { count: 0, suppressed: false }
    };
    if (isCritical) counts.critical.count++;
    return counts;
  }
}
