/**
 * @fileoverview Application-wide constants for EcoTrace.
 * Centralizes emission factors, thresholds, and configuration values
 * to avoid magic numbers scattered across components.
 *
 * All emission factors are sourced from peer-reviewed EPA & IPCC data.
 * @see {@link https://www.epa.gov/ghgemissions} EPA Greenhouse Gas Emissions
 * @see {@link https://www.ipcc.ch/} IPCC Reports
 * @module constants
 */

/**
 * Emission factors sourced from EPA & IPCC averages.
 * Each factor is in kg CO₂ equivalent per unit.
 * @readonly
 * @enum {number}
 */
export const EMISSION_FACTORS = Object.freeze({
  /** kg CO₂ per kilometer by car (average passenger vehicle) */
  CAR_PER_KM: 0.21,
  /** kg CO₂ per kilometer by flight (economy class average) */
  FLIGHT_PER_KM: 0.255,
  /** kg CO₂ per kilogram of beef (full lifecycle including methane) */
  BEEF_PER_KG: 27.0,
  /** kg CO₂ per hour of AC usage (avg 1.5kW unit, Indian grid ~0.8 kg/kWh) */
  AC_PER_HOUR: 1.2,
  /** kg CO₂ per clothing/shopping item (avg textile manufacturing footprint) */
  SHOPPING_PER_ITEM: 4.5,
  /** kg CO₂ per kWh of electricity (Indian grid average) */
  ELECTRICITY_PER_KWH: 0.82,
  /** kg CO₂ per km by bus (per passenger) */
  BUS_PER_KM: 0.089,
  /** kg CO₂ per km by train (per passenger, Indian Railways avg) */
  TRAIN_PER_KM: 0.041,
});

/**
 * Default fallback CO₂ values (kg) when NLP parser cannot detect quantity.
 * Used as a reasonable category-level estimate for incomplete inputs.
 * @readonly
 * @enum {number}
 */
export const FALLBACK_CO2 = Object.freeze({
  Transport: 2.1,
  Food: 1.5,
  Energy: 2.4,
  Shopping: 4.5,
});

/** Default food portion weight in kg when not specified (150g serving) */
export const DEFAULT_FOOD_PORTION_KG = 0.15;

/** Default AC hours when not specified */
export const DEFAULT_AC_HOURS = 2;

/** Green streak threshold — max daily kg CO₂ to maintain streak */
export const STREAK_THRESHOLD_KG = 3.5;

/** Low emission day threshold for badge award (kg CO₂) */
export const LOW_EMISSION_THRESHOLD_KG = 2.0;

/** Global daily average CO₂ per person (kg), based on World Bank 2023 data */
export const GLOBAL_DAILY_AVERAGE_KG = 4.0;

/**
 * Activity categories supported by the app.
 * @readonly
 * @type {ReadonlyArray<string>}
 */
export const CATEGORIES = Object.freeze(['Transport', 'Food', 'Energy', 'Shopping']);

/**
 * Category color mapping for charts — curated palette for visual distinction.
 * @readonly
 * @enum {string}
 */
export const CATEGORY_COLORS = Object.freeze({
  Transport: '#3b82f6',
  Food: '#f59e0b',
  Energy: '#8b5cf6',
  Shopping: '#ec4899',
});

/**
 * Gemini API configuration.
 * @readonly
 * @enum {string|number}
 */
export const GEMINI_CONFIG = Object.freeze({
  MODEL: 'gemini-2.0-flash',
  BASE_URL: 'https://generativelanguage.googleapis.com/v1beta/models',
  /** Maximum number of messages to include in conversation context */
  MAX_CHAT_HISTORY: 10,
  /** Maximum API requests allowed per rate limit window */
  RATE_LIMIT_MAX_REQUESTS: 10,
  /** Rate limit window duration in milliseconds (1 minute) */
  RATE_LIMIT_WINDOW_MS: 60_000,
  /** Request timeout in milliseconds (30 seconds) */
  REQUEST_TIMEOUT_MS: 30_000,
});

/**
 * Input validation limits for security and performance.
 * @readonly
 * @enum {number}
 */
export const INPUT_LIMITS = Object.freeze({
  /** Maximum characters for activity description input */
  MAX_ACTIVITY_LENGTH: 500,
  /** Maximum characters for chat message input */
  MAX_CHAT_MESSAGE_LENGTH: 2000,
  /** Maximum number of log entries stored in localStorage */
  MAX_LOG_ENTRIES: 10_000,
});

/**
 * localStorage keys — namespaced to prevent collisions.
 * @readonly
 * @enum {string}
 */
export const STORAGE_KEYS = Object.freeze({
  LOGS: 'ecotrace_logs',
  CHAT: 'ecotrace_chat',
  WEEKLY_REPORT: 'ecotrace_weekly_report',
});

/**
 * Badge definitions for the gamification system.
 * @readonly
 * @enum {string}
 */
export const BADGE_NAMES = Object.freeze({
  FIRST_LOG: 'First Log',
  THREE_DAY_STREAK: '3-Day Streak',
  LOW_EMISSION_DAY: 'Low Emission Day',
  WEEK_WARRIOR: 'Week Warrior',
  ECO_CHAMPION: 'Eco Champion',
});
