// Compare upstream tags; never execute, install or publish an unaudited download.
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,writeFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {upstream} from './prism.mjs'
import {pathToFileURL} from 'node:url'

const remote='https://github.com/RMvdesi/obsidian-prism.git'
const git=(...args)=>execFileSync('git',args,{timeout:90000,env:{...process.env,GIT_TERMINAL_PROMPT:'0'}})
const tagPattern=/^v(\d+)\.(\d+)\.(\d+)(?:-(alpha|beta|rc)\.(\d+))?$/
function version(tag){
  const [,major,minor,patch,phase,count]=tag.match(tagPattern)
  return [+major,+minor,+patch,['alpha','beta','rc',undefined].indexOf(phase),Number(count||0)]
}
export function compare(a,b){
  const v=version(b)
  return version(a).map((n,i)=>n-v[i]).find(n=>n!==0)||0
}
export function latest(refs){
  const tags=new Map()
  for(const ref of refs.trim().split('\n')){
    const [sha,name]=ref.split('\trefs/tags/')
    const tag=name?.replace(/\^\{\}$/,'')
    if(!tagPattern.test(tag))continue
    if(!tags.has(tag)||tag!==name)tags.set(tag,sha)
  }
  const tag=[...tags.keys()].sort(compare).at(-1)
  if(!tag)throw Error('未找到可识别的上游标签')
  return {tag,commit:tags.get(tag)}
}
function stage({tag,commit}){
  const base=mkdtempSync(join(tmpdir(),'codex-prism-review-'))
  const checkout=join(base,'source')
  const candidate=join(base,'candidate')
  git('init','-q',checkout)
  const get=(...args)=>git('-C',checkout,...args)
  get('fetch','-q','--no-tags','--depth=1',remote,'refs/tags/'+tag)
  if(get('rev-parse','FETCH_HEAD^{}').toString().trim()!==commit)throw Error('上游标签已变更')
  const modules={}
  for(const name of [...Object.keys(upstream.modules),'LICENSE','NOTICE','THIRD_PARTY_NOTICES.md']){
    const isScript=Object.hasOwn(upstream.modules,name)
    const dest=join(candidate,isScript?'upstream':'',name)
    const raw=get('show',commit+':'+name)
    if(isScript)modules[name]=createHash('sha256').update(raw).digest('hex')
    mkdirSync(dirname(dest),{recursive:true})
    writeFileSync(dest,raw)
  }
  writeFileSync(join(candidate,'upstream.json'),JSON.stringify({tag,commit,modules},null,2)+'\n')
  console.log('待核对的源文件',candidate)
  console.log('更新日志',join(base,'CHANGELOG.md'))
  writeFileSync(join(base,'CHANGELOG.md'),get('show',commit+':CHANGELOG.md'))
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const next=latest(git('ls-remote','--tags',remote,'v*').toString())
  console.log('本机',upstream.tag,upstream.commit,'\n上游',next.tag,next.commit)
  if(next.tag===upstream.tag&&next.commit!==upstream.commit)throw Error('同名标签指向了不同的提交，请先核对上游')
  if(compare(next.tag,upstream.tag)>0)console.log('发现新版本',remote.slice(0,-4)+'/compare/'+upstream.tag+'...'+next.tag)
  else console.log('没有更新的正式版或预发布版')
  if(process.argv.includes('--stage'))stage(next)
}
