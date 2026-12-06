/**
 * WrapMeApp - Main Application v1.9.2
 * Clean, modular design using CLO-guided calculation engine
 *
 * v1.9.2: Redesigned weather button - compact inline "Enter" button
 * v1.9.1: Added change location button for easy location switching
 * v1.9.0: Comprehensive UX/UI improvements - responsive, accessible, dark mode
 * v1.8.7: Simplified warmth indicator - removed CLO references, added color gradient
 * v1.8.6: Removed artificial 300ms delay - instant recommendations
 * v1.8.5: Removed "Temperature outside" heading, enlarged profile display
 * v1.8.4: Fixed icon layout - icons now inline with each item
 * v1.8.3: Fixed weather result UX - displays below input, keeps address intact
 * v1.8.2: Removed overly strict winter coat validation
 * v1.8.1: Fixed unrealistic CLO requirements for cold weather
 * v1.8.0: T-shirt foundation layering system
 * v1.7.0: Address input, geocoding, weather API integration
 */

import { getRecommendations, findSubstitutes, replaceItem } from './engine.js?v=1.9.3';
import {
    UI_CONSTANTS,
    TEMP_CONSTANTS,
    WEATHER_CONSTANTS,
    AGE_MAPPINGS,
    AGE_DISPLAY_LABELS,
    AGE_CATEGORY_LABELS,
    GENDER_DISPLAY_LABELS,
    INDOOR_MODE_CONSTANTS,
    INDOOR_FEEL_HINTS,
    INDOOR_SAFETY_TIPS,
    INDOOR_SAFETY_WARNING,
    RAIN_LEVELS
} from './config.js';

// =======================
// CONSTANTS (from config)
// =======================

// Use centralized constants from config.js
const {
    DEFAULT_TEMPERATURE,
    DEFAULT_WARMTH_ADJUSTMENT,
    SCREEN_TRANSITION_DELAY,
    GEOLOCATION_TIMEOUT,
    GEOLOCATION_MAX_AGE,
    TEMP_SLIDER_MIN,
    TEMP_SLIDER_MAX,
    WARMTH_SLIDER_MIN,
    WARMTH_SLIDER_MAX,
    WARMTH_SLIDER_STEP,
    WARMTH_ADJUSTMENT_MULTIPLIER
} = UI_CONSTANTS;

const { EXTREME_COLD, FREEZING } = TEMP_CONSTANTS;

// Application state
const state = {
    age: null,
    ageCategory: null,
    gender: null,
    temperature: DEFAULT_TEMPERATURE,
    context: 'outdoor', // 'outdoor' | 'indoor' - indoor mode is for no heating / a power cut
    location: null,
    currentRecommendation: null,
    warmthAdjustment: DEFAULT_WARMTH_ADJUSTMENT,
    weatherConditions: {
        precipitation: 0,
        rain: 0,
        windSpeed: 0,
        windGusts: 0,
        weatherCode: 0
    }
};

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    attachEventListeners();
    initPwaInstall();
});

// =======================
// PWA INSTALL ("Add to Home Screen")
// =======================

let deferredInstallPrompt = null;

function isIOSDevice() {
    return /iPad|iPhone|iPod/.test(window.navigator.userAgent) && !window.MSStream;
}

function isRunningStandalone() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

/**
 * Sets up the "Add to Home Screen" button.
 * - Chrome/Android/desktop: wait for the browser's own `beforeinstallprompt`
 *   event, then trigger the native install prompt on click.
 * - iOS Safari never fires that event, so if we detect iOS we show the
 *   button immediately and open manual instructions on click instead.
 * - If already installed (running standalone), never show the button.
 */
function initPwaInstall() {
    const installBtn = document.getElementById('installAppBtn');
    const isNative = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    if (!installBtn || isRunningStandalone() || isNative) return;

    if (isIOSDevice()) {
        installBtn.classList.remove('hidden');
    }

    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredInstallPrompt = e;
        installBtn.classList.remove('hidden');
    });

    window.addEventListener('appinstalled', () => {
        deferredInstallPrompt = null;
        installBtn.classList.add('hidden');
    });

    installBtn.addEventListener('click', async () => {
        if (deferredInstallPrompt) {
            deferredInstallPrompt.prompt();
            await deferredInstallPrompt.userChoice;
            deferredInstallPrompt = null;
        } else if (isIOSDevice()) {
            openInstallInstructionsModal();
        }
    });

    document.getElementById('installInstructionsCloseBtn')?.addEventListener('click', closeInstallInstructionsModal);
    const installModal = document.getElementById('installInstructionsModal');
    installModal?.addEventListener('click', (e) => {
        if (e.target === installModal) closeInstallInstructionsModal();
    });

    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(() => {
            // Installability still works without it on platforms that don't require one
        });
    }
}

