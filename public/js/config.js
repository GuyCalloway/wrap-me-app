/**
 * WrapMeApp - Configuration v1.8.7
 * CLO values guided by ASHRAE Standard 55 and ISO 9920 (simplified for practical use)
 * Temperature requirements informed by UKHSA Cold Weather Plan, NHS, WHO guidelines
 *
 * v1.8.7: Simplified warmth indicator - removed CLO references, added color gradient
 * v1.8.1: Fixed unrealistic CLO requirements for cold weather (0°C and below)
 * v1.6.0: Boosted t-shirt and common household item frequencies
 */

// CLO = Clothing Insulation Unit (1 CLO = 0.155 m²·K/W)

export const CLOTHING_ITEMS = {
    // Base Layers (Core)
    base: {
        'vest': {
            clo: 0.15,
            name: 'Vest',
            file: 'base/vest-underlayer.png',
            category: 'base',
            zone: 'core',
            tempRestriction: { max: 5 }  // Only suggest below 5°C
        },
        't-shirt': {
            clo: 0.2,
            name: 'T-shirt',
            file: 'base/t-shirt.png',
            category: 'base',
            zone: 'core',
            priority: 10  // Prioritize t-shirt as the most basic/common base layer
        },
        'shirt': {
            clo: 0.25,
            name: 'Long-sleeve shirt',  // "Shirt" alone didn't convey why this is
                                        // warmer than a t-shirt - the long sleeves
                                        // are the whole reason it's recommended
                                        // over a t-shirt in cooler weather
            file: 'base/shirt.svg',
            category: 'base',
            zone: 'core',
            priority: 5  // Lower priority than t-shirt
        },
        'thermal-top': {
            clo: 0.35,
            name: 'Thermal top',
            file: 'base/thermal-top.png',
            category: 'base',
            zone: 'core',
            tempRestriction: { max: 15 }  // Too warm above 15°C
        },
        'thermal-leggings': {
            clo: 0.35,
            name: 'Thermal leggings',
            file: 'base/thermal-leggings.png',
            category: 'base',
            zone: 'core',
            tempRestriction: { max: 15 },  // Too warm above 15°C
            bodyPart: 'legs'  // Doesn't cover the torso - see hasValidBaseLayers'
                              // torso-base-layer check, which stops this alone
                              // being treated as "a base layer" for a mid/outer
                              // item (e.g. "Thermal leggings + Coat" would
                              // otherwise mean a bare chest under the coat)
        },
        'pyjama-bottoms': {
            clo: 0.3,
            name: 'Pyjama bottoms',
            file: 'base/pyjama-bottoms.png',
            category: 'base',
            zone: 'core',
            tempRestriction: { max: 0 },  // Only suggest below 0°C
            bodyPart: 'legs'  // Same rationale as thermal-leggings above
        }
    },

    // Mid Layers (Core)
    mid: {
        'cardigan': {
            clo: 0.25,
            name: 'Cardigan',
            file: 'mid/cardigan.png',
            category: 'mid',
            zone: 'core'
        },
        'jumper': {
            clo: 0.28,
            name: 'Jumper',
            file: 'mid/thick-jumper.png',
            category: 'mid',
            zone: 'core',
            tempRestriction: { max: 20 }  // Too warm above 20°C
        },
        'hoodie': {
            clo: 0.34,
            name: 'Hoodie',
            file: 'mid/hoodie.png',
            category: 'mid',
            zone: 'core',
            tempRestriction: { max: 15 },  // Too warm above 15°C
            agePriority: { ageCategory: 'teen', priorityBonus: -20 }  // Prioritized for teens
        },
        'fleece': {
            clo: 0.42,
            name: 'Fleece',
            file: 'mid/fleece.png',
            category: 'mid',
            zone: 'core',
            tempRestriction: { max: 10 }  // Too warm above 10°C
        },
        'thick-jumper': {
            clo: 0.4,
            name: 'Thick jumper',
            file: 'mid/jumper.png',
            category: 'mid',
            zone: 'core',
            tempRestriction: { max: 10 }  // Too warm above 10°C
        },
        'thick-shirt': {
            clo: 0.28,
            name: 'Thick shirt',
            file: 'mid/thick-shirt.svg',
            category: 'mid',
            zone: 'core',
            tempRestriction: { max: 18 }  // Too warm above 18°C
        },
        'tank-top': {
            clo: 0.15,
            name: 'Tank top',
            file: 'mid/tank-top.svg',
            category: 'mid',
            zone: 'core',
            tempRestriction: { min: 5 }  // Only for milder weather
            // Rare item for any age/gender - deprioritized via ITEM_FREQUENCY, not age/gender-gated
        }
    },

    // Outer Layers (Core)
    outer: {
        'light-jacket': {
            clo: 0.27,
            name: 'Light jacket',
            file: 'outer/light-jacket.png',
            category: 'outer',
            zone: 'core',
            tempRestriction: { min: 0, max: 25 },  // 0-25°C range
            windproof: true,       // Light wind protection
            waterResistant: true   // Basic water resistance (most light jackets)
        },
        'coat': {
            clo: 0.5,
            name: 'Coat',
            file: 'outer/coat.png',
            category: 'outer',
            zone: 'core',
            tempRestriction: { max: 15 },  // Too warm above 15°C
            waterResistant: true,  // Basic water resistance
            windproof: true
        },
        'padded-coat': {
            clo: 0.62,
            name: 'Padded coat',
            file: 'outer/padded-coat.png',
            category: 'outer',
            zone: 'core',
            tempRestriction: { max: 10 },  // Too warm above 10°C
            waterResistant: true,
            windproof: true
        },
        'winter-coat': {
            clo: 0.85,
            name: 'Winter coat',
            file: 'outer/winter-coat.png',
            category: 'outer',
            zone: 'core',
            tempRestriction: { max: 5 },  // Too warm above 5°C
            waterproof: true,  // Full waterproof protection
            windproof: true
        },
        'raincoat': {
            clo: 0.22,
            name: 'Raincoat',
            file: 'outer/raincoat.svg',
            category: 'outer',
            zone: 'core',
            tempRestriction: { min: 0, max: 25 },  // Rain gear, not cold-weather gear
            waterproof: true,  // Full waterproof protection without winter-coat's bulk/warmth
            windproof: true,
            rainGear: true  // Exists specifically for rain - deprioritized vs. a general
                             // jacket/coat of similar warmth when it isn't actually raining
                             // (see DRY_WEATHER_RAIN_GEAR_PENALTY)
        },
        'light-raincoat': {
            clo: 0.05,  // Realistic for a thin packable shell/poncho - it's
                        // basically a layer of plastic with negligible
                        // insulation. 0.12 was too warm to ever fit alongside
                        // even a bare t-shirt within the core CLO ceiling at
                        // genuinely hot temperatures (where it matters most)
            name: 'Light raincoat',
            file: 'outer/waterproof-jacket.svg',
            category: 'outer',
            zone: 'core',
            tempRestriction: { min: 18 },  // No upper bound - the regular raincoat caps at
                                            // 25°C, leaving genuinely hot + rainy weather with
                                            // no waterproof option at all; this is the thin,
                                            // packable alternative for that range
            waterproof: true,
            windproof: false,  // A thin packable shell/poncho doesn't block wind the way a proper raincoat does
            rainGear: true  // Same rain-only rationale as 'raincoat' above
        },
        'tweed-jacket': {
            clo: 0.35,
            name: 'Tweed jacket',
            file: 'outer/tweed-jacket.svg',
            category: 'outer',
            zone: 'core',
            tempRestriction: { min: 5, max: 18 },  // Mild weather jacket
            // Most people don't own one - the ITEM_FREQUENCY penalty alone wasn't
            // enough to stop it winning on CLO-fit alone (same issue as tank-top).
            // Gated to the 80+ age bracket for men, where it's a more plausible
            // item to actually own and wear.
            ageRestriction: { min: 80, gender: 'male' },
            windproof: true
        }
    },

    // Accessories - Head
    head: {
        'cap': {
            clo: 0.04,
            name: 'Cap',
            file: 'accessories/cap.svg',
            category: 'accessory',
            zone: 'head',
            generationRestriction: { min: 15 },  // Only offered above 15°C
            // The head zone's CLO requirement is exactly 0 for the whole 15°C+
            // range (no insulation is needed once it's warm), so without this,
            // cap could never actually be generated: "recommend nothing" always
            // ties-or-beats "recommend 0.04 CLO of cap" on pure CLO-fit, and
            // generateZoneCombinations short-circuits to an empty-only result
            // whenever a zone's max requirement is 0. This flag makes it offer
            // itself as an alternative anyway (surfaced via diverse-combination
            // selection) since its purpose - sun/light coverage - isn't about
            // warmth at all and was never going to win a warmth contest.
            offersWhenNoRequirement: true
            // Available as substitution at all temperatures
        },
        'hat': {
            clo: 0.05,
            name: 'Hat',
            file: 'accessories/hat.png',
            category: 'accessory',
            zone: 'head'
        },
        'warm-hat': {
            clo: 0.08,
            name: 'Warm hat',
            file: 'accessories/warm-hat.png',
            category: 'accessory',
            zone: 'head',
            priority: 10  // Prioritize over balaclava
        },
        'balaclava': {
            clo: 0.10,
            name: 'Balaclava',
            file: 'accessories/balaclava.png',
            category: 'accessory',
            zone: 'head',
            priority: 5  // Lower priority than warm hat
        },
        'head-scarf': {
            clo: 0.06,
            name: 'Head scarf',
            file: 'accessories/head-scarf.svg',
            category: 'accessory',
            zone: 'head'
        }
    },

    // Accessories - Hands
    hands: {
        'gloves': {
            clo: 0.05,
            name: 'Gloves',
            file: 'accessories/gloves.png',
            category: 'accessory',
            zone: 'hands'
        },
        'insulated-gloves': {
            clo: 0.10,
            name: 'Insulated gloves',
            file: 'accessories/insulated-gloves.png',
            category: 'accessory',
            zone: 'hands'
        },
        'mittens': {
            clo: 0.15,
            name: 'Mittens',
            file: 'accessories/mittens.png',
            category: 'accessory',
            zone: 'hands'
        }
    },

    // Accessories - Neck
    neck: {
        'scarf': {
            clo: 0.05,
            name: 'Scarf',
            file: 'accessories/scarf.png',
            category: 'accessory',
            zone: 'neck'
        },
        'thick-scarf': {
            clo: 0.08,
            name: 'Thick scarf',
            file: 'accessories/thick-scarf.png',
            category: 'accessory',
            zone: 'neck'
        },
        'neck-warmer': {
            clo: 0.06,
            name: 'Neck warmer',
            file: 'accessories/scarf.png',
            category: 'accessory',
            zone: 'neck'
        }
    },

    // Accessories - Feet
    feet: {
        'thick-socks': {
            clo: 0.04,
            name: 'Thick socks',
            file: 'accessories/thick-socks.png',
            category: 'accessory',
            zone: 'feet',
            tempRestriction: { max: 9 }  // feet CLO requirement is nonzero up to ~10°C
                                          // (interpolated from TEMP_REQUIREMENTS); a max of
                                          // 3 left a 4-9°C gap where feet "wanted" a little
                                          // warmth but no sock item was ever eligible
        },
        'thermal-socks': {
            clo: 0.06,
            name: 'Thermal socks',
            file: 'accessories/thermal-socks.png',
            category: 'accessory',
            zone: 'feet',
            tempRestriction: { max: 9 }  // See thick-socks above
        },
        'double-socks': {
            clo: 0.05,
            name: 'Double up on socks!',
            file: 'accessories/thick-socks.png',
            category: 'accessory',
            zone: 'feet',
            tempRestriction: { max: 9 }  // See thick-socks above
        }
    }
};

