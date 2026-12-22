// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// 7ª auditoria externa (16/12/2026), achado 02, com todos os PDFs novos do auditor (tests/fixtures/auditoria-7,
// sintéticos, só endereços .test, cada um com o HTML de origem ao lado): sublinhado no nome, texto claro em faixa
// escura, rodapé alternado e cabeçalho variável na virada de página, prefixo em destaque com letras espaçadas, siglas,
// agendas, links e outros. Desde a decisão do professor de 16/12/2026, o e-mail sai da busca automática: a procura não
// sugere tarja de e-mail e avisa em quais páginas há endereço, para a pessoa tarjar à mão. Para cada PDF:
// - nenhuma sugestão de e-mail;
// - o aviso embaixo do resumo ("Há endereço de e-mail na(s) página(s) ...: tarje à mão") lista todas as páginas com
//   letras de algum endereço, também as duas da virada (página a mais só se tiver "@" ou for vizinha de uma certa);
// - a tarja à mão, como a pessoa faria, sobre cada linha do endereço, salva em PNG e em JPEG, e conferida com outro
//   leitor (tests/conferir_auditoria7.py): nenhuma tinta das letras dos endereços à vista.
// Os endereços, as páginas e as caixas vêm do HTML de origem e do PDF original, pelo PyMuPDF: nada depende do programa.
// Sem Python (a VM, dentro do exe, com TARJA_PDFS ou TARJA_EXE): o esperado vem de tests/fixtures/auditoria-7/esperado.json,
// gravado no host (na cópia para a VM, por tests/vm/preparar_vm_rodada.py) com:
// python tests/conferir_auditoria7.py --esperado tests/fixtures/auditoria-7 > esperado.json; e a conferência
// pixel a pixel fica para o host:
// python tests/conferir_auditoria7.py <pasta>/casos.json --originais tests/fixtures/auditoria-7 --salvos <pasta>
// Uso: node tests/e2e_auditoria7.mjs [pasta]   (TARJA_HTML=arquivo.html para outro HTML; SO=nome,nome para alguns)
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { RAIZ, montar, abrirNavegador } from './navegador.mjs';
import { conferirAvisoEmail, FIM_DA_PROCURA } from './aviso_email.mjs';

const SAIDA = process.argv[2] || join(RAIZ, 'files', 'e2e-auditoria7');
mkdirSync(SAIDA, { recursive: true });
const PASTA = join(RAIZ, 'tests', 'fixtures', 'auditoria-7');
const CASOS = readdirSync(PASTA).filter((f) => f.endsWith('.pdf')).map((f) => f.slice(0, -4))
  .filter((nome) => !process.env.SO || process.env.SO.split(',').includes(nome));

const SEM_PYTHON = !!(process.env.TARJA_PDFS || process.env.TARJA_EXE);
const ESPERADO = JSON.parse(SEM_PYTHON ? readFileSync(join(PASTA, 'esperado.json'), 'utf8')
  : execFileSync('python', ['-X', 'utf8', join(RAIZ, 'tests', 'conferir_auditoria7.py'), '--esperado', PASTA]).toString());
const falhas = [];

