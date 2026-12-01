import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDistanceMeters,
  calculateGlobalAverage,
  computeBadges,
  computeCatalogStats,
  computeContributorRankings,
  computeRankings,
  evaluateGoodDeal,
  formatPrix,
  getParfumAccent,
  getPriceLevel,
  groupRelevesByStore,
  inferEnseigneFromName,
  parseOverpassShops,
  resolveAuthorName,
} from './pricing';
import type { Releve } from '../types';

const sampleReleves: Releve[] = [
  {
    id: '1',
    parfum: "Pim's Orange",
    prix: 1.5,
    format: '150 g',
    nomMagasin: 'Lidl Nation',
    enseigne: 'Lidl',
    latitude: 48.848,
    longitude: 2.395,
    date: '2026-11-20T10:00:00.000Z',
    note: 'En promo',
  },
  {
    id: '2',
    parfum: "Pim's Framboise",
    prix: 2.0,
    format: '150 g',
    nomMagasin: 'Carrefour City Bastille',
    enseigne: 'Carrefour',
    latitude: 48.853,
    longitude: 2.369,
    date: '2026-11-21T12:00:00.000Z',
  },
  {
    id: '3',
    parfum: "Pim's Orange",
    prix: 2.5,
    format: '150 g',
    nomMagasin: 'Monoprix Marais',
    enseigne: 'Monoprix',
    latitude: 48.857,
    longitude: 2.358,
    date: '2026-11-22T15:30:00.000Z',
  },
];

test('calculateGlobalAverage computes accurate 2-decimal mean', () => {
  assert.equal(calculateGlobalAverage(sampleReleves), 2);
  assert.equal(calculateGlobalAverage([]), 0);
});

test('getPriceLevel classifies low, medium, and high relative to average', () => {
  assert.equal(getPriceLevel(1.5, 2.0), 'low');
  assert.equal(getPriceLevel(2.0, 2.0), 'medium');
  assert.equal(getPriceLevel(2.5, 2.0), 'high');
});

test('evaluateGoodDeal flags prices below flavor or global average', () => {
  const deal = evaluateGoodDeal(1.4, sampleReleves, "Pim's Orange");
  assert.equal(deal.isBonPlan, true);
  assert.equal(deal.referenceAverage, 2);
  assert.equal(deal.savingsEuros, 0.6);
  assert.equal(deal.savingsPercent, 30);

  const notDeal = evaluateGoodDeal(2.3, sampleReleves, "Pim's Orange");
  assert.equal(notDeal.isBonPlan, false);
});

test('groupRelevesByStore aggregates prices and assigns priceLevel', () => {
  const stores = groupRelevesByStore(sampleReleves);
  assert.equal(stores.length, 3);
  assert.equal(stores[0].nomMagasin, 'Lidl Nation');
  assert.equal(stores[0].priceLevel, 'low');
  assert.equal(stores[2].nomMagasin, 'Monoprix Marais');
  assert.equal(stores[2].priceLevel, 'high');
});

test('computeCatalogStats returns min, max, average, and best store per flavor', () => {
  const stats = computeCatalogStats(["Pim's Orange", "Pim's Poire"], sampleReleves);
  const orange = stats.find((s) => s.parfum === "Pim's Orange");
  const poire = stats.find((s) => s.parfum === "Pim's Poire");

  assert.ok(orange);
  assert.equal(orange.prixMin, 1.5);
  assert.equal(orange.prixMax, 2.5);
  assert.equal(orange.prixMoyen, 2);
  assert.equal(orange.meilleurMagasin?.nomMagasin, 'Lidl Nation');

  assert.ok(poire);
  assert.equal(poire.nombreReleves, 0);
  assert.equal(poire.prixMin, null);
});

test('computeRankings orders cheapest, most expensive, and enseignes', () => {
  const rankings = computeRankings(sampleReleves);
  assert.equal(rankings.globalAverage, 2);
  assert.equal(rankings.cheapestTop10[0].nomMagasin, 'Lidl Nation');
  assert.equal(rankings.expensiveTop10[0].nomMagasin, 'Monoprix Marais');
  assert.equal(rankings.byEnseigne[0].enseigne, 'Lidl');
});

