# Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
# SPDX-FileCopyrightText: 2026 Heraldo Antunes
# SPDX-License-Identifier: MIT
"""Confere os PDFs salvos pelo e2e_auditoria7 (7ª auditoria externa, 16/12/2026), sem depender de nenhuma estimativa
do programa:

- os endereços de cada PDF vêm do HTML de origem do auditor (o texto sem as tags: um destaque em negrito, sublinhado ou
  com letras espaçadas fica no meio do endereço, sem espaço);
- as letras de cada endereço são achadas no PDF original, letra a letra, pelo PyMuPDF, na ordem do texto, também
  atravessando a quebra de linha e a virada de página; linhas inteiras de outro texto no meio (rodapé, número de
  página, cabeçalho) são puladas;
- toda a tinta dessas letras (pixel abaixo de 185 no original, a 2x, em cinza) tem de estar coberta no salvo (acima
  de 30 conta como à vista): o método do auditor.

Uso: python -X utf8 tests/conferir_auditoria7.py <casos.json> [--originais <pasta>] [--salvos <pasta>]
     python -X utf8 tests/conferir_auditoria7.py --esperado <pasta dos PDFs>   (páginas e caixas de cada endereço)
casos.json: [{"nome", "original" (o PDF; o HTML fica ao lado, com o mesmo nome), "saida"}]
Escreve um JSON por caso e sai com 1 se algum endereço vazou ou não foi achado no original.
"""
import html
import json
import re
import sys

import fitz  # PyMuPDF

ESCALA = 2
EMAIL = re.compile(r"[\w.%+'’\-]+@[\w\-]+(?:\.[\w\-]+)*\.[A-Za-z]{2,}")


def enderecos(caminho_html):
    t = open(caminho_html, encoding="utf-8").read()
    t = re.sub(r"(?is)<(style|script|title)[^>]*>.*?</\1>", " ", t)
    t = re.sub(r"(?i)<br\s*/?>|</p>|</div>|</li>|</td>", " ", t)
    t = html.unescape(re.sub(r"<[^>]+>", "", t))
    return EMAIL.findall(t)


def letras(doc):
    """As letras do PDF na ordem do texto: (letra, página, caixa, linha), sem os espaços."""
    out = []
    for i, pg in enumerate(doc):
        for b in pg.get_text("rawdict")["blocks"]:
            for n, l in enumerate(b.get("lines", [])):
                for sp in l["spans"]:
                    for ch in sp["chars"]:
                        if not ch["c"].isspace():
                            out.append((ch["c"], i, fitz.Rect(ch["bbox"]), (i, b["number"], n)))
    return out


def achar(endereco, ls, usados=None):
    """As letras do endereço, na ordem; entre uma linha e outra pode haver linhas inteiras de outro texto.
    usados: as letras já tomadas por ocorrências anteriores. O mesmo endereço repetido no documento é achado de novo em
    cada lugar, e não sempre na primeira ocorrência (8ª auditoria externa: o teste media 84 vezes o mesmo lugar)."""
    usados = usados if usados is not None else set()
    for ini in range(len(ls)):
        if ini in usados or ls[ini][0] != endereco[0]:
            continue
        pegas, j, k, pulos = [ini], 1, ini + 1, 0
        while j < len(endereco) and k < len(ls):
            if ls[k][0] == endereco[j]:
                pegas.append(k)
                j += 1
                k += 1
            elif ls[k][3] != ls[pegas[-1]][3] and ls[k - 1][3] != ls[k][3] and pulos < 3:
                # começo de outra linha que não continua o endereço (rodapé, número de página, cabeçalho): pula a
                # linha inteira; a continuação de um endereço partido sempre começa no início de uma linha
                linha = ls[k][3]
                while k < len(ls) and ls[k][3] == linha:
                    k += 1
                pulos += 1
            else:
                break
        if j == len(endereco):
            usados.update(pegas)
            return [ls[p] for p in pegas]
    return None


