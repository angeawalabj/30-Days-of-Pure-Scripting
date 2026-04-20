'use strict';

const { InvertedIndex, tokenize, removeStopWords, stem } = require('./index');

describe('tokenize()', () => {
  test('tokenize texte simple', () => {
    const tokens = tokenize('Hello World');
    expect(tokens).toEqual(['hello', 'world']);
  });

  test('supprime ponctuation', () => {
    const tokens = tokenize('Hello, World!');
    expect(tokens).toEqual(['hello', 'world']);
  });

  test('gère mots vides', () => {
    const tokens = tokenize('   multiple   spaces   ');
    expect(tokens).toEqual(['multiple', 'spaces']);
  });
});

describe('removeStopWords()', () => {
  test('supprime stop words', () => {
    const tokens = ['the', 'quick', 'brown', 'fox'];
    const filtered = removeStopWords(tokens);
    expect(filtered).toEqual(['quick', 'brown', 'fox']);
  });

  test('garde mots importants', () => {
    const tokens = ['machine', 'learning'];
    const filtered = removeStopWords(tokens);
    expect(filtered).toEqual(['machine', 'learning']);
  });
});

describe('stem()', () => {
  test('stemming basique', () => {
    expect(stem('running')).toBe('runn');
    expect(stem('played')).toBe('play');
    expect(stem('quickly')).toBe('quick');
  });

  test('garde mots courts', () => {
    expect(stem('run')).toBe('run');
    expect(stem('go')).toBe('go');
  });
});

describe('InvertedIndex', () => {
  test('ajoute documents', () => {
    const index = new InvertedIndex();
    const docId = index.addDocument('test content');
    
    expect(docId).toBe(1);
    expect(index.documents.size).toBe(1);
  });

  test('indexe correctement', () => {
    const index = new InvertedIndex();
    index.addDocument('machine learning');
    
    expect(index.index.has('machin')).toBe(true); // stemmed
    expect(index.index.has('learn')).toBe(true);
  });

  test('recherche documents', () => {
    const index = new InvertedIndex();
    
    index.addDocument('JavaScript programming', { title: 'Doc 1' });
    index.addDocument('Python programming', { title: 'Doc 2' });
    index.addDocument('Machine learning', { title: 'Doc 3' });

    const results = index.search('programming');
    
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].score).toBeGreaterThan(0);
  });

  test('ranking TF-IDF', () => {
    const index = new InvertedIndex();
    
    index.addDocument('programming programming programming', { id: 1 });
    index.addDocument('programming test', { id: 2 });

    const results = index.search('programming');
    
    // Doc 1 devrait avoir score plus élevé (TF plus haut)
    expect(results[0].metadata.id).toBe(1);
  });

  test('gère requêtes vides', () => {
    const index = new InvertedIndex();
    index.addDocument('test');
    
    const results = index.search('');
    expect(results).toEqual([]);
  });

  test('limite résultats', () => {
    const index = new InvertedIndex();
    
    for (let i = 0; i < 10; i++) {
      index.addDocument(`test document ${i}`);
    }

    const results = index.search('test', { limit: 3 });
    expect(results.length).toBe(3);
  });

  test('retourne statistiques', () => {
    const index = new InvertedIndex();
    
    index.addDocument('first document');
    index.addDocument('second document');

    const stats = index.getStats();
    
    expect(stats.documents).toBe(2);
    expect(stats.terms).toBeGreaterThan(0);
  });
});