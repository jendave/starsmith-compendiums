/**
 * Merging the Starsmith oracles into the system's Starforged oracle tree.
 *
 * The system's tree is a list of nodes, each `{ dsIdentifier, displayName, dataswornNode, tables, children }`, where
 * `tables` holds RollTable UUIDs. A Starsmith branch whose key the tree already has is merged into that node; a new
 * node is placed right after the rulebook node it expands (`theme_starsmith` after `theme`), or at the end.
 */

import { CULTURES_PACK, EXPANDED_PACK, MODULE_ID } from "./constants.js";

const SUFFIX = "_starsmith";

/**
 * The Datasworn id the system would give a node at this place in the tree.
 * @param {string} path         The node's parent path, as `STARSMITH.planet.ice.`
 * @param {string} key          The node's key.
 * @param {boolean} isRollable  Whether the node is an oracle rather than a collection.
 * @returns {string}            Such as `oracle_rollable:starforged/planet/ice/feature_starsmith`.
 */
export function starsmithOracleDsid(path, key, isRollable) {
    const relativePath = (path + key).replace(/^STARSMITH\./, "").replace(/\./g, "/");
    const type = isRollable ? "oracle_rollable" : "oracle_collection";
    return `${type}:starforged/${relativePath}`;
}

/**
 * The lang/en.json key naming a node, shared by a Starsmith oracle and the rulebook oracle it expands.
 * @param {string} path   The node's parent path.
 * @param {string} key    The node's key.
 * @returns {string}      Such as `STARSMITH.planet.ice.feature_label`.
 */
export function labelKey(path, key) {
    return `${(path + key).replace(SUFFIX, "")}_label`;
}

/**
 * The UUID of one Starsmith oracle table.
 * @param {string} path   The parent path of the node listing it; Cultures oracles sit under `culture_starsmith`.
 * @param {string} id     The RollTable id.
 * @returns {string}
 */
export function tableUuid(path, id) {
    const pack = path.includes("culture") ? CULTURES_PACK : EXPANDED_PACK;
    return `Compendium.${MODULE_ID}.${pack}.RollTable.${id}`;
}

/**
 * Merge a branch of {@link import("./oracle-data.js").ORACLE_DATA} into a list of tree nodes, in place.
 * @param {object[]} target                 The nodes to merge into; changed in place.
 * @param {object} source                   The branch: nested objects for collections, id lists for oracles.
 * @param {string} path                     The branch's path, starting `STARSMITH.`
 * @param {(key: string) => string} localize  Turns a label key into the name shown for a new node.
 */
export function mergeOracleTrees(target, source, path, localize) {
    for (const [key, value] of Object.entries(source)) {
        const index = target.findIndex((node) => node.dsIdentifier === key);
        const node =
            index === -1
                ? { dsIdentifier: key, displayName: localize(labelKey(path, key)), children: [], tables: [] }
                : target[index];

        if (Array.isArray(value)) {
            node.tables.push(...value.map((id) => tableUuid(path, id)));
            node.dataswornNode = { _id: starsmithOracleDsid(path, key, true) };
        } else {
            if (!node.dataswornNode?._id) node.dataswornNode = { _id: starsmithOracleDsid(path, key, false) };
            mergeOracleTrees(node.children, value, `${path}${key}.`, localize);
        }

        if (index !== -1) continue;

        if (key.endsWith(SUFFIX)) {
            const rulebookIndex = target.findIndex((other) => other.dsIdentifier === key.slice(0, -SUFFIX.length));
            if (rulebookIndex !== -1) {
                target.splice(rulebookIndex + 1, 0, node);
                continue;
            }
        }
        target.push(node);
    }
}
