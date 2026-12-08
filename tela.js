// aumentar a cada publicação, para conferir no celular qual versão está aberta
const VERSAO = 3;

const $ = id => document.getElementById(id);

// tudo fica gravado no aparelho, em três chaves
const ler = chave => JSON.parse(localStorage.getItem("financas." + chave) || "[]");
const gravar = (chave, valor) => localStorage.setItem("financas." + chave, JSON.stringify(valor));

let editando = null;

function elemento(tipo, texto, classe) {
    const novo = document.createElement(tipo);
    if (texto !== undefined) novo.textContent = texto;
    if (classe) novo.className = classe;
    return novo;
}

function botao(texto, acao) {
    const novo = elemento("button", texto);
    novo.type = "button";
    novo.onclick = acao;
    return novo;
}

function avisar(texto) {
    $("aviso").textContent = texto;
}

function abrirAba(nome) {
    for (const item of document.querySelectorAll("nav button")) {
        item.classList.toggle("selecionado", item.dataset.aba === nome);
        $(item.dataset.aba).hidden = item.dataset.aba !== nome;
    }
    avisar("");
}

function hoje() {
    const agora = new Date();
    return new Date(agora - agora.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function dataBr(data) {
    return data.split("-").reverse().join("/");
}

function descrever(l) {
    const cartao = elemento("div", undefined, "cartao");
    const tipo = l.natureza === "PAGAMENTO" ? "Pagamento " : "";
    cartao.append(elemento("strong", tipo + dinheiro(l.valorCentavos) + (l.parcelas > 1 ? " em " + l.parcelas + "x" : "")
        + (l.descricao ? " · " + l.descricao : "")));
    const pessoas = l.pessoas.map((nome, i) =>
        l.divisaoCentavos ? nome + " " + dinheiro(l.divisaoCentavos[i]) : nome);
    cartao.append(elemento("small", dataBr(l.data) + " · " + l.cartao + " · " + pessoas.join(", ")));
    return cartao;
}

function montarEscolha(marcadas = [], partes = []) {
    // um lançamento antigo pode citar quem já saiu da lista
    const nomes = [...new Set([...ler("pessoas"), ...marcadas])];
    const area = $("escolha-pessoas");
    area.replaceChildren();
    if (nomes.length === 0) {
        area.append(elemento("p", "Cadastre ou carregue as pessoas na aba Pessoas."));
    }
    for (const nome of nomes) {
        const linha = elemento("div", undefined, "pessoa");
        const rotulo = elemento("label", undefined, "marcar");
        const caixa = elemento("input");
        caixa.type = "checkbox";
        caixa.value = nome;
        caixa.checked = marcadas.includes(nome);
        rotulo.append(caixa, nome);
        const parte = elemento("input", undefined, "parte");
        parte.inputMode = "decimal";
        parte.placeholder = "0,00";
        const indice = marcadas.indexOf(nome);
        if (indice >= 0 && partes[indice]) parte.value = (partes[indice] / 100).toFixed(2).replace(".", ",");
        linha.append(rotulo, parte);
        area.append(linha);
        caixa.onchange = mostrarPartes;
        parte.oninput = mostrarResumo;
    }
    mostrarPartes();
}

function mostrarPartes() {
    for (const linha of document.querySelectorAll("#escolha-pessoas .pessoa")) {
        linha.querySelector(".parte").hidden =
            !$("por-valor").checked || !linha.querySelector("[type=checkbox]").checked;
    }
    mostrarResumo();
}

function mostrarResumo() {
    $("resumo-divisao").hidden = !$("por-valor").checked;
    const partes = [...document.querySelectorAll("#escolha-pessoas .parte")]
        .filter(parte => !parte.hidden)
        .map(parte => centavos(parte.value));
    $("resumo-divisao").textContent = resumoDivisao(centavos($("valor").value), partes);
}

function ajustarParcelas() {
    const pagamento = $("natureza").value === "PAGAMENTO";
    $("campo-parcelas").hidden = pagamento;
    if (pagamento) $("parcelas").value = 1;
}

function limparFormulario() {
    editando = null;
    $("formulario").reset();
    $("data").value = hoje();
    $("salvar").textContent = "Adicionar";
    $("cancelar").hidden = true;
    ajustarParcelas();
    montarEscolha();
}

function salvar(evento) {
    evento.preventDefault();
    const marcadas = [...document.querySelectorAll("#escolha-pessoas .pessoa")]
        .filter(linha => linha.querySelector("[type=checkbox]").checked);
    const lancamento = {
        codigo: editando || crypto.randomUUID(),
        natureza: $("natureza").value,
        valorCentavos: centavos($("valor").value),
        data: $("data").value,
        cartao: $("cartao").value,
        parcelas: Number($("parcelas").value),
        descricao: $("descricao").value.trim(),
        pessoas: marcadas.map(linha => linha.querySelector("[type=checkbox]").value)
    };
    if ($("por-valor").checked) {
        lancamento.divisaoCentavos = marcadas.map(linha => centavos(linha.querySelector(".parte").value));
    }
    const erro = problema(lancamento);
    if (erro) {
        avisar(erro);
        return;
    }
    const lista = ler("atual");
    const posicao = lista.findIndex(l => l.codigo === lancamento.codigo);
    if (posicao >= 0) lista[posicao] = lancamento;
    else lista.push(lancamento);
    gravar("atual", lista);

    const mensagem = editando ? "Alteração salva" : "Adicionado à lista atual";
    limparFormulario();
    mostrarAtual();
    avisar(mensagem);
}

function editar(l) {
    abrirAba("novo");
    editando = l.codigo;
    $("natureza").value = l.natureza;
    $("valor").value = (l.valorCentavos / 100).toFixed(2).replace(".", ",");
    $("data").value = l.data;
    $("cartao").value = l.cartao;
    $("parcelas").value = l.parcelas;
    $("descricao").value = l.descricao;
    $("por-valor").checked = Boolean(l.divisaoCentavos);
    $("salvar").textContent = "Salvar alteração";
    $("cancelar").hidden = false;
    $("campo-parcelas").hidden = l.natureza === "PAGAMENTO";
    montarEscolha(l.pessoas, l.divisaoCentavos);
}

function mostrarAtual() {
    const lista = ler("atual");
    $("contagem").textContent = lista.length;
    $("exportar").hidden = lista.length === 0;
    const area = $("lista-atual");
    area.replaceChildren();
    if (lista.length === 0) {
        area.append(elemento("p", "Nada para exportar."));
    }
    for (const l of lista) {
        const cartao = descrever(l);
        cartao.append(botao("Editar", () => editar(l)), botao("Apagar", () => {
            if (!confirm("Apagar este lançamento?")) return;
            gravar("atual", ler("atual").filter(item => item.codigo !== l.codigo));
            if (editando === l.codigo) limparFormulario();
            mostrarAtual();
        }));
        area.append(cartao);
    }
}

function baixar(conteudo, nome) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([conteudo], { type: "application/json" }));
    link.download = nome;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    avisar("Arquivo salvo em Downloads");
}

