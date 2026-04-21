'use strict';

const fs = require('fs');
const path = require('path');

/**
 * ============================================================
 * DAY 25 — Cache System (LRU + TTL + Persistence)
 * ============================================================
 * Algorithme  : LRU (Least Recently Used), TTL (Time To Live)
 * Complexité  : O(1) pour get/set avec Map + DoublyLinkedList
 * Author      : 30 Days of Scripting Challenge
 * ============================================================
 */

// ─── Cache Entry ─────────────────────────────────────────────

class CacheEntry {
  constructor(key, value, ttl = null) {
    this.key = key;
    this.value = value;
    this.createdAt = Date.now();
    this.accessedAt = Date.now();
    this.expiresAt = ttl ? Date.now() + ttl : null;
    this.hits = 0;
  }

  isExpired() {
    return this.expiresAt && Date.now() > this.expiresAt;
  }

  access() {
    this.accessedAt = Date.now();
    this.hits++;
  }
}

// ─── LRU Cache ───────────────────────────────────────────────

class LRUCache {
  constructor(capacity = 100) {
    this.capacity = capacity;
    this.cache = new Map(); // key → CacheEntry
    this.stats = {
      hits: 0,
      misses: 0,
      evictions: 0,
      expirations: 0,
    };
  }

  /**
   * Récupère une valeur du cache
   */
  get(key) {
    if (!this.cache.has(key)) {
      this.stats.misses++;
      return null;
    }

    const entry = this.cache.get(key);

    // Vérifier expiration
    if (entry.isExpired()) {
      this.delete(key);
      this.stats.expirations++;
      this.stats.misses++;
      return null;
    }

    // Marquer comme accédé (LRU)
    entry.access();
    
    // Déplacer à la fin (plus récent)
    this.cache.delete(key);
    this.cache.set(key, entry);

    this.stats.hits++;
    return entry.value;
  }

  /**
   * Stocke une valeur dans le cache
   */
  set(key, value, ttl = null) {
    // Si clé existe déjà, la supprimer
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }

    // Si capacité atteinte, éviction LRU
    if (this.cache.size >= this.capacity) {
      this.evictLRU();
    }

    // Ajouter nouvelle entrée
    const entry = new CacheEntry(key, value, ttl);
    this.cache.set(key, entry);

    return true;
  }

  /**
   * Supprime une entrée
   */
  delete(key) {
    return this.cache.delete(key);
  }

  /**
   * Vérifie si clé existe (sans compter comme hit)
   */
  has(key) {
    if (!this.cache.has(key)) return false;
    
    const entry = this.cache.get(key);
    if (entry.isExpired()) {
      this.delete(key);
      return false;
    }
    
    return true;
  }

  /**
   * Éviction LRU (Least Recently Used)
   */
  evictLRU() {
    // Map itère dans l'ordre d'insertion
    // Premier élément = moins récemment utilisé
    const firstKey = this.cache.keys().next().value;
    this.cache.delete(firstKey);
    this.stats.evictions++;
  }

  /**
   * Nettoie les entrées expirées
   */
  cleanup() {
    const now = Date.now();
    let cleaned = 0;

    for (const [key, entry] of this.cache) {
      if (entry.isExpired()) {
        this.cache.delete(key);
        this.stats.expirations++;
        cleaned++;
      }
    }

    return cleaned;
  }

  /**
   * Vide le cache
   */
  clear() {
    this.cache.clear();
  }

  /**
   * Obtient la taille du cache
   */
  size() {
    return this.cache.size;
  }

  /**
   * Obtient statistiques
   */
  getStats() {
    const total = this.stats.hits + this.stats.misses;
    
    return {
      ...this.stats,
      size: this.cache.size,
      capacity: this.capacity,
      hitRate: total > 0 ? (this.stats.hits / total * 100).toFixed(1) + '%' : '0%',
      missRate: total > 0 ? (this.stats.misses / total * 100).toFixed(1) + '%' : '0%',
      utilization: (this.cache.size / this.capacity * 100).toFixed(1) + '%',
    };
  }

  /**
   * Reset statistiques
   */
  resetStats() {
    this.stats = {
      hits: 0,
      misses: 0,
      evictions: 0,
      expirations: 0,
    };
  }
}

