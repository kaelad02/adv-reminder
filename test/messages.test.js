import { beforeAll, describe, expect, jest, test } from "@jest/globals";
import {
  AbilityCheckMessage,
  AbilitySaveMessage,
  AttackMessage,
  DamageMessage,
  DeathSaveMessage,
  SkillMessage,
} from "../src/messages";
import commonTestInit from "./common.js";

function createActorWithEffects(...keyValuePairs) {
  return {
    allApplicableEffects: function* () {
      for (const pair of keyValuePairs) {
        yield createEffect(pair);
      }
    },
    getRollData: () => {},
  }
}

function createEffect([key, value]) {
  return {
    active: true,
    system: {
      changes: [
        {key, value, mode: 0},
      ]
    },
    getReplacementData: () => {},
    // treat all changes as being in the initial phase
    shouldApplyChange: (change, options) => "initial" === options?.phase,
  };
}

function createActivity(actionType, ability) {
  return { actionType, ability };
}

beforeAll(() => {
  commonTestInit();
});

describe("AttackMessage no legit active effects", () => {
  test("attack with no active effects should not add a message", () => {
    const actor = createActorWithEffects();
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new AttackMessage(actor, rules, undefined, activity).addMessage(options);

    expect(options.options).toBeUndefined();
  });
});

describe("AttackMessage message flags", () => {
  test("attack with message.all flag should add the message", () => {
    const actor = createActorWithEffects(["flags.adv-reminder.message.all", "message.all message"]);
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new AttackMessage(actor, rules, undefined, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual(["message.all message"]);
  });

  test("attack with message.attack.all flag should add the message", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.attack.all",
      "message.attack.all message",
    ]);
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new AttackMessage(actor, rules, undefined, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.attack.all message",
    ]);
  });

  test("attack with message.attack.mwak flag should add the message for Melee Weapon Attack", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.attack.mwak",
      "message.attack.mwak message",
    ]);
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new AttackMessage(actor, rules, undefined, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.attack.mwak message",
    ]);
  });

  test("attack with message.attack.mwak flag should not add the message for Ranged Weapon Attack", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.attack.mwak",
      "message.attack.mwak message",
    ]);
    const rules = {};
    const activity = createActivity("rwak", "dex");
    const options = {};

    new AttackMessage(actor, rules, undefined, activity).addMessage(options);

    expect(options.options).toBeUndefined();
  });

  test("attack with message.attack.cha flag should add the message for Charisma Attack", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.attack.cha",
      "message.attack.cha message",
    ]);
    const rules = {};
    const activity = createActivity("rsak", "cha");
    const options = {};

    new AttackMessage(actor, rules, undefined, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.attack.cha message",
    ]);
  });

  test("attack with message.attack.cha flag should not add the message for Intelligence Attack", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.attack.cha",
      "message.attack.cha",
    ]);
    const rules = {};
    const activity = createActivity("rsak", "int");
    const options = {};

    new AttackMessage(actor, rules, undefined, activity).addMessage(options);

    expect(options.options).toBeUndefined();
  });

  test("attack with two messages should add both messages", () => {
    const actor = createActorWithEffects(
      ["flags.adv-reminder.message.attack.all", "first"],
      ["flags.adv-reminder.message.attack.mwak", "second"]
    );
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new AttackMessage(actor, rules, undefined, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual(["first", "second"]);
  });
});

