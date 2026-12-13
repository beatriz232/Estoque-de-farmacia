/*
 * nav.js — carregado em todas as páginas (base.html).
 * Funções globais de formatação, segurança, notificações e diálogos,
 * além do menu lateral e do contador de alertas.
 */

/* ===================== Formatação ===================== */

/**
 * Formata "AAAA-MM-DD" como "DD/MM/AAAA" sem usar new Date().
 * new Date("2026-05-10") é interpretado como UTC e, no fuso do Brasil,
 * vira 09/05 — por isso a string é separada manualmente.
 */
function formatarData(dataISO) {
    if (!dataISO) return '';
    const [ano, mes, dia] = String(dataISO).slice(0, 10).split('-');
    return `${dia}/${mes}/${ano}`;
}

/** Formata "AAAA-MM-DDTHH:MM:SS" (horário local do servidor) como "DD/MM/AAAA HH:MM". */
function formatarDataHora(dataHoraISO) {
    if (!dataHoraISO) return '';
    const [data, hora = ''] = String(dataHoraISO).split('T');
    return `${formatarData(data)} ${hora.slice(0, 5)}`.trim();
}

const _formatoMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function formatarMoeda(valor) {
    return _formatoMoeda.format(Number(valor) || 0);
}

/** Data de hoje no fuso local, no formato "AAAA-MM-DD". */
function hojeISO() {
    const d = new Date();
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${mes}-${dia}`;
}

/** Dias entre hoje e uma data "AAAA-MM-DD" (negativo se já passou). */
function diasAte(dataISO) {
    const [ano, mes, dia] = String(dataISO).slice(0, 10).split('-').map(Number);
    const alvo = Date.UTC(ano, mes - 1, dia);
    const [ah, mh, dh] = hojeISO().split('-').map(Number);
    const hoje = Date.UTC(ah, mh - 1, dh);
    return Math.round((alvo - hoje) / 86400000);
}

/* ===================== Segurança ===================== */

/** Escapa texto antes de inseri-lo com innerHTML (evita XSS). */
function escapeHTML(valor) {
    if (valor === null || valor === undefined) return '';
    return String(valor)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/* ===================== Etiquetas ===================== */

/** Etiqueta de prazo: vermelho até 7 dias, laranja acima disso. */
function etiquetaPrazo(dias) {
    let texto;
    if (dias < 0) texto = 'Vencido';
    else if (dias === 0) texto = 'Vence hoje';
    else if (dias === 1) texto = '1 dia';
    else texto = `${dias} dias`;
    const classe = dias <= 7 ? 'etiqueta-perigo' : 'etiqueta-aviso';
    return `<span class="etiqueta ${classe}">${escapeHTML(texto)}</span>`;
}

/* ===================== Requisições ===================== */

/**
 * fetch com tratamento padrão: envia JSON (opção `json`), redireciona ao login
 * se a sessão expirou (401) e lança Error com a mensagem da API quando falha.
 */
async function requisitar(url, opcoes = {}) {
    const { json, ...resto } = opcoes;
    const config = { ...resto, headers: { Accept: 'application/json', ...(resto.headers || {}) } };
    if (json !== undefined) {
        config.method = config.method || 'POST';
        config.headers['Content-Type'] = 'application/json';
        config.body = JSON.stringify(json);
    }

    let resposta;
    try {
        resposta = await fetch(url, config);
    } catch {
        throw new Error('Falha de comunicação com o servidor. Verifique sua conexão.');
    }

    if (resposta.status === 401) {
        window.location.href = '/login';
        throw new Error('Sua sessão expirou. Faça login novamente.');
    }

    let dados = null;
    try {
        dados = await resposta.json();
    } catch {
        dados = null;
    }

    if (!resposta.ok) {
        throw new Error((dados && dados.erro) || `Erro inesperado (código ${resposta.status}).`);
    }
    return dados;
}

/* ===================== Notificações (toast) ===================== */

const _DURACAO_TOAST = 5000;

function _agendarRemocao(toast) {
    const fechar = () => {
        toast.classList.add('saindo');
        setTimeout(() => toast.remove(), 200);
    };
    toast.querySelector('.toast-fechar')?.addEventListener('click', fechar);
    setTimeout(fechar, _DURACAO_TOAST);
}

/**
 * Mostra uma notificação no canto da tela.
 * @param {string} mensagem texto simples (não é interpretado como HTML)
 * @param {'sucesso'|'erro'|'aviso'|'info'} tipo
 */
function notificar(mensagem, tipo = 'sucesso') {
    const container = document.getElementById('toasts');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${tipo}`;
    toast.setAttribute('role', tipo === 'erro' ? 'alert' : 'status');

    const texto = document.createElement('span');
    texto.className = 'toast-texto';
    texto.textContent = mensagem;

    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'toast-fechar';
    botao.setAttribute('aria-label', 'Fechar notificação');
    botao.textContent = '×';

    toast.append(texto, botao);
    container.appendChild(toast);
    _agendarRemocao(toast);
}