function openInstallInstructionsModal() {
    const modal = document.getElementById('installInstructionsModal');
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeInstallInstructionsModal() {
    const modal = document.getElementById('installInstructionsModal');
    modal.classList.remove('active');
    document.body.style.overflow = 'auto';
}

function initializeApp() {
    const tempSlider = document.getElementById('tempSlider');
    const tempValue = document.getElementById('tempValue');

    if (tempSlider) {
        tempSlider.min = TEMP_SLIDER_MIN;
        tempSlider.max = TEMP_SLIDER_MAX;
        tempSlider.addEventListener('input', (e) => {
            state.temperature = parseFloat(e.target.value);
            tempValue.textContent = state.temperature;
            tempSlider.setAttribute('aria-valuetext', `${state.temperature} degrees Celsius`);
            if (state.context === 'indoor') highlightIndoorFeelRow(state.temperature);
        });
    }

    tempValue.textContent = state.temperature;

    // Load saved preferences
    loadPreferences();
    loadWarmthPreference();
}

function attachEventListeners() {
    // Age selection
    document.querySelectorAll('[data-age]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const age = e.target.dataset.age;
            setAge(age, e);
        });
    });

    // Gender selection
    document.querySelectorAll('[data-gender]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const gender = e.target.dataset.gender;
            setGender(gender, e);
        });
    });

    // Manual rain level (only source of rain data when not using the address/weather lookup)
    document.querySelectorAll('[data-rain]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            setRainLevel(e.currentTarget.dataset.rain);
        });
    });

    // Continue button
    document.getElementById('continueBtn')?.addEventListener('click', getRecommendation);

    // Get weather button (geocode address)
    document.getElementById('getWeatherBtn')?.addEventListener('click', getWeatherFromAddress);

    // Location button (use current location)
    document.getElementById('locationBtn')?.addEventListener('click', useCurrentLocation);

    // Address input - Enter key triggers weather fetch
    document.getElementById('addressInput')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            getWeatherFromAddress();
        }
    });

    // Change profile button
    document.getElementById('changeProfileBtn')?.addEventListener('click', changeProfile);

    // Change temperature button
    document.getElementById('changeTempBtn')?.addEventListener('click', changeTemperature);

    // Indoor mode toggle (no heating / power cut)
    document.getElementById('indoorModeToggle')?.addEventListener('click', () => {
        setIndoorMode(state.context !== 'indoor');
    });

    // Change location button
    document.getElementById('changeLocationBtn')?.addEventListener('click', changeLocation);


    // Restart button
    document.getElementById('restartBtn')?.addEventListener('click', restart);

    // Disclaimer link
    document.getElementById('disclaimerLink')?.addEventListener('click', (e) => {
        e.preventDefault();
        openSourcesModal();
    });

    // Modal close buttons
    document.getElementById('substituteModalCloseBtn')?.addEventListener('click', closeSubstituteModal);
    document.getElementById('sourcesModalCloseBtn')?.addEventListener('click', closeSourcesModal);

    // Modal backdrop clicks
    const substituteModal = document.getElementById('substituteModal');
    substituteModal?.addEventListener('click', (e) => {
        if (e.target === substituteModal) closeSubstituteModal();
    });

    const sourcesModal = document.getElementById('sourcesModal');
    sourcesModal?.addEventListener('click', (e) => {
        if (e.target === sourcesModal) closeSourcesModal();
    });

    // Escape key to close modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const substituteModal = document.getElementById('substituteModal');
            const sourcesModal = document.getElementById('sourcesModal');
            const installModal = document.getElementById('installInstructionsModal');
            if (substituteModal?.classList.contains('active')) {
                closeSubstituteModal();
            }
            if (sourcesModal?.classList.contains('active')) {
                closeSourcesModal();
            }
            if (installModal?.classList.contains('active')) {
                closeInstallInstructionsModal();
            }
        }
    });
}

// =======================
// PREFERENCES MANAGEMENT
// =======================

/**
 * Loads user preferences from localStorage and updates app state
 * If preferences are complete, navigates directly to temperature screen
 */
function loadPreferences() {
    try {
        const saved = localStorage.getItem('wrapUpPreferences');
        if (saved) {
            const prefs = JSON.parse(saved);
            if (prefs.age) state.age = prefs.age;
            if (prefs.ageCategory) state.ageCategory = prefs.ageCategory;
            if (prefs.gender) state.gender = prefs.gender;

            // If we have complete preferences, go directly to temperature screen
            if (prefs.ageCategory && (prefs.gender || prefs.ageCategory === 'infant' || prefs.ageCategory === 'child')) {
                showScreen('tempScreen');
                updateTempScreenProfile();
            }
        }
    } catch (e) {
        console.error('Error loading preferences:', e);
    }
}

function savePreferences() {
    try {
        const prefs = {
            age: state.age,
            ageCategory: state.ageCategory,
            gender: state.gender
        };
        localStorage.setItem('wrapUpPreferences', JSON.stringify(prefs));
    } catch (e) {
        console.error('Error saving preferences:', e);
    }
}

function updateTempScreenProfile() {
    const profileDisplay = document.getElementById('profileDisplay');
    const profileText = document.getElementById('profileText');

    if (!state.ageCategory) {
        profileDisplay?.classList.add('hidden');
        return;
    }

    // Use centralized constants from config.js
    const ageRange = AGE_DISPLAY_LABELS[state.ageCategory] || '18-64';
    const gender = state.gender === 'prefer-not-to-say' ? '' : (GENDER_DISPLAY_LABELS[state.gender] || '');

    const displayText = gender ? `${gender}, ${ageRange}` : ageRange;
    profileText.textContent = displayText;
    profileDisplay?.classList.remove('hidden');
}

function changeProfile() {
    // Reset warmth adjustment when changing profile
    state.warmthAdjustment = 0;
    saveWarmthPreference();
    showScreen('ageScreen');
}

function changeTemperature() {
    showScreen('tempScreen');
}

/**
 * Builds the static indoor "feels like" reference table once. All bands stay
 * visible together (rather than a single line whose text changes under the
 * user) so people without a thermometer can place their slider value against
 * the full scale, not just whatever one description happens to be showing.
 */
function buildIndoorFeelTable() {
    const tbody = document.getElementById('indoorFeelTableBody');
    if (!tbody || tbody.childElementCount) return; // already built
    tbody.innerHTML = INDOOR_FEEL_HINTS.map(band => `
        <tr class="indoor-feel-row" data-min="${band.min}">
            <td class="indoor-feel-range">${band.range}</td>
            <td class="indoor-feel-desc">${band.text}</td>
        </tr>
    `).join('');
}

/**
 * Highlights whichever row of the indoor feel table matches the current
 * slider value, as a convenience on top of the always-visible table.
 */
function highlightIndoorFeelRow(temp) {
    const tbody = document.getElementById('indoorFeelTableBody');
    if (!tbody) return;
    const band = INDOOR_FEEL_HINTS.find(b => temp >= b.min);
    tbody.querySelectorAll('.indoor-feel-row').forEach(row => {
        row.classList.toggle('active', band && parseFloat(row.dataset.min) === band.min);
    });
}

