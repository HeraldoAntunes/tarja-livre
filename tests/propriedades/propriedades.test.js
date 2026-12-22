// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// Testes de propriedade (fuzzing por geração aleatória, fast-check): em vez de exemplos fixos, milhares de entradas
// geradas, e a regra tem de valer em todas. Números gerados aqui são calculados na hora, nunca de pessoa real.
// Em .js, não .mjs: o Scorecard (Fuzzing) só procura o fast-check em *.js e *.jsx; o package.json daqui é "type": "module".
// Uso: npm ci --ignore-scripts --prefix tests/propriedades && node --test tests/propriedades/propriedades.test.js
import { test } from 'node:test';
import fc from 'fast-check';
import { procurar, emailsNaVirada, coberta, cpfValido, cnpjValido, juntarTexto, prepararTermos, MAX_TERMOS, MAX_LETRAS_TERMO } from '../../src/achados.js';

const VEZES = { numRuns: 2000 };
const digito = fc.integer({ min: 0, max: 9 });

// dígitos verificadores calculados como no programa (o teste confere o programa contra a regra, não contra ele mesmo)
function comDvCpf(base) {
  const d = [...base];
  for (const n of [9, 10]) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += d[i] * (n + 1 - i);
    d.push(((soma * 10) % 11) % 10);
  }
  return d;
}
function comDvCnpj(base) {
  const d = [...base];
  const pesos = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  for (const n of [12, 13]) {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += d[i] * pesos[i + 13 - n];
    const resto = soma % 11;
    d.push(resto < 2 ? 0 : 11 - resto);
  }
  return d;
}
const naoRepetido = (d) => new Set(d).size > 1;
const cpf = fc.array(digito, { minLength: 9, maxLength: 9 }).map(comDvCpf).filter(naoRepetido);
const cnpj = fc.array(digito, { minLength: 12, maxLength: 12 }).map(comDvCnpj).filter(naoRepetido);
const formatarCpf = (d) => `${d.slice(0, 3).join('')}.${d.slice(3, 6).join('')}.${d.slice(6, 9).join('')}-${d.slice(9).join('')}`;
const linha = (str) => ({ str, x: 50, y: 100, w: str.length * 6, h: 10, eol: true });

test('CPF com dígitos certos é aceito, com ou sem pontuação', () => {
  fc.assert(fc.property(cpf, (d) => cpfValido(d.join('')) && cpfValido(formatarCpf(d))), VEZES);
});

// Um dígito trocado nem sempre é recusado: a própria regra junta os restos 10 e 0 (CPF) ou 0 e 1 (CNPJ) num dígito
// só, e há trocas que continuam válidas (achado pelo fast-check em 30/10/2026). Então a propriedade é concordar com o
// cálculo da regra em qualquer sequência, inclusive nas trocadas a partir de um número certo.
const concordaCpf = (e) => cpfValido(e.join('')) === (naoRepetido(e) && comDvCpf(e.slice(0, 9)).join('') === e.join(''));
const concordaCnpj = (e) => cnpjValido(e.join('')) === (naoRepetido(e) && comDvCnpj(e.slice(0, 12)).join('') === e.join(''));
const trocar = (d, i, soma) => d.map((x, k) => (k === i ? (x + soma) % 10 : x));

test('CPF: o programa concorda com a regra, em número certo, trocado ou qualquer', () => {
  fc.assert(fc.property(cpf, fc.integer({ min: 0, max: 10 }), fc.integer({ min: 1, max: 9 }), fc.array(digito, { minLength: 11, maxLength: 11 }),
    (d, i, soma, qualquer) => cpfValido(d.join('')) && concordaCpf(trocar(d, i, soma)) && concordaCpf(qualquer)), VEZES);
});

