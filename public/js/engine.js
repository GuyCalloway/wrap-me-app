/**
 * WrapMeApp - Calculation Engine v1.9.0
 * Warmth calculation guided by CLO values (approximate)
 *
 * v1.9.0: SMOOTH TEMPERATURE REQUIREMENTS - Linear interpolation for CLO requirements
 *         COMPLETE FIX: -15°C and -1°C now generate different recommendations
 *         Temperature requirements scale smoothly across all temperatures
 * v1.8.6: Fixed Rule 4 bug - changed from outerCLO < 0.37 to outerCLO === 0 (allow light jackets)
 *         Resolved 0-1°C recommendation failures
 * v1.8.5: SMOOTH TEMPERATURE SCALING - Replaced hard thresholds with linear interpolation
 *         Fixed temperature discontinuity bug in validation rules
 *         Comprehensive test suite (23 tests, 100% pass) + full documentation
 * v1.8.4: Temperature-dependent mid-layer limits - allow more layers in severe cold (<0°C)
 * v1.8.3: Fixed validation - allow mid-layer only combinations at 5°C+
 * v1.8.2: Removed overly strict winter coat validation (allow heavy layering in severe cold)
 * v1.8.1: Fixed unrealistic CLO requirements for cold weather
 * v1.8.0: T-shirt foundation layering system (t-shirt + thermal combinations)
 * v1.6.0: Auto-rebalancing after substitutions, simple math operations
 */

import {
    CLOTHING_ITEMS,
    GENERATION_RULES,
    ORDERING_RULES,
    SUBSTITUTION_RULES,
    ENGINE_CONSTANTS,
    TEMP_CONSTANTS,
    REBALANCING_CONSTANTS,
    VALIDATION_CONSTANTS,
    WEATHER_CONSTANTS,
    AGE_MAPPINGS,
    ACCESSORY_ZONE_CONTRIBUTIONS,
    INDOOR_MODE_CONSTANTS
} from './config.js';
import { getAdjustedRequirements } from './temperatureUtils.js';
import {
    getMaxMidCLOForOuter,
    hasInappropriateOuterForTemp,
    hasConflictingItems,
    hasRequiredCompanions,
    hasRequiredCrossCategoryCompanions,
    hasCorrectPositions,
    hasExcludedItemsInGeneration,
    hasValidBaseLayers,
    hasTooManyHeavyMidLayers,
    applyEarlyValidation,
    hasAccessoryPrerequisites
} from './validationRules.js';
import {
    calculatePracticalityScore,
    selectDiverseCombinations,
    countCommonItems,
    normalizePracticalityScore,
    normalizeWeatherScore
} from './scoringUtils.js';
import {
    getMaxBaseLayers,
    prioritizeOuterLayers,
    calculateColdWeatherBonus,
    calculateCombinationScore
} from './generationHelpers.js';


/**
 * Get all clothing items as flat array
 * Filters items based on temperature restrictions and generation rules
 * @param {number} temp - Temperature in Celsius
 * @param {boolean} includeExcluded - If true, includes items excluded from generation (for substitution)
 * @param {string} ageCategory - Age category for age restrictions
 * @param {string} gender - Gender for age restrictions
 */
function getAllItems(temp = TEMP_CONSTANTS.DEFAULT_TEMP, includeExcluded = false, ageCategory = 'adult', gender = 'male') {
    const items = [];
    const excluded = [];

    // Convert age category to numeric age for comparison (use centralized constants)
    const numericAge = AGE_MAPPINGS[ageCategory] || 35;

    for (const zone in CLOTHING_ITEMS) {
        for (const key in CLOTHING_ITEMS[zone]) {
            const item = { key, ...CLOTHING_ITEMS[zone][key] };

            // PHASE 1: GENERATION RULES - Exclude substitution-only items
            if (!includeExcluded && GENERATION_RULES.excludeFromGeneration.includes(key)) {
                excluded.push(key);
                continue;
            }

            // Check age restrictions (only apply during generation, not substitution)
            if (!includeExcluded && item.ageRestriction) {
                // Check minimum age
                if (item.ageRestriction.min !== undefined && numericAge < item.ageRestriction.min) {
                    continue; // Skip if too young
                }
                // Check maximum age
                if (item.ageRestriction.max !== undefined && numericAge > item.ageRestriction.max) {
                    continue; // Skip if too old
                }
                // Check gender restriction
                if (item.ageRestriction.gender !== undefined && gender !== item.ageRestriction.gender) {
                    continue; // Skip if wrong gender
                }
            }

            // Apply age/gender recommendation rules (only during generation)
            if (!includeExcluded) {
                const ageGenderRules = ORDERING_RULES.ageGenderRules || [];
                let suppressedByRule = false;
                for (const rule of ageGenderRules) {
                    const { condition, suppress } = rule;
                    if (!suppress || !suppress.includes(key)) continue;

                    // Check age category condition
                    const ageMatches = !condition.ageCategories ||
                        condition.ageCategories.includes(ageCategory);
                    // Check gender condition (optional)
                    const genderMatches = !condition.gender ||
                        condition.gender === gender;
                    // Check temperature condition (optional)
                    // tempMin: rule applies only when temp >= this value
                    // tempMax: rule applies only when temp <= this value
                    const tempMatches =
                        (condition.tempMin === undefined || temp >= condition.tempMin) &&
                        (condition.tempMax === undefined || temp <= condition.tempMax);

                    if (ageMatches && genderMatches && tempMatches) {
                        suppressedByRule = true;
                        break;
                    }
                }
                if (suppressedByRule) continue;
            }

            // Check generation-only temperature restrictions (only apply during generation, not substitution)
            if (!includeExcluded && item.generationRestriction) {
                if (item.generationRestriction.max !== undefined && temp > item.generationRestriction.max) {
                    continue; // Skip during generation if temp is above max
                }
                if (item.generationRestriction.min !== undefined && temp < item.generationRestriction.min) {
                    continue; // Skip during generation if temp is below min
                }
            }

            // Check temperature restrictions (apply to both generation and substitution)
            if (item.tempRestriction) {
                if (item.tempRestriction.max !== undefined && temp > item.tempRestriction.max) {
                    continue; // Skip this item if temp is above max
                }
                if (item.tempRestriction.min !== undefined && temp < item.tempRestriction.min) {
                    continue; // Skip this item if temp is below min
                }
            }

            items.push(item);
        }
    }

    return items;
}

