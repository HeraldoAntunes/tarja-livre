// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// 11ª auditoria externa (21/12/2026). A regra: a folha sai do estado final, e o que foi conferido é o que sai.
//   R11-01: aceitas + descartadas + sem decisão = oferecidas, com Desfazer, Refazer, borracha, procura repetida e
//           recuperação, também em sequências sorteadas (semente no fim da saída; SEMENTE=n repete);
//   R11-02: a folha só conta o texto de tarja que ficou inteiro à vista (outra tarja, traço ou carimbo por cima, não);
//   R11-03: a data e o lugar do carimbo que saem são os que estavam na tela na conferência;
//   R11-04: CPF pontuado colado ao e-mail vizinho é sugerido com "confira";
//   R11-08 e R11-09: Espaço aciona o botão focado pelo teclado; Enter segurado não aceita nem confere em série.
// Uso: node tests/e2e_auditoria11.mjs   (TARJA_HTML=arquivo.html para rodar contra outro HTML; ITENS=1,2 escolhe)
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { RAIZ, montar, abrirNavegador, espera } from './navegador.mjs';
import { FIM_DA_PROCURA } from './aviso_email.mjs';

const ITENS = (process.env.ITENS || '1,2,3,4,8,9').split(',');
const SEMENTE = Number(process.env.SEMENTE) || (Date.now() % 1e9);
let estado = SEMENTE >>> 0;
const sorteio = (n) => { estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0; return Math.floor((estado / 2 ** 32) * n); };
if (!process.env.TARJA_HTML) montar();
const n = await abrirNavegador(join(RAIZ, 'files', 'e2e-auditoria11'));
// o relógio só da página, para virar o dia sem esperar a meia-noite
await n.cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const D = Date; window.__dias = 0;
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + __dias * 864e5); } static now() { return D.now() + __dias * 864e5; } }; })()` });
await n.abrirPrograma(process.env.TARJA_HTML || undefined);
// dentro do exe a página já estava aberta quando o relógio foi trocado: recarregada, ela o usa
if (process.env.TARJA_EXE) {
  await n.cdp('Page.reload');
  await espera(800);
  await n.abrirPrograma();
  assert.equal(await n.js('typeof window.__dias'), 'number', 'o relógio do teste está na página');
}
const falhas = [];
const conferir = (nome, f) => { try { f(); console.log('ok  ' + nome); } catch (e) { falhas.push(nome); console.log('FALHA ' + nome + ': ' + e.message.split('\n').slice(0, 6).join(' ')); } };
const gerar = async (codigo) => Buffer.from(await n.js(`(() => { const d = new jspdf.jsPDF({ unit: 'pt', format: 'a4' }); d.setFontSize(13); ${codigo};
  const u = new Uint8Array(d.output('arraybuffer')); let s = ''; for (const c of u) s += String.fromCharCode(c); return btoa(s); })()`), 'base64');
const abrir = async (bytes, nome) => {
  await n.enviarArquivo(bytes, nome);
  await n.ate(`document.getElementById('nomeArquivo').textContent === '${nome}' && document.getElementById('tela').dataset.pagina === '1'`, 'abrir ' + nome, 30000);
};
const fechar = async (nome) => {
  n.responder(true, true);
  await n.clicar('btFechar');
  n.esquecerRespostas();
  await n.ate(`![...document.querySelectorAll('#abas .aba')].some((a) => a.textContent.includes('${nome}'))`, 'fechar ' + nome);
};
const tipos = (lista) => n.js(`(() => { for (const c of document.querySelectorAll('#tipos input')) { if (c.checked !== ${JSON.stringify(lista)}.includes(c.value)) c.click(); } })()`);
const procurar = async () => { await n.clicar('btProcurar'); await n.ate(FIM_DA_PROCURA, 'procurar', 30000); };
const pendentes = () => n.js(`document.querySelectorAll('#listaSugestoes .sugestao').length`);
const textoDaCopia = (b64) => n.js(`(async () => { const s = atob('${b64}'); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  const d = await pdfjsLib.getDocument({ data: u, isEvalSupported: false }).promise;
  return (await (await d.getPage(d.numPages)).getTextContent()).items.map((x) => x.str).join(' ').replace(/\\s+/g, ' '); })()`);
const salvar = async () => {
  n.responder(true, true, true);
  if (!(await n.js("document.getElementById('revisei').checked"))) await n.clicar('revisei');
  await n.clicar('btSalvar');
  const bytes = await n.esperarDownload('documento-tarjado.pdf', 60000);
  await n.ate("!document.body.classList.contains('ocupado')", 'fim do salvar', 30000);
  n.esquecerRespostas();
  return bytes;
};
const folha = async () => textoDaCopia((await salvar()).toString('base64'));
const aviso = () => n.texto('aviso');
// clica na sugestão k da lista (abre) e aceita ou descarta pelo botão da página
const decidir = async (k, bt) => {
  await n.js(`document.querySelectorAll('#listaSugestoes .sugestao button')[${k}].click()`);
  await n.ate(`!document.getElementById('acoesSugestao').hidden`, 'abrir a sugestão', 5000);
  await n.clicar(bt);
  await espera(30);
};
const contas = (f, k = 1) => {
  const m = f.match(new RegExp(`Procura automática ${k}\\b.*?(\\d+) oferecida\\(s\\)(.*?)Tarjas vindas dela: (\\d+)`));
  if (!m) return null;
  const num = (r) => Number((m[2].match(r) || [])[1] ?? NaN);
  return { oferecidas: Number(m[1]), aceitas: num(/(\d+) aceita\(s\)/), descartadas: num(/(\d+) descartada\(s\)/), semDecisao: num(/(\d+) sem decisão/) , tarjas: Number(m[3]) };
};
const batem = (c, a, d, s) => {
  assert.ok(c, 'a folha tem a conta da procura');
  assert.deepEqual([c.aceitas, c.descartadas, c.semDecisao], [a, d, s], `aceitas, descartadas, sem decisão: ${JSON.stringify(c)}`);
  assert.equal(c.aceitas + c.descartadas + c.semDecisao, c.oferecidas, 'a soma fecha');
};
await n.js("(() => { const c = document.getElementById('folha'); if (!c.checked) c.click(); })()");
let vez = 0;   // cada PDF com um número: o andamento guardado de um não aparece na abertura do outro
const tres = () => gerar(`d.text('Ficha ${++vez}', 60, 60); d.text('CPF 831.975.872-60', 60, 120); d.text('CNPJ 19.808.456/0001-00', 60, 260); d.text('CPF 514.334.988-55', 60, 400)`);
const UMA = await gerar(`d.text('Uma linha qualquer', 60, 120)`);
const DUAS = await gerar(`d.text('Página um', 60, 120); d.addPage(); d.text('Página dois', 60, 120)`);

if (ITENS.includes('1')) {
  await tipos(['cpf', 'cnpj']);
  const caso = async (nome, passos, esperado) => {
    await abrir(await tres(), 'tres.pdf');
    await procurar();
    for (const p of passos) {
      if (p === 'a') await decidir(0, 'btAceitarEsta');
      else if (p === 'd') await decidir(0, 'btDescartarEsta');
      else if (p === 'u') await n.clicar('btDesfazer');
      else if (p === 'r') await n.clicar('btRefazer');
      else if (p === 'p') await procurar();
    }
    const f = await folha();
    conferir('R11-01 ' + nome, () => batem(contas(f), ...esperado));
    await fechar('tres.pdf');
    return f;
  };
  await caso('controle: aceita, descarta', ['a', 'd'], [1, 1, 1]);
  await caso('aceita, descarta, Desfazer, aceita as três', ['a', 'd', 'u', 'a', 'a', 'a'], [3, 0, 0]);
  await caso('aceita, descarta duas, Desfazer, descarta as três', ['a', 'd', 'd', 'u', 'd', 'd', 'd'], [0, 3, 0]);
  await caso('aceita, Desfazer, descarta as três, Refazer', ['a', 'u', 'd', 'd', 'd', 'r'], [1, 2, 0]);
  const f2 = await caso('procura repetida: a primeira guarda o que foi decidido nela', ['a', 'p', 'd', 'a'], [1, 0, 2]);
  conferir('R11-01 procura repetida: a segunda tem a conta dela', () => batem(contas(f2, 2), 1, 1, 0));

  // borracha na tarja aceita: a sugestão não está mais aceita; desfazer a borracha devolve
  await abrir(await tres(), 'tres.pdf');
  await procurar();
  await decidir(0, 'btAceitarEsta');
  const naTarja = async () => { await n.js(`document.querySelector('[data-ferramenta="borracha"]').click()`); await n.arrastar(100 / 595, 116 / 842, 100 / 595, 116 / 842, { mao: true }); };
  await naTarja();
  let f = await folha();
  conferir('R11-01 tarja apagada com a borracha não conta como aceita', () => batem(contas(f), 0, 1, 2));
  await n.clicar('btDesfazer');
  f = await folha();
  conferir('R11-01 desfazer a borracha devolve a aceita', () => batem(contas(f), 1, 0, 2));
  // sugestão coberta por tarja à mão, e a tarja desfeita: volta para a lista
  await n.js(`document.querySelector('[data-ferramenta="tarja"]').click()`);
  await n.arrastar(0.05, 235 / 842, 0.6, 280 / 842);
  const coberta = await pendentes();
  await n.clicar('btDesfazer');
  const voltou = await pendentes();
  conferir('R11-01 desfeita a tarja à mão, a sugestão volta', () => assert.deepEqual([coberta, voltou], [1, 2]));
  await fechar('tres.pdf');

  // sequências sorteadas contra um modelo à parte: cada sugestão é P, A ou D; o histórico guarda o retrato de antes
  for (let s = 0; s < 14; s++) {
    const ficha = await tres();
    await abrir(ficha, 'tres.pdf');
    await procurar();
    let est = ['P', 'P', 'P'], hist = [], ref = [];
    const passos = [];
    for (let k = 0; k < 14; k++) {
      const p = est.flatMap((e, i) => (e === 'P' ? [i] : []));
      const op = sorteio(4);
      if (op === 0 && p.length) {
        const q = sorteio(p.length);
        await decidir(q, 'btAceitarEsta');
        hist.push({ i: p[q], antes: est.slice() }); ref = [];
        est[p[q]] = 'A'; passos.push('a' + p[q]);
      } else if (op === 1 && p.length) {
        const q = sorteio(p.length);
        await decidir(q, 'btDescartarEsta');
        est[p[q]] = 'D'; passos.push('d' + p[q]);
      } else if (op === 2 && hist.length) {
        await n.clicar('btDesfazer');
        const h = hist.pop(); ref.push(h);
        // volta ao que estava pendente na hora do aceite; as aceitas antes dele continuam aceitas
        est = est.map((e, i) => (h.antes[i] === 'P' ? 'P' : e)); passos.push('u');
      } else if (op === 3 && ref.length) {
        await n.clicar('btRefazer');
        const h = ref.pop(); hist.push(h);
        est[h.i] = 'A'; passos.push('r');
      }
    }
    if (s % 2) {
      // fecha e recupera antes de salvar
      await espera(2300);
      await fechar('tres.pdf');
      await abrir(ficha, 'tres.pdf');
      if (est.includes('A')) { await n.ate(`!document.getElementById('andamento').hidden`, 'oferta', 8000); await n.clicar('btRecuperar'); passos.push('recupera'); }
      else { await fechar('tres.pdf'); continue; }
    }
    const g = await folha();
    const conta = (x) => est.filter((e) => e === x).length;
    conferir(`R11-01 sorteio ${s} (${passos.join(' ')})`, () => { batem(contas(g), conta('A'), conta('D'), conta('P')); assert.equal(contas(g).tarjas, conta('A')); });
    await fechar('tres.pdf');
  }
}

// marcas guardadas por outra versão: a 1.2.4 não dizia de onde veio a tarja, e a rc.10 não numerava as sugestões
if (ITENS.includes('1')) {
  const deAntes = async (nome, extra, marca, olhar) => {
    const pdf = await tres();
    await abrir(pdf, 'antigo.pdf');
    const hash = await n.texto('infoHash');
    await fechar('antigo.pdf');
    await n.js(`new Promise((ok) => { const q = indexedDB.open('tarja-livre', 1); q.onsuccess = () => { const t = q.result.transaction('andamento', 'readwrite');
      t.objectStore('andamento').put({ quando: Date.now(), ...${JSON.stringify(extra)}, paginas: [{ vista: true, marcas: [${JSON.stringify(marca)}] }] }, '${hash}'); t.oncomplete = () => { q.result.close(); ok(1); }; }; })`);
    await abrir(pdf, 'antigo.pdf');
    await n.ate(`!document.getElementById('andamento').hidden`, 'oferta antiga', 8000);
    await n.clicar('btRecuperar');
    const g = await folha();
    conferir(nome, () => olhar(g));
    await fechar('antigo.pdf');
  };
  const tarja = { tipo: 'tarja', cor: '#000000', x: 90, y: 108, w: 100, h: 16 };
  await deAntes('folha: marca da 1.2.4 sai sem registro de origem, não como feita à mão', {}, tarja, (g) => {
    assert.match(g, /Tarjas: 1 \(0 marcadas à mão, 0 vindas da busca automática.*; 1 recuperadas de uma versão anterior, sem registro de origem\)/);
    assert.match(g, /Procura automática: sem registro de uso/);
  });
  await deAntes('folha: procura sem as sugestões numeradas sai sem registro, não com conta inventada',
    { pesquisas: [{ tipos: ['cpf'], termos: 0, oferecidas: 3, aceitas: 1, descartadas: 5 }] }, { ...tarja, busca: true, pesquisa: 1 }, (g) => {
      assert.match(g, /Sugestões dela: sem registro\. Tarjas vindas dela: 1/);
      assert.match(g, /Tarjas: 1 \(0 marcadas à mão, 1 vindas/);
    });
}

if (ITENS.includes('2')) {
  const rotulo = (t) => n.js(`(() => { const r = document.getElementById('rotuloTarja'); r.value = '${t}'; r.dispatchEvent(new Event('input')); })()`);
  const emTarjas = (f) => { const m = f.match(/Texto nas tarjas:[^.]*?(\d+) de (\d+) tarja/); return m ? [Number(m[1]), Number(m[2])] : /Texto nas tarjas: nenhum/.test(f) ? 'nenhum' : null; };
  const caneta = async () => { await n.js(`document.querySelector('[data-ferramenta="caneta"]').click()`); await n.arrastar(0.2, 0.25, 0.6, 0.25, { mao: true }); await n.js(`document.querySelector('[data-ferramenta="tarja"]').click()`); };
  const casos = [
    ['controle: uma tarja com o texto à vista', async () => {}, [1, 1]],
    ['página inteira por cima', async () => { await n.clicar('btPaginaInteira'); }, [1, 2]],
    ['tarja ao lado não cobre', async () => { await n.arrastar(0.2, 0.5, 0.6, 0.6); }, [2, 2]],
    ['traço de caneta por cima do texto', caneta, [0, 1]],
    ['carimbo por cima do texto', async () => {
      await n.clicar('carAtivo');
      const k = await n.js(`(() => { const r = document.getElementById('tela').getBoundingClientRect(); return [r.width, r.height]; })()`);
      assert.ok(k[0]);
      await levarCarimbo(0.3, 0.24);
    }, [0, 1]],
  ];
  for (const [nome, passo, esperado] of casos) {
    await abrir(UMA, 'uma.pdf');
    await rotulo('OMITIDO');
    await n.arrastar(0.2, 0.2, 0.6, 0.3);
    await passo();
    const f = await folha();
    conferir('R11-02 ' + nome, () => assert.deepEqual(emTarjas(f), esperado, f.match(/Texto nas tarjas[^.]*/)?.[0]));
    if (await n.js(`document.getElementById('carAtivo').checked`)) await n.clicar('carAtivo');
    await rotulo('');
    await fechar('uma.pdf');
  }
}

// acha o carimbo na tela pela borda azul e o arrasta; soltar: false deixa o botão apertado
async function levarCarimbo(fx, fy, { soltar = true } = {}) {
  await n.js(`document.querySelector('[data-ferramenta="mao"]').click()`);
  const c = await n.js(`(() => { const t = document.getElementById('tela'), g = t.getContext('2d'), d = g.getImageData(0, 0, t.width, t.height).data;
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let y = 0; y < t.height; y += 2) for (let x = 0; x < t.width; x += 2) { const i = (y * t.width + x) * 4;
      if (d[i] < 70 && d[i + 2] - d[i] > 70 && d[i + 2] - d[i + 1] > 50) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    const r = t.getBoundingClientRect(); return { x: r.left + (x0 + x1) / 2 / t.width * r.width, y: r.top + (y0 + y1) / 2 / t.height * r.height, l: r.left, t: r.top, w: r.width, h: r.height, achou: x1 > 0 }; })()`);
  assert.ok(c.achou, 'o carimbo está na tela');
  const p = { x: c.l + fx * c.w, y: c.t + fy * c.h };
  await n.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: c.x, y: c.y, button: 'left', buttons: 1, clickCount: 1 });
  for (let k = 1; k <= 4; k++) await n.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: c.x + ((p.x - c.x) * k) / 4, y: c.y + ((p.y - c.y) * k) / 4, button: 'left', buttons: 1 });
  if (soltar) await n.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', ...p, button: 'left', buttons: 0, clickCount: 1 });
  return p;
}
const conferidas = () => n.js(`document.querySelectorAll('.mini-pag.conferida').length`);
// a imagem da página i da cópia, em claridade reduzida, para comparar duas cópias
const imagem = (b64, i) => n.js(`(async () => { const s = atob('${b64}'); const u = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) u[k] = s.charCodeAt(k);
  const d = await pdfjsLib.getDocument({ data: u, isEvalSupported: false }).promise; const p = await d.getPage(${i}); const v = p.getViewport({ scale: 1.5 });
  const c = document.createElement('canvas'); c.width = v.width; c.height = v.height; const g = c.getContext('2d'); await p.render({ canvasContext: g, viewport: v, intent: 'print' }).promise;
  const x = g.getImageData(0, 0, c.width, c.height).data; let h = 0; for (let k = 0; k < x.length; k += 4) h = (Math.imul(h, 31) + x[k] * 3 + x[k + 1] * 5 + x[k + 2]) | 0; return h; })()`);

if (ITENS.includes('3')) {
  await abrir(DUAS, 'duas.pdf');
  await n.js(`(() => { const c = document.getElementById('carData'); if (!c.checked) c.click(); document.getElementById('carAtivo').click(); })()`);
  await n.conferirTodas();
  const controle = (await salvar()).toString('base64');
  // a virada com a caixa "Salvar como" aberta: sai o que foi conferido
  await n.js(`window.__salvo = null; window.showSaveFilePicker = async () => { window.__dias = 1; return { name: 'x.pdf', createWritable: async () => ({ write: async (b) => { window.__salvo = b; }, close: async () => {} }) }; }`);
  await n.conferirTodas();
  if (!(await n.js("document.getElementById('revisei').checked"))) await n.clicar('revisei');
  await n.clicar('btSalvar');
  await n.ate(`!!window.__salvo && !document.body.classList.contains('ocupado')`, 'salvar pela caixa', 60000);
  const virada = await n.js(`(() => { let s = ''; for (const c of new Uint8Array(window.__salvo)) s += String.fromCharCode(c); return btoa(s); })()`);
  await n.js(`window.showSaveFilePicker = undefined`);
  const iguais = [await imagem(controle, 1) === await imagem(virada, 1), await imagem(controle, 2) === await imagem(virada, 2)];
  conferir('R11-03 virada com a caixa aberta: sai a data conferida', () => assert.deepEqual(iguais, [true, true]));
  // depois de salvar, a tela e a conferência acompanham o dia novo
  await n.ate(`document.querySelectorAll('.mini-pag.conferida').length === 0`, 'a data nova pede conferência', 5000).catch(() => {});
  const depois = await conferidas();
  conferir('R11-03 com o dia novo, a conferência cai', () => assert.equal(depois, 0));

  // tela antiga: virou o dia com a página à vista; o primeiro "Conferi" mostra a data nova e não vale
  await n.conferirTodas();
  const retrato = () => n.js(`(() => { const t = document.getElementById('tela'); const x = t.getContext('2d').getImageData(0, 0, t.width, t.height).data; let h = 0; for (let k = 0; k < x.length; k += 4) h = (Math.imul(h, 31) + x[k] + x[k + 1] * 3 + x[k + 2]) | 0; return h; })()`);
  await n.js(`document.getElementById('carTexto').dispatchEvent(new Event('input'))`);   // desfaz a conferência de todas
  const antesDoDia = await retrato();
  await n.js(`window.__dias = 2; document.getElementById('btConferiPagina').click()`);
  await espera(300);
  const r = { conferidas: await conferidas(), mudouTela: (await retrato()) !== antesDoDia, aviso: await aviso() };
  conferir('R11-03 a data velha à vista não é conferida: a tela mostra a nova primeiro', () => { assert.equal(r.conferidas, 0, JSON.stringify(r)); assert.ok(r.mudouTela, 'a tela mudou'); assert.match(r.aviso, /data do carimbo/i); });

  // carimbo na mão: Conferir e Salvar recusam; a cópia não sai
  await n.conferirTodas();
  if (!(await n.js("document.getElementById('revisei').checked"))) await n.clicar('revisei');
  const p = await levarCarimbo(0.5, 0.5, { soltar: false });
  await n.clicar('btSalvar');
  await espera(1500);
  const naMao = { saiu: await n.esperarDownload('documento-tarjado.pdf', 1500).then(() => true, () => false), aviso: await aviso() };
  conferir('R11-03 carimbo na mão: Salvar é recusado', () => { assert.equal(naMao.saiu, false); assert.match(naMao.aviso, /solte/i); });
  await n.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', ...p, button: 'left', buttons: 0, clickCount: 1 });
  await espera(100);
  const soltou = await conferidas();
  conferir('R11-03 solto noutro lugar, a conferência cai', () => assert.equal(soltou, 0));
  // o outro lado: clicar no carimbo sem mover não muda o PDF
  await n.conferirTodas();
  const antes = await conferidas();
  const onde = await n.js(`(() => { const r = document.getElementById('tela').getBoundingClientRect(); return { x: r.left + 0.5 * r.width, y: r.top + 0.5 * r.height }; })()`);
  await n.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', ...onde, button: 'left', buttons: 1, clickCount: 1 });
  await n.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', ...onde, button: 'left', buttons: 0, clickCount: 1 });
  await espera(100);
  const clicou = await conferidas();
  conferir('R11-03 clicar no carimbo sem mover não desfaz a conferência', () => assert.deepEqual([antes, clicou], [2, 2]));
  await n.clicar('carAtivo');
  await fechar('duas.pdf');
}

if (ITENS.includes('4')) {
  await tipos(['cpf', 'cnpj']);
  const casos = [
    ['CPF pontuado colado ao e-mail', '831.975.872-60fulano.teste@exemplo.test', 1],
    ['CNPJ pontuado colado ao e-mail', '19.808.456/0001-00contato@exemplo.test', 1],
    ['CPF sem pontuação colado: é do endereço', '83197587260fulano@exemplo.test', 0],
    ['CPF pontuado de dígito inválido', '831.975.872-61fulano@exemplo.test', 0],
    ['CPF pontuado e logo o @: é do endereço', '831.975.872-60@exemplo.test', 0],
    ['controle: com espaço', '831.975.872-60 fulano@exemplo.test', 1],
  ];
  for (const [nome, linha, esperado] of casos) {
    await abrir(await gerar(`d.text('${linha}', 60, 120)`), 'linha.pdf');
    await procurar();
    const r = await n.js(`[...document.querySelectorAll('#listaSugestoes .sugestao')].map((e) => [e.textContent, e.classList.contains('revisar')])`);
    conferir('R11-04 ' + nome, () => { assert.equal(r.length, esperado, JSON.stringify(r)); if (/^C.* pontuado colado/.test(nome)) assert.equal(r[0][1], true, 'com "confira"'); });
    await fechar('linha.pdf');
  }
}

const apertar = (key, code, vk, extra = {}) => n.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk, ...(key === 'Enter' ? { text: '\r' } : key === ' ' ? { text: ' ' } : {}), ...extra });
const largar = (key, code, vk) => n.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });

if (ITENS.includes('8')) {
  await abrir(DUAS, 'duas.pdf');
  // chega ao botão "Próxima" pelo teclado, como quem não usa mouse
  await n.js(`document.getElementById('btAnterior').focus(); document.getElementById('btProxima').focus()`);
  await apertar('Tab', 'Tab', 9, { modifiers: 8 }); await largar('Tab', 'Tab', 9);
  await n.js(`document.getElementById('btProxima').focus()`);
  await apertar(' ', 'Space', 32); await largar(' ', 'Space', 32);
  await espera(500);
  const foi = await n.js(`document.getElementById('tela').dataset.pagina`);
  conferir('R11-08 Espaço aciona o botão focado pelo teclado', () => assert.equal(foi, '2'));
  // o outro lado: depois de clicar com o mouse, o Espaço continua sendo a Mão e não repete o clique
  await n.js(`document.querySelector('[data-ferramenta="tarja"]').click(); document.getElementById('btAnterior').click()`);
  await espera(400);
  const bt = await n.js(`(() => { const r = document.getElementById('btProxima').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await n.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', ...bt, button: 'left', buttons: 1, clickCount: 1 });
  await n.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', ...bt, button: 'left', buttons: 0, clickCount: 1 });
  await espera(400);
  await n.js(`document.getElementById('btAnterior').click()`);
  await espera(400);
  await apertar(' ', 'Space', 32);
  const mao = await n.js(`!!document.querySelector('[data-ferramenta="mao"].ativo')`);
  await largar(' ', 'Space', 32);
  await espera(400);
  const pagina = await n.js(`document.getElementById('tela').dataset.pagina`);
  conferir('R11-08 depois do mouse, Espaço segue sendo a Mão', () => assert.deepEqual([mao, pagina], [true, '1']));
  await fechar('duas.pdf');
}

if (ITENS.includes('9')) {
  await tipos(['cpf', 'cnpj']);
  await abrir(await tres(), 'tres.pdf');
  await procurar();
  await n.js(`document.querySelectorAll('#listaSugestoes .sugestao button')[0].click()`);
  await n.ate(`!document.getElementById('acoesSugestao').hidden`, 'abrir a sugestão', 5000);
  await n.js(`document.getElementById('btAceitarEsta').focus()`);
  await apertar('Enter', 'Enter', 13);
  for (let k = 0; k < 8; k++) { await espera(40); await apertar('Enter', 'Enter', 13, { autoRepeat: true }); }
  await largar('Enter', 'Enter', 13);
  await espera(200);
  const restam = await pendentes();
  conferir('R11-09 Enter segurado aceita uma só', () => assert.equal(restam, 2));
  await fechar('tres.pdf');
  // o mesmo no "Conferi esta página"
  await abrir(DUAS, 'duas.pdf');
  await n.js(`document.querySelectorAll('.mini-pag')[1].click()`); await espera(500);
  await n.js(`document.querySelectorAll('.mini-pag')[0].click()`); await espera(500);
  await n.js(`document.getElementById('btConferiPagina').focus()`);
  await apertar('Enter', 'Enter', 13);
  for (let k = 0; k < 8; k++) { await espera(150); await apertar('Enter', 'Enter', 13, { autoRepeat: true }); }
  await largar('Enter', 'Enter', 13);
  const c = await conferidas();
  conferir('R11-09 Enter segurado confere uma página só', () => assert.equal(c, 1));
  await fechar('duas.pdf');
}

const erros = n.erros.filter((e) => !e.startsWith('janela inesperada'));
conferir('console limpo', () => assert.deepEqual(erros, []));
await n.fechar();
console.log(`semente ${SEMENTE}`);
if (falhas.length) { console.log(`auditoria 11: ${falhas.length} falha(s)`); process.exit(1); }
console.log('auditoria 11: tudo certo (contas da folha pelo estado final, texto à vista, carimbo conferido é o que sai, CPF colado ao e-mail, teclado)');
