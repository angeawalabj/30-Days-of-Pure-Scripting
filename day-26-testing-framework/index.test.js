'use strict';

const { expect, describe, test, TestRunner, beforeEach, afterEach } = require('./index');

describe('Matchers', () => {
  test('toBe works', () => {
    expect(5).toBe(5);
    expect('hello').toBe('hello');
  });

  test('toEqual works for objects', () => {
    expect({ a: 1 }).toEqual({ a: 1 });
    expect([1, 2, 3]).toEqual([1, 2, 3]);
  });

  test('toBeTruthy works', () => {
    expect(true).toBeTruthy();
    expect(1).toBeTruthy();
    expect('text').toBeTruthy();
  });

  test('toBeFalsy works', () => {
    expect(false).toBeFalsy();
    expect(0).toBeFalsy();
    expect('').toBeFalsy();
  });

  test('not modifier works', () => {
    expect(5).not.toBe(10);
    expect('hello').not.toBe('world');
  });

  test('toBeGreaterThan works', () => {
    expect(10).toBeGreaterThan(5);
    expect(100).toBeGreaterThan(99);
  });

  test('toBeLessThan works', () => {
    expect(5).toBeLessThan(10);
    expect(0).toBeLessThan(1);
  });

  test('toContain works for arrays', () => {
    expect([1, 2, 3]).toContain(2);
    expect(['a', 'b', 'c']).toContain('b');
  });

  test('toContain works for strings', () => {
    expect('hello world').toContain('world');
    expect('testing').toContain('test');
  });

  test('toHaveLength works', () => {
    expect([1, 2, 3]).toHaveLength(3);
    expect('hello').toHaveLength(5);
  });

  test('toThrow works', () => {
    expect(() => {
      throw new Error('test error');
    }).toThrow();
  });

  test('toThrow with message works', () => {
    expect(() => {
      throw new Error('specific error');
    }).toThrow('specific');
  });
});

describe('Hooks', () => {
  let counter = 0;

  beforeEach(() => {
    counter = 0;
  });

  afterEach(() => {
    counter = 0;
  });

  test('beforeEach runs before test', () => {
    expect(counter).toBe(0);
    counter = 5;
  });

  test('afterEach resets state', () => {
    expect(counter).toBe(0);
  });
});

describe('TestRunner', () => {
  test('creates test runner', () => {
    const runner = new TestRunner();
    expect(runner.suites).toEqual([]);
  });

  test('describe adds suite', () => {
    const runner = new TestRunner();
    runner.describe('Test Suite', () => {
      runner.test('test 1', () => {});
    });
    expect(runner.suites).toHaveLength(1);
  });
});
