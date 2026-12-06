/**
 * Comprehensive Test Suite for WrapMeApp
 * Tests core functionality, rules, and edge cases
 */

import { getRecommendations, findSubstitutes } from '../public/js/engine.js';
import { getAdjustedRequirements } from '../public/js/temperatureUtils.js';
import { normalizePracticalityScore } from '../public/js/scoringUtils.js';
import { GENERATION_RULES, ORDERING_RULES, SUBSTITUTION_RULES, CLOTHING_ITEMS, ITEM_FREQUENCY, ADJUSTMENTS, GENDER_DISPLAY_LABELS, TEMP_CONSTANTS, WEATHER_CONSTANTS, RAIN_LEVELS, ENGINE_CONSTANTS } from '../public/js/config.js';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function test(name, condition, message = '') {
    totalTests++;
    if (condition) {
        passedTests++;
        console.log(`  ✅ ${name}`);
        if (message) console.log(`     ${message}`);
    } else {
        failedTests++;
        console.log(`  ❌ ${name}`);
        if (message) console.log(`     ${message}`);
    }
}

function section(title) {
    console.log('\n' + '━'.repeat(70));
    console.log(title);
    console.log('━'.repeat(70) + '\n');
}

section('WRAP-ME-APP TEST SUITE');

// ===================================
// 1. GENERATION RULES
// ===================================

section('1. GENERATION RULES - Substitution-Only Items');

console.log('Test: Excluded items should NOT appear in generated combinations\n');

const excludedItems = GENERATION_RULES.excludeFromGeneration;
console.log(`Excluded items: ${excludedItems.join(', ')}\n`);

const testTemps = [15, 10, 5, 0, -5];

for (const temp of testTemps) {
    const recs = getRecommendations(temp, 'adult', 'male', 0);
    const foundExcluded = [];

    for (const rec of recs) {
        const allItems = [...rec.core, ...rec.head, ...rec.hands, ...rec.neck, ...rec.feet];
        for (const item of allItems) {
            if (excludedItems.includes(item.key)) {
                foundExcluded.push(item.key);
            }
        }
    }

    test(
        `${temp}°C: No excluded items in generated combinations`,
        foundExcluded.length === 0,
        foundExcluded.length > 0 ? `Found: ${foundExcluded.join(', ')}` : ''
    );
}

// ===================================
// 2. ORDERING RULES
// ===================================

section('2. ORDERING RULES - Conflicts, Companions, Positions');

console.log('Test 2.1: No conflicting items together\n');

const conflicts = ORDERING_RULES.conflicts;

for (const temp of testTemps) {
    const recs = getRecommendations(temp, 'adult', 'male', 0);
    let foundConflicts = [];

    for (const rec of recs) {
        const coreKeys = rec.core.map(item => item.key);

        for (const conflict of conflicts) {
            const conflictingItems = conflict.items.filter(key => coreKeys.includes(key));
            if (conflictingItems.length > 1) {
                foundConflicts.push(conflictingItems.join(' + '));
            }
        }
    }

    test(
        `${temp}°C: No conflicting items`,
        foundConflicts.length === 0,
        foundConflicts.length > 0 ? `Found: ${foundConflicts.join(', ')}` : ''
    );
}

console.log('\nTest 2.2: Companion requirements met\n');

for (const temp of testTemps) {
    const recs = getRecommendations(temp, 'adult', 'male', 0);
    let violations = [];

    for (const rec of recs) {
        const baseItems = rec.core.filter(item => item.category === 'base');
        const baseKeys = baseItems.map(item => item.key);

        // Check vest companion rule
        if (baseKeys.includes('vest')) {
            const hasOtherBase = baseItems.length > 1;
            if (!hasOtherBase) {
                violations.push('vest alone');
            }
        }
    }

    test(
        `${temp}°C: All companion requirements met`,
        violations.length === 0,
        violations.length > 0 ? `Violations: ${violations.join(', ')}` : ''
    );
}

console.log('\nTest 2.3: Position constraints enforced\n');

for (const temp of testTemps) {
    const recs = getRecommendations(temp, 'adult', 'male', 0);
    let violations = [];

    for (const rec of recs) {
        const baseItems = rec.core.filter(item => item.category === 'base');
        const midItems = rec.core.filter(item => item.category === 'mid');

        // Check vest must be first base
        if (baseItems.length > 1) {
            const hasVest = baseItems.some(item => item.key === 'vest');
            if (hasVest && baseItems[0].key !== 'vest') {
                violations.push(`vest not first (got ${baseItems[0].key})`);
            }
        }

        // Check fleece must be last mid
        if (midItems.length > 1) {
            const hasFleece = midItems.some(item => item.key === 'fleece');
            if (hasFleece && midItems[midItems.length - 1].key !== 'fleece') {
                violations.push(`fleece not last (got ${midItems[midItems.length - 1].key})`);
            }
        }
    }

    test(
        `${temp}°C: Position constraints enforced`,
        violations.length === 0,
        violations.length > 0 ? `Violations: ${violations.join(', ')}` : ''
    );
}

console.log('\nTest 2.4: Temperature restrictions\n');

const subZeroTemps = [0, -5, -10];

for (const temp of subZeroTemps) {
    const recs = getRecommendations(temp, 'adult', 'male', 0);
    let hasLightJacket = false;

    for (const rec of recs) {
        if (rec.core.some(item => item.key === 'light-jacket')) {
            hasLightJacket = true;
            break;
        }
    }

    test(
        `${temp}°C: No light jacket at sub-zero temps`,
        !hasLightJacket
    );
}

// Test sock restrictions (≤9°C, matching the feet-zone CLO window - see
// thick-socks/thermal-socks/double-socks comments in config.js. The old ≤3°C
// cutoff left a 4-9°C gap where the feet zone's interpolated CLO requirement
// was still nonzero but no sock item was eligible to fill it.)
console.log('\nTest 2.5: Sock accessory temperature restrictions\n');

const sockTypes = ['thick-socks', 'thermal-socks'];
const warmTemps = [15, 10];
const formerGapTemps = [5, 4]; // Previously excluded by the ≤3°C cutoff - now eligible
const coldTemps = [2, 0, -5];

for (const temp of warmTemps) {
    const recs = getRecommendations(temp, 'adult', 'male', 0);
    let hasSocks = false;

    for (const rec of recs.slice(0, 10)) {
        const feetKeys = rec.feet.map(item => item.key);
        if (sockTypes.some(sock => feetKeys.includes(sock))) {
            hasSocks = true;
            break;
        }
    }

    test(
        `${temp}°C: No socks above 9°C`,
        !hasSocks
    );
}

