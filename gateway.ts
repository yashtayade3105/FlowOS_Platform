import {timingSafeEqual} from "node:crypto";
import {isBook,isTicker, type Operation} from "./model.ts";
export const OPS = ["config","health","rank","predict","explain","drift","v4-health","v4-shadow"] as const;
export function getConfig(env:NodeJS.ProcessEnv){
 const key=env.FLOWOS_OPERATOR_KEY??"";
 return {legacy_configured:!!env.FLOWOS_API_URL,v4_configured:!!env.FLOWOS_V4_URL&&!!env.FLOWOS_V4_API_TOKEN,
 operator_key_required:key.length>=24,connected_allowed:(!key&&env.NODE_ENV==="development")||key.length>=24};
}
export function authorized(env:NodeJS.ProcessEnv,key:unknown){
 const expected=env.FLOWOS_OPERATOR_KEY??"";
 if(!expected&&env.NODE_ENV==="development")return true;
 if(expected.length<24||typeof key!=="string")return false;
 const a=Buffer.from(expected),b=Buffer.from(key);
 return a.length===b.length&&timingSafeEqual(a,b);
}
export function routeFor(op:Operation,query:Record<string,unknown>){
 const book=query.book,ticker=query.ticker;
 if(op==="health")return {route:"/health",method:"GET"};
 if(op==="v4-health")return {route:"/health",method:"GET"};
 if(op==="v4-shadow"){
 const h=String(query.horizon??"20");if(!["5","20","60"].includes(h))throw Error("Invalid horizon");
 return {route:"/shadow/"+h,method:"GET"};
 }
 if(!isBook(book))throw Error("Invalid book");
 if(op==="rank")return {route:"/rank/"+book+"?top_k=1000&shadow=true",method:"GET"};
 if(op==="drift")return {route:"/drift?book="+book,method:"GET"};
 if(!isTicker(ticker))throw Error("Invalid ticker");
 if(op==="explain")return {route:"/explain/"+encodeURIComponent(ticker)+"?book="+book,method:"GET"};
 if(op==="predict")return {route:"/predict",method:"POST",body:JSON.stringify({ticker,book,shadow:true})};
 throw Error("Unsupported operation");
}
export function upstreamUrl(base:string,path:string){
 const u=new URL(base);
 if(!["http:","https:"].includes(u.protocol)||u.username||u.password||u.search||u.hash)throw Error("Invalid server upstream configuration");
 return new URL(u.toString().replace(/\/$/,"")+path);
}
