// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// 10ª auditoria externa (17/12/2026), com as entradas do auditor (tests/fixtures/auditoria-10, sintéticas):
//   R10-01: depois de conferir as páginas, ligar o carimbo ou mudar o texto nas tarjas desfaz a conferência de todas;
//   R10-02: segurar a tecla C (repetição automática) confere uma página só;
//   R10-03: CPF em célula de tabela encostada na do e-mail, com letra de 14 a 18 pt, com só CPF marcado: sugerido;
//   R10-04: a folha só diz que há texto nas tarjas quando ele foi escrito (coube) em alguma tarja;
//   R10-05: a folha conta as sugestões descartadas como não aceitas.
// Uso: node tests/e2e_auditoria10.mjs [pasta]   (TARJA_HTML=arquivo.html para rodar contra outro HTML)
import { readFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { RAIZ, montar, abrirNavegador } from './navegador.mjs';
import { FIM_DA_PROCURA } from './aviso_email.mjs';

const SAIDA = process.argv[2] || join(RAIZ, 'files', 'e2e-auditoria10');
mkdirSync(SAIDA, { recursive: true });
const PASTA = join(RAIZ, 'tests', 'fixtures', 'auditoria-10');
if (!process.env.TARJA_HTML) montar();
const n = await abrirNavegador(SAIDA);
await n.abrirPrograma(process.env.TARJA_HTML || undefined);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const falhas = [];
const texto = (id) => n.js(`document.getElementById('${id}').textContent`);
const tipos = (lista) => n.js(`(() => { for (const c of document.querySelectorAll('#tipos input')) { if (c.checked !== ${JSON.stringify(lista)}.includes(c.value)) c.click(); } })()`);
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
const irPara = async (i) => {
  await n.js(`document.querySelectorAll('.mini-pag')[${i}].click()`);
  await n.ate(`document.getElementById('tela').dataset.pagina === '${i + 1}'`, 'página ' + (i + 1));
};
const folhaDe = (b64) => n.js(`(async () => { const s = atob('${b64}'); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  const d = await pdfjsLib.getDocument({ data: u, isEvalSupported: false }).promise;
  return (await (await d.getPage(d.numPages)).getTextContent()).items.map((x) => x.str).join(' ').replace(/\\s+/g, ' '); })()`);
const salvar = async () => {
  n.responder(true);
  await n.conferirTodas();
  if (!(await n.js("document.getElementById('revisei').checked"))) await n.clicar('revisei');
  await n.clicar('btSalvar');
  const bytes = await n.esperarDownload('documento-tarjado.pdf', 60000).catch(async (e) => {
    throw new Error(e.message + ' | aviso: ' + (await texto('aviso')) + ' | conferidas: ' + (await texto('infoConferidas')) + ' | revisei: ' + (await n.js("document.getElementById('revisei').checked")));
  });
  await n.ate("!document.body.classList.contains('ocupado')", 'fim do salvar', 30000);
  n.esquecerRespostas();
  return folhaDe(bytes.toString('base64'));
};
await n.js("(() => { const c = document.getElementById('folha'); if (!c.checked) c.click(); })()");

// R10-01
await abrir('a10-fichas.pdf');
for (let i = 0; i < 3; i++) { await irPara(i); await n.arrastar(0.1, 0.1, 0.3, 0.15); }
await n.conferirTodas();
if ((await texto('infoConferidas')) !== '3 de 3') falhas.push('R10-01: as três páginas não ficaram conferidas: ' + (await texto('infoConferidas')));
await n.js("document.getElementById('carAtivo').click()");
await espera(300);
if ((await texto('infoConferidas')) !== '0 de 3') falhas.push('R10-01: ligar o carimbo manteve páginas conferidas: ' + (await texto('infoConferidas')));
if (!(await n.js("document.getElementById('revisei').disabled"))) falhas.push('R10-01: o Revisei ficou livre depois do carimbo');
await n.js("document.getElementById('carAtivo').click()");
await n.conferirTodas();
await n.js("(() => { const r = document.getElementById('rotuloTarja'); r.value = 'RESERVADO'; r.dispatchEvent(new Event('input')); })()");
await espera(300);
if ((await texto('infoConferidas')) !== '0 de 3') falhas.push('R10-01: o texto nas tarjas manteve páginas conferidas: ' + (await texto('infoConferidas')));
await n.js("(() => { const r = document.getElementById('rotuloTarja'); r.value = ''; r.dispatchEvent(new Event('input')); })()");
// os casos vizinhos (sugestão da gestão): desfazer e refazer uma tarja também desfazem a conferência daquela página
await n.conferirTodas();
await n.tecla('z', 'KeyZ', 90, 2);
await espera(300);
if ((await texto('infoConferidas')) !== '2 de 3') falhas.push('R10-01: desfazer uma tarja manteve a página conferida: ' + (await texto('infoConferidas')));
await n.conferirTodas();
await n.tecla('y', 'KeyY', 89, 2);
await espera(300);
if ((await texto('infoConferidas')) !== '2 de 3') falhas.push('R10-01: refazer uma tarja manteve a página conferida: ' + (await texto('infoConferidas')));
// o outro lado (CAMINHO-DE-CORRECAO): o que não muda o PDF que sai não desfaz a conferência
await n.conferirTodas();
await n.clicar('btMais'); await n.clicar('btMenos');
await n.js("document.getElementById('palco').scrollTop = 40");
await n.js("(() => { const d = document.querySelector('details'); if (d) d.open = !d.open; })()");
await n.js("(() => { const f = document.getElementById('formato'); f.value = 'jpeg'; f.dispatchEvent(new Event('change')); f.value = 'png'; f.dispatchEvent(new Event('change')); })()");
await n.js("(() => { const f = document.getElementById('folha'); f.click(); f.click(); })()");
await irPara(1); await irPara(0);
await espera(300);
if ((await texto('infoConferidas')) !== '3 de 3') falhas.push('R10-01: zoom, rolagem, opções, formato ou folha desfizeram a conferência: ' + (await texto('infoConferidas')));
// irmão: carimbo com data, conferido num dia e salvo no outro, não é a página conferida
await n.js("document.getElementById('carAtivo').click()");
await n.conferirTodas();
await n.clicar('revisei');
await n.js("(() => { const orig = Date.prototype.toLocaleDateString; Date.prototype.toLocaleDateString = function (...a) { return orig.apply(new Date(this.getTime() + 86400000), a); }; })()");
await n.clicar('btSalvar');
await espera(500);
if ((await texto('infoConferidas')) !== '0 de 3') falhas.push('R10-01: o dia virou com o carimbo datado e as páginas seguiram conferidas: ' + (await texto('infoConferidas')));
await n.js("document.getElementById('carAtivo').click()");
await fechar('a10-fichas.pdf');

// R10-02
await abrir('a10-sequencia.pdf');
for (let i = 6; i >= 0; i--) await irPara(i);
if ((await texto('infoVistas')) !== '7 de 7') falhas.push('R10-02: as sete páginas não ficaram vistas');
const tecla = (repeticao) => n.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'c', code: 'KeyC', windowsVirtualKeyCode: 67, autoRepeat: repeticao });
await tecla(false);
for (let k = 0; k < 6; k++) { await espera(40); await tecla(true); }
await n.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'c', code: 'KeyC', windowsVirtualKeyCode: 67 });
await espera(1500);
if ((await texto('infoConferidas')) !== '1 de 7') falhas.push('R10-02: a tecla C segurada conferiu ' + (await texto('infoConferidas')));
await fechar('a10-sequencia.pdf');

