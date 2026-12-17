import { describe, expect, it } from "vitest";

import {
    checkMacro,
    checkPersonalIds,
    checkTableRanges,
    checkTableResults,
    formatRanges,
    linkTargets,
    validate
} from "../script/validate.mjs";

const SELF = "Compendium.starsmith-expanded-oracles.starsmithexpandedoracles.RollTable.T";

const text = (low, high, description = "x") => ({ _id: `${low}`, type: "text", range: [low, high], description });
const self = (low, high) => ({ _id: `s${low}`, type: "document", range: [low, high], documentUuid: SELF });

describe("formatRanges", () => {
    it("collapses runs", () => {
        expect(formatRanges([7, 1, 2, 3, 9, 10])).toBe("1-3,7,9-10");
    });
});

describe("checkTableRanges", () => {
    it("accepts a table covering its formula exactly once", () => {
        expect(checkTableRanges({ formula: "1d6", results: [text(1, 3), text(4, 6)] }, SELF)).toEqual([]);
    });

    it("accepts paired self-links at the same range, which roll the table twice", () => {
        const table = { formula: "1d6", results: [text(1, 5), self(6, 6), self(6, 6)] };
        expect(checkTableRanges(table, SELF)).toEqual([]);
    });

    it("accepts dice pools, whose lowest roll is the dice count", () => {
        expect(checkTableRanges({ formula: "2d6", results: [text(2, 12)] }, SELF)).toEqual([]);
    });

    it("reports gaps, overlaps and results outside the formula", () => {
        const table = { formula: "1d10", results: [text(1, 4), text(4, 6), text(9, 12)] };
        expect(checkTableRanges(table, SELF)).toEqual([
            "no result for 7-8",
            "more than one result for 4",
            "results outside 1d10: 11-12"
        ]);
    });

    it("reports an empty formula, which Foundry would try to rewrite in a locked pack", () => {
        expect(checkTableRanges({ formula: "", results: [text(1, 6)] }, SELF)).toEqual([
            'formula "" is not NdM'
        ]);
    });

    it("reports a table with no results and a reversed range", () => {
        expect(checkTableRanges({ formula: "1d6", results: [] }, SELF)).toEqual(["has no results"]);
        expect(checkTableRanges({ formula: "1d6", results: [text(6, 1)] }, SELF)[0]).toMatch(/has range/);
    });

    it("reports two different results sharing a range", () => {
        const table = { formula: "1d2", results: [text(1, 1), text(2, 2), text(2, 2)] };
        expect(checkTableRanges(table, SELF)).toEqual(["more than one result for 2"]);
    });
});

describe("checkTableResults", () => {
    it("reports pre-v13 result fields", () => {
        const table = { results: [{ _id: "a", type: 0, text: "x", documentId: null }] };
        expect(checkTableResults(table)).toEqual(["result a has type 0", "result a uses pre-v13 fields"]);
    });

    it("reports a document result without a UUID", () => {
        expect(checkTableResults({ results: [{ _id: "a", type: "document" }] })).toEqual([
            "document result a has no documentUuid"
        ]);
    });
});

describe("checkMacro", () => {
    it("accepts current APIs, including the guarded v13 fallback", () => {
        const command = [
            "const roll = await table.roll();",
            "const text = roll.results[0].description;",
            "if (ChatMessage.applyMode) ChatMessage.applyMode(chatData);",
            'else ChatMessage.applyRollMode(chatData, game.settings.get("core", "rollMode"));',
            "await foundry.applications.api.DialogV2.prompt({});"
        ].join("\n");
        expect(checkMacro(command)).toEqual([]);
    });

    it.each([
        ["roll.results[0].text", /TableResult#description/],
        ["result.getChatText()", /getChatText/],
        ["result.documentId", /documentUuid/],
        ["new Dialog({}).render(true)", /DialogV2/],
        ["await Dialog.prompt({})", /DialogV2/],
        ['ChatMessage.applyRollMode(chatData, game.settings.get("core", "rollMode"));', /applyMode/]
    ])("reports %s", (command, message) => {
        expect(checkMacro(command)).toEqual([expect.stringMatching(message)]);
    });

    it("reports a macro that does not parse", () => {
        expect(checkMacro("const = 1")[0]).toMatch(/does not parse/);
    });
});

describe("checkPersonalIds", () => {
    it("accepts a document owned by default only, with no last editor", () => {
        expect(checkPersonalIds({ ownership: { default: 0 }, _stats: { lastModifiedBy: null } })).toEqual([]);
    });

    it("reports user ids in the document and its embedded documents", () => {
        const doc = { ownership: { default: 0, abc: 3 }, results: [{ _id: "r1", _stats: { lastModifiedBy: "abc" } }] };
        expect(checkPersonalIds(doc)).toEqual([
            'document ownership names user abc; keep only "default"',
            "result r1 _stats.lastModifiedBy is abc"
        ]);
    });
});

describe("linkTargets", () => {
    it("finds enricher links and document results", () => {
        const doc = {
            description: "@UUID[Compendium.m.p.Item.a]{A} and @Compendium[m.p.b]{B}",
            results: [{ documentUuid: "Compendium.m.p.RollTable.c" }]
        };
        expect(linkTargets(doc)).toEqual(["m.p.Item.a", "m.p.b", "m.p.RollTable.c"]);
    });
});

describe("the module", () => {
    it("passes validation", () => {
        const { errors } = validate();
        expect(errors).toEqual([]);
    });
});
