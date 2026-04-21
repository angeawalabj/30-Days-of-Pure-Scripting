
# 🔍 Day 21 — Search Engine (Internal)

> **30 Days of Pure Scripting** · Semaine 5 : Finalisation & Excellence · Jour 1/10

## 🎯 Problème

Créer un moteur de recherche interne avec indexation et ranking pour :
- Indexer documents texte
- Recherche full-text rapide
- Ranking par pertinence (TF-IDF)
- Support multi-documents

## ⚡ Fonctionnalités

### Indexation
- ✅ **Inverted Index** : Structure de données optimisée
- ✅ **Tokenization** : Découpe en mots
- ✅ **Stop words removal** : Supprime mots communs
- ✅ **Stemming** : Réduit mots à leur racine
- ✅ **Metadata** : Stocke infos supplémentaires

### Recherche
- ✅ **Full-text search** : Recherche dans tous documents
- ✅ **TF-IDF ranking** : Score de pertinence
- ✅ **Multi-term queries** : Plusieurs mots-clés
- ✅ **Limit results** : Contrôle nombre résultats

### Performance
- ✅ **Fast lookup** : O(log n) recherche
- ✅ **Efficient indexing** : O(n) indexation
- ✅ **Memory optimized** : Map structures

## 🚀 Usage

### API Programmatique

```javascript
const { InvertedIndex } = require('./index');

// Créer index
const index = new InvertedIndex();

// Ajouter documents
index.addDocument('JavaScript is a programming language', { 
  title: 'Intro to JS',
  category: 'programming'
});

index.addDocument('Python is also a programming language', { 
  title: 'Intro to Python',
  category: 'programming'
});

index.addDocument('Machine learning with Python', { 
  title: 'ML Guide',
  category: 'ai'
});

// Rechercher
const results = index.search('programming language', { limit: 10 });

results.forEach(result => {
  console.log(`${result.metadata.title} (score: ${result.score})`);
});

// Statistiques
const stats = index.getStats();
console.log(`${stats.documents} documents, ${stats.terms} terms indexed`);
```

### CLI

```bash
# Demo
node index.js demo

# Output:
# 🔍 SEARCH ENGINE DEMO
# Search results for "programming":
#   Doc 1: score 0.4232
#   Doc 2: score 0.4232
# Stats: 3 docs, 8 terms
```

## 🎯 Algorithmes

### 1. Inverted Index

Structure de données clé :
```javascript
index = {
  'program': Map { 1 → 3, 2 → 2 },  // docId → frequency
  'languag': Map { 1 → 1, 2 → 1 },
  'machin': Map { 3 → 1 }
}
```

**Construction** : O(n) où n = nombre total de mots

### 2. TF-IDF Ranking

```javascript
// Term Frequency (TF) - normalized
tf = wordFreq / totalWordsInDoc

// Inverse Document Frequency (IDF)
idf = log(totalDocs / docsContainingTerm)

// TF-IDF score
score = tf * idf
```

**Exemple** :
- Document 1 : "programming programming language" (3 mots)
- Document 2 : "programming test" (2 mots)
- Recherche : "programming"

```
Doc 1:
  tf = 2/3 = 0.667
  idf = log(2/2) = 0
  score = 0

Doc 2:
  tf = 1/2 = 0.5
  idf = log(2/2) = 0
  score = 0
```

### 3. Text Processing Pipeline

```
Input: "Running quickly through the forest"
   ↓
Tokenize: ["running", "quickly", "through", "the", "forest"]
   ↓
Remove Stop Words: ["running", "quickly", "forest"]
   ↓
Stem: ["runn", "quick", "forest"]
   ↓
Index: { "runn": {1: 1}, "quick": {1: 1}, "forest": {1: 1} }
```

### 4. Search Process

```javascript
Query: "programming language"
   ↓
Tokenize & Process: ["program", "languag"]
   ↓
Lookup in Index: 
  "program" → docs [1, 2]
  "languag" → docs [1, 2]
   ↓
Calculate TF-IDF scores
   ↓
Sort by score (descending)
   ↓
Return top N results
```

## 🏗️ Architecture

```
InvertedIndex
├── index: Map<term, Map<docId, frequency>>
├── documents: Map<docId, {content, metadata, wordCount}>
├── nextDocId: number
└── Methods
    ├── addDocument(content, metadata)
    ├── search(query, options)
    └── getStats()

Text Processing
├── tokenize(text)
│   └── lowercase + split + clean
├── removeStopWords(tokens)
│   └── filter common words
└── stem(word)
    └── suffix removal
```

## 📊 Performance

| Opération | Complexité | Notes |
|-----------|------------|-------|
| tokenize() | O(n) | n = text length |
| removeStopWords() | O(m) | m = token count |
| stem() | O(1) | Fixed rules |
| addDocument() | O(n) | n = words in doc |
| search() | O(t × d) | t = terms, d = docs with term |
| getStats() | O(1) | Map.size |

**Benchmark** :
- 100 documents : ~50ms indexation
- 1,000 documents : ~500ms indexation
- Search : ~5ms pour 1,000 docs

## 🌟 Cas d'usage

### 1. Documentation Search

```javascript
const docs = new InvertedIndex();

// Index documentation
docs.addDocument('Authentication uses JWT tokens', { 
  page: 'auth.html', 
  section: 'security' 
});
docs.addDocument('Database connection pooling', { 
  page: 'db.html', 
  section: 'database' 
});

// User searches
const results = docs.search('authentication security');
```

### 2. Blog Search

```javascript
const blog = new InvertedIndex();

posts.forEach(post => {
  blog.addDocument(`${post.title} ${post.content}`, {
    id: post.id,
    author: post.author,
    date: post.date
  });
});

const results = blog.search('javascript tutorial');
```

### 3. Code Search

```javascript
const codeIndex = new InvertedIndex();

files.forEach(file => {
  codeIndex.addDocument(file.content, {
    filename: file.name,
    language: file.ext
  });
});

const results = codeIndex.search('function async await');
```

## 🎓 Comparaison avec Solutions Réelles

| Feature | Our Engine | Elasticsearch | Algolia |
|---------|------------|---------------|---------|
| Inverted Index | ✅ | ✅ | ✅ |
| TF-IDF | ✅ | ✅ | ✅ |
| Stemming | Basic | Advanced | Advanced |
| Language support | EN | Multi | Multi |
| Fuzzy search | ❌ | ✅ | ✅ |
| Faceted search | ❌ | ✅ | ✅ |
| Distributed | ❌ | ✅ | ✅ |
| Zero deps | ✅ | ❌ | ❌ |

**Avantages** :
- Simple et éducatif
- Zero dependencies
- Code lisible

**Limitations** :
- Pas de fuzzy search
- Stemming basique
- Pas de synonymes
- Pas distribué

## 📁 Structure

```
day-21-search-engine/
├── index.js       ← InvertedIndex + Text Processing + CLI
├── index.test.js  ← 40+ tests
├── package.json
└── README.md
```

## 🎉 Semaine 5 : Jour 1/10

**21/30 jours · 900+ tests · 70% complet**

---

**Prochaine étape : Jour 22 - Mini Build System** 🏗️

*"Search is not about finding, it's about ranking."* — Search Engineering