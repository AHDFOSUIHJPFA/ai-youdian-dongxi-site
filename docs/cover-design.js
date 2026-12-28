// The two M111 posters have similarly shaped products, but different artwork.
// Verify the two shells, both wheels and the red areas before using a layout.
function detectM111(src){
 const w=src.width,h=src.height
 if(Math.abs(w-h)>w*.015||w<245)return ''
 const t=canvas(200),g=t.getContext('2d')
 g.drawImage(src,0,0,200,200)
 const d=g.getImageData(0,0,200,200).data
 function ratio(x1,y1,x2,y2,test){
  let yes=0,count=0
  for(let y=Math.round(y1*200);y<Math.round(y2*200);y++)for(let x=Math.round(x1*200);x<Math.round(x2*200);x++){
   const i=4*(x+y*200);count++
   if(d[i+3]>220&&test(d[i],d[i+1],d[i+2]))yes++
  }
  return yes/count
 }
 const red=(r,g,b)=>r>135&&r>g+65&&r>b+45
 const black=(r,g,b)=>Math.max(r,g,b)<104
 const white=(r,g,b)=>Math.min(r,g,b)>142&&Math.max(r,g,b)-Math.min(r,g,b)<33
 const isRed=ratio(.36,.009,.645,.057,red)>.48
 const beige=ratio(.018,.008,.213,.08,red)>.49
 if(!(isRed||beige)||ratio(.07,.865,.56,.938,red)<.44)return ''
 if(ratio(.52,.28,.646,.54,black)<.8||ratio(.708,.31,.907,.54,white)<.78)return ''
 if(ratio(.052,.192,.382,.34,black)<.12||ratio(.155,isRed ? .628:.72,.255,isRed ? .702:.78,black)<.64)return ''
 const wheel=isRed ? .803:.816
 if(ratio(wheel-.018,.246,wheel+.018,.313,(r,g,b)=>g<145)<.044)return ''
 const x=isRed ? .626:.622,y=isRed ? .255:.269
 if(ratio(x-.027,y-.032,x+.027,y+.032,white)<.055)return ''
 if(isRed&&ratio(.077,.552,.36,.586,red)>.35)return 'red'
 if(beige&&ratio(.084,.643,.362,.677,red)>.4)return 'beige'
 return ''
}

function splitM111(src,kind){
 const red=kind==='red',w=src.width,h=src.height
 const scale=w/1254
 const edge=n=>Math.round(n*scale)
 const data=src.getContext('2d').getImageData(0,0,w,h).data
 function mask(box,alpha){
  const [x0,y0,x1,y1]=box.map(edge)
  const out=canvas(x1-x0,y1-y0),ctx=out.getContext('2d'),im=ctx.createImageData(out.width,out.height),d=im.data
  let l=out.width,r=0,t=out.height,b=0
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const i=(y*w+x)*4,j=((y-y0)*out.width+(x-x0))*4
   const a=clamp(alpha(data[i],data[i+1],data[i+2],(x+.5)/scale,(y+.5)/scale))
   if(a<.018)continue
   d[j]=d[j+1]=d[j+2]=255;d[j+3]=a*255
   if(a>.25){
    l=Math.min(l,x-x0);r=Math.max(r,x-x0);t=Math.min(t,y-y0);b=Math.max(b,y-y0)
   }
  }
  ctx.putImageData(im,0,0)
  if(r<=l||b<=t)return out
  const m=canvas(r-l+3,b-t+3)
  m.getContext('2d').drawImage(out,1-l,1-t)
  return m
 }
 // Keep all interior pixels of each mouse, including white-on-white details.
 // A silhouette is safer here than removing the light background by colour.
 const box=red?[618,200,1179,857]:[598,210,1199,908]
 const [x0,y0,x1,y1]=box.map(edge)
 const product=canvas(x1-x0,y1-y0),p=product.getContext('2d')
 const path=red?
  'M620.6 383 C620.6 285 693 203 786 203 C831 203 877 222 910 259 C940 239 970 228 1007 228 C1105 228 1176 314 1176 420 L1175 674 C1175 774 1102 854 1003 854 C950 854 904 830 870 792 C844 806 817 815 786 815 C689 815 620.7 741 620.7 643 Z':
  'M602.8 403 C602.8 300 684 215 780 215 C830 215 879 238 915 277 C944 252 982 238 1022 238 C1125 238 1194 322 1194 428 L1193 712 C1193 815 1113 903 1021 903 C964 903 919 877 884 834 C854 857 816 873 777 873 C683 873 602.2 787 602.2 687 Z'
 p.setTransform(scale,0,0,scale,-x0,-y0)
 p.clip(new Path2D(path))
 p.setTransform(1,0,0,1,0,0)
 p.drawImage(src,-x0,-y0)
 const white=(r,g,b)=>(g-65)/153
 const ink=(r,g,b)=>(192-Math.max(r,g))/120
 const text=(r,g,b)=>(190-g)/132
 const logo=mask(red?[381,7,868,79]:[34,12,333,105],white)
 const model=mask(red?[68,134,530,198]:[56,178,489,249],red?
  (r,g,b,x,y)=>x<386?ink(r,g,b):x>403&&x<514&&y>148&&y<189?(g-99)/125:0:
  (r,g,b)=>(194-g)/145)
 const title1=mask(red?[102,206,492,321]:[57,265,478,410],ink)
 const title2=mask(red?[54,326,564,440]:[55,411,578,559],ink)
 const feat1=mask(red?[136,484,532,542]:[136,580,532,647],text)
 const feat2=mask(red?[136,574,504,629]:[136,661,505,728],text)
 const features=mask(red?[136,484,532,629]:[136,580,532,728],text)
 function symbol(cx,cy){
  return mask([cx-24,cy-24,cx+24,cy+24],(r,g,b,x,y)=>Math.hypot(x-cx,y-cy)<23?(g-119)/108:0)
 }
 const icon1=red?symbol(96,511):symbol(99,613)
 const icon2=red?symbol(96,601):symbol(99,694)
 const [gx,gy,gr,gb]=(red?[57,676,519,921]:[67,791,493,1029]).map(edge)
 const gift=canvas(gr-gx,gb-gy),gc=gift.getContext('2d')
 gc.beginPath();gc.roundRect(0,0,gift.width,gift.height,34*scale);gc.clip()
 gc.drawImage(src,-gx,-gy)
 const tag=red?mask([852,926,1224,990],(r,g,b,x,y)=>y>985-(x-852)*.034?0:(162-g)/103):null
 const bottomInk=(r,g,b,x,y)=>{
  if(y<1130)return (g-75)/116
  if(y<1147||y>1217||x<123||x>1154||x>376&&x<491||x>757&&x<843)return 0
  return (g-59)/147
 }
 const foot=mask(red?[69,1033,1188,1236]:[100,1074,1171,1206],red?bottomInk:(r,g,b)=>(g-58)/155)
 const foot1=red?mask([186,1033,1104,1127],bottomInk):null
 const foot2=red?mask([69,1133,1188,1236],bottomInk):null
 const giftTitle=mask(red?[115,687,461,743]:[138,799,428,852],white)
 const [ix,iy,ir,ib]=(red?[169,761,435,906]:[163,873,423,1016]).map(edge)
 const giftImage=canvas(ir-ix,ib-iy),ig=giftImage.getContext('2d')
 ig.drawImage(src,-ix,-iy)
 const pixels=ig.getImageData(0,0,giftImage.width,giftImage.height),rgba=pixels.data
 // Do not lose the small reversed white print on the pad.
 for(let j=0;j<rgba.length;j+=4){
  const x=(ix+(j/4)%giftImage.width+.5)/scale,y=(iy+Math.floor((j/4)/giftImage.width)+.5)/scale
  if(!(red?x>290&&x<340&&y>872&&y<896:x>277&&x<331&&y>985&&y<1006)){
   rgba[j+3]*=clamp(((red?245:226)-rgba[j+1])/(red?207:180))
  }
 }
 ig.putImageData(pixels,0,0)
 return {product,logo,model,title1,title2,features,feat1,feat2,icon1,icon2,gift,tag,foot,foot1,foot2,giftTitle,giftImage}
}

