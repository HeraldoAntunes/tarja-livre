// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// Lista de termos guardada e "Apagar tudo" (terceira auditoria, achado 04; decisão do professor, 21/12/2026).
//   No Edge sem janela: a versão HTML não oferece guardar a lista, e quem já guardou recebe a explicação e apaga; a
//   página servida em tauri.localhost (o endereço dela dentro do programa) pede ao programa para apagar os restos ao
//   fechar, com um substituto no lugar do programa.
//   Com TARJA_EXE=<exe>: o programa de verdade apaga a pasta do perfil ao fechar e, se cair antes, na abertura seguinte.
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { RAIZ, HTML_OCR, HTML, montar, abrirNavegador, espera } from './navegador.mjs';

const CAPTURAS = join(RAIZ, 'files', 'e2e-apagar-tudo');
const TERMOS = 'tarja-livre.termos';
const NOME = 'Fulano de Teste Zebedeu';
const PDF = readFileSync(join(RAIZ, 'tests', 'fixtures', 'tarja-teste.pdf'));
montar();

const escrever = (n, texto) => n.js(`(() => { const t = document.getElementById('termos'); t.value = ${JSON.stringify(texto)}; t.dispatchEvent(new Event('input')); })()`);
const guardada = (n) => n.js(`localStorage.getItem('${TERMOS}')`);
const visivel = (n, id) => n.js(`!!document.getElementById('${id}')?.getClientRects().length`);

