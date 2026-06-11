import { describe, it, expect } from 'vitest';
import {
  analyzeActivity,
  parseDistance,
  isFlight,
  parseBeefWeight,
  parseHours,
  parseShoppingQty,
} from '../utils/carbonCalculator';

describe('carbonCalculator', () => {
  describe('parseDistance', () => {
    it('parses kilometers from text', () => {
      expect(parseDistance('drove 15km')).toBe(15);
      expect(parseDistance('travelled 25.5 km')).toBe(25.5);
      expect(parseDistance('drove 100 kilometers')).toBe(100);
    });

    it('parses miles and converts to km', () => {
      const result = parseDistance('drove 10 miles');
      expect(result).toBeCloseTo(16.0934, 2);
    });

    it('returns 0 when no distance found', () => {
      expect(parseDistance('ate a burger')).toBe(0);
      expect(parseDistance('')).toBe(0);
    });
  });

  describe('isFlight', () => {
    it('detects flight keywords', () => {
      expect(isFlight('took a flight')).toBe(true);
      expect(isFlight('flew to delhi')).toBe(true);
      expect(isFlight('by plane')).toBe(true);
    });

    it('returns false for non-flight text', () => {
      expect(isFlight('drove to work')).toBe(false);
      expect(isFlight('took a bus')).toBe(false);
    });
  });

  describe('parseBeefWeight', () => {
    it('parses kg weight', () => {
      expect(parseBeefWeight('0.3kg beef')).toBe(0.3);
      expect(parseBeefWeight('1 kilogram')).toBe(1);
    });

    it('parses grams and converts to kg', () => {
      expect(parseBeefWeight('200g beef')).toBeCloseTo(0.2, 2);
      expect(parseBeefWeight('500 grams')).toBeCloseTo(0.5, 2);
    });

    it('returns default portion when no weight specified', () => {
      expect(parseBeefWeight('ate beef')).toBe(0.15);
    });
  });

  describe('parseHours', () => {
    it('parses hour values', () => {
      expect(parseHours('used for 4 hours')).toBe(4);
      expect(parseHours('ran for 2.5 hr')).toBe(2.5);
      expect(parseHours('1 hrs')).toBe(1);
    });

    it('returns default hours when not specified', () => {
      expect(parseHours('used ac')).toBe(2);
    });
  });

  describe('parseShoppingQty', () => {
    it('parses item quantities', () => {
      expect(parseShoppingQty('bought 2 shirts')).toBe(2);
      expect(parseShoppingQty('3 shoes')).toBe(3);
    });

    it('returns 1 when no quantity found', () => {
      expect(parseShoppingQty('went shopping')).toBe(1);
    });
  });

  describe('analyzeActivity', () => {
    it('returns empty result for empty/whitespace input', () => {
      expect(analyzeActivity('')).toEqual({ category: null, co2: 0, parsed: false });
      expect(analyzeActivity('   ')).toEqual({ category: null, co2: 0, parsed: false });
      expect(analyzeActivity(null)).toEqual({ category: null, co2: 0, parsed: false });
      expect(analyzeActivity(undefined)).toEqual({ category: null, co2: 0, parsed: false });
    });

    it('detects Transport category with car emission factor', () => {
      const result = analyzeActivity('drove 10km to office');
      expect(result.category).toBe('Transport');
      expect(result.co2).toBeCloseTo(2.1, 1);
      expect(result.parsed).toBe(true);
    });

    it('detects Transport with flight emission factor', () => {
      const result = analyzeActivity('flew 1000km');
      expect(result.category).toBe('Transport');
      expect(result.co2).toBeCloseTo(255, 0);
      expect(result.parsed).toBe(true);
    });

    it('detects Food category for beef', () => {
      const result = analyzeActivity('ate beef burger');
      expect(result.category).toBe('Food');
      expect(result.co2).toBeCloseTo(4.05, 1);
      expect(result.parsed).toBe(true);
    });

    it('detects Food with specific weight', () => {
      const result = analyzeActivity('ate 0.5kg beef steak');
      expect(result.category).toBe('Food');
      expect(result.co2).toBeCloseTo(13.5, 0);
      expect(result.parsed).toBe(true);
    });

    it('detects Energy category for AC', () => {
      const result = analyzeActivity('used AC for 3 hours');
      expect(result.category).toBe('Energy');
      expect(result.co2).toBeCloseTo(3.6, 1);
      expect(result.parsed).toBe(true);
    });

    it('detects Shopping category', () => {
      const result = analyzeActivity('bought 2 shirts');
      expect(result.category).toBe('Shopping');
      expect(result.co2).toBeCloseTo(9, 0);
      expect(result.parsed).toBe(true);
    });

    it('uses keyword fallback for ambiguous transport text', () => {
      const result = analyzeActivity('took a taxi');
      expect(result.category).toBe('Transport');
      expect(result.co2).toBe(2.1);
      expect(result.parsed).toBe(true);
    });

    it('uses keyword fallback for ambiguous food text', () => {
      const result = analyzeActivity('ate a burger');
      expect(result.category).toBe('Food');
      expect(result.co2).toBe(1.8);
      expect(result.parsed).toBe(true);
    });

    it('returns unparsed for unrecognized text', () => {
      const result = analyzeActivity('hello world xyz');
      expect(result.parsed).toBe(false);
      expect(result.co2).toBe(0);
    });

    it('handles miles conversion in transport', () => {
      const result = analyzeActivity('drove 10 miles');
      expect(result.category).toBe('Transport');
      expect(result.co2).toBeCloseTo(3.38, 1);
      expect(result.parsed).toBe(true);
    });
  });
});
