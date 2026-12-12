const fs=require('node:fs'),path=require('node:path'),esbuild=require('esbuild')
const result=esbuild.buildSync({
 absWorkingDir:__dirname,entryPoints:['main.js'],format:'iife',minify:true,
 bundle:true,write:false,legalComments:'none',target:['chrome99','safari16','firefox110']
})
const titleFont=fs.readFileSync(path.join(__dirname,'first-title.ttf')).toString('base64')
const shell=fs.readFileSync(path.join(__dirname,'index.html'),'utf8').replace('/* FIRST_TITLE */',titleFont)
const license=fs.readFileSync(path.join(__dirname,'Three-LICENSE.txt'),'utf8')
const script='/*! Three.js\n'+license+' */\n'+result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const fontLicense=fs.readFileSync(path.join(__dirname,'First-Title-OFL.txt'),'utf8')
const out=shell.replace('/* ATELIER */',()=>script).replace('</html>',()=>'</html>\n<!-- 首版题字授权\n'+fontLicense.replace(/-->/g,'-- >')+'\n-->')
const file=process.argv[2]||path.join(__dirname,'../index.html')
fs.writeFileSync(file,out)
console.log(path.basename(file),'·',Buffer.byteLength(out),'bytes')