/**
 * Find all combinations that meet CLO requirements
 * Uses dynamic programming / knapsack approach
 */
export function findCombinations(requirements, maxCombinations = ENGINE_CONSTANTS.MAX_COMBINATIONS_DEFAULT, temp = TEMP_CONSTANTS.DEFAULT_TEMP, ageCategory = 'adult', gender = 'male', weatherConditions = null) {
    const allItems = getAllItems(temp, false, ageCategory, gender);
    const combinations = [];

    // Separate items by zone
    const itemsByZone = {
        core: allItems.filter(item => item.zone === 'core'),
        head: allItems.filter(item => item.zone === 'head'),
        hands: allItems.filter(item => item.zone === 'hands'),
        neck: allItems.filter(item => item.zone === 'neck'),
        feet: allItems.filter(item => item.zone === 'feet')
    };

    // Generate combinations for each zone
    const coreCombos = generateZoneCombinations(itemsByZone.core, requirements.core, temp, ageCategory, weatherConditions);
    const headCombos = generateZoneCombinations(itemsByZone.head, requirements.head, temp, ageCategory);
    const handsCombos = generateZoneCombinations(itemsByZone.hands, requirements.hands, temp, ageCategory);
    const neckCombos = generateZoneCombinations(itemsByZone.neck, requirements.neck, temp, ageCategory);
    const feetCombos = generateZoneCombinations(itemsByZone.feet, requirements.feet, temp, ageCategory);

    // Combine all zones
    // Accessories are optional - ensure at least one option per zone (empty if no requirement)
    const headOptions = headCombos.length > 0 ? headCombos.slice(0, ENGINE_CONSTANTS.MAX_ACCESSORY_OPTIONS) : [{ items: [], clo: 0 }];
    const handsOptions = handsCombos.length > 0 ? handsCombos.slice(0, ENGINE_CONSTANTS.MAX_ACCESSORY_OPTIONS) : [{ items: [], clo: 0 }];
    const neckOptions = neckCombos.length > 0 ? neckCombos.slice(0, ENGINE_CONSTANTS.MAX_ACCESSORY_OPTIONS) : [{ items: [], clo: 0 }];
    const feetOptions = feetCombos.length > 0 ? feetCombos.slice(0, ENGINE_CONSTANTS.MAX_ACCESSORY_OPTIONS) : [{ items: [], clo: 0 }];

    for (const core of coreCombos.slice(0, ENGINE_CONSTANTS.MAX_CORE_COMBOS_TO_PROCESS)) {  // Limit to top core combinations
        for (const head of headOptions) {
            for (const hands of handsOptions) {
                for (const neck of neckOptions) {
                    for (const feet of feetOptions) {
                        const combo = {
                            core: core.items,
                            head: head.items,
                            hands: hands.items,
                            neck: neck.items,
                            feet: feet.items,
                            totalCLO: core.clo + head.clo + hands.clo + neck.clo + feet.clo,
                            coreCLO: core.clo,
                            meetsRequirements: true
                        };

                        combinations.push(combo);

                        if (combinations.length >= maxCombinations) {
                            return combinations;
                        }
                    }
                }
            }
        }
    }

    return combinations;
}

/**
 * Generate combinations for a single zone
 * For core zone: Build from t-shirt as foundation, allow layering thermals on top
 * Allow up to 3 base layers for vulnerable populations in extreme cold
 */
