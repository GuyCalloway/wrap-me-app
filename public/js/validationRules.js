/**
 * Validation rules module
 * Contains all validation logic for clothing combinations
 */

import { ORDERING_RULES, VALIDATION_CONSTANTS, TEMP_CONSTANTS, GENERATION_RULES, HEAVY_MID_LAYERS } from './config.js';

/**
 * Get maximum allowed CLO for mid-layers based on outer layer
 */
export function getMaxMidCLOForOuter(outerCLO, temp) {
    if (outerCLO === VALIDATION_CONSTANTS.OUTER_CLO_NONE) return Infinity;
    if (temp <= TEMP_CONSTANTS.FREEZING) return Infinity;
    if (outerCLO >= VALIDATION_CONSTANTS.OUTER_CLO_VERY_HEAVY) return Infinity;
    if (outerCLO >= VALIDATION_CONSTANTS.OUTER_CLO_HEAVY) return VALIDATION_CONSTANTS.MAX_MID_CLO_HEAVY_OUTER;
    return VALIDATION_CONSTANTS.MAX_MID_CLO_LIGHT_OUTER;
}

/**
 * Check if outer layer is inappropriate for temperature
 */
export function hasInappropriateOuterForTemp(outerItems, temp) {
    if (outerItems.length === 0) return { valid: true };

    for (const item of outerItems) {
        if (item.tempRestriction) {
            const { min, max } = item.tempRestriction;
            if ((min !== undefined && temp < min) || (max !== undefined && temp > max)) {
                return {
                    valid: false,
                    reason: `${item.name} not suitable for ${temp}°C (range: ${min ?? '-∞'} to ${max ?? '∞'}°C)`
                };
            }
        }
    }

    return { valid: true };
}

/**
 * Check for conflicting items that cannot be worn together
 */
export function hasConflictingItems(allCoreItems) {
    const conflicts = ORDERING_RULES.conflicts || [];

    for (const conflict of conflicts) {
        // Support both old format (item1, item2) and new format (items array)
        let conflictingItems = [];

        if (conflict.items && Array.isArray(conflict.items)) {
            // New array-based format: { items: ['jumper', 'thick-jumper'], reason: '...' }
            conflictingItems = conflict.items;
        } else if (conflict.item1 && conflict.item2) {
            // Old format: { item1: 'jumper', item2: 'thick-jumper', reason: '...' }
            conflictingItems = [conflict.item1, conflict.item2];
        }

        // Check if any combination of conflicting items appears together
        const presentItems = allCoreItems.filter(item => conflictingItems.includes(item.key));

        if (presentItems.length >= 2) {
            const itemNames = presentItems.map(i => i.name).join(' and ');
            return {
                valid: false,
                reason: `${itemNames} cannot be worn together: ${conflict.reason}`
            };
        }
    }

    return { valid: true };
}

/**
 * Check if items requiring companions have them
 */
export function hasRequiredCompanions(allCoreItems) {
    const rules = ORDERING_RULES.requiresCompanion || [];

    for (const rule of rules) {
        if (rule.mustHaveOtherInCategory) {
            const categoryItems = allCoreItems.filter(item => item.category === rule.category);
            const hasItem = categoryItems.some(item => item.key === rule.item);

            if (hasItem && categoryItems.length === 1) {
                return {
                    valid: false,
                    reason: rule.reason || `${rule.item} cannot be worn alone`
                };
            }
        }
    }

    return { valid: true };
}

/**
 * Check items requiring a companion in a DIFFERENT category (e.g. tank-top,
 * a mid-layer, requiring a long-sleeved base layer underneath)
 */
export function hasRequiredCrossCategoryCompanions(allCoreItems) {
    const rules = ORDERING_RULES.crossCategoryCompanion || [];

    for (const rule of rules) {
        const hasItem = allCoreItems.some(item => item.category === rule.itemCategory && item.key === rule.item);
        if (!hasItem) continue;

        const hasCompanion = allCoreItems.some(item => item.category === rule.requiresCategory && rule.anyOf.includes(item.key));
        if (!hasCompanion) {
            return {
                valid: false,
                reason: rule.reason || `${rule.item} requires a specific companion item`
            };
        }
    }

    return { valid: true };
}

