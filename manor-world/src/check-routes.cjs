// Headless integrity check. Imports the very same scene modules as main.js.
// No DOM or WebGL emulation: the first part is the sky, excluded below.
const assert = require('node:assert/strict')
const { buildSync } = require('esbuild')
const { outputFiles } = buildSync({
  stdin: {
    resolveDir: __dirname,
    contents: [
      "export * as T from 'three'",
      "export { seeded } from './layout.js'",
      "export { home, rooms, lookup, createPlace } from './registry.js'"
    ].join('\n')
  },
  platform: 'node', format: 'esm', bundle: true, write: false
})
const moduleURL = 'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

async function verify() {
  const { T, seeded, rooms, home, lookup, createPlace } = await import(moduleURL)
  for (const key of ['__proto__', 'constructor', '../', '']) assert.equal(lookup(key).id, home)
  const reached = new Set([home])
  for (const id of reached) {
    for (const other of Object.keys(rooms[id].edges)) reached.add(other)
  }
  assert.equal(reached.size, Object.keys(rooms).length, 'unreachable room')

  for (const mobile of [false, true]) for (const id of reached) {
    const scene = new T.Scene()
    scene.fog = new T.Fog(0xffffff, 32, 133)
    const e = {
      ...createPlace(id), T, seeded, mobile, scene, reduced: false,
      camera: new T.PerspectiveCamera(), grain: new T.Texture()
    }
    // Build meshes first: lampposts, tree trunks and the fountain register
    // their own barriers. A bare floor function would miss those obstacles.
    const parts = e.parts.slice(1).map(f => f(e))
    scene.updateMatrixWorld(true)
    let meshes = 0, probes = 0
    scene.traverse(obj => {
      if (!obj.geometry) return
      meshes++
      const { attributes, index } = obj.geometry
      const label = id + ': ' + obj.name
      assert(obj.matrixWorld.elements.every(Number.isFinite), label + ' matrix')
      for (const [name, attr] of Object.entries(attributes)) {
        assert(attr.array.every(Number.isFinite), label + ' ' + name)
        if (!attr.isInstancedBufferAttribute) assert.equal(attr.count, attributes.position.count, label)
      }
      if (index) assert(index.array.every(n => n < attributes.position.count), label + ' indices')
    })
    assert(meshes > 0, 'empty room ' + id)
    function check(x, z) {
      probes++
      assert(e.walkable(x, z) && Number.isFinite(e.floor(x, z)), id + ': blocked at ' + x + ', ' + z)
    }
    function segment(a, b) {
      const steps = Math.max(1, Math.ceil(distance(a, b) / .036))
      for (let i = 0; i <= steps; i++) {
        check(a.x + (b.x - a.x) * i / steps, a.z + (b.z - a.z) * i / steps)
      }
    }
    for (let i = 1; i < e.ribbon.length; i++) segment(e.ribbon[i - 1], e.ribbon[i])
    for (const shot of Object.values(e.shots)) {
      const pose = mobile && shot.portrait || shot
      check(pose.x, pose.z)
      for (const gate of e.portals) assert(distance(gate, pose) > gate.r + .7, id + ': unsafe arrival')
    }
    for (const gate of e.portals) {
      const target = createPlace(gate.target)
      assert(target.shots[gate.landAt], 'missing landing ' + gate.target + '#' + gate.landAt)
      assert(target.portals.some(p => p.target === id), 'no way home from ' + gate.target)
      segment(e.hub ? e.ribbon.at(-1) : e.ribbon[0], gate)
      for (let i = 0; i < 64; i++) {
        check(gate.x + gate.r * Math.cos(i * Math.PI / 32), gate.z + gate.r * Math.sin(i * Math.PI / 32))
      }
    }
    for (const part of parts) part?.dispose?.()
    console.log(mobile ? 'mobile' : 'desktop', id, 'meshes:', meshes, 'ground samples:', probes)
  }
}
verify().catch(error => { console.error(error.message); process.exitCode = 1 })
