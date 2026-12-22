// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
//
// Tela de abertura nativa (padrão dos Programas Livres de 15/12/2026; código de partida: a do MC Livre, do mesmo
// autor). Aparece no clique, antes do WebView2, numa thread própria: uma janela Win32 pura desenhada com o GDI, sem
// WebView e sem crate nova. Cartão de cantos redondos com o ícone, o nome, uma linha de descrição, a versão discreta, a
// etapa, uma barra fina que corre sem fim e, ao fundo, à direita, uma folha de documento com trechos cobertos por tarjas
// pretas, como documento sigiloso de filme, com um carimbo discreto e uma tarja sendo aplicada; a folha some para a
// esquerda (decisão do professor, 16/12/2026). Segue o tema
// claro ou escuro do Windows. Some num fade quando a janela existe e a página pintou (main.rs pergunta à página, sem
// ponte entre ela e o programa); se algo falhar, some na hora e fica uma mensagem clara. As contas do desenho (cores,
// barra, fade, posição, etapa, faixas) são funções puras, testadas sem janela no fim do arquivo.
use std::ffi::c_void;
use std::sync::atomic::{AtomicBool, AtomicIsize, AtomicU32, Ordering};
use std::sync::{Mutex, OnceLock};
use std::time::Instant;

pub const ETAPA_JANELA: &str = "Abrindo o Tarja Livre…";
pub const ETAPA_PAGINA: &str = "Preparando a tarja…";
pub const DESCRICAO: &str = "Tarjar dados pessoais em PDF, sem internet";
/// Tamanho do cartão em pixels lógicos (96 dpi).
pub const LARGURA: i32 = 460;
pub const ALTURA: i32 = 252;
/// Duração do fade de saída, em ms.
pub const FADE_MS: u32 = 220;
/// Uma volta da barra, em ms.
pub const VOLTA_MS: u32 = 1600;
/// Segurança: a tela nunca fica mais que isto (a janela principal já está por baixo).
pub const LIMITE_MS: u32 = 25_000;

static JANELA: AtomicIsize = AtomicIsize::new(0);
static ESCALA: AtomicU32 = AtomicU32::new(96);
static JANELA_PRONTA: AtomicBool = AtomicBool::new(false);
static PAGINA_PRONTA: AtomicBool = AtomicBool::new(false);
static SUMIR: AtomicBool = AtomicBool::new(false);
static ESCURO: AtomicBool = AtomicBool::new(false);
static INICIO: OnceLock<Instant> = OnceLock::new();
static FADE: Mutex<Option<Instant>> = Mutex::new(None);
/// Os avisos que já apareceram (um bit por falha): o mesmo aviso não aparece duas vezes.
static AVISADOS: AtomicU32 = AtomicU32::new(0);

const CLASSE: &str = "TarjaLivreAbertura";
const WM_DESTROY: u32 = 0x0002;
const WM_PAINT: u32 = 0x000F;
const WM_CLOSE: u32 = 0x0010;
const WM_ERASEBKGND: u32 = 0x0014;
const WM_TIMER: u32 = 0x0113;
const WM_APP_ETAPA: u32 = 0x8001;
const WM_APP_SUMIR: u32 = 0x8002;

// ---------------------------------------------------------------- contas puras (testadas sem janela)

/// Cor em 0x00BBGGRR (COLORREF) a partir de #RRGGBB.
pub const fn rgb(hex: u32) -> u32 { ((hex & 0xFF) << 16) | (hex & 0xFF00) | ((hex >> 16) & 0xFF) }

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Cores { pub fundo: u32, pub borda: u32, pub texto: u32, pub texto2: u32, pub texto3: u32, pub grade: u32,
    pub trilho: u32, pub destaque: u32, pub folha: u32, pub linha: u32, pub tarja: u32, pub carimbo: u32 }

/// Claro: papel quase branco e o azul-petróleo do ícone. Escuro: superfície #202020 do Windows 11 e um azul-petróleo
/// mais claro. A folha do documento ao fundo: papel um pouco mais quente que o cartão, linhas de texto em cinza, tarjas
/// quase pretas e um carimbo vermelho apagado; no escuro, folha escura e tarjas mais escuras ainda.
pub fn cores(escuro: bool) -> Cores {
    if escuro {
        Cores { fundo: rgb(0x202020), borda: rgb(0x3a3a3a), texto: rgb(0xf3f3f3), texto2: rgb(0xc5c5c5),
            texto3: rgb(0x9a9a9a), grade: rgb(0x343c3e), trilho: rgb(0x333333), destaque: rgb(0x5fb3c4),
            folha: rgb(0x2e2e2e), linha: rgb(0x4a4a4a), tarja: rgb(0x0a0a0a), carimbo: rgb(0x9c5a52) }
    } else {
        Cores { fundo: rgb(0xfdfdfb), borda: rgb(0xdcdcd6), texto: rgb(0x1d1d1b), texto2: rgb(0x55554f),
            texto3: rgb(0x6f6f68), grade: rgb(0xd9dfe0), trilho: rgb(0xebebe6), destaque: rgb(0x0f4c5c),
            folha: rgb(0xf3f1e8), linha: rgb(0xc8c5ba), tarja: rgb(0x1b1b19), carimbo: rgb(0xb5473d) }
    }
}

/// AppsUseLightTheme do registro: 0 é o tema escuro; sem o valor, claro.
pub fn tema_escuro(apps_claros: Option<u32>) -> bool { apps_claros == Some(0) }

/// Mistura duas cores COLORREF: `f` = 0 dá `a`, 1 dá `b`.
pub fn misturar(a: u32, b: u32, f: f64) -> u32 {
    let f = f.clamp(0.0, 1.0);
    let canal = |s: u32| {
        let (x, y) = (((a >> s) & 0xFF) as f64, ((b >> s) & 0xFF) as f64);
        ((x + (y - x) * f).round() as u32) << s
    };
    canal(0) | canal(8) | canal(16)
}

