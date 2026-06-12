/**
 * @fileoverview Natural Language Parser & CO₂ Calculator.
 * Extracts activity category and estimated carbon footprint from
 * free-text user input using RegExp-based NLP matching.
 *
 * Emission factors are sourced from EPA & IPCC averages.
 * @see constants.js for factor values.
 * @module carbonCalculator
 */

import {
  EMISSION_FACTORS,
  DEFAULT_FOOD_PORTION_KG,
  DEFAULT_AC_HOURS,
  FALLBACK_CO2,
} from './constants.js';

/**
 * @typedef {Object} ActivityAnalysis
 * @property {string|null} category - Detected category or null if not detected.
 * @property {number} co2 - Estimated CO₂ in kg.
 * @property {boolean} parsed - Whether a meaningful match was found.
 */

/**
 * Safely round a CO₂ value to 2 decimal places.
 * Prevents floating-point precision issues in display.
 * @param {number} value - The raw CO₂ value.
 * @returns {number} Rounded value.
 */
function roundCO2(value) {
  return parseFloat(value.toFixed(2));
}

/**
 * Parse a distance value (km or miles) from natural language text.
 * Supports various formats: "15km", "25.5 km", "100 kilometers", "10 miles".
 * @param {string} text - Lowercased input text.
 * @returns {number} Distance in kilometers, or 0 if none found.
 */
export function parseDistance(text) {
  if (typeof text !== 'string') return 0;

  const kmMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:km|kms|kilometers|kilometer)/);
  const milesMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:mi|miles|mile)/);

  if (kmMatch) return parseFloat(kmMatch[1]);
  if (milesMatch) return parseFloat(milesMatch[1]) * 1.60934;
  return 0;
}

/**
 * Detect whether the text describes a flight.
 * @param {string} text - Lowercased input text.
 * @returns {boolean} True if flight-related keywords are found.
 */
export function isFlight(text) {
  if (typeof text !== 'string') return false;
  return /\b(?:flight|fly|flew|plane|airplane|aeroplane|airport)\b/.test(text);
}

/**
 * Detect whether the text describes bus transport.
 * @param {string} text - Lowercased input text.
 * @returns {boolean} True if bus-related keywords are found.
 */
export function isBus(text) {
  if (typeof text !== 'string') return false;
  return /\b(?:bus|coach|shuttle)\b/.test(text);
}

/**
 * Detect whether the text describes train transport.
 * @param {string} text - Lowercased input text.
 * @returns {boolean} True if train-related keywords are found.
 */
export function isTrain(text) {
  if (typeof text !== 'string') return false;
  return /\b(?:train|metro|railway|rail|subway)\b/.test(text);
}

/**
 * Parse beef/meat weight from text.
 * Supports kg and gram formats: "0.3kg", "200g", "500 grams".
 * @param {string} text - Lowercased input text.
 * @returns {number} Weight in kg (defaults to DEFAULT_FOOD_PORTION_KG).
 */
export function parseBeefWeight(text) {
  if (typeof text !== 'string') return DEFAULT_FOOD_PORTION_KG;

  const kgMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilograms|kilogram)/);
  const gMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:g|gm|gms|grams|gram)/);

  if (kgMatch) return parseFloat(kgMatch[1]);
  if (gMatch) return parseFloat(gMatch[1]) / 1000;
  return DEFAULT_FOOD_PORTION_KG;
}

/**
 * Parse hours from text (for energy/AC usage).
 * Supports: "4 hours", "2.5 hr", "1 hrs".
 * @param {string} text - Lowercased input text.
 * @returns {number} Hours (defaults to DEFAULT_AC_HOURS).
 */
export function parseHours(text) {
  if (typeof text !== 'string') return DEFAULT_AC_HOURS;

  const hoursMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:hour|hours|hr|hrs)/);
  if (hoursMatch) return parseFloat(hoursMatch[1]);
  return DEFAULT_AC_HOURS;
}

/**
 * Parse shopping item quantity from text.
 * Supports: "2 shirts", "3 shoes", "5 items".
 * @param {string} text - Lowercased input text.
 * @returns {number} Quantity of items (defaults to 1).
 */
