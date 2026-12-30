<!-- Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE) -->
<p align="center"><img src="docs/img/icone.svg" alt="" width="120"></p>

<h1 align="center">Tarja Livre <img src="docs/img/bandeira-brasil.svg" alt="Brasil" title="Feito no Brasil" width="20" height="14"></h1>

<p align="center"><b>Tarjar dados pessoais em PDF de um jeito que a tarja não sai, para quem precisa compartilhar documentos.</b><br>
Você marca o que cobrir, e o programa refaz cada página como imagem. Uma busca ajuda a achar CPF, telefone e
nomes da sua lista e avisa onde há e-mail, mas não substitui olhar cada página. Livre, gratuito e sem internet.</p>

<p align="center">
  <a href="https://github.com/HeraldoAntunes/tarja-livre/releases/latest"><img src="https://img.shields.io/github/v/release/HeraldoAntunes/tarja-livre?label=vers%C3%A3o" alt="Versão"></a>
  <img src="https://img.shields.io/badge/situa%C3%A7%C3%A3o-est%C3%A1vel-2b8a3e" alt="Situação: estável">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licen%C3%A7a-MIT-blue" alt="Licença MIT"></a>
  <a href="https://doi.org/10.5281/zenodo.23725274"><img src="https://zenodo.org/badge/DOI/10.5281/zenodo.23725274.svg" alt="DOI"></a>
  <a href="https://github.com/HeraldoAntunes/tarja-livre/releases"><img src="https://img.shields.io/github/downloads/HeraldoAntunes/tarja-livre/total?label=downloads" alt="Downloads"></a>
  <br>
  <img src="https://img.shields.io/badge/testado%20no-Edge%20%C2%B7%20Windows%2011-0078D6" alt="Testado no Edge e Windows 11">
  <img src="https://img.shields.io/badge/internet-n%C3%A3o%20precisa-2b8a3e" alt="Não precisa de internet">
  <br>
  <img src="https://img.shields.io/badge/feito%20em-JavaScript-f1e05a?logo=javascript&logoColor=black" alt="Feito em JavaScript">
  <a href="https://github.com/HeraldoAntunes/tarja-livre/actions/workflows/testes.yml"><img src="https://github.com/HeraldoAntunes/tarja-livre/actions/workflows/testes.yml/badge.svg" alt="Testes"></a>
  <a href="https://scorecard.dev/viewer/?uri=github.com/HeraldoAntunes/tarja-livre"><img src="https://api.scorecard.dev/projects/github.com/HeraldoAntunes/tarja-livre/badge" alt="OpenSSF Scorecard"></a>
</p>

> [!WARNING]
> **Aviso de segurança: atualize para a 1.2.5.** Dois defeitos de versões anteriores pedem que você confira os PDFs
> tarjados que já compartilhou, **página por página**, comparando com o original:
> - **até a 1.2.4,** a busca automática podia tarjar um e-mail só em parte: olhe as duas pontas de cada e-mail. Na
>   1.2.5 a busca não tarja mais e-mail; ela avisa em que páginas há, e você tarja à mão;
> - **na 1.2.3,** em documentos com páginas muito parecidas (formulários, fichas), uma página podia sair com a imagem e
>   a tarja de outra: veja se cada página é a certa. PDF de uma página só não sofre esse defeito.

<p align="center">
  <a href="https://github.com/HeraldoAntunes/tarja-livre/releases/latest"><b>⬇ Baixar o Tarja Livre</b></a>
  &nbsp;·&nbsp; <a href="docs/GUIA-DE-USO.md">Guia de uso</a>
  &nbsp;·&nbsp; <a href="#programas-livres-">Programas Livres</a>
</p>

<p align="center"><img src="docs/img/capa.png" alt="Tarja Livre: tarjar dados pessoais em PDF, sem internet e sem instalar" width="820"></p>

<p align="center">
  <a href="#qual-arquivo-baixar">Baixar</a> · <a href="#como-usar">Como usar</a> · <a href="#recursos">Recursos</a> ·
  <a href="#perguntas-frequentes">Perguntas</a> · <a href="#programas-livres-">Programas Livres</a>