if (!process.env.TARJA_HTML) montar();
let n = await abrirNavegador(SAIDA);
await n.abrirPrograma(process.env.TARJA_HTML || undefined);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const conferir = [];
// cada PDF é procurado e tarjado uma vez e salvo nos dois formatos (as falhas valem para os dois)
{
  for (const [i, nome] of CASOS.entries()) {
    // o navegador recomeça a cada 3 arquivos: depois de umas três perguntas "Fechar mesmo assim?" respondidas pelo
    // protocolo, o Edge sem janela passa a levar 5 s para confirmar cada movimento do mouse (medido em 16/12/2026,
    // com a página livre: o js responde em 1 ms), e a tarja à mão de 130 arquivos não cabia no tempo
    if (i && i % 3 === 0) {
      await n.fechar();
      n = await abrirNavegador(SAIDA);
      await n.abrirPrograma(process.env.TARJA_HTML || undefined);
    }
    const caso = { nome };
    const arquivo = nome + '.pdf';
    await n.enviarArquivo(readFileSync(join(PASTA, arquivo)), arquivo);
    await n.ate(`document.getElementById('nomeArquivo').textContent === '${arquivo}' && document.getElementById('tela').dataset.pagina === '1'`, 'abrir ' + arquivo, 30000);
    await n.clicar('btProcurar');
    // o fim da procura: o resumo deixa de dizer "Procurando..." (e o Revisei volta a valer)
    await n.ate(FIM_DA_PROCURA, 'procurar ' + arquivo, 60000);
    const esp = ESPERADO[nome];
    // nenhuma sugestão de e-mail, e o aviso com as páginas
    falhas.push(...(await conferirAvisoEmail(n, nome, esp.paginas, esp.arroba)));
    if (await n.js("document.querySelectorAll('.sugestao').length")) {
      await n.conferirSugestoes();
      await n.clicar('btAceitarMarcadas');
      await n.ate("document.getElementById('resumoAchados').textContent === 'Nenhuma sugestão pendente.'", 'aceitar ' + arquivo, 10000);
    }
    // a tarja à mão sobre cada linha de cada endereço, com folga de 2 pt, na página inteira à vista
    for (const [pg, caixas] of Object.entries(esp.caixas)) {
      for (let k = 0; k < 40 && (await n.js("document.getElementById('tela').dataset.pagina")) !== pg; k++) {
        const atual = Number(await n.js("document.getElementById('tela').dataset.pagina"));
        await n.clicar(atual < Number(pg) ? 'btProxima' : 'btAnterior');
        await espera(300);
      }
      // o zoom passa de um arquivo para o outro: com o menor, o botão fica desligado (e o clicar esperaria por ele)
      for (let k = 0; k < 8 && (await n.js("(() => { const r = document.getElementById('tela').getBoundingClientRect(); return (r.bottom > innerHeight - 4 || r.right > innerWidth - 4) && !document.getElementById('btMenos').disabled; })()")); k++) {
        await n.clicar('btMenos');
        await espera(300);
      }
      const [lw, lh] = [612, 792];   // folga de cerca de 2 pt na folha A4 ou carta
      for (const [x0, y0, x1, y1] of caixas) {
        await n.arrastar(x0 - 2 / lw, y0 - 2 / lh, x1 + 2 / lw, y1 + 2 / lh);
        await espera(150);
      }
    }
    // passar por todas as páginas (o Salvar pede que cada uma tenha sido vista)
    const total = Number(await n.js("document.getElementById('infoPaginas').textContent")) || 1;
    for (let k = 0; k < 6 && (await n.js("document.getElementById('infoVistas').textContent")) !== `${total} de ${total}`; k++) {
      await n.tecla('ArrowRight', 'ArrowRight', 39);
      await espera(500);
    }
    for (const formato of ['png', 'jpeg']) {
      await n.js(`(() => { const f = document.getElementById('formato'); f.value = '${formato}'; f.dispatchEvent(new Event('change')); })()`);
      if (!(await n.js("document.getElementById('revisei').checked"))) await n.clicar('revisei');
      await n.clicar('btSalvar');
      const saida = join(SAIDA, `${caso.nome}-${formato}.pdf`);
      writeFileSync(saida, await n.esperarDownload('documento-tarjado.pdf', 60000));
      conferir.push({ nome: `${caso.nome} (${formato})`, original: join(PASTA, arquivo), saida });
      await n.ate("!document.body.classList.contains('ocupado')", 'fim do salvar ' + arquivo, 30000);
    }
    n.responder(true);   // fechar depois do download comum pergunta antes (achado 03)
    await n.clicar('btFechar');
    n.esquecerRespostas();
    await n.ate(`![...document.querySelectorAll('#abas .aba')].some((a) => a.textContent.includes('${arquivo}'))`, 'fechar ' + arquivo);
  }
}
await n.fechar();

writeFileSync(join(SAIDA, 'casos.json'), JSON.stringify(conferir, null, 1));
if (falhas.length) {
  console.log(falhas.map((f) => 'FALHA: ' + f).join('\n'));
  assert.fail(`e-mail na busca automática ou aviso de páginas errado em ${falhas.length} caso(s)`);
}
if (SEM_PYTHON) {
  console.log(`auditoria 7: ${conferir.length} PDFs com o aviso de e-mail certo e sem sugestão de e-mail; a conferência pixel a pixel da tarja à mão fica para o host (conferir_auditoria7.py)`);
  process.exit(0);
}
let r;
try {
  r = execFileSync('python', ['-X', 'utf8', join(RAIZ, 'tests', 'conferir_auditoria7.py'), join(SAIDA, 'casos.json')]).toString();
} catch (e) {
  r = String(e.stdout || '');
  const vazou = Object.entries(JSON.parse(r || '{}')).filter(([, c]) => c.visivel || c.nao_achado);
  console.log(vazou.map(([k, c]) => `FALHA: ${k}: ${c.visivel} de ${c.tinta} pixels à vista` + (c.nao_achado ? ` (não achado: ${c.nao_achado})` : '') + (c.vazou ? ` (${c.vazou.join(', ')})` : '')).join('\n'));
  assert.fail(`tinta do endereço à vista no PDF salvo com a tarja à mão em ${vazou.length} caso(s)`);
}
const contas = JSON.parse(r);
console.log(`auditoria 7: ${Object.keys(contas).length} PDFs (PNG e JPEG) sem sugestão de e-mail, com o aviso das páginas certo, ` +
  'e a tarja à mão sem tinta do endereço à vista (' + Object.values(contas).reduce((s, c) => s + c.tinta, 0) + ' pixels de tinta conferidos)');
