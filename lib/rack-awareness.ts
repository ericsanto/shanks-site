import type {DocPage} from "./documentation";

// Proposta: dados ilustrativos de RTT para mostrar rack awareness com complete linkage.
export type RackSite = "aracaju" | "lagarto" | "us" | "eu";
export type RackNode = {id: string; site: RackSite; ip: string};
export type LinkageStep = {clusters: number[][]; matrix: number[][]; pair: [number, number] | null; height: number};
export type LinkageMerge = {members: number[]; left: number[]; right: number[]; height: number};

export const rackSites: {site: RackSite; label: string}[] = [
  {site: "aracaju", label: "Aracaju · Raspberry Pi"},
  {site: "lagarto", label: "Lagarto · notebooks"},
  {site: "us", label: "EC2 · EUA"},
  {site: "eu", label: "EC2 · Europa"},
];

export const rackNodes: RackNode[] = [
  ...[1, 2, 3, 4, 5, 6].map(i => ({id: `pi${i}`, site: "aracaju" as const, ip: `192.0.2.${10 + i}`})),
  {id: "nb1", site: "lagarto", ip: "192.0.2.21"},
  {id: "nb2", site: "lagarto", ip: "192.0.2.22"},
  {id: "ec2-us", site: "us", ip: "198.51.100.10"},
  {id: "ec2-eu", site: "eu", ip: "203.0.113.10"},
];

// RTTs determinísticos (ms). pi6–nb1 é propositalmente baixo: um único par próximo
// não basta para o complete linkage juntar duas cidades.
export const rackRtt: number[][] = (() => {
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const between = (a: number, b: number) => +(a + random() * (b - a)).toFixed(1);
  const n = rackNodes.length, rtt = Array.from({length: n}, () => Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = rackNodes[i].site, b = rackNodes[j].site, pair = [a, b].sort().join("+");
    let value: number;
    if (a === b) value = between(1, 2.8);
    else if (pair === "aracaju+lagarto") value = between(6, 9);
    else if (pair === "eu+us") value = between(85, 95);
    else if (pair.includes("us")) value = between(140, 170);
    else value = between(190, 220);
    rtt[i][j] = rtt[j][i] = value;
  }
  const pi6 = rackNodes.findIndex(n => n.id === "pi6"), nb1 = rackNodes.findIndex(n => n.id === "nb1");
  rtt[pi6][nb1] = rtt[nb1][pi6] = 4.1;
  return rtt;
})();

// Distância entre grupos no complete linkage: o MAIOR RTT entre seus membros.
export function completeDistance(a: number[], b: number[], rtt = rackRtt): number {
  let max = 0;
  for (const i of a) for (const j of b) max = Math.max(max, rtt[i][j]);
  return max;
}

// Executa o agrupamento completo, até restar um único grupo.
export function runCompleteLinkage(rtt = rackRtt): {steps: LinkageStep[]; merges: LinkageMerge[]} {
  let clusters = rtt.map((_, i) => [i]);
  const steps: LinkageStep[] = [], merges: LinkageMerge[] = [];
  for (;;) {
    const matrix = clusters.map(a => clusters.map(b => (a === b ? 0 : completeDistance(a, b, rtt))));
    let pair: [number, number] | null = null, height = Infinity;
    for (let i = 0; i < clusters.length; i++) for (let j = i + 1; j < clusters.length; j++) {
      if (matrix[i][j] < height) { height = matrix[i][j]; pair = [i, j]; }
    }
    steps.push({clusters: clusters.map(c => [...c]), matrix, pair, height: pair ? height : 0});
    if (!pair) break;
    const [i, j] = pair, left = clusters[i], right = clusters[j];
    merges.push({members: [...left, ...right], left, right, height});
    clusters = [...clusters.filter((_, k) => k !== i && k !== j), [...left, ...right]];
  }
  return {steps, merges};
}

// Ordem das folhas do dendrograma, obtida percorrendo a árvore a partir da raiz.
export function leafOrder(merges: LinkageMerge[]): number[] {
  const byKey = new Map(merges.map(m => [[...m.members].sort((a, b) => a - b).join(","), m]));
  const walk = (members: number[]): number[] => {
    if (members.length === 1) return members;
    const merge = byKey.get([...members].sort((a, b) => a - b).join(","))!;
    return [...walk(merge.left), ...walk(merge.right)];
  };
  return merges.length ? walk(merges[merges.length - 1].members) : rackNodes.map((_, i) => i);
}

