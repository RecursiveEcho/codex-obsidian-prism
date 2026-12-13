// Codex Prism • independent settings and local media, 2026-12-13
(async function mountPanel({opt,defaults,apply,media,actors,css,signal}){
  const rig=globalThis.__agDualMascotRig
  const book=globalThis.__agPrismMascotCodexUi
  const host=document.createElement('div')
  host.id='cp-dock'
  document.body.append(host)
  const root=host.attachShadow({mode:'open'})
  const $=sel=>root.querySelector(sel)
  const all=sel=>[...root.querySelectorAll(sel)]
  const sw=(key,label)=>`<label>${label}<input type="checkbox" name="${key}" role="switch"></label>`
  const range=(key,label,min,max,suffix='')=>`<label>${label}<input type="range" min="${min}" max="${max}" name="${key}"><output data-unit="${suffix}"></output></label>`
  const select=(key,label,entries)=>`<label>${label}<select name="${key}">${Object.entries(entries).map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></label>`
  const glyph=`<svg width="23" height="23" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M4 12 16 3l12 9-12 17Z" stroke="#ffe2c3" stroke-width="1.6" stroke-linejoin="round"/><path fill="#ffa486" d="m4 12 12-9-5 9Z"/><path fill="#ffd39a" d="m11 12 5-9 5 9Z"/><path fill="#ff99bd" d="m4 12 7 0 5 17Z"/><path fill="#b09af6" d="m16 29 5-17 7 0Z"/><path fill="#ffd8b3" opacity=".55" d="M11 12h10l-5 17Z"/></svg>`
  const species=[['c','clawd','小蟹'],['k','cat','紫猫'],['d','dragon','小龙'],['w','whale','蓝鲸'],['minis','cowboy','迷你蟹']]
  const props=['台灯','灯笼','蜡烛','篝火','水晶','星星罐','仙人掌','沙漏','咖啡','书本','唱片']
  const tabs=['伙伴','外观','壁纸','工作区','图鉴']
  const presets={off:'全部隐藏',crab:'小蟹与紫猫',minis:'双人和迷你蟹',quad:'四人组','quad-minis':'全员出动'}
  root.innerHTML=`<style>${css}</style>
    <button id="prism" title="Prism 设置  ⌥⇧P" aria-label="Prism 设置" aria-controls="drawer" aria-expanded="false">${glyph}<span>Prism</span></button>
    <section id="drawer" role="dialog" aria-label="Prism 设置" hidden>
      <div id="grip" title="拖动调整面板宽度"></div>
      <header>${glyph}<strong>Codex Prism</strong><small>${opt.version}</small><button id="close" aria-label="关闭面板">×</button></header>
      <nav>${tabs.map((label,i)=>`<button data-tab="${i}">${label}</button>`).join('')}</nav>
      <div id="content">
        <article>
          <h3>像素伙伴</h3>
          <div id="roster">${species.map(([k,id,name])=>`<button data-pet="${k}"><canvas width="64" height="52"></canvas>${name}</button>`).join('')}</div>
          <p>可以拖起、抛出或叠放。长按摸摸，右键喂甜甜圈，按住 Option 点击喂咖啡。</p>
          ${select('mascot','伙伴组合',presets)}
          ${select('camp','领队',{gemini:'紫猫',claude:'小蟹',gpt:'小龙',deepseek:'蓝鲸'})}
          ${select('habitat','场景摆件',{auto:'随时间变化',...Object.fromEntries(rig.HABITAT_MODES.map((v,i)=>[v,props[i]]))})}
          ${sw('winter','小蟹冬装')}
          ${sw('typing','回应打字和标点')}
          <h3>互动</h3>
          <div class="actions">${Object.entries({stack:'叠罗汉',unstack:'归位',toss:'抛起',theater:'小剧场',feedDonut:'甜甜圈',feedCoffee:'咖啡',doze:'打盹',wake:'唤醒'}).map(([k,v])=>`<button data-act="${k}">${v}</button>`).join('')}</div>
        </article>
        <article hidden>
          <h3>界面色调</h3>
          <div id="palette">${[['obsidian','黑曜石','#131116','#f08b55'],['warm','暖炭灰','#382820','#fdc480'],['crystal','日光水晶','#dae5f9','#628ed9'],['alabaster','雪花石膏','#f8ebd8','#d2945b']].map(([id,name,c,a])=>`<button data-theme="${id}"><i style="background:linear-gradient(115deg,${c} 67%,${a} 68%)"></i>${name}</button>`).join('')}</div>
          <h3>光晕与涟漪</h3>
          ${sw('glow','地平线光晕')}
          ${select('aura','光晕浓度',{subtle:'轻柔',balanced:'均衡',vivid:'鲜明'})}
          ${select('spectrum','光谱',{neon:'霓虹',default:'棱镜',warm:'暖焰',cobalt:'钴蓝',iris:'鸢尾',amber:'琥珀',mono:'石墨'})}
          ${range('ambient','环境光',0,100,'%')}
          ${sw('ripples','首页字符涟漪')}
          ${sw('conversation','会话字符涟漪')}
          ${sw('motion','动态效果')}
          <p>开启动态效果时仍会遵循系统的「减少动态效果」。</p>
        </article>
        <article hidden>
          <h3>壁纸</h3>
          <div class="actions two"><button id="pick">选取图片或视频</button><button id="original">还原默认壁纸</button></div>
          <input id="file" type="file" hidden accept="image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm">
          <p id="source"></p>
          ${sw('wallpaper','显示壁纸')}
          ${select('fit','图片布局',{cover:'铺满',contain:'完整显示'})}
          ${range('opacity','不透明度',0,100,'%')}
          ${range('exposure','曝光',40,135,'%')}
          ${range('focalX','横向焦点',0,100,'%')}
          ${range('focalY','纵向焦点',0,100,'%')}
          ${range('blur','阅读区柔焦',0,18,' px')}
          ${range('grain','颗粒',0,100,'%')}
          <p>媒体只保存在本机独立窗口中。视频静音循环，在后台自动暂停。</p>
        </article>
        <article hidden>
          <h3>模型与推理</h3>
          ${select('picker','模型菜单',{native:'原生列表',flat:'平面网格',keys:'立体键帽'})}
          ${sw('slider','推理强度光轨')}
          <p>在输入框下方打开模型菜单，再点当前模型展开。选项和用量以 Codex 实际提供的为准。</p>
          <h3>阅读与布局</h3>
          ${range('sidebar','侧栏底色',10,95,'%')}
          ${range('composer','输入框底色',15,95,'%')}
          ${range('settings','设置页底色',10,95,'%')}
          ${range('textSize','正文大小',12,22,' px')}
          ${select('font','界面字体',{default:'跟随系统',pingfang:'苹方',song:'宋体',mono:'等宽'})}
          ${select('code','代码字体',{jetbrains:'JetBrains Mono',menlo:'Menlo',system:'系统等宽'})}
          ${sw('ligatures','代码连字')}
          ${sw('compact','紧凑侧栏')}
          ${sw('bubble','用户消息玻璃气泡')}
          ${sw('smooth','平滑滚动')}
          <p>拖动面板左边缘可改变宽度。使用 ⌥⇧P 开关面板，Esc 收起。</p>
        </article>
        <article hidden>
          <h3>伙伴羁绊与互动图鉴</h3>
          <div id="codex"></div>
        </article>
      </div>
      <footer><div>基于 <a href="https://github.com/RMvdesi/obsidian-prism" target="_blank" rel="noopener noreferrer">Obsidian Prism</a> · <a href="https://github.com/RMvdesi" target="_blank" rel="noopener noreferrer">@RMvdesi</a><br><span id="saved" role="status">本机自动保存 · GPL-3.0</span></div><button id="reset">恢复默认</button></footer>
    </section>`
  for(const [key,kind] of species){
    const ctx=$(`[data-pet="${key}"] canvas`).getContext('2d')
    if(key==='minis') rig.mascotArt.drawMiniCrab(ctx,kind,null,10,8,3)
    else rig.mascotArt.drawMainActor(ctx,kind,'idle',0,7,5,3)
  }
  let codex,restoreFocus
  const save=(k,v)=>{
    if(k!=='width')apply(k,v)
    else opt.width=v
    const overrides=Object.fromEntries(Object.keys(defaults).filter(n=>opt[n]!==defaults[n]).map(n=>[n,opt[n]]))
    localStorage.setItem('codex-prism-v1',JSON.stringify(overrides))
    $('#saved').textContent='已在本机保存 · GPL-3.0'
    reflect()
  }
  function reflect(){
    const pets=rig.parseMascotSpec(opt.mascot)
    for(const b of all('[data-pet]'))b.setAttribute('aria-pressed',!!pets[b.dataset.pet])
    for(const b of all('[data-theme]'))b.setAttribute('aria-pressed',opt.theme===b.dataset.theme)
    for(const b of all('[data-act]'))b.disabled=!(pets.c||pets.k||pets.d||pets.w)
    const list=$('[name=mascot]')
    list.querySelector('[data-custom]')?.remove()
    if(!Object.hasOwn(presets,opt.mascot)){
      const o=new Option('自选组合',opt.mascot)
      o.dataset.custom=''
      list.add(o)
    }
    for(const el of all('[name]')){
      const v=opt[el.name]
      if(el.type==='checkbox')el.checked=v
      else {
        el.value=v
        if(el.type==='range')el.nextElementSibling.textContent=Math.round(v)+el.nextElementSibling.dataset.unit
      }
    }
    $('#drawer').style.width=opt.width+'px'
    $('#source').textContent=opt.custom?'使用本机选取的媒体':opt.image?'使用反重力的图片壁纸':'使用内置渐变背景'
  }
  function tab(i){
    all('nav button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
    all('article').forEach((b,j)=>b.hidden=i!==j)
    $('#content').scrollTop=0
    if(i===4&&!codex)codex=book.mountCodexPanel({container:$('#codex'),getLang:()=>'zh-CN'})
  }
  function open(show,focus=true){
    $('#drawer').hidden=!show
    $('#prism').hidden=show
    $('#prism').setAttribute('aria-expanded',show)
    if(show){
      restoreFocus=document.activeElement
      $('#close').focus({preventScroll:true})
    }else if(focus&&restoreFocus?.isConnected)restoreFocus.focus({preventScroll:true})
  }
  root.addEventListener('click',async e=>{
    const b=e.target.closest('button')
    if(!b)return
    const d=b.dataset
    if(b.id==='prism')open(true)
    if(b.id==='close')open(false)
    if(d.tab!==undefined)tab(+d.tab)
    if(d.pet){
      const pets=rig.parseMascotSpec(opt.mascot)
      pets[d.pet]=pets[d.pet]?0:1
      save('mascot',rig.encodeMascotSpec(pets))
    }
    if(d.act)actors()?.triggerDemo(d.act)
    if(d.theme)save('theme',d.theme)
    if(b.id==='pick')$('#file').click()
    if(b.id==='original')await choose(null)
    if(b.id==='reset'){
      if(opt.custom)await choose(null)
      for(const [k,v] of Object.entries(defaults))if(opt[k]!==v)apply(k,v)
      localStorage.removeItem('codex-prism-v1')
      reflect()
      $('#saved').textContent='已恢复默认 · GPL-3.0'
    }
  })
  root.addEventListener('input',e=>{
    const el=e.target
    if(el.name)save(el.name,el.type==='checkbox'?el.checked:el.type==='range'?el.valueAsNumber:el.value)
  })
  async function choose(file){
    try{
      await media(file)
      save('custom',!!file)
      save('wallpaper',true)
    }catch(e){$('#source').textContent='壁纸加载失败 · '+e.message}
  }
  $('#file').onchange=async e=>{
    const file=e.target.files[0]
    if(file)await choose(file)
    e.target.value=''
  }
  const grip=$('#grip')
  grip.onpointerdown=e=>grip.setPointerCapture(e.pointerId)
  grip.onpointermove=e=>{
    if(grip.hasPointerCapture(e.pointerId))save('width',Math.round(Math.min(560,Math.max(380,innerWidth-e.clientX-12))))
  }
  window.addEventListener('keydown',e=>{
    if(e.altKey&&e.shiftKey&&e.code==='KeyP'&&!e.repeat){
      e.preventDefault(); e.stopPropagation(); open($('#drawer').hidden)
    }else if(!$('#drawer').hidden&&e.key==='Escape'){
      e.preventDefault();e.stopPropagation();open(false)
    }
  },{capture:true,signal})
  document.addEventListener('pointerdown',e=>{
    if(!$('#drawer').hidden&&!e.composedPath().includes(host)&&!e.target.closest('#cp-friends'))open(false,false)
  },{capture:true,signal})
  signal.addEventListener('abort',()=>{codex?.dispose();host.remove()},{once:true})
  reflect()
  tab(0)
})
