// Opt-in smoke test on a dedicated background instance of the real signed app.
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {execFileSync,spawnSync} from 'node:child_process'
import {main,instance,windows,connect,status,remove,bundle} from './prism.mjs'

assert.deepEqual(process.argv.slice(2),['--verify'],'使用 node verify.mjs --verify，仅限后台验证实例')
const pid=await main('on')
const profile=instance()
assert.equal(profile.pid,pid)
const pages=await windows(profile)
assert.equal(pages.length,1)
const page=await connect(pages[0])
const {send,evaluate:q}=page
const dock=code=>q(`(()=>{const root=document.querySelector('#cp-dock').shadowRoot;const $=s=>root.querySelector(s);${code}})()`)
async function until(test){
  for(let i=0;i<60;i++){
    if(await q(test))return
    await wait(100)
  }
  throw Error('等待超时 '+test)
}
async function mouse(type,x,y){
  await send('Input.dispatchMouseEvent',{type,x,y,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1})
}
async function drag(selector){
  const target=await q(`(()=>{for(const n of document.querySelectorAll('${selector}')){
    const r=n.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
    if(n.contains(document.elementFromPoint(x,y))){globalThis.probe=n;return [x,y]}
  }})()`)
  assert(target,selector+' 无法命中')
  const [x,y]=target
  await mouse('mousePressed',x,y)
  try{
    for(let i=1;i<=6;i++){
      await mouse('mouseMoved',x+9*i,y-10*i)
      await wait(48)
    }
    await until(`probe.dataset.dragging==='1' && probe.getBoundingClientRect().top+probe.offsetHeight/2<${y-30}`)
    await wait(160)
  }finally{await mouse('mouseReleased',x+54,y-60)}
  await until("!document.documentElement.hasAttribute('data-ag-cs-mascot-drag') && !probe.dataset.dragging")
  await q('delete globalThis.probe')
  console.log('已验证拖动与松手',selector)
}
try{
  await send('Emulation.setFocusEmulationEnabled',{enabled:true})
  await until("document.querySelector('#cp-dock')?.shadowRoot?.querySelector('#prism')!=null")
  await dock("$('#reset').click();return true")
  await q(`[...document.querySelectorAll('aside.app-shell-left-panel button')].find(n=>n.clientWidth>100&&['新聊天','New chat'].includes(n.textContent.trim()))?.click()`)
  await until("!!document.querySelector('#cp-friends:not([hidden]) .ag-v2-mascot-actor')")
  await wait(750)
  await drag('#cp-friends .ag-v2-mascot-actor')
  await drag('#cp-friends .ag-v2-mini-crab-canvas')
  assert(await q(`[...document.querySelectorAll('main [contenteditable=true]')].some(n=>{
    const r=n.getBoundingClientRect()
    return r.width>200&&n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  })`),'输入框命中失败')
  await dock(`$('#prism').click();$('[data-pet=k]').click();$('nav').children[1].click();$('[name=glow]').click();$('[data-theme=crystal]').click();return true`)
  assert.equal((await q(status)).mascots,3)
  assert(await q("document.getElementById('cp-glow').hidden&&document.documentElement.dataset.cpPrism==='crystal'"))
  await q(bundle({personal:false}))
  assert.equal((await q(status)).mascots,3)
  assert(await q("document.getElementById('cp-glow').hidden&&document.documentElement.dataset.cpPrism==='crystal'"))
  await dock(`$('#reset').click();$('nav').children[4].click();return true`)
  assert(await dock("return !!$('#codex').childElementCount"))
  assert.equal((await q(status)).mascots,4)
  console.log('已验证编辑器、面板、开关、主题、图鉴与重新加载')
  const menu=await q(`(()=>{const b=[...document.querySelectorAll('aside.app-shell-left-panel button[aria-haspopup=menu]')].find(n=>n.clientWidth>180&&n.getBoundingClientRect().top>innerHeight-70);if(!b)return null
    const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
    return b.contains(document.elementFromPoint(x,y))?[x,y]:null})()`)
  assert(menu,'未找到账户菜单')
  await mouse('mousePressed',...menu)
  await mouse('mouseReleased',...menu)
  await until("!!document.querySelector('[role=menuitem]')")
  await q(`[...document.querySelectorAll('[role=menuitem]')].find(n=>/^(设置|Settings)/.test(n.textContent.trim()))?.click()`)
  await until("!!document.querySelector('[data-settings-panel]')?.clientWidth")
  await wait(300)
  assert(await q(`(()=>{const n=document.querySelector('[data-settings-panel]');return getComputedStyle(n).backgroundColor.startsWith('rgba(')&&getComputedStyle(n.firstElementChild).backgroundColor==='rgba(0, 0, 0, 0)'})()`))
  await q(remove)
  assert.equal(await q("document.querySelectorAll('#cp-world,#cp-dock,#cp-friends,#cp-options,#cp-styles,[data-cp-prism]').length"),0)
  console.log('已验证设置页透明度和卸载清理')
}finally{
  await send('Emulation.setFocusEmulationEnabled',{enabled:false})
  page.close()
  if(instance()?.pid===pid)execFileSync('/usr/bin/osascript',['-l','JavaScript','-e',
    'ObjC.import("AppKit");$.NSRunningApplication.runningApplicationWithProcessIdentifier('+pid+').terminate'])
  const alive=()=>spawnSync('/bin/ps',['-p',pid,'-o','pid=']).status===0
  for(let i=0;i<60&&alive();i++)await wait(400)
  assert(!alive(),'验证进程尚未退出')
}
process.exit(0)
