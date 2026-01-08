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
        'long-sleeve-top': {
            clo: 0.25,
            name: 'Long-sleeve top',
            file: 'base/long-sleeve-top.png',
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
            tempRestriction: { max: 15 }  // Too warm above 15°C
        },
        'pyjama-bottoms': {
            clo: 0.3,
            name: 'Pyjama bottoms',
            file: 'base/pyjama-bottoms.png',
            category: 'base',
            zone: 'core',
            tempRestriction: { max: 0 }  // Only suggest below 0°C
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
            tempRestriction: { min: 5 },  // Only for milder weather
            ageRestriction: { min: 65, gender: 'male' }  // 65+ males only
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
            windproof: true  // Light wind protection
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
        'tweed-jacket': {
            clo: 0.35,
            name: 'Tweed jacket',
            file: 'outer/tweed-jacket.svg',
            category: 'outer',
            zone: 'core',
            tempRestriction: { min: 5, max: 18 },  // Mild weather jacket
            ageRestriction: { min: 65, gender: 'male' },  // 65+ males only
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
            generationRestriction: { min: 15 }  // Only generate as primary suggestion above 15°C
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
            file: 'accessories/head-scarf.png',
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
            tempRestriction: { max: 3 }  // Only suggest at 3°C and below
        },
        'thermal-socks': {
            clo: 0.06,
            name: 'Thermal socks',
            file: 'accessories/thermal-socks.png',
            category: 'accessory',
            zone: 'feet',
            tempRestriction: { max: 3 }  // Only suggest at 3°C and below
        },
        'double-socks': {
            clo: 0.05,
            name: 'Double up on socks!',
            file: 'accessories/thick-socks.png',
            category: 'accessory',
            zone: 'feet',
            tempRestriction: { max: 3 }  // Only suggest at 3°C and below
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
        female: { core: 0.15 },  // Women feel cold ~3°C warmer
        male: { core: 0.0 }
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
    layeringGap: 25,          // Penalty for skipping a layer category (e.g., BASE + OUTER)
    noBaseLayer: 20           // Penalty for missing base foundation
};

// Common item frequency (likelihood of items being in people's homes)
export const ITEM_FREQUENCY = {
    // More common = higher score (t-shirt prioritized as most common base layer)
    // Lower values = less common = higher penalty = deprioritized
    't-shirt': 1.5,              // Most common and preferred base layer
    'vest': 0.3,                 // Uncommon - deprioritize complex layering
    'long-sleeve-top': 0.7,      // Moderately common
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
        'thick-shirt',   // Only as substitute for thermal-top, long-sleeve-top, or jumper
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
    }
};

// ===================================
// PHASE 3: SUBSTITUTION RULES
// ===================================
// Data-driven substitution relationships
export const SUBSTITUTION_RULES = {
    // Base layer substitutions
    't-shirt': {
        canSubstituteWith: ['long-sleeve-top'],
        reason: 'Alternative base layer with similar warmth'
    },

    'long-sleeve-top': {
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
        reason: 'Thick shirt is a substitution target only (for thermal-top, long-sleeve-top, jumper)'
    },

    'cardigan': {
        canSubstituteWith: ['jumper'],
        ifLastLayer: ['fleece', 'thick-jumper'],
        reason: 'Can swap with other light mid-layers'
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
        canSubstituteWith: ['coat'],
        reason: 'Lighter outer layer alternative'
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
    FLOOR: -5
};

/**
 * Engine calculation parameters
 */
export const ENGINE_CONSTANTS = {
    // Combination generation limits
    MAX_COMBINATIONS_DEFAULT: 50,
    MAX_CORE_COMBOS_TO_PROCESS: 20,
    TOP_COMBINATIONS_LIMIT: 30,
    MAX_ACCESSORY_OPTIONS: 3,

    // Layer limits
    MAX_BASE_LAYERS_DEFAULT: 2,
    MAX_BASE_LAYERS_SUBZERO: 3,
    MAX_BASE_LAYERS_VULNERABLE_COLD: 3,
    MAX_MID_LAYERS: 2,
    MAX_OUTER_LAYERS: 1,

    // CLO calculation factors
    CLO_MAX_OVERSHOOT_FACTOR: 1.3,  // Allow 30% over max CLO
    CLO_EXCEEDED_THRESHOLD_FACTOR: 1.5,
    ACCEPTABLE_CLO_MIN_FACTOR: 0.9,
    ACCEPTABLE_CLO_MAX_FACTOR: 1.3,

    // Priority scoring
    PRIORITY_PENALTY_BASELINE: 10,
    PRIORITY_PENALTY_SCALE: 0.01,

    // Cold weather generation
    COLD_WEATHER_OUTER_LAYER_BONUS: -50,  // Score bonus for outer layers in cold weather (< 5°C)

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
 * Rebalancing parameters for item substitution
 */
export const REBALANCING_CONSTANTS = {
    // Core CLO thresholds
    CORE_CLOSE_TO_MAX_FACTOR: 0.05,
    CORE_OVERSHOOT_FACTOR: 1.1,

    // Coat substitution thresholds
    COAT_UPGRADE_CLO_THRESHOLD: 0.15,
    HEAVY_COAT_CLO_MINIMUM: 0.45,
    COAT_DOWNGRADE_CLO_THRESHOLD: 0.15,

    // Accessory contribution to warmth
    ACCESSORY_CORE_WARMTH_CONTRIBUTION: 0.3,

    // Rebalancing tolerance
    REBALANCING_THRESHOLD: 0.20  // ±0.20 CLO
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
    TEMP_SLIDER_MIN: -15,
    TEMP_SLIDER_MAX: 20,

    // Warmth adjustment slider
    WARMTH_SLIDER_MIN: -2,
    WARMTH_SLIDER_MAX: 2,
    WARMTH_SLIDER_STEP: 1,
    WARMTH_ADJUSTMENT_MULTIPLIER: 0.25
};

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
