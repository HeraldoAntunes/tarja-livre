// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// 8ª auditoria externa (17/12/2026), com as entradas do auditor (tests/fixtures/auditoria-8, sintéticas, só endereços
// .test; o esperado.json traz as páginas de referência do auditor, de medicoes/buscas.csv e do relatório, e as páginas
// com "@" lidas pelo PyMuPDF). Para cada PDF, a procura com a caixa E-mail marcada e desmarcada:
//   R8-01 e R8-02: as sugestões dos outros tipos (CPF, CEP, telefone...) são as mesmas nas duas: o e-mail, só no
//                  aviso, nunca tira nem esconde outro dado (ficha-*, campo-*, nota-*, txt-*);
//   R8-03: com a caixa marcada, o aviso lista todas as páginas de referência, também as duas de um endereço partido
//          com outro texto entre as partes (virada-*); página a mais só se tiver "@" ou for vizinha de uma certa;
//   controle: o número de CPF colado ao "@" de um endereço (texto-numerico) sem sugestão parcial de CPF.
// Roda duas vezes: no HTML comum, sem as páginas só de imagem, e no HTML com OCR, com o OCR ligado e com elas
// (digital*, virada-mista, virada-scan). No exe (TARJA_EXE), uma vez, com o OCR ligado. Com TARJA_HTML, uma vez, com o
// OCR ligado só se TARJA_OCR=1.
// Uso: node tests/e2e_auditoria8.mjs [pasta]   (TARJA_HTML=arquivo.html; TARJA_OCR=1; SO=nome,nome)
import { readFileSync, readdirSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { RAIZ, montar, abrirNavegador } from './navegador.mjs';
import { FIM_DA_PROCURA } from './aviso_email.mjs';

const SAIDA = process.argv[2] || join(RAIZ, 'files', 'e2e-auditoria8');
mkdirSync(SAIDA, { recursive: true });
const PASTA = join(RAIZ, 'tests', 'fixtures', 'auditoria-8');
const ESPERADO = JSON.parse(readFileSync(join(PASTA, 'esperado.json'), 'utf8'));
const todosCasos = (OCR) => readdirSync(PASTA).filter((f) => f.endsWith('.pdf')).map((f) => f.slice(0, -4))
  .filter((nome) => ESPERADO[nome] && (OCR || !ESPERADO[nome].imagem))
  .filter((nome) => !process.env.SO || process.env.SO.split(',').includes(nome));

const abrir = async (OCR) => {
  await n.abrirPrograma(process.env.TARJA_HTML || (OCR ? join(RAIZ, 'dist', 'Tarja Livre com OCR.html') : undefined));
  if (OCR) await n.js("(() => { const c = document.getElementById('ocrLigado'); if (c && !c.checked) c.click(); })()");
};
const caixaEmail = (ligar) => n.js(`(() => { const c = document.querySelector('#tipos input[value="email"]'); if (c.checked !== ${ligar}) c.click(); return c.checked; })()`);
const procurar = async (arquivo, OCR) => {
  await n.clicar('btProcurar');
  await n.ate(FIM_DA_PROCURA, 'procurar ' + arquivo, OCR ? 240000 : 60000);
  const sugestoes = JSON.parse(await n.js("JSON.stringify([...document.querySelectorAll('#listaSugestoes .sugestao')].map((s) => s.querySelector('.onde')?.textContent.split(' · ').slice(0, 2).join(' · ') + ' | ' + (s.querySelector('.trecho')?.textContent || '')))"));
  const aviso = await n.js("(() => { const a = document.getElementById('avisoEmail'); return a && !a.hidden ? a.textContent : ''; })()");
  return { sugestoes: sugestoes.map((t) => t.replace(/ \(vista\)/, '')).sort(), aviso };
};
const falhas = [];
let n, total = 0;
const MODOS = process.env.TARJA_EXE ? [true] : process.env.TARJA_HTML ? [process.env.TARJA_OCR === '1'] : [false, true];
if (!process.env.TARJA_HTML) montar();
for (const OCR of MODOS) {
const CASOS = todosCasos(OCR);
total += CASOS.length;
n = await abrirNavegador(SAIDA);
await abrir(OCR);
for (const [i, nome] of CASOS.entries()) {
  if (i && i % 10 === 0) { await n.fechar(); n = await abrirNavegador(SAIDA); await abrir(OCR); }
  const arquivo = nome + '.pdf';
  const esp = ESPERADO[nome];
  await n.enviarArquivo(readFileSync(join(PASTA, arquivo)), arquivo);
  await n.ate(`document.getElementById('nomeArquivo').textContent === '${arquivo}' && document.getElementById('tela').dataset.pagina === '1'`, 'abrir ' + arquivo, 30000);
  await caixaEmail(true);
  const com = await procurar(arquivo, OCR);
  await caixaEmail(false);
  const sem = await procurar(arquivo, OCR);
  await caixaEmail(true);
  // R8-01 e R8-02: a caixa E-mail não muda as sugestões dos outros tipos
  if (JSON.stringify(com.sugestoes) !== JSON.stringify(sem.sugestoes)) {
    falhas.push(`${nome}${OCR ? ' (OCR)' : ''}: com E-mail ${JSON.stringify(com.sugestoes)}, sem E-mail ${JSON.stringify(sem.sugestoes)}`);
  }
  if (com.sugestoes.some((s) => /E-mail/.test(s))) falhas.push(`${nome}${OCR ? ' (OCR)' : ''}: sugestão de e-mail`);
  // R8-03: o aviso com as páginas de referência
  const m = /^Há endereço de e-mail nas? páginas? ([\d, ]+): tarje à mão\.$/.exec(com.aviso || '');
  const listadas = m ? m[1].split(',').map(Number) : [];
  const faltam = esp.paginas.filter((p) => !listadas.includes(p));
  const sobram = listadas.filter((p) => !esp.paginas.includes(p) && !esp.arroba.includes(p) && !esp.paginas.some((q) => Math.abs(q - p) === 1));
  if (faltam.length || sobram.length || (!esp.paginas.length && listadas.length && !esp.arroba.length)) {
    falhas.push(`${nome}${OCR ? ' (OCR)' : ''}: aviso ${JSON.stringify(com.aviso)}; referência ${esp.paginas.join(', ') || 'nenhuma'}` +
      (faltam.length ? `; faltam ${faltam.join(', ')}` : '') + (sobram.length ? `; sobram ${sobram.join(', ')}` : ''));
  }
  // controle: o número colado ao endereço não vira CPF partido
  if (nome === 'texto-numerico' && com.sugestoes.length) falhas.push(`${nome}${OCR ? ' (OCR)' : ''}: sugestão parcial ${JSON.stringify(com.sugestoes)}`);
  n.responder(true);
  await n.clicar('btFechar');
  n.esquecerRespostas();
  await n.ate(`![...document.querySelectorAll('#abas .aba')].some((a) => a.textContent.includes('${arquivo}'))`, 'fechar ' + arquivo);
}
await n.fechar();
}
if (falhas.length) {
  console.log(falhas.map((f) => 'FALHA: ' + f).join('\n'));
  assert.fail(`8ª auditoria: ${falhas.length} caso(s) com o e-mail escondendo outro dado ou o aviso de páginas errado`);
}
console.log(`auditoria 8: ${total} buscas (${MODOS.map((o) => (o ? 'com OCR' : 'sem OCR')).join(' e ')}) em PDFs com as mesmas sugestões com e sem a caixa E-mail e o aviso das páginas certo`);
