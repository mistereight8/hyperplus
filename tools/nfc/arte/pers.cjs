const sharp=require('sharp'),fs=require('fs'),path=require('path');sharp.concurrency(1);
const F='/home/claude/alta/x4/personaggi/',N='/home/claude/hyperplus/Resources/nfc/personaggi/',O=process.argv[2]||N;(async()=>{let tot=0,n=0;
for(const d of fs.readdirSync(F))for(const r of ['parti/posa.png','ritratto.png','posa.png']){const p=F+d+'/'+r;if(!fs.existsSync(p))continue;
const o=path.join('/home/claude/alta/orig/',d,r);if(!fs.existsSync(o)){fs.mkdirSync(path.dirname(o),{recursive:true});fs.copyFileSync(N+d+'/'+r,o);}
const m=await sharp(o).metadata();const q=O+d+'/'+r;
await sharp(p).resize({width:m.width*2,height:m.height*2,kernel:'lanczos3',fit:'fill'}).sharpen({sigma:0.6,m1:0.5,m2:1}).png({palette:true,quality:86,effort:7,dither:0.7}).toFile(q+'.t');fs.renameSync(q+'.t',q);tot+=fs.statSync(q).size;n++;}
console.log(n,'MB',tot/1e6);})();