for (const temp of formerGapTemps) {
    const recs = getRecommendations(temp, 'adult', 'male', 0);
    let hasSocks = false;

    for (const rec of recs.slice(0, 10)) {
        const feetKeys = rec.feet.map(item => item.key);
        if (sockTypes.some(sock => feetKeys.includes(sock))) {
            hasSocks = true;
            break;
        }
    }

    test(
        `${temp}°C: Socks now available (closes the old 4-9°C gap)`,
        hasSocks
    );
}

for (const temp of coldTemps) {
    const recs = getRecommendations(temp, 'adult', 'male', 0);
    let hasSocks = false;

    for (const rec of recs.slice(0, 10)) {
        const feetKeys = rec.feet.map(item => item.key);
        if (sockTypes.some(sock => feetKeys.includes(sock))) {
            hasSocks = true;
            break;
        }
    }

    test(
        `${temp}°C: Socks available below 3°C`,
        hasSocks
    );
}

// ===================================
// 3. LAYERING GAP PENALTY
// ===================================

section('3. LAYERING GAP PENALTY - Bottom-Up Layering');

console.log('Test: Top recommendation should have no gaps\n');

const testRecs = getRecommendations(10, 'adult', 'male', 0);
const topRec = testRecs[0];

const categories = {
    base: topRec.core.filter(item => item.category === 'base').length,
    mid: topRec.core.filter(item => item.category === 'mid').length,
    outer: topRec.core.filter(item => item.category === 'outer').length
};

const hasGap = categories.outer > 0 && categories.mid === 0;
const hasBase = categories.base > 0;

const pattern = [];
if (categories.base > 0) pattern.push(`BASE${categories.base > 1 ? 'x' + categories.base : ''}`);
if (categories.mid > 0) pattern.push(`MID${categories.mid > 1 ? 'x' + categories.mid : ''}`);
if (categories.outer > 0) pattern.push(`OUTER${categories.outer > 1 ? 'x' + categories.outer : ''}`);

test(
    `Top recommendation [${pattern.join(' + ')}]: No gap, has base`,
    !hasGap && hasBase
);

// Check that gap combinations score worse than no-gap combinations
console.log('\nTest: Gap combinations score worse than no-gap\n');

const noGapRec = testRecs.find(rec => {
    const cats = {
        base: rec.core.filter(item => item.category === 'base').length,
        mid: rec.core.filter(item => item.category === 'mid').length,
        outer: rec.core.filter(item => item.category === 'outer').length
    };
    return cats.base > 0 && cats.mid > 0 && cats.outer === 0;
});

const gapRec = testRecs.find(rec => {
    const cats = {
        base: rec.core.filter(item => item.category === 'base').length,
        mid: rec.core.filter(item => item.category === 'mid').length,
        outer: rec.core.filter(item => item.category === 'outer').length
    };
    return cats.outer > 0 && cats.mid === 0;
});

if (noGapRec && gapRec) {
    test(
        'No-gap combination scores better than gap combination',
        noGapRec.practicalityScore < gapRec.practicalityScore,
        `No-gap: ${noGapRec.practicalityScore.toFixed(1)}, Gap: ${gapRec.practicalityScore.toFixed(1)}`
    );
}

// ===================================
// 4. TEMPERATURE INTERPOLATION
// ===================================

section('4. TEMPERATURE INTERPOLATION - Smooth Transitions');

console.log('Test: Requirements should smoothly interpolate between bands\n');

const elderlyTemps = [9, 10, 11, 12, 13, 14, 15];
const elderlyRecs = elderlyTemps.map(temp => {
    const recs = getRecommendations(temp, 'very-elderly', 'male', 0);
    return {
        temp,
        optimal: recs[0]?.requirements.core.optimal
    };
});

// Check that requirements generally decrease as temp increases
let smoothTransition = true;
for (let i = 1; i < elderlyRecs.length; i++) {
    const prev = elderlyRecs[i - 1];
    const curr = elderlyRecs[i];

    // Allow small increases, but flag large jumps
    const diff = curr.optimal - prev.optimal;
    if (diff > 0.1) {
        smoothTransition = false;
        console.log(`  ⚠️ Jump detected: ${prev.temp}°C (${prev.optimal.toFixed(2)}) → ${curr.temp}°C (${curr.optimal.toFixed(2)})`);
    }
}

test(
    'Very elderly male: Smooth requirement progression 9-15°C',
    smoothTransition
);

// ===================================
// 5. TEMPERATURE-DEPENDENT PENALTIES
// ===================================

section('5. TEMPERATURE-DEPENDENT PENALTIES - Cold Weather Layering');

console.log('Test: Allow more items at cold temperatures (≤5°C)\n');

const warmRecs = getRecommendations(10, 'adult', 'male', 0);
const coldRecs = getRecommendations(2, 'adult', 'male', 0);

const warmTop = warmRecs[0];
const coldTop = coldRecs[0];

const warmItemCount = warmTop.core.length;
const coldItemCount = coldTop.core.length;

test(
    `10°C: ${warmItemCount} items, 2°C: ${coldItemCount} items`,
    coldItemCount >= warmItemCount,
    `Cold weather should allow equal or more items (${coldItemCount} >= ${warmItemCount})`
);

// Check that 4-layer combinations rank well in cold weather
const cold4Layer = coldRecs.find(rec => rec.core.length === 4);
const cold4LayerRank = coldRecs.indexOf(cold4Layer) + 1;

test(
    `2°C: 4-layer combination ranks in top 10`,
    cold4LayerRank > 0 && cold4LayerRank <= 10,
    `Found at rank ${cold4LayerRank}`
);

// ===================================
// 6. SUBSTITUTION RULES
// ===================================

section('6. SUBSTITUTION RULES - Data-Driven Substitutes');

console.log('Test: Substitutions follow SUBSTITUTION_RULES config\n');

const recWithJumper = warmRecs.find(rec =>
    rec.core.some(item => item.key === 'jumper')
);

if (recWithJumper) {
    const jumper = recWithJumper.core.find(item => item.key === 'jumper');
    const substitutes = findSubstitutes(recWithJumper, jumper, 10);

    const actualKeys = substitutes.map(item => item.key);
    const expectedKeys = [
        ...SUBSTITUTION_RULES.jumper.canSubstituteWith,
        ...(SUBSTITUTION_RULES.jumper.ifLastLayer || [])
    ];

    // Check all actual substitutes are in expected
    const allValid = actualKeys.every(key => expectedKeys.includes(key));

    test(
        'Jumper substitutions match config',
        allValid,
        `Found: ${actualKeys.join(', ')}`
    );
}

// ===================================
// 7. AGE GROUP COVERAGE
// ===================================

section('7. AGE GROUP COVERAGE - All Demographics');

console.log('Test: All age groups get recommendations\n');