/// Luminância relativa (WCAG) de uma cor COLORREF, para os testes de contraste.
pub fn luminancia(c: u32) -> f64 {
    let lin = |v: u32| { let s = v as f64 / 255.0; if s <= 0.03928 { s / 12.92 } else { ((s + 0.055) / 1.055).powf(2.4) } };
    0.2126 * lin(c & 0xFF) + 0.7152 * lin((c >> 8) & 0xFF) + 0.0722 * lin((c >> 16) & 0xFF)
}
pub fn contraste(a: u32, b: u32) -> f64 {
    let (x, y) = (luminancia(a), luminancia(b));
    (x.max(y) + 0.05) / (x.min(y) + 0.05)
}

/// Barra sem fim conhecido: o trecho aceso no instante `t_ms`, de 0 a `largura` (início e fim; vazio quando iguais).
/// O trecho entra pela esquerda, acelera e freia no meio, e sai pela direita, como as barras do Windows 11.
pub fn trecho_da_barra(t_ms: u32, largura: i32) -> (i32, i32) {
    let p = (t_ms % VOLTA_MS) as f64 / VOLTA_MS as f64;
    let suave = if p < 0.5 { 4.0 * p * p * p } else { 1.0 - (-2.0 * p + 2.0).powi(3) / 2.0 };
    let l = largura as f64;
    let trecho = l * 0.38;
    let cabeca = suave * (l + trecho);
    let (e, d) = ((cabeca - trecho).max(0.0), cabeca.min(l));
    (e.round() as i32, d.round().max(e.round()) as i32)
}

/// Opacidade no fade de saída, `t_ms` depois de começar: 255 até 0.
pub fn alfa_do_fade(t_ms: u32) -> u8 {
    if t_ms >= FADE_MS { return 0; }
    let p = t_ms as f64 / FADE_MS as f64;
    (255.0 * (1.0 - p * p)).round() as u8
}

/// A etapa que aparece: a janela primeiro; com ela criada, a página.
pub fn etapa_atual(janela_pronta: bool) -> &'static str { if janela_pronta { ETAPA_PAGINA } else { ETAPA_JANELA } }

/// A tela sai quando as duas coisas ficaram prontas (a janela existe e a página pintou).
pub fn pode_sumir(janela_pronta: bool, pagina_pronta: bool) -> bool { janela_pronta && pagina_pronta }

/// O documento ao fundo: para a linha `i`, os pedaços (início, fim, é tarja), em fração da largura da folha. Fixos (sem
/// sorteio), com palavras de comprimentos variados e tarjas no meio das frases, como um documento sigiloso de filme.
pub fn linha_do_documento(i: usize) -> &'static [(f64, f64, bool)] {
    const LINHAS: [&[(f64, f64, bool)]; 9] = [
        &[(0.00, 0.26, false), (0.30, 0.62, true), (0.66, 0.92, false)],
        &[(0.00, 0.44, false), (0.48, 0.70, false), (0.74, 1.00, true)],
        &[(0.00, 0.20, true), (0.24, 0.56, false), (0.60, 0.82, false)],
        &[(0.00, 0.36, false), (0.40, 0.88, true)],
        &[(0.00, 0.58, false), (0.62, 0.96, false)],
        &[(0.00, 0.24, false), (0.28, 0.52, true), (0.56, 1.00, false)],
        &[(0.00, 0.70, true), (0.74, 0.90, false)],
        &[(0.00, 0.40, false), (0.44, 0.60, false), (0.64, 0.95, true)],
        &[(0.00, 0.30, false), (0.34, 0.50, false)],
    ];
    LINHAS[i % LINHAS.len()]
}
/// A linha em que uma tarja está sendo aplicada (a de número 4, sem tarja): onde ela começa e termina, e quanto já
/// cobriu no instante `t_ms` (cresce em 900 ms, fica, e recomeça a cada 2,6 s).
pub const TARJA_ANIMADA: (usize, f64, f64) = (4, 0.62, 0.96);
pub fn tarja_animada(t_ms: u32) -> f64 { ((t_ms % 2600) as f64 / 900.0).min(1.0) }
/// Quanto da cor do documento entra, conforme a distância `f` da beirada esquerda da folha (0 a 1): some para a
/// esquerda, suave, e chega inteira a partir de 60% da folha.
pub fn peso_documento(f: f64) -> f64 { let x = (f / 0.6).clamp(0.0, 1.0); x * x * (3.0 - 2.0 * x) }
/// Atrás de um texto, o maior peso da cor do documento que ainda deixa o texto com contraste de 4,5:1 (folga até 4,6).
pub fn peso_atras_do_texto(texto: u32, fundo: u32, cor: u32, peso: f64) -> f64 {
    let mut p = peso.clamp(0.0, 1.0);
    while p > 0.0 && contraste(texto, misturar(fundo, cor, p)) < 4.6 { p -= 0.02; }
    p.max(0.0)
}

/// Canto de cima à esquerda do cartão de `l` x `a`, centrado em (`cx`, `cy`) e inteiro dentro da área de trabalho.
pub fn posicao(area: (i32, i32, i32, i32), centro: Option<(i32, i32)>, l: i32, a: i32) -> (i32, i32) {
    let (e, t, d, b) = area;
    let (cx, cy) = centro.unwrap_or(((e + d) / 2, (t + b) / 2));
    let x = (cx - l / 2).clamp(e, (d - l).max(e));
    let y = (cy - a / 2).clamp(t, (b - a).max(t));
    (x, y)
}

