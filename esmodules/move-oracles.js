/**
 * Offers the Starsmith oracles where the Ironsworn & Starforged system offers a move's oracles, and the Starsmith name
 * tables where it rolls a new character's name.
 *
 * Starsmith expands the oracles of three moves: Pay the Price, Make a Discovery and Confront Chaos. With the "Add
 * Starsmith oracles to moves" setting on, each of those moves offers a "(Starsmith)" oracle beside its own, on the move
 * sheet, on the move's chat card, on its roll result and in the context menu of a link to it. The oracle is split
 * across three tables, (1 - 2), (3 - 4) and (5 - 6), and one of them is rolled at random.
 *
 * With the "Roll Starsmith names for new characters" setting on, the Create Actor dialog's random Starforged name rolls
 * the Starsmith Given Name and Family Name tables, which include the rulebook's names.
 *
 * Uses the system's `ironswornMoveOracles` and `ironswornCharacterNameTables` hooks; a system version without them
 * shows nothing new. Both settings are off by default.
 */

import { CHARACTER_NAMES_SETTING, MODULE_ID, MOVE_ORACLES_SETTING } from "./constants.js";
import { ORACLE_DATA } from "./oracle-data.js";
import { tableUuid } from "./oracle-tree.js";

/**
 * The Starsmith tables expanding a move's oracle, by the move's Datasworn key: `pay_the_price` for
 * `move:starforged/fate/pay_the_price`.
 * @type {Record<string, string[]>}
 */
export const MOVE_ORACLES = Object.fromEntries(
    Object.entries(ORACLE_DATA.move).map(([key, ids]) => [
        key.replace(/_starsmith$/, ""),
        ids.map((id) => tableUuid("STARSMITH.move.", id))
    ])
);

/** The Starsmith character name tables, as RollTable UUIDs. */
export const NAME_TABLES = {
    given: ORACLE_DATA.character.name.given_name_starsmith.map((id) => tableUuid("STARSMITH.character.name.", id)),
    family: ORACLE_DATA.character.name.family_name_starsmith.map((id) => tableUuid("STARSMITH.character.name.", id))
};

/**
 * The Datasworn key of a move: the last part of its id.
 * @param {object} move   The move Item.
 * @returns {string|undefined}
 */
export function moveKey(move) {
    return move?.flags?.["foundry-ironsworn"]?.dsid?.split("/").at(-1);
}

/**
 * Add the Starsmith oracle to a move that Starsmith expands, right after the move's own oracles.
 * @param {object} data
 * @param {object} data.move                                      The move Item.
 * @param {{name: string, uuids: string[]}[]} data.oracles        The move's oracles; changed in place.
 */
export function addStarsmithMoveOracles({ move, oracles }) {
    const key = moveKey(move);
    const uuids = MOVE_ORACLES[key];
    if (!uuids) return;
    const title = game.i18n.localize(`STARSMITH.move.${key}_label`);
    oracles.push({ name: game.i18n.format("STARSMITH.LOCATION.Title", { title }), uuids });
}

/**
 * Roll a new character's name from the Starsmith tables, one of the three of each chosen at random.
 * @param {{given: string, family: string}} data   The tables to roll; changed in place.
 */
export function useStarsmithNameTables(data) {
    const pick = (uuids) => uuids[Math.floor(Math.random() * uuids.length)];
    data.given = pick(NAME_TABLES.given);
    data.family = pick(NAME_TABLES.family);
}

/** Register both settings, and the hooks of the ones that are on. Called from "init" under the system. */
export function initMoveOracles() {
    for (const [key, label] of [
        [MOVE_ORACLES_SETTING, "MoveOracles"],
        [CHARACTER_NAMES_SETTING, "CharacterNames"]
    ]) {
        game.settings.register(MODULE_ID, key, {
            name: `STARSMITH.SETTINGS.${label}.Name`,
            hint: `STARSMITH.SETTINGS.${label}.Hint`,
            scope: "world",
            config: true,
            type: Boolean,
            default: false,
            requiresReload: true
        });
    }
    if (game.settings.get(MODULE_ID, MOVE_ORACLES_SETTING)) {
        Hooks.on("ironswornMoveOracles", addStarsmithMoveOracles);
    }
    if (game.settings.get(MODULE_ID, CHARACTER_NAMES_SETTING)) {
        Hooks.on("ironswornCharacterNameTables", useStarsmithNameTables);
    }
}
