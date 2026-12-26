
const bg='#111418',ink='#f3eee4',col='#ffac55',col2='#82cbff',plate='#1b2026',colors=[col,col2,'#f1d56e','#3eccd1','#c4d591','#e57937','#aaaeb5','#eef1f4']
root.innerHTML=`<header><h1>图外两格 <em>∿</em></h1><small>同一张图，带走选定的原始采样</small><div class="row push">${file('打开数据或 PNG')}${btn('demo','恢复样例')}${btn('flat','纯图 PNG ↓')}${btn('pack','带数据 PNG ↓','hot')}</div></header>
 <div class=flex><section class=stack><div class=bar><div class=row><b>时域读数</b><span id=source class=hint></span></div><span class=row>${btn('pin','固定参照')}${btn('zin','放大 ＋')}${btn('zout','缩小 −')}${btn('all','全览')}</span></div>
 ${box('main')}<div class="line caption"><small>移动读数 · 框选放大 · 滚轮缩放 · 双击全览</small><span class=mono id=delta></span></div>
 <div class="line cap"><b>全量导航</b><small>拖边界裁切，拖中间平移。斜纹为额外附带的数据。</small></div>${box('strip','nav')}</section>
 <aside class=rail><div class=line><h3>相图</h3><small>沿曲线拖动定位</small></div>
 <div class=line><select id=px aria-label=横轴></select><span>×</span><select id=py aria-label=纵轴></select></div>
 ${box('xy','phase')}<div class="rule line"><small>游标读数</small><span class=mono id=index></span></div><div class=big id=xread></div><div class=stack id=reads></div></aside></div>
 <footer><div class="stack band"><div class=line><b>图内区间</b><small id=width></small></div><div class=row>${num('lo',300,0,1500)} 至 ${num('hi',1100,1,1500)} ${btn('home','复原')}</div></div>
 <div class="row knobs">${box('dial')}<div class=stack><label>左附 ${num('left',0,0,300)}</label><label>右附 ${num('right',0,0,400)}</label></div></div>
 <div class=stack><span class=mono id=extent></span><div class=row>${btn('plus','向左多带 300 点')}${btn('zero','清零')}</div></div>
 <div class="stack push"><b id=total></b>${btn('csv','原始数据 CSV ↓')}</div></footer>`
