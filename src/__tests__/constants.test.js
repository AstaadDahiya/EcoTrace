import { describe, it, expect } from 'vitest';
import {
  EMISSION_FACTORS,
  FALLBACK_CO2,
  CATEGORIES,
  CATEGORY_COLORS,
  GEMINI_CONFIG,
  INPUT_LIMITS,
  STORAGE_KEYS,
  BADGE_NAMES,
  DEFAULT_FOOD_PORTION_KG,
  DEFAULT_AC_HOURS,
  STREAK_THRESHOLD_KG,
  LOW_EMISSION_THRESHOLD_KG,
  GLOBAL_DAILY_AVERAGE_KG,
} from '../utils/constants';

describe('constants', () => {
  describe('EMISSION_FACTORS', () => {
    it('contains all expected emission factors', () => {
      expect(EMISSION_FACTORS.CAR_PER_KM).toBe(0.21);
      expect(EMISSION_FACTORS.FLIGHT_PER_KM).toBe(0.255);
      expect(EMISSION_FACTORS.BEEF_PER_KG).toBe(27.0);
      expect(EMISSION_FACTORS.AC_PER_HOUR).toBe(1.2);
      expect(EMISSION_FACTORS.SHOPPING_PER_ITEM).toBe(4.5);
      expect(EMISSION_FACTORS.BUS_PER_KM).toBe(0.089);
      expect(EMISSION_FACTORS.TRAIN_PER_KM).toBe(0.041);
    });

    it('is frozen and cannot be modified', () => {
      expect(Object.isFrozen(EMISSION_FACTORS)).toBe(true);
    });

    it('has all positive values', () => {
      Object.values(EMISSION_FACTORS).forEach(val => {
        expect(val).toBeGreaterThan(0);
      });
    });
  });

  describe('CATEGORIES', () => {
    it('contains expected categories', () => {
      expect(CATEGORIES).toContain('Transport');
      expect(CATEGORIES).toContain('Food');
      expect(CATEGORIES).toContain('Energy');
      expect(CATEGORIES).toContain('Shopping');
      expect(CATEGORIES).toHaveLength(4);
    });

    it('is frozen', () => {
      expect(Object.isFrozen(CATEGORIES)).toBe(true);
    });
  });

  describe('CATEGORY_COLORS', () => {
    it('has a color for each category', () => {
      CATEGORIES.forEach(cat => {
        expect(CATEGORY_COLORS[cat]).toBeDefined();
        expect(typeof CATEGORY_COLORS[cat]).toBe('string');
      });
    });

    it('is frozen', () => {
      expect(Object.isFrozen(CATEGORY_COLORS)).toBe(true);
    });
  });

  describe('FALLBACK_CO2', () => {
    it('has a fallback for each category', () => {
      CATEGORIES.forEach(cat => {
        expect(FALLBACK_CO2[cat]).toBeDefined();
        expect(FALLBACK_CO2[cat]).toBeGreaterThan(0);
      });
    });

    it('is frozen', () => {
      expect(Object.isFrozen(FALLBACK_CO2)).toBe(true);
    });
  });

  describe('GEMINI_CONFIG', () => {
    it('has required config values', () => {
      expect(GEMINI_CONFIG.MODEL).toBe('gemini-2.0-flash');
      expect(GEMINI_CONFIG.BASE_URL).toContain('generativelanguage.googleapis.com');
      expect(GEMINI_CONFIG.MAX_CHAT_HISTORY).toBeGreaterThan(0);
      expect(GEMINI_CONFIG.RATE_LIMIT_MAX_REQUESTS).toBeGreaterThan(0);
      expect(GEMINI_CONFIG.RATE_LIMIT_WINDOW_MS).toBeGreaterThan(0);
      expect(GEMINI_CONFIG.REQUEST_TIMEOUT_MS).toBeGreaterThan(0);
    });

    it('is frozen', () => {
      expect(Object.isFrozen(GEMINI_CONFIG)).toBe(true);
    });
  });

  describe('INPUT_LIMITS', () => {
    it('has positive limits', () => {
      expect(INPUT_LIMITS.MAX_ACTIVITY_LENGTH).toBeGreaterThan(0);
      expect(INPUT_LIMITS.MAX_CHAT_MESSAGE_LENGTH).toBeGreaterThan(0);
      expect(INPUT_LIMITS.MAX_LOG_ENTRIES).toBeGreaterThan(0);
    });

    it('is frozen', () => {
      expect(Object.isFrozen(INPUT_LIMITS)).toBe(true);
    });
  });

  describe('STORAGE_KEYS', () => {
    it('has unique, namespaced keys', () => {
      const keys = Object.values(STORAGE_KEYS);
      const uniqueKeys = new Set(keys);
      expect(uniqueKeys.size).toBe(keys.length);
      keys.forEach(key => {
        expect(key).toMatch(/^ecotrace_/);
      });
    });

    it('is frozen', () => {
      expect(Object.isFrozen(STORAGE_KEYS)).toBe(true);
    });
  });

  describe('BADGE_NAMES', () => {
    it('has expected badge names', () => {
      expect(BADGE_NAMES.FIRST_LOG).toBe('First Log');
      expect(BADGE_NAMES.THREE_DAY_STREAK).toBe('3-Day Streak');
      expect(BADGE_NAMES.LOW_EMISSION_DAY).toBe('Low Emission Day');
      expect(BADGE_NAMES.WEEK_WARRIOR).toBe('Week Warrior');
      expect(BADGE_NAMES.ECO_CHAMPION).toBe('Eco Champion');
    });

    it('is frozen', () => {
      expect(Object.isFrozen(BADGE_NAMES)).toBe(true);
    });
  });

  describe('threshold constants', () => {
    it('has valid threshold values', () => {
      expect(DEFAULT_FOOD_PORTION_KG).toBe(0.15);
      expect(DEFAULT_AC_HOURS).toBe(2);
      expect(STREAK_THRESHOLD_KG).toBe(3.5);
      expect(LOW_EMISSION_THRESHOLD_KG).toBe(2.0);
      expect(GLOBAL_DAILY_AVERAGE_KG).toBe(4.0);
    });
  });
});
