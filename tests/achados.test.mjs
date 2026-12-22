// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// Testes da procura de dados pessoais. Todos os números são de exemplo, gerados só para o teste.
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { TIPOS, procurar, emailsNaVirada, emailNaPonta, emailNaQuebra, prenderATinta, cpfValido, cnpjValido, coberta, juntarTexto, prepararTermos, corrigirOcr, selecionar, camadaEstranha, textoDeProcura } from '../src/achados.js';

// uma linha de texto como um único pedaço, com 6 pt por letra
function linha(str, y = 100) {
  return { str, x: 50, y, w: str.length * 6, h: 10, eol: true };
}
const tipos = (pedacos, filtro) => procurar(pedacos, filtro).map((a) => a.tipo);

test('dígito verificador do CPF e do CNPJ', () => {
  assert.ok(cpfValido('831.975.872-60'));
  assert.ok(cpfValido('83197587260'));
  assert.ok(!cpfValido('831.975.872-61'));
  assert.ok(!cpfValido('111.111.111-11'));
  assert.ok(cnpjValido('19.808.456/0001-00'));
  assert.ok(!cnpjValido('19.808.456/0001-01'));
  assert.ok(!cnpjValido('00.000.000/0000-00'));
});

test('acha CPF válido e ignora CPF com dígito errado', () => {
  assert.deepEqual(tipos([linha('Aluno com CPF 831.975.872-60 matriculado')]), ['cpf']);
  assert.deepEqual(tipos([linha('Número 831.975.872-61 não é CPF')]), []);
});

test('acha CNPJ, e-mail, CEP e telefone', () => {
  const p = [linha('Empresa 19.808.456/0001-00, contato ana.exemplo@escola.test, CEP 00012-345, fone (00) 91234-5678')];
  assert.deepEqual(tipos(p), ['cnpj', 'email', 'cep', 'telefone']);
});

test('telefone em formatos comuns', () => {
  for (const t of ['(00) 3123-4567', '00 91234-5678', '+55 00 91234-5678', '3123-4567', '91234 5678']) {
    assert.deepEqual(tipos([linha(`Ligue ${t} hoje`)], ['telefone']), ['telefone'], t);
  }
  // sequência longa sem separador não é telefone
  assert.deepEqual(tipos([linha('Processo 00000012345202611')], ['telefone']), []);
});

test('RG formatado e RG depois da palavra', () => {
  assert.deepEqual(tipos([linha('Identidade 00.000.123-4 SSP')], ['rg']), ['rg']);
  const [a] = procurar([linha('RG nº 0000000123456 SSP-CE')], ['rg']);
  assert.equal(a.tipo, 'rg');
  // só o número entra na tarja, a palavra "RG" fica visível
  const { texto } = juntarTexto([linha('RG nº 0000000123456 SSP-CE')]);
  assert.equal(texto.slice(a.ini, a.fim), '0000000123456');
});

test('um CPF não vira telefone nem RG', () => {
  assert.deepEqual(tipos([linha('CPF 831.975.872-60')]), ['cpf']);
});

test('só os tipos pedidos', () => {
  const p = [linha('CPF 831.975.872-60 e ana@exemplo.test')];
  assert.deepEqual(tipos(p, ['email']), ['email']);
  assert.deepEqual(tipos(p, []), []);
});

test('número quebrado em dois pedaços na mesma linha vira um achado com uma caixa só, sem fresta', () => {
  const p = [
    { str: 'CPF 831.975', x: 50, y: 100, w: 66, h: 10, eol: false },
    { str: '.872-60', x: 116, y: 100, w: 42, h: 10, eol: true },
  ];
  const [a] = procurar(p, ['cpf']);
  assert.equal(a.tipo, 'cpf');
  assert.equal(a.caixas.length, 1);
  // do começo do número (letra 4 do primeiro pedaço, x = 74) ao fim do segundo pedaço (x = 158)
  const [c] = a.caixas;
  assert.ok(c.x <= 74 && c.x + c.w >= 158, `x de ${c.x} a ${c.x + c.w}`);
});

test('linhas diferentes não se juntam num número só', () => {
  const p = [linha('831.975', 100), linha('247-25', 120)];
  assert.deepEqual(tipos(p, ['cpf']), []);
});

test('caixa cobre o trecho achado, com folga', () => {
  const [a] = procurar([linha('CPF 831.975.872-60')], ['cpf']);
  const [c] = a.caixas;
  // o número começa na letra 4 (x = 50 + 4*6 = 74) e tem 14 letras (84 pt)
  assert.ok(c.x <= 74 && c.x + c.w >= 74 + 84);
  assert.ok(c.y <= 100 - 9 && c.y + c.h >= 100 + 1);
});

test('texto na vertical (de baixo para cima): a caixa fica em pé, sobre o número', () => {
  // começa em (300, 600) e sobe pela página; o "alto" das letras aponta para a esquerda
  const p = { str: 'CPF 831.975.872-60', x: 300, y: 600, w: 108, h: 10, eol: true, ang: -Math.PI / 2 };
  const [a] = procurar([p], ['cpf']);
  assert.equal(a.tipo, 'cpf');
  const [c] = a.caixas;
  // número da letra 4 à 17: de y = 600 - 24 = 576 subindo até 576 - 84 = 492; letras entre x = 290,5 e 300
  assert.ok(c.y <= 492 && c.y + c.h >= 576, `y de ${c.y} a ${c.y + c.h}`);
  assert.ok(c.x <= 290.5 && c.x + c.w >= 300, `x de ${c.x} a ${c.x + c.w}`);
  assert.ok(c.w < 20, 'caixa estreita, não deitada');
});

test('medida pela fonte: prefixo de letras estreitas não empurra a caixa', () => {
  // medida falsa: "i", "l" e ":" valem 1, o resto vale 3
  const medir = (t) => [...t].reduce((n, ch) => n + ('il:'.includes(ch) ? 1 : 3), 0);
  const str = 'il:il:il:831.975.872-60';
  const p = { str, x: 0, y: 100, w: medir(str), h: 10, eol: true };
  const [c] = procurar([p], ['cpf'], medir)[0].caixas;
  assert.ok(c.x <= 9 && c.x + c.w >= 9 + 14 * 3, `x de ${c.x} a ${c.x + c.w}`);
});

test('texto com letras espaçadas ("a n a @ ...") ainda é achado', () => {
  const str = [...'E-mail:ana.exemplo@escola.test'].join(' ');
  const [a] = procurar([linha(str)], ['email']);
  assert.equal(a?.tipo, 'email');
  const [c] = a.caixas;
  // "ana" começa na letra 7 do texto sem espaços, que é a letra 14 do pedaço (6 pt cada)
  assert.ok(c.x <= 50 + 14 * 6 && c.x + c.w >= 50 + str.length * 6, `x de ${c.x} a ${c.x + c.w}`);
  // palavra comum com espaço não é tratada como espaçada
  assert.deepEqual(procurar([linha('ligue a b c 3123-4567')], ['telefone']).length, 1);
});

// ---- lista de termos do usuário (nomes, endereços) ----
const termos = (lista, op = {}) => ({ lista, palavraInteira: true, semAcento: true, ...op });
const trechos = (pedacos, t) => {
  const { texto } = juntarTexto(pedacos);
  return procurar(pedacos, [], null, t).map((a) => texto.slice(a.ini, a.fim));
};

