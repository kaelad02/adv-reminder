import { beforeAll, describe, expect, jest, test } from "@jest/globals";
import { AbilitySaveFail } from "../src/fails";
import commonTestInit from "./common.js";

beforeAll(() => {
  commonTestInit();
});

describe("AbilitySaveFail no legit active effects", () => {
  test("saving throw with no active effects should not fail", async () => {
    const actor = createActorWithFlags();
    const config = undefined;
    const dialog = undefined;

    const failChecker = new AbilitySaveFail(actor, "dex");
    const shouldFail = failChecker.fails(config, dialog);

    expect(shouldFail).toBe(false);
  });
});

describe("AbilitySaveFail fail flags", () => {
  test("saving throw with fail.all flag should fail", async () => {
    const actor = createActorWithFlags("flags.midi-qol.fail.all");
    const config = { rolls: [{ options: {}, parts: ["@mod"] }] };
    const dialog = {};

    const failChecker = new AbilitySaveFail(actor, "dex");
    const shouldFail = failChecker.fails(config, dialog);

    expect(shouldFail).toBe(true);
    expect(dialog.configure).toBe(false);
    expect(config.rolls[0].options.maximum).toBe(1);
    expect(config.rolls[0].parts).toEqual([]);
  });

  test("saving throw with fail.ability.all flag should fail", async () => {
    const actor = createActorWithFlags("flags.midi-qol.fail.ability.all");
    const config = { rolls: [{ options: {}, parts: ["@mod"] }] };
    const dialog = {};

    const failChecker = new AbilitySaveFail(actor, "dex");
    const shouldFail = failChecker.fails(config, dialog);

    expect(shouldFail).toBe(true);
    expect(dialog.configure).toBe(false);
    expect(config.rolls[0].options.maximum).toBe(1);
    expect(config.rolls[0].parts).toEqual([]);
  });

  test("saving throw with fail.ability.save.all flag should fail", async () => {
    const actor = createActorWithFlags("flags.midi-qol.fail.ability.save.all");
    const config = { rolls: [{ options: {}, parts: ["@mod"] }] };
    const dialog = {};

    const failChecker = new AbilitySaveFail(actor, "dex");
    const shouldFail = failChecker.fails(config, dialog);

    expect(shouldFail).toBe(true);
    expect(dialog.configure).toBe(false);
    expect(config.rolls[0].options.maximum).toBe(1);
    expect(config.rolls[0].parts).toEqual([]);
  });

  test("saving throw with fail.ability.save.dex flag should fail a Dexterity save", async () => {
    const actor = createActorWithFlags("flags.midi-qol.fail.ability.save.dex");
    const config = { rolls: [{ options: {}, parts: ["@mod"] }] };
    const dialog = {};

    const failChecker = new AbilitySaveFail(actor, "dex");
    const shouldFail = failChecker.fails(config, dialog);

    expect(shouldFail).toBe(true);
    expect(dialog.configure).toBe(false);
    expect(config.rolls[0].options.maximum).toBe(1);
    expect(config.rolls[0].parts).toEqual([]);
  });

  test("saving throw with fail.ability.save.dex flag should not fail a Constitution save", async () => {
    const actor = createActorWithFlags("flags.midi-qol.fail.ability.save.dex");
    const config = undefined;
    const dialog = undefined;

    const failChecker = new AbilitySaveFail(actor, "con");
    const shouldFail = failChecker.fails(config, dialog);

    expect(shouldFail).toBe(false);
  });
});
