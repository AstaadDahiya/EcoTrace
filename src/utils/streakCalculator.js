/**
 * @fileoverview Streak & Badge calculation utilities.
 * Computes consecutive green days and earned achievements
 * from the user's activity log array.
 */

import { STREAK_THRESHOLD_KG, LOW_EMISSION_THRESHOLD_KG } from './constants.js';

/**
 * Get an ISO date string (YYYY-MM-DD) relative to today.
 * @param {number} daysAgo - Number of days before today (0 = today).
 * @returns {string} ISO date string.
 */
export function getRelativeDateStr(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
}

/**
 * Group logs by date and return daily CO₂ totals.
 * @param {Array<{date: string, co2: number}>} logs - Activity logs.
 * @returns {Object<string, number>} Map of date string → total CO₂.
 */
export function getDailyTotals(logs) {
  const totals = {};
  logs.forEach(log => {
    totals[log.date] = (totals[log.date] || 0) + log.co2;
  });
  return totals;
}

/**
 * Calculate the current green streak — consecutive days with
 * total emissions under STREAK_THRESHOLD_KG.
 *
 * @param {Array<{date: string, co2: number}>} logs - Activity logs.
 * @returns {number} Number of consecutive green days.
 */
export function calculateStreak(logs) {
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

  while (true) {
    const dateStr = currentCheck.toISOString().split('T')[0];
    const dayTotal = dailyTotals[dateStr];

    if (dayTotal !== undefined && dayTotal < STREAK_THRESHOLD_KG) {
      streakCount++;
      currentCheck.setDate(currentCheck.getDate() - 1);
    } else {
      break;
    }
  }

  return streakCount;
}

/**
 * Calculate earned achievement badges.
 *
 * @param {Array<{date: string, co2: number}>} logs - Activity logs.
 * @param {number} streak - Current streak count.
 * @returns {string[]} Array of earned badge names.
 */
export function calculateBadges(logs, streak) {
  const earned = [];

  if (logs.length > 0) {
    earned.push('First Log');
  }

  if (streak >= 3) {
    earned.push('3-Day Streak');
  }

  const dailyTotals = getDailyTotals(logs);
  const hasLowEmissionDay = Object.values(dailyTotals).some(
    total => total > 0 && total < LOW_EMISSION_THRESHOLD_KG
  );
  if (hasLowEmissionDay) {
    earned.push('Low Emission Day');
  }

  return earned;
}