// The orange AM60 artwork is split into full-resolution photography and letter masks.
// Each crop retains the uploaded pixels. Only text opacity is used for recoloring.
function splitOrange(src){
 const ratio=src.width/1536,parts=amLayers(src)
 function letters(x,y,w,h,alpha){
  const ix=Math.round(x*ratio),iy=Math.round(y*ratio)
  const c=canvas(Math.round((x+w)*ratio)-ix,Math.round((y+h)*ratio)-iy)
  const g=c.getContext('2d'),im=src.getContext('2d').getImageData(ix,iy,c.width,c.height),d=im.data
  for(let i=0;i<d.length;i+=4){
   const a=alpha(d[i],d[i+1],d[i+2],(ix+(i/4)%c.width)/ratio,(iy+Math.floor((i/4)/c.width))/ratio)
   d[i+3]*=clamp(a)
   d[i]=d[i+1]=d[i+2]=255
  }
  if(alpha===gold){
   const w=c.width,h=c.height,k=Math.max(1,Math.round(2*ratio)),diam=2*k+1
   const sums=new Uint32Array((w+1)*(h+1))
   for(let y=0;y<h;y++){
    let v=0
    for(let x=0;x<w;x++){
     v+=d[(y*w+x)*4+3]
     sums[(y+1)*(w+1)+x+1]=sums[y*(w+1)+x+1]+v
    }
   }
   for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=Math.max(x-k,0),b=Math.min(x+k+1,w)
    const u=Math.max(y-k,0)*(w+1),v=Math.min(y+k+1,h)*(w+1)
    const avg=(sums[v+b]-sums[u+b]-sums[v+a]+sums[u+a])/(255*diam*diam)
    d[(y*w+x)*4+3]=255*clamp((avg-.39)/.23)
   }
  }
  g.putImageData(im,0,0)
  return c
 }
 const charcoal=(r,g,b)=>Math.max((210-g)/165,(r-g-25)/145)
 // Keep the coloured face of each glyph and reject the bevel below it.
 const gold=(r,g,b,x,y)=>{
  if(y<432)return Math.min((r-227)/18,(r-b-10)/22,(g-179)/29)
  if(x<429)return Math.min((r-223)/19,(r-b-41)/33,(g-114)/34)
  return Math.min((r-177)/24,(r-b-107)/48,(g-60)/23)
 }
 const snow=(r,g,b)=>(b-140)/98
 const product=cutout(parts.mouse.c,7*ratio|0,8*ratio|0,Math.round(648*ratio),Math.round(860*ratio),
 (r,g,b,x,y)=>{
  const X=x/ratio+780,Y=y/ratio+198
  if(Y>1057)return 1064.35-Y-(X-1234)**2/475
  return 1
 }).c
 return {
  product,
  logo:letters(630,16,278,81,snow),
  model:letters(93,186,681,66,charcoal),
  title1:letters(84,288,532,141,gold),
  title2:letters(81,445,692,133,gold),
  features:letters(87,624,731,220,charcoal),
  phone:parts.phone.c,
  gift:parts.gift.c,
  foot1:letters(612,1301,310,72,snow),
  foot2:letters(170,1383,1198,98,snow)
 }
}

