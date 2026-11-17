/**
 * Scoring and diversity utilities module
 * Handles practicality scoring and combination diversity
 */

import { PRACTICALITY_WEIGHTS, ITEM_FREQUENCY, SCORING_CONSTANTS } from './config.js';

/**
 * Calculate layering gap penalty
 * Penalizes combinations that skip categories in bottom-up layering order
 *
 * Bottom-up rule: BASE → MID → OUTER
 * - BASE + MID: ✅ No gap
 * - BASE + BASE + MID: ✅ No gap (doubled base)
 * - BASE + MID + MID: ✅ No gap (doubled mid)
 * - BASE + OUTER: ❌ Gap (skipped mid)
 * - BASE + BASE + OUTER: ❌ Gap (skipped mid)
 */
function calculateLayeringGapPenalty(combination) {
    const categories = {
        base: 0,
        mid: 0,
        outer: 0
    };

    // Count items per category
    combination.core.forEach(item => {
        categories[item.category]++;
    });

    let penalty = 0;

    // Define the natural layering order (bottom-up)
    const layerOrder = ['base', 'mid', 'outer'];

    // Find highest populated category index
    let highestPopulated = -1;
    layerOrder.forEach((cat, index) => {
        if (categories[cat] > 0) {
            highestPopulated = index;
        }
    });

    // Check for gaps from base up to highest layer
    if (highestPopulated !== -1) {
        for (let i = 0; i < highestPopulated; i++) {
            const cat = layerOrder[i];
            if (categories[cat] === 0) {
                // Gap found - skipped a layer in the bottom-up build
                penalty += PRACTICALITY_WEIGHTS.layeringGap;
            }
        }
    }

    // NOTE: "no base layer" used to be a soft penalty here, but a combination
    // reaching this function has already passed isValidCombination() in
    // engine.js, which now hard-rejects any mid/outer item with no base layer
    // underneath - so categories.base === 0 can no longer happen for a combo
    // that gets this far. Removed rather than left as dead code.

    return penalty;
}

/**
 * Calculate practicality score for a combination
 * Lower is better
 * @param {Object} combination - The combination to score
 * @param {number} temperature - Current temperature (optional, for temperature-dependent penalties)
 */
export function calculatePracticalityScore(combination, temperature = 10) {
    const allItems = [
        ...combination.core,
        ...combination.head,
        ...combination.hands,
        ...combination.neck,
        ...combination.feet
    ];

    let score = 0;

    // Temperature-dependent item count penalty
    // Below 5°C, relax the penalty to allow more complex layering
    let itemCountPenalty = PRACTICALITY_WEIGHTS.itemCount;
    if (temperature <= 5) {
        // Reduce penalty by 40% in cold weather (5 → 3)
        itemCountPenalty *= 0.6;
    }

    score += allItems.length * itemCountPenalty;
    score += Math.abs(combination.totalCLO - combination.targetOptimal) * PRACTICALITY_WEIGHTS.cloDeviation;

    allItems.forEach(item => {
        const frequency = ITEM_FREQUENCY[item.key] || 0.5;
        score += (1 - frequency) * PRACTICALITY_WEIGHTS.itemFrequency;
    });

    const hasOuterLayer = combination.core.some(item => item.category === 'outer');
    if (!hasOuterLayer && combination.core.length > 2) {
        score += PRACTICALITY_WEIGHTS.noOuterPenalty;
    }

    const heavyItems = combination.core.filter(item =>
        item.key === 'winter-coat' || item.key === 'fleece' || item.key === 'thick-jumper'
    );
    if (heavyItems.length > 0) {
        score += PRACTICALITY_WEIGHTS.heavyItemPenalty;
    }

    // Layering gap penalty - prefer bottom-up layering without skips
    const gapPenalty = calculateLayeringGapPenalty(combination);
    score += gapPenalty;

    return score;
}

/**
 * Calculate diversity score between two combinations
 */
export function calculateDiversity(combo1, combo2) {
    const getItemKeys = (combo) => {
        const allItems = [
            ...combo.core,
            ...combo.head,
            ...combo.hands,
            ...combo.neck,
            ...combo.feet
        ];
        return new Set(allItems.map(item => item.key));
    };

    const keys1 = getItemKeys(combo1);
    const keys2 = getItemKeys(combo2);

    const intersection = new Set([...keys1].filter(k => keys2.has(k)));
    const union = new Set([...keys1, ...keys2]);

    if (union.size === 0) return 0;

    return 1 - (intersection.size / union.size);
}

