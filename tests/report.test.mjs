import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/gemini/transcribe-report.ts';

async function invoke(body, method = 'POST') {
  const res = {
    setHeader() {},
    status(code) { this.code = code; return this; },
    json(data) { this.data = data; }
  };
  await handler({method, body}, res);
  return res;
}

test('report API rejects invalid requests and handles missing credentials', async () => {
  delete process.env.GEMINI_API_KEY;
  assert.equal((await invoke({}, 'GET')).code, 405);
  assert.equal((await invoke('{')).code, 400);
  assert.equal((await invoke('null')).code, 400);
  assert.equal((await invoke({transcriptHint:'Rác'})).code, 503);
  process.env.GEMINI_API_KEY = 'test';
  assert.equal((await invoke({})).code, 400);
});

test('report API passes raw media to Gemini and returns structured JSON', async t => {
  process.env.GEMINI_API_KEY = 'test';
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push(JSON.parse(init.body).contents[0].parts);
    const text = calls.length === 1 ? 'Rác' : JSON.stringify({transcript:'Rác', category:'rac'});
    return Response.json({candidates:[{content:{role:'model',parts:[{text}]}}]});
  });
  const result = await invoke(JSON.stringify({
    audioBase64:'data:audio/webm;codecs=opus;base64,YQ==',
    photoBase64:'data:image/jpeg;base64,Yg=='
  }));
  assert.equal(result.code, 200);
  assert.equal(result.data.category, 'rac');
  assert.equal(calls[0][1].inlineData.data, 'YQ==');
  assert.equal(calls[1][1].inlineData.data, 'Yg==');
});
