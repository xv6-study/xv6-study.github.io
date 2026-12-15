import assert from 'node:assert/strict'
import fs from 'node:fs'
import {blockLessons} from '../dist/block-lessons.js'
import {diagrams} from '../dist/maps.js'
import {blocks} from '../dist/blocks-data.js'
import {repoPath} from '../dist/paths.js'
import {excerpt} from '../dist/study.js'
import {revision} from '../dist/sources.js'

const dist=new URL('../dist/',import.meta.url)
const packs=fs.readdirSync(dist).filter(name=>/^source-pack-.*\.json$/.test(name)).map(name=>JSON.parse(fs.readFileSync(new URL(name,dist))))
assert.ok(packs.length>0)
assert.ok(packs.every(pack=>pack.revision===revision))
const files=Object.assign({},...packs.map(pack=>pack.files))
const maps=diagrams('vi')
const unitIds=view=>new Set([...maps[view].matchAll(/data-unit="([^"]+)"/g)].map(([,id])=>id))
assert.deepEqual(Object.keys(blockLessons).sort(),[...new Set([...unitIds('kien-truc'),...unitIds('tty-functions')])].sort())
let rangeCount=0, linkCount=0
for(const [id,card] of Object.entries(blockLessons)){
 for(const field of ['concept','purpose','example','operation','source'])assert.ok(card[field]?.length>=20,id+' '+field)
 assert.ok(card.terms.length>0&&card.terms.every(([term,definition])=>term&&definition),id)
 assert.ok(card.relations.length>0,id)
 for(const [route,label] of card.relations){
  const [view,unit]=route.split('/')
  assert.ok(label&&maps[view]&&unitIds(view).has(unit),id+' '+route)
  linkCount++
 }
 const refs=card.refs?card.refs.split(' ').map(entry=>{
  const [p,range]=entry.split(':'),[a,b=a]=range.split('-').map(Number)
  return [repoPath(p),a,b]
 }):blocks[id].refs
 for(const [p,a,b] of refs){
  assert.ok(typeof files[p]==='string',id+' '+p)
  const source=files[p].split('\n')
  assert.ok(a>=1&&b>=a&&b<source.length,id+' '+p+':'+a+'-'+b)
  const preview=excerpt([p,a,b])
  if(preview.every(line=>typeof line==='string'&&line!==''))assert.deepEqual(preview,source.slice(a-1,b),id+' '+p+':'+a+'-'+b)
  rangeCount++
 }
}
console.log('OK: '+Object.keys(blockLessons).length+' complete block lessons, '+rangeCount+' pinned source excerpts and '+linkCount+' valid links.')
