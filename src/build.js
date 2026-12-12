const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
const result=esbuild.buildSync({
 absWorkingDir:__dirname,entryPoints:['main.js'],format:'iife',minify:true,
 bundle:true,write:false,legalComments:'none',target:['chrome99','safari16','firefox110']
})
const shell=fs.readFileSync(path.join(__dirname,'index.html'),'utf8')
const license=fs.readFileSync(path.join(__dirname,'Three-LICENSE.txt'),'utf8')
const script='/*! Three.js\n'+license+' */\n'+result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const out=shell.replace('/* ATELIER */',()=>script)
const file=process.argv[2]||path.join(__dirname,'../index.html')
fs.writeFileSync(file,out)
console.log(path.basename(file),'·',Buffer.byteLength(out),'bytes')