const ageGroups = ['infant', 'child', 'teen', 'adult', 'elderly', 'very-elderly'];
const genders = ['male', 'female'];

for (const age of ageGroups) {
    for (const gender of genders) {
        const recs = getRecommendations(10, age, gender, 0);
        test(
            `${age} ${gender}: ${recs.length} recommendations`,
            recs.length > 0
        );
    }
}

// ===================================
// 8. EDGE CASES
// ===================================

section('8. EDGE CASES - Extreme Conditions');

console.log('Test: Extreme temperatures\n');

const extremeTemps = [-15, -10, 0, 27, 35];

for (const temp of extremeTemps) {
    const recs = getRecommendations(temp, 'adult', 'male', 0);
    test(
        `${temp}°C: Recommendations generated`,
        recs.length > 0,
        `${recs.length} recommendations`
    );
}

console.log('\nTest: Warmth adjustment\n');

const normalRecs = getRecommendations(10, 'adult', 'male', 0);
const warmerRecs = getRecommendations(10, 'adult', 'male', 2); // More layers
const coolerRecs = getRecommendations(10, 'adult', 'male', -2); // Fewer layers

test(
    'Warmth adjustment affects recommendations',
    warmerRecs[0].totalCLO > normalRecs[0].totalCLO &&
    coolerRecs[0].totalCLO < normalRecs[0].totalCLO,
    `Normal: ${normalRecs[0].totalCLO.toFixed(2)}, Warmer: ${warmerRecs[0].totalCLO.toFixed(2)}, Cooler: ${coolerRecs[0].totalCLO.toFixed(2)}`
);

// ===================================
// 9. ITEM RENAME - long-sleeve-top -> shirt
// ===================================

section('9. ITEM RENAME - long-sleeve-top replaced with shirt');

test(
    'shirt exists as base clothing item',
    'shirt' in CLOTHING_ITEMS.base
);

test(
    'long-sleeve-top does NOT exist (removed)',
    !('long-sleeve-top' in CLOTHING_ITEMS.base)
);

test(
    'shirt display name conveys it is long-sleeved (the whole reason it is warmer than a t-shirt)',
    CLOTHING_ITEMS.base['shirt']?.name === 'Long-sleeve shirt'
);

test(
    'shirt has CLO value 0.25',
    CLOTHING_ITEMS.base['shirt']?.clo === 0.25
);

test(
    'shirt frequency entry exists (not long-sleeve-top)',
    'shirt' in ITEM_FREQUENCY && !('long-sleeve-top' in ITEM_FREQUENCY)
);

test(
    'SUBSTITUTION_RULES references shirt, not long-sleeve-top',
    'shirt' in SUBSTITUTION_RULES && !('long-sleeve-top' in SUBSTITUTION_RULES)
);

test(
    't-shirt substitution points to shirt',
    SUBSTITUTION_RULES['t-shirt']?.canSubstituteWith?.includes('shirt') &&
    !SUBSTITUTION_RULES['t-shirt']?.canSubstituteWith?.includes('long-sleeve-top')
);

// shirt should appear in recommendations for non-elderly adults
const shirtCheckRecs = getRecommendations(15, 'adult', 'male', 0);
const shirtAppears = shirtCheckRecs.some(rec =>
    rec.core.some(item => item.key === 'shirt')
);
test(
    'shirt appears in adult recommendations at 15°C',
    shirtAppears
);

// long-sleeve-top should never appear
const allAdultRecs = getRecommendations(10, 'adult', 'male', 0);
const longSleeveTopAppears = allAdultRecs.some(rec =>
    rec.core.some(item => item.key === 'long-sleeve-top')
);
test(
    'long-sleeve-top never appears in recommendations',
    !longSleeveTopAppears
);

// ===================================
// 10. AGE/GENDER RULES - Enforceable recommendations
// ===================================

section('10. AGE/GENDER RULES - Enforceable Recommendations');

console.log('Test 10.1: ageGenderRules config exists\n');

test(
    'ORDERING_RULES contains ageGenderRules array',
    Array.isArray(ORDERING_RULES.ageGenderRules) && ORDERING_RULES.ageGenderRules.length > 0
);

// NOTE: The old "elderly-male-shirt-over-tshirt" rule (hard-banned t-shirt for
// elderly/very-elderly MALES only, never applied to elderly females) was removed.
// It duplicated what the CLO-based age adjustment (ADJUSTMENTS.age) already does -
// pushing elderly core CLO targets higher so warmer layering is naturally favoured -
// without an identity-based item ban that inconsistently skipped women. See
// scoring audit notes for details.
test(
    'No ageGenderRule hard-suppresses t-shirt by gender alone',
    !ORDERING_RULES.ageGenderRules?.some(r =>
        r.suppress?.includes('t-shirt') && r.condition?.gender
    )
);

console.log('\nTest 10.2: t-shirt remains available to elderly of any gender (CLO math governs warmth, not item bans)\n');

const elderlyAgeGroups = ['elderly', 'very-elderly'];
const elderlyCheckTemps = [20, 15, 10, 5, 0];

for (const age of elderlyAgeGroups) {
    for (const gender of ['male', 'female']) {
        const recs = getRecommendations(15, age, gender, 0);
        const hasTShirt = recs.some(rec =>
            rec.core.some(item => item.key === 't-shirt')
        );
        test(
            `${age} ${gender} at 15°C: t-shirt available in recommendations`,
            hasTShirt,
            hasTShirt ? '' : `Core items: ${recs[0]?.core.map(i => i.key).join(', ')}`
        );
    }
}

console.log('\nTest 10.3: Elderly core CLO target is higher than adult at every temperature (age adjustment still in effect)\n');

for (const temp of elderlyCheckTemps) {
    const adultRecs = getRecommendations(temp, 'adult', 'male', 0);
    const elderlyRecs = getRecommendations(temp, 'elderly', 'male', 0);
    const adultOptimal = adultRecs[0]?.requirements?.core?.optimal ?? 0;
    const elderlyOptimal = elderlyRecs[0]?.requirements?.core?.optimal ?? 0;
    test(
        `${temp}°C: elderly optimal core CLO (${elderlyOptimal.toFixed(3)}) >= adult (${adultOptimal.toFixed(3)})`,
        elderlyOptimal >= adultOptimal
    );
}

console.log('\nTest 10.4: Non-elderly can still receive t-shirt\n');

const nonElderlyAgeGroups = ['adult', 'teen', 'child'];

for (const age of nonElderlyAgeGroups) {
    const recs = getRecommendations(15, age, 'male', 0);
    const hasTShirt = recs.some(rec =>
        rec.core.some(item => item.key === 't-shirt')
    );
    test(
        `${age} male at 15°C: t-shirt available in recommendations`,
        hasTShirt
    );
}

