<!-- Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE) -->
# Guia de uso do Tarja Livre

O Tarja Livre funciona sem internet e nenhum documento sai do computador. Há três downloads, com o
mesmo programa:

- `Instalar-TarjaLivre-x.y.z.zip` (Windows, cerca de 5 MB): traz o `TarjaLivre-x.y.z.exe`, que abre numa janela
  própria, já com a leitura de PDF digitalizado. Extraia o zip (botão direito, **Extrair tudo**) e abra o `.exe` da
  pasta extraída;
- `TarjaLivre-x.y.z.html` (cerca de 2 MB): abre no navegador, em qualquer sistema;
- `TarjaLivre-OCR-x.y.z.html` (cerca de 8 MB): o mesmo no navegador, também lendo PDF digitalizado.

## 1. Abrir

- Abra o arquivo com dois cliques. No `.exe`, o Windows pode avisar na primeira vez que o editor é desconhecido:
  clique em **Mais informações** e em **Executar assim mesmo**. No `.html`, se o computador perguntar com qual
  programa abrir, escolha o Microsoft Edge, o Google Chrome ou o Mozilla Firefox.
- **Instalar o `.exe`:** na primeira vez, ele pergunta se instala. **Sim** instala só para a sua conta, sem pedir
  administrador: cria o atalho **Tarja Livre** no menu Iniciar e na Área de Trabalho, e o Tarja aparece em
  **Configurações > Aplicativos > Aplicativos instalados**. **Não** só usa agora, sem instalar (para pendrive).
  Abrir uma versão mais nova pergunta se atualiza; as escolhas e o andamento continuam.
- **Desinstalar:** em **Aplicativos instalados**, clique nos três pontos do Tarja Livre e em **Desinstalar**. Ele
  pergunta se apaga também o que guardou (escolhas, lista de nomes e andamento); em computador dividido, escolha **Sim**.
- Clique em **Abrir PDF** ou no cartão **Abra um PDF para começar**, ou arraste os arquivos para a janela. Pode abrir **vários de uma vez** (até 20): cada um
  ganha uma aba em cima da página, com a situação dele: *a conferir*, *conferido* ou *salvo*.
- O painel da direita mostra o número de páginas e o **SHA-256 do original**, um código que identifica aquele
  arquivo. Ele serve para conferir depois de qual documento o PDF tarjado veio.
- PDF com senha, arquivo que não é PDF e PDF com página defeituosa são recusados com um aviso.

## 2. Tarjar

| Ferramenta | Para quê |
|---|---|
| **Mão** | vem escolhida ao abrir: arraste para andar pela página ampliada, sem tarjar nada. Clique numa sugestão para vê-la. Segurar a barra de espaço vira Mão por um momento, com qualquer ferramenta |
| **Tarja** | arraste um retângulo sobre o trecho |
| **Texto** | arraste do começo ao fim do trecho, como quem seleciona texto: a tarja cobre exatamente aquelas letras, uma faixa por linha (só em página com texto) |
| **Página inteira** | cobre a página toda com uma tarja, num clique |
| **Caneta** (fina, média, grossa) | trecho irregular, como uma assinatura |
| **Borracha** | clique numa tarja ou num traço para apagar |
| **Cor** da tarja | preta, cinza-escura, azul-marinho, vinho ou verde-escura. Todas são opacas e cobrem do mesmo jeito: o PDF salvo é refeito como imagem com a tarja por cima. A sugestão aceita sai na cor escolhida. Não há tarja branca: numa página branca, ela esconderia que algo foi tirado |
| **Desfazer** e **Refazer** | também por <kbd>Ctrl</kbd>+<kbd>Z</kbd> e <kbd>Ctrl</kbd>+<kbd>Y</kbd> |
| **−** e **+** | ampliam a página até 300%, para tarjar trecho pequeno |

Use as miniaturas da esquerda, os botões ‹ › ou as setas do teclado para trocar de página.

## 3. Ajuda para achar dados (opcional)

O caminho recomendado é o da seção anterior: você lê a página e marca o que cobrir. A busca abaixo é só uma ajuda
para achar candidatos: use com cautela, porque ela pode errar e deixar dados passarem, e não dispensa olhar cada
página. Em documentos importantes (processos, dados sensíveis, documentos oficiais), faça a tarja à mão e confira
página por página.

