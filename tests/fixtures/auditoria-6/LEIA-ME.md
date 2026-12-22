<!-- Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE) -->
# PDFs da 6ª auditoria externa (16/12/2026, sobre a 1.2.5-rc.4)

Os PDFs de entrada que o auditor da 6ª rodada usou para o achado 02, copiados da pasta `entradas/` das evidências
dele, que declara todos os documentos sintéticos (só endereços `.test`, impressos pelo Edge a partir de HTML de
teste; sem dado de pessoa):

- `diretorio-*.pdf`: as mesmas 12 linhas em 12 fontes. A lista acertava, mas a tarja começava tarde em oito delas.
- `aviso-endereco`, `aviso-setor`, `numerado-dominio`, `numerado-prefixo`: o endereço passa para a página seguinte, com
  o número de página no rodapé. O controle é `limpo-endereco`, sem numeração.
- `setor-22`, `recado-24`, `hifen-maior`: prefixo em negrito com espaçamento a partir de 0,42 em. O controle é
  `setor-20`.

Usados pelo `tests/e2e_auditoria6.mjs`, com a conferência do `tests/conferir_auditoria6.py`: as caixas das letras do
endereço vêm do PDF original, pelo PyMuPDF.

| Arquivo | SHA-256 |
|---|---|
| `aviso-endereco.pdf` | `59b9cff50a2fcd5a0abec698f07f7549d19384b1bd6aa741f547a2ea5be413ba` |
| `aviso-setor.pdf` | `df1c6c0e57bd5b6693e641e78f45dc77eff045686e87ba582427108dfae507a3` |
| `diretorio-arial.pdf` | `ac6971ed0019eb82e01999358e916974fc3d7812126dd31a1c0db70ec5706633` |
| `diretorio-calibri.pdf` | `abec18d260516215767b421d5295e9d324721550b7cc30518b8bf0e95b8e9138` |
| `diretorio-cambria.pdf` | `b27ea0db3ade410a5176f6ea545cfb8f09232dcab02c0ee4e85046f2b3bdab7d` |
| `diretorio-courier.pdf` | `a245b1808bd301eb7501ebfa44a0b993b929fd6e75c1865dcad58b3bc24ea087` |
| `diretorio-estreita.pdf` | `e3ee2bd6950328da80f80de55db636f21b9e19221da2b1cb5d6991eaea41aa8a` |
| `diretorio-georgia.pdf` | `5cde5830e829d1080fd9a8be0036ecc4b576273409b8026357a9ed88bda5a741` |
| `diretorio-gothic.pdf` | `158c8217d53eb837d9bb757c19e3d5f3496c6c76f8a96a68e7e5dd4be6c4f21d` |
| `diretorio-segoe.pdf` | `b2bc2a92b13a496d0a14340d3a097d2e0ccbb3aa0e48e8c3b4b21706bdc11fa6` |
| `diretorio-tahoma.pdf` | `f3864c9bb1dc10eee4c8c63a4d1d1aee2ca11ac02eae61f583adee6dd3c0a255` |
| `diretorio-times.pdf` | `627aa68e90effb50d70c4f6d710ff10470bef7f46b848db81efa3f919a370b9a` |
| `diretorio-trebuchet.pdf` | `b59f092b4f3da80cd54ce32e3d5f39a780ed3e0a315f15623a59feb901df2b5f` |
| `diretorio-verdana.pdf` | `263e16f15f64292d50d93c02c19bd69156344c86dd0412be8a6aa45f3b6b28d2` |
| `hifen-maior.pdf` | `e164d15d0e378904227fdd93dc1627b37571e635224e840bda2050410baeed98` |
| `limpo-endereco.pdf` | `fc1b8ff23e14bf1bcba258c0457929b9a450c11726fd2231d9f46a0671bbc5b1` |
| `numerado-dominio.pdf` | `77de10fa192e2627026892a3c317b517cadc28eba1d8af4e15717c2c4c922f57` |
| `numerado-prefixo.pdf` | `845ecde234545691ecdb25fe1c09ba2bdf2dc8a465fc3d163837606a12ed8dae` |
| `recado-24.pdf` | `b624d78bd8036150041818b62cd6bf36fdee50fb4f379a5774175d33a329f8f7` |
| `setor-20.pdf` | `149c61e8ce997e3df8ecac7c4b8ea85727325d33bab3f1138530cf24c4272e11` |
| `setor-22.pdf` | `42f73db847607ddb0ac5dd511d86293f1807eed79d87325a71b8e868faf822f1` |