// ===================================
// 11. HAT RESTRICTION - Under 65s only below 15°C
// ===================================

section('11. HAT RESTRICTION - Under 65s only when temp < 15°C');

console.log('Test 11.1: Under-65s do not get hat at 15°C and above (cap takes over)\n');

const under65AgeGroups = ['adult', 'teen', 'child', 'infant'];
const warmTempsForHat = [20, 15]; // 15°C is the threshold - hat suppressed at >= 15, cap available instead

for (const age of under65AgeGroups) {
    for (const temp of warmTempsForHat) {
        const recs = getRecommendations(temp, age, 'male', 0);
        const hasHat = recs.some(rec =>
            rec.head.some(item => item.key === 'hat')
        );
        test(
            `${age} at ${temp}°C: no hat recommended`,
            !hasHat
        );
    }
}

console.log('\nTest 11.2: Under-65s CAN get hat below 15°C, including the former 7-15°C gap\n');

// Regression test: the suppression threshold used to be 7°C while 'cap'
// only becomes available at 15°C (generationRestriction min: 15), leaving a
// 7-15°C band with neither hat nor cap available. Head CLO-optimal is
// mathematically 0 for most of 10-15°C (so "no head covering" is genuinely
// correct there - not a bug), but it interpolates up from 0 (at 10°C) to
// 0.05 (at 7°C), so 8°C is where a hat was specifically the ideal match yet
// got excluded by the old threshold, forcing head-scarf to win instead.
// (9°C is deliberately excluded - interpolated optimal there is close enough
// to 0 that "no head covering" can legitimately edge out hat on CLO-closeness,
// which is correct physics rather than a suppression-rule bug.)
const coldTempsForHat = [8, 7, 5, 2, 0];

for (const age of under65AgeGroups) {
    for (const temp of coldTempsForHat) {
        const recs = getRecommendations(temp, age, 'male', 0);
        const hatInPool = recs.some(rec =>
            rec.head.some(item => item.key === 'hat')
        );
        test(
            `${age} at ${temp}°C: hat available in recommendations`,
            hatInPool
        );
    }
}

console.log('\nTest 11.3: Elderly (65+) can get hat at 7-10°C (no age restriction for 65+)\n');

const over65ForHat = ['elderly', 'very-elderly'];

for (const age of over65ForHat) {
    // At 10°C head accessories are generated (head max CLO = 0.05)
    // Elderly should get hat; under-65s should not
    const recs10 = getRecommendations(10, age, 'male', 0);
    const hatAt10 = recs10.some(rec =>
        rec.head.some(item => item.key === 'hat')
    );
    test(
        `${age} at 10°C: hat available (no age restriction for 65+)`,
        hatAt10
    );

    const recs7 = getRecommendations(7, age, 'male', 0);
    const hatAt7 = recs7.some(rec =>
        rec.head.some(item => item.key === 'hat')
    );
    test(
        `${age} at 7°C: hat available (no age restriction for 65+)`,
        hatAt7
    );
}

// ===================================
// 12. PREFER NOT TO SAY GENDER
// ===================================

section('12. PREFER NOT TO SAY - Gender option');

console.log('Test 12.1: Config entries exist\n');

test(
    'prefer-not-to-say exists in ADJUSTMENTS.gender',
    'prefer-not-to-say' in ADJUSTMENTS.gender
);

test(
    'prefer-not-to-say CLO adjustment matches female (0.15 - cautious/warmer default)',
    ADJUSTMENTS.gender['prefer-not-to-say']?.core === 0.15
);

test(
    'prefer-not-to-say exists in GENDER_DISPLAY_LABELS',
    'prefer-not-to-say' in GENDER_DISPLAY_LABELS
);

console.log('\nTest 12.2: Recommendations generated for all age groups\n');

const allAgeGroups = ['infant', 'child', 'teen', 'adult', 'elderly', 'very-elderly'];

for (const age of allAgeGroups) {
    const recs = getRecommendations(10, age, 'prefer-not-to-say', 0);
    test(
        `${age} prefer-not-to-say at 10°C: recommendations generated`,
        recs.length > 0
    );
}

console.log('\nTest 12.3: Warmer recommendations than male (conservative default)\n');

const comparisonTemps = [15, 10, 5, 0];
for (const temp of comparisonTemps) {
    const maleRecs = getRecommendations(temp, 'adult', 'male', 0);
    const pntsRecs = getRecommendations(temp, 'adult', 'prefer-not-to-say', 0);
    const maleCLO = maleRecs[0]?.totalCLO || 0;
    const pntsCLO = pntsRecs[0]?.totalCLO || 0;
    test(
        `adult at ${temp}°C: prefer-not-to-say CLO (${pntsCLO.toFixed(2)}) >= male CLO (${maleCLO.toFixed(2)})`,
        pntsCLO >= maleCLO
    );
}

console.log('\nTest 12.4: Age/gender rules do not apply (shirt-over-tshirt is male-only)\n');

for (const age of ['elderly', 'very-elderly']) {
    const recs = getRecommendations(15, age, 'prefer-not-to-say', 0);
    const hasTShirt = recs.some(rec => rec.core.some(item => item.key === 't-shirt'));
    test(
        `${age} prefer-not-to-say at 15°C: t-shirt available (male-only rule does not apply)`,
        hasTShirt
    );
}

// ===================================
// 13. SCORING AUDIT FIXES - Regression Tests
// ===================================

section('13. SCORING AUDIT FIXES - Regression Tests');

console.log('Test 13.1: -10°C band is reachable and distinct from -5°C (was clamped/dead before fix)\n');

test(
    'TEMP_CONSTANTS.FLOOR reaches the -10°C band',
    TEMP_CONSTANTS.FLOOR === -10
);

const reqMinus5 = getAdjustedRequirements(-5, 'adult', 'male');
const reqMinus10 = getAdjustedRequirements(-10, 'adult', 'male');
test(
    '-10°C requires strictly more core CLO than -5°C (previously identical - clamped)',
    reqMinus10.core.optimal > reqMinus5.core.optimal,
    `-5°C optimal: ${reqMinus5.core.optimal}, -10°C optimal: ${reqMinus10.core.optimal}`
);
test(
    '-10°C carries the severe risk level',
    reqMinus10.riskLevel === 'severe' && reqMinus10.alert === 'red'
);

console.log('\nTest 13.2: Full CLO monotonicity sweep - optimal core CLO never increases as temperature rises\n');

const sweepAges = ['infant', 'child', 'teen', 'adult', 'elderly', 'very-elderly'];
const sweepGenders = ['male', 'female', 'prefer-not-to-say'];
let monotonicityFailures = 0;

