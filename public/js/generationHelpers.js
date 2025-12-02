/**
 * Generation Helper Functions
 * Single-responsibility functions to support combination generation
 */

import { ENGINE_CONSTANTS, TEMP_CONSTANTS } from './config.js';

/**
 * Calculate maximum base layers allowed based on temperature and age
 * @param {number} temp - Temperature in Celsius
 * @param {string} ageCategory - Age group
 * @returns {number} Maximum allowed base layers
 */
export function getMaxBaseLayers(temp, ageCategory) {
    const isVulnerable = ['elderly', 'very-elderly', 'infant', 'child'].includes(ageCategory);
    const isSubZero = temp < TEMP_CONSTANTS.SUBZERO;
    const isCold = temp <= TEMP_CONSTANTS.COLD;

    if (isSubZero) {
        return ENGINE_CONSTANTS.MAX_BASE_LAYERS_SUBZERO;
    }
    if (isVulnerable && isCold) {
        return ENGINE_CONSTANTS.MAX_BASE_LAYERS_VULNERABLE_COLD;
    }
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