// R10-03
await tipos(['cpf']);
for (const nome of ['a10-quatorze', 'a10-quinze', 'a10-dezesseis', 'a10-dezesseis-folga', 'a10-dezoito']) {
  await abrir(nome + '.pdf');
  await n.clicar('btProcurar');
  await n.ate(FIM_DA_PROCURA, 'procurar ' + nome, 60000);
  const s = JSON.parse(await n.js("JSON.stringify([...document.querySelectorAll('#listaSugestoes .sugestao')].map((x) => x.textContent))"));
  if (!s.some((t) => /CPF/.test(t) && /123\.456\.789-09/.test(t))) falhas.push(`R10-03: ${nome} sem a sugestão do CPF: ${JSON.stringify(s)}`);
  await fechar(nome + '.pdf');
}

// R10-04
await abrir('a10-curta.pdf');
await n.js("(() => { const r = document.getElementById('rotuloTarja'); r.value = 'DOCUMENTO DE USO INTERNO'; r.dispatchEvent(new Event('input')); })()");
await n.arrastar(24 / 480, 103 / 340, 52 / 480, 133 / 340);
let folha = await salvar();
if (!/Texto nas tarjas: nenhum\./.test(folha)) falhas.push('R10-04: rótulo que não cabe declarado na folha: ' + (folha.match(/Texto nas tarjas[^.]*\./) || [''])[0]);
await n.js("(() => { const r = document.getElementById('rotuloTarja'); r.value = 'X'; r.dispatchEvent(new Event('input')); })()");
folha = await salvar();
if (!/Texto nas tarjas: inteiro à vista em 1 de 1 tarja/.test(folha)) falhas.push('R10-04: o X que cabe não ficou na folha: ' + (folha.match(/Texto nas tarjas[^.]*\./) || [''])[0]);
await n.tecla('z', 'KeyZ', 90, 2);
await n.ate("!document.querySelector('.mini-pag .selo')", 'desfazer a tarja');
folha = await salvar();
if (!/Texto nas tarjas: nenhum\./.test(folha)) falhas.push('R10-04: sem tarja, a folha ainda declara texto: ' + (folha.match(/Texto nas tarjas[^.]*\./) || [''])[0]);
await n.js("(() => { const r = document.getElementById('rotuloTarja'); r.value = ''; r.dispatchEvent(new Event('input')); })()");
await fechar('a10-curta.pdf');