1. Marque os tipos de dado: CPF, CNPJ, RG, PIS/NIS, título de eleitor, CNH, e-mail, telefone, CEP e, se quiser,
   número de processo (vem desmarcado). O e-mail não vira sugestão: a procura só avisa, embaixo do resumo, as páginas
   em que achou endereço ("Há endereço de e-mail nas páginas 1, 3: tarje à mão"), e você tarja cada um com a Tarja. O
   aviso pode não citar todas as páginas com e-mail (um endereço partido, numa tabela ou num campo de formulário): confira
   cada página.
2. **Nomes e outros termos:** escreva um por linha (nome do aluno, do servidor, da rua), cole uma lista ou use
   **Importar .txt**. "Só palavra inteira" evita tarjar "Ana" dentro de "Banana"; "Ignorar maiúsculas e acentos"
   acha "JOAO" quando a lista diz "João". A lista também é dado pessoal: ela some ao fechar. Só no
   `.exe` dá para marcar **Guardar a lista neste computador**; a versão HTML não guarda. Se você guardou a lista numa
   versão HTML anterior, a página explica e mostra o botão **Apagar a lista guardada**.
3. Clique em **Procurar dados pessoais**, o botão verde no topo do painel da direita (ou **Procurar em todos os
   arquivos**, com vários abertos). Os tipos de dado e a lista de nomes ficam em **Opções da procura**, que abre e
   fecha logo abaixo dele e diz o que vai ser procurado.
4. As sugestões aparecem com contorno laranja na página e numa lista no painel, com página, tipo e o trecho achado
   (o trecho só aparece na tela; não vai para a folha de conferência). Ao fim da procura, o painel vai até elas, e a
   barra de cima mostra quantas faltam conferir (clique nela para voltar à lista).
5. Veja as sugestões uma por uma: o botão verde **Ver uma por uma**, logo acima da lista, abre cada sugestão
   na página, uma por vez (primeiro as "confira"), com o motivo e os botões **Aceitar** e **Descartar**. Olhe cada uma na página
   antes de aceitar.
6. Também dá para clicar numa sugestão, na lista ou, com a Mão, na página: ela fica destacada e ganha, junto dela, os botões
   **Aceitar** e **Descartar**, que agem só nela. Não há botão para aceitar tudo de uma vez: cada sugestão
   é vista antes de virar tarja. **Aceitar marcadas**, em **Mais opções**, serve para quem já viu cada uma e
   desmarcou as erradas. Com a ferramenta Tarja, o clique numa sugestão aceita
   direto. As marcadas **confira** só entram no **Aceitar marcadas** depois de abertas. O Desfazer devolve as
   sugestões aceitas.

Limites da procura: ela lê o texto do PDF. CPF e CNPJ só são sugeridos com dígito verificador válido; PIS, título
e CNH, pelo formato ou pela palavra logo antes do número. Nomes só se estiverem na lista. **É uma ajuda: confira cada
página com os olhos.**

### PDF digitalizado (versão com OCR)

Na versão com OCR, deixe marcado **Ler páginas digitalizadas (OCR, mais lento)**. As páginas sem texto são lidas no
próprio computador (alguns segundos cada), e o que for achado vira sugestão, inclusive os nomes da lista. A leitura
pode errar letras de digitalização ruim: confira com mais cuidado. Na versão normal, página sem texto só pode ser
tarjada à mão.

### Página com imagem ou desenho

Na procura, o programa desenha cada página sem o texto, também a que não tem sugestão. Se sobrar imagem ou desenho
(logotipo, foto, carimbo, assinatura, texto convertido em curvas ou em blocos, área pintada, faixa, papel timbrado), a
página entra no aviso da procura e todas as sugestões dela saem com **confira**, também as que estão certas, com a
nota "esta página tem imagem ou desenho; o programa pode não ver dados que estejam nela; confira a página inteira".
Essas páginas voltam a contar como não vistas: o "Revisei", e com ele o Salvar, só libera depois que você passar de
novo por cada uma delas, inteira. A borda de tabela, o sublinhado e a linha de assinatura também contam. Página com tabela, linha ou desenho sempre pede conferência, porque o programa não distingue um desenho inofensivo de um dado desenhado.

