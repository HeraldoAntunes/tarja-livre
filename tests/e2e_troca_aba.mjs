// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// 5ª auditoria externa (15/12/2026), achado 03: com a oferta "Quer recuperar as marcas?" sem resposta, sair da aba e
// voltar relia do banco a cópia que já somava as marcas desta edição; a gravação seguinte somava de novo, e uma marca
// desfeita voltava na recuperação (na rc.3: 4 registros para 2 marcas). Aqui: 1 marca guardada, oferta pendente, 2
// novas, outra aba e volta, desfazer a última, download recusado, fechar e reabrir: a oferta tem 2 marcas e
// "Recuperar" traz as 2, sem cópia e sem a desfeita. PDFs fictícios, feitos aqui pelo jsPDF da página.
// Uso: node tests/e2e_troca_aba.mjs [pasta]   (TARJA_HTML=arquivo.html para rodar contra outro HTML)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { RAIZ, montar, abrirNavegador } from './navegador.mjs';

const SAIDA = process.argv[2] || join(RAIZ, 'files', 'e2e-troca-aba');
mkdirSync(SAIDA, { recursive: true });
if (!process.env.TARJA_HTML) montar();
const n = await abrirNavegador(SAIDA);
await n.abrirPrograma(process.env.TARJA_HTML || undefined);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const falhas = [];
const confere = (ok, msg) => { if (!ok) { falhas.push(msg); console.log('FALHA: ' + msg); } };

const pdf = async (texto) => Buffer.from(await n.js(`(() => { const p = new jspdf.jsPDF({ unit: 'pt', format: 'a5' });
  p.text(${JSON.stringify(texto)}, 40, 60); return p.output('datauristring').split(',')[1]; })()`), 'base64');
const folha = await pdf('folha de teste');
const ficha = await pdf('ficha de teste');
const aba = (nome) => `[...document.querySelectorAll('#abas .aba')].find((a) => a.textContent.includes('${nome}'))`;
const marcas = () => n.js(`[...document.querySelectorAll('.mini-pag .selo')].reduce((s, e) => s + Number(e.textContent || 0), 0)`);
const oferta = () => n.texto('andamentoTexto');

await n.cdp('Browser.setDownloadBehavior', { behavior: 'deny', downloadPath: n.baixados, eventsEnabled: true });
const salvarRecusadoEFechar = async (rotulo) => {
  await espera(2500);   // o andamento grava até 2 s depois da mudança
  if (!(await n.js(`document.getElementById('revisei').checked`))) await n.clicar('revisei');
  await n.clicar('btSalvar');
  await n.ate("!document.body.classList.contains('ocupado')", 'download recusado: ' + rotulo, 60000);
  n.responder(true);
  await n.clicar('btFechar');
  n.esquecerRespostas();
  await n.ate(`!${aba('folha.pdf')}`, 'fechar: ' + rotulo);
};
const reabrir = async () => {
  await n.enviarArquivo(folha, 'folha.pdf');
  await n.ate("document.getElementById('nomeArquivo').textContent === 'folha.pdf' && !document.getElementById('andamento').hidden", 'oferta ao reabrir');
};

// 1 marca no alto, guardada
await n.enviarArquivo(folha, 'folha.pdf');
await n.ate("document.getElementById('nomeArquivo').textContent === 'folha.pdf' && document.getElementById('tela').dataset.pagina === '1'", 'abrir folha');
await n.arrastar(0.2, 0.1, 0.6, 0.15);
await salvarRecusadoEFechar('primeira marca');
await reabrir();
confere(/^Este arquivo tem 1 marca/.test(await oferta()), `oferta com 1 marca (${await oferta()})`);

// oferta sem resposta, 2 novas, outra aba e volta
await n.arrastar(0.2, 0.45, 0.6, 0.5);
await n.arrastar(0.2, 0.85, 0.6, 0.9);
await espera(2500);
await n.enviarArquivo(ficha, 'ficha.pdf');
await n.ate("document.getElementById('nomeArquivo').textContent === 'ficha.pdf'", 'abrir a outra aba');
await n.js(`${aba('folha.pdf')}.querySelector('.aba-nome').click()`);
await n.ate("document.getElementById('nomeArquivo').textContent === 'folha.pdf'", 'voltar à aba');
await espera(500);
confere(!(await n.js("document.getElementById('andamento').hidden")) && /^Este arquivo tem 1 marca/.test(await oferta()),
  `ao voltar à aba, a oferta continua com a 1 de antes (${await oferta()})`);
confere(await marcas() === 2, 'as 2 novas continuam na tela');

// desfazer a última, download recusado, fechar e reabrir
await n.clicar('btDesfazer');
confere(await marcas() === 1, 'desfazer tira a de baixo');
await salvarRecusadoEFechar('depois da troca de aba');
await reabrir();
confere(/^Este arquivo tem 2 marca/.test(await oferta()), `oferta com a de antes e a nova que ficou (${await oferta()})`);
await n.clicar('btRecuperar');
await espera(300);
confere(await marcas() === 2, `voltaram 2 marcas, sem cópia e sem a desfeita (${await marcas()})`);
// com a cópia dobrada ou a desfeita de volta, seriam 3 ou 4 (na rc.3, 4)
await n.fechar();
assert.deepEqual(falhas, []);
console.log('troca de aba: tudo certo (oferta preservada ao voltar à aba, desfeita não volta, sem cópia)');
