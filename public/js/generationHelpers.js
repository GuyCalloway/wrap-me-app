/**
 * Generation Helper Functions
 * Single-responsibility functions to support combination generation
 */

import { ENGINE_CONSTANTS, TEMP_CONSTANTS } from './config.js';

// Populations with reduced/less-developed thermoregulation (matches isVulnerable
// list used by isValidCombination in engine.js - kept in sync so generation
// actually produces the combinations validation is willing to accept)
const VULNERABLE_AGE_CATEGORIES = ['infant', 'child', 'elderly', 'very-elderly'];

/**
 * Calculate maximum base layers allowed based on temperature
 * @param {number} temp - Temperature in Celsius
 * @param {string} ageCategory - Age group
 * @returns {number} Maximum allowed base layers
 */
export function getMaxBaseLayers(temp, ageCategory) {
    // All ages: 3 base layers allowed below -3°C
    if (temp < -3) {
        return ENGINE_CONSTANTS.MAX_BASE_LAYERS_SUBZERO;
    }

    // Vulnerable populations: 3 base layers allowed at/below the UKHSA cold
    // threshold (5°C), matching the cap isValidCombination enforces at validation time
    if (VULNERABLE_AGE_CATEGORIES.includes(ageCategory) && temp <= TEMP_CONSTANTS.COLD) {
        return ENGINE_CONSTANTS.MAX_BASE_LAYERS_VULNERABLE_COLD;
    }

    // Otherwise, max 2 base layers
    return ENGINE_CONSTANTS.MAX_BASE_LAYERS_DEFAULT;
}

/**
 * Prioritize outer layers in cold weather by sorting items
 * @param {Array} items - Array of clothing items
 * @param {number} temp - Temperature in Celsius
 * @param {boolean} isCore - Whether items are core zone items
 * @returns {Array} Sorted items (outer first in cold weather)
 */
export function prioritizeOuterLayers(items, temp, isCore) {
    if (!isCore || temp >= TEMP_CONSTANTS.COLD) {
        return items;
    }

    return [...items].sort((a, b) => {
        const categoryOrder = { outer: 0, mid: 1, base: 2 };
        return (categoryOrder[a.category] || 3) - (categoryOrder[b.category] || 3);
    });
}

/**
 * Calculate scoring bonus for cold weather outer layers
 * @param {Array} currentItems - Current combination items
 * @param {number} temp - Temperature in Celsius
 * @param {boolean} isCore - Whether items are core zone items
 * @returns {number} Score bonus (negative = better)
 */
export function calculateColdWeatherBonus(currentItems, temp, isCore) {
    if (!isCore || temp >= TEMP_CONSTANTS.COLD) {
        return 0;
    }

    const hasOuter = currentItems.some(item => item.category === 'outer');
    return hasOuter ? ENGINE_CONSTANTS.COLD_WEATHER_OUTER_LAYER_BONUS : 0;
}

/**
 * Calculate combination score
 * @param {number} currentCLO - Current CLO value
 * @param {number} optimal - Optimal CLO target
 * @param {Array} currentItems - Current combination items
 * @param {number} priorityPenalty - Priority-based penalty
 * @param {number} outerLayerBonus - Cold weather bonus
 * @returns {number} Total score (lower = better)
 */
export function calculateCombinationScore(currentCLO, optimal, currentItems, priorityPenalty, outerLayerBonus) {
    return Math.abs(optimal - currentCLO) + priorityPenalty + outerLayerBonus;
}
