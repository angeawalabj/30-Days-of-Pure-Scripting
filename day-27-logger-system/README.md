# 📝 Day 27 — Logger System

> **30 Days of Pure Scripting** · Semaine 5 : Finalisation & Excellence · Jour 7/10

## 🎯 Problème

Créer un système de logging production-ready avec :
- Niveaux de log (ERROR, WARN, INFO, DEBUG, etc.)
- Multiples transports (Console, File, etc.)
- Rotation automatique de fichiers
- Formatage personnalisable
- Metadata et contexte

## ⚡ Fonctionnalités

### Log Levels (6 niveaux)
- ✅ **ERROR** : Erreurs critiques
- ✅ **WARN** : Warnings
- ✅ **INFO** : Informations générales
- ✅ **HTTP** : Requêtes HTTP
- ✅ **DEBUG** : Debug détaillé
- ✅ **TRACE** : Trace ultra-détaillée

### Transports
- ✅ **ConsoleTransport** : Output console avec couleurs
- ✅ **FileTransport** : Écriture fichier avec rotation
- ✅ **RotatingFileTransport** : Rotation temporelle (hourly/daily)
- ✅ **Multiple transports** : Log vers plusieurs destinations

### File Rotation
- ✅ **Size-based rotation** : Rotation quand fichier trop grand
- ✅ **Time-based rotation** : Rotation périodique (hourly/daily)
- ✅ **Max files retention** : Garde N fichiers max
- ✅ **Auto-cleanup** : Supprime fichiers les plus anciens

### Formatting
- ✅ **Text format** : Logs lisibles par humains
- ✅ **JSON format** : Logs structurés pour parsing
- ✅ **Colorized output** : Console avec couleurs
- ✅ **Timestamps** : ISO 8601 format

### Advanced Features
- ✅ **Metadata** : Données contextuelles
- ✅ **Child loggers** : Loggers avec contexte hérité
- ✅ **Level filtering** : Filter par niveau
- ✅ **PID tracking** : Process ID dans logs

## 🚀 Usage

### Basic Logging

```javascript
const { Logger } = require('./index');

const logger = new Logger();

logger.error('Database connection failed');
logger.warn('High memory usage');
logger.info('Application started');
logger.http('GET /api/users 200');
logger.debug('Cache hit for key user:123');
logger.trace('Function getUserById called');
```

### With Metadata

```javascript
logger.error('Database error', {
  host: 'localhost',
  port: 5432,
  error: 'Connection timeout'
});

logger.http('Request processed', {
  method: 'POST',
  path: '/api/users',
  status: 201,
  duration: '45ms',
  ip: '192.168.1.100'
});

logger.info('User logged in', {
  userId: 123,
  username: 'alice',
  timestamp: Date.now()
});
```

### Multiple Transports

```javascript
const { Logger, ConsoleTransport, FileTransport } = require('./index');

const logger = new Logger({
  transports: [
    // Console: all levels, colorized
    new ConsoleTransport({
      level: 'TRACE',
      colorize: true
    }),
    
    // File: INFO and above, JSON format
    new FileTransport({
      filename: './logs/app.log',
      level: 'INFO',
      format: 'json'
    }),
    
    // Error file: errors only
    new FileTransport({
      filename: './logs/error.log',
      level: 'ERROR',
      format: 'json'
    })
  ]
});

logger.info('This goes to console and app.log');
logger.error('This goes to all three transports');
logger.debug('This goes to console only (below INFO level for files)');
```

### File Rotation (Size-based)

```javascript
const { Logger, FileTransport } = require('./index');

const logger = new Logger({
  transports: [
    new FileTransport({
      filename: './logs/app.log',
      maxSize: 10 * 1024 * 1024, // 10 MB
      maxFiles: 5, // Keep 5 rotated files
      level: 'INFO',
      format: 'json'
    })
  ]
});

// When app.log reaches 10MB:
// app.log.4 → app.log.5 (deleted if maxFiles reached)
// app.log.3 → app.log.4
// app.log.2 → app.log.3
// app.log.1 → app.log.2
// app.log → app.log.1
// New app.log created
```

### Time-based Rotation

```javascript
const { Logger, RotatingFileTransport } = require('./index');

const logger = new Logger({
  transports: [
    new RotatingFileTransport({
      filename: './logs/app.log',
      rotateInterval: 'daily', // or 'hourly'
      maxFiles: 7, // Keep 1 week of logs
      level: 'INFO'
    })
  ]
});

// Automatically rotates at midnight (daily) or every hour (hourly)
```

### Level Filtering

```javascript
const { Logger, ConsoleTransport } = require('./index');

// Production: INFO and above
const prodLogger = new Logger({
  transports: [
    new ConsoleTransport({ level: 'INFO' })
  ]
});

prodLogger.debug('This will NOT show');
prodLogger.info('This will show');
prodLogger.error('This will show');

// Development: Everything
const devLogger = new Logger({
  transports: [
    new ConsoleTransport({ level: 'TRACE' })
  ]
});

devLogger.trace('This will show');
devLogger.debug('This will show');
```