/// Texto da caixa de aviso quando algo falha (nossas palavras, em português, dizendo o que fazer).
pub fn mensagem(falha: Falha) -> &'static str {
    match falha {
        Falha::Janela => "O Tarja Livre não conseguiu abrir a janela dele agora.\n\nEspere alguns segundos e abra o \
            Tarja Livre de novo. Se continuar, feche os outros programas abertos ou reinicie o computador.\n\nSeus \
            arquivos não foram afetados.",
    }
}
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum Falha { Janela }

// ---------------------------------------------------------------- a janela (Windows)

#[repr(C)]
struct ClasseJanela { tam: u32, estilo: u32, proc_: unsafe extern "system" fn(isize, u32, usize, isize) -> isize,
    extra_classe: i32, extra_janela: i32, instancia: isize, icone: isize, cursor: isize, fundo: isize,
    menu: *const u16, nome: *const u16, icone_pequeno: isize }
#[repr(C)]
struct Mensagem { hwnd: isize, msg: u32, w: usize, l: isize, tempo: u32, x: i32, y: i32, privado: u32 }
#[repr(C)]
#[derive(Clone, Copy, Default)]
struct Retangulo { esq: i32, topo: i32, dir: i32, baixo: i32 }
#[repr(C)]
struct Pintura { hdc: isize, apagar: i32, rc: Retangulo, restaurar: i32, incremento: i32, reservado: [u8; 32] }
#[repr(C)]
struct InfoMonitor { tam: u32, monitor: Retangulo, trabalho: Retangulo, flags: u32 }
#[repr(C)]
struct Ponto { x: i32, y: i32 }

#[link(name = "user32")]
extern "system" {
    fn RegisterClassExW(c: *const ClasseJanela) -> u16;
    fn CreateWindowExW(ex: u32, classe: *const u16, titulo: *const u16, estilo: u32, x: i32, y: i32, l: i32, a: i32,
        pai: isize, menu: isize, inst: isize, p: *const c_void) -> isize;
    fn DefWindowProcW(h: isize, m: u32, w: usize, l: isize) -> isize;
    fn GetMessageW(m: *mut Mensagem, h: isize, min: u32, max: u32) -> i32;
    fn TranslateMessage(m: *const Mensagem) -> i32;
    fn DispatchMessageW(m: *const Mensagem) -> isize;
    fn PostMessageW(h: isize, m: u32, w: usize, l: isize) -> i32;
    fn DestroyWindow(h: isize) -> i32;
    fn PostQuitMessage(c: i32);
    fn ShowWindow(h: isize, c: i32) -> i32;
    fn UpdateWindow(h: isize) -> i32;
    fn BeginPaint(h: isize, p: *mut Pintura) -> isize;
    fn EndPaint(h: isize, p: *const Pintura) -> i32;
    fn FillRect(hdc: isize, r: *const Retangulo, pincel: isize) -> i32;
    fn DrawTextW(hdc: isize, t: *const u16, n: i32, r: *mut Retangulo, f: u32) -> i32;
    fn SetTimer(h: isize, id: usize, ms: u32, f: *const c_void) -> usize;
    fn KillTimer(h: isize, id: usize) -> i32;
    fn InvalidateRect(h: isize, r: *const Retangulo, apagar: i32) -> i32;
    fn LoadImageW(inst: isize, nome: *const u16, tipo: u32, l: i32, a: i32, f: u32) -> isize;
    fn DrawIconEx(hdc: isize, x: i32, y: i32, icone: isize, l: i32, a: i32, passo: u32, pincel: isize, f: u32) -> i32;
    fn DestroyIcon(i: isize) -> i32;
    fn GetDpiForSystem() -> u32;
    fn MonitorFromPoint(p: Ponto, f: u32) -> isize;
    fn GetMonitorInfoW(m: isize, i: *mut InfoMonitor) -> i32;
    fn GetClientRect(h: isize, r: *mut Retangulo) -> i32;
    fn LoadCursorW(inst: isize, nome: *const u16) -> isize;
    fn GetWindowLongW(h: isize, i: i32) -> i32;
    fn SetWindowLongW(h: isize, i: i32, v: i32) -> i32;
    fn SetLayeredWindowAttributes(h: isize, cor: u32, alfa: u8, f: u32) -> i32;
    fn SetWindowRgn(h: isize, rgn: isize, redesenhar: i32) -> i32;
    fn MessageBoxW(h: isize, texto: *const u16, titulo: *const u16, tipo: u32) -> i32;
}
#[link(name = "gdi32")]
extern "system" {
    fn TextOutW(hdc: isize, x: i32, y: i32, t: *const u16, n: i32) -> i32;
    fn CreateSolidBrush(cor: u32) -> isize;
    fn DeleteObject(o: isize) -> i32;
    fn SelectObject(hdc: isize, o: isize) -> isize;
    fn GetStockObject(i: i32) -> isize;
    fn SetBkMode(hdc: isize, m: i32) -> i32;
    fn SetTextColor(hdc: isize, c: u32) -> u32;
    fn CreateFontW(a: i32, l: i32, esc: i32, ori: i32, peso: i32, it: u32, sub: u32, ris: u32, cs: u32, prec: u32,
        clip: u32, qual: u32, fam: u32, nome: *const u16) -> isize;
    fn CreateCompatibleDC(hdc: isize) -> isize;
    fn CreateCompatibleBitmap(hdc: isize, l: i32, a: i32) -> isize;
    fn BitBlt(d: isize, x: i32, y: i32, l: i32, a: i32, o: isize, ox: i32, oy: i32, op: u32) -> i32;
    fn DeleteDC(hdc: isize) -> i32;
    fn RoundRect(hdc: isize, e: i32, t: i32, d: i32, b: i32, l: i32, a: i32) -> i32;
    fn CreateRoundRectRgn(e: i32, t: i32, d: i32, b: i32, l: i32, a: i32) -> isize;
}
#[link(name = "kernel32")]
extern "system" {
    fn GetModuleHandleW(nome: *const u16) -> isize;
}
#[link(name = "dwmapi")]
extern "system" {
    fn DwmSetWindowAttribute(h: isize, atributo: u32, valor: *const c_void, tam: u32) -> i32;
}
#[link(name = "shcore")]
extern "system" {
    fn GetDpiForMonitor(m: isize, tipo: u32, x: *mut u32, y: *mut u32) -> i32;
}

