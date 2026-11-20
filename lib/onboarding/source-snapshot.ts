import {createHash,createHmac,timingSafeEqual} from "node:crypto";
export function sourceSnapshotDigest(value:unknown){return createHash("sha256").update(JSON.stringify(value)).digest("hex");}
export function signSourceSnapshot(secret:string,userId:string,workspaceId:string,value:unknown,expires:number){return createHmac("sha256",secret).update(JSON.stringify(["onboarding-source-v1",userId,workspaceId,value,expires])).digest("hex");}
export function verifySourceSnapshot(secret:string,userId:string,workspaceId:string,value:unknown,expires:number,signature:string,now=Date.now()){
 if(!Number.isSafeInteger(expires)||expires<now||expires>now+31*60*1000||!/^[a-f0-9]{64}$/.test(signature))return false;
 return timingSafeEqual(Buffer.from(signSourceSnapshot(secret,userId,workspaceId,value,expires),"hex"),Buffer.from(signature,"hex"));
}