// R10-05
await abrir('ret-9.pdf');
await tipos(['cpf', 'cep']);
await n.clicar('btProcurar');
await n.ate(FIM_DA_PROCURA, 'procurar ret-9', 60000);
await n.js("[...document.querySelectorAll('#listaSugestoes .sugestao')].find((l) => /CEP/.test(l.textContent)).querySelector('input').click()");
await n.conferirSugestoes();
await n.clicar('btAceitarMarcadas');
await n.ate("/^1 pendente/.test(document.getElementById('resumoAchados').textContent)", 'aceitar só o CPF', 10000);
folha = await salvar();
if (!/2 oferecida\(s\): 1 aceita\(s\), 0 descartada\(s\) .* e 1 sem decisão/.test(folha)) falhas.push('R10-05, antes de descartar: ' + (folha.match(/Sugestões dela[^.]*\./) || [folha.slice(0, 500)])[0]);
n.responder(true);
await n.clicar('btDescartar');
await n.ate("document.getElementById('resumoAchados').textContent === 'Nenhuma sugestão pendente.'", 'descartar o CEP', 10000);
n.esquecerRespostas();
folha = await salvar();
if (!/2 oferecida\(s\): 1 aceita\(s\), 1 descartada\(s\) .* e 0 sem decisão/.test(folha)) falhas.push('R10-05, depois de descartar: ' + (folha.match(/Sugestões dela[^.]*\./) || [folha.slice(0, 500)])[0]);
await fechar('ret-9.pdf');
// R8-05 e R8-06: com as opções da procura abertas e a coluna rolada, o aviso de e-mail fica à vista no fim da procura
await tipos(['cpf', 'email']);
await n.enviarArquivo(readFileSync(join(RAIZ, 'tests', 'fixtures', 'auditoria-8', 'ficha-cpf.pdf')), 'ficha-cpf.pdf');
await n.ate("document.getElementById('nomeArquivo').textContent === 'ficha-cpf.pdf' && document.getElementById('tela').dataset.pagina === '1'", 'abrir ficha-cpf', 30000);
await n.js("(() => { const d = document.getElementById('resumoOpcoes').closest('details'); d.open = true; document.getElementById('btProcurar').scrollIntoView({ block: 'start' }); })()");
await n.clicar('btProcurar');
await n.ate(FIM_DA_PROCURA, 'procurar ficha-cpf', 60000);
await espera(400);
const avisoVisivel = await n.js("(() => { const a = document.getElementById('avisoEmail'); const r = a.getBoundingClientRect(); return !a.hidden && r.top >= 0 && r.bottom <= innerHeight; })()");
if (!avisoVisivel) falhas.push('R8-05/06: o aviso de e-mail ficou fora de vista com as opções abertas');
await fechar('ficha-cpf.pdf');

