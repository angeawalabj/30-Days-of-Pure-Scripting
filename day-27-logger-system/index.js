'use strict';

const fs = require('fs');
const path = require('path');

/**
 * ============================================================
 * DAY 27 — Logger System (Levels + Rotation + Transports)
 * ============================================================
 * Algorithme  : Multi-level logging with rotation
 * Complexité  : O(1) pour log, O(n) pour rotation
 * Author      : 30 Days of Scripting Challenge
 * ============================================================
 */

// ─── Log Levels ──────────────────────────────────────────────

const LogLevels = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  HTTP: 3,
  DEBUG: 4,
  TRACE: 5,
};

const LogColors = {
  ERROR: '\x1b[31m', // Red
  WARN: '\x1b[33m',  // Yellow
  INFO: '\x1b[36m',  // Cyan
  HTTP: '\x1b[35m',  // Magenta
  DEBUG: '\x1b[32m', // Green
  TRACE: '\x1b[37m', // White
  RESET: '\x1b[0m',
};

// ─── Log Entry ───────────────────────────────────────────────

class LogEntry {
  constructor(level, message, metadata = {}) {
    this.level = level;
    this.message = message;
    this.metadata = metadata;
    this.timestamp = new Date();
    this.pid = process.pid;
  }

  toJSON() {
    return {
      timestamp: this.timestamp.toISOString(),
      level: this.level,
      message: this.message,
      metadata: this.metadata,
      pid: this.pid,
    };
  }

  toString(format = 'text') {
    if (format === 'json') {
      return JSON.stringify(this.toJSON());
    }

    const time = this.timestamp.toISOString();
    const meta = Object.keys(this.metadata).length > 0
      ? ' ' + JSON.stringify(this.metadata)
      : '';
    
    return `[${time}] [${this.level}] ${this.message}${meta}`;
  }

  toColorString() {
    const color = LogColors[this.level] || LogColors.RESET;
    const time = this.timestamp.toISOString();
    const meta = Object.keys(this.metadata).length > 0
      ? ' ' + JSON.stringify(this.metadata)
      : '';
    
    return `${color}[${time}] [${this.level}]${LogColors.RESET} ${this.message}${meta}`;
  }
}

// ─── Transports ──────────────────────────────────────────────

class Transport {
  constructor(options = {}) {
    this.level = options.level || 'INFO';
    this.format = options.format || 'text';
  }

  shouldLog(level) {
    return LogLevels[level] <= LogLevels[this.level];
  }

  log(entry) {
    throw new Error('log() must be implemented by subclass');
  }
}

class ConsoleTransport extends Transport {
  constructor(options = {}) {
    super(options);
    this.colorize = options.colorize !== false;
  }

  log(entry) {
    if (!this.shouldLog(entry.level)) return;

    const message = this.colorize
      ? entry.toColorString()
      : entry.toString(this.format);

    if (entry.level === 'ERROR' || entry.level === 'WARN') {
      console.error(message);
    } else {
      console.log(message);
    }
  }
}

class FileTransport extends Transport {
  constructor(options = {}) {
    super(options);
    this.filename = options.filename || 'app.log';
    this.maxSize = options.maxSize || 10 * 1024 * 1024; // 10MB
    this.maxFiles = options.maxFiles || 5;
    this.currentSize = 0;

    // Ensure directory exists
    const dir = path.dirname(this.filename);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Get current file size
    if (fs.existsSync(this.filename)) {
      this.currentSize = fs.statSync(this.filename).size;
    }
  }

  log(entry) {
    if (!this.shouldLog(entry.level)) return;

    const message = entry.toString(this.format) + '\n';
    const messageSize = Buffer.byteLength(message);

    // Check if rotation needed
    if (this.currentSize + messageSize > this.maxSize) {
      this.rotate();
    }

    // Append to file
    fs.appendFileSync(this.filename, message);
    this.currentSize += messageSize;
  }

  rotate() {
    // Rotate files: app.log.4 → app.log.5, ..., app.log → app.log.1
    for (let i = this.maxFiles - 1; i >= 1; i--) {
      const oldFile = `${this.filename}.${i}`;
      const newFile = `${this.filename}.${i + 1}`;

      if (fs.existsSync(oldFile)) {
        if (i === this.maxFiles - 1) {
          fs.unlinkSync(oldFile); // Delete oldest
        } else {
          fs.renameSync(oldFile, newFile);
        }
      }
    }

    // Rotate current file to .1
    if (fs.existsSync(this.filename)) {
      fs.renameSync(this.filename, `${this.filename}.1`);
    }

    this.currentSize = 0;
  }

  getLogFiles() {
    const files = [this.filename];
    
    for (let i = 1; i <= this.maxFiles; i++) {
      const file = `${this.filename}.${i}`;
      if (fs.existsSync(file)) {
        files.push(file);
      }
    }

    return files.map(file => ({
      path: file,
      size: fs.existsSync(file) ? fs.statSync(file).size : 0,
      exists: fs.existsSync(file),
    }));
  }
}

class RotatingFileTransport extends FileTransport {
  constructor(options = {}) {
    super(options);
    this.rotateInterval = options.rotateInterval || 'daily'; // daily, hourly
    this.lastRotation = Date.now();

    // Setup rotation timer
    if (this.rotateInterval === 'hourly') {
      this.rotateTimer = setInterval(() => this.checkTimeRotation(), 60000);
    } else if (this.rotateInterval === 'daily') {
      this.rotateTimer = setInterval(() => this.checkTimeRotation(), 3600000);
    }
  }

