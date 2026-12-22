// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// O e-mail fora da busca automática (decisão do professor de 16/12/2026, depois da 7ª auditoria externa), conferido
// depois de uma procura: nenhuma sugestão de e-mail, e o aviso embaixo do resumo ("Há endereço de e-mail na(s)
// página(s) ...: tarje à mão") com todas as páginas esperadas. Página a mais só passa se tiver "@" (arroba) ou for
// vizinha de uma esperada (o endereço no começo ou no fim do texto da página pode continuar na outra).
// Devolve a lista de falhas (vazia se está tudo certo).
export async function conferirAvisoEmail(n, nome, esperadas, arroba = []) {
  const falhas = [];
  const tipos = JSON.parse(await n.js("JSON.stringify([...document.querySelectorAll('.sugestao')].map((s) => s.textContent))"));
  if (tipos.some((t) => /e-mail/i.test(t))) falhas.push(`${nome}: sugestão de e-mail`);
  const aviso = await n.js("(() => { const a = document.getElementById('avisoEmail'); return a && !a.hidden ? a.textContent : ''; })()");
  const m = /^Há endereço de e-mail nas? páginas? ([\d, ]+): tarje à mão\.$/.exec(aviso || '');
  const listadas = m ? m[1].split(',').map(Number) : [];
  const faltam = esperadas.filter((p) => !listadas.includes(p));
  const sobram = listadas.filter((p) => !esperadas.includes(p) && !arroba.includes(p) && !esperadas.some((q) => Math.abs(q - p) === 1));
  if (!m || faltam.length || sobram.length) {
    falhas.push(`${nome}: aviso ${JSON.stringify(aviso)}; esperado páginas ${esperadas.join(', ')}` +
      (faltam.length ? `; faltam ${faltam.join(', ')}` : '') + (sobram.length ? `; sobram ${sobram.join(', ')}` : ''));
  }
  return falhas;
}

// o fim da procura: o resumo deixa de dizer "Procurando..." ou "Lendo..."
export const FIM_DA_PROCURA = "!document.body.classList.contains('ocupado') && !/^(Procurando|Lendo)|^$/.test(document.getElementById('resumoAchados').textContent)";
