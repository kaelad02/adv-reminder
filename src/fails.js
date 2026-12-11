import { debug } from "./util.js";

class BaseFail {
  constructor(actor) {
    /** @type {Actor5e} */
    this.actor = actor;
  }

  /**
   * Get the midi-qol flags on the actor, flattened.
   * @param {Actor5e} actor
   * @returns {object} the midi-qol flags on the actor, flattened
   */
  _getFlags(actor) {
    const midiFlags = actor?.flags["midi-qol"] || {};
    return foundry.utils.flattenObject(midiFlags);
  }

  get failKeys() {
    return ["fail.all"];
  }

  get failCondition() {
    return undefined;
  }

  /**
   * Check for auto-fail flags to see if this roll should fail.
   * @param {object} config the roll configuration
   * @param {object} dialog the dialog configuration
   * @returns true if the roll should fail, false if it may continue
   */
  fails(config, dialog) {
    debug("checking for fail flags for the roll");

    // get the active effect keys that will fail
    const failKeys = this.failKeys;
    debug("failKeys", failKeys);

    const actorFlags = this._getFlags(this.actor);
    const shouldFail =
      failKeys.reduce((accum, curr) => actorFlags[curr] || accum, false) ||
      this.actor.hasConditionEffect(this.failCondition);
    if (shouldFail) {
      // skip the roll dialog and force a 1 to fail the roll
      dialog.configure = false;
      const roll = config.rolls[0];
      roll.options.maximum = 1;
      roll.parts = [];
    }
    return shouldFail;
  }
}

export class AbilitySaveFail extends BaseFail {
  constructor(actor, abilityId) {
    super(actor);

    /** @type {string} */
    this.abilityId = abilityId;
  }

  /** @override */
  get failKeys() {
    return super.failKeys.concat([
      "fail.ability.all",
      `fail.ability.save.all`,
      `fail.ability.save.${this.abilityId}`,
    ]);
  }

  /** @override */
  get failCondition() {
    switch (this.abilityId) {
      case "dex": return "advReminderFailDexSave";
      case "str": return "advReminderFailStrSave";
    }
  }
}