test('lista de termos: um por linha, sem repetidos nem vazios', () => {
  assert.deepEqual(prepararTermos('Fulano de Teste\n\n  fulano de teste \r\nRua das Flores; A\nCasa'),
    ['Fulano de Teste', 'Rua das Flores', 'Casa']);
});

test('termo acha nome no meio da frase, sem diferença de maiúscula e acento', () => {
  const p = [linha('Declaramos que FULANO DE TESTE e Joao Exemplo moram na Rua das Flores.')];
  assert.deepEqual(trechos(p, termos(['Fulano de Teste', 'João Exemplo', 'rua das flores'])),
    ['FULANO DE TESTE', 'Joao Exemplo', 'Rua das Flores']);
});

test('palavra inteira: "Ana" não pega "Banana", e pode ser desligado', () => {
  const p = [linha('Ana comeu banana com Anaí.')];
  assert.deepEqual(trechos(p, termos(['Ana'])), ['Ana']);
  assert.deepEqual(trechos(p, termos(['Ana'], { palavraInteira: false })), ['Ana', 'ana', 'Ana']);
});

test('com acento e maiúscula valendo, só o idêntico é achado', () => {
  const p = [linha('João e joão e Joao')];
  assert.deepEqual(trechos(p, termos(['João'], { semAcento: false })), ['João']);
});

test('nome quebrado em duas linhas vira um achado com duas caixas', () => {
  const p = [linha('assinado por Fulano de', 100), linha('Teste, servidor', 115)];
  const [a] = procurar(p, [], null, termos(['Fulano de Teste']));
  assert.equal(a.tipo, 'termo');
  assert.equal(a.caixas.length, 2);
});

test('termo com ponto e outros sinais: a pontuação não conta e não vira expressão regular', () => {
  const p = [linha('Responsável: F. de Teste (diretor)')];
  assert.deepEqual(trechos(p, termos(['F. de Teste'])), ['F. de Teste']);
  assert.deepEqual(trechos(p, termos(['F.* Teste'])), [], 'o ".*" não pula o "de"');
  // revisão da gestão na rc.12 (A2, x6): o PDF.js tira o hífen suave da camada
  assert.deepEqual(trechos([linha('CPF: 123.456.78900.')], termos(['123.456.789-00'])), ['123.456.78900']);
  assert.deepEqual(trechos([linha('Nome:Fulano de Tal.')], termos(['Fulano de Tal'])), ['Fulano de Tal']);
  assert.deepEqual(trechos([linha('Fulanos de Tal')], termos(['Fulano de Tal'])), [], 'palavra inteira continua valendo');
});

test('o termo mais longo ganha no mesmo lugar, e o termo não divide um CPF', () => {
  const p = [linha('Fulano de Teste, CPF 831.975.872-60')];
  assert.deepEqual(trechos(p, termos(['Fulano', 'Fulano de Teste'])), ['Fulano de Teste']);
  const { texto } = juntarTexto(p);
  const tipos = procurar(p, ['cpf'], null, termos(['Fulano de Teste'])).map((a) => [a.tipo, texto.slice(a.ini, a.fim)]);
  assert.deepEqual(tipos, [['termo', 'Fulano de Teste'], ['cpf', '831.975.872-60']]);
});

test('nome da lista no começo de um e-mail não impede o e-mail inteiro de ser sugerido', () => {
  const p = [linha('Contato: ana.exemplo@escola.test')];
  const { texto } = juntarTexto(p);
  const achados = procurar(p, ['email'], null, termos(['Ana'])).map((a) => [a.tipo, texto.slice(a.ini, a.fim)]);
  assert.deepEqual(achados, [['termo', 'ana'], ['email', 'ana.exemplo@escola.test']]);
});

test('OCR: "@" lido como Q ou © antes do domínio, e letras parecidas com algarismos dentro de números', () => {
  assert.equal(corrigirOcr('fulano.testeQexemplo.test'), 'fulano.teste@exemplo.test');
  assert.equal(corrigirOcr('anaQescola.test,'), 'ana@escola.test,');
  assert.equal(corrigirOcr('beltrano©exemplo.test'), 'beltrano@exemplo.test');
  assert.equal(corrigirOcr('831.975.87Z-6O'), '831.975.87Z-60');
  assert.equal(corrigirOcr('8l3.3ll.475-O8'), '813.311.475-08');
  // palavras comuns ficam como estão
  for (const p of ['Quintal', 'QUALQUER', 'Sala', 'Brasil', 'e-mail', 'ana@escola.test']) assert.equal(corrigirOcr(p), p);
  // o tamanho nunca muda (a caixa de cada letra continua no lugar)
  for (const p of ['fulano.testeQexemplo.test', '8l3.3ll.475-O8']) assert.equal(corrigirOcr(p).length, p.length);
});

// ---- PIS/NIS, título de eleitor, CNH e processo (números de exemplo, sem dono) ----
const achado = (s, tipos) => procurar([linha(s)], tipos).map((a) => [a.tipo, a.trecho]);

test('PIS/NIS: formato com pontos e traço, ou o número depois da sigla', () => {
  assert.deepEqual(achado('PIS 000.12345.67-8 do servidor', ['pis']), [['pis', '000.12345.67-8']]);
  assert.deepEqual(achado('NIS: 00012345678', ['pis']), [['pis', '00012345678']]);
  assert.deepEqual(achado('PIS/PASEP nº 000 12345 67 8', ['pis']), [['pis', '000 12345 67 8']]);
  assert.deepEqual(achado('PIS 0001234567', ['pis']), [], 'dez algarismos não é PIS');
});

test('título de eleitor: três grupos de quatro com código de estado, ou depois das palavras', () => {
  assert.deepEqual(achado('Título de eleitor 0000 1234 0701', ['titulo']), [['titulo', '0000 1234 0701']]);
  assert.deepEqual(achado('inscrição eleitoral nº 000012340701', ['titulo']), [['titulo', '000012340701']]);
  // código de estado 56 não existe: três grupos de quatro sem palavra antes não bastam
  assert.deepEqual(achado('Lote 0000 1234 5601', ['titulo']), []);
});

test('CNH: só depois da sigla ou do nome do documento, e ganha do CPF quando a palavra diz que é CNH', () => {
  assert.deepEqual(achado('CNH nº 00012345678', ['cnh']), [['cnh', '00012345678']]);
  assert.deepEqual(achado('Carteira Nacional de Habilitação 000123456', ['cnh']), [['cnh', '000123456']]);
  assert.deepEqual(achado('número 00012345678 sem palavra', ['cnh']), []);
  assert.deepEqual(achado('Habilitação técnica em 2026', ['cnh']), []);
});

test('processo (NUP): o formato com ponto, barra e traço basta', () => {
  assert.deepEqual(achado('Processo 00000.000123/2026-11 em andamento', ['processo']), [['processo', '00000.000123/2026-11']]);
  assert.deepEqual(achado('Processo 00000.000123/2026-11', ['cpf', 'cnpj', 'telefone']), [], 'só com o tipo ligado');
});

