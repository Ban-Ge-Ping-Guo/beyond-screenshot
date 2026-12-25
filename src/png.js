'use strict';
// The private ancillary chunk bsDt stores UTF-8 JSON. Never execute or render the payload as markup.
const WavePNG=(()=>{
  const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
  const signature=Uint8Array.of(137,80,78,71,13,10,26,10);
  const table=Uint32Array.from({length:256},(_,x)=>{
    for(let i=0;i<8;i++)x=(x&1)?0xedb88320^(x>>>1):x>>>1;
    return x;
  });
  function crc(bytes){
    let v=0xffffffff;
    for(const b of bytes)v=table[(v^b)&255]^(v>>>8);
    return (v^0xffffffff)>>>0;
  }
  function wrap(tag,data){
    const a=new Uint8Array(data.length+12),d=new DataView(a.buffer);
    d.setUint32(0,data.length);a.set(enc.encode(tag),4);a.set(data,8);
    d.setUint32(a.length-4,crc(a.subarray(4,-4)));
    return a;
  }
  function scan(bytes){
    if(bytes.length>48000000||signature.some((b,i)=>bytes[i]!==b))throw Error('需要 48 MB 以内的标准 PNG');
    const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
    let pos=8,img=false;
    const chunks=[];
    while(pos+12<=bytes.length){
      const n=d.getUint32(pos),end=pos+n+12;
      if(end>bytes.length||chunks.length>12000)throw Error('PNG 块长度或数量异常');
      const tag=dec.decode(bytes.subarray(pos+4,pos+8));
      if(!/^[A-Za-z]{4}$/.test(tag)||crc(bytes.subarray(pos+4,end-4))!==d.getUint32(end-4))throw Error('PNG 校验失败 · '+tag);
      if(pos===8&&(tag!=='IHDR'||n!==13))throw Error('缺少 PNG 头');
      if(tag==='IDAT')img=true;
      if(tag==='IEND'){
        if(n||end!==bytes.length||!img)throw Error('PNG 数据不完整');
        return {chunks,pos};
      }
      chunks.push({tag,data:bytes.subarray(pos+8,end-4)});
      pos=end;
    }
    throw Error('PNG 已截断');
  }
  function payload(bytes){
    const {chunks}=scan(bytes);
    const matches=chunks.filter(c=>c.tag==='bsDt'||(c.tag==='tEXt'&&c.data.length>=10&&[...enc.encode('BenchWave\0')].every((b,i)=>c.data[i]===b)));
    if(matches.length!==1)throw Error(matches.length?'存在多个数据集，拒绝猜测':'图片中没有采样数据，可能已被压缩或重编码');
    const {tag,data}=matches[0];
    if(data.length>24000000)throw Error('附带数据超过 24 MB');
    return {legacy:tag==='tEXt',value:JSON.parse(dec.decode(tag==='tEXt'?data.subarray(10):data))};
  }
  // Accept a newly drawn canvas only. Reject existing embedded measurements.
  function write(bytes,data){
    const {chunks,pos}=scan(bytes);
    if(chunks.some(c=>/^(bsDt|tEXt|iTXt|zTXt|eXIf)$/.test(c.tag)))throw Error('请用重新绘制的空白底图');
    const raw=enc.encode(JSON.stringify(data));
    if(raw.length>24000000||bytes.length+raw.length+12>48000000)throw Error('请缩小分享范围');
    const block=wrap('bsDt',raw),out=new Uint8Array(bytes.length+block.length);
    out.set(bytes.subarray(0,pos));out.set(block,pos);out.set(bytes.subarray(pos),pos+block.length);
    return out;
  }
  return {payload,write};
})();
if(typeof module!=='undefined')module.exports=WavePNG;