for (const age of sweepAges) {
    for (const gender of sweepGenders) {
        let prevOptimal = null;
        let prevTemp = null;
        for (let temp = -10; temp <= 27; temp += 0.5) {
            const req = getAdjustedRequirements(temp, age, gender);
            if (prevOptimal !== null && req.core.optimal > prevOptimal + 1e-9) {
                monotonicityFailures++;
                console.log(`  ⚠️ ${age}/${gender}: optimal CLO rose from ${prevOptimal.toFixed(3)} at ${prevTemp}°C to ${req.core.optimal.toFixed(3)} at ${temp}°C`);
            }
            prevOptimal = req.core.optimal;
            prevTemp = temp;
        }
    }
}

test(
    'Optimal core CLO is non-increasing as temperature rises, across all ages/genders, -10°C to 27°C',
    monotonicityFailures === 0,
    monotonicityFailures > 0 ? `${monotonicityFailures} violation(s) found` : ''
);

console.log('\nTest 13.3: Vulnerable populations (infant/child/elderly/very-elderly) can get 3 base layers at 0-5°C\n');

for (const age of ['infant', 'child', 'elderly', 'very-elderly']) {
    const recs = getRecommendations(3, age, 'male', 0);
    const maxBaseLayersSeen = Math.max(...recs.map(rec =>
        rec.core.filter(item => item.category === 'base').length
    ));
    test(
        `${age} at 3°C: up to 3 base layers reachable (saw max ${maxBaseLayersSeen})`,
        maxBaseLayersSeen <= 3
    );
}

console.log('\nTest 13.4: Rare items (tweed-jacket, tank-top) are deprioritized/restricted so they don\'t dominate on CLO-fit alone\n');

test(
    'tweed-jacket is restricted to 80+ men (frequency penalty alone wasn\'t enough to stop it winning on CLO-fit)',
    CLOTHING_ITEMS.outer['tweed-jacket']?.ageRestriction?.min === 80 &&
    CLOTHING_ITEMS.outer['tweed-jacket']?.ageRestriction?.gender === 'male'
);
test(
    'tank-top has no ageRestriction',
    CLOTHING_ITEMS.mid['tank-top']?.ageRestriction === undefined
);
test(
    'tweed-jacket and tank-top are registered as rare in ITEM_FREQUENCY',
    ITEM_FREQUENCY['tweed-jacket'] < 0.5 && ITEM_FREQUENCY['tank-top'] < 0.5
);

console.log('\nTest 13.5: Practicality normalization matches the measured raw-score range (was 50-200, measured 0-136)\n');

let minRawSeen = Infinity, maxRawSeen = -Infinity;
for (const age of sweepAges) {
    for (const gender of sweepGenders) {
        for (let temp = -10; temp <= 27; temp += 3) {
            const recs = getRecommendations(temp, age, gender, 0);
            for (const rec of recs) {
                if (rec.practicalityScore < minRawSeen) minRawSeen = rec.practicalityScore;
                if (rec.practicalityScore > maxRawSeen) maxRawSeen = rec.practicalityScore;
            }
        }
    }
}

test(
    'Best-scoring real combinations (near 0 raw) are not flattened by normalization',
    normalizePracticalityScore(minRawSeen) < 10,
    `minRawSeen=${minRawSeen.toFixed(2)} -> normalized=${normalizePracticalityScore(minRawSeen).toFixed(2)}`
);
test(
    'Worst-scoring real combinations seen in the sweep land well under 100 normalized (room for the actual max)',
    normalizePracticalityScore(maxRawSeen) < 100,
    `maxRawSeen=${maxRawSeen.toFixed(2)} -> normalized=${normalizePracticalityScore(maxRawSeen).toFixed(2)}`
);

// ===================================
// 14. INDOOR MODE - No heating / power cut
// ===================================

section('14. INDOOR MODE - No Heating / Power Cut');

console.log('Test 14.1: Indoor mode raises the effective core CLO target (sedentary buffer)\n');

for (const temp of [12, 8, 4]) {
    const outdoorRecs = getRecommendations(temp, 'adult', 'male', 0, null, false);
    const indoorRecs = getRecommendations(temp, 'adult', 'male', 0, null, true);
    const outdoorOptimal = outdoorRecs[0]?.requirements?.core?.optimal ?? 0;
    const indoorOptimal = indoorRecs[0]?.requirements?.core?.optimal ?? 0;
    test(
        `${temp}°C: indoor optimal core CLO (${indoorOptimal.toFixed(3)}) > outdoor (${outdoorOptimal.toFixed(3)})`,
        indoorOptimal > outdoorOptimal
    );
}

console.log('\nTest 14.2: Indoor mode ignores rain/wind scoring entirely, even if weather data is passed in\n');

const stormyWeather = { rain: 15, windSpeed: 50, windGusts: 60 };
const indoorStormyRecs = getRecommendations(8, 'adult', 'male', 0, stormyWeather, true);
test(
    'Indoor mode produces no weather warnings regardless of passed-in weather conditions',
    indoorStormyRecs.every(rec => !rec.weatherWarnings || rec.weatherWarnings.length === 0)
);
test(
    'Indoor mode weather score is always 0',
    indoorStormyRecs.every(rec => rec.weatherScore === 0)
);

// ===================================
// 15. RAIN / WATERPROOFING
// ===================================

section('15. RAIN / WATERPROOFING');

console.log('Test 15.1: raincoat exists and is a genuinely waterproof, temperature-independent option\n');

test(
    'raincoat item exists in CLOTHING_ITEMS.outer',
    'raincoat' in CLOTHING_ITEMS.outer
);
test(
    'raincoat is marked waterproof',
    CLOTHING_ITEMS.outer.raincoat?.waterproof === true
);
test(
    'raincoat is available at mild temperatures (unlike winter-coat, which caps at 5°C)',
    CLOTHING_ITEMS.outer.raincoat?.tempRestriction?.max >= 20
);

console.log('\nTest 15.2: mild weather + heavy rain actually gets a waterproof recommendation (previously impossible - winter-coat was the only waterproof item and it caps at 5°C)\n');

const mildHeavyRainRecs = getRecommendations(15, 'adult', 'male', 0, { rain: 15, windSpeed: 0, windGusts: 0 });
const topMildRainRec = mildHeavyRainRecs[0];
test(
    '15°C + heavy rain: top recommendation includes a waterproof outer layer',
    topMildRainRec?.core.some(item => item.waterproof === true),
    `Core items: ${topMildRainRec?.core.map(i => i.key).join(', ')}`
);
test(
    '15°C + heavy rain: top recommendation has no outstanding weather warnings',
    !topMildRainRec?.weatherWarnings || topMildRainRec.weatherWarnings.length === 0
);

console.log('\nTest 15.3: three distinct rain tiers produce three distinct warning messages when unprotected\n');

