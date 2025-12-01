/**
 * Comprehensive Test Suite for WrapMeApp
 * Tests core functionality, rules, and edge cases
 */

import { getRecommendations, findSubstitutes } from './public/js/engine.js';
import { GENERATION_RULES, ORDERING_RULES, SUBSTITUTION_RULES } from './public/js/config.js';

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
