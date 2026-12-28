// Use the outside contour of all four shells as a single layer. Preserve the
// original overlaps, wheel cut-outs, highlights and nearly-white button faces.
function am30Product(src){
 const sx=src.width/800,sy=src.height/800
 const x=Math.floor(355*sx),y=Math.floor(209*sy)
 const pic=canvas(Math.ceil(775*sx)-x,Math.ceil(572*sy)-y)
 const g=pic.getContext('2d')
 const contour=new Path2D(
  'M462 244.2 C493 209 542 201.6 586.8 223.1 C619 210.4 664.2 215.9 695.3 247 '+
  'C764 267.7 796.2 342.8 752 396.5 L656.9 511.8 '+
  'C637 550.5 598.8 570.7 559.4 569.3 Q518 568.6 490 534.7 '+
  'L413.3 442.1 Q411 441.7 408.3 438.1 L397.1 424.7 Q395.4 422.6 395.1 420.6 '+
  'L375.1 396.7 C350.9 365.5 351.9 322.8 373.5 292.7 '+
  'C395.6 261.7 426 242.5 462 244.2 Z')
 g.setTransform(sx,0,0,sy,-x,-y)
 g.clip(contour)
 g.setTransform(1,0,0,1,0,0)
 g.drawImage(src,-x,-y)
 return pic
}


// Recognise the whole source before using any of the known product paths.
// Check the header, headline, product and service strip independently too.
function deepModel(src){
 const w=src.width
 if(w<320 || src.height!==w)return ''
 const small=canvas(384),ctx=small.getContext('2d')
 ctx.drawImage(src,0,0,384,384)
 const rgb=ctx.getImageData(0,0,384,384).data
 const match=layoutMatch(rgb,384,384)
 if(match!=='AM30'&&match!=='M320')return ''
 function ratio(l,t,r,b,f){
  let count=0,yes=0
  for(let y=Math.ceil(t*384);y<b*384;y++)for(let x=Math.ceil(l*384);x<r*384;x++){
   const i=4*(x+y*384);count++
   if(rgb[i+3]>246&&f(rgb[i],rgb[i+1],rgb[i+2]))yes++
  }
  return yes/count
 }
 const blue=(r,g,b)=>b>122&&b-r>57
 const red=(r,g,b)=>r-g>62&&r-b>49
 const black=(r,g,b)=>Math.max(r,g,b)<102
 if(match==='AM30'){
  if(ratio(.32,.012,.68,.065,blue)<.58||ratio(.09,.863,.9,.984,blue)<.66||
   ratio(.061,.25,.572,.306,blue)<.2||ratio(.59,.451,.623,.49,red)<.14||
   ratio(.14,.617,.245,.68,black)<.74)return ''
 }else if(ratio(.01,.004,.27,.09,red)<.55||ratio(.06,.819,.87,.914,red)<.59||
    ratio(.75,.307,.91,.473,black)<.72||ratio(.044,.218,.48,.274,black)<.18)return ''
 return match
}
function splitAM30(src){
 const k=src.width/800,px=v=>Math.round(v*k)
 const part=(x1,y1,x2,y2)=>cutout(src,px(x1),px(y1),px(x2)-px(x1),px(y2)-px(y1)).c
 function ink(l,t,r,b,fn){
  const m=part(l,t,r,b),g=m.getContext('2d'),im=g.getImageData(0,0,m.width,m.height),d=im.data
  for(let i=0;i<d.length;i+=4){
   d[i+3]*=clamp((fn(d[i],d[i+1],d[i+2])-.115)/.84)
   d[i]=d[i+1]=d[i+2]=255
  }
  g.putImageData(im,0,0);return m
 }
 const white=(r,g,b)=>(r-85)/147
 const blue=(r,g,b)=>Math.max(Math.min((b-r-46)/76,(179-g)/48),(159-g)/78)
 const solid=(r,g,b)=>Math.max(Math.min((b-r-47)/66,(172-g)/74),(158-g)/72)
 const ruby=(r,g,b)=>(r-g-40)/137
 // Keep both gifts, amounts, punctuation and tiny captions as one undistorted image.
 const gift=part(65,466,351,591)
 return {am30:true,product:am30Product(src),gift,
  logo:ink(327,6,473,50,white),
  model:ink(47,118,337,153,solid),badge:ink(147,156,247,188,ruby),
  lead:ink(48,197,150,248,blue),word1:ink(152,199,464,251,blue),
  word2:ink(47,251,253,301,blue),word3:ink(47,301,203,352,blue),
  feat1:ink(92,363,241,398,solid),feat2:ink(92,410,267,443,solid),
  foot1:ink(245,689,553,725,white),foot2:ink(191,730,608,786,white)
 }
}