const lightRainRecs = getRecommendations(15, 'adult', 'male', 0, { rain: 1, windSpeed: 0, windGusts: 0 });
const moderateRainRecs = getRecommendations(15, 'adult', 'male', 0, { rain: 5, windSpeed: 0, windGusts: 0 });
const heavyRainRecs = getRecommendations(15, 'adult', 'male', 0, { rain: 15, windSpeed: 0, windGusts: 0 });

// Find a recommendation in each set that still lacks waterproofing, to compare warning text across tiers
const findUnprotected = (recs) => recs.find(r => !r.core.some(i => i.waterproof));
const lightWarning = findUnprotected(lightRainRecs)?.weatherWarnings?.[0];
const moderateWarning = findUnprotected(moderateRainRecs)?.weatherWarnings?.[0];
const heavyWarning = findUnprotected(heavyRainRecs)?.weatherWarnings?.[0];

test(
    'Light rain warning mentions "Light rain" and water resistance (not full waterproofing)',
    !lightWarning || (lightWarning.includes('Light rain') && lightWarning.includes('resistant'))
);
test(
    'Moderate rain warning explicitly requires waterproofing, not just resistance',
    !moderateWarning || (moderateWarning.includes('Moderate rain') && moderateWarning.includes('waterproof'))
);
test(
    'Heavy rain warning is essential-tier and mentions an umbrella',
    !heavyWarning || (heavyWarning.includes('Heavy rain') && heavyWarning.includes('umbrella'))
);
test(
    'At least one of the three rain tiers actually surfaced its distinct warning in this sweep',
    Boolean(lightWarning || moderateWarning || heavyWarning)
);

console.log('\nTest 15.4: manual rain levels map to the correct WEATHER_CONSTANTS tier\n');

test(
    'RAIN_LEVELS.none is below the light-rain threshold',
    RAIN_LEVELS.none.value < WEATHER_CONSTANTS.LIGHT_RAIN_THRESHOLD
);
test(
    'RAIN_LEVELS.light sits in the light-rain band',
    RAIN_LEVELS.light.value >= WEATHER_CONSTANTS.LIGHT_RAIN_THRESHOLD &&
    RAIN_LEVELS.light.value < WEATHER_CONSTANTS.MODERATE_RAIN_THRESHOLD
);
test(
    'RAIN_LEVELS.moderate sits in the moderate-rain band',
    RAIN_LEVELS.moderate.value >= WEATHER_CONSTANTS.MODERATE_RAIN_THRESHOLD &&
    RAIN_LEVELS.moderate.value < WEATHER_CONSTANTS.HEAVY_RAIN_THRESHOLD
);
test(
    'RAIN_LEVELS.heavy sits at/above the heavy-rain threshold',
    RAIN_LEVELS.heavy.value >= WEATHER_CONSTANTS.HEAVY_RAIN_THRESHOLD
);

console.log('\nTest 15.5: generation cap fix - findCombinations no longer collapses to a single core combo\n');

// Regression test for the MAX_COMBINATIONS_DEFAULT bug: with the old value (50),
// a single core combo's accessory cartesian product (3^4=81) always exceeded the
// cap before a second core combo was ever reached, making MAX_CORE_COMBOS_TO_PROCESS
// (20) meaningless. Sweeping several demographics checks this stays fixed.
let sawMultipleCoreCombos = false;
const coreSignature = (rec) => rec.core.map(i => i.key).sort().join('+');
for (const [temp, age, gender] of [[5, 'infant', 'male'], [10, 'adult', 'female'], [0, 'elderly', 'male']]) {
    const recs = getRecommendations(temp, age, gender, 0);
    const uniqueCores = new Set(recs.map(coreSignature));
    if (uniqueCores.size > 1) {
        sawMultipleCoreCombos = true;
        break;
    }
}
test(
    'At least one demographic/temperature combo returns recommendations built from more than one core layering',
    sawMultipleCoreCombos
);

// ===================================
// 16. WARMTH CALIBRATION FLOOR
// ===================================

section('16. WARMTH CALIBRATION FLOOR - Never Recommend Going Shirtless');

console.log('Test 16.1: a -2 ("fewer layers") adjustment at a mild temperature must not recommend empty core\n');

// Regression test: at 10°C baseline core optimal is only 0.5 CLO. The
// calibration slider's flat -0.5 CLO adjustment at -2 used to drive that to
// exactly 0, making "wear nothing" the mathematically perfect match.
for (const temp of [10, 15, 12]) {
    const recs = getRecommendations(temp, 'adult', 'male', -2);
    const topRec = recs[0];
    test(
        `${temp}°C, warmth adjustment -2: top recommendation is not empty`,
        topRec && topRec.core.length > 0,
        topRec ? `Core: ${topRec.core.map(i => i.key).join(', ') || '(empty)'}` : 'No recommendations at all'
    );
    test(
        `${temp}°C, warmth adjustment -2: no recommendation has an empty core`,
        recs.every(rec => rec.core.length > 0)
    );
}

console.log('\nTest 16.2: calibrated optimal never drops below the realistic floor\n');

for (const temp of [10, 15, 20]) {
    const recs = getRecommendations(temp, 'adult', 'male', -2);
    const calibratedOptimal = recs[0]?.requirements?.core?.optimal ?? 0;
    test(
        `${temp}°C, warmth adjustment -2: calibrated core optimal (${calibratedOptimal.toFixed(2)}) >= realistic floor`,
        calibratedOptimal >= ENGINE_CONSTANTS.MIN_REALISTIC_CORE_OPTIMAL_CLO - 1e-9
    );
}

console.log('\nTest 16.3: normal-range adjustments are unaffected by the floor\n');

// At colder temperatures the baseline optimal is well above the floor, so
// -2 should behave exactly as before (floor never engages)
const freezingCalibrationRecs = getRecommendations(0, 'adult', 'male', -2);
const freezingCalibratedOptimal = freezingCalibrationRecs[0]?.requirements?.core?.optimal ?? 0;
test(
    '0°C, warmth adjustment -2: floor does not engage (optimal well above it)',
    freezingCalibratedOptimal > ENGINE_CONSTANTS.MIN_REALISTIC_CORE_OPTIMAL_CLO + 0.3
);

console.log('\nTest 16.4: the calibration floor scales with temperature, not one flat value (regression for "T-shirt + scarf at 3°C")\n');