/**
 * Switches between outdoor-weather mode and indoor "no heating / power cut" mode.
 * Indoor mode hides the address/weather lookup (irrelevant for an indoor reading),
 * re-ranges the manual slider to realistic indoor temperatures, and tells the
 * engine to apply the sedentary CLO buffer and skip rain/wind scoring.
 */
function setIndoorMode(isIndoor) {
    state.context = isIndoor ? 'indoor' : 'outdoor';

    const toggleBtn = document.getElementById('indoorModeToggle');
    const banner = document.getElementById('indoorModeBanner');
    const locationSection = document.getElementById('locationSection');
    const dividerText = document.getElementById('dividerText');
    const tempSlider = document.getElementById('tempSlider');
    const tempValue = document.getElementById('tempValue');

    if (toggleBtn) {
        toggleBtn.setAttribute('aria-pressed', String(isIndoor));
        toggleBtn.querySelector('.indoor-toggle-text').innerHTML = isIndoor
            ? 'Back to normal outdoor weather? <strong>Switch back</strong>'
            : 'Cold at home with no heating, or a power cut? <strong>Switch to indoor mode</strong>';
    }

    banner?.classList.toggle('hidden', !isIndoor);
    locationSection?.classList.toggle('hidden', isIndoor);
    // NOTE: the divider stays visible (text swapped below) even in indoor
    // mode - its margin is the only vertical gap between the Continue button
    // and the slider below it. Hiding it collapses that gap, and the two
    // visually merge since both use the same accent colour.

    if (dividerText) {
        dividerText.textContent = isIndoor ? 'How cold does it feel inside?' : 'Or set the temperature manually';
    }

    if (tempSlider) {
        const min = isIndoor ? INDOOR_MODE_CONSTANTS.SLIDER_MIN : TEMP_SLIDER_MIN;
        const max = isIndoor ? INDOOR_MODE_CONSTANTS.SLIDER_MAX : TEMP_SLIDER_MAX;
        const defaultTemp = isIndoor ? INDOOR_MODE_CONSTANTS.DEFAULT_TEMP : DEFAULT_TEMPERATURE;

        tempSlider.min = min;
        tempSlider.max = max;
        tempSlider.value = defaultTemp;
        tempSlider.setAttribute('aria-valuetext', `${defaultTemp} degrees Celsius`);
        state.temperature = defaultTemp;
        if (tempValue) tempValue.textContent = defaultTemp;
    }

    const minLabel = document.getElementById('tempSliderMinLabel');
    const maxLabel = document.getElementById('tempSliderMaxLabel');
    if (minLabel) minLabel.textContent = `${isIndoor ? INDOOR_MODE_CONSTANTS.SLIDER_MIN : TEMP_SLIDER_MIN}°C`;
    if (maxLabel) maxLabel.textContent = `${isIndoor ? INDOOR_MODE_CONSTANTS.SLIDER_MAX : TEMP_SLIDER_MAX}°C`;

    const feelTable = document.getElementById('indoorFeelTable');
    if (isIndoor) buildIndoorFeelTable();
    feelTable?.classList.toggle('hidden', !isIndoor);
    if (isIndoor) highlightIndoorFeelRow(state.temperature);

    // Rain is irrelevant indoors - hide the picker (engine also force-skips
    // weather scoring in indoor mode regardless, this just matches the UI)
    document.getElementById('rainSection')?.classList.toggle('hidden', isIndoor);
}

/**
 * Sets the manual rain level. This is the only source of rain data when the
 * user sets temperature manually instead of using the address/weather lookup
 * (that path never otherwise populates state.weatherConditions.rain).
 * @param {string} level - One of the RAIN_LEVELS keys ('none'/'light'/'moderate'/'heavy')
 */
function setRainLevel(level) {
    const rainLevel = RAIN_LEVELS[level] || RAIN_LEVELS.none;

    state.weatherConditions = {
        ...state.weatherConditions,
        rain: rainLevel.value,
        precipitation: rainLevel.value
    };

    document.querySelectorAll('[data-rain]').forEach(btn => {
        const isSelected = btn.dataset.rain === level;
        btn.classList.toggle('selected', isSelected);
        btn.setAttribute('aria-pressed', String(isSelected));
    });
}

/**
 * Syncs the rain picker's selected button to match a real rain reading from
 * the address/weather lookup, so the manual picker never contradicts fetched
 * weather data. Picks the highest tier the actual mm/h value qualifies for.
 */
function syncRainLevelFromWeather(actualRain) {
    let level = 'none';
    if (actualRain >= WEATHER_CONSTANTS.HEAVY_RAIN_THRESHOLD) level = 'heavy';
    else if (actualRain >= WEATHER_CONSTANTS.MODERATE_RAIN_THRESHOLD) level = 'moderate';
    else if (actualRain >= WEATHER_CONSTANTS.LIGHT_RAIN_THRESHOLD) level = 'light';

    document.querySelectorAll('[data-rain]').forEach(btn => {
        const isSelected = btn.dataset.rain === level;
        btn.classList.toggle('selected', isSelected);
        btn.setAttribute('aria-pressed', String(isSelected));
    });
}

function changeLocation() {
    // Clear the address input
    const addressInput = document.getElementById('addressInput');
    if (addressInput) {
        addressInput.value = '';
        addressInput.focus();
    }

    // Hide weather result and change button
    const weatherResult = document.getElementById('weatherResult');
    const changeLocationBtn = document.getElementById('changeLocationBtn');

    if (weatherResult) {
        weatherResult.classList.add('hidden');
    }

    if (changeLocationBtn) {
        changeLocationBtn.classList.add('hidden');
    }
}

// =======================
// NAVIGATION
// =======================

function setAge(category, event) {
    // Use centralized constants from config.js
    state.ageCategory = category;
    state.age = AGE_MAPPINGS[category];

    // Reset warmth adjustment when changing age
    state.warmthAdjustment = 0;
    saveWarmthPreference();

    if (event && event.target) {
        selectButton(event.target);
    }

    savePreferences();

    setTimeout(() => {
        if (category === 'infant' || category === 'child') {
            state.gender = 'any';
            savePreferences();
            showScreen('tempScreen');
            updateTempScreenProfile();
        } else {
            showScreen('genderScreen');
        }
    }, SCREEN_TRANSITION_DELAY);
}

