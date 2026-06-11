import { describe, it, expect } from 'vitest';
import {
  calculateStreak,
  calculateBadges,
  getRelativeDateStr,
  getDailyTotals,
} from '../utils/streakCalculator';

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
  });

  describe('calculateStreak', () => {
    it('returns 0 for empty logs', () => {
      expect(calculateStreak([])).toBe(0);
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
  });

  describe('calculateBadges', () => {
    it('returns empty array for no logs', () => {
      expect(calculateBadges([], 0)).toEqual([]);
    });

    it('awards First Log badge when logs exist', () => {
      const logs = [{ date: '2025-01-01', co2: 5.0 }];
      const badges = calculateBadges(logs, 0);
      expect(badges).toContain('First Log');
    });

    it('awards 3-Day Streak badge when streak >= 3', () => {
      const logs = [{ date: '2025-01-01', co2: 1.0 }];
      const badges = calculateBadges(logs, 3);
      expect(badges).toContain('3-Day Streak');
    });

    it('does not award 3-Day Streak with streak < 3', () => {
      const logs = [{ date: '2025-01-01', co2: 1.0 }];
      const badges = calculateBadges(logs, 2);
      expect(badges).not.toContain('3-Day Streak');
    });

    it('awards Low Emission Day when a day total is under 2.0kg', () => {
      const logs = [
        { date: '2025-01-01', co2: 0.5 },
        { date: '2025-01-01', co2: 0.3 },
      ];
      const badges = calculateBadges(logs, 0);
      expect(badges).toContain('Low Emission Day');
    });

    it('does not award Low Emission Day when all days >= 2.0kg', () => {
      const logs = [
        { date: '2025-01-01', co2: 1.5 },
        { date: '2025-01-01', co2: 1.5 },
      ];
      const badges = calculateBadges(logs, 0);
      expect(badges).not.toContain('Low Emission Day');
    });
  });
});