def esperado(pasta):
    """Para cada PDF da pasta: as páginas (contadas de 1) com letras de algum endereço, as que têm "@" no texto e as
    caixas das letras de cada endereço por página, em frações do tamanho da página (para a tarja à mão do teste)."""
    import os
    out = {}
    for f in sorted(os.listdir(pasta)):
        if not f.endswith(".pdf"):
            continue
        doc = fitz.open(os.path.join(pasta, f))
        ls = letras(doc)
        paginas, caixas, faltou = set(), {}, []
        usados = set()
        for e in enderecos(os.path.join(pasta, f[:-4] + ".html")):
            achadas = achar(e, ls, usados)
            if not achadas:
                faltou.append(e)
                continue
            for _, pg, r, linha in achadas:
                paginas.add(pg + 1)
                w, h = doc[pg].rect.width, doc[pg].rect.height
                lista = caixas.setdefault(str(pg + 1), {})
                k = lista.get(str(linha))
                lista[str(linha)] = [min(k[0], r.x0 / w), min(k[1], r.y0 / h), max(k[2], r.x1 / w), max(k[3], r.y1 / h)] if k \
                    else [r.x0 / w, r.y0 / h, r.x1 / w, r.y1 / h]
        arroba = sorted({pg + 1 for c, pg, _, _ in ls if c in "@\uff20"})
        out[f[:-4]] = {"paginas": sorted(paginas), "arroba": arroba,
                       "caixas": {pg: list(v.values()) for pg, v in caixas.items()},
                       **({"nao_achado": faltou} if faltou else {})}
    print(json.dumps(out, ensure_ascii=False))


def cinza(doc, i):
    pix = doc[i].get_pixmap(matrix=fitz.Matrix(ESCALA, ESCALA), colorspace=fitz.csGRAY, alpha=False)
    return pix.width, pix.height, pix.samples


def main(caminho, originais=None, salvos=None):
    casos = json.loads(open(caminho, encoding="utf-8").read())
    nome = lambda p: p.replace("\\", "/").rsplit("/", 1)[-1]
    resultado, falhou = {}, False
    for c in casos:
        original = f"{originais}/{nome(c['original'])}" if originais else c["original"]
        saida = f"{salvos}/{nome(c['saida'])}" if salvos else c["saida"]
        orig, salvo = fitz.open(original), fitz.open(saida)
        ls = letras(orig)
        imagens = {}
        tinta = visivel = 0
        faltou, vazou = [], []
        usados = set()
        for e in enderecos(original[:-4] + ".html"):
            achadas = achar(e, ls, usados)
            if not achadas:
                faltou.append(e)
                continue
            antes = visivel
            for _, pg, r, _ in achadas:
                if pg not in imagens:
                    imagens[pg] = (cinza(orig, pg), cinza(salvo, pg))
                (w, h, a), (w2, h2, b) = imagens[pg]
                if (w, h) != (w2, h2):
                    raise SystemExit(f"{c['nome']}: página {pg + 1} com tamanho diferente no salvo")
                for y in range(max(0, int(r.y0 * ESCALA)), min(h, int(r.y1 * ESCALA) + 1)):
                    for x in range(max(0, int(r.x0 * ESCALA)), min(w, int(r.x1 * ESCALA) + 1)):
                        k = y * w + x
                        if a[k] < 185:
                            tinta += 1
                            visivel += b[k] > 30
            if visivel > antes:
                vazou.append(e)
        resultado[c["nome"]] = {"tinta": tinta, "visivel": visivel, **({"vazou": vazou} if vazou else {}),
                                **({"nao_achado": faltou} if faltou else {})}
        falhou |= bool(vazou) or bool(faltou) or tinta == 0
    print(json.dumps(resultado, ensure_ascii=False))
    sys.exit(1 if falhou else 0)


if __name__ == "__main__":
    if sys.argv[1] == "--esperado":
        esperado(sys.argv[2])
        sys.exit(0)
    opcoes = dict(zip(sys.argv[2::2], sys.argv[3::2]))
    main(sys.argv[1], opcoes.get("--originais"), opcoes.get("--salvos"))
