'use strict';
const Wave=(()=>{
  const max=120000;
  const validNumber=x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=1e90;
  function validate(input){
    if(input?.version!==1||!Array.isArray(input.labels)||input.labels.length<2||input.labels.length>9||
       input.labels.some(x=>typeof x!=='string'||x.length>60||!x||x!==x.trim()||/^[=+@#-]|[\x00-\x1f]/.test(x)))throw Error('需要 2–9 个简短列名，避免特殊字符');
    const {rows,labels,view}=input;
    if(!Array.isArray(rows)||rows.length<2||rows.length>max)throw Error('采样点数量须为 2–120000');
    for(let i=0;i<rows.length;i++){
      const r=rows[i];
      if(!Array.isArray(r)||r.length!==labels.length||!r.every(validNumber))throw Error('无效数据 · 第 '+(i+1)+' 个采样点');
      if(i&&r[0]<=rows[i-1][0])throw Error('横轴必须严格递增，请分开不同的扫描');
    }
    if(!Array.isArray(view)||view.length!==2||!view.every(Number.isInteger)||view[0]<0||view[0]>=view[1]||view[1]>=rows.length)throw Error('可见窗口至少需要相邻两点');
    return {version:1,labels,rows,view};
  }
  function cellsFor(line,delimiter){
    const row=[];
    let field='',quoted=false,closed=false;
    function end(){
      row.push(field.trim());field='';closed=false;
      if(row.length>9)throw Error('最多支持 9 列，含逗号的表头需要加双引号');
    }
    for(let i=0;i<line.length;i++){
      const c=line[i];
      if(quoted){
        if(c!=='"')field+=c;
        else if(line[i+1]==='"'){field+='"';i++}
        else{quoted=false;closed=true}
      }else if(c===delimiter)end();
      else if(closed){if(c.trim())throw Error('字段引号后有多余字符')}
      else if(c==='"'){
        if(field.trim())throw Error('字段中有未转义引号');
        quoted=true;field='';
      }else field+=c;
    }
    if(quoted)throw Error('引号未闭合，暂不支持跨行字段');
    end();return row;
  }
  function parse(text){
    const lines=text.replace(/^\uFEFF/,'').split(/\r\n?|\n/).map(s=>s.replace(/^ +| +$/g,'')).filter(s=>s.trim()&&!s.startsWith('#'));
    if(lines.length<2||lines.length>max+1)throw Error('采样点数量须为 2–120000');
    // The first numeric record has no commas inside channel names like dB(S(2,1)).
    const d=lines[1].includes('\t')?'\t':lines[1].includes(';')?';':',';
    const cells=s=>cellsFor(s,d);
    const first=cells(lines[0]);
    const labels=(first[0]===''||Number.isFinite(+first[0])||/^(NaN|[-+]?Infinity)$/i.test(first[0]))?first.map((_,i)=>i?'Y'+i:'X'):cells(lines.shift());
    const rows=lines.map(line=>cells(line).map(s=>/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)?Number(s):NaN));
    return validate({version:1,rows,labels,view:[0,rows.length-1]});
  }
  function share(w,left=0,right=0){
    if(![left,right].every(v=>Number.isInteger(v)&&v>=0))throw Error('共享余量必须为非负整数');
    const [a,b]=w.view, start=Math.max(0,a-left),stop=Math.min(b+right+1,w.rows.length);
    return validate({version:1,labels:w.labels,rows:w.rows.slice(start,stop),view:[a-start,b-start]});
  }
  function nearest(rows,x){
    let lo=0,hi=rows.length-1;
    while(lo<hi){ const m=(lo+hi)>>1; if(rows[m][0]<x)lo=m+1;else hi=m; }
    return lo&&x-rows[lo-1][0]<rows[lo][0]-x?lo-1:lo;
  }
  function csv(w){
    const names=w.labels.map(x=>/[",;]/.test(x)?'"'+x.replaceAll('"','""')+'"':x);
    return [names,...w.rows].map(r=>r.join(',')).join('\r\n')+'\r\n';
  }
  function fromLegacy(w){
    if(w.v!==1||!Array.isArray(w.mv)||w.mv.length>max||!validNumber(w.first_us)||!validNumber(w.period_us)||!w.mv.every(validNumber))throw Error('不支持的旧版数据');
    const rows=w.mv.map((x,i)=>[(w.first_us+i*w.period_us)/1000,x/1000]);
    return validate({version:1,labels:['Time (ms)','Voltage (V)'],rows,view:[0,rows.length-1]});
  }
  return {validate,parse,nearest,share,csv,fromLegacy};
})();
if(typeof module!=='undefined')module.exports=Wave;
