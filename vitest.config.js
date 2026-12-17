import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        // Everything runs in node: the module code needs no DOM.
        environment: "node",
        include: ["test/**/*.test.js"],
        restoreMocks: true,
        unstubGlobals: true
    }
});
