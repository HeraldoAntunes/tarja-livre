// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// 9ª auditoria externa (17/12/2026), com as entradas do auditor (tests/fixtures/auditoria-9, sintéticas):
//   R9-01: numa tabela com colunas próximas (vão de 1,26 a 1,76 pt), o CPF e o começo do e-mail da coluna vizinha
//          viravam uma palavra só, e o CPF deixava de ser sugerido. Em cadastro-minimo, -justo, -estreita e -larga, o
//          CPF tem de ser sugerido com a caixa E-mail marcada e desmarcada (cadastro-vazio, sem margem nenhuma entre as
//          células, falha também na 1.2.4 e fica de fora);
//   R9-04: a folha dava à última procura as tarjas das anteriores. Em ret-4: procurar só CPF e aceitar, procurar só
//          E-mail, salvar; fechar, reabrir, recuperar e salvar de novo. As duas folhas têm de dar a tarja à procura de
//          CPF, e nenhuma à de e-mail.
// Uso: node tests/e2e_auditoria9.mjs [pasta]   (TARJA_HTML=arquivo.html para rodar contra outro HTML)
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { RAIZ, montar, abrirNavegador } from './navegador.mjs';
import { FIM_DA_PROCURA } from './aviso_email.mjs';

const SAIDA = process.argv[2] || join(RAIZ, 'files', 'e2e-auditoria9');
mkdirSync(SAIDA, { recursive: true });
const PASTA = join(RAIZ, 'tests', 'fixtures', 'auditoria-9');
if (!process.env.TARJA_HTML) montar();
const n = await abrirNavegador(SAIDA);
await n.abrirPrograma(process.env.TARJA_HTML || undefined);
const falhas = [];
const tipos = (lista) => n.js(`(() => { for (const c of document.querySelectorAll('#tipos input')) { if (c.checked !== ${JSON.stringify(lista)}.includes(c.value)) c.click(); } })()`);
const sugestoes = async () => JSON.parse(await n.js("JSON.stringify([...document.querySelectorAll('#listaSugestoes .sugestao')].map((s) => s.textContent))"));
const abrir = async (arquivo) => {
  await n.enviarArquivo(readFileSync(join(PASTA, arquivo)), arquivo);
  await n.ate(`document.getElementById('nomeArquivo').textContent === '${arquivo}' && document.getElementById('tela').dataset.pagina === '1'`, 'abrir ' + arquivo, 30000);
};
const fechar = async (arquivo) => {
  n.responder(true, true);
  await n.clicar('btFechar');
  n.esquecerRespostas();
  await n.ate(`![...document.querySelectorAll('#abas .aba')].some((a) => a.textContent.includes('${arquivo}'))`, 'fechar ' + arquivo);
};
const procurar = async (arquivo) => {
  await n.clicar('btProcurar');
  await n.ate(FIM_DA_PROCURA, 'procurar ' + arquivo, 60000);
};

// R9-01
for (const nome of ['cadastro-minimo', 'cadastro-justo', 'cadastro-estreita', 'cadastro-larga']) {
  const arquivo = nome + '.pdf';
  await abrir(arquivo);
  for (const comEmail of [true, false]) {
    await tipos(comEmail ? ['cpf', 'cnpj', 'rg', 'email', 'telefone', 'cep', 'pis', 'titulo', 'cnh'] : ['cpf', 'cnpj', 'rg', 'telefone', 'cep', 'pis', 'titulo', 'cnh']);
    await procurar(arquivo);
    const s = await sugestoes();
    if (!s.some((t) => /CPF/.test(t) && /123\.456\.789-09/.test(t))) falhas.push(`${nome} (E-mail ${comEmail ? 'marcado' : 'desmarcado'}): sem a sugestão do CPF: ${JSON.stringify(s)}`);
  }
  await fechar(arquivo);
}

// R9-04
const folhaDe = (b64) => n.js(`(async () => { const s = atob('${b64}'); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  const d = await pdfjsLib.getDocument({ data: u, isEvalSupported: false }).promise;
  return (await (await d.getPage(d.numPages)).getTextContent()).items.map((x) => x.str).join(' ').replace(/\\s+/g, ' '); })()`);
const salvar = async () => {
  const total = Number(await n.js("document.getElementById('infoPaginas').textContent")) || 1;
  for (let k = 0; k < 4 && (await n.js("document.getElementById('infoVistas').textContent")) !== `${total} de ${total}`; k++) await n.tecla('ArrowRight', 'ArrowRight', 39);
  if (!(await n.js("document.getElementById('revisei').checked"))) await n.clicar('revisei');
  await n.clicar('btSalvar');
  const bytes = await n.esperarDownload('documento-tarjado.pdf', 60000);
  await n.ate("!document.body.classList.contains('ocupado')", 'fim do salvar', 30000);
  return folhaDe(bytes.toString('base64'));
};
await n.js("(() => { for (const id of ['guardarAndamento', 'folha']) { const c = document.getElementById(id); if (!c.checked) c.click(); } })()");
await abrir('ret-4.pdf');
await tipos(['cpf']);
await procurar('ret-4.pdf');
await n.conferirSugestoes();
await n.clicar('btAceitarMarcadas');
await n.ate("document.getElementById('resumoAchados').textContent === 'Nenhuma sugestão pendente.'", 'aceitar o CPF', 10000);
await tipos(['email']);
await procurar('ret-4.pdf');
const conferir = (folha, rotulo, recuperada) => {
  const r = recuperada ? ' \\(feita antes de o andamento ser recuperado\\)' : '';
  if (!new RegExp(`Procura automática 1${r}: CPF\\. Sugestões dela: [^.]*\\. Tarjas vindas dela: 1\\.`).test(folha)) falhas.push(`${rotulo}: a procura de CPF sem a tarja dela: ${folha.slice(0, 700)}`);
  if (!new RegExp(`Procura automática 2${r}: E-mail\\. Sugestões dela: [^.]*\\. Tarjas vindas dela: 0\\.`).test(folha)) falhas.push(`${rotulo}: a procura de e-mail com tarja: ${folha.slice(0, 700)}`);
};
conferir(await salvar(), 'ret-4, primeira cópia', false);
await fechar('ret-4.pdf');
await abrir('ret-4.pdf');
await n.ate("!document.getElementById('andamento').hidden", 'a oferta de recuperar', 10000);
await n.clicar('btRecuperar');
// R9-07: o aviso das páginas com e-mail volta com o andamento
const avisoRec = await n.js("(() => { const a = document.getElementById('avisoEmail'); return a.hidden ? '' : a.textContent; })()");
if (avisoRec !== 'Há endereço de e-mail na página 1: tarje à mão.') falhas.push('R9-07: o aviso de e-mail não voltou com o andamento: ' + JSON.stringify(avisoRec));
conferir(await salvar(), 'ret-4, cópia depois de recuperar', true);
await fechar('ret-4.pdf');
await n.fechar();

if (falhas.length) {
  console.log(falhas.map((f) => 'FALHA: ' + f).join('\n'));
  assert.fail(`9ª auditoria: ${falhas.length} falha(s)`);
}
console.log('auditoria 9: CPF da coluna vizinha sugerido em 4 cadastros (com e sem a caixa E-mail); folha com a origem de cada procura, antes e depois de recuperar');