/**
 * Check if items are in correct positions
 */
export function hasCorrectPositions(coreItems) {
    const positionRules = ORDERING_RULES.positionConstraints || [];

    for (const rule of positionRules) {
        // Filter to only items in the same category as the rule
        const categoryItems = coreItems.filter(item => item.category === rule.category);
        const itemIndex = categoryItems.findIndex(item => item.key === rule.item);

        if (itemIndex === -1) continue; // Item not present in this category

        // Use 'mustBe' property from config (values: 'first', 'last')
        if (rule.mustBe === 'last' && itemIndex !== categoryItems.length - 1) {
            return {
                valid: false,
                reason: `${rule.item} must be last in ${rule.category}`
            };
        }

        if (rule.mustBe === 'first' && itemIndex !== 0) {
            return {
                valid: false,
                reason: `${rule.item} must be first in ${rule.category}`
            };
        }
    }

    return { valid: true };
}

/**
 * Check for excluded items during generation
 */
export function hasExcludedItemsInGeneration(allCoreItems) {
    const excludedDuringGeneration = allCoreItems.filter(item => item.excludeFromGeneration);

    if (excludedDuringGeneration.length > 0) {
        return {
            valid: false,
            reason: `Contains items excluded from generation: ${excludedDuringGeneration.map(i => i.name).join(', ')}`
        };
    }

    return { valid: true };
}

/**
 * Validate base layer composition
 */
export function hasValidBaseLayers(baseItems, maxBaseLayers, temp) {
    const rules = ORDERING_RULES.baseLayerRules;

    if (baseItems.length > maxBaseLayers) {
        return { valid: false, reason: `Too many base layers (>${maxBaseLayers})` };
    }

    // In extreme cold (< 0°C), allow thermal combinations without t-shirt
    if (rules.multiLayerRequiresTShirt && baseItems.length >= 2 && temp >= TEMP_CONSTANTS.FREEZING) {
        const hasTShirt = baseItems.some(item => item.key === 't-shirt');
        if (!hasTShirt) {
            return { valid: false, reason: rules.reason };
        }
    }

    return { valid: true };
}

/**
 * Check for too many heavy mid-layers
 * Uses HEAVY_MID_LAYERS constant from config for maintainability
 */
export function hasTooManyHeavyMidLayers(midItems) {
    const heavyItems = midItems.filter(item => HEAVY_MID_LAYERS.includes(item.key));

    if (heavyItems.length > 1) {
        const heavyItemNames = heavyItems.map(i => i.name).join(', ');
        return {
            valid: false,
            reason: `Too many heavy mid-layers (${heavyItemNames})`
        };
    }

    return { valid: true };
}

/**
 * Check if accessories are coherent with the rest of the combination
 * Prevents counter-intuitive combinations (e.g., scarf or hat worn with
 * nothing but bare base layers) using ONE general, data-driven rule rather
 * than a hand-picked temperature cutoff per item.
 *
 * General rule (applies to every head/neck accessory): an accessory signals
 * "dressing for cold exposure", so it's only coherent if EITHER
 *   (a) the core actually has a mid or outer layer (real substance), OR
 *   (b) it's genuinely cold enough for THIS person that the zone's own
 *       computed requirement (already age/gender-adjusted, from the same
 *       requirements object driving the rest of the recommendation) says
 *       the zone needs more than zero insulation.
 * This means an elderly person's threshold is automatically different from
 * an adult's without anyone hand-coding a separate number per item.
 *
 * hands/feet accessories are exempt - cold hands/feet are an independent
 * physiological concern (people reasonably wear gloves with just a t-shirt),
 * not tied to how substantial the core layering looks.
 *
 * ORDERING_RULES.accessoryPrerequisites is kept only for items that need to
 * be STRICTER than this general default (e.g. balaclava, an extreme item
 * that shouldn't follow the same bar as an ordinary hat or scarf).
 */
