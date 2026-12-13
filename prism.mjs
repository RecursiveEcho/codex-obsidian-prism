import {execFileSync as run,spawnSync} from 'node:child_process'
import {readFileSync,readlinkSync,mkdirSync,existsSync} from 'node:fs'
import {homedir} from 'node:os'
import {createHash} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import {pathToFileURL} from 'node:url'

const plist=(path,key)=>run('/usr/libexec/PlistBuddy',['-c','Print :'+key,path+'/Contents/Info.plist'],{encoding:'utf8'}).trim()
export const app = ['/Applications/ChatGPT.app','/Applications/Codex.app'].find(p=>
  existsSync(p+'/Contents/Info.plist') && plist(p,'CFBundleIdentifier')==='com.openai.codex')
const executable = app && plist(app,'CFBundleExecutable')
const data = homedir() + '/Library/Application Support/Codex Prism/' + (process.argv.includes('--verify') ? 'Verification' : 'Electron')
const config = homedir() + '/.gemini/config'
const source = config + '/plugins/obsidian-prism/'
const text = p => readFileSync(p, 'utf8')
const cmd = (exe,args) => run(exe,args,{encoding:'utf8'}).trim()

// The only allowed endpoint belongs to this launcher's own Electron profile.
export function instance() {
  let pid
  try { pid = readlinkSync(data + '/SingletonLock').split('-').pop() }
  catch (e) { if(e.code==='ENOENT') return; throw e }
  const ps = cmd('/bin/ps',['-Ao','pid=,comm='])
  if (!ps.split('\n').some(line => line.trim() === pid+' '+app+'/Contents/MacOS/'+executable)) return
  if(!cmd('/bin/ps',['-p',pid,'-o','args=']).includes('--user-data-dir='+data)) throw Error('独立实例目录不匹配')
  if (!existsSync(data+'/DevToolsActivePort')) return
  const port = text(data+'/DevToolsActivePort').split('\n')[0]
  if (!/^\d+$/.test(port)) throw Error('独立实例的端口记录无效')
  const owner = spawnSync('/usr/sbin/lsof',['-nP','-a','-p',pid,'-iTCP:'+port,'-sTCP:LISTEN'],{encoding:'utf8'})
  // Electron rewrites the port file shortly after acquiring the profile lock.
  if(owner.status===1&&!owner.stderr) return
  if (!owner.stdout.includes('127.0.0.1:'+port+' (LISTEN)')) throw Error('监听地址异常，已停止')
  return {pid,port}
}
function launch(show) {
  if(!app) throw Error('请先把官方 Codex 安装到 /Applications')
  mkdirSync(data,{recursive:true,mode:0o700})
  cmd('/usr/bin/codesign',['-v','--strict','-R=identifier "com.openai.codex" and anchor apple generic and certificate leaf[subject.OU] = "2DC432GLL2"',app])
  cmd('/usr/bin/open',['-n',...(show ? [] : ['-g','-j','--env','CODEX_ELECTRON_START_IN_BACKGROUND=1']),
    '--env','CODEX_ELECTRON_USER_DATA_PATH='+data,app,'--args','--user-data-dir='+data,
    '--remote-debugging-address=127.0.0.1','--remote-debugging-port=0'])
}