// abre a janela de compartilhar do celular; sem suporte, baixa o arquivo
async function enviar(lote) {
    const conteudo = arquivoDeLancamentos(lote.lancamentos);
    const nome = "lancamentos-" + lote.quando.replace(/\D/g, "").slice(0, 14);
    // o Android não compartilha .json; o conteúdo continua sendo JSON
    const arquivo = new File([conteudo], nome + ".txt", { type: "text/plain" });
    if (!navigator.canShare || !navigator.canShare({ files: [arquivo] })) {
        baixar(conteudo, nome + ".json");
        return;
    }
    try {
        await navigator.share({ files: [arquivo], title: nome });
        avisar("Arquivo compartilhado");
    } catch (erro) {
        if (erro.name === "AbortError") {
            avisar("Compartilhamento cancelado. O lote está em Exportadas.");
        } else if (erro.name === "NotAllowedError") {
            // o navegador só deixa compartilhar logo depois de um toque
            avisar("Não deu para abrir o compartilhar. Use \"Exportar de novo\" em Exportadas. (" + erro.message + ")");
        } else {
            baixar(conteudo, nome + ".json");
        }
    }
}

function exportar() {
    const lancamentos = ler("atual");
    if (lancamentos.length === 0 || !confirm("Exportar " + lancamentos.length + " lançamento(s)?")) return;
    const lote = { quando: new Date().toISOString(), lancamentos };
    // guarda a cópia antes de esvaziar a lista atual
    gravar("exportadas", [lote, ...ler("exportadas")]);
    gravar("atual", []);
    limparFormulario();
    mostrarAtual();
    mostrarExportadas();
    enviar(lote);
}

