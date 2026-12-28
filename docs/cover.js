'use strict';
const paths={  film:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm5 5 6 4-6 4Z',
  lock:'M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM8 10V7a4 4 0 1 1 8 0v3m-4 4v3',
  image:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 14 5-5 4 4 4-5 5 5M14 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 refresh:'M3 11a9 9 0 0 1 16-5l2 3m0-6v6h-6M21 13a9 9 0 0 1-16 5l-2-3m0 6v-6h6',edit:'M14 5l5 5M4 20l5-1L21 7l-5-5L4 14Zm10 0h7'
}

const $=s=>document.querySelector(s),$$=s=>Array.from(document.querySelectorAll(s))
Object.assign(paths,{upload:'M12 16V3m-6 6 6-6 6 6M4 15v6h16v-6',zoom:'M3 10V4h6m6 0h6v6m0 4v6h-6m-6 0H3v-6',spark:'M10 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 2v6m-3-3h6m-4 12v5m-2.5-2.5h5',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10v.3',download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',x:'M5 5l14 14M19 5 5 19'})
const ico=k=>`<svg class="i" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]||paths.image}"/></svg>`
$$('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',ico(el.dataset.icon)))
$('#how').onclick=()=>$('#guide').showModal()
$$('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close())
let st=null,files=[],busy=false,current=0,compare=false,clock,epoch=0,demoSource
const next=()=>new Promise(r=>setTimeout(r,10))
function say(text,mode=''){$('#msg').textContent=text;$('#msg').className='muted '+mode}
function toast(text){$('#toast').hidden=false;$('#toast').textContent=text;clearTimeout(clock);clock=setTimeout(()=>$('#toast').hidden=true,3900)}
function block(b){
 busy=b
 $$('.panel button,.panel input,#reroll,#zip,#grid button,#single').forEach(el=>el.disabled=b||!st&&['generate','zip','reroll'].includes(el.id))
}
async function execute(f){
 if(busy)return
 block(true)
 try{await f()}catch(e){say(e.message||'操作失败，请重试','warn');toast(e.message||'请重试')}
 finally{block(false);$('#progress').hidden=true;if(compare)$('#single').disabled=true}
}
async function decode(src){
 const image=new Image();image.src=src
 try{await boundedDecode(image)}catch{throw Error('图片无法解码，请使用 PNG、JPG 或 WebP。')}
 const w=image.naturalWidth,h=image.naturalHeight
 if(w<64||h<64||w>4096||h>4096||w*h>9000000)throw Error('请使用边长 64 至 4096 像素、总像素不超过 900 万的原图。')
 const c=canvas(w,h);c.getContext('2d',{willReadFrequently:true}).drawImage(image,0,0)
 return c
}
async function boundedDecode(img){
 let timer
 try{
  await Promise.race([img.decode(),new Promise((_,reject)=>{timer=setTimeout(reject,8000)})])
 }finally{clearTimeout(timer)}
}
let loadingArt
function textures(){
 if(!loadingArt)loadingArt=Promise.all([1,2,3,4,5].map(async n=>{
  const img=new Image()
  img.src=n<=3?'./cover-art/series-'+n+'.webp':'./cover-art/design-'+(n-4)+'.webp'
  try{await boundedDecode(img);return img}catch{return null}
 })).then(assets=>{
  if(assets.slice(0,3).every(Boolean))scenes.push(...assets.slice(0,3))
  artboards.push(...assets.slice(3))
 })
 return loadingArt
}
function thumb(c,max){
 const scale=Math.min(1,max/Math.max(c.width,c.height)),t=canvas(Math.round(c.width*scale),Math.round(c.height*scale))
 const g=t.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,0,0,t.width,t.height)
 return t
}
function remask(){
 const result=automaticMask(st.src,Number($('#tol').value))
 st.sourceLight=result.bg?result.bg[0]*.299+result.bg[1]*.587+result.bg[2]*.114>=132:true;st.alpha=result.alpha;st.mask=result.mask;st.layer=masked(st.src,st.mask);st.touched=false;st.known=result.kind
 $('#tip').textContent=result.alpha?'已保留原图透明通道。':result.share>.88||result.share<.06?'前景面积异常，请手动调整保留区域或改用整图加框。':'请放大检查文字与商品边缘。若有遗漏，用「保留」画笔补回。'
}
async function loadSource(file=null){
 if(file&&(file.size>25*1024*1024||!['image/jpeg','image/webp','image/png'].includes(file.type)))throw Error('请使用 25 MB 以内的 PNG、JPG 或 WebP。')
 let src,sample=null
 if(file){
  const url=URL.createObjectURL(file)
  try{src=await decode(url)}finally{URL.revokeObjectURL(url)}
 }else{
  if(!demoSource){
   const poster=await decode('./douyin/2026-12-26/am60.jpg?v=d8cee3b8414e')
   demoSource=publicSample(poster)
  }
  sample=demoSource
  src=sample.src
 }
 await textures()
 const dual=!sample&&detectM111(src)
 const orange=!sample&&!dual&&matchesAM60(src)
 const specific=!sample&&!dual&&!orange&&deepModel(src)
 const preset=!!(dual||orange||specific)
 const design=dual?splitM111(src,dual):orange?splitOrange(src):specific==='AM30'?splitAM30(src):specific==='M320'?splitM320(src):null
 const name=file?file.name.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N}_-]/gu,'_').slice(0,48)||'商品':'AM60'
 st={src,design,name:dual?'M111':orange?'AM60':specific||name,variant:0,frame:false,edge:'',wash:sample?0:.15,locked:false,...sample}
 $('#source').title='更换原图，支持拖放或粘贴图片'
 $('#canvasbox').replaceChildren(thumb(src,800))
 $('#name').textContent=file?file.name:'AM60 · 示例首图'
 $('#dims').textContent=`${src.width} × ${src.height} 像素`
 $('#hint').textContent='拖入或粘贴首图 · JPG / PNG / WebP'
 $('#demo').hidden=!file
 $('#options').hidden=false;$('#preset').hidden=!preset&&!sample;$('#generic').hidden=preset||!!sample
 $('#fixed').hidden=!!sample
 $('#matched').textContent=specific==='AM30'?'AM30 · 四色鼠标专版':specific==='M320'?'M320 · 黑白双鼠专版':dual?'M111 · 双鼠已锁定':sample?'AM60 · 示例':'AM60 · 鼠标已锁定'
 $('#locktip').textContent=specific==='AM30'?'保留四色鼠标、双模型标题、两件赠品和底栏，按风格重新排版。':specific==='M320'?'保留黑白双鼠、双模型标题、卖点和服务栏。':sample?'支持 AM30、M320、M111 和 AM60 特定原图。其他首图可框选分区。':dual?'黑白两款鼠标取自原图，保留品牌、卖点、赠品与售后信息。':'沿用原图鼠标、文案、磁吸录音和赠品图。'
 $('#locked').checked=false
 $('#wash').value=15;$('#mix').textContent='15%';$('#tol').value=51;$('#readout').textContent='51'
 $('#replace').classList.add('on');$('#frame').classList.remove('on');$('#tune').hidden=false
 $$('[data-edge]').forEach(b=>b.classList.toggle('on',!b.dataset.edge))
 if(!preset&&!sample){
  remask()
  st.autoZones=st.alpha?null:detectZones(src)
  if(st.autoZones)st.zoned=zoneDesign(src,st.autoZones,true)
  showGeneric(st.zoned?'reflow':st.alpha?'replace':'frame')
 }
 previews()
}
function sampleName(){return st.design?.demo?'公开示例':st.name+' 专版'}
function previews(){
 const turn=++epoch;layoutChoice(st.variant,st.design)
 files=[]
 $('#result').textContent='风格预览 · 10 款'
 $('#subtitle').textContent=(st.design?.flex?'分区排版':st.design?sampleName():st.frame?'整图加框':!st.parts?'仅换背景':photoreal?'实景与光影':'创意插画')+'　·　点击图片对比原图'
 $('#grid').replaceChildren()
 $('#generate').innerHTML=ico('spark')+'一键生成 10 张'
 say('本机合成，原图不会上传。')
 let i=0
 function step(){
  if(turn!==epoch)return
  const a=i++,title=looks[a][0]
  const el=document.createElement('article');el.className='tile'
  el.innerHTML=`<button class="pic" aria-label="放大${title}" data-preview="${a}"><i>${ico('zoom')}</i></button><div class="spread under"><strong>${title}</strong><div class="row" style="gap:0"><button title="下载原尺寸 PNG" aria-label="下载${title}" data-save="${a}">${ico('download')}</button></div></div>`
  el.querySelector('.pic').prepend(renderCover(st,a,512))
  $('#grid').append(el)
  if(i<10)requestAnimationFrame(step)
 }
 step()
}
function showBig(i){
 current=i
 const c=compare?st.src:renderCover(st,i)
 $('#big').replaceChildren(c)
 $('#previewTitle').textContent=compare?'原图':looks[i][0]
 $('#num').textContent=`${i+1} / 10　·　${c.width} × ${c.height} 像素`
 $('#compare').textContent=compare?'查看成图':'对比原图'
 $('#single').disabled=compare||busy
 $$('#thumbs button').forEach((b,j)=>b.classList.toggle('on',i===j))
 $('#big').parentElement.scrollTo(0,0)
}
function preview(i){
 compare=false;$('#big').classList.remove('full');$('#zoom').textContent='查看原尺寸'
 $('#thumbs').replaceChildren()
 looks.forEach(([title],j)=>{
  let b=document.createElement('button');b.ariaLabel=title;b.title=title
  b.append(thumb($(`[data-preview="${j}"] canvas`)||renderCover(st,j,130),130))
  b.onclick=()=>{compare=false;showBig(j)};$('#thumbs').append(b)
 })
 showBig(i);$('#original').showModal()
}
$('#original').onclose=()=>{$('#big').replaceChildren();$('#thumbs').replaceChildren()}
$('#original').onkeydown=e=>{
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();compare=false;showBig((current+(e.key==='ArrowLeft'?9:1))%10)
 }
}
$('#zoom').onclick=()=>{$('#zoom').textContent=$('#big').classList.toggle('full')?'适合窗口':'查看原尺寸'}
$('#compare').onclick=()=>{compare=!compare;showBig(current)}
function filename(i){return `${st.name}-${String(i+1).padStart(2,'0')}-${looks[i][0]}.png`}
function download(blob,name){
 const a=document.createElement('a'),u=URL.createObjectURL(blob)
 a.download=name;a.href=u
 ;(document.querySelector('dialog[open]')||document.body).append(a)
 a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)
}
async function png(i){
 if(files[i])return files[i]
 const c=renderCover(st,i)
 try{
  const out=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('内存不足，请换用小尺寸原图。')),'image/png'))
  files[i]=out;return out
 }finally{c.width=c.height=1}
}
async function saveOne(i){download(await png(i),filename(i))}
async function batch(zip=false){
 const p=$('#progress');p.value=0;p.hidden=false
 for(let i=0;i<10;i++){
  say(`正在生成 ${i+1} / 10 · ${looks[i][0]}`)
  await next();await png(i);p.value=i+1
 }
 $('#result').textContent='首图已生成 · 10 张'
 $('#subtitle').textContent=`${st.src.width} × ${st.src.height} 像素 · PNG`
 $('#generate').innerHTML=ico('download')+'下载全部 10 张'
 say('已生成 10 张原尺寸首图，可分别下载或打包。','ok')
 if(zip){
  say('正在打包 10 张 PNG…')
  const archive=await buildZip(files.map((blob,i)=>({name:filename(i),blob})))
  download(archive,`${st.name}-电商首图-10款.zip`)
  say(`已生成 10 张 · 压缩包 ${(archive.size/1048576).toFixed(1)} MB。下载未开始时可重新打包。`,'ok')
 }
}
$('#grid').onclick=e=>{
 if(busy)return
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.preview!==undefined)preview(+b.dataset.preview)
 if(b.dataset.save!==undefined)execute(()=>saveOne(+b.dataset.save))
}
$('#single').onclick=()=>{if(!compare)execute(()=>saveOne(current))}
$('#zip').onclick=()=>execute(()=>batch(true))
$('#generate').onclick=()=>execute(()=>batch($('#generate').textContent.includes('下载全部')))
$('#reroll').onclick=()=>{st.variant++;previews();$('.outputs').scrollIntoView({block:'start',behavior:'smooth'})}
$('#source').onclick=$('#choose').onclick=()=>$('#file').click()
$('#file').onchange=e=>{const f=e.target.files[0];if(f)execute(()=>loadSource(f));e.target.value=''}
$('#demo').onclick=()=>execute(()=>loadSource())
$('#locked').onchange=e=>{st.locked=e.target.checked;previews()}
for(const type of ['dragover','drop','dragleave'])window.addEventListener(type,e=>{
 if(!e.dataTransfer?.types.includes('Files'))return
 e.preventDefault();$('#source').classList.toggle('over',type==='dragover')
 if(type==='drop'&&!document.querySelector('dialog[open]')&&e.dataTransfer.files[0])execute(()=>loadSource(e.dataTransfer.files[0]))
})
window.addEventListener('paste',e=>{
 let f=e.clipboardData.files[0]
 if(f&&!document.querySelector('dialog[open]'))execute(()=>loadSource(f))
})
for(let id of ['frame','replace'])$('#'+id).onclick=()=>{
 showGeneric(id);previews()
}
$$('[data-edge]').forEach(b=>b.onclick=()=>{st.edge=b.dataset.edge;$$('[data-edge]').forEach(k=>k.classList.toggle('on',k===b));previews()})
$('#tol').oninput=e=>$('#readout').textContent=e.target.value
$('#tol').onchange=()=>{
 if(st.touched&&!confirm('重新识别会清除本次手动调整，继续吗？')){$('#tol').value=st.before;$('#readout').textContent=st.before;return}
 remask();previews()
}
$('#wash').oninput=e=>$('#mix').textContent=e.target.value+'%'
$('#wash').onchange=e=>{st.wash=+e.target.value/100;previews()}


