'use strict';

/**
 * ============================================================
 * DAY 26 — Testing Framework (Assertions + Reporters)
 * ============================================================
 * Algorithme  : Test runner with assertions and matchers
 * Complexité  : O(n) où n = nombre de tests
 * Author      : 30 Days of Scripting Challenge
 * ============================================================
 */

// ─── Assertion Error ─────────────────────────────────────────

class AssertionError extends Error {
  constructor(message, expected, actual) {
    super(message);
    this.name = 'AssertionError';
    this.expected = expected;
    this.actual = actual;
  }
}

// ─── Matchers (Assertions) ───────────────────────────────────

class Matchers {
  constructor(actual) {
    this.actual = actual;
    this.isNot = false;
  }

  get not() {
    this.isNot = !this.isNot;
    return this;
  }

  _assert(condition, message, expected) {
    const passed = this.isNot ? !condition : condition;
    
    if (!passed) {
      const prefix = this.isNot ? 'Expected NOT' : 'Expected';
      throw new AssertionError(
        `${prefix} ${message}`,
        expected,
        this.actual
      );
    }
  }

  toBe(expected) {
    this._assert(
      this.actual === expected,
      `to be ${JSON.stringify(expected)}, got ${JSON.stringify(this.actual)}`,
      expected
    );
  }

  toEqual(expected) {
    this._assert(
      JSON.stringify(this.actual) === JSON.stringify(expected),
      `to equal ${JSON.stringify(expected)}, got ${JSON.stringify(this.actual)}`,
      expected
    );
  }

  toBeTruthy() {
    this._assert(
      !!this.actual,
      `to be truthy, got ${this.actual}`,
      true
    );
  }

  toBeFalsy() {
    this._assert(
      !this.actual,
      `to be falsy, got ${this.actual}`,
      false
    );
  }

  toBeNull() {
    this._assert(
      this.actual === null,
      `to be null, got ${this.actual}`,
      null
    );
  }

  toBeUndefined() {
    this._assert(
      this.actual === undefined,
      `to be undefined, got ${this.actual}`,
      undefined
    );
  }

  toBeGreaterThan(expected) {
    this._assert(
      this.actual > expected,
      `to be greater than ${expected}, got ${this.actual}`,
      expected
    );
  }

  toBeLessThan(expected) {
    this._assert(
      this.actual < expected,
      `to be less than ${expected}, got ${this.actual}`,
      expected
    );
  }

  toContain(expected) {
    const contains = Array.isArray(this.actual)
      ? this.actual.includes(expected)
      : String(this.actual).includes(expected);
    
    this._assert(
      contains,
      `to contain ${expected}`,
      expected
    );
  }

  toThrow(expectedError) {
    let thrown = false;
    let error = null;

    try {
      this.actual();
    } catch (e) {
      thrown = true;
      error = e;
    }

    this._assert(
      thrown,
      'to throw an error',
      'Error'
    );

    if (expectedError && error) {
      const matches = expectedError instanceof RegExp
        ? expectedError.test(error.message)
        : error.message.includes(expectedError);
      
      if (!matches) {
        throw new AssertionError(
          `Expected error message to match ${expectedError}, got: ${error.message}`,
          expectedError,
          error.message
        );
      }
    }
  }

  toHaveLength(expected) {
    this._assert(
      this.actual.length === expected,
      `to have length ${expected}, got ${this.actual.length}`,
      expected
    );
  }

  toBeInstanceOf(expected) {
    this._assert(
      this.actual instanceof expected,
      `to be instance of ${expected.name}`,
      expected.name
    );
  }
}

// ─── Expect Function ─────────────────────────────────────────

function expect(actual) {
  return new Matchers(actual);
}

// ─── Test Suite ──────────────────────────────────────────────

class TestSuite {
  constructor(name) {
    this.name = name;
    this.tests = [];
    this.beforeEachHooks = [];
    this.afterEachHooks = [];
    this.beforeAllHooks = [];
    this.afterAllHooks = [];
  }

  addTest(name, fn) {
    this.tests.push({ name, fn, skip: false, only: false });
  }