  checkTimeRotation() {
    const now = Date.now();
    const elapsed = now - this.lastRotation;

    let shouldRotate = false;
    
    if (this.rotateInterval === 'hourly' && elapsed >= 3600000) {
      shouldRotate = true;
    } else if (this.rotateInterval === 'daily' && elapsed >= 86400000) {
      shouldRotate = true;
    }

    if (shouldRotate) {
      this.rotate();
      this.lastRotation = now;
    }
  }

  destroy() {
    if (this.rotateTimer) {
      clearInterval(this.rotateTimer);
    }
  }
}

// ─── Logger ──────────────────────────────────────────────────

class Logger {
  constructor(options = {}) {
    this.transports = options.transports || [new ConsoleTransport()];
    this.level = options.level || 'INFO';
    this.defaultMetadata = options.metadata || {};
  }

  log(level, message, metadata = {}) {
    const entry = new LogEntry(
      level,
      message,
      { ...this.defaultMetadata, ...metadata }
    );

    for (const transport of this.transports) {
      try {
        transport.log(entry);
      } catch (err) {
        console.error('Transport error:', err.message);
      }
    }
  }

  error(message, metadata) {
    this.log('ERROR', message, metadata);
  }

  warn(message, metadata) {
    this.log('WARN', message, metadata);
  }

  info(message, metadata) {
    this.log('INFO', message, metadata);
  }

  http(message, metadata) {
    this.log('HTTP', message, metadata);
  }

  debug(message, metadata) {
    this.log('DEBUG', message, metadata);
  }

  trace(message, metadata) {
    this.log('TRACE', message, metadata);
  }

  addTransport(transport) {
    this.transports.push(transport);
  }

  removeTransport(transport) {
    const index = this.transports.indexOf(transport);
    if (index !== -1) {
      this.transports.splice(index, 1);
    }
  }

  setLevel(level) {
    this.level = level;
    this.transports.forEach(t => t.level = level);
  }

  child(metadata) {
    return new Logger({
      transports: this.transports,
      level: this.level,
      metadata: { ...this.defaultMetadata, ...metadata }
    });
  }
}

// ─── Global Logger ───────────────────────────────────────────

const defaultLogger = new Logger({
  transports: [
    new ConsoleTransport({ colorize: true })
  ]
});

// ─── Helper Functions ────────────────────────────────────────

function createLogger(options) {
  return new Logger(options);
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

// ─── CLI Demo ────────────────────────────────────────────────

async function runCLI() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help') {
    console.log(`
Usage:
  node index.js demo
  node index.js rotation
  node index.js levels

Examples:
  node index.js demo
  node index.js rotation
    `);
    process.exit(0);
  }

  if (command === 'demo') {
    console.log('\n📝 LOGGER SYSTEM DEMO\n');

    const logger = new Logger({
      transports: [
        new ConsoleTransport({ colorize: true, level: 'TRACE' }),
        new FileTransport({
          filename: './logs/app.log',
          format: 'json',
          level: 'INFO'
        })
      ]
    });

    logger.error('Database connection failed', { host: 'localhost', port: 5432 });
    logger.warn('High memory usage detected', { usage: '85%' });
    logger.info('Application started', { version: '1.0.0' });
    logger.http('GET /api/users', { status: 200, duration: '45ms' });
    logger.debug('Cache hit', { key: 'user:123' });
    logger.trace('Function entry', { function: 'getUserById' });

    console.log('\n✅ Logs written to console and ./logs/app.log\n');

  } else if (command === 'rotation') {
    console.log('\n🔄 FILE ROTATION DEMO\n');

    const logger = new Logger({
      transports: [
        new FileTransport({
          filename: './logs/rotation.log',
          maxSize: 1024, // 1KB for demo
          maxFiles: 3,
          level: 'INFO'
        })
      ]
    });

    // Generate logs to trigger rotation
    for (let i = 0; i < 50; i++) {
      logger.info(`Log entry ${i}`, { iteration: i, data: 'x'.repeat(50) });
    }

    const fileTransport = logger.transports[0];
    const files = fileTransport.getLogFiles();

    console.log('Log files created:');
    files.forEach(file => {
      if (file.exists) {
        console.log(`  ${file.path}: ${formatBytes(file.size)}`);
      }
    });

    console.log('\n✅ Rotation demo complete\n');

  } else if (command === 'levels') {
    console.log('\n📊 LOG LEVELS DEMO\n');

    const logger = new Logger({
      transports: [
        new ConsoleTransport({ colorize: true, level: 'WARN' })
      ]
    });

    console.log('Logger level set to WARN (only WARN and ERROR will show):\n');

    logger.error('This will show');
    logger.warn('This will show');
    logger.info('This will NOT show');
    logger.debug('This will NOT show');

    console.log('\n✅ Level filtering demo complete\n');
  }
}

// ─── Exports ─────────────────────────────────────────────────

module.exports = {
  Logger,
  LogEntry,
  Transport,
  ConsoleTransport,
  FileTransport,
  RotatingFileTransport,
  LogLevels,
  createLogger,
  formatBytes,
  defaultLogger,
};

// ─── Point d'entrée ──────────────────────────────────────────

if (require.main === module) {
  runCLI().catch(err => {
    console.error('Fatal error:', err.message);
    process.exit(1);
  });
}
