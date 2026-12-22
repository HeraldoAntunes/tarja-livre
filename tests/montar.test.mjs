// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// Testes dos arquivos montados (o normal e o com OCR): política de segurança, nada carregado de fora e versão igual
// em todos os lugares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
// texto usado dentro de uma expressão regular, com todos os caracteres especiais escapados
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
execFileSync('python', ['-X', 'utf8', join(RAIZ, 'scripts', 'montar.py')]);
const sha = (t) => `'sha256-${createHash('sha256').update(t, 'utf8').digest('base64')}'`;

function examinar(nome) {
  const html = readFileSync(join(RAIZ, 'dist', nome), 'utf8');
  const csp = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)?.[1] || '';
  const diretiva = (d) => csp.split(';').map((x) => x.trim()).find((x) => x.startsWith(d + ' ')) || '';
  return { html, csp, diretiva };
}
const VERSOES = [
  { nome: 'Tarja Livre.html', scripts: 3, wasm: false },
  { nome: 'Tarja Livre com OCR.html', scripts: 4, wasm: true },
];

for (const { nome, scripts: quantos, wasm } of VERSOES) {
  const { html, csp, diretiva } = examinar(nome);

  test(`${nome}: política de segurança fecha a rede e só libera os scripts da própria página`, () => {
    assert.ok(csp, 'meta CSP presente');
    assert.equal(diretiva('default-src'), "default-src 'none'");
    assert.equal(diretiva('connect-src'), "connect-src 'none'");
    // imagem só embutida (o favicon), nunca de endereço
    assert.equal(diretiva('img-src'), 'img-src data:');
    assert.equal(diretiva('object-src'), "object-src 'none'");
    assert.equal(diretiva('form-action'), "form-action 'none'");
    assert.ok(!/unsafe-inline|'unsafe-eval'/.test(csp), 'sem unsafe-inline nem unsafe-eval');
    // WebAssembly (o núcleo do OCR) só na versão com OCR
    assert.equal(/'wasm-unsafe-eval'/.test(csp), wasm, wasm ? 'WebAssembly liberado' : 'sem WebAssembly');
    assert.ok(!/https?:/.test(csp), 'nenhum endereço de fora na política');
  });

  test(`${nome}: cada script que roda tem o seu hash na política, e nenhum vem de fora`, () => {
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script[^>]*>/gi)];
    const rodam = scripts.filter(([, atrib]) => !/type="text\/plain"/.test(atrib));
    assert.equal(rodam.length, quantos, 'jsPDF, PDF.js, o programa' + (wasm ? ' e o Tesseract' : ''));
    for (const [, atrib, corpo] of rodam) {
      assert.ok(!/\bsrc=/.test(atrib), 'script sem src');
      assert.ok(diretiva('script-src').includes(sha(corpo)), 'hash do script na CSP');
    }
    const [, estilo] = html.match(/<style>([\s\S]*?)<\/style>/);
    assert.ok(diretiva('style-src').includes(sha(estilo)), 'hash do estilo na CSP');
    // fora dos scripts (as bibliotecas têm textos com essas palavras, que não são marcação)
    // repetido até não sobrar nada (um <script> partido ao meio não esconde outro: CodeQL, multi-character sanitization)
    let pagina = html, antes;
    do { antes = pagina; pagina = pagina.replace(/<script\b[^>]*>[\s\S]*?<\/script[^>]*>/gi, ''); } while (pagina !== antes);
    assert.ok(!/<(script|link|img|iframe)[^>]+(src|href)="https?:/i.test(pagina), 'nada carregado da internet');
    assert.ok(!/\sstyle="/.test(pagina), 'sem style="" (a CSP bloquearia)');
    assert.equal(html.includes('id="ocr-worker"'), wasm, 'worker do OCR só na versão com OCR');
  });

  test(`${nome}: favicon embutido é o mesmo docs/img/icone.svg do README`, () => {
    const href = html.match(/<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml;base64,([^"]+)">/)?.[1];
    assert.ok(href, 'favicon em data URL');
    assert.deepEqual(Buffer.from(href, 'base64'), readFileSync(join(RAIZ, 'docs', 'img', 'icone.svg')));
  });

  test(`${nome}: "Ver se há versão nova" só abre a página de versões, numa aba nova`, () => {
    const a = html.match(/<a[^>]*id="verVersaoNova"[^>]*>/)?.[0] || '';
    assert.match(a, /href="https:\/\/github\.com\/HeraldoAntunes\/tarja-livre\/releases\/latest"/, 'endereço da página de versões');
    assert.match(a, /target="_blank"/, 'abre no navegador, fora do programa');
    assert.match(a, /rel="noopener noreferrer"/, 'sem acesso de volta à página do programa');
    // o programa em si continua sem pedir nada à rede
    const programa = readFileSync(join(RAIZ, 'src', 'app.js'), 'utf8');
    assert.ok(!/\bfetch\(|XMLHttpRequest|sendBeacon|new WebSocket/.test(programa), 'sem fetch, XHR, beacon ou WebSocket no programa');
  });
}

test('worker do OCR: o pedido de rede é trocado pelos dados embutidos', () => {
  const { html } = examinar('Tarja Livre com OCR.html');
  const worker = html.match(/<script type="text\/plain" id="ocr-worker">([\s\S]*?)<\/script>/)[1];
  assert.ok(worker.startsWith('// Tarja Livre'), 'a parte nossa vem antes do Tesseract');
  assert.ok(worker.indexOf('self.fetch =') < worker.indexOf('var TesseractCore'), 'fetch trocado antes do núcleo');
  assert.ok(!worker.includes('__DADOS_POR__'), 'dados do português embutidos');
});

// o Firefox devolvia a lista de nomes ao recarregar a página, mesmo com "Guardar" desmarcado (validação no Linux,
// 30/10/2026): o campo não pode entrar na restauração de formulário do navegador
test('lista de nomes com autocomplete="off", nas duas versões', () => {
  for (const { nome } of VERSOES) {
    const campo = examinar(nome).html.match(/<textarea id="termos"[^>]*>/);
    assert.ok(campo, 'campo da lista em ' + nome);
    assert.match(campo[0], /\sautocomplete="off"/, 'autocomplete="off" na lista de nomes em ' + nome);
  }
});

// desde a rc.12: a procura é só uma ajuda; nada dispensa a revisão humana visual
test('aviso de que a procura é só uma ajuda, nas duas versões: na seção da procura, nos passos e no resultado', () => {
  for (const { nome } of VERSOES) {
    const { html } = examinar(nome);
    const ajuda = html.match(/<p class="aviso-ajuda" id="avisoAjuda">([\s\S]*?)<\/p>/);
    assert.ok(ajuda, 'aviso na seção da procura em ' + nome);
    assert.doesNotMatch(ajuda[0], /\shidden/, 'à vista, sem clicar, em ' + nome);
    // desde a 1.2.5 (orientação do professor, 16/12/2026): o caminho recomendado é a tarja manual, e a busca só ajuda
    assert.match(ajuda[1].replace(/\s+/g, ' '), /com cautela.*pode errar e deixar dados passarem.*prioridade à tarja feita por você.*documentos importantes.*à mão e confira página por página/, nome);
    assert.match(html, /nada dispensa olhar cada página com os próprios olhos/, 'nos passos do Conferir e aceitar em ' + nome);
    assert.match(html, /Isso não quer dizer que o documento não tem dados pessoais/, '"Nada encontrado" explicado em ' + nome);
    const secao = html.slice(html.indexOf('<section class="secao-procura">'), html.indexOf('id="opcoesProcura"'));
    assert.match(secao, /id="avisoAjuda"/, 'fora das opções que abrem e fecham em ' + nome);
  }
});
test('PDF.js aberto com isEvalSupported desligado', () => {
  assert.match(readFileSync(join(RAIZ, 'src', 'app.js'), 'utf8'), /isEvalSupported:\s*false/);
});

test('versão igual no programa, no CHANGELOG e no CITATION', () => {
  const versao = readFileSync(join(RAIZ, 'src', 'versao.js'), 'utf8').match(/VERSAO = '([^']+)'/)[1];
  const changelog = readFileSync(join(RAIZ, 'CHANGELOG.md'), 'utf8');
  const citation = readFileSync(join(RAIZ, 'CITATION.cff'), 'utf8');
  assert.match(changelog, new RegExp(`^## \\[${escRe(versao)}\\]`, 'm'), 'CHANGELOG com a versão');
  assert.match(citation, new RegExp(`^version: "${escRe(versao)}"`, 'm'), 'CITATION com a versão');
  assert.match(readFileSync(join(RAIZ, 'app', 'Cargo.toml'), 'utf8'), new RegExp(`^version = "${escRe(versao)}"`, 'm'), 'exe (Cargo.toml) com a versão');
  assert.equal(JSON.parse(readFileSync(join(RAIZ, 'app', 'tauri.conf.json'), 'utf8')).version, versao, 'exe (tauri.conf.json) com a versão');
  for (const { nome } of VERSOES) assert.ok(examinar(nome).html.includes(`VERSAO = '${versao}'`), 'versão em ' + nome);
});

test('sem o Criar-atalho-TarjaLivre.cmd desde a 1.2.5 (o Defender o acusava, decisão do professor de 17/12/2026)', () => {
  assert.ok(!existsSync(join(RAIZ, 'src', 'criar-atalho.cmd')), 'o modelo do .cmd saiu');
  assert.doesNotMatch(readFileSync(join(RAIZ, 'scripts', 'montar.py'), 'utf8'), /criar_atalho|criar-atalho\.cmd/, 'o montador não gera o .cmd');
  assert.doesNotMatch(readFileSync(join(RAIZ, 'README.md'), 'utf8'), /releases\/download\/[^)\s]*Criar-atalho/, 'o README não manda baixar o .cmd');
});

test('avisos das bibliotecas Rust do exe (7ª auditoria, achado 09): Tauri, Tao e Wry com o texto da licença, e a lista em dia com o Cargo.lock', () => {
  const avisos = readFileSync(join(RAIZ, 'THIRD-PARTY-NOTICES-EXE.md'), 'utf8');
  for (const b of ['tauri', 'tao', 'wry', 'webview2-com']) assert.match(avisos, new RegExp(`^### ${b} `, 'm'), b + ' com o texto da licença');
  // gerado de novo a partir do Cargo.lock: tem de sair igual (sem o cargo ou sem os pacotes baixados, o teste pula)
  const tmp = join(tmpdir(), `tarja-avisos-${process.pid}.md`);
  try {
    execFileSync('python', ['-I', '-X', 'utf8', join(RAIZ, 'scripts', 'avisos_exe.py'), '--saida', tmp], { cwd: RAIZ, stdio: 'pipe' });
  } catch (e) { console.log('avisos do exe: cargo metadata indisponível, conferência pulada'); return; }
  const novo = readFileSync(tmp, 'utf8'); rmSync(tmp, { force: true });
  assert.ok(novo === avisos, 'THIRD-PARTY-NOTICES-EXE.md desatualizado: rode python -I -X utf8 scripts/avisos_exe.py');
});

test('pako (dentro do jsPDF) com as licenças MIT e Zlib no Sobre do HTML', () => {
  const t = readFileSync(join(RAIZ, 'vendor', 'jspdf', 'PAKO-LICENSE.txt'), 'utf8');
  assert.match(t, /The MIT License/); assert.match(t, /Jean-loup Gailly and Mark Adler/);
  for (const { nome } of VERSOES) assert.ok(examinar(nome).html.includes('Jean-loup Gailly and Mark Adler'), 'licença Zlib do pako em ' + nome);
});

test('Instalar-TarjaLivre-<versão>.zip: o exe, a LICENSE, os avisos e o LEIA-ME, com os mesmos bytes a cada montagem', () => {
  // padrão dos quatro programas (29/10/2026): nenhum exe solto na release, o exe vai neste zip
  // a pasta temporária sai no fim do Python, também se ele falhar (atexit), e o zip é lido da memória para não
  // ficar preso no Windows
  const py = 'import sys, tempfile, zipfile, hashlib, pathlib, atexit, shutil, io; sys.path.insert(0, "scripts"); import montar\n' +
    'v = montar.re.search(r"VERSAO = \'([^\']+)\'", montar.ler(montar.SRC / "versao.js")).group(1)\n' +
    'd = pathlib.Path(tempfile.mkdtemp(prefix="tarja-teste-zip-")); atexit.register(shutil.rmtree, d, True); exe = d / "falso.exe"; exe.write_bytes(b"MZ" + bytes(range(256)) * 64)\n' +
    'hs = []\n' +
    'for k in (1, 2):\n' +
    '    montar.zip_instalar(exe, d / f"{k}.zip", v); hs.append(hashlib.sha256((d / f"{k}.zip").read_bytes()).hexdigest())\n' +
    'z = zipfile.ZipFile(io.BytesIO((d / "1.zip").read_bytes())); leia = z.read("LEIA-ME.txt")\n' +
    'print(v); print(hs[0] == hs[1]); print("|".join(z.namelist())); print(z.read(f"TarjaLivre-{v}.exe") == exe.read_bytes())\n' +
    'print(leia.startswith(b"\\xef\\xbb\\xbf")); print(b"\\n" not in leia.replace(b"\\r\\n", b"")); print(f"TarjaLivre-{v}.exe".encode() in leia)\n' +
    'print(z.read("LICENSE") == pathlib.Path("LICENSE").read_bytes())';
  const [v, iguais, nomes, exeIgual, bom, crlf, citaExe, licenca] = execFileSync('python', ['-X', 'utf8', '-c', py], { cwd: RAIZ })
    .toString('utf8').trim().split(/\r?\n/);
  assert.equal(iguais, 'True', 'duas montagens, o mesmo SHA-256');
  assert.deepEqual(nomes.split('|'), [`TarjaLivre-${v}.exe`, 'LEIA-ME.txt', 'LICENSE', 'THIRD-PARTY-NOTICES.md', 'THIRD-PARTY-NOTICES-EXE.md'], 'conteúdo do zip');
  assert.equal(exeIgual, 'True', 'o exe dentro é o montado');
  assert.equal(bom, 'True', 'LEIA-ME com BOM (Bloco de Notas antigo)');
  assert.equal(crlf, 'True', 'LEIA-ME com CRLF');
  assert.equal(citaExe, 'True', 'LEIA-ME diz o nome do exe da versão');
  assert.equal(licenca, 'True', 'a LICENSE do repositório');
});

// 1.2.5 (decisão do professor, 16/12/2026): a tarja manual é o caminho recomendado; sem aceitar tudo com um clique
test('o painel começa pela tarja manual, e não há "Aceitar todas" nem "Aceitar desta página"', () => {
  for (const { nome } of VERSOES) {
    const { html } = examinar(nome);
    const manual = html.indexOf('<section class="secao-manual">'), busca = html.indexOf('<section class="secao-procura">');
    assert.ok(manual > 0 && manual < busca, 'o quadro "Marque você o que cobrir" vem antes da busca em ' + nome);
    assert.match(html, /<h2>Marque você o que cobrir<\/h2>/, nome);
    assert.doesNotMatch(html, /id="btAceitarTodas"|id="btAceitarPagina"/, 'sem os botões de aceitar tudo em ' + nome);
    assert.match(html, /id="btAceitarMarcadas"/, '"Aceitar marcadas" continua em ' + nome);
  }
});

test('SPDX nos arquivos do exe e README sem prometer o que não acontece (LISTA-1.2.6: 13, 06, R8-09)', () => {
  for (const f of ['app/build.rs', 'app/Cargo.toml', 'app/tauri.conf.json.license']) {
    assert.match(readFileSync(join(RAIZ, ...f.split('/')), 'utf8'), /SPDX-License-Identifier: MIT/, 'SPDX em ' + f);
  }
  const readme = readFileSync(join(RAIZ, 'README.md'), 'utf8');
  assert.match(readme, /certutil -hashfile Instalar-TarjaLivre-x\.y\.z\.zip SHA256/, 'verificação do zip de instalação');
  assert.doesNotMatch(readme, /andamento some ao salvar, ao fechar o arquivo/, 'o download comum e o fechar mantêm o andamento');
  assert.doesNotMatch(readFileSync(join(RAIZ, 'docs', 'GUIA-DE-USO.md'), 'utf8'), /some ao salvar, ao fechar o arquivo/, 'o Guia também');
});

test('R9-02 e R9-03 (limite da busca): o texto não promete que o aviso de e-mail cita todas as páginas', () => {
  for (const f of ['README.md', 'docs/GUIA-DE-USO.md', 'src/index.html']) {
    const t = readFileSync(join(RAIZ, ...f.split('/')), 'utf8');
    assert.doesNotMatch(t, /avisa em quais páginas há endereço|em quais\s+páginas há endereço/, f + ' promete todas as páginas');
  }
});

test('04 (texto): "Apagar tudo" não promete tirar do computador o que o navegador pode manter', () => {
  for (const f of ['README.md', 'docs/GUIA-DE-USO.md', 'src/index.html', 'src/app.js']) {
    const t = readFileSync(join(RAIZ, ...f.split('/')), 'utf8');
    assert.doesNotMatch(t, /tira deste computador as escolhas|Apaga deste computador as escolhas|Apagado deste computador/, f);
  }
});
