import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepareDataset, fictionalDataset } from '../src/core/datasets.js';
import { loadBrasil } from './helpers.js';

test('a base do Brasileirão 2027 é válida e completa', () => {
  const { ds, err } = prepareDataset(loadBrasil());
  assert.equal(err, undefined);
  assert.equal(ds.divisions.length, 2);
  assert.equal(ds.divisions[0].clubs.length, 20);
  assert.equal(ds.divisions[1].clubs.length, 20);
  assert.ok(ds.foreign.length >= 51);
});

test('o formato antigo (só "clubs") ganha Série B e estrangeiros gerados', () => {
  const old = { clubs: fictionalDataset().divisions[0].clubs };
  const { ds, err } = prepareDataset(old);
  assert.equal(err, undefined);
  assert.equal(ds.divisions[1].clubs.length, 20);
  assert.ok(ds.foreign.length >= 51);
});

test('rejeita base com número errado de clubes ou cores inválidas', () => {
  const d = fictionalDataset();
  d.divisions[0].clubs.pop();
  assert.match(prepareDataset(d).err, /exatamente 20 clubes/);
  const e = fictionalDataset();
  e.divisions[0].clubs[0].c1 = 'vermelho';
  assert.match(prepareDataset(e).err, /cores/);
});

test('rejeita jogador com posição inválida', () => {
  const d = fictionalDataset();
  d.divisions[1].clubs[0].players[0].pos = 'PNT';
  assert.match(prepareDataset(d).err, /posição/);
});