async function noHtml(arquivo) {
  const n = await abrirNavegador(CAPTURAS);
  try {
    await n.abrirPrograma(arquivo);
    assert.equal(await n.js(`!!document.getElementById('termoGuardar')`), false, 'HTML: a opção de guardar a lista não existe');
    assert.equal(await visivel(n, 'listaAntiga'), false, 'HTML: sem lista guardada, nada a explicar');
    assert.doesNotMatch(await n.js(`[...document.querySelectorAll('p, label')].map((e) => e.textContent).join('\\n')`), /marque\s+"Guardar/, 'HTML: nenhum texto manda marcar a opção que saiu');
    await escrever(n, NOME);
    assert.equal(await guardada(n), null, 'HTML: a lista não é guardada');
    // quem guardou numa versão anterior
    await n.js(`localStorage.setItem('${TERMOS}', JSON.stringify({ texto: ${JSON.stringify(NOME)}, inteira: true, acento: false }))`);
    await n.abrirPrograma(arquivo);
    await n.cdp('Page.reload');
    await espera(500);
    await n.ate(`document.readyState === 'complete' && !!document.getElementById('listaAntiga')?.getClientRects().length`, 'a explicação aparecer', 15000);
    assert.match(await n.texto('listaAntiga'), /não guarda mais/, 'HTML: explica');
    assert.equal(await n.js(`document.getElementById('termos').value`), NOME, 'HTML: a lista de antes ainda vem, para usar ou copiar');
    assert.equal(await n.js(`document.getElementById('termoAcento').checked`), false, 'HTML: com as opções de antes');
    const antes = await guardada(n);
    await escrever(n, NOME + '\nBeltrana de Teste');
    assert.equal(await guardada(n), antes, 'HTML: mudar a lista não grava mais nada');
    await n.js(`document.getElementById('listaAntiga').scrollIntoView({ block: 'center' })`);
    await n.captura('html-lista-antiga.png');
    await n.clicar('btApagarListaAntiga');
    assert.equal(await guardada(n), null, 'HTML: o botão apaga a lista guardada');
    assert.equal(await visivel(n, 'listaAntiga'), false, 'HTML: a explicação sai');
    assert.match(await n.texto('aviso'), /restos/, 'HTML: diz que o navegador pode manter restos');
    // entrada estragada também recebe a explicação e pode ser apagada
    await n.js(`localStorage.setItem('${TERMOS}', '{estragada')`);
    await n.cdp('Page.reload');
    await espera(500);
    await n.ate(`document.readyState === 'complete' && !!document.getElementById('listaAntiga')?.getClientRects().length`, 'explicação com entrada estragada', 15000);
    n.responder(true);
    await n.clicar('btApagarTudo');
    await n.ate(`/^Apagado/.test(document.getElementById('aviso').textContent)`, 'HTML: Apagar tudo', 5000);
    assert.match(await n.texto('aviso'), /restos/, 'HTML: Apagar tudo não promete tirar os restos');
    assert.equal(await guardada(n), null);
    assert.equal(await visivel(n, 'listaAntiga'), false, 'HTML: Apagar tudo também tira a explicação');
    const erros = n.erros.filter((e) => !/lista guardada ilegível/.test(e));
    assert.deepEqual(erros, [], 'console limpo');
  } finally { await n.fechar(); }
}

// a mesma página, no endereço que ela tem dentro do programa; "programa" responde ao pedido como o main.rs
async function noEnderecoDoPrograma() {
  const pagina = readFileSync(HTML_OCR);
  const s = createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(pagina); });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  const url = `http://tauri.localhost:${s.address().port}/`;
  const abrir = async (programa) => {
    const n = await abrirNavegador(CAPTURAS);
    await n.abrirPrograma();
    await n.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__pedidos = []; ${programa}` });
    await n.cdp('Page.navigate', { url });
    await n.ate(`location.hostname === 'tauri.localhost' && document.readyState === 'complete' && window.__tarjaPintou === true`, 'página do programa', 30000);
    return n;
  };
  const RESPONDE = (v) => `window.open = (u) => { __pedidos.push(String(u)); setTimeout(() => { window.__tarjaMarcou = ${v}; }, 100); return null; };`;
  const guardar = async (n) => {
    await escrever(n, NOME);
    n.responder(true);
    await n.clicar('termoGuardar');
    assert.match(await guardada(n) || '', /Zebedeu/, 'programa: a opção continua e guarda');
  };
  try {
    let n = await abrir(RESPONDE(true));
    try {
      await guardar(n);
      await n.clicar('termoGuardar');
      assert.equal(await guardada(n), null, 'programa: desmarcar deixa de guardar');
      assert.match(await n.texto('aviso'), /Apagar tudo/, 'programa: desmarcar diz como tirar os restos');
      await guardar(n);
      await n.enviarArquivo(PDF, 'teste.pdf');
      await n.ate(`document.getElementById('tela').dataset.pagina === '1'`, 'abrir', 30000);
      n.responder(false);
      await n.clicar('btApagarTudo');
      assert.deepEqual(await n.js('__pedidos'), [], 'programa: Cancelar não pede nada');
      n.responder(true);
      await n.clicar('btApagarTudo');
      await n.ate(`/^Apagado/.test(document.getElementById('aviso').textContent)`, 'programa: Apagado', 8000);
      assert.deepEqual(await n.js('__pedidos'), ['/apagar-tudo'], 'programa: pediu uma vez');
      assert.match(await n.texto('aviso'), /ao fechar/i, 'programa: diz que os restos saem ao fechar');
      // até fechar, nada volta a ser guardado, e a tela não promete guardar
      assert.deepEqual(await n.js(`['termoGuardar', 'guardarAndamento'].map((i) => { const c = document.getElementById(i); return [c.checked, c.disabled]; })`),
        [[false, true], [false, true]], 'programa: as opções de guardar ficam desligadas até fechar');
      await n.arrastar(0.2, 0.2, 0.4, 0.3);
      await n.js(`document.getElementById('folha').click()`);
      await escrever(n, NOME + ' 2');
      await espera(2500);
      assert.equal(await n.js(`localStorage.length`), 0, 'programa: nada volta ao localStorage');
      assert.equal(await n.js(`new Promise((ok) => { const q = indexedDB.open('tarja-livre', 1); q.onsuccess = () => { const c = q.result.transaction('andamento').objectStore('andamento').count(); c.onsuccess = () => ok(c.result); }; })`),
        0, 'programa: nem ao andamento');
      // recarregar a página não religa o guardar
      n.responder(true);
      await n.cdp('Page.reload');
      await espera(500);
      await n.ate(`document.readyState === 'complete' && window.__tarjaPintou === true`, 'recarregar', 30000);
      assert.equal(await n.js(`document.getElementById('guardarAndamento').disabled && document.getElementById('termoGuardar').disabled`), true,
        'programa: depois do F5 continua sem guardar');
      assert.deepEqual(n.erros, [], 'console limpo');
    } finally { await n.fechar(); }

    // o programa não conseguiu marcar: apaga o que dá e não promete o resto
    n = await abrir(RESPONDE(false));
    try {
      await guardar(n);
      n.responder(true);
      await n.clicar('btApagarTudo');
      await n.ate(`/^Apagado/.test(document.getElementById('aviso').textContent)`, 'sem marca: Apagado', 8000);
      assert.match(await n.texto('aviso'), /restos/, 'sem marca: diz que podem ficar restos');
      assert.doesNotMatch(await n.texto('aviso'), /ao fechar/i, 'sem marca: não promete apagar ao fechar');
      assert.equal(await guardada(n), null);
      assert.equal(await n.js(`document.getElementById('guardarAndamento').disabled`), false, 'sem marca: as opções continuam');
      // o pedido feito em outra janela do Tarja vale também nesta
      await n.js(`new BroadcastChannel('tarja-livre').postMessage('limpeza')`);
      await n.ate(`document.getElementById('guardarAndamento').disabled && !document.getElementById('guardarAndamento').checked`, 'outra janela pediu', 5000);
    } finally { await n.fechar(); }

    // aberto com a limpeza ainda pendente (outra janela segura o perfil): começa sem guardar nada
    n = await abrir('window.__tarjaLimpeza = true;');
    try {
      assert.equal(await n.js(`document.getElementById('guardarAndamento').disabled && document.getElementById('termoGuardar').disabled`), true,
        'limpeza pendente: não oferece guardar');
    } finally { await n.fechar(); }
  } finally { s.close(); s.closeAllConnections(); }
}

// ---------- o programa de verdade ----------
const ps = (c) => execFileSync('powershell', ['-NoProfile', '-Command', c]).toString().trim();
const vivo = (pid) => !!ps(`if (Get-Process -Id ${pid} -ErrorAction SilentlyContinue) { 'sim' }`);
// procura o nome (em UTF-8 e em UTF-16) em todos os arquivos da pasta; com o programa aberto, os presos ficam de fora
function rastros(pasta, achados = []) {
  if (!existsSync(pasta)) return achados;
  for (const f of readdirSync(pasta)) {
    const c = join(pasta, f);
    try {
      if (statSync(c).isDirectory()) { rastros(c, achados); continue; }
      const b = readFileSync(c);
      if (b.includes(Buffer.from('Zebedeu', 'utf8')) || b.includes(Buffer.from('Zebedeu', 'utf16le'))) achados.push(c);
    } catch { /* preso pelo programa aberto */ }
  }
  return achados;
}
async function noPrograma() {
  const raiz = mkdtempSync(join(tmpdir(), 'tarja-e2e-perfil-apagar-'));
  const pasta = join(raiz, 'br.tarjalivre.app');
  mkdirSync(pasta);
  const vizinho = join(raiz, 'vizinho.txt');
  writeFileSync(vizinho, 'fica');
  const perfil = join(pasta, 'EBWebView');
  const marca = join(pasta, 'apagar-tudo.pendente');
  const abrir = async () => { const n = await abrirNavegador(CAPTURAS, { perfilFixo: pasta }); await n.abrirPrograma(); return n; };
  const fecharJanela = async (n) => {
    ps(`$p = Get-Process -Id ${n.pid}; [void]$p.CloseMainWindow()`);
    for (let t = 0; t < 60 && vivo(n.pid); t++) await espera(500);
    assert.equal(vivo(n.pid), false, 'o programa terminou');
  };
  const guardar = async (n) => {
    await escrever(n, NOME);
    n.responder(true);
    await n.clicar('termoGuardar');
    assert.match(await guardada(n) || '', /Zebedeu/);
  };
  const apagarTudo = async (n) => {
    n.responder(true);
    await n.clicar('btApagarTudo');
    await n.ate(`/^Apagado.*fechar/s.test(document.getElementById('aviso').textContent)`, 'Apagar tudo', 8000);
    assert.ok(existsSync(marca), 'a marca está no disco');
  };
  try {
    // controle: guardada e fechada sem Apagar tudo, a lista fica no perfil (o teste sabe achá-la) e volta
    let n = await abrir();
    await guardar(n);
    await fecharJanela(n);
    await n.fechar();
    assert.ok(rastros(pasta).length, 'controle: a lista guardada está nos arquivos do perfil');
    // Apagar tudo e fechar: sem rastro e sem a pasta do perfil
    n = await abrir();
    assert.equal(await n.js(`document.getElementById('termos').value`), NOME, 'a lista guardada volta');
    await apagarTudo(n);
    await fecharJanela(n);
    assert.equal(existsSync(perfil), false, 'ao fechar, a pasta do perfil saiu');
    assert.equal(existsSync(marca), false, 'e a marca também');
    assert.deepEqual(rastros(pasta), [], 'nenhum rastro da lista');
    await n.fechar();
    // queda depois do Apagar tudo: a abertura seguinte apaga
    n = await abrir();
    await guardar(n);
    await espera(6000);   // o localStorage demora alguns segundos para ir ao disco
    await apagarTudo(n);
    await n.matar();
    assert.ok(existsSync(perfil) && existsSync(marca), 'depois da queda, o perfil e a marca continuam');
    assert.ok(rastros(pasta).length, 'controle: depois da queda ainda há rastro');
    n = await abrir();
    assert.equal(existsSync(marca), false, 'na abertura seguinte a marca saiu');
    assert.equal(await n.js(`document.getElementById('termos').value`), '', 'e a lista não volta');
    assert.equal(await n.js(`document.getElementById('guardarAndamento').disabled`), false, 'e as opções voltam a valer');
    await fecharJanela(n);
    await n.fechar();
    assert.deepEqual(rastros(pasta), [], 'nenhum rastro depois da queda');
    assert.ok(existsSync(vizinho), 'nada fora da pasta do Tarja foi tocado');
  } finally { rmSync(raiz, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 }); }
}

if (process.env.TARJA_EXE) {
  await noPrograma();
  console.log('apagar tudo: tudo certo no programa (ao fechar e depois de uma queda, sem rastro da lista)');
} else {
  await noHtml(HTML);
  await noHtml(HTML_OCR);
  await noEnderecoDoPrograma();
  console.log('apagar tudo: tudo certo (HTML sem a opção, lista antiga explicada e apagada, pedido ao programa)');
}
