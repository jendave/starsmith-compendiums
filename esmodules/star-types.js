/**
 * The star types of the Starsmith Stellar Object oracle, for the location sheet's star type list.
 *
 * Stellar Object (1 - 2) is the rulebook's table; (3 - 4) and (5 - 6) are Starsmith's own, and each of their rows is
 * a new kind of star. A row's text, lower-cased, contains its type's `value`, which is how the sheet's random type
 * button finds the type a roll landed on. The tests check that every row of the two tables has exactly one type.
 *
 * Fields:
 *   value    The stored type (`system.klass`): the start of the oracle row, lower-cased, up to any explanation in
 *            brackets.
 *   label    The lang/en.json key of the name in the type list.
 *   imgKey   The system's stellar object token the type uses (`Starforged-Stellar-Token-<imgKey>-01.webp`).
 */

/** The Stellar Object tables with Starsmith's own star types, as (3 - 4) and (5 - 6). */
export const STAR_TABLES = ["hwmEnxGWjNH5yxv4", "KCXgXQVMkPiEkqbe"];

/** @typedef {{value: string, label: string, imgKey: string}} StarType */

/**
 * @param {string} key      The lang/en.json key under `STARSMITH.LOCATION.STAR`.
 * @param {string} value    See the module comment.
 * @param {string} imgKey   See the module comment.
 * @returns {StarType}
 */
const star = (key, value, imgKey) => ({ value, label: `STARSMITH.LOCATION.STAR.${key}`, imgKey });

/** @type {StarType[]} */
export const STAR_TYPES = [
    star("SicklyGreen", "sickly green star that absorbs energy as well as emitting it", "Corrupted-Star"),
    star("VibrantPink", "vibrant pink star crackling with electricity", "Unstable-Star"),
    star("BlindingWhite", "blinding white star burning hot", "Blue-Star"),
    star("EtherealPurple", "ethereal purple star whose light bends unnaturally", "Corrupted-Star"),
    star("Protostar", "protostar just beginning to take form", "Star-In-Incubating-Cloud"),
    star("BlackDwarf", "cooled black dwarf with extreme density", "White-Dwarf"),
    star("Excited", "excited star infused with hydrogen", "Yellow-Star"),
    star("Magnetar", "magnetar emitting high energy radiation", "Neutron-Star"),
    star("Cluster", "cluster of small stars orbiting each other", "Binary-Star"),
    star("QuasiStar", "quasi-star with a black hole at its center", "Black-Hole"),
    star("Preon", "preon star emitting quantum particles", "Neutron-Star"),
    star("DysonSphere", "dyson sphere that is decaying", "Corrupted-Star"),
    star("DarkMatter", "dark matter star annihilating matter as it grows", "Black-Hole"),
    star("DullRed", "dull red star burning an element other than hydrogen", "Red-Star"),
    star("FlaringOrange", "flaring orange star with a larger than normal heliosphere", "Orange-Star"),
    star("PaleBlue", "pale blue star surrounded by a ring of plasma", "Blue-Star"),
    star("GhostlyGray", "ghostly gray star emitting light more particle than wave", "White-Dwarf"),
    star("Nursery", "infant star nursery with multiple stars", "Star-In-Incubating-Cloud"),
    star("BrownDwarf", "brown dwarf with unstable hydrogen fusion", "Red-Star"),
    star("ImpossibleElement", "star burning an impossible element as fuel", "Unstable-Star"),
    star("Pulsar", "pulsar with tight beam radiation from its poles", "Neutron-Star"),
    star("DistantBinary", "two stars in distant orbit forming gravitational pulses", "Binary-Star"),
    star("WhiteHole", "white hole emitting strange energy", "Hypergiant"),
    star("Quark", "quark star with extreme temperatures", "Neutron-Star"),
    star("Ringworld", "ringworld megastructure leaking atmosphere", "Corrupted-Star"),
    star("Wormhole", "unstable wormhole drawing in everything nearby", "Black-Hole")
];
