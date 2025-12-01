import { getRecommendations } from '../public/js/engine.js';

console.log('=== COMPREHENSIVE COMBINATION TEST SUITE ===\n');
console.log('Testing all age groups × genders × temperatures\n');

// Define test parameters
const ageGroups = ['infant', 'child', 'teen', 'adult', 'elderly', 'very-elderly'];
const genders = ['male', 'female'];
// Test every degree from -15°C to 20°C
const temperatures = [];
for (let temp = -15; temp <= 20; temp++) {
    temperatures.push(temp);
}

// Statistics
let totalTests = 0;
let passedTests = 0;
let failedTests = 0;
const failures = [];

// Run all combinations
console.log(`Testing ${ageGroups.length} age groups × ${genders.length} genders × ${temperatures.length} temperatures`);
console.log(`Total combinations: ${ageGroups.length * genders.length * temperatures.length}\n`);

for (const age of ageGroups) {
    for (const gender of genders) {
        let ageGenderFailures = 0;

        for (const temp of temperatures) {
            totalTests++;

            try {
                const recs = getRecommendations(temp, age, gender, 0);

                if (recs.length === 0) {
                    failedTests++;
                    ageGenderFailures++;
                    failures.push({
                        age,
                        gender,
                        temp,
                        error: 'No recommendations generated'
                    });
                } else {
                    passedTests++;

                    // Validate that recommendations don't have conflicts
                    for (const rec of recs) {
                        const hasJumper = rec.core.some(item => item.key === 'jumper');
                        const hasThickJumper = rec.core.some(item => item.key === 'thick-jumper');

                        if (hasJumper && hasThickJumper) {
                            failedTests++;
                            passedTests--; // Undo the pass increment
                            ageGenderFailures++;
                            failures.push({
                                age,
                                gender,
                                temp,
                                error: 'Conflict: jumper + thick-jumper in recommendations'
                            });
                            break;
                        }
                    }
                }
            } catch (error) {
                failedTests++;
                ageGenderFailures++;
                failures.push({
                    age,
                    gender,
                    temp,
                    error: error.message
                });
            }
        }

        // Report progress for each age/gender combination
        const status = ageGenderFailures === 0 ? '✅' : '❌';
        const failInfo = ageGenderFailures > 0 ? ` (${ageGenderFailures} failures)` : '';
        console.log(`${status} ${age.padEnd(12)} ${gender.padEnd(6)} - ${temperatures.length - ageGenderFailures}/${temperatures.length} passed${failInfo}`);
    }
}

// Summary
console.log('\n' + '='.repeat(60));
console.log('TEST SUMMARY');
console.log('='.repeat(60));
console.log(`Total tests:  ${totalTests}`);
console.log(`Passed:       ${passedTests} (${(passedTests / totalTests * 100).toFixed(1)}%)`);
console.log(`Failed:       ${failedTests} (${(failedTests / totalTests * 100).toFixed(1)}%)`);

// Detailed failure report
if (failures.length > 0) {
    console.log('\n' + '='.repeat(60));
    console.log('FAILURES');
    console.log('='.repeat(60));

    // Group failures by error type
    const errorTypes = {};
    failures.forEach(f => {
        const key = f.error;
        if (!errorTypes[key]) {
            errorTypes[key] = [];
        }
        errorTypes[key].push(f);
    });

    for (const [errorType, cases] of Object.entries(errorTypes)) {
        console.log(`\n${errorType} (${cases.length} cases):`);

        // Show first 10 examples
        const examples = cases.slice(0, 10);
        examples.forEach(f => {
            console.log(`  - ${f.age} ${f.gender} at ${f.temp}°C`);
        });

        if (cases.length > 10) {
            console.log(`  ... and ${cases.length - 10} more cases`);
        }
    }

    console.log('\n' + '='.repeat(60));
    process.exit(1);
} else {
    console.log('\n✅ ALL TESTS PASSED!\n');
    process.exit(0);
}
