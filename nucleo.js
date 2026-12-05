// Regras sem tela. As mesmas validações são repetidas no PC ao importar.

function centavos(texto) {
    let limpo = String(texto).trim();
    if (limpo.includes(",")) {
        limpo = limpo.replace(/\./g, "").replace(",", ".");
    }
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(limpo)) {
        return null;
    }
    return Math.round(Number(limpo) * 100);
}

function dinheiro(valorCentavos) {
    return (valorCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// texto que acompanha a divisão por valor enquanto ela é digitada; campo vazio ou inválido conta como zero
function resumoDivisao(total, partes) {
    const soma = partes.reduce((a, b) => a + (b || 0), 0);
    const somado = "Soma: " + dinheiro(soma);
    if (!total) return somado + " · Informe o valor total";
    if (soma < total) return somado + " · Falta " + dinheiro(total - soma) + " para completar " + dinheiro(total);
    if (soma > total) return somado + " · Passou " + dinheiro(soma - total) + " de " + dinheiro(total);
    return somado + " · Divisão completa";
}

// devolve a mensagem do primeiro problema, ou null se estiver tudo certo
function problema(l) {
    if (!l.valorCentavos) return "Informe um valor maior que zero";
    if (!/^20\d\d-\d\d-\d\d$/.test(l.data)) return "Informe a data";
    if (!Number.isInteger(l.parcelas) || l.parcelas < 1 || l.parcelas > 120) return "Parcelas: de 1 a 120";
    if (l.pessoas.length === 0) return "Marque pelo menos uma pessoa";
    if (l.divisaoCentavos) {
        if (l.divisaoCentavos.some(parte => !parte)) return "Cada pessoa precisa de um valor maior que zero";
        const soma = l.divisaoCentavos.reduce((a, b) => a + b, 0);
        if (soma !== l.valorCentavos) {
            return "A divisão soma " + dinheiro(soma) + " e o total é " + dinheiro(l.valorCentavos);
        }
    }
    return null;
}

function arquivoDeLancamentos(lancamentos) {
    return JSON.stringify({ app: "financas", versao: 1, lancamentos }, null, 2);
}

function nomesDoArquivo(texto) {
    const dados = JSON.parse(texto.replace(/^﻿/, ""));
    if (dados.app !== "financas" || dados.versao !== 1 || !Array.isArray(dados.pessoas)
            || !dados.pessoas.every(nome => typeof nome === "string" && nome.trim())) {
        throw new Error("Não é um arquivo de pessoas");
    }
    return [...new Set(dados.pessoas.map(nome => nome.trim().toUpperCase()))];
}

if (typeof module !== "undefined") {
    module.exports = { centavos, dinheiro, resumoDivisao, problema,arquivoDeLancamentos, nomesDoArquivo };
}