// R9-05 e R9-06: a sugestão que pode cobrir mais (campo inteiro) ou ser parte de um endereço sai com "confira"; o
// vizinho que não pode mudar: o CPF da linha de baixo de um e-mail (ficha-cpf) continua sem "confira" por isso
const revisar = async (pasta, nome, lista) => {
  await tipos(lista);
  await n.enviarArquivo(readFileSync(join(RAIZ, 'tests', 'fixtures', pasta, nome + '.pdf')), nome + '.pdf');
  await n.ate(`document.getElementById('nomeArquivo').textContent === '${nome}.pdf' && document.getElementById('tela').dataset.pagina === '1'`, 'abrir ' + nome, 30000);
  await n.clicar('btProcurar');
  await n.ate(FIM_DA_PROCURA, 'procurar ' + nome, 60000);
  const r = JSON.parse(await n.js("JSON.stringify([...document.querySelectorAll('#listaSugestoes .sugestao')].map((x) => x.classList.contains('revisar')))"));
  await fechar(nome + '.pdf');
  return r;
};
for (const [nome, lista] of [['campo-cpf-email', ['cpf']], ['campo-cpf-email', ['cpf', 'email']], ['q-num-antes', ['cpf', 'telefone', 'email']],
  ['q-num-depois', ['cpf', 'telefone', 'email']], ['q-fone', ['cpf', 'telefone', 'email']]]) {
  const r = await revisar('auditoria-9', nome, lista);
  if (!r.length || !r.every(Boolean)) falhas.push(`R9-05/06: ${nome} (${lista.join(', ')}) com sugestão sem "confira": ${JSON.stringify(r)}`);
}
const controle = await revisar('auditoria-8', 'ficha-cpf', ['cpf', 'email']);
if (controle.length !== 1 || controle[0]) falhas.push('R9-06, controle: o CPF da linha de baixo do e-mail ganhou "confira": ' + JSON.stringify(controle));

// R10-06: a miniatura só mostra o visto da página que conta como vista (o contador e as miniaturas dizem o mesmo)
await tipos(['cpf']);
await n.enviarArquivo(readFileSync(join(RAIZ, 'tests', 'casos-codex', 'duas-paginas-cinza.pdf')), 'duas-paginas.pdf');
await n.ate("document.getElementById('nomeArquivo').textContent === 'duas-paginas.pdf' && document.getElementById('tela').dataset.pagina === '1'", 'abrir duas-paginas', 30000);
await irPara(1); await irPara(0);
await n.js("(() => { const t = document.getElementById('termos'); t.value = 'SIGILOCODIGO'; t.dispatchEvent(new Event('input')); })()");
await n.clicar('btProcurar');
await n.ate(FIM_DA_PROCURA, 'procurar duas-paginas', 60000);
const [vistas, vistos] = JSON.parse(await n.js("JSON.stringify([Number(document.getElementById('infoVistas').textContent.split(' ')[0]), document.querySelectorAll('.mini-pag .visto').length])"));
if (vistas !== vistos) falhas.push(`R10-06: o contador diz ${vistas} página(s) vista(s) e as miniaturas mostram ${vistos} visto(s)`);
await n.js("(() => { const t = document.getElementById('termos'); t.value = ''; t.dispatchEvent(new Event('input')); })()");
await fechar('duas-paginas.pdf');
await n.fechar();

if (falhas.length) {
  console.log(falhas.map((f) => 'FALHA: ' + f).join('\n'));
  assert.fail(`10ª auditoria: ${falhas.length} falha(s)`);
}
console.log('auditoria 10: carimbo e texto nas tarjas desfazem a conferência; tecla C segurada confere uma página; CPF em tabela de 14 a 18 pt; texto nas tarjas e descartadas certos na folha');