// Temperature-based CLO requirements (medical guidelines)
export const TEMP_REQUIREMENTS = {
    // temp >= 27°C (hot weather - t-shirt only)
    27: {
        core: { min: 0.15, max: 0.22, optimal: 0.18 },
        head: { min: 0.0, max: 0.0, optimal: 0.0 },
        hands: { min: 0.0, max: 0.0, optimal: 0.0 },
        neck: { min: 0.0, max: 0.0, optimal: 0.0 },
        feet: { min: 0.0, max: 0.0, optimal: 0.0 },
        riskLevel: 'low',
        alert: 'green'
    },
    // 15-27°C
    15: {
        core: { min: 0.2, max: 0.4, optimal: 0.3 },
        head: { min: 0.0, max: 0.0, optimal: 0.0 },
        hands: { min: 0.0, max: 0.0, optimal: 0.0 },
        neck: { min: 0.0, max: 0.0, optimal: 0.0 },
        feet: { min: 0.0, max: 0.0, optimal: 0.0 },
        riskLevel: 'low',
        alert: 'green'
    },
    // 10-15°C
    10: {
        core: { min: 0.3, max: 0.7, optimal: 0.5 },
        head: { min: 0.0, max: 0.05, optimal: 0.0 },
        hands: { min: 0.0, max: 0.0, optimal: 0.0 },
        neck: { min: 0.0, max: 0.05, optimal: 0.0 },
        feet: { min: 0.0, max: 0.0, optimal: 0.0 },
        riskLevel: 'low-moderate',
        alert: 'green'
    },
    // 7-10°C
    7: {
        core: { min: 0.6, max: 0.9, optimal: 0.85 },
        head: { min: 0.0, max: 0.05, optimal: 0.05 },
        hands: { min: 0.0, max: 0.05, optimal: 0.0 },
        neck: { min: 0.0, max: 0.03, optimal: 0.02 },
        feet: { min: 0.0, max: 0.04, optimal: 0.0 },
        riskLevel: 'low',
        alert: 'green'
    },
    // 5-7°C (UKHSA 6°C threshold)
    5: {
        core: { min: 0.8, max: 1.0, optimal: 0.9 },
        head: { min: 0.02, max: 0.08, optimal: 0.04 },
        hands: { min: 0.00, max: 0.06, optimal: 0.03 },
        neck: { min: 0.00, max: 0.06, optimal: 0.04 },
        feet: { min: 0.0, max: 0.04, optimal: 0.0 },
        riskLevel: 'moderate',
        alert: 'yellow'
    },
    // 2-5°C
    2: {
        core: { min: 1.1, max: 1.4, optimal: 1.25 },
        head: { min: 0.05, max: 0.08, optimal: 0.08 },
        hands: { min: 0.05, max: 0.10, optimal: 0.10 },
        neck: { min: 0.00, max: 0.08, optimal: 0.08 },
        feet: { min: 0.00, max: 0.06, optimal: 0.04 },
        riskLevel: 'moderate',
        alert: 'yellow'
    },
    // 0-2°C (Freezing point)
    0: {
        core: { min: 1.2, max: 1.55, optimal: 1.4 },
        head: { min: 0.05, max: 0.10, optimal: 0.08 },
        hands: { min: 0.05, max: 0.15, optimal: 0.10 },
        neck: { min: 0.05, max: 0.08, optimal: 0.08 },
        feet: { min: 0.04, max: 0.06, optimal: 0.06 },
        riskLevel: 'moderate',
        alert: 'yellow',
        maxExposure: 45
    },
    // <0°C (Below freezing)
    '-5': {
        core: { min: 1.5, max: 1.9, optimal: 1.7 },
        head: { min: 0.08, max: 0.10, optimal: 0.10 },
        hands: { min: 0.10, max: 0.15, optimal: 0.15 },
        neck: { min: 0.05, max: 0.08, optimal: 0.08 },
        feet: { min: 0.04, max: 0.06, optimal: 0.06 },
        riskLevel: 'high',
        alert: 'amber',
        maxExposure: 20,
        warning: 'Severe cold. Minimize outdoor time. High risk of frostbite.'
    },
    // -10°C and below (Extreme cold - minimum supported temperature)
    '-10': {
        core: { min: 1.6, max: 2.0, optimal: 1.8 },
        head: { min: 0.10, max: 0.10, optimal: 0.10 },
        hands: { min: 0.15, max: 0.15, optimal: 0.15 },
        neck: { min: 0.08, max: 0.08, optimal: 0.08 },
        feet: { min: 0.06, max: 0.06, optimal: 0.06 },
        riskLevel: 'severe',
        alert: 'red',
        maxExposure: 10,
        warning: 'Extreme cold. Get inside quick as you can! Frostbite risk within minutes.'
    }
};

