const fs = require('node:fs')
const path = require('node:path')
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8')
const js = require('esbuild').buildSync({
  stdin: { contents: read('main.js'), resolveDir: __dirname },
  bundle: true, format: 'iife', target: 'es2020', minify: true, write: false
}).outputFiles[0].text
const html = read('index.html')
  .replace('/* APP */', () => js.replace(/<\/script/ig, '<\\/script'))
  .replace('<!-- LICENSE -->', () => '<!--\n' + read('Three-LICENSE.txt') + '\n-->')
const file = path.resolve(process.argv[2] || path.join(__dirname, '../index.html'))
fs.writeFileSync(file, html)
console.log('Built', file, Buffer.byteLength(html), 'bytes')
