import {readFile,writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
const {outputFiles}=await build({entryPoints:['tools/portable.jsx'],bundle:true,platform:'browser',minify:true,write:false,define:{'process.env.NODE_ENV':'"production"'},legalComments:'inline'});
const css=await readFile('app/globals.css','utf8');
const j=outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
await writeFile('../Sentinela_V4_1_Aprovacao_OS.html','<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Sentinela · Painel industrial</title><style>'+css+'</style><body><div id="app"></div><script>'+j+'</script></body></html>');