**Sem OCR, o programa não lê dado que só existe em imagem ou desenho**: procure na página e tarje à mão. Na versão com
OCR, essas páginas também passam pelo OCR sem o texto, e o dado que ele ler no desenho vira sugestão. **O OCR pode não
ler imagem muito clara (cinza bem claro) nem página girada**: o aviso continua, e a conferência da página é sua. Por
isso toda sugestão que o OCR leu numa página digitalizada também sai com **confira**, com a nota "lida pelo OCR, que pode
errar letras ou não ler o dado pequeno, claro ou girado; confira a página inteira". Qualquer imagem na página, mesmo
clara, conta como imagem, e qualquer tinta que não seja texto, mesmo bem clara, conta como desenho.

### Página com texto que o programa não lê direito

A procura lê as letras cirílicas e gregas que se desenham como latinas (Ѕ, І, О, С...) como as latinas, e não liga para
pontuação e espaços nos nomes da lista: "123.456.789-00" acha também "123.456.78900". A página entra no aviso quando o
texto dela tem letra de outra escrita que não a latina (cirílico, grego, cherokee, ideograma; as letras gregas de
fórmula, como α, Δ, μ e Ω, não contam), caracteres sem desenho conhecido, ou letras pintadas que não estão no texto do
PDF (comum quando o PDF tem o mapa de letras da fonte errado e o texto copiado sai como lixo ou some). Ela ganha a nota "o texto desta página tem letras que o programa não lê direito", e as sugestões dela saem com
**confira**. Como na página de desenho, o "Revisei" só libera depois de você passar de novo por ela. Se a fonte do PDF trocar uma letra latina por outra letra latina, ou fizer uma ou duas letras do dado virarem espaço no texto do PDF (o texto copiado sai diferente do que se vê), o programa não percebe: só uma comparação do OCR entre a imagem e o texto descobriria isso.

**A parte automática é só uma ajuda e pode deixar dados passarem: nada dispensa a sua revisão, olhando cada página.** "Nada encontrado" não quer dizer que o documento não tem dados pessoais.

PDF digitalizado que já vem com texto invisível por cima da imagem (o OCR da impressora ou de outro programa, ou
texto transparente, branco, recortado ou embaixo da imagem): a procura usa esse texto, mas ele pode não coincidir com
as letras da imagem. O programa desenha a página com e sem esse texto: se o texto não muda o desenho, ele não
aparece, e a tarja vai para as letras da imagem embaixo dele, que podem ser outra palavra, com o dado desenhado em
outro lugar da página. O texto que aparece, mas com imagem embaixo ou perto, também precisa ter o tamanho e o lugar
das letras da imagem. Por isso cada sugestão dessas aparece na lista com **confira** e uma nota (tarja que foi para
as letras da imagem: veja se são mesmo o dado; tarja que pode ter ficado curta, tarja que pode cobrir letras vizinhas, camada que não coincide com a imagem,
ou letras não achadas). Quando a tarja pode ter ido para outro lugar, a nota diz que o dado pode estar em outro ponto
da página: procure e tarje à mão. Clique em cada uma para ver na página: só depois disso **Aceitar marcadas** a
aceita, e o **Salvar** não passa enquanto houver alguma não vista. **Descartar** também pergunta antes, porque o dado
de uma sugestão descartada continua legível no PDF.

## 4. Texto nas tarjas e carimbo

Em **Texto nas tarjas**, escreva, se quiser, algo como "dado pessoal omitido": vai no meio de cada tarja retangular,
quando couber.

Marque **Pôr carimbo**, edite o texto (o padrão é "Tarjado com o Tarja Livre", que não promete conformidade com a
LGPD) e arraste o carimbo na página. Ele pode ir em todas as páginas ou numa
só, com a data e o SHA-256 do original. Com vários arquivos abertos, o carimbo vale para todos; mudar o carimbo pede
nova conferência dos outros arquivos.

## 5. Conferir e salvar

1. Passe por todas as páginas: cada uma que aparece inteira na tela ganha um visto verde na miniatura. Em cada uma,
   olhe a página inteira e clique em **Conferi esta página** (ou aperte a tecla C), que confirma e vai para a próxima.
   A conferência página por página é obrigatória: sem ela, o Salvar não libera. Se a página mudar depois (uma tarja
   nova, um aceite), ela volta a pedir conferência. A busca automática é só uma ajuda e pode deixar passar dados.