// Age/Gender CLO adjustments (medical guidelines)
export const ADJUSTMENTS = {
    gender: {
        female: { core: 0.15 },             // Women feel cold ~3°C warmer
        male: { core: 0.0 },
        'prefer-not-to-say': { core: 0.15 } // Conservative/warmer default (matches female)
    },
    age: {
        infant: { core: 0.25 },        // 0-2: Heat loss 4x faster
        child: { core: 0.10 },          // 3-12
        teen: { core: 0.05 },           // 13-17
        adult: { core: 0.0 },           // 18-64
        elderly: { core: 0.15 },        // 65-80: Reduced thermoregulation, thinner fat layer
        'very-elderly': { core: 0.30 }  // 80+: Further metabolic decline, reduced vasoconstriction
    }
};

// Practicality scores for sorting combinations
export const PRACTICALITY_WEIGHTS = {
    itemCount: 5,             // Penalty per item in combination
    cloDeviation: 100,        // Penalty for CLO deviation from optimal
    itemFrequency: 10,        // Scale of frequency penalty
    noOuterPenalty: 10,       // Penalty for no coat in complex layering
    heavyItemPenalty: 3,      // Slight penalty for bulky items
    layeringGap: 25           // Penalty for skipping a layer category (e.g., BASE + OUTER)
};

// Common item frequency (likelihood of items being in people's homes)
export const ITEM_FREQUENCY = {
    // More common = higher score (t-shirt prioritized as most common base layer)
    // Lower values = less common = higher penalty = deprioritized
    't-shirt': 1.5,              // Most common and preferred base layer
    'vest': 0.3,                 // Uncommon - deprioritize complex layering
    'shirt': 0.7,                // Moderately common
    'jumper': 1.4,               // Very common - prioritize simple layering
    'coat': 0.9,
    'cardigan': 0.2,
    'hoodie': 0.7,               // Common household item - boosted slightly
    'thermal-top': 0.5,
    'thermal-leggings': 0.4,
    'pyjama-bottoms': 0.6,
    'fleece': 1.0,
    'thick-jumper': 0.9,
    'thick-shirt': 0.6,
    'light-jacket': 0.7,
    'winter-coat': 0.6,
    'heavy-winter-coat': 0.4,
    'raincoat': 0.6,
    'light-raincoat': 0.4,
    'tweed-jacket': 0.2,         // Rare item - now also gated to 80+ men via ageRestriction
    'tank-top': 0.2,             // Rare item for any age/gender
    'cap': 0.9,
    'hat': 0.8,
    'warm-hat': 0.7,
    'balaclava': 0.3,
    'head-scarf': 0.7,
    'gloves': 0.8,
    'insulated-gloves': 0.6,
    'mittens': 0.5,
    'scarf': 0.8,
    'thick-scarf': 0.6,
    'neck-warmer': 0.7,
    'thick-socks': 0.6,
    'thermal-socks': 0.5,
    'double-socks': 0.9
};

