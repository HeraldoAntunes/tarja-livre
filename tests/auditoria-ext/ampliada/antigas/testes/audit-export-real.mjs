// Exportador real e PDF.js vendorizado, canvas nativo Linux: não é navegador.
// SPDX-License-Identifier: MIT
import {setup} from './audit-harness.mjs';
import {resolve,join} from 'node:path';import {pathToFileURL} from 'node:url';import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';import assert from 'node:assert/strict';
const ROOT=resolve(process.env.TARJA_REPO||'../../repos/tarja-livre');const OUT=resolve(process.env.TARJA_OUT||'testes/export-real-baseline');mkdirSync(OUT,{recursive:true});
const lib=await import(pathToFileURL(ROOT+'/vendor/pdfjs/pdf.min.mjs'));// URL de arquivo, não caminho do Windows: com o caminho, o PDF.js recusava os cinco PDFs e o teste passava sem exportar
// nada (auditoria externa de 15/12/2026, achado 11)
lib.GlobalWorkerOptions.workerSrc=pathToFileURL(ROOT+'/vendor/pdfjs/pdf.worker.min.mjs').href;
const pdfjs={...lib,getDocument:opts=>lib.getDocument({...opts,useSystemFonts:false,disableFontFace:true,standardFontDataUrl:process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/pdfjs-dist/standard_fonts/'})};
const results=[];
for(const [name,filename,mode] of [['total-png','simple.pdf','full'],['total-jpeg','simple.pdf','jpeg'],['partial-90','simple.pdf','partial'],['wide','wide-userunit.pdf','wide'],['fixture-project','../repo/tests/fixtures/tarja-teste.pdf','fixture']]) {
 const h=setup(pdfjs);const file=filename.startsWith('../')?join(ROOT,'tests/fixtures/tarja-teste.pdf'):resolve('testes/fixtures',filename);const bytes=new Uint8Array(readFileSync(file));
 h.s.__file={name:name+'.pdf',arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
 h.s.__doc=await h.run('carregarArquivo(__file)');
 // só o wide é recusado; qualquer outra recusa reprova o teste
 if(mode==='wide'){assert.ok(!h.s.__doc,'wide: tinha de ser recusado');results.push({name,rejected:true,alerts:h.s.__alerts,warnings:h.warnings});continue;}
 assert.ok(h.s.__doc,name+': o PDF tinha de abrir: '+JSON.stringify(h.s.__alerts)+' '+h.warnings.join('\n'));
 h.run('doc=__doc;docs.push(doc);');
 let suggestion=null;
 if(mode==='full'||mode==='jpeg')h.run('cobrirPagina()');
 if(mode==='partial'||mode==='fixture') {
   h.s.__terms=mode==='fixture'?{lista:['Fulano de Teste','Beltrana de Exemplo Teste','Ana'],palavraInteira:true,semAcento:true}:null;
   await h.run("procurarEm(doc,Object.keys(TIPOS),()=>{},__terms)");
   if(mode==='partial'){
    // desde a 1.2.5 o e-mail não vira sugestão (decisão do professor de 16/12/2026): o de simple.pdf só põe a página no
    // aviso, e a tarja parcial de 90,5% sobre uma sugestão fica no TL-01 das regressões
    assert.equal(h.run('doc.paginas[0].sugestoes.length'),0,'partial-90: o e-mail não pode virar sugestão');
    assert.equal(h.run('JSON.stringify(doc.paginasEmail)'),'[1]','partial-90: a página do e-mail no aviso');
   // a sugestão "confira" só entra depois de vista, como a pessoa faria (revisão individual)
   }else h.run('doc.paginas.forEach((p)=>p.sugestoes.forEach((s)=>{s.conferida=true}));aceitarMarcadas()');
 }
 h.el('revisei').checked=true;h.run('doc&&doc.paginas.forEach((p)=>{p.conferida=true})');h.el('formato').value=mode==='jpeg'?'jpeg':'png';h.el('folha').checked=false;
 h.run('baixar=(bytes)=>{globalThis.__bytes=bytes};');
 const pendingBeforeSave=h.run('doc.paginas.reduce((n,p)=>n+p.sugestoes.length,0)');
 await h.run('salvar()');
 const saveInitiallyBlocked=!h.s.__bytes;
 if(saveInitiallyBlocked&&mode==='partial'&&pendingBeforeSave){h.run('doc.paginas.forEach((p)=>p.sugestoes.forEach((s)=>{s.conferida=true}));aceitarMarcadas()');h.el('revisei').checked=true;h.run('doc&&doc.paginas.forEach((p)=>{p.conferida=true})');await h.run('salvar()');}
 assert.ok(h.s.__bytes,name+': '+h.warnings.join('\n'));
 writeFileSync(join(OUT,name+'.pdf'),h.s.__bytes);
 const docOut=await pdfjs.getDocument({data:h.s.__bytes.slice()}).promise;
 const p=await docOut.getPage(1);const v=p.getViewport({scale:1});
 results.push({name,pendingBeforeSave,saveInitiallyBlocked,input:[h.s.__doc.paginas[0].w,h.s.__doc.paginas[0].h],output:[v.width,v.height],suggestion,remainingSuggestions:h.run('doc.paginas.reduce((n,p)=>n+p.sugestoes.length,0)'),warnings:h.warnings,alerts:h.s.__alerts,textFirstPage:(await p.getTextContent()).items.map(x=>x.str).join(''),bytes:h.s.__bytes.length});
 await docOut.destroy();await h.s.__doc.pdf.destroy();
}
assert.deepEqual(results.map((r)=>[r.name,!!r.rejected]),[['total-png',false],['total-jpeg',false],['partial-90',false],['wide',true],['fixture-project',false]],'os cinco casos com o resultado esperado');
for(const r of results.filter((r)=>!r.rejected))assert.ok(r.bytes>1000&&r.textFirstPage==='',r.name+': PDF gerado e sem texto');
writeFileSync(join(OUT,'results.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
