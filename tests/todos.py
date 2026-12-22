# Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
# SPDX-FileCopyrightText: 2026 Heraldo Antunes
# SPDX-License-Identifier: MIT
"""Roda a suíte inteira, um arquivo de cada vez, e falha se qualquer um falhar (o `node tests/e2e*.mjs` dos
documentos antigos não fazia isso: o Node não expande o *, auditoria da rc.1 da 1.2.1). Usado pelo CI.

  rápidos      node --test: procura, montador, dados fictícios
  propriedades fast-check nas funções puras da procura (precisa do npm ci de tests/propriedades)
  e2e          os de ponta a ponta no Edge sem janela (ou dentro do exe, com TARJA_EXE), um processo por arquivo
  auditoria    os testes da auditoria externa (tests/auditoria-ext/rodar.py; precisa do npm ci de lá)

Fora daqui, rodados à parte na bateria da versão: e2e_fechar (só no exe), e2e_longo (30 min), e2e_pesado (minutos),
os .ps1 (janela, quedas, instalação e conexões) e o cargo test do app/.
Uso: python -X utf8 tests/todos.py [--sem-auditoria] [--sem-janela]
--sem-janela roda só rápidos e propriedades; não inicia navegador nem auditoria externa.
"""

import subprocess
import sys
import time
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
E2E = ["e2e", "e2e_pdf_teste", "e2e_varios", "e2e_ocr", "e2e_camada_ocr", "e2e_andamento", "e2e_auditoria", "e2e_auditoria2",
       "e2e_export_real", "e2e_telas", "e2e_fechar_no_meio", "e2e_confira", "e2e_procura_fechar",
       "e2e_prova_ocr", "e2e_retornos", "e2e_leigo", "e2e_auditoria3", "e2e_troca_aba", "e2e_auditoria5", "e2e_auditoria6", "e2e_auditoria7", "e2e_auditoria8", "e2e_auditoria9", "e2e_auditoria10",
       "e2e_apagar_tudo", "e2e_auditoria11"]


def rodar(nome: str, comando: list[str], limite: int) -> bool:
    inicio = time.monotonic()
    try:
        r = subprocess.run(comando, cwd=RAIZ, timeout=limite)
        ok = r.returncode == 0
        motivo = "" if ok else f" (saída {r.returncode})"
    except subprocess.TimeoutExpired:
        ok, motivo = False, f" (passou de {limite // 60} min)"
    print(f"== {nome}: {'passou' if ok else 'FALHOU' + motivo} em {time.monotonic() - inicio:.0f} s", flush=True)
    return ok


def main() -> int:
    testes = [("rápidos", ["node", "--test", "tests/achados.test.mjs", "tests/jspdf-imagem.test.mjs", "tests/montar.test.mjs", "tests/ficticios.test.mjs", "tests/ocr-email.test.mjs", "tests/miniaturas.test.mjs", "tests/tinta.test.mjs"], 600)]
    testes.append(("propriedades", ["node", "--test", "tests/propriedades/propriedades.test.js"], 600))
    if "--sem-janela" not in sys.argv:
        # o e2e_auditoria7 tarja à mão e salva 130 PDFs em dois formatos: até 30 min
        testes += [(t, ["node", f"tests/{t}.mjs"], 1800 if t in ("e2e_auditoria7", "e2e_auditoria8") else 900) for t in E2E]
        if "--sem-auditoria" not in sys.argv:
            testes.append(("auditoria externa", [sys.executable, "-X", "utf8", "tests/auditoria-ext/rodar.py"], 900))
    falhas = [nome for nome, comando, limite in testes if not rodar(nome, comando, limite)]
    print(f"\n{len(testes) - len(falhas)} de {len(testes)} passaram" + (f"; falharam: {', '.join(falhas)}" if falhas else ""))
    return 1 if falhas else 0


if __name__ == "__main__":
    sys.exit(main())