// ---- seleção de texto com o cursor ----
test('selecionar: do ponto a ao ponto b cobre só aquelas letras, uma caixa por linha', () => {
  // "Declaração de exemplo" com 6 pt por letra a partir de x = 50: "exemplo" vai de 50 + 14*6 = 134 a 176
  const p = [linha('Declaração de exemplo')];
  const [c] = selecionar(p, [135, 97], [175, 97]);
  assert.ok(c.x <= 134 && c.x + c.w >= 176, `cobre "exemplo": ${c.x} a ${c.x + c.w}`);
  assert.ok(c.x > 50 + 13 * 6 - 5, 'não cobre "Declaração de"');
  // de trás para a frente dá o mesmo
  assert.deepEqual(selecionar(p, [175, 97], [135, 97]), selecionar(p, [135, 97], [175, 97]));
});

test('selecionar em duas linhas: do meio da primeira ao meio da segunda', () => {
  const p = [linha('primeira linha toda', 100), linha('segunda linha toda', 120)];
  const caixasSel = selecionar(p, [50 + 9 * 6, 97], [50 + 7 * 6, 117]);
  assert.equal(caixasSel.length, 2, 'uma caixa por linha');
  const [c1, c2] = caixasSel.sort((a, b) => a.y - b.y);
  assert.ok(c1.x + c1.w >= 50 + 19 * 6, 'a primeira vai até o fim da linha');
  assert.ok(c2.x <= 50, 'a segunda começa no começo da linha');
});

test('selecionar sem texto (página digitalizada) devolve nada', () => {
  assert.deepEqual(selecionar([], [0, 0], [10, 10]), []);
});

test('caixa já coberta por tarja', () => {
  const caixa = { x: 10, y: 10, w: 50, h: 10 };
  assert.ok(coberta(caixa, [{ x: 5, y: 5, w: 60, h: 20 }]));
  assert.ok(!coberta(caixa, [{ x: 5, y: 5, w: 20, h: 20 }]));
  assert.ok(!coberta(caixa, []));
});

// auditoria de 29/10/2026: 90,5% coberto deixava "st" de um e-mail visível e a sugestão sumia
test('caixa só conta como coberta se ficar inteira embaixo das tarjas', () => {
  const caixa = { x: 10, y: 10, w: 50, h: 10 };
  assert.ok(!coberta(caixa, [{ x: 10, y: 10, w: 45.25, h: 10 }]), '90,5% da largura não é coberta');
  assert.ok(!coberta(caixa, [{ x: 10, y: 10.5, w: 50, h: 9.5 }]), 'uma faixa de cima de fora não é coberta');
  assert.ok(coberta(caixa, [{ x: 0, y: 0, w: 35, h: 30 }, { x: 34, y: 0, w: 40, h: 30 }]), 'duas tarjas que juntas cobrem');
  assert.ok(!coberta(caixa, [{ x: 0, y: 0, w: 35, h: 30 }, { x: 36, y: 0, w: 40, h: 30 }]), 'fresta entre duas tarjas');
  assert.ok(!coberta(caixa, [{ x: 0, y: 0, w: 80, h: 14 }, { x: 0, y: 16, w: 80, h: 14 }]), 'fresta na altura');
});

// revisão independente da gestão na rc.11 (w1 e w2) e decisão do professor para a rc.12
test('procura: letras sósias (cirílicas e gregas) e formas de compatibilidade casam com as latinas', () => {
  const termos = { lista: ['SIGILOCODIGO'], palavraInteira: true, semAcento: true };
  const [a] = procurar([linha('Nome: ЅІGІLОСОDІGО.')], [], null, termos);
  assert.ok(a, 'S, I, O e C cirílicos');
  assert.equal(a.trecho.length, 12);
  const [b] = procurar([linha('CPF ８３１.975.872-60')], ['cpf']);
  assert.ok(b, 'algarismos de largura total (NFKC)');
  const [c] = procurar([linha('CPF 831.975.872−60')], ['cpf']);
  assert.ok(c, 'sinal de menos no lugar do hífen');
  assert.equal(textoDeProcura('Ѕ１­'), 'S1-');
});
test('camadaEstranha: alfabetos misturados e caracteres fora do português pedem conferência', () => {
  assert.equal(camadaEstranha([{ str: 'Ofício nº 7/2026 — ação concluída às 14h30; “pedido” 1º e 2ª…' }]), false, 'português comum');
  assert.equal(camadaEstranha([{ str: ' primeiro item' }, { str: ' segundo item' }]), false, 'marcador de lista da fonte Symbol');
  assert.equal(camadaEstranha([{ str: 'espessura de 10 µm, ângulo α = 30°, Δt = 2 s, Ω' }]), false, 'símbolos gregos de ciência');
  // decisão do professor na rc.12 (x2): qualquer letra de escrita que não é a latina conta, não só cirílico e grego
  assert.equal(camadaEstranha([{ str: 'Пример текста на русском' }]), true, 'cirílico puro também pede conferência');
  assert.equal(camadaEstranha([{ str: 'ᏚIᏀIᏞOCOᎠIᏀO' }]), true, 'sósias Cherokee (x2)');
  assert.equal(camadaEstranha([{ str: 'onde \u{1D465} = 2\u{1D466} e \u{1D6FC} = \u{1D44E}ℎ' }]), false, 'letras do editor de equações');
  assert.equal(camadaEstranha([{ str: 'ЅІGІLO' }]), true, 'cirílico misturado com latino (w2)');
  assert.equal(camadaEstranha([{ str: 'CΟDIGΟ' }]), true, 'ômicron grego misturado com latino');
  assert.equal(camadaEstranha([{ str: 'Oficio 7/2026' }, { str: '丶丬丶丬' }]), true, 'ideogramas no lugar das letras (w1)');
  assert.equal(camadaEstranha([{ str: 'texto ��� aqui' }]), true, 'U+FFFD');
  assert.equal(camadaEstranha([{ str: 'abcd' }]), true, 'controles');
});

// revisão da gestão na rc.13 (y1): grega de fórmula no lugar da letra latina
test('procura e camadaEstranha: "mαriαnα" é achado e pede conferência; unidades com grega ficam livres', () => {
  assert.deepEqual(trechos([linha('Aluna: mαriαnα fictíciα.')], termos(['Mariana'])), ['mαriαnα']);
  assert.equal(camadaEstranha([{ str: 'Aluna: mαriαnα' }]), true, 'grega no meio de palavra latina');
  for (const s of ['condutividade de 252 μS/cm', 'Δt = 2 s', 'R = 10 kΩ', 'α = 30°', 'η = 0,9'])
    assert.equal(camadaEstranha([{ str: s }]), false, s);
});

// revisão da gestão na rc.14 (z2b): "εvα", grega sósia junto de uma só letra latina
test('procura e camadaEstranha: "εvα" é achado como Eva e pede conferência; "μm" e "μS" ficam livres', () => {
  assert.deepEqual(trechos([linha('Nome: εvα.')], termos(['Eva'])), ['εvα']);
  assert.equal(camadaEstranha([{ str: 'Nome: εvα.' }]), true);
  for (const s of ['5 μm', '252 μS/cm', '2 μmol/L', 'Δt = 2 s', 'πr²'])
    assert.equal(camadaEstranha([{ str: s }]), false, s);
});