// The M320 Star edition uses a white-on-silver shell. Keep the photograph
// intact inside its outline, then recover the printed glyphs separately.
function splitM320(src){
 const s=src.width/1254,edge=n=>Math.round(n*s)
 const source=src.getContext('2d')
 function glyph(box,alpha){
  const [x,y,r,b]=box.map(edge)
  const layer=canvas(r-x,b-y)
  const im=source.getImageData(x,y,r-x,b-y),d=im.data
  let l=layer.width,t=layer.height,u=-1,v=-1
  for(let j=0;j<d.length;j+=4){
   const a=clamp(alpha(d[j+1]))
   d[j+3]*=a
   d[j]=d[j+1]=d[j+2]=255
   if(a<.17)continue
   const X=(j/4)%layer.width,Y=Math.floor(j/4/layer.width)
   l=Math.min(l,X);t=Math.min(t,Y);u=Math.max(u,X);v=Math.max(v,Y)
  }
  if(u<l||v<t)return layer
  const tight=canvas(u-l+3,v-t+3)
  tight.getContext('2d').putImageData(im,1-l,1-t)
  return tight
 }
 const [x,y,r,b]=[622,197,1189,812].map(edge)
 const product=canvas(r-x,b-y),g=product.getContext('2d')
 g.setTransform(s,0,0,s,-x,-y)
 g.clip(new Path2D('M624.5 368 C624.5 277 696 199 785.4 199 C832 199 873 220 904 255 C934 221 976.7 201.5 1025.6 201.5 C1114 201.5 1186 275 1186 366 L1186 643 C1186 734 1113 809.2 1025.6 809.2 C977 809.2 934 787 903.9 753.8 C874 786 832 806.5 785.6 806.5 C696 806.5 624.5 732 624.5 641 Z'))
 g.setTransform(1,0,0,1,0,0)
 g.drawImage(src,-x,-y)
 const dark=v=>(208-v)/178,light=v=>(v-54)/179
 return {
  m320:true,product,
  logo:glyph([46,18,345,112],light),
  model:glyph([51,188,509,241],dark),
  lead:glyph([51,266,203,353],dark),
  word1:glyph([203,266,608,360],dark),
  word2:glyph([50,360,450,452],dark),
  word3:glyph([50,456,292,544],dark),
  features:glyph([51,569,553,700],dark),
  foot1:glyph([79,1035,1146,1152],light),
  foot2:glyph([747,1162,1179,1233],v=>(166-v)/132)
 }
}