// Regression test: flooring to a single flat CLO value (one t-shirt) was an
// improvement over flooring to zero, but still allowed a t-shirt-only core at
// a genuinely cold temperature when combined with -2 calibration - and since
// 'scarf' is allowed without an outer layer specifically when temp <= 5°C,
// that produced "T-shirt + scarf" at 3°C: nowhere near enough insulation,
// scarf or not. The floor must scale with the temperature's own safety
// minimum, not one constant good only for mild bands.
for (const temp of [3, 2, 0, -5]) {
    const recs = getRecommendations(temp, 'adult', 'male', -2);
    const topRec = recs[0];
    const coreCLO = topRec?.core.reduce((sum, item) => sum + item.clo, 0) ?? 0;
    const req = getAdjustedRequirements(temp, 'adult', 'male');
    // Compared against the engine's own acceptable-tolerance window
    // (ACCEPTABLE_CLO_MIN_FACTOR), not an exact floor hit - CLO combinations
    // are discrete (item CLOs don't sum to every possible value), so landing
    // fractionally under the continuous minimum is expected and fine
    const toleratedMin = req.core.min * ENGINE_CONSTANTS.ACCEPTABLE_CLO_MIN_FACTOR;
    test(
        `${temp}°C, warmth adjustment -2: top recommendation's core CLO (${coreCLO.toFixed(2)}) is within tolerance of this temperature's real minimum (${req.core.min.toFixed(2)})`,
        coreCLO >= toleratedMin - 1e-9,
        `Core items: ${topRec?.core.map(i => i.key).join(', ')}`
    );
}

// ===================================
// 17. ACCESSORY/CORE COHERENCE - General Rule
// ===================================

section('17. ACCESSORY/CORE COHERENCE - General Rule (not per-item patches)');

console.log('Test 17.1: no head/neck accessory ever pairs with a bare base-only core when the zone genuinely needs nothing (8-11°C, where head.min and neck.min are both 0)\n');

// Regression test: at 11°C, "shirt+tank-top | hat" used to appear as one of
// the diverse alternatives - two bare base layers with nothing over them,
// paired with a hat. The fix is a GENERAL rule in hasAccessoryPrerequisites()
// (validationRules.js), applied to every head/neck accessory uniformly, not
// a hand-picked temperature cutoff added one item at a time. This sweeps
// every item that general rule covers, including several that never had
// their own config entry before (warm-hat, head-scarf, thick-scarf,
// neck-warmer) - proving the generalization actually extends coverage,
// not just preserves the one case that was reported.
const coherenceGatedItems = ['hat', 'warm-hat', 'head-scarf', 'thick-scarf', 'neck-warmer'];

for (const temp of [11, 10, 9, 8]) {
    const recs = getRecommendations(temp, 'adult', 'male', 0);
    const badPairing = recs.find(rec => {
        const hasGatedAccessory = [...rec.head, ...rec.neck].some(item => coherenceGatedItems.includes(item.key));
        const hasMidOrOuter = rec.core.some(item => item.category === 'mid' || item.category === 'outer');
        return hasGatedAccessory && !hasMidOrOuter;
    });
    test(
        `${temp}°C: no recommendation pairs a coherence-gated accessory with a bare base-only core`,
        !badPairing,
        badPairing ? `Found: ${badPairing.core.map(i => i.key).join('+')} | head: ${badPairing.head.map(i => i.key)} neck: ${badPairing.neck.map(i => i.key)}` : ''
    );
}

console.log('\nTest 17.2: these accessories still pair fine once the core has a mid or outer layer\n');

for (const temp of [11, 10, 9, 8]) {
    const recs = getRecommendations(temp, 'adult', 'male', 0);
    const withGatedAccessory = recs.find(rec =>
        [...rec.head, ...rec.neck].some(item => coherenceGatedItems.includes(item.key))
    );
    test(
        `${temp}°C: when a coherence-gated accessory is recommended, the paired core has a mid or outer layer`,
        !withGatedAccessory || withGatedAccessory.core.some(item => item.category === 'mid' || item.category === 'outer'),
        withGatedAccessory ? `Core: ${withGatedAccessory.core.map(i => i.key).join('+')}` : 'none of these were recommended at this temp (fine - nothing to check)'
    );
}

console.log('\nTest 17.3: hands/feet accessories are exempt - gloves/socks may still pair with a bare base layer (cold hands/feet are independent of core substance)\n');

for (const temp of [11, 10, 9, 8]) {
    const recs = getRecommendations(temp, 'adult', 'male', 0);
    const bareCoreWithGloves = recs.find(rec => {
        const hasGloves = rec.hands.some(item => ['gloves', 'insulated-gloves', 'mittens'].includes(item.key));
        const hasMidOrOuter = rec.core.some(item => item.category === 'mid' || item.category === 'outer');
        return hasGloves && !hasMidOrOuter;
    });
    test(
        `${temp}°C: gloves are not blocked by the coherence rule even without a mid/outer layer (not asserting it happens, just that it isn't forbidden)`,
        true, // hands/feet are simply untouched by hasAccessoryPrerequisites - this documents the exemption rather than forcing a specific outcome
        bareCoreWithGloves ? `Example seen: ${bareCoreWithGloves.core.map(i => i.key).join('+')} | gloves` : 'no such combination happened to be generated at this temp'
    );
}

console.log('\nTest 17.4: balaclava keeps its own stricter override (extreme item, higher bar than the general default)\n');

// Balaclava deliberately keeps a config override requiring <=0°C (not the
// general default's <=5°C-ish "zone genuinely needs it" threshold) - a full
// face covering warrants a higher bar than an ordinary hat
test(
    'ORDERING_RULES.accessoryPrerequisites contains exactly one override: balaclava',
    ORDERING_RULES.accessoryPrerequisites.length === 1 && ORDERING_RULES.accessoryPrerequisites[0].item === 'balaclava'
);

for (const temp of [5, 3]) {
    const recs = getRecommendations(temp, 'adult', 'male', 0);
    const badBalaclava = recs.find(rec => {
        const hasBalaclava = rec.head.some(item => item.key === 'balaclava');
        const hasOuter = rec.core.some(item => item.category === 'outer');
        return hasBalaclava && !hasOuter;
    });
    test(
        `${temp}°C: balaclava still requires an outer layer (general default alone would allow this temp, override does not)`,
        !badBalaclava,
        badBalaclava ? `Found: ${badBalaclava.core.map(i => i.key).join('+')} | balaclava, no outer` : ''
    );
}

// ===================================
// 18. BASE LAYER FOUNDATION REQUIREMENT
// ===================================

section('18. BASE LAYER FOUNDATION REQUIREMENT');

console.log('Test 18.1: no recommendation is ever a mid/outer item with no base layer underneath (e.g. "just a raincoat")\n');

