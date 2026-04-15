'use strict';

const fs = require('fs');
const readline = require('readline');

/**
 * ============================================================
 * DAY 10 — Log Analyzer
 * ============================================================
 * Algorithme  : Stream processing + Pattern matching
 * Complexité  : O(n) où n = nombre de lignes
 * Author      : 30 Days of Scripting Challenge
 * ============================================================
 */

// ─── Log Patterns (Regex) ────────────────────────────────────

const LOG_PATTERNS = {
  // Apache Common Log Format
  // 192.168.1.1 - - [27/Feb/2025:10:00:00 +0000] "GET /index.html HTTP/1.1" 200 1234
  APACHE: /^(\S+) \S+ \S+ \[([^\]]+)\] "(\w+) ([^"]+) HTTP\/[\d.]+" (\d+) (\d+)/,
  
  // Nginx Access Log (similar to Apache)
  NGINX: /^(\S+) \S+ \S+ \[([^\]]+)\] "(\w+) ([^"]+) HTTP\/[\d.]+" (\d+) (\d+)/,
  
  // Generic Application Log
  // [2025-02-27T10:00:00Z] [INFO] Application started
  GENERIC: /^\[([^\]]+)\] \[(\w+)\] (.+)$/,
};

// ─── Helper Functions ────────────────────────────────────────

/**
 * Valide qu'un fichier existe
 */
function validateFile(filepath) {
  if (typeof filepath !== 'string') {
    throw new TypeError('Filepath must be a string');
  }
  
  if (!fs.existsSync(filepath)) {
    throw new Error(`File does not exist: ${filepath}`);
  }
}

/**
 * Parse une ligne de log selon un pattern
 */
function parseLine(line, pattern) {
  const match = line.match(pattern);
  if (!match) return null;

  // Apache/Nginx format
  if (pattern === LOG_PATTERNS.APACHE || pattern === LOG_PATTERNS.NGINX) {
    return {
      ip: match[1],
      timestamp: match[2],
      method: match[3],
      path: match[4],
      status: parseInt(match[5]),
      size: parseInt(match[6]),
      raw: line,
    };
  }

  // Generic format
  if (pattern === LOG_PATTERNS.GENERIC) {
    return {
      timestamp: match[1],
      level: match[2],
      message: match[3],
      raw: line,
    };
  }

  return null;
}

/**
 * Détecte automatiquement le format du log
 */
function detectPattern(line) {
  for (const [name, pattern] of Object.entries(LOG_PATTERNS)) {
    if (pattern.test(line)) {
      return pattern;
    }
  }
  return LOG_PATTERNS.GENERIC;
}

// ─── Main Analyzer ───────────────────────────────────────────

/**
 * Analyse un fichier de logs
 * @param {string} filepath - Chemin du fichier
 * @param {Object} options - Options d'analyse
 * @returns {Object} Statistiques
 */
async function analyze(filepath, options = {}) {
  validateFile(filepath);

  const {
    pattern = null,
    filterLevel = null,
    maxLines = Infinity,
  } = options;

  const stats = {
    totalLines: 0,
    parsedLines: 0,
    errors: 0,
    levels: {},
    statusCodes: {},
    ips: {},
    paths: {},
    timeRange: { start: null, end: null },
    errorMessages: [],
    warnings: [],
  };

  const rl = readline.createInterface({
    input: fs.createReadStream(filepath),
    crlfDelay: Infinity,
  });

  let detectedPattern = pattern;

  for await (const line of rl) {
    if (stats.totalLines >= maxLines) break;
    
    stats.totalLines++;

    // Auto-detect pattern sur première ligne
    if (!detectedPattern && stats.totalLines === 1) {
      detectedPattern = detectPattern(line);
    }

    const parsed = parseLine(line, detectedPattern);
    
    if (!parsed) {
      stats.errors++;
      continue;
    }

    stats.parsedLines++;

    // Log levels (Generic format)
    if (parsed.level) {
      if (filterLevel && parsed.level !== filterLevel) continue;
      
      stats.levels[parsed.level] = (stats.levels[parsed.level] || 0) + 1;

      if (parsed.level === 'ERROR') {
        stats.errorMessages.push({
          timestamp: parsed.timestamp,
          message: parsed.message,
        });
      } else if (parsed.level === 'WARN') {
        stats.warnings.push({
          timestamp: parsed.timestamp,
          message: parsed.message,
        });
      }
    }

    // HTTP stats (Apache/Nginx format)
    if (parsed.status) {
      stats.statusCodes[parsed.status] = (stats.statusCodes[parsed.status] || 0) + 1;
      stats.ips[parsed.ip] = (stats.ips[parsed.ip] || 0) + 1;
      stats.paths[parsed.path] = (stats.paths[parsed.path] || 0) + 1;
    }

    // Time range
    if (parsed.timestamp) {
      if (!stats.timeRange.start) {
        stats.timeRange.start = parsed.timestamp;
      }
      stats.timeRange.end = parsed.timestamp;
    }
  }

  return stats;
}

