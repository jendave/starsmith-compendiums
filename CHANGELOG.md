# Changelog

[Starsmith Compendiums for Ironsworn: Starforged](https://foundryvtt.com/packages/starsmith-expanded-oracles)

## [4.0.0](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2026-12-17)

* Updated the macros so they no longer log deprecation warnings in Foundry v13 and v14.
  * The Action Roll, Progress Roll and Build Starting Sector dialogs use the v13 dialog framework. Closing the Action Roll or Progress Roll dialog without confirming now rolls nothing.
  * Fixed the Action Roll chat heading.
* The Starsmith oracles stay in the character sheet's oracle tree when the system's rulesets are changed, instead of disappearing until the world is reloaded.
* Removed a console message logged on every world load.
* The `Enable Oracles in Default Tree` setting text is now in `lang/en.json`.
* Fixed `Basic Form`, whose first row (Aquatic) was an empty link.
* Fixed `Starship Type (1 - 2)` (Courier) and `Starship Type (5 - 6)` (Shipwright) rows.
* Fixed a broken Focus link in `Expanse (5 - 6)`.
* Removed stray double spaces from oracle results and doubled paragraph tags from the Theme Type oracles.
* Add the Starsmith oracles to the Location sheet with the new "Add Starsmith oracles to Location dialog" game setting, off by default. Planets, settlements, derelicts and precursor vaults get a "(Starsmith)" button under each oracle Starsmith expands, a settlement gets Location and a Vital World gets Quick Flora. A Starsmith oracle split into (1 - 2), (3 - 4) and (5 - 6) tables rolls one of them at random. Stars get the 26 Starsmith star types, which the random type button can roll, and the random name button of planets and settlements rolls the Starsmith name tables. Requires a version of the Ironsworn & Starforged system with location sheet extensions.
* Add the `Add Starsmith oracles to moves` game setting, off by default: Pay the Price, Make a Discovery and Confront Chaos offer their Starsmith oracle beside their own. Requires a version of the Ironsworn & Starforged system with move oracle extensions.
* Add the `Roll Starsmith names for new characters` game setting, off by default: the Create Actor dialog's random Starforged name rolls the Starsmith name tables. Requires a version of the Ironsworn & Starforged system with character name extensions.
* Fixed ranges in `Faction Projects (5 - 6)`, `Legacy (5 - 6)` and `Sample Names (5 - 6)`.
* Fixed the Datasworn id of `District Zones`, which placed it under Derelict instead of District.
* Fixed typos in `Planetside Feature (5 - 6)`, `First Look (5 - 6)`, the Ice World `Sample Names (1 - 2)` and the `Medusa` asset.
* Removed the exporting user's id from the ownership and last-modified fields of every compendium entry.
* Added validation of the compendium sources, macros and oracle tree to the build, unit tests and CI.
* Moved the one-off migration scripts to `script/migrations/`.

## [3.0.1](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2026-08-23)

* Fixed typo in `Faction Relationships (3 - 4)`.

## [3.0.0](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2026-08-03)

* Major revamp of oracles.
  * [Add "Roll twice" and "Roll three times" functionality to tables](https://github.com/jendave/starsmith-compendiums/issues/22).
  * [Fix links in oracles so they can link to the character sheet](https://github.com/jendave/starsmith-compendiums/issues/21).
  * [Oracles - Reorganize Folders and Names](https://github.com/jendave/starsmith-compendiums/issues/20).
  * [Add name and description to rolltables](https://github.com/jendave/starsmith-compendiums/issues/19).
  * [Bump actions/setup-node from 4 to 7](https://github.com/jendave/starsmith-compendiums/pull/23).

## [2.6.0](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2026-07-10)

* Create build process.
* Create compendiums from JSON.
* Fixed names of original "Expanded" compendiums to match naming convention.

## [2.5.3](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2026-02-27)

* Fixed formatting of `Mecha Mercs Truths` and `Cultures Truths`.

## [2.5.2](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2026-02-26)

* Verified for Foundry v14.

## [2.5.1](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2025-11-28)

* Added icons from [game-icons.net](https://game-icons.net/) to Starsmith assets.

## [2.5.0](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2025-11-17)

* Added a macro to `Build Starting Sector`. For full functionality, include the following modules:
  * [Token Attacher](https://foundryvtt.com/packages/token-attacher) - for attaching planets to settlements.
  * [JB2A - Jules&Ben's Animated Assets](https://foundryvtt.com/packages/JB2A_DnD5e) - for creating passages between settlements.
  * [Sequencer](https://foundryvtt.com/packages/sequencer) - for creating passages between settlements.
* Added sample macro to create passages between settlements from the [fantasycomputer.works](https://fantasycomputer.works/FoundryVTT-Sequencer/#/tutorials/basic-linked) tutorial.
* Minimum supported version is Foundry v13.

## [2.4.1](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2025-03-23)

* The Oracles/Rolltables are now system-agnostic.

## [2.4.0](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2025-03-15)

* [Pull Request from KitCat420](https://github.com/jendave/starsmith-compendiums/pull/17)
  * Refactored Oracle tree insertion code.
  * Added code internationalization to Starsmith Oracle tree names so languages other than English can be used.

## [2.3.4](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2025-02-25)

* Verified for Foundry v13.

## [2.3.3](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2024-11-10)

* Added helper macros for Ask the Oracle by benstraub.

## [2.3.2](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2024-08-31)

* Integrated [Starsmith Cultures](https://preview.drivethrurpg.com/en/product/436860/starsmith-cultures) oracles into Character Sheet oracle tree.

## [2.3.1](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2024-08-29)

* Fixed errors during oracle load.

## [2.3.0](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2024-08-28)

* Updated for Sundered Isles and Datasworn 2 content.
* Ironsworn/Starforged system 1.24 and above is required.

## [2.2.4](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2024-07-19)

* Macros now use the current `Roll Mode` instead of always being `Public Rolls`.

## [2.2.3](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2024-06-01)

* Verified for FoundryVTT v12.

## [2.2.2](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2024-04-27)

* Added macros to generate creatures and NPCs.

## [2.2.1](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2024-02-21)

* Fixed input fields in several assets.
* Updated JSON for Deeds.

## [2.2.0](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2024-02-17)

* Added [Starsmith Cultures](https://preview.drivethrurpg.com/en/product/436860/starsmith-cultures)
  * New oracles, truths and a move.
  * New compendiums
* Reorganized the compendium folder structure since there are several more compendiums.
  * New worlds will create the correct folder structure.
  * Current worlds might not.
* Renamed and moved Gitlab project to a new URL. [Starsmith Compendiums](https://github.com/jendave/starsmith-compendiums).

## [2.1.0](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2024-02-16)

* Added [Starsmith Mecha Mercs](https://preview.drivethrurpg.com/en/product/421157/starsmith-mecha-mercs)
  * New assets and truths
  * New compendiums

## [2.0.0](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2024-02-14)

* Added [Starsmith Assets](https://preview.drivethrurpg.com/en/product/429227/starsmith-assets).
  * New compendium
  * Name of module has slightly changed and may require uninstalling/reinstalling the module.

## [1.2.3](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2023-12-03)

* Fixed some typos (Thanks Tyberial!)

## [1.2.2](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2023-11-05)

* Added "Sworn Quest" Oracle mad-lib from Starforged rulebook p.386.
* Updated tables with cascading entries such as "Action + Theme", "Descriptor + Focus".
* Cleaned up Oracle loading code.
* Fixed some typos

## [1.2.1](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2023-09-25)

* Fix version number token for deployment package.

## [1.2.0](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2023-09-25)

* Add Starsmith oracles to arrays in each tree node. This allows each table to be randomly chosen when the parent is clicked. Thanks @benstraub (Discord) for the tip!
* Added updated macro for Starship Registry number so now it prints out the full result.  Thanks @el_reverend (Discord)!
* Improved Action and Progress rolls so `Dice So Nice` will trigger.
* Updated Github workflows file to improve release procedure.

## [1.1.1](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2023-09-12)

* Updated hook to use new `foundry-ironsworn` feature for integrating into the Oracle Tree. Requires v1.22.0.
* Added macro for Starship Registry number
* Added Action, Progress and Oracle Roll macros for convenience.

## [1.1.0](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2023-09-09)

* Integrated into the Character Sheet Oracles tab.
* Updated the compendium and code to include folders to greatly reduce clutter.
* Renamed Starsmith Oracle tables to match the standard Starforged Oracle names more closely.
* Added Game Setting to toggle Oracle tree integration.
* Fixed typos.

## [1.0.2](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2023-08-27)

* Added descriptions to tables
* Fixed spacing in titles and table entries
* Fixed categories of several tables
* Fixed several typos
* Updated deprecated fields in Foundry module.json file.

## [1.0.1](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2023-08-21)

* Update capitalization of table names from ALL CAPS to Title Case.

## [1.0.0](https://github.com/jendave/starsmith-compendiums/blob/main/CHANGELOG.md) (2023-08-20)

* Initial release.
