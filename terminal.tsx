import {useEffect,useMemo,useRef,useState,type ReactNode} from "react";
import {ArrowDown,ArrowRight,ArrowUp,Command,GitCompareArrows,Search,X,ScanLine,ShieldCheck} from "lucide-react";
import {BOOK_NAMES,num,pct,tierClass,tierLabel,type Book,type Mode,type RankItem} from "./model";

export type DeskCommand = {id:string;label:string;detail:string;icon:ReactNode;run:()=>void};
function Modal({label,onClose,children,className=""}:{label:string;onClose:()=>void;children:ReactNode;className?:string}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const d=ref.current;d?.showModal();return()=>{if(d?.open)d.close();};},[]);
 return <dialog ref={ref} className={"desk-dialog "+className} aria-label={label} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}}><div className="desk-dialog-body">{children}</div></dialog>;
}
export function CommandPalette({commands,rows,book,mode,onInspect,onSearch,onClose}:{commands:DeskCommand[];rows:RankItem[];book:Book;mode:Mode;onInspect:(r:RankItem)=>void;onSearch:(q:string)=>void;onClose:()=>void}){
 const [query,setQuery]=useState(""),[index,setIndex]=useState(0);
 const items=useMemo(()=>{
  const q=query.trim().toLowerCase();
  const nav=commands.filter(c=>(c.label+" "+c.detail).toLowerCase().includes(q));
  const securities=q?rows.filter(r=>r.ticker.toLowerCase().includes(q)).slice(0,7):[];
  return [...nav,...securities.map(r=>({id:"ticker:"+r.ticker,label:r.ticker,detail:BOOK_NAMES[book]+" · "+pct(r.calibrated_prob)+" · "+(mode==="demo"?"Example":"Snapshot"),icon:<ScanLine size={17}/>,run:()=>onInspect(r)})),...(q?[{id:"search",label:"Search signals for "+query.trim(),detail:"Open signal explorer",icon:<Search size={17}/>,run:()=>onSearch(query.trim())}]:[])];
 },[query,commands,rows,book,mode,onInspect,onSearch]);
 const active=Math.min(index,Math.max(0,items.length-1));
 const list=useRef<HTMLDivElement>(null);
 useEffect(()=>{list.current?.querySelector('[data-active="true"]')?.scrollIntoView({block:"nearest"});},[active]);
 const run=(cmd:DeskCommand)=>{onClose();cmd.run();};
 return <Modal label="Quick search" onClose={onClose} className="command-dialog">
  <div className="command-search"><Search size={22}/><input autoFocus value={query} onChange={e=>{setQuery(e.target.value);setIndex(0);}} aria-label="Search pages and securities" placeholder="Search pages, actions, securities…" onKeyDown={e=>{if(e.key==="ArrowDown"){e.preventDefault();setIndex((active+1)%Math.max(1,items.length));}if(e.key==="ArrowUp"){e.preventDefault();setIndex((active-1+Math.max(1,items.length))%Math.max(1,items.length));}if(e.key==="Enter"&&items[active]){e.preventDefault();run(items[active]);}}}/><button className="escape-key" onClick={onClose} aria-label="Close quick search">Esc</button></div>
  <div className="command-results" ref={list}><div className="command-caption">{query?"Search results":"Workspace navigation"}</div>{items.map((cmd,i)=><button key={cmd.id} data-active={i===active} className="command-item" onMouseEnter={()=>setIndex(i)} onClick={()=>run(cmd)}><span className="command-icon">{cmd.icon}</span><span><strong>{cmd.label}</strong><small>{cmd.detail}</small></span><ArrowRight size={16}/></button>)}{!items.length&&<p className="command-empty">No matches in this snapshot.</p>}</div>
  <div className="command-footer"><span><ArrowUp size={12}/><ArrowDown size={12}/> Navigate</span><span><kbd>Enter</kbd> Open</span><span><Command size={12}/> K / Ctrl K</span></div>
 </Modal>;
}
export function ComparisonTray({rows,onOpen,onRemove,onClear}:{rows:RankItem[];onOpen:()=>void;onRemove:(ticker:string)=>void;onClear:()=>void}){
 if(!rows.length)return null;
 return <aside className="compare-tray" aria-label="Selected securities"><span className="compare-tray-icon"><GitCompareArrows size={21}/></span><div className="compare-tray-label"><strong>Compare securities</strong><small>{rows.length} of 4 selected</small></div><div className="compare-chips">{rows.map(r=><button key={r.ticker} onClick={()=>onRemove(r.ticker)} title={"Remove "+r.ticker} aria-label={"Remove "+r.ticker+" from comparison"}>{r.ticker}<X size={12}/></button>)}</div><button className="btn primary" disabled={rows.length<2} onClick={onOpen}>Compare {rows.length}<ArrowRight size={15}/></button><button className="icon-btn" aria-label="Clear comparison" onClick={onClear}><X size={18}/></button></aside>;
}
export function ComparisonDialog({rows,book,mode,date,onClose,onInspect}:{rows:RankItem[];book:Book;mode:Mode;date:string;onClose:()=>void;onInspect:(r:RankItem)=>void}){
 return <Modal label="Security comparison" className="comparison-dialog" onClose={onClose}>
  <header className="comparison-heading"><span className="command-icon"><GitCompareArrows size={23}/></span><div><h2>Security comparison</h2><p>{BOOK_NAMES[book]} · {date} · {mode==="demo"?"Synthetic demo":"Backend snapshot"}</p></div><button className="icon-btn" onClick={onClose} aria-label="Close comparison"><X size={22}/></button></header>
  <div className="comparison-grid" style={{gridTemplateColumns:"repeat("+rows.length+",minmax(155px,1fr))"}}>{rows.map(r=><article key={r.ticker} className="comparison-card"><div className="comparison-security"><span className="ticker-icon">{r.ticker.replace(/^D-/,"").slice(0,2)}</span><div><h3>{r.ticker}</h3><small>Rank #{num(r.rank)}</small></div></div><small>Calibrated probability</small><strong className="comparison-score">{pct(r.calibrated_prob,2)}</strong><div className="compare-meter"><i style={{width:100*r.calibrated_prob+"%"}}/></div><span className={"badge "+tierClass(r.decision_tier)}><i/>{tierLabel(r.decision_tier)}</span><dl><div><dt>Shadow weight</dt><dd>{pct(r.suggested_weight,2)}</dd></div><div><dt>DM phase</dt><dd>{r.dm_phase||"—"}</dd></div><div><dt>Veto reasons</dt><dd>{num(r.veto_reasons.length)}</dd></div></dl>{r.veto_reasons.length>0&&<ul className="comparison-vetoes">{r.veto_reasons.map((v,i)=><li key={i}>{v}</li>)}</ul>}<button className="btn full" onClick={()=>{onClose();onInspect(r);}}>Inspect security <ArrowRight size={14}/></button></article>)}</div>
  <div className="comparison-note"><ShieldCheck size={18}/><span>Comparison uses the same selected snapshot. Model probabilities and shadow weights are research outputs, not live allocations.</span></div>
 </Modal>;
}