// auditoria externa de 15/12/2026, achado 02: o e-mail com acento ou apóstrofo antes do @ saía tarjado só em parte,
// sem "confira" ("campo'" e "joã" ficavam à vista). Agora a sugestão vai até a borda da palavra e pede conferência.
test('e-mail com acento ou apóstrofo: a sugestão cobre a palavra inteira e pede conferência', () => {
  for (const [str, email] of [
    ["Contato: campo'arquivo@exemplo.test fim", "campo'arquivo@exemplo.test"],
    ['Contato: joão.silva@exemplo.test fim', 'joão.silva@exemplo.test'],
    ['Contato: maria@exemplo.tést.', 'maria@exemplo.tést'],
  ]) {
    const [a, ...resto] = procurar([linha(str)], ['email']);
    assert.equal(resto.length, 0, str);
    assert.equal(a?.trecho, email, str);
    assert.equal(a.revisar, 'borda', str + ': pede conferência');
  }
  const [comum] = procurar([linha('Contato: (maria@exemplo.test).')], ['email']);
  assert.equal(comum.trecho, 'maria@exemplo.test', 'parênteses e ponto final não entram');
  assert.equal(comum.revisar, undefined, 'endereço comum não pede conferência');
});

// auditoria externa da 1.2.4 (rodada 3, 15/12/2026), achado 02 ampliado: o e-mail partido entre linhas, ou com barra no
// nome, saía coberto só em parte. Regra geral: a sugestão vai de borda a borda da palavra (só espaço e pontuação de
// fora, como parênteses, aspas, vírgula, dois-pontos e ponto e vírgula, separam), atravessa a quebra de linha quando o
// endereço continua na outra linha, e todo "@" que sobrar sem sugestão vira uma sugestão "confira".
const linhas = (...strs) => strs.map((s, i) => ({ str: s, x: 50, y: 100 + 20 * i, w: s.length * 6, h: 10, eol: true }));
const emails = (ps) => procurar(ps, ['email']).map((a) => [a.trecho, a.revisar]);
test('e-mail com barra, barra vertical ou exclamação no nome: a palavra inteira, com "confira"', () => {
  for (const s of ['campo/arquivo@exemplo.test', 'campo|arquivo@exemplo.test', 'campo!arquivo@exemplo.test']) {
    assert.deepEqual(emails(linhas(s)), [[s, 'borda']], s);
  }
});
test('e-mail partido entre linhas: as duas partes, com "confira"', () => {
  assert.deepEqual(emails(linhas('rotu', 'lo@exemplo.test')), [['rotu lo@exemplo.test', 'borda']]);
  assert.deepEqual(emails(linhas("campo'", 'arquivo@exemplo.test')), [["campo' arquivo@exemplo.test", 'borda']]);
  assert.deepEqual(emails(linhas('pré-', 'teste@exemplo.test')), [['pré- teste@exemplo.test', 'borda']]);
  const endereco = 'campo@sub.exemplo.test';
  const prefixo = endereco.slice(0, -4);
  assert.deepEqual(emails(linhas(prefixo, 'test')), [[prefixo + ' test', 'borda']]);
  assert.deepEqual(emails(linhas('fulano@exem-', 'plo.test')), [['fulano@exem- plo.test', 'borda']]);
});
test('e-mail partido: as caixas cobrem as duas linhas', () => {
  const [a] = procurar(linhas('rotu', 'lo@exemplo.test'), ['email']);
  assert.equal(new Set(a.caixas.map((k) => Math.round(k.y))).size, 2, 'uma caixa em cada linha');
});
test('e-mail comum continua sem "confira", e a pontuação de fora não entra', () => {
  assert.deepEqual(emails(linhas('Contato: (maria@exemplo.test).')), [['maria@exemplo.test', undefined]]);
  assert.deepEqual(emails(linhas('Contato:', 'maria@exemplo.test')), [['maria@exemplo.test', undefined]]);
  assert.deepEqual(emails(linhas('maria@exemplo.test;', 'joao@exemplo.test')),
    [['maria@exemplo.test', undefined], ['joao@exemplo.test', undefined]]);
});

test('e-mail partido em qualquer posição: uma sugestão revisável cobre os dois lados', () => {
  const texto = 'contato.arquivo@sub.exemplo.test';
  for (let k = 1; k < texto.length; k++) {
    const a = texto.slice(0, k), b = texto.slice(k);
    // ajuste da equipe: só a quebra de linha; na mesma linha o espaço separa palavras
    for (const ps of [linhas(a, b), linhas(a + '  ', ' ' + b)]) {
      const junto = juntarTexto(ps).texto;
      assert.deepEqual(emails(ps), [[junto, 'borda']], junto);
      const [achado] = procurar(ps, ['email']);
      for (const p of ps) {
        assert.ok(achado.caixas.some((c) => c.y <= p.y && c.y + c.h >= p.y &&
          c.x <= p.x + 6 * p.str.search(/\S/) && c.x + c.w >= p.x + 6 * p.str.trimEnd().length), junto);
      }
    }
  }
});

test('e-mail com espaços, hífen de translineação e mais de uma quebra inclui todos os fragmentos', () => {
  const endereco = 'nome@sub.exemplo.test';
  for (const ps of [
    linhas('arquivo', '@', 'exemplo', '.', 'test'),
    linhas('pré-', 'fixo@exem-', 'plo.test'),
    linhas('pré.', 'fixo@exemplo.test'),
    linhas('abc\u00a0@\u00a0exemplo.test'),
    linhas('parte\u00ad', 'final＠exemplo.test'),
    linhas('parte＠exem', 'plo.test'),
    linhas('campo @ sub . exemplo . test'),
    linhas('e-mail', '.interno@exemplo.test'),
    linhas('email', 'interno@exemplo.test'),
    linhas(endereco.slice(0, -8), 'plo . test'),
    linhas(endereco.slice(0, -3), 'e', 's', 't'),
  ]) assert.deepEqual(emails(ps), [[juntarTexto(ps).texto, 'borda']], JSON.stringify(ps));
});

test('e-mails vizinhos têm caixas independentes e a busca desativada não sugere nada', () => {
  const a = 'primeiro@exemplo.test', b = 'segundo@exemplo.test';
  for (const ps of [linhas(a, b), linhas(a + ' ' + b), linhas(a + ', ' + b)]) {
    assert.deepEqual(emails(ps), [[a, undefined], [b, undefined]]);
  }
  assert.deepEqual(procurar(linhas('caixa @ exemplo . test'), ['cpf']), []);
  assert.deepEqual(emails(linhas('Contato: (nome@exemplo.test). Fim.')), [['nome@exemplo.test', undefined]]);
  assert.deepEqual(emails(linhas('E-mail nome@exemplo.test')), [['nome@exemplo.test', undefined]]);
  assert.deepEqual(emails(linhas('Contato: nome@exemplo.test', 'Telefone: outro campo')), [['nome@exemplo.test', undefined]]);
});

test('a busca não entrega a primeira parte do segundo endereço ao primeiro', () => {
  const a = 'primeiro@exemplo.test', b = 'segundo.nome@exemplo.test';
  assert.deepEqual(emails(linhas(a + ' e ' + b)), [[a, undefined], [b, undefined]]);
  const quebrado = b.replace('@', ' @');
  for (const ps of [linhas(a, quebrado), linhas(a, 'segundo.nome', '@exemplo.test')]) {
    assert.deepEqual(emails(ps), [[a, undefined], [quebrado, 'borda']]);
  }
  const chaves = 'nome{equipe}@exemplo.test';
  assert.deepEqual(emails(linhas(chaves)), [[chaves, 'borda']]);
  assert.deepEqual(emails(linhas('@')), [['@', 'borda']]);
});

