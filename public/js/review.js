/**
 * Clothing Combination Review System
 * Allows systematic review of all clothing combinations across age, gender, and temperature ranges
 */

import { getRecommendations } from './engine.js';

// Configuration
const TEMP_MIN = -15;
const TEMP_MAX = 20;
const TEMP_STEP = 0.5;

const AGE_CATEGORIES = [
    { category: 'infant', label: 'Infant (0-2)', gender: 'any' },
    { category: 'child', label: 'Child (3-12)', gender: 'any' },
    { category: 'teen', label: 'Teen (13-17)', genders: ['male', 'female'] },
    { category: 'adult', label: 'Adult (18-64)', genders: ['male', 'female'] },
    { category: 'elderly', label: 'Elderly (65-80)', genders: ['male', 'female'] },
    { category: 'very-elderly', label: 'Very Elderly (80+)', genders: ['male', 'female'] }
];

// State
const state = {
    combinations: [],
    currentIndex: 0,
    results: [],
    currentCombination: null
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    generateCombinationList();
    attachEventListeners();
    loadNextCombination();
});

/**
 * Generates list of all age/gender/temperature combinations to review
 */
function generateCombinationList() {
    const combinations = [];

    AGE_CATEGORIES.forEach(ageConfig => {
        const genders = ageConfig.genders || [ageConfig.gender];

        genders.forEach(gender => {
            // Generate temperature points
            for (let temp = TEMP_MIN; temp <= TEMP_MAX; temp += TEMP_STEP) {
                // Round to avoid floating point issues
                const roundedTemp = Math.round(temp * 10) / 10;

                combinations.push({
                    ageCategory: ageConfig.category,
                    ageLabel: ageConfig.label,
                    gender: gender,
                    temperature: roundedTemp
                });
            }
        });
    });

    state.combinations = combinations;
    document.getElementById('totalCombinations').textContent = combinations.length;
}

/**
 * Loads and displays the next combination to review
 */
function loadNextCombination() {
    if (state.currentIndex >= state.combinations.length) {
        showCompleteScreen();
        return;
    }

    const combo = state.combinations[state.currentIndex];
    state.currentCombination = combo;

    // Update progress display
    document.getElementById('currentIndex').textContent = state.currentIndex + 1;
    document.getElementById('currentProfile').textContent = `${combo.ageLabel} (${combo.gender})`;
    document.getElementById('currentTemp').textContent = combo.temperature;

    // Update profile section
    document.getElementById('displayAgeCategory').textContent = combo.ageLabel;
    document.getElementById('displayGender').textContent = combo.gender === 'any' ? 'Any' :
        combo.gender.charAt(0).toUpperCase() + combo.gender.slice(1);
    document.getElementById('displayTemp').textContent = `${combo.temperature}°C`;

    // Generate and display recommendation
    try {
        const recommendations = getRecommendations(
            combo.temperature,
            combo.ageCategory,
            combo.gender,
            0, // no warmth adjustment
            null // no weather conditions
        );

        if (!recommendations || recommendations.length === 0) {
            displayError('No valid recommendations generated for this scenario');
            return;
        }

        displayRecommendation(recommendations[0]);
    } catch (error) {
        console.error('Error generating recommendation:', error);
        displayError(`Error: ${error.message}`);
    }
}

/**
 * Displays a clothing recommendation
 */
function displayRecommendation(recommendation) {
    const container = document.getElementById('recommendationDisplay');
    let html = '';

    // Group core items by category
    const coreByCategory = {
        base: recommendation.core.filter(item => item.category === 'base'),
        mid: recommendation.core.filter(item => item.category === 'mid'),
        outer: recommendation.core.filter(item => item.category === 'outer')
    };

    // Display base layers
    html += generateSection('Base Layers', coreByCategory.base);

    // Display mid layers
    html += generateSection('Mid Layers', coreByCategory.mid);

    // Display outer layers
    html += generateSection('Outer Layer', coreByCategory.outer);

    // Display accessories
    const accessories = [
        ...recommendation.head,
        ...recommendation.hands,
        ...recommendation.neck,
        ...recommendation.feet
    ];
    html += generateSection('Accessories', accessories);

    // Show CLO info
    html += `
        <div class="recommendation-section">
            <h3>Technical Details</h3>
            <div class="profile-info">
                <div class="profile-item">
                    <div class="profile-label">Total CLO</div>
                    <div class="profile-value">${recommendation.totalCLO.toFixed(2)}</div>
                </div>
                <div class="profile-item">
                    <div class="profile-label">Core CLO</div>
                    <div class="profile-value">${recommendation.coreCLO.toFixed(2)}</div>
                </div>
                <div class="profile-item">
                    <div class="profile-label">Alert Level</div>
                    <div class="profile-value">${recommendation.requirements.alert.toUpperCase()}</div>
                </div>
            </div>
        </div>
    `;

    container.innerHTML = html;
}

