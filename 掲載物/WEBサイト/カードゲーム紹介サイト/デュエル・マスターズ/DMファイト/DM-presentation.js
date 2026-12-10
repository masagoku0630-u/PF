const DMPresentation=(()=>{
 const delay=ms=>new Promise(r=>setTimeout(r,ms));let stories;
 async function banner(text,kind='phase'){const el=document.createElement('div');el.className='dm-fight-banner '+kind;el.textContent=text;el.setAttribute('role','status');document.body.append(el);await delay(matchMedia('(prefers-reduced-motion: reduce)').matches?250:1100);el.remove();}
 async function story(deckId,part='lines'){
  if(!stories){const response=await fetch('DM-stories.json',{cache:'no-store'});if(!response.ok)throw Error('ストーリーJSONを読み込めません');stories=await response.json();}
  const config=stories.decks?.[deckId]||stories.default||{},scene=part==='lines'?config:config[part]||{},lines=scene.lines||[];
  if(!lines.length)return config;
  const dialog=document.createElement('dialog');dialog.className='dm-story';const stage=document.createElement('div');stage.className='dm-story-stage';const caption=document.createElement('div');caption.className='dm-story-caption';const name=document.createElement('strong'),text=document.createElement('p'),next=document.createElement('button'),skip=document.createElement('button');next.textContent='次へ';skip.textContent='スキップ';caption.append(name,text,next,skip);dialog.append(stage,caption);document.body.append(dialog);
  const bg=scene.background??config.background;if(bg){const img=new Image();img.src=bg;img.className='dm-story-background';stage.append(img);}
  let index=0;const actors=[];function render(){actors.splice(0).forEach(el=>el.remove());const line=lines[index];name.textContent=line.speaker||'';text.textContent=line.text||'';for(const a of line.actors||scene.actors||config.actors||[]){if(!a.image)continue;const img=new Image();img.src=a.image;img.alt=a.name||'';img.className='dm-story-actor';img.style.left=(a.x??50)+'%';img.style.top=(a.y??5)+'%';img.style.height=(a.height??85)+'%';stage.append(img);actors.push(img);}}
  dialog.addEventListener('keydown', event => {
    if(event.key !== 'Enter' || event.isComposing || event.keyCode === 229 || event.repeat) return;
    if(document.activeElement === skip) return;
    event.preventDefault();
    next.click();
  });
  await new Promise(resolve=>{next.onclick=()=>{if(++index>=lines.length)dialog.close();else render();};skip.onclick=()=>dialog.close();dialog.onclose=resolve;dialog.showModal();render();next.focus();});dialog.remove();return config;
 }
 function capture(){return new Map([...document.querySelectorAll('[data-card-uid]')].map(e=>[e.dataset.cardUid,{rect:e.getBoundingClientRect(),node:e}]));}
 async function animate(before){const animations=[];for(const el of document.querySelectorAll('[data-card-uid]')){const old=before.get(el.dataset.cardUid);if(!old)continue;const rect=el.getBoundingClientRect(),x=old.rect.left-rect.left,y=old.rect.top-rect.top;if(Math.abs(x)+Math.abs(y)<2)continue;const ghost=el.cloneNode(true);ghost.removeAttribute('data-card-uid');Object.assign(ghost.style,{position:'fixed',left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',margin:0,zIndex:9000,pointerEvents:'none'});document.body.append(ghost);el.style.visibility='hidden';animations.push(ghost.animate([{transform:`translate(${x}px,${y}px)`},{transform:'translate(0,0)'}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:450,easing:'ease-out'}).finished.catch(()=>{}).finally(()=>{ghost.remove();el.style.visibility='';}));}await Promise.all(animations);}
 return {banner,story,capture,animate};
})();
