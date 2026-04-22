'use strict';

const fs = require('fs');
const { LRUCache, PersistentCache, MultiLevelCache, memoize } = require('./index');

describe('LRUCache', () => {
  test('stocke et récupère valeurs', () => {
    const cache = new LRUCache(10);
    cache.set('key1', 'value1');
    
    expect(cache.get('key1')).toBe('value1');
  });

  test('retourne null si clé inexistante', () => {
    const cache = new LRUCache(10);
    expect(cache.get('missing')).toBeNull();
  });

  test('éviction LRU quand capacité atteinte', () => {
    const cache = new LRUCache(3);
    
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    cache.set('d', 4); // éviction de 'a'
    
    expect(cache.get('a')).toBeNull();
    expect(cache.get('d')).toBe(4);
  });

  test('LRU avec accès', () => {
    const cache = new LRUCache(3);
    
    cache.set('a', 1);
    cache.set('b', 2);
    cache.set('c', 3);
    
    cache.get('a'); // 'a' devient le plus récent
    cache.set('d', 4); // éviction de 'b'
    
    expect(cache.get('a')).toBe(1);
    expect(cache.get('b')).toBeNull();
  });

  test('TTL expiration', (done) => {
    const cache = new LRUCache(10);
    cache.set('temp', 'value', 100); // 100ms TTL
    
    expect(cache.get('temp')).toBe('value');
    
    setTimeout(() => {
      expect(cache.get('temp')).toBeNull();
      done();
    }, 150);
  });

  test('has() vérifie existence', () => {
    const cache = new LRUCache(10);
    cache.set('key', 'value');
    
    expect(cache.has('key')).toBe(true);
    expect(cache.has('missing')).toBe(false);
  });

  test('delete() supprime entrée', () => {
    const cache = new LRUCache(10);
    cache.set('key', 'value');
    cache.delete('key');
    
    expect(cache.get('key')).toBeNull();
  });

  test('clear() vide cache', () => {
    const cache = new LRUCache(10);
    cache.set('a', 1);
    cache.set('b', 2);
    cache.clear();
    
    expect(cache.size()).toBe(0);
  });

  test('cleanup() supprime expirés', (done) => {
    const cache = new LRUCache(10);
    
    cache.set('permanent', 'value');
    cache.set('temp', 'value', 100);
    
    setTimeout(() => {
      const cleaned = cache.cleanup();
      expect(cleaned).toBe(1);
      expect(cache.size()).toBe(1);
      done();
    }, 150);
  });

  test('statistics tracking', () => {
    const cache = new LRUCache(10);
    
    cache.set('key', 'value');
    cache.get('key');  // hit
    cache.get('missing'); // miss
    
    const stats = cache.getStats();
    expect(stats.hits).toBe(1);
    expect(stats.misses).toBe(1);
  });
});

describe('PersistentCache', () => {
  const testFile = './test-cache.json';

  afterEach(() => {
    if (fs.existsSync(testFile)) {
      fs.unlinkSync(testFile);
    }
  });

  test('sauvegarde et charge cache', () => {
    const cache1 = new PersistentCache(10, testFile);
    cache1.set('key', 'value');
    cache1.save();
    
    const cache2 = new PersistentCache(10, testFile);
    expect(cache2.get('key')).toBe('value');
  });

  test('ignore entrées expirées lors du load', (done) => {
    const cache1 = new PersistentCache(10, testFile);
    cache1.set('temp', 'value', 100);
    cache1.save();
    
    setTimeout(() => {
      const cache2 = new PersistentCache(10, testFile);
      expect(cache2.get('temp')).toBeNull();
      done();
    }, 150);
  });
});

describe('MultiLevelCache', () => {
  test('recherche L1 puis L2', () => {
    const cache = new MultiLevelCache({ l1Capacity: 2, l2Capacity: 5 });
    
    cache.set('key', 'value');
    
    const value = cache.get('key');
    expect(value).toBe('value');
  });

  test('promotion L2 → L1', () => {
    const cache = new MultiLevelCache({ l1Capacity: 2, l2Capacity: 5 });
    
    // Remplir L1
    cache.l1.set('a', 1);
    cache.l1.set('b', 2);
    
    // Ajouter dans L2 seulement
    cache.l2.set('c', 3);
    
    // Get devrait promouvoir c vers L1
    cache.get('c');
    expect(cache.l1.get('c')).toBe(3);
  });

  test('statistiques multi-niveau', () => {
    const cache = new MultiLevelCache();
    
    cache.set('key', 'value');
    cache.get('key'); // L1 hit
    
    const stats = cache.getStats();
    expect(stats.l1Hits).toBeGreaterThan(0);
  });
});

describe('memoize()', () => {
  test('met en cache résultats fonction', () => {
    let callCount = 0;
    
    const expensive = memoize((n) => {
      callCount++;
      return n * 2;
    });
    
    expect(expensive(5)).toBe(10);
    expect(expensive(5)).toBe(10); // from cache
    expect(callCount).toBe(1);
  });

  test('gère arguments multiples', () => {
    const add = memoize((a, b) => a + b);
    
    expect(add(2, 3)).toBe(5);
    expect(add(2, 3)).toBe(5);
    expect(add(3, 4)).toBe(7);
  });
});