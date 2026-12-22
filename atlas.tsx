import {useEffect,useMemo,useRef,useState} from "react";
import {Activity,ArrowRight,Database,ShieldCheck,LockKeyhole,Network,Info} from "lucide-react";
import {distribution,pct,num,readable,probabilityQuantiles,type RankItem,type Rankings,type Health,type Config,type Mode,type Book} from "./model";

/** Snapshot-derived visualizations: never manufacture a time series. */
export function MiniDistribution({rows}:{rows:RankItem[]}){
 const counts=distribution(rows),max=Math.max(1,...counts);
 return <span className="mini-distribution" role="img" aria-label="Distribution of returned probability scores">{counts.map((n,i)=><i key={i} style={{height:Math.max(n/max*100,3)+"%"}}/>)}</span>;
}
export function MiniRatio({value,label}:{value:number;label:string}){
 return <span className="mini-ratio" role="img" aria-label={label+": "+pct(value)}><i style={{width:Math.max(0,Math.min(1,value))*100+"%"}}/></span>;
}

export function ProbabilityCurve({rows,theme}:{rows:RankItem[];theme:string}){
 const points=useMemo(()=>probabilityQuantiles(rows,41),[rows]);
 const canvas=useRef<HTMLCanvasElement>(null);
 const [active,setActive]=useState(50);
 const index=Math.round(active/100*Math.max(0,points.length-1));
 const score=points[index]?.probability;
 useEffect(()=>{
  const el=canvas.current;if(!el||!points.length)return;
  const paint=()=>{
   const w=el.clientWidth,h=el.clientHeight;if(w<20||h<20)return;
   const dpr=Math.min(window.devicePixelRatio||1,2);
   el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);
   const ctx=el.getContext("2d");if(!ctx)return;
   ctx.scale(dpr,dpr);
   const style=getComputedStyle(el),blue=style.getPropertyValue("--accent").trim()||"#096cba",muted=style.getPropertyValue("--muted").trim(),line=style.getPropertyValue("--line").trim();
   const pad={l:38,r:12,t:12,b:26},pw=w-pad.l-pad.r,ph=h-pad.t-pad.b;
   const x=(n:number)=>pad.l+n/100*pw,y=(v:number)=>pad.t+(1-v)*ph;
   ctx.font="11px Inter, Segoe UI, Arial, sans-serif";ctx.textBaseline="middle";ctx.lineWidth=1;
   ctx.fillStyle=muted;ctx.strokeStyle=line;ctx.textAlign="right";
   for(let i=0;i<=4;i++){const v=i/4;ctx.beginPath();ctx.moveTo(pad.l,y(v));ctx.lineTo(w-pad.r,y(v));ctx.stroke();ctx.fillText(Math.round(v*100)+"%",pad.l-7,y(v));}
   ctx.textAlign="center";for(const p of [0,25,50,75,100]){ctx.fillText(p+"%",x(p),h-9);}
   const path=()=>{ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(x(p.percentile),y(p.probability)):ctx.moveTo(x(p.percentile),y(p.probability)));};
   path();ctx.lineTo(x(100),y(0));ctx.lineTo(x(0),y(0));ctx.closePath();const gradient=ctx.createLinearGradient(0,pad.t,0,h-pad.b);gradient.addColorStop(0,theme==="light"?"rgba(36,95,199,.23)":"rgba(121,170,255,.22)");gradient.addColorStop(1,theme==="light"?"rgba(36,95,199,.035)":"rgba(121,170,255,.025)");ctx.fillStyle=gradient;ctx.fill();
   path();ctx.strokeStyle=blue;ctx.lineWidth=2.5;ctx.lineJoin="round";ctx.lineCap="round";ctx.stroke();
   const p=points[index];if(p){ctx.beginPath();ctx.strokeStyle=muted;ctx.lineWidth=1;ctx.setLineDash([4,4]);ctx.moveTo(x(p.percentile),pad.t);ctx.lineTo(x(p.percentile),y(0));ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.fillStyle=blue;ctx.arc(x(p.percentile),y(p.probability),4.5,0,Math.PI*2);ctx.fill();}
  };
  paint();const observer=new ResizeObserver(paint);observer.observe(el);return()=>observer.disconnect();
 },[points,index,theme]);
 if(!points.length)return <div className="empty"><Info size={24}/><h3>No probability scores</h3><p>The snapshot returned no securities.</p></div>;
 return <div className="curve-chart"><div className="curve-summary"><div><small>Median probability</small><strong>{pct(points[Math.floor(points.length/2)].probability,1)}</strong></div><div className="curve-spread"><div><small>10th percentile</small><b>{pct(points[Math.round((points.length-1)*.1)].probability,1)}</b></div><div><small>90th percentile</small><b>{pct(points[Math.round((points.length-1)*.9)].probability,1)}</b></div></div><div className="curve-selection"><span>Percentile {Math.round(points[index].percentile)}</span><b>{pct(score??0,1)}</b></div></div><canvas ref={canvas} className="probability-canvas" role="img" aria-label="Empirical calibrated probability by percentile of returned securities, not a time series" onPointerMove={e=>{if(e.pointerType==="touch")return;const r=e.currentTarget.getBoundingClientRect();setActive(Math.round(Math.max(0,Math.min(1,(e.clientX-r.left-38)/(r.width-50)))*100));}}/><div className="curve-control"><label htmlFor="atlas-percentile">Score percentile</label><input id="atlas-percentile" aria-label="Inspect score percentile" type="range" min={0} max={100} step={1} value={active} onChange={e=>setActive(Number(e.target.value))}/><span>{num(rows.length)} securities</span></div><p className="chart-foot">Cross-sectional percentile curve · not a historical return series</p></div>;
}

