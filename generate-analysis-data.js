/**
 * Generate comprehensive analysis data for all age/gender/temperature combinations
 * Outputs both JSON and CSV formats for analysis
 */

import { getRecommendations } from './public/js/engine.js';
import { writeFileSync } from 'fs';

const ageGroups = [
    { key: 'infant', label: 'Infant (0-2)' },
    { key: 'child', label: 'Child (3-12)' },
    { key: 'teen', label: 'Teen (13-17)' },
    { key: 'adult', label: 'Adult (18-64)' },
    { key: 'elderly', label: 'Elderly (65-80)' },
    { key: 'very-elderly', label: 'Very Elderly (80+)' }
];

const genders = ['male', 'female'];

// Generate temperature range from -15 to 40 in 1 degree increments
const temperatures = [];
for (let temp = -15; temp <= 40; temp++) {
    temperatures.push(temp);
}

console.log('Generating analysis data...');
console.log(`Age groups: ${ageGroups.length}`);
console.log(`Genders: ${genders.length}`);
console.log(`Temperatures: ${temperatures.length} (from ${temperatures[0]}°C to ${temperatures[temperatures.length - 1]}°C)`);
console.log(`Total combinations: ${ageGroups.length * genders.length * temperatures.length}`);
console.log('');

const analysisData = [];
let totalProcessed = 0;

// Generate data for all combinations
for (const temp of temperatures) {
    for (const ageGroup of ageGroups) {
        for (const gender of genders) {
            const recs = getRecommendations(temp, ageGroup.key, gender, 0);

            // Get top 3 recommendations
            const top3 = recs.slice(0, 3).map((rec, index) => {
                const coreItems = rec.core.map(item => ({
                    key: item.key,
                    name: item.name,
                    clo: item.clo,
                    category: item.category
                }));

                const accessories = {
                    head: rec.head.map(item => ({ key: item.key, name: item.name, clo: item.clo })),
                    hands: rec.hands.map(item => ({ key: item.key, name: item.name, clo: item.clo })),
                    neck: rec.neck.map(item => ({ key: item.key, name: item.name, clo: item.clo })),
                    feet: rec.feet.map(item => ({ key: item.key, name: item.name, clo: item.clo }))
                };

                return {
                    rank: index + 1,
                    coreItems,
                    accessories,
                    totalCLO: rec.totalCLO,
                    coreCLO: rec.coreCLO,
                    practicalityScore: rec.practicalityScore,
                    meetsRequirements: rec.meetsRequirements
                };
            });

            const record = {
                temperature: temp,
                ageGroup: ageGroup.key,
                ageGroupLabel: ageGroup.label,
                gender,
                hasRecommendations: recs.length > 0,
                recommendationCount: recs.length,
                top3Recommendations: top3,
                requirements: recs.length > 0 ? {
                    core: recs[0].requirements.core,
                    head: recs[0].requirements.head,
                    hands: recs[0].requirements.hands,
                    neck: recs[0].requirements.neck,
                    feet: recs[0].requirements.feet,
                    riskLevel: recs[0].requirements.riskLevel,
                    alert: recs[0].requirements.alert
                } : null,
                timestamp: new Date().toISOString()
            };

            analysisData.push(record);
            totalProcessed++;

            if (totalProcessed % 100 === 0) {
                console.log(`Processed ${totalProcessed}/${ageGroups.length * genders.length * temperatures.length}...`);
            }
        }
    }
}

console.log(`\nCompleted! Processed ${totalProcessed} combinations.`);

// Write JSON file
const jsonOutput = {
    metadata: {
        generatedAt: new Date().toISOString(),
        totalCombinations: analysisData.length,
        ageGroups: ageGroups.map(ag => ({ key: ag.key, label: ag.label })),
        genders,
        temperatureRange: {
            min: temperatures[0],
            max: temperatures[temperatures.length - 1],
            count: temperatures.length
        }
    },
    data: analysisData
};

writeFileSync('analysis-data.json', JSON.stringify(jsonOutput, null, 2));
console.log('\n✅ JSON file created: analysis-data.json');

// Write flattened CSV file for easy analysis
const csvHeaders = [
    'Temperature',
    'Age Group',
    'Age Label',
    'Gender',
    'Has Recommendations',
    'Recommendation Count',
    // Top recommendation details
    'Top1 Core Items',
    'Top1 Core Count',
    'Top1 Base Items',
    'Top1 Mid Items',
    'Top1 Outer Items',
    'Top1 Head',
    'Top1 Hands',
    'Top1 Neck',
    'Top1 Feet',
    'Top1 Total CLO',
    'Top1 Core CLO',
    'Top1 Practicality Score',
    // Requirements
    'Required Core Min',
    'Required Core Max',
    'Required Core Optimal',
    'Risk Level',
    'Alert Level'
];

