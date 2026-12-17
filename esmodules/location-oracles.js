/**
 * Adds the Starsmith oracles to the Ironsworn & Starforged location sheet: planets, settlements, derelicts and
 * precursor vaults.
 *
 * Most Starsmith oracles expand one of the rulebook's: their Datasworn id is the rulebook oracle's with `_starsmith`
 * on the end. Each such oracle gets a "(Starsmith)" button in a row of its own right under the rulebook button's
 * row. The few with no rulebook counterpart (a settlement's Location, a Vital World's Quick Flora) get a row at the
 * end of the type-specific rows.
 *
 * A Starsmith oracle split across three tables, (1 - 2), (3 - 4) and (5 - 6), is one button that rolls one of the
 * three at random, standing in for the d6 the book rolls first.
 *
 * The type list gets Starsmith's too: the 26 new star types of the Stellar Object oracle, under a "Starsmith"
 * heading, which the star's random type button can roll; and the Starsmith name tables, for the random name button of
 * Starforged planets and of settlements.
 *
 * Uses the system's `ironswornLocationOracles`, `ironswornLocationKlassOptions` and `ironswornLocationKlassTable`
 * hooks, so a system version without them simply shows nothing new. Nothing is added unless the world turns on the
 * "Add Starsmith oracles to Location dialog" setting, which is off by default.
 */

import { LOCATION_ORACLES_SETTING, MODULE_ID } from "./constants.js";
import { ORACLE_DATA } from "./oracle-data.js";
import { labelKey, starsmithOracleDsid, tableUuid } from "./oracle-tree.js";
import { STAR_TABLES, STAR_TYPES } from "./star-types.js";

/**
 * Every Starsmith oracle in {@link ORACLE_DATA}, by Datasworn id.
 * @param {object} branch   A branch of the data.
 * @param {string} path     Its path, starting `STARSMITH.`
 * @returns {Map<string, {path: string, key: string, uuids: string[]}>}
 */
function oraclesByDsid(branch = ORACLE_DATA, path = "STARSMITH.", found = new Map()) {
    for (const [key, value] of Object.entries(branch)) {
        if (Array.isArray(value)) {
            const uuids = value.map((id) => tableUuid(path, id));
            found.set(starsmithOracleDsid(path, key, true), { path, key, uuids });
        } else {
            oraclesByDsid(value, `${path}${key}.`, found);
        }
    }
    return found;
}

/** @type {Map<string, {path: string, key: string, uuids: string[]}>} */
export const STARSMITH_ORACLES = oraclesByDsid();

/**
 * Starsmith oracles with no rulebook button to sit under, by location subtype and, for planets, planet type.
 * Each entry is a Datasworn id in {@link STARSMITH_ORACLES}.
 */
export const EXTRA_ORACLES = {
    settlement: { "": ["oracle_rollable:starforged/settlement/location_starsmith"] },
    planet: {
        vital: [
            "oracle_rollable:starforged/planet/vital/quick_flora_first_look_starsmith",
            "oracle_rollable:starforged/planet/vital/quick_flora_plant_type_starsmith",
            "oracle_rollable:starforged/planet/vital/quick_flora_characteristics_starsmith"
        ]
    }
};

/**
 * The Starsmith button standing beside a rulebook button, or nothing where Starsmith does not expand it. The rulebook
 * button's quantity, such as "1-2", is shown as "roll 1-2": a bare "(1-2)" beside Starsmith's "(1 - 2)" tables reads
 * as a table range.
 * @param {object} button   The rulebook button, as the sheet builds it.
 * @returns {object|undefined}
 */
export function starsmithButton(button) {
    const dsid = `${button.dsid}_starsmith`;
    const oracle = STARSMITH_ORACLES.get(dsid);
    if (!oracle) return undefined;
    return {
        title: game.i18n.format("STARSMITH.LOCATION.Title", { title: button.title }),
        dsid,
        uuids: oracle.uuids,
        ...(button.qty ? { qty: game.i18n.format("STARSMITH.LOCATION.Quantity", { qty: button.qty }) } : {}),
        fl: false,
        requiresKlass: Boolean(button.requiresKlass)
    };
}

/**
 * A button for a Starsmith oracle with no rulebook counterpart, named from lang/en.json.
 * @param {string} dsid             A Datasworn id in {@link STARSMITH_ORACLES}.
 * @param {boolean} requiresKlass   Whether it belongs to the location's type, so goes when another module replaces
 *                                  the type's oracles.
 * @returns {object}
 */
