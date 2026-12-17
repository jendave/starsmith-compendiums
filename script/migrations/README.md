# Migrations

One-off scripts that rewrote the JSON pack sources during the 3.0.0 revamp. They have already been applied and are
kept for reference, in case a similar change is needed again. They edit `json-packs/` in place, so commit or stash
first.

* `add-roll-twice-entries.mjs` and `add-roll-three-times-entries.mjs` turn "Roll twice" and "Roll three times" rows
  into paired self-links, which Foundry draws together, so the table rolls again on its own.
* `fix-oracle-links.mjs` sets the Datasworn flags on the oracle tables from `esmodules/oracle-data.js` and rewrites
  links between them so they open in the character sheet's oracle tree. `starforged-oracle-legacy-ids.json` maps the
  system's old oracle ids to the current ones.

Run one with `node script/migrations/<script>.mjs`, then `npm run validate` and review the diff.