// ===================================
// PHASE 1: GENERATION RULES
// ===================================
// Controls what items enter the combination pool BEFORE generation
export const GENERATION_RULES = {
    // Items that should NEVER be auto-generated in combinations
    // (but may still be available for manual substitution)
    excludeFromGeneration: [
        'cardigan',      // Only as substitute for jumper
        'hoodie',        // Only as substitute for last mid-layer
        'pyjama-bottoms', // Only as substitute for thermal-leggings
        'thick-shirt',   // Only as substitute for thermal-top, shirt, or jumper
        'double-socks'   // Only as substitute for thick-socks or thermal-socks
    ],

    reason: 'These items are substitution-only and should not appear in generated combinations',

    // Validation rules to apply during generation (to prevent invalid combinations early)
    // These are checked DURING generation to avoid creating combinations that will be rejected
    earlyValidation: {
        // In cold weather, enforce outer layer requirements
        coldWeatherOuter: {
            enabled: true,
            tempThreshold: 5,  // Apply rule when temp < this value
            reason: 'Heavy mid-layers need outer layer in cold weather',
            check: 'midLayerThresholdWithoutOuter'  // References validation check type
        },
        // Enforce mid-layer limits based on outer weight
        midOuterBalance: {
            enabled: true,
            tempThreshold: 5,  // Apply rule when temp < this value
            reason: 'Excessive mid-layers for outer layer',
            check: 'maxMidCLOForOuter'  // References validation check type
        }
    }
};

// ===================================
// PHASE 2: ORDERING RULES
// ===================================
// Validates combination structure and constraints
export const ORDERING_RULES = {
    // Items that cannot appear alone - require companion items
    requiresCompanion: [
        {
            item: 'vest',
            category: 'base',
            mustHaveOtherInCategory: true,
            reason: 'Vest cannot be worn alone'
        }
    ],

    // Items that require a specific companion in ANOTHER category (unlike
    // requiresCompanion above, which only checks for "any other item in the
    // same category"). Added for tank-top: a sleeveless mid-layer worn over
    // a short-sleeve t-shirt leaves the arms bare either way, so it needs a
    // long-sleeved base layer underneath to actually add coverage - matching
    // how a tank top/sweater vest is normally worn over a long-sleeve shirt.
    crossCategoryCompanion: [
        {
            item: 'tank-top',
            itemCategory: 'mid',
            requiresCategory: 'base',
            anyOf: ['shirt', 'thermal-top'],
            reason: 'Tank top needs a long-sleeved base layer (long-sleeve shirt or thermal top) underneath - pairing it with just a t-shirt leaves the arms uncovered either way'
        }
    ],

    // Position constraints for specific items
    // Uses array-style indexing: 0 = first, -1 = last
    // Only enforced when multiple items exist in the category
    positionConstraints: [
        {
            item: 'vest',
            category: 'base',
            mustBe: 'first',  // Position [0]
            reason: 'Vest must be innermost base layer'
        },
        {
            item: 'fleece',
            category: 'mid',
            mustBe: 'last',  // Position [-1]
            reason: 'Fleece is bulky and must be the outermost mid-layer'
        },
        {
            item: 'thick-jumper',
            category: 'mid',
            mustBe: 'last',  // Position [-1]
            reason: 'Thick jumper is bulky and must be the outermost mid-layer'
        }
    ],

    // Conflicting items that cannot be worn together
    conflicts: [
        {
            items: ['jumper', 'thick-jumper'],
            reason: 'Redundant - both are jumpers'
        },
        {
            items: ['fleece', 'hoodie'],
            reason: 'Both are heavy mid-layers - too bulky together'
        }
    ],

    // Temperature-based outer layer restrictions
    outerLayerRestrictions: [
        {
            item: 'light-jacket',
            tempMin: 0,  // Cannot use below 0°C
            reason: 'Light jacket insufficient for sub-zero temperatures'
        }
    ],

    // Base layer foundation rules
    baseLayerRules: {
        maxLayers: 2,
        maxLayersSubZero: 3, // 3 base layers: very-elderly <3°C, all ages <-3°C
        multiLayerRequiresTShirt: true,
        reason: 'T-shirt provides foundation for multi-layer base'
    },

    // Weather condition recommendations
    weatherConditionRules: {
        rain: [
            {
                threshold: 'LIGHT_RAIN_THRESHOLD',
                requiresAny: ['waterResistant', 'waterproof'],
                message: 'Raining - consider water-resistant outer layer'
            },
            {
                threshold: 'MODERATE_RAIN_THRESHOLD',
                requires: 'waterproof',
                message: 'Heavy rain - waterproof outer layer strongly recommended'
            }
        ],
        wind: [
            {
                threshold: 'MODERATE_WIND_THRESHOLD',
                requires: 'windproof',
                message: 'Windy - windproof outer layer recommended'
            }
        ]
    },

    /**
     * Accessory Prerequisites
     * Defines conditions when accessories can be worn to avoid counter-intuitive combinations
     *
     * Example: Scarf typically paired with outer layer, not just a fleece
     * Prevents "half-dressed" combinations that are thermally correct but socially odd
     */
    /**
     * Age/Gender Recommendation Rules
     * Enforceable rules that suppress certain items based on age category and/or gender.
     * Suppressed items are excluded from generation for matching profiles.
     *
     * condition: { ageCategories: [...] } - applies to specific age groups
     *            { gender: '...' }        - applies to specific gender (optional)
     * suppress: [...] - item keys to exclude from generation for this profile
     * preferInstead: [...] - item keys recommended in place of suppressed items (informational)
     */
    ageGenderRules: [
        {
            id: 'hat-cold-weather-under-65',
            condition: {
                ageCategories: ['infant', 'child', 'teen', 'adult'],
                tempMin: 15  // Rule applies (suppresses hat) when temp >= 15°C - matches
                             // 'cap' taking over at 15°C (generationRestriction min: 15).
                             // Previously this was 7°C, leaving a 7-15°C gap with neither
                             // hat nor cap available, forcing head-scarf/warm-hat to win
                             // on CLO-closeness alone even though a hat is the more
                             // ordinary, common-sense choice in that range.
            },
            suppress: ['hat'],
            reason: 'Hat only recommended for under-65s when temperature is below 15°C (cap takes over above that)'
        }
    ],

    // Every head/neck accessory (hat, warm-hat, head-scarf, cap, scarf,
    // thick-scarf, neck-warmer, ...) is covered by ONE general rule, applied
    // uniformly in hasAccessoryPrerequisites() in validationRules.js: it's
    // only coherent paired with bare base layers if it's genuinely cold
    // enough for this exact profile (requirements[zone].min > 0, already
    // age/gender-adjusted) - otherwise it needs a real mid or outer layer.
    // No per-item config entry is needed for the common case.
    //
    // This array exists only for items that need to be STRICTER than that
    // general default.
    accessoryPrerequisites: [
        {
            item: 'balaclava',
            requires: {
                anyOf: [
                    { hasOuter: true },
                    { temp: { max: 0 } }  // Deliberately stricter than the general default
                               // (which would allow it from 5°C) - a full face
                               // covering warrants a higher bar than an ordinary hat
                ]
            },
            reason: 'Balaclava is for extreme cold with proper protection, not just a bare base layer'
        }
    ]
};