export function extraButton(dsid, requiresKlass) {
    const { path, key, uuids } = STARSMITH_ORACLES.get(dsid);
    return { title: game.i18n.localize(labelKey(path, key)), dsid, uuids, fl: false, requiresKlass };
}

/**
 * Add the Starsmith buttons to the location sheet's oracle rows.
 * @param {object} data
 * @param {string} data.subtype       The location subtype.
 * @param {string|null} data.klass    The location's type.
 * @param {object[][]} data.oracles   Rows of oracle buttons; changed in place.
 */
export function addStarsmithOracles({ subtype, klass, oracles }) {
    const rows = [];
    for (const row of oracles) {
        rows.push(row);
        const starsmith = row.map(starsmithButton).filter(Boolean);
        if (starsmith.length) rows.push(starsmith);
    }

    const extras = EXTRA_ORACLES[subtype]?.[subtype === "planet" ? klass ?? "" : ""] ?? [];
    if (extras.length) {
        const typeSpecific = subtype === "planet";
        const row = extras.map((dsid) => extraButton(dsid, typeSpecific));
        const firstGeneric = rows.findIndex((candidate) => !candidate.some((oracle) => oracle.requiresKlass));
        rows.splice(typeSpecific && firstGeneric >= 0 ? firstGeneric : rows.length, 0, row);
    }

    oracles.splice(0, oracles.length, ...rows);
}

/**
 * The Starsmith name tables for one location type, or nothing where Starsmith has none.
 * @param {string} subtype   The location subtype.
 * @param {string} value     The type.
 * @returns {string[]|undefined} RollTable UUIDs, one of which the sheet rolls.
 */
export function nameTables(subtype, value) {
    const dsid =
        subtype === "planet"
            ? `oracle_rollable:starforged/planet/${value}/name_starsmith`
            : subtype === "settlement"
              ? "oracle_rollable:starforged/settlement/name_starsmith"
              : undefined;
    return dsid ? STARSMITH_ORACLES.get(dsid)?.uuids : undefined;
}

/**
 * Add Starsmith's star types to the star type list, under a "Starsmith" heading, and give the Starforged planet and
 * settlement types the Starsmith name tables. A type whose name table another module already set is left alone.
 * @param {object} data
 * @param {string} data.subtype     The location subtype.
 * @param {object[]} data.options   The type options; changed in place.
 */
export function addStarsmithTypes({ subtype, options }) {
    for (const option of options) {
        const tables = option.nameTable ? undefined : nameTables(subtype, option.value);
        if (tables) option.nameTable = tables;
    }

    if (subtype !== "star") return;
    const group = game.i18n.localize("STARSMITH.LOCATION.Group");
    const added = STAR_TYPES.filter((type) => !options.some((option) => option.value === type.value)).map((type) => ({
        value: type.value,
        label: game.i18n.localize(type.label),
        imgKey: type.imgKey,
        group
    }));
    options.push(...added.sort((a, b) => a.label.localeCompare(b.label)));
}

/**
 * Let the star's random type button roll Starsmith's star types. The book rolls a d6 to choose the Stellar Object
 * table; on a 1 or 2 that is the rulebook's own, which the system rolls already, so only a 3 to 6 changes the table.
 * @param {object} data
 * @param {string} data.subtype   The location subtype.
 * @param {string} data.table     The table to roll; changed in place.
 */
export function useStarsmithStarTable(data) {
    if (data.subtype !== "star") return;
    const roll = Math.ceil(Math.random() * 6);
    if (roll <= 2) return;
    data.table = tableUuid("STARSMITH.space.", STAR_TABLES[roll <= 4 ? 0 : 1]);
}

/**
 * Register the "Add Starsmith oracles to Location dialog" setting. Changing it reloads the world, since the sheet
 * only asks for its oracle buttons when it is built.
 */
export function registerLocationOraclesSetting() {
    game.settings.register(MODULE_ID, LOCATION_ORACLES_SETTING, {
        name: "STARSMITH.SETTINGS.LocationOracles.Name",
        hint: "STARSMITH.SETTINGS.LocationOracles.Hint",
        scope: "world",
        config: true,
        type: Boolean,
        default: false,
        requiresReload: true
    });
}

/** Register the setting, and with it on, the location sheet hook. Called from "init" under the system. */
export function initLocationOracles() {
    registerLocationOraclesSetting();
    if (game.settings.get(MODULE_ID, LOCATION_ORACLES_SETTING)) {
        Hooks.on("ironswornLocationOracles", addStarsmithOracles);
        Hooks.on("ironswornLocationKlassOptions", addStarsmithTypes);
        Hooks.on("ironswornLocationKlassTable", useStarsmithStarTable);
    }
}

