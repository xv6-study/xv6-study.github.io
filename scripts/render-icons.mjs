// Generate opaque app tiles from the same vector used in the header.
import {chromium} from 'playwright-core'
import {readFile,writeFile} from 'node:fs/promises'
const root=new URL('../dist/',import.meta.url)
const svg=await readFile(new URL('mark.svg',root),'utf8')
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
try{
  const page=await browser.newPage()
  for(const size of [180,192,512]){
    const data=await page.evaluate(async({svg,size})=>{
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=size
      const ctx=canvas.getContext('2d')
      ctx.fillStyle='#fff'
      ctx.fillRect(0,0,size,size)
      const logo=new Image()
      logo.src='data:image/svg+xml,'+encodeURIComponent(svg.replace('<svg ','<svg width="1024" height="1024" '))
      await logo.decode()
      ctx.drawImage(logo,size*.105,size*.105,size*.79,size*.79)
      return canvas.toDataURL().split(',')[1]
    },{svg,size})
    await writeFile(new URL('icon-white-'+size+'.png',root),Buffer.from(data,'base64'))
  }
}finally{await browser.close()}
