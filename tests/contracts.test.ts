import test from "node:test";
import assert from "node:assert/strict";
import {BOOKS,validateResponse,parseResearch,filterRankings,distribution,probabilityQuantiles,exportCsv,isStale} from "../model.ts";
import {demoRank,demoPrediction,demoExplain,demoDrift,demoShadow,DEMO_HEALTH,DEMO_SHADOW_HEALTH,DEMO_RESEARCH} from "../demo.ts";
import {authorized,getConfig,routeFor,upstreamUrl} from "../gateway.ts";

test("all demo fixtures satisfy the real response contracts",()=>{
 for(const book of BOOKS){
  const rank=demoRank(book);const row=rank.rankings[0];
  assert.ok(validateResponse("rank",rank));
  assert.ok(validateResponse("predict",demoPrediction(book,row)));
  assert.ok(validateResponse("explain",demoExplain(book,row)));
  assert.ok(validateResponse("drift",demoDrift(book)));
  for(const horizon of [5,20,60])assert.ok(validateResponse("v4-shadow",demoShadow(book,horizon)));
 }
 assert.ok(validateResponse("health",DEMO_HEALTH));
 assert.ok(validateResponse("v4-health",DEMO_SHADOW_HEALTH));
});
test("rejects invalid probabilities and any V4 live weight",()=>{
 const rank=demoRank("growth");rank.rankings[0].calibrated_prob=1.00001;
 assert.equal(validateResponse("rank",rank),false);
 const shadow=demoShadow("growth",20);const bad={...shadow,results:shadow.results.map(r=>({...r,live_weight:.01}))};
 assert.equal(validateResponse("v4-shadow",bad),false);
 assert.equal(validateResponse("v4-health",{...DEMO_SHADOW_HEALTH,live:true}),false);
});
test("only accepts development reports, not production promotion",()=>{
 assert.equal(parseResearch(DEMO_RESEARCH).production_eligible,false);
 assert.throws(()=>parseResearch({...DEMO_RESEARCH,production_eligible:true}));
 assert.throws(()=>parseResearch({...DEMO_RESEARCH,books:{}}));
});
test("rank filtering, distribution totals and CSV provenance",()=>{
 const data=demoRank("growth");
 const high=filterRankings(data.rankings,"d-","HIGH_CONVICTION","probability");
 assert.equal(high.length,data.high_conviction_count);
 assert.ok(high.every(r=>r.ticker.startsWith("D-")));
 assert.equal(distribution(data.rankings).reduce((a,b)=>a+b,0),data.rankings.length);
 const csv=exportCsv([{...high[0],ticker:"=formula"}],"demo",data.as_of_date,data.book);
 assert.ok(csv.includes('"demo"'));assert.ok(csv.includes('"\'=formula"'));
 assert.equal(isStale("2023-12-29",new Date("2024-01-04")),true);
});
test("gateway allows only validated explicit read / preview routes",()=>{
 assert.deepEqual(routeFor("rank",{book:"russell"}),{route:"/rank/russell?top_k=1000&shadow=true",method:"GET"});
 assert.deepEqual(JSON.parse(routeFor("predict",{book:"growth",ticker:"AAPL"}).body!),{ticker:"AAPL",book:"growth",shadow:true});
 assert.throws(()=>routeFor("rank",{book:"../health"}));
 assert.throws(()=>routeFor("predict",{book:"value",ticker:"AAPL/../admin"}));
 assert.throws(()=>routeFor("v4-shadow",{horizon:7}));
 assert.throws(()=>upstreamUrl("file:///tmp/x","/health"));
 assert.throws(()=>upstreamUrl("https://user:pass@example.com","/health"));
 assert.equal(upstreamUrl("http://localhost:8000/","/health").href,"http://localhost:8000/health");
});
test("production requires an operator key and does not expose secrets",()=>{
 const key="local-test-secret-key-0000";
 const env={NODE_ENV:"production",FLOWOS_OPERATOR_KEY:key,FLOWOS_V4_URL:"http://private",FLOWOS_V4_API_TOKEN:"private-token"} as NodeJS.ProcessEnv;
 assert.equal(authorized(env,key),true);
 assert.equal(authorized(env,"wrong"),false);
 assert.equal(authorized({NODE_ENV:"production"},undefined),false);
 assert.equal(authorized({NODE_ENV:"development"},undefined),true);
 assert.deepEqual(getConfig(env),{legacy_configured:false,v4_configured:true,operator_key_required:true,connected_allowed:true});
 assert.ok(!JSON.stringify(getConfig(env)).includes("private"));
});


test("ATLAS percentile chart is computed only from valid returned probabilities",()=>{
 const rows=[{calibrated_prob:.8},{calibrated_prob:.2},{calibrated_prob:.4},{calibrated_prob:NaN},{calibrated_prob:1.5}];
 const points=probabilityQuantiles(rows,5);
 assert.deepEqual(points.map(p=>p.percentile),[0,25,50,75,100]);
 assert.ok(points.every((p,i)=>Math.abs(p.probability-[.2,.3,.4,.6,.8][i])<1e-9));
 assert.deepEqual(probabilityQuantiles([],5),[]);
 assert.ok(probabilityQuantiles([{calibrated_prob:.35}],5).every(p=>p.probability===.35));
 assert.equal(rows[0].calibrated_prob,.8);
});