/* ===================== Diálogo reutilizável ===================== */

/**
 * Abre o <dialog id="dialogo-app">. Resolve com:
 *  - true/false (modo confirmação), ou
 *  - número/null (quando `numero` é informado).
 * `html` deve conter apenas texto já escapado com escapeHTML.
 */
function _abrirDialogo({ titulo, html = '', textoConfirmar = 'Confirmar', perigo = false, numero = null }) {
    const dialogo = document.getElementById('dialogo-app');
    const form = dialogo.querySelector('form');
    const campo = document.getElementById('dialogo-campo');
    const input = document.getElementById('dialogo-input');
    const label = document.getElementById('dialogo-label');
    const erro = document.getElementById('dialogo-erro');
    const btnConfirmar = document.getElementById('dialogo-confirmar');
    const btnCancelar = document.getElementById('dialogo-cancelar');

    document.getElementById('dialogo-titulo').textContent = titulo;
    document.getElementById('dialogo-corpo').innerHTML = html;
    btnConfirmar.textContent = textoConfirmar;
    btnConfirmar.className = perigo ? 'btn-danger' : 'btn-primary';
    erro.textContent = '';

    campo.hidden = !numero;
    if (numero) {
        label.textContent = numero.rotulo || 'Quantidade';
        input.min = numero.min ?? 1;
        if (numero.max !== undefined && numero.max !== null) input.max = numero.max;
        else input.removeAttribute('max');
        input.value = numero.valorInicial ?? '';
    }

    return new Promise((resolve) => {
        const validar = (evento) => {
            if (!numero) return;
            const valor = Number(input.value);
            const min = Number(input.min);
            const max = input.max === '' ? Infinity : Number(input.max);
            let mensagem = '';
            if (input.value === '' || !Number.isInteger(valor)) mensagem = 'Informe um número inteiro.';
            else if (valor < min) mensagem = `O valor mínimo é ${min}.`;
            else if (valor > max) mensagem = `O valor máximo é ${max}.`;
            if (mensagem) {
                evento.preventDefault();
                erro.textContent = mensagem;
                input.focus();
            }
        };
        const cancelar = () => dialogo.close('cancelar');
        const cliqueFora = (evento) => {
            if (evento.target === dialogo) cancelar();
        };

        form.addEventListener('submit', validar);
        btnCancelar.addEventListener('click', cancelar);
        dialogo.addEventListener('click', cliqueFora);

        dialogo.addEventListener('close', () => {
            form.removeEventListener('submit', validar);
            btnCancelar.removeEventListener('click', cancelar);
            dialogo.removeEventListener('click', cliqueFora);
            const confirmou = dialogo.returnValue === 'confirmar';
            if (numero) resolve(confirmou ? Number(input.value) : null);
            else resolve(confirmou);
        }, { once: true });

        dialogo.returnValue = '';
        dialogo.showModal();
        if (numero) {
            input.focus();
            input.select();
        } else if (perigo) {
            btnCancelar.focus(); // ação destrutiva: foco inicial no botão seguro
        } else {
            btnConfirmar.focus();
        }
    });
}

/** Substitui confirm(). Ex.: if (await confirmar({ titulo, mensagem })) { ... } */
function confirmar({ titulo = 'Confirmar ação', mensagem = '', html, textoConfirmar = 'Confirmar', perigo = false } = {}) {
    return _abrirDialogo({
        titulo,
        html: html ?? `<p>${escapeHTML(mensagem)}</p>`,
        textoConfirmar,
        perigo,
    });
}