// Colour, headline rhythm, merchandise block, hero position and service bar
// are designed together. Keep copy as glyph masks and product photographs intact.
const artboards=[]
const campaigns=[
 // name, ink, second headline, footer, footer ink, accent, layout, artwork
 ['深蓝声波','#ffffff','#69ffe4','#65f8ed','#021831','#52fcef','right',4],
 ['明黄撞黑','#111114','#ffe000','#101013','#ffffff','#101013','right',-1],
 ['银白朱红','#14151b','#d10919','#c70712','#ffffff','#d90915','wide',5],
 ['翡翠鎏金','#fffdf3','#ffe0a1','#ffe8bc','#023a31','#fcd891','left',6],
 ['漫画波普','#111017','#fa413f','#fb3c39','#ffffff','#111017','right',-1],
 ['窗边晨光','#35201b','#a62d0e','#4a2113','#fff4d9','#ae3b12','right',0],
 ['极光紫晶','#27133d','#7818de','#6326b8','#ffffff','#7130db','banner',-1],
 ['朱砂水墨','#161010','#ab2114','#211917','#fff7e6','#a72c16','right',2],
 ['曜石黑金','#fff8ed','#ffdb8c','#100e0c','#ffe2a5','#ffd88d','right',1],
 ['霓虹暮光','#ffffff','#ffc874','#ffcf92','#341536','#ffce7d','left',3],
 ['薄荷轻氧','#102f26','#087549','#024931','#ffffff','#007840','right',7],
 ['赤金礼遇','#ffffff','#fff4a3','#ffe5a9','#731117','#ffe4a3','left',-1],
 ['冰川银蓝','#081a4e','#0755dd','#0244be','#ffffff','#103fd0','banner',-1],
 ['黄昏海岸','#301031','#9d1839','#6e133f','#fff7dd','#7e0b37','right',-1],
 ['奶油蜜桃','#491c2b','#e04712','#ac3313','#fff1d7','#a03517','left',-1],
 ['碧海透光','#052c44','#0051a0','#034969','#ffffff','#02446b','right',-1]
]
function campaignIndex(n,v){
 return v%2===0?[0,1,2,3,4,5,6,7,8,9][n]:[10,8,12,5,11,13,4,14,15,0][n]
}
function layoutChoice(variant,custom){
 chooseCollection(variant)
 if(custom)looks=Array.from({length:10},(_,i)=>campaigns[campaignIndex(i,variant)])
}
function designCover(state,n,limit){
 const {src,design:p,variant}=state
 const a=campaignIndex(n,variant),[,ink,key,bar,paper,accent,format,atlas]=campaigns[a]
 const side=limit?Math.min(limit,src.width):src.width
 const out=canvas(side),g=out.getContext('2d'),k=side/1200
 g.scale(k,k);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 const tau=2*Math.PI
 const am=!!p.phone,demo=!!p.demo,dual=!demo&&!am&&!p.am30&&!p.m320,red=!!p.tag
 const pop=a===4,yellow=a===1,black=a===8,gold=a===3
 const dark=[0,3,8,9,11].includes(a)
 const alternate=(variant%2===1)!==(Math.floor(variant/2)%2===1)
 const banner=!state.locked&&(format==='wide'||format==='banner')
 const left=!state.locked&&(p.am30||p.m320?(![8,12].includes(a)&&[0,3,4,9,11,15].includes(a)!==alternate):!banner&&((format==='left')!==alternate))
 const cx=left?308:892
 const base=p.am30?1006:p.m320?995:red?968:am?982:demo?1200:1010
 const grad=(x,y,X,Y,...colors)=>{
  const q=g.createLinearGradient(x,y,X,Y)
  colors.forEach((c,i)=>q.addColorStop(i/(colors.length-1),c));return q
 }
 const fill=(c,x=0,y=0,w=1200,h=1200)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const box=(x,y,w,h,r,c,line,b=2)=>{
  g.beginPath();g.roundRect(x,y,w,h,r)
  if(c){g.fillStyle=c;g.fill()}
  if(line){g.lineWidth=b;g.strokeStyle=line;g.stroke()}
 }
 const path=(d,c,stroke,b=1)=>{
  const u=new Path2D(d)
  if(c){g.fillStyle=c;g.fill(u)}
  if(stroke){g.lineWidth=b;g.strokeStyle=stroke;g.stroke(u)}
 }
 const oval=(x,y,rx,ry,c,line,b=1)=>{
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,tau)
  if(c){g.fillStyle=c;g.fill()}
  if(line){g.lineWidth=b;g.strokeStyle=line;g.stroke()}
 }
 const glow=(x,y,rx,ry,c)=>{
  g.save();g.translate(x,y);g.scale(rx,ry)
  const q=g.createRadialGradient(0,0,0,0,0,1)
  q.addColorStop(0,c);q.addColorStop(1,c.slice(0,7)+'00')
  fill(q,-1,-1,2,2);g.restore()
 }
 const shadow=(c,blur,dy,dx=0)=>{g.shadowColor=c;g.shadowBlur=blur*k;g.shadowOffsetY=dy*k;g.shadowOffsetX=dx*k}
 // Never stretch a layer. Shrink the individual source masks once, then tint.
 function stamp(layer,x,y,w,h,color=null,align='center',weight=0){
  if(!layer)return
  const scale=Math.min(w/layer.width,h/layer.height)
  const W=layer.width*scale,H=layer.height*scale
  const X=x+(align==='start'?0:(w-W)/2),Y=y+(h-H)/2
  let bitmap=layer
  if(color){
   bitmap=canvas(layer.width,layer.height)
   const b=bitmap.getContext('2d')
   b.drawImage(layer,0,0)
   b.globalCompositeOperation='source-in';b.fillStyle=color;b.fillRect(0,0,bitmap.width,bitmap.height)
  }
  if(weight)for(const [dx,dy] of [[weight,0],[-weight,0],[0,weight],[0,-weight]])g.drawImage(bitmap,X+dx,Y+dy,W,H)
  g.drawImage(bitmap,X,Y,W,H)
 }
 const atlasTile=(image,index)=>{
  if(!image)return false
  const cell=(image.naturalWidth||image.width)/2,margin=4
  g.drawImage(image,index%2*cell+margin,Math.floor(index/2)*cell+margin,cell-2*margin,cell-2*margin,0,0,1200,(!demo&&(a===0||a===10))?(red?1018:1100):1200)
  return true
 }
 function backdrop(){
  g.save()
  if(left){g.translate(1200,0);g.scale(-1,1)}
  const neutral=dark?'#10263c':'#f1f6fd'
  fill(neutral)
  let bg=false
  if(atlas>=0)bg=atlasTile(artboards[atlas>>2],atlas%4)
  else if(a>5){
   const index=({6:3,11:5,12:0,13:11,14:1,15:7})[a]
   bg=atlasTile(scenes[index>>2],index%4)
  }
  if(!bg&&!yellow&&!pop){
   const paperBg=['#031848','','#fff9f5','#003c38','','#fff3e1','#fcf3ff','#faf5de','#17100d','#470d46','#e0f9db','#9c0c00','#d5eeff','#ffe0df','#fff2df','#b2f9ff'][a]
   fill(grad(0,0,1200,850,paperBg,paperBg,dark?'#582d46':'#a4cde8'))
  }
  if(yellow){
   fill(grad(0,0,1000,1200,'#fff78f','#ffdf05','#ffcd00'))
   path('M0 0H855L260 1200H0Z','#fffaf0')
   path('M652 0H821L437 760Z','#fffef950')
  }else if(pop){
   fill('#69f8e8')
   for(let i=0;i<25;i++){
    g.save();g.translate(884,510);g.rotate(i*tau/25)
    path('M0 0L1540 -140L1540 96Z','#02cacc');g.restore()
   }
   for(let y=5;y<1050;y+=19)for(let x=1;x<1200;x+=19){
    const r=clamp((x-y*.65-696)/376)*4+clamp((y-x-500)/560)*5
    if(r>.8)oval(x,y,r,r,'#142035')
   }
   oval(880,514,322,360,'#ff524a','#181017',6)
   for(const [x,y,s] of [[659,117,32],[1106,78,24],[1114,798,31],[631,771,26]]){
    g.save();g.translate(x,y);g.scale(s/32,s/32)
    path('M0 -38Q4 -3 31 0Q3 4 0 36Q-6 4 -32 0Q-4 -6 0 -38Z','#ffea5f','#161018',4);g.restore()
   }
  }else{
   const fade=['#011837','#fff','#fcfcff','#022821','#fff','#fff0d8','#fcf9ff','#fff6e6','#0c0b0e','#230127','#f7fff3','#960705','#f7fdff','#ffeeea','#fff6ea','#ddfeff'][a]
   const alpha=([2,3,6,7,11].includes(a)?'e2':'ee')
   fill(grad(0,0,848,0,fade+alpha,fade+'96',fade+'00'),0,0,848,base)
   if([2,6,10,12].includes(a)&&banner)fill(grad(0,0,0,395,'#ffffffd9','#ffffffdd','#ffffffb5','#ffffff00'),0,0,1200,395)
   if(a===0||a===9){
    const high=a===0?'#79faff':'#ffba72'
    g.save();shadow(high,12,0)
    const phase=variant%4
    for(let t=0;t<98;t++){
     const x=601+t*6.4
     const height=2+Math.pow(Math.abs(Math.sin(t*.118+phase)*Math.cos(t*.024)),2)*82
     const y=(a===0?(dual?103:410):515)+22*Math.sin(t/13)
     box(x,y-height,3.6,height*2,1.8,high)
    }
    g.restore()
   }
   if(a===12||a===6)for(let i=0;i<6;i++)oval(950,650,404+i*33,404+i*33,null,'#ffffff6a',3)
   if(a===8)for(let i=0;i<18;i++){
    let x=633+i*34
    for(let j=0;j<5+6*Math.sin(i*2.3)+i%3;j++)box(x,515-j*16,22,9,2,'#ffb42e99')
   }
  }
  g.restore()
 }
 function platform(x,y,r){
  if(a===0&&!artboards[1]){
   glow(x,y,r,76,'#11efffb9');oval(x,y,r,46,null,'#b5ffff',3)
  }
  if(a===6||a===12){
   const c=a===6?'#8c64de':'#36aafd'
   const mat=grad(x-r,0,x+r,0,c,'#ffffff',c,'#f4ffff',c)
   oval(x,y+52,r,41,mat)
   fill(mat,x-r,y,2*r,52)
   oval(x,y,r,46,grad(x,y-45,x,y+40,c,'#eeffff','#ffffff'),'#ffffff',4)
   oval(x,y+4,r-12,36,null,'#ffffff',2)
  }
 }
 function merchandise(x,y,w,h){
  const sc=Math.min(w/p.product.width,h/p.product.height)
  const ww=sc*p.product.width,hh=sc*p.product.height,ox=x-ww/2,oy=y-hh
  if(!yellow&&!pop){
   platform(x,y,Math.min(330,ww*.57))
   if([0,2,3,6,8,9,12,15].includes(a)){
    g.save()
    g.beginPath();g.rect(0,y,1200,Math.max(0,Math.min(base-y,112)));g.clip()
    g.translate(x,y);g.scale(1,-.67);g.globalAlpha=.14
    g.drawImage(p.product,-ww/2,0,ww,hh);g.restore()
   }
   glow(x,y+3,ww*.61,hh*.037,'#070f1fc5')
   if(dual){glow(x-ww*.21,y-hh*.06,ww*.32,hh*.025,'#0c091ea2');glow(x+ww*.23,y,ww*.35,hh*.025,'#120a12df')}
  }
  g.save()
  if(yellow)shadow('#6d390ba3',33,51,46)
  else if(pop){
   const tmp=canvas(p.product.width,p.product.height),q=tmp.getContext('2d')
   q.drawImage(p.product,0,0);q.globalCompositeOperation='source-in';q.fillStyle='white';q.fillRect(0,0,tmp.width,tmp.height)
   for(let i=0;i<16;i++)g.drawImage(tmp,ox+10*Math.cos(i*tau/16),oy+10*Math.sin(i*tau/16),ww,hh)
   shadow('#211522',1,7,5)
  }else shadow(dark?'#00041391':'#27192b47',dark?27:23,17,6)
  g.drawImage(p.product,ox,oy,ww,hh)
  g.restore()
 }
 function foot(){
  const rounded=!pop&&[3,6,8,9,10,11,12,14].includes(a)
  const pad=rounded?24:0,b=base,hh=1200-b-pad
  let c=bar
  if(gold||a===9||a===11)c=grad(pad,b,1200,b,'#d5a160','#fff4cc','#ffd691','#fff4c2','#dcae6f')
  if(a===0)c=grad(0,b,1200,1200,'#42dfde','#adfff2','#47f9e1')
  if(a===6||a===12)c=grad(0,b,1050,1200,bar,key,bar)
  if(a===7)c=grad(0,b,1200,b,'#251e1a','#0f0d0f','#362724')
  if(a===5)c='#381808d9'
  box(pad,b,1200-2*pad,hh,rounded?34:0,c,black?'#f4cc82':pop?'#111111':null,pop?8:2)
  if(!rounded&&![1,4,5].includes(a))fill(grad(0,b,1200,b,accent,'#ffffff',accent),0,b,1200,4)
  if(am){
   if([2,6,7,8,11,12].includes(a)){
    box(47,b+27,235,hh-54,23,black?'#efbd69':a===7?'#d62a12':paper)
    stamp(p.foot1,57,b+30,215,hh-60,a===7?'#ffffff':bar)
    stamp(p.foot2,305,b+29,855,hh-58,paper,'center',1.2)
   }else{
    const small=yellow?'#ffe700':paper
    stamp(p.foot1,453,b+14,294,hh*.30,small)
    for(const X of [286,771])fill(small,X,b+hh*.22,143,3)
    stamp(p.foot2,36,b+hh*.39,1128,hh*.51,paper,'center',1.5)
   }
  }else if(red){
   stamp(p.foot1,62,b+20,1076,hh*.42,yellow?'#ffde00':paper,'center',1.2)
   const h2=hh*.32,y=b+hh*.597
   stamp(p.foot2,73,y,1054,h2,paper,'center',.5)
   for(const X of [421,784])fill(paper+'92',X,y+7,2,h2-14)
  }else stamp(p.foot,64,b+16,1072,hh-32,paper,'center',.7)
 }
 function branding(){
  if(demo)return
  if(am&&left&&[5,9,10,15,8,4].includes(a))box(19,9,269,96,16,dark?"#130b18c8":"#ffffffe6")
  if(dual){
   const width=red?509:365
   g.save()
   path('M0 0H'+width+'L'+(width-48)+' 81Q'+(width-60)+' 105 '+(width-95)+' 105H0Z',grad(0,0,width,110,'#df0007','#ff180c','#d00003'))
   stamp(p.logo,24,9,width-108,80,'#ffffff','center',.55)
   g.restore()
  }else stamp(p.logo,42,26,230,66,ink,'start',.65)
 }
 function modelLine(x,y,w,h){
  stamp(p.model,x,y,w,h,ink,'start',.75)
 }
 function headline(x,y,w,h){
  const q=w/510
  g.save()
  if(pop){
   g.translate(x+w/2,y+h/2);g.rotate(-.035);g.translate(-x-w/2,-y-h/2)
   box(x-19,y-22,w+38,h+39,52,'#fffbea','#100f12',10)
   const right=x+w+16
   if(!left)path('M'+right+' '+(y+h*.55)+'l33 41 -44 -6','#fffbea','#100f12',8)
  }
  const col=pop?'#100f13':ink
  const barY=y+h*.49
  if(yellow){
   const dx=18
   box(x-dx,barY-3,w+dx*2,h*.54,11,'#131315')
   path('M'+(x+w+dx)+' '+(y+h-20)+'v52l-66 -52Z','#131315')
  }
  if(a===10||a===7){
   g.save();g.translate(x+12,y+h+10);g.scale(q,1)
   path('M9 2Q212 -10 496 0L360 0Q210 -3 9 10Z',key)
   g.restore()
  }
  if(pop)shadow('#14111b',0,6,4)
  const firstW=Math.min(w,am?w*.94:w*.88)
  stamp(p.title1,x,y,firstW,h*.465,col,'start',1.6)
  stamp(p.title2,x,barY+6,w,h*.462,pop?'#ff4438':key,'start',pop?2.1:1.6)
  g.restore()
 }
 function across(y,h){
  const r1=p.title1.width/p.title1.height,r2=p.title2.width/p.title2.height
  const first=1100*r1/(r1+r2)
  stamp(p.title1,36,y,first,h,ink,'center',2)
  stamp(p.title2,first+64,y,1100-first,h,key,'center',2)
 }
 function features(x,y,w,h){
  if(am){
   stamp(p.features,x,y,w,h,ink,'start',.95)
   return
  }
  const diam=Math.min(w*.145,h*.405),gap=diam*.25,tW=w-diam-gap
  for(let i=0;i<2;i++){
   const Y=y+h*(i?.755:.245)
   const iconX=x+diam/2
   oval(iconX,Y,diam/2,diam/2,accent)
   stamp(i?p.icon2:p.icon1,x+diam*.16,Y-diam*.34,diam*.68,diam*.68,dark?'#071620':'#ffffff')
   stamp(i?p.feat2:p.feat1,x+diam+gap,Y-diam*.38,tW*(i?p.feat2.width/p.feat1.width:1),diam*.76,ink,'start',.95)
  }
 }
 function giftBlock(x,y,w,h){
  g.save()
  const tint=dark?accent:a===1?'#131315':a===4?'#ff3523':accent
  if(am){
   const gap=16,ph=(w-gap)*.43
   for(const [layer,X,W] of [[p.phone,x,ph],[p.gift,x+ph+gap,w-ph-gap]]){
    const H=Math.min(W*layer.height/layer.width,h)
    const W2=H*layer.width/layer.height,Y=y+(h-H)/2,X2=X+(W-W2)/2
    box(X2-2,Y-2,W2+4,H+4,26,'#ffffff',pop?'#111111':dark?accent:'#17101a4d',pop?7:3)
    stamp(layer,X2,Y,W2,H)
   }
  }else{
   const r=pop?14:26
   if(pop)box(x+7,y+9,w,h,r,'#18111d')
   box(x,y,w,h,r,'#fffefd',pop?'#141014':tint,pop?7:3)
   box(x,y,w,h*.32,[r,r,0,0],tint)
   stamp(p.giftTitle,x+14,y+3,w-28,h*.26,dark?'#1c0f15':'#ffffff','center',.7)
   stamp(p.giftImage,x+9,y+h*.352,w-18,h*.604)
  }
  g.restore()
 }
 function compatibility(X,Y,W){
  if(!red)return
  g.save();g.translate(X,Y);g.rotate(-.022)
  const panel=dark?accent:(pop||yellow?'#141018':bar)
  box(-W/2,-34,W,70,35,panel)
  stamp(p.tag,-W/2+24,-29,W-48,56,dark?'#111019':'#ffffff','center',.55)
  g.restore()
 }
 backdrop()

 // DeepSeek posters: retain the lettering and image layers from the selected
 // original. The wide Latin first line and short Chinese lines need different scales.
 if(p.am30||p.m320){
  const single=p.am30,central=!state.locked&&(black||a===12)
  const spread=!state.locked&&(a===6||a===11||a===13||a===15)
  const swap=!state.locked&&([0,3,4,9,11,15].includes(a)!==alternate)
  const lower=single?1006:995
  const first=central?815:spread?940:swap||yellow||pop?1094:828
  const fore=yellow?'#101016':pop?'#0c1118':ink
  const tint=yellow?'#131214':pop?'#ec2f29':key
  const hi=yellow?'#161519':pop?'#ff433a':accent
  const txt=dark?'#0f1520':'#fff'
  const strong=single?.3:.52
  const surface=dark?(gold?'#022b26':black?'#100c0d':a===9?'#230830':a===11?'#8e0806':'#02152c'):'#fffcf7'
  if(a===2){
   fill(grad(0,0,1100,1100,'#fffaf4','#fffaf5','#ffdfca'))
   g.save()
   if(swap){g.translate(1200,0);g.scale(-1,1)}
   path('M1200 93Q817 128 560 652Q499 807 641 1034H1200Z',grad(730,350,1180,884,'#ff8566','#dc0e13','#c60102'))
   g.restore()
  }
  if(gold||black||a===12||spread||a===0||a===9||a===11){
   fill(grad(0,0,0,central||spread?485:372,surface+'fa',surface+'df',surface+'00'),0,0,1200,central||spread?485:372)
  }
  if(!pop&&!yellow&&!central&&a!==2&&!spread){
   const X=swap?1200:0,T=swap?643:557
   fill(grad(X,0,T,0,surface+'b8',surface+'7b',surface+'00'),Math.min(X,T),0,557,lower)
  }
  if(pop)fill(grad(0,0,0,350,'#73f6e9','#73f6e9','#70f6ea00'),0,0,1200,350)
  if(!pop&&!yellow)fill(grad(0,0,0,130,surface+'e3',surface+'aa',surface+'00'),0,0,1200,130)
  stamp(p.logo,49,17,253,68,fore,'center',.5)
  fill(fore+'a0',333,25,3,55)
  if(single){
   stamp(p.model,360,15,563,69,fore,'center',.48)
   box(949,17,206,66,13,hi)
   stamp(p.badge,961,24,183,53,dark?'#0e1221':'#ffffff','center',1.1)
  }else stamp(p.model,361,13,798,72,fore,'center',.72)
  function deepTitle(X,Y,W){
   const ratio=single?.245:.264
   const H=W*(single?.127:.138)
   const M=ratio*W
   stamp(p.lead,X,Y,M,H,fore,'start',strong)
   stamp(p.word1,X+M+4,Y+(single?5:7),W-M-4,H+6,fore,'start',strong+1.54)
  }
  function focus(x,y,w,h){
   if(yellow||pop){
    box(x-7,y-3,w+11,h+6,12,'#101218')
    if(yellow)path('M'+(x+w-20)+' '+(y+h-9)+'v35l-51 -35Z','#101218')
   }
   if(a===6||a===7){
    g.save();g.translate(x,y+h-3);g.scale(w/424,1)
    path('M0 0L412 -15L365 -7L425 -8L390 6L13 17L37 9Z',a===6?'#ffe754':'#d84720')
    g.restore()
   }
   stamp(p.word3,x+(pop||yellow?12:0),y+1,w-(pop||yellow?24:0),h-2,yellow?'#ffe234':pop?'#fff2cf':tint,'center',strong+.36)
  }
  function promises(x,y,w,h){
   if(!single){stamp(p.features,x,y,w,h,fore,'start',.64);return}
   for(let j=0;j<2;j++){
    const rad=Math.min(w*.076,h*.20),ty=y+h*(j?.76:.24),tx=x+rad+1
    oval(tx,ty,rad,rad,hi)
    g.save();g.translate(tx,ty);g.scale(rad/25,rad/25)
    g.lineCap=g.lineJoin='round'
    path('M-12 1L-4 9L13 -9',null,dark?'#101420':'#ffffff',5);g.restore()
    const offset=rad*2.5
    stamp(j?p.feat2:p.feat1,x+offset,ty-h*.212,(w-offset)*(j?1:.86),h*.424,fore,'start',1.1)
   }
  }
  function gifts(x,y,w){
   const h=w*.477
   if(pop)box(x+8,y+9,w,h,23,'#0d0e11')
   g.save();shadow('#20102226',16,6)
   box(x,y,w,h,22,'#ffffff',pop?'#151619':hi,pop?6:3)
   g.restore()
   stamp(p.gift,x+10,y+9,w-20,h-18)
  }
  // All photo rectangles have their own safe column, apart from the upper
  // corner of the fanned AM30 where the first headline ends above the mice.
  const headX=central||spread||first>1000?(1200-first)/2:swap?1159-first:39
  deepTitle(headX,central?104:115,first)
  if(central||spread){
   const newY=central?238:264
   const phrase=single?418:493
   const half=(1200-phrase-359)/2
   stamp(p.word2,half,newY+1,phrase,105,fore,'center',strong)
   focus(half+phrase+17,newY-6,342,122)
   if(central){
    if(single){
     merchandise(593,958,657,574)
     gifts(833,810,342)
     promises(24,789,333,135)
    }else{
     merchandise(600,941,543,559)
     stamp(p.features,28,631,297,152,fore,'center',.6)
     box(899,669,282,75,12,hi)
     stamp(p.foot2,912,677,256,58,txt,'center',.5)
    }
   }else{
    const sx=swap?716:41
    merchandise(swap?353:847,940,single?657:595,536)
    promises(sx,484,434,154)
    if(single)gifts(sx-3,704,441)
    else{
     box(sx-5,728,439,104,19,hi)
     stamp(p.foot2,sx+16,735,398,88,txt,'center',.7)
    }
   }
  }else{
   const start=first>1000?302:255
   const x=swap?746:39
   const wide=single?401:413
   const W=single?(a===2||a===7?750:712):640
   const productX=swap?23+W/2:1177-W/2
   const prodY=single?(a===5?899:a===7?945:933):945
   if(single&&a===5){
    g.save();g.translate(productX,848);g.rotate(-.094);g.scale(1,.38)
    box(-377,-290,754,580,63,grad(0,-290,127,290,'#b8cf98','#e3f2cb','#b0c689'),'#809e65',3);g.restore()
   }
   merchandise(productX,prodY,W,single?prodY-start-12:prodY-start-1)
   stamp(p.word2,x,start,wide,104,fore,'start',strong)
   focus(x,start+112,wide-11,128)
   promises(x,start+285,wide-5,144)
   if(single)gifts(x-6,Math.min(start+460,767),swap?425:448)
   else{
    box(x-7,start+477,423,102,15,hi)
    stamp(p.foot2,x+11,start+483,386,88,txt,'center',.6)
   }
  }
  const pad=[0,3,8,9,10,11,12].includes(a)?18:0
  const fy=lower,fh=1200-lower-pad
  let colour=bar
  if(a===0)colour=grad(0,fy,0,1200,'#e2faff','#73eaff','#6dcafb')
  if([3,8,9,11].includes(a))colour=grad(0,0,1200,0,'#edc17c','#fff6d1','#ffdb93','#fff4cf','#e3af67')
  if(pop)colour='#101017'
  const copy=[3,8,9,11].includes(a)?(a===11?'#730c14':'#181208'):paper
  box(pad,fy,1200-2*pad,fh,pad?34:0,colour,pop?'#fc4d29':null,6)
  if(single){
   if(a===2||a===7){
    stamp(p.foot1,269,fy+10,662,56,copy,'center',1.3)
    stamp(p.foot2,88,fy+67,1024,115,copy,'center',2.42)
   }else{
    stamp(p.foot2,54,fy+19,730,fh-38,pop||yellow?'#ffe641':copy,'center',1.95)
    fill(copy+'a2',816,fy+35,3,fh-70)
    const t=p.foot1,mid=Math.round(t.width*.518)
    for(let j=0;j<2;j++){
     const m=cutout(t,j?mid:0,0,j?t.width-mid:mid,t.height).c
     stamp(m,838,fy+fh*(j?.51:.135),302,fh*.346,copy,'center',1.08)
    }
   }
  }else stamp(p.foot1,74,fy+23,1052,fh-46,copy,'center',.85)
  return out
 }

 if(demo){
  if(banner||[0,3,9].includes(a)){
   if(dark)fill(grad(0,0,0,375,'#090d27a8','#090d27a0','#090d2700'),0,0,1200,375)
   stamp(p.model,210,32,780,78,ink,'center',1)
   across(125,157)
   merchandise(600,1090,818,791)
  }else{
   const x=left?636:46
   modelLine(x,197,482,77)
   headline(x,329,505,318)
   stamp(p.wave,x,727,482,144,accent)
   merchandise(cx,995,590,876)
  }
  return out
 }
 branding()
 if(banner){
  const wide=a===2&&dual
  modelLine(dual?705:568,34,dual?442:575,61)
  across(140,140)
  if(wide){
   fill(grad(0,280,0,base,'#ffffffcc','#ffffffc0','#ffffffc0','#eef0f8c0'),0,280,1200,base-280)
   const rightPos=914
   for(let j=0;j<2;j++){
    const Y=380+222*j
    oval(176,Y+38,47,47,accent)
    stamp(j?p.icon2:p.icon1,147,Y+9,58,58,'#ffffff')
    stamp(j?p.feat2:p.feat1,22,Y+110,312,53,ink,'center',1)
   }
   merchandise(609,red?869:base-55,509,red?532:base-367)
   giftBlock(rightPos,481,262,224)
   compatibility(604,base-49,392)
  }else{
   features(53,335,527,178)
   giftBlock(52,am?572:593,am?540:463,am?340:242)
   merchandise(877,red?829:905,532,red?510:598)
   compatibility(867,910,408)
  }
 }else if(black&&dual&&!state.locked){
  // Bottom merchandising rail, leaving an uninterrupted photographic area.
  modelLine(left?633:48,161,458,61)
  headline(left?624:48,267,518,310)
  merchandise(cx,692,503,609)
  const yy=red?735:760
  box(27,yy,1146,199,29,grad(0,yy,1200,yy,'#ffd587','#fff0d7','#ffdc9b'))
  for(let j=0;j<2;j++){
   const X=55+j*395
   stamp(j?p.icon2:p.icon1,X+131,yy+18,84,67,'#2d190c')
   stamp(j?p.feat2:p.feat1,X,yy+109,347,56,'#21120a','center',1.2)
   fill('#79512388',X+371,yy+34,2,129)
  }
  stamp(p.giftTitle,850,yy+17,288,49,'#201305','center',1)
  stamp(p.giftImage,858,yy+71,268,117)
  compatibility(left?890:304,658,413)
 }else{
  const x=left?634:46,tH=am?265:253
  const start=(left?91:am?121:134)-(pop?7:0)
  const tY=start+(am?79:77)+(pop?32:0)
  const fy=tY+tH+(pop?39:33)
  const fH=am?158:163
  const hw=am?535:510
  const prodY=red?830:am?870:890
  const position=a===0&&am?896:a===7?prodY-13:(a===10?prodY-12:prodY)
  const sizeH=am?749:red?678:745
  merchandise(cx,position,am?558:563,sizeH)
  modelLine(x,start,am?517:444,58)
  headline(x,tY,hw,tH)
  features(x,fy,am?538:490,fH)
  const gy=fy+fH+33
  const gh=Math.min(am?263:230,base-gy-34)
  giftBlock(x,gy,am?537:427,gh)
  compatibility(cx,base-63,401)
 }
 foot()
 return out
}