// A conservative estimate for square, two-column ads. Never split a busy seam.
function detectZones(src){
 if(Math.min(src.width,src.height)<240||Math.abs(src.width/src.height-1)>.08)return null
 const n=256,c=canvas(n,n),g=c.getContext('2d')
 g.drawImage(src,0,0,n,n)
 const d=g.getImageData(0,0,n,n).data,edge=new Float32Array(n*n)
 const vertical=new Float32Array(n*n),rows=new Float32Array(n),lines=new Float32Array(n)
 let holes=0
 for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
  const p=y*n+x,k=p*4
  if(d[k+3]<245)holes++
  let dx=0,dy=0
  for(let j=k;j<k+3;j++){
   dx=Math.max(dx,Math.abs(d[j-4]-d[j+4]))
   dy=Math.max(dy,Math.abs(d[j-n*4]-d[j+n*4]))
  }
  vertical[p]=clamp((dx-28)/65)
  const w=edge[p]=clamp((Math.max(dx,dy)-18)/55)
  if(x>=6&&x<250){
   rows[y]+=w/244
   if(dy>42&&dx<25)lines[y]+=1/244
  }
 }
 if(holes>n*n*.025)return null
 const avg=(a,l,h)=>{let s=0;for(let i=l;i<h;i++)s+=a[i];return s/(h-l)}
 const seam=(a,j)=>.55*avg(a,j-1,j+1)+.45*avg(a,j-3,j+3)
 function banner(top){
  let pos=top?0:n,best=.066
  for(let j=top?16:182;j<(top?53:238);j++){
   const outer=top?avg(rows,4,j-2):avg(rows,j+2,n-4)
   const inner=top?avg(rows,j+3,j+31):avg(rows,j-31,j-3)
   const band=Math.max(...lines.slice(j-1,j+2))
   const gap=seam(rows,j)
   const score=Math.min(.14,outer)*.63+Math.min(.12,inner)*.6-gap*1.6-.0018*Math.abs(j-(top?30:216))
   if(outer<.035||inner<.02)continue
   if(band>.59&&outer>.06){
    const s=.18+band*.04-.001*Math.abs(j-(top?30:216))
    if(s>best){best=s;pos=j}
   }else if(gap<.033&&score>best){best=score;pos=j}
  }
  return pos
 }
 const t=banner(true),b=banner(false),cols=new Float32Array(n)
 for(let x=0;x<n;x++)for(let y=t+3;y<b-3;y++)cols[x]+=vertical[y*n+x]/(b-t-6)
 let cut=0,best=1
 for(let x=102;x<=154;x++){
  const gap=seam(cols,x)
  const score=gap+.0013*Math.abs(x-128)-.08*Math.min(.14,avg(cols,x-25,x-3),avg(cols,x+3,x+25))
  if(gap<.024&&score<Math.min(best,.023)){best=score;cut=x}
 }
 if(!cut)return null
 const l=avg(cols,7,cut-2),r=avg(cols,cut+2,249)
 if(Math.max(l,r)<.078||Math.min(l,r)<.008||Math.max(l,r)<1.38*Math.min(l,r)||seam(cols,cut)>.49*Math.max(l,r))return null
 function trim(x0,y0,x1,y1){
  let a=x1,b=y1,u=x0,v=y0
  for(let y=y0+2;y<y1-2;y++)for(let x=x0+2;x<x1-2;x++)if(edge[y*n+x]>.13){
   a=Math.min(a,x);b=Math.min(b,y);u=Math.max(u,x+1);v=Math.max(v,y+1)
  }
  return [Math.max(x0,a-5),Math.max(y0,b-5),Math.min(x1,u+5),Math.min(y1,v+5)].map(z=>z/n)
 }
 const left=trim(0,t,cut,b),right=trim(cut,t,n,b)
 const copy=l>r?left:right,product=l>r?right:left
 if(product[2]-product[0]<.21||product[3]-product[1]<.23||copy[3]-copy[1]<.16)return null
 return {header:t?[0,0,1,t/n]:null,copy,product,footer:b<n?[0,b/n,1,1]:null}
}