test('CNPJ: o programa concorda com a regra, em número certo, trocado ou qualquer', () => {
  fc.assert(fc.property(cnpj, fc.integer({ min: 0, max: 13 }), fc.integer({ min: 1, max: 9 }), fc.array(digito, { minLength: 14, maxLength: 14 }),
    (d, i, soma, qualquer) => cnpjValido(d.join('')) && concordaCnpj(trocar(d, i, soma)) && concordaCnpj(qualquer)), VEZES);
});

test('CPF válido no meio de texto qualquer é achado, e o trecho achado é ele', () => {
  const palavra = fc.stringMatching(/^[A-Za-zÀ-ú]{1,12}$/);
  fc.assert(fc.property(cpf, palavra, palavra, (d, antes, depois) => {
    const numero = formatarCpf(d);
    const achados = procurar([linha(`${antes} ${numero} ${depois}`)], ['cpf']);
    return achados.length === 1 && achados[0].trecho === numero && achados[0].caixas.length >= 1;
  }), VEZES);
});

test('juntarTexto: cada letra do texto sabe de que pedaço veio, e veio igual', () => {
  const pedaco = fc.record({
    str: fc.string({ minLength: 1, maxLength: 20 }), x: fc.integer({ min: 0, max: 600 }), y: fc.integer({ min: 0, max: 800 }),
    w: fc.integer({ min: 1, max: 200 }), h: fc.integer({ min: 1, max: 30 }), eol: fc.boolean(),
  });
  fc.assert(fc.property(fc.array(pedaco, { maxLength: 15 }), (pedacos) => {
    const { texto, origem } = juntarTexto(pedacos);
    return origem.length === texto.length &&
      origem.every((o, k) => (o === null ? texto[k] === ' ' : pedacos[o[0]].str[o[1]] === texto[k]));
  }), VEZES);
});

test('prepararTermos: no máximo 500 termos, cada um aparado, de 2 a 200 letras e sem repetido', () => {
  fc.assert(fc.property(fc.string({ maxLength: 3000 }), (texto) => {
    const lista = prepararTermos(texto);
    const chaves = lista.map((t) => t.toLocaleLowerCase('pt-BR'));
    return lista.length <= MAX_TERMOS && new Set(chaves).size === lista.length &&
      lista.every((t) => t === t.trim() && t.length >= 2 && t.length <= MAX_LETRAS_TERMO && !/\s{2}|[\r\n;]/.test(t));
  }), VEZES);
});

// ---------- e-mail: rede de segurança (5ª auditoria externa) ----------
// Endereços gerados (só .test), postos na página dos jeitos que deixaram letras à vista na rc.3: começo com letras
// espaçadas e um vão estreito, três trechos de estilos diferentes colados, o endereço partido na virada da página e
// dois contatos colados por "/" ou "|". Duas regras: (1) toda letra do endereço fica embaixo de alguma tarja, na
// página dela; (2) se nenhuma sugestão é o endereço inteiro, toda sugestão que encosta nele pede "confira".
const H = 16, L = 8;   // altura e largura de cada letra (procurar sem medir conta toda letra igual)
const trecho = fc.stringMatching(/^[a-z]{2,9}$/);
const endereco = fc.tuple(fc.array(trecho, { minLength: 1, maxLength: 3 }), trecho)
  .map(([nome, dom]) => nome.join('.') + '@' + dom + '.test');
const peca = (str, x, y, w, eol = false) => ({ str, x, y, w, h: H, eol, ang: 0 });
// pedaços de uma linha a partir de partes [texto, espaçado?] e dos vãos estreitos entre elas
function linhaDePartes(partes, vaos, y, x0 = 40) {
  const ps = [];
  let x = x0;
  partes.forEach(([s, espacado], i) => {
    const str = espacado ? [...s].join(' ') : s;
    const w = s.length * (espacado ? L + 2 : L);
    ps.push(peca(str, x, y, w));
    x += w;
    if (i < partes.length - 1) { ps.push(peca(' ', x, y, vaos[i])); x += vaos[i]; }
  });
  return ps;
}
// a caixa de cada letra (sem os espaços de um pedaço espaçado), um pouco para dentro
function letras(ps) {
  return ps.flatMap((p) => [...p.str].flatMap((c, k) => (/\s/.test(c) ? [] : [{
    x: p.x + p.w * (k + 0.15) / p.str.length, y: p.y - 0.7 * H, w: p.w * 0.7 / p.str.length, h: 0.6 * H }])));
}
const corte = (s) => fc.integer({ min: 1, max: s.length - 1 });
const vao = fc.double({ min: 0.3, max: 3.2, noNaN: true });

