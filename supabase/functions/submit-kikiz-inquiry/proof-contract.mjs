// Shared wire contract for the local worker and server. Untrusted data
// cannot select the algorithm, memory, iterations or solver timeout.
import {solveChallenge} from 'altcha-lib';
import {deriveKey} from 'altcha-lib/algorithms/web/pbkdf2';
export const WORK=Object.freeze({algorithm:'PBKDF2/SHA-256',cost:1000,keyLength:32});
export const TTL_SECONDS=180, MAX_COUNTER=511;
export const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)
 &&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export const hex=(v,n)=>typeof v==='string'&&v.length===n&&/^[0-9a-f]+$/.test(v);
export function validChallenge(challenge,context){
 const p=challenge?.parameters;
 return exact(challenge,['parameters','signature'])&&hex(challenge.signature,64)
  &&exact(p,['algorithm','cost','keyLength','keyPrefix','nonce','salt','expiresAt','data'])
  &&p.algorithm===WORK.algorithm&&p.cost===WORK.cost&&p.keyLength===WORK.keyLength
  &&hex(p.nonce,32)&&hex(p.salt,32)&&hex(p.keyPrefix,32)&&Number.isSafeInteger(p.expiresAt)&&p.expiresAt>0
  &&exact(p.data,['origin','kind','policy'])&&p.data.origin===context.origin
  &&p.data.kind===context.kind&&p.data.policy===context.policy;
}
export async function solveProof(challenge,context){
 if(!validChallenge(challenge,context))return null;
 let remaining=MAX_COUNTER+1;
 const solved=await solveChallenge({challenge,timeout:12000,deriveKey(...args){
  if(--remaining<0)throw Error('work limit');
  return deriveKey(...args);
 }});
 if(!solved)return null;
 // No device timing in the payload.
 const {counter,derivedKey}=solved;
 return JSON.stringify({challenge,solution:{counter,derivedKey}});
}
