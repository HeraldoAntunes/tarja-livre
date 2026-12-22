# Entradas da 9ª auditoria externa (17/12/2026)

PDFs sintéticos do auditor externo, da 9ª rodada sobre a 1.2.5-rc.8, copiados sem mudança da pasta dele
(`entradas/`). Só dados fictícios: endereços `.test` e o CPF de exemplo 123.456.789-09.

- `cadastro-*`: tabela com o CPF e o e-mail em colunas vizinhas, com vãos de 1,26 pt (`minimo`), 1,76 pt (`justo`),
  2,76 pt (`estreita`) e 10,76 pt (`larga`); `vazio`, sem margem entre as células, falha também na 1.2.4 (R9-01);
- `ret-4`: CPF, CEP, telefone e e-mail fictícios, para a origem das tarjas por procura na folha (R9-04).

Usados por `tests/e2e_auditoria9.mjs`.
