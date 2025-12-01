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
        { temp: TEMP_CONSTANTS.FLOOR, key: '-5' }
    ];

    if (temp >= TEMP_CONSTANTS.CEILING) {
        return TEMP_REQUIREMENTS[TEMP_CONSTANTS.CEILING];
    }

    if (temp <= TEMP_CONSTANTS.FLOOR) {
        return TEMP_REQUIREMENTS['-5'];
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
 * Apply age and gender adjustments to requirements
 * Only applies in cold/moderate weather (≤20°C)
 */
export function getAdjustedRequirements(temp, ageCategory, gender) {
    const baseReqs = getTemperatureBand(temp);
    const adjusted = JSON.parse(JSON.stringify(baseReqs));

    // Only apply adjustments in cold/moderate weather
    if (temp <= TEMP_CONSTANTS.ADJUSTMENT_CUTOFF) {
        applyAgeAdjustment(adjusted, ageCategory);
        applyGenderAdjustment(adjusted, gender);
    }

    if (ageCategory === 'elderly' && adjusted.maxExposure) {
        adjusted.maxExposure = Math.floor(adjusted.maxExposure * ADJUSTMENT_CONSTANTS.ELDERLY_MAX_EXPOSURE_MULTIPLIER);
    }

    return adjusted;
}

function applyAgeAdjustment(requirements, ageCategory) {
    const adjustment = ADJUSTMENTS.age[ageCategory] || { core: 0 };
    requirements.core.min += adjustment.core;
    requirements.core.max += adjustment.core;
    requirements.core.optimal += adjustment.core;
}

function applyGenderAdjustment(requirements, gender) {
    const adjustment = ADJUSTMENTS.gender[gender] || { core: 0 };
    requirements.core.min += adjustment.core;
    requirements.core.max += adjustment.core;
    requirements.core.optimal += adjustment.core;
}
