import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {revision} from '../dist/sources.js'
import {filePacks} from '../dist/file-index.js'
import {changedRanges,changeRevision} from '../dist/file-changes.js'
import {fileProvenance} from '../dist/file-provenance.js'
import {fileRefs,fileTarget} from '../dist/source-tree.js'
import {previews} from '../dist/file-previews.js'
import {excerpt} from '../dist/study.js'
import {fullSource,fileRows} from '../dist/file-viewer.js'

const paths=Object.keys(previews)
assert.deepEqual(Object.keys(filePacks),paths)
const packs=new Set(Object.values(filePacks))
const files={}
for(const pack of packs){
 assert.match(pack,/^source-pack-[a-f0-9]+-\d+\.json$/)
 const data=readFileSync(new URL('../dist/'+pack,import.meta.url))
 assert(data.length<=88_000,pack+' is too large')
 const json=JSON.parse(data)
 assert.equal(json.revision,revision)
 for(const [path,text] of Object.entries(json.files)){
  assert.equal(pack,filePacks[path])
  assert.equal(typeof text,'string')
  assert(!Object.hasOwn(files,path))
  files[path]=text
  const lines=text.split('\n')
  for(const ref of fileRefs(path)){
   const [,start,end]=ref
   assert.deepEqual(lines.slice(start-1,end),excerpt(ref),path+' L'+start)
  }
 }
}
assert.deepEqual(Object.keys(files),paths)
assert.equal(files['user/usertests.c'].trimEnd().split('\n').length,3538)
assert.equal(files['kernel/console.c'].trimEnd().split('\n').length,393)

assert.equal(changeRevision,revision)
assert.deepEqual(Object.keys(changedRanges).sort(),paths.filter(path=>fileProvenance[path]==='modified').sort())
for(const path of paths){
 assert.equal(fileTarget('file/'+path).path,path)
 const lines=files[path].replace(/\n$/,'').split('\n')
 const rows=fileRows(path,lines,s=>s)
 assert.deepEqual(Array.from(rows.matchAll(/<em>(\d+)<\/em>/g),m=>Number(m[1])),lines.map((_,i)=>i+1),path)
 if(/\.(c|h|S|ld)$/.test(path)){
  for(const comment of rows.matchAll(/\/\/([^<]*)/g))assert.match(comment[1],/[À-ỹ]/,path)
  assert.doesNotMatch(rows,/\/\*\s*[A-Za-z]/,path)
 }
 let last=0
 for(const [start,end] of changedRanges[path]||[]){
  assert(start>last&&start<=end&&end<=lines.length,path)
  last=end
 }
}
assert.equal(fileTarget('file/../unknown'),undefined)
assert.equal(fileTarget('tty').path,'kernel/console.c')

const sample=fileRows('example.c',['/* start','end */ int x; // inline','puts("https://a");','// giữ nguyên'],s=>s,13)
assert.doesNotMatch(sample,/start|end|inline/)
assert.match(sample,/<span hidden><em>13<\/em>/)
assert.match(sample,/int x;/)
assert(sample.includes('https://a')&&sample.includes('giữ nguyên'))
const listing=p=>fileRows(p,files[p].split('\n'),s=>s)
assert.match(listing('kernel/proc.c'),/giúp đảm bảo/)
assert.match(listing('kernel/trampoline.S'),/#include "riscv.h"/)
assert.doesNotMatch(listing('kernel/entry.S'),/qemu -kernel/)
assert.doesNotMatch(listing('Makefile'),/Deterministic builds/)
assert.match(listing('test-jobctl.py'),/#!\/usr\/bin\/env python3/)
assert.doesNotMatch(listing('test-jobctl.py'),/Automated keystroke|One booted|backspace erases/)
assert.match(listing('user/usys.pl'),/#include/)
assert.doesNotMatch(listing('user/usys.pl'),/Generate usys.S/)

const original=globalThis.fetch
const requests=[]
try{
 globalThis.fetch=async url=>{
  requests.push(url.pathname)
  if(requests.length===1)return Response.json({revision:'stale',files:{}})
  return Response.json(JSON.parse(readFileSync(url)))
 }
 await assert.rejects(fullSource('../unknown'),/Unknown/)
 assert.equal(requests.length,0)
 await assert.rejects(fullSource(paths[0]),/revision mismatch/)
 // Retry succeeds and concurrent reads share one fetch per pack.
 const texts=await Promise.all(paths.map(fullSource))
 assert.deepEqual(texts,paths.map(path=>files[path]))
 assert.equal(requests.length,packs.size+1)
}finally{globalThis.fetch=original}
console.log('OK:',paths.length,'full Files from',packs.size,'lazy data packs; pinned revision, excerpts, retry and deduplication.')
