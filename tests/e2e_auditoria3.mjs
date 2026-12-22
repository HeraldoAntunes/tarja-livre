// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// Achados da auditoria externa de 15/12/2026 (1.2.3), num navegador de verdade (ou dentro do exe, com TARJA_EXE).
// PDFs sintéticos, gerados pelo tests/conferir_auditoria3.py (PyMuPDF), que também confere o PDF salvo (outro leitor):
//   01. duas páginas iguais, tarja em lugar diferente em cada uma: cada página do PDF salvo tem a imagem dela, e a
//       tarja de cada uma está no lugar certo (na 1.2.3 a segunda repetia a primeira), em PNG e em JPEG;
//   03. download comum: o aviso diz que o PDF foi enviado para download e as tarjas continuam guardadas, também as
//       feitas com a oferta de recuperação sem resposta (4ª auditoria);
//   04. o título da aba não leva o nome do arquivo, e o PDF sai como documento-tarjado.pdf;
//   12. o carimbo diz "Tarjado com o Tarja Livre", e nada na tela promete conformidade com a LGPD;
//   02. e-mail com acento, com apóstrofo e partido: desde a 1.2.5 não vira sugestão, e o aviso diz a página;
//   05. procurar duas vezes, desmarcar uma sugestão e "Aceitar marcadas": entram só as marcadas.
// Uso: node tests/e2e_auditoria3.mjs [pasta]   (TARJA_HTML=arquivo.html para rodar contra outro HTML; TARJA_PDFS=pasta sem
// Python, como na VM, e depois: python tests/conferir_auditoria3.py pasta <pasta>)
import { writeFileSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { conferirAvisoEmail, FIM_DA_PROCURA } from './aviso_email.mjs';
import { RAIZ, montar, abrirNavegador, emJs } from './navegador.mjs';

const SAIDA = process.argv[2] || join(RAIZ, 'files', 'e2e-auditoria3');
mkdirSync(SAIDA, { recursive: true });
// Sem Python (a VM de testes, dentro do exe): TARJA_PDFS aponta para os PDFs de entrada já gerados no host, e a
// conferência do que foi salvo fica para depois, no host (python tests/conferir_auditoria3.py pasta <SAIDA>)
const SEM_PYTHON = !!process.env.TARJA_PDFS;
const CONFERIR = join(RAIZ, 'tests', 'conferir_auditoria3.py');
const py = (...a) => JSON.parse(execFileSync('python', ['-X', 'utf8', CONFERIR, ...a]).toString());
const ENTRADA = process.env.TARJA_PDFS || SAIDA;
if (!SEM_PYTHON) execFileSync('python', ['-X', 'utf8', CONFERIR, 'gerar', SAIDA]);
for (const f of ['par.pdf', 'acento.pdf', 'contatos.pdf']) if (ENTRADA !== SAIDA) writeFileSync(join(SAIDA, f), readFileSync(join(ENTRADA, f)));

const W = 360, H = 480;
const xCampo = (k) => 49.92 + 15.36 * (k - 1);

// TARJA_HTML: roda contra outro HTML já montado (por exemplo, o da 1.2.3, para ver os defeitos)
if (!process.env.TARJA_HTML) montar();
const n = await abrirNavegador(SAIDA);
await n.abrirPrograma(process.env.TARJA_HTML || undefined);
// junta as falhas e só no fim reprova: rodado contra a 1.2.3 (TARJA_HTML), mostra todos os defeitos de uma vez
const falhas = [];
const confere = (ok, msg) => { if (!ok) { falhas.push(msg); console.log('FALHA: ' + msg); } };
const marcas = () => n.js(`[...document.querySelectorAll('.mini-pag .selo')].reduce((s, e) => s + Number(e.textContent || 0), 0)`);

// 01, 03 e 04. Casos: o par mínimo da auditoria em PNG (06 na página 1, 09 na 2) e em JPEG (01 e 02), e o par
// sintético daqui (o mesmo arquivo não abre duas vezes, por isso só em PNG). A tarja vai de y = 379 a 400 pt, 6,2 pt para cada lado do campo.
const CASOS = [
  { nome: 'par-png', bytes: readFileSync(join(RAIZ, 'tests', 'fixtures', 'auditoria-1512', 'par-png.pdf')), formato: 'png', campos: [6, 9] },
  { nome: 'par-jpeg', bytes: readFileSync(join(RAIZ, 'tests', 'fixtures', 'auditoria-1512', 'par-jpeg.pdf')), formato: 'jpeg', campos: [1, 2] },
  { nome: 'sintetico-png', bytes: readFileSync(join(ENTRADA, 'par.pdf')), formato: 'png', campos: [6, 9] },
];
const cobrir = (k) => n.arrastar((xCampo(k) - 6.2) / W, 379 / H, (xCampo(k) + 6.2) / W, 400 / H);
for (const [c, caso] of CASOS.entries()) {
  const nome = `Ficha de Fulano ${c + 1}.pdf`;
  await n.enviarArquivo(caso.bytes, nome);
  await n.ate(`document.getElementById('nomeArquivo').textContent === ${JSON.stringify(nome)} && document.getElementById('tela').dataset.pagina === '1'`, 'abrir ' + caso.nome, 30000);
  if (c === 0) confere(await n.js('document.title') === 'Tarja Livre', '04: o título da aba não leva o nome do arquivo');
  if (c === 0) {
    // 12: o carimbo tem texto neutro, e nada na tela promete conformidade com a LGPD
    confere(await n.js(`document.getElementById('carTexto').value`) === 'Tarjado com o Tarja Livre', '12: texto do carimbo neutro');
    confere(!(await n.js(`/carimbo LGPD|conforme a LGPD/i.test(document.body.innerText + document.getElementById('carAtivo').parentElement.textContent)`)), '12: nenhum "carimbo LGPD" nem "conforme a LGPD" na tela');
  }
  await n.js(`(() => { const f = document.getElementById('folha'); if (f.checked) f.click(); })()`);
  await cobrir(caso.campos[0]);
  await n.ate(`document.querySelectorAll('.mini-pag')[0].querySelector('.selo')?.textContent === '1'`, 'tarja na página 1');
  await n.js(`document.querySelectorAll('.mini-pag')[1].click()`);
  await n.ate(`document.getElementById('tela').dataset.pagina === '2'`, 'ir para a página 2');
  await cobrir(caso.campos[1]);
  await n.ate(`document.querySelectorAll('.mini-pag')[1].querySelector('.selo')?.textContent === '1'`, 'tarja na página 2');
  await n.js(`(() => { const f = document.getElementById('formato'); f.value = '${caso.formato}'; f.dispatchEvent(new Event('change')); })()`);
  if (!(await n.js(`document.getElementById('revisei').checked`))) await n.clicar('revisei');
  await n.clicar('btSalvar');
  const saida = nome.replace(/\.pdf$/, '-tarjado.pdf');
  const salvo = await n.esperarDownload(saida, 60000);
  const arq = join(SAIDA, `${caso.nome}-saida.pdf`);
  writeFileSync(arq, salvo);
  rmSync(join(n.baixados, saida), { force: true });
  await n.ate(`!document.body.classList.contains('ocupado')`, 'terminar de salvar', 60000);
  if (!SEM_PYTHON) {
    const r = py('par', arq, String(caso.campos[0]), String(caso.campos[1]));
    const quadro = JSON.stringify(r);
    assert.equal(r.imagens.length, 2, `01 ${caso.nome}: duas páginas`);
    confere(r.imagens[0][0] !== r.imagens[1][0], `01 ${caso.nome}: cada página desenha a sua imagem: ${quadro}`);
    confere(r.claro[0][0] < 40 && r.claro[0][1] > 120, `01 ${caso.nome}: página 1 com o campo ${caso.campos[0]} coberto e o ${caso.campos[1]} à vista: ${quadro}`);
    confere(r.claro[1][1] < 40 && r.claro[1][0] > 120, `01 ${caso.nome}: página 2 com o campo ${caso.campos[1]} coberto e o ${caso.campos[0]} à vista: ${quadro}`);
  }
  confere(/enviado para download/.test(await n.texto('aviso')), `03 ${caso.nome}: o aviso não diz "salvo" no download comum`);
  confere(/documento-tarjado\.pdf/.test(await n.texto('aviso')) && !/Fulano/.test(await n.texto('aviso')), `04 ${caso.nome}: o PDF sai com o nome neutro`);
  confere(/enviado para download/.test(await n.texto('rotuloHashSaida')), `03 ${caso.nome}: o rótulo do SHA-256`);
}
// o andamento grava até 1 s depois da mudança: espera um pouco antes de contar
const contarAndamento = `new Promise((ok) => { const q = indexedDB.open('tarja-livre', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('andamento');
  q.onsuccess = () => { const c = q.result.transaction('andamento').objectStore('andamento').count();
    c.onsuccess = () => { q.result.close(); ok(c.result); }; }; })`;
let andamento = 0;
for (let i = 0; i < 20 && andamento < CASOS.length; i++) { await new Promise((r) => setTimeout(r, 250)); andamento = await n.js(contarAndamento); }
confere(andamento === CASOS.length, `03: depois do download comum, as tarjas continuam guardadas para recuperar (${andamento} de ${CASOS.length})`);

// 03: o Edge recusa o próximo download. Fechar não pode transformar o envio em uma gravação confirmada.
if (!process.env.TARJA_EXE) {
  let cancelado = false;
  n.aoEvento((e) => { if (e.method === 'Browser.downloadProgress' && e.params.state === 'canceled') cancelado = true; });
  const downloads = (behavior) => n.cdp('Browser.setDownloadBehavior', { behavior, downloadPath: n.baixados, eventsEnabled: true });
  await downloads('deny');
  await n.arrastar(0.2, 0.2, 0.4, 0.3);
  confere(/houve mudança/.test(await n.texto('rotuloHashSaida')), '03: edição posterior torna o hash anterior desatualizado');
  await n.clicar('revisei');
  await n.clicar('btSalvar');
  await n.ate("!document.body.classList.contains('ocupado')", 'gerar PDF para o download negado', 60000);
  for (let i = 0; !cancelado && i < 50; i++) await new Promise((r) => setTimeout(r, 100));
  assert.ok(cancelado && !readdirSync(n.baixados).length, 'o navegador recusou e não criou uma saída');
  confere(await n.js("document.querySelector('#abas .ativa .situacao').textContent === 'enviado'"), '03: aba indica enviado');
  confere(!/PDF salvo/.test(await n.texto('infoConferido')), '03: só foi conferido o PDF gerado');
  confere(await n.js("!window.dispatchEvent(new Event('beforeunload', { cancelable: true }))"), '03: fechar a janela pede confirmação');
  n.responder(false);
  await n.clicar('btFechar');
  const aberta = await n.js("document.querySelectorAll('#abas .aba').length === 3");
  confere(aberta && /download/i.test(n.perguntas.at(-1) || ''), '03: cancelar o fechamento mantém a aba');
  n.esquecerRespostas();
  if (aberta) {
    n.responder(true);
    await n.clicar('btFechar');
  }
  await n.ate("document.querySelectorAll('#abas .aba').length === 2", 'fechar após o download');
  const reabrir = async () => {
    await n.enviarArquivo(CASOS[2].bytes, 'reaberto.pdf');
    await n.ate("document.getElementById('nomeArquivo').textContent === 'reaberto.pdf' && !document.getElementById('andamento').hidden", 'recuperação após fechar');
  };
  const preservado = await n.js(contarAndamento) === 3;
  confere(preservado, '03: fechar após recusa preserva o andamento');
  if (preservado) {
    await reabrir();
    await n.clicar('btFechar'); // fechar sem responder à oferta também não descarta
    await reabrir();
    // 4ª auditoria: duas tarjas novas sem responder à oferta, download recusado, fechar e reabrir: as novas não se
    // perdem (na rc.2 o andamento ficava só com as de antes)
    await n.arrastar(0.1, 0.7, 0.3, 0.75);
    await n.arrastar(0.5, 0.8, 0.7, 0.85);
    await new Promise((r) => setTimeout(r, 2500));
    await n.clicar('revisei');
    await n.clicar('btSalvar');
    await n.ate("!document.body.classList.contains('ocupado')", 'download negado com a oferta pendente', 60000);
    n.responder(true);
    await n.clicar('btFechar');
    n.esquecerRespostas();
    await n.ate("document.querySelectorAll('#abas .aba').length === 2", 'fechar com a oferta pendente');
    await reabrir();
    confere(/5 marca/.test(await n.texto('andamentoTexto')), `03: a oferta traz as de antes e as novas (${await n.texto('andamentoTexto')})`);
    await n.clicar('btRecuperar');
    confere(await marcas() === 5, '03: voltaram as três de antes e as duas feitas com a oferta sem resposta');
  }
  await n.clicar('guardarAndamento');
  await n.ate(contarAndamento + '.then(n => n === 0)', 'desligar a recuperação');
  await n.arrastar(0.25, 0.35, 0.4, 0.45);
  await n.clicar('revisei');
  await n.clicar('btSalvar');
  await n.ate("!document.body.classList.contains('ocupado')", 'download sem recuperação', 60000);
  confere(/desligad/.test(await n.texto('aviso')), '03: com a guarda desligada não promete recuperar');
  await n.clicar('guardarAndamento');
  await downloads('allow');
}

// 05: procurar duas vezes, desmarcar uma, aceitar marcadas
await n.enviarArquivo(readFileSync(join(ENTRADA, 'contatos.pdf')), 'contatos.pdf');
await n.ate(`document.getElementById('tela').dataset.pagina === '1' && document.getElementById('nomeArquivo').textContent === 'contatos.pdf'`, 'abrir os contatos', 30000);
await n.js(`window.confirm = () => true`);
for (let vez = 1; vez <= 2; vez++) {
  await n.clicar('btProcurar');
  await n.ate(`/3 pendente/.test(document.getElementById('resumoAchados').textContent) && !document.body.classList.contains('ocupado')`, `procura ${vez}`, 30000);
}
await n.ate(`document.querySelectorAll('#listaSugestoes .sugestao input[type=checkbox]').length === 3`, 'lista com 3');
await n.js(`(() => { const c = document.querySelectorAll('#listaSugestoes .sugestao input[type=checkbox]')[1]; c.click(); })()`);
await n.clicar('btAceitarMarcadas');
await n.ate(`!/3 pendente/.test(document.getElementById('resumoAchados').textContent)`, 'aceitar as marcadas', 10000);
confere(await marcas() === 2, '05: entram só as duas marcadas (vieram ' + await marcas() + ')');

// 02: e-mails com acento e com apóstrofo, e endereços partidos: desde a 1.2.5 (decisão do professor de 16/12/2026,
// depois da 7ª auditoria) nenhum vira sugestão, e o aviso diz a página, para a tarja à mão
await n.enviarArquivo(readFileSync(join(ENTRADA, 'acento.pdf')), 'acento.pdf');
await n.ate(`document.getElementById('nomeArquivo').textContent === 'acento.pdf' && document.getElementById('tela').dataset.pagina === '1'`, 'abrir acento.pdf', 30000);
await n.clicar('btProcurar');
await n.ate(FIM_DA_PROCURA, 'procurar acento.pdf', 30000);
falhas.push(...(await conferirAvisoEmail(n, '02 acento', [1])));

const partes = ['campo/arquivo@exemplo.test', 'campo|arquivo@exemplo.test', "campo'", 'arquivo@exemplo.test',
  'pré-', 'teste@exemplo.test', 'nome@exem', 'plo.test', 'espacado @ exemplo . test', 'email@sub.exemplo.test'.slice(0, -4), 'test'];
const entrada = await n.js(`(() => {
  const pdf = new jspdf.jsPDF({ unit: 'pt', format: 'a4' });
  pdf.setFontSize(16);
  ${emJs(partes)}.forEach((t, i) => pdf.text(t, 55, 60 + 32 * i));
  return pdf.output('datauristring').split(',')[1];
})()`);
await n.enviarArquivo(Buffer.from(entrada, 'base64'), 'partidos.pdf');
await n.ate("document.getElementById('nomeArquivo').textContent === 'partidos.pdf' && document.getElementById('tela').dataset.pagina === '1'", 'abrir partidos');
await n.clicar('btProcurar');
await n.ate(FIM_DA_PROCURA, 'procurar partidos', 30000);
falhas.push(...(await conferirAvisoEmail(n, '02 partidos', [1])));

assert.deepEqual(falhas, [], 'achados da auditoria de 15/12');
assert.deepEqual(n.erros, [], 'console limpo');
await n.fechar();
console.log('auditoria de 15/12: tudo certo (01 cada página com a sua tarja em PNG e JPEG, 02 e-mail com acento, apóstrofo e partido só no aviso, 03 download não apaga o andamento, 04 título e nome neutros, 05 aceitar marcadas depois de procurar de novo, 12 carimbo neutro)');
