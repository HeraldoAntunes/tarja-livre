// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
//
// "Apagar tudo" de verdade (terceira auditoria, achado 04; decisão do professor, 21/12/2026). A página apaga o que
// guardou, mas o motor mantém restos nos arquivos internos dele (LevelDB) até se compactar. Aqui o programa apaga a
// pasta inteira do perfil (EBWebView), que o WebView2 recria vazia. Com a janela aberta isso não dá, porque o motor
// segura os arquivos. Então o pedido vira uma marca no disco; ao fechar, depois de o motor sair, a pasta é apagada; se
// o programa cair antes, a abertura seguinte acha a marca e apaga.
//
// Só a pasta do perfil do Tarja: ...\br.tarjalivre.app\EBWebView, uma pasta de verdade (não um atalho para outra). Se
// o WEBVIEW2_USER_DATA_FOLDER mandar o perfil para outro lugar, que pode ser de vários programas, nada é marcado nem
// apagado, e a página diz que podem ficar restos.

use std::fs;
use std::os::windows::fs::OpenOptionsExt;
use std::path::{Path, PathBuf};
use std::time::{Duration, Instant};

const PASTA: &str = "br.tarjalivre.app";
const PERFIL: &str = "EBWebView";
const MARCA: &str = "apagar-tudo.pendente";
const SAINDO: &str = "EBWebView.apagando";

#[derive(Debug, PartialEq)]
pub enum Limpeza {
    /// ninguém pediu (ou outra janela do Tarja já terminou)
    NadaAFazer,
    Feita,
    /// o perfil está em uso (outra janela do Tarja aberta) ou um arquivo não saiu: a marca fica para a próxima vez
    Pendente,
}

fn pasta_do_tarja(perfil: &Path) -> Option<&Path> {
    let pasta = perfil.parent()?;
    let de_verdade = |p: &Path| fs::symlink_metadata(p).map(|m| !m.file_type().is_symlink()).unwrap_or(true);
    (perfil.file_name()? == PERFIL && pasta.file_name()? == PASTA && de_verdade(perfil) && de_verdade(pasta))
        .then_some(pasta)
}

pub fn marcar(perfil: &Path) -> bool {
    let Some(pasta) = pasta_do_tarja(perfil) else { return false };
    fs::File::create(pasta.join(MARCA)).and_then(|f| f.sync_all()).is_ok()
}

pub fn pendente(perfil: &Path) -> bool {
    pasta_do_tarja(perfil).is_some_and(|p| p.join(MARCA).exists())
}

/// Apaga a pasta do perfil, se houver a marca, tentando por até `prazo` enquanto o motor não solta os arquivos.
pub fn apagar_se_marcado(perfil: &Path, prazo: Duration) -> Limpeza {
    let Some(pasta) = pasta_do_tarja(perfil) else { return Limpeza::NadaAFazer };
    let inicio = Instant::now();
    loop {
        if !pasta.join(MARCA).exists() { return Limpeza::NadaAFazer; }
        if tentar(perfil, pasta) { return Limpeza::Feita; }
        if inicio.elapsed() >= prazo { return Limpeza::Pendente; }
        std::thread::sleep(Duration::from_millis(100));
    }
}

fn tentar(perfil: &Path, pasta: &Path) -> bool {
    // a marca aberta só por este processo: duas janelas do Tarja não apagam ao mesmo tempo (o 0x4 deixa apagá-la)
    let marca = pasta.join(MARCA);
    let Ok(_vez) = fs::OpenOptions::new().read(true).write(true).share_mode(0x4).open(&marca) else { return false };
    let saindo = pasta.join(SAINDO);
    // o que sobrou de uma limpeza interrompida
    if !sumiu(&saindo) { return false; }
    // o Windows recusa mudar o nome da pasta enquanto algum programa tem um arquivo dela aberto: ou ela sai inteira, ou
    // nada é mexido
    if perfil.exists() && fs::rename(perfil, &saindo).is_err() { return false; }
    // a marca só sai depois de tudo apagado
    sumiu(&saindo) && fs::remove_file(&marca).is_ok()
}

fn sumiu(p: &Path) -> bool {
    match fs::symlink_metadata(p) {
        Err(e) => e.kind() == std::io::ErrorKind::NotFound,
        // o remove_dir_all não segue atalhos de pasta: apaga só o atalho
        Ok(_) => fs::remove_dir_all(p).is_ok(),
    }
}

#[cfg(test)]
mod testes {
    use super::*;

    const JA: Duration = Duration::ZERO;

