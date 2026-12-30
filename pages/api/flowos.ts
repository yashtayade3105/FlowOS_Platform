import type { NextApiRequest,NextApiResponse } from "next";
import { OPS,authorized,getConfig,routeFor,upstreamUrl } from "../../gateway";
import { validateResponse,type Operation } from "../../model";
import { isLoopbackOriginUrl, resolveScopeToken } from "../../src/v4/gateway_v4";
export const config={api:{bodyParser:{sizeLimit:"8kb"},responseLimit:"10mb"}};
export default async function handler(req:NextApiRequest,res:NextApiResponse){
 res.setHeader("Cache-Control","no-store");
 res.setHeader("X-Content-Type-Options","nosniff");
 res.setHeader("Referrer-Policy","no-referrer");
 res.setHeader("X-Frame-Options","DENY");
 res.setHeader("Cross-Origin-Resource-Policy","same-origin");
 if(req.method!=="GET"){res.setHeader("Allow","GET");return res.status(405).json({error:"Method not allowed"});}
 const op=req.query.op as Operation;
 if(!OPS.includes(op))return res.status(400).json({error:"Unknown operation"});
 if(op==="config")return res.status(200).json(getConfig(process.env));
 if(!authorized(process.env,req.headers["x-flowos-operator-key"]))return res.status(401).json({error:"Connected mode requires an authorized operator key."});
 let path;
 try{path=routeFor(op,req.query);}catch{return res.status(400).json({error:"Invalid request parameters."});}
 const shadow=op.startsWith("v4-");
 const base=shadow?process.env.FLOWOS_V4_URL:process.env.FLOWOS_API_URL;
 const v4Tok=shadow?(resolveScopeToken(process.env,"read")??process.env.FLOWOS_V4_API_TOKEN??""):"";
 if(shadow&&!isLoopbackOriginUrl(base))return res.status(503).json({error:"FLOWOS_V4_URL must use loopback binding."});
 if(!base||(shadow&&!v4Tok))return res.status(503).json({error:"Backend not configured. Check server environment."});
 try{
 const upstream=await fetch(upstreamUrl(base,path.route),{method:path.method,body:path.body,headers:{"Accept":"application/json",...(path.body?{"Content-Type":"application/json"}:{}),...(shadow?{"X-API-Token":v4Tok}:{})},signal:AbortSignal.timeout(30000),redirect:"error",cache:"no-store"});
 if(!upstream.ok)return res.status(upstream.status===404?404:502).json({error:upstream.status===404?"Requested record was not found.":"Backend refused or could not complete the request ("+upstream.status+")."});
 if(!upstream.body)return res.status(502).json({error:"Empty backend response."});
 const reader=upstream.body.getReader();let size=0;const chunks:Uint8Array[]=[];
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>8*1024*1024){await reader.cancel();return res.status(502).json({error:"Backend response exceeds size limit."});}chunks.push(value);}
 const payload=JSON.parse(Buffer.concat(chunks).toString("utf8"));
 if(!validateResponse(op,payload))return res.status(502).json({error:"Backend response violates the supported FlowOS contract."});
 return res.status(200).json(payload);
 }catch{return res.status(502).json({error:"Cannot reach the configured backend, or the response is invalid."});}
}
