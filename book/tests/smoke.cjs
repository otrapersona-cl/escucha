'use strict';
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const { chromium }=require('playwright-core');
const root=process.cwd();
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.webp':'image/webp','.json':'application/json','.m3u8':'application/vnd.apple.mpegurl','.css':'text/css','.png':'image/png'};
const server=http.createServer((req,res)=>{
 try{
  let pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  if(pathname.includes('\0'))throw Error('Bad path');
  let location=path.resolve(root,'.'+pathname);
  if(!location.startsWith(root+path.sep)&&location!==root){res.writeHead(403);res.end();return}
  if(fs.existsSync(location)&&fs.statSync(location).isDirectory())location=path.join(location,'index.html');
  if(!fs.existsSync(location)){res.writeHead(404);res.end();return}
  res.setHeader('content-type',mime[path.extname(location)]||'application/octet-stream');
  fs.createReadStream(location).pipe(res);
 }catch{res.writeHead(400);res.end()}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const address='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const errors=[];
  const desktop=await browser.newPage({viewport:{width:1450,height:940}});
  desktop.on('pageerror',e=>errors.push('desktop: '+e.message));
  await desktop.goto(address+'/book/',{waitUntil:'domcontentloaded'});
  await desktop.waitForFunction(()=>document.getElementById('loading')?.hidden===true,{timeout:15000});
  const initial=await desktop.locator('#pageNumber').innerText();
  assert.equal(initial.trim(),'1 / 28','Expected single cover');
  assert.ok(await desktop.locator('#flipbook .physical-page').count()>0,'PageFlip pages missing');
  await desktop.screenshot({path:'/tmp/poemario-desktop.png'});
  await desktop.keyboard.press('ArrowRight');
  await desktop.waitForTimeout(1050);
  const spread=(await desktop.locator('#pageNumber').innerText()).trim();
  console.log('DESKTOP_SPREAD',spread);
  assert.match(spread,/2(?:–3)? \/ 28/,'Opening spread did not start at page 2');
  await desktop.locator('#zoomOpen').evaluate(el=>el.click());
  assert.equal(await desktop.locator('#zoomOverlay').isVisible(),true);
  assert.match(await desktop.locator('#zoomImg').getAttribute('src'),/page-02\.webp/);
  await desktop.locator('#zoomPlus').click();
  assert.equal(await desktop.locator('#zoomPct').innerText(),'130 %');
  await desktop.locator('#zoomClose').click();
  assert.equal(await desktop.locator('#zoomOverlay').isVisible(),false);

  const phone=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  phone.on('pageerror',e=>errors.push('phone: '+e.message));
  await phone.goto(address+'/book/',{waitUntil:'domcontentloaded'});
  await phone.waitForFunction(()=>document.getElementById('loading')?.hidden===true,{timeout:15000});
  const pg=(await phone.locator('#pageNumber').innerText()).trim();
  console.log('MOBILE_COVER',pg);
  assert.equal(pg,'1 / 28');
  await phone.keyboard.press('ArrowRight');await phone.waitForTimeout(1050);
  const phonePage=(await phone.locator('#pageNumber').innerText()).trim();
  const phoneOrientation=await phone.evaluate(()=>document.documentElement.dataset.bookOrientation);
  console.log('MOBILE_SPREAD',phonePage,phoneOrientation);
  assert.equal(phoneOrientation,'landscape','Mobile must preserve double-page orientation');
  assert.equal(phonePage,'2–3 / 28','Mobile must display a facing spread 2–3');
  await phone.screenshot({path:'/tmp/poemario-phone.png'});
  await phone.locator('#zoomOpen').evaluate(el=>el.click());
  assert.ok(await phone.locator('#zoomImg').isVisible());
  assert.match(await phone.locator('#zoomImg').getAttribute('src'),/page-02\.webp/);
  await phone.locator('#zoomClose').click();
  await phone.setViewportSize({width:320,height:650});
  await phone.waitForTimeout(450);
  assert.equal(await phone.evaluate(()=>document.documentElement.dataset.bookOrientation),'landscape','Narrow phone must still show spreads');
  console.log('NARROW_MOBILE_SPREAD',await phone.locator('#pageNumber').innerText());

  const main=await browser.newPage({viewport:{width:1200,height:880}});
  main.on('pageerror',e=>errors.push('main: '+e.message));
  await main.goto(address+'/',{waitUntil:'domcontentloaded'});
  const before=await main.locator('#audio').count();
  assert.equal(await main.locator('#openBook').count(),0);
  await main.locator('.cover').evaluate(el=>{el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:350,clientY:230,pointerId:8}));el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:230,clientY:231,pointerId:8}));});
  assert.ok(await main.locator('#bookDialog').evaluate(el=>el.open));
  const bookFrame=main.frameLocator('#bookFrame');
  await bookFrame.locator('#pageNumber').waitFor({timeout:15000});
  assert.equal(await main.locator('#audio').count(),before,'Audio DOM node lost');
  assert.ok(await main.locator('#miniPlay').isVisible());
  await main.locator('#closeBook').click();
  await main.waitForFunction(()=>!document.getElementById('bookDialog').open,{timeout:10000});
  // The swipe on the artwork (not on the center Play) must also open the reader.
  await main.locator('.cover').evaluate(el=>{
    el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:350,clientY:230,pointerId:9}));
    el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,clientX:230,clientY:231,pointerId:9}));
  });
  assert.ok(await main.locator('#bookDialog').evaluate(el=>el.open),'Cover swipe did not open the reader');
  assert.deepEqual(errors,[],'Browser JavaScript exceptions');
  console.log('SUCCESS: cover, facing spreads on desktop and phone (390px and 320px), zoom, modal, swipe, audio preservation');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
