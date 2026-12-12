document.documentElement.classList.add("js");

// Menu mobile
const menuBtn = document.querySelector(".menu-btn");
const menu = document.querySelector("#menu");

function alternarMenu(abrir) {
  menu.classList.toggle("aberto", abrir);
  menuBtn.setAttribute("aria-expanded", String(abrir));
  menuBtn.textContent = abrir ? "Fechar" : "Menu";
}

menuBtn.addEventListener("click", () => alternarMenu(!menu.classList.contains("aberto")));
menu.addEventListener("click", (e) => e.target.closest("a") && alternarMenu(false));
document.addEventListener("keydown", (e) => e.key === "Escape" && alternarMenu(false));

// Gráfico do hero (dados ilustrativos)
const ativos = [
  { codigo: "PETR4", nome: "Petrobras", preco: 38.42, var: { "1D": 1.24, "1S": 3.1, "1M": 6.8 } },
  { codigo: "VALE3", nome: "Vale", preco: 61.07, var: { "1D": -0.62, "1S": 1.4, "1M": -3.2 } },
  { codigo: "IVVB11", nome: "ETF S&P 500", preco: 389.5, var: { "1D": 0.38, "1S": -0.9, "1M": 2.5 } },
  { codigo: "BTC", nome: "Bitcoin", preco: 352180, var: { "1D": 2.91, "1S": -4.3, "1M": 11.6 } },
];

const lista = document.querySelector(".ativos");
const svg = document.querySelector("#chart");
const linha = svg.querySelector(".chart__linha");
const area = svg.querySelector(".chart__area");
const cursor = svg.querySelector(".chart__cursor");
const saida = document.querySelector("#preco");
const variacao = document.querySelector("#variacao");

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const porcento = (v) => `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(2).replace(".", ",")}%`;
const classe = (v) => (v >= 0 ? "alta" : "baixa");

let selecionado = 0;
let periodo = "1D";
let serie = [];

// Série repetível: o mesmo ativo e período geram sempre o mesmo desenho
function gerarSerie({ preco, var: variacoes }, indice) {
  const fim = preco;
  const inicio = fim / (1 + variacoes[periodo] / 100);
  const semente = indice * 7 + periodo.charCodeAt(1);
  const total = 48;

  return Array.from({ length: total }, (_, i) => {
    const t = i / (total - 1);
    const ruido = Math.sin(i * 0.7 + semente) + Math.sin(i * 1.9 + semente * 2) * 0.5;
    return inicio + (fim - inicio) * t + ruido * Math.sin(Math.PI * t) * Math.abs(fim - inicio) * 0.3;
  });
}

function mostrarValor(valor) {
  saida.value = moeda.format(valor);
}

function desenhar() {
  const ativo = ativos[selecionado];
  serie = gerarSerie(ativo, selecionado);

  const min = Math.min(...serie);
  const amplitude = Math.max(...serie) - min || 1;
  const pontos = serie.map((v, i) => `${(i / (serie.length - 1)) * 800},${280 - ((v - min) / amplitude) * 260}`);

  linha.setAttribute("d", `M${pontos.join("L")}`);
  area.setAttribute("d", `M${pontos.join("L")}L800,300L0,300Z`);
  linha.animate([{ strokeDasharray: "0 1" }, { strokeDasharray: "1 0" }], {
    duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 600,
    easing: "ease-out",
  });

  mostrarValor(ativo.preco);
  variacao.textContent = porcento(ativo.var[periodo]);
  variacao.className = classe(ativo.var[periodo]);

  lista.querySelectorAll("button").forEach((botao, i) => {
    const v = ativos[i].var[periodo];
    botao.setAttribute("aria-pressed", String(i === selecionado));
    botao.lastElementChild.textContent = porcento(v);
    botao.lastElementChild.className = classe(v);
  });
}

ativos.forEach((ativo, i) => {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.innerHTML = `<b>${ativo.codigo}</b><span>${moeda.format(ativo.preco)}</span><small>${ativo.nome}</small><span></span>`;
  botao.addEventListener("click", () => {
    selecionado = i;
    desenhar();
  });
  lista.append(botao);
});

document.querySelector(".periodos").addEventListener("click", (e) => {
  const botao = e.target.closest("[data-periodo]");
  if (!botao) return;
  periodo = botao.dataset.periodo;
  botao.parentElement.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === botao)));
  desenhar();
});

function inspecionar(e) {
  const caixa = svg.getBoundingClientRect();
  const posicao = Math.min(Math.max((e.clientX - caixa.left) / caixa.width, 0), 1);
  const i = Math.round(posicao * (serie.length - 1));
  const x = (i / (serie.length - 1)) * 800;

  cursor.setAttribute("x1", x);
  cursor.setAttribute("x2", x);
  cursor.style.opacity = 0.6;
  mostrarValor(serie[i]);
}

svg.addEventListener("pointermove", inspecionar);
svg.addEventListener("pointerdown", inspecionar);
svg.addEventListener("pointerleave", () => {
  cursor.style.opacity = 0;
  mostrarValor(ativos[selecionado].preco);
});

desenhar();

// Lista de espera (sem back-end por enquanto)
document.querySelector(".espera").addEventListener("submit", (e) => {
  e.preventDefault();
  document.querySelector(".retorno").textContent = "E-mail válido. Esta é uma demonstração, então nada foi enviado.";
  e.target.reset();
});
