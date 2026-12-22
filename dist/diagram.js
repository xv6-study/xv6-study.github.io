// Each SVG represents one component in the trace. Connectors carry event order.
const gradient=(id,colors,axis='x2="0" y2="1"')=>`<linearGradient id="${id}" ${axis}>${colors.split(' ').map((c,i,a)=>`<stop offset="${i/(a.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`
const across='x2="1" y2="0"', diagonal='x2=".85" y2="1"'
export const definitions=`<svg style="position:absolute;width:0;height:0" aria-hidden="true"><defs>
${gradient('kFront','eea43a d1841a 99560a')}
${gradient('kSide','b06a12 5f3405 c47c18',across)}
${gradient('kBack','ffcf73 f2ad40 e0921f',diagonal)}
${gradient('kFace','ffd98a f3b244 e0901c c57810',diagonal)}
${gradient('board','257caa 133957 091e35',diagonal)}
${gradient('edge','248199 145173 0d3353 0c263b',across)}
${gradient('silicon','559fb6 1e607e 173852 13243e',diagonal)}
${gradient('steel','e8fcff 72daff 4a83ae 185475')}
${gradient('plate','affcff 46e1f6 1b96c3',diagonal)}
${gradient('pFace','c8bfff 936aff 7452ef 472d94',diagonal)}
${gradient('pSide','9174ff 5731da 261c73')}
${gradient('pGlass','483688 2b215d 18183c',diagonal)}
${gradient('mFace','90ffe5 31daad 118d79',diagonal)}
${gradient('mGlass','165559 13303b 0b1e30',diagonal)}
<filter id="lit" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="3"/></filter>
</defs></svg>`
const polygon=(p,f,s='none',w=1)=>`<path d="${p}" fill="${f}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round"/>`
const glow=(d,c,w=2)=>`<path d="${d}" stroke="${c}" fill="none" filter="url(#lit)" stroke-width="${w*2}"/><path d="${d}" stroke="${c}" fill="none" stroke-width="${w}"/>`
function key(){
  return `<path d="M12 57V67Q12 72 18 75L51 91Q60 95 69 91L102 75Q108 72 108 67V57" fill="#4f2c04" stroke="#eea43a"/>
  <path d="M13 60V66Q13 70 18 72L52 88Q60 92 68 88L102 72Q107 70 107 65V60" fill="#a2600e"/>
  <g class="keycap"><path d="M23 25L12 58Q10 65 17 68L52 85Q60 89 68 85L103 68Q110 65 108 58L97 25Z" fill="url(#kFront)" stroke="#ffc565" stroke-width="1.6"/>
  <path d="M62 51L97 26 108 58Q110 65 103 68L68 85Q64 87 61 87Z" fill="url(#kSide)" opacity=".95"/>
  <path d="M12 58Q10 64 18 68L52 85Q60 89 68 85L103 68Q109 65 108 58" fill="none" stroke="#ffcb70" stroke-width="1.4"/>
  <path d="M24 24L52 10Q60 6 68 10L96 24Q103 28 99 38L97 42Q96 45 92 47L68 59Q60 63 52 59L26 46Q20 43 20 38L20 31Q20 27 24 24" fill="url(#kBack)" stroke="#ffdc98" stroke-width="1.5"/>
  <path d="M25 24L52 10Q60 6 68 10L95 24Q105 30 95 36L68 50Q60 54 52 50L25 36Q15 30 25 24" fill="url(#kFace)" stroke="#ffedc4" stroke-width="1.7"/>
  <path d="M22 35Q22 38 29 41L52 53Q60 57 68 53L94 39" fill="none" stroke="#ffe0a0" opacity=".7"/>
  <text id="keyLetter" transform="matrix(1 .42 -.85 .58 60 30)" text-anchor="middle" y=".36em" letter-spacing="0" fill="#fff" font-family="Inter, sans-serif" font-weight="750" font-size="31">A</text></g>`
}
function pins(count=9){
  return [1,-1].map(k=>`<g transform="translate(60,0) scale(${k} 1) translate(-60,0)">${Array.from({length:count},(_,i)=>`<g transform="translate(${i*43/count} ${i*21.5/count})"><path d="M17 55l-7 3.5v5l-5 2.5v-3l3-1.5v-5l9-4.5" fill="url(#steel)" stroke="#56cdeb" stroke-width=".65"/><path d="M17 52l-9 4.5v5l-3 1.5" stroke="#b3f6ff" fill="none"/></g>`).join('')}</g>`).join('')
}
function base(y=0,f='url(#board)',rim='#63e6ff',side='url(#edge)'){
  return `<g transform="translate(0 ${y})">
  <path d="M12 42v11q0 3 4 5l39 20q5 3 10 0l39-20q4-2 4-5V42" fill="${side}" stroke="${rim}" stroke-width=".9"/>
  <path d="M60 66v13q2 0 5-1l39-20q4-2 4-5V42" fill="#060f23" opacity=".43"/>
  <path d="M16 37l39-20q5-3 10 0l39 20q8 4 0 9L65 66q-5 3-10 0L16 46q-8-4 0-9Z" fill="${f}" stroke="${rim}" stroke-width="1.5"/>
  <path d="M15 50l40 20q5 3 10 0l40-20" stroke="${rim}" fill="none" opacity=".64"/>
  </g>`
}
function uart(){
  // RX and TX are the two directions of the same serial device.
  return `<path d="M8 26 27 13H107Q114 13 114 20V70L95 86H14Q7 86 7 79Z" fill="url(#edge)" stroke="#6fe6ff" stroke-width="2"/>
  <path d="M9 26 27 13H107L90 26Z" fill="url(#plate)"/>
  <path d="M95 34 113 19V70L95 85Z" fill="url(#silicon)" stroke="#54bfda"/>
  <rect x="7" y="26" width="90" height="60" rx="7" fill="url(#board)" stroke="#a2f5ff" stroke-width="2"/>
  <path d="M13 56H91M101 59l9-7m-9 13 9-7m-9 13 9-7" stroke="#4192ae" stroke-width="2"/>
  <g class="rxLane" fill="currentColor">
    <rect x="16" y="36" width="9" height="11" rx="2"/>
    <path d="M34 42 49 31V38H87V46H49V53Z"/>
    <circle class="rx" cx="37" cy="42" r="5" fill="white"/>
  </g>
  <g class="txLane" fill="currentColor">
    <rect x="16" y="65" width="9" height="11" rx="2"/>
    <path d="M88 70 73 59V66H35V74H73V81Z"/>
    <circle class="tx" cx="84" cy="70" r="5" fill="white"/>
  </g>`
}
function cpu(){
  return `<g transform="translate(0,6)">
  <g transform="translate(0 85) scale(1 -1)">${pins()}</g>
  ${base(3)}${pins()}
  <path d="M19 39l29-15m23 0 30 15M19 48l35 18m12 0 35-18" stroke="#81fffc" stroke-width="2" stroke-dasharray="2 3"/>
  <g transform="translate(60 38) scale(.76) translate(-60 -46)">${base(-3,'url(#plate)','#84eeff')}</g>
  <path d="M28 32l32-16 32 16-32 17Z" stroke="#ecffff" fill="#1580a2" stroke-width="1"/>
  <text transform="matrix(1 .5 -1 .5 54 35)" font-family="Inter,sans-serif" letter-spacing=".6" text-anchor="middle" font-size="17" font-weight="780" fill="#d9feff">CPU</text>
  <path class="trap" d="M60 9L108 33 60 58 12 33Z" fill="none" stroke="#ffbe47" stroke-width="4"/>
  <circle cx="18" cy="42" r="1.6" fill="#b3fdff"/></g>`
}
function plic(){
  return `${base(12)}${base(1,'url(#board)','#35cade')}${base(-11,'url(#silicon)','#72f4fe')}
  <g transform="matrix(1 .51 -1 .51 60 30)" stroke="#9cffff" stroke-width="3" fill="none">
    <path class="pending" d="M-14-14H0V14M14-14H0M-14 1H14M-14 1V13M14 1V13"/>
    ${[[-14,-14],[14,-14],[0,13],[-14,13],[14,13]].map(([x,y])=>`<rect x="${x-4}" y="${y-4}" width="8" height="8" rx="2" fill="#d0ffff" stroke="#5bfeff" stroke-width="1.5"/>`).join('')}
  </g>
  ${glow('M28 58l12 6m3 1.5 4 2M73 68l20-10 M19 65l15 7.5M83 74l12-6','#6ffaff',1.8)}`
}
function trap(){
  // One entry, several device handlers. Only the UART branch is taken here.
  return `<g transform="translate(60 60) scale(.92) translate(-60 -55)">
  ${base(4,'url(#pGlass)','#8968f9','url(#pSide)')}
  ${base(-12,'url(#pFace)','#d1c1ff','url(#pSide)')}
  <g transform="matrix(1 .5 -1 .5 60 29)" fill="none" stroke="white" stroke-width="4" stroke-linejoin="round">
   <path d="M-2 0 14-15M-2 0 14 15" opacity=".5"/>
   <path class="dispatch" d="M-22 0H20M12-7 20 0 12 7"/></g>
  ${glow('M24 60l22 11m29-1 20-10','#bc9bff',1.4)}
  </g>`
}
function driver(){
  return `<g transform="translate(60 60) scale(.92) translate(-60 -55)">
  ${base(8,'url(#pGlass)','#8968f9','url(#pSide)')}
  ${base(-3,'url(#pGlass)','#b098ff','url(#pSide)')}
  ${base(-16,'url(#pFace)','#d1c1ff','url(#pSide)')}
  <g transform="matrix(1 .47 -.95 .53 60 25)" fill="none" stroke="white" stroke-width="4" stroke-linejoin="round">
   <path class="load" d="M-11-10L-21 0l10 10m22-20L21 0 11 10M4-13l-8 26"/></g>
  ${glow('M26 58l20 10m30-1 18-9M22 67l29 15','#bc9bff',1.4)}
  </g>`
}
function tty(){
  return `<path d="M17 18l10-5q3-2 9 0l60 16q7 2 7 10v39q0 5-5 7l-9 4" fill="url(#pFace)" stroke="#d0bfff" stroke-width="1.6"/>
  <path d="M93 36l9-4v49l-12 8z" fill="url(#pSide)"/>
  <g transform="matrix(1 .27 0 1 14 16)">
  <rect width="79" height="56" rx="7" fill="url(#pGlass)" stroke="#c5abff" stroke-width="2.5"/>
  <path d="M1 14H78" stroke="#b398ff" stroke-width="2"/>
  <path d="M9 7h.1m7 0h.1m7 0h.1" stroke="#e1ccff" stroke-width="3.5"/>
  <g class="prompt">${glow('M16 24l10 9-10 9m16 0h14','#dfceff',3.6)}</g>
  <text class="ttyByte" x="39" y="41" fill="white" font-size="19" text-anchor="middle" font-weight="700"></text>
  </g>`
}
function buffer(){
  return `<g transform="translate(1 2)">
  ${Array.from({length:5},(_,i)=>`<g transform="translate(${(4-i)*16} ${i*7})">
    ${polygon('M4 13L18 6L48 21L34 29Z','url(#pFace)','#d9caff',1.4)}
    ${polygon('M4 13L34 29V62L4 46Z','url(#pGlass)','#a88fff',1.6)}
    ${polygon('M34 29L48 21V54L34 62Z','url(#pSide)','#b794ff',1.3)}
    <path d="M8 39l21 11M8 34l21 11" stroke="#af8cff" stroke-width="1.7"/>
    <path d="M8 21l7 3m3 2 3 1" stroke="#eee6ff" stroke-width="2.5"/>
  </g>`).join('')}</g>`
}
function reader(){
  // A user program consuming a byte, distinct from the host terminal.
  return `<g transform="matrix(1 -.22 0 1 14 31)">
    <rect x="8" y="-4" width="83" height="63" rx="8" fill="url(#mFace)" stroke="#80fadd" stroke-width="1.6"/>
    <rect width="83" height="63" rx="8" fill="url(#mGlass)" stroke="#60eecb" stroke-width="2.3"/>
    <path d="M2 15H81" stroke="#39a68e" stroke-width="1.7"/>
    <path d="M10 8h.1m7 0h.1m7 0h.1" stroke="#96ffe3" stroke-width="3.5"/>
    <g class="consume">${glow('M31 29l-12 10 12 10m21-20 12 10-12 10M45 26l-7 26','#7affd8',3.8)}</g>
  </g>`
}
const draw=(d,i)=>`<svg viewBox="0 0 120 102" class="device device${i}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
export const drawings=[key(),uart(),plic(),cpu(),driver(),tty(),buffer(),reader()].map(draw)
export const trapDrawing=draw(trap(),'Trap')