fn largo(s: &str) -> Vec<u16> { s.encode_utf16().chain(std::iter::once(0)).collect() }
fn px(v: i32) -> i32 { v * ESCALA.load(Ordering::Relaxed) as i32 / 96 }
fn ms_desde(i: Instant) -> u32 { i.elapsed().as_millis().min(u32::MAX as u128) as u32 }

/// O tema dos aplicativos no Windows (Configurações → Personalização → Cores).
fn windows_no_escuro() -> bool {
    let mut v: u32 = 1;
    let mut tam = 4u32;
    let r = unsafe { crate::registro::RegGetValueW(0x8000_0001u32 as i32 as isize /* HKEY_CURRENT_USER */,
        largo("Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize").as_ptr(),
        largo("AppsUseLightTheme").as_ptr(), 0x10 /* RRF_RT_REG_DWORD */, std::ptr::null_mut(),
        &mut v as *mut u32 as *mut c_void, &mut tam) };
    tema_escuro(if r == 0 { Some(v) } else { None })
}

/// Mostra a tela de abertura numa thread própria, centrada em `centro` (o meio de onde a folha vai nascer) ou na tela
/// principal.
pub fn mostrar(centro: Option<(i32, i32)>) {
    let _ = INICIO.set(Instant::now());
    std::thread::spawn(move || unsafe { laco(centro) });
}

/// A janela do Tarja foi criada: a etapa passa para a página.
pub fn janela_pronta() {
    JANELA_PRONTA.store(true, Ordering::SeqCst);
    avisar_janela(WM_APP_ETAPA);
    talvez_sumir();
}

/// A página pintou a primeira vez (main.rs pergunta a ela).
pub fn pagina_pronta() {
    PAGINA_PRONTA.store(true, Ordering::SeqCst);
    talvez_sumir();
}

fn talvez_sumir() {
    if pode_sumir(JANELA_PRONTA.load(Ordering::SeqCst), PAGINA_PRONTA.load(Ordering::SeqCst)) { sumir(); }
}

/// Começa o fade de saída. Pode ser chamada de qualquer thread, e mais de uma vez.
pub fn sumir() {
    SUMIR.store(true, Ordering::SeqCst);
    avisar_janela(WM_APP_SUMIR);
}

/// Algo falhou: a tela some na hora e fica a caixa de aviso (bloqueia quem chamou até o aviso ser fechado). Cada
/// aviso aparece uma vez só.
pub fn falhar(falha: Falha) {
    SUMIR.store(true, Ordering::SeqCst);
    let h = JANELA.swap(0, Ordering::SeqCst);
    if h != 0 { unsafe { PostMessageW(h, WM_CLOSE, 0, 0); } }
    let bit = 1u32 << (falha as u32);
    if AVISADOS.fetch_or(bit, Ordering::SeqCst) & bit != 0 { return; }
    unsafe {
        // MB_OK | MB_ICONWARNING | MB_SETFOREGROUND | MB_TOPMOST
        MessageBoxW(0, largo(mensagem(falha)).as_ptr(), largo("Tarja Livre").as_ptr(), 0x0000_0030 | 0x0001_0000 | 0x0004_0000);
    }
}

fn avisar_janela(m: u32) {
    let h = JANELA.load(Ordering::SeqCst);
    if h != 0 { unsafe { PostMessageW(h, m, 0, 0); } }
}