// ===================================
// PHASE 3: SUBSTITUTION RULES
// ===================================
// Data-driven substitution relationships
export const SUBSTITUTION_RULES = {
    // Base layer substitutions
    't-shirt': {
        canSubstituteWith: ['shirt'],
        reason: 'Alternative base layer with similar warmth'
    },

    'shirt': {
        canSubstituteWith: ['t-shirt', 'thick-shirt'],
        reason: 'Alternative base layer with similar warmth'
    },

    'thermal-top': {
        canSubstituteWith: ['thick-shirt'],
        reason: 'Thick shirt as warmer base layer alternative'
    },

    'thermal-leggings': {
        canSubstituteWith: ['pyjama-bottoms'],
        conditions: { tempMax: 0 },
        reason: 'Pyjama bottoms only suitable for very cold weather'
    },

    // Mid layer substitutions
    'jumper': {
        canSubstituteWith: ['cardigan', 'thick-shirt'],
        ifLastLayer: ['fleece', 'thick-jumper', 'hoodie'],
        reason: 'Cardigan/thick-shirt anytime; fleece/thick-jumper/hoodie only if last mid-layer'
    },

    'thick-shirt': {
        canSubstituteWith: [],
        reason: 'Thick shirt is a substitution target only (for thermal-top, shirt, jumper)'
    },

    'cardigan': {
        canSubstituteWith: ['jumper', 'tank-top'],
        ifLastLayer: ['fleece', 'thick-jumper'],
        reason: 'Can swap with other light mid-layers'
    },

    'tank-top': {
        canSubstituteWith: ['cardigan', 'thick-shirt'],
        reason: 'Similar lightweight mid-layer alternative for mild-to-warm weather'
    },

    'fleece': {
        canSubstituteWith: ['hoodie', 'thick-jumper', 'jumper', 'cardigan'],
        positionRequired: 'last',
        reason: 'Fleece is bulky and must be outermost mid-layer'
    },

    'thick-jumper': {
        canSubstituteWith: ['fleece', 'hoodie', 'jumper'],
        positionRequired: 'last',
        reason: 'Thick jumper is bulky and must be outermost mid-layer'
    },

    'hoodie': {
        canSubstituteWith: ['fleece', 'thick-jumper', 'jumper'],
        positionRequired: 'last',
        reason: 'Hoodie is bulky and must be outermost mid-layer'
    },

    // Outer layer substitutions
    'winter-coat': {
        canSubstituteWith: ['padded-coat', 'coat'],
        reason: 'Alternative outer layers with different warmth levels'
    },

    'padded-coat': {
        canSubstituteWith: ['winter-coat', 'coat'],
        reason: 'Alternative outer layers with different warmth levels'
    },

    'coat': {
        canSubstituteWith: ['padded-coat', 'light-jacket'],
        reason: 'Alternative outer layers'
    },

    'light-jacket': {
        canSubstituteWith: ['coat', 'raincoat'],
        reason: 'Lighter outer layer alternative'
    },

    'raincoat': {
        canSubstituteWith: ['light-jacket', 'light-raincoat'],
        reason: "Fully waterproof alternative - best for rain without winter-coat's bulk/warmth"
    },

    'light-raincoat': {
        canSubstituteWith: ['raincoat', 'light-jacket'],
        reason: 'Thinner, more breathable waterproof option for hot weather'
    },

    // Accessory substitutions - grouped by zone
    'scarf': {
        canSubstituteWith: ['thick-scarf', 'neck-warmer'],
        reason: 'Neck warmth alternatives'
    },

    'thick-scarf': {
        canSubstituteWith: ['scarf', 'neck-warmer'],
        reason: 'Neck warmth alternatives'
    },

    'neck-warmer': {
        canSubstituteWith: ['scarf', 'thick-scarf'],
        reason: 'Neck warmth alternatives'
    },

    'cap': {
        canSubstituteWith: ['hat', 'head-scarf'],
        reason: 'Light head covering alternatives'
    },

    'hat': {
        canSubstituteWith: ['cap', 'warm-hat', 'head-scarf'],
        reason: 'Head covering alternatives'
    },

    'warm-hat': {
        canSubstituteWith: ['hat', 'balaclava', 'head-scarf'],
        reason: 'Warm head covering alternatives'
    },

    'balaclava': {
        canSubstituteWith: ['warm-hat'],
        reason: 'Maximum head warmth'
    },

    'head-scarf': {
        canSubstituteWith: ['cap', 'hat', 'warm-hat'],
        reason: 'Head covering alternatives'
    },

    'gloves': {
        canSubstituteWith: ['insulated-gloves', 'mittens'],
        reason: 'Hand warmth alternatives'
    },

    'insulated-gloves': {
        canSubstituteWith: ['gloves', 'mittens'],
        reason: 'Hand warmth alternatives'
    },

    'mittens': {
        canSubstituteWith: ['gloves', 'insulated-gloves'],
        reason: 'Hand warmth alternatives'
    },

    'thermal-socks': {
        canSubstituteWith: ['thick-socks', 'double-socks'],
        reason: 'Foot warmth alternatives'
    },

    'thick-socks': {
        canSubstituteWith: ['thermal-socks', 'double-socks'],
        reason: 'Foot warmth alternatives'
    },

    'double-socks': {
        canSubstituteWith: [],
        reason: 'Double socks is a substitution target only (for thick-socks or thermal-socks)'
    }
};

