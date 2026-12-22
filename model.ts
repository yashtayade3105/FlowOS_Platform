export const BOOKS = ["growth","value","russell"] as const;
export type Book = typeof BOOKS[number];
export const BOOK_NAMES: Record<Book,string> = {growth:"Growth",value:"Value",russell:"Russell 2000"};
export const TIERS = ["HIGH_CONVICTION","WATCH","ABSTAIN / RISK-OFF GUARD"] as const;
export type Tier = typeof TIERS[number];
export type Mode = "demo"|"connected";
export type Operation = "config"|"health"|"rank"|"predict"|"explain"|"drift"|"v4-health"|"v4-shadow";
export type RankItem = {rank:number; ticker:string; calibrated_prob:number; decision_tier:Tier; suggested_weight:number; dm_phase:string|null; veto_reasons:string[]};
export type Rankings = {model_version:string; book:Book; as_of_date:string; h07_regime_label:string; risk_off_guard_active:boolean; universe_scored:number; high_conviction_count:number; rankings:RankItem[]; latency_ms:number};
export type Health = {status:"healthy"|"degraded"|"unhealthy";model_version:string;manifest_sha256:string;db_connected:boolean;cache_as_of_date:Record<Book,string|null>;upstream_snapshots_validated:Record<Book,boolean>;book_deployment_policy:Partial<Record<Book,string>>;macro_feeds_healthy:Partial<Record<Book,boolean>>;checked_at:string};
export type Driver = {family:string;feature:string;feature_value:number|string|null;log_odds_contrib:number;prob_impact_bps:number;narrative:string};
export type Explain = {model_version:string;ticker:string;book:Book;as_of_date:string;calibrated_prob:number;base_prior_prob:number;decision_tier:Tier;top_5_positive_drivers:Driver[];top_3_risk_drivers:Driver[];completeness_residual:number;latency_ms:number};
export type Prediction = {model_version:string;ticker:string;book:Book;as_of_date:string;raw_meta_logit:number;calibrated_prob:number;conformal_set:number[];threshold_watch:number;threshold_high_conviction:number;decision_tier:Tier;veto_reasons:string[];suggested_weight:number;engines:{engine1_gbdt_prob:number;engine1_rank_pct:number;engine2_tcn_prob:number|null;engine3_hyperedge_score:number;h07_regime_label:string;h07_gross_scalar:number};latency_ms:number};
export type DriftItem={feature:string;psi:number;ks_stat:number;ks_pvalue:number;ref_null_rate:number;live_null_rate:number;severity:"OK"|"WARN"|"CRITICAL"};
export type Drift={model_version:string;book:Book;as_of_date:string;overall_severity:DriftItem["severity"];prediction_psi:number;auto_mitigation_action:string;drifted_features:DriftItem[]};
export type Config={legacy_configured:boolean;v4_configured:boolean;operator_key_required:boolean;connected_allowed:boolean};
export type ShadowHealth={status:"bundle_verified";run_id:string;mode:"SHADOW_ONLY";live:false;note:string};
export type ShadowRow={book:string;security_id:string;session:string;probability_net_benchmark_outperformance:number;expected_net_excess_return:number;return_lower:number;return_upper:number;decision:"ABSTAIN"|"SHADOW_CANDIDATE";reason:string;shadow_weight:number;live_weight:0};
export type Shadow={mode:"SHADOW_ONLY";results:ShadowRow[]};
export type Metric={mean_year_auc:number;mean_year_brier:number;mean_year_log_loss:number;mean_year_rank_ic:number|null;mean_brier_advantage_vs_logistic:number;years_better_brier_than_logistic:number;review_state:string;reasons:string[]};
export type ResearchReport={state:"DEVELOPMENT_ONLY_TRAINED";production_eligible:false;independent_validation:false;model_trained:true;horizon_sessions:number;years:number[];books:Record<Book,{source_rows:number;aggregate:Record<string,Metric>}>};
export const isBook=(v:unknown):v is Book=>BOOKS.includes(v as Book);
export const isTicker=(v:unknown):v is string=>typeof v==="string"&&/^[A-Z0-9.\-]{1,24}$/.test(v);
export const pct=(v:number|null|undefined,d=1)=>v==null||!Number.isFinite(v)?"—":(v*100).toFixed(d)+"%";
export const num=(v:number|null|undefined,d=0)=>v==null||!Number.isFinite(v)?"—":v.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d});
export const tierLabel=(v:Tier)=>v==="HIGH_CONVICTION"?"High conviction":v==="WATCH"?"Watch":"Abstain";
export const tierClass=(v:Tier)=>v==="HIGH_CONVICTION"?"positive":v==="WATCH"?"warning":"muted";
export const readable=(s:string)=>s.replaceAll("_"," ").toLowerCase().replace(/\b\w/g,x=>x.toUpperCase());
const object=(v:unknown): v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const finite=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v);
const probability=(v:unknown):v is number=>finite(v)&&v>=0&&v<=1;
const strings=(v:unknown):v is string[]=>Array.isArray(v)&&v.every(x=>typeof x==="string");
const string=(v:unknown):v is string=>typeof v==="string";
const stringMap=(v:unknown)=>object(v)&&Object.values(v).every(string);
const boolMap=(v:unknown)=>object(v)&&Object.values(v).every(x=>typeof x==="boolean");
const datesMap=(v:unknown)=>object(v)&&Object.values(v).every(x=>x===null||string(x));
const identity=(v:Record<string,unknown>)=>string(v.model_version)&&isBook(v.book)&&string(v.as_of_date);
const tickerIdentity=(v:Record<string,unknown>)=>identity(v)&&isTicker(v.ticker)&&probability(v.calibrated_prob)&&TIERS.includes(v.decision_tier as Tier);
const rankItem=(v:unknown)=>object(v)&&finite(v.rank)&&v.rank>=1&&isTicker(v.ticker)&&probability(v.calibrated_prob)&&probability(v.suggested_weight)&&TIERS.includes(v.decision_tier as Tier)&&(v.dm_phase===null||string(v.dm_phase))&&strings(v.veto_reasons);
const driver=(v:unknown)=>object(v)&&string(v.family)&&string(v.feature)&&finite(v.log_odds_contrib)&&finite(v.prob_impact_bps)&&string(v.narrative);
const severity=(v:unknown)=>["OK","WARN","CRITICAL"].includes(v as string);
const driftItem=(v:unknown)=>object(v)&&string(v.feature)&&finite(v.psi)&&probability(v.ks_stat)&&probability(v.ks_pvalue)&&probability(v.ref_null_rate)&&probability(v.live_null_rate)&&severity(v.severity);
export function validateResponse(op:Operation,v:unknown): boolean{
 if(!object(v))return false;
 switch(op){
 case "config":return ["legacy_configured","v4_configured","connected_allowed","operator_key_required"].every(k=>typeof v[k]==="boolean");
 case "health":return ["healthy","degraded","unhealthy"].includes(v.status as string)&&string(v.model_version)&&string(v.manifest_sha256)&&typeof v.db_connected==="boolean"&&datesMap(v.cache_as_of_date)&&boolMap(v.upstream_snapshots_validated)&&stringMap(v.book_deployment_policy)&&boolMap(v.macro_feeds_healthy)&&string(v.checked_at);
 case "rank":return identity(v)&&string(v.h07_regime_label)&&typeof v.risk_off_guard_active==="boolean"&&finite(v.universe_scored)&&finite(v.high_conviction_count)&&finite(v.latency_ms)&&Array.isArray(v.rankings)&&v.rankings.every(rankItem);
 case "predict":return tickerIdentity(v)&&finite(v.raw_meta_logit)&&probability(v.suggested_weight)&&probability(v.threshold_watch)&&probability(v.threshold_high_conviction)&&finite(v.latency_ms)&&Array.isArray(v.conformal_set)&&v.conformal_set.every(x=>x===0||x===1)&&strings(v.veto_reasons)&&object(v.engines)&&probability(v.engines.engine1_gbdt_prob)&&probability(v.engines.engine1_rank_pct)&&(v.engines.engine2_tcn_prob===null||probability(v.engines.engine2_tcn_prob))&&finite(v.engines.engine3_hyperedge_score)&&string(v.engines.h07_regime_label)&&probability(v.engines.h07_gross_scalar);
 case "explain":return tickerIdentity(v)&&probability(v.base_prior_prob)&&Array.isArray(v.top_5_positive_drivers)&&v.top_5_positive_drivers.every(driver)&&Array.isArray(v.top_3_risk_drivers)&&v.top_3_risk_drivers.every(driver)&&finite(v.completeness_residual)&&finite(v.latency_ms);
 case "drift":return identity(v)&&severity(v.overall_severity)&&finite(v.prediction_psi)&&string(v.auto_mitigation_action)&&Array.isArray(v.drifted_features)&&v.drifted_features.every(driftItem);
 case "v4-health":return v.status==="bundle_verified"&&v.mode==="SHADOW_ONLY"&&v.live===false&&string(v.run_id)&&string(v.note);
 case "v4-shadow":return v.mode==="SHADOW_ONLY"&&Array.isArray(v.results)&&v.results.every(x=>object(x)&&string(x.book)&&string(x.security_id)&&string(x.session)&&probability(x.probability_net_benchmark_outperformance)&&finite(x.expected_net_excess_return)&&finite(x.return_lower)&&finite(x.return_upper)&&x.return_lower<=x.return_upper&&["ABSTAIN","SHADOW_CANDIDATE"].includes(x.decision as string)&&string(x.reason)&&probability(x.shadow_weight)&&x.live_weight===0);
 }
}
export function parseResearch(v:unknown):ResearchReport{
 if(!object(v)||v.state!=="DEVELOPMENT_ONLY_TRAINED"||v.production_eligible!==false||v.independent_validation!==false||v.model_trained!==true||!finite(v.horizon_sessions)||!Array.isArray(v.years)||!v.years.every(x=>Number.isInteger(x))||!object(v.books))throw Error("Expected a completed FlowOS Phase 9 development report.");
 for(const book of BOOKS){
 const item=v.books[book];
 if(!object(item)||!finite(item.source_rows)||!object(item.aggregate)||Object.keys(item.aggregate).length===0)throw Error("Missing book metrics: "+book);
 for(const m of Object.values(item.aggregate)){
 if(!object(m)||!probability(m.mean_year_auc)||!probability(m.mean_year_brier)||!finite(m.mean_year_log_loss)||(m.mean_year_rank_ic!==null&&!finite(m.mean_year_rank_ic))||!finite(m.mean_brier_advantage_vs_logistic)||!finite(m.years_better_brier_than_logistic)||!string(m.review_state)||!strings(m.reasons))throw Error("Invalid candidate metrics.");
 }
 }
 return v as ResearchReport;
}
export function distribution(rows:RankItem[],bins=10){
 const counts=Array.from({length:bins},()=>0);
 for(const row of rows)if(probability(row.calibrated_prob))counts[Math.min(bins-1,Math.floor(row.calibrated_prob*bins))]++;
 return counts;
}
export function filterRankings(rows:RankItem[],query:string,tier:string,sort:"rank"|"probability"|"ticker"){
 const q=query.trim().toUpperCase();
 return rows.filter(x=>(!q||x.ticker.includes(q))&&(tier==="ALL"||x.decision_tier===tier)).sort((a,b)=>sort==="ticker"?a.ticker.localeCompare(b.ticker):sort==="probability"?b.calibrated_prob-a.calibrated_prob:a.rank-b.rank);
}
export function exportCsv(rows:RankItem[],source:Mode,date:string,book:Book){
 // Escape formula injection even if a backend later broadens allowed ticker syntax.
 const cell=(v:unknown)=>{let s=String(v??"");if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 return [["source","as_of_date","book","rank","ticker","probability","tier","model_weight","veto_reasons"],...rows.map(r=>[source,date,book,r.rank,r.ticker,r.calibrated_prob,r.decision_tier,r.suggested_weight,r.veto_reasons.join("; ")])].map(r=>r.map(cell).join(",")).join("\r\n");
}
export function isStale(date:string,now=new Date()){
 const start=Date.parse(date+"T00:00:00Z");return !Number.isFinite(start)||now.getTime()-start>4*86400000||start>now.getTime();
}

/** Empirical percentiles, interpolated over a copy of the returned scores.
 * This is a cross-sectional distribution, never a time-series estimate.
 */
export function probabilityQuantiles(rows:Pick<RankItem,"calibrated_prob">[], samples=41):{percentile:number;probability:number}[]{
 const values=rows.map(r=>r.calibrated_prob).filter(v=>Number.isFinite(v)&&v>=0&&v<=1).sort((a,b)=>a-b);
 if(!values.length)return [];
 const count=Math.max(2,Math.min(101,Math.trunc(Number.isFinite(samples)?samples:41)));
 return Array.from({length:count},(_,i)=>{
  const percentile=i/(count-1)*100,rank=i/(count-1)*(values.length-1),lo=Math.floor(rank),hi=Math.ceil(rank);
  return {percentile,probability:values[lo]+(values[hi]-values[lo])*(rank-lo)};
 });
}
