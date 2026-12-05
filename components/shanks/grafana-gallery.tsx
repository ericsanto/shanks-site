"use client";
import {useI18n} from "./i18n-provider";

import {useId, useRef, useState, type KeyboardEvent} from "react";
import {Activity, ArrowUpRight, BookOpen, Cpu, Layers3, MemoryStick, Network} from "lucide-react";


export function GrafanaGallery({compact = false}: {compact?: boolean}) {
  const {t}=useI18n();
const dashboards = [
  {
    label: t("Rede"), icon: Network, title: "Receive Throughput", metric: t("TRÁFEGO RECEBIDO · MiB/s"),
    image: "/images/grafana/terasort-5gb-rede.jpg", width: 2048, height: 541,
    alt: t("Painel real do Grafana com o tráfego recebido pelos nós do SHANKS em áreas empilhadas durante o TeraSort de 5 GB."),
    description: t("Veja como o tráfego recebido pela interface ZeroTier muda durante o processamento. Cada faixa corresponde a um nó; o topo da área empilhada representa o agregado."),
    reading: t("Relacione os picos com as etapas do job. O tráfego inclui comunicação do HDFS e do processamento; os contadores do job ajudam a identificar a parcela de shuffle."),
  },
  {
    label: "CPU", icon: Cpu, title: "Host CPU Usage", metric: t("UTILIZAÇÃO DO HOST · %"),
    image: "/images/grafana/terasort-5gb-cpu.jpg", width: 2048, height: 603,
    alt: t("Painel real do Grafana comparando a utilização de CPU dos hosts do SHANKS ao longo do TeraSort de 5 GB."),
    description: t("Compare a utilização de CPU de cada máquina no mesmo intervalo. As curvas permitem observar quais hosts estiveram mais ativos e quando a carga diminuiu."),
    reading: t("O painel inclui serviços e outros processos do host. Compare os picos com a execução no YARN antes de atribuir todo o consumo ao job."),
  },
  {
    label: t("Memória"), icon: MemoryStick, title: "Host Memory Utilization", metric: t("RAM POR HOST · %"),
    image: "/images/grafana/terasort-5gb-memoria.jpg", width: 2048, height: 465,
    alt: t("Painel real do Grafana com a utilização percentual de memória de cada host do SHANKS durante o TeraSort de 5 GB."),
    description: t("Observe a memória usada como proporção da capacidade de cada host. A escala percentual ajuda a comparar máquinas com quantidades diferentes de RAM."),
    reading: t("Memória usada pelo host e memória reservada pelo YARN medem coisas diferentes. Investigue também memória disponível, swap e logs ao avaliar pressão de RAM."),
  },
  {
    label: t("Recursos YARN"), icon: Layers3, title: "Allocated Vcores", metric: t("RECURSOS ALOCADOS · VCORES"),
    image: "/images/grafana/terasort-5gb-yarn.jpg", width: 1473, height: 457,
    alt: t("Painel real do Grafana com gauges de vcores alocados pelo YARN aos nós do SHANKS durante o TeraSort de 5 GB."),
    description: t("Veja os vcores atribuídos aos contêineres em cada nó no instante da captura. O painel mostra como o YARN distribui os recursos de execução."),
    reading: t("Vcores são unidades de agendamento, não uma medida de CPU física ocupada. As cores dos gauges dependem dos limiares definidos no dashboard."),
  },
];

  const [active, setActive] = useState(0);
  const prefix = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const dashboard = dashboards[active];

  function selectWithKeyboard(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number;
    if (event.key === "ArrowRight") next = (index + 1) % dashboards.length;
    else if (event.key === "ArrowLeft") next = (index + dashboards.length - 1) % dashboards.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = dashboards.length - 1;
    else return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  return <div className={"grafana-gallery" + (compact ? " compact" : "")}>
    <div className="grafana-tabs" role="tablist" aria-label={t("Exemplos de painéis do Grafana")}>
      {dashboards.map((item, index) => <button
        key={item.label} ref={node => {tabs.current[index] = node;}}
        id={prefix + "-tab-" + index} role="tab" aria-selected={active === index}
        aria-controls={prefix + "-panel"} tabIndex={active === index ? 0 : -1}
        className={active === index ? "active" : ""}
        onClick={() => setActive(index)} onKeyDown={event => selectWithKeyboard(event, index)}
      ><item.icon size={16}/><span>{item.label}</span><small>{"0" + (index + 1)}</small></button>)}
    </div>
    <div id={prefix + "-panel"} role="tabpanel" aria-labelledby={prefix + "-tab-" + active}>
      <div className="grafana-toolbar"><span><Activity size={15}/> GRAFANA <i/> {dashboard.title}</span><a href={dashboard.image} target="_blank" rel="noreferrer" aria-label={t("Abrir captura original: ") + dashboard.title}>{t("Abrir captura")} <ArrowUpRight size={14}/></a></div>
      <div className="grafana-image-scroll" tabIndex={0} role="region" aria-label={t("Captura do painel ") + dashboard.title + t("; role horizontalmente em telas pequenas")}>
        <img key={dashboard.image} src={dashboard.image} alt={dashboard.alt} width={dashboard.width} height={dashboard.height} loading="lazy" decoding="async"/>
      </div>
      <p className="grafana-mobile-hint">{t("Deslize o gráfico para explorar ou abra a captura original.")}</p>
      <div className="grafana-details"><div><span className="grafana-metric">{dashboard.metric}</span><h3>{dashboard.title}</h3><p>{dashboard.description}</p></div><aside><BookOpen size={17}/><div><strong>{t("Como ler este painel")}</strong><p>{dashboard.reading}</p></div></aside></div>
    </div>
    <div className="grafana-source"><span><span className="grafana-source-dot"/>  {t("CAPTURA REAL DO LABORATÓRIO")}</span><span>{t("TeraSort · 5 GB · registro histórico")}</span></div>
    <p className="grafana-source-note">{t("Fonte: relatório experimental do SHANKS. As imagens registram uma execução passada e não exibem métricas em tempo real.")}</p>
  </div>;
}