/**
 * Generates HTML for a section of items
 */
function generateSection(title, items) {
    if (items.length === 0) {
        return `
            <div class="recommendation-section">
                <h3>${title}</h3>
                <div class="empty-section">None</div>
            </div>
        `;
    }

    let html = `
        <div class="recommendation-section">
            <h3>${title}</h3>
            <ul class="item-list">
    `;

    items.forEach(item => {
        html += `<li class="item">${item.name}</li>`;
    });

    html += '</ul></div>';
    return html;
}

/**
 * Displays an error message
 */
function displayError(message) {
    const container = document.getElementById('recommendationDisplay');
    container.innerHTML = `
        <div class="alert alert-error">
            <strong>Error:</strong> ${message}
        </div>
    `;
}

/**
 * Handles approval of current combination
 */
function handleApprove() {
    recordResult('approved', null);
    moveToNext();
}

/**
 * Handles rejection of current combination
 */
function handleReject() {
    // Show feedback modal
    const modal = document.getElementById('feedbackModal');
    const textarea = document.getElementById('feedbackText');
    textarea.value = '';
    modal.classList.add('active');
    textarea.focus();
}

/**
 * Submits feedback and moves to next
 */
function submitFeedback() {
    const feedback = document.getElementById('feedbackText').value.trim();

    if (!feedback) {
        alert('Please provide feedback about the issue');
        return;
    }

    recordResult('rejected', feedback);
    closeModal();
    moveToNext();
}

/**
 * Records the review result
 */
function recordResult(status, feedback) {
    const combo = state.currentCombination;

    state.results.push({
        index: state.currentIndex + 1,
        ageCategory: combo.ageCategory,
        ageLabel: combo.ageLabel,
        gender: combo.gender,
        temperature: combo.temperature,
        status: status,
        feedback: feedback,
        timestamp: new Date().toISOString()
    });
}

/**
 * Moves to next combination
 */
function moveToNext() {
    state.currentIndex++;
    loadNextCombination();
}

/**
 * Shows completion screen
 */
function showCompleteScreen() {
    document.getElementById('reviewContent').style.display = 'none';
    document.getElementById('completeContent').style.display = 'block';

    // Calculate stats
    const total = state.results.length;
    const approved = state.results.filter(r => r.status === 'approved').length;
    const rejected = state.results.filter(r => r.status === 'rejected').length;

    document.getElementById('statTotal').textContent = total;
    document.getElementById('statApproved').textContent = approved;
    document.getElementById('statRejected').textContent = rejected;
}

/**
 * Exports results to JSON file
 */
function exportResults() {
    const rejectedOnly = state.results.filter(r => r.status === 'rejected');

    const exportData = {
        exportDate: new Date().toISOString(),
        totalReviewed: state.results.length,
        approved: state.results.filter(r => r.status === 'approved').length,
        rejected: rejectedOnly.length,
        rejectedCombinations: rejectedOnly.map(result => ({
            scenario: `${result.ageLabel} (${result.gender}) at ${result.temperature}°C`,
            ageCategory: result.ageCategory,
            gender: result.gender,
            temperature: result.temperature,
            feedback: result.feedback,
            reviewedAt: result.timestamp
        })),
        allResults: state.results
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });

    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `review-results-${new Date().toISOString().split('T')[0]}.json`;
    link.click();

    URL.revokeObjectURL(url);
}

/**
 * Closes the feedback modal
 */
function closeModal() {
    document.getElementById('feedbackModal').classList.remove('active');
}

/**
 * Attaches event listeners
 */
function attachEventListeners() {
    document.getElementById('approveBtn').addEventListener('click', handleApprove);
    document.getElementById('rejectBtn').addEventListener('click', handleReject);
    document.getElementById('submitFeedbackBtn').addEventListener('click', submitFeedback);
    document.getElementById('cancelBtn').addEventListener('click', closeModal);
    document.getElementById('exportBtn').addEventListener('click', exportResults);

    // Close modal on backdrop click
    document.getElementById('feedbackModal').addEventListener('click', (e) => {
        if (e.target.id === 'feedbackModal') {
            closeModal();
        }
    });

    // Close modal on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeModal();
        }
    });

    // Keyboard shortcuts for approve/reject
    document.addEventListener('keydown', (e) => {
        // Only if modal is not open
        if (!document.getElementById('feedbackModal').classList.contains('active')) {
            if (e.key === 'a' || e.key === 'A') {
                handleApprove();
            } else if (e.key === 'r' || e.key === 'R') {
                handleReject();
            }
        }
    });
}