function setGender(gender, event) {
    state.gender = gender;

    // Reset warmth adjustment when changing gender
    state.warmthAdjustment = 0;
    saveWarmthPreference();

    if (event && event.target) {
        selectButton(event.target);
    }

    savePreferences();

    setTimeout(() => {
        showScreen('tempScreen');
        updateTempScreenProfile();
    }, SCREEN_TRANSITION_DELAY);
}

function selectButton(button) {
    const siblings = button.parentElement.querySelectorAll('.option');
    siblings.forEach(btn => btn.classList.remove('selected'));
    button.classList.add('selected');
}

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

function restart() {
    state.age = null;
    state.ageCategory = null;
    state.gender = null;
    state.currentRecommendation = null;

    setIndoorMode(false); // also resets state.temperature and slider bounds/value
    setRainLevel('none');

    showScreen('ageScreen');
}

// =======================
// WEATHER & LOCATION
// =======================

/**
 * Geocodes user-entered address and fetches weather data
 * Uses Nominatim for geocoding and Open-Meteo for weather
 */
async function getWeatherFromAddress() {
    const addressInput = document.getElementById('addressInput');
    const address = addressInput.value.trim();

    if (!address) {
        alert('Please enter an address or postcode');
        return;
    }

    const btn = document.getElementById('getWeatherBtn');
    const originalText = btn.textContent;
    btn.textContent = 'Getting weather...';
    btn.disabled = true;

    try {
        // 1. Geocode the address using Nominatim (OpenStreetMap)
        const geocodeUrl = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`;
        const geocodeResponse = await fetch(geocodeUrl, {
            headers: {
                'User-Agent': 'WrapUp-ClothingApp/1.0'
            }
        });

        if (!geocodeResponse.ok) {
            throw new Error('Failed to geocode address');
        }

        const geocodeData = await geocodeResponse.json();

        if (geocodeData.length === 0) {
            alert('Address not found. Please try a different address or postcode.');
            btn.textContent = originalText;
            btn.disabled = false;
            return;
        }

        const location = geocodeData[0];
        const lat = parseFloat(location.lat);
        const lon = parseFloat(location.lon);

        // 2. Get weather data
        await getWeatherFromCoordinates(lat, lon, location.display_name);

    } catch (error) {
        console.error('Error fetching weather:', error);
        alert('Unable to get weather data. Please check your address or use manual temperature.');
    } finally {
        btn.textContent = originalText;
        btn.disabled = false;
    }
}

/**
 * Uses browser geolocation API to get current location and weather
 * Performs reverse geocoding to display location name
 */
async function useCurrentLocation() {
    if (!navigator.geolocation) {
        alert('Location is not available on this device. Please enter your address manually.');
        return;
    }

    const btn = document.getElementById('locationBtn');
    const addressInput = document.getElementById('addressInput');
    const originalPlaceholder = addressInput.placeholder;

    btn.style.opacity = '0.6';
    addressInput.placeholder = 'Getting your location...';
    addressInput.value = '';

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            try {
                // Reverse geocode to get location name
                const response = await fetch(
                    `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=12&addressdetails=1`,
                    {
                        headers: {
                            'User-Agent': 'WrapMeApp/2.0'
                        }
                    }
                );

                if (!response.ok) {
                    throw new Error('Failed to get location name');
                }

                const data = await response.json();
                const address = data.address;

                // Extract a readable location name (prioritize city/town/village)
                let locationName = '';

                if (address.city) {
                    locationName = address.city;
                } else if (address.town) {
                    locationName = address.town;
                } else if (address.village) {
                    locationName = address.village;
                } else if (address.suburb) {
                    locationName = address.suburb;
                } else if (address.neighbourhood) {
                    locationName = address.neighbourhood;
                } else if (address.county) {
                    locationName = address.county;
                } else if (address.state) {
                    locationName = address.state;
                } else {
                    // Fallback to coordinates
                    locationName = `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
                }

                // Populate the input field with the location name
                addressInput.value = locationName;
                addressInput.placeholder = originalPlaceholder;

                // Get weather for this location
                await getWeatherFromCoordinates(lat, lon, locationName);
            } catch (error) {
                console.error('Error:', error);
                addressInput.placeholder = originalPlaceholder;
                addressInput.value = '';
                alert('Unable to get location data. Please enter your address manually.');
            } finally {
                btn.style.opacity = '1';
            }
        },
        (error) => {
            console.error('Geolocation error:', error);
            btn.style.opacity = '1';
            addressInput.placeholder = originalPlaceholder;

            const isNative = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
            let message = 'Unable to get your location. ';
            switch (error.code) {
            case error.PERMISSION_DENIED:
                message += isNative
                    ? 'Please allow location access in your device settings.'
                    : 'Please allow location access in your browser settings.';
                break;
            case error.POSITION_UNAVAILABLE:
                message += 'Location information unavailable.';
                break;
            case error.TIMEOUT:
                message += 'Location request timed out.';
                break;
            default:
                message += 'Please enter your address manually.';
            }
            alert(message);
        },
        {
            enableHighAccuracy: false,
            timeout: GEOLOCATION_TIMEOUT,
            maximumAge: GEOLOCATION_MAX_AGE
        }
    );
}

/**
 * Fetches weather data from coordinates using Open-Meteo API
 * @param {number} lat - Latitude
 * @param {number} lon - Longitude
 * @param {string} locationName - Human-readable location name
 */