/**
 * Select diverse combinations from valid options
 */
export function selectDiverseCombinations(validCombinations) {
    if (validCombinations.length <= SCORING_CONSTANTS.DIVERSITY_SELECT_ALL_THRESHOLD) {
        return validCombinations;
    }

    const selected = [validCombinations[0]];
    const candidates = validCombinations.slice(1);

    while (selected.length < SCORING_CONSTANTS.TARGET_DIVERSE_COMBINATIONS && candidates.length > 0) {
        let bestCandidate = null;
        let bestDiversity = -1;

        for (const candidate of candidates) {
            const minDiversity = Math.min(
                ...selected.map(s => calculateDiversity(candidate, s))
            );

            if (minDiversity > bestDiversity) {
                bestDiversity = minDiversity;
                bestCandidate = candidate;
            }
        }

        if (bestCandidate) {
            selected.push(bestCandidate);
            const index = candidates.indexOf(bestCandidate);
            candidates.splice(index, 1);
        } else {
            break;
        }
    }

    return selected;
}

/**
 * Count common items in a combination
 */
export function countCommonItems(combination) {
    const allItems = [
        ...combination.core,
        ...combination.head,
        ...combination.hands,
        ...combination.neck,
        ...combination.feet
    ];

    let commonCount = 0;
    allItems.forEach(item => {
        const frequency = ITEM_FREQUENCY[item.key] || 0.5;
        if (frequency >= SCORING_CONSTANTS.COMMON_ITEM_FREQUENCY_THRESHOLD) {
            commonCount++;
        }
    });

    return commonCount;
}

/**
 * Normalize practicality score to 0-100 range
 *
 * Mathematical basis:
 * - Measured by sweeping getRecommendations() across every age category,
 *   gender, temperature (-10 to 27°C) and warmth adjustment (-2 to +2):
 *   raw practicality scores actually range from 0-136 points, not the
 *   previously-assumed 50-200 (that range clamped most real scores - including
 *   every "simplest, closest-to-optimal" combination - to the same flattened 0,
 *   losing exactly the discrimination needed to rank the best results).
 * - MIN_EXPECTED: 0 (a single-item combination exactly at optimal CLO)
 * - MAX_EXPECTED: 140 (small headroom above the measured 136 max)
 * - Formula: ((score - MIN) / (MAX - MIN)) × 100
 *
 * Rationale: Normalizing allows fair combination with weather scores
 * and prevents arbitrary dominance of one scoring dimension over another.
 *
 * @param {number} rawScore - Raw practicality score
 * @returns {number} Normalized score (0-100, lower is better)
 */
export function normalizePracticalityScore(rawScore) {
    const MIN_EXPECTED = 0;
    const MAX_EXPECTED = 140;

    // Clamp to expected range
    const clampedScore = Math.max(MIN_EXPECTED, Math.min(rawScore, MAX_EXPECTED));

    // Normalize to 0-100
    return ((clampedScore - MIN_EXPECTED) / (MAX_EXPECTED - MIN_EXPECTED)) * 100;
}

/**
 * Normalize weather score to 0-100 range
 *
 * Mathematical basis:
 * - Raw weather scores range from 0-170 points
 *   - No protection: 0 points (perfect)
 *   - Light rain, no water resistance: +30 points
 *   - Moderate rain, no waterproofing: +80 points
 *   - Heavy rain, no waterproofing: +120 points
 *   - Wind, no wind protection: +50 points
 * - MAX_PENALTY: 170 (worst case: heavy rain + wind, no protection)
 *
 * Rationale: Weather appropriateness is critical for safety but should
 * not completely override practicality. Normalization ensures balanced
 * consideration of both factors.
 *
 * @param {number} rawScore - Raw weather penalty score
 * @returns {number} Normalized score (0-100, lower is better)
 */
export function normalizeWeatherScore(rawScore) {
    const MAX_PENALTY = 170;

    // Clamp to max
    const clampedScore = Math.min(rawScore, MAX_PENALTY);

    // Normalize to 0-100
    return (clampedScore / MAX_PENALTY) * 100;
}
