import {createChallenge,randomInt,verifySolution} from 'altcha-lib';
import {deriveKey} from 'altcha-lib/algorithms/web/pbkdf2';
import {exact,hex,MAX_COUNTER,TTL_SECONDS,validChallenge,WORK} from './proof-contract.mjs';
export function issueProof(context,secret){
 return createChallenge({...WORK,counter:randomInt(MAX_COUNTER,1),data:context,
  expiresAt:Math.floor(Date.now()/1000)+TTL_SECONDS,deriveKey,hmacSignatureSecret:secret});
}
export async function verifyProof(token,context,secret){
 let proof;
 try{proof=JSON.parse(token)}catch{return null}
 if(!exact(proof,['challenge','solution'])||!validChallenge(proof.challenge,context)
   ||!exact(proof.solution,['counter','derivedKey']))return null;
 const {challenge,solution}=proof;
 const {nonce,expiresAt}=challenge.parameters,now=Math.floor(Date.now()/1000);
 if(!hex(solution.derivedKey,64)||!Number.isInteger(solution.counter)
   ||solution.counter<1||solution.counter>MAX_COUNTER||expiresAt<=now||expiresAt>now+TTL_SECONDS)return null;
 const result=await verifySolution({challenge,solution,deriveKey,hmacSignatureSecret:secret});
 return result.verified===true?{nonce,expiresAt}:null;
}