export const rackAwarenessPage: DocPage = {
  slug: "rack-awareness",
  navTitle: "Rack awareness por RTT",
  title: "Racks pela latência, não pelo cabo.",
  group: "EM DESENVOLVIMENTO",
  summary: "Um recurso em desenvolvimento: medir o RTT entre os participantes e usar complete linkage para organizar a topologia de racks do Hadoop.",
  time: "6 min",
  tag: "EM DESENVOLVIMENTO · RACK AWARENESS",
  sections: [
    {id: "proposta", title: "Por que pensar em racks?", blocks: [
      {kind: "text", text: "O HDFS usa a topologia de racks para posicionar réplicas: por padrão, uma réplica fica perto de quem escreve e as outras vão para um rack diferente. O YARN também usa essa informação para preferir tarefas próximas dos dados."},
      {kind: "text", text: "Em um laboratório heterogêneo não existem racks físicos. Um Raspberry Pi em Aracaju, um notebook em Lagarto e uma VM na nuvem estão ligados por redes com latências muito diferentes. A ideia é usar o RTT medido entre os participantes para descobrir quais máquinas estão realmente próximas."},
      {kind: "callout", title: "Em desenvolvimento", text: "Este recurso ainda não está disponível na CLI do SHANKS. Quando estiver pronto, a criação dos racks será executada automaticamente assim que o cluster for iniciado. A página usa máquinas e RTTs ilustrativos."},
    ]},
    {id: "fluxo", title: "Veja o fluxo em quatro etapas", blocks: [
      {kind: "text", text: "Avance passo a passo ou deixe rodar. Mude o limiar de corte para ver como os racks mudam: com 5 ms, Aracaju e Lagarto ficam separados; com 10 ms, as duas cidades formam um único rack."},
      {kind: "rack"},
    ]},
    {id: "complete-linkage", title: "Por que complete linkage?", blocks: [
      {kind: "text", text: "O agrupamento hierárquico começa com cada máquina sozinha e junta, a cada passo, os dois grupos mais próximos. O que muda entre os métodos é como medir a distância entre dois grupos."},
      {kind: "table", headers: ["Método", "Distância entre grupos", "Efeito nos racks"], rows: [
        ["Single linkage", "Menor RTT entre os membros.", "Um único par próximo encadeia grupos distantes. Aqui, pi6–nb1 com 4,1 ms juntaria as duas cidades."],
        ["Average linkage", "Média dos RTTs entre os membros.", "Mais estável, mas ainda permite pares acima do limiar dentro do mesmo rack."],
        ["Complete linkage", "Maior RTT entre os membros.", "Garante que todo par de máquinas de um rack fique abaixo do limiar de corte."],
      ]},
      {kind: "callout", title: "A garantia que interessa", text: "Com complete linkage, cortar o dendrograma em 5 ms significa que qualquer par de máquinas do mesmo rack responde em menos de 5 ms. É uma definição simples de “estar no mesmo rack”."},
    ]},
    {id: "hadoop", title: "Como chegaria ao Hadoop", blocks: [
      {kind: "text", text: "A criação dos racks será executada automaticamente assim que o cluster for iniciado. Não haverá um comando separado: ao subir o laboratório, o SHANKS percorre as quatro etapas abaixo antes de liberar HDFS e YARN."},
      {kind: "steps", items: [
        {title: "Medir", text: "Cada participante mede o RTT até os demais, com várias amostras. A mediana reduz o efeito de picos momentâneos."},
        {title: "Agrupar", text: "O SHANKS executa o complete linkage sobre a matriz de RTT. Para dezenas de máquinas, o custo é pequeno."},
        {title: "Cortar", text: "Um limiar configurável define onde o dendrograma é cortado. Cada grupo resultante recebe um nome, como /rack-1."},
        {title: "Aplicar", text: "O mapeamento máquina → rack é entregue ao Hadoop por um topology script ou por um arquivo de tabela."},
      ]},
      {kind: "code", filename: "core-site.xml", language: "xml", code: "<!-- Opção com arquivo de tabela: uma linha por máquina, no formato \"host rack\". -->\n<property>\n  <name>net.topology.node.switch.mapping.impl</name>\n  <value>org.apache.hadoop.net.TableMapping</value>\n</property>\n<property>\n  <name>net.topology.table.file.name</name>\n  <value>/opt/shanks/topology.data</value>\n</property>"},
    ]},
    {id: "em-aberto", title: "Questões em aberto", blocks: [
      {kind: "list", items: [
        "Qual limiar padrão faz sentido para laboratórios domésticos, universitários e com nuvem?",
        "Com que frequência medir de novo, e como evitar que um pico de latência mude os racks?",
        "Um rack com uma única máquina reduz as opções de posicionamento das réplicas. Vale juntar grupos pequenos?",
        "Como reaplicar o mapeamento com segurança quando um participante entra ou sai do laboratório?",
      ]},
      {kind: "links", items: [
        {title: "Hadoop · Rack Awareness", description: "Como o Hadoop usa a topologia de racks.", href: "https://hadoop.apache.org/docs/r3.4.0/hadoop-project-dist/hadoop-common/RackAwareness.html"},
        {title: "Contribua com a proposta", description: "Discuta ideias, testes e melhorias com o projeto.", href: "/docs/contribuir"},
      ]},
    ]},
  ],
};
