import test from 'node:test';
import assert from 'node:assert/strict';
import { versionAt, label, gameVersion } from '../tools/version.mjs';

const at=iso=>versionAt(Date.parse(iso)/1000);

test('The version is the commit time in Barcelona, winter and summer',()=>{
  assert.equal(at('2026-12-24T18:53:32Z'),'2026.12.24.1953');
  assert.equal(at('2026-07-01T22:05:00Z'),'2026.07.02.0005');
  assert.equal(at('2026-12-31T23:00:00Z'),'2027.01.01.0000');
});

test('Only a build of main is called a release',()=>{
  assert.equal(label('2026.12.24.1953','6adce2a9f00',true),'2026.12.24.1953 (6adce2a)');
  assert.equal(label('2026.12.24.1953','6adce2a9f00',false),'2026.12.24.1953 (6adce2a, test build)');
  const env={WORKERS_CI_COMMIT_SHA:'6adce2a9f00'};
  assert.match(gameVersion({...env,WORKERS_CI_BRANCH:'main'}),/^\d{4}\.\d\d\.\d\d\.\d{4} \(6adce2a\)$/);
  assert.match(gameVersion({...env,WORKERS_CI_BRANCH:'claude/idea'}),/test build\)$/);
});
