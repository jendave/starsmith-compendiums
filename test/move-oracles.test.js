import fs from "node:fs";
import path from "node:path";

import { beforeEach, describe, expect, it, vi } from "vitest";

import {
    addStarsmithMoveOracles,
    initMoveOracles,
    MOVE_ORACLES,
    moveKey,
    NAME_TABLES,
    useStarsmithNameTables
} from "../esmodules/move-oracles.js";

const LANG = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../lang/en.json"), "utf8"));
const translate = (key) => key.split(".").reduce((node, part) => node?.[part], LANG);
const PACK = "Compendium.starsmith-expanded-oracles.starsmithexpandedoracles.RollTable";

function stubGame(settings = {}) {
    const registered = [];
    vi.stubGlobal("game", {
        i18n: {
            localize: (key) => translate(key) ?? key,
            format: (key, data) => (translate(key) ?? key).replace(/\{(\w+)}/g, (_m, name) => data[name])
        },
        settings: {
            register: (namespace, key, config) => registered.push({ namespace, key, ...config }),
            get: (_namespace, key) => settings[key]
        }
    });
    return registered;
}

const move = (dsid) => ({ flags: { "foundry-ironsworn": { dsid } } });

beforeEach(() => stubGame());

describe("MOVE_ORACLES", () => {
    it("has the three moves Starsmith expands, each with its three tables", () => {
        expect(Object.keys(MOVE_ORACLES).sort()).toEqual(["confront_chaos", "make_a_discovery", "pay_the_price"]);
        for (const uuids of Object.values(MOVE_ORACLES)) {
            expect(uuids).toHaveLength(3);
            for (const uuid of uuids) expect(uuid.startsWith(`${PACK}.`)).toBe(true);
        }
    });
});

describe("moveKey", () => {
    it("reads the last part of a move's Datasworn id", () => {
        expect(moveKey(move("move:starforged/fate/pay_the_price"))).toBe("pay_the_price");
        expect(moveKey({})).toBeUndefined();
    });
});

describe("addStarsmithMoveOracles", () => {
    it("adds the Starsmith oracle after the move's own", () => {
        const oracles = [{ name: "Pay the Price", uuids: ["Compendium.foundry-ironsworn.x.RollTable.y"] }];
        addStarsmithMoveOracles({ move: move("move:starforged/fate/pay_the_price"), oracles });
        expect(oracles).toEqual([
            { name: "Pay the Price", uuids: ["Compendium.foundry-ironsworn.x.RollTable.y"] },
            { name: "Pay the Price (Starsmith)", uuids: MOVE_ORACLES.pay_the_price }
        ]);
    });

    it("names each move's Starsmith oracle from lang/en.json", () => {
        for (const [key, title] of [
            ["move:starforged/exploration/make_a_discovery", "Make a Discovery (Starsmith)"],
            ["move:starforged/exploration/confront_chaos", "Confront Chaos (Starsmith)"]
        ]) {
            const oracles = [];
            addStarsmithMoveOracles({ move: move(key), oracles });
            expect(oracles[0].name).toBe(title);
        }
    });

    it("leaves a move Starsmith does not expand alone", () => {
        const oracles = [{ name: "Begin a Session", uuids: ["x"] }];
        addStarsmithMoveOracles({ move: move("move:starforged/session/begin_a_session"), oracles });
        expect(oracles).toHaveLength(1);
        addStarsmithMoveOracles({ move: {}, oracles });
        expect(oracles).toHaveLength(1);
    });
});

describe("useStarsmithNameTables", () => {
    it("rolls one of the three Starsmith tables of each name", () => {
        vi.spyOn(Math, "random").mockReturnValue(0.99);
        const data = {
            given: "oracle_rollable:starforged/character/name/given_name",
            family: "oracle_rollable:starforged/character/name/family_name"
        };
        useStarsmithNameTables(data);
        expect(data).toEqual({ given: NAME_TABLES.given[2], family: NAME_TABLES.family[2] });
        expect(NAME_TABLES.given).toHaveLength(3);
        expect(NAME_TABLES.family).toHaveLength(3);
    });
});

describe("initMoveOracles", () => {
    it("registers both settings, off by default and localized, and only the hooks of those that are on", () => {
        const on = vi.fn();
        vi.stubGlobal("Hooks", { on });
        const registered = stubGame({});
        initMoveOracles();
        expect(registered.map(({ key, default: value, scope, requiresReload }) => [key, value, scope, requiresReload]))
            .toEqual([
                ["moveOracles", false, "world", true],
                ["characterNames", false, "world", true]
            ]);
        for (const { name, hint } of registered) {
            expect(typeof translate(name), name).toBe("string");
            expect(typeof translate(hint), hint).toBe("string");
        }
        expect(on).not.toHaveBeenCalled();

        stubGame({ moveOracles: true });
        initMoveOracles();
        expect(on).toHaveBeenCalledWith("ironswornMoveOracles", addStarsmithMoveOracles);
        expect(on).not.toHaveBeenCalledWith("ironswornCharacterNameTables", useStarsmithNameTables);

        stubGame({ characterNames: true });
        initMoveOracles();
        expect(on).toHaveBeenCalledWith("ironswornCharacterNameTables", useStarsmithNameTables);
    });
});