async function getWeatherFromCoordinates(lat, lon, locationName) {
    try {
        // Use Open-Meteo API (free, no API key required)
        // Fetches both the current instant reading AND an hourly forecast for
        // the next FORECAST_WINDOW_HOURS - a "dry right now" reading is a weak
        // signal for what to wear if rain starts in an hour, so recommendations
        // are driven by the worst case across the window, not just this instant
        const FORECAST_WINDOW_HOURS = 4;
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
            '&current=temperature_2m,apparent_temperature,precipitation,rain,wind_speed_10m,wind_gusts_10m,weather_code' +
            '&hourly=apparent_temperature,precipitation,rain,wind_speed_10m,wind_gusts_10m' +
            `&forecast_hours=${FORECAST_WINDOW_HOURS}&timezone=auto`;

        const weatherResponse = await fetch(weatherUrl);

        if (!weatherResponse.ok) {
            throw new Error('Failed to fetch weather data');
        }

        const weatherData = await weatherResponse.json();
        const actualTemp = Math.round(weatherData.current.temperature_2m);
        const nowFeelsLike = Math.round(weatherData.current.apparent_temperature);
        const weatherCode = weatherData.current.weather_code || 0;

        // Worst case across the forecast window - falls back to the current
        // reading alone if the hourly forecast is missing for any reason
        const hourly = weatherData.hourly;
        const hasForecastWindow = hourly && Array.isArray(hourly.apparent_temperature) && hourly.apparent_temperature.length > 0;

        const feelsLike = hasForecastWindow
            ? Math.round(Math.min(...hourly.apparent_temperature))
            : nowFeelsLike;
        const rain = hasForecastWindow
            ? Math.max(...hourly.rain.map(v => v || 0))
            : (weatherData.current.rain || 0);
        const precipitation = hasForecastWindow
            ? Math.max(...hourly.precipitation.map(v => v || 0))
            : (weatherData.current.precipitation || 0);
        const windSpeed = hasForecastWindow
            ? Math.max(...hourly.wind_speed_10m.map(v => v || 0))
            : (weatherData.current.wind_speed_10m || 0);
        const windGusts = hasForecastWindow
            ? Math.max(...hourly.wind_gusts_10m.map(v => v || 0))
            : (weatherData.current.wind_gusts_10m || 0);

        // Update state with temperature, location, and weather conditions
        // (the manual temperature slider and rain picker remain a full override -
        // any manual adjustment after this simply overwrites these state fields)
        state.temperature = feelsLike;
        state.location = locationName;
        state.weatherConditions = {
            precipitation,
            rain,
            windSpeed,
            windGusts,
            weatherCode
        };
        syncRainLevelFromWeather(rain || precipitation);

        const tempSlider = document.getElementById('tempSlider');
        const tempValue = document.getElementById('tempValue');

        if (tempSlider) {
            // Constrain to slider range
            const constrainedTemp = Math.max(TEMP_SLIDER_MIN, Math.min(TEMP_SLIDER_MAX, feelsLike));
            tempSlider.value = constrainedTemp;
            tempValue.textContent = constrainedTemp;
        }

        // Extract just the area/city name (first part of location)
        const shortLocationName = locationName.split(',')[0].trim();

        // Fill in address input with discovered location
        const addressInput = document.getElementById('addressInput');
        if (addressInput) {
            addressInput.value = shortLocationName;
        }

        // Show weather result in dedicated element
        const weatherResult = document.getElementById('weatherResult');
        const weatherText = document.getElementById('weatherText');
        const changeLocationBtn = document.getElementById('changeLocationBtn');

        if (weatherResult && weatherText) {
            // Build weather display text - leads with the forecast window
            // (what's actually driving the recommendation), with "now" shown
            // only when it differs, so the number on screen isn't a mystery
            let weatherDisplay = hasForecastWindow
                ? `As low as ${feelsLike}°C over the next ${FORECAST_WINDOW_HOURS}h`
                : `${actualTemp}°C (feels like ${feelsLike}°C)`;

            if (hasForecastWindow && feelsLike !== nowFeelsLike) {
                weatherDisplay += ` (feels like ${nowFeelsLike}°C right now)`;
            }

            // Add rain indicator if raining
            if (rain > 0.1) {
                const rainQualifier = hasForecastWindow ? 'Rain up to' : 'Rain:';
                weatherDisplay += ` • ${rainQualifier} ${rain.toFixed(1)}mm/h`;
            }

            // Add wind indicator if windy
            if (windSpeed > 20 || windGusts > 20) {
                const maxWind = Math.max(windSpeed, windGusts);
                const windQualifier = hasForecastWindow ? 'Wind up to' : 'Wind:';
                weatherDisplay += ` • ${windQualifier} ${Math.round(maxWind)}km/h`;
            }

            weatherText.textContent = weatherDisplay;
            weatherResult.classList.remove('hidden');

            // Show change location button
            if (changeLocationBtn) {
                changeLocationBtn.classList.remove('hidden');
            }
        }

    } catch (error) {
        throw error; // Re-throw to be handled by caller
    }
}

// =======================
// RECOMMENDATIONS ENGINE
// =======================

/**
 * Generates clothing recommendations based on current state
 * Fetches recommendations from engine and displays the best option
 */
async function getRecommendation() {
    showScreen('loadingScreen');

    try {
        // Get recommendations from engine
        const recommendations = getRecommendations(
            state.temperature,
            state.ageCategory,
            state.gender,
            state.warmthAdjustment,
            state.weatherConditions,
            state.context === 'indoor'
        );

        // Check if we got any recommendations
        if (!recommendations || recommendations.length === 0) {
            console.error('No valid recommendations found');
            console.error('Temperature:', state.temperature, 'Age:', state.ageCategory, 'Gender:', state.gender);
            alert('Unable to generate recommendations for these conditions. Please try a different temperature.');
            showScreen('tempScreen');
            return;
        }

        // Use the best recommendation (first one)
        state.currentRecommendation = recommendations[0];

        // Display recommendation
        displayRecommendation(state.currentRecommendation);
    } catch (error) {
        console.error('Recommendation Error:', error);
        alert('Error generating recommendations. Please try again.');
        showScreen('tempScreen');
    }
}

// =======================
// DISPLAY RESULTS
// =======================

// Alert configuration mapping
const ALERT_CONFIG = {
    'green': { text: 'Low Risk', class: 'alert-green' },
    'yellow': { text: 'Moderate Risk', class: 'alert-yellow' },
    'amber': { text: 'High Risk', class: 'alert-amber' },
    'red': { text: 'Severe Risk', class: 'alert-red' }
};