// ============================================
// SYSTEM CONSTANTS (Approach 1: Functional Organization)
// ============================================

/**
 * Temperature-related constants
 */
export const TEMP_CONSTANTS = {
    // Default temperature value
    DEFAULT_TEMP: 10,

    // Temperature bands for interpolation (already defined in TEMP_REQUIREMENTS)
    // Reference the keys: 27, 15, 10, 7, 5, 2, 0, -5

    // Critical temperature thresholds
    EXTREME_COLD: -10,
    SUBZERO: 0,
    FREEZING: 0,  // Same as SUBZERO (kept for semantic clarity)
    COLD: 5,
    ADJUSTMENT_CUTOFF: 20,  // Above this, no age/gender adjustments

    // Temperature bounds
    CEILING: 27,
    FLOOR: -10
};

/**
 * Age-related constants
 * Single source of truth for age mappings across the application
 */
export const AGE_MAPPINGS = {
    'infant': 1,
    'child': 7,
    'teen': 15,
    'adult': 35,        // Representative age for thermal modeling (18-64 range, using conservative 35)
    'elderly': 70,      // Representative age for thermal modeling (65-80 range, using conservative 70)
    'very-elderly': 85  // Representative age for thermal modeling (80+ range)
};

/**
 * Age range display labels for UI
 */
export const AGE_DISPLAY_LABELS = {
    'infant': '0-2',
    'child': '3-12',
    'teen': '13-17',
    'adult': '18-64',
    'elderly': '65-80',
    'very-elderly': '80+'
};

/**
 * Age category labels for UI
 */
export const AGE_CATEGORY_LABELS = {
    'infant': 'Infant',
    'child': 'Child',
    'teen': 'Teen',
    'adult': 'Adult',
    'elderly': 'Elderly',
    'very-elderly': 'Very Elderly'
};

/**
 * Gender display labels for UI
 */
export const GENDER_DISPLAY_LABELS = {
    'male': 'Male',
    'female': 'Female',
    'prefer-not-to-say': 'Prefer not to say',
    'any': ''
};

/**
 * Engine calculation parameters
 *
 * Mathematical principles and rationale for key constants:
 */
export const ENGINE_CONSTANTS = {
    // Combination generation limits
    /**
     * MAX_COMBINATIONS_DEFAULT: 250
     * Mathematical basis: findCombinations() nests 4 accessory zones inside
     * the core-combo loop, each capped at MAX_ACCESSORY_OPTIONS (3), so a
     * single core combo alone produces 3^4 = 81 raw combinations. The old
     * value of 50 was below that - meaning the early-return cap always fired
     * partway through the FIRST core combo's accessory loop, so MAX_CORE_
     * COMBOS_TO_PROCESS (20) was never actually honoured: every recommendation
     * was built from exactly one core combo, however it happened to rank.
     * 250 covers at least 3 full core combos (3 x 81 = 243) before the cap
     * fires, so core-combo diversity (and therefore accessory diversity -
     * e.g. which hat/scarf options survive) isn't decided by a single combo's
     * luck of the draw.
     */
    MAX_COMBINATIONS_DEFAULT: 250,
    MAX_CORE_COMBOS_TO_PROCESS: 20,
    TOP_COMBINATIONS_LIMIT: 30,
    MAX_ACCESSORY_OPTIONS: 3,

    // Layer limits (based on practical wearability)
    MAX_BASE_LAYERS_DEFAULT: 2,
    MAX_BASE_LAYERS_SUBZERO: 3,
    MAX_BASE_LAYERS_VULNERABLE_COLD: 3,
    MAX_MID_LAYERS: 2,
    MAX_OUTER_LAYERS: 1,

    /**
     * CLO calculation factors
     *
     * CLO_MAX_OVERSHOOT_FACTOR: 1.3 (30% over max CLO)
     * Rationale: Allows flexibility for layering while preventing extreme overheating
     * Based on ASHRAE Standard 55 thermal comfort ranges (±0.5 met ≈ ±0.2 CLO)
     * 30% overshoot accounts for individual variation and activity level differences
     */
    CLO_MAX_OVERSHOOT_FACTOR: 1.3,
    CLO_EXCEEDED_THRESHOLD_FACTOR: 1.5,

    /**
     * ACCEPTABLE_CLO_MIN_FACTOR: 0.9 (90% of minimum)
     * Rationale: Allows 10% deviation below minimum to account for:
     * - Personal thermal tolerance variation (~±0.5°C perceived temperature)
     * - Transitional periods (entering/exiting buildings)
     * - Short-duration outdoor exposure
     */
    ACCEPTABLE_CLO_MIN_FACTOR: 0.9,
    ACCEPTABLE_CLO_MAX_FACTOR: 1.3,

    /**
     * Priority scoring
     *
     * PRIORITY_PENALTY_SCALE: 0.01
     * Mathematical basis:
     * - Average item priority = 5 (middle of 0-10 range)
     * - Typical deviation from 5 = ±3
     * - Penalty = (10 - avgPriority) × 0.01 = ±0.03 points
     * - Typical CLO deviation = 0.1-0.5 (multiplied by 100 = 10-50 points)
     * - Result: Priority has ~10% influence vs CLO accuracy (tie-breaker role)
     *
     * Rationale: Priority should guide selection between equally-warm options,
     * but not override thermal appropriateness
     */
    PRIORITY_PENALTY_BASELINE: 10,
    PRIORITY_PENALTY_SCALE: 0.01,

    /**
     * MIN_REALISTIC_CORE_OPTIMAL_CLO: 0.2 CLO (one t-shirt)
     * Mathematical basis: the warmth calibration slider applies a flat ±0.5
     * CLO adjustment at its extremes. At mild temperatures the baseline core
     * optimal can be as low as ~0.5 CLO, so a -2 ("fewer layers") adjustment
     * can drive optimal to 0 or below - at which point "wear nothing" scores
     * as the mathematically perfect match.
     *
     * Rationale: the app should never recommend going shirtless regardless of
     * how far "fewer layers" is pushed - 0.2 CLO (a single t-shirt) is the
     * lightest realistic floor for human decency and the lightest base layer
     * in the catalog. Clamping only the calibrated optimal (not the uncalibrated
     * temperature-driven one) means this never affects normal recommendations -
     * it only stops the slider from overriding its way into an absurd result.
     */
    MIN_REALISTIC_CORE_OPTIMAL_CLO: 0.2,

    /**
     * COLD_WEATHER_OUTER_LAYER_BONUS: -50 points
     * Mathematical basis:
     * - Applied when temp < 5°C AND combination has outer layer
     * - Typical generation score range: 0-60 points
     * - Bonus reduces score by 50-100% (lower score = better)
     * - Strongly prioritizes outer layers in cold weather
     *
     * Rationale: Based on UKHSA Cold Weather Plan and NHS guidance
     * Outer layer provides wind protection (critical < 5°C) and prevents
     * heat loss from mid-layers. Medical studies show outer layer reduces
     * hypothermia risk by 60% in cold, windy conditions.
     */
    COLD_WEATHER_OUTER_LAYER_BONUS: -50,

    /**
     * DRY_WEATHER_RAIN_GEAR_PENALTY: 20 points
     * Mathematical basis:
     * - Typical CLO deviation difference between two outer options of similar
     *   warmth (e.g. raincoat 0.22 CLO vs. light jacket 0.27 CLO) is only
     *   ~0.05 points, so without this penalty the two are near-ties and a
     *   coin-flip of CLO fit decides the winner.
     * - Applied when an item flagged `rainGear` (raincoat, light-raincoat) is
     *   selected but it isn't actually raining - large enough to lose that
     *   near-tie to any general-purpose jacket/coat of similar warmth.
     *
     * Rationale: rain gear should only be recommended because it's raining.
     * When it's dry, a plain jacket/coat is the more sensible recommendation
     * even if a raincoat would technically fit the CLO target just as well.
     */
    DRY_WEATHER_RAIN_GEAR_PENALTY: 20,

    // Substitution
    SUBSTITUTE_ITEMS_LIMIT: 5
};

