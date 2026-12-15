<!-- Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE) -->
# Par mínimo da auditoria externa de 15/12/2026

Os dois PDFs de entrada do "par mínimo" que a auditoria externa da 1.2.3 usou para provar o achado 01 (a segunda
página saía com a imagem e a tarja da primeira). Vieram do pacote de evidências do auditor (`01-pares/png-entrada.pdf`
e `01-pares/jpeg-entrada.pdf`), que declara todos os documentos sintéticos: duas folhas de 360 × 480 pt com linhas
"CONTROLE NN | Teste de integridade | Documento de teste" e uma fileira de campos, sem dado de pessoa.

| Arquivo | Origem | SHA-256 |
|---|---|---|
| `par-png.pdf` | `png-entrada.pdf` | `d5226b6af70733fd14dce7280d312664ee6a508433972a88b743e420d03e3d96` |
| `par-jpeg.pdf` | `jpeg-entrada.pdf` | `163856e86841a52be2afeab0a696538082abb170072901fef73625fa4ca54eb1` |

Uso: `tests/e2e_auditoria3.mjs` cobre o campo 06 na página 1 e o 09 na 2 (PNG), ou o 01 e o 02 (JPEG), salva e confere
com o PyMuPDF que cada página desenha a sua imagem e tem a sua tarja. Com `TARJA_HTML` apontando para o HTML da 1.2.3,
o mesmo teste mostra o defeito.