  addSkipTest(name, fn) {
    this.tests.push({ name, fn, skip: true, only: false });
  }

  addOnlyTest(name, fn) {
    this.tests.push({ name, fn, skip: false, only: true });
  }

  beforeEach(fn) {
    this.beforeEachHooks.push(fn);
  }

  afterEach(fn) {
    this.afterEachHooks.push(fn);
  }

  beforeAll(fn) {
    this.beforeAllHooks.push(fn);
  }

  afterAll(fn) {
    this.afterAllHooks.push(fn);
  }

  async run() {
    const results = {
      suite: this.name,
      passed: 0,
      failed: 0,
      skipped: 0,
      tests: []
    };

    // Check if only-mode
    const hasOnly = this.tests.some(t => t.only);
    const testsToRun = hasOnly
      ? this.tests.filter(t => t.only)
      : this.tests.filter(t => !t.skip);

    // Run beforeAll hooks
    for (const hook of this.beforeAllHooks) {
      await hook();
    }

    // Run tests
    for (const test of this.tests) {
      if (test.skip || (hasOnly && !test.only)) {
        results.skipped++;
        results.tests.push({
          name: test.name,
          status: 'skipped'
        });
        continue;
      }

      const testResult = {
        name: test.name,
        status: 'passed',
        duration: 0,
        error: null
      };

      const startTime = Date.now();

      try {
        // Run beforeEach hooks
        for (const hook of this.beforeEachHooks) {
          await hook();
        }

        // Run test
        await test.fn();

        // Run afterEach hooks
        for (const hook of this.afterEachHooks) {
          await hook();
        }

        results.passed++;
        testResult.status = 'passed';
      } catch (error) {
        results.failed++;
        testResult.status = 'failed';
        testResult.error = {
          message: error.message,
          stack: error.stack,
          expected: error.expected,
          actual: error.actual
        };
      }

      testResult.duration = Date.now() - startTime;
      results.tests.push(testResult);
    }

    // Run afterAll hooks
    for (const hook of this.afterAllHooks) {
      await hook();
    }

    return results;
  }
}

// ─── Test Runner ─────────────────────────────────────────────

class TestRunner {
  constructor() {
    this.suites = [];
    this.currentSuite = null;
  }

  describe(name, fn) {
    const suite = new TestSuite(name);
    this.suites.push(suite);
    
    const previousSuite = this.currentSuite;
    this.currentSuite = suite;
    
    fn();
    
    this.currentSuite = previousSuite;
  }

  test(name, fn) {
    if (!this.currentSuite) {
      throw new Error('test() must be called inside describe()');
    }
    this.currentSuite.addTest(name, fn);
  }

  it(name, fn) {
    this.test(name, fn);
  }

  skip(name, fn) {
    if (!this.currentSuite) {
      throw new Error('skip() must be called inside describe()');
    }
    this.currentSuite.addSkipTest(name, fn);
  }

  only(name, fn) {
    if (!this.currentSuite) {
      throw new Error('only() must be called inside describe()');
    }
    this.currentSuite.addOnlyTest(name, fn);
  }

  beforeEach(fn) {
    if (!this.currentSuite) {
      throw new Error('beforeEach() must be called inside describe()');
    }
    this.currentSuite.beforeEach(fn);
  }

  afterEach(fn) {
    if (!this.currentSuite) {
      throw new Error('afterEach() must be called inside describe()');
    }
    this.currentSuite.afterEach(fn);
  }

  beforeAll(fn) {
    if (!this.currentSuite) {
      throw new Error('beforeAll() must be called inside describe()');
    }
    this.currentSuite.beforeAll(fn);
  }

  afterAll(fn) {
    if (!this.currentSuite) {
      throw new Error('afterAll() must be called inside describe()');
    }
    this.currentSuite.afterAll(fn);
  }

  async run() {
    const results = {
      suites: [],
      totalPassed: 0,
      totalFailed: 0,
      totalSkipped: 0,
      duration: 0
    };

    const startTime = Date.now();

    for (const suite of this.suites) {
      const suiteResult = await suite.run();
      results.suites.push(suiteResult);
      results.totalPassed += suiteResult.passed;
      results.totalFailed += suiteResult.failed;
      results.totalSkipped += suiteResult.skipped;
    }

    results.duration = Date.now() - startTime;

    return results;
  }
}

