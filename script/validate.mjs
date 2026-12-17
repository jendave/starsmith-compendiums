#!/usr/bin/env node
/**
 * Validate the module before it is packed: the manifest, every JSON source document, the roll table ranges,
 * the links between documents, the macros, and the Starsmith oracle tree in esmodules/oracle-data.js.
 *
 * Run by `npm run build` before anything is staged, so a release cannot ship a table that rolls nothing, a link
 * to a document that no longer exists, or a macro that fails to parse or logs a deprecation warning.
 *
 * Links into foundry-ironsworn, Starforged Custom Compendiums and Ironsmith are checked against those projects'
 * JSON sources when they are checked out next to this one, and skipped when they are not (as in CI). The same goes
 * for the oracle tree checks that need the system's own Starforged oracles.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { ORACLE_DATA } from "../esmodules/oracle-data.js";
import { labelKey, starsmithOracleDsid, tableUuid } from "../esmodules/oracle-tree.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const MODULE_ID = "starsmith-expanded-oracles";

/** Sibling checkouts whose packs this module links into, by the package id the links use. */
const EXTERNAL_SOURCES = {
    "foundry-ironsworn": "../foundry-ironsworn/json-packs",
    "starforged-custom-oracles": "../starforged-custom-compendiums/json-packs",
    "ironsmith-expanded-oracles": "../ironsmith-compendiums/json-packs"
};

/**
 * Tables whose ranges are known to be wrong and are waiting on a check against the source material, keyed by
 * table id. Their range problems are reported as known rather than failing the build. An entry for a table that
 * no longer has a problem fails the build, so the list cannot go stale.
 */
export const KNOWN_RANGE_ISSUES = {};

/**
 * Link targets known to be missing, keyed by document id, waiting on a decision about what they should point
 * at. Handled like {@link KNOWN_RANGE_ISSUES}.
 */
export const KNOWN_MISSING_LINKS = {};

