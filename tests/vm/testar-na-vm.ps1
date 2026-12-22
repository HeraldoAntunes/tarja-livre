# Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
# SPDX-FileCopyrightText: 2026 Heraldo Antunes
# SPDX-License-Identifier: MIT
# Bateria com janela da candidata, DENTRO da VM de testes (guia VM-WINDOWS.md; modelo: roteiro da Bancada 2.1.2).
# Roda no Windows PowerShell 5.1 do convidado, pelo executar-na-vm.ps1. Lê \\VBOXSVR\entrada\tarja\<rodada> e grava
# em \\VBOXSVR\resultados\tarja\<rodada>. Abre janelas só no convidado. Sai com 1 se algo falhar.
#   e2e    os e2e de -Testes (padrão: tests/e2e.mjs) dentro do exe (TARJA_EXE), com o node.exe portátil da rodada
#   a      A1 a A4: a versão anterior instalada, a nova por cima (respondendo Sim na pergunta), Aplicativos
#          instalados, desinstalar
#   c4     conexões: 5 aberturas de 10 min no perfil normal da conta do convidado (tests/conexoes_repetidas.ps1)
#   offline  abre e procura com o cabo da VM desligado (o cabo é desligado no host antes; aqui só confere e mede)
#   arrastar  arrasto de verdade do Windows (OLE, como o do Explorador) de um PDF para a janela do exe (1.2.3-rc.9)
#   apagar  "Apagar tudo" no programa INSTALADO, no perfil normal da conta do convidado: restos apagados ao fechar e, com
#          queda no meio, na abertura seguinte; só a pasta do perfil do Tarja (terceira auditoria, achado 04)
#   caminho  o caminho inteiro no programa instalado (condição da 11ª auditoria): a anterior instalada com lista guardada,
#          atualização pela pergunta, "Apagar tudo", varredura da pasta de verdade, desinstalação, atalhos e registro
# Uso: testar-na-vm.ps1 -Rodada <rodada> -Fase e2e|a|c4|offline|arrastar|abertura|apagar|caminho -Versao 1.2.2 -Anterior 1.2.1 [-Testes e2e,e2e_confira]
param([string]$Rodada = 'rc1-122', [ValidateSet('e2e', 'a', 'c4', 'offline', 'arrastar', 'abertura', 'apagar', 'caminho')][string]$Fase = 'e2e',
      [string]$Versao = '1.2.2', [string]$Anterior = '1.2.1', [string]$Testes = 'e2e')
$ErrorActionPreference = 'Stop'
if ((Get-CimInstance Win32_ComputerSystem).Model -ne 'VirtualBox') { throw 'Teste permitido somente dentro da VM VirtualBox.' }

