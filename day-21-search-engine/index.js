'use strict';

const fs = require('fs');
const path = require('path');

/**
 * ============================================================
 * DAY 21 — Search Engine (Internal)
 * ============================================================
 * Algorithme  : Inverted Index + TF-IDF Ranking
 * Complexité  : O(n) indexation, O(log n) recherche
 * Author      : 30 Days of Scripting Challenge
 * ============================================================
 */

// ─── Text Processing ─────────────────────────────────────────

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 0);
}

function removeStopWords(tokens) {
  const stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
    'of', 'with', 'is', 'was', 'are', 'were', 'be', 'been', 'have', 'has'
  ]);
  return tokens.filter(token => !stopWords.has(token));
}

function stem(word) {
  const suffixes = ['ing', 'ed', 'ly', 'es', 's'];
  for (const suffix of suffixes) {
    if (word.endsWith(suffix) && word.length > suffix.length + 2) {
      return word.slice(0, -suffix.length);
    }
  }
  return word;
}

// ─── Inverted Index ──────────────────────────────────────────

class InvertedIndex {
  constructor() {
    this.index = new Map();
    this.documents = new Map();
    this.nextDocId = 1;
  }

  addDocument(content, metadata = {}) {
    const docId = this.nextDocId++;
    this.documents.set(docId, { content, metadata, wordCount: 0 });

    const tokens = tokenize(content);
    const filtered = removeStopWords(tokens);
    const stemmed = filtered.map(stem);

    this.documents.get(docId).wordCount = stemmed.length;

    const termFreq = new Map();
    for (const term of stemmed) {
      termFreq.set(term, (termFreq.get(term) || 0) + 1);
    }

    for (const [term, freq] of termFreq) {
      if (!this.index.has(term)) this.index.set(term, new Map());
      this.index.get(term).set(docId, freq);
    }

    return docId;
  }

  search(query, options = {}) {
    const { limit = 10 } = options;
    const queryTerms = removeStopWords(tokenize(query)).map(stem);
    if (queryTerms.length === 0) return [];

    const scores = new Map();

    for (const term of queryTerms) {
      const postings = this.index.get(term);
      if (!postings) continue;

      const idf = Math.log(this.documents.size / postings.size);
      for (const [docId, tf] of postings) {
        const doc = this.documents.get(docId);
        const tfidf = (tf / doc.wordCount) * idf;
        scores.set(docId, (scores.get(docId) || 0) + tfidf);
      }
    }

    return Array.from(scores.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([docId, score]) => ({
        docId,
        score: parseFloat(score.toFixed(4)),
        ...this.documents.get(docId)
      }));
  }

  getStats() {
    return {
      documents: this.documents.size,
      terms: this.index.size,
    };
  }
}

// ─── CLI ─────────────────────────────────────────────────────

async function runCLI() {
  const args = process.argv.slice(2);
  const command = args[0];

  if (!command || command === 'help') {
    console.log(`
Usage:
  node index.js demo

Commands:
  demo    Run search engine demo
    `);
    process.exit(0);
  }

  if (command === 'demo') {
    console.log('\n🔍 SEARCH ENGINE DEMO\n');

    const index = new InvertedIndex();

    // Add documents
    index.addDocument('JavaScript is a programming language', { title: 'Doc 1' });
    index.addDocument('Python is also a programming language', { title: 'Doc 2' });
    index.addDocument('Machine learning with Python', { title: 'Doc 3' });

    // Search
    const results = index.search('programming');

    console.log('Search results for "programming":');
    results.forEach(r => {
      console.log(`  ${r.metadata.title}: score ${r.score}`);
    });

    console.log(`\nStats: ${index.getStats().documents} docs, ${index.getStats().terms} terms\n`);
  }
}

module.exports = { InvertedIndex, tokenize, removeStopWords, stem };

if (require.main === module) {
  runCLI();
}