/**
 * Validation parameters
 */
export const VALIDATION_CONSTANTS = {
    // Outer layer CLO classification
    OUTER_CLO_NONE: 0,
    OUTER_CLO_VERY_HEAVY: 0.90,
    OUTER_CLO_HEAVY: 0.50,

    // Mid-layer CLO limits based on outer layer
    MAX_MID_CLO_HEAVY_OUTER: 0.50,
    MAX_MID_CLO_LIGHT_OUTER: 0.35,

    // Mid-layer classification
    LIGHT_MID_LAYER_CLO_MAX: 0.20,

    // Cold weather mid-layer threshold (without outer layer)
    // Formula: BASE_MID_THRESHOLD + (COLD_TEMP - actual_temp) * TEMP_SCALING_FACTOR
    // At 5°C: 0.50 + (5-5)*0.05 = 0.50
    // At 3°C: 0.50 + (5-3)*0.05 = 0.60
    // At 0°C: 0.50 + (5-0)*0.05 = 0.75
    BASE_MID_THRESHOLD_WITHOUT_OUTER: 0.50,
    MID_THRESHOLD_TEMP_SCALING: 0.05
};

/**
 * Heavy mid-layer items (for bulkiness validation)
 * These items are considered "heavy" and only one can be worn at a time
 */
export const HEAVY_MID_LAYERS = ['fleece', 'thick-jumper', 'hoodie'];

/**
 * Rebalancing parameters for item substitution
 *
 * Mathematical principles for key constants:
 */
export const REBALANCING_CONSTANTS = {
    // Core CLO thresholds
    CORE_CLOSE_TO_MAX_FACTOR: 0.05,
    CORE_OVERSHOOT_FACTOR: 1.1,

    // Coat substitution thresholds
    COAT_UPGRADE_CLO_THRESHOLD: 0.15,
    HEAVY_COAT_CLO_MINIMUM: 0.45,
    COAT_DOWNGRADE_CLO_THRESHOLD: 0.15,

    /**
     * ACCESSORY_CORE_WARMTH_CONTRIBUTION: 0.3 (30%)
     * Deprecated: Use ACCESSORY_ZONE_CONTRIBUTIONS for zone-specific values
     * Kept for backward compatibility
     */
    ACCESSORY_CORE_WARMTH_CONTRIBUTION: 0.3,

    /**
     * REBALANCING_THRESHOLD: 0.20 CLO
     * Mathematical basis:
     * - Typical single-item CLO range: 0.15-0.35 CLO
     * - 0.20 CLO ≈ half a typical clothing item
     * - Represents meaningful thermal difference (~1-2°C perceived temperature)
     *
     * Rationale: Threshold for triggering automatic rebalancing after substitution.
     * Small enough to catch significant deviations, large enough to avoid over-correction.
     */
    REBALANCING_THRESHOLD: 0.20
};

/**
 * Zone-specific accessory contributions to core warmth
 *
 * Mathematical basis:
 * - Head: 0.45 (45%) - Large heat loss from head/scalp (40-50% of total body heat loss)
 * - Neck: 0.23 (23%) - Carotid arteries proximity, significant blood flow to head
 * - Hands: 0.12 (12%) - Peripheral extremities, less direct core impact
 * - Feet: 0.08 (8%) - Furthest from core, primarily local warmth benefit
 *
 * Rationale: Different body zones have varying impacts on core thermal comfort.
 * Head/neck accessories provide indirect core warmth by reducing heat loss from
 * high-circulation areas. Hand/foot accessories primarily benefit local comfort.
 *
 * Sources: Based on thermoregulation research and heat loss distribution studies
 */
export const ACCESSORY_ZONE_CONTRIBUTIONS = {
    head: 0.45,
    neck: 0.23,
    hands: 0.12,
    feet: 0.08
};

/**
 * Scoring and diversity parameters
 */
export const SCORING_CONSTANTS = {
    // Diversity selection
    DIVERSITY_SELECT_ALL_THRESHOLD: 5,
    TARGET_DIVERSE_COMBINATIONS: 5,

    // Item frequency
    COMMON_ITEM_FREQUENCY_THRESHOLD: 0.8
};

