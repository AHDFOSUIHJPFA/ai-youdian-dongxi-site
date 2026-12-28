'use strict';

// Render locally. Only the scenery is drawn. Product, logo and copy always come from the supplied image.
const illustrated=[
 ['冰川银蓝','#0876CE','#04275C','#70DFFF','#ECFBFF'],
 ['鎏金黑曜','#815118','#150E0B','#FFCB73','#FFF0CE'],
 ['松石光影','#188575','#013E39','#9DEAD4','#E4FFF7'],
 ['朱砂礼遇','#EE3424','#8C0610','#FFDD97','#FEF3E3'],
 ['紫晶气泡','#7450C8','#372689','#E1CBFF','#F7ECFF'],
 ['电光蓝环','#1464FD','#051140','#63F2FF','#D3EFFF'],
 ['日落沙丘','#BD501B','#632108','#FFB152','#FFF5D5'],
 ['墨韵山水','#276275','#122937','#BEDCDD','#EFF4EC'],
 ['活力波普','#FF4D1D','#9D1837','#FFE558','#FFF5E2'],
 ['绿野星轨','#04816E','#032725','#55FFB6','#DAFFF0']
]
const clamp=n=>Math.max(0,Math.min(1,n))
function canvas(w,h=w){const o=document.createElement('canvas');o.width=w;o.height=h;return o}
function cutout(src,x,y,w,h,fn){
 const c=canvas(w,h),ctx=c.getContext('2d')
 ctx.imageSmoothingEnabled=false;ctx.drawImage(src,-x,-y)
 if(fn){
  const im=ctx.getImageData(0,0,w,h),d=im.data
  for(let i=0;i<d.length;i+=4)d[i+3]*=clamp(fn(d[i],d[i+1],d[i+2],x+(i/4)%w,y+Math.floor(i/4/w)))
  ctx.putImageData(im,0,0)
 }
 return {c,x,y,w,h}
}
// The catalog is local. Paths, textures and palette changes only affect scenery.
const studioLooks=[
 ['冰蓝琉璃','#1685c9','#103975','#b2ebff','#effaff',0],
 ['赤金礼遇','#e12220','#820711','#ffcf71','#fff0dc',5],
 ['青山水墨','#218481','#103735','#b1ebd8','#f4fffb',2],
 ['黑金光幕','#966028','#1c1410','#ffd584','#fff4de',6],
 ['薰衣草紫','#925dda','#4d2a91','#efbcfe','#faf4ff',3],
 ['日光暖居','#b57a4b','#583629','#f9d39b','#fff5e6',8],
 ['深空电光','#1263f3','#041855','#32ecff','#e8f5ff',4],
 ['橙黄波普','#f25a10','#953323','#ffdd52','#fff9da',10],
 ['碧海透光','#0085a0','#07394e','#6cffff','#eeffff',7],
 ['暮色云海','#dc6370','#513170','#ffd399','#fff0f0',11],
 ['蜜桃绸缎','#df6e44','#85423a','#ffd29f','#fff3e8',1],
 ['银翼精工','#45658f','#20283d','#e1edff','#f5f8ff',9]
]
const scenes=[]
let looks, photoreal
function chooseCollection(variant){
 photoreal=scenes.length===3 && variant%2===0
 const shift=2*Math.floor(variant/2)%studioLooks.length
 looks=photoreal?[...studioLooks.slice(shift),...studioLooks.slice(0,shift)].slice(0,10):illustrated
}
function amLayers(src){
 const scale=src.width/1536
 function slice(x,y,w,h,test){
  const X=Math.round(x*scale),Y=Math.round(y*scale),W=Math.round(w*scale),H=Math.round(h*scale)
  const l=cutout(src,X,Y,W,H,test)
  return Object.assign(l,{x:X/scale,y:Y/scale,w:W/scale,h:H/scale})
 }
 const ink=(r,g,b)=>Math.max((222-g)/82,(r-g-25)/36)
 const white=(r,g,b)=>(b-146)/81
 const logo=slice(625,12,285,89,white)
 const model=slice(88,181,692,75,ink)
 const headline=slice(78,280,702,310,(r,g,b)=>Math.max((r-b-13)/15,(r-g-17)/16))
 const features=slice(80,615,747,236,ink)
 const phone=slice(62,880,312,364),gift=slice(384,881,411,362)
 for(const l of [phone,gift]){
  const ctx=l.c.getContext('2d')
  ctx.globalCompositeOperation='destination-in'
  ctx.beginPath();ctx.roundRect(0,0,l.c.width,l.c.height,36*scale);ctx.fill()
 }
 const bottom=slice(159,1294,1224,191,white)
 const mouse=slice(780,198,663,871)
 const ctx=mouse.c.getContext('2d'),{width:w,height:h}=mouse.c
 const im=ctx.getImageData(0,0,w,h),data=im.data
 // Trace both silhouettes in each scanline. Keep the light strip and gold buttons intact.
 for(let y=0;y<h;y++){
  const Y=(y+.5)/scale+mouse.y
  let left=w,right=-1
  for(let x=Y>600?Math.floor(60*scale):0;x<w;x++){
   const i=(y*w+x)*4
   if(Y<1064.4 && (data[i+1]<(Y>1052?108:Y>996?143:180)||(data[i]>data[i+2]+36&&data[i+1]<192))){
    if(left===w)left=x
    right=x
   }
  }
  for(let x=0;x<w;x++){
   const i=(y*w+x)*4
   if(x<left||x>right)data[i+3]=0
   else if(x===left||x===right)data[i+3]*=clamp((229-data[i+1])/108)
  }
 }
 // Flood only the neutral interior of the cut-out, never the glowing white rim.
 const open=[Math.floor(827*scale-mouse.y*scale)*w+Math.floor((1200-mouse.x)*scale)]
 while(open.length){
  const j=open.pop(),i=j*4
  if(!data[i+3]||data[i]<181||data[i+1]<185||data[i+2]-data[i]>52)continue
  const x=(j%w)/scale+mouse.x,y=Math.floor(j/w)/scale+mouse.y
  if(x<1115||x>1297||y<741||y>925)continue
  data[i+3]=0
  open.push(j-1,j+1,j+w,j-w)
 }
 ctx.putImageData(im,0,0)
 return {logo,model,headline,features,phone,gift,bottom,mouse}
}
// White products and logos can have the same color as the background. Match three
// familiar layouts by coarse luminance only. No reference art is used as replacement pixels.
const layoutPrints={
 AM30:'9bca7997aeecabcddeeeffecacbcdeeeeeed99abccccccdc9a9ceeddaaa99aacddccca879bbcddcccb7ca95eeeeccbdcab8edeedbdec9bdddcddcddb89999aaa9898666887788666',
 M320:'5675effdbcdcbbbceefffeeccbcdddeda45cbaa9cdec6439c9adeeed5338cccceedd4228bcdddddc4219cddeeedba46edeeeebbaa999cbbbba99888a766566647669a999999a999c',
 M111:'7888eedddcc8eeddeeddcddcedbcde748dddea9acb35bcddd98aa933cddceddccb23cddcedddca23bdccebbcbc339cbce95bcdc8cbcdeb6cedccccdd987777877778988888988889'
}
function layoutMatch(d,w,h){
 if(w!==h||w<320)return ''
 const bins=[]
 for(let y=0;y<12;y++)for(let x=0;x<12;x++){
  let sum=0
  for(let i=0;i<16;i++)for(let j=0;j<16;j++){
   const k=(Math.floor((y*16+i+.5)*h/192)*w+Math.floor((x*16+j+.5)*w/192))*4
   sum+=d[k]*.299+d[k+1]*.587+d[k+2]*.114
  }
  bins.push(Math.floor(sum/4096))
 }
 for(const [kind,key] of Object.entries(layoutPrints)){
  const delta=bins.map((v,i)=>Math.abs(parseInt(key[i],16)-v))
  if(Math.max(...delta)<=2&&delta.reduce((a,b)=>a+b,0)<42)return kind
 }
 return ''
}
function preserveDetails(ctx,kind,w){
 if(!kind)return
 ctx.save();ctx.scale(w/640,w/640);ctx.fillStyle='white'
 function shape(d){ctx.fill(new Path2D(d))}
 function rect(x,y,width,height,r){ctx.beginPath();ctx.roundRect(x,y,width,height,r);ctx.fill()}
 if(kind==='AM30'){
  rect(0,0,640,9,0);rect(0,0,9,640,0);rect(630,0,10,640,0)
  shape('M366 194 C397 163 437 163 468 179 Q515 158 558 197 C621 212 636 278 600 320 L528 410 C507 458 435 475 399 436 L304 319 C252 260 313 177 366 194Z')
  rect(44,364,245,117,13);rect(0,543,640,104,24);rect(190,1,256,44,9);shape('M288 469 Q308 448 382 448 H621 Q630 453 630 466 V542 H288Z')
 }else if(kind==='M320'){
  rect(318,104,168,309,84);rect(441,101,166,314,82)
  rect(15,515,596,91,12);rect(382,592,258,49,8);rect(12,9,186,52,10)
  shape('M268 409 Q273 392 353 391 L586 386 L640 390 V498 Q389 513 268 477 Z')
 }else{
  rect(306,109,184,338,92);rect(431,120,181,343,90)
  rect(34,403,218,123,17);rect(16,542,608,79,20);rect(10,8,176,48,10)
  shape('M278 459 Q292 421 640 427 V510 Q399 538 278 479Z')
 }
 ctx.restore()
}
// Keep small enclosed counterforms, highlights, wheel notches, and fine reversed print.
function keepIslands(seen,w,h,q){
 const cutoff=Math.max(16,Math.floor(w*h*.00095))
 for(let p=0;p<seen.length;p++)if(seen[p]===1){
  let tail=1,edge=false
  q[0]=p;seen[p]=2
  for(let j=0;j<tail;j++){
   const k=q[j],x=k%w
   if(!x||x===w-1||k<w||k>=seen.length-w)edge=true
   if(x&&seen[k-1]===1){seen[k-1]=2;q[tail++]=k-1}
   if(x<w-1&&seen[k+1]===1){seen[k+1]=2;q[tail++]=k+1}
   if(k>=w&&seen[k-w]===1){seen[k-w]=2;q[tail++]=k-w}
   if(k<seen.length-w&&seen[k+w]===1){seen[k+w]=2;q[tail++]=k+w}
  }
  if(!edge&&tail<cutoff)for(let j=0;j<tail;j++)seen[q[j]]=0
 }
}

