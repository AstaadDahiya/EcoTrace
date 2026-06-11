import { describe, it, expect } from 'vitest';
import {
  stripHtmlTags,
  removeDangerousProtocols,
  enforceMaxLength,
  sanitizeActivityInput,
  sanitizeChatMessage,
  sanitizeApiResponse,
  isValidLog,
  validateLogs,
} from '../utils/inputSanitizer';

describe('inputSanitizer', () => {
  describe('stripHtmlTags', () => {
    it('removes HTML tags from strings', () => {
      expect(stripHtmlTags('<script>alert("xss")</script>')).toBe('alert("xss")');
      expect(stripHtmlTags('<b>bold</b>')).toBe('bold');
      expect(stripHtmlTags('<img src="x" onerror="alert(1)">')).toBe('');
    });

    it('handles non-string input', () => {
      expect(stripHtmlTags(null)).toBe('');
      expect(stripHtmlTags(undefined)).toBe('');
      expect(stripHtmlTags(123)).toBe('');
    });

    it('returns plain text unchanged', () => {
      expect(stripHtmlTags('drove 15km')).toBe('drove 15km');
    });
  });

  describe('removeDangerousProtocols', () => {
    it('removes javascript: protocol', () => {
      expect(removeDangerousProtocols('javascript:alert(1)')).toBe('alert(1)');
    });

    it('removes data: protocol', () => {
      expect(removeDangerousProtocols('data:text/html,<script>alert(1)</script>')).toBe('text/html,<script>alert(1)</script>');
    });

    it('is case-insensitive', () => {
      expect(removeDangerousProtocols('JAVASCRIPT:evil()')).toBe('evil()');
    });

    it('leaves safe text unchanged', () => {
      expect(removeDangerousProtocols('drove 10km to work')).toBe('drove 10km to work');
    });
  });

  describe('enforceMaxLength', () => {
    it('truncates strings exceeding max length', () => {
      expect(enforceMaxLength('hello world', 5)).toBe('hello');
    });

    it('returns full string within limit', () => {
      expect(enforceMaxLength('hello', 10)).toBe('hello');
    });

    it('handles non-string input', () => {
      expect(enforceMaxLength(null, 10)).toBe('');
    });
  });

  describe('sanitizeActivityInput', () => {
    it('strips HTML and trims', () => {
      expect(sanitizeActivityInput('  <b>drove</b> 10km  ')).toBe('drove 10km');
    });

    it('removes dangerous protocols', () => {
      expect(sanitizeActivityInput('javascript:alert(1) test')).toBe('alert(1) test');
    });

    it('enforces max length', () => {
      const longStr = 'a'.repeat(600);
      const result = sanitizeActivityInput(longStr);
      expect(result.length).toBeLessThanOrEqual(500);
    });

    it('handles empty/null input', () => {
      expect(sanitizeActivityInput('')).toBe('');
      expect(sanitizeActivityInput(null)).toBe('');
    });
  });

  describe('sanitizeChatMessage', () => {
    it('sanitizes chat messages', () => {
      expect(sanitizeChatMessage('<script>xss</script> hello')).toBe('xss hello');
    });

    it('enforces chat message max length', () => {
      const longMsg = 'b'.repeat(3000);
      const result = sanitizeChatMessage(longMsg);
      expect(result.length).toBeLessThanOrEqual(2000);
    });
  });

  describe('sanitizeApiResponse', () => {
    it('strips HTML from API responses', () => {
      expect(sanitizeApiResponse('Here is a <b>tip</b>: reduce driving')).toBe('Here is a tip: reduce driving');
    });

    it('handles non-string input', () => {
      expect(sanitizeApiResponse(null)).toBe('');
    });
  });

  describe('isValidLog', () => {
    it('validates correct log objects', () => {
      expect(isValidLog({
        id: '1', date: '2025-01-01', category: 'Transport', activity: 'drove', co2: 2.1,
      })).toBe(true);
    });

    it('rejects logs with missing fields', () => {
      expect(isValidLog({ id: '1' })).toBe(false);
      expect(isValidLog(null)).toBe(false);
      expect(isValidLog({})).toBe(false);
    });

    it('rejects logs with NaN co2', () => {
      expect(isValidLog({
        id: '1', date: '2025-01-01', category: 'Food', activity: 'ate', co2: NaN,
      })).toBe(false);
    });

    it('rejects logs with negative co2', () => {
      expect(isValidLog({
        id: '1', date: '2025-01-01', category: 'Food', activity: 'ate', co2: -1,
      })).toBe(false);
    });
  });

  describe('validateLogs', () => {
    it('filters out invalid logs', () => {
      const logs = [
        { id: '1', date: '2025-01-01', category: 'Transport', activity: 'drove', co2: 2.1 },
        { id: '2', date: null, category: 'Food', activity: 'ate', co2: 1.0 },
        null,
        'invalid',
      ];
      const valid = validateLogs(logs);
      expect(valid).toHaveLength(1);
      expect(valid[0].id).toBe('1');
    });

    it('returns empty array for non-array input', () => {
      expect(validateLogs(null)).toEqual([]);
      expect(validateLogs('string')).toEqual([]);
    });
  });
});