/**
 * Recherche un terme dans les logs
 */
async function search(filepath, term, options = {}) {
  validateFile(filepath);

  const {
    caseSensitive = false,
    maxResults = Infinity,
  } = options;

  const results = [];
  const searchTerm = caseSensitive ? term : term.toLowerCase();

  const rl = readline.createInterface({
    input: fs.createReadStream(filepath),
    crlfDelay: Infinity,
  });

  let lineNumber = 0;

  for await (const line of rl) {
    lineNumber++;
    
    if (results.length >= maxResults) break;

    const searchLine = caseSensitive ? line : line.toLowerCase();

    if (searchLine.includes(searchTerm)) {
      results.push({
        lineNumber,
        line: line.trim(),
      });
    }
  }

  return results;
}

/**
 * Génère un rapport formaté
 */
function generateReport(stats) {
  const report = {
    summary: {
      totalLines: stats.totalLines,
      parsedLines: stats.parsedLines,
      parseRate: ((stats.parsedLines / stats.totalLines) * 100).toFixed(1) + '%',
      timeRange: stats.timeRange,
    },
    levels: stats.levels,
    http: {
      totalRequests: stats.parsedLines,
      statusDistribution: {},
      errorRate: '0%',
      topIPs: [],
      topPaths: [],
    },
    alerts: {
      recentErrors: stats.errorMessages.slice(-5),
      recentWarnings: stats.warnings.slice(-3),
    },
  };

  // Status code distribution
  const statusGroups = { '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 };
  let totalErrors = 0;

  for (const [status, count] of Object.entries(stats.statusCodes)) {
    const statusNum = parseInt(status);
    const group = Math.floor(statusNum / 100) + 'xx';
    statusGroups[group] = (statusGroups[group] || 0) + count;
    
    if (statusNum >= 400) {
      totalErrors += count;
    }
  }

  report.http.statusDistribution = statusGroups;
  
  if (stats.parsedLines > 0) {
    report.http.errorRate = ((totalErrors / stats.parsedLines) * 100).toFixed(1) + '%';
  }

  // Top IPs
  report.http.topIPs = Object.entries(stats.ips)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([ip, count]) => ({ ip, count }));

  // Top Paths
  report.http.topPaths = Object.entries(stats.paths)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([path, count]) => ({ path, count }));

  return report;
}

// ─── CLI Interface ───────────────────────────────────────────

