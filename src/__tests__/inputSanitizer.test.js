import { describe, it, expect } from 'vitest';
import {
  stripHtmlTags,
  removeDangerousProtocols,
  encodeHtmlEntities,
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

    it('handles nested HTML tags', () => {
      expect(stripHtmlTags('<div><span>nested</span></div>')).toBe('nested');
    });

    it('handles self-closing tags', () => {
      expect(stripHtmlTags('<br/>text<hr/>')).toBe('text');
    });
  });

  describe('removeDangerousProtocols', () => {
    it('removes javascript: protocol', () => {
      expect(removeDangerousProtocols('javascript:alert(1)')).toBe('alert(1)');
    });

    it('removes data: protocol', () => {
      expect(removeDangerousProtocols('data:text/html,<script>alert(1)</script>')).toBe('text/html,<script>alert(1)</script>');
    });

    it('removes vbscript: protocol', () => {
      expect(removeDangerousProtocols('vbscript:malicious')).toBe('malicious');
    });

    it('is case-insensitive', () => {
      expect(removeDangerousProtocols('JAVASCRIPT:evil()')).toBe('evil()');
      expect(removeDangerousProtocols('JavaScript:mixed()')).toBe('mixed()');
    });

    it('handles whitespace between protocol and colon', () => {
      expect(removeDangerousProtocols('javascript :alert(1)')).toBe('alert(1)');
    });

    it('leaves safe text unchanged', () => {
      expect(removeDangerousProtocols('drove 10km to work')).toBe('drove 10km to work');
    });

    it('handles non-string input', () => {
      expect(removeDangerousProtocols(null)).toBe('');
      expect(removeDangerousProtocols(undefined)).toBe('');
    });
  });

  describe('encodeHtmlEntities', () => {
    it('encodes ampersand', () => {
      expect(encodeHtmlEntities('a & b')).toBe('a &amp; b');
    });

    it('encodes angle brackets', () => {
      expect(encodeHtmlEntities('<script>')).toBe('&lt;script&gt;');
    });

    it('encodes quotes', () => {
      expect(encodeHtmlEntities('"hello" \'world\'')).toBe('&quot;hello&quot; &#x27;world&#x27;');
    });

    it('handles non-string input', () => {
      expect(encodeHtmlEntities(null)).toBe('');
      expect(encodeHtmlEntities(123)).toBe('');
    });

    it('leaves safe text unchanged', () => {
      expect(encodeHtmlEntities('drove 15km')).toBe('drove 15km');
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

    it('handles invalid maxLength', () => {
      expect(enforceMaxLength('hello', -1)).toBe('hello');
      expect(enforceMaxLength('hello', NaN)).toBe('hello');
    });

    it('handles zero maxLength', () => {
      expect(enforceMaxLength('hello', 0)).toBe('');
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

    it('handles combined XSS attack vectors', () => {
      const attack = '<script>javascript:alert(1)</script>';
      const result = sanitizeActivityInput(attack);
      expect(result).not.toContain('<script>');
      expect(result).not.toContain('javascript:');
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

    it('handles empty input', () => {
      expect(sanitizeChatMessage('')).toBe('');
    });

    it('handles non-string input', () => {
      expect(sanitizeChatMessage(null)).toBe('');
      expect(sanitizeChatMessage(undefined)).toBe('');
      expect(sanitizeChatMessage(123)).toBe('');
    });
  });

  describe('sanitizeApiResponse', () => {
    it('strips HTML from API responses', () => {
      expect(sanitizeApiResponse('Here is a <b>tip</b>: reduce driving')).toBe('Here is a tip: reduce driving');
    });

    it('strips dangerous protocols from API responses', () => {
      expect(sanitizeApiResponse('click javascript:alert(1)')).toBe('click alert(1)');
    });

    it('handles non-string input', () => {
      expect(sanitizeApiResponse(null)).toBe('');
      expect(sanitizeApiResponse(undefined)).toBe('');
    });

    it('handles response with nested HTML', () => {
      expect(sanitizeApiResponse('<div><p>clean text</p></div>')).toBe('clean text');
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

    it('rejects logs with Infinity co2', () => {
      expect(isValidLog({
        id: '1', date: '2025-01-01', category: 'Food', activity: 'ate', co2: Infinity,
      })).toBe(false);
    });

    it('rejects logs with empty id', () => {
      expect(isValidLog({
        id: '', date: '2025-01-01', category: 'Transport', activity: 'drove', co2: 2.1,
      })).toBe(false);
    });

    it('rejects logs with empty category', () => {
      expect(isValidLog({
        id: '1', date: '2025-01-01', category: '', activity: 'drove', co2: 2.1,
      })).toBe(false);
    });

    it('rejects logs with invalid date format', () => {
      expect(isValidLog({
        id: '1', date: 'Jan 1 2025', category: 'Transport', activity: 'drove', co2: 2.1,
      })).toBe(false);
      expect(isValidLog({
        id: '1', date: '01/01/2025', category: 'Transport', activity: 'drove', co2: 2.1,
      })).toBe(false);
    });

    it('accepts logs with zero co2', () => {
      expect(isValidLog({
        id: '1', date: '2025-01-01', category: 'Transport', activity: 'walked', co2: 0,
      })).toBe(true);
    });

    it('rejects arrays', () => {
      expect(isValidLog([])).toBe(false);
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
      expect(validateLogs(undefined)).toEqual([]);
    });

    it('returns empty array for array of all invalid logs', () => {
      const logs = [null, undefined, 'string', { id: 1 }];
      expect(validateLogs(logs)).toEqual([]);
    });

    it('preserves valid logs in order', () => {
      const logs = [
        { id: '1', date: '2025-01-01', category: 'Transport', activity: 'drove', co2: 2.1 },
        { id: '2', date: '2025-01-02', category: 'Food', activity: 'ate', co2: 1.5 },
      ];
      const valid = validateLogs(logs);
      expect(valid).toHaveLength(2);
      expect(valid[0].id).toBe('1');
      expect(valid[1].id).toBe('2');
    });
  });
});
