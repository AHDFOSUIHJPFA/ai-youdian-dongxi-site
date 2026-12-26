'use strict';
const $ = selector=>document.querySelector(selector)
const html = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const paths = {
  film:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm5 5 6 4-6 4Z',
  upload:'M12 16V3m-5 5 5-5 5 5M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
  lock:'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
  spark:'M10 3 8 9 2 11l6 2 2 7 2-7 6-2-6-2ZM19 2v5m-2.5-2.5h5M19 16v5m-2.5-2.5h5',
  history:'M3 11a9 9 0 1 1 2.6 7M3 5v6h6m3-4v6l3 2',
  search:'M20.5 20.5 16 16M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
  copy:'M9 8h10a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1ZM15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h1',
  file:'M14 2.5H6a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Zm0 0V9h6M8 13h8m-8 4h6',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
  expand:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  layers:'M3 7l9-5 9 5-9 5-9-5Zm0 5 9 5 9-5M3 17l9 5 9-5',
  arrow:'M5 12h14m-6-6 6 6-6 6', next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',
  close:'m6 6 12 12M18 6 6 18',link:'M6 18 18 6M7 6h11v11',
  news:'M4 4h13v16H5a2 2 0 0 1-2-2V4Zm13 4h4v10a2 2 0 0 1-4 0M7 9h6m-6 4h6m-6 4h3',
  calendar:'M6 5h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3ZM3 10h18M8 3v4m8-4v4',
  image:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 14 5-5 4 4 4-5 5 5M14 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0'
}
const ico = name=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=ico(el.dataset.icon))
const notice=$("#toast")
let catalog=[], meta, issue, channel='xhs', photo=0, ticket=0, toastTimer
const app=$('#app'), lib=$('#library'), box=$('#lightbox')
const ver=m=>'?v='+m.version
const src=(i,m=meta)=>`media/${m.id}/0${i+1}.png${ver(m)}`
const preview=(i,m=meta)=>m.previews ? src(i,m).replace('.png?', '.webp?') : src(i,m)
const zip=m=>`packs/${m.id}.zip${ver(m)}`
const humanDay=d=>d.slice(0,4)+' 年 '+Number(d.slice(5,7))+' 月 '+Number(d.slice(8,10))+' 日'
const goTop=()=>scrollTo({top:0,behavior:'instant'})
const fullText=c=>[c.title,c.body,c.tags?.join(' ')].filter(Boolean).join('\n\n')
const channels={xhs:'小红书',wechat:'微信公众号'}
function toast(msg){
  const t=notice
  clearTimeout(toastTimer)
  ;(box.open ? box : document.body).append(t)
  t.textContent=msg
  t.hidden=false
  toastTimer=setTimeout(()=>{t.hidden=true},2350)
}
function copyBtn(label,part,icon='copy'){
  return `<button data-do="text" data-part="${part}">${ico(icon)}${label}</button>`
}
function imageActions(i){
  return `<div class="picbuttons"><button data-do="picture" data-i="${i}" aria-label="复制第 ${i+1} 张图片" title="复制图片">${ico('copy')}复制</button>
    <a download="AI有点东西-${meta.id}-0${i+1}.png" href="${src(i)}" aria-label="下载第 ${i+1} 张图片" title="下载 PNG">${ico('download')}下载</a></div>`
}
function picture(p,i){
  return `<figure class="pic p${i}"><button class="zoom" data-do="zoom" data-i="${i}" aria-label="预览第 ${i+1} 张图片，${html(p.title)}">
     <img src="${preview(i)}" alt="${html(p.alt)}" decoding="async"><span>${ico('expand')}</span></button>${imageActions(i)}</figure>`
}
function newsCard(n,i){
  return `<article class="news-card">
   <div class="news-head"><span class="rank">${i?'备选 '+i:'本期主推'}</span><time>事件日期　${html(n.date)}</time></div>
   <h3>${html(n.title)}</h3><p>${html(n.summary)}</p>
   <dl><dt>开放范围</dt><dd>${html(n.access)}</dd><dt>使用限制</dt><dd>${html(n.limits)}</dd></dl>
   <div class="refs">${n.links.filter(l=>/^https:\/\//.test(l.url)).map(l=>`<a target="_blank" rel="noopener noreferrer" href="${html(l.url)}">${html(l.name)} · ${html(l.date)} ${ico('link')}</a>`).join('')}</div>
   </article>`
}
function renderNote(){
  const c=issue[channel]
  const tabs=Object.keys(channels).filter(k=>issue[k])
  $('#compose').innerHTML=`<div class="switch">${tabs.map(k=>`<button class="tab" data-do="switch" data-kind="${k}" aria-pressed="${channel===k}">
   ${k==='xhs'?'<span class="xmark" aria-hidden="true">小红书</span>':'<span class="wmark" aria-hidden="true"></span>'}${channels[k]}${k==='xhs'?'笔记':''}</button>`).join('')}</div>
  <div class="actions"><small>共 ${Array.from(fullText(c)).length} 字</small><span class="right"></span>
  <button class="ghost" data-do="txt">${ico('download')}下载 TXT</button><button data-do="text" data-part="full" class="solid">${ico('copy')}复制全文</button></div>
  <div class="writing">
    <div class="labelrow"><span>标题</span>${copyBtn('复制标题','title')}</div>
    <h2>${html(c.title)}</h2>
    <div class="labelrow"><span>正文</span>${copyBtn('复制正文','body')}</div>
    <div class="prose">${c.body.split(/\n\n+/).map(p=>`<p>${html(p)}</p>`).join('')}</div>
    ${c.tags?`<div class="labelrow"><span>话题</span>${copyBtn('复制话题','tags')}</div><p class="tags">${html(c.tags.join(' '))}</p>`:''}
    ${!issue.wechat?'<p class="muted">这期周报只收录了小红书笔记和配图。</p>':''}
  </div>`
}
function comparison(m, labels){
  const [before,after]=labels.map(html)
  const path='media/'+m.id+'/'
  return `<figure class="compare">
    <div class="pair" style="--split:50%">
      <img src="${path}after.webp${ver(m)}" alt="${after}">
      <img class="original" src="${path}hero.webp${ver(m)}" alt="${before}">
      <span aria-hidden="true"></span>
      <input id="compare-range" type="range" min="0" max="100" value="50" aria-label="调整前后画面分界" aria-valuetext="原图 50%，改图 50%">
    </div>
    <figcaption><button data-do="split" data-at="100">看原图</button>
      <button data-do="split" data-at="50">↔ 拖动对比</button>
      <button data-do="split" data-at="0">看改图</button></figcaption>
  </figure>`
}
function splitAt(value){
  const control=$('#compare-range')
  if(!control)return
  control.value=value
  control.parentElement.style.setProperty('--split',control.value+'%')
  control.previousElementSibling.hidden=control.value==='100'||control.value==='0'
  control.setAttribute('aria-valuetext','原图 '+control.value+'%，改图 '+(100-control.value)+'%')
}
document.addEventListener('input',e=>{
  if(e.target.id==='compare-range')splitAt(e.target.value)
})
function listening(m){
  const p='media/'+m.id+'/'
  return `<figure class="sound-clip">
    <video id="soundFilm" playsinline controls preload="metadata" aria-label="小熊猫邮差听辨短片，前 8 秒是 A 版，后 8 秒是 B 版" poster="${preview(0,m)}" src="${p}listen.mp4${ver(m)}"></video>
  </figure>`
}
function soundActions(m){
  const p='media/'+m.id+'/'
  const mix=(id,label)=>`<span>${label} 版 <a href="${p}${id}.mp3${ver(m)}" download="${m.id}-${id}.mp3" aria-label="下载 ${label} 版 MP3">MP3</a> · <a href="${p}${id}.wav${ver(m)}" download="${m.id}-${id}.wav" aria-label="下载 ${label} 版 WAV">WAV</a></span>`
  return `<div class="listen-actions">
    <button data-do="listen" data-at="0"><span aria-hidden="true">▶</span> 从 A 开始</button>
    <button data-do="listen" data-at="8"><span aria-hidden="true">▶</span> 从 B 开始</button>
    <a href="${p}listen.mp4${ver(m)}" download="小熊猫邮差-${m.id}.mp4">${ico('download')}16 秒短片</a>
  </div><div class="mix-links">${mix('a','A')}${mix('b','B')}</div>`
}
function playVersion(at){
  const film=$('#soundFilm')
  if(!film)return
  film.currentTime=Number(at)
  film.play().catch(()=>toast('请点短片上的播放键，或下载后试听'))
  film.scrollIntoView({block:'nearest'})
}
// The product calendar is independent of news issue dates.
let drops=[], selectedDrop, pendingDrops
const onVideoPage=()=>/^#douyin(?:-\d{4}-\d{2}-\d{2})?$/.test(location.hash)
function validMovieParts(v,date=''){
  if(date>='2026-12-27'||v.storage!==undefined||v.fps!==undefined){
    if(v.storage!=='repository'||v.fps!==60||v.frames!==3600||!v.parts||
       v.videoBitrate<15000000||v.videoBitrate>20000000)return false
  }
  if(v.parts===undefined)return true
  return Number.isSafeInteger(v.videoBitrate)&&v.videoBitrate>=8000000&&
    Array.isArray(v.parts)&&v.parts.length>0&&v.parts.length<=99&&
    v.parts.every(p=>Number.isSafeInteger(p.bytes)&&p.bytes>0&&/^[a-f0-9]{64}$/.test(p.sha256))&&
    v.parts.reduce((sum,p)=>sum+p.bytes,0)===v.bytes
}
function videoIndex(){
  if(!pendingDrops)pendingDrops=fetchOK('douyin/index.json',{cache:'no-cache'}).then(r=>r.json()).then(data=>{
    if(!Array.isArray(data))throw Error('视频目录异常')
    const good=data.filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d?.date)&&Array.isArray(d.items)&&
      d.items.length===2&&['AM60','AM30'].every((model,i)=>{
        const v=d.items[i]
        return v&&v.model===model&&typeof v.title==='string'&&v.title.trim()&&Array.isArray(v.tags)&&v.tags.length&&
          v.duration===60&&v.width===1920&&v.height===1080&&v.bytes>0&&validMovieParts(v,d.date)&&[v.sha256,v.posterSha256].every(h=>/^[a-f0-9]{64}$/.test(h))
      }))
    if(!good.length||good.length!==data.length)throw Error('视频资料不完整')
    drops=good.sort((a,b)=>b.date.localeCompare(a.date))
    return drops
  }).finally(()=>{pendingDrops=null})
  return pendingDrops
}
function movieFile(date,v,poster=false){
  const ext=poster?'jpg':'mp4'
  const rev=(poster?v.posterSha256:v.sha256).slice(0,12)
  return `douyin/${date}/${v.model.toLowerCase()}.${ext}?v=${rev}`
}
// Both actions use the same checked bytes. Do not fetch a video until requested.
async function assembleFilm(date,v,progress,signal){
  const prefix=v.storage==='repository'
    ? `https://raw.githubusercontent.com/AHDFOSUIHJPFA/ai-youdian-dongxi-site/main/video-parts/${date}/${v.model.toLowerCase()}.mp4`
    : movieFile(date,v).split('?')[0]
  const data=new Array(v.parts.length)
  const loaded=v.parts.map(()=>0)
  let next=0
  async function readPart(i){
    const p=v.parts[i]
    const url=prefix+'.part'+String(i+1).padStart(2,'0')+'?v='+p.sha256.slice(0,12)
    for(let attempt=0;attempt<3;attempt++){
      try{
        const r=await fetchOK(url,{signal,credentials:'omit',cache:attempt?'reload':'default'})
        const buf=new Uint8Array(p.bytes)
        let size=0
        const reader=r.body.getReader()
        while(true){
          const {done,value}=await reader.read()
          if(done)break
          buf.set(value,size)
          size+=value.length
          loaded[i]=size
          progress(loaded.reduce((a,b)=>a+b,0))
        }
        if(size!==p.bytes)throw Error('分段长度异常')
        const hash=await crypto.subtle.digest('SHA-256',buf)
        const hex=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('')
        if(hex!==p.sha256)throw Error('分段校验失败')
        data[i]=new Blob([buf])
        return
      }catch(err){
        if(signal.aborted||attempt===2)throw err
        loaded[i]=0
        await new Promise(resolve=>setTimeout(resolve,600*(attempt+1)))
      }
    }
  }
  async function worker(){
    while(next<data.length)await readPart(next++)
  }
  await Promise.all([worker(),worker(),worker()])
  const video=new Blob(data,{type:'video/mp4'})
  if(video.size!==v.bytes)throw Error('视频不完整')
  return video
}
const closeFilms=[]
function setupMovie(card,date,v){
  const video=card.querySelector('video'),play=card.querySelector('.film-start')
  const save=card.querySelector('.film-fetch'),label=play.querySelector('span')
  const meta=save.querySelector('small'),size=meta.textContent
  let url,active,download=false,preview=false,percentage=-1
  function progress(bytes){
    const p=Math.min(99,Math.floor(100*bytes/v.bytes))
    if(p===percentage)return
    percentage=p
    label.textContent='加载中 '+p+'%'
    meta.textContent=p+'%'
  }
  function storeFilm(){
    const link=document.createElement('a')
    link.href=url
    link.download=save.dataset.filename
    document.body.append(link)
    link.click()
    link.remove()
  }
  async function start(wantDownload){
    if(url){if(wantDownload)storeFilm();return}
    if(wantDownload)download=true
    else preview=true
    save.disabled=download
    play.disabled=preview
    if(active)return
    active=new AbortController()
    percentage=-1
    progress(0)
    try{
      const file=await assembleFilm(date,v,progress,active.signal)
      if(active.signal.aborted)return
      url=URL.createObjectURL(file)
      if(download)storeFilm()
      if(!card.isConnected){setTimeout(()=>URL.revokeObjectURL(url),60000);return}
      video.src=url
      video.controls=true
      play.hidden=true
      if(preview)video.play().catch(()=>toast('已加载，请点播放'))
    }catch{
      if(!active.signal.aborted)toast(v.model+' 视频加载失败，点击重试')
      active.abort()
    }finally{
      save.disabled=play.disabled=download=preview=false
      label.textContent=''
      meta.textContent=size
      active=null
    }
  }
  save.onclick=()=>start(true)
  play.onclick=()=>start(false)
  closeFilms.push(()=>{
    if(!download)active?.abort()
    if(url)setTimeout(()=>URL.revokeObjectURL(url),60000)
  })
}
function promoEntry(){
  return `<button class="promo-entry" data-do="video"><span class="entry-icon">${ico('film')}</span>
    <strong>抖音视频</strong><span class="entry-products">AM60 <i></i> AM30</span>
    <span class="entry-hint">下载横屏视频和封面，复制标题和话题</span>
    <span class="entry-right"><span id="promo-date"></span>${ico('arrow')}</span></button>`
}
function videoCard(v,date){
  const id=v.model
  const copy=(part,label,cls='')=>`<button class="${cls}" data-do="copy-video" data-model="${id}" data-part="${part}" aria-label="${id} ${label}">${ico('copy')}${label}</button>`
  const size=(v.bytes/1000000).toFixed(1)+' MB'
  const cover=movieFile(date,v,true)
  const film=movieFile(date,v)
  const quality=v.parts?'<span class="film-rate">'+(v.videoBitrate/1e6).toFixed(2)+' Mbps</span>':''
  const play=v.parts?`<button class="film-start" aria-label="播放 ${id} 高码率视频"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5 L19 12 L8 19 Z"/></svg><span aria-live="polite"></span></button>`:''
  const save=v.parts?
    `<button class="ghost film-fetch" aria-label="下载 ${id} 高码率视频（MP4，${size}）" data-filename="${id}-${date}.mp4">${ico('download')}下载视频 <small>${size}</small></button>`:
    `<a class="ghost" aria-label="下载 ${id} 视频（MP4，${size}）" href="${film}" download="${id}-${date}.mp4">${ico('download')}下载视频 <small>${size}</small></a>`
  return `<article class="card movie-card" id="film-${id}" aria-label="${id} 宣传视频">
    <div class="movie-heading"><h2>${id}</h2><span>${v.duration} 秒</span><span>16:9</span><span>1080P${v.fps===60?' · 60 FPS':''}</span>${quality}</div>
    <div class="screen"><video playsinline preload="none" aria-label="${id} · ${html(v.title)}" poster="${cover}" ${v.parts?'':('controls src="'+film+'"')}></video>${play}</div>
    <div class="movie-info">
      <div class="movie-label">抖音标题${copy('title','复制标题')}</div>
      <h3>${html(v.title)}</h3>
      <div class="movie-label">话题${copy('tags','复制话题')}</div>
      <p class="hashes">${v.tags.map(t=>`<span>${html(t)}</span>`).join(' ')}</p>
    </div>
    <div class="movie-actions">
      ${save}
      <a class="ghost" aria-label="下载 ${id} 封面（JPG，1920 × 1080）" href="${cover}" download="${id}-${date}-封面.jpg">${ico('image')}下载封面</a>
      ${copy('both','复制标题和话题','solid copy-both')}
    </div>
  </article>`
}
const privateOrigin='https://ai-video-style-am6030-9cf6.plum-stoat-8308.chatgpt.site'

