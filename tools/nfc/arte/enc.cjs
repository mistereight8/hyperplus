const sharp=require('sharp'),fs=require('fs'),path=require('path');sharp.concurrency(1);
const F='/home/claude/alta/x4/scene/',N='/home/claude/hyperplus/Resources/nfc/scene/';(async()=>{let tot=0;
for(const d of fs.readdirSync(F))for(const n of ['arena','sfondo']){const p=F+d+'/'+n+'.png';if(!fs.existsSync(p))continue;const w=1760;
await sharp(p).resize({width:w,kernel:'lanczos3'}).sharpen({sigma:0.7,m1:0.6,m2:1.2}).jpeg({quality:+process.argv[2]||68,mozjpeg:true}).toFile(N+d+'/'+n+'.jpg');tot+=fs.statSync(N+d+'/'+n+'.jpg').size;}
console.log('MB',tot/1e6);})();