/**
 * Generates HTML for temperature warning messages
 * @param {number} temperature - Current temperature in Celsius
 * @returns {string} HTML string for warning message
 */
function generateTemperatureWarning(temperature) {
    if (temperature <= EXTREME_COLD) {
        return `
            <div class="warning warning-extreme">
                <div class="warning-title">⚠️ Extreme Cold Warning</div>
                <div class="warning-text"><strong>Get inside immediately!</strong> At this temperature, frostbite can occur within minutes. No amount of clothing makes extended outdoor exposure safe.</div>
            </div>
        `;
    }

    if (temperature < FREEZING) {
        return `
            <div class="warning">
                <div class="warning-title">Cold Weather Warning</div>
                <div class="warning-text">Minimize outdoor time. Risk of frostbite and hypothermia.</div>
            </div>
        `;
    }

    return '';
}

/**
 * Groups core items by category (base, mid, outer)
 * @param {Array} coreItems - Array of core clothing items
 * @returns {Object} Items grouped by category
 */
function groupCoreItemsByCategory(coreItems) {
    const coreByCategory = {
        base: [],
        mid: [],
        outer: []
    };

    coreItems.forEach(item => {
        if (coreByCategory[item.category]) {
            coreByCategory[item.category].push(item);
        }
    });

    return coreByCategory;
}

/**
 * Generates HTML for a layer section
 * @param {string} title - Section title
 * @param {Array} items - Array of clothing items
 * @param {boolean} showTip - Whether to show alternatives tip
 * @returns {string} HTML string for layer section
 */
function generateLayerSection(title, items, showTip = false) {
    if (items.length === 0) return '';

    let html = '<div class="layer-section">';

    if (showTip) {
        html += '<div class="layer-heading-wrapper">';
        html += '<div class="layer-top-bar">';
        html += '<span class="alternatives-tip"><span aria-hidden="true">💡</span> select an item of clothing for alternatives</span>';
        html += '</div>';
        html += `<h3 class="layer-heading">${title}</h3>`;
        html += '</div>';
    } else {
        html += `<h3 class="layer-heading">${title}</h3>`;
    }

    html += '<ul class="item-list">';
    items.forEach(item => {
        html += generateItemWithIcon(item);
    });
    html += '</ul></div>';

    return html;
}

/**
 * Generates HTML for calibration slider
 * @param {number} currentValue - Current warmth adjustment value
 * @returns {string} HTML string for calibration slider
 */
/**
 * Plain-language description of a warmth calibration value, used only for
 * the slider's aria-valuetext (screen readers) - no longer shown visibly
 */
function warmthValueText(value) {
    if (value === 0) return ''; // At the default position - nothing to announce
    const layers = Math.abs(value);
    const plural = layers === 1 ? 'layer' : 'layers';
    return value > 0 ? `+${layers} ${plural}` : `-${layers} ${plural}`;
}

/**
 * Plain-language direction for the "custom preference" note - positive
 * values mean more layers (warmer), negative mean fewer layers (cooler)
 */
function warmthDirectionQualifier(value) {
    if (value > 0) return ' (a little warmer)';
    if (value < 0) return ' (a little cooler)';
    return '';
}

function generateCalibrationSlider(currentValue) {
    const valueText = warmthValueText(currentValue);
    // Omit aria-valuetext entirely at the default (empty string would be
    // announced as "blank") - the slider's native value (0) is announced instead
    const ariaValueTextAttr = valueText ? ` aria-valuetext="${valueText}"` : '';
    const hasCustomPreference = currentValue !== 0;

    return `
        <div class="warmth-calibration">
            <label class="calibration-label">Not quite right for me?</label>
            <input type="range" id="warmthSlider" class="warmth-slider" min="${WARMTH_SLIDER_MIN}" max="${WARMTH_SLIDER_MAX}" value="${currentValue}" step="${WARMTH_SLIDER_STEP}" aria-label="Warmth calibration"${ariaValueTextAttr}>
            <div class="calibration-scale">
                <span class="scale-label">Less layers</span>
                <span class="scale-label">More layers</span>
            </div>
            <p class="warmth-custom-note ${hasCustomPreference ? '' : 'hidden'}" id="warmthCustomNote">Using your custom preference${warmthDirectionQualifier(currentValue)}</p>
        </div>
    `;
}

/**
 * Updates the alert level display
 * @param {string} alertType - Type of alert (green, yellow, amber, red)
 */
function updateAlertDisplay(alertType) {
    const alertLevel = document.getElementById('alertLevel');
    const alert = ALERT_CONFIG[alertType] || ALERT_CONFIG['yellow'];
    alertLevel.textContent = alert.text;
    alertLevel.className = 'alert-level ' + alert.class;
}

/**
 * Builds the complete recommendations HTML
 * @param {Object} recommendation - Recommendation object with clothing items
 * @returns {string} Complete HTML for recommendations
 */
function buildRecommendationsHtml(recommendation) {
    let html = '';

    // Add temperature warnings (indoor mode has its own safety panel instead -
    // "get inside immediately" makes no sense when the user is already inside)
    if (state.context !== 'indoor') {
        html += generateTemperatureWarning(state.temperature);
    }

    // Add weather warnings (rain, wind)
    if (recommendation.weatherWarnings && recommendation.weatherWarnings.length > 0) {
        html += '<div class="weather-warning">';
        recommendation.weatherWarnings.forEach(warning => {
            html += `<p class="warning-text">⚠️ ${warning}</p>`;
        });
        html += '</div>';
    }

    // Process core layers
    if (recommendation.core.length > 0) {
        const coreByCategory = groupCoreItemsByCategory(recommendation.core);
        html += generateLayerSection('Base Layers', coreByCategory.base, true);
        html += generateLayerSection('Mid Layers', coreByCategory.mid);
        html += generateLayerSection('Outer Layer', coreByCategory.outer);
    }

    // Process accessories
    const accessories = [
        ...recommendation.head,
        ...recommendation.hands,
        ...recommendation.neck,
        ...recommendation.feet
    ];
    html += generateLayerSection('Accessories', accessories);

    // Indoor mode: non-clothing safety guidance (no heating / power cut)
    if (state.context === 'indoor') {
        html += generateIndoorSafetyPanel(recommendation.requirements.alert);
    }

    // Add calibration slider
    html += generateCalibrationSlider(state.warmthAdjustment);

    return html;
}

