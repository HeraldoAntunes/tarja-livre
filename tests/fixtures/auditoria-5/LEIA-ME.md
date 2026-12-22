<!-- Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE) -->
# PDFs da 5ª auditoria externa (15/12/2026, sobre a 1.2.5-rc.3)

Os PDFs de entrada que o auditor da 5ª rodada usou para o achado 02 (e-mail com o começo à vista: letras espaçadas,
destaque, vários estilos colados, endereço partido na virada da página, dois contatos colados). Vieram da pasta
`entradas/` das evidências do auditor, que declara todos os documentos sintéticos: só endereços no domínio `.test`,
impressos pelo Edge a partir de HTML de teste. Sem dado de pessoa.

`leitura.json`: os pedaços de texto que o PDF.js deu para cada um (`medicoes/leitura.json` do auditor, só `texto` e
`ps`, sem as sugestões da rc.3). O "@" está escrito como `\u0040`: o `JSON.parse` devolve o "@", e o verificador de
dados fictícios (`tests/ficticios.test.mjs`) não toma os endereços cortados de propósito (".te", ".tes") por
endereços de verdade. Origem: SHA-256 `9b19e0a1e6e1bfed…` do arquivo do auditor.

Usados por `tests/achados.test.mjs` (os casos exatos) e `tests/e2e_auditoria5.mjs` (no navegador, com a conferência
pixel a pixel do `tests/conferir_auditoria5.py`).