export function ModelReadiness({mode,book,data,health,config,stale,onSettings,onRisk}:{mode:Mode;book:Book;data:Rankings|null;health:Health|null;config:Config|null;stale:boolean;onSettings:()=>void;onRisk:()=>void}){
 const connected=mode==="connected";
 const snapshot=data?(stale?"Possibly stale":connected?"Loaded":"Illustrative"):"Unavailable";
 const verified=connected&&!!health?.upstream_snapshots_validated[book];
 const healthLabel=connected?(health?readable(health.status):"Unavailable"):"Demo";
 const api=connected?(config?.legacy_configured?"Configured":"Not configured"):"Not connected";
 return <section className="panel atlas-readiness"><div className="panel-heading"><div><h2>Model readiness</h2><p>Source health and research safeguards</p></div><span className="readiness-icon"><ShieldCheck size={18}/></span></div><div className="readiness-body"><div className="readiness-kpis"><div><small>Snapshot</small><strong>{snapshot}</strong></div><div><small>Live execution</small><strong>Disabled</strong></div></div><div className="readiness-list"><div><span><Network size={15}/>Serving API</span><b className={connected&&config?.legacy_configured?"text-teal":""}>{api}</b></div><div><span><Activity size={15}/>Model health</span><b className={connected&&health?.status==="healthy"?"text-teal":""}>{healthLabel}</b></div><div><span><Database size={15}/>Upstream validation</span><b className={verified?"text-teal":""}>{verified?"Verified":"Not verified"}</b></div><div><span><LockKeyhole size={15}/>Deployment policy</span><b>{readable(health?.book_deployment_policy[book]||"Not reported")}</b></div></div><div className="readiness-callout"><ShieldCheck size={18}/><div><strong>Research-only workspace</strong><p>{connected?"Backend results are not production certification.":"Illustrative data; connect your model to view real results."}</p></div></div><div className="readiness-actions"><button className="text-button" onClick={onRisk}>Diagnostics <ArrowRight size={14}/></button><button className="text-button" onClick={onSettings}>Connection <ArrowRight size={14}/></button></div></div></section>;
}