/** Substitui prompt() para números inteiros. Resolve com o número ou null se cancelado. */
function pedirNumero({ titulo, mensagem = '', html, rotulo, min = 1, max, valorInicial, textoConfirmar = 'Confirmar' } = {}) {
    return _abrirDialogo({
        titulo,
        html: html ?? (mensagem ? `<p>${escapeHTML(mensagem)}</p>` : ''),
        textoConfirmar,
        numero: { rotulo, min, max, valorInicial },
    });
}

/* ===================== Busca em tabelas ===================== */

function _normalizar(texto) {
    return String(texto).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Liga um campo de busca a um <tbody>. Devolve a função de filtro,
 * que deve ser chamada de novo sempre que a tabela for redesenhada.
 */
function ativarBusca(input, tbody) {
    const colunas = tbody.closest('table').querySelectorAll('thead th').length;
    let linhaVazia = null;

    function filtrar() {
        const termo = _normalizar(input.value.trim());
        let visiveis = 0;
        let total = 0;

        tbody.querySelectorAll('tr:not(.linha-sem-resultado)').forEach((tr) => {
            if (tr.dataset.vazio !== undefined) return; // linha "nenhum registro"
            total += 1;
            const corresponde = !termo || _normalizar(tr.textContent).includes(termo);
            tr.hidden = !corresponde;
            if (corresponde) visiveis += 1;
        });

        if (!linhaVazia || !tbody.contains(linhaVazia)) {
            linhaVazia = document.createElement('tr');
            linhaVazia.className = 'linha-sem-resultado';
            linhaVazia.innerHTML = `<td colspan="${colunas}" class="celula-vazia"></td>`;
            tbody.appendChild(linhaVazia);
        }
        linhaVazia.hidden = !(termo && total > 0 && visiveis === 0);
        linhaVazia.firstElementChild.textContent = `Nenhum resultado para "${input.value.trim()}".`;
    }

    input.addEventListener('input', filtrar);
    return filtrar;
}

/** Linha única de mensagem para tabelas vazias ou com erro. */
function linhaMensagem(colunas, mensagem) {
    return `<tr data-vazio><td colspan="${colunas}" class="celula-vazia">${escapeHTML(mensagem)}</td></tr>`;
}

/* ===================== Menu lateral e contador de alertas ===================== */

document.addEventListener('DOMContentLoaded', () => {
    // Toasts vindos de mensagens flash do servidor
    document.querySelectorAll('.toast[data-flash]').forEach(_agendarRemocao);

    // Menu lateral no celular
    const sidebar = document.getElementById('sidebar');
    const botaoMenu = document.getElementById('menu-toggle');
    const botaoFechar = document.getElementById('menu-fechar');
    const fundo = document.getElementById('sidebar-fundo');

    if (sidebar && botaoMenu) {
        const abrirMenu = (aberto) => {
            document.body.classList.toggle('menu-aberto', aberto);
            botaoMenu.setAttribute('aria-expanded', String(aberto));
            fundo.hidden = !aberto;
            if (aberto) sidebar.querySelector('.nav-link')?.focus();
        };
        botaoMenu.addEventListener('click', () => abrirMenu(true));
        botaoFechar?.addEventListener('click', () => { abrirMenu(false); botaoMenu.focus(); });
        fundo.addEventListener('click', () => abrirMenu(false));
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && document.body.classList.contains('menu-aberto')) {
                abrirMenu(false);
                botaoMenu.focus();
            }
        });
    }

    // Badge com o total de alertas
    const alertBadge = document.getElementById('alert-badge');
    if (!alertBadge) return;

    async function atualizarContadorAlertas() {
        try {
            const [baixoEstoque, vencimento] = await Promise.all([
                requisitar('/api/alertas/baixo-estoque'),
                requisitar('/api/alertas/vencimento'),
            ]);
            const total = baixoEstoque.length + vencimento.length;
            alertBadge.textContent = total;
            alertBadge.hidden = total === 0;
            alertBadge.setAttribute('aria-label', `${total} alerta(s)`);
        } catch (error) {
            console.error('Erro ao atualizar contador de alertas:', error);
        }
    }

    atualizarContadorAlertas();
    setInterval(atualizarContadorAlertas, 60000);
    // Permite que outras páginas peçam atualização após uma venda/entrada
    document.addEventListener('estoque-alterado', atualizarContadorAlertas);
});