function generateZoneCombinations(items, requirement, temp = TEMP_CONSTANTS.DEFAULT_TEMP, ageCategory = 'adult', weatherConditions = null) {
    const combinations = [];
    const { min, max, optimal } = requirement;

    // Determine max base layers based on temperature and age
    const maxBaseLayers = getMaxBaseLayers(temp, ageCategory);

    // If no requirement (min = max = 0), return the empty combination - plus
    // any items explicitly flagged to offer themselves regardless of CLO need
    // (e.g. 'cap', which exists for sun/light coverage, not insulation - it
    // would never win a CLO-fit contest against "nothing" since adding any
    // CLO at all can only be a worse fit than an optimal of exactly 0). These
    // bypass the zone's normal CLO-driven generation entirely: they're offered
    // as alternatives for diverse-combination selection to surface, not as a
    // forced addition to every recommendation.
    if (max === 0) {
        const bypassItems = items.filter(item => item.offersWhenNoRequirement);
        return [
            { items: [], clo: 0 },
            ...bypassItems.map(item => ({ items: [item], clo: item.clo }))
        ];
    }

    // Group items by category for core zone
    const itemsByCategory = {};
    for (const item of items) {
        const cat = item.category || 'other';
        if (!itemsByCategory[cat]) itemsByCategory[cat] = [];
        itemsByCategory[cat].push(item);
    }

    // For core zone: enforce smart layering constraints during generation
    const isCore = items.some(item => item.zone === 'core');

    // For accessory zones: limit to 1 item per zone
    const isAccessory = items.some(item => item.category === 'accessory');

    // In cold weather (< 5°C), prioritize outer layers in generation
    items = prioritizeOuterLayers(items, temp, isCore);

    // Generate all possible combinations using recursive approach
    function recurse(index, currentItems, currentCLO) {
    // Smart constraints during generation
        if (isCore) {
            const baseItems = currentItems.filter(i => i.category === 'base');
            const baseCount = baseItems.length;
            const midCount = currentItems.filter(i => i.category === 'mid').length;
            const outerCount = currentItems.filter(i => i.category === 'outer').length;

            // NEW LAYERING RULES:
            // - Can have up to 2-3 base layers depending on vulnerability and temperature
            // - If 2+ base layers, must include t-shirt as foundation
            // - max 2 mid, max 1 outer
            if (baseCount > maxBaseLayers || midCount > ENGINE_CONSTANTS.MAX_MID_LAYERS || outerCount > ENGINE_CONSTANTS.MAX_OUTER_LAYERS) {
                return; // Skip this branch
            }

            // If we have 2+ base layers, one MUST be t-shirt (except in extreme cold)
            // In extreme cold (< 0°C), allow thermal-top + thermal-leggings without t-shirt
            if (baseCount >= 2 && temp >= TEMP_CONSTANTS.SUBZERO) {
                const hasTShirt = baseItems.some(item => item.key === 't-shirt');
                if (!hasTShirt) {
                    return; // Skip - must have t-shirt as foundation (above 0°C)
                }
            }
        }

        // Check if current combination is valid FIRST (before limiting recursion)
        // Use acceptance factors to allow some flexibility (e.g., 0.9x min to 1.3x max)
        if (currentCLO >= min * ENGINE_CONSTANTS.ACCEPTABLE_CLO_MIN_FACTOR &&
            currentCLO <= max * ENGINE_CONSTANTS.CLO_MAX_OVERSHOOT_FACTOR) {
            // PHASE 1: Apply early validation rules (config-driven)
            // Don't generate combinations that would be rejected during full validation
            if (isCore) {
                const earlyValidation = applyEarlyValidation(currentItems, temp);
                if (!earlyValidation.valid) {
                    return; // Skip - would be rejected during full validation
                }
            }

            // PHASE 1 COMPANION CHECK: Don't generate combinations that violate companion requirements
            // This prevents generating invalid combinations that will just be rejected later
            let hasCompanionViolation = false;

            if (isCore) {
                for (const rule of ORDERING_RULES.requiresCompanion) {
                    if (rule.mustHaveOtherInCategory) {
                        const categoryItems = currentItems.filter(item => item.category === rule.category);
                        const hasItem = categoryItems.some(item => item.key === rule.item);

                        // If this item appears and is the ONLY item in its category, skip this combination
                        if (hasItem && categoryItems.length === 1) {
                            hasCompanionViolation = true;
                            break;
                        }
                    }
                }
            }

            if (!hasCompanionViolation) {
                // Calculate scoring components
                const avgPriority = currentItems.reduce((sum, item) => sum + (item.priority ?? ENGINE_CONSTANTS.PRIORITY_PENALTY_BASELINE), 0) / Math.max(currentItems.length, 1);
                const priorityPenalty = (ENGINE_CONSTANTS.PRIORITY_PENALTY_BASELINE - avgPriority) * ENGINE_CONSTANTS.PRIORITY_PENALTY_SCALE;
                const outerLayerBonus = calculateColdWeatherBonus(currentItems, temp, isCore);

                // Calculate age priority bonus (lower score = better)
                const agePriorityBonus = currentItems.reduce((sum, item) => {
                    if (item.agePriority && item.agePriority.ageCategory === ageCategory) {
                        return sum + (item.agePriority.priorityBonus || 0);
                    }
                    return sum;
                }, 0);

                // Rain protection bonus during generation (ensures waterproof items enter candidate pool)
                // Three tiers matching calculateWeatherScore below: light rain only needs water
                // resistance, moderate/heavy rain specifically rewards full waterproofing
                let rainBonus = 0;
                if (isCore && weatherConditions) {
                    const actualRain = weatherConditions.rain || weatherConditions.precipitation || 0;
                    if (actualRain >= WEATHER_CONSTANTS.LIGHT_RAIN_THRESHOLD) {
                        const hasWaterproof = currentItems.some(i => i.waterproof);
                        const hasWaterResistant = currentItems.some(i => i.waterResistant || i.waterproof);
                        if (actualRain >= WEATHER_CONSTANTS.HEAVY_RAIN_THRESHOLD) {
                            if (hasWaterproof) rainBonus = -50;
                            else if (hasWaterResistant) rainBonus = -10;
                        } else if (actualRain >= WEATHER_CONSTANTS.MODERATE_RAIN_THRESHOLD) {
                            if (hasWaterproof) rainBonus = -40;
                            else if (hasWaterResistant) rainBonus = -15;
                        } else {
                            if (hasWaterResistant) rainBonus = -20;
                        }
                    } else if (currentItems.some(i => i.rainGear)) {
                        // Not raining - rain-specific gear (raincoat, light-raincoat) offers
                        // no benefit here, so it should lose to a general jacket/coat of
                        // similar warmth rather than get recommended just because its CLO
                        // happens to fit (see DRY_WEATHER_RAIN_GEAR_PENALTY)
                        rainBonus = ENGINE_CONSTANTS.DRY_WEATHER_RAIN_GEAR_PENALTY;
                    }
                }

                const score = calculateCombinationScore(currentCLO, optimal, currentItems, priorityPenalty, outerLayerBonus) + agePriorityBonus + rainBonus;

                combinations.push({
                    items: [...currentItems],
                    clo: currentCLO,
                    score
                });
            }
        }

        // Accessories: limit to 1 item total (since each zone is separate: head, hands, neck, feet)
        // Each zone generates separately, so we limit each zone to max 1 item
        // Check this AFTER validating current combo so single items get added
        if (isAccessory && currentItems.length >= 1) {
            return; // Skip this branch - already have one item in this accessory zone
        }

        // Stop if exceeded max significantly or reached end
        if (currentCLO > max * ENGINE_CONSTANTS.CLO_EXCEEDED_THRESHOLD_FACTOR || index >= items.length) {
            return;
        }

        // Try adding next item
        for (let i = index; i < items.length; i++) {
            const nextItem = items[i];

            // Additional constraint: don't add another item of same category if already at limit
            if (isCore) {
                const baseItems = currentItems.filter(it => it.category === 'base');
                const baseCount = baseItems.length;
                const midCount = currentItems.filter(it => it.category === 'mid').length;
                const outerCount = currentItems.filter(it => it.category === 'outer').length;

                // Allow up to 2-3 base layers depending on vulnerability and temperature
                if (nextItem.category === 'base' && baseCount >= maxBaseLayers) continue;

                // If adding second base layer, ensure we already have t-shirt OR we're adding t-shirt
                // Exception: extreme cold (< 0°C) allows thermal combinations without t-shirt
                if (nextItem.category === 'base' && baseCount === 1 && temp >= TEMP_CONSTANTS.SUBZERO) {
                    const hasTShirt = baseItems.some(it => it.key === 't-shirt');
                    const addingTShirt = nextItem.key === 't-shirt';
                    if (!hasTShirt && !addingTShirt) continue; // Skip - need t-shirt as foundation (above 0°C)
                }

                if (nextItem.category === 'mid' && midCount >= ENGINE_CONSTANTS.MAX_MID_LAYERS) continue;
                if (nextItem.category === 'outer' && outerCount >= ENGINE_CONSTANTS.MAX_OUTER_LAYERS) continue;
            }

            recurse(i + 1, [...currentItems, nextItem], currentCLO + nextItem.clo);
        }
    }

    // Start recursion
    recurse(0, [], 0);

    // Debug logging removed for production

    // Sort by score (closest to optimal)
    combinations.sort((a, b) => a.score - b.score);

    // Return top combinations
    return combinations.slice(0, ENGINE_CONSTANTS.TOP_COMBINATIONS_LIMIT);
}

