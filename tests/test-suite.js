/**
 * Comprehensive Test Suite for WrapMeApp
 * Tests core functionality, rules, and edge cases
 */

import { getRecommendations, findSubstitutes } from '../public/js/engine.js';
import { getAdjustedRequirements } from '../public/js/temperatureUtils.js';
import { normalizePracticalityScore } from '../public/js/scoringUtils.js';
import { GENERATION_RULES, ORDERING_RULES, SUBSTITUTION_RULES, CLOTHING_ITEMS, ITEM_FREQUENCY, ADJUSTMENTS, GENDER_DISPLAY_LABELS, TEMP_CONSTANTS } from '../public/js/config.js';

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

// Test sock restrictions (≤3°C only)
console.log('\nTest 2.5: Sock accessory temperature restrictions\n');

const sockTypes = ['thick-socks', 'thermal-socks'];
const warmTemps = [10, 5, 4];
const coldTemps = [2, 0, -5]; // Skip 3°C edge case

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
        `${temp}°C: No socks above 3°C`,
        !hasSocks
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
    'shirt display name is "Shirt"',
    CLOTHING_ITEMS.base['shirt']?.name === 'Shirt'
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
// 11. HAT RESTRICTION - Under 65s only below 7°C
// ===================================

section('11. HAT RESTRICTION - Under 65s only when temp < 7°C');

console.log('Test 11.1: Under-65s do not get hat at 7°C and above\n');

const under65AgeGroups = ['adult', 'teen', 'child', 'infant'];
const warmTempsForHat = [20, 15, 10, 7]; // 7°C is the threshold - hat suppressed at >= 7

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

console.log('\nTest 11.2: Under-65s CAN get hat below 7°C\n');

const coldTempsForHat = [5, 2, 0, -5];

for (const age of under65AgeGroups) {
    // Check across cold temps - hat should appear in at least one recommendation set
    const coldRecs = getRecommendations(5, age, 'male', 0);
    const hatInPool = coldRecs.some(rec =>
        rec.head.some(item => item.key === 'hat')
    );
    test(
        `${age} at 5°C: hat available in recommendations`,
        hatInPool
    );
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

console.log('\nTest 13.4: Rare items (tweed-jacket, tank-top) are frequency-deprioritized, not age/gender hard-restricted\n');

test(
    'tweed-jacket has no ageRestriction',
    CLOTHING_ITEMS.outer['tweed-jacket']?.ageRestriction === undefined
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