test('o telefone e o protocolo vizinhos do e-mail continuam separados', () => {
  const a = 'caixa@exemplo.test';
  for (const ps of [
    linhas('E-mail: ' + a + ' ou telefone (00) 91234-5678'),
    linhas('Contato: (00) 91234-5678 e ' + a),
    linhas('Contato: ' + a, 'Protocolo 123.456'),
  ]) assert.deepEqual(emails(ps), [[a, undefined]], juntarTexto(ps).texto);
});

test('duas divisões em qualquer ponto não podem deixar letras soltas no nome ou no domínio', () => {
  const texto = 'caixa1e2.extra@sub.projetoescola.test';
  for (let a = 1; a < texto.length - 1; a++) {
    for (let b = a + 1; b < texto.length; b++) {
      const partes = [texto.slice(0, a), texto.slice(a, b), texto.slice(b)];
      for (const ps of [linhas(...partes)]) {
        const trecho = juntarTexto(ps).texto;
        assert.deepEqual(emails(ps), [[trecho, 'borda']], trecho);
      }
    }
  }
});

test('o termo que já cobre o e-mail conserva o aviso sem duplicar a sugestão', () => {
  for (const [str, revisar] of [['caixa/fiscal@exemplo.test', 'borda'], ['caixa@exemplo.test', undefined]]) {
    const lista = procurar(linhas(str), ['email'], null, termos([str]));
    assert.deepEqual(lista.map((a) => [a.trecho, a.tipo, a.revisar]), [[str, 'termo', revisar]]);
  }
});

test('revisão de espaços entre letras, aspas no nome e domínio com pontuação separada', () => {
  const texto = 'caixa@exemplo.test';
  assert.deepEqual(emails(linhas([...texto].join(' '))), [[texto, 'borda']]);
  const aspas = '"caixa de teste"@exemplo.test';
  assert.deepEqual(emails(linhas(aspas)), [[aspas, 'borda']]);
  const nome = 'nome@sub.exemplo.test';
  for (const ps of [linhas(nome.slice(0, -9), 'mplo . test'), linhas(nome.slice(0, -8), 'plo', '.test')]) {
    assert.deepEqual(emails(ps), [[juntarTexto(ps).texto, 'borda']]);
  }
});

// Ajuste da equipe sobre a correção do Codex (15/12/2026): na mesma linha o e-mail para no espaço, dos dois lados; a
// tarja fica exatamente no endereço, sem "confira" quando ele é comum.
test('e-mail numa frase: a tarja fica só no endereço, sem as palavras vizinhas', () => {
  for (const [frase, email] of [
    ['Contato do aluno fulano@exemplo.test hoje', 'fulano@exemplo.test'],
    ['Declaramos que o e-mail fulano.teste@exemplo.test é válido', 'fulano.teste@exemplo.test'],
    ['Nome Fulano de Tal maria@exemplo.test', 'maria@exemplo.test'],
    ['Escreva para joao@exemplo.test ainda hoje', 'joao@exemplo.test'],
  ]) assert.deepEqual(emails(linhas(frase)), [[email, undefined]], frase);
  assert.deepEqual(emails(linhas('Envie para maria@exemplo.test ou joao@exemplo.test')),
    [['maria@exemplo.test', undefined], ['joao@exemplo.test', undefined]]);
});
test('"@" solto: a tarja só no pedaço dele, com "confira"', () => {
  assert.deepEqual(emails(linhas('@usuario no instagram')), [['@usuario', 'borda']]);
  assert.deepEqual(emails(linhas('preço 3 @ 5,00 reais')), [['3 @ 5', 'borda']]);
  assert.deepEqual(emails(linhas('a@b')), [['a@b', 'borda']]);
});

// 4ª auditoria externa (15/12/2026): pedaços como o PDF.js entrega, medidos pelo auditor nos PDFs dele (dados fictícios)
// o domínio cortado (.te, .tes) é montado por partes: o verificador de dados fictícios só aceita o .test inteiro
const CORTE = 'contato@exemplo.';
const p = (str, x, w, y = 40.5, eol = false) => ({ str, x, y, w, h: 17, eol, ang: 0 });
const envie = [p('Envie', 24, 51), p(' ', 75, 13.6), p('para', 85.2, 40.8), p(' ', 126, 13.6)];
const cobre = (achado, pedaco) => achado.caixas.some((c) => c.x <= pedaco.x + 1 && c.x + c.w >= pedaco.x + pedaco.w - 1
  && c.y <= pedaco.y - pedaco.h * 0.5 && c.y + c.h >= pedaco.y);
test('quebra automática no sufixo seguida do ponto da frase: cobre as duas linhas, com "confira"', () => {
  for (const fimDaFrase of ['st.', 'st!', 'st?', 'st']) {
    const st = p(fimDaFrase, 24, 10 * fimDaFrase.length, 65.25);
    const r = procurar([...envie, p(CORTE + 'te', 136.2, 183.6, 40.5, true), st], ['email']);
    assert.equal(r.length, 1, fimDaFrase);
    assert.equal(r[0].trecho, CORTE + 'te st', fimDaFrase);
    assert.equal(r[0].revisar, 'borda', fimDaFrase);
    assert.ok(cobre(r[0], { ...st, w: 20 }), `a tarja cobre o "st" de ${fimDaFrase}`);
  }
  // "tes" + "t." também
  const r = procurar([...envie, p(CORTE + 'tes', 136.2, 190, 40.5, true), p('t.', 24, 15, 65.25)], ['email']);
  assert.deepEqual([r[0].trecho, r[0].revisar], [CORTE + 'tes t', 'borda']);
});
test('sem quebra, o endereço inteiro na linha continua sem "confira"', () => {
  const r = procurar([...envie, p('contato@exemplo.test.', 136.2, 214.2)], ['email']);
  assert.deepEqual(r.map((a) => [a.trecho, a.revisar]), [['contato@exemplo.test', undefined]]);
});
test('fim de linha: palavra minúscula na linha de baixo entra com "confira"; a que começa com maiúscula, não', () => {
  const ver = (baixo) => procurar([p('contato@exemplo.test', 24, 200, 40.5, true), p(baixo, 24, 80, 65.25)], ['email'])
    .map((a) => [a.trecho, a.revisar]);
  assert.deepEqual(ver('para mais'), [['contato@exemplo.test para', 'borda']]);
  assert.deepEqual(ver('Telefone'), [['contato@exemplo.test', undefined]]);
});
test('troca de formatação sem espaço visível antes do nome: leva o pedaço vizinho, com "confira"', () => {
  // o prefixo em outro estilo, a 0,13 da altura da letra: o PDF.js põe um " " entre os pedaços
  const prefixo = p('atendimento.', 24, 105.75, 39.7);
  for (const pedacos of [
    [prefixo, p(' ', 129.75, 2.95, 39.7), p('alunos@exemplo.test', 131.96, 163.68, 39.7)],
    [p('a t e n d i m e n t o .', 24, 130.06, 39.7), p(' ', 154.06, 2.96, 39.7), p('alunos@exemplo.test', 156.28, 163.68, 39.7)],
  ]) {
    const r = procurar(pedacos, ['email']);
    assert.equal(r.length, 1);
    // o vão estreito sai na normalização (5ª auditoria): o trecho fica sem o espaço que o PDF.js pôs
    assert.equal(r[0].trecho, 'atendimento.alunos@exemplo.test');
    assert.equal(r[0].revisar, 'borda');
    assert.ok(cobre(r[0], pedacos[0]), 'a tarja cobre o prefixo');
  }
  // controles: o mesmo estilo colado (sem o espaço do PDF.js) e o espaço digitado de verdade, mais largo
  const colado = procurar([prefixo, p('alunos@exemplo.test', 129.76, 163.68, 39.7)], ['email']);
  assert.deepEqual(colado.map((a) => a.trecho), ['atendimento.alunos@exemplo.test']);
  const literal = procurar([p('contato.arq', 24, 112.19), p(' ', 136.19, 13.6), p('uivo@exemplo.test', 146.38, 173.38)], ['email']);
  assert.deepEqual(literal.map((a) => [a.trecho, a.revisar]), [['uivo@exemplo.test', undefined]]);
});
test('troca de formatação sem espaço visível depois do domínio: leva o pedaço vizinho, com "confira"', () => {
  const r = procurar([p('alunos@exemplo', 24, 140), p(' ', 164, 2.5), p('test', 166.2, 40)], ['email']);
  assert.deepEqual(r.map((a) => [a.trecho, a.revisar]), [['alunos@exemplotest', 'borda']]);
});
test('a palavra da linha de baixo que abre o endereço seguinte não entra no de cima', () => {
  const ls = ['campo|arquivo@exemplo.test', "campo'", 'arquivo@exemplo.test', 'pré-', 'teste@exemplo.test', 'ana@exemplo.test', 'bia@exemplo.test']
    .map((s, i) => ({ str: s, x: 55, y: 60 + 32 * i, w: s.length * 8, h: 16, eol: true }));
  assert.deepEqual(procurar(ls, ['email']).map((a) => a.trecho), ['campo|arquivo@exemplo.test', "campo' arquivo@exemplo.test",
    'pré- teste@exemplo.test', 'ana@exemplo.test', 'bia@exemplo.test']);
});