// ─── Persistent Cache ────────────────────────────────────────

class PersistentCache extends LRUCache {
  constructor(capacity, filepath) {
    super(capacity);
    this.filepath = filepath;
    this.autosave = true;
    this.autosaveInterval = null;
    
    // Charger cache existant
    this.load();
  }

  /**
   * Sauvegarde cache sur disque
   */
  save() {
    const data = {
      capacity: this.capacity,
      entries: Array.from(this.cache.entries()).map(([key, entry]) => ({
        key,
        value: entry.value,
        createdAt: entry.createdAt,
        accessedAt: entry.accessedAt,
        expiresAt: entry.expiresAt,
        hits: entry.hits,
      })),
      stats: this.stats,
      savedAt: Date.now(),
    };

    try {
      fs.writeFileSync(this.filepath, JSON.stringify(data, null, 2));
      return true;
    } catch (err) {
      console.error('Cache save error:', err.message);
      return false;
    }
  }

  /**
   * Charge cache depuis disque
   */
  load() {
    if (!fs.existsSync(this.filepath)) {
      return false;
    }

    try {
      const data = JSON.parse(fs.readFileSync(this.filepath, 'utf8'));
      
      // Restaurer entrées
      this.cache.clear();
      for (const entryData of data.entries) {
        const entry = new CacheEntry(entryData.key, entryData.value);
        entry.createdAt = entryData.createdAt;
        entry.accessedAt = entryData.accessedAt;
        entry.expiresAt = entryData.expiresAt;
        entry.hits = entryData.hits;
        
        // Ignorer si expiré
        if (!entry.isExpired()) {
          this.cache.set(entryData.key, entry);
        }
      }

      // Restaurer stats
      this.stats = data.stats || this.stats;

      return true;
    } catch (err) {
      console.error('Cache load error:', err.message);
      return false;
    }
  }

  /**
   * Active autosave périodique
   */
  enableAutosave(interval = 60000) {
    if (this.autosaveInterval) {
      clearInterval(this.autosaveInterval);
    }

    this.autosaveInterval = setInterval(() => {
      this.save();
    }, interval);

    this.autosave = true;
  }

  /**
   * Désactive autosave
   */
  disableAutosave() {
    if (this.autosaveInterval) {
      clearInterval(this.autosaveInterval);
      this.autosaveInterval = null;
    }
    this.autosave = false;
  }

  /**
   * Override set pour autosave
   */
  set(key, value, ttl = null) {
    const result = super.set(key, value, ttl);
    
    if (this.autosave && !this.autosaveInterval) {
      this.save();
    }
    
    return result;
  }
}

// ─── Multi-Level Cache ───────────────────────────────────────

class MultiLevelCache {
  constructor(config = {}) {
    this.l1 = new LRUCache(config.l1Capacity || 50);    // L1: Rapide, petite
    this.l2 = new LRUCache(config.l2Capacity || 200);   // L2: Plus grande
    this.stats = {
      l1Hits: 0,
      l2Hits: 0,
      misses: 0,
    };
  }

  /**
   * Récupère valeur (L1 → L2)
   */
  get(key) {
    // Essayer L1
    let value = this.l1.get(key);
    if (value !== null) {
      this.stats.l1Hits++;
      return value;
    }

    // Essayer L2
    value = this.l2.get(key);
    if (value !== null) {
      this.stats.l2Hits++;
      // Promouvoir vers L1
      this.l1.set(key, value);
      return value;
    }

    this.stats.misses++;
    return null;
  }

  /**
   * Stocke valeur (L1 et L2)
   */
  set(key, value, ttl = null) {
    this.l1.set(key, value, ttl);
    this.l2.set(key, value, ttl);
  }

  /**
   * Supprime de tous niveaux
   */
  delete(key) {
    this.l1.delete(key);
    this.l2.delete(key);
  }

