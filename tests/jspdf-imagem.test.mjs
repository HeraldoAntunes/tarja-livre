// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// Auditoria externa de 15/12/2026, achado 01: o jsPDF 4.2.1, quando a imagem chega sem nome, reconhece a imagem por um
// resumo que lê só parte dos bytes e reaproveita a de outra página quando o resumo coincide. Duas páginas quase iguais
// (formulário, fichas) saíam com a mesma imagem, e com a tarja da primeira. Este teste prova o comportamento do jsPDF
// do vendor e confere que o programa dá a cada página um nome próprio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(fileURLToPath(import.meta.url), '..', '..');
globalThis.window = globalThis;
runInThisContext(readFileSync(join(RAIZ, 'vendor', 'jspdf', 'jspdf.umd.min.js'), 'utf8'));
const { jsPDF } = globalThis.jspdf;

// JPEG mínimo válido (1 × 1), e o mesmo com um byte trocado perto do fim: o resumo do jsPDF não lê essa parte
const base = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=', 'base64');
const outro = Buffer.from(base); outro[outro.length - 3] ^= 0x01;

function imagens(nomes) {
  const pdf = new jsPDF({ unit: 'pt', format: [100, 100], compress: true });
  pdf.addImage(new Uint8Array(base), 'JPEG', 0, 0, 100, 100, nomes?.[0], 'FAST');
  pdf.addPage([100, 100]);
  pdf.addImage(new Uint8Array(outro), 'JPEG', 0, 0, 100, 100, nomes?.[1], 'FAST');
  return (pdf.output().match(/\/Subtype \/Image/g) || []).length;
}

test('jsPDF do vendor: sem nome, a segunda página reaproveita a imagem da primeira', () => {
  assert.equal(imagens(), 1, 'se um dia o jsPDF corrigir isto, o teste avisa (o nome por página continua valendo)');
});

test('jsPDF do vendor: com um nome por página, cada página tem a sua imagem', () => {
  assert.equal(imagens(['p1', 'p2']), 2);
});

test('o programa dá nome próprio à imagem de cada página e confere a quantidade de imagens', () => {
  const app = readFileSync(join(RAIZ, 'src', 'app.js'), 'utf8');
  const chamadas = app.match(/addImage\([^;]*\);/g) || [];
  assert.ok(chamadas.length >= 1);
  for (const c of chamadas) assert.doesNotMatch(c, /undefined/, 'addImage sem nome: ' + c);
  assert.match(app, /imagensNoPdf\(/, 'conferência da quantidade de imagens no PDF gerado');
});