$entrada = "\\VBOXSVR\entrada\tarja\$Rodada"
$saida = "\\VBOXSVR\resultados\tarja\$Rodada\$Fase"
$base = "C:\TestesProgramas\Tarja-$Rodada-$Fase"
New-Item -ItemType Directory -Force $saida | Out-Null
if (Test-Path $base) { Remove-Item -Recurse -Force $base }
New-Item -ItemType Directory -Force $base | Out-Null
$linhas = New-Object System.Collections.Generic.List[string]
$script:falhas = 0
function anotar([string]$teste, [bool]$ok, [string]$detalhe) {
  $linhas.Add("| $teste | $(if ($ok) { 'passou' } else { '**falhou**' }) | $detalhe |")
  Write-Output "${teste}: $(if ($ok) { 'passou' } else { 'FALHOU' }) ($detalhe)"
  if (-not $ok) { $script:falhas++ }
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
function exeDoZip([string]$v) {
  $d = Join-Path $base "v$v"; New-Item -ItemType Directory -Force $d | Out-Null
  [IO.Compression.ZipFile]::ExtractToDirectory((Join-Path $entrada "Instalar-TarjaLivre-$v.zip"), $d)
  Join-Path $d "TarjaLivre-$v.exe"
}
$exe = exeDoZip $Versao
$hashes = @("$((Get-FileHash $exe).Hash)  TarjaLivre-$Versao.exe")

Add-Type -Namespace TV -Name U -MemberDefinition @'
[DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern System.IntPtr FindWindowEx(System.IntPtr p, System.IntPtr a, string c, string t);
[DllImport("user32.dll")] public static extern System.IntPtr PostMessage(System.IntPtr h, uint m, System.IntPtr w, System.IntPtr l);
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(System.IntPtr h, out uint pid);
[DllImport("user32.dll")] public static extern bool SetForegroundWindow(System.IntPtr h);
[DllImport("user32.dll")] public static extern bool GetWindowRect(System.IntPtr h, int[] r);
'@
# caixa de mensagem do processo: responde pelo código do botão (IDYES = 6, IDNO = 7), sem depender do texto
function responder([int]$processo, [int]$botao) {
  $h = [IntPtr]::Zero
  # [NullString]::Value: o $null do PowerShell vira texto vazio na chamada e só acharia caixa sem título (PC, 02/11/2026)
  while (($h = [TV.U]::FindWindowEx([IntPtr]::Zero, $h, '#32770', [NullString]::Value)) -ne [IntPtr]::Zero) {
    $dono = 0; [void][TV.U]::GetWindowThreadProcessId($h, [ref]$dono)
    if ($dono -eq $processo) { [void][TV.U]::PostMessage($h, 0x111, [IntPtr]$botao, [IntPtr]::Zero); return $true }
  }
  $false
}
function janela($p, [int]$segundos = 40) {
  for ($i = 0; $i -lt $segundos * 2 -and -not $p.HasExited; $i++) { $p.Refresh(); if ($p.MainWindowTitle -eq 'Tarja Livre') { return $true }; Start-Sleep -Milliseconds 500 }
  $false
}
# uma expressão na página do exe, pelo protocolo de depuração (modelo: roteiro da Bancada)
function pagina([int]$porta, [string]$expr) {
  $alvos = Invoke-RestMethod "http://127.0.0.1:$porta/json" -TimeoutSec 5
  $pg = @($alvos | Where-Object { $_.type -eq 'page' })[0]
  if (-not $pg) { throw 'a página do Tarja não apareceu' }
  $ws = New-Object System.Net.WebSockets.ClientWebSocket
  $ct = [Threading.CancellationToken]::None
  $ws.ConnectAsync([Uri]$pg.webSocketDebuggerUrl, $ct).Wait()
  $msg = @{ id = 1; method = 'Runtime.evaluate'; params = @{ expression = $expr; awaitPromise = $true; returnByValue = $true } } | ConvertTo-Json -Depth 5 -Compress
  $b = [Text.Encoding]::UTF8.GetBytes($msg)
  $ws.SendAsync((New-Object 'ArraySegment[byte]' (,$b)), [Net.WebSockets.WebSocketMessageType]::Text, $true, $ct).Wait()
  $buf = New-Object byte[] 1048576; $ms = New-Object IO.MemoryStream
  do { $r = $ws.ReceiveAsync((New-Object 'ArraySegment[byte]' (,$buf)), $ct).Result; $ms.Write($buf, 0, $r.Count) } while (-not $r.EndOfMessage)
  $ws.Dispose()
  $resp = [Text.Encoding]::UTF8.GetString($ms.ToArray()) | ConvertFrom-Json
  if ($resp.result.exceptionDetails) { throw "$($resp.result.exceptionDetails.text)" }
  $resp.result.result.value
}
function doPerfil([string]$trecho) { @(Get-CimInstance Win32_Process -Filter "Name='msedgewebview2.exe'" | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($trecho) }) }
$abertos = @()

try {
  switch ($Fase) {
    'abertura' {
      # a tela de abertura com janela, nos dois temas do Windows, na escala da sessão (padrão dos Programas Livres):
      # abre o exe com perfil próprio, fotografa a janela da abertura assim que ela aparece e fecha só o que abriu.
      # O tema do convidado volta ao que era no fim, mesmo com erro. Trocar a escala pede sair da sessão: fica de fora.
      Add-Type -AssemblyName System.Drawing
      Add-Type -Namespace TV -Name A -MemberDefinition @'
[DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern System.IntPtr FindWindow(string c, string t);
[DllImport("user32.dll")] public static extern bool GetWindowRect(System.IntPtr h, int[] r);
[DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
[DllImport("user32.dll")] public static extern uint GetDpiForWindow(System.IntPtr h);
'@
      [void][TV.A]::SetProcessDPIAware()
      $chave = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize'
      $antes = (Get-ItemProperty $chave -Name AppsUseLightTheme -ErrorAction SilentlyContinue).AppsUseLightTheme
      try {
        foreach ($tema in @(@('claro', 1), @('escuro', 0))) {
          Set-ItemProperty $chave -Name AppsUseLightTheme -Value $tema[1] -Type DWord
          $perfil = Join-Path $base "perfil-abertura-$($tema[0])"
          $env:WEBVIEW2_USER_DATA_FOLDER = $perfil
          $p = Start-Process $exe -ArgumentList '--sem-instalar' -PassThru
          $abertos += $p.Id
          $h = [IntPtr]::Zero
          for ($i = 0; $i -lt 400 -and $h -eq [IntPtr]::Zero; $i++) { Start-Sleep -Milliseconds 20; $h = [TV.A]::FindWindow('TarjaLivreAbertura', [NullString]::Value) }
          $detalhe = 'a janela da abertura não apareceu'
          if ($h -ne [IntPtr]::Zero) {
            Start-Sleep -Milliseconds 250
            $r = New-Object int[] 4; [void][TV.A]::GetWindowRect($h, $r)
            $bmp = New-Object Drawing.Bitmap ($r[2] - $r[0]), ($r[3] - $r[1])
            $g = [Drawing.Graphics]::FromImage($bmp); $g.CopyFromScreen($r[0], $r[1], 0, 0, $bmp.Size); $g.Dispose()
            $png = Join-Path $saida "abertura-$($tema[0]).png"; $bmp.Save($png, [Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
            $detalhe = "$($r[2] - $r[0]) x $($r[3] - $r[1]) px, $([TV.A]::GetDpiForWindow($h)) dpi; print em abertura-$($tema[0]).png"
          }
          anotar "Abertura no tema $($tema[0])" ($h -ne [IntPtr]::Zero) $detalhe
          Start-Sleep -Seconds 3
          Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
          Start-Sleep -Seconds 1
          doPerfil $perfil | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
          Remove-Item Env:WEBVIEW2_USER_DATA_FOLDER
        }
      } finally {
        if ($null -ne $antes) { Set-ItemProperty $chave -Name AppsUseLightTheme -Value $antes -Type DWord }
        else { Remove-ItemProperty $chave -Name AppsUseLightTheme -ErrorAction SilentlyContinue }
      }
    }
    'e2e' {
      # os e2e da lista (-Testes), com o node.exe portátil copiado para a rodada (o convidado não tem Node)
      $copia = Join-Path $base 'rodada'; Copy-Item -Recurse (Join-Path $entrada 'teste') $copia
      $env:TARJA_EXE = $exe
      # PDFs de entrada gerados no host (o convidado não tem Python): o e2e_auditoria3 usa e deixa a conferência para o host
      if (Test-Path (Join-Path $copia 'pdfs')) { $env:TARJA_PDFS = Join-Path $copia 'pdfs' }
      foreach ($t in $Testes.Split(',')) {
        $log = Join-Path $saida "$t.log"
        $p = Start-Process (Join-Path $copia 'ferramentas-teste\node.exe') -ArgumentList "`"$(Join-Path $copia "tests\$t.mjs")`"", "`"$(Join-Path $saida "capturas-$t")`"" `
          -RedirectStandardOutput $log -RedirectStandardError "$log.err" -PassThru -Wait -NoNewWindow
        $fim = (Get-Content $log -ErrorAction SilentlyContinue | Select-Object -Last 3) -join ' '
        anotar "$t dentro do exe" ($p.ExitCode -eq 0) "saída $($p.ExitCode): $fim"
      }
      Remove-Item Env:TARJA_EXE, Env:TARJA_PDFS -ErrorAction SilentlyContinue
    }
    'a' {
      # A1-A4 na conta do convidado (descartável): a anterior instalada, a nova por cima pela pergunta, desinstalar
      $chave = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\TarjaLivre'
      $app = "$env:LOCALAPPDATA\Programs\Tarja Livre"
      $instalado = "$app\TarjaLivre.exe"
      $velho = exeDoZip $Anterior
      $u = Start-Process $velho -ArgumentList '--instalar' -PassThru -Wait
      $v0 = (Get-ItemProperty $chave -ErrorAction SilentlyContinue).DisplayVersion
      anotar "A0: a $Anterior instalada (--instalar)" ($u.ExitCode -eq 0 -and $v0 -eq $Anterior -and (Test-Path $instalado)) "código $($u.ExitCode); DisplayVersion $v0"
      # A1: a nova, aberta de fora da pasta de instalação, pergunta se atualiza; Sim troca o exe e abre a janela
      $p = Start-Process $exe -PassThru; $abertos += $p.Id
      $respondeu = $false; for ($i = 0; $i -lt 60 -and -not $respondeu; $i++) { Start-Sleep -Milliseconds 500; $respondeu = responder $p.Id 6 }
      Start-Sleep 8
      $novo = Get-Process -Name TarjaLivre -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $instalado } | Select-Object -First 1
      if ($novo) { $abertos += $novo.Id }
      $abriu = $novo -and (janela $novo)
      $mesmo = (Test-Path $instalado) -and ((Get-FileHash $instalado).Hash -eq (Get-FileHash $exe).Hash)
      $v1 = (Get-ItemProperty $chave -ErrorAction SilentlyContinue).DisplayVersion
      anotar "A1: a $Versao por cima da $Anterior, pela pergunta (Sim)" ($respondeu -and $mesmo -and $abriu) "pergunta respondida: $respondeu; exe instalado = o novo: $mesmo; janela: $abriu"
      if ($novo) { Stop-Process -Id $novo.Id -Force -ErrorAction SilentlyContinue; Start-Sleep 3 }
      # A2: "Ver versão nova" só abre a página de versões no navegador (o programa não usa rede); clique pela página,
      # com o protocolo de depuração do WebView2 (o convidado não tem Node)
      $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--remote-debugging-port=9334'
      $p = Start-Process $instalado -PassThru; $abertos += $p.Id
      Remove-Item Env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS
      $clicou = $false
      for ($i = 0; $i -lt 60 -and -not $clicou; $i++) {
        Start-Sleep -Milliseconds 500
        try { $clicou = (pagina 9334 "document.getElementById('verVersaoNova') ? (document.getElementById('verVersaoNova').click(), true) : false") -eq $true } catch {}
      }
      Start-Sleep 5
      $navegador = @(Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -and $_.CommandLine -like '*github.com/HeraldoAntunes/tarja-livre*' })
      anotar 'A2: "Ver versão nova" abre a página de versões no navegador' ($clicou -and $navegador.Count -gt 0) "clique: $clicou; processos com o endereço: $($navegador.Count)"
      $navegador | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
      Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue; Start-Sleep 3
      anotar "A3: Aplicativos instalados mostra $Versao" ($v1 -eq $Versao) "DisplayVersion: $v1"
      $u = Start-Process $instalado -ArgumentList '--desinstalar', '--silencioso' -PassThru -Wait; Start-Sleep 3
      $atalhos = @("$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Tarja Livre.lnk", "$env:USERPROFILE\Desktop\Tarja Livre.lnk") | Where-Object { Test-Path $_ }
      $restam = @(Get-Process -Name TarjaLivre -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $instalado })
      anotar 'A4: desinstalar (--desinstalar --silencioso)' ($u.ExitCode -eq 0 -and -not (Test-Path $app) -and -not (Test-Path $chave) -and -not $atalhos -and -not $restam) "código $($u.ExitCode); pasta: $(Test-Path $app); chave: $(Test-Path $chave); atalhos: $($atalhos.Count); processos: $($restam.Count)"
    }
    'apagar' {
      $app = "$env:LOCALAPPDATA\Programs\Tarja Livre"; $instalado = "$app\TarjaLivre.exe"
      $dados = "$env:LOCALAPPDATA\br.tarjalivre.app"; $eb = "$dados\EBWebView"; $marca = "$dados\apagar-tudo.pendente"
      $vizinho = "$env:LOCALAPPDATA\br.vizinho-teste-tarja\EBWebView"
      # a conta do convidado é descartável: começa sem nada do Tarja
      if (Test-Path $dados) { Remove-Item -Recurse -Force $dados }
      New-Item -ItemType Directory -Force $vizinho | Out-Null; Set-Content "$vizinho\fica.txt" 'Zebedeu'
      $u = Start-Process $exe -ArgumentList '--instalar' -PassThru -Wait
      anotar 'P0: instalar' ($u.ExitCode -eq 0 -and (Test-Path $instalado)) "código $($u.ExitCode)"
      # arquivos da pasta com o nome da lista (UTF-8 ou UTF-16); os presos pelo programa aberto ficam de fora
      function rastros {
        @(Get-ChildItem $dados -Recurse -File -Force -ErrorAction SilentlyContinue | Where-Object {
          try { $b = [IO.File]::ReadAllBytes($_.FullName) } catch { return $false }
          $t = [Text.Encoding]::GetEncoding(28591).GetString($b)
          $t.Contains('Zebedeu') -or $t.Contains((('Zebedeu'.ToCharArray() | ForEach-Object { "$_`0" }) -join ''))
        }).Count
      }
      function abrirTarja {
        $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--remote-debugging-port=9337'
        $q = Start-Process $instalado -PassThru
        Remove-Item Env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS
        for ($i = 0; $i -lt 120; $i++) {
          Start-Sleep -Milliseconds 500
          try { if ((pagina 9337 'window.__tarjaPintou === true') -eq $true) { return $q } } catch {}
        }
        throw 'o Tarja instalado não abriu'
      }
      function fecharTarja($q) {
        [void](janela $q); [void]$q.CloseMainWindow()
        [void]$q.WaitForExit(40000); $q.HasExited
      }
      $guardar = "window.confirm = () => true; (() => { const t = document.getElementById('termos'); t.value = 'Fulano de Teste Zebedeu'; t.dispatchEvent(new Event('input')); document.getElementById('termoGuardar').click(); return !!localStorage.getItem('tarja-livre.termos'); })()"
      $apagar = "window.confirm = () => true; document.getElementById('btApagarTudo').click(); new Promise((r) => setTimeout(() => r(document.getElementById('aviso').textContent), 4000))"
      $lista = "document.getElementById('termos').value"
      # controle: guardada e fechada sem Apagar tudo, fica e volta
      $p = abrirTarja; $abertos += $p.Id
      $ok = pagina 9337 $guardar; Start-Sleep 8
      $fechou = fecharTarja $p; Start-Sleep 3
      $r = rastros
      anotar 'P1: controle, sem Apagar tudo a lista fica no perfil' ($ok -eq $true -and $fechou -and $r -gt 0) "guardou: $ok; fechou: $fechou; arquivos com o nome: $r"
      $p = abrirTarja; $abertos += $p.Id
      $volta = pagina 9337 $lista
      $aviso = pagina 9337 $apagar
      $tem = Test-Path $marca
      $fechou = fecharTarja $p
      $r = rastros
      anotar 'P2: Apagar tudo e fechar apaga os restos' ($volta -match 'Zebedeu' -and $tem -and $fechou -and -not (Test-Path $eb) -and -not (Test-Path $marca) -and $r -eq 0) "lista voltou antes: $($volta -match 'Zebedeu'); marca: $tem; fechou: $fechou; perfil existe: $(Test-Path $eb); marca existe: $(Test-Path $marca); arquivos com o nome: $r; aviso: $aviso"
      # queda no meio: só o exe é morto; o motor fica como ficaria numa queda de verdade
      $p = abrirTarja; $abertos += $p.Id
      $ok = pagina 9337 $guardar; Start-Sleep 8
      $aviso = pagina 9337 $apagar
      Stop-Process -Id $p.Id -Force; Start-Sleep 2
      $antes = (Test-Path $marca) -and (Test-Path $eb)
      $p = abrirTarja; $abertos += $p.Id
      $marcaDepois = Test-Path $marca
      $vazia = pagina 9337 "$lista + '|' + document.getElementById('guardarAndamento').disabled"
      $fechou = fecharTarja $p; Start-Sleep 3
      $r = rastros
      anotar 'P3: queda depois do Apagar tudo, a abertura seguinte apaga' ($ok -eq $true -and $antes -and -not $marcaDepois -and $vazia -eq '|false' -and $fechou -and $r -eq 0) "guardou: $ok; marca e perfil depois da queda: $antes; marca depois de abrir: $marcaDepois; lista|opção desligada: $vazia; arquivos com o nome: $r"
      anotar 'P4: a pasta vizinha não foi tocada' ((Get-Content "$vizinho\fica.txt") -eq 'Zebedeu') $vizinho
      if (Test-Path "$dados\janelas.log") { Copy-Item "$dados\janelas.log" $saida }
      $u = Start-Process $instalado -ArgumentList '--desinstalar', '--silencioso' -PassThru -Wait
      Remove-Item -Recurse -Force (Split-Path $vizinho), $dados -ErrorAction SilentlyContinue
    }
    'caminho' {
      $chave = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\TarjaLivre'
      $app = "$env:LOCALAPPDATA\Programs\Tarja Livre"; $instalado = "$app\TarjaLivre.exe"
      $dados = "$env:LOCALAPPDATA\br.tarjalivre.app"; $eb = "$dados\EBWebView"; $marca = "$dados\apagar-tudo.pendente"
      $atalhos = @("$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Tarja Livre.lnk", "$env:USERPROFILE\Desktop\Tarja Livre.lnk")
      $vizinho = "$env:LOCALAPPDATA\br.vizinho-teste-tarja\EBWebView"
      if (Test-Path $dados) { Remove-Item -Recurse -Force $dados }
      New-Item -ItemType Directory -Force $vizinho | Out-Null; Set-Content "$vizinho\fica.txt" 'Zebedeu'
      $rastros = {
        @(Get-ChildItem $dados -Recurse -File -Force -ErrorAction SilentlyContinue | Where-Object {
          try { $b = [IO.File]::ReadAllBytes($_.FullName) } catch { return $false }
          $t = [Text.Encoding]::GetEncoding(28591).GetString($b)
          $t.Contains('Zebedeu') -or $t.Contains((('Zebedeu'.ToCharArray() | ForEach-Object { "$_`0" }) -join ''))
        }).Count
      }
      $destino = { param($l) if (Test-Path $l) { (New-Object -ComObject WScript.Shell).CreateShortcut($l).TargetPath } else { '(não existe)' } }
      # espera a página do Tarja aberto com a porta de depuração; devolve a versão que ela mostra
      $esperar = { for ($i = 0; $i -lt 120; $i++) { Start-Sleep -Milliseconds 500; try { $v = pagina 9338 "document.readyState === 'complete' && document.getElementById('versaoInstalada') ? document.getElementById('versaoInstalada').textContent : ''"; if ($v) { return $v } } catch {} }; '' }
      $fechar = { param($q) [void](janela $q); [void]$q.CloseMainWindow(); [void]$q.WaitForExit(40000); $q.HasExited }
      # 1. a anterior instalada, com a lista guardada pela pessoa
      $velho = exeDoZip $Anterior
      $u = Start-Process $velho -ArgumentList '--instalar' -PassThru -Wait
      $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--remote-debugging-port=9338'
      $p = Start-Process $instalado -PassThru; $abertos += $p.Id
      $v = & $esperar
      $ok = pagina 9338 "window.confirm = () => true; (() => { const t = document.getElementById('termos'); t.value = 'Fulano de Teste Zebedeu'; t.dispatchEvent(new Event('input')); document.getElementById('termoGuardar').click(); return !!localStorage.getItem('tarja-livre.termos'); })()"
      Start-Sleep 8
      $fechou = & $fechar $p; Start-Sleep 3
      $r = & $rastros
      anotar "K1: a $Anterior instalada guarda a lista" ($u.ExitCode -eq 0 -and $v -eq $Anterior -and $ok -eq $true -and $fechou -and $r -gt 0) "versão na tela: $v; guardou: $ok; fechou: $fechou; arquivos com o nome: $r"
      # 2. a nova por cima, pela pergunta (Sim): a lista guardada continua
      $n = Start-Process $exe -PassThru; $abertos += $n.Id
      $respondeu = $false; for ($i = 0; $i -lt 60 -and -not $respondeu; $i++) { Start-Sleep -Milliseconds 500; $respondeu = responder $n.Id 6 }
      $v = & $esperar
      $p = Get-Process -Name TarjaLivre -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $instalado } | Select-Object -First 1
      if ($p) { $abertos += $p.Id }
      $lista = pagina 9338 "document.getElementById('termos').value + '|' + document.getElementById('termoGuardar').checked"
      $reg = Get-ItemProperty $chave -ErrorAction SilentlyContinue
      $mesmo = (Get-FileHash $instalado).Hash -eq (Get-FileHash $exe).Hash
      $alvos = @($atalhos | ForEach-Object { & $destino $_ })
      anotar "K2: atualizar para a $Versao pela pergunta" ($respondeu -and $v -eq $Versao -and $mesmo -and $lista -eq 'Fulano de Teste Zebedeu|True') "respondeu: $respondeu; versão na tela: $v; exe instalado = o novo: $mesmo; lista|guardar: $lista"
      anotar 'K3: registro e atalhos depois de atualizar' ($reg.DisplayVersion -eq $Versao -and "$($reg.UninstallString)".Contains($instalado) -and @($alvos | Where-Object { $_ -ne $instalado }).Count -eq 0) "DisplayVersion: $($reg.DisplayVersion); UninstallString: $($reg.UninstallString); atalhos apontam para: $($alvos -join ' ; ')"
      # 3. Apagar tudo e fechar: nada da lista na pasta de verdade
      $aviso = pagina 9338 "window.confirm = () => true; document.getElementById('btApagarTudo').click(); new Promise((r) => setTimeout(() => r(document.getElementById('aviso').textContent), 4000))"
      $tem = Test-Path $marca
      $ini = Get-Date; $fechou = & $fechar $p; $seg = [int]((Get-Date) - $ini).TotalSeconds
      $r = & $rastros
      anotar 'K4: Apagar tudo e fechar, na pasta de verdade' ($tem -and $fechou -and -not (Test-Path $eb) -and -not (Test-Path $marca) -and $r -eq 0) "marca: $tem; fechou: $fechou em $seg s; perfil existe: $(Test-Path $eb); arquivos com o nome: $r; aviso: $aviso"
      # 4. reabre: a lista não volta, e as opções valem de novo
      $p = Start-Process $instalado -PassThru; $abertos += $p.Id
      $v = & $esperar
      $lista = pagina 9338 "document.getElementById('termos').value + '|' + document.getElementById('termoGuardar').checked + '|' + document.getElementById('guardarAndamento').disabled"
      $fechou = & $fechar $p; Start-Sleep 2
      Remove-Item Env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS -ErrorAction SilentlyContinue
      anotar 'K5: reabrir depois de apagar' ($v -eq $Versao -and $lista -eq '|false|false' -and $fechou -and (& $rastros) -eq 0) "lista|guardar|andamento desligado: $lista; fechou: $fechou"
      # 5. desinstalar pela janela: Cancelar não remove; Não remove e deixa os dados; de novo instalado, Sim apaga também
      $desinstalar = { param([int]$botao)
        $d = Start-Process $instalado -ArgumentList '--desinstalar' -PassThru
        $script:respondeuD = $false; for ($i = 0; $i -lt 60 -and -not $script:respondeuD; $i++) { Start-Sleep -Milliseconds 500; $script:respondeuD = responder $d.Id $botao }
        # a mensagem do fim tem só o OK, e nas caixas de um botão só o Windows dá a ele o código 2
        for ($i = 0; $i -lt 60 -and -not $d.HasExited; $i++) { Start-Sleep -Milliseconds 500; [void](responder $d.Id 2) }
        $d.HasExited }
      $estado = { "exe: $(Test-Path $instalado); registro: $(Test-Path $chave); atalhos: $(@($atalhos | Where-Object { Test-Path $_ }).Count); dados: $(Test-Path $dados)" }
      $f = & $desinstalar 2; $e = & $estado
      anotar 'K6: desinstalar e Cancelar não remove nada' ($respondeuD -and $f -and $e -eq 'exe: True; registro: True; atalhos: 2; dados: True') $e
      $f = & $desinstalar 7; $e = & $estado
      anotar 'K7: desinstalar com Não remove o programa e deixa os dados' ($respondeuD -and $f -and $e -eq 'exe: False; registro: False; atalhos: 0; dados: True') $e
      $u = Start-Process $exe -ArgumentList '--instalar' -PassThru -Wait
      $f = & $desinstalar 6; $e = & $estado
      anotar 'K8: desinstalar com Sim remove também os dados' ($u.ExitCode -eq 0 -and $respondeuD -and $f -and $e -eq 'exe: False; registro: False; atalhos: 0; dados: False') $e
      anotar 'K9: a pasta vizinha não foi tocada' ((Get-Content "$vizinho\fica.txt") -eq 'Zebedeu') $vizinho
      Remove-Item -Recurse -Force (Split-Path $vizinho) -ErrorAction SilentlyContinue
    }
    'c4' {
      # conexões, com o rigor da 1.2.1: o script do projeto, no perfil normal da conta do convidado
      $r = & (Join-Path $entrada 'teste\tests\conexoes_repetidas.ps1') -Exe $exe -Repeticoes 5 -Minutos 10
      $r | Set-Content (Join-Path $saida 'conexoes.txt') -Encoding UTF8
      $limpas = @($r | Where-Object { $_ -match 'nenhuma conexão' -and $_ -notmatch 'CONTAMINADA' }).Count
      anotar 'C4: 5 aberturas de 10 min sem conexão de rede' ($limpas -eq 5) (($r | ForEach-Object { "$_" }) -join '; ')
    }
    'arrastar' {
      # o professor arrastou o PDF para o cartão e não abriu (retorno de 04/11/2026): arrasto OLE de verdade, de uma
      # janelinha .NET para o meio da janela do exe, e a página tem de abrir o arquivo
      $porta = 9336
      $perfil = Join-Path $base 'perfil'
      $pdf = Join-Path $base 'arrastado.pdf'
      Copy-Item (Join-Path $entrada 'teste\tests\fixtures\tarja-teste.pdf') $pdf
      $env:WEBVIEW2_USER_DATA_FOLDER = $perfil
      $env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = "--remote-debugging-port=$porta"
      $p = Start-Process $exe -ArgumentList '--sem-instalar' -PassThru; $abertos += $p.Id
      Remove-Item Env:WEBVIEW2_USER_DATA_FOLDER, Env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS
      $abriu = janela $p
      $pronta = $false
      for ($i = 0; $i -lt 60 -and -not $pronta; $i++) {
        Start-Sleep -Milliseconds 500
        try { $pronta = (pagina $porta "!!document.getElementById('vazio') && !document.getElementById('vazio').hidden") -eq $true } catch {}
      }
      $p.Refresh()
      $r = New-Object int[] 4
      [void][TV.U]::SetForegroundWindow($p.MainWindowHandle)
      [void][TV.U]::GetWindowRect($p.MainWindowHandle, $r)
      $cx = [int](($r[0] + $r[2]) / 2); $cy = [int](($r[1] + $r[3]) / 2)
      Start-Sleep 1
      $efeito = & (Join-Path $entrada 'teste\tests\vm\arrastar_ole.ps1') -Pdf $pdf -X $cx -Y $cy
      $abas = 0
      for ($i = 0; $i -lt 20 -and $abas -lt 1; $i++) { Start-Sleep -Milliseconds 500; try { $abas = [int](pagina $porta "document.querySelectorAll('#abas .aba').length") } catch {} }
      $paginas = try { pagina $porta "document.getElementById('infoPaginas').textContent" } catch { '?' }
      anotar 'arrastar do Windows (OLE) um PDF para a janela do exe' ($abriu -and $pronta -and $abas -eq 1) "janela: $abriu; página pronta: $pronta; soltou em ($cx, $cy); efeito do arrasto: $efeito; abas: $abas; páginas: $paginas"
    }
    'offline' {
      # o cabo da VM já está desligado (no host): confere a falta de rede e que o programa abre e trabalha
      $rede = Test-NetConnection -ComputerName 1.1.1.1 -Port 443 -InformationLevel Quiet -WarningAction SilentlyContinue
      anotar 'sem rede no convidado' (-not $rede) "TCP 1.1.1.1:443 respondeu: $rede"
      $perfil = Join-Path $base 'perfil'
      $env:WEBVIEW2_USER_DATA_FOLDER = $perfil
      $p = Start-Process $exe -ArgumentList '--sem-instalar' -PassThru; $abertos += $p.Id
      Remove-Item Env:WEBVIEW2_USER_DATA_FOLDER
      $abriu = janela $p
      Start-Sleep 60
      $vivo = -not $p.HasExited
      $ids = @($p.Id) + @(doPerfil $perfil | ForEach-Object { [int]$_.ProcessId })
      $tentativas = @(Get-NetTCPConnection -OwningProcess $ids -ErrorAction SilentlyContinue | Where-Object { $_.RemoteAddress -notmatch '^(127\.|::1|0\.0\.0\.0|::)' })
      anotar 'C4 sem internet: abre, fica 60 s, nenhuma conexão tentada' ($abriu -and $vivo -and -not $tentativas) "janela: $abriu; vivo: $vivo; conexões: $($tentativas.Count)"
    }
  }
} catch {
  anotar 'execução' $false "$_"
} finally {
  foreach ($id in $abertos) { Get-Process -Id $id -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue }
  doPerfil $base | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  $texto = @("## Tarja Livre $Versao na VM ($Rodada, fase $Fase), $(Get-Date -Format 'dd/MM/yyyy HH:mm')", '', 'Exe (SHA-256):', '') +
    ($hashes | ForEach-Object { "- $_" }) + @('', '| Teste | Resultado | Detalhe |', '|---|---|---|') + $linhas
  $texto | Set-Content (Join-Path $saida 'resultado.md') -Encoding UTF8
  Start-Sleep 2; Remove-Item -Recurse -Force $base -ErrorAction SilentlyContinue
}
if ($script:falhas) { exit 1 } else { exit 0 }
