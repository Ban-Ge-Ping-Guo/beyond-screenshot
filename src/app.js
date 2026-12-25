'use strict';
const $ = id => document.getElementById(id);
function download(name, data, type='text/plain;charset=utf-8') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], {type}));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
}
function esc(s) {
  return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

let wave,home,at,screenToX,loadVersion=0;
function sample(){
  const rows=Array.from({length:1501},(_,i)=>{
    const x=(i-300)/100;
    return [x,+(x<0?Math.sin(x*14):Math.sin(x*5)*Math.exp(-x*.27)).toFixed(6),+(x<0?0:Math.cos(x*5)*Math.exp(-x*.27)).toFixed(6)];
  });
  openWave(Wave.validate({version:1,labels:['Time (ms)','A (V)','B (V)'],rows,view:[300,1100]}),'合成双通道');
}
function openWave(w,label){
  loadVersion++;wave=w;home=w.view.slice();at=Math.round((home[0]+home[1])/2);
  $('source').textContent=label+' · '+w.rows.length+' 点';
  $('left').value=$('right').value=0;
  $('domain').textContent=w.labels[0];$('error').textContent='';
  setView(...home);
}
function pendingWindow(){
  return $('lo').valueAsNumber!==wave.view[0]||$('hi').valueAsNumber!==wave.view[1];
}
function setView(a,b){
  if(![a,b].every(Number.isInteger)||a<0||b>=wave.rows.length||a>=b){$('error').textContent='窗口无效，仍保留上次显示范围。';preview();return}
  $('error').textContent='';wave.view=[a,b];
  for(const k of ['lo','hi','low','high']){$(k).min=0;$(k).max=wave.rows.length-1;$(k).value=k==='low'||k==='lo'?a:b}
  $('window').textContent=wave.rows[a][0]+' — '+wave.rows[b][0];
  $('cursor').min=a;$('cursor').max=b;
  place(at);preview();
}
function place(i){
  at=Math.max(wave.view[0],Math.min(i,wave.view[1]));
  $('cursor').value=at;
  const row=wave.rows[at];
  $('readout').textContent=wave.labels[0]+' = '+row[0];
  $('channels').innerHTML=row.slice(1).map((v,i)=>'<span style="color:'+Plot.colors[i]+'">● '+esc(wave.labels[i+1])+' = '+v+'</span>').join('');
  screenToX=Plot.draw($('plot'),wave,at);
}
function preview(){
  $('plain').disabled=pendingWindow();
  $('csv').disabled=$('png').disabled=true;
  if(pendingWindow()){
    $('summary').textContent='已暂停导出。请应用新窗口，或恢复原窗口。';
    return;
  }
  try{
    const packet=Wave.share(wave,$('left').valueAsNumber,$('right').valueAsNumber);
    const r=packet.rows;
    $('summary').textContent=r.length+' 点 × '+(wave.labels.length-1)+' 通道 · '+r[0][0]+' 至 '+r.at(-1)[0]+' · 画面外 '+(r.length-1-packet.view[1]+packet.view[0])+' 点';
    $('csv').disabled=$('png').disabled=false;
    return packet;
  }catch(e){$('summary').textContent=e.message}
}
async function save(mode){
  if(pendingWindow())return;
  try{
    const packet=mode==='plain'?Wave.share(wave):preview();if(!packet)return;
    if(mode==='csv')return download('samples.csv',Wave.csv(packet),'text/csv');
    const c=document.createElement('canvas');c.width=1440;c.height=722;
    Plot.draw(c,packet);
    const raw=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
    if(mode==='plain')return download('view.png',raw);
    const bytes=WavePNG.write(new Uint8Array(await raw.arrayBuffer()),packet);
    download('wave.png',bytes,'image/png');
  }catch(e){$('error').textContent=e.message}
}
async function load(file){
  if(!file)return;
  const id=++loadVersion;
  try{
    if(file.size>48000000)throw Error('文件过大');
    let w;
    if(/\.png$/i.test(file.name)||file.type==='image/png'){
      const p=WavePNG.payload(new Uint8Array(await file.arrayBuffer()));
      w=p.legacy?Wave.fromLegacy(p.value):Wave.validate(p.value);
    }else w=Wave.parse(await file.text());
    if(id===loadVersion)openWave(w,file.name);
  }catch(e){if(id===loadVersion)$('error').textContent='未打开 '+file.name+' · '+e.message+'。仍显示上一份数据。'}
}
for(const mode of ['png','plain','csv'])$(mode).onclick=()=>save(mode);
for(const k of ['left','right'])$(k).oninput=preview;
for(const k of ['lo','hi'])$(k).oninput=()=>{
  $('error').textContent='';
  preview();
};
$('example').onclick=sample;
$('home').onclick=()=>setView(...home);
$('all').onclick=()=>setView(0,wave.rows.length-1);
$('apply').onclick=()=>setView($('lo').valueAsNumber,$('hi').valueAsNumber);
$('low').oninput=()=>setView(Math.min(+$('low').value,wave.view[1]-1),wave.view[1]);
$('high').oninput=()=>setView(wave.view[0],Math.max(wave.view[0]+1,+$('high').value));
$('cursor').oninput=()=>place(+$('cursor').value);
$('plot').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);scan(e)};
$('plot').onpointermove=e=>{if(e.target.hasPointerCapture(e.pointerId))scan(e)};
function scan(e){
  const r=e.target.getBoundingClientRect();
  place(Wave.nearest(wave.rows,screenToX((e.clientX-r.left)*1440/r.width)));
}
$('file').onchange=e=>{load(e.target.files[0]);e.target.value=''};
window.ondragover=e=>e.preventDefault();
window.ondrop=e=>{e.preventDefault();load(e.dataTransfer.files[0])};
sample();
