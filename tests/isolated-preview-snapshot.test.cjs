'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {brotliCompressSync}=require('node:zlib');
const {isolatedSnapshot}=require('../lib/isolated-preview-snapshot.cjs');

test('saved visitor data can only be loaded by the dedicated preview branch and project',()=>{
 const data={version:1,exportedAt:'2026-12-08T00:00:00Z',watch:{collections:[{id:'test-title'}]}};
 process.env.SB_PREVIEW_PUBLIC_SNAPSHOT_BR=brotliCompressSync(Buffer.from(JSON.stringify(data))).toString('base64');
 process.env.VERCEL_PROJECT_ID='prj_OpZrwSqHgUWt43s3Q28lTxvNkP8i';
 process.env.VERCEL_GIT_COMMIT_REF='saudi-99-new-design';
 process.env.VERCEL_ENV='production';
 assert.equal(isolatedSnapshot(),null);
 process.env.VERCEL_ENV='preview';
 process.env.VERCEL_GIT_COMMIT_REF='main';
 assert.equal(isolatedSnapshot(),null);
 process.env.VERCEL_GIT_COMMIT_REF='saudi-99-new-design';
 process.env.VERCEL_PROJECT_ID='different-project';
 assert.equal(isolatedSnapshot(),null);
 process.env.VERCEL_PROJECT_ID='prj_OpZrwSqHgUWt43s3Q28lTxvNkP8i';
 assert.deepEqual(isolatedSnapshot(),data);
});
