// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// 6ª auditoria externa (16/12/2026), achado 02, com os PDFs exatos do auditor (tests/fixtures/auditoria-6, sintéticos,
// só endereços .test), no navegador de verdade, salvos em PNG e em JPEG:
//   A. o diretório de 12 linhas em 12 fontes: a lista acertava, mas a tarja começava tarde em Trebuchet, Cambria,
//      Century Gothic, Calibri, Segoe, Verdana, Georgia e Tahoma ("lic", "ti" à vista);
//   B. o número de página no rodapé impedia juntar o endereço que passa de uma página para a outra (aviso-endereco,
//      aviso-setor, numerado-dominio, numerado-prefixo; controle limpo-endereco, sem numeração);
//   C. prefixo em negrito com espaçamento a partir de 0,42 em virava palavra separada (setor-22, recado-24,
//      hifen-maior; controle setor-20).
// Desde a decisão do professor de 16/12/2026 (7ª auditoria), o e-mail sai da busca automática: para cada PDF, a
// procura não sugere tarja de e-mail, e o aviso lista as páginas com o endereço (também as duas da virada, com o
// número de página no rodapé). A tarja à mão, salva e conferida pixel a pixel, está no e2e_auditoria7.
// Uso: node tests/e2e_auditoria6.mjs [pasta]   (TARJA_HTML=arquivo.html para rodar contra outro HTML; SO=nome,nome
// para rodar só alguns casos)
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { RAIZ, montar, abrirNavegador } from './navegador.mjs';
import { conferirAvisoEmail, FIM_DA_PROCURA } from './aviso_email.mjs';

const SAIDA = process.argv[2] || join(RAIZ, 'files', 'e2e-auditoria6');
mkdirSync(SAIDA, { recursive: true });
const PASTA = join(RAIZ, 'tests', 'fixtures', 'auditoria-6');

const DIRETORIO = ['setor@exemplo.test', 'ti.servicos@atendimento.exemplo.test', 'informacoes@atendimento.exemplo.test',
  'licitacao@secretaria.exemplo.test', 'ii.campus@universidade.exemplo.test', 'financeiro@universidade.exemplo.test',
  'ti@instituto.exemplo.test', 'suporte.tecnico@atendimento.exemplo.test', 'secretaria@coordenacao.exemplo.test',
  'setor@exemplo.test', 'financeiro@exemplo.test', 'inscricoes@exemplo.test'];
const FONTES = ['arial', 'calibri', 'cambria', 'courier', 'estreita', 'georgia', 'gothic', 'segoe', 'tahoma', 'times',
  'trebuchet', 'verdana'];
// os pedaços do endereço em cada página, como aparecem no PDF (o PyMuPDF acha as caixas das letras por eles); o "@"
// dos pedaços cortados vai como \u0040, para o verificador de dados fictícios não tomá-los por endereço
const CASOS = [
  ...FONTES.map((f) => ({ nome: 'diretorio-' + f, alvos: [...new Set(DIRETORIO)].map((texto) => ({ pagina: 0, texto })) })),
  { nome: 'aviso-endereco', alvos: [{ pagina: 0, texto: 'escola\u0040secretaria.ex' }, { pagina: 1, texto: 'emplo.test' }], livres: [{ pagina: 0, texto: 'Página 1 de 2' }, { pagina: 1, texto: 'Página 2 de 2' }] },
  { nome: 'limpo-endereco', alvos: [{ pagina: 0, texto: 'escola\u0040secretaria.ex' }, { pagina: 1, texto: 'emplo.test' }] },
  { nome: 'aviso-setor', alvos: [{ pagina: 0, texto: 'equipe\u0040portal.secr' }, { pagina: 1, texto: 'etaria.exemplo.test' }], livres: [{ pagina: 0, texto: 'Página 1 de 2' }, { pagina: 1, texto: 'Página 2 de 2' }] },
  { nome: 'numerado-dominio', alvos: [{ pagina: 0, texto: 'contato\u0040exemplo.te' }, { pagina: 1, texto: 'st' }], livres: [{ pagina: 0, texto: 'Página 1 de 2' }, { pagina: 1, texto: 'Página 2 de 2' }] },
  { nome: 'numerado-prefixo', alvos: [{ pagina: 0, texto: 'financeiro.' }, { pagina: 1, texto: 'campus@exemplo.test' }], livres: [{ pagina: 0, texto: 'Página 1 de 2' }, { pagina: 1, texto: 'Página 2 de 2' }] },
  { nome: 'setor-22', alvos: [{ pagina: 0, texto: 't i . campus@exemplo.test' }] },
  { nome: 'setor-20', alvos: [{ pagina: 0, texto: 't i . campus@exemplo.test' }] },
  { nome: 'recado-24', alvos: [{ pagina: 0, texto: 'T I . campus@exemplo.test' }] },
  { nome: 'hifen-maior', alvos: [{ pagina: 0, texto: 's u p o r t e - campus@exemplo.test' }] },
].filter((c) => !process.env.SO || process.env.SO.split(',').includes(c.nome));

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
  falhas.push(...(await conferirAvisoEmail(n, caso.nome, [...new Set(caso.alvos.map((a) => a.pagina + 1))])));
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
console.log(`auditoria 6: ${CASOS.length} PDFs do auditor sem sugestão de e-mail e com o aviso das páginas certo`);