unsafe fn laco(centro: Option<(i32, i32)>) {
    let inst = GetModuleHandleW(std::ptr::null());
    ESCURO.store(windows_no_escuro(), Ordering::Relaxed);
    let nome = largo(CLASSE);
    let c = ClasseJanela { tam: std::mem::size_of::<ClasseJanela>() as u32, estilo: 0x0002_0000 /* CS_DROPSHADOW */,
        proc_: processar, extra_classe: 0, extra_janela: 0, instancia: inst, icone: 0,
        cursor: LoadCursorW(0, 32650 as *const u16 /* IDC_APPSTARTING */), fundo: 0, menu: std::ptr::null(),
        nome: nome.as_ptr(), icone_pequeno: 0 };
    RegisterClassExW(&c);
    // a tela mais perto do centro pedido (MONITOR_DEFAULTTONEAREST) ou a principal (MONITOR_DEFAULTTOPRIMARY)
    let (cx, cy) = centro.unwrap_or((0, 0));
    let m = MonitorFromPoint(Ponto { x: cx, y: cy }, if centro.is_some() { 2 } else { 1 });
    let (mut dx, mut dy) = (0u32, 0u32);
    let dpi = if GetDpiForMonitor(m, 0 /* MDT_EFFECTIVE_DPI */, &mut dx, &mut dy) == 0 && dx > 0 { dx } else { GetDpiForSystem() };
    ESCALA.store(dpi.max(96), Ordering::Relaxed);
    let mut info = InfoMonitor { tam: std::mem::size_of::<InfoMonitor>() as u32, monitor: Retangulo::default(), trabalho: Retangulo::default(), flags: 0 };
    let t = if GetMonitorInfoW(m, &mut info) != 0 { info.trabalho } else { Retangulo { esq: 0, topo: 0, dir: 1280, baixo: 800 } };
    let (l, a) = (px(LARGURA), px(ALTURA));
    let (x, y) = posicao((t.esq, t.topo, t.dir, t.baixo), centro, l, a);
    // título próprio: os testes acham a janela do Tarja pelo título "Tarja Livre" e não podem pegar esta
    // WS_POPUP; WS_EX_TOPMOST (por cima da folha enquanto ela carrega), WS_EX_TOOLWINDOW (sem botão na barra de
    // tarefas) e WS_EX_NOACTIVATE (não tira o foco da folha)
    let h = CreateWindowExW(0x0000_0008 | 0x0000_0080 | 0x0800_0000, nome.as_ptr(), largo("Abertura do Tarja Livre").as_ptr(), 0x8000_0000,
        x, y, l, a, 0, 0, inst, std::ptr::null());
    if h == 0 { return; }
    // cantos redondos do Windows 11 (DWMWA_WINDOW_CORNER_PREFERENCE = DWMWCP_ROUND) e a borda na cor do tema; no
    // Windows 10 o atributo não existe e o recorte é feito aqui
    let redondo: u32 = 2;
    if DwmSetWindowAttribute(h, 33, &redondo as *const u32 as *const c_void, 4) == 0 {
        let borda = cores(ESCURO.load(Ordering::Relaxed)).borda;
        DwmSetWindowAttribute(h, 34, &borda as *const u32 as *const c_void, 4);
    } else {
        SetWindowRgn(h, CreateRoundRectRgn(0, 0, l + 1, a + 1, px(16), px(16)), 0);
    }
    JANELA.store(h, Ordering::SeqCst);
    if SUMIR.load(Ordering::SeqCst) {
        // o Tarja ficou pronto antes de a tela nascer: não aparece
        JANELA.store(0, Ordering::SeqCst);
        DestroyWindow(h);
        return;
    }
    ShowWindow(h, 4 /* SW_SHOWNOACTIVATE */);
    UpdateWindow(h);
    SetTimer(h, 1, 16, std::ptr::null());
    let mut msg: Mensagem = std::mem::zeroed();
    while GetMessageW(&mut msg, 0, 0, 0) > 0 {
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }
}

unsafe extern "system" fn processar(h: isize, m: u32, w: usize, l: isize) -> isize {
    match m {
        WM_ERASEBKGND => 1,
        WM_PAINT => { pintar(h); 0 }
        WM_TIMER => {
            let inicio = *INICIO.get_or_init(Instant::now);
            if ms_desde(inicio) > LIMITE_MS { sumir(); }
            let fade = *FADE.lock().unwrap();
            if let Some(f) = fade {
                let alfa = alfa_do_fade(ms_desde(f));
                SetLayeredWindowAttributes(h, 0, alfa, 0x2 /* LWA_ALPHA */);
                if alfa == 0 { PostMessageW(h, WM_CLOSE, 0, 0); return 0; }
            }
            InvalidateRect(h, std::ptr::null(), 0);
            0
        }
        WM_APP_ETAPA => { InvalidateRect(h, std::ptr::null(), 0); 0 }
        WM_APP_SUMIR => {
            let mut f = FADE.lock().unwrap();
            if f.is_none() {
                // GWL_EXSTYLE | WS_EX_LAYERED: só agora, para os cantos redondos do Windows valerem até o fade
                SetWindowLongW(h, -20, GetWindowLongW(h, -20) | 0x0008_0000);
                SetLayeredWindowAttributes(h, 0, 255, 0x2);
                *f = Some(Instant::now());
            }
            0
        }
        WM_CLOSE => { KillTimer(h, 1); let _ = JANELA.compare_exchange(h, 0, Ordering::SeqCst, Ordering::SeqCst); DestroyWindow(h); 0 }
        WM_DESTROY => { PostQuitMessage(0); 0 }
        _ => DefWindowProcW(h, m, w, l),
    }
}

unsafe fn retangulo(hdc: isize, r: Retangulo, cor: u32) {
    let p = CreateSolidBrush(cor);
    FillRect(hdc, &r, p);
    DeleteObject(p);
}

unsafe fn pilula(hdc: isize, r: Retangulo, cor: u32) {
    if r.dir <= r.esq { return; }
    let p = CreateSolidBrush(cor);
    let (pa, pp) = (SelectObject(hdc, p), SelectObject(hdc, GetStockObject(8 /* NULL_PEN */)));
    let alt = r.baixo - r.topo;
    RoundRect(hdc, r.esq, r.topo, r.dir + 1, r.baixo + 1, alt, alt);
    SelectObject(hdc, pa);
    SelectObject(hdc, pp);
    DeleteObject(p);
}

unsafe fn texto(hdc: isize, t: &str, r: Retangulo, tam: i32, peso: i32, cor: u32, direita: bool) {
    let f = CreateFontW(-px(tam), 0, 0, 0, peso, 0, 0, 0, 1, 0, 0, 5 /* CLEARTYPE */, 0, largo("Segoe UI").as_ptr());
    let antiga = SelectObject(hdc, f);
    SetTextColor(hdc, cor);
    let mut r = r;
    let w = largo(t);
    // SINGLELINE | VCENTER | END_ELLIPSIS | NOPREFIX (RIGHT para a versão)
    let alinhar = if direita { 0x0000_0002 } else { 0 };
    DrawTextW(hdc, w.as_ptr(), (w.len() - 1) as i32, &mut r, 0x20 | 0x04 | 0x8000 | 0x0800 | alinhar);
    SelectObject(hdc, antiga);
    DeleteObject(f);
}