function mostrarExportadas() {
    const area = $("lista-exportadas");
    area.replaceChildren();
    const lotes = ler("exportadas");
    if (lotes.length === 0) {
        area.append(elemento("p", "Nenhuma exportação ainda."));
    }
    for (const lote of lotes) {
        const titulo = new Date(lote.quando).toLocaleString("pt-BR") + " · " + lote.lancamentos.length + " lançamento(s)";
        area.append(elemento("h3", titulo), botao("Exportar de novo", () => enviar(lote)));
        area.append(...lote.lancamentos.map(descrever));
    }
}

function mostrarPessoas() {
    const area = $("lista-pessoas");
    area.replaceChildren();
    for (const nome of ler("pessoas")) {
        const cartao = elemento("div", undefined, "cartao pessoa");
        cartao.append(elemento("span", nome), botao("Remover", () => {
            if (!confirm("Remover " + nome + " do celular?")) return;
            gravar("pessoas", ler("pessoas").filter(item => item !== nome));
            mostrarPessoas();
            limparFormulario();
        }));
        area.append(cartao);
    }
}

function adicionarPessoa() {
    const nome = $("nome-pessoa").value.trim().toUpperCase();
    if (!nome) return;
    if (ler("pessoas").includes(nome)) {
        avisar("Essa pessoa já está na lista");
        return;
    }
    gravar("pessoas", [...ler("pessoas"), nome]);
    $("nome-pessoa").value = "";
    mostrarPessoas();
    limparFormulario();
    avisar("Pessoa adicionada");
}

async function carregarPessoas() {
    const arquivo = $("arquivo-pessoas").files[0];
    if (!arquivo) return;
    try {
        const nomes = nomesDoArquivo(await arquivo.text());
        if (confirm("Substituir a lista pelas " + nomes.length + " pessoas do arquivo?")) {
            gravar("pessoas", nomes);
            mostrarPessoas();
            limparFormulario();
            avisar("Pessoas carregadas");
        }
    } catch (erro) {
        avisar("Não é um arquivo de pessoas");
    }
    $("arquivo-pessoas").value = "";
}

for (const item of document.querySelectorAll("nav button")) {
    item.onclick = () => abrirAba(item.dataset.aba);
}
$("formulario").onsubmit = salvar;
$("natureza").onchange = ajustarParcelas;
$("por-valor").onchange = mostrarPartes;
$("valor").oninput = mostrarResumo;
$("cancelar").onclick = limparFormulario;
$("exportar").onclick = exportar;
$("adicionar-pessoa").onclick = adicionarPessoa;
$("arquivo-pessoas").onchange = carregarPessoas;

limparFormulario();
mostrarAtual();
mostrarExportadas();
mostrarPessoas();

// pede ao navegador para não apagar os dados quando faltar espaço
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");

$("versao").textContent = "Versão " + VERSAO;
$("atualizar").onclick = async () => {
    if (navigator.serviceWorker) {
        const registro = await navigator.serviceWorker.getRegistration();
        if (registro) await registro.update().catch(() => {});
    }
    location.reload();
};