// ─── Reporters ───────────────────────────────────────────────

class ConsoleReporter {
  report(results) {
    console.log('\n');
    
    for (const suite of results.suites) {
      console.log(`📦 ${suite.suite}`);
      
      for (const test of suite.tests) {
        if (test.status === 'passed') {
          console.log(`  ✅ ${test.name} (${test.duration}ms)`);
        } else if (test.status === 'failed') {
          console.log(`  ❌ ${test.name}`);
          console.log(`     ${test.error.message}`);
        } else if (test.status === 'skipped') {
          console.log(`  ⏭️  ${test.name} (skipped)`);
        }
      }
      
      console.log('');
    }

    const total = results.totalPassed + results.totalFailed + results.totalSkipped;
    
    console.log('📊 Summary:');
    console.log(`  Tests:    ${total}`);
    console.log(`  Passed:   ${results.totalPassed} ✅`);
    console.log(`  Failed:   ${results.totalFailed} ❌`);
    console.log(`  Skipped:  ${results.totalSkipped} ⏭️`);
    console.log(`  Duration: ${results.duration}ms`);
    console.log('');

    if (results.totalFailed > 0) {
      console.log('❌ Tests failed\n');
      process.exit(1);
    } else {
      console.log('✅ All tests passed\n');
    }
  }
}

class JSONReporter {
  report(results) {
    console.log(JSON.stringify(results, null, 2));
  }
}

// ─── Global Test Runner ──────────────────────────────────────

const globalRunner = new TestRunner();

const describe = globalRunner.describe.bind(globalRunner);
const test = globalRunner.test.bind(globalRunner);
const it = globalRunner.it.bind(globalRunner);
const beforeEach = globalRunner.beforeEach.bind(globalRunner);
const afterEach = globalRunner.afterEach.bind(globalRunner);
const beforeAll = globalRunner.beforeAll.bind(globalRunner);
const afterAll = globalRunner.afterAll.bind(globalRunner);

test.skip = globalRunner.skip.bind(globalRunner);
test.only = globalRunner.only.bind(globalRunner);

// ─── CLI Demo ────────────────────────────────────────────────

async function runCLI() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help') {
    console.log(`
Usage:
  node index.js demo

Examples:
  node index.js demo
    `);
    process.exit(0);
  }

  if (command === 'demo') {
    // Example tests
    describe('Math Operations', () => {
      test('addition works', () => {
        expect(2 + 2).toBe(4);
        expect(10 + 5).toBe(15);
      });

      test('subtraction works', () => {
        expect(10 - 5).toBe(5);
      });

      test('multiplication works', () => {
        expect(3 * 4).toBe(12);
      });
    });

    describe('String Operations', () => {
      test('concatenation works', () => {
        expect('hello' + ' ' + 'world').toBe('hello world');
      });

      test('length check', () => {
        expect('hello').toHaveLength(5);
      });

      test('contains substring', () => {
        expect('hello world').toContain('world');
      });
    });

    describe('Array Operations', () => {
      test('includes element', () => {
        expect([1, 2, 3]).toContain(2);
      });

      test('has correct length', () => {
        expect([1, 2, 3, 4]).toHaveLength(4);
      });
    });

    // Run tests
    const results = await globalRunner.run();
    
    // Report
    const reporter = new ConsoleReporter();
    reporter.report(results);
  }
}

// ─── Exports ─────────────────────────────────────────────────

module.exports = {
  TestRunner,
  TestSuite,
  Matchers,
  AssertionError,
  expect,
  describe,
  test,
  it,
  beforeEach,
  afterEach,
  beforeAll,
  afterAll,
  ConsoleReporter,
  JSONReporter,
};

// ─── Point d'entrée ──────────────────────────────────────────

if (require.main === module) {
  runCLI().catch(err => {
    console.error('Fatal error:', err.message);
    process.exit(1);
  });
}