describe("AttackMessage from target", () => {
  test("attack with message.attack.all flag should add the message", () => {
    const actor = createActorWithEffects();
    const target = createActorWithEffects([
      "flags.adv-reminder.grants.message.attack.all",
      "message.attack.all message",
    ]);
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new AttackMessage(actor, rules, target, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.attack.all message",
    ]);
  });

  test("attack with message.attack.mwak flag should add the message for Melee Weapon Attack", () => {
    const actor = createActorWithEffects();
    const target = createActorWithEffects([
      "flags.adv-reminder.grants.message.attack.mwak",
      "message.attack.mwak message",
    ]);
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new AttackMessage(actor, rules, target, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.attack.mwak message",
    ]);
  });

  test("attack with message.attack.mwak flag should not add the message for Ranged Weapon Attack", () => {
    const actor = createActorWithEffects();
    const target = createActorWithEffects([
      "flags.adv-reminder.grants.message.attack.mwak",
      "message.attack.mwak message",
    ]);
    const rules = {};
    const activity = createActivity("rwak", "dex");
    const options = {};

    new AttackMessage(actor, rules, target, activity).addMessage(options);

    expect(options.options).toBeUndefined();
  });

  test("attack with message.attack.cha flag should add the message for Charisma Attack", () => {
    const actor = createActorWithEffects();
    const target = createActorWithEffects([
      "flags.adv-reminder.grants.message.attack.cha",
      "message.attack.cha message",
    ]);
    const rules = {};
    const activity = createActivity("rsak", "cha");
    const options = {};

    new AttackMessage(actor, rules, target, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.attack.cha message",
    ]);
  });

  test("attack with message.attack.cha flag should not add the message for Intelligence Attack", () => {
    const actor = createActorWithEffects();
    const target = createActorWithEffects([
      "flags.adv-reminder.grants.message.attack.cha",
      "message.attack.cha",
    ]);
    const rules = {};
    const activity = createActivity("rsak", "int");
    const options = {};

    new AttackMessage(actor, rules, target, activity).addMessage(options);

    expect(options.options).toBeUndefined();
  });

  test("attack with two messages should add both messages", () => {
    const actor = createActorWithEffects(["flags.adv-reminder.message.attack.all", "first"]);
    const target = createActorWithEffects([
      "flags.adv-reminder.grants.message.attack.mwak",
      "second",
    ]);
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new AttackMessage(actor, rules, target, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual(["first", "second"]);
  });
});

describe("AbilityCheckMessage no legit active effects", () => {
  test("ability check with no active effects should not add a message", () => {
    const actor = createActorWithEffects();
    const rules = {};
    const options = {};

    new AbilityCheckMessage(actor, rules, "int").addMessage(options);

    expect(options.options).toBeUndefined();
  });
});

describe("AbilityCheckMessage message flags", () => {
  test("ability check with message.all flag should add the message", () => {
    const actor = createActorWithEffects(["flags.adv-reminder.message.all", "message.all message"]);
    const rules = {};
    const options = {};

    new AbilityCheckMessage(actor, rules, "int").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual(["message.all message"]);
  });

  test("ability check with message.ability.all flag should add the message", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.ability.all",
      "message.ability.all message",
    ]);
    const rules = {};
    const options = {};

    new AbilityCheckMessage(actor, rules, "int").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.ability.all message",
    ]);
  });

  test("ability check with message.ability.check.all flag should add the message", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.ability.check.all",
      "message.ability.check.all message",
    ]);
    const rules = {};
    const options = {};

    new AbilityCheckMessage(actor, rules, "int").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.ability.check.all message",
    ]);
  });

  test("ability check with message.ability.check.int flag should add the message for Intelligence Check", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.ability.check.int",
      "message.ability.check.int message",
    ]);
    const rules = {};
    const options = {};

    new AbilityCheckMessage(actor, rules, "int").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.ability.check.int message",
    ]);
  });

  test("ability check with message.ability.check.int flag should not add the message for Dexterity Check", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.ability.check.int",
      "message.ability.check.int",
    ]);
    const rules = {};
    const options = {};

    new AbilityCheckMessage(actor, rules, "dex").addMessage(options);

    expect(options.options).toBeUndefined();
  });

  test("ability check with two messages should add both messages", () => {
    const actor = createActorWithEffects(
      ["flags.adv-reminder.message.ability.check.all", "first"],
      ["flags.adv-reminder.message.ability.check.dex", "second"]
    );
    const rules = {};
    const options = {};

    new AbilityCheckMessage(actor, rules, "dex").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual(["first", "second"]);
  });
});

describe("AbilitySaveMessage no legit active effects", () => {
  test("saving throw with no active effects should not add a message", () => {
    const actor = createActorWithEffects();
    const rules = {};
    const options = {};

    new AbilitySaveMessage(actor, rules, "int").addMessage(options);

    expect(options.options).toBeUndefined();
  });
});