const edit=$('#editor')
let tool='add',paint,undo=[],stroke=null
const cloneCanvas=c=>cutout(c,0,0,c.width,c.height).c
function refresh(){
 const g=edit.getContext('2d')
 g.clearRect(0,0,edit.width,edit.height)
 g.globalCompositeOperation='source-over'
 g.drawImage(st.src,0,0,edit.width,edit.height)
 g.globalCompositeOperation='destination-in'
 g.drawImage(paint,0,0,edit.width,edit.height)
 g.globalCompositeOperation='source-atop'
 if($('#overlay').checked){g.fillStyle='#FF24596B';g.fillRect(0,0,edit.width,edit.height)}
 g.globalCompositeOperation='source-over'
 $('#undo').disabled=!undo.length
}
function remember(){
 if(undo.length>=Math.min(12,Math.max(2,Math.floor(26000000/paint.width/paint.height))))undo.shift()
 undo.push(cloneCanvas(paint))
}
function useTool(t){
 tool=t
 $$('[data-tool]').forEach(b=>b.classList.toggle('on',b.dataset.tool===t))
}
$('#fix').onclick=()=>{
 paint=cloneCanvas(st.mask)
 undo=[];useTool('add');stroke=null;$('#overlay').checked=false
 const ratio=Math.min(1,1250/Math.max(paint.width,paint.height))
 edit.width=Math.round(paint.width*ratio);edit.height=Math.round(paint.height*ratio)
 refresh();$('#adjust').showModal()
}
$('#overlay').onchange=refresh
$('#tools').onclick=e=>{if(e.target.dataset.tool)useTool(e.target.dataset.tool)}
function point(e){
 let b=edit.getBoundingClientRect()
 return [clamp((e.clientX-b.left)/b.width)*(paint.width-1),clamp((e.clientY-b.top)/b.height)*(paint.height-1)]
}
function draw(e){
 if(!stroke)return
 const [x,y]=point(e),[x0,y0]=stroke
 const g=paint.getContext('2d')
 g.fillStyle=g.strokeStyle='white'
 if(tool==='rect'){
  g.globalCompositeOperation='source-over';g.clearRect(0,0,paint.width,paint.height);g.drawImage(undo.at(-1),0,0)
  g.fillRect(x0,y0,x-x0,y-y0)
 }else{
  g.lineWidth=+$('#size').value*paint.width/edit.getBoundingClientRect().width
  g.lineCap='round';g.globalCompositeOperation=tool==='add'?'source-over':'destination-out'
  g.beginPath();g.moveTo(x0,y0);g.lineTo(x+.01,y+.01);g.stroke();stroke=[x,y]
 }
 refresh()
}
edit.onpointerdown=e=>{
 if(stroke||!e.isPrimary)return
 remember()
 if(tool==='pick'){
  const [x,y]=point(e),color=st.src.getContext('2d').getImageData(Math.floor(x),Math.floor(y),1,1).data
  paint=automaticMask(st.src,+$('#tol').value,color).mask;refresh();useTool('add');return
 }
 edit.setPointerCapture(e.pointerId);stroke=point(e);draw(e)
}
edit.onpointermove=e=>{if(e.isPrimary)draw(e)}
edit.onpointerup=edit.onpointercancel=edit.onlostpointercapture=e=>{if(e.isPrimary)stroke=null}
$('#undo').onclick=()=>{if(undo.length){paint=undo.pop();refresh()}}
$('#reset').onclick=()=>{remember();paint=automaticMask(st.src,+$('#tol').value).mask;refresh()}
$('#apply').onclick=()=>{
 st.mask=paint;st.touched=true;st.before=$('#tol').value;st.layer=masked(st.src,paint)
 $('#adjust').close();$('#tip').textContent='已应用手动选区，生成前请再次核对。';previews()
}
$('#adjust').onclose=()=>{paint=null;undo=[];edit.width=edit.height=1}

