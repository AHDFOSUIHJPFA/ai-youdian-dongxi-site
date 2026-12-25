'use strict';
const $ = selector=>document.querySelector(selector)
const html = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const paths = {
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
function render(){
  const j=issue,m=meta, latest=m.id===catalog[0].id
  document.title=j.headline+' · AI有点东西'
  $('#latest').classList.toggle('active',latest)
  $('#archive').classList.toggle('active',!latest)
  const art=j.art ? `<img class="art" alt="" src="media/${m.id}/hero.webp${ver(m)}">` : `<img class="coverart" alt="${html(j.images[3].alt)}" src="${preview(3)}">`
  app.innerHTML=`<section class="hero${j.audioTest?' with-sound':j.compare?' with-compare':''}"><div class="intro">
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
}
function row(m){
  return `<button class="issue-row" data-do="open" data-id="${m.id}"><img loading="lazy" alt="" src="${preview(0,m)}"><span><small>${m.date}　AI ${html(m.type)}${m.id===catalog[0].id?'　· 最新':''}</small><b>${html(m.headline)}</b></span>${ico('next')}</button>`
}
function results(){
  const clean=s=>s.toLowerCase().replace(/[\s\-./年月日，、·]/g,'')
  const q=clean($('#q').value)
  const list=catalog.filter(m=>clean([m.date,m.type,m.headline,m.summary,...m.topics,...m.keywords].join(' ')).includes(q))
  $('#results').innerHTML=list.map(row).join('')||'<p class="empty">没有匹配的期刊，请换个日期或关键词。</p>'
}
function openLibrary(){
  $('#q').value=''
  results()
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
async function load(){
  const t=++ticket
  try{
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
    app.innerHTML='<div class="loading">本期暂时无法载入。<button data-do="retry" class="solid">重新加载</button></div>'
  }
}
function openIssue(id){
  if(lib.open)lib.close()
  const hash=id===catalog[0]?.id?'':'#'+id
  if(location.hash!==hash)history.pushState({},'',location.pathname+location.search+hash)
  load()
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
