// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE). Preparo do Tauri (ícone e página embutida)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
// Manifesto completo (tarjalivre.manifest) no lugar do mínimo do Tauri, que só traz os controles comuns 6: roda como o
// usuário (asInvoker), declara o Windows 10 e 11 e a escala por tela. Junto com o VERSIONINFO inteiro (InternalName e
// OriginalFilename no Cargo.toml), foi o que tirou o falso alerta do Trapmine no exe do MC Livre 0.9.1 (14/12/2026).
// O arquivo é só ASCII: um acento dentro dele quebra a abertura do exe (erro 14001); o teste em main.rs confere.
fn main() {
    println!("cargo:rerun-if-changed=tarjalivre.manifest");
    let janelas = tauri_build::WindowsAttributes::new().app_manifest(include_str!("tarjalivre.manifest"));
    tauri_build::try_build(tauri_build::Attributes::new().windows_attributes(janelas)).expect("preparo do Tauri falhou");
}
