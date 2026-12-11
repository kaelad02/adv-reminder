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
   * @param {object} message the message configuration
   * @returns true if the roll should fail, false if it may continue
   */
  fails(message) {
    debug("checking for fail flags for the roll");

    // get the active effect keys that will fail
    const failKeys = this.failKeys;
    debug("failKeys", failKeys);

    const actorFlags = this._getFlags(this.actor);
    const shouldFail =
      failKeys.reduce((accum, curr) => actorFlags[curr] || accum, false) ||
      this.actor.hasConditionEffect(this.failCondition);
    if (shouldFail) {
      this.toMessage(message.data, message.rollMode);
    }
    return shouldFail;
  }

  async toMessage(messageData, rollMode) {
    // content that immatates a die roll
    const content = await foundry.applications.handlebars.renderTemplate("modules/adv-reminder/templates/fail-dice-roll.hbs");
    // merge basic data with child's data
    const chatData = foundry.utils.mergeObject(
      {
        user: game.user.id,
        style: CONST.CHAT_MESSAGE_STYLES.OTHER,
        content,
      },
      messageData
    );
    // apply the roll mode to adjust message visibility
    // TODO use CONFIG.Dice.BasicRoll.getMessageMode() when dnd5e 5.3.2 is minimum
    rollMode ??= game.settings.get("core", game.release.generation < 14 ? "rollMode" : "messageMode")
    ChatMessage.applyRollMode(chatData, rollMode);

    // create the chat message
    return ChatMessage.create(chatData);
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