async function runCLI() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help') {
    console.log(`
Usage:
  node index.js analyze <filepath> [--level LEVEL] [--max N]
  node index.js search <filepath> <term> [--case-sensitive] [--max N]
  node index.js errors <filepath>

Commands:
  analyze   Analyze log file and generate report
  search    Search for term in logs
  errors    Show only errors

Options:
  --level LEVEL      Filter by log level (INFO, WARN, ERROR)
  --max N            Maximum lines to process
  --case-sensitive   Case-sensitive search

Examples:
  node index.js analyze app.log
  node index.js search app.log "ERROR" --max 10
  node index.js errors app.log
    `);
    process.exit(0);
  }

  try {
    if (command === 'analyze') {
      const filepath = args[1];
      
      if (!filepath) {
        console.error('❌ Filepath required');
        process.exit(1);
      }

      const levelIdx = args.indexOf('--level');
      const maxIdx = args.indexOf('--max');

      const options = {
        filterLevel: levelIdx !== -1 ? args[levelIdx + 1] : null,
        maxLines: maxIdx !== -1 ? parseInt(args[maxIdx + 1]) : Infinity,
      };

      console.log('\n📊 Analyzing logs...\n');
      
      const stats = await analyze(filepath, options);
      const report = generateReport(stats);

      console.log('📊 LOG ANALYSIS REPORT');
      console.log('═'.repeat(60));
      console.log('\nSUMMARY');
      console.log(`  Total Lines        : ${report.summary.totalLines.toLocaleString()}`);
      console.log(`  Parsed Successfully: ${report.summary.parsedLines.toLocaleString()} (${report.summary.parseRate})`);
      
      if (report.summary.timeRange.start) {
        console.log(`  Time Range         : ${report.summary.timeRange.start} → ${report.summary.timeRange.end}`);
      }

      if (Object.keys(report.levels).length > 0) {
        console.log('\nLOG LEVELS');
        for (const [level, count] of Object.entries(report.levels)) {
          const emoji = level === 'ERROR' ? '❌' : level === 'WARN' ? '⚠️' : 'ℹ️';
          const pct = ((count / report.summary.parsedLines) * 100).toFixed(1);
          console.log(`  ${emoji} ${level.padEnd(6)}: ${count.toLocaleString()} (${pct}%)`);
        }
      }

      if (report.http.totalRequests > 0) {
        console.log('\nHTTP REQUESTS');
        console.log(`  Total Requests     : ${report.http.totalRequests.toLocaleString()}`);
        
        if (Object.keys(report.http.statusDistribution).length > 0) {
          console.log('  Status Distribution:');
          for (const [group, count] of Object.entries(report.http.statusDistribution)) {
            if (count > 0) {
              const pct = ((count / report.http.totalRequests) * 100).toFixed(1);
              console.log(`    ${group}            : ${count.toLocaleString()} (${pct}%)`);
            }
          }
        }

        console.log(`\n  Error Rate         : ${report.http.errorRate}`);

        if (report.http.topIPs.length > 0) {
          console.log('\n  Top IPs:');
          report.http.topIPs.forEach(({ ip, count }) => {
            console.log(`    ${ip.padEnd(15)}: ${count.toLocaleString()} requests`);
          });
        }

        if (report.http.topPaths.length > 0) {
          console.log('\n  Top Paths:');
          report.http.topPaths.forEach(({ path, count }) => {
            console.log(`    ${path.padEnd(30)}: ${count.toLocaleString()} requests`);
          });
        }
      }

      if (report.alerts.recentErrors.length > 0) {
        console.log('\nALERTS');
        console.log(`  Recent Errors (${report.alerts.recentErrors.length}):`);
        report.alerts.recentErrors.forEach(({ timestamp, message }) => {
          console.log(`    [${timestamp}] ${message.substring(0, 60)}${message.length > 60 ? '...' : ''}`);
        });
      }

      if (report.alerts.recentWarnings.length > 0) {
        console.log(`\n  Recent Warnings (${report.alerts.recentWarnings.length}):`);
        report.alerts.recentWarnings.forEach(({ timestamp, message }) => {
          console.log(`    [${timestamp}] ${message.substring(0, 60)}${message.length > 60 ? '...' : ''}`);
        });
      }

      console.log('');

    } else if (command === 'search') {
      const filepath = args[1];
      const term = args[2];

      if (!filepath || !term) {
        console.error('❌ Usage: search <filepath> <term>');
        process.exit(1);
      }

      const options = {
        caseSensitive: args.includes('--case-sensitive'),
        maxResults: args.includes('--max') ? parseInt(args[args.indexOf('--max') + 1]) : Infinity,
      };

      console.log(`\n🔍 Searching for "${term}"...\n`);

      const results = await search(filepath, term, options);

      if (results.length === 0) {
        console.log('No results found.\n');
      } else {
        console.log(`Found ${results.length} occurrence(s):\n`);
        results.forEach(({ lineNumber, line }) => {
          console.log(`  Line ${lineNumber}: ${line}`);
        });
        console.log('');
      }

    } else if (command === 'errors') {
      const filepath = args[1];

      if (!filepath) {
        console.error('❌ Filepath required');
        process.exit(1);
      }

      const stats = await analyze(filepath, { filterLevel: 'ERROR' });

      console.log(`\n❌ ERRORS (${stats.errorMessages.length})\n`);
      
      stats.errorMessages.forEach(({ timestamp, message }) => {
        console.log(`[${timestamp}] ${message}`);
      });

      console.log('');

    } else {
      console.error(`❌ Unknown command: "${command}"`);
      process.exit(1);
    }

  } catch (err) {
    console.error(`\n❌ Error: ${err.message}\n`);
    process.exit(1);
  }
}

// ─── Exports ─────────────────────────────────────────────────

module.exports = {
  analyze,
  search,
  parseLine,
  detectPattern,
  generateReport,
  validateFile,
  LOG_PATTERNS,
};

// ─── Point d'entrée ──────────────────────────────────────────

if (require.main === module) {
  runCLI().catch(err => {
    console.error('Fatal error:', err.message);
    process.exit(1);
  });
}