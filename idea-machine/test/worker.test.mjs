import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';

const brief={mode:'Music',tone:'Cinematic',format:'Music video',name:'Blue Hour',topic:'A synthwave track about an empty city before sunrise.'};
const post=body=>worker.fetch(new Request('http://x/api/generate',{method:'POST',body:JSON.stringify(body)}),{});

test('draft kit has five unique titles within 100 characters',async()=>{
  const kit=await (await post(brief)).json();
  assert.equal(new Set(kit.titles).size,5);
  assert.ok(kit.titles.every(t=>t.length<=100));
});
test('regenerating changes titles and description',async()=>{
  const a=await (await post({...brief,variation:1})).json();
  const b=await (await post({...brief,variation:2})).json();
  assert.notDeepEqual(a.titles,b.titles);
  assert.notEqual(a.description,b.description);
});
test('invalid brief is rejected',async()=>{
  assert.equal((await post({...brief,topic:' '})).status,400);
});
test('page script parses',async()=>{
  const html=await (await worker.fetch(new Request('http://x/'),{})).text();
  new Function(html.split('<script>')[1].split('</script>')[0]);
});

test('uses Gemini when a key is set (mocked)',async()=>{
  const real=globalThis.fetch;
  globalThis.fetch=async(url,init)=>{
    assert.match(url,/gemini-3\.8-flash:generateContent$/);
    assert.equal(init.headers['x-goog-api-key'],'k');
    const text=JSON.stringify({titles:['a','b','c','d','e'],description:'d',hashtags:['#x']});
    return new Response(JSON.stringify({candidates:[{content:{parts:[{text}]}}]}));
  };
  try{
    const res=await worker.fetch(new Request('http://x/api/generate',{method:'POST',body:JSON.stringify(brief)}),{GEMINI_API_KEY:'k'});
    assert.equal((await res.json()).engine,'ai');
  }finally{globalThis.fetch=real}
});