| Arquivo | SHA-256 |
|---|---|
| `acento.pdf` | `ff1f0f46f22901bc87b1f8b3593de009165b54eafe15caf96b9f2fd6f31df367` |
| `caixa.pdf` | `4b201cc237ff0dd9385aa3d869e4e9f583b0c2b51a9c2587875c6f850861b71a` |
| `celula-inteira.pdf` | `319a3f6c0ce2f1ebe6674753613b5d8035b444cedfe47e55e058372564340939` |
| `celula.pdf` | `291065678398cbb6df4871e9a1d1017814ff14b8b1ec4a5b669f4f1986db0d4a` |
| `celular.pdf` | `7abf8b369f1b7c46b6926131809a8c373e7c4130ed44447e436ff0130fd4c460` |
| `coluna-com-nota.pdf` | `a156fdf9d50259042d1f7ff2d727e79c73d6db6d2601088b93d827cb7a0063f1` |
| `coluna-controle.pdf` | `23d374b1547b821b2142dae35f7d916e54b887691ef0a453432d13701e23feaa` |
| `coluna-longa.pdf` | `0ab038960a51868996e0f6615f381d338031993e20805a21234010874fbee58f` |
| `coluna-maiuscula.pdf` | `dd5f5152b78a7569d7fc8add041e7d29e8a815950bdc7300c2a13ada71a628c8` |
| `coluna-nao-larga.pdf` | `d2eb605a99e54951ea6f3a138091b7064c39d957d2abbb55d78c78f57cbb42eb` |
| `coluna-nao.pdf` | `89d7c1fd35eb7478b5a74dd5282f386dc7051bf2bacec50421b1a5822db47faa` |
| `coluna-para.pdf` | `ac7e84bad20f2c9884d506ef794a724a9bbf204175fad5b1e0dc1d0689119c10` |
| `coluna-ponto.pdf` | `34aebca779f7b4e7101c1d792b9d0e1d5d283e19c3a1040af42be8d620518f79` |
| `com-rodape.pdf` | `209a657112c81e15f09a87719945915bf75efcc4ccba63f5655a73f25ad74a17` |
| `conta.pdf` | `33b4f0c9f574981f7a5f69df5e5914358f94174637b3268b7f4a1434f7b45c50` |
| `destaque.pdf` | `b3fb3ec0d64a7fc4464f07624894333ce00d0d668a8acdbed710544ba5796a0d` |
| `dois-barra.pdf` | `3ff6c47efb976e6390d743b8ce9d5e8ac4adbba360fe62c7155fc5650222c0d7` |
| `dois-dominios.pdf` | `442b086df01f342724cad6f7d13e580bb68114eb6778d3939c84a0e8f79703a8` |
| `dois-juntos.pdf` | `2b30bfe71670e8ab8b87518a589be2c95a52d477ef510f55fabdfde02be9e27e` |
| `dois-rotulos.pdf` | `da36d046a9ebb7b1cdbc436ea3a4600bbcd2bf68325e075053521882c743f0c8` |
| `dominio-curto.pdf` | `366b4a4e74b5e031147ff1f11e5189e21ed0b06b27714aae8c250d1e0a0c1c2d` |
| `duas-fontes.pdf` | `f4825699d08d92fb82b7e384f02a68aa1e7f9afc378643fd2e79f6c5cd69f15c` |
| `duas-linhas.pdf` | `532b98bb2d7b3ee4dbe614cc5ca5fd7227058bc775500324671edd6d853c6979` |
| `duas-paginas.pdf` | `1605725faa3e8467b1c3497129a4ca9b7838dba88f2a1d8323b933fa55360c68` |
| `emails.pdf` | `d7406d7c94b7d0cde9e1b9be27c17734d1038ddf716c7cd743139397287bdbb0` |
| `enfase.pdf` | `ba843d5f1f45356e43896cf09a2fff013d53816f16fcbfc427c7092a83308538` |
| `espacado.pdf` | `05ed5cb6b5f7af5538900222f8f87a2c3f2f4394ae53f7d691a55061accfbd17` |
| `espaco-fino.pdf` | `803d8474bac8cc5a27542f852c6d9f0dec2c485b3c4fe8422e44be0800960a65` |
| `espaco-literal.pdf` | `c36cfac8c29a1d9012cca8e5cad1c7bccc1d8d5ab654788c55a5bda7f7c5c64b` |
| `espaco-minimo.pdf` | `c924373aa86034b413c0c18b077fd8f4d5931aeedeb502cf552df110e71960c2` |
| `estilo-intervalo.pdf` | `77b6351cb42e9c760b86b34816a7c5acb2c8f8a741702e633de65a014719ca46` |
| `estilo.pdf` | `ab4ed413d22ed733fef9678879015d31d5b97769d73a319c9eb2ac7a56e4971f` |
| `ficha.pdf` | `8d9bdc7edf39924c1bd3302c360c3b943a3bff66ffcf909d195994e8a4ebfbce` |
| `fim-folha.pdf` | `11cbffb8320c1640561d24c9b28cb61739620b98d48cf52dd17f4c458ebd444d` |
| `folha.pdf` | `480cfc8bcb2538b5c49c9f235931fcd6a3056def4e7001c00bab25a709efd2e5` |
| `justificado.pdf` | `66f7c896825901c594d309a9124695cbb7035e5125efddcccec26af0122485d2` |
| `limites.pdf` | `3d594dd427fc51be56b9fc8f5159ec9221ce336656dcfc3368f53ed441a0b49f` |
| `linha-seguinte.pdf` | `0a4c950ebe182ae57a7a29126bc3a4d2879152abe41a2f3dafa630bc0e660cc1` |
| `marca-cor.pdf` | `3b5d1816132e7536cf3218f72cb6153b956caa80a96a98deecfa6e34f992c3f0` |
| `marca.pdf` | `2b2db88c8f2cef7ca4d99cc9b8431c60140e646c6b8c83a90fc1caa486b98de1` |
| `meia-coluna.pdf` | `9e452817593a9a67bb64fe7b6ca4da708140bd559905c430ddabb1a7b637f658` |
| `meio-folha.pdf` | `cfdf8e1c910d1bca6b57a246eebf8c6dda4fa99f2fcb0a04bf295e6a05df4956` |
| `misto.pdf` | `d61e6d4b26a7d1464893c29a023ab6f80153424f1f658080f7c5803cecc17984` |
| `negacao.pdf` | `290d342d496497b1df60aedfd4cac7eee7c68ddc4d0bf0813b4dc2b96ba9fa19` |
| `negrito.pdf` | `4daea51ff55ae3b3acbd3e61bd77b1b0d4114c800e6f7a5c22d47b4838237dad` |
| `nome-quebrado.pdf` | `abe060bc8a8143f14f6e86c35b8876c0acb7d3c8089256cb9d8326e0b087939c` |
| `quebra-acento.pdf` | `b8cfacf3d41964efad5cb8ebd1103ccdbaf0f1d7de7056988c7619fcc5b9c37d` |
| `quebra.pdf` | `292fdded1c02e7f8fa50ec71b743dd7f26f4850962eaa535b19a8c445e3a8c26` |
| `realce.pdf` | `660a5019f2a217040b2396b991f184fcdcc6068a0aa43f0785df30fbae06032e` |
| `recuo.pdf` | `d4ad1c72a72f4b570c9080b4f5f4fa285d01890c49ea1686c994d331ed9b118f` |
| `relevo.pdf` | `d35ea8f98e65a255bca40ea3e93aca4ab48879218cbafc057b99bdfb1e1e48b9` |
| `rodape-nota.pdf` | `ce34443b242641558b321fbaa14d20372eb2ad3e473f1553fb8f80c21aa0bf82` |
| `rodape.pdf` | `70ebe5e51d805b903797506ec1e99c13e58ae87276b4b500a861d03493cd8900` |
| `rotulo-normal.pdf` | `3147b12634594231f5c986748418326cbb44d8bc033c941f3e6ea74dd175424a` |
| `rotulo.pdf` | `980b45534b89ef6628b8b1939846a1c8bfaac1940684a473bb0bfcb68b97b107` |
| `seis-frases.pdf` | `7f110963546ac398c72b772d2f93a202e41083d98336c18ea7c21ffceeecf0c1` |
| `sem-espaco.pdf` | `dd1662c6d4086ae7117c42062ae5b0f7a4a8fce2cde162311f1daa951a317bbf` |
| `sem-rodape.pdf` | `be58b94782f280a167e9c1e7c6fc423be5d050c6de6d42907c05eaac388f5de7` |
| `separador-dois.pdf` | `0654f47b2cac0ad309c5fd662846742e32227720613d25e395f3193e771f34c3` |
| `separador.pdf` | `5cdd4bd0663c879be35101e1929d6c49399911b8221b29098f2d43e59ced3135` |
| `separadores.pdf` | `1dd37c85dcca8b42146931628ec2f2d22ca9571c988fee5695fd8b8267d90199` |
| `tres-trechos.pdf` | `70e2dbfc514c77a5f12ee281b55e3652f0b5e96197cd7a59438361f1fd4f824b` |
| `triplo-justo.pdf` | `4d9c4d03ab774df56779a81418ea555b5578fe8d19494a996d26a6a1c0ff9ee3` |
| `triplo.pdf` | `9a5691b2caffdae0cfa0feec201b8171f3ca5ad65a73290de3c65453dc86f0ff` |
| `um-nome.pdf` | `2318cafa07be30db489ed49beacdc8a55775d9420494d3c1f71a85eb00577fef` |
| `um-radical.pdf` | `bd74cda7d752b34a6238f93e1896109dae9e26b6174162eb3a9317fce7e92c3f` |
| `vizinho.pdf` | `bd46f7de6e8b5792f16c8a4e40dc1ce7f31db676c842a629bc4460cc64cf3c2b` |