function showGeneric(mode){
 const reflow=mode==='reflow'
 st.frame=mode==='frame'
 st.design=reflow?st.zoned:null
 for(const id of ['reflow','replace','frame'])$('#'+id).classList.toggle('on',mode===id)
 $('#tune').hidden=reflow||st.frame
 $('#zoneEdit').hidden=!reflow
 $('#tip').textContent=reflow?(st.editedZones?'已按选区排版，只有框内的内容会出现在成图中。':'已按图文间距试排，请检查分区是否完整。可重新框选商品、文案和底栏。'):st.frame?'当前保留整张原图。想改变图文位置，请点「分区排版」框选。':st.alpha?'已保留透明通道。':'仅更换背景，不调整版式。请核对浅色商品和小字。'
}
const zoneNames={product:'商品',copy:'文案',header:'顶标',extra:'赠品',footer:'底栏'}
const zoneMarks={product:'#1451ff',copy:'#d04413',header:'#8138c2',extra:'#b00e79',footer:'#007058'}
const stage=$('#zoneCanvas')
let zones,zoneKey,zoneDraw,zonePreview=0,zoneProposal
function zoneStart(){
 const W=st.src.width,H=st.src.height,s=Math.min(1,1250/Math.max(W,H))
 stage.width=Math.round(W*s);stage.height=Math.round(H*s)
 zoneKey='product';zoneDraw=null;zonePreview=0
 zones={...(st.zones||st.autoZones||{})}
 $('#zoneColour').checked=st.colour!==false
 $('#zones').showModal()
 zoneRefresh()
}
function paintZones(){
 const g=stage.getContext('2d'),w=stage.width,h=stage.height
 g.clearRect(0,0,w,h);g.drawImage(st.src,0,0,w,h)
 const unit=w/Math.max(100,stage.getBoundingClientRect().width)
 for(const key of [...Object.keys(zoneNames).filter(n=>n!==zoneKey),zoneKey]){
  if(!zones[key])continue
  const [x,y,r,b]=zones[key].map((v,i)=>v*(i%2?h:w))
  const active=key===zoneKey
  g.lineWidth=unit*(active?4:2.5);g.strokeStyle='#ffffff'
  g.strokeRect(x,y,r-x,b-y)
  g.fillStyle=zoneMarks[key]+(active?'27':'0d')
  g.fillRect(x,y,r-x,b-y)
  g.lineWidth=unit*(active?2.6:1.6);g.strokeStyle=zoneMarks[key]
  g.strokeRect(x,y,r-x,b-y)
  const size=13*unit
  g.font='bold '+size+'px sans-serif';g.textBaseline='middle'
  g.fillStyle=zoneMarks[key]
  const left=Math.min(x,w-size*3.2),top=Math.min(y,h-size*1.6)
  g.fillRect(left,top,size*3.2,size*1.6)
  g.fillStyle='white';g.fillText(zoneNames[key],left+size*.56,top+size*.84)
  if(active)for(const a of [x,r])for(const c of [y,b]){
   g.fillStyle=zoneMarks[key];g.fillRect(a-5*unit,c-5*unit,10*unit,10*unit)
  }
 }
}
function zoneRefresh(){
 paintZones()
 $$('[data-zone]').forEach(el=>{
  const n=el.dataset.zone;el.classList.toggle('on',n===zoneKey)
  el.classList.toggle('empty',!zones[n]);el.style.setProperty('--mark',zoneMarks[n])
  el.setAttribute('aria-pressed',String(n===zoneKey))
 })
 $('#zoneRemove').disabled=!zones[zoneKey]
 zoneProposal=zoneDesign(st.src,zones,$('#zoneColour').checked)
 $('#zoneHint').textContent=zoneProposal?'可重画选框，或拖动当前框的角调整大小。':'请至少框选商品和文案。'
 $('#zoneHint').classList.toggle('error',!zoneProposal)
 $('#zoneApply').disabled=!zoneProposal;$('#zoneNext').disabled=!zoneProposal
 showZonePreview()
}
function showZonePreview(){
 $('#zonePreview').replaceChildren()
 $('#zoneLook').textContent='';$('#zoneNote').textContent=''
 if(!zoneProposal)return
 const temp={...st,design:zoneProposal}
 $('#zonePreview').append(flexCover(temp,zonePreview,530))
 $('#zoneLook').textContent=campaigns[campaignIndex(zonePreview,st.variant)][0]
 const tinted=Object.keys(zoneProposal.blocks).filter(k=>zoneProposal.blocks[k].tint)
 $('#zoneNote').textContent=tinted.length?tinted.map(k=>zoneNames[k]).join('、')+'已跟随主题配色，其他区域保留原图。':'各区域保留原有底色和文字，按比例重新排列。'
}
function zonePoint(e){
 const b=stage.getBoundingClientRect()
 return [clamp((e.clientX-b.left)/b.width),clamp((e.clientY-b.top)/b.height)]
}
stage.onpointerdown=e=>{
 if(!e.isPrimary||zoneDraw)return
 const q=zonePoint(e),r=zones[zoneKey],bounds=stage.getBoundingClientRect()
 zoneDraw={start:q,old:r}
 if(r)for(const i of [0,2])for(const j of [1,3]){
  if(Math.hypot((q[0]-r[i])*bounds.width,(q[1]-r[j])*bounds.height)<16)zoneDraw.start=[r[2-i],r[4-j]]
 }
 stage.setPointerCapture(e.pointerId)
}
stage.onpointermove=e=>{
 if(!zoneDraw||!e.isPrimary)return
 const [x,y]=zoneDraw.start,[a,b]=zonePoint(e)
 zones[zoneKey]=[Math.min(x,a),Math.min(y,b),Math.max(x,a),Math.max(y,b)]
 paintZones()
}
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>{
 if(!zoneDraw||!e.isPrimary)return
 if(e.type==='pointerup')stage.onpointermove(e)
 const r=zones[zoneKey]
 if(e.type!=='pointerup'||!r||(r[2]-r[0])*st.src.width<4||(r[3]-r[1])*st.src.height<4)
  zones[zoneKey]=zoneDraw.old
 zoneDraw=null;zoneRefresh()
}
$('#zoneTabs').onclick=e=>{const key=e.target.dataset.zone;if(key){zoneKey=key;zoneRefresh()}}
$('#zoneRemove').onclick=()=>{delete zones[zoneKey];zoneRefresh()}
$('#zoneReset').onclick=()=>{zones={...st.autoZones};zoneRefresh()}
$('#zoneNext').onclick=()=>{zonePreview=(zonePreview+1)%10;showZonePreview()}
$('#zoneColour').onchange=zoneRefresh
$('#zoneEdit').onclick=zoneStart
$('#reflow').onclick=()=>{if(!st.zoned)return zoneStart();showGeneric('reflow');previews()}
$('#zoneApply').onclick=()=>{
 if(!zoneProposal)return
 st.zones={...zones};st.editedZones=true;st.colour=$('#zoneColour').checked;st.zoned=zoneProposal
 $('#zones').close();showGeneric('reflow');previews()
}
$('#zones').onclose=()=>{zoneProposal=zones=zoneDraw=null;stage.width=stage.height=1;$('#zonePreview').replaceChildren()}

async function boot(){
 const backgrounds=textures().catch(()=>{scenes.length=0})
 try{
  const poster=await decode('./douyin/2026-12-26/am60.jpg?v=d8cee3b8414e')
  demoSource=publicSample(poster)
  await backgrounds
  if(!busy&&!st)await execute(()=>loadSource())
 }catch{
  if(st||busy)return
  $('#name').textContent='请选择商品首图'
  say('示例未载入，你可以直接选择或拖入自己的首图。')
 }
}
boot()
