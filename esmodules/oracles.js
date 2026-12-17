/**
 * Adds the Starsmith oracles to the Ironsworn & Starforged character sheet's Starforged oracle tree, and (see
 * location-oracles.js) to the location sheet, and (see move-oracles.js) to moves and new characters' names.
 *
 * The tree gets them while the "Enable Oracles in Default Tree" setting and the system's Starforged ruleset are both
 * on. On other systems nothing is registered, and nothing is logged anywhere.
 */

import { MODULE_ID, ORACLE_TREE_SETTING, STARFORGED_RULESET_SETTING, SYSTEM_ID } from "./constants.js";
import { initLocationOracles } from "./location-oracles.js";
import { initMoveOracles } from "./move-oracles.js";
import { ORACLE_DATA } from "./oracle-data.js";
import { mergeOracleTrees } from "./oracle-tree.js";

/** Register the "Enable Oracles in Default Tree" setting. Changing it reloads the world to rebuild the tree. */
export function registerSettings() {
    game.settings.register(MODULE_ID, ORACLE_TREE_SETTING, {
        name: "STARSMITH.SETTINGS.OracleTree.Name",
        hint: "STARSMITH.SETTINGS.OracleTree.Hint",
        scope: "world",
        config: true,
        type: Boolean,
        default: true,
        requiresReload: true
    });
}

/** Merge the Starsmith oracles into the system's Starforged tree, if the world has both turned on. */
export function addStarsmithOracles() {
    if (!game.settings.get(MODULE_ID, ORACLE_TREE_SETTING)) return;
    if (!game.settings.get(SYSTEM_ID, STARFORGED_RULESET_SETTING)) return;

    const starforged = CONFIG.IRONSWORN.getOracleTree("starforged");
    mergeOracleTrees(starforged.children, ORACLE_DATA, "STARSMITH.", (key) => game.i18n.localize(key));
    CONFIG.IRONSWORN.registerOracleTree("starforged", starforged);
}

// The system is only known once Foundry starts, after module scripts load, so the check waits for "init".
if (globalThis.Hooks) {
    Hooks.once("init", () => {
        if (game.system?.id !== SYSTEM_ID) return;
        registerSettings();
        initLocationOracles();
        initMoveOracles();
        // The system rebuilds its trees from scratch whenever its rulesets change, so the merge follows each rebuild.
        Hooks.on("ironswornOracleTreesReady", addStarsmithOracles);
    });
}
