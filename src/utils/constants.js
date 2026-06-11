/**
 * @fileoverview Application-wide constants for EcoTrace.
 * Centralizes emission factors, thresholds, and configuration values
 * to avoid magic numbers scattered across components.
 */

/** Emission factors sourced from EPA & IPCC averages */
export const EMISSION_FACTORS = {
  /** kg CO₂ per kilometer by car */
  CAR_PER_KM: 0.21,
  /** kg CO₂ per kilometer by flight */
  FLIGHT_PER_KM: 0.255,
  /** kg CO₂ per kilogram of beef */
  BEEF_PER_KG: 27.0,
  /** kg CO₂ per hour of AC usage */
  AC_PER_HOUR: 1.2,
  /** kg CO₂ per clothing/shopping item */
  SHOPPING_PER_ITEM: 4.5,
};

/** Default fallback values when NLP parser cannot detect quantity */
export const FALLBACK_CO2 = {
  Transport: 2.1,
  Food: 1.5,
  Energy: 2.4,
  Shopping: 4.5,
};

/** Default food portion weight in kg when not specified */
export const DEFAULT_FOOD_PORTION_KG = 0.15;

/** Default AC hours when not specified */
export const DEFAULT_AC_HOURS = 2;

/** Green streak threshold — max daily kg CO₂ to maintain streak */
export const STREAK_THRESHOLD_KG = 3.5;

/** Low emission day threshold for badge */
export const LOW_EMISSION_THRESHOLD_KG = 2.0;

/** Global daily average CO₂ per person (kg) */
export const GLOBAL_DAILY_AVERAGE_KG = 4.0;

/** Activity categories supported by the app */
export const CATEGORIES = ['Transport', 'Food', 'Energy', 'Shopping'];

/** Category color mapping for charts */
export const CATEGORY_COLORS = {
  Transport: '#3b82f6',
  Food: '#f59e0b',
  Energy: '#8b5cf6',
  Shopping: '#ec4899',
};

/** Gemini API configuration */
export const GEMINI_CONFIG = {
  MODEL: 'gemini-2.0-flash',
  BASE_URL: 'https://generativelanguage.googleapis.com/v1beta/models',
  MAX_CHAT_HISTORY: 10,
  RATE_LIMIT_MAX_REQUESTS: 10,
  RATE_LIMIT_WINDOW_MS: 60000,
};

/** Input validation limits */
export const INPUT_LIMITS = {
  MAX_ACTIVITY_LENGTH: 500,
  MAX_CHAT_MESSAGE_LENGTH: 2000,
  MAX_LOG_ENTRIES: 10000,
};

/** localStorage keys */
export const STORAGE_KEYS = {
  LOGS: 'ecotrace_logs',
  CHAT: 'ecotrace_chat',
  WEEKLY_REPORT: 'ecotrace_weekly_report',
};
