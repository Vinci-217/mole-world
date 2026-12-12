const fs=require('fs'),read=n=>fs.readFileSync(n,'utf8')
const files=['garden','props','places','outpost','grove','academy','lake','weather','surround','archive','portals','cast','epic-horizon','lookouts','folio','walk']
const code=files.map(f=>read(f+'.js')).join('\n').replace('__SHOTS__',()=>JSON.stringify(Array.from({length:9},(_,i)=>'data:image/jpeg;base64,'+fs.readFileSync(i+'.jpg').toString('base64'))))
const bundle=require('esbuild').buildSync({stdin:{contents:code,resolveDir:__dirname},bundle:true,minify:true,write:false}).outputFiles[0].text
fs.writeFileSync(process.argv[2]||'../index.html',read('index.html').replace('__FONT__',fs.readFileSync('title.ttf').toString('base64')).replace('__BUNDLE__',()=>bundle).replace('__LICENSE__',()=>read('Three-LICENSE.txt')+'\n'+read('OFL.txt')))