// ===================================
// MAIN VALIDATION FUNCTION
// ===================================

/**
 * Validate combination for practical wearability
 * Returns true if valid, false if not (or {isValid, reason} if debug=true)
 * PHASE 2: Uses ORDERING_RULES for data-driven validation
 */
export function isValidCombination(combination, debug = false, temp = TEMP_CONSTANTS.DEFAULT_TEMP, ageCategory = 'adult', requirements = null) {
    const reject = (reason) => debug ? { isValid: false, reason } : false;
    const accept = () => debug ? { isValid: true } : true;

    // An empty core is never a realistic recommendation, however well it
    // scores or however "diverse" it looks against other combinations - this
    // can otherwise slip through at mild temperatures combined with an
    // aggressive "fewer layers" warmth calibration, where 0 CLO can satisfy
    // the acceptance window even after the optimal-CLO floor is applied
    if (combination.core.length === 0) {
        return reject('Must wear at least one core layer - an empty core is never a realistic recommendation');
    }

    // Extract items by category
    const baseItems = combination.core.filter(item => item.category === 'base');
    const midItems = combination.core.filter(item => item.category === 'mid');
    const outerItems = combination.core.filter(item => item.category === 'outer');

    // A mid/outer item with no base layer underneath (e.g. "just a raincoat",
    // nothing else) is just as unrealistic as an empty core - nobody wears a
    // coat with literally nothing on underneath. This was previously only a
    // soft practicality-score penalty (noBaseLayer), which meant it could
    // still win on score, or get surfaced by diversity selection, exactly
    // like the empty-core case before that was hardened.
    //
    // This must specifically be a TORSO base layer, not just any base-category
    // item: thermal-leggings/pyjama-bottoms are leg-only (bodyPart: 'legs'),
    // so "Thermal leggings + Coat" or even "Thermal leggings" alone used to
    // pass this check while leaving the torso completely bare underneath.
    const torsoBaseItems = baseItems.filter(item => item.bodyPart !== 'legs');
    if (torsoBaseItems.length === 0) {
        return reject('Must have a torso base layer (e.g. a t-shirt) - leg-only base layers like thermal leggings leave the torso bare underneath');
    }

    // Calculate CLO values
    const midCLO = midItems.reduce((sum, item) => sum + item.clo, 0);
    const outerCLO = outerItems.reduce((sum, item) => sum + item.clo, 0);

    // Determine max base layers from ORDERING_RULES
    // Sub-zero temps: allow 3 layers for everyone
    // 0-5°C: allow 3 layers for vulnerable populations
    // Above 5°C: max 2 layers
    const isVulnerable = ['elderly', 'very-elderly', 'infant', 'child'].includes(ageCategory);
    const isSubZero = temp < TEMP_CONSTANTS.SUBZERO;
    const maxBaseLayers = isSubZero ? ENGINE_CONSTANTS.MAX_BASE_LAYERS_SUBZERO : (isVulnerable && temp <= TEMP_CONSTANTS.COLD)
        ? ENGINE_CONSTANTS.MAX_BASE_LAYERS_VULNERABLE_COLD
        : ORDERING_RULES.baseLayerRules.maxLayers;

    // PHASE 2: ORDERING RULES validations

    // Validate layer counts
    if (outerItems.length > ENGINE_CONSTANTS.MAX_OUTER_LAYERS) return reject('Multiple outer layers');
    if (midItems.length > ENGINE_CONSTANTS.MAX_MID_LAYERS) return reject('Too many mid-layers (>2)');

    // Check for excluded items in generation
    const excludedCheck = hasExcludedItemsInGeneration(combination.core);
    if (!excludedCheck.valid) return reject(excludedCheck.reason);

    // Check outer layer appropriateness for temperature
    const outerTempCheck = hasInappropriateOuterForTemp(outerItems, temp);
    if (!outerTempCheck.valid) return reject(outerTempCheck.reason);

    // Validate base layers
    const baseValidation = hasValidBaseLayers(baseItems, maxBaseLayers, temp);
    if (!baseValidation.valid) return reject(baseValidation.reason);

    // Check required companions (e.g., vest needs companion base layer)
    const companionCheck = hasRequiredCompanions(combination.core);
    if (!companionCheck.valid) return reject(companionCheck.reason);

    // Check cross-category companions (e.g., tank-top needs a long-sleeved base layer)
    const crossCategoryCompanionCheck = hasRequiredCrossCategoryCompanions(combination.core);
    if (!crossCategoryCompanionCheck.valid) return reject(crossCategoryCompanionCheck.reason);

    // Check for conflicting items (e.g., jumper + thick-jumper)
    const conflictCheck = hasConflictingItems(combination.core);
    if (!conflictCheck.valid) return reject(conflictCheck.reason);

    // Check position constraints (e.g., fleece must be last)
    const positionCheck = hasCorrectPositions(combination.core);
    if (!positionCheck.valid) return reject(positionCheck.reason);

    // Check for too many heavy mid-layers (practical constraint)
    const heavyMidCheck = hasTooManyHeavyMidLayers(midItems);
    if (!heavyMidCheck.valid) return reject(heavyMidCheck.reason);

    // Validate outer + mid layer combinations
    const maxMidCLO = getMaxMidCLOForOuter(outerCLO, temp);
    if (midCLO > maxMidCLO) {
        return reject('Excessive mid-layers for outer layer');
    }

    // Check for heavy mids without outer in cold weather (config-driven)
    if (temp < TEMP_CONSTANTS.COLD && outerCLO === 0) {
        const threshold = VALIDATION_CONSTANTS.BASE_MID_THRESHOLD_WITHOUT_OUTER +
                        (TEMP_CONSTANTS.COLD - temp) * VALIDATION_CONSTANTS.MID_THRESHOLD_TEMP_SCALING;
        if (midCLO > threshold) {
            return reject('Heavy mid-layers need outer layer in cold weather');
        }
    }

    // Don't stack 3+ mid layers with outer (unless all light)
    if (midItems.length >= 3 && outerItems.length >= ENGINE_CONSTANTS.MAX_OUTER_LAYERS) {
        const allLightMids = midItems.every(item => item.clo <= VALIDATION_CONSTANTS.LIGHT_MID_LAYER_CLO_MAX);
        if (!allLightMids) {
            return reject('Too many mid-layers with outer (bulky)');
        }
    }

    // Check accessory prerequisites (e.g., scarf requires outer layer or cold weather)
    const allItems = [
        ...combination.core,
        ...combination.head,
        ...combination.hands,
        ...combination.neck,
        ...combination.feet
    ];
    const accessoryCheck = hasAccessoryPrerequisites(allItems, temp, requirements);
    if (!accessoryCheck.valid) return reject(accessoryCheck.reason);

    return accept();
}


