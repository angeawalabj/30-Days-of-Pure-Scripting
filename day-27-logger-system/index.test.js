'use strict';

const fs = require('fs');
const { Logger, LogEntry, ConsoleTransport, FileTransport, LogLevels } = require('./index');

describe('LogEntry', () => {
  test('creates log entry', () => {
    const entry = new LogEntry('INFO', 'Test message', { user: 'alice' });
    
    expect(entry.level).toBe('INFO');
    expect(entry.message).toBe('Test message');
    expect(entry.metadata.user).toBe('alice');
  });

  test('toString formats correctly', () => {
    const entry = new LogEntry('ERROR', 'Error occurred');
    const str = entry.toString();
    
    expect(str).toContain('[ERROR]');
    expect(str).toContain('Error occurred');
  });

  test('toJSON formats correctly', () => {
    const entry = new LogEntry('WARN', 'Warning', { code: 123 });
    const json = entry.toJSON();
    
    expect(json.level).toBe('WARN');
    expect(json.message).toBe('Warning');
    expect(json.metadata.code).toBe(123);
  });
});

describe('ConsoleTransport', () => {
  test('creates console transport', () => {
    const transport = new ConsoleTransport({ level: 'INFO' });
    
    expect(transport.level).toBe('INFO');
    expect(transport.colorize).toBe(true);
  });

  test('shouldLog respects level', () => {
    const transport = new ConsoleTransport({ level: 'WARN' });
    
    expect(transport.shouldLog('ERROR')).toBe(true);
    expect(transport.shouldLog('WARN')).toBe(true);
    expect(transport.shouldLog('INFO')).toBe(false);
    expect(transport.shouldLog('DEBUG')).toBe(false);
  });
});

describe('FileTransport', () => {
  const testFile = './test-logs/test.log';

  afterEach(() => {
    // Cleanup
    if (fs.existsSync(testFile)) {
      fs.unlinkSync(testFile);
    }
    if (fs.existsSync('./test-logs')) {
      fs.rmdirSync('./test-logs', { recursive: true });
    }
  });

  test('creates file transport', () => {
    const transport = new FileTransport({
      filename: testFile,
      level: 'INFO'
    });
    
    expect(transport.filename).toBe(testFile);
    expect(transport.level).toBe('INFO');
  });

  test('writes log to file', () => {
    const transport = new FileTransport({ filename: testFile });
    const entry = new LogEntry('INFO', 'Test log');
    
    transport.log(entry);
    
    expect(fs.existsSync(testFile)).toBe(true);
    const content = fs.readFileSync(testFile, 'utf8');
    expect(content).toContain('Test log');
  });

  test('rotation creates new files', () => {
    const transport = new FileTransport({
      filename: testFile,
      maxSize: 100, // Small size for testing
      maxFiles: 2
    });

    // Write enough to trigger rotation
    for (let i = 0; i < 10; i++) {
      const entry = new LogEntry('INFO', 'Long message '.repeat(10));
      transport.log(entry);
    }

    const files = transport.getLogFiles();
    expect(files.length).toBeGreaterThan(1);
  });
});

describe('Logger', () => {
  test('creates logger', () => {
    const logger = new Logger();
    
    expect(logger.transports).toHaveLength(1);
    expect(logger.level).toBe('INFO');
  });

  test('logs at different levels', () => {
    const logs = [];
    const mockTransport = {
      level: 'TRACE',
      shouldLog: () => true,
      log: (entry) => logs.push(entry)
    };

    const logger = new Logger({ transports: [mockTransport] });

    logger.error('error');
    logger.warn('warn');
    logger.info('info');
    logger.debug('debug');

    expect(logs).toHaveLength(4);
    expect(logs[0].level).toBe('ERROR');
    expect(logs[1].level).toBe('WARN');
    expect(logs[2].level).toBe('INFO');
    expect(logs[3].level).toBe('DEBUG');
  });

  test('child logger inherits metadata', () => {
    const logs = [];
    const mockTransport = {
      level: 'INFO',
      shouldLog: () => true,
      log: (entry) => logs.push(entry)
    };

    const parent = new Logger({
      transports: [mockTransport],
      metadata: { service: 'api' }
    });

    const child = parent.child({ request: 'req-123' });

    child.info('Test');

    expect(logs[0].metadata.service).toBe('api');
    expect(logs[0].metadata.request).toBe('req-123');
  });
});

describe('LogLevels', () => {
  test('has correct priority', () => {
    expect(LogLevels.ERROR).toBeLessThan(LogLevels.WARN);
    expect(LogLevels.WARN).toBeLessThan(LogLevels.INFO);
    expect(LogLevels.INFO).toBeLessThan(LogLevels.DEBUG);
  });
});