2. Marque **Revisei todas as páginas**. Qualquer mudança depois disso desmarca a caixa, e é preciso conferir de novo.
3. Escolha o formato (PNG, mais nítido, ou JPEG, arquivo menor) e se quer a **folha de conferência** no fim.
4. Clique em **Salvar PDF tarjado**. No Edge, no Chrome e no `.exe`, abre a caixa **Salvar como** para escolher a
   pasta e o nome; nos outros navegadores, o PDF vai para a pasta de downloads. Cancelar a caixa não grava nada.
   Antes de terminar, o programa lê de novo o PDF gerado e só salva se não sobrar
   nenhum caractere de texto nas páginas refeitas; o resultado aparece no painel e na folha. O arquivo sai como
   `documento-tarjado.pdf`, um nome neutro que não repete o do original (na caixa **Salvar como** dá para trocar). Com
   vários arquivos, **Ir para o próximo arquivo** leva ao que falta salvar.
5. Abra o PDF salvo e confira mais uma vez antes de compartilhar.

O PDF salvo tem cada página como imagem: o texto coberto não existe mais no arquivo, mas também não dá para
selecionar nem pesquisar o texto. A folha de conferência registra data, SHA-256 do original, tarjas por página e
tipos procurados, sem mostrar nada do que foi coberto. O SHA-256 do PDF salvo aparece no painel.

**Vários PDFs grandes:** o Tarja mostra uma estimativa só do arquivo que está salvando. Ele não estima o tempo do conjunto
nem tem botão para cancelar a procura ou o salvamento no meio. Abra e salve poucos de cada vez.

## 6. Ícone na barra de tarefas (Windows)

O `.exe` já aparece com o ícone do Tarja: clique nele na barra com o botão direito e escolha **Fixar na barra de
tarefas** (instalado, o atalho do menu Iniciar também tem **Fixar na barra de tarefas**). O `.html`, aberto direto, aparece com o ícone do navegador.

O `Criar-atalho-TarjaLivre.cmd`, que até a 1.2.4 criava um atalho com o ícone do Tarja para o `.html`, saiu a partir
da 1.2.5: o Microsoft Defender passou a acusá-lo por engano. Para ter o ícone do Tarja no Windows, use o `.exe`.

## 7. Se o programa fechar de repente

Se o Tarja fechar no meio do trabalho (falta de energia, computador reiniciado, programa travado), abra de novo o
**mesmo PDF**. No painel da direita aparece a oferta das marcas de antes:

- **Recuperar** traz de volta as tarjas, os traços e as páginas já vistas. Confira as páginas antes de salvar.
- **Descartar** apaga o que estava guardado.

O Tarja guarda só o lugar das marcas, as páginas vistas, os tipos de dado procurados (com quantas sugestões deram e o que foi feito delas,
nunca os termos da lista) e os números das páginas com aviso de e-mail, ligados ao SHA-256 do PDF; nunca o PDF, o nome
dele ou o texto coberto. Isso some ao salvar pelo **Salvar como**, ao descartar e depois de 7 dias. No download comum
e ao fechar o arquivo, continua guardado (o programa não tem como saber se o PDF chegou à pasta): para apagar, use
**Descartar** ao reabrir ou **Apagar tudo** em **Ajustes**. Para não guardar nada, desmarque
**Guardar o andamento** em **Ajustes**, na janela **Ajuda e Sobre**.

**Computador dividido** (sala dos professores, laboratório): não marque **Guardar a lista neste computador** e, ao
terminar, clique em **Apagar tudo o que o Tarja Livre guardou**, em **Ajustes**. Isso apaga as escolhas, a lista
guardada e o andamento; o que está aberto continua na tela.

- **No `.exe`:** salve o PDF e feche o programa. Ao fechar, ele apaga também os arquivos internos onde isso ficava. Se
  ele cair antes, apaga na próxima vez que for aberto. Entre o clique e o fechar, nada mais é guardado.
- **Na versão HTML:** o navegador pode manter restos nos arquivos internos dele até se limpar sozinho.

Um programa de recuperação de arquivos ainda pode achar parte do que foi apagado: em computador dividido, o mais seguro
é não guardar a lista.

## 8. Ajustes e versão nova

Na janela **Ajuda e Sobre**, o botão **Ver se há versão nova** abre a página de versões no navegador, com a versão
instalada ao lado. Ele só abre a página: o programa não procura nada na internet sozinho.


Na janela **Ajuda e Sobre**, dá para desligar os avisos rápidos do rodapé. O formato, os tipos procurados e essa
escolha ficam guardados no navegador; nada do documento é guardado.
