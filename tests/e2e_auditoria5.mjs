// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// 5ª auditoria externa (15/12/2026), achado 02: os PDFs exatos do auditor (tests/fixtures/auditoria-5, sintéticos,
// só endereços .test), no navegador de verdade. Na rc.3, "financeiro" ficava legível em enfase, recuo, triplo, conta,
// dois-juntos e fim-folha. Desde a decisão do professor de 16/12/2026 (7ª auditoria), o e-mail sai da busca
// automática: para cada PDF, a procura não sugere tarja de e-mail, e o aviso lista as páginas com o endereço (também as
// duas da virada, em fim-folha). A tarja à mão, salva e conferida pixel a pixel, está no e2e_auditoria7.
// Uso: node tests/e2e_auditoria5.mjs [pasta]   (TARJA_HTML=arquivo.html para rodar contra outro HTML)
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { RAIZ, montar, abrirNavegador } from './navegador.mjs';
import { conferirAvisoEmail, FIM_DA_PROCURA } from './aviso_email.mjs';

const SAIDA = process.argv[2] || join(RAIZ, 'files', 'e2e-auditoria5');
mkdirSync(SAIDA, { recursive: true });
const PASTA = join(RAIZ, 'tests', 'fixtures', 'auditoria-5');
// a página só tem o endereço (os da rodada que vazavam e os controles)
const SO_ENDERECO = ['enfase', 'recuo', 'realce', 'relevo', 'marca', 'marca-cor', 'separador', 'celular', 'triplo',
  'tres-trechos', 'duas-fontes', 'espaco-minimo', 'destaque', 'conta', 'caixa', 'um-radical', 'um-nome', 'misto',
  'espaco-fino', 'estilo', 'estilo-intervalo', 'dois-juntos', 'separador-dois', 'negrito', 'sem-espaco', 'triplo-justo'];
const CASOS = [
  ...SO_ENDERECO.map((nome) => ({ nome, paginas: [{ pagina: 0 }] })),
  // o endereço partido na virada: o fim da página 1 e a página 2
  { nome: 'fim-folha', paginas: [{ pagina: 0 }, { pagina: 1 }] },
  { nome: 'celula', paginas: [{ pagina: 0 }, { pagina: 1 }] },
  { nome: 'duas-paginas', paginas: [{ pagina: 1 }] },
];

if (!process.env.TARJA_HTML) montar();
const n = await abrirNavegador(SAIDA);
await n.abrirPrograma(process.env.TARJA_HTML || undefined);
const falhas = [];
for (const caso of CASOS) {
  const arquivo = caso.nome + '.pdf';
  await n.enviarArquivo(readFileSync(join(PASTA, arquivo)), arquivo);
  await n.ate(`document.getElementById('nomeArquivo').textContent === '${arquivo}' && document.getElementById('tela').dataset.pagina === '1'`, 'abrir ' + arquivo, 30000);
  await n.clicar('btProcurar');
  await n.ate(FIM_DA_PROCURA, 'procurar ' + arquivo, 30000);
  falhas.push(...(await conferirAvisoEmail(n, caso.nome, caso.paginas.map((p) => p.pagina + 1))));
  n.responder(true);
  await n.clicar('btFechar');
  n.esquecerRespostas();
  await n.ate(`![...document.querySelectorAll('#abas .aba')].some((a) => a.textContent.includes('${arquivo}'))`, 'fechar ' + arquivo);
}
await n.fechar();
if (falhas.length) {
  console.log(falhas.map((f) => 'FALHA: ' + f).join('\n'));
  assert.fail(`e-mail na busca automática ou aviso de páginas errado em ${falhas.length} caso(s)`);
}
console.log(`auditoria 5: ${CASOS.length} PDFs do auditor sem sugestão de e-mail e com o aviso das páginas certo`);
