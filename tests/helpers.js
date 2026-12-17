// Utilidades dos testes: carrega a base do Brasileirão e cria uma carreira nova.
import fs from 'node:fs';
import { prepareDataset } from '../src/core/datasets.js';
import { newGame } from '../src/core/career.js';
import { setSeed } from '../src/core/util.js';

// semente fixa: os testes ficam reproduzíveis
setSeed(1234);

export function loadBrasil() {
  const raw = JSON.parse(fs.readFileSync(new URL('../public/data/brasil-2027.json', import.meta.url), 'utf8'));
  return raw;
}

/** Cria uma carreira com o clube de índice `my` (0–19 Série A, 20–39 Série B). */
export function freshGame(my = 4) {
  const { ds, err } = prepareDataset(structuredClone(loadBrasil()));
  if (err) throw new Error(err);
  newGame('Teste', my, ds);
}
