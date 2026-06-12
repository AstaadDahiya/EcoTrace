/**
 * @fileoverview Input sanitization utilities for security.
 * Prevents XSS attacks via HTML injection, script tags,
 * and dangerous URL protocols in user-generated content.
 *
 * All user inputs and API responses MUST pass through these
 * sanitizers before being stored or rendered.
 *
 * @module inputSanitizer
 */

import { INPUT_LIMITS } from './constants.js';

/**
 * Strip HTML tags from a string to prevent XSS.
 * Uses a RegExp-based approach rather than DOM-based parsing
 * to avoid triggering any script execution during parsing.
 *
 * @param {string} input - Raw string potentially containing HTML.
 * @returns {string} Cleaned string with HTML tags removed.
 */
export function stripHtmlTags(input) {
  if (typeof input !== 'string') return '';
  return input.replace(/<[^>]*>/g, '');
}

/**
 * Remove dangerous URL protocols (javascript:, data:, vbscript:).
 * Handles obfuscation attempts with whitespace between protocol and colon.
 *
 * @param {string} input - Raw string.
 * @returns {string} Cleaned string with dangerous protocols removed.
 */
export function removeDangerousProtocols(input) {
  if (typeof input !== 'string') return '';
  return input.replace(/(?:javascript|data|vbscript)\s*:/gi, '');
}

/**
 * Encode HTML entities to prevent injection when rendering in text contexts.
 * Encodes: & < > " '
 *
 * @param {string} input - Raw string.
 * @returns {string} String with HTML entities encoded.
 */
export function encodeHtmlEntities(input) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

/**
 * Enforce maximum length on a string.
 * @param {string} input - Raw string.
 * @param {number} maxLength - Maximum allowed length.
 * @returns {string} Truncated string if it exceeds maxLength.
 */
export function enforceMaxLength(input, maxLength) {
  if (typeof input !== 'string') return '';
  if (typeof maxLength !== 'number' || !Number.isFinite(maxLength) || maxLength < 0) return input;
  return input.slice(0, maxLength);
}

/**
 * Sanitize user input for activity text fields.
 * Strips HTML, removes dangerous protocols, and enforces length limits.
 *
 * @param {string} input - Raw user input.
 * @returns {string} Sanitized string safe for storage and display.
 */
export function sanitizeActivityInput(input) {
  if (typeof input !== 'string') return '';
  let cleaned = stripHtmlTags(input);
  cleaned = removeDangerousProtocols(cleaned);
  cleaned = enforceMaxLength(cleaned, INPUT_LIMITS.MAX_ACTIVITY_LENGTH);
  return cleaned.trim();
}

/**
 * Sanitize chat messages before sending to API or displaying.
 *
 * @param {string} input - Raw chat message.
 * @returns {string} Sanitized message safe for API transmission.
 */
export function sanitizeChatMessage(input) {
  if (typeof input !== 'string') return '';
  let cleaned = stripHtmlTags(input);
  cleaned = removeDangerousProtocols(cleaned);
  cleaned = enforceMaxLength(cleaned, INPUT_LIMITS.MAX_CHAT_MESSAGE_LENGTH);
  return cleaned.trim();
}

/**
 * Sanitize API response text before rendering in the DOM.
 * Strips any HTML tags that might be injected via API response.
 * Also removes dangerous protocols that could be embedded in markdown-like responses.
 *
 * @param {string} responseText - Raw API response text.
 * @returns {string} Safe text for rendering.
 */
export function sanitizeApiResponse(responseText) {
  if (typeof responseText !== 'string') return '';
  let cleaned = stripHtmlTags(responseText);
  cleaned = removeDangerousProtocols(cleaned);
  return cleaned;
}

/**
 * Safely parse JSON from localStorage, returning a fallback on failure.
 * Prevents crashes from corrupted or tampered localStorage data.
 * Handles edge cases: quota exceeded, JSON syntax errors, null values.
 *
 * @param {string} key - localStorage key.
 * @param {*} fallback - Value to return if parsing fails.
 * @returns {*} Parsed value or fallback.
 */
export function safeLocalStorageParse(key, fallback) {
  try {
    if (typeof key !== 'string') return fallback;
    const raw = localStorage.getItem(key);
    if (raw === null || raw === undefined) return fallback;
    const parsed = JSON.parse(raw);
    return parsed;
  } catch {
    console.warn(`[EcoTrace] Failed to parse localStorage key "${key}". Using fallback.`);
    return fallback;
  }
}

/**
 * Validate that a log object has the expected shape and safe values.
 * Checks for:
 * - Non-null object type
 * - String fields: id, date, category, activity
 * - Numeric co2 field that is finite and non-negative
 * - Date string format validation (YYYY-MM-DD)
 *
 * @param {*} log - Object to validate.
 * @returns {boolean} True if valid log structure.
 */
export function isValidLog(log) {
  if (log === null || typeof log !== 'object' || Array.isArray(log)) return false;

  return (
    typeof log.id === 'string' &&
    log.id.length > 0 &&
    typeof log.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(log.date) &&
    typeof log.category === 'string' &&
    log.category.length > 0 &&
    typeof log.activity === 'string' &&
    typeof log.co2 === 'number' &&
    Number.isFinite(log.co2) &&
    log.co2 >= 0
  );
}

/**
 * Validate and filter an array of logs, keeping only valid entries.
 * Also enforces the maximum log count for storage performance.
 *
 * @param {Array} logs - Array of log objects from localStorage.
 * @returns {Array} Filtered array with only valid logs, capped at MAX_LOG_ENTRIES.
 */
export function validateLogs(logs) {
  if (!Array.isArray(logs)) return [];
  return logs.filter(isValidLog).slice(0, INPUT_LIMITS.MAX_LOG_ENTRIES);
}
