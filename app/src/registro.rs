// Tarja Livre — © 2026 Heraldo Antunes — Licença MIT (ver LICENSE)
// SPDX-FileCopyrightText: 2026 Heraldo Antunes
// SPDX-License-Identifier: MIT
//
// Leitura do registro do Windows comum à instalação (instalacao.rs) e à tela de abertura (abertura.rs): uma declaração
// só da função, para a compilação sair sem o aviso de assinaturas diferentes.
use std::ffi::c_void;

#[link(name = "advapi32")]
extern "system" {
    pub fn RegGetValueW(chave: isize, sub: *const u16, valor: *const u16, flags: u32, tipo: *mut u32, dados: *mut c_void,
        tam: *mut u32) -> i32;
}
