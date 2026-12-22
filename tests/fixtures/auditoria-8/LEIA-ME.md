# Entradas da 8ª auditoria externa (17/12/2026)

PDFs sintéticos feitos pelo auditor externo na 8ª rodada, sobre a 1.2.5-rc.7, copiados sem mudança da pasta dele
(`entradas/`). Só dados fictícios: endereços `.test` e o CPF de exemplo 123.456.789-09.

- `ficha-*`, `txt-*`: e-mail e CPF, CEP ou telefone em linhas vizinhas (R8-01);
- `campo-*`, `nota-*`: e-mail e outro dado no mesmo campo de formulário ou anotação FreeText (R8-02);
- `virada-*`: endereço partido na virada de página, com outro texto entre as partes (R8-03);
- `texto-numerico`: controle, o número de CPF colado ao "@" de um endereço;
- os outros: casos de controle do relatório.

`esperado.json`: para cada PDF, as páginas de referência do aviso de e-mail (coluna `referencia` de
`medicoes/buscas.csv` do auditor, mais as seis viradas do relatório e o `aviso-endereco`, da 6ª rodada), as páginas
com "@" no texto, nos campos e nas anotações (lidas pelo PyMuPDF) e se a página é só imagem. Usado por
`tests/e2e_auditoria8.mjs`.
