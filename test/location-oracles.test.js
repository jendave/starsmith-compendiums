import fs from "node:fs";
import path from "node:path";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { STAR_TABLES, STAR_TYPES } from "../esmodules/star-types.js";
import {
    addStarsmithOracles,
    addStarsmithTypes,
    nameTables,
    useStarsmithStarTable,
    EXTRA_ORACLES,
    extraButton,
    initLocationOracles,
    STARSMITH_ORACLES,
    starsmithButton
} from "../esmodules/location-oracles.js";

const LANG = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../lang/en.json"), "utf8"));
const translate = (key) => key.split(".").reduce((node, part) => node?.[part], LANG);
const PACK = "Compendium.starsmith-expanded-oracles.starsmithexpandedoracles.RollTable";

/** Stub `game` with an i18n that reads lang/en.json the way Foundry does. */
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

const rulebook = (title, dsid, extra = {}) => ({ title, dsid: `oracle_rollable:starforged/${dsid}`, ...extra });

/** The rows the system builds for an Ice World, abridged. */
const iceRows = () => [
    [
        rulebook("Atmosphere", "planet/ice/atmosphere", { fl: true, requiresKlass: true }),
        rulebook("Observed from space", "planet/ice/observed_from_space", { qty: "1-2", fl: true, requiresKlass: true })
    ],
    [rulebook("Planetside feature", "planet/ice/feature", { qty: "1-2", requiresKlass: true })],
    [
        rulebook("Peril (life)", "planet/peril/lifebearing"),
        rulebook("Opportunity (life)", "planet/opportunity/lifebearing")
    ]
];

beforeEach(() => stubGame());

describe("STARSMITH_ORACLES", () => {
    it("knows every Starsmith oracle, each with its tables", () => {
        const feature = STARSMITH_ORACLES.get("oracle_rollable:starforged/planet/ice/feature_starsmith");
        const ids = ["3eZVI73pFd2Vq1Vn", "wUhTOw2fAMtUYXUn", "pma1szGfHplWS97Q"];
        expect(feature.uuids).toEqual(ids.map((id) => `${PACK}.${id}`));
    });

    it("has every extra oracle, each named in lang/en.json", () => {
        for (const byType of Object.values(EXTRA_ORACLES)) {
            for (const dsid of Object.values(byType).flat()) {
                expect(STARSMITH_ORACLES.has(dsid), dsid).toBe(true);
                expect(extraButton(dsid, false).title, dsid).not.toMatch(/^STARSMITH\./);
            }
        }
    });
});

describe("starsmithButton", () => {
    it("stands beside a rulebook button Starsmith expands, keeping its type and showing its quantity as a roll", () => {
        const button = starsmithButton(iceRows()[0][1]);
        expect(button).toEqual({
            title: "Observed from space (Starsmith)",
            dsid: "oracle_rollable:starforged/planet/ice/observed_from_space_starsmith",
            uuids: STARSMITH_ORACLES.get("oracle_rollable:starforged/planet/ice/observed_from_space_starsmith").uuids,
            qty: "roll 1-2",
            fl: false,
            requiresKlass: true
        });
        expect(button.uuids).toHaveLength(3);
    });

    it("leaves out a rulebook button Starsmith does not expand", () => {
        expect(starsmithButton(iceRows()[0][0])).toBeUndefined();
        expect(starsmithButton({ title: "Mine", dsid: "Compendium.other.pack.RollTable.x" })).toBeUndefined();
    });
});

