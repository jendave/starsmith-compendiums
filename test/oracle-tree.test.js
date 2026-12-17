import fs from "node:fs";
import path from "node:path";

import { describe, expect, it, vi } from "vitest";

import { ORACLE_DATA } from "../esmodules/oracle-data.js";
import { labelKey, mergeOracleTrees, starsmithOracleDsid, tableUuid } from "../esmodules/oracle-tree.js";
import { treeNodes } from "../script/validate.mjs";

const PREFIX = "Compendium.starsmith-expanded-oracles";
const identity = (key) => key;

/** A node of the system's tree, as `getOracleTree` returns it. */
const node = (dsIdentifier, children = []) => ({ dsIdentifier, displayName: dsIdentifier, tables: [], children });

describe("starsmithOracleDsid", () => {
    it("follows the system's Datasworn ids", () => {
        expect(starsmithOracleDsid("STARSMITH.planet.ice.", "feature_starsmith", true)).toBe(
            "oracle_rollable:starforged/planet/ice/feature_starsmith"
        );
        expect(starsmithOracleDsid("STARSMITH.", "planet", false)).toBe("oracle_collection:starforged/planet");
    });
});

describe("labelKey", () => {
    it("shares the rulebook oracle's key", () => {
        expect(labelKey("STARSMITH.core.", "theme_starsmith")).toBe("STARSMITH.core.theme_label");
    });
});

describe("tableUuid", () => {
    it("looks Cultures oracles up in their own compendium", () => {
        expect(tableUuid("STARSMITH.culture_starsmith.alien.", "x")).toBe(
            `${PREFIX}.starsmithculturesoracles.RollTable.x`
        );
        expect(tableUuid("STARSMITH.core.", "x")).toBe(`${PREFIX}.starsmithexpandedoracles.RollTable.x`);
    });
});

describe("mergeOracleTrees", () => {
    it("places a Starsmith oracle right after the rulebook oracle it expands", () => {
        const tree = [node("core", [node("action"), node("theme"), node("descriptor")])];
        mergeOracleTrees(tree, { core: { theme_starsmith: ["a", "b"] } }, "STARSMITH.", identity);

        const core = tree[0].children;
        expect(core.map((n) => n.dsIdentifier)).toEqual(["action", "theme", "theme_starsmith", "descriptor"]);
        expect(core[2]).toEqual({
            dsIdentifier: "theme_starsmith",
            displayName: "STARSMITH.core.theme_label",
            children: [],
            tables: ["a", "b"].map((id) => `${PREFIX}.starsmithexpandedoracles.RollTable.${id}`),
            dataswornNode: { _id: "oracle_rollable:starforged/core/theme_starsmith" }
        });
    });

    it("merges into a collection the system already has, keeping its name", () => {
        const planet = node("planet", [node("ice", [node("feature")])]);
        planet.dataswornNode = { _id: "oracle_collection:starforged/planet" };
        const tree = [planet];
        mergeOracleTrees(tree, { planet: { ice: { feature_starsmith: ["f"] } } }, "STARSMITH.", identity);

        expect(tree).toHaveLength(1);
        expect(tree[0].displayName).toBe("planet");
        expect(tree[0].dataswornNode._id).toBe("oracle_collection:starforged/planet");
        expect(tree[0].children[0].children.map((n) => n.dsIdentifier)).toEqual(["feature", "feature_starsmith"]);
    });

    it("adds a collection the system lacks at the end, named from lang/en.json", () => {
        const tree = [node("core")];
        const localize = vi.fn((key) => `name of ${key}`);
        mergeOracleTrees(tree, { culture_starsmith: { alien: { basic_form: ["x"] } } }, "STARSMITH.", localize);

        const culture = tree[1];
        expect(culture.displayName).toBe("name of STARSMITH.culture_label");
        expect(culture.dataswornNode._id).toBe("oracle_collection:starforged/culture_starsmith");
        expect(culture.children[0].children[0].tables).toEqual([`${PREFIX}.starsmithculturesoracles.RollTable.x`]);
    });

    it("merges the whole data set into an empty tree without failing", () => {
        const tree = [];
        mergeOracleTrees(tree, ORACLE_DATA, "STARSMITH.", identity);
        const count = (nodes) => nodes.reduce((sum, n) => sum + n.tables.length + count(n.children), 0);
        expect(count(tree)).toBe(treeNodes().reduce((sum, n) => sum + (n.ids?.length ?? 0), 0));
    });
});

describe("ORACLE_DATA", () => {
    it("lists each table once", () => {
        const ids = treeNodes().flatMap((n) => n.ids ?? []);
        expect(new Set(ids).size).toBe(ids.length);
    });
});

describe("oracles.js", () => {
    /** Load the entry point under a system, with the given setting values. */
    async function load(systemId, settings = {}) {
        vi.resetModules();
        const once = {};
        const on = {};
        const registered = [];
        const tree = { children: [node("core", [node("theme")])] };
        vi.stubGlobal("Hooks", {
            once: (name, fn) => (once[name] = fn),
            on: (name, fn) => (on[name] = fn)
        });
        vi.stubGlobal("game", {
            system: { id: systemId },
            settings: {
                register: (namespace, key, config) => registered.push({ namespace, key, ...config }),
                get: (_namespace, key) => settings[key]
            },
            i18n: { localize: identity }
        });
        vi.stubGlobal("CONFIG", {
            IRONSWORN: { getOracleTree: vi.fn(() => tree), registerOracleTree: vi.fn() }
        });
        await import("../esmodules/oracles.js");
        once.init?.();
        return { once, on, registered, tree };
    }

    it("registers the setting, localized from lang/en.json, and follows every tree rebuild", async () => {
        const { on, registered } = await load("foundry-ironsworn");
        expect(registered.slice(0, 1)).toEqual([
            {
                namespace: "starsmith-expanded-oracles",
                key: "enableOraclesInTree",
                name: "STARSMITH.SETTINGS.OracleTree.Name",
                hint: "STARSMITH.SETTINGS.OracleTree.Hint",
                scope: "world",
                config: true,
                type: Boolean,
                default: true,
                requiresReload: true
            }
        ]);
        expect(on.ironswornOracleTreesReady).toBeTypeOf("function");

        const lang = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../lang/en.json"), "utf8"));
        expect(lang.STARSMITH.SETTINGS.OracleTree.Name).toBe("Enable Oracles in Default Tree");
        expect(lang.STARSMITH.SETTINGS.OracleTree.Hint).toBeTruthy();
    });

    it("merges into the Starforged tree when both settings are on", async () => {
        const { on, tree } = await load("foundry-ironsworn", { enableOraclesInTree: true, "ruleset-starforged": true });
        on.ironswornOracleTreesReady();
        expect(CONFIG.IRONSWORN.registerOracleTree).toHaveBeenCalledWith("starforged", tree);
        expect(tree.children[0].children.map((n) => n.dsIdentifier)).toContain("theme_starsmith");
    });

    it.each([
        { enableOraclesInTree: false, "ruleset-starforged": true },
        { enableOraclesInTree: true, "ruleset-starforged": false }
    ])("leaves the tree alone with %o", async (settings) => {
        const { on } = await load("foundry-ironsworn", settings);
        on.ironswornOracleTreesReady();
        expect(CONFIG.IRONSWORN.registerOracleTree).not.toHaveBeenCalled();
    });

    it("registers nothing under another system, and logs nothing", async () => {
        const log = vi.spyOn(console, "log");
        const { on, registered } = await load("dnd5e");
        expect(registered).toEqual([]);
        expect(on).toEqual({});
        expect(log).not.toHaveBeenCalled();
    });
});