function confereRegras(paginas, enderecos) {
  // paginas: [{ ps (só o endereço), achados }]
  for (const { ps, achados } of paginas) {
    const tarjas = achados.flatMap((a) => a.caixas);
    if (!letras(ps).every((k) => coberta(k, tarjas))) return false;
  }
  const todos = paginas.flatMap((p) => p.achados);
  const inteiro = todos.some((a) => enderecos.every((e) => a.trecho.replace(/\s/g, '').includes(e)));
  return inteiro || todos.every((a) => a.revisar);
}

test('e-mail com o começo em letras espaçadas e vão estreito: coberto inteiro', () => {
  fc.assert(fc.property(endereco.chain((e) => fc.tuple(fc.constant(e), corte(e), vao)), ([e, c, v]) => {
    const ps = linhaDePartes([[e.slice(0, c), true], [e.slice(c), false]], [v], 100);
    return confereRegras([{ ps, achados: procurar(ps, ['email']) }], [e]);
  }), VEZES);
});

test('e-mail em três trechos colados (troca de estilo): coberto inteiro', () => {
  fc.assert(fc.property(endereco.filter((e) => e.length >= 6).chain((e) => fc.tuple(fc.constant(e),
    fc.uniqueArray(fc.integer({ min: 1, max: e.length - 1 }), { minLength: 2, maxLength: 2 }), vao, vao, fc.boolean())),
  ([e, cortes, v1, v2, esp]) => {
    const [c1, c2] = cortes.sort((a, b) => a - b);
    const ps = linhaDePartes([[e.slice(0, c1), esp], [e.slice(c1, c2), false], [e.slice(c2), false]], [v1, v2], 100);
    return confereRegras([{ ps, achados: procurar(ps, ['email']) }], [e]);
  }), VEZES);
});

test('e-mail partido na virada da página: coberto nas duas páginas', () => {
  fc.assert(fc.property(endereco.chain((e) => fc.tuple(fc.constant(e), corte(e))), ([e, c]) => {
    const antes = [peca('Escreva', 40, 700, 56), peca(' ', 96, 700, 9), peca('para', 105, 700, 32)];
    const fimA = peca(e.slice(0, c), 146, 700, c * L, true);
    const inicioB = peca(e.slice(c), 40, 60, (e.length - c) * L);
    const pa = [...antes, fimA], pb = [inicioB, peca(' e aguarde.', 40 + (e.length - c) * L, 60, 88)];
    const v = emailsNaVirada(pa, pb);
    // como no programa: a sugestão da página que a da virada já cobre sai, e a da virada entra
    const junta = (proprios, lado) => {
      const tarjas = lado.flatMap((a) => a.caixas);
      return [...proprios.filter((a) => !lado.length || !a.caixas.every((k) => coberta(k, tarjas))), ...lado];
    };
    return confereRegras([{ ps: [fimA], achados: junta(procurar(pa, ['email']), v.a) },
      { ps: [inicioB], achados: junta(procurar(pb, ['email']), v.b) }], [e]);
  }), VEZES);
});

test('dois contatos colados por "/" ou "|": nada entre os dois fica sem tarja', () => {
  fc.assert(fc.property(endereco, endereco, fc.constantFrom('/', '|'), (a, b, sep) => {
    const s = a + sep + b;
    const ps = [peca(s, 40, 100, s.length * L)];
    const achados = procurar(ps, ['email']);
    return confereRegras([{ ps, achados }], [a, b]);
  }), VEZES);
});
