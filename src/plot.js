'use strict';
const Plot=(()=>{
  const colors=['#6ce6c6','#ffbe77','#93b6ff','#f78bb8','#d5db68','#a99bff','#61d1fe','#ffe8d4'];
  const x0=122,x1=1388,y0=94,y1=636;
  const fmt=x=>String(+x.toPrecision(6));
  function ticks(start,end){
    // Small spans around a large DC value or carrier need an offset for *all* ticks.
    const at=i=>i===0?start:i===6?end:start+(end-start)*(i/6);
    const values=Array.from({length:7},(_,i)=>fmt(at(i)));
    if(new Set(values).size===values.length)return {relative:false,values};
    const deltas=values.map((_,i)=>fmt((end-start)*(i/6)));
    // Subnormal ranges may have fewer than seven representable numbers.
    return {relative:true,values:deltas.map((v,i)=>i&&i<6&&(v===deltas[i-1]||v===deltas[6])?'':v)};
  }
  function draw(c,w,cursor=null){
    const ctx=c.getContext('2d'), {view:[a,b],rows,labels}=w;
    let low=Infinity,high=-Infinity;
    for(let i=a;i<=b;i++)for(const v of rows[i].slice(1)){low=Math.min(low,v);high=Math.max(high,v)}
    const span=high-low;
    const pad=span?span*.09:Math.max(1,Math.abs(low)*.05);
    low-=pad;high+=pad;
    const left=rows[a][0],right=rows[b][0];
    const xt=ticks(left,right),yt=ticks(low,high);
    const X=v=>x0+((v-left)/(right-left))*(x1-x0),Y=v=>y1-((v-low)/(high-low))*(y1-y0);
    ctx.fillStyle='#0c151f';ctx.fillRect(0,0,c.width,c.height);
    function line(x,y,u,v,col){
      ctx.beginPath();ctx.strokeStyle=col;ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    }
    function label(s,x,y,max,color='#b3c6d5',align='center'){
      ctx.font='22px Consolas, monospace';ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(s,x,y,max);
    }
    ctx.lineWidth=1.6;
    for(let i=0;i<=6;i++){
      const y=y1-(y1-y0)*i/6,x=x0+(x1-x0)*i/6;
      line(x,y0,x,y1,'#243847');line(x0,y,x1,y,'#243847');
      label(yt.values[i],x0-14,y+6,102,'#b3c6d5','right');
      label(xt.values[i],x,y1+34,i===6?100:175);
    }
    label(labels[0]+(xt.relative?' · X offset '+left:'')+(yt.relative?' · Y offset '+low:''),(x1+x0)/2,706,1240);
    for(let j=1;j<labels.length;j++){
      const width=(x1-x0)/Math.min(4,labels.length-1);
      const color=colors[j-1];
      label('● '+labels[j],x0+width*((j-1)%4),36+34*Math.floor((j-1)/4),width-14,color,'left');
      ctx.beginPath();ctx.lineWidth=3.2;ctx.strokeStyle=color;
      for(let i=a;i<=b;i++)ctx.lineTo(X(rows[i][0]),Y(rows[i][j]));
      ctx.stroke();
    }
    if(cursor!==null){
      const row=rows[cursor],x=X(row[0]);ctx.lineWidth=2;
      line(x,y0,x,y1,'#ffffff88');
      for(let j=1;j<row.length;j++){
        ctx.fillStyle=colors[j-1];ctx.beginPath();ctx.arc(x,Y(row[j]),7,0,7);ctx.fill();
      }
    }
    return px=>left+Math.max(0,Math.min(1,(px-x0)/(x1-x0)))*(right-left);
  }
  return {draw,colors,ticks};
})();
if(typeof module!=='undefined')module.exports=Plot;