/**
 * Age/Gender adjustment parameters
 */
export const ADJUSTMENT_CONSTANTS = {
    // Elderly-specific multipliers
    ELDERLY_MAX_EXPOSURE_MULTIPLIER: 0.7
};

/**
 * UI/UX constants
 */
export const UI_CONSTANTS = {
    // Default values
    DEFAULT_TEMPERATURE: 10,
    DEFAULT_WARMTH_ADJUSTMENT: 0,

    // Timing (milliseconds)
    SCREEN_TRANSITION_DELAY: 200,
    GEOLOCATION_TIMEOUT: 10000,       // 10 seconds
    GEOLOCATION_MAX_AGE: 300000,      // 5 minutes

    // Temperature slider bounds
    TEMP_SLIDER_MIN: -10,
    TEMP_SLIDER_MAX: 20,

    // Warmth adjustment slider
    WARMTH_SLIDER_MIN: -2,
    WARMTH_SLIDER_MAX: 2,
    WARMTH_SLIDER_STEP: 1,
    WARMTH_ADJUSTMENT_MULTIPLIER: 0.25
};

/**
 * Indoor "no heating / power cut" mode parameters
 */
export const INDOOR_MODE_CONSTANTS = {
    /**
     * SEDENTARY_CLO_BONUS: 0.15 CLO
     * Mathematical basis: ASHRAE/ISO met-rate tables put sitting quietly at
     * roughly 1.0 met, against the ~1.7-2.0 met (light walking/activity) the
     * base TEMP_REQUIREMENTS implicitly assume for outdoor dressing. A lower
     * metabolic rate needs more insulation to hold the same comfort level at
     * the same air temperature - 0.15 CLO is roughly one extra light layer.
     */
    SEDENTARY_CLO_BONUS: 0.15,

    // Manual slider bounds for an indoor temperature reading - realistic range
    // for an unheated/under-heated home rather than full outdoor extremes
    SLIDER_MIN: 0,
    SLIDER_MAX: 20,
    DEFAULT_TEMP: 12
};

/**
 * Relatable reference points for the indoor slider, since most people have
 * no thermometer and can't translate "13°C" into a felt sensation on their
 * own. Rendered as a static table (not a single line that changes under the
 * user) so every band stays visible at once; `min` is also used to highlight
 * whichever row matches the current slider value. Ordered highest-first.
 */
export const INDOOR_FEEL_HINTS = [
    { min: 18, range: '18°C+', text: 'Feels normal - a comfortably heated room' },
    { min: 15, range: '15-17°C', text: 'Feels mild - cardigan weather, heating just switched off' },
    { min: 11, range: '11-14°C', text: 'Feels chilly - a room with no heating on a cold day' },
    { min: 7, range: '7-10°C', text: 'Feels cold - an unheated spare room in winter' },
    { min: 3, range: '3-6°C', text: 'Feels very cold - a cold garage or porch' },
    { min: -Infinity, range: 'Below 3°C', text: 'Feels freezing - as cold as a fridge' }
];

/**
 * Non-clothing safety guidance for indoor mode, keyed by the same alert
 * severity the engine already produces (green/yellow/amber/red)
 */
export const INDOOR_SAFETY_TIPS = {
    green: {
        heading: 'Keeping your home comfortable',
        tips: [
            'Close curtains and doors at dusk to hold heat in.',
            'A draught excluder under doors makes a real difference for little effort.'
        ]
    },
    yellow: {
        heading: "Can't heat your home properly?",
        tips: [
            'Pick one room to keep warm and spend most of your time there with the door shut.',
            'Layer a blanket or throw over your usual clothing, especially over your legs.',
            'Hot drinks and warm food help - your body generates heat digesting food.',
            'Keep moving a little if you can - gentle activity helps you stay warm.'
        ]
    },
    amber: {
        heading: "It's getting seriously cold in here",
        tips: [
            'Stay in one warm room; block draughts under doors and at windows with towels or blankets.',
            'A hot water bottle or wheat bag helps a lot - never fill a bottle with boiling water.',
            'Check on elderly, disabled, or unwell neighbours and relatives - they are at higher risk.',
            "Watch for shivering that won't stop, confusion, or drowsiness - early signs of hypothermia."
        ]
    },
    red: {
        heading: 'This is a serious health risk indoors',
        tips: [
            'If you can get to a warmer space - a friend or relative, a council warm hub, a library - do.',
            "If you can't warm up, feel confused or very drowsy, or have stopped shivering, that can mean hypothermia - call 111, or 999 in an emergency.",
            'Check on elderly, disabled, or unwell neighbours and relatives urgently.'
        ]
    }
};

/**
 * Manual rain-level picker (for when the user sets temperature manually
 * instead of using the address/weather lookup - the only path that updates
 * state.weatherConditions.rain). Representative mm/h values chosen to sit
 * clearly within each WEATHER_CONSTANTS band.
 */
export const RAIN_LEVELS = {
    none: { value: 0, label: 'No rain' },
    light: { value: 1, label: 'Light rain' },
    moderate: { value: 5, label: 'Moderate rain' },
    heavy: { value: 15, label: 'Heavy rain' }
};

export const INDOOR_SAFETY_WARNING = "Never use a gas stove/oven, BBQ, or a petrol/diesel generator indoors for heat - they produce carbon monoxide, which can kill, and you can't see or smell it. If you're using candles for light, never leave them unattended.";

/**
 * Weather condition constants and thresholds
 */
export const WEATHER_CONSTANTS = {
    // Rain thresholds (mm/hour)
    LIGHT_RAIN_THRESHOLD: 0.1,
    MODERATE_RAIN_THRESHOLD: 2.5,
    HEAVY_RAIN_THRESHOLD: 10,

    // Wind thresholds (km/h)
    LIGHT_WIND_THRESHOLD: 20,
    MODERATE_WIND_THRESHOLD: 40,
    STRONG_WIND_THRESHOLD: 60,

    // WMO Weather Code ranges (https://open-meteo.com/en/docs)
    WEATHER_CODES: {
        CLEAR: [0, 1],
        CLOUDY: [2, 3],
        RAIN: [51, 53, 55, 61, 63, 65, 80, 81, 82],
        SNOW: [71, 73, 75, 77, 85, 86],
        FREEZING_RAIN: [56, 57, 66, 67]
    }
};
