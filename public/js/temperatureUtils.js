/**
 * Temperature utilities module
 * Handles temperature band calculations and adjustments
 */

import { TEMP_REQUIREMENTS, ADJUSTMENTS, TEMP_CONSTANTS, ADJUSTMENT_CONSTANTS } from './config.js';

/**
 * Get temperature requirement band for given temperature
 * Uses linear interpolation between temperature bands for smooth transitions
 */
export function getTemperatureBand(temp) {
    const bands = [
        { temp: TEMP_CONSTANTS.CEILING, key: 27 },
        { temp: 15, key: 15 },
        { temp: TEMP_CONSTANTS.DEFAULT_TEMP, key: 10 },
        { temp: 7, key: 7 },
        { temp: TEMP_CONSTANTS.COLD, key: 5 },
        { temp: 2, key: 2 },
        { temp: TEMP_CONSTANTS.FREEZING, key: 0 },
        { temp: -5, key: '-5' },
        { temp: TEMP_CONSTANTS.FLOOR, key: '-10' }
    ];

    if (temp >= TEMP_CONSTANTS.CEILING) {
        return TEMP_REQUIREMENTS[TEMP_CONSTANTS.CEILING];
    }

    if (temp <= TEMP_CONSTANTS.FLOOR) {
        return TEMP_REQUIREMENTS['-10'];
    }

    // Find exact match
    const exactBand = bands.find(band => temp === band.temp);
    if (exactBand) {
        return TEMP_REQUIREMENTS[exactBand.key];
    }

    // Find interpolation range
    // Lower band: highest temp below target (search from start since array is desc order)
    const lowerBand = bands.find(band => band.temp < temp);
    // Upper band: lowest temp above target (search from end since array is desc order)
    const upperBand = bands.findLast(band => band.temp > temp);

    if (!lowerBand || !upperBand) {
        return TEMP_REQUIREMENTS[0];
    }

    return interpolateRequirements(
        TEMP_REQUIREMENTS[lowerBand.key],
        TEMP_REQUIREMENTS[upperBand.key],
        lowerBand.temp,
        upperBand.temp,
        temp
    );
}

/**
 * Interpolate between two temperature requirement sets
 */
function interpolateRequirements(lowerReq, upperReq, lowerTemp, upperTemp, actualTemp) {
    const factor = (actualTemp - lowerTemp) / (upperTemp - lowerTemp);
    const interpolate = (lower, upper) => lower + factor * (upper - lower);

    const zones = ['core', 'head', 'hands', 'neck', 'feet'];
    const result = {
        riskLevel: upperReq.riskLevel,
        alert: upperReq.alert
    };

    zones.forEach(zone => {
        result[zone] = {
            min: interpolate(lowerReq[zone].min, upperReq[zone].min),
            max: interpolate(lowerReq[zone].max, upperReq[zone].max),
            optimal: interpolate(lowerReq[zone].optimal, upperReq[zone].optimal)
        };
    });

    return result;
}

/**
 * Calculate adjustment factor based on temperature
 * Uses gradual fade instead of hard cutoff for realistic thermoregulation
 *
 * Mathematical basis:
 * - Below 10°C: Full adjustment (factor = 1.0)
 * - Above 25°C: No adjustment (factor = 0.0)
 * - Between 10-25°C: Linear fade
 *
 * Rationale: Thermoregulation doesn't have hard cutoffs. Age and gender differences
 * in thermal comfort persist into moderate temperatures but gradually diminish.
 * Gradual fade provides more realistic and smoother recommendations.
 */
function getAdjustmentFactor(temp) {
    const FULL_ADJUSTMENT_TEMP = 10;  // Full adjustment below this
    const NO_ADJUSTMENT_TEMP = TEMP_CONSTANTS.ADJUSTMENT_CUTOFF;  // No adjustment above this

    if (temp <= FULL_ADJUSTMENT_TEMP) return 1.0;
    if (temp >= NO_ADJUSTMENT_TEMP) return 0.0;

    // Linear fade between FULL_ADJUSTMENT_TEMP and NO_ADJUSTMENT_TEMP
    return 1.0 - ((temp - FULL_ADJUSTMENT_TEMP) / (NO_ADJUSTMENT_TEMP - FULL_ADJUSTMENT_TEMP));
}

/**
 * Apply age and gender adjustments to requirements
 * Uses gradual temperature-dependent factor for smooth transitions
 */
export function getAdjustedRequirements(temp, ageCategory, gender) {
    const baseReqs = getTemperatureBand(temp);
    const adjusted = JSON.parse(JSON.stringify(baseReqs));

    // Calculate adjustment factor based on temperature (gradual fade)
    const factor = getAdjustmentFactor(temp);

    // Apply scaled adjustments
    if (factor > 0) {
        applyAgeAdjustment(adjusted, ageCategory, factor);
        applyGenderAdjustment(adjusted, gender, factor);
    }

    if (ageCategory === 'elderly' && adjusted.maxExposure) {
        adjusted.maxExposure = Math.floor(adjusted.maxExposure * ADJUSTMENT_CONSTANTS.ELDERLY_MAX_EXPOSURE_MULTIPLIER);
    }

    return adjusted;
}

function applyAgeAdjustment(requirements, ageCategory, factor = 1.0) {
    const adjustment = ADJUSTMENTS.age[ageCategory] || { core: 0 };
    // Scale adjustment by temperature factor
    requirements.core.min += adjustment.core * factor;
    requirements.core.max += adjustment.core * factor;
    requirements.core.optimal += adjustment.core * factor;
}

function applyGenderAdjustment(requirements, gender, factor = 1.0) {
    const adjustment = ADJUSTMENTS.gender[gender] || { core: 0 };
    // Scale adjustment by temperature factor
    requirements.core.min += adjustment.core * factor;
    requirements.core.max += adjustment.core * factor;
    requirements.core.optimal += adjustment.core * factor;
}
