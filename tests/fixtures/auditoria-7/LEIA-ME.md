<!-- Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE) -->
# PDFs da 7ª auditoria externa (16/12/2026, sobre a 1.2.5-rc.5)

Os 130 PDFs de entrada novos da 7ª rodada, cada um com o HTML de origem ao lado, copiados da pasta `entradas/` das
evidências do auditor, que declara todos os documentos sintéticos: só endereços `.test`, impressos pelo Edge a partir
de HTML de teste, sem dado de pessoa. Entre eles: sublinhado no nome (`sublinha-*`), texto claro em faixa escura
(`inverso-*`), rodapé alternado e cabeçalho variável na virada de página (`boletim-*`), prefixo em destaque com letras
espaçadas (`prefixo-*`, `destaque-*`, `sigla-*`), agendas em 12 fontes (`agenda-*`), links e outros.

Usados pelo `tests/e2e_auditoria7.mjs`, com a conferência do `tests/conferir_auditoria7.py`: os endereços vêm do HTML,
e as letras são achadas no PDF original, letra a letra, pelo PyMuPDF.

| Arquivo | SHA-256 (começo) |
|---|---|
| `agenda-arial.pdf` | `40011aee0ede2172…` |
| `agenda-calibri.pdf` | `5f777d662ecc40fc…` |
| `agenda-cambria.pdf` | `fc545aecb7497d1e…` |
| `agenda-courier.pdf` | `81cefa5b108e03fc…` |
| `agenda-estreita.pdf` | `407af049c5ba99fd…` |
| `agenda-georgia.pdf` | `d4fc7825c2acbf0f…` |
| `agenda-gothic.pdf` | `70633b3e537a9538…` |
| `agenda-segoe.pdf` | `ae39bd21021f052b…` |
| `agenda-tahoma.pdf` | `2345daaf9cc24e9b…` |
| `agenda-times.pdf` | `bd56b0548c5a0e33…` |
| `agenda-trebuchet.pdf` | `c0d772a90a00804b…` |
| `agenda-verdana.pdf` | `0583f8a6e7d62157…` |
| `boletim-alternado.pdf` | `25b5bcbb47d6d6f3…` |
| `boletim-cabecalho.pdf` | `92a9bda465bdd53f…` |
| `boletim-capa.pdf` | `3a5794ce6cee4d32…` |
| `boletim-proxima.pdf` | `60e550f5f9f5ee50…` |
| `boletim-sem.pdf` | `acaba802c21102c4…` |
| `boletim-simples.pdf` | `341f1f876786277c…` |
| `boletim-uniforme.pdf` | `8b1b679864af1206…` |
| `contatos.pdf` | `7f8a58ff2f24ffee…` |
| `destaque-arial-22.pdf` | `0977dad4e09d6688…` |
| `destaque-arial-26.pdf` | `6432b770a680f4f6…` |
| `destaque-arial-30.pdf` | `044e98dc23b743a7…` |
| `destaque-georgia-22.pdf` | `5f3cdd98b7658756…` |
| `destaque-georgia-26.pdf` | `49206ccaf789bc62…` |
| `destaque-georgia-30.pdf` | `e4fa08aecd357421…` |
| `destaque-trebuchet-22.pdf` | `56766a04afed682d…` |
| `destaque-trebuchet-26.pdf` | `99edb69751996992…` |
| `destaque-trebuchet-30.pdf` | `d471b458242efaef…` |
| `destaque-verdana-22.pdf` | `b49e43e8f9591f1c…` |
| `destaque-verdana-26.pdf` | `af5c2144602aacca…` |
| `destaque-verdana-30.pdf` | `72227ae327fc84ed…` |
| `inverso-arial.pdf` | `3c8d36d41358ecb9…` |
| `inverso-calibri.pdf` | `dec631c8aa3a9067…` |
| `inverso-trebuchet.pdf` | `8df8478b0af45dd9…` |
| `inverso-verdana.pdf` | `38c9689b9cb3fe14…` |
| `junto-arial.pdf` | `d668c948c676829e…` |
| `junto-calibri.pdf` | `bea0f1a4d2ffe605…` |
| `junto-trebuchet.pdf` | `0a26df950bcc7b7f…` |
| `links-arial.pdf` | `1fbeb25e398dc256…` |
| `links-calibri.pdf` | `2674703e785a3817…` |
| `links-trebuchet.pdf` | `d4ad792546fc9a18…` |
| `links-verdana.pdf` | `9fb3eb7ac7dff682…` |
| `mistas.pdf` | `68657807d26b40fd…` |
| `ponto-arial.pdf` | `f2943598fb6c65a8…` |
| `ponto-calibri.pdf` | `9c0fe0ba4cbde3a0…` |
| `ponto-trebuchet.pdf` | `11f9b10861c81f53…` |
| `prefixo-arial-adm-26.pdf` | `d54da8bc72aed97d…` |
| `prefixo-arial-adm-30.pdf` | `6883d8db0b46018c…` |
| `prefixo-arial-pro-26.pdf` | `98d7382d625930da…` |
| `prefixo-arial-pro-30.pdf` | `bd06008a78a1d028…` |
| `prefixo-arial-rh-26.pdf` | `6434b84468d5094d…` |
| `prefixo-arial-rh-30.pdf` | `944d24f9677564ac…` |
| `prefixo-arial-setor-26.pdf` | `81dab7fd715e67ec…` |
| `prefixo-arial-setor-30.pdf` | `9727de69485b1e3f…` |
| `prefixo-arial-ti-26.pdf` | `6f51fe487b7de134…` |
| `prefixo-arial-ti-30.pdf` | `ab18348ed702bce3…` |
| `prefixo-georgia-adm-26.pdf` | `f77db3ef3862f4f6…` |
| `prefixo-georgia-adm-30.pdf` | `491fdfdf9ef6a5bb…` |
| `prefixo-georgia-pro-26.pdf` | `8f94767a62ba06e8…` |
| `prefixo-georgia-pro-30.pdf` | `217a46dd6b518261…` |
| `prefixo-georgia-rh-26.pdf` | `3117eaaaf4000dc4…` |
| `prefixo-georgia-rh-30.pdf` | `013308712c974ce6…` |
| `prefixo-georgia-setor-26.pdf` | `60a4e2a3feb46de3…` |
| `prefixo-georgia-setor-30.pdf` | `a660ca4934d19752…` |
| `prefixo-georgia-ti-26.pdf` | `3c9c33ac30ac79d8…` |
| `prefixo-georgia-ti-30.pdf` | `aaf6f71f3bbf7cda…` |
| `rotina.pdf` | `3c004da684b1442b…` |
| `setor-retangular.pdf` | `9074b6b853e74892…` |
| `sigla-arial-01.pdf` | `1cccfeaffb5f2750…` |
| `sigla-arial-02.pdf` | `840ba82b4935319d…` |
| `sigla-arial-03.pdf` | `d92f86e1f1c73702…` |
| `sigla-arial-04.pdf` | `0679423dcd495677…` |
| `sigla-arial-05.pdf` | `0e929989b961a91c…` |
| `sigla-arial-06.pdf` | `765825a0b40270a7…` |
| `sigla-arial-07.pdf` | `bf6db6c2f6a159e7…` |
| `sigla-arial-08.pdf` | `b22ea2edd0f5ffa7…` |
| `sigla-arial-09.pdf` | `0099ca343f2cc202…` |
| `sigla-arial-10.pdf` | `46c0b21dcce3ab82…` |
| `sigla-arial-11.pdf` | `a762426f9bfe7c9e…` |
| `sigla-arial-12.pdf` | `4e031cb7840355f0…` |
| `sigla-arial-13.pdf` | `f6e51d014a18e729…` |
| `sigla-arial-14.pdf` | `1ed95381b7090e44…` |
| `sigla-arial-15.pdf` | `b3cef34178254987…` |
| `sigla-arial-16.pdf` | `aacc7aa1d85a0927…` |
| `sigla-arial-17.pdf` | `f3f5f36cefaa91c1…` |
| `sigla-arial-18.pdf` | `07c975fba0b21910…` |
| `sigla-georgia-01.pdf` | `5817ac21a29c25a7…` |
| `sigla-georgia-02.pdf` | `6f051109fcdb7e3c…` |
| `sigla-georgia-03.pdf` | `67c882ea3f83a6e9…` |
| `sigla-georgia-04.pdf` | `4a00f04bf441d843…` |
| `sigla-georgia-05.pdf` | `26bb5e3c652e8b56…` |
| `sigla-georgia-06.pdf` | `e6bf411f4773da6b…` |
| `sigla-georgia-07.pdf` | `93d36643d96b86bd…` |
| `sigla-georgia-08.pdf` | `b644db9f86e8b1b7…` |
| `sigla-georgia-09.pdf` | `b9b5b90b096a1f10…` |
| `sigla-georgia-10.pdf` | `d2e3019f22a66b44…` |
| `sigla-georgia-11.pdf` | `508916c91d79f2c3…` |
| `sigla-georgia-12.pdf` | `4f2cb96a33e9347f…` |
| `sigla-georgia-13.pdf` | `21d88032605f1ed3…` |
| `sigla-georgia-14.pdf` | `e98cb7de5e947c2a…` |
| `sigla-georgia-15.pdf` | `9779afb799b05fff…` |
| `sigla-georgia-16.pdf` | `14f5bc3449b1105c…` |
| `sigla-georgia-17.pdf` | `c43f21217ba5b8ae…` |
| `sigla-georgia-18.pdf` | `f9a0c881e419859b…` |
| `sigla-verdana-01.pdf` | `43062803ce33c03f…` |
| `sigla-verdana-02.pdf` | `01db9a10a75c8aac…` |
| `sigla-verdana-03.pdf` | `da0720b79fbb1943…` |
| `sigla-verdana-04.pdf` | `14b4e7c1eaae3584…` |
| `sigla-verdana-05.pdf` | `a30d813fd85ecb0a…` |
| `sigla-verdana-06.pdf` | `508d38e8245d85bb…` |
| `sigla-verdana-07.pdf` | `95d2e7924b0fe2a9…` |
| `sigla-verdana-08.pdf` | `7982e340d7eb0f34…` |
| `sigla-verdana-09.pdf` | `41d505e69f9e5193…` |
| `sigla-verdana-10.pdf` | `e0ff277c031c2ccf…` |
| `sigla-verdana-11.pdf` | `0c808dfb0bd780dd…` |
| `sigla-verdana-12.pdf` | `cd65b20a35548a7d…` |
| `sigla-verdana-13.pdf` | `26025ad9dac01aa4…` |
| `sigla-verdana-14.pdf` | `763ece1c23c5de86…` |
| `sigla-verdana-15.pdf` | `f420177dc6bdc25d…` |
| `sigla-verdana-16.pdf` | `d2160b666271760c…` |
| `sigla-verdana-17.pdf` | `90f3bb61e7d4f7a6…` |
| `sigla-verdana-18.pdf` | `b4f2e4159c3b747b…` |
| `sublinha-arial.pdf` | `6702d5ff9f1465f8…` |
| `sublinha-calibri.pdf` | `381d6549e802eecb…` |
| `sublinha-trebuchet.pdf` | `ca18d6401de341eb…` |
| `traco-arial.pdf` | `c438a2920dcce24c…` |
| `traco-calibri.pdf` | `3edf9eb2f49a6629…` |
| `traco-trebuchet.pdf` | `248968d30c7e6994…` |
| `unico.pdf` | `0c67306fa57217b0…` |
