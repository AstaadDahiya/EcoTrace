/**
 * @fileoverview Input sanitization utilities for security.
 * Prevents XSS attacks via HTML injection, script tags,
 * and dangerous URL protocols in user-generated content.
 */

import { INPUT_LIMITS } from './constants.js';

/**
 * Strip HTML tags from a string to prevent XSS.
 * @param {string} input - Raw string potentially containing HTML.
 * @returns {string} Cleaned string with HTML tags removed.
 */
export function stripHtmlTags(input) {
  if (typeof input !== 'string') return '';
  return input.replace(/<[^>]*>/g, '');
}

/**
 * Remove dangerous URL protocols (javascript:, data:, vbscript:).
 * @param {string} input - Raw string.
 * @returns {string} Cleaned string.
 */
export function removeDangerousProtocols(input) {
  if (typeof input !== 'string') return '';
  return input.replace(/(?:javascript|data|vbscript)\s*:/gi, '');
}

/**
 * Enforce maximum length on a string.
 * @param {string} input - Raw string.
 * @param {number} maxLength - Maximum allowed length.
 * @returns {string} Truncated string.
 */
export function enforceMaxLength(input, maxLength) {
  if (typeof input !== 'string') return '';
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
 * @returns {string} Sanitized message.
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
 *
 * @param {string} responseText - Raw API response text.
 * @returns {string} Safe text for rendering.
 */
export function sanitizeApiResponse(responseText) {
  if (typeof responseText !== 'string') return '';
  return stripHtmlTags(responseText);
}

/**
 * Safely parse JSON from localStorage, returning a fallback on failure.
 * Prevents crashes from corrupted or tampered localStorage data.
 *
 * @param {string} key - localStorage key.
 * @param {*} fallback - Value to return if parsing fails.
 * @returns {*} Parsed value or fallback.
 */
export function safeLocalStorageParse(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = JSON.parse(raw);
    return parsed;
  } catch {
    console.warn(`[EcoTrace] Failed to parse localStorage key "${key}". Using fallback.`);
    return fallback;
  }
}

/**
 * Validate that a log object has the expected shape.
 * @param {*} log - Object to validate.
 * @returns {boolean} True if valid log structure.
 */
export function isValidLog(log) {
  return (
    log !== null &&
    typeof log === 'object' &&
    typeof log.id === 'string' &&
    typeof log.date === 'string' &&
    typeof log.category === 'string' &&
    typeof log.activity === 'string' &&
    typeof log.co2 === 'number' &&
    !isNaN(log.co2) &&
    log.co2 >= 0
  );
}

/**
 * Validate and filter an array of logs, keeping only valid entries.
 * @param {Array} logs - Array of log objects from localStorage.
 * @returns {Array} Filtered array with only valid logs.
 */
export function validateLogs(logs) {
  if (!Array.isArray(logs)) return [];
  return logs.filter(isValidLog);
}
