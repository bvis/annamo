import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fill, load } from '../tools/city.mjs';
import { ADDRESS, spotLink, mailLink } from '../src/feedback.js';

test('The link leads back to the same spot, without other settings',()=>{
  const u=new URL(spotLink('https://example.com/game/?bench&q=low#a',{x:1130.04,z:-2270.26,yaw:-.571,hour:17.04}));
  assert.equal(u.origin+u.pathname,'https://example.com/game/');
  assert.deepEqual(u.searchParams.get('at').split(',').map(Number),[1130,-2270.3,-.57]);
  assert.equal(u.searchParams.get('t'),'17');
  assert.equal([...u.searchParams].length,2);
});

test('Place names and links survive the trip into the email',()=>{
  const place='Carrer de València & Passeig de Gràcia, 50% #1?', link='https://example.com/?at=1,2,3&t=17';
  const u=new URL(mailLink({version:'abc1234',place,link}));
  assert.equal(u.protocol+u.pathname,'mailto:'+ADDRESS);
  const body=decodeURIComponent(u.search.match(/body=([^&]*)$/)[1]);
  for(const part of [place,link,'abc1234']) assert.ok(body.includes(part),part);
  assert.ok(!u.search.includes('+'),'mail apps show + as a plus sign');
});

test('The page shows the public address and no other',async()=>{
  const page=fill(readFileSync(new URL('../index.html',import.meta.url),'utf8'),await load('barcelona'));
  assert.deepEqual([...new Set(page.match(/[\w.+-]+@[\w-]+\.[a-z]{2,}/g))],[ADDRESS]);
});