// The desk only holds a local selection. A new tab must acknowledge the handoff
// before we release it, and separately confirm any saved settings.
function setupReference(){
  const shelf=$('.video-shelf'),pick=$('#ref-pick'),input=$('#ref-input')
  const panel=$('#ref-panel'),name=$('#ref-name'),status=$('#ref-status')
  const send=$('#ref-send'),cancel=$('#ref-cancel')
  const direct=$('#ref-direct'),instant=$('#ref-instant'),help=$('#ref-help')
  let file,tab,timer,sent=false,generating=false
  function stop(){
    window.removeEventListener('message',message)
    clearTimeout(timer)
    file=tab=null
    sent=false
    input.value=''
    name.textContent=''
    send.hidden=instant.hidden=true
    direct.hidden=help.hidden=false
    cancel.textContent='收起'
  }
  function dismiss(){
    stop()
    status.textContent=''
    panel.hidden=true
  }
  function fallback(){
    stop()
    status.textContent=generating
      ? '未确认传送。请在私密页登录后重新选片。若未打开新标签页，请点上方「立即生成」。'
      : '未确认传送。可在已打开的私密页直接选片，或点「管理参考」登录后重新选择。'
  }
  function message(event){
    if(!tab||event.source!==tab||event.origin!==privateOrigin)return
    const data=event.data
    if(data?.type==='am-reference-ready'&&file&&!sent){
      try{
        tab.postMessage({type:'am-reference-file',file},privateOrigin)
        sent=true
        cancel.textContent='收起'
        status.textContent='已发送到私密页，正在等待接收确认。'
      }catch{fallback()}
    }else if(data?.type==='am-reference-received'&&sent&&file){
      file=null
      name.textContent=''
      status.textContent=generating
        ? '私密页已收到视频。请在那边确认生成，完成前保持私密页开启。'
        : '私密页已收到视频。请在那边选择型号并确认保存。'
      clearTimeout(timer)
      timer=setTimeout(dismiss,15*60*1000)
    }else if(data?.type==='am-reference-saved'&&sent&&!file&&Array.isArray(data.models)){
      const saved=['AM60','AM30'].filter(model=>data.models.includes(model))
      if(!saved.length)return
      dismiss()
      toast(saved.join('、')+(generating?' 参考已保存，生成进度请查看私密页':' 参考已保存，下次生成时生效'))
    }
  }
  function choose(files){
    if(!files?.length)return
    const video=files[0]
    const valid=files.length===1&&video.size>0&&
      (video.type.startsWith('video/')||/\.(mp4|mov|webm|m4v|mkv|avi|mpeg|mpg|3gp|mts|m2ts)$/i.test(video.name))
    stop()
    panel.hidden=false
    if(!valid){
      status.textContent='请选择一个非空的视频文件，例如 MP4、MOV 或 WebM。'
      return
    }
    file=video
    name.textContent=file.name
    status.textContent='在私密页确认生成，完成前请保持该页开启。也可只保存参考，默认两款沿用，直到更换或清除。'
    send.hidden=instant.hidden=false
    direct.hidden=help.hidden=true
    cancel.textContent='取消'
  }
  input.onchange=()=>choose(input.files)
  pick.onclick=()=>input.click()
  shelf.ondragover=e=>{
    if(!Array.from(e.dataTransfer.types).includes('Files'))return
    e.preventDefault()
    e.dataTransfer.dropEffect='copy'
    pick.classList.toggle('dragging',true)
  }
  shelf.ondragleave=e=>{
    if(!shelf.contains(e.relatedTarget))pick.classList.toggle('dragging',false)
  }
  shelf.ondrop=e=>{
    e.preventDefault()
    pick.classList.toggle('dragging',false)
    choose(e.dataTransfer.files)
  }
  cancel.onclick=()=>{dismiss();pick.focus()}
  function handoff(wantInstant){
    if(!file||tab)return
    generating=wantInstant
    send.hidden=instant.hidden=true
    const destination=privateOrigin+'/?from=desk'+(generating?'&instant=1':'')
    try{tab=window.open(destination,'_blank')}catch{}
    if(!tab){fallback();return}
    status.textContent=generating
      ? '请在私密页确认生成，完成前保持该页开启。登录后若未带入视频，请重新选片。'
      : '请在新标签页登录并确认。若未自动带入视频，可在私密页直接选片。'
    window.addEventListener('message',message)
    timer=setTimeout(fallback,90000)
  }
  send.onclick=()=>handoff(false)
  instant.onclick=()=>handoff(true)
  window.addEventListener('pagehide',dismiss)
  closeFilms.push(()=>{
    window.removeEventListener('pagehide',dismiss)
    dismiss()
  })
}
function showMovies(day){
  selectedDrop=day
  const latest=day.date===drops[0].date
  document.title='AM60 和 AM30 抖音视频 · '+day.date+' · AI有点东西'
  $('#latest').classList.toggle('active',false)
  $('#archive').classList.toggle('active',false)
  $('#movies').classList.toggle('active',true)
  const when=drops.length>1?`<label class="date-picker">${ico('calendar')}<select aria-label="选择视频日期" id="movie-date">
    ${drops.map(d=>`<option value="${d.date}"${d.date===day.date?' selected':''}>${d.date}${d===drops[0]?' · 最新':''}</option>`).join('')}
    </select></label>`:`<time class="date-picker" datetime="${day.date}">${ico('calendar')}${humanDay(day.date)}</time>`
  app.innerHTML=`<section class="video-shelf" aria-label="每日两条抖音视频">
    <div class="movie-title"><h1>抖音视频</h1>${when}
    ${!latest?'<button class="back-latest" data-do="video">回到最新</button>':''}
    <div class="ref-actions">
      <input id="ref-input" type="file" accept="video/*,.mp4,.mov,.webm,.m4v" hidden>
      <button id="ref-pick" aria-controls="ref-panel">${ico('upload')}参考视频<small>点击或拖入</small></button>
      <a href="${privateOrigin}/" target="_blank" rel="noopener noreferrer" title="在私密页查看、更换或清除参考视频">${ico('lock')}管理参考</a>
      <a id="ref-direct" class="solid" href="${privateOrigin}/?instant=1" target="_blank" rel="noopener noreferrer" aria-describedby="ref-help">${ico('spark')}立即生成</a>
    </div></div>
    <p id="ref-help">可直接使用已保存的参考或原有风格。请在私密页确认生成，完成前保持该页开启。</p>
    <div id="ref-panel" hidden>
      <div class="ref-info" role="status"><strong id="ref-name"></strong><span id="ref-status"></span></div>
      <div class="ref-confirm">
        <button class="ghost" id="ref-cancel">取消</button>
        <button class="ghost" id="ref-send" hidden>去私密页确认</button>
        <button class="solid" id="ref-instant" hidden>${ico('spark')}立即生成</button>
      </div>
    </div>
    <div class="film-shortcuts">${day.items.map(v=>`<button class="ghost" data-do="locate-film" data-model="${v.model}">${ico('film')}${v.model}</button>`).join('')}</div>
    <div class="movie-grid">${day.items.map(v=>videoCard(v,day.date)).join('')}</div>
    <div class="movie-foot"><span>视频为 MP4，封面为 JPG，均为 1920 × 1080。</span><button data-do="latest">查看 AI 日报 ${ico('arrow')}</button></div>
  </section>`
  setupReference()
  const picker=$('#movie-date')
  if(picker)picker.onchange=()=>openIssue('douyin-'+picker.value)
  const players=document.querySelectorAll('.movie-card video')
  day.items.forEach(v=>{
    const card=$('#film-'+v.model)
    if(v.parts&&card?.querySelector)setupMovie(card,day.date,v)
  })
  players.forEach(v=>{
    v.onplay=()=>players.forEach(p=>{if(p!==v)p.pause()})
    v.onerror=()=>toast('预览暂时无法播放，请尝试下载视频')
  })
  goTop()
}
async function copyMovie(model,part){
  const v=selectedDrop?.items.find(m=>m.model===model)
  if(!v)return
  const tags=v.tags.join(' ')
  const value=part==='title'?v.title:part==='tags'?tags:v.title+' '+tags
  try{
    await navigator.clipboard.writeText(value)
    toast(model+' '+({title:'标题已复制',tags:'话题已复制',both:'标题和话题已复制'})[part])
  }catch{
    const input=$('#manual textarea')
    input.value=value
    $('#manual').showModal()
    input.focus()
    input.select()
  }
}
function filmRows(q,clean){
  return drops.flatMap(d=>d.items.filter(v=>
    clean([d.date,'抖音视频',v.model,v.title,...v.tags].join(' ')).includes(q)
  ).map(v=>`<button class="issue-row film-row" data-do="video" data-id="${d.date}" data-model="${v.model}">
    <img loading="lazy" src="${movieFile(d.date,v,true)}" alt=""><span><small>${d.date}　抖音视频 · ${v.model}</small><b>${html(v.title)}</b></span>${ico('next')}</button>`)).join('')
}
function render(){
  $('#movies').classList.toggle('active',false)
  const j=issue,m=meta, latest=m.id===catalog[0].id
  document.title=j.headline+' · AI有点东西'
  $('#latest').classList.toggle('active',latest)
  $('#archive').classList.toggle('active',!latest)
  const art=j.art ? `<img class="art" alt="" src="media/${m.id}/hero.webp${ver(m)}">` : `<img class="coverart" alt="${html(j.images[3].alt)}" src="${preview(3)}">`
  app.innerHTML=`${latest?promoEntry():''}<section class="hero${j.audioTest?' with-sound':j.compare?' with-compare':''}"><div class="intro">
   <div class="eyebrow"><span class="badge"><i></i> AI ${html(j.type)}</span>${humanDay(j.date)} <span class="line"></span><span class="dim">${j.cutoff.includes(':')?'北京时间 '+html(j.cutoff.match(/\d\d:\d\d/)?.[0]||'')+' 截稿':'截至 '+html(j.cutoff)}</span></div>
   <h1>${html(j.headline)}</h1><p>${html(j.summary)}</p>
   ${j.audioTest?soundActions(m):''}
   <div class="hero-buttons"><a class="solid" href="${zip(m)}" download="AI有点东西-${m.id}.zip" title="${(m.size/1048576).toFixed(1)} MB">${ico('download')}下载整期 ZIP</a><button data-do="photos" class="to-photos">配图素材</button><button data-do="news">新闻来源 ${ico('arrow')}</button></div>
  </div>${j.audioTest?listening(m):j.compare?comparison(m,j.compare):`<div class="visual">${art}</div>`}</section>
  <div class="columns">
  <section class="card" id="compose" aria-label="平台文案"></section>
  <aside class="card photos"><h2>${ico('image')}配图素材<span>4 张</span></h2>
   <div class="photos-body"><div class="phlabel">小红书配图 <small>3:4</small></div>
   <div class="trio">${j.images.slice(0,3).map(picture).join('')}</div>
   <div class="phlabel">公众号封面 <small>2.35:1</small></div>${picture(j.images[3],3)}
   <small class="disclaimer">配图为 AI 创作或概念示意，点击可查看原图。</small></div>
  </aside></div>
  <section id="news" tabindex="-1"><div class="section-title"><h2>热点与新闻来源</h2><small>共 ${j.news.length} 条</small></div>
    <div class="news-grid">${j.news.map(newsCard).join('')}</div>
    ${j.sourceNote?`<p class="source-note">${html(j.sourceNote)}</p>`:''}
  </section>
  <section id="past"><div class="section-title"><h2>更多期刊</h2><button data-do="archive">全部归档 ${ico('arrow')}</button></div>
    <div class="past-grid">${catalog.filter(a=>a.id!==m.id).slice(0,4).map(row).join('')}</div></section>`
  renderNote()
  if(latest)videoIndex().then(([newest])=>{
    const label=$('#promo-date')
    if(label)label.textContent=newest.date.slice(5).replace('-','/')+' · 2 条'
    if(lib.open)results()
  }).catch(()=>{})
}
function row(m){
  return `<button class="issue-row" data-do="open" data-id="${m.id}"><img loading="lazy" alt="" src="${preview(0,m)}"><span><small>${m.date}　AI ${html(m.type)}${m.id===catalog[0].id?'　· 最新':''}</small><b>${html(m.headline)}</b></span>${ico('next')}</button>`
}
function results(){
  const clean=s=>s.toLowerCase().replace(/[\s\-./年月日，、·]/g,'')
  const q=clean($('#q').value)
  const list=catalog.filter(m=>clean([m.date,m.type,m.headline,m.summary,...m.topics,...m.keywords].join(' ')).includes(q))
  $('#results').innerHTML=(q?filmRows(q,clean):'')+list.map(row).join('')||'<p class="empty">没有匹配的期刊，请换个日期或关键词。</p>'
}
function openLibrary(){
  $('#q').value=''
  results()
  if(!catalog.length)fetchOK('index.json',{cache:'no-cache'}).then(r=>r.json()).then(data=>{catalog=data;if(lib.open)results()}).catch(()=>toast('图文归档暂时无法读取'))
  if(!drops.length)videoIndex().then(()=>{if(lib.open)results()}).catch(()=>{})
  lib.showModal()
  $('#q').focus()
}
function zoom(i){
  photo=(i+4)%4
  const img=issue.images[photo]
  notice.hidden=true
  document.body.append(notice)
  box.innerHTML=`<div class="light-head"><b>${photo+1} / 4　${html(img.title)}</b><button class="sq" data-do="close" aria-label="关闭预览">${ico('close')}</button></div>
    <div class="bigpic"><img src="${src(photo)}" alt="${html(img.alt)}"></div>
    <div class="light-controls"><button class="sq" data-do="prev" aria-label="上一张">${ico('prev')}</button>${imageActions(photo)}
      <button class="sq" data-do="next" aria-label="下一张">${ico('next')}</button></div>`
  if(!box.open) box.showModal()
}
async function fetchOK(url,opts){
  const r=await fetch(url,opts)
  if(!r.ok)throw Error('读取失败')
  return r
}
async function copyImage(i){
  try{
    const png=fetchOK(src(i)).then(r=>r.blob()).then(b=>b.slice(0,b.size,'image/png'))
    await navigator.clipboard.write([new ClipboardItem({'image/png':png})])
    toast('图片已复制')
  }catch{
    zoom(i)
    toast('浏览器限制复制，请长按图片或下载原图')
  }
}
async function copyText(part){
  const c=issue[channel]
  const t=part==='full'?fullText(c):part==='tags'?c.tags.join(' '):c[part]
  try{
    await navigator.clipboard.writeText(t)
    toast('已复制'+({full:'全文',title:'标题',body:'正文',tags:'话题'})[part])
  }catch{
    const el=$('#manual textarea')
    el.value=t
    $('#manual').showModal()
    el.select()
  }
}
function txt(){
  const a=document.createElement('a')
  const url=URL.createObjectURL(new Blob(['\ufeff',fullText(issue[channel])],{type:'text/plain;charset=utf-8'}))
  a.href=url
  a.download=`AI有点东西-${meta.id}-${channels[channel]}.txt`
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),15000)
}
async function load(targetModel){
  closeFilms.splice(0).forEach(close=>close())
  const t=++ticket
  const video=onVideoPage()
  try{
    if(video){
      app.innerHTML='<div class="loading">正在读取抖音视频…</div>'
      const all=await videoIndex()
      if(t!==ticket)return
      const date=location.hash.slice(8)
      const day=date?all.find(d=>d.date===date):all[0]
      if(!day){
        app.innerHTML='<div class="loading">没有该日期的视频。 <button class="solid" data-do="video">查看最新视频</button></div>'
        return
      }
      showMovies(day)
      if(targetModel==='AM60'||targetModel==='AM30')$('#film-'+targetModel).scrollIntoView({block:'nearest'})
      return
    }
    if(!catalog.length)catalog=await (await fetchOK('index.json',{cache:'no-cache'})).json()
    const m=catalog.find(x=>x.id===location.hash.slice(1)) || catalog[0]
    if(!/^\d{4}-\d{2}-\d{2}(-weekly)?$/.test(m.id))throw Error()
    const j=await (await fetchOK('issues/'+m.id+'.json'+ver(m))).json()
    if(t!==ticket) return
    meta=m;issue=j;channel='xhs'
    render()
    goTop()
  }catch{
    if(t!==ticket)return
    app.innerHTML='<div class="loading">'+(video?'视频目录暂时无法载入。':'本期暂时无法载入。')+'<button data-do="retry" class="solid">重新加载</button></div>'
  }
}
function openIssue(id,targetModel){
  if(lib.open)lib.close()
  const hash=!id||id===catalog[0]?.id?'':'#'+id
  if(location.hash!==hash)history.pushState({},'',location.pathname+location.search+hash)
  load(targetModel)
}
document.addEventListener('click',event=>{
  const b=event.target.closest('[data-do]')
  if(!b){
    if(event.target.tagName==='DIALOG'){
      const r=event.target.getBoundingClientRect()
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.target.close()
    }
    return
  }
  const d=b.dataset
  switch(d.do){
    case 'video':openIssue('douyin'+(d.id?'-'+d.id:''),d.model);break
    case 'copy-video':copyMovie(d.model,d.part);break
    case 'locate-film':$('#film-'+d.model).scrollIntoView({block:'start'});break
    case 'listen':playVersion(d.at);break
    case 'split':splitAt(d.at);break
    case 'top':goTop();break
    case 'latest':openIssue(catalog[0]?.id);break
    case 'retry':load();break
    case 'archive':case 'find':openLibrary();break
    case 'open':openIssue(d.id);break
    case 'close':b.closest('dialog').close();break
    case 'text':copyText(d.part);break
    case 'txt':txt();break
    case 'switch':channel=d.kind;renderNote();$('#compose [aria-pressed="true"]').focus({preventScroll:true});break
    case 'photos':$('.photos').scrollIntoView();break
    case 'news':$('#news').focus({preventScroll:true});$('#news').scrollIntoView();break
    case 'picture':copyImage(Number(d.i));break
    case 'zoom':zoom(Number(d.i));break
    case 'prev':zoom(photo-1);break
    case 'next':zoom(photo+1);break
  }
})
$('#q').addEventListener('input',results)
document.addEventListener('keydown',e=>{
 if(box.open){
   if(e.key==='ArrowRight')zoom(photo+1)
   if(e.key==='ArrowLeft')zoom(photo-1)
 }else if(e.key==='/' && !document.querySelector('dialog[open]') && !e.metaKey && !e.ctrlKey){
   e.preventDefault();openLibrary()
 }
})
box.addEventListener('close',()=>{const t=notice;if(t){t.hidden=true;document.body.append(t)}})
window.addEventListener('popstate',()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());load()})
load()
