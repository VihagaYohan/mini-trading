// Decodes an OpenPencil/Figma .fig export (zip -> canvas.fig, kiwi format) into JSON nodes for agents.
// Usage: unzip design/design.op.fig canvas.fig -d /tmp/x && node tools/design/fig-to-json.js /tmp/x/canvas.fig design/nodes.json
// Deps: kiwi-schema fzstd pako
const fs=require('fs');const path='';
const kiwi=require(path+'kiwi-schema'),pako=require(path+'pako'),fzstd=require(path+'fzstd');
const buf=fs.readFileSync(process.argv[2]);
let off=8;const ver=buf.readUInt32LE(off);off+=4;const chunks=[];
while(off<buf.length){const len=buf.readUInt32LE(off);off+=4;chunks.push(buf.subarray(off,off+len));off+=len;}
const dec=b=>{ if(b[0]==0x28&&b[1]==0xb5) return fzstd.decompress(b); try{return pako.inflateRaw(b)}catch(e){return pako.inflate(b)} };
const schema=kiwi.compileSchema(kiwi.decodeBinarySchema(dec(chunks[0])));
const msg=schema.decodeMessage(dec(chunks[1]));
fs.writeFileSync(process.argv[3]||'design/nodes.json',JSON.stringify(msg.nodeChanges,(k,v)=>typeof v==='bigint'?v.toString():(v instanceof Uint8Array?undefined:v)));
console.log('version',ver,'chunks',chunks.length,'nodes',msg.nodeChanges.length);
