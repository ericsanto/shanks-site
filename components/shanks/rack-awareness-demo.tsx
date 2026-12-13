"use client";
import {useEffect,useId,useMemo,useState} from "react";
import {Pause,Play,RotateCcw,SkipBack,SkipForward} from "lucide-react";
import {useI18n} from "./i18n-provider";
import {CodeBlock} from "./doc-widgets";
import {leafOrder,rackNodes,rackRtt,rackSites,runCompleteLinkage,type RackSite} from "@/lib/rack-awareness";

const siteColor:Record<RackSite,string>={aracaju:"#f0788c",lagarto:"#6fcfa6",us:"#e9b764",eu:"#8fa6f4"};
const phases=["MEDIR","AGRUPAR","CORTAR","APLICAR"] as const;
const MIN_T=1.5,MAX_T=250;
const toSlider=(t:number)=>Math.round(Math.log(t/MIN_T)/Math.log(MAX_T/MIN_T)*100);
const fromSlider=(v:number)=>{const t=MIN_T*Math.pow(MAX_T/MIN_T,v/100);return t<10?Math.round(t*2)/2:Math.round(t);};
const fmt=(v:number,locale:string)=>v.toLocaleString(locale==="pt"?"pt-BR":locale,{maximumFractionDigits:1});
const label=(c:number[])=>c.length===1?rackNodes[c[0]].id:`${rackNodes[c[0]].id}+${c.length-1}`;
const full=(c:number[])=>c.map(i=>rackNodes[i].id).join(", ");
const sortGroups=(groups:number[][])=>[...groups].map(g=>[...g].sort((a,b)=>a-b)).sort((a,b)=>a[0]-b[0]);
// Intensidade da célula: RTT baixo (próximo) mais forte, RTT alto mais apagado.
const heat=(v:number)=>{const x=1-Math.log(Math.max(v,1))/Math.log(MAX_T);return `rgba(240,120,140,${(0.06+x*0.7).toFixed(2)})`;};

const NODE_W=68,NODE_H=26,VIEW_W=520,VIEW_H=280;
type Box={x:number;y:number;w:number;h:number;name:string;members:number[]};
function layout(groups:number[][],boxAll:boolean,phase:number){
  const pos:Record<number,[number,number]>={};const boxes:Box[]=[];
  if(phase===0){
    const cx=VIEW_W/2,cy=VIEW_H/2-6;
    rackNodes.forEach((_,i)=>{const a=-Math.PI/2+i*2*Math.PI/rackNodes.length;pos[i]=[cx+Math.cos(a)*200-NODE_W/2,cy+Math.sin(a)*108-NODE_H/2];});
    return {pos,boxes};
  }
  const boxed=groups.filter(g=>boxAll||g.length>1),loose=groups.filter(g=>!boxAll&&g.length===1);
  let x=14,y=14,rowH=0,n=1;
  for(const g of boxed){
    const cols=Math.min(3,g.length),w=cols*(NODE_W+8)+16,h=Math.ceil(g.length/cols)*(NODE_H+8)+34;
    if(x+w>VIEW_W-14){x=14;y+=rowH+14;rowH=0;}
    boxes.push({x,y,w,h,name:`/rack-${n++}`,members:g});
    g.forEach((id,k)=>pos[id]=[x+12+(k%cols)*(NODE_W+8),y+28+Math.floor(k/cols)*(NODE_H+8)]);
    x+=w+14;rowH=Math.max(rowH,h);
  }
  const perRow=Math.floor((VIEW_W-28)/(NODE_W+10)),rows=Math.ceil(loose.length/perRow);
  const ly=VIEW_H-12-rows*(NODE_H+10);
  loose.forEach((g,k)=>pos[g[0]]=[14+(k%perRow)*(NODE_W+10),ly+Math.floor(k/perRow)*(NODE_H+10)]);
  return {pos,boxes,looseY:loose.length?ly:null};
}

