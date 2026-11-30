'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {execFileSync}=require('node:child_process');
const ROOT=process.cwd(),OUT=path.join(ROOT,'deliverables'),SITE=path.join(ROOT,'_salon');
const LIVE='https://feito-para-damas-beleza.larissa2013ricci.chatgpt.site/';
const PDF=LIVE+'catalogos/perfumes-feito-para-damas.pdf?v=rodape2';
fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const file=path.join(SITE,'index.html');
let html=fs.readFileSync(file,'utf8');
if(!html.includes('Ver catálogo de perfumes (PDF)')){
 const marker='<h3 id="perfumes-title">Perfumes árabes</h3>';
 if(!html.includes(marker))throw Error('Perfumaria section missing');
 html=html.replace(marker,marker+'<p><a class="outline" href="'+PDF+'" target="_blank" rel="noopener noreferrer">Ver catálogo de perfumes (PDF)</a></p>');
 fs.writeFileSync(file,html);
}
const server=http.createServer((req,res)=>{
 const relative=decodeURIComponent(req.url.split('?')[0]),p=path.resolve(SITE,'.'+(relative==='/'?'/index.html':relative));
 if(!p.startsWith(SITE+path.sep)){res.writeHead(403).end();return;}
 if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.writeHead(404).end();return;}
 const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8'}[path.extname(p)]||'application/octet-stream';
 res.writeHead(200,{'Content-Type':mime});fs.createReadStream(p).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(8765,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:720,height:1280},deviceScaleFactor:1,locale:'pt-BR',timezoneId:'America/Sao_Paulo',recordVideo:{dir:path.join(ROOT,'_recordings'),size:{width:720,height:1280}}});
 const createTime=Date.now(),page=await context.newPage(),video=page.video();
 let source=LIVE,fallback=false;
 try{
  const response=await page.goto(LIVE,{waitUntil:'domcontentloaded',timeout:25000});
  if(!response||response.status()>=400)throw Error('Public page returned an error');
  await page.locator('#service-list details').first().waitFor({timeout:15000});
 }catch(e){
  source='Reprodução do código público do salão';fallback=true;
  await page.goto('http://127.0.0.1:8765/',{waitUntil:'networkidle',timeout:30000});
  await page.locator('#service-list details').first().waitFor();
 }
 await page.evaluate(async()=>{await Promise.all([...document.images].map(im=>im.complete?Promise.resolve():new Promise(r=>{im.onload=r;im.onerror=r;})));});
 await page.addStyleTag({content:[
  'html{scroll-behavior:smooth!important}body{padding-top:82px;padding-bottom:240px}.floating-wrap{bottom:218px!important}.scrollreveal{opacity:1!important;transform:none!important}',
  '#tutorial-heading{position:fixed;top:0;left:0;right:0;height:82px;z-index:2147483645;background:#13100df5;border-bottom:1px solid #d7b06a;display:flex;align-items:center;justify-content:space-between;padding:14px 34px;color:#f4ddb1;font-family:Arial,sans-serif;box-sizing:border-box}',
  '#tutorial-heading strong{display:block;font-size:20px;letter-spacing:2px}#tutorial-heading small{display:block;font-size:15px;letter-spacing:1px;margin-top:4px;color:#eee1ce}#tutorial-step-count{font-size:16px}',
  '#tutorial-caption{position:fixed;left:0;right:0;bottom:0;min-height:204px;box-sizing:border-box;padding:20px 34px 28px;background:#13100df8;border-top:1px solid #d7b06a;z-index:2147483645;color:#faf1e1;font:28px/1.38 Arial,sans-serif;display:flex;align-items:center;justify-content:center;text-align:center}',
  '#tutorial-pointer{position:fixed;left:620px;top:300px;width:38px;height:46px;z-index:2147483647;pointer-events:none;transition:left .42s ease,top .42s ease;filter:drop-shadow(0 2px 4px #000)}#tutorial-pointer svg{width:38px;height:46px;overflow:visible}',
  '#tutorial-pointer.pulse:after{content:"";position:absolute;inset:-16px;border:4px solid #f4d077;border-radius:50%;animation:tap-ring .65s ease-out}@keyframes tap-ring{from{transform:scale(.25);opacity:1}to{transform:scale(1.2);opacity:0}}',
  '.tutorial-focus{outline:3px solid #f3cb71!important;outline-offset:5px;box-shadow:0 0 24px #edc86a66!important}'
 ].join('\n')});
 await page.evaluate(()=>{
  const heading=document.createElement('div');heading.id='tutorial-heading';heading.innerHTML='<div><strong>FEITO PARA DAMAS</strong><small>COMO NAVEGAR PELO LINK</small></div><span id="tutorial-step-count"></span>';
  const caption=document.createElement('div');caption.id='tutorial-caption';caption.innerHTML='<span id="tutorial-text"></span>';
  const pointer=document.createElement('div');pointer.id='tutorial-pointer';pointer.innerHTML='<svg viewBox="0 0 38 46"><path d="M5 3v33l9-8 7 15 7-3-7-15 12-1z" fill="#fff9e8" stroke="#301d12" stroke-width="2"/></svg>';
  document.body.append(heading,caption,pointer);
  document.querySelectorAll('a[href^="https://wa.me"],a[href*="instagram.com"],a[href*="google.com/maps"]').forEach(a=>a.addEventListener('click',e=>e.preventDefault(),true));
  window.addEventListener('mousemove',e=>{pointer.style.left=e.clientX+'px';pointer.style.top=e.clientY+'px';});
  window.scrollTo({top:0,behavior:'instant'});
 });
 async function caption(n,text){await page.evaluate(({n,text})=>{document.getElementById('tutorial-step-count').textContent=n+' / 9';document.getElementById('tutorial-text').textContent=text;},{n,text});}
 async function focus(selector,click=false,scroll=true){
  const target=page.locator(selector).first();await target.waitFor({state:'visible'});
  if(scroll)await target.scrollIntoViewIfNeeded();await sleep(500);
  const box=await target.boundingBox();if(!box)throw Error('Missing button '+selector);
  await page.evaluate(()=>document.querySelectorAll('.tutorial-focus').forEach(el=>el.classList.remove('tutorial-focus')));
  await target.evaluate(el=>el.classList.add('tutorial-focus'));
  await page.mouse.move(box.x+box.width*.64,box.y+box.height*.48,{steps:16});await sleep(500);
  await page.evaluate(()=>document.getElementById('tutorial-pointer').classList.add('pulse'));
  if(click)await target.click();await sleep(700);
  await page.evaluate(()=>document.getElementById('tutorial-pointer').classList.remove('pulse'));
 }
 const scenes=[
 {seconds:5,text:'Este é o Linktree da Feito para Damas. Aqui você encontra os serviços, os perfumes e os contatos do salão.',action:async()=>page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))},
 {seconds:5,text:'Para falar com a equipe, toque em “Agendar pelo WhatsApp”. A conversa abre no aplicativo.',action:async()=>focus('.main-cta',false)},
 {seconds:7,text:'Quer conhecer os cuidados? Toque em “Serviços”, no menu da parte de baixo.',action:async()=>{await focus('.floating-nav a[data-section="servicos"]',true,false);await sleep(800);}},
 {seconds:8,text:'Abra uma categoria. Leia a descrição e use “Consultar esse serviço” para perguntar à equipe.',action:async()=>{await focus('#massagens summary',true);await page.locator('#massagens .service-item').first().scrollIntoViewIfNeeded();await focus('#massagens .service-link',false);}},
 {seconds:6,text:'Também há estética facial, unhas, pés e cabelos. Toque na categoria que deseja conhecer.',action:async()=>{await focus('#maos summary',true);await sleep(500);}},
 {seconds:7,text:'Em “Onde estamos”, você vê endereço e horários. “Abrir no Maps” ajuda a traçar o caminho.',action:async()=>{await focus('.floating-nav a[data-section="localizacao"]',true,false);await page.locator('#localizacao .visit-card').scrollIntoViewIfNeeded();await sleep(800);await focus('#localizacao .map-link',false);}},
 {seconds:5,text:'O botão “Instagram” leva ao perfil do salão, com fotos, novidades e outros conteúdos.',action:async()=>focus('.floating-nav a[href*="instagram.com"]',false,false)},
 {seconds:7,text:'Na seção “Perfumes árabes”, toque em “Ver catálogo de perfumes”. O catálogo abre em PDF.',action:async()=>{await page.locator('#perfumaria').scrollIntoViewIfNeeded();await sleep(700);await focus('#perfumaria a[href*=".pdf"]',false);}},
 {seconds:5,text:'No catálogo, escolha uma fragrância e toque no QR Code do rodapé. Veja agora como consultar um produto.',action:async()=>{await page.locator('#perfumaria').scrollIntoViewIfNeeded();await sleep(500);}}
 ];
 const start=Date.now(),lead=(start-createTime)/1000,log=[];
 for(let i=0;i<scenes.length;i++){
  const scene=scenes[i],at=Date.now();await caption(i+1,scene.text);await scene.action();
  await page.screenshot({path:path.join(OUT,'etapa-'+String(i+1).padStart(2,'0')+'.jpg'),type:'jpeg',quality:78});
  log.push({step:i+1,seconds:scene.seconds,caption:scene.text});
  const remaining=scene.seconds*1000-(Date.now()-at);if(remaining>0)await sleep(remaining);
 }
 await context.close();await video.saveAs(path.join(ROOT,'_recorded.webm'));await browser.close();server.close();
 const movie=path.join(OUT,'Tutorial_Linktree_Feito_para_Damas_75s.mp4');
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-ss',String(lead),'-t','55','-i',path.join(ROOT,'_recorded.webm'),'-i',path.join(ROOT,'_catalogue.mp4'),'-filter_complex','[0:v]scale=720:1280,fps=25,setsar=1,setpts=PTS-STARTPTS[v0];[1:v]scale=720:1280,fps=25,setsar=1,setpts=PTS-STARTPTS[v1];[v0][v1]concat=n=2:v=1:a=0[out]','-map','[out]','-an','-c:v','libx264','-crf','21','-preset','fast','-pix_fmt','yuv420p','-movflags','+faststart',movie],{stdio:'inherit'});
 const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',movie],{encoding:'utf8'}));
 const duration=Number(info.format.duration),stream=info.streams.find(s=>s.codec_type==='video');
 if(duration<73||duration>78||stream.width!==720||stream.height!==1280)throw Error('Unexpected video format '+duration);
 execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',movie,'-vf','fps=1/7.5,scale=180:320,tile=5x2','-frames:v','1',path.join(OUT,'previa-tutorial.jpg')]);
 execFileSync('ffmpeg',['-v','error','-i',movie,'-f','null','-'],{stdio:'inherit'});
 fs.writeFileSync(path.join(OUT,'report.json'),JSON.stringify({title:'Tutorial do Linktree Feito para Damas',duration_seconds:duration,width:720,height:1280,size_bytes:fs.statSync(movie).size,source,used_public_source_copy:fallback,steps:log,decode_verified:true},null,2));
 console.log(JSON.stringify({movie,duration,size_bytes:fs.statSync(movie).size,source}));
})().catch(error=>{fs.writeFileSync(path.join(OUT,'error.txt'),error.stack||String(error));console.error(error);server.close();process.exitCode=1;});