/**
 * Generates the indoor "can't heat your home?" safety panel, keyed by the
 * same alert severity (green/yellow/amber/red) the engine already produces
 * @param {string} alertLevel - Alert severity key
 * @returns {string} HTML string for the safety panel
 */
function generateIndoorSafetyPanel(alertLevel) {
    const content = INDOOR_SAFETY_TIPS[alertLevel] || INDOOR_SAFETY_TIPS.yellow;

    let html = `<div class="indoor-safety-panel indoor-safety-${alertLevel}">`;
    html += `<h3 class="indoor-safety-heading">🏠 ${content.heading}</h3>`;
    html += '<ul class="indoor-safety-tips">';
    content.tips.forEach(tip => {
        html += `<li>${tip}</li>`;
    });
    html += '</ul>';
    html += `<p class="indoor-safety-danger">⚠️ ${INDOOR_SAFETY_WARNING}</p>`;
    html += '</div>';

    return html;
}

/**
 * Displays clothing recommendation to the user
 * @param {Object} recommendation - Recommendation object containing clothing items and requirements
 */
function displayRecommendation(recommendation) {
    // Update temperature display
    document.getElementById('resultTemp').textContent = Math.round(state.temperature);
    const contextLabel = document.getElementById('contextLabel');
    if (contextLabel) contextLabel.textContent = state.context === 'indoor' ? ' indoors' : '';

    // Update alert level
    updateAlertDisplay(recommendation.requirements.alert);

    // Update rain display (irrelevant indoors - never show, even if stale
    // outdoor weather data is still sitting in state from before switching modes)
    const rainDisplay = document.getElementById('rainDisplay');
    if (rainDisplay) {
        const { rain = 0, precipitation = 0 } = state.context === 'indoor' ? {} : (state.weatherConditions || {});
        const actualRain = rain || precipitation;
        if (actualRain >= WEATHER_CONSTANTS.LIGHT_RAIN_THRESHOLD) {
            let rainLabel = 'Rain';
            if (actualRain >= WEATHER_CONSTANTS.HEAVY_RAIN_THRESHOLD) rainLabel = 'Heavy rain';
            else if (actualRain >= WEATHER_CONSTANTS.MODERATE_RAIN_THRESHOLD) rainLabel = 'Moderate rain';
            rainDisplay.textContent = `🌧️ ${rainLabel}: ${actualRain.toFixed(1)} mm/h`;
            rainDisplay.classList.remove('hidden');
        } else {
            rainDisplay.classList.add('hidden');
        }
    }

    // Update wind display (irrelevant indoors)
    const windDisplay = document.getElementById('windDisplay');
    if (windDisplay) {
        const { windSpeed = 0, windGusts = 0 } = state.context === 'indoor' ? {} : (state.weatherConditions || {});
        const maxWind = Math.max(windSpeed, windGusts);
        if (maxWind >= WEATHER_CONSTANTS.LIGHT_WIND_THRESHOLD) {
            let windLabel = 'Wind';
            if (maxWind >= WEATHER_CONSTANTS.STRONG_WIND_THRESHOLD) windLabel = 'Strong wind';
            else if (maxWind >= WEATHER_CONSTANTS.MODERATE_WIND_THRESHOLD) windLabel = 'Moderate wind';
            windDisplay.textContent = `💨 ${windLabel}: ${Math.round(maxWind)} km/h`;
            windDisplay.classList.remove('hidden');
        } else {
            windDisplay.classList.add('hidden');
        }
    }

    // Update user profile display
    updateProfileDisplay();

    // Build and display recommendations
    const recommendationsHtml = buildRecommendationsHtml(recommendation);
    document.getElementById('recommendations').innerHTML = recommendationsHtml;

    // Attach event handlers
    attachItemClickHandlers();
    attachCalibrationSlider();

    // Show results screen
    showScreen('resultsScreen');
}

/**
 * Generates HTML for a clothing item with icon
 * @param {Object} item - Clothing item object with name, file, and key properties
 * @returns {string} HTML string for item with icon
 */
function generateItemWithIcon(item) {
    let imagePath = `/images/clothing/${item.file}`;
    if (!item.file.includes('scarf')) {
        imagePath = imagePath.replace('.png', '.svg');
    }

    return `
        <li class="item-with-icon clickable-item" data-item-key="${item.key}">
            <span class="item-text">${item.name} <span class="swap-icon" aria-hidden="true">⇄</span></span>
            <img
                src="${imagePath}"
                alt="${item.name}"
                class="item-icon"
                title="${item.name}"
                onerror="this.style.display='none';"
            />
        </li>
    `;
}

function updateProfileDisplay() {
    // Use centralized constants from config.js
    const ageRange = AGE_DISPLAY_LABELS[state.ageCategory] || '18-64';
    const ageCategoryLabel = AGE_CATEGORY_LABELS[state.ageCategory] || 'Adult';
    const gender = GENDER_DISPLAY_LABELS[state.gender] || '';
    const preferNotToSay = state.gender === 'prefer-not-to-say';

    document.getElementById('displayAge').textContent = ageRange;

    const genderEl = document.getElementById('displayGender');
    const separatorEl = document.getElementById('profileSeparator');

    if (preferNotToSay) {
        genderEl.textContent = '';
        if (separatorEl) separatorEl.style.display = 'none';
    } else {
        genderEl.textContent = gender || ageCategoryLabel;
        if (separatorEl) separatorEl.style.display = '';
    }
}

// =======================
// WARMTH CALIBRATION
// =======================