describe("AbilitySaveMessage message flags", () => {
  test("saving throw with message.all flag should add the message", () => {
    const actor = createActorWithEffects(["flags.adv-reminder.message.all", "message.all message"]);
    const rules = {};
    const options = {};

    new AbilitySaveMessage(actor, rules, "int").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual(["message.all message"]);
  });

  test("saving throw with message.ability.all flag should add the message", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.ability.all",
      "message.ability.all message",
    ]);
    const rules = {};
    const options = {};

    new AbilitySaveMessage(actor, rules, "int").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.ability.all message",
    ]);
  });

  test("saving throw with message.ability.save.all flag should add the message", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.ability.save.all",
      "message.ability.save.all message",
    ]);
    const rules = {};
    const options = {};

    new AbilitySaveMessage(actor, rules, "int").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.ability.save.all message",
    ]);
  });

  test("saving throw with message.ability.save.int flag should add the message for Intelligence Check", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.ability.save.int",
      "message.ability.save.int message",
    ]);
    const rules = {};
    const options = {};

    new AbilitySaveMessage(actor, rules, "int").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.ability.save.int message",
    ]);
  });

  test("saving throw with message.ability.save.int flag should not add the message for Dexterity Check", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.ability.save.int",
      "message.ability.save.int",
    ]);
    const rules = {};
    const options = {};

    new AbilitySaveMessage(actor, rules, "dex").addMessage(options);

    expect(options.options).toBeUndefined();
  });

  test("saving throw with two messages should add both messages", () => {
    const actor = createActorWithEffects(
      ["flags.adv-reminder.message.ability.save.all", "first"],
      ["flags.adv-reminder.message.ability.save.dex", "second"]
    );
    const rules = {};
    const options = {};

    new AbilitySaveMessage(actor, rules, "dex").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual(["first", "second"]);
  });
});

describe("SkillMessage no legit active effects", () => {
  test("skill check with no active effects should not add a message", () => {
    const actor = createActorWithEffects();
    const rules = {};
    const options = {};

    new SkillMessage(actor, rules, "str", "ath").addMessage(options);

    expect(options.options).toBeUndefined();
  });
});

describe("SkillMessage message flags", () => {
  test("skill check with message.all flag should add the message", () => {
    const actor = createActorWithEffects(["flags.adv-reminder.message.all", "message.all message"]);
    const rules = {};
    const options = {};

    new SkillMessage(actor, rules, "wis", "prc").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual(["message.all message"]);
  });

  test("skill check with message.ability.all flag should add the message", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.ability.all",
      "message.ability.all message",
    ]);
    const rules = {};
    const options = {};

    new SkillMessage(actor, rules, "wis", "prc").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.ability.all message",
    ]);
  });

  test("skill check with message.ability.check.all flag should add the message", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.ability.check.all",
      "message.ability.check.all message",
    ]);
    const rules = {};
    const options = {};

    new SkillMessage(actor, rules, "wis", "prc").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.ability.check.all message",
    ]);
  });

  test("skill check with message.ability.check.wis flag should add the message for Perception Check", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.ability.check.wis",
      "message.ability.check.int message",
    ]);
    const rules = {};
    const options = {};

    new SkillMessage(actor, rules, "wis", "prc").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.ability.check.int message",
    ]);
  });

  test("skill check with message.ability.check.wis flag should not add the message for Acrobatics Check", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.ability.check.wis",
      "message.ability.check.int",
    ]);
    const rules = {};
    const options = {};

    new SkillMessage(actor, rules, "dex", "acr").addMessage(options);

    expect(options.options).toBeUndefined();
  });

  test("skill check with message.skill.all flag should add the message", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.skill.all",
      "message.skill.all message",
    ]);
    const rules = {};
    const options = {};

    new SkillMessage(actor, rules, "wis", "prc").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.skill.all message",
    ]);
  });

  test("skill check with message.skill.prc flag should add the message for Perception Check", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.skill.prc",
      "message.skill.prc message",
    ]);
    const rules = {};
    const options = {};

    new SkillMessage(actor, rules, "wis", "prc").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.skill.prc message",
    ]);
  });

  test("skill check with message.skill.prc flag should not add the message for Nature Check", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.skill.prc",
      "message.skill.prc message",
    ]);
    const rules = {};
    const options = {};

    new SkillMessage(actor, rules, "int", "nat").addMessage(options);

    expect(options.options).toBeUndefined();
  });

  test("skill check with two messages should add both messages", () => {
    const actor = createActorWithEffects(
      ["flags.adv-reminder.message.ability.check.dex", "first"],
      ["flags.adv-reminder.message.skill.ste", "second"]
    );
    const rules = {};
    const options = {};

    new SkillMessage(actor, rules, "dex", "ste").addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual(["first", "second"]);
  });
});

describe("DeathSaveMessage no legit active effects", () => {
  test("death save with no active effects should not add a message", () => {
    const actor = createActorWithEffects();
    const rules = {};
    const options = {};

    new DeathSaveMessage(actor, rules).addMessage(options);

    expect(options.options).toBeUndefined();
  });
});