unsafe fn pintar(h: isize) {
    let mut ps: Pintura = std::mem::zeroed();
    let tela = BeginPaint(h, &mut ps);
    let mut rc = Retangulo::default();
    GetClientRect(h, &mut rc);
    let (l, a) = (rc.dir, rc.baixo);
    // desenha numa imagem e copia de uma vez (sem piscar)
    let dc = CreateCompatibleDC(tela);
    let bmp = CreateCompatibleBitmap(tela, l, a);
    let antiga = SelectObject(dc, bmp);
    desenhar(dc, l, a, ESCURO.load(Ordering::Relaxed), ms_desde(*INICIO.get_or_init(Instant::now)),
        etapa_atual(JANELA_PRONTA.load(Ordering::SeqCst)), true);
    BitBlt(tela, 0, 0, l, a, dc, 0, 0, 0x00CC_0020 /* SRCCOPY */);
    SelectObject(dc, antiga);
    DeleteObject(bmp);
    DeleteDC(dc);
    EndPaint(h, &ps);
}

/// Um pedaço do documento, em fatias verticais: cada fatia com o peso da sua distância à beirada da folha e, atrás de
/// um texto, só o peso que mantém o contraste dele.
unsafe fn pedaco_do_documento(dc: isize, r: Retangulo, cor: u32, fundo: u32, folha: (i32, i32), textos: &[(Retangulo, u32)]) {
    let fatia = px(3).max(2);
    let mut x = r.esq;
    while x < r.dir {
        let d = (x + fatia).min(r.dir);
        let mut peso = peso_documento((x - folha.0) as f64 / (folha.1 - folha.0).max(1) as f64);
        for (t, cor_texto) in textos {
            if x < t.dir && d > t.esq && r.topo < t.baixo && r.baixo > t.topo {
                peso = peso_atras_do_texto(*cor_texto, fundo, cor, peso);
            }
        }
        if peso > 0.0 { retangulo(dc, Retangulo { esq: x, topo: r.topo, dir: d, baixo: r.baixo }, misturar(fundo, cor, peso)); }
        x = d;
    }
}

/// O cartão inteiro, num DC de `l` x `a` (a janela, ou uma imagem na memória para a prévia).
unsafe fn desenhar(dc: isize, l: i32, a: i32, escuro: bool, t_ms: u32, etapa: &str, com_icone: bool) {
    let c = cores(escuro);
    retangulo(dc, Retangulo { esq: 0, topo: 0, dir: l, baixo: a }, c.fundo);
    // onde ficam os textos (o documento passa atrás deles sem baixar o contraste)
    let lado = px(60);
    let (mx, my) = (px(36), px(44));
    let tx = mx + lado + px(20);
    let base = a - px(38);
    let r_nome = Retangulo { esq: tx, topo: my - px(2), dir: l - px(28), baixo: my + px(36) };
    let r_desc = Retangulo { esq: tx, topo: my + px(36), dir: l - px(28), baixo: my + px(60) };
    let r_etapa = Retangulo { esq: mx, topo: base - px(28), dir: l - px(120), baixo: base - px(6) };
    let r_versao = Retangulo { esq: l - px(150), topo: base - px(28), dir: l - mx, baixo: base - px(6) };
    let textos = [(r_nome, c.texto), (r_desc, c.texto2), (r_etapa, c.texto2), (r_versao, c.texto3)];
    // a folha do documento, à direita, acima da etapa
    let (fe, ft, fd, fb) = (l * 2 / 5, px(12), l - px(14), base - px(32));
    let folha = (fe, fd);
    pedaco_do_documento(dc, Retangulo { esq: fe, topo: ft, dir: fd, baixo: fb }, c.folha, c.fundo, folha, &textos);
    let (me, md) = (fe + px(14), fd - px(14));
    let larg = (md - me).max(1) as f64;
    // o título do documento, mais grosso, e as linhas de texto com as tarjas
    pedaco_do_documento(dc, Retangulo { esq: me, topo: ft + px(12), dir: me + (larg * 0.46) as i32, baixo: ft + px(19) }, c.linha,
        c.fundo, folha, &textos);
    let (passo, fina, grossa) = (px(13).max(6), px(4).max(2), px(9).max(4));
    let mut y = ft + px(32);
    let mut i = 0;
    while y + grossa < fb - px(8) {
        let meio = y + grossa / 2;
        for &(e, d, tarja) in linha_do_documento(i) {
            let (x0, x1) = (me + (e * larg) as i32, me + (d * larg) as i32);
            let (alt, cor) = if tarja { (grossa, c.tarja) } else { (fina, c.linha) };
            pedaco_do_documento(dc, Retangulo { esq: x0, topo: meio - alt / 2, dir: x1, baixo: meio - alt / 2 + alt }, cor, c.fundo,
                folha, &textos);
        }
        if i == TARJA_ANIMADA.0 {
            let (e, d) = (TARJA_ANIMADA.1, TARJA_ANIMADA.2);
            let x1 = me + ((e + (d - e) * tarja_animada(t_ms)) * larg) as i32;
            pedaco_do_documento(dc, Retangulo { esq: me + (e * larg) as i32, topo: meio - grossa / 2, dir: x1, baixo: meio - grossa / 2 + grossa },
                c.tarja, c.fundo, folha, &textos);
        }
        i += 1;
        y += passo;
    }
    SetBkMode(dc, 1 /* TRANSPARENT */);
    // o carimbo, discreto, inclinado, no canto de baixo da folha
    let carimbo = misturar(c.fundo, c.carimbo, 0.75);
    let f = CreateFontW(-px(13), 0, 120, 120, 800, 0, 0, 0, 1, 0, 0, 5 /* CLEARTYPE */, 0, largo("Segoe UI").as_ptr());
    let antiga = SelectObject(dc, f);
    SetTextColor(dc, carimbo);
    let w = largo("SIGILOSO");
    TextOutW(dc, fd - px(92), fb - px(14), w.as_ptr(), (w.len() - 1) as i32);
    SelectObject(dc, antiga);
    DeleteObject(f);
    // o ícone do programa (recurso 32512 que o Tauri põe no exe), o nome e a descrição
    if com_icone {
        let icone = LoadImageW(GetModuleHandleW(std::ptr::null()), 32512 as *const u16, 1 /* IMAGE_ICON */, lado, lado, 0);
        if icone != 0 { DrawIconEx(dc, mx, my, icone, lado, lado, 0, 0, 3 /* DI_NORMAL */); DestroyIcon(icone); }
    }
    texto(dc, "Tarja Livre", r_nome, 30, 600, c.texto, false);
    texto(dc, DESCRICAO, r_desc, 14, 400, c.texto2, false);
    // embaixo: a etapa à esquerda, a versão discreta à direita e a barra fina
    texto(dc, etapa, r_etapa, 12, 400, c.texto2, false);
    texto(dc, &format!("versão {}", env!("CARGO_PKG_VERSION")), r_versao, 11, 400, c.texto3, true);
    let (bx, bl, ba) = (mx, l - 2 * mx, px(3).max(2));
    pilula(dc, Retangulo { esq: bx, topo: base, dir: bx + bl, baixo: base + ba }, c.trilho);
    let (e, d) = trecho_da_barra(t_ms, bl);
    pilula(dc, Retangulo { esq: bx + e, topo: base, dir: bx + d, baixo: base + ba }, c.destaque);
}