export async function windows({port}) {
  const host='127.0.0.1:'+port
  const targets=await (await fetch('http://'+host+'/json/list',{headers:{connection:'close'},redirect:'error',signal:AbortSignal.timeout(4000)})).json()
  return targets.filter(t=>t.type==='page' && /^app:\/\/-\/index\.html([?#]|$)/.test(t.url)
    && t.webSocketDebuggerUrl==='ws://'+host+'/devtools/page/'+t.id)
}

// Use a separate JS world. No app internals, user messages or cookies are read.
export async function connect(target) {
  const ws=new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((ok,fail)=>{ws.onopen=ok;ws.onerror=()=>fail(Error('独立实例连接失败'))})
  let seq=0
  const pending=new Map()
  ws.onmessage=({data})=>{
    const {id,error,result}=JSON.parse(data)
    if (!pending.has(id)) return
    const {ok,fail,timeout}=pending.get(id)
    clearTimeout(timeout)
    pending.delete(id)
    if(error) fail(Error(error.message))
    else ok(result)
  }
  function send(method,params={}) {
    const id=++seq
    return new Promise((ok,fail)=>{
      const timeout=setTimeout(()=>{pending.delete(id); fail(Error(method+' 超时'))},15000)
      pending.set(id,{ok,fail,timeout})
      ws.send(JSON.stringify({id,method,params}))
    })
  }
  const {frameTree}=await send('Page.getFrameTree')
  const {executionContextId}=await send('Page.createIsolatedWorld',{frameId:frameTree.frame.id,worldName:'CodexPrism'})
  async function evaluate(expression) {
    const r=await send('Runtime.evaluate',{expression,contextId:executionContextId,returnByValue:true,awaitPromise:true})
    if(r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
    return r.result.value
  }
  return {evaluate,send,close:()=>ws.close()}
}

const local = name=>text(new URL(name,import.meta.url))
export const upstream=JSON.parse(local('upstream.json'))

export function bundle({personal=true}={}) {
  const scripts=Object.entries(upstream.modules).map(([name,digest])=>{
    const js=local('upstream/'+name)
    if (createHash('sha256').update(js).digest('hex')!==digest) throw Error('Prism 源码校验失败 '+name)
    return js
  })
  const settings=path=>personal && existsSync(path) ? JSON.parse(text(path)) : {}
  const wp=settings(config+'/obsidian-prism-wallpaper.json')
  const cfg=settings(source+'config.json')
  const useImage=wp.enabled && wp.mediaType==='image' && existsSync(wp.mediaPath)
  const options={version:upstream.tag,image:useImage?'data:image/jpeg;base64,'+readFileSync(wp.mediaPath).toString('base64'):null,
    blur:wp.slots?.dark?.blurPx??7,mascot:cfg.mascot??'quad-minis',aura:cfg.darkAura??'vivid',
    spectrum:cfg.darkAuraStyle??'neon',glow:cfg.homeGlow!==false,ripples:cfg.homeRipple!==false,conversation:cfg.convRipple!=='off'}
  const args=[JSON.stringify(options),JSON.stringify(local('theme.css')),local('panel.js'),JSON.stringify(local('panel.css'))]
  return '(async()=>{\n'+scripts.join('\n;\n')+'\n;return ('+local('render.js')+')('+args.join(',')+')})()'
}
export const ready=`!!(location.protocol==='app:' && location.host==='-' && location.pathname==='/index.html' && window.top===window && document.querySelector('[data-app-shell-frame] main[data-app-shell-main-surface]'))`
export const remove=`document.getElementById('cp-world')?.dispatchEvent(new Event('cp-remove'))`
export const status=`({panel:!!document.getElementById('cp-dock'),enabled:!!document.getElementById('cp-world'),wall:document.querySelector('#cp-wall')?.dataset.renderer,visible:document.visibilityState,thread:[...document.querySelectorAll('main .thread-scroll-container')].some(e=>e.clientWidth>0),mascots:document.querySelectorAll('#cp-friends .ag-v2-mascot-actor').length})`

export async function main(action) {
  if(!['on','off','status'].includes(action)) throw Error('用法 node prism.mjs on | off | status')
  const code=action==='on'?bundle({personal:!process.argv.includes('--verify')}):null
  const build=code && createHash('sha256').update(code).digest('hex').slice(0,16)
  let proc=instance()
  if(!proc && action!=='on') return console.log('独立实例未运行')
  if(!proc) {
    launch(process.argv[3]==='--show')
    for(let i=0;!proc&&i<60;i++){
      await wait(350)
      proc=instance()
    }
    if(!proc) throw Error('未找到已启动的独立 Codex 实例')
  }
  for(let i=0;i<50;i++) {
    let count=0
    for (const t of await windows(proc)){
      const page=await connect(t)
      try {
        if (action==='on') {
          if (!await page.evaluate(ready)) continue
          if(process.argv[3]!=='--show' || await page.evaluate("document.getElementById('cp-dock')?.dataset.build")!==build){
            await page.evaluate(code)
            await page.evaluate("document.getElementById('cp-dock').dataset.build='"+build+"'")
          }
          if(!await page.evaluate("!!document.querySelector('#cp-world #cp-wall') && !!document.querySelector('#cp-dock')")) throw Error('壁纸图层未挂载')
        }
        if (action==='off') await page.evaluate(remove)
        console.log(proc.pid,await page.evaluate(status))
        count++
      } finally {page.close()}
    }
    if (count) return proc.pid
    await wait(450)
  }
  throw Error('独立 Codex 未进入主界面，未修改登录页或其他页面')
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const pid=await main(process.argv[2]||'on')
  // Only Finder's explicit user launch asks to show the independent window.
  if(pid && process.argv[3]==='--show'){
    cmd('/usr/bin/osascript',['-l','JavaScript','-e',
      'ObjC.import("AppKit");const a=$.NSRunningApplication.runningApplicationWithProcessIdentifier('+pid+');a.unhide;a.activateWithOptions(3)'])
  }
  // The one-shot launcher must relinquish its Dock slot even if Electron
  // holds an old startup socket open. Every awaited operation is complete.
  process.exit(0)
}