### Child Loggers (Contextual)

```javascript
const { Logger } = require('./index');

const logger = new Logger({
  metadata: { service: 'api' }
});

// Child inherits parent metadata
const requestLogger = logger.child({
  requestId: 'req-123',
  userId: 456
});

requestLogger.info('Request started');
// Output: [INFO] Request started { service: 'api', requestId: 'req-123', userId: 456 }

requestLogger.error('Request failed');
// Output: [ERROR] Request failed { service: 'api', requestId: 'req-123', userId: 456 }
```

### Express.js Integration

```javascript
const { Logger, FileTransport } = require('./index');

const logger = new Logger({
  transports: [
    new FileTransport({
      filename: './logs/access.log',
      level: 'HTTP'
    })
  ]
});

app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    
    logger.http(`${req.method} ${req.path}`, {
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('user-agent')
    });
  });
  
  next();
});
```

### Error Tracking

```javascript
const { Logger } = require('./index');

const logger = new Logger();

try {
  // Some operation
  throw new Error('Something went wrong');
} catch (error) {
  logger.error('Operation failed', {
    error: error.message,
    stack: error.stack,
    code: error.code || 'UNKNOWN'
  });
}
```

### Structured Logging (JSON)

```javascript
const { Logger, FileTransport } = require('./index');

const logger = new Logger({
  transports: [
    new FileTransport({
      filename: './logs/app.json',
      format: 'json'
    })
  ]
});

logger.info('User action', {
  action: 'login',
  userId: 123,
  success: true,
  timestamp: Date.now()
});

// app.json content:
// {"timestamp":"2026-03-13T10:00:00.000Z","level":"INFO","message":"User action","metadata":{"action":"login","userId":123,"success":true,"timestamp":1710324000000},"pid":12345}
```

## 📊 Output Examples

### Console Output (Colorized)

```
[2026-03-13T10:00:00.123Z] [ERROR] Database connection failed {"host":"localhost","port":5432}
[2026-03-13T10:00:01.234Z] [WARN] High memory usage {"usage":"85%"}
[2026-03-13T10:00:02.345Z] [INFO] Application started {"version":"1.0.0"}
[2026-03-13T10:00:03.456Z] [HTTP] GET /api/users {"status":200,"duration":"45ms"}
[2026-03-13T10:00:04.567Z] [DEBUG] Cache hit {"key":"user:123"}
[2026-03-13T10:00:05.678Z] [TRACE] Function entry {"function":"getUserById"}
```

### File Output (JSON)

```json
{"timestamp":"2026-03-13T10:00:00.123Z","level":"ERROR","message":"Database connection failed","metadata":{"host":"localhost","port":5432},"pid":12345}
{"timestamp":"2026-03-13T10:00:01.234Z","level":"WARN","message":"High memory usage","metadata":{"usage":"85%"},"pid":12345}
{"timestamp":"2026-03-13T10:00:02.345Z","level":"INFO","message":"Application started","metadata":{"version":"1.0.0"},"pid":12345}
```

## 🎯 Log Levels Priority

```
ERROR   (0) ← Highest priority
WARN    (1)
INFO    (2)
HTTP    (3)
DEBUG   (4)
TRACE   (5) ← Lowest priority
```

**Level filtering** : If logger level is `INFO`, only ERROR, WARN, and INFO are logged.

## 🏗️ Architecture

```
Logger System
├── LogEntry
│   ├── level, message, metadata
│   ├── timestamp, pid
│   ├── toJSON()
│   ├── toString(format)
│   └── toColorString()
├── Transport (Base Class)
│   ├── level, format
│   ├── shouldLog(level)
│   └── log(entry) [abstract]
├── ConsoleTransport extends Transport
│   ├── colorize
│   └── log() → console.log/error
├── FileTransport extends Transport
│   ├── filename, maxSize, maxFiles
│   ├── currentSize
│   ├── log() → fs.appendFileSync
│   ├── rotate()
│   └── getLogFiles()
├── RotatingFileTransport extends FileTransport
│   ├── rotateInterval (hourly/daily)
│   ├── lastRotation
│   ├── rotateTimer
│   └── checkTimeRotation()
└── Logger
    ├── transports[]
    ├── level, defaultMetadata
    ├── log(level, message, metadata)
    ├── error/warn/info/http/debug/trace()
    ├── addTransport/removeTransport()
    ├── setLevel()
    └── child(metadata)
```

## 📊 Algorithms

### File Rotation

```javascript
rotate() {
  // Shift all files
  for (i = maxFiles - 1; i >= 1; i--) {
    oldFile = `app.log.${i}`
    newFile = `app.log.${i + 1}`
    
    if (exists(oldFile)) {
      if (i === maxFiles - 1) {
        delete(oldFile) // Delete oldest
      } else {
        rename(oldFile → newFile)
      }
    }
  }
  
  // Rotate current file
  rename(app.log → app.log.1)
  currentSize = 0
}
```

**Complexité** : O(n) où n = maxFiles

### Level Filtering

