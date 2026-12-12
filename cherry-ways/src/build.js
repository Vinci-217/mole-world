const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
const packed=esbuild.buildSync({
 absWorkingDir:__dirname,entryPoints:['main.js'],bundle:true,write:false,format:'iife',
 minify:true,legalComments:'none',target:['chrome99','safari16','firefox110']
}).outputFiles[0].text
const read=(filename,encoding='utf8')=>fs.readFileSync(path.join(__dirname,filename),encoding)
const script='/*! Three.js\n'+read('Three-LICENSE.txt')+' */\n'+packed.replace(/<\/script/gi,'<\\/script')
const out=read('shell.html').replace('/* BRUSH */',read('Brush.ttf','base64'))
  .replace('/* WORLD */',()=>script)
  .replace('</html>',()=>'</html>\n<!-- Title typography\n'+read('Brush-OFL.txt').replace(/-->/g,'-- >')+'\n-->\n')
const target=process.argv[2]||path.resolve(__dirname,'../index.html')
fs.writeFileSync(target+'.tmp',out);fs.renameSync(target+'.tmp',target)
console.log(path.basename(target),Buffer.byteLength(out),'bytes')