export function hasAccessoryPrerequisites(allItems, temp, requirements = null) {
    const hasOuter = allItems.some(item => item.category === 'outer');
    const hasMid = allItems.some(item => item.category === 'mid');
    const hasSubstantialCore = hasOuter || hasMid;

    const coherenceGatedZones = ['head', 'neck'];
    const accessories = allItems.filter(item => item.zone && coherenceGatedZones.includes(item.zone));
    const overrides = ORDERING_RULES.accessoryPrerequisites || [];

    for (const accessory of accessories) {
        const override = overrides.find(o => o.item === accessory.key);

        if (override) {
            const overrideResult = checkOverridePrerequisite(override, hasOuter, hasMid, temp);
            if (!overrideResult.valid) return overrideResult;
            continue; // Override fully replaces the general rule for this item
        }

        if (hasSubstantialCore) continue;

        const zoneRequirement = requirements?.[accessory.zone];
        const zoneGenuinelyNeeded = zoneRequirement ? zoneRequirement.min > 0 : false;
        if (zoneGenuinelyNeeded) continue;

        return {
            valid: false,
            reason: `${accessory.name} paired with only bare base layers reads as inconsistent - either add a layer or it isn't cold enough (for this profile) to need one`
        };
    }

    return { valid: true };
}

/**
 * Evaluates a stricter, item-specific override from ORDERING_RULES.accessoryPrerequisites
 */
function checkOverridePrerequisite(override, hasOuter, hasMid, temp) {
    const { requires, reason } = override;

    if (requires.anyOf) {
        const satisfied = requires.anyOf.some(condition => {
            if (condition.hasOuter === true && hasOuter) return true;
            if (condition.hasMid === true && hasMid) return true;
            if (condition.temp) {
                const { min, max } = condition.temp;
                return (min === undefined || temp >= min) && (max === undefined || temp <= max);
            }
            return false;
        });
        if (!satisfied) return { valid: false, reason };
    }

    if (requires.hasOuter === true && !hasOuter) {
        return { valid: false, reason };
    }

    return { valid: true };
}

/**
 * Apply early validation rules during generation
 * Used to filter out combinations that would be rejected during full validation
 * Returns { valid: boolean, reason?: string }
 */
export function applyEarlyValidation(currentItems, temp) {
    const earlyRules = GENERATION_RULES.earlyValidation;
    if (!earlyRules) return { valid: true };

    const outerItems = currentItems.filter(i => i.category === 'outer');
    const midItems = currentItems.filter(i => i.category === 'mid');
    const midCLO = midItems.reduce((sum, i) => sum + i.clo, 0);
    const outerCLO = outerItems.reduce((sum, i) => sum + i.clo, 0);

    // Check for conflicting items (always apply)
    const conflictCheck = hasConflictingItems(currentItems);
    if (!conflictCheck.valid) {
        return conflictCheck;
    }

    // Check coldWeatherOuter rule
    const coldRule = earlyRules.coldWeatherOuter;
    if (coldRule && coldRule.enabled && temp < coldRule.tempThreshold) {
        if (outerCLO === 0) {
            const threshold = VALIDATION_CONSTANTS.BASE_MID_THRESHOLD_WITHOUT_OUTER +
                            (TEMP_CONSTANTS.COLD - temp) * VALIDATION_CONSTANTS.MID_THRESHOLD_TEMP_SCALING;
            if (midCLO > threshold) {
                return { valid: false, reason: coldRule.reason };
            }
        }
    }

    // Check midOuterBalance rule
    const balanceRule = earlyRules.midOuterBalance;
    if (balanceRule && balanceRule.enabled && temp < balanceRule.tempThreshold) {
        if (outerCLO > 0) {
            const maxMidCLO = getMaxMidCLOForOuter(outerCLO, temp);
            if (midCLO > maxMidCLO) {
                return { valid: false, reason: balanceRule.reason };
            }
        }
    }

    return { valid: true };
}