/** Calls Foundry v13 or v14 has deprecated, each of which logs a compatibility warning when a macro runs. */
export const DEPRECATED_MACRO_APIS = [
    { pattern: /\.results\[\d+\]\.text\b/, use: "TableResult#description (TableResult#text is deprecated in v13)" },
    { pattern: /\.getChatText\(\)/, use: "TableResult#description (getChatText is deprecated in v13)" },
    { pattern: /\.documentId\b|\.documentCollection\b/, use: "TableResult#documentUuid (deprecated in v13)" },
    { pattern: /\bnew Dialog\(|\bDialog\.(prompt|confirm|wait)\(/, use: "foundry.applications.api.DialogV2" },
    {
        // The v13 fallback, guarded by a check for the v14 API, is the one acceptable use.
        pattern: /^(?!.*\belse\b).*ChatMessage\.applyRollMode\(/m,
        use: "ChatMessage.applyMode where it exists (applyRollMode is deprecated in v14)"
    }
];

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

/** The `_key` collection prefix for each top-level document type in these packs. */
const KEY_PREFIX = { RollTable: "tables", Macro: "macros", Item: "items", JournalEntry: "journal", Actor: "actors" };

/** Matches `@UUID[...]` and `@Compendium[...]` enricher links, capturing the target. */
const LINK = /@(?:UUID|Compendium)\[([^\]]+)\]/g;

/**
 * Read every JSON source document in a pack directory.
 * @param {string} dir   A pack source directory.
 * @returns {{file: string, doc: object}[]}
 */
export function readPack(dir) {
    return fs
        .readdirSync(dir, { recursive: true })
        .filter((name) => name.endsWith(".json"))
        .sort()
        .map((name) => {
            const file = path.join(dir, name);
            return { file, doc: JSON.parse(fs.readFileSync(file, "utf8")) };
        });
}

/**
 * Whether a document is a folder rather than a pack entry.
 * @param {object} doc
 * @returns {boolean}
 */
const isFolder = (doc) => doc._key?.startsWith("!folders!");

/**
 * Collapse sorted numbers into "1-3,7" for messages.
 * @param {number[]} numbers
 * @returns {string}
 */
export function formatRanges(numbers) {
    const parts = [];
    let start = null;
    let previous = null;
    for (const n of [...numbers].sort((a, b) => a - b)) {
        if (start !== null && n === previous + 1) {
            previous = n;
            continue;
        }
        if (start !== null) parts.push(start === previous ? `${start}` : `${start}-${previous}`);
        start = previous = n;
    }
    if (start !== null) parts.push(start === previous ? `${start}` : `${start}-${previous}`);
    return parts.join(",");
}

/**
 * Check a roll table's formula and result ranges.
 *
 * Every face of the formula has to be covered exactly once, with one exception: copies of a result that links
 * back to its own table at the same range. Foundry draws every result whose range holds the roll, so two such
 * copies are how a "Roll twice" row rolls the table twice.
 * @param {object} table     The RollTable source.
 * @param {string} selfUuid  The UUID the table's own self-links use.
 * @returns {string[]} Problems found, empty if none.
 */
export function checkTableRanges(table, selfUuid) {
    const problems = [];
    const results = table.results ?? [];
    if (!results.length) return ["has no results"];

    const formula = /^\s*(\d*)d(\d+)\s*$/.exec(table.formula ?? "");
    if (!formula) problems.push(`formula ${JSON.stringify(table.formula ?? "")} is not NdM`);

    const coverage = new Map();
    const selfLinks = new Set();
    for (const result of results) {
        const [low, high] = result.range ?? [];
        if (!Number.isInteger(low) || !Number.isInteger(high) || low > high) {
            problems.push(`result ${result._id} has range ${JSON.stringify(result.range)}`);
            continue;
        }
        if (result.type === "document" && result.documentUuid === selfUuid) {
            const key = `${low}-${high}`;
            if (selfLinks.has(key)) continue;
            selfLinks.add(key);
        }
        for (let n = low; n <= high; n++) coverage.set(n, (coverage.get(n) ?? 0) + 1);
    }

    if (formula) {
        const count = Number(formula[1] || 1);
        const low = count;
        const high = count * Number(formula[2]);
        const missing = [];
        const doubled = [];
        for (let n = low; n <= high; n++) {
            const hits = coverage.get(n) ?? 0;
            if (hits === 0) missing.push(n);
            if (hits > 1) doubled.push(n);
        }
        const outside = [...coverage.keys()].filter((n) => n < low || n > high);
        if (missing.length) problems.push(`no result for ${formatRanges(missing)}`);
        if (doubled.length) problems.push(`more than one result for ${formatRanges(doubled)}`);
        if (outside.length) problems.push(`results outside ${table.formula}: ${formatRanges(outside)}`);
    }
    return problems;
}

/**
 * Check a roll table's results are in the v13 format.
 * @param {object} table   The RollTable source.
 * @returns {string[]}
 */
export function checkTableResults(table) {
    const problems = [];
    for (const result of table.results ?? []) {
        if (!["text", "document"].includes(result.type)) problems.push(`result ${result._id} has type ${result.type}`);
        if ("text" in result || "documentId" in result || "documentCollection" in result) {
            problems.push(`result ${result._id} uses pre-v13 fields`);
        }
        if (result.type === "document" && !result.documentUuid) {
            problems.push(`document result ${result._id} has no documentUuid`);
        }
    }
    return problems;
}

/**
 * Check a script macro parses and calls no deprecated API.
 * @param {string} command   The macro's code.
 * @returns {string[]}
 */
export function checkMacro(command) {
    const problems = [];
    try {
        // Foundry runs a script macro as the body of an async function, so it is parsed the same way.
        new AsyncFunction(command);
    } catch (error) {
        problems.push(`does not parse: ${error.message}`);
    }
    for (const { pattern, use } of DEPRECATED_MACRO_APIS) {
        if (pattern.test(command)) problems.push(`uses a deprecated API; use ${use}`);
    }
    return problems;
}

/**
 * Check a document carries no user ids from the world it was exported from: `ownership` may only hold `default`,
 * and `_stats.lastModifiedBy` must be empty, in the document and everything embedded in it. A macro's `author` is
 * required and Foundry replaces it with the importing user, so it is not checked.
 * @param {object} doc
 * @returns {string[]}
 */
export function checkPersonalIds(doc) {
    const problems = [];
    const visit = (node, label) => {
        const users = Object.keys(node.ownership ?? {}).filter((key) => key !== "default");
        if (users.length) problems.push(`${label} ownership names user ${users.join(", ")}; keep only "default"`);
        const editor = node._stats?.lastModifiedBy;
        if (editor) problems.push(`${label} _stats.lastModifiedBy is ${editor}`);
        for (const key of ["results", "pages", "items", "effects"]) {
            for (const child of node[key] ?? []) visit(child, `${key.slice(0, -1)} ${child._id}`);
        }
    };
    visit(doc, "document");
    return problems;
}

/**
 * Every link target in a document: enricher links in its text and the UUIDs of document results.
 * @param {object} doc
 * @returns {string[]} Targets, without the leading "Compendium." where they have one.
 */
export function linkTargets(doc) {
    const json = JSON.stringify(doc);
    const targets = Array.from(json.matchAll(LINK), ([, target]) => target);
    for (const result of doc.results ?? []) if (result.documentUuid) targets.push(result.documentUuid);
    return targets.map((target) => target.replace(/^Compendium\./, ""));
}

/**
 * The ids of every document and embedded document in a set of packs.
 * @param {{doc: object}[]} entries
 * @returns {Set<string>}
 */
function documentIds(entries) {
    const ids = new Set();
    for (const { doc } of entries) {
        ids.add(doc._id);
        for (const key of ["results", "pages", "items", "effects"]) {
            for (const child of doc[key] ?? []) ids.add(child._id);
        }
    }
    return ids;
}

/**
 * Every node of the Starsmith oracle tree, depth first.
 * @param {object} branch   A branch of ORACLE_DATA.
 * @param {string} path     Its path, starting `STARSMITH.`
 * @returns {{path: string, key: string, ids: string[]|null}[]}  `ids` is null for a collection.
 */
export function treeNodes(branch = ORACLE_DATA, path = "STARSMITH.") {
    return Object.entries(branch).flatMap(([key, value]) =>
        Array.isArray(value)
            ? [{ path, key, ids: value }]
            : [{ path, key, ids: null }, ...treeNodes(value, `${path}${key}.`)]
    );
}

/**
 * The Datasworn ids of the system's Starforged oracles and of every collection above them.
 * @param {string} root   The project directory.
 * @returns {Set<string>|null}  Null where foundry-ironsworn is not checked out alongside.
 */
function systemOracleIds(root) {
    const dir = path.resolve(root, "../foundry-ironsworn/json-packs/starforged-oracles");
    if (!fs.existsSync(dir)) return null;
    const ids = new Set();
    for (const { doc } of readPack(dir)) {
        const dsid = doc.flags?.["foundry-ironsworn"]?.dsid;
        if (!dsid) continue;
        ids.add(dsid);
        const parts = dsid.split(":")[1].split("/");
        for (let n = 2; n < parts.length; n++) ids.add(`oracle_collection:${parts.slice(0, n).join("/")}`);
    }
    return ids;
}

/**
 * Check the oracle tree: every table it lists exists in the compendium it is looked up in and carries the node's
 * Datasworn id in its flags (which the system looks it up by), every node the system's
 * tree lacks has a label, and every `data-dsid` oracle link in the packs leads to a node of one tree or the other.
 * @param {string} root            The project directory.
 * @param {Map<string, {entries: {file: string, doc: object}[]}>} packs   The packs, by manifest name.
 * @returns {string[]}
 */
export function checkOracleTree(root, packs) {
    const errors = [];
    const lang = JSON.parse(fs.readFileSync(path.join(root, "lang", "en.json"), "utf8"));
    const translate = (key) => key.split(".").reduce((node, part) => node?.[part], lang);
    const tables = new Map();
    const flags = new Map();
    for (const [name, { entries }] of packs) {
        for (const { doc } of entries) {
            tables.set(doc._id, name);
            flags.set(doc._id, doc.flags?.["foundry-ironsworn"]?.dsid);
        }
    }

    const system = systemOracleIds(root);
    const treeIds = new Set();
    for (const { path: nodePath, key, ids } of treeNodes()) {
        const dsid = starsmithOracleDsid(nodePath, key, Boolean(ids));
        treeIds.add(dsid);
        for (const id of ids ?? []) {
            const pack = tableUuid(nodePath, id).split(".")[2];
            if (tables.get(id) !== pack) errors.push(`oracle tree: ${dsid} lists ${id}, which is not in ${pack}`);
            // Cultures tables carry no Datasworn flags; where a table has one, it has to match.
            else if ((flags.get(id) || pack === "starsmithexpandedoracles") && flags.get(id) !== dsid) {
                errors.push(`oracle tree: ${dsid} lists ${id}, whose dsid flag is ${flags.get(id)}`);
            }
        }
        if (system && !system.has(dsid) && typeof translate(labelKey(nodePath, key)) !== "string") {
            errors.push(`oracle tree: ${dsid} is not in the system's tree and ${labelKey(nodePath, key)} is missing`);
        }
    }

    if (system) {
        for (const { entries } of packs.values()) {
            for (const { file, doc } of entries) {
                for (const [, dsid] of JSON.stringify(doc).matchAll(/data-dsid=\\"([^"\\]+)\\"/g)) {
                    if (!system.has(dsid) && !treeIds.has(dsid)) {
                        const where = path.relative(root, file);
                        errors.push(`${where}: links to oracle ${JSON.stringify(dsid)}, which is in neither tree`);
                    }
                }
            }
        }
    }
    return errors;
}

/**
 * Validate the whole module.
 * @param {string} [root]   The project directory.
 * @returns {{errors: string[], known: string[], summary: string}}
 */
export function validate(root = ROOT) {
    const errors = [];
    const known = [];
    const relative = (file) => path.relative(root, file);

    const manifest = JSON.parse(fs.readFileSync(path.join(root, "module.json"), "utf8"));
    if (manifest.id !== MODULE_ID) errors.push(`module.json: id is ${manifest.id}, expected ${MODULE_ID}`);
    const files = [
        ...(manifest.esmodules ?? []),
        ...(manifest.styles ?? []),
        ...(manifest.languages ?? []).map((language) => language.path)
    ];
    for (const file of files) {
        if (!fs.existsSync(path.join(root, file))) errors.push(`module.json: ${file} does not exist`);
    }

    // Each manifest pack is compiled from the json-packs directory its path names.
    const packDirs = new Map();
    for (const pack of manifest.packs ?? []) {
        const dir = path.join(root, "json-packs", path.basename(pack.path));
        if (!fs.existsSync(dir)) errors.push(`module.json: pack ${pack.name} has no source in ${relative(dir)}`);
        else packDirs.set(pack.name, { dir, type: pack.type });
    }
    const sourceDirs = fs
        .readdirSync(path.join(root, "json-packs"), { withFileTypes: true })
        .filter((entry) => entry.isDirectory());
    for (const dir of sourceDirs) {
        if (![...packDirs.values()].some((pack) => path.basename(pack.dir) === dir.name)) {
            errors.push(`json-packs/${dir.name} is not a pack in module.json`);
        }
    }

    const packs = new Map();
    for (const [name, { dir, type }] of packDirs) packs.set(name, { type, entries: readPack(dir) });

    let tables = 0;
    let macros = 0;
    const stillKnownTables = new Set();
    const stillKnownLinks = new Set();

    for (const [packName, { type, entries }] of packs) {
        const seen = new Set();
        for (const { file, doc } of entries) {
            const where = relative(file);
            if (!doc._id) errors.push(`${where}: no _id`);
            if (seen.has(doc._id)) errors.push(`${where}: _id ${doc._id} is used twice in ${packName}`);
            seen.add(doc._id);

            const expectedKey = isFolder(doc) ? `!folders!${doc._id}` : `!${KEY_PREFIX[type]}!${doc._id}`;
            if (doc._key !== expectedKey) errors.push(`${where}: _key is ${doc._key}, expected ${expectedKey}`);
            for (const problem of checkPersonalIds(doc)) errors.push(`${where}: ${problem}`);
            if (isFolder(doc)) continue;

            if (type === "RollTable") {
                tables++;
                const selfUuid = `Compendium.${MODULE_ID}.${packName}.RollTable.${doc._id}`;
                for (const problem of checkTableResults(doc)) errors.push(`${where}: ${problem}`);
                const rangeProblems = checkTableRanges(doc, selfUuid);
                if (doc._id in KNOWN_RANGE_ISSUES) {
                    if (rangeProblems.length) {
                        stillKnownTables.add(doc._id);
                        known.push(`${doc.name}: ${rangeProblems.join("; ")}`);
                    }
                } else {
                    for (const problem of rangeProblems) errors.push(`${where}: ${problem}`);
                }
            }

            if (type === "Macro" && doc.type === "script") {
                macros++;
                for (const problem of checkMacro(doc.command ?? "")) errors.push(`${where}: ${problem}`);
            }
        }
    }

    // Links into this module are checked against its own packs, links elsewhere against sibling checkouts.
    const ownIds = new Map([...packs].map(([name, { entries }]) => [name, documentIds(entries)]));
    const externalIds = new Map();
    for (const [id, dir] of Object.entries(EXTERNAL_SOURCES)) {
        const full = path.resolve(root, dir);
        if (!fs.existsSync(full)) continue;
        const entries = fs
            .readdirSync(full, { withFileTypes: true })
            .filter((d) => d.isDirectory())
            .flatMap((d) => readPack(path.join(full, d.name)));
        externalIds.set(id, documentIds(entries));
    }

    let links = 0;
    for (const { entries } of packs.values()) {
        for (const { file, doc } of entries) {
            for (const target of linkTargets(doc)) {
                const [packageId, packName] = target.split(".");
                const id = target.split(".").at(-1);
                let ids;
                if (packageId === MODULE_ID) {
                    ids = ownIds.get(packName);
                    if (!ids) {
                        errors.push(`${relative(file)}: links to ${target}, but ${packName} is not a pack here`);
                        continue;
                    }
                } else {
                    ids = externalIds.get(packageId);
                    if (!ids) continue;
                }
                links++;
                if (ids.has(id)) continue;
                if (id in KNOWN_MISSING_LINKS) {
                    stillKnownLinks.add(id);
                    known.push(`${relative(file)}: link to ${KNOWN_MISSING_LINKS[id]} (${id})`);
                } else {
                    errors.push(`${relative(file)}: links to ${target}, which does not exist`);
                }
            }
        }
    }

    errors.push(...checkOracleTree(root, packs));

    for (const id of Object.keys(KNOWN_RANGE_ISSUES)) {
        if (!stillKnownTables.has(id)) errors.push(`KNOWN_RANGE_ISSUES: ${id} has no range problem now; remove it`);
    }
    for (const id of Object.keys(KNOWN_MISSING_LINKS)) {
        if (!stillKnownLinks.has(id)) errors.push(`KNOWN_MISSING_LINKS: ${id} is not missing any more; remove it`);
    }

    const external = externalIds.size ? `, including ${[...externalIds.keys()].join(", ")}` : "";
    const summary = `${tables} tables, ${macros} macros, ${links} links checked${external}`;
    return { errors, known, summary };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { errors, known, summary } = validate();
    for (const line of known) console.log(`known: ${line}`);
    if (errors.length) {
        for (const line of errors) console.error(`error: ${line}`);
        console.error(`Validation failed with ${errors.length} error(s) (${summary}).`);
        process.exit(1);
    }
    console.log(`Validation passed (${summary}).`);
}
