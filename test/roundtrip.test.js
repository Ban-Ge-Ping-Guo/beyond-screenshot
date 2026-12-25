const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../src/wave'),P=require('../src/png');
const tiny=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
const x=W.parse('秒,A,B\n0,1234567,7\n0.5,-1,4\n2,0,3\n3,4,2\n9,7654321,1');x.view=[1,3];
test('zero margins do not leak samples, JSON preserves unicode',()=>{
 const packet=W.share(x),image=P.write(tiny,packet);
 assert.deepEqual(W.validate(P.payload(image).value),packet);
 assert.equal(packet.rows.length,3);
 assert.ok(!Buffer.from(image).includes('1234567'));
 assert.deepEqual(W.share(x,1,50).view,[1,3]);
 assert.equal(W.share(x,0,1).rows.length,4);
});
test('ordinary PNG, damaged CRC, embedded twice and truncation are rejected',()=>{
 assert.throws(()=>P.payload(tiny));
 const d=P.write(tiny,x);assert.throws(()=>P.write(d,x));
 d[d.length-22]^=1;assert.throws(()=>P.payload(d),/校验/);
 assert.throws(()=>P.payload(d.slice(0,24)));
});
test('uneven x, decimal exponents, TSV and invalid values',()=>{
 assert.equal(W.nearest(x.rows,1.5),2);
 assert.deepEqual(W.parse('1\t.2\n2\t1e-3').rows,[[1,.2],[2,.001]]);
 assert.deepEqual(W.parse(W.csv(x)).rows,x.rows);
 for(const t of ['0,NaN\n1,2\n2,3','1,1\n1,2','t,a\n1,0\n2,','1,2\n2,NaN','x,=A\n1,1\n2,1'])assert.throws(()=>W.parse(t));
 assert.throws(()=>W.share(x,-1,0));
});
test('legacy microseconds and millivolts',()=>{
 assert.deepEqual(W.fromLegacy({v:1,first_us:-10,period_us:10,mv:[250,500]}).rows,[[-.01,.25],[0,.5]]);
});
test('RF channels survive CSV and TSV, escaped quotes and PNG reimport',()=>{
  for(const s of ['freq,"dB(S(2,1))"\r\n2400004000,11\r\n2400016000,12',
    'freq\tdB(S(2,1))\r2400004000\t11\r2400016000\t12',
    'freq;dB(S(2,1))\n2400004000;11\n2400016000;12']){
    const w=W.parse(s);
    assert.deepEqual(w.labels,['freq','dB(S(2,1))']);
    assert.deepEqual(W.parse(W.csv(w)),w);
    assert.deepEqual(W.validate(P.payload(P.write(tiny,w)).value),w);
  }
  const quoted=W.parse('t,"gain ""A"", dB"\n0,2\n1,3');
  assert.deepEqual(W.parse(W.csv(quoted)),quoted);
  for(const h of ['t,"out','t,"A"X','t,foo"bar','t," =test"','t,dB(S(2,1))'])
    assert.throws(()=>W.parse(h+'\n0,1\n1,2'));
  assert.throws(()=>W.parse('t\tY\n0\t1\t\n1\t2'));
});
test('narrow RF spans switch to distinct offset tick labels',()=>{
  const plot=require('../src/plot');
  for(const [a,b] of [[2400004000,2400016000],[-1000001,-1000000],[1.001,1.00100001]]){
    const result=plot.ticks(a,b);
    assert.equal(result.relative,true);
    assert.equal(new Set(result.values).size,7);
    assert.equal(result.values[0],'0');
  }
  assert.deepEqual(plot.ticks(-3,3).values,['-3','-2','-1','0','1','2','3']);
});