describe("addStarsmithOracles", () => {
    it("adds a Starsmith row under each planet row it expands", () => {
        const oracles = iceRows();
        addStarsmithOracles({ subtype: "planet", klass: "ice", oracles });
        expect(oracles.map((row) => row.map((button) => button.title))).toEqual([
            ["Atmosphere", "Observed from space"],
            ["Observed from space (Starsmith)"],
            ["Planetside feature"],
            ["Planetside feature (Starsmith)"],
            ["Peril (life)", "Opportunity (life)"],
            ["Peril (life) (Starsmith)", "Opportunity (life) (Starsmith)"]
        ]);
        expect(oracles[5].every((button) => !button.requiresKlass)).toBe(true);
    });

    it("adds a Vital World's Quick Flora ahead of Peril and Opportunity", () => {
        const oracles = iceRows().map((row) => row.map((b) => ({ ...b, dsid: b.dsid.replace("/ice/", "/vital/") })));
        addStarsmithOracles({ subtype: "planet", klass: "vital", oracles });
        const flora = oracles.findIndex((row) => row[0].title === "Quick Flora First Look");
        expect(oracles[flora].map((button) => button.title)).toEqual([
            "Quick Flora First Look",
            "Quick Flora Plant Type",
            "Quick Flora Characteristics"
        ]);
        expect(oracles[flora + 1][0].title).toBe("Peril (life)");
    });

    it("adds the settlement oracles and the Starsmith Location row", () => {
        const oracles = [
            [rulebook("First look", "settlement/first_look")],
            [rulebook("Authority", "settlement/authority"), rulebook("Population", "settlement/population/terminus")]
        ];
        addStarsmithOracles({ subtype: "settlement", klass: "orbital", oracles });
        expect(oracles.map((row) => row.map((button) => button.title))).toEqual([
            ["First look"],
            ["First look (Starsmith)"],
            ["Authority", "Population"],
            ["Authority (Starsmith)"],
            ["Location (Starsmith)"]
        ]);
    });

    it("adds the vault interior and sanctum oracles", () => {
        const oracles = [[rulebook("Sanctum purpose", "precursor_vault/sanctum/purpose")]];
        addStarsmithOracles({ subtype: "vault", klass: "planetside", oracles });
        expect(oracles[1][0].dsid).toBe("oracle_rollable:starforged/precursor_vault/sanctum/purpose_starsmith");
    });

    it("leaves a planet type Starsmith does not cover alone", () => {
        const dsid = "Compendium.ancient-wonders.x.RollTable.y";
        const atmosphere = { title: "Atmosphere", dsid, requiresKlass: true };
        const oracles = [[atmosphere]];
        addStarsmithOracles({ subtype: "planet", klass: "crystalline", oracles });
        expect(oracles).toHaveLength(1);
    });
});

const ORACLES = path.resolve(import.meta.dirname, "../json-packs/starsmith-expanded-oracles");
const tableRows = (id) => {
    const file = fs.readdirSync(ORACLES).find((name) => name.endsWith(`_${id}.json`));
    const table = JSON.parse(fs.readFileSync(path.join(ORACLES, file), "utf8"));
    return table.results.map((result) => result.description.replace(/<[^>]+>/g, "").trim().toLowerCase());
};
const SYSTEM_STARS = path.resolve(import.meta.dirname, "../../foundry-ironsworn/system/assets/stellar-objects");

describe("STAR_TYPES", () => {
    it("gives every row of Starsmith's Stellar Object tables exactly one type, and every type a row", () => {
        const rows = STAR_TABLES.flatMap(tableRows);
        for (const row of rows) {
            expect(STAR_TYPES.filter((type) => row.match(type.value)).length, row).toBe(1);
        }
        for (const type of STAR_TYPES) expect(rows.some((row) => row.match(type.value)), type.value).toBe(true);
        expect(STAR_TYPES).toHaveLength(rows.length);
    });

    it("names every type in lang/en.json", () => {
        const names = STAR_TYPES.map((type) => translate(type.label));
        for (const [i, name] of names.entries()) expect(typeof name, STAR_TYPES[i].label).toBe("string");
        expect(new Set(names).size).toBe(names.length);
    });

    it.runIf(fs.existsSync(SYSTEM_STARS))("uses stellar object tokens the system ships", () => {
        for (const type of STAR_TYPES) {
            const token = path.join(SYSTEM_STARS, `Starforged-Stellar-Token-${type.imgKey}-01.webp`);
            expect(fs.existsSync(token), token).toBe(true);
        }
    });
});

