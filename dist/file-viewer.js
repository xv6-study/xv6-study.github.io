import {filePacks} from './file-index.js'
import {revision} from './sources.js'
import {esc} from './steps.js'

// Both the desktop panel and the phone dialog can request the same pack.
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
 const render=/\.(c|h|S|ld)$/.test(path)?highlight:esc
 src.classList.add('fullSource')
 src.setAttribute('aria-label',path+' · '+lines.length+' dòng')
 src.innerHTML=lines.map((line,i)=>`<span><em>${i+1}</em>${render(line)}</span>`).join('')
 const total='Toàn bộ · '+lines.length+' dòng'
 const jump=ref=>{
  for(const row of src.querySelectorAll('.hit'))row.classList.remove('hit')
  const [,start,end]=ref||[path,1,lines.length]
  if(ref){
   for(let n=start;n<=end;n++)src.children[n-1].classList.add('hit')
  }
  src.scrollTop=ref?Math.max(0,src.children[start-1].offsetTop-20):0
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
}
