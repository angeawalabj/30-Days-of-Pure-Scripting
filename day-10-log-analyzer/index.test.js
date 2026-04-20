'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

const {
  LOG_PATTERNS,
  detectPattern,
  parseLine,
  validateFile,
  analyze,
  search,
  generateReport,
} = require('./index');

// ─────────────────────────────────────────────────────────────
// LOG_PATTERNS
// ─────────────────────────────────────────────────────────────
describe('LOG_PATTERNS', () => {
  test('contient GENERIC pattern', () => {
    expect(LOG_PATTERNS.GENERIC).toBeInstanceOf(RegExp);
  });

  test('contient APACHE pattern', () => {
    expect(LOG_PATTERNS.APACHE).toBeInstanceOf(RegExp);
  });

  test('contient NGINX pattern', () => {
    expect(LOG_PATTERNS.NGINX).toBeInstanceOf(RegExp);
  });
});

// ─────────────────────────────────────────────────────────────
// detectPattern()
// ─────────────────────────────────────────────────────────────
describe('detectPattern()', () => {
  test('détecte GENERIC pattern', () => {
    const line = '[2025-02-27T10:00:00Z] [INFO] Application started';
    expect(detectPattern(line)).toBe(LOG_PATTERNS.GENERIC);
  });

  test('détecte APACHE pattern', () => {
    const line = '192.168.1.1 - - [27/Feb/2025:10:00:00 +0000] "GET /index.html HTTP/1.1" 200 1234';
    expect(detectPattern(line)).toBe(LOG_PATTERNS.APACHE);
  });

  test('retourne null pour ligne invalide', () => {
    const line = 'Invalid log format';
    expect(detectPattern(line)).toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────
// parseLine()
// ─────────────────────────────────────────────────────────────
describe('parseLine()', () => {
  test('parse log GENERIC', () => {
    const line = '[2025-02-27T10:00:00Z] [ERROR] Something went wrong';
    const parsed = parseLine(line, LOG_PATTERNS.GENERIC);
    
    expect(parsed).not.toBeNull();
    expect(parsed.timestamp).toBe('2025-02-27T10:00:00Z');
    expect(parsed.level).toBe('ERROR');
    expect(parsed.message).toBe('Something went wrong');
    expect(parsed.raw).toBe(line);
  });

  test('parse log APACHE', () => {
    const line = '192.168.1.1 - - [27/Feb/2025:10:00:00 +0000] "GET /index.html HTTP/1.1" 200 1234';
    const parsed = parseLine(line, LOG_PATTERNS.APACHE);
    
    expect(parsed).not.toBeNull();
    expect(parsed.ip).toBe('192.168.1.1');
    expect(parsed.method).toBe('GET');
    expect(parsed.path).toBe('/index.html');
    expect(parsed.status).toBe(200);
    expect(parsed.size).toBe(1234);
  });

  test('retourne null si pas de match', () => {
    const line = 'Invalid format';
    const parsed = parseLine(line, LOG_PATTERNS.GENERIC);
    expect(parsed).toBeNull();
  });

  test('parse différents niveaux de log', () => {
    const levels = ['INFO', 'WARN', 'ERROR', 'DEBUG'];
    
    levels.forEach(level => {
      const line = `[2025-02-27T10:00:00Z] [${level}] Test message`;
      const parsed = parseLine(line, LOG_PATTERNS.GENERIC);
      expect(parsed.level).toBe(level);
    });
  });

  test('parse différents status codes', () => {
    const statuses = [200, 301, 404, 500];
    
    statuses.forEach(status => {
      const line = `192.168.1.1 - - [27/Feb/2025:10:00:00 +0000] "GET /test HTTP/1.1" ${status} 100`;
      const parsed = parseLine(line, LOG_PATTERNS.APACHE);
      expect(parsed.status).toBe(status);
    });
  });
});

// ─────────────────────────────────────────────────────────────
// validateFile()
// ─────────────────────────────────────────────────────────────
describe('validateFile()', () => {
  const testFile = path.join(os.tmpdir(), 'test-log.txt');

  beforeEach(() => {
    fs.writeFileSync(testFile, 'test content');
  });

  afterEach(() => {
    if (fs.existsSync(testFile)) {
      fs.unlinkSync(testFile);
    }
  });

  test('accepte fichier valide', () => {
    expect(() => validateFile(testFile)).not.toThrow();
  });

  test('rejette si non-string', () => {
    expect(() => validateFile(123)).toThrow(TypeError);
    expect(() => validateFile(null)).toThrow(TypeError);
  });

  test('rejette si fichier inexistant', () => {
    expect(() => validateFile('/fake/path.txt')).toThrow('does not exist');
  });

  test('rejette si path est dossier', () => {
    const dir = os.tmpdir();
    expect(() => validateFile(dir)).toThrow('not a file');
  });
});

// ─────────────────────────────────────────────────────────────
// analyze()
// ─────────────────────────────────────────────────────────────
describe('analyze()', () => {
  const testFile = path.join(os.tmpdir(), 'test-analyze.log');

  beforeEach(() => {
    const logs = [
      '[2025-02-27T10:00:00Z] [INFO] Application started',
      '[2025-02-27T10:01:00Z] [ERROR] Database connection failed',
      '[2025-02-27T10:02:00Z] [WARN] High memory usage',
      '[2025-02-27T10:03:00Z] [INFO] Request processed',
      '[2025-02-27T10:04:00Z] [ERROR] File not found',
    ].join('\n');
    fs.writeFileSync(testFile, logs);
  });

  afterEach(() => {
    if (fs.existsSync(testFile)) {
      fs.unlinkSync(testFile);
    }
  });

  test('analyse fichier complet', async () => {
    const stats = await analyze(testFile);
    
    expect(stats.totalLines).toBe(5);
    expect(stats.parsedLines).toBeGreaterThan(0);
    expect(stats.levels.INFO).toBe(2);
    expect(stats.levels.ERROR).toBe(2);
    expect(stats.levels.WARN).toBe(1);
  });

  test('filtre par niveau ERROR', async () => {
    const stats = await analyze(testFile, { filterLevel: 'ERROR' });
    
    expect(stats.levels.ERROR).toBe(2);
    expect(stats.errorMessages.length).toBe(2);
  });

  test('limite nombre de lignes', async () => {
    const stats = await analyze(testFile, { maxLines: 2 });
    
    expect(stats.totalLines).toBe(2);
  });

  test('collecte erreurs', async () => {
    const stats = await analyze(testFile);
    
    expect(stats.errorMessages.length).toBe(2);
    expect(stats.errorMessages[0].message).toContain('Database');
  });

  test('collecte warnings', async () => {
    const stats = await analyze(testFile);
    
    expect(stats.warnings.length).toBe(1);
    expect(stats.warnings[0].message).toContain('memory');
  });

  test('calcule time range', async () => {
    const stats = await analyze(testFile);
    
    expect(stats.timeRange.start).toBeDefined();
    expect(stats.timeRange.end).toBeDefined();
  });
});

describe('analyze() - HTTP logs', () => {
  const testFile = path.join(os.tmpdir(), 'test-http.log');

  beforeEach(() => {
    const logs = [
      '192.168.1.1 - - [27/Feb/2025:10:00:00 +0000] "GET /index.html HTTP/1.1" 200 1234',
      '192.168.1.2 - - [27/Feb/2025:10:01:00 +0000] "POST /api/data HTTP/1.1" 201 567',
      '192.168.1.1 - - [27/Feb/2025:10:02:00 +0000] "GET /missing HTTP/1.1" 404 89',
      '192.168.1.3 - - [27/Feb/2025:10:03:00 +0000] "GET /error HTTP/1.1" 500 234',
    ].join('\n');
    fs.writeFileSync(testFile, logs);
  });

  afterEach(() => {
    if (fs.existsSync(testFile)) {
      fs.unlinkSync(testFile);
    }
  });

  test('compte status codes', async () => {
    const stats = await analyze(testFile);
    
    expect(stats.statusCodes[200]).toBe(1);
    expect(stats.statusCodes[201]).toBe(1);
    expect(stats.statusCodes[404]).toBe(1);
    expect(stats.statusCodes[500]).toBe(1);
  });

  test('compte IPs', async () => {
    const stats = await analyze(testFile);
    
    expect(stats.ips['192.168.1.1']).toBe(2);
    expect(stats.ips['192.168.1.2']).toBe(1);
    expect(stats.ips['192.168.1.3']).toBe(1);
  });

  test('compte paths', async () => {
    const stats = await analyze(testFile);
    
    expect(stats.paths['/index.html']).toBe(1);
    expect(stats.paths['/api/data']).toBe(1);
  });
});

// ─────────────────────────────────────────────────────────────
// search()
// ─────────────────────────────────────────────────────────────
describe('search()', () => {
  const testFile = path.join(os.tmpdir(), 'test-search.log');

  beforeEach(() => {
    const logs = [
      'Line 1: ERROR occurred in module A',
      'Line 2: Success message',
      'Line 3: Another ERROR in module B',
      'Line 4: Warning about performance',
      'Line 5: error in lowercase',
    ].join('\n');
    fs.writeFileSync(testFile, logs);
  });

  afterEach(() => {
    if (fs.existsSync(testFile)) {
      fs.unlinkSync(testFile);
    }
  });

  test('trouve occurrences case-insensitive', async () => {
    const results = await search(testFile, 'error');
    
    expect(results.length).toBe(3); // ERROR + ERROR + error
  });

  test('trouve occurrences case-sensitive', async () => {
    const results = await search(testFile, 'ERROR', { caseSensitive: true });
    
    expect(results.length).toBe(2); // Seulement ERROR majuscule
  });

  test('limite résultats', async () => {
    const results = await search(testFile, 'error', { maxResults: 1 });
    
    expect(results.length).toBe(1);
  });

  test('retourne line numbers', async () => {
    const results = await search(testFile, 'ERROR', { caseSensitive: true });
    
    expect(results[0].lineNumber).toBe(1);
    expect(results[1].lineNumber).toBe(3);
  });

  test('retourne lignes complètes', async () => {
    const results = await search(testFile, 'module A');
    
    expect(results[0].line).toContain('ERROR occurred in module A');
  });

  test('retourne vide si aucun match', async () => {
    const results = await search(testFile, 'NOTFOUND');
    
    expect(results.length).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────
// generateReport()
// ─────────────────────────────────────────────────────────────
describe('generateReport()', () => {
  test('génère rapport avec stats basiques', () => {
    const stats = {
      totalLines: 100,
      parsedLines: 95,
      errors: 5,
      levels: { INFO: 50, ERROR: 10, WARN: 35 },
      statusCodes: {},
      ips: {},
      paths: {},
      timeRange: { start: '2025-02-27T10:00:00Z', end: '2025-02-27T11:00:00Z' },
      errorMessages: [],
      warnings: [],
    };

    const report = generateReport(stats);

    expect(report.summary.totalLines).toBe(100);
    expect(report.summary.parsedLines).toBe(95);
    expect(report.summary.parseRate).toBe('95.0%');
  });

  test('calcule distribution HTTP', () => {
    const stats = {
      totalLines: 100,
      parsedLines: 100,
      errors: 0,
      levels: {},
      statusCodes: { 200: 70, 301: 10, 404: 15, 500: 5 },
      ips: {},
      paths: {},
      timeRange: {},
      errorMessages: [],
      warnings: [],
    };

    const report = generateReport(stats);
    
    expect(report.http.statusDistribution['2xx']).toBe(70);
    expect(report.http.statusDistribution['3xx']).toBe(10);
    expect(report.http.statusDistribution['4xx']).toBe(15);
    expect(report.http.statusDistribution['5xx']).toBe(5);
  });

  test('calcule error rate', () => {
    const stats = {
      totalLines: 100,
      parsedLines: 100,
      errors: 0,
      levels: {},
      statusCodes: { 200: 80, 404: 10, 500: 10 },
      ips: {},
      paths: {},
      timeRange: {},
      errorMessages: [],
      warnings: [],
    };

    const report = generateReport(stats);
    
    expect(report.http.errorRate).toBe('20.0%'); // 20/100
  });

  test('retourne top IPs', () => {
    const stats = {
      totalLines: 100,
      parsedLines: 100,
      errors: 0,
      levels: {},
      statusCodes: {},
      ips: {
        '192.168.1.1': 50,
        '192.168.1.2': 30,
        '192.168.1.3': 20,
      },
      paths: {},
      timeRange: {},
      errorMessages: [],
      warnings: [],
    };

    const report = generateReport(stats);
    
    expect(report.http.topIPs.length).toBeGreaterThan(0);
    expect(report.http.topIPs[0]['192.168.1.1']).toBe(50);
  });

  test('inclut alerts', () => {
    const stats = {
      totalLines: 100,
      parsedLines: 100,
      errors: 0,
      levels: {},
      statusCodes: {},
      ips: {},
      paths: {},
      timeRange: {},
      errorMessages: [
        { timestamp: '10:00', message: 'Error 1' },
        { timestamp: '10:01', message: 'Error 2' },
      ],
      warnings: [
        { timestamp: '10:05', message: 'Warning 1' },
      ],
    };

    const report = generateReport(stats);
    
    expect(report.alerts.errorCount).toBe(2);
    expect(report.alerts.warningCount).toBe(1);
    expect(report.alerts.recentErrors.length).toBe(2);
  });
});