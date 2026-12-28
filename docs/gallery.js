'use strict'
const $=selector=>document.querySelector(selector)
const icons={
 film:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm5 5 6 4-6 4Z',
 image:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 14 5-5 4 4 4-5 5 5M14 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
 prev:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',close:'m6 6 12 12M18 6 6 18',
 compare:'M12 2v20M8 5H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h4m8 0h4a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-4'
}
function icon(n){return '<svg aria-hidden="true" viewBox="0 0 24 24" class="i"><path d="'+icons[n]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon))
const viewer=$('#view'),stage=$('#stage'),grid=$('#grid'),models=$('#models'),dates=$('#batches'),pair=$('#compare'),zip=$('#zip')
function node(tag,cls,text){
 const el=document.createElement(tag)
 if(cls)el.className=cls
 if(text)el.textContent=text
 return el
}
let catalog=[],current,selected=[],cards=[],index=0,packing=false,timeout
const two=n=>String(n).padStart(2,'0')
const safe=s=>String(s).replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_')
const url=(s,it,thumb=false)=>'./covers/'+s.date+'/'+(thumb&&it.thumb||it.file)+'?v='+it.sha256.slice(0,12)
const filename=(s,i)=>safe(s.model+'-'+two(i+1)+'-'+s.items[i].name)+'.png'
function notice(msg){
 const e=$('#toast');e.textContent=msg;e.hidden=false
 clearTimeout(timeout);timeout=setTimeout(()=>{e.hidden=true},3800)
}
function validGroup(g){
 const path=/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*\.png$/i
 return typeof g?.model==='string'&&g.model.trim()&&/^[a-z0-9_-]+$/i.test(g.id)&&
  /^\d{4}-\d\d-\d\d$/.test(g.date)&&Array.isArray(g.items)&&g.items.length>0&&g.items.every(it=>
   typeof it?.name==='string'&&path.test(it.file)&&(!it.thumb||path.test(it.thumb.replace(/\.webp$/i,'.png')))&&
   [it.width,it.height,it.bytes].every(n=>Number.isSafeInteger(n)&&n>0)&&/^[a-f\d]{64}$/i.test(it.sha256))
}
function saveLink(link,s,i){
 const it=s.items[i]
 link.href=url(s,it);link.download=filename(s,i)
 link.setAttribute('aria-label','下载 '+s.model+' '+it.name+' PNG')
 return link
}
function quick(i){
 const a=saveLink(node('a','quick'),current,i)
 a.innerHTML=icon('download');a.title='下载原尺寸 PNG'
 return a
}
function picture(i,thumb=false){
 const s=current,it=s.items[i],img=node('img')
 img.alt=s.model+' · '+it.name
 if(thumb){img.loading=i<5?'eager':'lazy';img.decoding='async'}
 let retry=!!(thumb&&it.thumb)
 img.onerror=()=>{
  if(retry){retry=false;img.src=url(s,it);return}
  img.alt=it.name+' · 图片载入失败'
 }
 img.src=url(s,it,thumb)
 return img
}
function updateCompare(){
 cards.forEach(({tile,check},i)=>{
  const chosen=selected.includes(i)
  check.checked=chosen;tile.classList.toggle('picked',chosen)
 })
 pair.disabled=selected.length!==2
 $('#compare span').textContent=['对比选中图片','再选 1 张对比','对比 2 张'][selected.length]
}
function card(it,i){
 const tile=node('article','card tile'),photo=node('button','photo'),bar=node('div','under spread')
 const label=node('label'),check=node('input')
 photo.setAttribute('aria-label','放大 '+it.name);photo.append(picture(i,true))
 photo.onclick=()=>show(i)
 check.type='checkbox';check.setAttribute('aria-label','选择 '+it.name+' 对比')
 check.onchange=()=>{
  if(check.checked){
   if(selected.length>=2)notice('已选两张，请先取消其中一张。')
   else selected.push(i)
  }else selected=selected.filter(n=>n!==i)
  updateCompare()
 }
 label.append(check,node('span','',it.name));bar.append(label,quick(i))
 tile.append(photo,bar);grid.append(tile);cards.push({tile,check})
}
function zipLabel(){
 zip.disabled=packing||!current
 if(!packing&&current)$('#zip span').textContent='打包下载 '+current.items.length+' 张'
}
function choose(s){
 if(!s||s===current)return
 if(viewer.open)viewer.close()
 current=s;selected=[];cards=[]
 models.replaceChildren();dates.replaceChildren();grid.replaceChildren()
 for(const m of new Set(catalog.map(p=>p.model))){
  const b=node('button','',m)
  b.setAttribute('aria-pressed',String(s.model===m))
  b.onclick=()=>navigate(catalog.find(p=>p.model===m))
  models.append(b)
 }
 const list=catalog.filter(p=>p.model===s.model)
 list.forEach(g=>{
  const more=list.filter(p=>p.date===g.date)
  const label=g.date+(more.length>1?' · 第 '+(more.length-more.indexOf(g))+' 组':'')
  const opt=node('option','',label)
  opt.value=g.id;dates.append(opt)
 })
 dates.disabled=list.length===1;dates.value=s.id
 const first=s.items[0]
 const same=s.items.every(t=>t.width===first.width&&t.height===first.height)
 $('#title').textContent=s.model+(s.title?' · '+s.title:'')
 $('#spec').textContent=s.items.length+' 张'+(same?'　'+first.width+' × '+first.height+' 像素':'')+'　PNG'
 document.title=s.model+' 电商首图 · AI有点东西'
 s.items.forEach(card);updateCompare();zipLabel()
}
function route(){
 const id=location.hash.slice(1)
 choose(catalog.find(s=>s.id===id)||catalog.find(s=>s.model.toLowerCase()===id.toLowerCase())||catalog[0])
}
function navigate(s){
 if(!s||current===s)return
 history.pushState(null,'','#'+s.id);choose(s)
}
dates.onchange=()=>navigate(catalog.find(g=>g.id===dates.value))
window.addEventListener('popstate',route)
window.addEventListener('hashchange',route)
$('#home').onclick=e=>{e.preventDefault();navigate(catalog[0]);window.scrollTo({top:0})}
function show(i){
 const n=current.items.length
 index=(i+n)%n
 const it=current.items[index]
 stage.className='';$('#single').hidden=false
 $('#heading').textContent=current.model+' · '+it.name
 const img=picture(index);img.onclick=zoom
 stage.replaceChildren(img)
 $('#counter').textContent=two(index+1)+' / '+two(n)
 $('#zoom').textContent='原始尺寸'
 saveLink($('#save'),current,index)
 if(!viewer.open)viewer.showModal()
}
function zoom(){
 const full=stage.classList.toggle('full')
 $('#zoom').textContent=full?'适合窗口':'原始尺寸'
 if(full){stage.scrollTop=(stage.scrollHeight-stage.clientHeight)/2;stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2}
}
$('#zoom').onclick=zoom
$('#prev').onclick=()=>show(index-1)
$('#next').onclick=()=>show(index+1)
viewer.onkeydown=e=>{
 if($('#single').hidden)return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();show(index+(e.key==='ArrowRight'?1:-1))}
}
$('[data-close]').onclick=()=>viewer.close()
viewer.onclose=()=>stage.replaceChildren()
viewer.onclick=e=>{
 if(e.target!==viewer)return
 const r=viewer.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)viewer.close()
}
pair.onclick=()=>{
 if(selected.length!==2)return
 stage.className='duo';stage.replaceChildren()
 $('#heading').textContent=current.model+' · 首图对比';$('#single').hidden=true
 for(const i of selected){
  const fig=node('figure'),caption=node('figcaption','spread')
  caption.append(node('span','',current.items[i].name),quick(i));fig.append(picture(i),caption);stage.append(fig)
 }
 viewer.showModal()
}
zip.onclick=async()=>{
 if(packing||!current)return
 packing=true;zipLabel()
 const s=current,entries=[]
 try{
  let next=0,count=0,broken=false
  $('#zip span').textContent='正在打包…'
  async function collect(){
   while(!broken&&next<s.items.length){
    const i=next++,it=s.items[i]
    try{
     const response=await fetch(url(s,it))
     if(!response.ok)throw Error()
     const blob=await response.blob()
     if(blob.size!==it.bytes)throw Error()
     if(globalThis.crypto?.subtle){
      const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())
      const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('')
      if(hex!==it.sha256)throw Error()
     }
     entries[i]={blob,name:filename(s,i)}
     $('#zip span').textContent=s.model+' · '+(++count)+' / '+s.items.length
    }catch{broken=true}
   }
  }
  await Promise.all([collect(),collect(),collect()])
  if(broken||count!==s.items.length)throw Error()
  const z=await buildZip(entries),a=node('a')
  const objectURL=URL.createObjectURL(z)
  a.href=objectURL;a.download=safe(s.model+'-首图-'+s.id)+'.zip'
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(objectURL),60000)
  notice(s.model+' 的 '+entries.length+' 张首图已打包。')
 }catch{notice('图片没有下载完整，请重试或逐张下载。')}
 finally{packing=false;zipLabel()}
}
async function load(){
 $('#failed').hidden=true
 try{
  const r=await fetch('./covers/index.json',{cache:'no-cache'})
  if(!r.ok)throw Error()
  const data=await r.json()
  catalog=data.filter(validGroup).sort((a,b)=>b.date.localeCompare(a.date))
  if(!catalog.length)throw Error()
  const n=catalog.reduce((a,s)=>a+s.items.length,0),m=new Set(catalog.map(s=>s.model))
  $('#summary').textContent=m.size+' 款商品　·　'+catalog.length+' 组作品　·　共 '+n+' 张'
  route();$('#collection').hidden=false
 }catch{
  $('#summary').textContent='稍后可重试';$('#failed').hidden=false
 }
}
$('#retry').onclick=load
load()
async function buildZip(entries){
 const table=Uint32Array.from({length:256},(_,n)=>{
  for(let j=0;j<8;j++) n=(n>>>1)^((n&1)?0xedb88320:0)
  return n>>>0
 })
 const body=[],directory=[],enc=new TextEncoder()
 const now=new Date()
 const time=now.getHours()*2048+now.getMinutes()*32+(now.getSeconds()>>1)
 const date=(now.getFullYear()-1980)*512+(now.getMonth()+1)*32+now.getDate()
 const short=n=>[n&255,n>>>8&255],long=n=>[...short(n),...short(n>>>16)]
 let offset=0,centralSize=0
 for(const {name,blob} of entries){
  const fn=enc.encode(name)
  let crc=-1
  const data=new Uint8Array(await blob.arrayBuffer())
  for(let i=0;i<data.length;i++)crc=(crc>>>8)^table[(crc^data[i])&255]
  const meta=[20,0,0,8,0,0,...short(time),...short(date),...long(~crc),...long(blob.size),...long(blob.size),...short(fn.length),0,0]
  const local=new Uint8Array([80,75,3,4,...meta,...fn])
  const central=new Uint8Array([80,75,1,2,20,0,...meta,0,0,0,0,0,0,0,0,0,0,...long(offset),...fn])
  body.push(local,blob);directory.push(central)
  centralSize+=central.length;offset+=local.length+blob.size
 }
 const end=new Uint8Array([80,75,5,6,0,0,0,0,...short(entries.length),...short(entries.length),...long(centralSize),...long(offset),0,0])
 return new Blob([...body,...directory,end],{type:'application/zip'})
}