  /**
   * Nettoie tous niveaux
   */
  cleanup() {
    return this.l1.cleanup() + this.l2.cleanup();
  }

  /**
   * Vide tous niveaux
   */
  clear() {
    this.l1.clear();
    this.l2.clear();
  }

  /**
   * Statistiques combinées
   */
  getStats() {
    const total = this.stats.l1Hits + this.stats.l2Hits + this.stats.misses;
    
    return {
      ...this.stats,
      total,
      l1Stats: this.l1.getStats(),
      l2Stats: this.l2.getStats(),
      hitRate: total > 0 
        ? ((this.stats.l1Hits + this.stats.l2Hits) / total * 100).toFixed(1) + '%'
        : '0%',
    };
  }
}

// ─── Cache Decorator (Memoization) ───────────────────────────

function memoize(fn, options = {}) {
  const cache = new LRUCache(options.capacity || 100);
  const ttl = options.ttl || null;

  return function(...args) {
    const key = JSON.stringify(args);
    
    // Chercher dans cache
    const cached = cache.get(key);
    if (cached !== null) {
      return cached;
    }

    // Calculer et mettre en cache
    const result = fn.apply(this, args);
    cache.set(key, result, ttl);
    
    return result;
  };
}

// ─── CLI Demo ────────────────────────────────────────────────

async function runCLI() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help') {
    console.log(`
Usage:
  node index.js demo
  node index.js persistent

Examples:
  node index.js demo
  node index.js persistent
    `);
    process.exit(0);
  }

  if (command === 'demo') {
    console.log('\n💾 CACHE SYSTEM DEMO\n');

    const cache = new LRUCache(5);

    console.log('Adding 7 items to cache (capacity: 5)...\n');

    for (let i = 1; i <= 7; i++) {
      cache.set(`key${i}`, `value${i}`, i === 3 ? 2000 : null);
      console.log(`Set key${i} = value${i}`);
    }

    console.log(`\nCache size: ${cache.size()} (capacity: 5)`);
    console.log('First 2 items should be evicted (LRU)\n');

    // Access some keys
    console.log('Accessing keys...');
    console.log(`key1: ${cache.get('key1')}`); // null (evicted)
    console.log(`key3: ${cache.get('key3')}`); // value3
    console.log(`key5: ${cache.get('key5')}`); // value5
    console.log(`key7: ${cache.get('key7')}`); // value7

    console.log('\nWaiting 3s for TTL expiration...');
    await new Promise(resolve => setTimeout(resolve, 3000));

    console.log(`key3 (after TTL): ${cache.get('key3')}`); // null (expired)

    console.log('\n📊 Statistics:');
    const stats = cache.getStats();
    console.log(`  Hits: ${stats.hits}`);
    console.log(`  Misses: ${stats.misses}`);
    console.log(`  Hit Rate: ${stats.hitRate}`);
    console.log(`  Evictions: ${stats.evictions}`);
    console.log(`  Expirations: ${stats.expirations}`);
    console.log('');

  } else if (command === 'persistent') {
    console.log('\n💾 PERSISTENT CACHE DEMO\n');

    const cache = new PersistentCache(10, './cache-data.json');

    console.log('Adding items...');
    cache.set('user:1', { name: 'Alice', age: 30 });
    cache.set('user:2', { name: 'Bob', age: 25 });
    cache.set('product:1', { name: 'Laptop', price: 999 });

    console.log('Saving to disk...');
    cache.save();

    console.log('\nReloading cache...');
    const cache2 = new PersistentCache(10, './cache-data.json');

    console.log(`user:1 = ${JSON.stringify(cache2.get('user:1'))}`);
    console.log(`product:1 = ${JSON.stringify(cache2.get('product:1'))}`);
    console.log('');
  }
}

// ─── Exports ─────────────────────────────────────────────────

module.exports = {
  CacheEntry,
  LRUCache,
  PersistentCache,
  MultiLevelCache,
  memoize,
};

// ─── Point d'entrée ──────────────────────────────────────────

if (require.main === module) {
  runCLI().catch(err => {
    console.error('Fatal error:', err.message);
    process.exit(1);
  });
}