#[cfg(test)]
mod testes {
    use super::*;

    #[test]
    fn cor_no_formato_do_windows() {
        assert_eq!(rgb(0x2e5e48), 0x00485e2e);
        assert_eq!(misturar(rgb(0x000000), rgb(0xffffff), 0.0), 0);
        assert_eq!(misturar(rgb(0x000000), rgb(0xffffff), 1.0), 0x00ffffff);
        assert_eq!(misturar(rgb(0x000000), rgb(0xffffff), 2.0), 0x00ffffff);
    }

    #[test]
    fn tema_segue_o_windows() {
        assert!(tema_escuro(Some(0)));
        assert!(!tema_escuro(Some(1)));
        assert!(!tema_escuro(None));
        assert_ne!(cores(true), cores(false));
    }

    #[test]
    fn texto_legivel_nos_dois_temas() {
        for escuro in [false, true] {
            let c = cores(escuro);
            assert!(contraste(c.texto, c.fundo) >= 7.0, "nome, tema escuro={escuro}");
            assert!(contraste(c.texto2, c.fundo) >= 4.5, "etapa, tema escuro={escuro}");
            assert!(contraste(c.texto3, c.fundo) >= 4.5, "versão, tema escuro={escuro}");
            assert!(contraste(c.destaque, c.trilho) >= 3.0, "barra, tema escuro={escuro}");
            // as faixas são enfeite: ficam perto do fundo
            assert!(contraste(c.grade, c.fundo) < 1.6, "faixas, tema escuro={escuro}");
        }
        // a cor de destaque no claro é o azul-petróleo do ícone (docs/img/icone.svg)
        assert_eq!(cores(false).destaque, rgb(0x0f4c5c));
    }

    #[test]
    fn barra_anda_dentro_do_trilho() {
        let l = 400;
        let mut vistos = std::collections::BTreeSet::new();
        for t in (0..VOLTA_MS * 2).step_by(16) {
            let (e, d) = trecho_da_barra(t, l);
            assert!(0 <= e && e <= d && d <= l, "t={t}: {e}..{d}");
            vistos.insert(e);
        }
        assert!(vistos.len() > 30, "a barra precisa andar");
        // começa e termina a volta fora do trilho (vazia) e passa cheia pelo meio
        let (e0, d0) = trecho_da_barra(0, l);
        assert_eq!(e0, d0);
        let (e, d) = trecho_da_barra(VOLTA_MS / 2, l);
        assert!(d - e > l / 4);
        assert_eq!(trecho_da_barra(123, l), trecho_da_barra(123 + VOLTA_MS, l));
    }

    #[test]
    fn fade_vai_de_inteiro_a_nada() {
        assert_eq!(alfa_do_fade(0), 255);
        assert!(alfa_do_fade(FADE_MS / 2) < 255 && alfa_do_fade(FADE_MS / 2) > 0);
        assert_eq!(alfa_do_fade(FADE_MS), 0);
        assert_eq!(alfa_do_fade(10_000), 0);
        let mut antes = 255;
        for t in 0..=FADE_MS { let a = alfa_do_fade(t); assert!(a <= antes); antes = a; }
        assert!(FADE_MS <= 300, "fade curto");
    }

    #[test]
    fn etapas_e_quando_sumir() {
        assert_eq!(etapa_atual(false), "Abrindo o Tarja Livre…");
        assert_eq!(etapa_atual(true), "Preparando a tarja…");
        assert!(!pode_sumir(false, true));
        assert!(!pode_sumir(true, false));
        assert!(pode_sumir(true, true));
    }

    #[test]
    fn cartao_centrado_e_dentro_da_tela() {
        let area = (0, 0, 1920, 1040);
        assert_eq!(posicao(area, None, 460, 252), (730, 394));
        assert_eq!(posicao(area, Some((100, 100)), 460, 252), (0, 0));
        assert_eq!(posicao(area, Some((1900, 1030)), 460, 252), (1460, 788));
        // segunda tela à esquerda, coordenadas negativas
        assert_eq!(posicao((-1280, 0, 0, 1000), None, 460, 252), (-870, 374));
    }

