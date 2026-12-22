// A single foreground reader, no competing UART bytes, one possible schedule.
export const modes = {
  cooked:{label:'Cooked', flags:7, canon:true, echo:true, count:127},
  raw:{label:'Raw', flags:0, canon:false, echo:false, count:1},
  noecho:{label:'No-Echo', flags:6, canon:true, echo:false, count:64}
}
export const hex=b=>'0x'+b.toString(16).toUpperCase().padStart(2,'0')
export const byteText=b=>({3:'^C',4:'^D',8:'BS',10:'\\n',13:'\\r',21:'^U',23:'^W',32:'␣',127:'DEL'})[b]||String.fromCharCode(b)
export const keyText=b=>({3:'Ctrl+C',4:'Ctrl+D',8:'Ctrl+H',10:'Ctrl+J',13:'Enter',21:'Ctrl+U',23:'Ctrl+W',32:'Space',127:'Backspace'})[b]||String.fromCharCode(b).toUpperCase()
// The byte as a C character literal, written the way console.c compares it.
export const literal=b=>b===10?"'\\n'":b===13?"'\\r'":b===127?"'\\x7f'":b===39?"'\\''":b===92?"'\\\\'":b<32?"C('"+String.fromCharCode(b+64)+"')":"'"+String.fromCharCode(b)+"'"
export const display=bytes=>bytes.map(b=>b===32?' ':byteText(b)).join('')
export const blank=()=>({r:0,w:0,e:0,buf:Array(128).fill(null),screen:'',ink:'',reads:[],ended:false})
export function bytes(s,a=s.r,b=s.e){
  return Array.from({length:b-a},(_,i)=>s.buf[(a+i)%128])
}
export function plan(s,b,m) {
  let erase=0, kind='data'
  if(m.canon){
    if(b===127 || b===8){kind='erase'; erase=Number(s.e>s.w)}
    if(b===21){kind='line'; erase=s.e-s.w}
    if(b===23){
      kind='word'
      let i=s.e
      while(i>s.w && s.buf[(i-1)%128]===32) i--
      while(i>s.w && s.buf[(i-1)%128]!==32) i--
      erase=s.e-i
    }
    if(b===4)kind='eof'
  }
  const c=(m.canon && b===13)?10:b
  const add=kind==='data'||kind==='eof'
  const commit=add && (!m.canon || c===10 || c===4 || s.e+1-s.r===128)
  return {kind,c,erase,commit,add,full:add && s.e+1-s.r===128}
}
// Part 4 always splits into the CPU and the Trap Handler.
// Part 6 is expanded only when consputc actually writes to the UART.
export function echoBytes(m,op){
  if(!m.echo)return []
  if(op.add)return [op.c]
  return Array.from({length:op.erase},()=>[8,32,8]).flat()
}
export function traceFor(outgoing,end=8){
  return [1,2,3,4,'trap',5,6,...(outgoing.length?['tx','display']:[]),7,8,...Array.from({length:end-8},(_,i)=>9+i)]
}
export function snapshot(prior,b,mode,step,phase='tty'){
  const m=modes[mode]
  const s={...prior,buf:prior.buf.slice(),reads:prior.reads.slice()}
  const op=plan(s,b,m)
  const {c,commit,add,erase}=op
  const tx=echoBytes(m,op)
  const sent=tx.length>0&&(step>6||step===6&&phase!=='tty')
  const shown=sent&&(step>6||phase==='display')
  if(shown){
    if(erase){s.screen=s.screen.slice(0,-erase);s.ink=s.ink.slice(0,-erase)}
    // The echoed 0x04 is a control byte. The host terminal prints nothing for it.
    if(add&&c!==4)s.screen+=(c===10?'\n':String.fromCharCode(c))
    s.ink=s.ink.padEnd(s.screen.length,'e').slice(-800)
    s.screen=s.screen.slice(-800)
  }
  if(step>=7){
    if(add)s.buf[s.e++%128]=c
    else s.e-=erase
    if(commit)s.w=s.e
  }
  const results=[]
  if(step>=8 && commit){
    // Match console.c: ctrl-D after data is saved for the next read.
    do {
      const out=[]
      while(out.length<m.count && s.r!==s.w){
        const v=s.buf[s.r++%128]
        if(m.canon && v===4){
          if(out.length)s.r--
          break
        }
        out.push(v)
        if(m.canon && v===10)break
      }
      results.push(out)
      s.reads.push(out)
    } while(mode==='cooked'&&s.r!==s.w)
    s.reads=s.reads.slice(-40)
  }
  const program=ttydemo(mode,results)
  if(step>=program.end&&program.ended)s.ended=true
  if(step>=14&&program.text){
    s.screen=(s.screen+program.text).slice(-800)
    s.ink=(s.ink+'p'.repeat(program.text.length)).slice(-800)
  }
  // w == e can also mean an empty buffer. Only a commit triggers wakeup.
  const wokeReader=step>=7 && commit && s.w===s.e
  return {s,op,m,results,tx,sent,shown,phase,program,wokeReader}
}


// Only the response to the current input. Startup banners and prompts are omitted.
// Each printf has its own flush. The trace groups repeated calls for a long line.
export function ttydemo(mode,results){
  const prints=[]
  let ended=false
  for(const data of results){
    const n=data.length, c=data[0]
    if(mode==='cooked'){
      const line=String.fromCharCode(...data)
      if(!n||line==='q\n'){ended=true;break}
      prints.push('read() returned '+n+' bytes: '+line)
    }else if(mode==='raw'){
      if(c===113){ended=true;break}
      const key=c>=32&&c<127?"'"+String.fromCharCode(c)+"'":'^'+String.fromCharCode((c+64)&127)
      prints.push('key '+key+' = '+c+'\n')
    }else{
      prints.push('\nyou typed '+Math.max(0,n-1)+' characters (not shown)\n')
      ended=true
    }
  }
  const text=prints.join('')
  const chunks=prints.flatMap(line=>Array.from({length:Math.ceil(line.length/128)},(_,i)=>line.slice(i*128,(i+1)*128)))
  const end=text?14:results.length?9:8
  return {text,chunks,end,ended}
}