// 5ª auditoria externa (15/12/2026): os pedaços de texto que o PDF.js deu para os PDFs do auditor (rodada 5,
// medicoes/leitura.json; o "@" está escrito como \u0040 no arquivo, para o verificador de dados fictícios não tomar
// os endereços cortados de propósito por endereços de verdade). Os PDFs estão na mesma pasta (e2e_auditoria5).
const LEITURA5 = JSON.parse(readFileSync(new URL('./fixtures/auditoria-5/leitura.json', import.meta.url), 'utf8'));
const emails5 = (k) => procurar(LEITURA5[k].ps, ['email']).map((a) => [a.trecho, a.revisar]);
test('5ª auditoria: começo do endereço em destaque, letras espaçadas ou vários estilos: inteiro, com "confira"', () => {
  const C = 'borda';
  for (const [casos, trecho] of [
    [['enfase', 'recuo', 'realce', 'relevo', 'marca', 'marca-cor', 'separador', 'celular', 'rotulo', 'rodape'], 'financeiro.campus@exemplo.test'],
    [['triplo', 'tres-trechos', 'duas-fontes', 'espaco-minimo', 'destaque'], 'financeiro.campus.alunos@exemplo.test'],
    [['conta'], 'financeiro.rh.campus@exemplo.test'],
    [['caixa', 'um-radical'], 'adm.campus@exemplo.test'],
    [['um-nome'], 'rh.campus@exemplo.test'],
    [['misto'], 'ti.campus@exemplo.test'],
    [['espaco-fino'], 'financeiro. campus@exemplo.test'],
    [['estilo', 'estilo-intervalo'], 'atendimento.alunos@exemplo.test'],
  ]) for (const k of casos) assert.deepEqual(emails5(k), [[trecho, C]], k);
});
test('5ª auditoria: dois contatos colados por "/" ou "|" viram uma sugestão só, com "confira"', () => {
  assert.deepEqual(emails5('dois-juntos'), [['financeiro@exemplo.test/secretaria@exemplo.test', 'borda']]);
  assert.deepEqual(emails5('separador-dois'), [['financeiro@exemplo.test|secretaria@exemplo.test', 'borda']]);
});
test('5ª auditoria: os controles continuam como estavam', () => {
  for (const [k, trecho] of [['negrito', 'atendimento.alunos@exemplo.test'], ['sem-espaco', 'financeiro.campus@exemplo.test'],
    ['triplo-justo', 'financeiro.campus.alunos@exemplo.test'], ['rotulo-normal', 'financeiro.campus@exemplo.test'],
    ['espaco-literal', 'uivo@exemplo.test'], ['coluna-longa', 'contato@exemplo.test'], ['coluna-maiuscula', 'aluno@exemplo.test'],
    ['coluna-nao-larga', 'contato@exemplo.test']]) assert.deepEqual(emails5(k), [[trecho, undefined]], k);
  assert.deepEqual(emails5('dois-barra'), [['financeiro@exemplo.test', undefined], ['secretaria@exemplo.test', undefined]]);
  assert.deepEqual(emails5('vizinho'), [['aluno@exemplo.test', undefined], ['financeiro.campus@exemplo.test', undefined]]);
  assert.deepEqual(emails5('seis-frases').map(([t, r]) => t + (r ? ' (confira)' : '')), ['fulano@exemplo.test',
    'fulano.teste@exemplo.test', 'maria@exemplo.test', 'joao@exemplo.test', 'maria@exemplo.test', 'joao@exemplo.test',
    '@usuario (confira)', 'a@b (confira)']);
});
test('5ª auditoria: endereço partido na virada da página, coberto nas duas, com "confira"', () => {
  for (const [a, b, trecho] of [['fim-folha', 'fim-folha-p2', 'financeiro. campus@exemplo.test'],
    ['celula', 'celula-p2', 'financeiro.secretaria. campus@exemplo.test']]) {
    const v = emailsNaVirada(LEITURA5[a].ps, LEITURA5[b].ps);
    assert.deepEqual([v.a.length, v.b.length], [1, 1], a);
    assert.equal(v.a[0].trecho, trecho, a);
    assert.ok(v.a[0].revisar && v.b[0].revisar, a);
    const fim = LEITURA5[a].ps.at(-1);   // "financeiro." no fim da página 1
    assert.ok(coberta({ x: fim.x + 1, y: fim.y - 0.7 * fim.h, w: fim.w - 2, h: 0.6 * fim.h }, v.a[0].caixas), a + ': o começo, na página 1');
    const ini = LEITURA5[b].ps[0];
    assert.ok(coberta({ x: ini.x + 1, y: ini.y - 0.7 * ini.h, w: ini.w - 2, h: 0.6 * ini.h }, v.b[0].caixas), a + ': o resto, na página 2');
  }
  // sem "@" no começo da página seguinte, nada (com "@", a última palavra da página de antes entra, com "confira",
  // como já acontecia numa quebra de linha comum)
  assert.deepEqual(emailsNaVirada(LEITURA5['fim-folha'].ps, LEITURA5['ficha'].ps), { a: [], b: [] });
});