describe("addStarsmithTypes", () => {
    it("adds the star types under a Starsmith heading, after the system's, sorted by name", () => {
        const options = [{ value: "smoldering red star", label: "Smoldering Red Star", imgKey: "Red-Star" }];
        addStarsmithTypes({ subtype: "star", options });
        expect(options).toHaveLength(1 + STAR_TYPES.length);
        expect(options[0].value).toBe("smoldering red star");
        const added = options.slice(1);
        expect(added.every((option) => option.group === "Starsmith")).toBe(true);
        const labels = added.map((option) => option.label);
        expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b)));
        expect(added.find((option) => option.label === "Pulsar")).toEqual({
            value: "pulsar with tight beam radiation from its poles",
            label: "Pulsar",
            imgKey: "Neutron-Star",
            group: "Starsmith"
        });
    });

    it("gives Starforged planets and settlements the Starsmith name tables", () => {
        const planets = [{ value: "ice", label: "Ice World" }, { value: "anomalous", label: "Anomalous World" }];
        addStarsmithTypes({ subtype: "planet", options: planets });
        expect(planets[0].nameTable).toEqual(nameTables("planet", "ice"));
        expect(planets[0].nameTable).toHaveLength(3);
        expect(planets[1].nameTable).toBeUndefined();

        const settlements = [{ value: "orbital", label: "Orbital" }];
        addStarsmithTypes({ subtype: "settlement", options: settlements });
        expect(settlements[0].nameTable).toHaveLength(3);
    });

    it("keeps a name table another module set, and leaves other subtypes alone", () => {
        const planets = [{ value: "ice", label: "Ice World", nameTable: "Compendium.other.pack.RollTable.x" }];
        addStarsmithTypes({ subtype: "planet", options: planets });
        expect(planets[0].nameTable).toBe("Compendium.other.pack.RollTable.x");

        const derelicts = [{ value: "orbital", label: "Orbital" }];
        addStarsmithTypes({ subtype: "derelict", options: derelicts });
        expect(derelicts).toEqual([{ value: "orbital", label: "Orbital" }]);
    });
});

describe("useStarsmithStarTable", () => {
    const rulebook = "oracle_rollable:starforged/space/stellar_object";

    it.each([
        [0.1, rulebook],
        [0.4, `${PACK}.${STAR_TABLES[0]}`],
        [0.6, `${PACK}.${STAR_TABLES[0]}`],
        [0.7, `${PACK}.${STAR_TABLES[1]}`],
        [0.99, `${PACK}.${STAR_TABLES[1]}`]
    ])("with Math.random %s rolls %s", (random, table) => {
        vi.spyOn(Math, "random").mockReturnValue(random);
        const data = { subtype: "star", table: rulebook };
        useStarsmithStarTable(data);
        expect(data.table).toBe(table);
    });

    it("leaves other subtypes' tables alone", () => {
        vi.spyOn(Math, "random").mockReturnValue(0.99);
        const data = { subtype: "planet", table: "oracle_rollable:starforged/planet/class" };
        useStarsmithStarTable(data);
        expect(data.table).toBe("oracle_rollable:starforged/planet/class");
    });
});

describe("initLocationOracles", () => {
    it("registers the setting, off by default and localized, and the hook only when it is on", () => {
        const on = vi.fn();
        vi.stubGlobal("Hooks", { on });
        const registered = stubGame({ locationOracles: false });
        initLocationOracles();
        expect(registered).toEqual([
            {
                namespace: "starsmith-expanded-oracles",
                key: "locationOracles",
                name: "STARSMITH.SETTINGS.LocationOracles.Name",
                hint: "STARSMITH.SETTINGS.LocationOracles.Hint",
                scope: "world",
                config: true,
                type: Boolean,
                default: false,
                requiresReload: true
            }
        ]);
        const name = translate("STARSMITH.SETTINGS.LocationOracles.Name");
        expect(name).toBe("Add Starsmith oracles to Location dialog");
        expect(on).not.toHaveBeenCalled();

        stubGame({ locationOracles: true });
        initLocationOracles();
        expect(on).toHaveBeenCalledWith("ironswornLocationOracles", addStarsmithOracles);
        expect(on).toHaveBeenCalledWith("ironswornLocationKlassOptions", addStarsmithTypes);
        expect(on).toHaveBeenCalledWith("ironswornLocationKlassTable", useStarsmithStarTable);
    });
});
