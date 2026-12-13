const fs=require('node:fs'),path=require('node:path');
process.chdir(__dirname);
const modules=path.resolve(path.dirname(require.resolve('three')), '..', '..');
const esbuild=require(path.join(modules,'esbuild'));
const result=esbuild.buildSync({absWorkingDir:__dirname,nodePaths:[modules],entryPoints:['walk.mjs'],minify:true,platform:'browser',format:'iife',bundle:true,write:false,target:['chrome100','safari16'],legalComments:'none',metafile:true});
const source=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const html=fs.readFileSync('viewer.html','utf8').replace('/* BUNDLE */',()=>source).replace('<!-- MIT license -->',()=>'<!--\n'+fs.readFileSync('Three-LICENSE.txt','utf8')+'\n-->');
fs.writeFileSync('index.html.new',html);fs.renameSync('index.html.new','index.html');
console.log('offline file',fs.statSync('index.html').size,'bytes');
