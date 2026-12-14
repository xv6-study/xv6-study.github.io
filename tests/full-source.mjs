import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {revision} from '../dist/sources.js'
import {filePacks} from '../dist/file-index.js'
import {fileRefs} from '../dist/source-tree.js'
import {previews} from '../dist/file-previews.js'
import {excerpt} from '../dist/study.js'
import {fullSource} from '../dist/file-viewer.js'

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
assert.equal(files['kernel/tty/console.c'].trimEnd().split('\n').length,393)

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