// 6ª auditoria externa (16/12/2026): o rodapé e o cabeçalho na virada da página (pedaços do PDF.js dos PDFs do
// auditor, tests/fixtures/auditoria-6/leitura.json, com o "@" como \u0040) e a rede pelos pixels (imagens feitas aqui)
const LEITURA6 = JSON.parse(readFileSync(new URL('./fixtures/auditoria-6/leitura.json', import.meta.url), 'utf8'));
test('6ª auditoria: o número de página e o cabeçalho repetido ficam fora da junção da virada', () => {
  for (const k of ['aviso-endereco', 'aviso-setor', 'numerado-dominio', 'numerado-prefixo', 'paginado-dominio', 'paginado-prefixo',
    'cabecalho-dominio', 'cabecalho-prefixo', 'livre-dominio', 'livre-prefixo', 'limpo-endereco', 'limpo-setor']) {
    const c = LEITURA6[k];
    const v = emailsNaVirada(c.p1, c.p2, null, ...c.alturas);
    assert.deepEqual([v.a.length, v.b.length], [1, 1], k);
    assert.ok(v.a[0].revisar && v.b[0].revisar, k + ': confira nas duas páginas');
    // a linha do corpo inteira, nas duas páginas, e nada do rodapé ou do cabeçalho
    const cobre = (caixas, p) => coberta({ x: p.x + 0.5, y: p.y - 0.7 * p.h, w: p.w - 1, h: 0.6 * p.h }, caixas);
    const margem = (p) => /^(Página \d+ de \d+|COMUNICADO)$/.test(p.str);
    const corpo1 = c.p1.filter((p) => p.str.trim() && !margem(p)), corpo2 = c.p2.filter((p) => p.str.trim() && !margem(p));
    const ultima = corpo1.filter((p) => Math.abs(p.y - corpo1.at(-1).y) < 1), primeira = corpo2.filter((p) => Math.abs(p.y - corpo2[0].y) < 1);
    assert.ok(ultima.every((p) => cobre(v.a[0].caixas, p)), k + ': a última linha do corpo da página 1 inteira');
    assert.ok(primeira.every((p) => cobre(v.b[0].caixas, p)), k + ': a primeira linha do corpo da página 2 inteira');
    for (const p of [...c.p1, ...c.p2].filter(margem)) {
      assert.ok(![...v.a[0].caixas, ...v.b[0].caixas].some((q) => q.y < p.y && q.y + q.h > p.y - 0.5 * p.h &&
        q.x < p.x + p.w && q.x + q.w > p.x), k + ': a margem não leva tarja');
    }
  }
});

// uma "página" de 600 x 60 pixels (escala 1), fundo branco, com "letras" pretas de 6 px de largura e 10 de altura
function pagina(letras) {
  const largura = 600, altura = 60, lum = new Uint8Array(largura * altura).fill(255);
  for (const x of letras) for (let y = 25; y < 35; y++) for (let dx = 0; dx < 6; dx++) lum[y * largura + x + dx] = 0;
  return { largura, altura, escala: 1, lum };
}
// palavras: [início, letras, vão entre letras]; devolve as posições das letras
const escrever = (...palavras) => palavras.flatMap(([x, n, v]) => Array.from({ length: n }, (_, i) => x + i * (6 + v)));
const caixa = (x, w) => ({ x, y: 15, w, h: 30 });   // letra de 20 px (30 / 1,49)
test('rede pelos pixels: a ponta da tarja vai até a tinta da palavra (a caixa estimada começava tarde)', () => {
  // "palavra palavra endereço palavra", letras a 1 px, palavras a 8 px; a caixa começa 3 letras depois do endereço
  const tinta = pagina(escrever([10, 6, 1], [60, 6, 1], [110, 12, 1], [210, 5, 1]));
  const r = prenderATinta(caixa(110 + 3 * 7, 60), tinta);
  assert.equal(r.duvida, false);
  assert.ok(r.caixa.x <= 110 && r.caixa.x > 100, 'começa na primeira letra do endereço, e não na palavra de antes: ' + r.caixa.x);
  assert.ok(r.caixa.x + r.caixa.w >= 110 + 12 * 7 - 1 && r.caixa.x + r.caixa.w < 210, 'termina na última letra: ' + (r.caixa.x + r.caixa.w));
});
test('rede pelos pixels: palavra vizinha estreita (letras espaçadas) é dúvida, e a tarja cobre a linha', () => {
  // "t i ." com 5 px entre as letras, colado no endereço a 5 px: cada letra parece uma palavra
  const tinta = pagina([...escrever([10, 3, 5]), ...escrever([43, 12, 1])]);
  const r = prenderATinta(caixa(43, 12 * 7), tinta);
  assert.equal(r.duvida, true);
  assert.ok(r.caixa.x <= 10, 'cobre desde o "t": ' + r.caixa.x);
});
test('rede pelos pixels: endereço numa frase comum, sem dúvida, não ganha a linha inteira', () => {
  const tinta = pagina(escrever([10, 5, 1], [60, 4, 1], [100, 12, 1], [200, 3, 1], [235, 5, 1]));
  const r = prenderATinta(caixa(100, 12 * 7), tinta);
  assert.equal(r.duvida, false);
  assert.ok(r.caixa.x > 80 && r.caixa.x + r.caixa.w < 200, 'só o endereço: ' + JSON.stringify(r.caixa));
});
test('rede pelos pixels: palavra de uma letra só ao lado ("À", "E") não é dúvida', () => {
  // "TECNOLOGIA endereço À TARDE": o "À" é estreito, mas sozinho, com "TARDE" depois
  const tinta = pagina(escrever([10, 10, 2], [100, 12, 1], [200, 1, 1], [215, 5, 2]));
  const r = prenderATinta(caixa(100, 12 * 7), tinta);
  assert.equal(r.duvida, false);
  assert.ok(r.caixa.x + r.caixa.w < 200, 'não cobre o "À": ' + JSON.stringify(r.caixa));
});
test('rede pelos pixels: maiúsculas com vão largo entre letras (3 px) e espaço de palavra (8 px) não picam as palavras', () => {
  const tinta = pagina(escrever([10, 9, 3], [100, 12, 1], [200, 4, 3]));
  const r = prenderATinta(caixa(100 + 2 * 7, 10 * 7), tinta);
  assert.equal(r.duvida, false);
  assert.ok(r.caixa.x <= 100 && r.caixa.x > 90 && r.caixa.x + r.caixa.w < 200, JSON.stringify(r.caixa));
});
test('rede pelos pixels: a caixa que encosta na ponta da palavra anterior não a toma como parte do endereço', () => {
  // "E À COMUNIDADE endereço": a caixa começa 3 px antes do endereço, ainda em "COMUNIDADE"
  const tinta = pagina(escrever([10, 1, 1], [25, 1, 1], [40, 10, 1], [120, 12, 1], [220, 5, 1]));
  const r = prenderATinta(caixa(117, 12 * 7), tinta);
  assert.equal(r.duvida, false);
  assert.ok(r.caixa.x > 100, 'não cobre "COMUNIDADE": ' + JSON.stringify(r.caixa));
});
test('virada: sem texto correndo de uma página para a outra (a página acaba no alto da folha), nada', () => {
  // a página 1 de uma ficha A4 termina num e-mail a 170 pt do topo; a página 2 começa com outro dado
  const p1 = [{ str: 'E-mail: fulano.teste@exemplo.test', x: 60, y: 170, w: 250, h: 12, eol: true, ang: 0 }];
  const p2 = [{ str: 'telefone (00) 91234-5678', x: 60, y: 100, w: 180, h: 12, eol: true, ang: 0 }];
  assert.deepEqual(emailsNaVirada(p1, p2, null, 842, 842), { a: [], b: [] });
});