</p>

Abra o PDF, cubra o CPF, o e-mail, a assinatura ou o que precisar, e salve. Cada página é refeita como imagem já com
as tarjas, então o texto coberto deixa de existir no arquivo novo. O documento nunca sai do seu computador.

## Qual arquivo baixar

Os arquivos abaixo são os da versão mais nova (versão 1.2.5), na [página de versões](https://github.com/HeraldoAntunes/tarja-livre/releases/latest).

| Para quê | Baixar |
|---|---|
| **Windows: janela própria, se instala sozinho, já com OCR** | [**Instalar-TarjaLivre-1.2.5.zip**](https://github.com/HeraldoAntunes/tarja-livre/releases/download/v1.2.5/Instalar-TarjaLivre-1.2.5.zip) (cerca de 5 MB; extraia e abra o `.exe`) |
| Usar em qualquer sistema, sem instalar nada: abre no navegador | [**TarjaLivre-1.2.5.html**](https://github.com/HeraldoAntunes/tarja-livre/releases/download/v1.2.5/TarjaLivre-1.2.5.html) (cerca de 2 MB) |
| Também ler PDF digitalizado (OCR, sem internet) | [TarjaLivre-OCR-1.2.5.html](https://github.com/HeraldoAntunes/tarja-livre/releases/download/v1.2.5/TarjaLivre-OCR-1.2.5.html) (cerca de 8 MB) |
| Conferir se o arquivo é legítimo | `SHA256SUMS.txt`, na mesma [página da versão](https://github.com/HeraldoAntunes/tarja-livre/releases/latest) |

A versão HTML é um arquivo só: baixe, abra com dois cliques e pronto. Dá para levar num pendrive ou guardar na rede da escola.

**O .exe (Windows)** vem dentro do `Instalar-TarjaLivre-<versão>.zip`: extraia o zip e abra o `.exe`. Ele abre numa janela própria, com o ícone do Tarja na barra de tarefas, sem depender do navegador do
dia a dia (programas de banco que se instalam no navegador não entram nele). Na primeira vez, ele pergunta se instala: **Sim** copia o programa para a sua conta (sem pedir administrador), cria o
atalho **Tarja Livre** no menu Iniciar e na Área de Trabalho e põe o Tarja em **Aplicativos instalados**, de onde se
desinstala; **Não** só usa, sem instalar (bom para pendrive). Na primeira vez, o
Windows também pode avisar que o programa é de editor desconhecido, porque ele não tem assinatura de empresa: clique em
**Mais informações** e em **Executar assim mesmo**. Ele usa o Microsoft Edge WebView2, que já vem no Windows 11 e no
Windows 10 atualizado; se faltar, o próprio programa avisa.

**Ícone próprio na barra de tarefas (Windows):** use o `.exe`, que cria o atalho com o ícone do Tarja ao instalar. O
`Criar-atalho-TarjaLivre.cmd` das versões até a 1.2.4 saiu a partir da 1.2.5: o Microsoft Defender passou a acusá-lo
por engano.
Versões anteriores ficam na [página de versões](https://github.com/HeraldoAntunes/tarja-livre/releases).

- **Grátis e livre:** licença [MIT](LICENSE). Use, copie e distribua à vontade, inclusive em escolas e órgãos públicos.
- **Sem internet, sem conta, sem anúncios:** o PDF fica só no seu computador; o Tarja não acessa a rede (no `.exe`, o componente da Microsoft que faz a
  janela pode abrir uma conexão própria, ver [Privacidade](#privacidade)).
- **Versão atual:** a da página de [Releases](https://github.com/HeraldoAntunes/tarja-livre/releases/latest); o que
  mudou em cada versão está nas [novidades](CHANGELOG.md).

> **Aviso:** projeto independente e voluntário, fornecido "no estado em que se encontra", **sem garantia de qualquer
> tipo**. O Tarja Livre ajuda a cobrir dados pessoais, mas não garante anonimização perfeita nem conformidade
> jurídica com a LGPD: revise o PDF salvo antes de compartilhar. As marcas citadas pertencem aos seus donos; o
> Tarja Livre é um projeto independente, sem vínculo com elas.

## Como usar

1. Abra o Tarja: pelo atalho **Tarja Livre** no menu Iniciar (versão instalada, do zip) ou com dois cliques no
   `TarjaLivre-x.y.z.html` (Microsoft Edge, Google Chrome ou Mozilla Firefox atualizados).
2. Clique em **Abrir PDF** ou no cartão do meio, ou arraste o arquivo para a janela. Pode abrir vários de uma vez:
   cada um ganha uma aba. A ferramenta **Mão** vem escolhida: com ela você anda pela página sem tarjar nada.
3. **Marque você o que cobrir.** É o caminho recomendado: leia a página e tarje com a **Tarja** (arraste um
   retângulo), com o **Texto** (arraste do começo ao fim do trecho, como quem seleciona texto), com a **Caneta** ou
   com **Página inteira**.
4. Se quiser ajuda para achar dados, use **Procurar dados pessoais**, no painel da direita (ou **Procurar em todos os
   arquivos**). A busca aponta CPF, CNPJ, RG, PIS/NIS, título de eleitor, CNH, telefone e CEP, e os nomes e
   endereços que você puser na lista **Nomes e outros termos**. O **e-mail** ela não tarja: só avisa as páginas em que
   achou endereço, para você tarjar à mão (ela pode não achar todos: confira cada página). **Use com cautela:** a busca pode errar e deixar dados
   passarem. Dê prioridade à tarja feita por você e, em documentos importantes (processos, dados sensíveis, documentos
   oficiais), faça a tarja à mão e confira página por página. Se usar a busca, abra cada sugestão, veja na página se está certa e aceite uma por uma.
5. Se quiser, ponha o **carimbo** ("Tarjado com o Tarja Livre", com a data e o SHA-256 do original) e um texto dentro das tarjas, como
   "dado pessoal omitido".
6. Confira cada página inteira e confirme com **Conferi esta página** (ou a tecla C): a conferência página por página é
   obrigatória antes de salvar, porque a busca automática é só uma ajuda e pode deixar passar dados. Depois marque
   **Revisei todas as páginas** e clique em **Salvar PDF tarjado**. Antes de
   terminar, o programa lê de novo o PDF gerado e só salva se não sobrar nenhum caractere de texto nas páginas.
7. O arquivo sai como `documento-tarjado.pdf` (nome neutro; na caixa **Salvar como** dá para trocar), com uma folha de
   conferência no fim (opcional). Abra e confira antes de
   compartilhar.

Passo a passo com detalhes no [Guia de uso](docs/GUIA-DE-USO.md).

Para conferir se o arquivo baixado é legítimo, compare o SHA-256 (uma impressão digital do arquivo, que muda se um
só byte mudar) com a linha dele no `SHA256SUMS.txt` da mesma página da versão. Vale para cada arquivo que você baixou,
inclusive o `Instalar-TarjaLivre-x.y.z.zip` (confira o zip antes de extrair). Compare todos os dígitos; se algum for
diferente, não abra o arquivo e baixe de novo da página da versão (troque `x.y.z` pela versão que baixou):
```cmd
certutil -hashfile TarjaLivre-x.y.z.html SHA256
certutil -hashfile Instalar-TarjaLivre-x.y.z.zip SHA256
```

## Como é
| Sugestões de CPF, RG, telefone e CEP, e o aviso da página com e-mail | Tarjado, com o carimbo, em três arquivos abertos |
|---|---|
| ![Declaração de exemplo com as sugestões em laranja sobre CPF, RG, telefone, CEP e o nome da lista, e o aviso de e-mail no painel](docs/img/sugestoes.png) | ![A mesma declaração com as tarjas pretas, a assinatura coberta e o carimbo](docs/img/tarjado.png) |

**O PDF salvo:** cada página é uma imagem, sem o texto que estava embaixo das tarjas.

<p align="center"><img src="docs/img/pdf-salvo.png" alt="Página do PDF salvo, com as tarjas e o carimbo com o SHA-256 do original" width="420"></p>

Todos os documentos das imagens são de exemplo, com dados fictícios.

## Recursos
- **Tarja que não sai:** cada página é refeita como imagem (PNG nítido ou JPEG menor), no tamanho original. Texto,
  comentários, campos de formulário, metadados e JavaScript do original não passam para o arquivo salvo.
- **Busca de apoio** (não substitui a sua leitura): CPF e CNPJ (com dígito verificador, para errar menos), RG, PIS/NIS, título de eleitor, CNH,
  número de processo (NUP), telefone e CEP, também em texto girado, com letras espaçadas e dentro de campos de
  formulário. O e-mail não é tarjado pela busca: ela avisa as páginas em que achou endereço (pode não achar todos), e você tarja à mão.
- **Lista de nomes e outros termos** (nome do aluno, do servidor, da rua): digitada, colada ou importada de .txt, com
  "só palavra inteira" e "ignorar maiúsculas e acentos". A lista é dado pessoal: some ao fechar, a não ser que,
  no `.exe`, você peça para guardar. A versão HTML não guarda a lista.
- **Revisão em lista** das sugestões, com marcar e desmarcar antes de aceitar.
- **PDF digitalizado:** a versão com OCR lê as páginas que são só imagem, no próprio computador, sem internet; cada
  sugestão lida pelo OCR sai com "confira", porque o OCR pode errar ou não ler tudo.
- **Tarja em cinco cores** (preta e quatro escuras, sempre opacas), **seleção de texto com o cursor, página
  inteira, caneta** em três espessuras, borracha, **Mão** para andar pela página,
  Desfazer e Refazer, ampliação até 300%; texto opcional dentro das tarjas.
- **Vários PDFs de uma vez**, cada um na sua aba, com a sua conferência; procura em todos de uma vez.
- **Carimbo** editável e arrastável ("Tarjado com o Tarja Livre"), com a data e o SHA-256 do original.
- **SHA-256** do original e do PDF salvo, para conferir de onde veio cada arquivo.
- **Folha de conferência** no fim do PDF: data, tarjas por página, tipos procurados, quantos termos da lista e quantas
  páginas lidas por OCR, sem mostrar nada do que foi coberto, e o resultado da conferência automática (0 caracteres).
- **Conferência obrigatória, página por página:** cada página é confirmada com "Conferi esta página" antes de salvar;
  a folha de conferência registra isso. A busca automática é uma ajuda declarada: pode deixar passar dados.

## Sistemas

O `.exe` funciona no Windows 10 e 11 (64 bits) e foi testado no Windows 11. O HTML foi testado no Windows 11 com o
Microsoft Edge; como é uma página HTML comum, deve funcionar em Linux, macOS e outros navegadores atualizados (Google
Chrome, Mozilla Firefox), mas isso não foi verificado.

## Perguntas frequentes

**O texto embaixo da tarja some mesmo?** Sim. O PDF salvo é feito só com as imagens das páginas, já com as tarjas
por cima: o texto coberto não está no arquivo. Os testes automáticos conferem isso a cada mudança.

**Por que o PDF salvo não deixa selecionar o texto?** Pelo mesmo motivo: cada página virou imagem. É o preço de a
tarja não sair.

**A procura acha todos os dados pessoais?** Não. Ela acha os números dos tipos marcados, avisa as páginas com e-mail e os nomes e
endereços que você puser na lista; não adivinha nomes que não estão nela. PDF digitalizado (só imagem) só é lido pela
versão com OCR, e o OCR pode errar letras. **Sem OCR, o programa não lê dado que só existe em imagem ou desenho**
(um carimbo, uma assinatura, texto convertido em curvas ou em blocos). Página com tabela, linha ou desenho sempre pede conferência, porque o programa não distingue um desenho inofensivo de um dado desenhado. A página com imagem ou desenho ganha o aviso
"confira a página inteira", precisa ser vista de novo antes do Salvar, e você tarja à mão o que achar. O OCR também pode
não ler imagem muito clara ou página girada. A página com texto em letras de outro alfabeto misturadas ou com o mapa
de letras da fonte quebrado (o texto copiado sai como lixo) também pede conferência. Se a fonte do PDF trocar uma letra latina por outra letra latina, ou fizer uma ou duas letras do dado virarem espaço no texto do PDF (o texto copiado sai diferente do que se vê), o programa não percebe: só uma comparação do OCR entre a imagem e o texto descobriria isso. **A parte automática é só uma ajuda e pode deixar dados passarem: nada dispensa a sua revisão, olhando cada página.** "Nada encontrado" não quer dizer que o documento não tem dados pessoais.

**Qual das duas versões baixar?** A normal (cerca de 2 MB) serve para PDF gerado no computador, que já tem texto. A
com OCR (cerca de 8 MB) também lê PDF digitalizado. As duas funcionam sem internet.

**Posso salvar muitos PDFs grandes de uma vez?** Cada arquivo é conferido e salvo por conta própria. O Tarja mostra o
andamento da página e uma estimativa do arquivo que está salvando, mas não estima o tempo do conjunto nem tem botão para
cancelar a procura ou o salvamento no meio. Com arquivos grandes, abra poucos de cada vez.

## Privacidade

O Tarja Livre não se conecta à internet. A página dele tem uma regra que proíbe o navegador de buscar qualquer coisa
na rede. O documento não sai do seu computador.

O PDF que você abre é lido no próprio navegador. Ao salvar, o Edge, o Chrome e o `.exe` abrem a caixa **Salvar como**
para você escolher a pasta; nos outros navegadores, o PDF tarjado vai como um download comum. Nada passa por servidor.

O OCR, da versão que lê PDF digitalizado, também roda no seu computador. O leitor e os dados do português vão
dentro do próprio arquivo.

O botão **Ver se há versão nova**, na janela **Ajuda e Sobre**, só abre a página de versões numa aba do navegador.
Quem acessa a internet nessa hora é o navegador, não o Tarja.

O navegador guarda neste computador só as suas escolhas: os tipos de dado marcados, o **Formato das páginas**, a
**Folha de conferência no fim** e os avisos. A versão HTML não guarda a lista de nomes e termos. No `.exe`, ela só
fica guardada se você marcar **Guardar a lista neste computador**, e o programa pergunta antes: quem usar o mesmo
usuário do Windows depois vai ver a lista. Quem guardou a lista numa versão HTML anterior vê uma explicação ao abrir a
nova, com o botão **Apagar a lista guardada**.

Para não perder trabalho numa queda (falta de energia, programa fechado de repente), o Tarja guarda neste computador
o **andamento**: só o lugar das tarjas e dos traços, as páginas já vistas, os tipos de dado procurados (com
quantas sugestões deram e o que foi feito delas, nunca os termos da lista) e os números das páginas com aviso de e-mail, ligados ao SHA-256 do
PDF. Não guarda o PDF, o nome dele nem o texto coberto. Ao abrir o mesmo PDF de novo, ele oferece **Recuperar** ou
**Descartar**. O andamento some ao salvar pelo **Salvar como**, ao descartar e depois de 7 dias. No download comum
(quando o navegador não abre a caixa "Salvar como") e ao fechar o arquivo, ele continua guardado, porque o programa não
tem como saber se o PDF chegou à pasta: para apagar, use **Descartar** ao reabrir ou **Apagar tudo** em **Ajustes**. Dá para desligar em **Ajustes**, na
janela **Ajuda e Sobre**; desligar apaga.

**Computador dividido** (sala dos professores, laboratório): não guarde a lista e, ao terminar, use **Apagar tudo o
que o Tarja Livre guardou**, em **Ajustes**. Isso apaga as escolhas, a lista guardada e o andamento.
- **No `.exe`**, ao fechar, o programa apaga também a pasta de arquivos internos onde isso ficava
  (`%LOCALAPPDATA%\br.tarjalivre.app\EBWebView`, só do Tarja). Se ele cair antes, apaga na próxima vez que for aberto.
  Até fechar, nada mais é guardado: salve o PDF antes. Com outra janela do Tarja aberta, a pasta sai quando a última
  fechar.
- **Na versão HTML**, o navegador pode manter restos do andamento e das escolhas (e da lista, se uma versão anterior a
  guardou) nos arquivos internos dele até se limpar sozinho. A página não tem como apagar esses arquivos.

Apagar um arquivo não é limpar o disco: um programa de recuperação de arquivos ainda pode achar parte do que foi
apagado. Por isso, em computador dividido, o mais seguro é não guardar a lista.

**Ao instalar**, o `.exe` grava só na sua conta do Windows (`%LOCALAPPDATA%` é a pasta AppData\Local dentro da sua
pasta de usuário, onde ficam programas e dados da sua conta): o programa em `%LOCALAPPDATA%\Programs\Tarja Livre`, o
atalho no menu Iniciar e na Área de Trabalho e a entrada de **Aplicativos instalados**. O que a página guarda fica em
`%LOCALAPPDATA%\br.tarjalivre.app`. Ao desinstalar, ele pergunta se apaga também essa pasta.

O `.exe` mostra a mesma página dentro de uma janela feita com o Microsoft Edge WebView2, um componente da Microsoft
que já vem no Windows. Além da regra da página, o Tarja proíbe o motor dessa janela de achar qualquer endereço da
internet. Mesmo assim, nos testes, o próprio componente da Microsoft abriu sozinho uma conexão segura (HTTPS) com
servidores da Microsoft depois de aberto o programa (nas medições da 1.2.2, perto dos 5 minutos), por fora dessas regras, como o navegador também faz por conta própria.
O Tarja não usa essa conexão nem tem acesso a ela, e a página onde o PDF é aberto e tarjado continua sem acesso à
rede. Cortar até essa conexão só é possível bloqueando o programa no firewall do Windows. O botão **Ver se há versão
nova** abre a página no seu navegador.

## Segurança

Como relatar uma falha: [SECURITY.md](.github/SECURITY.md). Componentes de terceiros e licenças:
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md); o texto completo das licenças também vai dentro do próprio
programa, na janela **Ajuda e Sobre**.

## Para quem desenvolve

`python scripts/montar.py` gera `dist/Tarja Livre.html` (com `--release`, também os anexos da release). Testes:
`node --test tests/achados.test.mjs tests/montar.test.mjs tests/ficticios.test.mjs` e `node tests/e2e.mjs`,
`node tests/e2e_pdf_teste.mjs`, `node tests/e2e_varios.mjs` e `node tests/e2e_ocr.mjs` (precisam do Microsoft Edge). Visão do código em
[docs/ARQUITETURA.md](docs/ARQUITETURA.md); como contribuir em [CONTRIBUTING.md](.github/CONTRIBUTING.md).

## Como citar

Se usar o Tarja Livre num trabalho, artigo ou material didático, cite a versão usada. Os dados estão em
[CITATION.cff](CITATION.cff); no GitHub, o botão **Cite this repository** gera a referência pronta (APA ou BibTeX).
Cada versão fica arquivada no Zenodo com DOI. O DOI geral, que leva sempre à versão mais recente, é
[10.5281/zenodo.23725274](https://doi.org/10.5281/zenodo.23725274).

## Registro no INPI

Programa de computador registrado no INPI (Instituto Nacional da Propriedade Industrial) sob o nº
**BR 51 2026 012745-9** (registro feito sobre a versão 1.2.3), com o certificado publicado na Revista da Propriedade
Industrial nº 2920, de 22/12/2026. O registro prova a autoria e a data; o programa continua livre, sob a licença MIT.

## Licença

© 2026 Heraldo Antunes. Licença [MIT](LICENSE). Feito com apoio de assistente de programação de IA, usado como
ferramenta sob a direção do autor.

## Programas Livres <img src="docs/img/bandeira-brasil.svg" alt="Brasil" title="Feito no Brasil" width="20" height="14">

Programas gratuitos e de código aberto, feitos por um professor para resolver o próprio dia a dia: dar aula, trabalhar
com cálculos e documentos e cuidar de tarefas pessoais. Cada um funciona sozinho, sem internet e sem conta.

### Para dar aula

<table>
<tr><td width="44"><img src="https://raw.githubusercontent.com/HeraldoAntunes/giz-livre/main/docs/img/icone.png" alt="" width="36"></td><td width="150"><b>Giz&nbsp;Livre</b></td><td width="480">Lousa digital para dar aula com caneta, toque ou mouse</td><td width="150"><a href="https://github.com/HeraldoAntunes/giz-livre">GitHub</a>&nbsp;·&nbsp;<a href="https://github.com/HeraldoAntunes/giz-livre/releases/latest">Baixar</a></td></tr>
<tr><td width="44"><img src="https://raw.githubusercontent.com/HeraldoAntunes/giz-na-tela/main/docs/img/icone.png" alt="" width="36"></td><td width="150"><b>Giz&nbsp;na&nbsp;Tela</b></td><td width="480">Escrever por cima de qualquer programa aberto no computador</td><td width="150"><a href="https://github.com/HeraldoAntunes/giz-na-tela">GitHub</a>&nbsp;·&nbsp;<a href="https://github.com/HeraldoAntunes/giz-na-tela/releases/latest">Baixar</a></td></tr>
</table>

### Para engenharia e cálculo

<table>
<tr><td width="44"><img src="https://raw.githubusercontent.com/HeraldoAntunes/mc-livre/main/docs/img/icone.png" alt="" width="36"></td><td width="150"><b>MC&nbsp;Livre</b></td><td width="480">Folha de cálculo de engenharia: fórmulas com unidades, matrizes, gráficos e memorial em PDF</td><td width="150"><a href="https://github.com/HeraldoAntunes/mc-livre">GitHub</a>&nbsp;·&nbsp;<a href="https://github.com/HeraldoAntunes/mc-livre/releases">Testar</a></td></tr>
<tr><td width="44"><img src="https://raw.githubusercontent.com/HeraldoAntunes/bancada-livre/main/src/assets/icone.svg" alt="" width="36"></td><td width="150"><b>Bancada&nbsp;Livre</b></td><td width="480">Simulador de lógica digital: portas, CIs 74xx, flip-flops e tabela-verdade</td><td width="150"><a href="https://github.com/HeraldoAntunes/bancada-livre">GitHub</a>&nbsp;·&nbsp;<a href="https://github.com/HeraldoAntunes/bancada-livre/releases/latest">Baixar</a></td></tr>
</table>

### Utilidades

<table>
<tr><td width="44"><img src="https://raw.githubusercontent.com/HeraldoAntunes/tarja-livre/main/docs/img/icone.svg" alt="" width="36"></td><td width="150"><b>Tarja&nbsp;Livre</b></td><td width="480"><b>Tarjar dados pessoais em PDF, de um jeito que a tarja não sai · você está aqui</b></td><td width="150"><a href="https://github.com/HeraldoAntunes/tarja-livre">GitHub</a>&nbsp;·&nbsp;<a href="https://github.com/HeraldoAntunes/tarja-livre/releases/latest">Baixar</a></td></tr>
<tr><td width="44"><img src="https://raw.githubusercontent.com/HeraldoAntunes/amplia/main/docs/img/icone.png" alt="" width="36"></td><td width="150"><b>Amplia</b></td><td width="480">Ampliar imagens em pôsteres para imprimir em folhas A4</td><td width="150"><a href="https://github.com/HeraldoAntunes/amplia">GitHub</a>&nbsp;·&nbsp;<a href="https://github.com/HeraldoAntunes/amplia/releases">Testar</a></td></tr>
</table>