export function RackAwarenessDemo(){
  const {locale,t}=useI18n();const id=useId();
  const {steps,merges}=useMemo(()=>runCompleteLinkage(),[]);
  const order=useMemo(()=>leafOrder(merges),[merges]);
  const [threshold,setThreshold]=useState(5),[step,setStep]=useState(0),[playing,setPlaying]=useState(false);
  const accepted=merges.filter(m=>m.height<threshold).length;
  const last=accepted+2;
  const phase=step===0?0:step<=accepted?1:step===accepted+1?2:3;
  const applied=phase===0?0:phase===1?step-1:accepted;
  const state=steps[applied];
  const groups=sortGroups(state.clusters);
  const final=phase>=2;
  const pair=phase===1||phase===2?state.pair:null;
  const pairMembers=new Set(pair?[...state.clusters[pair[0]],...state.clusters[pair[1]]]:[]);
  const {pos,boxes,looseY}=layout(groups,final,phase);
  const rackOf=new Map<number,string>();boxes.forEach(b=>b.members.forEach(m=>rackOf.set(m,b.name)));

  useEffect(()=>{if(!playing)return;if(step>=last){setPlaying(false);return;}const timer=setTimeout(()=>setStep(s=>s+1),step===0?2600:1700);return()=>clearTimeout(timer);},[playing,step,last]);
  const go=(s:number)=>{setPlaying(false);setStep(Math.max(0,Math.min(last,s)));};
  const phaseStart=[0,accepted?1:accepted+1,accepted+1,accepted+2];

  let message:string;
  if(phase===0)message=t("Cada máquina mede o RTT até as outras. A matriz começa com o RTT puro, e cada máquina é o seu próprio grupo.");
  else if(phase===1)message=t("Menor distância: {a} × {b} = {ms} ms, abaixo de {limit} ms. Os grupos se juntam.",{a:label(state.clusters[pair![0]]),b:label(state.clusters[pair![1]]),ms:fmt(state.height,locale),limit:fmt(threshold,locale)});
  else if(phase===2)message=state.pair?t("Menor distância restante: {ms} ms, acima do limiar de {limit} ms. O agrupamento para com {count} racks.",{ms:fmt(state.height,locale),limit:fmt(threshold,locale),count:groups.length}):t("Todas as máquinas cabem abaixo de {limit} ms: o laboratório inteiro vira um único rack.",{limit:fmt(threshold,locale)});
  else message=t("O mapeamento máquina → rack segue para o Hadoop. HDFS e YARN passam a tratar cada grupo como um rack.");
  const chained=phase===2&&threshold>4.1&&threshold<=completeGap();
  function completeGap(){const a=rackNodes.map((n,i)=>n.site==="aracaju"?i:-1).filter(i=>i>=0),b=rackNodes.map((n,i)=>n.site==="lagarto"?i:-1).filter(i=>i>=0);let m=0;for(const i of a)for(const j of b)m=Math.max(m,rackRtt[i][j]);return m;}

  // Dendrograma em escala logarítmica.
  const D_W=600,D_H=210,top=16,base=D_H-34,left=40,right=D_W-14;
  const LOW=0.75,yOf=(h:number)=>base-(Math.log(Math.max(h,LOW)/LOW)/Math.log(MAX_T/LOW))*(base-top);
  const leafX=new Map(order.map((leaf,i)=>[leaf,left+(i+0.5)*(right-left)/order.length]));
  const point=new Map<string,[number,number]>();
  rackNodes.forEach((_,i)=>point.set(String(i),[leafX.get(i)!,base]));
  const key=(m:number[])=>[...m].sort((a,b)=>a-b).join(",");
  const links=merges.map((m,k)=>{const a=point.get(key(m.left))!,b=point.get(key(m.right))!,y=yOf(m.height),x=(a[0]+b[0])/2;point.set(key(m.members),[x,y]);return {k,d:`M${a[0]},${a[1]}V${y}H${b[0]}V${b[1]}`,height:m.height};});
  const ticks=[1,2,5,10,20,50,100,200];
  const mapping=groups.flatMap(g=>g.map(i=>`${rackNodes[i].ip.padEnd(15)} ${rackOf.get(i)??"/default-rack"}   # ${rackNodes[i].id}`)).join("\n");

  return <div className="rack-demo">
    <div className="rack-phases" role="tablist" aria-label={t("Etapas do fluxo")}>{phases.map((p,i)=><button key={p} role="tab" aria-selected={phase===i} className={`${phase===i?"active":""} ${phase>i?"done":""}`} onClick={()=>go(phaseStart[i])}><span>0{i+1}</span>{t(p)}</button>)}</div>
    <div className="rack-toolbar">
      <div className="rack-controls">
        <button onClick={()=>{if(step>=last)setStep(0);setPlaying(!playing);}} className="rack-play" aria-label={playing?t("Pausar"):t("Rodar")}>{playing?<Pause size={15}/>:<Play size={15}/>}<span>{playing?t("Pausar"):t("Rodar")}</span></button>
        <button onClick={()=>go(step-1)} disabled={step===0} aria-label={t("Passo anterior")}><SkipBack size={15}/></button>
        <button onClick={()=>go(step+1)} disabled={step>=last} aria-label={t("Próximo passo")}><SkipForward size={15}/></button>
        <button onClick={()=>go(0)} aria-label={t("Reiniciar")}><RotateCcw size={15}/></button>
        <span className="rack-counter">{t("Passo {current} de {total}",{current:step+1,total:last+1})}</span>
      </div>
      <label className="rack-threshold" htmlFor={`${id}-t`}><span>{t("Limiar de corte")}</span><input id={`${id}-t`} type="range" min={0} max={100} value={toSlider(threshold)} onChange={e=>{const v=fromSlider(+e.target.value);setThreshold(v);setPlaying(false);setStep(merges.filter(m=>m.height<v).length+1);}}/><strong>{fmt(threshold,locale)} ms</strong></label>
    </div>
    <p className="rack-message" aria-live="polite"><span className="status-dot"/><span>{message}{chained&&<em> {t("Repare: pi6–nb1 tem só 4,1 ms, mas o maior RTT entre Aracaju e Lagarto passa do limiar. Por isso as cidades não se juntam.")}</em>}</span></p>
    <div className="rack-panels">
      <figure className="rack-topology">
        <figcaption>{t("TOPOLOGIA")}</figcaption>
        <div className="rack-svg-scroll"><svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-label={t("Máquinas do laboratório agrupadas em racks")}>
          {phase===0&&rackNodes.flatMap((_,i)=>rackNodes.map((_,j)=>{if(j<=i)return null;const a=pos[i],b=pos[j],v=rackRtt[i][j];return <line key={`${i}-${j}`} className="rack-ping" x1={a[0]+NODE_W/2} y1={a[1]+NODE_H/2} x2={b[0]+NODE_W/2} y2={b[1]+NODE_H/2} stroke={heat(v)} strokeWidth={v<10?2:1} style={{animationDelay:`${((i*7+j*3)%10)/10}s`}}/>;}))}
          {boxes.map(b=>{const hot=b.members.some(m=>pairMembers.has(m));return <g key={b.name} className={`rack-box ${hot?(phase===2?"rejected":"hot"):""}`}><rect x={b.x} y={b.y} width={b.w} height={b.h} rx={8}/><text x={b.x+12} y={b.y+17}>{b.name}</text></g>;})}
          {looseY!=null&&<text className="rack-loose-label" x={14} y={looseY-9}>{t("SEM RACK AINDA")}</text>}
          {rackNodes.map((n,i)=>{const [x,y]=pos[i];return <g key={n.id} className={`rack-node ${pairMembers.has(i)?(phase===2?"rejected":"hot"):""}`} style={{transform:`translate(${x}px,${y}px)`}}><rect width={NODE_W} height={NODE_H} rx={6} style={{stroke:siteColor[n.site]}}/><circle cx={10} cy={NODE_H/2} r={3.2} fill={siteColor[n.site]}/><text x={NODE_W/2+6} y={NODE_H/2+4}>{n.id}</text></g>;})}
        </svg></div>
        <ul className="rack-legend">{rackSites.map(s=><li key={s.site}><i style={{background:siteColor[s.site]}}/>{t(s.label)}</li>)}</ul>
      </figure>
      <figure className="rack-matrix">
        <figcaption>{t("MATRIZ DE DISTÂNCIAS · MS")}</figcaption>
        <div className="rack-matrix-scroll" tabIndex={0} role="region" aria-label={t("Matriz de distâncias entre grupos")}>
          <table><thead><tr><th/>{state.clusters.map((c,j)=><th key={j} scope="col" title={full(c)}>{label(c)}</th>)}</tr></thead>
            <tbody>{state.clusters.map((ci,i)=><tr key={i}><th scope="row" title={full(ci)}>{label(ci)}</th>{state.clusters.map((_,j)=>{const v=state.matrix[i][j];const best=pair&&((pair[0]===i&&pair[1]===j)||(pair[0]===j&&pair[1]===i));return <td key={j} className={i===j?"self":best?(phase===2?"rejected":"best"):v<threshold?"below":""} style={i===j?undefined:{background:heat(v)}}>{i===j?"·":fmt(v,locale)}</td>;})}</tr>)}</tbody></table>
        </div>
        <p>{t("Distância entre grupos = MAIOR RTT entre os seus membros. Passe o mouse no cabeçalho para ver o grupo.")}</p>
      </figure>
    </div>
    <figure className="rack-dendrogram">
      <figcaption>{t("DENDROGRAMA · ESCALA LOGARÍTMICA")}</figcaption>
      <div className="rack-svg-scroll wide"><svg viewBox={`0 0 ${D_W} ${D_H}`} role="img" aria-label={t("Dendrograma do complete linkage com a linha de corte")}>
        {ticks.map(v=><g key={v} className="rack-tick"><line x1={left} x2={right} y1={yOf(v)} y2={yOf(v)}/><text x={left-6} y={yOf(v)+3}>{v}</text></g>)}
        {links.map(l=><path key={l.k} d={l.d} className={l.k<applied?"merged":l.height>=threshold?"above":"pending"}/>)}
        <g className={`rack-cut ${phase>=2?"active":""}`}><line x1={left} x2={right} y1={yOf(threshold)} y2={yOf(threshold)}/><text x={right} y={yOf(threshold)-6}>{t("corte · {ms} ms",{ms:fmt(threshold,locale)})}</text></g>
        {order.map(i=>{const x=leafX.get(i)!;const n=rackNodes[i];return <g key={n.id} className="rack-leaf"><circle cx={x} cy={base} r={3.5} fill={siteColor[n.site]}/><text x={x} y={base+16}>{n.id}</text>{final&&<text className="rack-leaf-rack" x={x} y={base+28}>{rackOf.get(i)?.replace("/rack-","r")}</text>}</g>;})}
      </svg></div>
    </figure>
    {phase===3&&<div className="rack-output"><CodeBlock code={`# ${t("Gerado a partir do corte em {ms} ms",{ms:fmt(threshold,locale)})}\n${mapping}`} filename="topology.data" language="text" short/></div>}
    <p className="rack-footnote">{t("Em desenvolvimento · máquinas e RTTs ilustrativos · não representa uma medição real")}</p>
  </div>;
}
