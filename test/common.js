export default function commonTestInit() {
  // common setup functions

  globalThis.createActorWithFlags = (...keys) => {
    const actor = {
      allApplicableEffects: function* () {},
      flags: {},
      getRollData: () => {},
      hasConditionEffect: () => false,
      system: {},
      _source: {},
    };
    keys.forEach((k) => foundry.utils.setProperty(actor, k, true));
    return actor;
  };

  /**
   * @param {string} changes.key
   * @param {number} changes.mode
   * @param {string} changes.value
   */
  globalThis.createActorWithRollModes = (...changes) => {
    return {
      allApplicableEffects: function* () {
        if (changes?.length) yield {
          active: true,
          system: {
            changes
          },
          getReplacementData: () => {},
          // treat all changes as being in the initial phase
          shouldApplyChange: (change, options) => "initial" === options?.phase,
        };
      },
      flags: {},
      getRollData: () => {},
      system: {},
      _source: {},
    };
  };

  globalThis.game = {
    release: {
      generation: 14
    }
  };

  globalThis.CONFIG = {};
  globalThis.CONFIG.DND5E = {};
  globalThis.CONFIG.DND5E.conditionEffects = {};
  globalThis.CONFIG.DND5E.abilities = {
    str: { label: "Strength" },
    dex: { label: "Dexterity" },
    con: { label: "Constitution" },
    int: { label: "Intelligence" },
    wis: { label: "Wisdom" },
    cha: { label: "Charisma" }
  };
  globalThis.CONFIG.DND5E.skills = {
    prc: { label: "Perception" }
  };

  // for reminders
  globalThis.dnd5e = {
    dataModels: {
      fields: {
        AdvantageModeField: {
          getCounts: () => ({
            override: null,
            advantages: { count: 0, suppressed: false },
            disadvantages: { count: 0, suppressed: false }
          })
        }
      }
    }
  };

  // copied from dnd5e

  globalThis.dnd5e = {
    dataModels: {
      fields: {
        AdvantageModeField: {}
      }
    },
    documents: {
      AppliedRules: {
        collect: () => new RulesIterator()
      }
    }
  };

  class RulesIterator extends Iterator {
    filterWith() {
      return this;
    }

    toAdvantageCounts() {
      return {
        override: null,
        advantages: { count: 0, suppressed: false },
        disadvantages: { count: 0, suppressed: false }
      };
    }

    values() {
      return this;
    }

    forEach() {}
  }

  dnd5e.dataModels.fields.AdvantageModeField.getCounts = function (model, keyPath) {
    keyPath = foundry.utils.getType(keyPath) === "Object" ? keyPath.key : keyPath;
    const parentKey = keyPath.substring(0, keyPath.lastIndexOf("."));
    const roll = foundry.utils.getProperty(model, parentKey) ?? {};
    return roll.modeCounts ??= {
      override: null,
      advantages: { count: 0, suppressed: false },
      disadvantages: { count: 0, suppressed: false }
    };
  }

  dnd5e.dataModels.fields.AdvantageModeField.resolveMode = function (model, change, counts) {
    const { override, advantages, disadvantages } = counts ?? this.getCounts(model, change);
    if ( override !== null ) return override;
    const src = foundry.utils.getProperty(model._source, change.key) ?? 0;
    const advantageCount = advantages.suppressed ? 0 : advantages.count + Number(src === 1);
    const disadvantageCount = disadvantages.suppressed ? 0 : disadvantages.count + Number(src === -1);
    return Math.sign(advantageCount) - Math.sign(disadvantageCount);
  }

  // copied from Foundry

  function filter(test) {
    const filtered = new Set();
    let i = 0;
    for ( const v of this ) {
      if ( test(v, i, this) ) filtered.add(v);
      i++;
    }
    return filtered;
  }
  function toObject() {
    return Array.from(this);
  }
  Object.defineProperties(Set.prototype, {
    filter: {value: filter},
    toObject: {value: toObject}
  });

  globalThis.foundry = {};
  globalThis.foundry.utils = {};

  globalThis.foundry.utils.setProperty = (object, key, value) => {
    // split the key into parts, removing the last one
    const parts = key.split(".");
    const lastProp = parts.pop();
    // recursively create objects out the key parts
    const lastObj = parts.reduce((obj, prop) => {
      if (!obj.hasOwnProperty(prop)) obj[prop] = {};
      return obj[prop];
    }, object);
    // set the value using the last key part
    lastObj[lastProp] = value;
  };

  globalThis.foundry.utils.getProperty = (object, key) => {
    if (!key) return undefined;
    if (key in object) return object[key];
    let target = object;
    for (let p of key.split(".")) {
      foundry.utils.getType(target);
      if (!(typeof target === "object")) return undefined;
      if (p in target) target = target[p];
      else return undefined;
    }
    return target;
  };

  globalThis.foundry.utils.flattenObject = (obj, _d = 0) => {
    const flat = {};
    if (_d > 100) {
      throw new Error("Maximum depth exceeded");
    }
    for (let [k, v] of Object.entries(obj)) {
      let t = foundry.utils.getType(v);
      if (t === "Object") {
        if (foundry.utils.isEmpty(v)) flat[k] = v;
        let inner = foundry.utils.flattenObject(v, _d + 1);
        for (let [ik, iv] of Object.entries(inner)) {
          flat[`${k}.${ik}`] = iv;
        }
      } else flat[k] = v;
    }
    return flat;
  };

  globalThis.foundry.utils.getType = (variable) => {
    // Primitive types, handled with simple typeof check
    const typeOf = typeof variable;
    if (typeOf !== "object") return typeOf;

    // Special cases of object
    if (variable === null) return "null";
    if (!variable.constructor) return "Object"; // Object with the null prototype.
    if (variable.constructor.name === "Object") return "Object"; // simple objects

    // Match prototype instances
    const prototypes = [
      [Array, "Array"],
      [Set, "Set"],
      [Map, "Map"],
      [Promise, "Promise"],
      [Error, "Error"],
      //[Color, "number"],
    ];
    if ("HTMLElement" in globalThis) prototypes.push([globalThis.HTMLElement, "HTMLElement"]);
    for (const [cls, type] of prototypes) {
      if (variable instanceof cls) return type;
    }

    // Unknown Object type
    return "Object";
  };

  globalThis.foundry.utils.isEmpty = (value) => {
    const t = foundry.utils.getType(value);
    switch (t) {
      case "undefined":
        return true;
      case "Array":
        return !value.length;
      case "Object":
        return foundry.utils.getType(value) === "Object" && !Object.keys(value).length;
      case "Set":
      case "Map":
        return !value.size;
      default:
        return false;
    }
  };

  globalThis.foundry.utils.deepClone = (original, {strict=false, _d=0}={}) => {
    if ( _d > 100 ) {
      throw new Error("Maximum depth exceeded. Be sure your object does not contain cyclical data structures.");
    }
    _d++;

    // Simple types
    if ( (typeof original !== "object") || (original === null) ) return original;

    // Arrays
    if ( original instanceof Array ) return original.map(o => foundry.utils.deepClone(o, {strict, _d}));

    // Dates
    if ( original instanceof Date ) return new Date(original);

    // Unsupported advanced objects
    if ( original.constructor && (original.constructor !== Object) ) {
      if ( strict ) throw new Error("deepClone cannot clone advanced objects");
      return original;
    }

    // Other objects
    const clone = {};
    for ( let k of Object.keys(original) ) {
      clone[k] = foundry.utils.deepClone(original[k], {strict, _d});
    }
    return clone;
  };

  globalThis.CONST = {
    ACTIVE_EFFECT_MODES: {
      CUSTOM: 0,
      MULTIPLY: 1,
      ADD: 2,
      DOWNGRADE: 3,
      UPGRADE: 4,
      OVERRIDE: 5
    }
  };

  globalThis.ActiveEffect = {
    _shimChanges: () => {}
  }
}