/**
 * Calculate weather appropriateness score for a combination
 * Lower score = better match for weather conditions
 * @param {Object} combo - Clothing combination
 * @param {Object} weatherConditions - Weather data (rain, wind, etc.)
 * @returns {Object} { score: number, warnings: string[] }
 */
function calculateWeatherScore(combo, weatherConditions) {
    if (!weatherConditions) {
        return { score: 0, warnings: [] };
    }

    let score = 0;
    const warnings = [];
    const { rain, precipitation, windSpeed, windGusts } = weatherConditions;
    const actualRain = rain || precipitation || 0;
    const actualWind = Math.max(windSpeed, windGusts) || 0;

    // Check rain protection - three tiers (UK Met Office-style mm/h bands):
    // light rain only needs water resistance, moderate rain needs genuine
    // waterproofing (not just resistance), heavy rain makes that essential
    // and adds a practical tip since a coat alone may not be enough
    if (actualRain >= WEATHER_CONSTANTS.LIGHT_RAIN_THRESHOLD) {
        const hasWaterResistant = combo.core.some(item => item.waterResistant || item.waterproof);
        const hasWaterproof = combo.core.some(item => item.waterproof);

        if (actualRain >= WEATHER_CONSTANTS.HEAVY_RAIN_THRESHOLD) {
            // Heavy rain - waterproof is essential, plain resistance isn't enough
            if (!hasWaterproof) {
                score += 120;
                warnings.push('Heavy rain - a fully waterproof coat is essential. Consider taking an umbrella too.');
            }
        } else if (actualRain >= WEATHER_CONSTANTS.MODERATE_RAIN_THRESHOLD) {
            // Moderate rain - water resistance alone won't hold up; needs waterproof
            if (!hasWaterproof) {
                score += 80;
                warnings.push('Moderate rain - a waterproof (not just water-resistant) coat is recommended.');
            }
        } else {
            // Light rain - water resistance is sufficient
            if (!hasWaterResistant) {
                score += 30;
                warnings.push('Light rain - a water-resistant layer will help.');
            }
        }
    } else if (combo.core.some(item => item.rainGear)) {
        // Not raining - rain-specific gear (raincoat, light-raincoat) isn't doing
        // anything useful here, so nudge the ranking toward a general jacket/coat
        // of similar warmth instead (no warning - this isn't a safety issue)
        score += ENGINE_CONSTANTS.DRY_WEATHER_RAIN_GEAR_PENALTY;
    }

    // Check wind protection
    if (actualWind >= WEATHER_CONSTANTS.MODERATE_WIND_THRESHOLD) {
        const hasWindproof = combo.core.some(item => item.windproof);
        if (!hasWindproof) {
            score += 50; // Penalty for no wind protection
            warnings.push('Windy - windproof outer layer recommended');
        }
    }

    return { score, warnings };
}

/**
 * Main function: Get clothing recommendations
 */