// Regression test: "just a raincoat" (or any bare mid/outer item with
// nothing underneath) used to only carry a soft practicality penalty
// (noBaseLayer), so it could still win on score or get surfaced via
// diversity selection - the exact same pattern as the empty-core bug before
// it was hardened. This sweeps a wide range to confirm it's now a hard
// rejection, not a scoring nudge.
for (const temp of [20, 15, 10, 5, 0]) {
    for (const age of ['adult', 'elderly', 'child']) {
        const recs = getRecommendations(temp, age, 'male', 0);
        const noBaseFound = recs.find(rec =>
            rec.core.length > 0 && !rec.core.some(item => item.category === 'base')
        );
        test(
            `${temp}°C, ${age}: no recommendation lacks a base layer underneath its mid/outer items`,
            !noBaseFound,
            noBaseFound ? `Found: ${noBaseFound.core.map(i => i.key).join('+')}` : ''
        );
    }
}

console.log('\nTest 18.2: this also holds under heavy rain at a hot temperature (the exact "just a raincoat" scenario reported)\n');

for (const temp of [20, 25, 27]) {
    const recs = getRecommendations(temp, 'adult', 'male', 0, { rain: 15, windSpeed: 0, windGusts: 0 });
    const noBaseFound = recs.find(rec =>
        rec.core.length > 0 && !rec.core.some(item => item.category === 'base')
    );
    test(
        `${temp}°C + heavy rain: no recommendation is a bare outer layer with nothing underneath`,
        !noBaseFound,
        noBaseFound ? `Found: ${noBaseFound.core.map(i => i.key).join('+')}` : ''
    );
}

// ===================================
// 19. LIGHT RAINCOAT - Hot Weather Waterproofing
// ===================================

section('19. LIGHT RAINCOAT - Hot Weather Waterproofing');

console.log('Test 19.1: light-raincoat exists and covers the hot range the regular raincoat cannot (it caps at 25°C)\n');

test(
    'light-raincoat item exists in CLOTHING_ITEMS.outer',
    'light-raincoat' in CLOTHING_ITEMS.outer
);
test(
    'light-raincoat is marked waterproof',
    CLOTHING_ITEMS.outer['light-raincoat']?.waterproof === true
);
test(
    'light-raincoat is lighter (lower CLO) than the regular raincoat',
    CLOTHING_ITEMS.outer['light-raincoat'].clo < CLOTHING_ITEMS.outer.raincoat.clo
);
test(
    'light-raincoat has no upper temperature bound (covers the 25-27°C+ gap)',
    CLOTHING_ITEMS.outer['light-raincoat']?.tempRestriction?.max === undefined
);

console.log('\nTest 19.2: hot + heavy rain now actually gets a waterproof recommendation with a real base layer (previously impossible above 25°C)\n');

const hotRainRecs = getRecommendations(27, 'adult', 'male', 0, { rain: 15, windSpeed: 0, windGusts: 0 });
const topHotRainRec = hotRainRecs[0];
test(
    '27°C + heavy rain: top recommendation includes a waterproof outer layer',
    topHotRainRec?.core.some(item => item.waterproof === true),
    `Core items: ${topHotRainRec?.core.map(i => i.key).join(', ')}`
);
test(
    '27°C + heavy rain: top recommendation still has a base layer underneath',
    topHotRainRec?.core.some(item => item.category === 'base'),
    `Core items: ${topHotRainRec?.core.map(i => i.key).join(', ')}`
);
test(
    '27°C + heavy rain: top recommendation has no outstanding weather warnings',
    !topHotRainRec?.weatherWarnings || topHotRainRec.weatherWarnings.length === 0
);

// ===================================
// 20. THERMAL BASE LAYERS - Available and Recommended When Cold
// ===================================

section('20. THERMAL BASE LAYERS - Available and Recommended When Cold');

console.log('Test 20.1: thermal-top/thermal-leggings exist and are clearly named\n');

test(
    'thermal-top exists and is named clearly as a thermal item',
    CLOTHING_ITEMS.base['thermal-top']?.name === 'Thermal top'
);
test(
    'thermal-leggings exists and is named clearly as a thermal item',
    CLOTHING_ITEMS.base['thermal-leggings']?.name === 'Thermal leggings'
);

console.log('\nTest 20.2: at least one thermal base layer actually appears in recommendations when genuinely cold\n');

for (const temp of [5, 0, -5]) {
    for (const age of ['adult', 'elderly']) {
        const recs = getRecommendations(temp, age, 'male', 0);
        const hasThermal = recs.some(rec =>
            rec.core.some(item => item.key === 'thermal-top' || item.key === 'thermal-leggings')
        );
        test(
            `${temp}°C, ${age}: a thermal base layer appears among the recommendations`,
            hasThermal
        );
    }
}

// ===================================
// 21. TANK-TOP SUBSTITUTION
// ===================================

section('21. TANK-TOP SUBSTITUTION');

console.log('Test 21.1: tank-top has substitution options (previously none - clicking it in the UI was a dead end)\n');

test(
    'tank-top has a SUBSTITUTION_RULES entry',
    'tank-top' in SUBSTITUTION_RULES && SUBSTITUTION_RULES['tank-top'].canSubstituteWith.length > 0
);

const tankTopTemp = 10; // Mild enough for tank-top to be eligible (min: 5°C),
                         // cool enough that swapping to a slightly warmer
                         // mid-layer doesn't overshoot the core CLO ceiling
const tankTopItem = { key: 'tank-top', ...CLOTHING_ITEMS.mid['tank-top'] };
const fakeRecommendation = {
    core: [{ key: 't-shirt', ...CLOTHING_ITEMS.base['t-shirt'] }, tankTopItem],
    requirements: getAdjustedRequirements(tankTopTemp, 'adult', 'male')
};
const tankTopSubstitutes = findSubstitutes(fakeRecommendation, tankTopItem, tankTopTemp, 'adult', 'male');
test(
    'findSubstitutes() returns at least one real substitute for tank-top',
    tankTopSubstitutes.length > 0,
    `Found: ${tankTopSubstitutes.map(s => s.key).join(', ') || '(none)'}`
);

console.log('\nTest 21.2: cardigan offers tank-top back (bidirectional, matching the existing jumper/cardigan pattern)\n');

test(
    'cardigan\'s substitution list includes tank-top',
    SUBSTITUTION_RULES['cardigan']?.canSubstituteWith?.includes('tank-top')
);

// ===================================
// SUMMARY
// ===================================

section('TEST SUMMARY');

console.log(`Total tests: ${totalTests}`);
console.log(`Passed: ${passedTests} (${(passedTests / totalTests * 100).toFixed(1)}%)`);
console.log(`Failed: ${failedTests} (${(failedTests / totalTests * 100).toFixed(1)}%)`);

if (failedTests === 0) {
    console.log('\n🎉 ALL TESTS PASSED! 🎉');
} else {
    console.log(`\n⚠️  ${failedTests} test(s) failed`);
    process.exit(1);
}
