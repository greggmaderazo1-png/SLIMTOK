const $=id=>document.getElementById(id);
let file=null,fps=0,busy=false;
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
  const done=msg=>{say(msg);busy=false;$('dl').disabled=false};
  const x=new XMLHttpRequest();
  x.open('POST','/patch?fps='+fps);
  x.responseType='blob';
  x.upload.onprogress=e=>{if(e.lengthComputable)say('Uploading… '+Math.floor(e.loaded/e.total*100)+'% of '+(e.total/1048576).toFixed(1)+' MB')};
  x.upload.onload=()=>say('Upload done. Patching…');
  x.onprogress=e=>{if(x.status===200&&e.lengthComputable)say('Downloading… '+Math.floor(e.loaded/e.total*100)+'%')};
  x.onload=async()=>{
    if(x.status!==200)return done((await x.response.text()).slice(0,80)||'Server error '+x.status);
    const a=document.createElement('a');
    a.href=URL.createObjectURL(x.response);
    a.download=file.name.replace(/\.\w+$/,'')+'_SLIMTOK.mp4';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
    done('Done. Your patched video was downloaded.');
  };
  x.onerror=()=>done('Connection lost. Please try again.');
  x.send(file);
};
addEventListener('hashchange',route);route();