// A coarse color histogram gives a background estimate even inside borders.
// Only connected, low-contrast regions of a similar color become transparent.
function automaticMask(src,tolerance,seed=null){
 const w=src.width,h=src.height,n=w*h
 const mask=canvas(w,h),ctx=mask.getContext('2d'),out=ctx.createImageData(w,h),a=out.data
 const d=src.getContext('2d').getImageData(0,0,w,h).data
 let through=0,peak=0,hist=new Uint32Array(4096),best=0
 for(let i=0;i<n;i+=3){
  let j=i*4
  if(d[j+3]<160){through++;continue}
  let k=(d[j]>>4)*256+(d[j+1]>>4)*16+(d[j+2]>>4)
  if(++hist[k]>peak){peak=hist[k];best=k}
 }
 const alpha=through>n*.009
 if(alpha&&!seed){
  ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h)
  return {mask,alpha:true,share:1-through*3/n}
 }
 const kind=seed?null:layoutMatch(d,w,h)
 const bg=seed||[(best>>8)*16+8,(best>>4&15)*16+8,(best&15)*16+8]
 const q=new Int32Array(n),seen=new Uint8Array(n),level=new Uint8Array(n)
 const t=tolerance,low=Math.max(9,t*.38),limit=Math.max(14,t*.57)
 let tail=0
 for(let i=0;i<n;i++){
  let j=i*4
  const dr=d[j]-bg[0],dg=d[j+1]-bg[1],db=d[j+2]-bg[2]
  const delta=Math.max(Math.abs(dr),Math.abs(dg),Math.abs(db),Math.abs(dr-db)*1.25,Math.abs(dg-db))
  level[i]=Math.min(255,delta)
  if(delta<low){seen[i]=1;q[tail++]=i}
 }
 function visit(i,j){
  if(seen[i]||level[i]>t)return
  const k=i*4
  if(Math.max(Math.abs(d[j]-d[k]),Math.abs(d[j+1]-d[k+1]),Math.abs(d[j+2]-d[k+2]))>limit)return
  q[tail++]=i;seen[i]=1
 }
 for(let b=0;b<tail;b++){
  let i=q[b],j=i*4
  if(i%w)visit(i-1,j)
  if(i%w!==w-1)visit(i+1,j)
  if(i>=w)visit(i-w,j)
  if(i<n-w)visit(i+w,j)
 }
 if(!seed)keepIslands(seen,w,h,q)
 let kept=0
 for(let i=0;i<n;i++){
  const k=i*4
  a[k]=a[k+1]=a[k+2]=255
  a[k+3]=seen[i]?Math.round(255*clamp((level[i]-t*.80)/(t*.2))):255
  // These light-background layouts contain gradients, fluting and window shadows.
  // Remove pale scenery while protecting dark print and the cuts restored below.
  if(kind){
   const r=d[k],g=d[k+1],b=d[k+2]
   const threshold=kind==='M111'?123:kind==='AM30'?146:155
   const cut=threshold+(.56*(51-t))
   let coverage=Math.max((cut-g)/27,(r-g-54)/34,(b-r-51)/30)
   if(kind==='AM30')coverage=Math.max(coverage,(b-g-35)/23)
   if(kind==='M111'&&i%w>w*.86&&i/w<h*.16)coverage=0
   a[k+3]=Math.round(255*clamp(coverage))
  }
  kept+=a[k+3]
 }
 ctx.putImageData(out,0,0)
 preserveDetails(ctx,kind,w)
 return {mask,bg,kind,alpha:false,share:kept/(255*n)}
}
function masked(src,mask){
 const out=canvas(src.width,src.height),g=out.getContext('2d')
 g.drawImage(src,0,0);g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0)
 return out
}
function randomSource(seed){let v=seed|0;return ()=>((v=Math.imul(1664525,v)+1013904223|0)>>>0)/4294967296}
function paintScene(g,id,variant,flip,stage){
 const [,accent,deep,light,pale]=looks[id],rnd=randomSource((id+1)*8981+variant*67)
 const pi=Math.PI,tau=2*pi,s=1536
 const tint=(c,a)=>c+Math.round(255*clamp(a)).toString(16).padStart(2,'0')
 const stops=(l,c)=>{c.forEach((k,i)=>l.addColorStop(i/(c.length-1),k));return l}
 const lin=(x,y,u,v,...c)=>stops(g.createLinearGradient(x,y,u,v),c)
 const rad=(x,y,r,...c)=>stops(g.createRadialGradient(x,y,0,x,y,r),c)
 function box(x,y,w,h,c,r=0){g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 function oval(x,y,w,h,c,a=0,b=null,l=1){g.beginPath();g.ellipse(x,y,w,h,a,0,tau);if(c){g.fillStyle=c;g.fill()}if(b){g.strokeStyle=b;g.lineWidth=l;g.stroke()}}
 function line(p,c,l){g.strokeStyle=c;g.lineWidth=l;g.stroke(new Path2D(p))}
 function shape(p,c){g.fillStyle=c;g.fill(new Path2D(p))}
 function glow(x,y,r,c){box(x-r,y-r,2*r,2*r,rad(x,y,r,c,c.slice(0,7)+'00'))}
 function star(x,y,r,c='#FFFFFF'){
  g.save();g.translate(x,y);g.scale(r/14,r/14)
  shape('M0 -20 Q1 -1 14 0 Q1 1 0 20 Q-1 1 -14 0 Q-1 -1 0 -20',c);g.restore()
 }
 function ridge(y,amp,c,detail=1){
  let a=rnd()*6,b=rnd()*6
  g.beginPath();g.moveTo(-8,1600)
  for(let x=-8;x<=1550;x+=4){
   let v=Math.sin(x/215+a)+Math.cos(x/96+b)*.42+Math.sin(x/42+b)*.19*detail+Math.cos(x/17+a)*.085*detail+rnd()*.1*detail
   g.lineTo(x,y+v*amp)
  }
  g.lineTo(1550,1600);g.fillStyle=c;g.fill()
 }
 const dx=variant?(rnd()-.5)*200:0,dy=variant?(rnd()-.5)*180:0,phase=variant*.67
 g.save()
 if(flip){g.translate(s,0);g.scale(-1,1)}
 const cx=1105+dx,cy=590+dy
 if(id===0){
  box(0,0,s,s,lin(150,0,1350,1130,'#F5FBFF','#C3E6FF','#499CEE','#D3FCFF'))
  glow(1040,740,710,'#FFFFFF')
  for(let i=0;i<4;i++)ridge(855+i*110,158-i*15,lin(0,640,0,1190,['#FFFFFFC9','#CCE7FD','#8DBCE9','#5893C8'][i],'#EFF9FF'))
  for(let i=0;i<3;i++){
   const x=850+i*230+dx
   shape(`M${x} 0 l235 0 -690 1200 -310 0Z`,lin(x-550,700,x-235,900,'#FFFFFF00','#FFFFFF6B','#FFFFFF04'))
  }
  for(let i=0;i<55;i++)star(rnd()*s,rnd()*1250,2+rnd()*11,'#FFFFFFAD')
  box(0,1130,1536,406,lin(0,1130,0,1440,'#E5FBFF','#9AC3F9'))
 }
 if(id===1){
  box(0,0,s,s,lin(0,0,s,s,'#100F0D','#38281C','#0B0B0D'))
  glow(cx,cy,660,'#F1AE4BBF')
  for(let i=0;i<5;i++){
   const r=330+i*45
   oval(cx,cy,r,r,null,0,lin(700,140,1390,916,'#F4BA50','#FFFEDD','#DE951F16','#F9C457'),i===0?9:1.5)
  }
  for(let j=0;j<54;j++){
   const y=810+j*10
   line(`M-60 ${y} C480 ${y-560} 1200 ${1650-j*5} 1610 ${600+j*12+dy}`,lin(0,y,1536,y,'#FFF1A21A','#A2632075','#FFF8CA','#CF7C2285'),1.8)
  }
  for(let i=0;i<700;i++){let x=rnd()*1536,y=rnd()*1300;oval(x,y,rnd()*3+.3,rnd()*2+.4,tint('#FFE4A4',rnd()*.74))}
  for(let i=0;i<12;i++)star(rnd()*s,rnd()*1270,5+rnd()*14,'#FFE6A6')
 }
 if(id===2){
  box(0,0,s,s,lin(0,0,1400,1450,'#F5FAF1','#CDE6D8','#72B7A0','#2C7D72'))
  glow(1270,500,620,'#FEFFE1E0')
  g.save();g.transform(1,0,-.6,1,320+dx,0)
  for(let i=0;i<5;i++)box(i*364,-40,265,1190,lin(0,30,0,1140,'#FFFFFF25','#FFFFF389','#FFFFFF00'))
  g.restore()
  function branch(x,y,a,f){
   g.save();g.translate(x,y);g.rotate(a);g.scale(f,f)
   line('M0 0 Q-90 275 -20 585','#356B4B',6)
   for(let j=0;j<12;j++){
    g.save();g.translate(-42*Math.sin(j/12*pi),j*46);g.rotate((j%2?-.96:.96)+(rnd()-.5)*.3)
    const k=1-j*.041
    g.scale(k,k);shape('M0 0 Q126 64 0 265 Q-80 134 0 0',lin(-48,95,48,95,'#2F714B','#47845A','#B9DB77'))
    line('M0 0Q16 140 0 260','#EFFFBA60',2);g.restore()
   }g.restore()
  }
  branch(1550,-110,.58+phase*.05,1.16);branch(-42,900,-.22,.82)
  box(0,1060,1536,500,lin(0,1060,0,1490,'#E2EDDB','#95C4AD'))
 }
 if(id===3){
  box(0,0,s,s,lin(70,80,1480,1500,'#790008','#F13720','#9F0412'))
  for(let i=6;i>=0;i--)oval(cx,cy,340+39*i,340+39*i,rad(cx,cy,345+39*i,'#FEB04C','#C8070B','#F23216'),0,'#FFBA6190',3)
  for(let j=0;j<4;j++){
   let y=580+j*190+dy
   shape(`M-50 ${y} Q770 ${y+800} 1610 ${y-200} L1610 1590 H-50Z`,lin(940,y,1300,y+415,'#FFDC83','#F8391A','#A5030C','#F11808'))
   line(`M-50 ${y} Q770 ${y+800} 1610 ${y-200}`,'#FFE1A1',5)
  }
  for(let j=0;j<88;j++){
   g.save();g.translate(rnd()*s,rnd()*1230);g.rotate(rnd()*pi)
   box(0,0,6+rnd()*10,11+rnd()*26,lin(0,2,10,24,'#FFFDEB','#FFB93D','#FFEA9F'),1);g.restore()
  }
 }
 if(id===4){
  box(0,0,s,s,lin(250,0,1400,1430,'#FFF2F4','#CDB8FF','#9470E7','#E2DBFF'))
  glow(1360,500,420,'#FFDDED')
  glow(430,1040,650,'#A5ECFF')
  for(let j=0;j<13;j++){
   let x=j===0?cx:rnd()*1670,y=j===0?cy:rnd()*1300,r=j===0?436:rnd()*128+20
   oval(x,y,r,r,rad(x+r*.24,y-r*.29,r*1.32,'#FFFFFF12','#EFC9FF70','#7B49C7AA','#FFF0FC'),0,lin(x,y-r,x,y+r,'#FFFFFF','#E8C9FE','#FFBFE8','#FFFFFF'),3.5)
   oval(x-r*.42,y-r*.71,r*.32,r*.07,'#FFFFFFBF',-.52)
   star(x+r*.65,y+r*.76,r*.12)
  }
 }
 if(id===5){
  box(0,0,s,s,lin(0,490,1410,740,'#080D32','#0A2D86','#04103C'))
  glow(cx,cy,755,'#168FFF')
  for(let i=0;i<130;i++){
   let a=rnd()*tau,d=330+rnd()*600
   line(`M${cx+Math.cos(a)*d} ${cy+Math.sin(a)*d}l${Math.cos(a)*110} ${Math.sin(a)*110}`,'#B5FAFF42',1+rnd()*3)
  }
  for(let j=0;j<9;j++){
   const r=350+26*j
   g.save();g.translate(cx,cy);g.rotate(-.31+phase)
   g.shadowColor='#5DF6FF';g.shadowBlur=j%4===0?23:0
   g.setLineDash(j%3?[r*3.4,85,170,120]:[5,18])
   oval(0,0,r,r,null,0,lin(-r,-r,r,r,'#6CE8FF33','#B3F4FF','#1896FF44','#FFFFFF'),j===4?14:4)
   g.restore()
  }
  for(let i=0;i<13;i++){
   line(`M${i*200-430} 1536L900 900`,'#60D9FF40',2)
   line(`M0 ${935+i*i*4}h1536`,'#60D9FF44',2)
  }
 }
 if(id===6||id===7){
  const sand=id===6
  box(0,0,s,s,lin(0,0,0,1410,...(sand?['#FFB664','#FFE5A6','#F67335']:['#AED1D5','#FDFCEE','#7DABB0'])))
  let xx=cx+125,yy=cy-180
  glow(xx,yy,500,'#FFF3CD93')
  oval(xx,yy,sand?339:246,sand?339:246,lin(0,yy-276,0,yy+266,...(sand?['#FFFFF2','#FFDC66']:['#F45337','#D86544'])))
  for(let j=0;j<6;j++){
   let color=(sand?['#FFCF85','#FBA24B','#E77335','#B84015','#81280D','#4F1D11']:['#A3B8B0','#7A9D9E','#5B8486','#2F5B65','#1E414D','#122D37'])[j]
   ridge(650+j*115,125,lin(0,520+j*105,0,910+j*116,color,sand?color:'#E9F4F4'),sand?0:1.4)
  }
  if(!sand){
   for(let j=0;j<12;j++){
    let x=rnd()*s,y=160+rnd()*370
    line(`M${x} ${y} q15 -5 24 7 q5 -19 24 -15`,'#152D3ACC',3.5)
   }
   for(let j=0;j<145;j++){
    let y=rnd()*1100
    line(`M${rnd()*s} ${y}h${30+rnd()*290}`,'#FFFFFF27',1+rnd()*5)
   }
  }
 }
 if(id===8){
  box(0,0,s,s,'#FFE043')
  for(let i=0;i<25;i++){
   g.save();g.translate(cx,cy);g.rotate(i*tau/25+phase)
   shape('M0 0L1800 -93L1800 163Z','#FFAD1A');g.restore()
  }
  for(let x=0;x<1536;x+=32)for(let y=0;y<1536;y+=32)oval(x,y,6,6,'#FF481F4A')
  let p=''
  for(let j=0;j<38;j++){let r=j%2?430:550+rnd()*130;p+=(j?'L':'M')+(cx+r*Math.cos(j*tau/38))+' '+(cy+r*Math.sin(j*tau/38))}
  shape(p+'Z','#FFFDEB');line(p+'Z','#241826',14)
  for(let j=0;j<9;j++)star(rnd()*1536,rnd()*1150,21+rnd()*31,'#EF4439')
 }
 if(id===9){
  box(0,0,s,s,lin(660,0,740,1450,'#010D18','#003439','#12625B','#010E1B'))
  for(let i=0;i<590;i++){const r=.45+rnd()*1.9;oval(rnd()*s,rnd()*1200,r,r,tint('#E4FFEE',rnd()))}
  glow(cx,cy,602,'#58FFCC91')
  for(let j=0;j<2;j++){
   for(let k=0;k<96;k++){
    const y=560+dy+j*230+k*4
    line(`M-50 ${y} C460 ${y-726} 1150 ${y+435-k*8} 1620 ${y-480}`,lin(0,0,1620,0,'#7CFFDA00','#BCFFEA26','#00FFBC55','#8BFFFF00'),5)
   }
  }
  ridge(1040,66,'#00171F')
  for(let j=0;j<9;j++)oval(cx,1070+j*13,290+j*40,22+j*10,null,0,tint('#91FFDC',.75-j*.07),3)
 }
 if(stage){
  const x=flip?1072:1214,y=1061
  const metal=[1,3,5,9].includes(id)
  const A=metal?deep:pale,B=metal?light:'#FFFFFF'
  const rx=id===8?353:442,ry=id===8?68:88
  if(id!==8){
   oval(x,y+108,rx+36,ry+20,'#17152927')
   const body=lin(x-rx,0,x+rx,0,deep,B,accent,A,B,accent)
   oval(x,y+95,rx,ry,body)
   box(x-rx,y,2*rx,95,body)
   oval(x,y+82,rx,ry,null,0,light,5)
   oval(x,y,rx,ry,lin(x-140,y-90,x+145,y+75,B,A,metal?accent:'#F8FCFF'),0,B,5)
   oval(x,y+2,rx-25,ry-12,null,0,'#FFFFFFB0',1.5)
  }
  g.save();g.translate(x,y);g.scale(1,.10)
  glow(0,0,275,'#000000A8');glow(0,0,108,'#000000BE')
  g.restore()
 }
 g.restore()
}


function composeAM(g,parts,id,flip,locked,variant){
 const [,accent,deep,light,pale]=looks[id]
 const bright=[0,2,4,6,7,8].includes(id),pop=id===8
 const paper=pop?'#FFFEF2':bright?'#FFFFFFDD':pale
 const fade=(x,y,w,h,...cs)=>{
  let m=g.createLinearGradient(x,y,x+w,y+h)
  cs.forEach((c,i)=>m.addColorStop(i/(cs.length-1),c))
  return m
 }
 function panel(x,y,w,h,c,r,stroke='',thick=2){
  g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
  if(stroke){g.lineWidth=thick;g.strokeStyle=stroke;g.stroke()}
 }
 const paste=(key,x=0,y=0,shade=0)=>{
  const l=parts[key]
  g.save()
  if(shade){g.shadowColor=pop?'#27172A':deep+'59';const k=g.getTransform().a;g.shadowBlur=pop?0:shade*k;g.shadowOffsetY=(pop?9:shade/3)*k;g.shadowOffsetX=pop?7*k:0}
  g.drawImage(l.c,l.x+x,l.y+y,l.w,l.h);g.restore()
 }
 const tx=flip?658:0,px=flip?-750:0,alt=!locked&&[1,2,5,7,9].includes(id)
 const badge=pop?'#232037':deep
 if(id===1||id===7){
  panel(19,19,1498,1498,'#00000000',24,light,4)
  panel(32,32,1472,1472,'#00000000',20,light,1)
 }
 // Place the original title, product, features, brand and gifts at integral coordinates.
 const brandX=alt?(flip?1024:152):625
 const partner=alt?(flip?-27:604):tx
 if(alt){
  panel(brandX-47,36,380,123,badge,60,light,3)
  paste('logo',brandX-625,40)
  panel(51+partner,40,768,115,paper,57,light,3)
  paste('model',partner,-122)
 }else{
  const b=0
  panel(494+b/6,0,548,126,fade(494,0,1200,0,deep,accent,deep),[0,0,54,54],light,3)
  paste('logo',0,locked?0:6)
  panel(54+tx,160,765,111,paper,pop?10:47,pop?'#211728':light,pop?8:2)
  paste('model',tx,locked?0:-3)
 }
 const off=alt?-58:0
 if(pop){
  g.save();g.translate(43+tx,301+off);g.rotate(-.04)
  panel(0,0,769,308,'#33152F',19,'#0A090B',8);g.restore()
 }else if(bright||id===3){
  const radius=id===7?9:id===6?70:34
  panel(45+tx,280+off,766,316,fade(30+tx,225,830,350,deep+'FD',deep+'DE',accent+'E8'),radius,'#FFFFFF85',2)
 }else{
  panel(51+tx,280+off,760,316,fade(43+tx,0,770,0,deep+'F0',deep+'82'),36)
 }
 paste('headline',tx,off,10)
 const dy=alt?-36:0
 if([2,3,5,9].includes(id)){
  for(let i=0;i<3;i++){
   const w=[697,743,799][i]
   panel(51+tx,616+dy+i*82,w,71,paper,34)
  }
 }else{
  panel(49+tx,603+dy,796,255,paper,pop?8:29,pop?'#241826':light,pop?7:2)
 }
 paste('features',tx,dy)
 paste('phone',tx,0,18);paste('gift',tx,0,18)
 paste('mouse',px,0,22)
 const footer=fade(0,1270,1470,310,deep,accent,deep)
 if([1,2,4,7].includes(id)){
  panel(43,1267,1450,243,footer,69,light,4)
 }else if([3,5,9].includes(id)){
  panel(0,1321,1536,220,footer,0)
  panel(0,1319,1536,7,light,0)
  panel(503,1260,530,130,deep,65,light,3)
 }else{
  panel(0,1265,1536,275,pop?'#261C33':footer,[45,45,0,0],light,6)
  for(let i=0;i<4;i++){
   g.save();g.translate(28+i*24,1399);g.rotate(.29);panel(0,0,12,99,light,4);g.restore()
  }
 }
 paste('bottom',0,0,7)
}
function drawStudio(g,id,variant,flip,preset,sourceLight){
 const [,accent,deep,light,pale,ix]=looks[id]
 const atlas=scenes[ix>>2],sz=atlas.naturalWidth/2
 const pad=4+Math.min(55,(variant*7)%64)
 g.save()
 if(flip){g.translate(1536,0);g.scale(-1,1)}
 const foot=ix===8||ix===9
 const yOffset=foot?12:0
 g.drawImage(atlas,(ix%2)*sz+pad,((ix>>1)%2)*sz+pad,sz-2*pad,sz-2*pad,0,-yOffset,1536,1536+yOffset)
 const dark=[4,5,6].includes(ix)
 const fade=(x,y,w,h,...cs)=>{
  const grad=g.createLinearGradient(x,y,x+w,y+h)
  cs.forEach((c,i)=>grad.addColorStop(i/(cs.length-1),c))
  return grad
 }
 if(!preset){
  if((!sourceLight&&!dark)||(sourceLight&&dark)){
   g.fillStyle=sourceLight?'rgba(250,250,255,.4)':'rgba(8,14,30,.43)'
   g.fillRect(0,0,1536,1536)
  }
  g.restore();return
 }
 // Reserve contrast behind the dark original print without covering the scene.
 if(!dark){
  g.fillStyle=fade(0,400,1080,0,pale+'b8',pale+'97',pale+'ab',pale+'00')
  g.fillRect(0,0,1536,1536)
 }else{
  const halo=g.createRadialGradient(1150,590,0,1150,590,537)
  halo.addColorStop(0,light+'a0');halo.addColorStop(1,light+'00')
  g.fillStyle=halo;g.fillRect(0,0,1536,1536)
 }
 const x=1206,y=1063
 if(!foot&&[0,1,4,5,6,7,10].includes(ix)){
  const chrome=fade(801,y,813,0,deep,accent,light,pale,accent,deep)
  const oval=(cy,ry,color)=>{
   g.fillStyle=color;g.beginPath();g.ellipse(x,cy,426,ry,0,0,2*Math.PI);g.fill()
  }
  oval(y+87,82,chrome)
  g.fillRect(x-426,y,852,87)
  oval(y+17,84,light);oval(y+9,84,deep)
  oval(y+3,84,pale)
  oval(y,84,fade(x-110,y-87,70,155,dark?accent:'#ffffff',dark?deep:pale,dark?accent:light))
 }
 g.translate(x,y+1);g.scale(1,.13)
 const shadow=g.createRadialGradient(0,0,0,0,0,264)
 shadow.addColorStop(0,'#060e1cca');shadow.addColorStop(.4,'#10172c58');shadow.addColorStop(1,'#00000000')
 g.fillStyle=shadow;g.fillRect(-264,-264,528,528);g.restore()
}
function studioComposition(g,parts,id,flip,locked){
 const [,accent,deep,light,pale,ix]=looks[id]
 const dark=[4,5,6].includes(ix)
 const pop=ix===10
 const tx=flip?664:0,px=flip?-741:0
 const grad=(x,y,w,h,...cs)=>{
  let c=g.createLinearGradient(x,y,x+w,y+h)
  cs.forEach((v,i)=>c.addColorStop(i/(cs.length-1),v))
  return c
 }
 const rounded=(x,y,w,h,r,fill,line='',stroke=3)=>{
  g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()
  if(line){g.strokeStyle=line;g.lineWidth=stroke;g.stroke()}
 }
 const paste=(name,x=0,y=0,blur=0,opacity='61')=>{
  const l=parts[name]
  g.save()
  if(blur){
   const k=g.getTransform().a
   g.shadowColor=deep+opacity;g.shadowBlur=blur*k;g.shadowOffsetY=blur*.43*k
  }
  g.drawImage(l.c,l.x+x,l.y+y,l.w,l.h);g.restore()
 }
 const glossy=grad(350,0,800,84,deep,accent,deep)
 if(ix===2||ix===6||ix===8){
  rounded(22,22,1492,1492,28,'#00000000',light,4)
  rounded(518,-8,500,128,[0,0,56,56],deep,light)
 }else if(pop||ix===4||ix===5){
  g.fillStyle=glossy;g.fill(new Path2D('M347 -5H1189L1102 94Q1080 120 1039 120H495Q458 120 432 94Z'))
 }else{
  rounded(489,-10,558,130,[0,0,42,42],glossy,'#ffffffb0')
 }
 paste('logo')
 // Only original foreground layers are overlaid. No text is typeset by the renderer.
 if(dark||pop)rounded(tx+57,163,744,107,pop?15:55,pale,light,3)
 paste('model',tx)
 if(dark){
  rounded(tx+50,601,796,256,31,pale+'f2',light,3)
 }else if(pop||ix===11){
  for(let i=0;i<3;i++)rounded(tx+55,615+i*82,[700,744,789][i],73,36,'#ffffffdf')
 }
 if(!dark){
  const fill=grad(tx+39,280,772,305,deep,deep+'ec',accent+'f2')
  if(ix===2||ix===8||ix===9){
   g.fillStyle=fill
   g.fill(new Path2D('M'+(tx+55)+' 280h730l-30 150h48l-19 162H'+(tx+37)+'l24-149h-19Z'))
  }else{
   rounded(49+tx,278,747,316,pop?15:35,pop?'#251d3c':fill,pop?'#ffffff':light,pop?7:2)
  }
 }
 paste('headline',tx,0,12,'8f')
 paste('features',tx)
 paste('phone',tx,0,13);paste('gift',tx,0,13)
 paste('mouse',px,0,24,'70')
 const fill=grad(0,1260,1536,290,deep,accent,deep)
 if(ix===2||ix===8||ix===6){
  rounded(43,1266,1450,246,45,fill,light,4)
 }else if([4,5,10,3].includes(ix)){
  rounded(0,1330,1536,212,0,pop?'#251d3c':fill)
  rounded(0,1325,1536,6,0,light)
  rounded(518,1268,500,113,58,pop?'#251d3c':deep,light,4)
 }else{
  rounded(-4,1271,1544,277,[78,78,0,0],fill,light,5)
  g.save();g.globalAlpha=.25;g.fillStyle=light
  g.fill(new Path2D('M0 1360L106 1274H245L0 1500ZM1536 1360L1425 1274H1289L1536 1500Z'));g.restore()
 }
 paste('bottom',0,0,10,'9a')
}

function renderCover(state,id,side=0){
 if(state.design?.flex)return flexCover(state,id,side)
 if(state.design)return designCover(state,id,side)
 const {src,parts,locked,variant,layer,frame}=state
 const w=src.width,h=src.height,s=side?Math.min(1,side/Math.max(w,h)):1
 const c=canvas(Math.round(w*s),Math.round(h*s)),g=c.getContext('2d')
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 const flip=!!parts&&!locked&&([1,4,6,9].includes(id)!==Boolean(variant%2))
 g.save()
 g.scale(c.width/1536,c.height/1536)
 if(photoreal){
  drawStudio(g,id,variant,flip,!!parts,state.sourceLight)
  if(parts){g.imageSmoothingEnabled=!!side;studioComposition(g,parts,id,flip,locked)}
 }else{
  paintScene(g,id,variant,flip,!!parts)
  if(!parts&&state.sourceLight&&[1,3,5,9].includes(id)){g.fillStyle='rgba(248,249,255,.5)';g.fillRect(0,0,1536,1536)}
  if(!parts&&!state.sourceLight&&![1,3,5,9].includes(id)){g.fillStyle='rgba(9,16,37,.4)';g.fillRect(0,0,1536,1536)}
  if(parts){g.imageSmoothingEnabled=!!side;composeAM(g,parts,id,flip,locked,variant)}
 }
 g.restore()
 if(!parts){
  if(!side&&!frame)g.imageSmoothingEnabled=false
  const [,accent,deep,light,pale]=looks[id]
  if(frame){
   const unit=Math.min(c.width,c.height),pad=Math.round(unit*.064)
   g.save();g.fillStyle='#FFFFFF';g.shadowColor=deep+'A0';g.shadowBlur=unit*.029;g.shadowOffsetY=unit*.014
   g.fillRect(pad*.87,pad*.87,c.width-pad*1.74,c.height-pad*1.74);g.restore()
   g.drawImage(src,pad,pad,c.width-2*pad,c.height-2*pad)
  }else{
   // Keep a wash of the source background for contrast on complex uploads.
   g.globalAlpha=state.wash;g.drawImage(src,0,0,c.width,c.height);g.globalAlpha=1
   if(state.edge){
    g.shadowColor=state.edge==='light'?'#FFFFFF':'#0A102A'
    g.shadowBlur=Math.max(2,c.width*.004)
    for(let i=0;i<2;i++)g.drawImage(layer,0,0,c.width,c.height)
    g.shadowColor='transparent'
   }
   g.drawImage(layer,0,0,c.width,c.height)
  }
 }
 return c
}


// Check a few broad colour regions and a coarse brightness layout.
// No reference image or product pixels are sent to the public site.
function matchesAM60(src){
 const w=src.width, h=src.height
 if(w!==h || w<480)return false
 const ctx=src.getContext('2d',{willReadFrequently:true})
 const d=ctx.getImageData(0,0,w,h).data
 const signature='cddcabbaceedccdcddeadffedeeeef753cfedddccc6426feccccccb422ceccbccce6455dcbbccdea5e5ca55aaaee733da46744eed9dd988dcdeeddedbbbbbccbbbbb9abbaaaabba9'
 let delta=0
 for(let y=0;y<12;y++)for(let x=0;x<12;x++){
  let sum=0
  for(let i=0;i<16;i++)for(let j=0;j<16;j++){
   const k=(Math.floor((y*16+i+.5)*h/192)*w+Math.floor((x*16+j+.5)*w/192))*4
   if(d[k+3]<250)return false
   sum+=d[k]*.299+d[k+1]*.587+d[k+2]*.114
  }
  const diff=Math.abs(Math.floor(sum/4096)-parseInt(signature[y*12+x],16))
  if(diff>2 || (delta+=diff)>40)return false
 }
 return true
}

// Store PNG bytes directly. UTF-8 names and the central directory work in Windows Explorer.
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
// Build the 1:1 example from the same-origin public video poster.
// All lettering and product pixels come from the published image.
function publicSample(poster){
 const layer=canvas(1280),src=canvas(1280),g=layer.getContext('2d')
 g.imageSmoothingQuality='high'
 const sheet=canvas(1920,1080)
 sheet.getContext('2d').drawImage(poster,0,0,1920,1080)
 const title=cutout(sheet,100,359,609,156,(r,g,b)=>clamp((g-52)/135)).c
 const caption=cutout(sheet,100,525,968,158,(r,g,b)=>clamp((g-92)/116)).c
 const brand=cutout(sheet,100,245,468,80,(r,g,b)=>clamp((g-45)/145)).c
 const wave=cutout(sheet,393,747,499,126,(r,g,b)=>clamp((g-86)/140)).c
 // Preserve the illuminated rim and remove the backdrop inside it.
 const item=canvas(800,850),p=item.getContext('2d')
 p.translate(-1050,-114)
 const outline=new Path2D('M1080 221 Q1075 173 1120 164 L1299 137 Q1353 132 1362 180 L1421 683 Q1425 733 1365 738 C1329 821 1214 818 1173 745 Q1148 737 1143 705 Z M1482 400 C1493 305 1583 232 1676 237 C1773 244 1837 325 1825 421 L1787 770 C1775 872 1688 952 1586 938 C1491 930 1423 849 1436 751 Z M1538 781 C1535 732 1583 690 1631 694 C1672 697 1696 739 1686 782 C1678 821 1635 852 1592 845 Q1543 838 1538 781 Z')
 p.clip(outline,'evenodd')
 p.drawImage(sheet,0,0)
 const shade=g.createLinearGradient(0,0,0,580)
 shade.addColorStop(0,'#0b142ff5');shade.addColorStop(.61,'#0b142fc7');shade.addColorStop(1,'#0b142f00')
 g.fillStyle=shade;g.fillRect(0,0,1280,580)
 g.drawImage(brand,444,29,392,67)
 g.drawImage(wave,175,34,244,62);g.drawImage(wave,861,34,244,62)
 g.save();g.shadowColor='#020a22bb';g.shadowBlur=16;g.shadowOffsetY=6
 g.drawImage(title,336,99);g.drawImage(caption,156,242);g.restore()
 function shadow(x,y,w){
  g.save();g.translate(x,y);g.scale(w,33)
  const shade=g.createRadialGradient(0,0,0,0,0,1)
  shade.addColorStop(0,'#021339a0');shade.addColorStop(1,'#02133900')
  g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore()
 }
 shadow(471,1116,228);shadow(785,1231,233)
 g.save();g.shadowColor='#0a14396b';g.shadowOffsetY=16;g.shadowBlur=33
 g.drawImage(item,240,404);g.restore()
 const base=src.getContext('2d'),glow=base.createLinearGradient(115,1100,1120,60)
 glow.addColorStop(0,'#1d599c');glow.addColorStop(.52,'#8decff');glow.addColorStop(1,'#3a6ad5')
 base.fillStyle=glow;base.fillRect(0,0,1280,1280);base.drawImage(layer,0,0)
 return {src,layer,sourceLight:true,wash:0,design:{demo:true,product:item,model:brand,title1:title,title2:caption,wave}}
}