const csvRows = [csvHeaders.join(',')];

for (const record of analysisData) {
    const top1 = record.top3Recommendations[0];

    const coreItemNames = top1 ? top1.coreItems.map(i => i.name).join(';') : '';
    const coreCount = top1 ? top1.coreItems.length : 0;
    const baseItems = top1 ? top1.coreItems.filter(i => i.category === 'base').map(i => i.name).join(';') : '';
    const midItems = top1 ? top1.coreItems.filter(i => i.category === 'mid').map(i => i.name).join(';') : '';
    const outerItems = top1 ? top1.coreItems.filter(i => i.category === 'outer').map(i => i.name).join(';') : '';

    const head = top1 ? top1.accessories.head.map(i => i.name).join(';') : '';
    const hands = top1 ? top1.accessories.hands.map(i => i.name).join(';') : '';
    const neck = top1 ? top1.accessories.neck.map(i => i.name).join(';') : '';
    const feet = top1 ? top1.accessories.feet.map(i => i.name).join(';') : '';

    const row = [
        record.temperature,
        record.ageGroup,
        `"${record.ageGroupLabel}"`,
        record.gender,
        record.hasRecommendations,
        record.recommendationCount,
        `"${coreItemNames}"`,
        coreCount,
        `"${baseItems}"`,
        `"${midItems}"`,
        `"${outerItems}"`,
        `"${head}"`,
        `"${hands}"`,
        `"${neck}"`,
        `"${feet}"`,
        top1 ? top1.totalCLO.toFixed(2) : '',
        top1 ? top1.coreCLO.toFixed(2) : '',
        top1 ? top1.practicalityScore.toFixed(2) : '',
        record.requirements ? record.requirements.core.min.toFixed(2) : '',
        record.requirements ? record.requirements.core.max.toFixed(2) : '',
        record.requirements ? record.requirements.core.optimal.toFixed(2) : '',
        record.requirements ? record.requirements.riskLevel : '',
        record.requirements ? record.requirements.alert : ''
    ];

    csvRows.push(row.join(','));
}

writeFileSync('analysis-data.csv', csvRows.join('\n'));
console.log('✅ CSV file created: analysis-data.csv');

// Generate summary statistics
const summaryStats = {
    totalCombinations: analysisData.length,
    withRecommendations: analysisData.filter(r => r.hasRecommendations).length,
    withoutRecommendations: analysisData.filter(r => !r.hasRecommendations).length,
    successRate: (analysisData.filter(r => r.hasRecommendations).length / analysisData.length * 100).toFixed(2) + '%',
    byTemperature: {},
    byAgeGroup: {},
    byGender: {}
};

// Group by temperature
for (const temp of temperatures) {
    const tempRecords = analysisData.filter(r => r.temperature === temp);
    summaryStats.byTemperature[`${temp}°C`] = {
        total: tempRecords.length,
        withRecs: tempRecords.filter(r => r.hasRecommendations).length,
        withoutRecs: tempRecords.filter(r => !r.hasRecommendations).length
    };
}

// Group by age
for (const age of ageGroups) {
    const ageRecords = analysisData.filter(r => r.ageGroup === age.key);
    summaryStats.byAgeGroup[age.label] = {
        total: ageRecords.length,
        withRecs: ageRecords.filter(r => r.hasRecommendations).length,
        withoutRecs: ageRecords.filter(r => !r.hasRecommendations).length
    };
}

// Group by gender
for (const gender of genders) {
    const genderRecords = analysisData.filter(r => r.gender === gender);
    summaryStats.byGender[gender] = {
        total: genderRecords.length,
        withRecs: genderRecords.filter(r => r.hasRecommendations).length,
        withoutRecs: genderRecords.filter(r => !r.hasRecommendations).length
    };
}

writeFileSync('analysis-summary.json', JSON.stringify(summaryStats, null, 2));
console.log('✅ Summary statistics created: analysis-summary.json');

console.log('\n📊 Summary:');
console.log(`   Total combinations: ${summaryStats.totalCombinations}`);
console.log(`   With recommendations: ${summaryStats.withRecommendations} (${summaryStats.successRate})`);
console.log(`   Without recommendations: ${summaryStats.withoutRecommendations}`);
console.log('\n✨ Analysis data generation complete!');