export function parseShoppingQty(text) {
  if (typeof text !== 'string') return 1;

  const qtyMatch = text.match(/(\d+)\s*(?:shirt|shirts|shoe|shoes|clothes|item|items|jacket|jackets|pant|pants|dress|dresses)/);
  if (qtyMatch) return parseInt(qtyMatch[1], 10);
  return 1;
}

/**
 * Determine the transport emission factor based on mode detected in text.
 * @param {string} text - Lowercased input text.
 * @returns {number} Emission factor in kg CO₂ per km.
 */
function getTransportFactor(text) {
  if (isFlight(text)) return EMISSION_FACTORS.FLIGHT_PER_KM;
  if (isBus(text)) return EMISSION_FACTORS.BUS_PER_KM;
  if (isTrain(text)) return EMISSION_FACTORS.TRAIN_PER_KM;
  return EMISSION_FACTORS.CAR_PER_KM;
}

/**
 * Analyze free-text activity input and return detected category and CO₂ estimate.
 *
 * Uses a priority-based matching pipeline:
 * 1. Transport — distance-based (flight vs bus vs train vs car)
 * 2. Food — beef/meat with optional weight
 * 3. Energy — AC/air conditioning with optional hours
 * 4. Shopping — clothing/items with optional quantity
 * 5. Keyword fallbacks — when no quantity is detected
 *
 * @param {string} activityText - The raw user input describing an activity.
 * @returns {ActivityAnalysis} Analysis result with category, CO₂, and parsed flag.
 */
export function analyzeActivity(activityText) {
  if (!activityText || typeof activityText !== 'string' || !activityText.trim()) {
    return { category: null, co2: 0, parsed: false };
  }

  const text = activityText.toLowerCase().trim();

  // 1. Transport — distance-based (flight vs bus vs train vs car)
  const distance = parseDistance(text);
  if (distance > 0) {
    const factor = getTransportFactor(text);
    const co2 = roundCO2(distance * factor);
    return { category: 'Transport', co2, parsed: true };
  }

  // 2. Food — beef/meat
  if (/\b(?:beef|steak|cow|mutton|lamb)\b/.test(text)) {
    const weight = parseBeefWeight(text);
    const co2 = roundCO2(weight * EMISSION_FACTORS.BEEF_PER_KG);
    return { category: 'Food', co2, parsed: true };
  }

  // 3. Energy — AC / air conditioning
  if (/\bac\b|air con|air conditioning|air conditioner|cooling/.test(text)) {
    const hours = parseHours(text);
    const co2 = roundCO2(hours * EMISSION_FACTORS.AC_PER_HOUR);
    return { category: 'Energy', co2, parsed: true };
  }

  // 4. Shopping
  if (/\b(?:buy|bought|shop|shopped|clothes|shoes|shirt|jacket|pant|dress)\b/.test(text)) {
    const qty = parseShoppingQty(text);
    const co2 = roundCO2(qty * EMISSION_FACTORS.SHOPPING_PER_ITEM);
    return { category: 'Shopping', co2, parsed: true };
  }

  // 5. Keyword fallbacks (no quantity detected) — use FALLBACK_CO2 constants
  if (/\b(?:car|drive|drove|taxi|uber|cab|auto|rickshaw)\b/.test(text)) {
    return { category: 'Transport', co2: FALLBACK_CO2.Transport, parsed: true };
  }
  if (/\b(?:food|eat|ate|burger|meat|chicken|fish|meal)\b/.test(text)) {
    return { category: 'Food', co2: 1.8, parsed: true };
  }
  if (/\b(?:electricity|power|heater|charge|charging|fan|geyser)\b/.test(text)) {
    return { category: 'Energy', co2: 0.8, parsed: true };
  }
  if (/\b(?:bus|train|metro|subway|railway)\b/.test(text)) {
    return { category: 'Transport', co2: 0.5, parsed: true };
  }

  return { category: null, co2: 0, parsed: false };
}