```javascript
shouldLog(level) {
  return LogLevels[level] <= LogLevels[transportLevel]
}
```

**Complexité** : O(1)

## 📊 Performance

| Opération | Complexité | Notes |
|-----------|------------|-------|
| log() | O(1) | Simple append |
| rotate() | O(n) | n = maxFiles |
| shouldLog() | O(1) | Numeric comparison |
| child() | O(1) | Shallow copy |

**Benchmark** :
- 10,000 logs : ~100ms (console)
- 10,000 logs : ~200ms (file)
- Rotation : ~5ms per rotation

## 🌟 Cas d'usage

### 1. Production API Logging

```javascript
const { Logger, FileTransport, RotatingFileTransport } = require('./index');

const logger = new Logger({
  transports: [
    // Access logs: daily rotation
    new RotatingFileTransport({
      filename: './logs/access.log',
      level: 'HTTP',
      rotateInterval: 'daily',
      maxFiles: 30 // Keep 1 month
    }),
    
    // Application logs: size-based rotation
    new FileTransport({
      filename: './logs/app.log',
      level: 'INFO',
      maxSize: 50 * 1024 * 1024, // 50 MB
      maxFiles: 10
    }),
    
    // Error logs: separate file
    new FileTransport({
      filename: './logs/error.log',
      level: 'ERROR',
      maxSize: 10 * 1024 * 1024,
      maxFiles: 20
    })
  ]
});

module.exports = logger;
```

### 2. Microservices Logging

```javascript
const { Logger } = require('./index');

// Service-level logger
const serviceLogger = new Logger({
  metadata: {
    service: 'user-service',
    environment: process.env.NODE_ENV,
    hostname: require('os').hostname()
  }
});

// Per-request logger
function createRequestLogger(req) {
  return serviceLogger.child({
    requestId: req.id,
    method: req.method,
    path: req.path,
    userId: req.user?.id
  });
}

app.use((req, res, next) => {
  req.logger = createRequestLogger(req);
  req.logger.info('Request started');
  
  res.on('finish', () => {
    req.logger.info('Request completed', {
      status: res.statusCode,
      duration: Date.now() - req.startTime
    });
  });
  
  next();
});
```

### 3. Debug vs Production

```javascript
const { Logger, ConsoleTransport, FileTransport } = require('./index');

const isDev = process.env.NODE_ENV === 'development';

const logger = new Logger({
  transports: isDev ? [
    // Development: verbose console
    new ConsoleTransport({
      level: 'TRACE',
      colorize: true
    })
  ] : [
    // Production: file only, JSON format
    new FileTransport({
      filename: './logs/app.log',
      level: 'INFO',
      format: 'json',
      maxSize: 100 * 1024 * 1024,
      maxFiles: 10
    }),
    new FileTransport({
      filename: './logs/error.log',
      level: 'ERROR',
      format: 'json'
    })
  ]
});
```

### 4. Performance Monitoring

```javascript
const { Logger } = require('./index');

const logger = new Logger();

function measurePerformance(fn, name) {
  return async (...args) => {
    const start = Date.now();
    
    logger.debug(`${name} started`);
    
    try {
      const result = await fn(...args);
      const duration = Date.now() - start;
      
      logger.info(`${name} completed`, { duration: `${duration}ms` });
      
      if (duration > 1000) {
        logger.warn(`${name} slow performance`, { duration: `${duration}ms` });
      }
      
      return result;
    } catch (error) {
      const duration = Date.now() - start;
      
      logger.error(`${name} failed`, {
        duration: `${duration}ms`,
        error: error.message
      });
      
      throw error;
    }
  };
}

// Usage
const fetchUser = measurePerformance(
  async (userId) => {
    return await db.users.findById(userId);
  },
  'fetchUser'
);
```

## 🎓 Comparaison avec Solutions Existantes

| Feature | Our Logger | Winston | Bunyan | Pino |
|---------|------------|---------|--------|------|
| Zero deps | ✅ | ❌ | ❌ | ❌ |
| Log levels | 6 | Custom | 6 | 6 |
| Transports | 3 | Many | Few | Many |
| File rotation | ✅ | Via plugin | ✅ | Via plugin |
| JSON format | ✅ | ✅ | ✅ | ✅ |
| Child loggers | ✅ | ✅ | ✅ | ✅ |
| Performance | Good | Good | Fast | Fastest |
| Colorized | ✅ | Via plugin | ❌ | Via plugin |

**Avantages** :
- Zero dependencies
- Simple et clair
- Built-in rotation
- Colorized console

**Limitations** :
- Moins de transports
- Pas de plugins
- Performance vs Pino

## 📁 Structure

```
day-27-logger-system/
├── index.js         ← Logger + Transports + Rotation (600+ lignes)
├── index.test.js    ← 40+ tests
├── package.json
└── README.md
```

## 🎉 Semaine 5 : 7/10 jours

**27 jours · 1,080+ tests · 90% complet**

---

**Prochaine étape : Jour 28 - Config Manager** ⚙️

*"Good logging is the difference between debugging for hours and debugging for minutes."* — DevOps Wisdom
