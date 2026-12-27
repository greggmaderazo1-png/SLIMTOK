const $=id=>document.getElementById(id);
let file=null,fps=0,busy=false;
function fit(){
  const w=innerWidth,h=innerHeight,tall=w<=h;
  const s=tall?w/660:Math.min(w/1920,h/965);
  document.documentElement.style.setProperty('--n',tall?Math.max(w/720,.45):s);
  $('stage').style.transform=`translate(${w/2-960*s}px,0) scale(${s})`;
}
function route(){
  const p=location.hash==='#patch';
  $('patch').hidden=!p;$('instructions').hidden=p;$('spam').hidden=p;
  $('n1').toggleAttribute('aria-current',!p);$('n2').toggleAttribute('aria-current',p);
  scrollTo(0,0);
}
const say=t=>$('msg').textContent=t;
function pick(f){
  if(!f||busy)return;
  if(!/\.(mp4|mov)$/i.test(f.name))return say('Choose an MP4 or MOV video.');
  file=f;$('label').textContent=f.name;say('');
}
$('drop').onclick=$('again').onclick=()=>{if(!busy)$('file').click()};
$('file').onchange=e=>{pick(e.target.files[0]);e.target.value=''};
addEventListener('dragover',e=>{e.preventDefault();$('drop').classList.add('over')});
addEventListener('dragleave',()=>$('drop').classList.remove('over'));
addEventListener('drop',e=>{e.preventDefault();$('drop').classList.remove('over');pick(e.dataTransfer.files[0])});
document.querySelectorAll('[data-fps]').forEach(b=>b.onclick=()=>{
  fps=+b.dataset.fps;say('');
  document.querySelectorAll('[data-fps]').forEach(x=>x.setAttribute('aria-pressed',x===b));
});
$('dl').onclick=async()=>{
  if(!file)return say('Upload a video first.');
  if(!fps)return say('Choose 60, 90 or 120 FPS.');
  busy=true;$('dl').disabled=true;say('Patching your video…');
  try{
    const r=await fetch('/patch?fps='+fps,{method:'POST',body:file});
    if(!r.ok)throw new Error(await r.text());
    const a=document.createElement('a');
    a.href=URL.createObjectURL(await r.blob());
    a.download=file.name.replace(/\.\w+$/,'')+'_SLIMTOK.mp4';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    say('Done. Your patched video was downloaded.');
  }catch(e){say(e instanceof TypeError?'Server is not running. Start it and try again.':e.message)}
  busy=false;$('dl').disabled=false;
};
addEventListener('resize',fit);addEventListener('hashchange',route);fit();route();