// Extract a single ink on a plain, opaque background. Keep the entire rectangle
// for photographic backgrounds, gradients, illustrations and mixed lettering.
function flexInk(src,box){
 if(!box||box.length!==4||!box.every(Number.isFinite))return null
 const [x,y,x1,y1]=box.map((v,i)=>Math.round(clamp(v)*(i%2?src.height:src.width)))
 const w=x1-x,h=y1-y
 if(w<32||h<12)return null
 const out=canvas(w,h),g=out.getContext('2d')
 g.drawImage(src,-x,-y)
 const im=g.getImageData(0,0,w,h),d=im.data
 const sample=[],step=Math.max(1,Math.ceil(Math.sqrt(w*h/16000)))
 for(let j=0;j<h;j+=step)for(let i=0;i<w;i+=step)sample.push(4*(j*w+i))
 const median=items=>[0,1,2].map(k=>items.map(i=>d[i+k]).sort((a,b)=>a-b)[items.length>>1])
 const bg=median(sample)
 const dist=i=>Math.max(...bg.map((v,k)=>Math.abs(v-d[i+k])))
 const dots=sample.filter(i=>dist(i)>45)
 if(dots.length<sample.length*.017||dots.length>sample.length*.42)return null
 if(sample.filter(i=>dist(i)>12).length>dots.length+sample.length*.12)return null
 dots.sort((a,b)=>dist(b)-dist(a))
 const fg=median(dots.slice(0,Math.max(1,dots.length*.28))),vec=fg.map((v,k)=>v-bg[k])
 const scale=vec.reduce((s,v)=>s+v*v,0)
 if(scale<90*90)return null
 let bad=0,count=0,strokes=0,occupied=0,wide=0
 for(let j=0;j<h;j++){
  let last=false,runs=0,ink=0
  for(let k=0;k<w;k++){
   const i=(j*w+k)*4
   if(d[i+3]<248)return null
   const r=d[i]-bg[0],u=d[i+1]-bg[1],b=d[i+2]-bg[2]
   let a=clamp((r*vec[0]+u*vec[1]+b*vec[2])/scale)
   if(Math.max(Math.abs(r-a*vec[0]),Math.abs(u-a*vec[1]),Math.abs(b-a*vec[2]))>24)bad++
   if(a>.4){ink++;if(!last)runs++}
   last=a>.4
   d[i]=d[i+1]=d[i+2]=255
   d[i+3]=255*clamp((a-.045)/.91)
  }
  if(ink>.005*w){occupied++;strokes+=runs;if(ink>.74*w)wide++}
  count+=ink
 }
 if(bad>count*.024||!occupied||strokes<occupied*3||wide>occupied*.12)return null
 return out
}


