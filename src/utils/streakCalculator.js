/**
 * @fileoverview Streak & Badge calculation utilities.
 * Computes consecutive green days and earned achievements
 * from the user's activity log array.
 *
 * @module streakCalculator
 */

import {
  STREAK_THRESHOLD_KG,
  LOW_EMISSION_THRESHOLD_KG,
  BADGE_NAMES,
} from './constants.js';

/**
 * @typedef {Object} LogEntry
 * @property {string} id - Unique identifier.
 * @property {string} date - ISO date string (YYYY-MM-DD).
 * @property {string} category - Activity category.
 * @property {string} activity - Activity description.
 * @property {number} co2 - CO₂ emission in kg.
 */

/**
 * Get an ISO date string (YYYY-MM-DD) relative to today.
 * @param {number} daysAgo - Number of days before today (0 = today).
 * @returns {string} ISO date string.
 * @throws {TypeError} If daysAgo is not a non-negative number.
 */
export function getRelativeDateStr(daysAgo) {
  if (typeof daysAgo !== 'number' || daysAgo < 0 || !Number.isFinite(daysAgo)) {
    return new Date().toISOString().split('T')[0];
  }
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(daysAgo));
  return d.toISOString().split('T')[0];
}

/**
 * Group logs by date and return daily CO₂ totals.
 * @param {LogEntry[]} logs - Activity logs.
 * @returns {Object<string, number>} Map of date string → total CO₂.
 */
export function getDailyTotals(logs) {
  if (!Array.isArray(logs)) return {};

  const totals = {};
  for (const log of logs) {
    if (log && typeof log.date === 'string' && typeof log.co2 === 'number' && Number.isFinite(log.co2)) {
      totals[log.date] = (totals[log.date] || 0) + log.co2;
    }
  }
  return totals;
}

/**
 * Calculate the current green streak — consecutive days with
 * total emissions under STREAK_THRESHOLD_KG.
 *
 * The algorithm starts from today (or yesterday if today has no logs),
 * and walks backward counting consecutive green days.
 *
 * @param {LogEntry[]} logs - Activity logs.
 * @returns {number} Number of consecutive green days (always >= 0).
 */
export function calculateStreak(logs) {
  if (!Array.isArray(logs) || logs.length === 0) return 0;

  const dailyTotals = getDailyTotals(logs);
  const todayStr = getRelativeDateStr(0);
  const yesterdayStr = getRelativeDateStr(1);

  let dateToCheck = todayStr;
  if (dailyTotals[todayStr] === undefined && dailyTotals[yesterdayStr] !== undefined) {
    dateToCheck = yesterdayStr;
  } else if (dailyTotals[todayStr] === undefined && dailyTotals[yesterdayStr] === undefined) {
    return 0;
  }

  const currentCheck = new Date(dateToCheck);
  let streakCount = 0;

  // Safety limit to prevent infinite loops on corrupted data
  const MAX_LOOKBACK = 365;
  let iterations = 0;

  while (iterations < MAX_LOOKBACK) {
    const dateStr = currentCheck.toISOString().split('T')[0];
    const dayTotal = dailyTotals[dateStr];

    if (dayTotal !== undefined && dayTotal < STREAK_THRESHOLD_KG) {
      streakCount++;
      currentCheck.setDate(currentCheck.getDate() - 1);
      iterations++;
    } else {
      break;
    }
  }

  return streakCount;
}

/**
 * Calculate the number of unique days that have logged activities.
 * @param {LogEntry[]} logs - Activity logs.
 * @returns {number} Number of unique days.
 */
export function getUniqueDaysCount(logs) {
  if (!Array.isArray(logs)) return 0;
  const uniqueDates = new Set(logs.map(log => log.date));
  return uniqueDates.size;
}

/**
 * Calculate earned achievement badges based on user activity.
 *
 * Badge criteria:
 * - **First Log**: User has logged at least one activity.
 * - **3-Day Streak**: User has maintained a 3+ day green streak.
 * - **Low Emission Day**: At least one day with total CO₂ under 2.0kg.
 * - **Week Warrior**: User has logged activities on 7+ unique days.
 * - **Eco Champion**: User has a 7+ day green streak.
 *
 * @param {LogEntry[]} logs - Activity logs.
 * @param {number} streak - Current streak count.
 * @returns {string[]} Array of earned badge names.
 */
export function calculateBadges(logs, streak) {
  if (!Array.isArray(logs)) return [];
  if (typeof streak !== 'number') streak = 0;

  const earned = [];

  // Badge: First Log
  if (logs.length > 0) {
    earned.push(BADGE_NAMES.FIRST_LOG);
  }

  // Badge: 3-Day Streak
  if (streak >= 3) {
    earned.push(BADGE_NAMES.THREE_DAY_STREAK);
  }

  // Badge: Low Emission Day
  const dailyTotals = getDailyTotals(logs);
  const hasLowEmissionDay = Object.values(dailyTotals).some(
    total => total > 0 && total < LOW_EMISSION_THRESHOLD_KG
  );
  if (hasLowEmissionDay) {
    earned.push(BADGE_NAMES.LOW_EMISSION_DAY);
  }

  // Badge: Week Warrior (7+ unique days logged)
  const uniqueDays = getUniqueDaysCount(logs);
  if (uniqueDays >= 7) {
    earned.push(BADGE_NAMES.WEEK_WARRIOR);
  }

  // Badge: Eco Champion (7+ day streak)
  if (streak >= 7) {
    earned.push(BADGE_NAMES.ECO_CHAMPION);
  }

  return earned;
}