export function getRecommendations(temp, ageCategory, gender, warmthAdjustment = 0, weatherConditions = null, indoorMode = false) {
    console.log('ENGINE.JS: Function entered with params:', { temp, ageCategory, gender, warmthAdjustment });
    try {
        console.log('=== getRecommendations called ===', { temp, ageCategory, gender, warmthAdjustment });

        // 1. Get adjusted requirements
        let requirements = getAdjustedRequirements(temp, ageCategory, gender);
    console.log('Requirements:', requirements);

    // Apply heat calibration:
    // Positive values = "more layers" (increase target CLO requirement)
    // Negative values = "less layers" (decrease target CLO requirement)
    // Range: -2 (fewer layers) to +2 (more layers)
    // ±2 = ±0.5 CLO (major item like coat), ±1 = ±0.25 CLO (minor item like t-shirt/jumper)
    if (warmthAdjustment !== 0) {
        const adjustment = warmthAdjustment * 0.25;
        // Floor the calibrated optimal so a large "fewer layers" adjustment can
        // never drive it below what's actually safe for THIS temperature - the
        // slider is personal-preference calibration, not a safety override.
        // requirements.core.min at this point is still the original,
        // temperature/age/gender-driven minimum (we haven't reassigned
        // `requirements` yet), so this floors to "this temperature's real
        // minimum" rather than one flat constant: at 3°C that's ~1 CLO, not
        // 0.2 (a t-shirt) - otherwise "-2" at a genuinely cold temperature
        // could still produce a t-shirt-only recommendation (nonsensical,
        // regardless of accessories like a scarf layered on top of it).
        // MIN_REALISTIC_CORE_OPTIMAL_CLO remains as a backstop for the mildest
        // bands, where the temperature-driven min can dip below one t-shirt.
        const calibratedOptimal = Math.max(
            ENGINE_CONSTANTS.MIN_REALISTIC_CORE_OPTIMAL_CLO,
            requirements.core.min,
            requirements.core.optimal + adjustment
        );
        requirements = {
            core: {
                min: Math.max(0, Math.min(requirements.core.min + adjustment, calibratedOptimal)),
                max: Math.max(requirements.core.max + adjustment, calibratedOptimal),
                optimal: calibratedOptimal
            },
            head: requirements.head,
            hands: requirements.hands,
            neck: requirements.neck,
            feet: requirements.feet,
            alert: requirements.alert,
            warning: requirements.warning,
            maxExposure: requirements.maxExposure,
            riskLevel: requirements.riskLevel
        };
    }

    // Indoor mode: sitting indoors produces far less metabolic heat than the
    // light-activity baseline the outdoor requirements assume, so add a fixed
    // insulation buffer to the core target. Rain/wind scoring is also skipped
    // entirely - neither has any meaning for someone indoors.
    if (indoorMode) {
        const bonus = INDOOR_MODE_CONSTANTS.SEDENTARY_CLO_BONUS;
        requirements = {
            ...requirements,
            core: {
                min: requirements.core.min + bonus,
                max: requirements.core.max + bonus,
                optimal: requirements.core.optimal + bonus
            }
        };
        weatherConditions = null;
    }

    // 2. Find all valid combinations
    const combinations = findCombinations(requirements, ENGINE_CONSTANTS.MAX_COMBINATIONS_DEFAULT, temp, ageCategory, gender, weatherConditions);
    console.log(`Generated ${combinations.length} combinations for ${temp}°C, ${ageCategory}, ${gender}`);

    // 3. Sort items within each combination to ensure correct layering order
    combinations.forEach(combo => {
    // Sort core items by category: base -> mid -> outer
    // Within mid-layers, sort by CLO (lightest first, so heavy items like fleece end up last)
        combo.core.sort((a, b) => {
            const categoryOrder = { base: 0, mid: 1, outer: 2 };
            const catDiff = categoryOrder[a.category] - categoryOrder[b.category];
            if (catDiff !== 0) return catDiff;

            // Within same category, sort by CLO (ascending = lightest first)
            return a.clo - b.clo;
        });
    });

    // 4. Filter out impractical combinations
    const rejectionReasons = {};
    const validCombinations = combinations.filter(combo => {
        // Pass debug flag, temperature, and age
        const validationResult = isValidCombination(combo, true, temp, ageCategory, requirements);
        if (!validationResult.isValid) {
            rejectionReasons[validationResult.reason] = (rejectionReasons[validationResult.reason] || 0) + 1;
        }
        return validationResult.isValid || validationResult.isValid === true;
    });

    // Log rejection summary
    console.log(`Valid combinations: ${validCombinations.length} out of ${combinations.length}`);
    if (Object.keys(rejectionReasons).length > 0) {
        console.log('Rejection reasons:', rejectionReasons);
    }

    // 4. Calculate practicality scores for valid combinations
    for (const combo of validCombinations) {
        combo.targetOptimal = requirements.core.optimal;
        combo.practicalityScore = calculatePracticalityScore(combo, temp);
        combo.requirements = requirements;

        // Calculate weather appropriateness
        const weatherResult = calculateWeatherScore(combo, weatherConditions);
        combo.weatherScore = weatherResult.score;
        combo.weatherWarnings = weatherResult.warnings;

        // Calculate "common items bonus" for tie-breaking
        // Prioritize combinations with very common household items
        combo.commonItemsCount = countCommonItems(combo);
    }

    // 5. Sort by NORMALIZED practicality + weather scores (ascending - lower is better)
    // Normalization ensures fair weighting between different scoring dimensions
    validCombinations.sort((a, b) => {
        // Normalize scores to 0-100 range before combining
        const normalizedPracticalityA = normalizePracticalityScore(a.practicalityScore);
        const normalizedPracticalityB = normalizePracticalityScore(b.practicalityScore);
        const normalizedWeatherA = normalizeWeatherScore(a.weatherScore);
        const normalizedWeatherB = normalizeWeatherScore(b.weatherScore);

        const totalScoreA = normalizedPracticalityA + normalizedWeatherA;
        const totalScoreB = normalizedPracticalityB + normalizedWeatherB;
        const scoreDiff = totalScoreA - totalScoreB;

        // If scores are very close (within 5 points on normalized 0-200 scale), prefer more common items
        if (Math.abs(scoreDiff) <= 5) {
            return b.commonItemsCount - a.commonItemsCount;
        }

        return scoreDiff;
    });

    // 6. Select 3 diverse combinations
    if (validCombinations.length === 0) {
    // Return empty array - app will handle this gracefully
        return [];
    }

    const diverseCombos = selectDiverseCombinations(validCombinations);

    return diverseCombos;
    } catch (error) {
        console.error('ERROR in getRecommendations:', error);
        console.error('Stack trace:', error.stack);
        console.error('Input params:', { temp, ageCategory, gender, warmthAdjustment });
        return [];
    }
}

/**
 * Find substitutes for a specific item
 * PHASE 3: Uses SUBSTITUTION_RULES for data-driven substitution logic
 * Returns items that can replace the given item
 */
export function findSubstitutes(currentRecommendation, itemToReplace, temp = TEMP_CONSTANTS.DEFAULT_TEMP, ageCategory = 'adult', gender = 'male') {
    const { requirements } = currentRecommendation;
    const zone = itemToReplace.zone;

    // Get all items (include excluded items for substitution - age restrictions don't apply to substitution)
    const allItems = getAllItems(temp, true, ageCategory, gender);

    // Check if item has substitution rules
    const substitutionRule = SUBSTITUTION_RULES[itemToReplace.key];
    if (!substitutionRule) {
    // No substitution rules defined for this item
        return [];
    }

    let candidateKeys = [];

    // For core items (base, mid, outer)
    if (zone === 'core') {
        const category = itemToReplace.category;
        const currentZoneItems = currentRecommendation.core;

        // Check if this is the last mid-layer (for position-aware substitutions)
        const isMidLayer = category === 'mid';
        const midLayers = currentZoneItems.filter(item => item.category === 'mid');
        const isLastMidLayer = isMidLayer && (
            midLayers.length === 1 || midLayers[midLayers.length - 1].key === itemToReplace.key
        );

        // Add basic substitutes (always available)
        if (substitutionRule.canSubstituteWith) {
            candidateKeys.push(...substitutionRule.canSubstituteWith);
        }

        // Add position-specific substitutes (only if this is the last mid-layer)
        if (substitutionRule.ifLastLayer && isLastMidLayer) {
            candidateKeys.push(...substitutionRule.ifLastLayer);
        }

        // Get actual item objects
        const candidateSubstitutes = allItems.filter(item =>
            candidateKeys.includes(item.key) &&
      item.zone === 'core' &&
      item.category === category
        );

        // Filter by CLO requirements
        const currentZoneCLO = currentZoneItems.reduce((sum, item) => sum + item.clo, 0);
        const cloWithoutItem = currentZoneCLO - itemToReplace.clo;

        const zoneRequirement = requirements.core;
        const { min, max, optimal } = zoneRequirement;

        const validSubstitutes = candidateSubstitutes.filter(substitute => {
            const newCLO = cloWithoutItem + substitute.clo;
            return newCLO >= min * ENGINE_CONSTANTS.ACCEPTABLE_CLO_MIN_FACTOR && newCLO <= max * ENGINE_CONSTANTS.ACCEPTABLE_CLO_MAX_FACTOR;
        });

        // Sort by closeness to optimal CLO
        validSubstitutes.sort((a, b) => {
            const aDistance = Math.abs((cloWithoutItem + a.clo) - optimal);
            const bDistance = Math.abs((cloWithoutItem + b.clo) - optimal);
            return aDistance - bDistance;
        });

        return validSubstitutes.slice(0, ENGINE_CONSTANTS.SUBSTITUTE_ITEMS_LIMIT);
    }

    // For accessories (head, hands, neck, feet)
    if (substitutionRule.canSubstituteWith) {
        candidateKeys = substitutionRule.canSubstituteWith;
    }

    // Get actual item objects and filter by zone
    const validSubstitutes = allItems.filter(item =>
        candidateKeys.includes(item.key) &&
    item.zone === zone
    );

    return validSubstitutes;
}

