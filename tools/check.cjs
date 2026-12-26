/* Exercise all app actions with local HTML targets and a clipboard test double. */
const fs=require("fs"),vm=require("vm"),assert=require("assert").strict, {resolve}=require("path")
const dir=resolve(__dirname,'../docs')
const clips=[],pics=[],files=[],e=new Map(),handlers={}
function El(){return{innerHTML:'',open:false,value:'',hidden:false,showModal(){this.open=true},close(){this.open=false},select(){},focus(){},scrollIntoView(){},addEventListener(type,f){this[type]=f},append(){},remove(){},click(){files.push([this.download,fetch(this.href).then(r=>r.text())])},classList:{toggle(){}}}}
const doc={body:El(),createElement:El,querySelectorAll(){return []},querySelector(s){if(!e.has(s))e.set(s,El());return e.get(s)},addEventListener(type,f){handlers[type]=f}}
const loc={hash:"",pathname:"/",search:""}
const c=vm.createContext({document:doc,location:loc,window:{addEventListener(){}},scrollTo(){},history:{pushState(_x,_y,url){loc.hash=url.includes('#')?'#'+url.split('#')[1]:''}},fetch:async url=>new Response(fs.readFileSync(resolve(dir,url.split('?')[0]))),Blob,URL,ClipboardItem:class {constructor(data){this.x=data['image/png']}},navigator:{clipboard:{async writeText(txt){clips.push(txt)},async write([it]){pics.push(await (await it.x).arrayBuffer())}}},clearTimeout(){},setTimeout(){}})
const run=src=>vm.runInContext(src,c)
const windows={},opened=[],posted=[]
Object.assign(c.window,{
  addEventListener(type,fn){windows[type]=fn},
  removeEventListener(type,fn){if(windows[type]===fn)delete windows[type]},
  open(url){
    const tab={postMessage(data,origin){posted.push({data,origin})}}
    opened.push({tab,url})
    return tab
  }
})
const delay=()=>new Promise(r=>setImmediate(r))
const element=s=>doc.querySelector(s)
const act=async (command,props={})=>{handlers.click({target:{closest(){return {dataset:{do:command,...props}}}}});await delay()}
;(async()=>{
 await run(fs.readFileSync(dir+'/app.js','utf8'))
 const all=JSON.parse(fs.readFileSync(dir+'/index.json'))
 assert.equal(run('issue.id'),all[0].id)
 for(const m of all){
   await act("archive");assert(element('#library').open)
   element('#q').value=m.headline; element('#q').input()
   assert(element('#results').innerHTML.includes(m.id))
   await act('open',{id:m.id}); assert.equal(run('issue.id'),m.id)
   const data=JSON.parse(fs.readFileSync(dir+'/issues/'+m.id+'.json'))
   const html=element('#app').innerHTML
   assert(html.includes(m.headline));assert.equal((html.match(/data-do="zoom"/g)||[]).length,4)
   assert.equal((html.match(/target="_blank"/g)||[]).length,data.news.flatMap(n=>n.links).length)
   if(data.audioTest){
     for(const f of ['listen.mp4','a.wav','a.mp3','b.wav','b.mp3']){
       assert(html.includes('media/'+m.id+'/'+f+'?v='+m.version))
     }
     assert(html.includes('id="soundFilm"')&&html.includes('playsinline controls'))
     const film=element('#soundFilm'),starts=[]
     film.play=async()=>{starts.push(film.currentTime)}
     for(const at of ['8','0'])await act('listen',{at})
     assert.deepEqual(starts,[8,0])
   }else assert(!html.includes('id="soundFilm"'))
   if(data.compare){
     assert(html.includes('id="compare-range"') && html.includes('/after.webp'))
     let value=''
     const slider=element('#compare-range')
     Object.assign(slider,{id:'compare-range',parentElement:{style:{setProperty(k,v){value=v}}},previousElementSibling:{},setAttribute(k,v){this[k]=v}})
     for(const at of ['0','50','100']){
       await act('split',{at});assert.equal(value,at+'%');assert.equal(slider.previousElementSibling.hidden,at!=='50')
     }
     slider.value='37'; handlers.input({target:slider});assert.equal(value,'37%')
     assert.equal(slider['aria-valuetext'],'原图 37%，改图 63%')
   }else assert(!html.includes('id="compare-range"'))
   for(const key of ['xhs','wechat']){
      if(!data[key]) continue
      await act('switch',{kind:key})
      const p=data[key], f=[p.title,p.body,p.tags?.join(' ')].filter(Boolean).join('\n\n')
      const options={title:p.title,body:p.body,full:f}
      if (p.tags) options.tags=p.tags.join(' ')
      for (const [part,text] of Object.entries(options)){
         await act('text',{part});assert.equal(clips.at(-1),text)
      }
      await act('txt');assert.equal(await files.at(-1)[1],f)
   }
   for (let i=0;i<4;i++){
      await act('zoom',{i});assert.equal(run('photo'),i);assert(element('#lightbox').innerHTML.includes('0'+(i+1)+'.png'))
      await act('next');assert.equal(run('photo'),(i+1)%4)
      await act('prev');assert.equal(run('photo'),i)
      await act('picture',{i});assert.deepEqual(Buffer.from(pics.at(-1)),fs.readFileSync(dir+'/media/'+m.id+'/0'+(i+1)+'.png'))
      element('#lightbox').close()
   }
   await act('photos');await act('news');await act('top')
   console.log(m.id,'OK')
 }
 await act('latest');assert.equal(run('issue.id'),all[0].id)
 const drops=JSON.parse(fs.readFileSync(dir+'/douyin/index.json'))
 const fixture={...drops[0].items[0],fps:60,frames:3600,storage:'repository',videoBitrate:17000000}
 const valid=v=>run('validMovieParts('+JSON.stringify(v)+',"2026-12-27")')
 assert(valid(fixture))
 for(const wrong of [{fps:30},{frames:3599},{videoBitrate:14999999},{videoBitrate:20000001},{storage:''}]){
   assert(!valid({...fixture,...wrong}))
 }
 assert(run('videoCard('+JSON.stringify(fixture)+',"2026-12-27")').includes('60 FPS'))
 assert(element('#app').innerHTML.includes('data-do="video"'))
 await act('video')
 assert.equal(loc.hash,'#douyin')
 assert.equal(run('selectedDrop.date'),drops[0].date)
 const privateOrigin=run('privateOrigin')
 assert.equal(new URL(privateOrigin).origin,privateOrigin)
 assert(privateOrigin.startsWith('https://'))
 assert(element('#app').innerHTML.includes('href="'+privateOrigin+'/" target="_blank" rel="noopener noreferrer"'))
 assert(element('#app').innerHTML.includes('href="'+privateOrigin+'/?instant=1" target="_blank" rel="noopener noreferrer"'))
 const picker=element('#ref-input'),send=element('#ref-send'),cancel=element('#ref-cancel')
 const direct=element('#ref-direct'),instant=element('#ref-instant')
 const drop=(...files)=>element('.video-shelf').ondrop({preventDefault(){},dataTransfer:{files}})
 const sample={name:'测试 参考.mov',type:'',size:4096}
 drop(sample,sample);assert(send.hidden)
 drop({...sample,size:0});assert(send.hidden)
 drop({name:'sample.txt',type:'text/plain',size:2});assert(send.hidden)
 drop(sample)
 assert.equal(element('#ref-name').textContent,sample.name)
 assert(direct.hidden&&!instant.hidden)
 assert(!send.hidden);assert.equal(opened.length,0)
 cancel.onclick();assert(element('#ref-panel').hidden)
 assert(!direct.hidden&&instant.hidden)
 send.onclick();instant.onclick();assert.equal(opened.length,0)
 picker.files=[sample];picker.onchange()
 assert.equal(opened.length,0)
 send.onclick()
 const {url,tab}=opened[0]
 assert.equal(url,privateOrigin+'/?from=desk')
 const ready={source:tab,origin:privateOrigin,data:{type:'am-reference-ready'}}
 windows.message({...ready,origin:privateOrigin+'.example.org'})
 windows.message({...ready,source:{}})
 assert.equal(posted.length,0)
 windows.message(ready);windows.message(ready)
 assert.equal(posted.length,1);assert.equal(posted[0].origin,privateOrigin)
 assert.equal(posted[0].data.type,'am-reference-file');assert.equal(posted[0].data.file,sample)
 windows.message({...ready,data:{type:'am-reference-received'}})
 assert.equal(element('#ref-name').textContent,'')
 assert(element('#ref-status').textContent.includes('确认保存'))
 windows.message({...ready,data:{type:'am-reference-saved',models:['AM60']}})
 assert(!windows.message);assert(element('#ref-panel').hidden)
 assert(element('#toast').textContent.includes('AM60')&&!element('#toast').textContent.includes('AM30'))
 const open=c.window.open
 c.window.open=()=>null
 drop(sample);send.onclick()
 assert(!windows.message);assert(element('#ref-status').textContent.includes('管理参考'))
 drop(sample);instant.onclick()
 assert(!windows.message&&!direct.hidden&&element('#ref-status').textContent.includes('重新选片'))
 c.window.open=open
 drop(sample);instant.onclick()
 const instantTab=opened.at(-1)
 assert.equal(instantTab.url,privateOrigin+'/?from=desk&instant=1')
 assert(send.hidden&&instant.hidden)
 const instantReady={...ready,source:instantTab.tab}
 windows.message(ready)
 windows.message({...instantReady,origin:'https://example.org'})
 assert.equal(posted.length,1)
 windows.message(instantReady);windows.message(instantReady)
 assert.equal(posted.length,2)
 assert.equal(posted[1].origin,privateOrigin)
 assert.equal(posted[1].data.type,'am-reference-file');assert.equal(posted[1].data.file,sample)
 windows.message({...instantReady,data:{type:'am-reference-received'}})
 assert(element('#ref-status').textContent.includes('确认生成'))
 windows.message({...instantReady,data:{type:'am-reference-saved',models:['AM30']}})
 assert(!direct.hidden&&!windows.message)
 assert(element('#toast').textContent.includes('参考已保存')&&!element('#toast').textContent.includes('已生成'))
 drop(sample);send.onclick();cancel.onclick();assert(!windows.message)
 drop(sample);send.onclick();assert(windows.message)
 await act('video');assert(!windows.message)
 assert.equal(posted.length,2)
 console.log('Verified direct generation, reference handoff, origin, acknowledgment, fallback and cleanup')
 for(const day of [drops[0],...(drops.length>1?[drops.at(-1)]:[])]){
   await act('video',{id:day.date})
   const output=element('#app').innerHTML
   assert.equal(run('selectedDrop.date'),day.date)
   assert.equal((output.match(/<video /g)||[]).length,2)
   assert.equal((output.match(/(?:download|data-filename)="/g)||[]).length,4)
   assert.equal((output.match(/复制标题和话题<\/button>/g)||[]).length,2)
   assert(!output.includes('复制文案')&&!output.includes('竖屏'))
   assert.equal((output.match(/<span>60 秒<\/span><span>16:9<\/span>/g)||[]).length,2)
   for(const v of day.items){
     const id=v.model
     const path='douyin/'+day.date+'/'+id.toLowerCase()
     assert(output.includes(path+'.jpg?v='))
     if(v.parts){
       assert(output.includes('data-filename="'+id+'-'+day.date+'.mp4"'))
       assert(output.includes((v.videoBitrate/1e6).toFixed(2)+' Mbps'))
       assert(!output.includes(path+'.mp4?v='))
       assert(run('validMovieParts('+JSON.stringify(v)+')'))
       assert(!run('validMovieParts('+JSON.stringify({...v,videoBitrate:1500000})+')'))
     }else{
       assert(output.includes(path+'.mp4?v='))
       assert(output.includes('download="'+id+'-'+day.date+'.mp4"'))
     }
     assert.equal(output.includes('60 FPS'),v.fps===60)
     assert.equal(v.duration,60)
     assert.equal(v.width,1920);assert.equal(v.height,1080)
     assert(output.includes('download="'+id+'-'+day.date+'-封面.jpg"'))
     assert(output.includes('poster="'+path+'.jpg?v='+v.posterSha256.slice(0,12)+'"'))
     const text=v.title, tags=v.tags.join(' ')
     for(const [part,expected] of Object.entries({title:text,tags,both:text+' '+tags})){
        await act('copy-video',{model:id,part});assert.equal(clips.at(-1),expected)
     }
     await act('archive')
     element('#q').value=id; element('#q').input()
     assert(element('#results').innerHTML.includes('data-model="'+id+'"'))
     element('#library').close()
   }
 }
 const original=c.navigator.clipboard.writeText
 c.navigator.clipboard.writeText=async()=>{throw Error('Clipboard denied')}
 await act('copy-video',{model:'AM30',part:'both'})
 assert(element('#manual').open)
 const last=run("selectedDrop.items[1]")
 assert.equal(element('#manual textarea').value,last.title+' '+last.tags.join(' '))
 element('#manual').close()
 c.navigator.clipboard.writeText=original
 await act('video',{id:'1900-01-01'})
 assert(element('#app').innerHTML.includes('没有该日期的视频'))
 await act('latest')
 assert.equal(run('issue.id'),all[0].id)
 console.log('Verified product videos, downloads, search, clipboard and fallback')
 console.log('Verified copy actions:',clips.length,'texts +',pics.length,'images. TXT downloads:',files.length)
})().catch(e=>{console.error(e);process.exitCode=1})
