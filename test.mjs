import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import {Script} from 'node:vm'
import {bundle,upstream} from './prism.mjs'
import {latest,compare} from './sync.mjs'

const payload=bundle({personal:false})
new Script(payload)
assert(!payload.includes('data:image/jpeg;base64,'))
const require=createRequire(import.meta.url)
const rig=require('./upstream/dual-mascot-rig.js')
const book=require('./upstream/src/runtime/mascot-bond-core.js')
const ripple=require('./upstream/ripple-core.js')
const webgl=require('./upstream/vendor/wallpaper/webgl-stage.js')
for(const fn of [rig.mountDualMascotStage,ripple.mountBrandHorizonGlow,ripple.createWaveField,
  ripple.createGlyphField,webgl.createWebglStageRenderer,book.mountRigBond])assert.equal(typeof fn,'function')
assert.equal(rig.HABITAT_MODES.length,11)
assert.equal(book.CODEX_CATALOG.length,18)
for(let n=0;n<32;n++){
  const roster={c:n&1,k:(n>>1)&1,d:(n>>2)&1,w:(n>>3)&1,minis:!!(n&16)}
  assert.deepEqual(rig.parseMascotSpec(rig.encodeMascotSpec(roster)),roster)
}
assert(compare('v1.1.0','v1.1.0-beta.2')>0)
assert(compare('v1.1.0-beta.11','v1.1.0-beta.2')>0)
assert(compare('v1.10.0','v1.9.0')>0)
assert.deepEqual(latest('a\trefs/tags/v2.0.0\nb\trefs/tags/v2.0.0^{}\nc\trefs/tags/v2.0.0-beta.2'),{tag:'v2.0.0',commit:'b'})
const css=readFileSync(new URL('theme.css',import.meta.url),'utf8')
assert.match(css,/\[data-settings-panel\]/)
assert(!css.includes('#cp-friends * {pointer-events:none!important}'))
console.log('OK · '+upstream.tag+' · '+Object.keys(upstream.modules).length+' 个模块校验通过，32 种组合、图鉴、场景和版本比较通过')
