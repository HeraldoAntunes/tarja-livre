# Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
# SPDX-FileCopyrightText: 2026 Heraldo Antunes
# SPDX-License-Identifier: MIT
"""PDFs do e2e_auditoria3 (auditoria externa de 15/12/2026): gera os de entrada e confere os salvos, com o PyMuPDF.

  gerar PASTA                         par.pdf (duas páginas iguais) e acento.pdf (e-mails com acento e apóstrofo)
  par SAIDA.pdf CAMPO1 CAMPO2         JSON: a imagem que cada página desenha e a claridade no meio de cada campo
  acento ORIGINAL.pdf SAIDA.pdf       JSON: a claridade média e a máxima sobre cada e-mail do original, no PDF salvo
  pasta PASTA                         confere uma pasta de saídas da VM inteira (sem Python lá); saída 1 se falhar

Claridade: 0 = preto, 255 = branco. Também usado no host para conferir o que a VM salvou.
"""
import json
import sys
from pathlib import Path

import fitz

EMAILS = ["joão.silva@exemplo.test", "campo'arquivo@exemplo.test"]


def gerar(pasta: Path) -> None:
    d = fitz.open()
    for _ in range(2):
        p = d.new_page(width=360, height=480)
        p.insert_text((40, 60), "Ficha de exemplo (dados ficticios)", fontsize=14)
        # texto igual nas duas páginas acima dos campos: a diferença das tarjas fica no fim dos bytes da imagem, a parte
        # que o resumo do jsPDF 4.2.1 não lê (a 1.2.3 repetia a imagem da página 1 na 2)
        for i in range(28):
            p.insert_text((40, 80 + 10 * i), ("Linha %02d de texto ficticio para encher a ficha com letras miudas " % i) * 2, fontsize=7)
        for k in range(1, 11):
            p.insert_text((49.92 + 15.36 * (k - 1) - 6, 390), f"{k:02d}", fontsize=9)
    d.save(pasta / "par.pdf")
    d = fitz.open()
    p = d.new_page(width=595, height=842)
    for i, e in enumerate(EMAILS):
        p.insert_text((60, 100 + 40 * i), "Contato: " + e, fontsize=12, fontname="helv")
    d.save(pasta / "acento.pdf")
    d = fitz.open()
    p = d.new_page(width=595, height=842)
    for i, e in enumerate(["ana@exemplo.test", "bia@exemplo.test", "caio@exemplo.test"]):
        p.insert_text((60, 100 + 40 * i), "Contato: " + e, fontsize=12)
    d.save(pasta / "emails.pdf")


def par(arq: str, a: int, b: int) -> dict:
    d = fitz.open(arq)
    out = {"imagens": [[x["xref"] for x in p.get_image_info(xrefs=True)] for p in d], "claro": []}
    for p in d:
        pix = p.get_pixmap(dpi=144, colorspace=fitz.csGRAY)

        def media(k: int) -> int:
            x = (49.92 + 15.36 * (k - 1)) * 2
            v = [pix.pixel(int(x + dx), int(389.5 * 2 + dy))[0] for dx in range(-8, 9) for dy in range(-12, 13)]
            return round(sum(v) / len(v))
        out["claro"].append([media(a), media(b)])
    return out


def acento(original: str, saida: str) -> dict:
    o, s = fitz.open(original), fitz.open(saida)
    pix = s[0].get_pixmap(dpi=144, colorspace=fitz.csGRAY)
    res = {}
    for e in EMAILS:
        caixas = o[0].search_for(e)
        v = [pix.pixel(int(x * 2), int(y * 2))[0] for r in caixas
             for x in [r.x0 + (r.x1 - r.x0) * f / 40 for f in range(41)] for y in [r.y0 + (r.y1 - r.y0) * f / 10 for f in range(1, 10)]]
        res[e] = {"caixas": len(caixas), "media": round(sum(v) / max(1, len(v))), "max": max(v, default=255)}
    return res


def pasta(p: Path) -> int:
    falhas = []
    for nome, a, b in [("par-png", 6, 9), ("par-jpeg", 1, 2), ("sintetico-png", 6, 9)]:
        r = par(str(p / f"{nome}-saida.pdf"), a, b)
        ok = (len(r["imagens"]) == 2 and r["imagens"][0][0] != r["imagens"][1][0] and r["claro"][0][0] < 40 < 120 < r["claro"][0][1]
              and r["claro"][1][1] < 40 < 120 < r["claro"][1][0])
        print(f"01 {nome}: {'passou' if ok else 'FALHOU'} {json.dumps(r)}")
        ok or falhas.append(nome)
    r = acento(str(p / "acento.pdf"), str(p / "acento-saida.pdf"))
    ok = all(v["caixas"] == 1 and v["max"] < 60 for v in r.values())
    print(f"02 e-mails com acento e apóstrofo cobertos inteiros: {'passou' if ok else 'FALHOU'} {json.dumps(r, ensure_ascii=False)}")
    ok or falhas.append("acento")
    return 1 if falhas else 0


if __name__ == "__main__":
    cmd = sys.argv[1]
    if cmd == "gerar":
        gerar(Path(sys.argv[2]))
    elif cmd == "par":
        print(json.dumps(par(sys.argv[2], int(sys.argv[3]), int(sys.argv[4]))))
    elif cmd == "acento":
        print(json.dumps(acento(sys.argv[2], sys.argv[3]), ensure_ascii=False))
    elif cmd == "pasta":
        sys.exit(pasta(Path(sys.argv[2])))