function attachCalibrationSlider() {
    const slider = document.getElementById('warmthSlider');
    if (!slider) return;

    // Update screen-reader announcement and the "custom preference" note while dragging
    slider.addEventListener('input', (e) => {
        const value = parseInt(e.target.value, 10);
        const text = warmthValueText(value);
        if (text) {
            slider.setAttribute('aria-valuetext', text);
        } else {
            slider.removeAttribute('aria-valuetext'); // let the native value (0) be announced
        }

        const note = document.getElementById('warmthCustomNote');
        if (note) {
            note.classList.toggle('hidden', value === 0);
            note.textContent = `Using your custom preference${warmthDirectionQualifier(value)}`;
        }
    });

    // Refresh recommendations when user releases slider (expensive - only on release)
    slider.addEventListener('change', (e) => {
        const newValue = parseInt(e.target.value, 10);

        state.warmthAdjustment = newValue;
        saveWarmthPreference();
        refreshRecommendations();
    });
}

function saveWarmthPreference() {
    try {
        localStorage.setItem('warmthAdjustment', state.warmthAdjustment.toString());
    } catch {
        console.log('Could not save warmth preference');
    }
}

function loadWarmthPreference() {
    try {
        const saved = localStorage.getItem('warmthAdjustment');
        if (saved !== null) {
            state.warmthAdjustment = parseInt(saved, 10);
        }
    } catch {
        console.log('Could not load warmth preference');
    }
}

function refreshRecommendations() {
    // Regenerate recommendations with current settings
    const recommendations = getRecommendations(
        state.temperature,
        state.ageCategory,
        state.gender,
        state.warmthAdjustment,
        state.weatherConditions,
        state.context === 'indoor'
    );

    if (recommendations && recommendations.length > 0) {
        state.currentRecommendation = recommendations[0];
        displayRecommendation(state.currentRecommendation);
    }
}

// =======================
// MODAL FUNCTIONS
// =======================

// =======================
// ITEM SUBSTITUTION
// =======================

/**
 * Attaches click handlers to all clothing items for substitution functionality
 */
function attachItemClickHandlers() {
    document.querySelectorAll('.clickable-item').forEach(element => {
        element.addEventListener('click', (e) => {
            const itemKey = e.currentTarget.dataset.itemKey;
            showSubstituteModal(itemKey);
        });
    });
}

/**
 * Displays modal with substitute options for a clothing item
 * @param {string} itemKey - Unique key of the item to replace
 */
function showSubstituteModal(itemKey) {
    if (!state.currentRecommendation) return;

    // Find the item in the recommendation
    const allItems = [
        ...state.currentRecommendation.core,
        ...state.currentRecommendation.head,
        ...state.currentRecommendation.hands,
        ...state.currentRecommendation.neck,
        ...state.currentRecommendation.feet
    ];

    const itemToReplace = allItems.find(item => item.key === itemKey);
    if (!itemToReplace) return;

    // Find substitutes
    const substitutes = findSubstitutes(state.currentRecommendation, itemToReplace, state.temperature, state.ageCategory, state.gender);

    // Update modal title
    document.getElementById('substituteModalTitle').textContent = `Replace ${itemToReplace.name}`;

    // Generate substitute options HTML
    const modalBody = document.getElementById('substituteModalBody');
    if (substitutes.length === 0) {
        modalBody.innerHTML = '<div class="no-substitutes">No alternatives available for this item.</div>';
    } else {
        let optionsHtml = '';
        substitutes.forEach(substitute => {
            optionsHtml += `
                <div class="substitute-option" data-old-key="${itemToReplace.key}" data-new-key="${substitute.key}">
                    <div class="substitute-info">
                        <div class="substitute-name">${substitute.name}</div>
                    </div>
                    <div class="substitute-arrow">→</div>
                </div>
            `;
        });
        modalBody.innerHTML = optionsHtml;

        // Attach click handlers to substitute options
        modalBody.querySelectorAll('.substitute-option').forEach(option => {
            option.addEventListener('click', (e) => {
                const oldKey = e.currentTarget.dataset.oldKey;
                const newKey = e.currentTarget.dataset.newKey;
                handleSubstitution(oldKey, newKey);
            });
        });
    }

    // Show modal
    openSubstituteModal();
}

/**
 * Handles the substitution of one clothing item for another
 * @param {string} oldItemKey - Key of item to replace
 * @param {string} newItemKey - Key of replacement item
 */
function handleSubstitution(oldItemKey, newItemKey) {
    if (!state.currentRecommendation) return;

    // Find the old and new items
    const allItems = [
        ...state.currentRecommendation.core,
        ...state.currentRecommendation.head,
        ...state.currentRecommendation.hands,
        ...state.currentRecommendation.neck,
        ...state.currentRecommendation.feet
    ];

    const oldItem = allItems.find(item => item.key === oldItemKey);
    if (!oldItem) return;

    // Get the new item from the same zone/category
    const allPossibleItems = [];
    for (const zone in { core: 1, head: 1, hands: 1, neck: 1, feet: 1 }) {
        const zoneItems = state.currentRecommendation[zone] || [];
        for (const item of zoneItems) {
            allPossibleItems.push(item);
        }
    }

    // Find new item from substitutes list
    const substitutes = findSubstitutes(state.currentRecommendation, oldItem, state.temperature, state.ageCategory, state.gender);
    const newItem = substitutes.find(item => item.key === newItemKey);
    if (!newItem) return;

    // Replace the item
    state.currentRecommendation = replaceItem(state.currentRecommendation, oldItem, newItem);

    // Close modal
    closeSubstituteModal();

    // Re-display the recommendation
    displayRecommendation(state.currentRecommendation);
}

function openSubstituteModal() {
    const modal = document.getElementById('substituteModal');
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeSubstituteModal() {
    const modal = document.getElementById('substituteModal');
    modal.classList.remove('active');
    document.body.style.overflow = 'auto';
}

function openSourcesModal() {
    const modal = document.getElementById('sourcesModal');
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeSourcesModal() {
    const modal = document.getElementById('sourcesModal');
    modal.classList.remove('active');
    document.body.style.overflow = 'auto';
}