/**
 * Replace an item in a recommendation with smart substitution logic
 * Handles cross-zone accessory replacement and automatic adjustments
 */
export function replaceItem(currentRecommendation, oldItem, newItem) {
    const oldZone = oldItem.zone;
    const newZone = newItem.zone;

    // Create a copy of the recommendation
    const updated = {
        ...currentRecommendation,
        core: [...currentRecommendation.core],
        head: [...currentRecommendation.head],
        hands: [...currentRecommendation.hands],
        neck: [...currentRecommendation.neck],
        feet: [...currentRecommendation.feet],
        requirements: currentRecommendation.requirements
    };

    // Remove old item from its zone
    const oldZoneItems = oldZone === 'core' ? updated.core :
        oldZone === 'head' ? updated.head :
            oldZone === 'hands' ? updated.hands :
                oldZone === 'neck' ? updated.neck :
                    updated.feet;

    const oldIndex = oldZoneItems.findIndex(item => item.key === oldItem.key);
    if (oldIndex !== -1) {
        oldZoneItems.splice(oldIndex, 1);
    }

    // Add new item to its zone (may be different for accessories)
    const newZoneItems = newZone === 'core' ? updated.core :
        newZone === 'head' ? updated.head :
            newZone === 'hands' ? updated.hands :
                newZone === 'neck' ? updated.neck :
                    updated.feet;

    newZoneItems.push(newItem);

    // Cross-zone substitution handling
    // (no logging needed - visual feedback in UI)

    // Smart substitution: Adjust accessories based on outer layer warmth
    if (oldItem.category === 'outer' && newItem.category === 'outer') {
        const cloChange = newItem.clo - oldItem.clo;

        // CASE 1: Upgrading to a warmer coat (e.g., light jacket → winter coat)
        // Check if new coat is heavy (>= HEAVY_COAT_CLO_MINIMUM) regardless of what we're replacing
        const isUpgradingToHeavyCoat = newItem.clo >= REBALANCING_CONSTANTS.HEAVY_COAT_CLO_MINIMUM;

        if (cloChange >= REBALANCING_CONSTANTS.COAT_UPGRADE_CLO_THRESHOLD || isUpgradingToHeavyCoat) {
            // Calculate current CLO for each zone
            const coreCLO = updated.core.reduce((sum, item) => sum + item.clo, 0);
            const headCLO = updated.head.reduce((sum, item) => sum + item.clo, 0);
            const handsCLO = updated.hands.reduce((sum, item) => sum + item.clo, 0);
            const neckCLO = updated.neck.reduce((sum, item) => sum + item.clo, 0);
            const feetCLO = updated.feet.reduce((sum, item) => sum + item.clo, 0);

            // Check if we're over the max for core
            const coreMax = updated.requirements.core.max;
            if (coreCLO > coreMax * REBALANCING_CONSTANTS.CORE_OVERSHOOT_FACTOR) {
                // We need to remove some accessories to compensate
                // Priority: remove in order that keeps us closest to optimal

                // Build list of removable accessories with their zones
                const removableAccessories = [
                    ...updated.head.map(item => ({ item, zone: 'head', currentCLO: headCLO, req: updated.requirements.head })),
                    ...updated.neck.map(item => ({ item, zone: 'neck', currentCLO: neckCLO, req: updated.requirements.neck })),
                    ...updated.hands.map(item => ({ item, zone: 'hands', currentCLO: handsCLO, req: updated.requirements.hands })),
                    ...updated.feet.map(item => ({ item, zone: 'feet', currentCLO: feetCLO, req: updated.requirements.feet }))
                ];

                // Sort by priority: remove items from zones that are most over their minimum
                removableAccessories.sort((a, b) => {
                    const aOverMin = a.currentCLO - a.req.min;
                    const bOverMin = b.currentCLO - b.req.min;
                    return bOverMin - aOverMin; // Remove items from zones most over minimum first
                });

                // Remove accessories until we're under max
                let currentCoreCLO = coreCLO;
                for (const accessory of removableAccessories) {
                    if (currentCoreCLO <= coreMax * (1 + REBALANCING_CONSTANTS.CORE_CLOSE_TO_MAX_FACTOR)) break; // Stop when we're close to max

                    // Remove this accessory
                    const zoneArray = accessory.zone === 'head' ? updated.head :
                        accessory.zone === 'hands' ? updated.hands :
                            accessory.zone === 'neck' ? updated.neck :
                                updated.feet;

                    const idx = zoneArray.findIndex(item => item.key === accessory.item.key);
                    if (idx !== -1) {
                        zoneArray.splice(idx, 1);
                        // Update current CLO using zone-specific contribution
                        // Different zones have different impacts on core warmth (head 45%, neck 23%, hands 12%, feet 8%)
                        const zoneContribution = ACCESSORY_ZONE_CONTRIBUTIONS[accessory.zone] || 0.3;
                        currentCoreCLO -= accessory.item.clo * zoneContribution;
                    }
                }
            }
        }

        // CASE 2: Downgrading to a lighter coat (e.g., winter coat → light jacket)
        if (cloChange <= -REBALANCING_CONSTANTS.COAT_DOWNGRADE_CLO_THRESHOLD) {
            // Calculate current CLO
            const coreCLO = updated.core.reduce((sum, item) => sum + item.clo, 0);
            const coreMin = updated.requirements.core.min;

            // Check if we're below minimum for core
            if (coreCLO < coreMin) {
                // We need to add accessories to compensate for the lighter coat
                // Note: cloDeficit calculated but not directly used - accessories added based on priority

                // Priority order: scarf > gloves > hat (neck warmth is most important)
                const accessoriesToAdd = [];

                // Check what we don't have and add them from config
                if (updated.neck.length === 0 && updated.requirements.neck.max > 0) {
                    // Add scarf
                    if (CLOTHING_ITEMS.neck && CLOTHING_ITEMS.neck['scarf']) {
                        const scarf = { key: 'scarf', ...CLOTHING_ITEMS.neck['scarf'] };
                        accessoriesToAdd.push({ item: scarf, zone: 'neck' });
                    }
                }

                if (updated.hands.length === 0 && updated.requirements.hands.max > 0 && coreCLO + 0.05 < coreMin) {
                    // Add gloves
                    if (CLOTHING_ITEMS.hands && CLOTHING_ITEMS.hands['gloves']) {
                        const gloves = { key: 'gloves', ...CLOTHING_ITEMS.hands['gloves'] };
                        accessoriesToAdd.push({ item: gloves, zone: 'hands' });
                    }
                }

                if (updated.head.length === 0 && updated.requirements.head.max > 0 && coreCLO + 0.10 < coreMin) {
                    // Add hat
                    if (CLOTHING_ITEMS.head && CLOTHING_ITEMS.head['hat']) {
                        const hat = { key: 'hat', ...CLOTHING_ITEMS.head['hat'] };
                        accessoriesToAdd.push({ item: hat, zone: 'head' });
                    }
                }

                // Add the accessories
                for (const accessory of accessoriesToAdd) {
                    if (accessory.zone === 'head') updated.head.push(accessory.item);
                    else if (accessory.zone === 'hands') updated.hands.push(accessory.item);
                    else if (accessory.zone === 'neck') updated.neck.push(accessory.item);
                    else if (accessory.zone === 'feet') updated.feet.push(accessory.item);
                }
            }
        }
    }

    // Recalculate CLO before rebalancing
    let allItems = [...updated.core, ...updated.head, ...updated.hands, ...updated.neck, ...updated.feet];
    updated.totalCLO = allItems.reduce((sum, item) => sum + item.clo, 0);
    updated.coreCLO = updated.core.reduce((sum, item) => sum + item.clo, 0);

    // AUTO-REBALANCING: Adjust items if we're too far from optimal
    const optimal = updated.requirements.core.optimal;
    const threshold = REBALANCING_CONSTANTS.REBALANCING_THRESHOLD; // Trigger rebalance if more than threshold CLO away from optimal
    const currentDistance = updated.coreCLO - optimal;

    // CASE 1: Too warm - remove smallest non-base item to get closer to optimal
    if (currentDistance > threshold) {
    // Build list of removable items (no base layers)
        const removableItems = [];

        // Mid layers from core
        for (const item of updated.core) {
            if (item.category === 'mid') {
                removableItems.push({ item, zone: 'core', clo: item.clo });
            }
        }

        // All accessories
        for (const item of updated.head) removableItems.push({ item, zone: 'head', clo: item.clo });
        for (const item of updated.hands) removableItems.push({ item, zone: 'hands', clo: item.clo });
        for (const item of updated.neck) removableItems.push({ item, zone: 'neck', clo: item.clo });
        for (const item of updated.feet) removableItems.push({ item, zone: 'feet', clo: item.clo });

        // Sort by CLO value (smallest first)
        removableItems.sort((a, b) => a.clo - b.clo);

        // Try removing items until we get closer to optimal
        for (const { item, zone, clo } of removableItems) {
            const newCoreCLO = updated.coreCLO - clo;
            const newDistance = newCoreCLO - optimal;

            // Check if removing this item gets us closer to optimal (and doesn't overshoot)
            if (Math.abs(newDistance) < Math.abs(currentDistance) && newDistance >= -threshold) {
                // Remove from appropriate zone
                const zoneArray = zone === 'core' ? updated.core :
                    zone === 'head' ? updated.head :
                        zone === 'hands' ? updated.hands :
                            zone === 'neck' ? updated.neck :
                                updated.feet;

                const idx = zoneArray.findIndex(i => i.key === item.key);
                if (idx !== -1) {
                    zoneArray.splice(idx, 1);
                    updated.coreCLO = newCoreCLO;
                    break; // Only remove one item
                }
            }
        }
    }

    // CASE 2: Too cold - add an accessory to get closer to optimal
    if (currentDistance < -threshold) {
    // Find possible accessories to add (only if zone is empty and allowed)
        const possibleAdds = [];

        if (updated.neck.length === 0 && updated.requirements.neck.max > 0) {
            if (CLOTHING_ITEMS.neck && CLOTHING_ITEMS.neck['scarf']) {
                const scarf = { key: 'scarf', ...CLOTHING_ITEMS.neck['scarf'] };
                possibleAdds.push({ item: scarf, zone: 'neck', clo: scarf.clo });
            }
        }

        if (updated.head.length === 0 && updated.requirements.head.max > 0) {
            if (CLOTHING_ITEMS.head && CLOTHING_ITEMS.head['hat']) {
                const hat = { key: 'hat', ...CLOTHING_ITEMS.head['hat'] };
                possibleAdds.push({ item: hat, zone: 'head', clo: hat.clo });
            }
        }

        if (updated.hands.length === 0 && updated.requirements.hands.max > 0) {
            if (CLOTHING_ITEMS.hands && CLOTHING_ITEMS.hands['gloves']) {
                const gloves = { key: 'gloves', ...CLOTHING_ITEMS.hands['gloves'] };
                possibleAdds.push({ item: gloves, zone: 'hands', clo: gloves.clo });
            }
        }

        // Find item that gets us closest to optimal without overshooting
        let bestAdd = null;
        let bestDistance = Math.abs(currentDistance);

        for (const { item, zone, clo } of possibleAdds) {
            const newCoreCLO = updated.coreCLO + clo;
            const newDistance = newCoreCLO - optimal;

            // Check if adding this item gets us closer to optimal (and doesn't overshoot too much)
            if (Math.abs(newDistance) < bestDistance && newDistance <= threshold) {
                bestDistance = Math.abs(newDistance);
                bestAdd = { item, zone, clo };
            }
        }

        // Add the best item
        if (bestAdd) {
            const { item, zone, clo } = bestAdd;
            const zoneArray = zone === 'head' ? updated.head :
                zone === 'hands' ? updated.hands :
                    updated.neck;

            zoneArray.push(item);
            updated.coreCLO += clo;
        }
    }

    // Final CLO recalculation after potential rebalancing
    allItems = [...updated.core, ...updated.head, ...updated.hands, ...updated.neck, ...updated.feet];
    updated.totalCLO = allItems.reduce((sum, item) => sum + item.clo, 0);
    updated.coreCLO = updated.core.reduce((sum, item) => sum + item.clo, 0);

    return updated;
}
