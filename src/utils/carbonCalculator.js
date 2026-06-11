/**
 * @fileoverview Natural Language Parser & CO₂ Calculator.
 * Extracts activity category and estimated carbon footprint from
 * free-text user input using RegExp-based NLP matching.
 *
 * Emission factors are sourced from EPA & IPCC averages.
 * @see constants.js for factor values.
 */

import {
  EMISSION_FACTORS,
  DEFAULT_FOOD_PORTION_KG,
  DEFAULT_AC_HOURS,
} from './constants.js';

/**
 * Parse a distance value (km or miles) from natural language text.
 * @param {string} text - Lowercased input text.
 * @returns {number} Distance in kilometers, or 0 if none found.
 */
export function parseDistance(text) {
  const kmMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:km|kms|kilometers|kilometer)/);
  const milesMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:mi|miles|mile)/);

  if (kmMatch) return parseFloat(kmMatch[1]);
  if (milesMatch) return parseFloat(milesMatch[1]) * 1.60934;
  return 0;
}

/**
 * Detect whether the text describes a flight.
 * @param {string} text - Lowercased input text.
 * @returns {boolean}
 */
export function isFlight(text) {
  return /flight|fly|flew|plane/.test(text);
}

/**
 * Parse beef/meat weight from text.
 * @param {string} text - Lowercased input text.
 * @returns {number} Weight in kg (defaults to DEFAULT_FOOD_PORTION_KG).
 */
export function parseBeefWeight(text) {
  const kgMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilograms|kilogram)/);
  const gMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:g|gm|gms|grams|gram)/);

  if (kgMatch) return parseFloat(kgMatch[1]);
  if (gMatch) return parseFloat(gMatch[1]) / 1000;
  return DEFAULT_FOOD_PORTION_KG;
}

/**
 * Parse hours from text (for energy/AC usage).
 * @param {string} text - Lowercased input text.
 * @returns {number} Hours (defaults to DEFAULT_AC_HOURS).
 */
export function parseHours(text) {
  const hoursMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:hour|hours|hr|hrs)/);
  if (hoursMatch) return parseFloat(hoursMatch[1]);
  return DEFAULT_AC_HOURS;
}

/**
 * Parse shopping item quantity from text.
 * @param {string} text - Lowercased input text.
 * @returns {number} Quantity of items (defaults to 1).
 */
export function parseShoppingQty(text) {
  const qtyMatch = text.match(/(\d+)\s*(?:shirt|shirts|shoe|shoes|clothes|item|items|jacket|jackets)/);
  if (qtyMatch) return parseInt(qtyMatch[1], 10);
  return 1;
}

/**
 * Analyze free-text activity input and return detected category and CO₂ estimate.
 *
 * @param {string} activityText - The raw user input describing an activity.
 * @returns {{ category: string|null, co2: number, parsed: boolean }}
 *   - category: Detected category or null if not detected.
 *   - co2: Estimated CO₂ in kg.
 *   - parsed: Whether a meaningful match was found.
 */
export function analyzeActivity(activityText) {
  if (!activityText || !activityText.trim()) {
    return { category: null, co2: 0, parsed: false };
  }

  const text = activityText.toLowerCase();
  // 1. Transport — distance-based (flight vs car)
  const distance = parseDistance(text);
  if (distance > 0) {
    const category = 'Transport';
    const co2 = isFlight(text)
      ? distance * EMISSION_FACTORS.FLIGHT_PER_KM
      : distance * EMISSION_FACTORS.CAR_PER_KM;
    return { category, co2: parseFloat(co2.toFixed(2)), parsed: true };
  }

  // 2. Food — beef/meat
  if (/beef|steak|cow/.test(text)) {
    const category = 'Food';
    const weight = parseBeefWeight(text);
    const co2 = weight * EMISSION_FACTORS.BEEF_PER_KG;
    return { category, co2: parseFloat(co2.toFixed(2)), parsed: true };
  }

  // 3. Energy — AC / air conditioning
  if (/\bac\b|air con|air conditioning|air conditioner|cooling/.test(text)) {
    const category = 'Energy';
    const hours = parseHours(text);
    const co2 = hours * EMISSION_FACTORS.AC_PER_HOUR;
    return { category, co2: parseFloat(co2.toFixed(2)), parsed: true };
  }

  // 4. Shopping
  if (/buy|bought|shop|shopped|clothes|shoes|shirt|jacket/.test(text)) {
    const category = 'Shopping';
    const qty = parseShoppingQty(text);
    const co2 = qty * EMISSION_FACTORS.SHOPPING_PER_ITEM;
    return { category, co2: parseFloat(co2.toFixed(2)), parsed: true };
  }

  // 5. Keyword fallbacks (no quantity detected)
  if (/car|drive|taxi|uber/.test(text)) {
    return { category: 'Transport', co2: 2.1, parsed: true };
  }
  if (/food|eat|ate|burger|meat/.test(text)) {
    return { category: 'Food', co2: 1.8, parsed: true };
  }
  if (/electricity|power|heater|charge/.test(text)) {
    return { category: 'Energy', co2: 0.8, parsed: true };
  }

  return { category: null, co2: 0, parsed: false };
}
