import {BOOKS, type Book, type RankItem, type Rankings, type Health, type Drift, type Prediction,type Explain,type ResearchReport,type Tier,type Shadow,type ShadowHealth} from "./model.ts";
const symbols=["AURX","NVLX","QNTX","ORBN","VTRX","NEXA","ZENT","KOVR","ALVO","MTRX","PRSM","VORA","ELVN","NIMB","TRIA","SYNX","AXON","OXEN","VELA","CYRA","LYNX","KITE","SOLV","HYPR","DYNX","FUSE","ARCT","GRAY","HARB","PULS","FLOX","OMNI","CIRR","VANT","NOX","CRES","ECHO","FLUX","RIFT","INTR","QLTY","SORA","MOVA","KORA","VYNE","NOVA","EVRX","ELIX"];
const phases=["Expansion","Accumulation","Rotation","Consolidation"];
const snap="2023-12-29";
export function demoRank(book:Book):Rankings{
 const offset=BOOKS.indexOf(book);
 const arr=symbols.map((symbol,i)=>{
 const p=Math.max(.21,Math.min(.87,.51+.20*Math.sin(i*1.84+offset*1.9)+.12*Math.cos(i*.64-offset)));
 const tier:Tier=p>.69?"HIGH_CONVICTION":p>.48?"WATCH":"ABSTAIN / RISK-OFF GUARD";
 return {ticker:"D-"+symbol+(offset?String(offset+1):""),calibrated_prob:p,decision_tier:tier,suggested_weight:tier==="HIGH_CONVICTION"?.018+(p-.69)*.08:0,dm_phase:phases[(i+offset)%4],veto_reasons:tier==="ABSTAIN / RISK-OFF GUARD"?["Illustrative confidence guard"]:[],rank:0};});
 const rankings=arr.sort((a,b)=>b.calibrated_prob-a.calibrated_prob).map((x,i)=>({...x,rank:i+1}));
 return {model_version:"Demo",book,as_of_date:snap,h07_regime_label:["EXPANSION","ROTATION","HOLLOWING"][offset],risk_off_guard_active:offset===2,universe_scored:rankings.length,high_conviction_count:rankings.filter(x=>x.decision_tier==="HIGH_CONVICTION").length,rankings,latency_ms:1.8+offset*.6};
}
export const DEMO_HEALTH:Health={status:"healthy",model_version:"Demo",manifest_sha256:"demo-only",db_connected:false,cache_as_of_date:{growth:snap,value:snap,russell:snap},upstream_snapshots_validated:{growth:false,value:false,russell:false},book_deployment_policy:{growth:"SHADOW_ONLY",value:"SHADOW_ONLY",russell:"SHADOW_ONLY"},macro_feeds_healthy:{growth:true,value:true,russell:false},checked_at:snap+"T21:00:00Z"};
export function demoDrift(book:Book):Drift{
 return {model_version:"Demo",book,as_of_date:snap,overall_severity:"WARN",prediction_psi:.13,auto_mitigation_action:"Illustrative monitoring only",drifted_features:["Relative strength","Momentum 20D","Liquidity","Volatility","DM smoothing","HMS score"].map((feature,i)=>({feature,psi:[.19,.12,.09,.07,.045,.025][i],ks_stat:.08+i*.012,ks_pvalue:.2,ref_null_rate:.01,live_null_rate:.015+i*.009,severity:i<2?"WARN":"OK"}))};
}
export function demoPrediction(book:Book,item:RankItem):Prediction{
 const p=item.calibrated_prob;
 return {model_version:"Demo",ticker:item.ticker,book,as_of_date:snap,raw_meta_logit:Math.log(p/(1-p)),calibrated_prob:p,conformal_set:item.decision_tier==="HIGH_CONVICTION"?[1]:[0,1],threshold_watch:.48,threshold_high_conviction:.69,decision_tier:item.decision_tier,veto_reasons:item.veto_reasons,suggested_weight:item.suggested_weight,engines:{engine1_gbdt_prob:Math.min(.99,p+.025),engine1_rank_pct:1-item.rank/48,engine2_tcn_prob:Math.max(0,p-.032),engine3_hyperedge_score:.42,h07_regime_label:demoRank(book).h07_regime_label,h07_gross_scalar:.65},latency_ms:2.1};
}
export function demoExplain(book:Book,item:RankItem):Explain{
 const drivers=[["Relative strength",2.3],["Volume expansion",1.7],["Momentum persistence",1.2],["Volatility pressure",-0.9],["Liquidity risk",-0.55]] as const;
 const rows=drivers.map(([feature,v])=>({family:"Illustrative",feature,feature_value:null,log_odds_contrib:v/10,prob_impact_bps:v*100,narrative:"Synthetic explanation for workspace demonstration."}));
 return {model_version:"Demo",ticker:item.ticker,book,as_of_date:snap,calibrated_prob:item.calibrated_prob,base_prior_prob:.5,decision_tier:item.decision_tier,top_5_positive_drivers:rows.slice(0,3),top_3_risk_drivers:rows.slice(3),completeness_residual:0,latency_ms:2.2};
}
export const DEMO_SHADOW_HEALTH:ShadowHealth={status:"bundle_verified",run_id:"illustrative-bundle",mode:"SHADOW_ONLY",live:false,note:"Demo example only"};
export function demoShadow(book:Book,horizon:number):Shadow{
 return {mode:"SHADOW_ONLY",results:demoRank(book).rankings.slice(0,10).map((r,i)=>({book,security_id:r.ticker,session:snap,probability_net_benchmark_outperformance:r.calibrated_prob,expected_net_excess_return:(r.calibrated_prob-.5)*.04,return_lower:i<2?.003:-.025+i*.0005,return_upper:.045,decision:i<2?"SHADOW_CANDIDATE":"ABSTAIN",reason:i<2?"RESEARCH_ONLY":"INSUFFICIENT_CONFIDENCE_OR_EDGE",shadow_weight:i<2?.02:0,live_weight:0}))};
}
export const DEMO_RESEARCH:ResearchReport={state:"DEVELOPMENT_ONLY_TRAINED",production_eligible:false,independent_validation:false,model_trained:true,horizon_sessions:20,years:[2020,2021,2022,2023],books:Object.fromEntries(BOOKS.map((book,i)=>[book,{source_rows:[1499117,1297826,341265][i],aggregate:Object.fromEntries(["constant_calibration_prevalence","logistic_price","histgb_price","lightgbm_price","xgboost_price","catboost_price","lightgbm_rank_price","lightgbm_vendor_challenger","price_equal_ensemble"].map((name,j)=>[name,{mean_year_auc:j===0?.5:.51+.004*j-.002*i,mean_year_brier:.25-.00045*j,mean_year_log_loss:.693-.0007*j,mean_year_rank_ic:j===0?null:.005*j,mean_brier_advantage_vs_logistic:(j-1)*.00045,years_better_brier_than_logistic:Math.min(4,Math.floor(j/2)),review_state:j<2?"REFERENCE_ONLY":"FURTHER_RESEARCH_ONLY",reasons:[]}]))}])) as unknown as ResearchReport["books"]};
