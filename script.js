const STORAGE_KEY = "sistema_estoque_v1";

const dadosPadrao = {
  produtos: [
    { id: crypto.randomUUID(), sku: "SKU-101", nome: "Mouse Sem Fio", estoqueMinimo: 5, saldo: 12 },
    { id: crypto.randomUUID(), sku: "SKU-102", nome: "Cabo USB-C 2m", estoqueMinimo: 10, saldo: 4 }
  ],
  movimentacoes: []
};

let estado = carregarEstado();

function carregarEstado() {
  const bruto = localStorage.getItem(STORAGE_KEY);
  if (!bruto) return structuredClone(dadosPadrao);
  try {
    return JSON.parse(bruto);
  } catch {
    return structuredClone(dadosPadrao);
  }
}

function salvarEstado() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
}

function renderizar() {
  const select = document.getElementById("produtoSelect");
  select.innerHTML = estado.produtos.length
    ? estado.produtos
        .map(p => `<option value="${p.id}">${p.sku} — ${p.nome} (Saldo: ${p.saldo})</option>`)
        .join("")
    : `<option value="">Cadastre um produto primeiro</option>`;

  const tbodyProd = document.getElementById("tabelaProdutos");
  tbodyProd.innerHTML = estado.produtos.length
    ? estado.produtos
        .map(p => {
          const baixo = p.saldo <= p.estoqueMinimo;
          const badge = baixo
            ? `<span class="badge badge-baixo">Estoque baixo</span>`
            : `<span class="badge badge-ok">Normal</span>`;
          return `
            <tr>
              <td>${p.sku}</td>
              <td>${p.nome}</td>
              <td><strong>${p.saldo}</strong></td>
              <td>${p.estoqueMinimo}</td>
              <td>${badge}</td>
            </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="5">Nenhum produto cadastrado.</td></tr>`;

  const tbodyMov = document.getElementById("tabelaMov");
  const lista = [...estado.movimentacoes].reverse();
  tbodyMov.innerHTML = lista.length
    ? lista
        .map(m => {
          const prod = estado.produtos.find(p => p.id === m.produtoId);
          const nomeProd = prod ? `${prod.sku} — ${prod.nome}` : "Produto removido";
          return `
            <tr>
              <td>${new Date(m.data).toLocaleString("pt-BR")}</td>
              <td>${nomeProd}</td>
              <td class="tipo-${m.tipo}">${m.tipo === "ENTRADA" ? "ENTRADA" : "SAÍDA"}</td>
              <td>${m.quantidade}</td>
              <td>${m.obs || "-"}</td>
            </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="5">Nenhuma movimentação registrada ainda.</td></tr>`;
}

document.getElementById("formProduto").addEventListener("submit", (e) => {
  e.preventDefault();
  const sku = document.getElementById("sku").value.trim().toUpperCase();
  const nome = document.getElementById("nome").value.trim();
  const estoqueMinimo = Number(document.getElementById("minimo").value);
  const msg = document.getElementById("msgProduto");

  if (estado.produtos.some(p => p.sku.toUpperCase() === sku)) {
    msg.style.color = "#ef4444";
    msg.textContent = "Já existe um produto com esse SKU.";
    return;
  }

  estado.produtos.push({
    id: crypto.randomUUID(),
    sku,
    nome,
    estoqueMinimo,
    saldo: 0
  });

  salvarEstado();
  renderizar();
  e.target.reset();
  document.getElementById("minimo").value = 5;
  msg.style.color = "#22c55e";
  msg.textContent = "Produto cadastrado com sucesso!";
});

document.getElementById("formMov").addEventListener("submit", (e) => {
  e.preventDefault();
  const produtoId = document.getElementById("produtoSelect").value;
  const tipo = document.getElementById("tipoMov").value;
  const quantidade = Number(document.getElementById("qtdMov").value);
  const obs = document.getElementById("obsMov").value.trim();
  const msg = document.getElementById("msgMov");

  const produto = estado.produtos.find(p => p.id === produtoId);
  if (!produto) {
    msg.style.color = "#ef4444";
    msg.textContent = "Selecione um produto válido.";
    return;
  }

  if (quantidade <= 0) {
    msg.style.color = "#ef4444";
    msg.textContent = "A quantidade deve ser maior que zero.";
    return;
  }

  if (tipo === "SAIDA" && produto.saldo < quantidade) {
    msg.style.color = "#ef4444";
    msg.textContent = `Saldo insuficiente! Saldo atual: ${produto.saldo}.`;
    return;
  }

  produto.saldo = tipo === "ENTRADA"
    ? produto.saldo + quantidade
    : produto.saldo - quantidade;

  estado.movimentacoes.push({
    id: crypto.randomUUID(),
    produtoId,
    tipo,
    quantidade,
    obs,
    data: new Date().toISOString()
  });

  salvarEstado();
  renderizar();
  document.getElementById("qtdMov").value = 1;
  document.getElementById("obsMov").value = "";
  msg.style.color = "#22c55e";
  msg.textContent = `${tipo === "ENTRADA" ? "Entrada" : "Saída"} registrada! Novo saldo: ${produto.saldo}.`;
});

function limparDados() {
  if (!confirm("Deseja restaurar os dados iniciais e apagar o histórico?")) return;
  estado = structuredClone(dadosPadrao);
  salvarEstado();
  renderizar();
}

document.getElementById("btnResetar").addEventListener("click", limparDados);

renderizar();