let wave,lo,hi,at,ref=null,left,right,home,cut,turn,mark,active,origin,token=0
let rows=()=>wave.rows,fmt=x=>String(+x.toPrecision(6))
function load(w,n){
 wave=w;home=w.view.slice();[lo,hi]=home;left=right=0;at=Math.round(lerp(lo,hi,.315));ref=null
 out('pin','固定参照');out('source',n+' · '+w.rows.length+' 点')
 for(let [id,i] of [['px',1],['py',w.labels.length===2?0:2]]){
  $(id).replaceChildren(...w.labels.map((label,j)=>new Option(label,j)));$(id).value=i
 }
 sync()
}
function sample(){
 token++
 const a=Array.from({length:1501},(_,i)=>{const x=(i-300)/100;return [x,+(x<0?Math.sin(x*14):Math.sin(x*5)*Math.exp(-x*.27)).toFixed(6),+(x<0?0:Math.cos(x*5)*Math.exp(-x*.27)).toFixed(6)]})
 load(Wave.validate({version:1,labels:['时间 (ms)','A (V)','B (V)'],rows:a,view:[300,1100]}),'衰减振荡')
}
function sync(){
 let n=rows().length-1
 lo=lim(Math.round(lo),0,n-1);hi=lim(Math.round(hi),lo+1,n);left=lim(Math.round(left),0,lo);right=lim(Math.round(right),0,n-hi)
 wave.view=[lo,hi];at=lim(Math.round(at),lo,hi)
 for(let [id,k,max] of [['lo',lo,hi-1],['hi',hi,n],['left',left,lo],['right',right,n-hi]]){$(id).value=k;$(id).max=max}
 out('width',`${hi-lo+1} 点`);out('extent',`附带 #${lo-left} — #${hi+right}`);out('total',`共 ${hi-lo+1+left+right} 点 · 另附 ${left+right}`)
 paint()
}
function limits(i,j,k){
 let a=Infinity,b=-Infinity
 for(let n=i;n<=j;n++){let v=rows()[n][k];if(v<a)a=v;if(v>b)b=v}
 return a===b?[a-1,b+1]:[a,b]
}
function paint(){
 let a=rows()[at]
 out('index','#'+at);out('xread',fmt(a[0]));out('delta',ref==null?'#'+at:`Δx ${fmt(a[0]-rows()[ref][0])}`)
 $('reads').replaceChildren(...wave.labels.map((t,i)=>{let node=document.createElement('div');node.className='line mono';node.style.color=i?colors[i-1]:ink
 let f=document.createElement('span'),g=document.createElement('b');f.textContent=t;g.textContent=i?fmt(a[i]):'横轴'
 if(i&&ref!=null)g.textContent+=`  Δ ${fmt(a[i]-rows()[ref][i])}`;node.append(f,g);return node}))
 if(begin('main'))plot(false)
 if(begin('xy'))phase()
 if(begin('strip'))strip()
 if(begin('dial',plate)){
  for(let j=0;j<2;j++){
   let x=W*(j?.75:.25),r=Math.min(H*.316,W*.153)
   for(let i=0;i<=24;i++){let t=pi*(.73+1.54*i/24);ln(x+1.33*r*Math.cos(t),H*.48+1.33*r*Math.sin(t),x+1.47*r*Math.cos(t),H*.48+1.47*r*Math.sin(t),ink+(i%4?'58':'dd'))}
   wheel(x,H*.48,r,j?right/Math.max(1,rows().length-1-hi):left/Math.max(1,lo),j?col2:col)
   txt(j?'右':'左',x,H*.92,12,j?col2:col)
  }
 }
}
function plot(exporting){
 let l=W<500?42:68,r=W-24,b=H-39,t=exporting?75:28,dc=rows(),span=dc[hi][0]-dc[lo][0],x=i=>lerp(l,r,(dc[i][0]-dc[lo][0])/span)
 let low=Infinity,high=-Infinity
 for(let k=1;k<wave.labels.length;k++){let z=limits(lo,hi,k);low=Math.min(low,z[0]);high=Math.max(high,z[1])}
 let y=v=>lerp(b-9,t+9,(v-low)/(high-low)),step=Math.max(1,Math.floor((hi-lo)/(W*2)))
 let xTicks=Plot.ticks(dc[lo][0],dc[hi][0])
 for(let j=0;j<=60;j++){
  let u=lerp(l,r,j/60)
  if(j%10===0){ln(u,t,u,b,ink+'19');txt(xTicks.values[j/10],u,b+17,12,ink,j===60?'right':'center')}
  ln(u,b,u,b-(j%5?3:7),ink+'77')
 }
 for(let j=0;j<=4;j++){
  let v=lerp(low,high,j/4);ln(l,y(v),r,y(v),ink+'26');txt(+v.toPrecision(3),l-8,y(v),12,ink,'right')
 }
 if(xTicks.relative)txt('横轴起点 '+dc[lo][0],l,H-6,11,ink,'left')
 if(exporting)txt(wave.labels.join('   /   '),l,30,19,ink,'left')
 for(let j=1;j<wave.labels.length;j++){
  const c=colors[j-1],z=[]
  for(let i=lo;i<=hi;i+=step)z.push([x(i),y(dc[i][j])])
  z.push([x(hi),y(dc[hi][j])]);let y0=y(lim(0,low,high));ctx.save();path([...z,[r,y0],[l,y0]],null,1,c+'15');ctx.clip()
  for(let u=l;u<r;u+=4)ln(u,t,u,b,c+'26');ctx.restore()
  ctx.save();ctx.shadowBlur=10;ctx.shadowColor=c+'91';path(z,c,2.5);ctx.restore()
 }
 if(!exporting){
  for(let i of [ref,at])if(i!=null&&i>=lo&&i<=hi){
   if(i===ref)ctx.setLineDash([4,4]);ln(x(i),t,x(i),b,ink+'ae');ctx.setLineDash([])
   for(let j=1;j<wave.labels.length;j++)dot(x(i),y(dc[i][j]),5,bg,colors[j-1],2)
  }
  if(mark)rect(mark.a,t,mark.b-mark.a,b-t,col+'29')
  txt('#'+at,x(at),11,12,ink)
 }
}
function phase(){
 const i=+$('px').value,j=+$('py').value,[a,b]=limits(lo,hi,i),[c,d]=limits(lo,hi,j),r=Math.min(W,H)*.43
 let pos=t=>[W/2+r*((rows()[t][i]-a)/(b-a)*2-1),H/2-r*((rows()[t][j]-c)/(d-c)*2-1)]
 for(let i=1;i<=4;i++)dot(W/2,H/2,r*i/4,null,ink+'28')
 ln(0,H/2,W,H/2,ink+'48');ln(W/2,0,W/2,H,ink+'48')
 let arr=[];for(let t=lo;t<=hi;t+=Math.max(1,Math.floor((hi-lo)/3200)))arr.push(pos(t))
 path(arr,col2,1.65);for(let p=0;p<arr.length;p+=25)dot(...arr[p],1.85,col2)
 let [u,v]=pos(at);ln(u,H/2,u,v,col);ln(W/2,v,u,v,col);dot(u,v,6,col,bg,2)
 if(ref!=null&&ref>=lo&&ref<=hi)dot(...pos(ref),5,bg,ink)
}
function strip(){
 let N=rows().length-1,x=i=>12+(W-24)*i/N
 const [min,max]=limits(0,N,1),z=[]
 for(let i=0;i<=N;i+=Math.max(1,Math.floor(N/W)))z.push([x(i),lerp(H-14,14,(rows()[i][1]-min)/(max-min))])
 path(z,ink+'78',1.3);rect(x(lo),0,x(hi)-x(lo),H,col2+'21')
 for(let [q,k] of [[lo-left,lo],[hi,hi+right]]){
  ctx.save();ctx.beginPath();ctx.rect(x(q),0,x(k)-x(q),H);ctx.clip()
  for(let n=x(q)-H;n<x(k);n+=6)ln(n,H,n+H,0,col+'91');ctx.restore()
 }
 for(let i of [lo,hi]){ln(x(i),0,x(i),H,col,2);rect(x(i)-6,H*.28,12,H*.44,col,3);ln(x(i),H*.4,x(i),H*.6,bg,2)}
 ln(x(at),0,x(at),H,ink)
}
function idx(x,w){let f=lim((x-(w<500?42:68))/(w-(w<500?66:92)));return Wave.nearest(rows(),lerp(rows()[lo][0],rows()[hi][0],f))}
drag('main',(x,y,w,h,st,start)=>{at=idx(x,w);if(st){mark={a:st.x,b:x,width:w}}paint()},true,()=>{
 if(mark&&Math.abs(mark.b-mark.a)>10){let s=idx(mark.a,mark.width),e=idx(mark.b,mark.width);lo=Math.min(s,e);hi=Math.max(s,e)}
 mark=null;sync()
})
drag('strip',(x,y,w,h,st,start)=>{
 const n=rows().length-1,j=Math.round(lim((x-12)/(w-24))*n)
 if(start){let d=Math.min(Math.abs(j-lo),Math.abs(j-hi));active=(j>lo&&j<hi&&d*(w-24)/n>13)?0:Math.abs(j-lo)<Math.abs(j-hi)?1:2;origin=[j,lo,hi]}
 if(active===1)lo=Math.min(j,hi-1);else if(active===2)hi=Math.max(j,lo+1)
 else{let z=origin[2]-origin[1];lo=lim(origin[1]+j-origin[0],0,n-z);hi=lo+z}sync()
})
drag('xy',(x,y,w,h)=>{
 const i=+$('px').value,j=+$('py').value,[a,b]=limits(lo,hi,i),[c,d]=limits(lo,hi,j),r=Math.min(w,h)*.43
 let best=Infinity
 for(let k=lo;k<=hi;k++){let dist=Math.hypot(w/2+r*((rows()[k][i]-a)/(b-a)*2-1)-x,h/2-r*((rows()[k][j]-c)/(d-c)*2-1)-y);if(dist<best){best=dist;at=k}}paint()
})
drag('dial',(x,y,w,h,st,start)=>{let a=st.x<w/2;if(start)turn=a?left:right;let v=turn+(x-st.x+st.y-y)*Math.max(1,(a?lo:rows().length-hi-1)/135);if(a)left=v;else right=v;sync()})
function zoom(f){
 const n=rows().length-1,s=lim(Math.round((hi-lo)*f),1,n),u=(at-lo)/(hi-lo)
 lo=lim(Math.round(at-s*u),0,n-s);hi=lo+s;sync()
}
$('main').onwheel=e=>{e.preventDefault();at=idx(e.offsetX,$('main').clientWidth);zoom(e.deltaY>0?1.28:.77)}
$('main').ondblclick=()=>zoom(Infinity)
click('zin',()=>zoom(.6));click('zout',()=>zoom(1.7));click('all',()=>zoom(Infinity))
click('pin',()=>{ref=ref==null?at:null;out('pin',ref==null?'固定参照':'取消参照');paint()})
click('home',()=>{[lo,hi]=home;sync()});click('plus',()=>{left=Math.min(lo,left+300);sync();if(lo<300)note(`左侧最多可带 ${lo} 点`)})
click('zero',()=>{left=right=0;sync()});click('demo',sample)
for(let id of ['lo','hi','left','right'])$(id).onchange=()=>{
 let k=+$(id).value;if(id==='lo')lo=Math.min(hi-1,k);else if(id==='hi')hi=k;else if(id==='left')left=k;else right=k;sync()
}
$('px').onchange=$('py').onchange=paint
async function download(data){
 const canvas=document.createElement('canvas'),payload=Wave.share(wave,left,right)
 W=canvas.width=1600;H=canvas.height=860;ctx=canvas.getContext('2d');rect(0,0,W,H,bg);plot(true)
 const blob=await new Promise(ok=>canvas.toBlob(ok));save(data?'signal-data.png':'signal.png',data?new Blob([WavePNG.write(new Uint8Array(await blob.arrayBuffer()),payload)],{type:'image/png'}):blob)
 note(data?`图内与额外采样共 ${payload.rows.length} 点。原 PNG 可在此重新打开。`:'仅保存可见图像，不包含采样。')
}
click('flat',()=>download(false).catch(e=>note(e.message)));click('pack',()=>download(true).catch(e=>note(e.message)))
click('csv',()=>save('samples.csv',Wave.csv(Wave.share(wave,left,right))))
async function open(f){
 if(!f)return;let n=++token
 try{if(f.size>48e6)throw Error('最大 48 MB');let w
 if(/\.png$/i.test(f.name)){let a=WavePNG.payload(new Uint8Array(await f.arrayBuffer()));w=a.legacy?Wave.fromLegacy(a.value):Wave.validate(a.value)}
 else w=Wave.parse(await f.text())
 if(n===token)load(w,f.name)
 }catch(e){note(e.message)}
}
$('open').onchange=e=>{open(e.target.files[0]);e.target.value=''}
root.ondragover=e=>e.preventDefault();root.ondrop=e=>{e.preventDefault();open(e.dataTransfer.files[0])}
sample();watch(paint)