    #[test]
    fn textos_em_portugues_sem_travessao() {
        for t in [ETAPA_JANELA, ETAPA_PAGINA, DESCRICAO, mensagem(Falha::Janela)] {
            assert!(!t.contains('—') && !t.contains('–'), "travessão em {t}");
            assert!(!t.contains("  "), "espaço duplo em {t}");
        }
        assert!(ETAPA_JANELA.ends_with('…') && ETAPA_PAGINA.ends_with('…'));
        assert!(mensagem(Falha::Janela).contains("não foram afetados"));
    }

    #[test]
    fn documento_com_tarjas_dentro_da_folha() {
        let mut tarjas = 0;
        for i in 0..9 {
            let mut antes = 0.0;
            for &(e, d, tarja) in linha_do_documento(i) {
                assert!(e >= antes && e < d && d <= 1.0, "linha {i}: {e}..{d}");
                antes = d;
                tarjas += tarja as usize;
            }
        }
        assert!(tarjas >= 6, "o documento tem tarjas espalhadas");
        let (linha, e, d) = TARJA_ANIMADA;
        assert!(linha_do_documento(linha).iter().all(|&(_, _, t)| !t) && e < d && d <= 1.0, "a tarja animada cai numa linha sem tarja");
        assert_eq!(tarja_animada(0), 0.0);
        assert_eq!(tarja_animada(900), 1.0);
        assert_eq!(tarja_animada(2600), 0.0);
        // some para a esquerda: nada na beirada, inteiro a partir de 60% da folha
        assert_eq!(peso_documento(0.0), 0.0);
        assert!(peso_documento(0.3) < peso_documento(0.5));
        assert_eq!(peso_documento(0.6), 1.0);
    }

    #[test]
    fn documento_atras_do_texto_mantem_contraste_de_4_5() {
        for escuro in [false, true] {
            let c = cores(escuro);
            for texto in [c.texto, c.texto2, c.texto3] {
                for cor in [c.folha, c.linha, c.tarja, c.carimbo] {
                    for k in 0..=20 {
                        let p = peso_atras_do_texto(texto, c.fundo, cor, k as f64 / 20.0);
                        let r = contraste(texto, misturar(c.fundo, cor, p));
                        assert!(r >= 4.5, "escuro={escuro} texto {texto:06x} sobre {cor:06x} a {k}/20: {r:.2}");
                    }
                }
            }
            // a folha é enfeite: perto do fundo; a tarja se destaca na folha
            assert!(contraste(c.folha, c.fundo) < 1.3, "folha, escuro={escuro}");
            // no escuro, a tarja é mais escura que a folha escura (decisão do professor): diferença menor, mas visível
            assert!(contraste(c.tarja, c.folha) >= if escuro { 1.4 } else { 3.0 }, "tarja na folha, escuro={escuro}");
        }
    }

    // A prévia para o professor, sem abrir janela: desenha o cartão numa imagem na memória (GDI) e grava um PPM em
    // files/. Uso: cargo test previa -- --ignored (depois, converter para PNG).
    #[repr(C)]
    struct CabecalhoBitmap { tam: u32, largura: i32, altura: i32, planos: u16, bits: u16, compressao: u32, tam_imagem: u32,
        xppm: i32, yppm: i32, usadas: u32, importantes: u32, cores: [u32; 1] }
    #[link(name = "gdi32")]
    extern "system" {
        fn CreateDIBSection(hdc: isize, info: *const CabecalhoBitmap, uso: u32, bits: *mut *mut c_void, secao: isize, desloc: u32) -> isize;
        fn GdiFlush() -> i32;
    }
    #[test]
    #[ignore]
    fn previa() {
        for (escuro, dpi, nome) in [(false, 96, "claro"), (true, 96, "escuro"), (false, 144, "claro-150"), (true, 144, "escuro-150")] {
            ESCALA.store(dpi, Ordering::Relaxed);
            let (l, a) = (LARGURA * dpi as i32 / 96, ALTURA * dpi as i32 / 96);
            let mut pontos = Vec::new();
            unsafe {
                let dc = CreateCompatibleDC(0);
                let info = CabecalhoBitmap { tam: 40, largura: l, altura: -a, planos: 1, bits: 32, compressao: 0, tam_imagem: 0,
                    xppm: 0, yppm: 0, usadas: 0, importantes: 0, cores: [0] };
                let mut bits: *mut c_void = std::ptr::null_mut();
                let bmp = CreateDIBSection(dc, &info, 0, &mut bits, 0, 0);
                assert!(bmp != 0 && !bits.is_null());
                let antiga = SelectObject(dc, bmp);
                desenhar(dc, l, a, escuro, 600, ETAPA_PAGINA, false);
                GdiFlush();
                let px = std::slice::from_raw_parts(bits as *const u8, (l * a * 4) as usize);
                for i in 0..(l * a) as usize { pontos.extend_from_slice(&[px[4 * i + 2], px[4 * i + 1], px[4 * i]]); }
                SelectObject(dc, antiga);
                DeleteObject(bmp);
                DeleteDC(dc);
            }
            let mut ppm = format!("P6\n{l} {a}\n255\n").into_bytes();
            ppm.extend(pontos);
            std::fs::create_dir_all("../files").unwrap();
            std::fs::write(format!("../files/abertura-{nome}.ppm"), ppm).unwrap();
        }
        ESCALA.store(96, Ordering::Relaxed);
    }

    #[test]
    fn cabe_em_tela_de_1280_por_720_ate_150_por_cento() {
        for dpi in [96, 120, 144] {
            let (l, a) = (LARGURA * dpi / 96, ALTURA * dpi / 96);
            assert!(l <= 1280 && a <= 720, "{dpi} dpi: {l} x {a}");
            let (x, y) = posicao((0, 0, 1280, 720), None, l, a);
            assert!(x >= 0 && y >= 0 && x + l <= 1280 && y + a <= 720);
        }
    }
}
