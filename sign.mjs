import fs from 'node:fs';
import {createPrivateKey,sign,verify} from 'node:crypto';
const body=fs.readFileSync('payload.json','utf8');
const key=createPrivateKey({key:Buffer.from(process.env.KEY,'base64'),type:'pkcs8',format:'der'});
const signature=sign(null,Buffer.from(body),key);
if(!verify(null,Buffer.from(body),fs.readFileSync('data.pub'),signature))throw Error('Untrusted signing key');
fs.writeFileSync('out/head.json',JSON.stringify({body,signature:signature.toString('base64')}));