// Unfamiliar artwork may already include a logo, icons or photographed type.
// Keep each selection intact. Tint only unambiguous, single-colour printing.
function zoneDesign(src,zones,colour){
 const blocks={}
 for(const [id,rect] of Object.entries(zones)){
  if(!rect)continue
  const [x,y,r,b]=rect.map((v,i)=>Math.round((i%2?src.height:src.width)*clamp(v)))
  if(r<=x||b<=y)continue
  const mask=colour&&id!=='product'&&id!=='extra'&&flexInk(src,rect)
  blocks[id]={image:mask||cutout(src,x,y,r-x,b-y).c,tint:!!mask}
 }
 if(!blocks.product||!blocks.copy)return null
 return {flex:true,blocks}
}
function flexCover(state,n,limit){
 const {src,design,variant}=state
 const scale=limit?Math.min(1,limit/Math.max(src.width,src.height)):1
 const out=canvas(Math.round(src.width*scale),Math.round(src.height*scale))
 const u=Math.min(out.width,out.height)/1200,W=out.width/u,H=out.height/u
 const g=out.getContext('2d')
 g.scale(u,u);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 const a=campaignIndex(n,variant),[,ink,key,bar,paper,accent,format,atlas]=campaigns[a]
 const dark=[0,3,8,9,11].includes(a),bg=dark?'#091728':'#fafbff'
 const cols=['#082141','#ffde00','#ffd7d8','#043b32','#40d8ca','#ffe5bb','#d7c6ff','#eedec4','#231c16','#531538','#d5f6dd','#a81808','#d5efff','#ffe0e1','#ffd1be','#aeefff']
 const block=design.blocks
 const rev=!state.locked&&([0,3,6,9,10,12].includes(a)!==(variant%2===1))
 const pop=a===4||a===1
 const box=(x,y,w,h,c,r=0)=>{
  g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 const gradient=g.createLinearGradient(0,0,W,H)
 gradient.addColorStop(0,bg);gradient.addColorStop(.72,cols[a]);gradient.addColorStop(1,dark?bar:cols[a])
 box(0,0,W,H,gradient)
 const scene=atlas>=0?artboards[atlas>>2]:scenes[({6:3,11:5,12:0,13:11,14:1,15:7})[a]>>2]
 if(scene&&!pop){
  const i=atlas>=0?atlas%4:({6:3,11:5,12:0,13:11,14:1,15:7})[a]%4
  const w=(scene.naturalWidth||scene.width)/2
  g.save()
  if(rev){g.translate(W,0);g.scale(-1,1)}
  g.globalAlpha=.76
  g.drawImage(scene,i%2*w+5,(i>>1)*w+5,w-10,w-10,0,0,W,H);g.restore()
 }else if(pop){
  box(0,0,W,H,cols[a])
  g.save()
  if(rev){g.translate(W,0);g.scale(-1,1)}
  g.fillStyle=a===1?'#fff8ed':'#ff605b'
  g.beginPath();g.moveTo(0,0);g.lineTo(W*.75,0);g.lineTo(W*.26,H);g.lineTo(0,H);g.fill()
  if(a===4)for(let x=W*.75;x<W;x+=24)for(let y=0;y<H;y+=24)box(x,y,6,6,'#24232a',3)
  g.restore()
 }
 const margin=38,gap=35
 function tile(id,x,y,w,h,colour=ink){
  const t=block[id]
  if(!t||w<1||h<1)return
  const image=t.image,k=Math.min(w/image.width,h/image.height)
  const bw=image.width*k,bh=image.height*k,xx=x+(w-bw)/2,yy=y+(h-bh)/2
  g.save()
  if(t.tint){
   const c=canvas(image.width,image.height),q=c.getContext('2d')
   q.drawImage(image,0,0);q.globalCompositeOperation='source-in';q.fillStyle=colour;q.fillRect(0,0,c.width,c.height)
   if(id!=='footer')box(x-8,y-7,w+16,h+14,bg+'e8',22)
   g.drawImage(c,xx,yy,bw,bh)
  }else{
   const b=id==='product'?10:7
   if(pop)box(xx-b+9,yy-b+12,bw+2*b,bh+2*b,'#161622',9)
   else{g.shadowColor='#060e222e';g.shadowOffsetY=9*u;g.shadowBlur=23*u}
   box(xx-b,yy-b,bw+2*b,bh+2*b,pop?'#161622':id==='product'?accent:'#fff',b+3)
   g.shadowColor='transparent'
   g.drawImage(image,xx,yy,bw,bh)
  }
  g.restore()
 }
 const rows=id=>block[id]?Math.max(70,Math.min(H*(id==='header'?.18:.23),(W-2*margin)*block[id].image.height/block[id].image.width)):0
 const head=rows('header'),foot=rows('footer')
 if(head)tile('header',margin,margin,W-2*margin,head)
 if(foot){
  box(0,H-foot-2*margin,W,foot+2*margin,bar)
  tile('footer',margin,H-foot-margin,W-2*margin,foot,paper)
 }
 const top=head?head+2*margin:margin,ht=H-top-(foot?foot+3*margin:margin)
 const room=W-2*margin
 const rect=(id)=>block[id].image.width/block[id].image.height
 const stack=!state.locked&&(H/W>1.48||rect('copy')>1.08&&[2,6,8,11,12].includes(a))
 const extra=!!block.extra
 if(stack){
  const h=Math.max(ht*.19,Math.min(ht*.4,room/rect('copy')))
  const invert=a===8||a===11
  tile('copy',margin,invert?top+ht-h:top,room,h)
  const y=invert?top:top+h+gap
  const r=extra?room*.61:room
  tile('product',margin,y,r,ht-h-gap)
  if(extra)tile('extra',margin+r+gap,y,room-r-gap,ht-h-gap)
 }else{
  const portion=clamp((rect('product')/(rect('product')+rect('copy'))-.5)*.7+.5)
  const pw=(room-gap)*(.39+.265*portion+([2,5,8].includes(a)?.038:0))
  const cw=room-gap-pw
  const px=rev?margin:margin+cw+gap,cx=rev?margin+pw+gap:margin
  const aux=extra?Math.min(ht*.38,cw/rect('extra'))+gap:0
  tile('product',px,top,pw,ht)
  tile('copy',cx,top,cw,ht-aux)
  if(extra)tile('extra',cx,top+ht-aux+gap,cw,aux-gap)
 }
 return out
}
