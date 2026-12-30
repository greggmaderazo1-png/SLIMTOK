const http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const {spawn}=require('child_process'),{pipeline}=require('stream');
const PORT=process.env.PORT||3000,HOST=process.env.PORT?'0.0.0.0':'127.0.0.1',MAX=300*1024*1024,PUB=path.join(__dirname,'public');
const local=path.join(__dirname,'ffmpeg.exe');
const FFMPEG=process.platform==='win32'&&fs.existsSync(local)?local:'ffmpeg';
// The patch: stretch timestamps without re-encoding. Change the numbers here.
const SCALE={60:2,90:3,120:4};
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.ttf':'font/ttf'};

const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(req.method==='POST'&&url.pathname==='/patch')return patch(req,res,url);
  const file=path.join(PUB,url.pathname==='/'?'index.html':url.pathname);
  if(!file.startsWith(PUB+path.sep))return res.writeHead(403).end();
  fs.readFile(file,(err,data)=>{
    if(err)return res.writeHead(404).end('Not found');
    res.writeHead(200,{'Content-Type':TYPES[path.extname(file)]||'text/plain'}).end(data);
  });
}).listen(PORT,HOST,()=>console.log('SlimTok is running at http://localhost:'+PORT));

server.requestTimeout=30*60*1000; // allow slow uploads

function patch(req,res,url){
  const scale=SCALE[url.searchParams.get('fps')];
  if(!scale)return res.writeHead(400).end('Choose 60, 90 or 120 FPS.');
  if(!(Number(req.headers['content-length'])<=MAX))return res.writeHead(413,{Connection:'close'}).end('Video must be 300 MB or smaller.');
  console.log('Upload started:',req.headers['content-length'],'bytes');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'slimtok-'));
  const input=path.join(dir,'in'),output=path.join(dir,'out.mp4');
  const clean=()=>fs.rm(dir,{recursive:true,force:true},()=>{});
  const fail=msg=>{clean();if(!res.headersSent)res.writeHead(500).end(msg)};
  pipeline(req,fs.createWriteStream(input),err=>{
    if(err)return fail('Upload failed. Try again.');
    console.log('Upload finished, running FFmpeg');
    const ff=spawn(FFMPEG,['-y','-itsscale',String(scale),'-i',input,'-c:v','copy','-c:a','copy','-movflags','+faststart',output],{stdio:'ignore'});
    let started=true;
    ff.on('error',()=>{started=false;fail('FFmpeg not found. Put ffmpeg.exe beside server.js.')});
    ff.on('close',code=>{
      console.log('FFmpeg exit code:',code);
      if(!started)return;
      if(code!==0)return fail('FFmpeg could not read this video. Try another MP4.');
      res.writeHead(200,{'Content-Type':'video/mp4','Content-Length':fs.statSync(output).size});
      pipeline(fs.createReadStream(output),res,clean);
    });
  });
}