    fn cenario(nome: &str) -> (PathBuf, PathBuf) {
        let raiz = std::env::temp_dir().join(format!("tarja-teste-limpeza-{nome}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&raiz);
        let perfil = raiz.join(PASTA).join(PERFIL);
        encher(&perfil);
        fs::write(raiz.join(PASTA).join("janelas.log"), b"registro").unwrap();
        encher(&raiz.join("br.outro.app").join(PERFIL));
        (raiz, perfil)
    }
    fn encher(perfil: &Path) {
        let banco = perfil.join("Default").join("Local Storage").join("leveldb");
        fs::create_dir_all(&banco).unwrap();
        fs::write(banco.join("000003.log"), b"Fulano de Teste").unwrap();
    }

    #[test]
    fn so_apaga_com_a_marca_e_so_o_perfil() {
        let (raiz, perfil) = cenario("marca");
        assert_eq!(apagar_se_marcado(&perfil, JA), Limpeza::NadaAFazer);
        assert!(perfil.exists(), "sem o pedido, nada sai");
        assert!(marcar(&perfil) && pendente(&perfil));
        assert_eq!(apagar_se_marcado(&perfil, JA), Limpeza::Feita);
        assert!(!perfil.exists() && !pendente(&perfil));
        assert!(!raiz.join(PASTA).join(SAINDO).exists());
        assert!(raiz.join(PASTA).join("janelas.log").exists(), "o resto da pasta do Tarja fica");
        assert!(raiz.join("br.outro.app").join(PERFIL).join("Default").exists(), "o perfil de outro programa fica");
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn com_o_perfil_em_uso_nada_e_mexido_e_a_marca_fica() {
        let (raiz, perfil) = cenario("uso");
        let arquivo = perfil.join("Default").join("Local Storage").join("leveldb").join("000003.log");
        assert!(marcar(&perfil));
        // aberto com todas as permissões de partilha, o caso mais frouxo
        let preso = fs::OpenOptions::new().read(true).share_mode(0x7).open(&arquivo).unwrap();
        assert_eq!(apagar_se_marcado(&perfil, Duration::from_millis(300)), Limpeza::Pendente);
        assert!(arquivo.exists() && pendente(&perfil));
        // o motor solta os arquivos durante a espera: apaga
        let solta = std::thread::spawn(move || { std::thread::sleep(Duration::from_millis(500)); drop(preso); });
        assert_eq!(apagar_se_marcado(&perfil, Duration::from_secs(10)), Limpeza::Feita);
        solta.join().unwrap();
        assert!(!perfil.exists() && !pendente(&perfil));
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn limpeza_interrompida_termina_na_abertura_seguinte() {
        let (raiz, perfil) = cenario("interrompida");
        assert!(marcar(&perfil));
        // caiu depois de mudar o nome e antes de apagar; uma janela nova recriou o perfil
        fs::rename(&perfil, raiz.join(PASTA).join(SAINDO)).unwrap();
        encher(&perfil);
        assert_eq!(apagar_se_marcado(&perfil, JA), Limpeza::Feita);
        assert!(!perfil.exists() && !raiz.join(PASTA).join(SAINDO).exists() && !pendente(&perfil));
        let _ = fs::remove_dir_all(&raiz);
    }

    #[test]
    fn perfil_que_nao_e_o_do_tarja_nunca_e_marcado_nem_apagado() {
        let (raiz, _) = cenario("alheio");
        for alheio in [raiz.join("br.outro.app").join(PERFIL), raiz.join(PASTA).join("Outra"), raiz.join(PASTA)] {
            fs::create_dir_all(&alheio).unwrap();
            assert!(!marcar(&alheio), "{}", alheio.display());
            // mesmo com uma marca posta à mão
            fs::write(alheio.parent().unwrap().join(MARCA), b"").unwrap();
            assert_eq!(apagar_se_marcado(&alheio, JA), Limpeza::NadaAFazer);
            assert!(alheio.exists());
        }
        // o EBWebView do Tarja como atalho (junção) para a pasta de outro programa: recusado
        let perfil = raiz.join(PASTA).join(PERFIL);
        fs::remove_dir_all(&perfil).unwrap();
        let alvo = raiz.join("br.outro.app").join(PERFIL);
        let feito = std::process::Command::new("cmd").args(["/d", "/c", "mklink", "/J"]).arg(&perfil).arg(&alvo)
            .stdout(std::process::Stdio::null()).status().unwrap();
        assert!(feito.success());
        assert!(!marcar(&perfil));
        assert_eq!(apagar_se_marcado(&perfil, JA), Limpeza::NadaAFazer);
        assert!(alvo.join("Default").exists());
        fs::remove_dir(&perfil).unwrap();
        let _ = fs::remove_dir_all(&raiz);
    }
}
