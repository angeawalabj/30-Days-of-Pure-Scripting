'use strict';

const { DevOpsDashboard } = require('./index');

describe('DevOps Dashboard', () => {
  let dashboard;

  beforeEach(() => {
    dashboard = new DevOpsDashboard();
  });

  test('initializes correctly', () => {
    expect(dashboard.config.app.name).toBe('DevOps Dashboard');
    expect(dashboard.logger).toBeDefined();
    expect(dashboard.cache).toBeDefined();
  });

  test('cache system works', () => {
    dashboard.cache.set('test', 'value');
    expect(dashboard.cache.get('test')).toBe('value');
  });

  test('validates data', () => {
    const data = { name: 'Test', age: 25 };
    const schema = {
      name: { type: 'string', required: true },
      age: { type: 'number', required: true }
    };

    expect(() => {
      dashboard.validateInput(data, schema);
    }).not.toThrow();
  });

  test('generates secure password', () => {
    const password = dashboard.generateSecurePassword(16);
    expect(password).toHaveLength(16);
  });

  test('detects palindromes', () => {
    expect(dashboard.isPalindrome('racecar')).toBe(true);
    expect(dashboard.isPalindrome('hello')).toBe(false);
  });

  test('analyzes sentiment', () => {
    const result = dashboard.analyzeSentiment('This is great!');
    expect(result.sentiment).toBe('positive');
  });

  test('compresses with RLE', () => {
    expect(dashboard.compressRLE('aaabbc')).toBe('3a2b1c');
  });

  test('sorts data', () => {
    const data = [{ score: 3 }, { score: 1 }, { score: 2 }];
    const sorted = dashboard.sortData(data, 'score');
    expect(sorted[0].score).toBe(1);
    expect(sorted[2].score).toBe(3);
  });

  test('gets system metrics', () => {
    const metrics = dashboard.getSystemMetrics();
    expect(metrics.memory).toBeDefined();
    expect(metrics.uptime).toBeGreaterThan(0);
  });

  test('tracks statistics', () => {
    const stats = dashboard.getStats();
    expect(stats.totalRequests).toBeDefined();
    expect(stats.cacheHitRate).toBeDefined();
  });
});
