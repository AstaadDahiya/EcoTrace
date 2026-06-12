import { describe, it, expect } from 'vitest';
import {
  calculateStreak,
  calculateBadges,
  getRelativeDateStr,
  getDailyTotals,
  getUniqueDaysCount,
} from '../utils/streakCalculator';
import { BADGE_NAMES } from '../utils/constants';

describe('streakCalculator', () => {
  describe('getRelativeDateStr', () => {
    it('returns today date for 0 days ago', () => {
      const today = new Date().toISOString().split('T')[0];
      expect(getRelativeDateStr(0)).toBe(today);
    });

    it('returns yesterday date for 1 day ago', () => {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      expect(getRelativeDateStr(1)).toBe(yesterday.toISOString().split('T')[0]);
    });

    it('handles invalid input gracefully', () => {
      // Should return today for invalid inputs
      const today = new Date().toISOString().split('T')[0];
      expect(getRelativeDateStr(-1)).toBe(today);
      expect(getRelativeDateStr(NaN)).toBe(today);
      expect(getRelativeDateStr(Infinity)).toBe(today);
    });

    it('returns valid ISO date format', () => {
      const result = getRelativeDateStr(5);
      expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });

  describe('getDailyTotals', () => {
    it('groups logs by date and sums CO2', () => {
      const logs = [
        { date: '2025-01-01', co2: 1.5 },
        { date: '2025-01-01', co2: 2.0 },
        { date: '2025-01-02', co2: 3.0 },
      ];
      const totals = getDailyTotals(logs);
      expect(totals['2025-01-01']).toBeCloseTo(3.5, 2);
      expect(totals['2025-01-02']).toBe(3.0);
    });

    it('returns empty object for empty logs', () => {
      expect(getDailyTotals([])).toEqual({});
    });

    it('handles non-array input', () => {
      expect(getDailyTotals(null)).toEqual({});
      expect(getDailyTotals(undefined)).toEqual({});
      expect(getDailyTotals('string')).toEqual({});
    });

    it('skips invalid log entries', () => {
      const logs = [
        { date: '2025-01-01', co2: 1.5 },
        { date: null, co2: 2.0 },
        { co2: 3.0 },
        null,
        { date: '2025-01-01', co2: NaN },
      ];
      const totals = getDailyTotals(logs);
      expect(totals['2025-01-01']).toBe(1.5);
    });
  });

  describe('getUniqueDaysCount', () => {
    it('counts unique days from logs', () => {
      const logs = [
        { date: '2025-01-01', co2: 1.0 },
        { date: '2025-01-01', co2: 2.0 },
        { date: '2025-01-02', co2: 1.0 },
        { date: '2025-01-03', co2: 1.0 },
      ];
      expect(getUniqueDaysCount(logs)).toBe(3);
    });

    it('returns 0 for empty logs', () => {
      expect(getUniqueDaysCount([])).toBe(0);
    });

    it('handles non-array input', () => {
      expect(getUniqueDaysCount(null)).toBe(0);
      expect(getUniqueDaysCount(undefined)).toBe(0);
    });
  });

  describe('calculateStreak', () => {
    it('returns 0 for empty logs', () => {
      expect(calculateStreak([])).toBe(0);
    });

    it('returns 0 for non-array input', () => {
      expect(calculateStreak(null)).toBe(0);
      expect(calculateStreak(undefined)).toBe(0);
    });

    it('returns 0 when no recent logs exist', () => {
      const logs = [{ date: '2020-01-01', co2: 1.0 }];
      expect(calculateStreak(logs)).toBe(0);
    });

    it('counts consecutive days under threshold', () => {
      const logs = [
        { date: getRelativeDateStr(0), co2: 2.0 },
        { date: getRelativeDateStr(1), co2: 1.5 },
        { date: getRelativeDateStr(2), co2: 3.0 },
      ];
      expect(calculateStreak(logs)).toBe(3);
    });

    it('breaks streak when a day exceeds threshold', () => {
      const logs = [
        { date: getRelativeDateStr(0), co2: 2.0 },
        { date: getRelativeDateStr(1), co2: 5.0 }, // over 3.5
      ];
      expect(calculateStreak(logs)).toBe(1);
    });

    it('starts from yesterday if today has no logs', () => {
      const logs = [
        { date: getRelativeDateStr(1), co2: 2.0 },
        { date: getRelativeDateStr(2), co2: 1.0 },
      ];
      expect(calculateStreak(logs)).toBe(2);
    });

    it('returns 0 when both today and yesterday have no logs', () => {
      const logs = [
        { date: getRelativeDateStr(5), co2: 1.0 },
      ];
      expect(calculateStreak(logs)).toBe(0);
    });
  });

  describe('calculateBadges', () => {
    it('returns empty array for no logs', () => {
      expect(calculateBadges([], 0)).toEqual([]);
    });

    it('returns empty array for non-array input', () => {
      expect(calculateBadges(null, 0)).toEqual([]);
      expect(calculateBadges(undefined, 0)).toEqual([]);
    });

    it('awards First Log badge when logs exist', () => {
      const logs = [{ date: '2025-01-01', co2: 5.0, id: '1', category: 'Transport', activity: 'test' }];
      const badges = calculateBadges(logs, 0);
      expect(badges).toContain(BADGE_NAMES.FIRST_LOG);
    });

    it('awards 3-Day Streak badge when streak >= 3', () => {
      const logs = [{ date: '2025-01-01', co2: 1.0, id: '1', category: 'Transport', activity: 'test' }];
      const badges = calculateBadges(logs, 3);
      expect(badges).toContain(BADGE_NAMES.THREE_DAY_STREAK);
    });

    it('does not award 3-Day Streak with streak < 3', () => {
      const logs = [{ date: '2025-01-01', co2: 1.0, id: '1', category: 'Transport', activity: 'test' }];
      const badges = calculateBadges(logs, 2);
      expect(badges).not.toContain(BADGE_NAMES.THREE_DAY_STREAK);
    });

    it('awards Low Emission Day when a day total is under 2.0kg', () => {
      const logs = [
        { date: '2025-01-01', co2: 0.5, id: '1', category: 'Transport', activity: 'test' },
        { date: '2025-01-01', co2: 0.3, id: '2', category: 'Food', activity: 'test' },
      ];
      const badges = calculateBadges(logs, 0);
      expect(badges).toContain(BADGE_NAMES.LOW_EMISSION_DAY);
    });

    it('does not award Low Emission Day when all days >= 2.0kg', () => {
      const logs = [
        { date: '2025-01-01', co2: 1.5, id: '1', category: 'Transport', activity: 'test' },
        { date: '2025-01-01', co2: 1.5, id: '2', category: 'Food', activity: 'test' },
      ];
      const badges = calculateBadges(logs, 0);
      expect(badges).not.toContain(BADGE_NAMES.LOW_EMISSION_DAY);
    });

    it('awards Week Warrior badge with 7+ unique days', () => {
      const logs = Array.from({ length: 7 }, (_, i) => ({
        date: `2025-01-0${i + 1}`,
        co2: 1.0,
        id: `${i}`,
        category: 'Transport',
        activity: 'test',
      }));
      const badges = calculateBadges(logs, 0);
      expect(badges).toContain(BADGE_NAMES.WEEK_WARRIOR);
    });

    it('does not award Week Warrior with fewer than 7 unique days', () => {
      const logs = Array.from({ length: 6 }, (_, i) => ({
        date: `2025-01-0${i + 1}`,
        co2: 1.0,
        id: `${i}`,
        category: 'Transport',
        activity: 'test',
      }));
      const badges = calculateBadges(logs, 0);
      expect(badges).not.toContain(BADGE_NAMES.WEEK_WARRIOR);
    });

    it('awards Eco Champion badge with streak >= 7', () => {
      const logs = [{ date: '2025-01-01', co2: 1.0, id: '1', category: 'Transport', activity: 'test' }];
      const badges = calculateBadges(logs, 7);
      expect(badges).toContain(BADGE_NAMES.ECO_CHAMPION);
    });

    it('does not award Eco Champion with streak < 7', () => {
      const logs = [{ date: '2025-01-01', co2: 1.0, id: '1', category: 'Transport', activity: 'test' }];
      const badges = calculateBadges(logs, 6);
      expect(badges).not.toContain(BADGE_NAMES.ECO_CHAMPION);
    });

    it('handles non-numeric streak gracefully', () => {
      const logs = [{ date: '2025-01-01', co2: 1.0, id: '1', category: 'Transport', activity: 'test' }];
      const badges = calculateBadges(logs, undefined);
      expect(badges).toContain(BADGE_NAMES.FIRST_LOG);
      expect(badges).not.toContain(BADGE_NAMES.THREE_DAY_STREAK);
    });
  });
});
