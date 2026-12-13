export function debugEnabled() {
  return game.settings.get("adv-reminder", "debugMode");
}

export const debug = (...args) => {
  try {
    if (debugEnabled()) log(...args);
  } catch (e) {}
};

export const log = (...args) => console.log("adv-reminder |", ...args);

/**
 * Check if a module is active and at least a minimum version.
 * @param {string} name the module name
 * @param {string} version the minimum version
 * @returns true if the module is active and at least the minimum version, false otherwise
 */
export function isMinVersion(name, version) {
  const module = game.modules.get(name);
  return module?.active && foundry.utils.isNewerVersion(module.version, version);
}

/**
 * Get the first targeted actor, if there are any targets at all.
 * @returns {Actor5e} the first target, if there are any
 */
export function getTarget() {
  return [...game.user.targets][0]?.actor;
}

export function getDistanceToTargetFn(speaker) {
  return () => {
    const controlledTokenDoc = game.scenes.get(speaker.scene).tokens.get(speaker.token);
    const targetTokenDoc = game.user.targets.first()?.document;
    if (!controlledTokenDoc || !targetTokenDoc) return Infinity;

    // make rays from each controlled grid space to targeted grid space
    const controlledSpaces = _getAllTokenGridSpaces(controlledTokenDoc);
    const targetSpaces = _getAllTokenGridSpaces(targetTokenDoc);

    // measure the horizontal distance: shortest distance between the two tokens' squares
    const distances = controlledSpaces
      .flatMap((c) => targetSpaces.map((t) => ([c, t])))
      .map((points) => canvas.grid.measurePath(points).distance);
    const horizDistance = Math.min(...distances);

    // compute vertical distance: diff in elevation
    const verticalDistance = Math.abs(controlledTokenDoc.elevation - targetTokenDoc.elevation);
    return Math.max(horizDistance, verticalDistance);
  };
}

function _getAllTokenGridSpaces({ width, height, x, y }) {
  // if the token is in a single space, just return that
  if (width <= 1 && height <= 1) return [{ x, y }];
  // create a position for each grid square it takes up
  const grid = canvas.grid.size;
  const centers = [];
  for (let w = 0; w < width; w++) {
    for (let h = 0; h < height; h++) {
      centers.push({
        x: x + w * grid,
        y: y + h * grid,
      });
    }
  }
  return centers;
}

/**
 * Get a sorted array of active effect changes that apply to the actor. Can optionally filter it by change key.
 * @param {Actor5e} actor the Actor
 * @param {(change: Object) => boolean} filterFn filter on the change
 * @return {Object[]} array of changes, including a link back to the effect
 */
export function getApplicableChanges(actor, filterFn = () => true) {
  // copied from Actor#applyActiveEffects

  const changes = [];
  const rollData = actor.getRollData();
  const dataByEffect = new Map();

  for (const phase of ["initial", "final"]) {
    const changesForPhase = [];
    for (const effect of actor.allApplicableEffects()) {
      if (!effect.active) continue;
      let replacementData = dataByEffect.get(effect);
      if (!replacementData) {
        replacementData = effect.getReplacementData(rollData);
        dataByEffect.set(effect, replacementData);
      }
      for (const change of effect.system.changes) {
        if (!filterFn(change)) continue;
        if (change.key === "" || change.key?.startsWith("token.") || !effect.shouldApplyChange(change, { phase, replacementData })) continue;
        const copy = foundry.utils.deepClone(change);
        copy.effect = effect;
        changesForPhase.push(copy);
      }
    }
    changesForPhase.sort((a, b) => a.priority - b.priority);
    ActiveEffect._shimChanges(changes);
    changes.push(...changesForPhase);
  }

  return changes;
}

/**
 * Turn a Midi flag's change value into a boolean. It can still be a string for some conditionals.
 * @param changeValue an Active Effect's change value
 * @returns {*|string|boolean}
 */
export function getMidiValue(changeValue) {
  if (typeof changeValue === "boolean") return changeValue;
  else if (changeValue === 0) return false;
  else if (changeValue === 1) return true;
  else if (typeof changeValue !== "string") return changeValue;
  else if (["true", "1"].includes(changeValue.trim())) return true;
  else if (["false", "0"].includes(changeValue.trim())) return false;
  else return changeValue;
}
