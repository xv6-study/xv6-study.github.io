import {filePacks} from './file-index.js'
import {changedRanges,changeRevision} from './file-changes.js'
import {pathOrigin} from './source-tree.js'
import {revision} from './sources.js'
import {esc} from './steps.js'

// Excerpts and the full reader can request the same pack.
const requests=new Map()
async function fetchPack(name){
 const response=await fetch(new URL(name,import.meta.url))
 if(!response.ok)throw Error('Could not load '+name)
 const pack=await response.json()
 if(pack.revision!==revision)throw Error('Source revision mismatch')
 return pack.files
}
export async function fullSource(path){
 if(!Object.hasOwn(filePacks,path))throw Error('Unknown source path')
 const name=filePacks[path]
 if(!requests.has(name))requests.set(name,fetchPack(name))
 try{
  const files=await requests.get(name)
  if(typeof files[path]!=='string')throw Error('Missing source: '+path)
  return files[path]
 }catch(error){
  requests.delete(name) // A transient failure must not poison the next attempt.
  throw error
 }
}

// Chỉ lọc bản hiển thị. Mỗi dòng vẫn có một phần tử để giữ đúng số dòng Git.
const quotes=/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/
const cTokens=new RegExp(quotes.source+String.raw`|//[^\n]*|/\*[\s\S]*?(?:\*/|$)`,'g')
const hashTokens=new RegExp(quotes.source+'|#[^\\n]*','g')
function removeComment(token){
 if(/^["']|[À-ỹ]|^\/\*\s*\d+\s*\*\/$/.test(token))return token
 return token.replace(/[^\n]+/g,' ')
}
export function fileRows(path,lines,highlight,start=1){
 const c=/\.(c|h|S|ld)$/.test(path)
 let text=lines.join('\n')
 if(c)text=text.replace(cTokens,removeComment)
 if(path.endsWith('.S'))text=text.replace(/^[ \t]*#(?!\s*(?:include|define|if|ifdef|ifndef|else|endif|undef)\b).*/gm,removeComment)
 if(path==='Makefile'||/\.(py|pl)$/.test(path)){
  if(path.endsWith('.py'))text=text.replace(/^[ \t]*"""[\s\S]*?"""/gm,token=>token.replace(/[^\n]+/g,' '))
  text=text.replace(hashTokens,token=>token.startsWith('#!')?token:removeComment(token))
 }
 const render=c?highlight:esc
 return text.split('\n').map((line,i)=>{
  const hidden=!line.trim()&&lines[i].trim()
  return `<span${hidden?' hidden':''}><em>${start+i}</em>${render(line.trimEnd())}</span>`
 }).join('')
}

function markChanges(src,path,reset){
 const origin=pathOrigin(path)
 if(!origin||changeRevision!==revision)return
 const added=origin==='added'
 const ranges=added?[[1,src.children.length]]:changedRanges[path]
 if(!ranges?.length)return
 const targets=[]
 for(const [start,end] of ranges){
  let first
  for(let n=start;n<=end;n++){
   const row=src.children[n-1]
   row.classList.add('changed')
   if(!row.hidden&&row.childNodes.length>1)first??=row
  }
  if(first)targets.push(first)
 }
 if(!targets.length)return
 const note=document.createElement('div')
 note.className='changeNote'
 note.textContent=added?'Toàn bộ file được thêm mới':'Dòng thêm hoặc sửa so với xv6 gốc'
 if(!added&&src.scrollHeight>src.clientHeight){
  const next=document.createElement('button')
  next.type='button'
  next.textContent='Thay đổi tiếp theo ↓'
  next.onclick=()=>{
   const atEnd=src.scrollTop+src.clientHeight>=src.scrollHeight-1
   const target=(!atEnd&&targets.find(row=>row.offsetTop>src.scrollTop+21))||targets[0]
   reset()
   src.scrollTop=Math.max(0,target.offsetTop-20)
  }
  note.append(next)
 }
 src.before(note)
}

// The ordinary excerpt is already visible. Only a File in the source tree
// upgrades it to a full listing; diagrams and lessons keep their short excerpts.
export async function showFullFile(card,path,refs,highlight){
 const src=card.querySelector('pre')
 const select=card.querySelector('select')
 const link=card.querySelector('.githubline')
 const status=document.createElement('div')
 status.className='fileLoad'
 status.setAttribute('role','status')
 status.textContent='Đang tải toàn bộ file…'
 src.before(status)
 src.setAttribute('aria-busy','true')
 if(select)select.disabled=true
 let text
 try{
  text=await fullSource(path)
 }catch{
  if(!src.isConnected)return
  status.textContent='Chưa tải được toàn bộ file. Đang hiển thị đoạn trích. '
  const retry=document.createElement('button')
  retry.type='button'
  retry.textContent='Thử lại'
  retry.onclick=()=>{
   status.remove()
   showFullFile(card,path,refs,highlight)
  }
  status.append(retry)
  return
 }finally{
  src.removeAttribute('aria-busy')
  if(select)select.disabled=false
 }
 // A newer selection replaces the old pre, even when returning to the same path.
 if(!src.isConnected)return
 status.remove()
 const lines=text.replace(/\n$/,'').split('\n')
 src.classList.add('fullSource')
 src.setAttribute('aria-label',path+' · '+lines.length+' dòng')
 src.innerHTML=fileRows(path,lines,highlight)
 const total='Toàn bộ · '+lines.length+' dòng'
 const jump=ref=>{
  for(const row of src.querySelectorAll('.hit'))row.classList.remove('hit')
  const [,start,end]=ref||[path,1,lines.length]
  if(ref){
   for(let n=start;n<=end;n++)src.children[n-1].classList.add('hit')
  }
  const first=ref&&src.querySelector('.hit:not([hidden])')
  src.scrollTop=first?Math.max(0,first.offsetTop-20):0
  src.scrollLeft=0
  link.hash='L'+start+'-L'+end
 }
 if(select){
  select.prepend(new Option(total,'all',true,true))
  select.value='all'
  select.setAttribute('aria-label','Chuyển đến đoạn mã trong file')
  select.onchange=()=>jump(refs[select.value])
 }else card.querySelector('.onlyRange').textContent=total
 jump()
 markChanges(src,path,()=>{
  if(select)select.value='all'
  jump()
 })
}