test('computeBadges unlocks Premier Pim’s after first entry', () => {
  const badges = computeBadges(sampleReleves);
  const firstBadge = badges.find((b) => b.id === 'first-pims');
  assert.equal(firstBadge?.debloque, true);
  const tenStores = badges.find((b) => b.id === 'ten-stores');
  assert.equal(tenStores?.debloque, false);
});

test('parseOverpassShops extracts, deduplicates, infers enseigne, and sorts by distance', () => {
  const shops = parseOverpassShops(
    [
      {
        id: 101,
        type: 'node',
        lat: 48.8535,
        lon: 2.3695,
        tags: { name: 'Carrefour Express Bastille', shop: 'supermarket' },
      },
      {
        id: 102,
        type: 'way',
        center: { lat: 48.8531, lon: 2.3691 },
        tags: { name: 'Boulangerie du Coin', shop: 'bakery', 'addr:street': 'Rue de la Roquette' },
      },
    ],
    48.853,
    2.369
  );
  assert.equal(shops.length, 2);
  assert.equal(shops[0].nom, 'Boulangerie du Coin');
  assert.equal(shops[1].enseigne, 'Carrefour');
  assert.equal(inferEnseigneFromName('Super U Lyon'), 'Système U');
  assert.ok(calculateDistanceMeters(48.853, 2.369, 48.8531, 2.3691) < 30);
});

test('formatPrix formats euro amounts in French locale', () => {
  assert.equal(formatPrix(1.5), '1,50 €');
  assert.equal(formatPrix(2), '2,00 €');
});

test('getParfumAccent uses yellow for Pim’s Poire', () => {
  const poire = getParfumAccent("Pim's Poire");
  assert.equal(poire.dot, '#EAB308');
});

test('resolveAuthorName maps Firestore device IDs to human names with fallback', () => {
  const devices = [
    { id: 'dev-1111', nom: 'Amouri' },
    { id: 'dev-2222', nom: '' },
  ];
  assert.deepEqual(resolveAuthorName('dev-1111', devices), {
    nom: 'Amouri',
    isNamed: true,
  });
  assert.deepEqual(resolveAuthorName('dev-2222', devices), {
    nom: 'Appareil · 2222',
    isNamed: false,
  });
});

test('computeContributorRankings ranks devices by discoveries, stores, and deals', () => {
  const devices = [
    { id: 'dev-1', nom: 'Amouri' },
    { id: 'dev-2', nom: 'Camille' },
  ];
  const relevesWithAuthors = [
    { ...sampleReleves[0], clientId: 'dev-1' },
    { ...sampleReleves[1], clientId: 'dev-2' },
    { ...sampleReleves[2], clientId: 'dev-1' },
  ];
  const board = computeContributorRankings(relevesWithAuthors, devices);
  assert.equal(board.length, 3);
  assert.equal(board[0].nom, 'Amouri');
  assert.equal(board[0].nombreReleves, 2);
  assert.equal(board[0].magasinsVisites, 2);
  assert.equal(board[0].bonsPlans, 1);
  assert.equal(board[1].nom, 'Camille');
  assert.equal(board[1].nombreReleves, 1);
  assert.equal(board[2].nom, 'Alexis');
  assert.equal(board[2].nombreReleves, 0);
});

test('resolveAuthorName recognizes predefined Alexis device ID and allows Firestore override', () => {
  const alexisId = 'b464eaee-fddf-4af0-95e9-7cc616c8da61';
  assert.deepEqual(resolveAuthorName(alexisId, []), {
    nom: 'Alexis',
    isNamed: true,
  });
  assert.deepEqual(resolveAuthorName(alexisId, [{ id: alexisId, nom: '' }]), {
    nom: 'Alexis',
    isNamed: true,
  });
  assert.deepEqual(resolveAuthorName(alexisId, [{ id: alexisId, nom: 'Alexis Perso' }]), {
    nom: 'Alexis Perso',
    isNamed: true,
  });
});