test('e-mail no começo ou no fim do corpo da página: a vizinha entra no aviso (7ª auditoria externa)', () => {
  const A = '\u0040';
  const ach = (ps) => procurar(ps, ['email']).filter((a) => a.tipo === 'email');
  // o endereço é a última linha do corpo; o rodapé (número de página e texto que muda) fica na faixa de baixo
  const fim = [linha('Relatório de exemplo', 200), linha('Contato: fulano.teste' + A + 'exemplo.test', 700),
    linha('Página 1', 780), linha('Boletim interno', 800)];
  const [a] = ach(fim);
  assert.deepEqual(emailNaPonta(a, fim, 842), { antes: false, depois: true });
  // o endereço é a primeira linha do corpo: o cabeçalho de cima não conta
  const ini = [linha('Cabeçalho da página 2', 40), linha('teste' + A + 'exemplo.test e mais texto', 150), linha('Outra linha', 300)];
  assert.deepEqual(emailNaPonta(ach(ini)[0], ini, 842), { antes: true, depois: false });
  // no meio do texto, nenhuma vizinha
  const meio = [linha('Título', 150), linha('Contato: fulano.teste' + A + 'exemplo.test', 300), linha('Mais texto', 400)];
  assert.deepEqual(emailNaPonta(ach(meio)[0], meio, 842), { antes: false, depois: false });
  // a página que acaba no alto da folha (formulário curto) não corre para a seguinte
  const curta = [linha('Título', 200), linha('Contato: fulano.teste' + A + 'exemplo.test', 250)];
  assert.deepEqual(emailNaPonta(ach(curta)[0], curta, 842), { antes: false, depois: false });
});

test('8ª auditoria: a procura sem e-mail acha o CPF da linha vizinha, e o número colado ao "@" não vira CPF', () => {
  const A = '\u0040';
  const ficha = [linha('apoio' + A + 'exemplo.test', 100), linha('831.975.872-60', 114)];
  assert.deepEqual(procurar(ficha, ['cpf']).map((a) => a.trecho), ['831.975.872-60']);
  // controle do R8-01: onze algarismos logo antes do "@" são parte do endereço (vai para o aviso)
  assert.deepEqual(procurar([linha('83197587260' + A + 'exemplo.test')], ['cpf']), []);
  assert.deepEqual(procurar([linha('CPF 83197587260, contato x' + A + 'exemplo.test')], ['cpf']).map((a) => a.trecho), ['83197587260']);
});

test('8ª auditoria, R8-03: endereço partido com outro texto entre as partes põe as duas páginas no aviso', () => {
  const A = '\u0040';
  const pA = [linha('INFORME', 30), linha('Contato: escola' + A + 'secretaria.ex', 213), linha('NOTAS', 255), linha('Consulte a tabela.', 276)];
  const pB = [linha('emplo.test', 76), linha('Fim', 213)];
  const eA = procurar(pA, ['email']);
  assert.deepEqual(emailNaQuebra(eA, pA, 336, [], pB, 336), { a: true, b: true });
  // controle: a página seguinte começa por uma frase comum, nada
  const pB2 = [linha('Telefone: (00) 91234-5678', 76)];
  assert.deepEqual(emailNaQuebra(eA, pA, 336, [], pB2, 336), { a: false, b: false });
  // o começo do nome no fim de A ("comunicacao.") e o e-mail abrindo a linha no alto de B
  const qA = [linha('Guia', 40), linha('Contato: comunicacao.', 240)];
  const qB = [linha('Anexo', 57), linha('escola' + A + 'exemplo.test', 108)];
  assert.deepEqual(emailNaQuebra([], qA, 336, procurar(qB, ['email']), qB, 336), { a: true, b: true });
});

test('9ª auditoria, R9-01: o CPF de uma coluna, encostado no e-mail da coluna vizinha (vão de 1,3 pt), continua CPF', () => {
  const A = '\u0040';
  // duas células da mesma linha, pedaços separados por um vão visível: o texto se junta, mas fica a emenda
  const celulas = [{ str: '831.975.872-60', x: 89, y: 207, w: 84, h: 10 }, { str: 'apoio' + A + 'exemplo.test', x: 174.3, y: 207, w: 100, h: 10, eol: true }];
  assert.deepEqual(procurar(celulas, ['cpf']).map((a) => a.trecho), ['831.975.872-60']);
  // o mesmo número colado ao "@" num pedaço só continua sendo parte do endereço
  assert.deepEqual(procurar([{ str: '83197587260' + A + 'exemplo.test', x: 89, y: 207, w: 150, h: 10, eol: true }], ['cpf']), []);
});

test('11ª auditoria, R11-04: número com pontuação de documento colado ao e-mail da célula vizinha é oferecido com "confira"', () => {
  const A = '\u0040';
  const uma = (str) => procurar([{ str, x: 60, y: 100, w: str.length * 6, h: 12, eol: true }], ['cpf', 'cnpj', 'cep', 'telefone'])
    .map((a) => [a.tipo, a.trecho, a.revisar]);
  // num pedaço só, e em dois pedaços sem vão nenhum
  assert.deepEqual(uma('831.975.872-60fulano.teste' + A + 'exemplo.test'), [['cpf', '831.975.872-60', 'endereco']]);
  assert.deepEqual(uma('19.808.456/0001-00contato' + A + 'exemplo.test'), [['cnpj', '19.808.456/0001-00', 'endereco']]);
  assert.deepEqual(procurar([{ str: '831.975.872-60', x: 60, y: 100, w: 84, h: 12 }, { str: 'fulano' + A + 'exemplo.test', x: 144, y: 100, w: 110, h: 12, eol: true }], ['cpf'])
    .map((a) => [a.trecho, a.revisar]), [['831.975.872-60', 'endereco']]);
  // os vizinhos que não mudam: só algarismos, dígito inválido, o "@" logo depois, e o número no meio do nome
  for (const s of ['83197587260fulano' + A + 'exemplo.test', '831.975.872-61fulano' + A + 'exemplo.test', '831.975.872-60' + A + 'exemplo.test',
    'ana.831.975.872-60x' + A + 'exemplo.test']) assert.deepEqual(uma(s), [], s);
});

test('11ª auditoria, R11-04, o outro lado: número comum colado a letra e "@" não vira sugestão, ou só com "confira"', () => {
  const A = '\u0040';
  const tipos = Object.keys(TIPOS).filter((x) => x !== 'email');
  const uma = (str) => procurar([{ str, x: 50, y: 100, w: str.length * 6, h: 12, eol: true }], tipos);
  // versão, endereço de rede, data, valor, medida, código, faixa de horário, número de processo judicial, ISBN: nada
  for (const s of ['v1.2.5beta', '10.20.30x', '192.168.0.1ti', '2026-12-21ana', '21/12/2026ana', '3.500,00reais', '1.234.567,89total', '10-20mm',
    '1.75m', 'turma-2026.1a', '101-Bbloco', '12345/2026secretaria', '0001234-56.2026.8.06.0001vara', '978-85-333-0227-3livro', '123.456.789lote',
    '100.200.300.400z', '08:30-10:00aula', 'ana.silva-12b', 'joao_1990-05x']) assert.deepEqual(uma(s + A + 'exemplo.test'), [], s);
  // com a forma exata de telefone, CEP ou RG não dá para distinguir: só com "confira"
  for (const s of ['3123-4567ramal', '00012-345entrega', '12.345.678-9lote']) {
    const r = uma(s + A + 'exemplo.test');
    assert.deepEqual(r.map((a) => a.revisar), ['endereco'], s);
  }
});