describe("DeathSaveMessage message flags", () => {
  test("death save with message.all flag should add the message", () => {
    const actor = createActorWithEffects(["flags.adv-reminder.message.all", "message.all message"]);
    const rules = {};
    const options = {};

    new DeathSaveMessage(actor, rules).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual(["message.all message"]);
  });

  test("death save with message.ability.all flag should add the message", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.ability.all",
      "message.ability.all message",
    ]);
    const rules = {};
    const options = {};

    new DeathSaveMessage(actor, rules).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.ability.all message",
    ]);
  });

  test("death save with message.ability.save.all flag should add the message", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.ability.save.all",
      "message.ability.save.all message",
    ]);
    const rules = {};
    const options = {};

    new DeathSaveMessage(actor, rules).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.ability.save.all message",
    ]);
  });

  test("death save with message.deathSave flag should add the message", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.deathSave",
      "message.deathSave message",
    ]);
    const rules = {};
    const options = {};

    new DeathSaveMessage(actor, rules).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.deathSave message",
    ]);
  });

  test("death save with two messages should add both messages", () => {
    const actor = createActorWithEffects(
      ["flags.adv-reminder.message.ability.save.all", "first"],
      ["flags.adv-reminder.message.deathSave", "second"]
    );
    const rules = {};
    const options = {};

    new DeathSaveMessage(actor, rules).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual(["first", "second"]);
  });
});

describe("DamageMessage no legit active effects", () => {
  test("damage with no active effects should not add a message", () => {
    const actor = createActorWithEffects();
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new DamageMessage(actor, rules, undefined, activity).addMessage(options);

    expect(options.options).toBeUndefined();
  });
});

describe("DamageMessage message flags", () => {
  test("damage with message.all flag should add the message", () => {
    const actor = createActorWithEffects(["flags.adv-reminder.message.all", "message.all message"]);
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new DamageMessage(actor, rules, undefined, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual(["message.all message"]);
  });

  test("damage with message.damage.all flag should add the message", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.damage.all",
      "message.damage.all message",
    ]);
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new DamageMessage(actor, rules, undefined, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.damage.all message",
    ]);
  });

  test("damage with message.damage.mwak flag should add the message for Melee Weapon damage", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.damage.mwak",
      "message.damage.mwak message",
    ]);
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new DamageMessage(actor, rules, undefined, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.damage.mwak message",
    ]);
  });

  test("damage with message.damage.mwak flag should not add the message for Ranged Weapon damage", () => {
    const actor = createActorWithEffects([
      "flags.adv-reminder.message.damage.mwak",
      "message.damage.mwak message",
    ]);
    const rules = {};
    const activity = createActivity("rwak", "dex");
    const options = {};

    new DamageMessage(actor, rules, undefined, activity).addMessage(options);

    expect(options.options).toBeUndefined();
  });

  test("damage with two messages should add both messages", () => {
    const actor = createActorWithEffects(
      ["flags.adv-reminder.message.damage.all", "first"],
      ["flags.adv-reminder.message.damage.mwak", "second"]
    );
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new DamageMessage(actor, rules, undefined, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual(["first", "second"]);
  });
});

describe("DamageMessage from target", () => {
  test("damage with message.damage.all flag should add the message", () => {
    const actor = createActorWithEffects();
    const target = createActorWithEffects([
      "flags.adv-reminder.grants.message.damage.all",
      "message.damage.all message",
    ]);
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new DamageMessage(actor, rules, target, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.damage.all message",
    ]);
  });

  test("damage with message.damage.mwak flag should add the message for Melee Weapon damage", () => {
    const actor = createActorWithEffects();
    const target = createActorWithEffects([
      "flags.adv-reminder.grants.message.damage.mwak",
      "message.damage.mwak message",
    ]);
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new DamageMessage(actor, rules, target, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual([
      "message.damage.mwak message",
    ]);
  });

  test("damage with message.damage.mwak flag should not add the message for Ranged Weapon damage", () => {
    const actor = createActorWithEffects();
    const target = createActorWithEffects([
      "flags.adv-reminder.grants.message.damage.mwak",
      "message.damage.mwak message",
    ]);
    const rules = {};
    const activity = createActivity("rwak", "dex");
    const options = {};

    new DamageMessage(actor, rules, target, activity).addMessage(options);

    expect(options.options).toBeUndefined();
  });

  test("damage with two messages should add both messages", () => {
    const actor = createActorWithEffects(["flags.adv-reminder.message.damage.all", "first"]);
    const target = createActorWithEffects([
      "flags.adv-reminder.grants.message.damage.mwak",
      "second",
    ]);
    const rules = {};
    const activity = createActivity("mwak", "str");
    const options = {};

    new DamageMessage(actor, rules, target, activity).addMessage(options);

    expect(options.options["adv-reminder"].messages).toStrictEqual(["first", "second"]);
  });
});
