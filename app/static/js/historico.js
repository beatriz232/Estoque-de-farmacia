document.addEventListener('DOMContentLoaded', () => {
    const tbody = document.getElementById('lista-historico');
    const filtrar = ativarBusca(document.getElementById('busca-historico'), tbody);

    async function carregarHistorico() {
        try {
            const historico = await requisitar('/api/historico');
            if (historico.length === 0) {
                tbody.innerHTML = linhaMensagem(8, 'Nenhuma movimentação de estoque registrada.');
                return;
            }
            tbody.innerHTML = historico.map((item) => {
                const tipoClasse = item.tipo_movimento === 'Entrada' ? 'etiqueta-entrada' : 'etiqueta-saida';
                return `
                    <tr>
                        <td>${escapeHTML(item.id)}</td>
                        <td class="nowrap">${escapeHTML(formatarDataHora(item.timestamp))}</td>
                        <td>${escapeHTML(item.produto_nome)}</td>
                        <td>${escapeHTML(item.codigo_lote)}</td>
                        <td>${escapeHTML(formatarData(item.data_validade))}</td>
                        <td><span class="etiqueta ${tipoClasse}">${escapeHTML(item.tipo_movimento)}</span></td>
                        <td class="numero">${escapeHTML(item.quantidade)}</td>
                        <td>${escapeHTML(item.usuario_nome)}</td>
                    </tr>
                `;
            }).join('');
            filtrar();
        } catch (error) {
            console.error('Erro ao carregar histórico:', error);
            tbody.innerHTML = linhaMensagem(8, 'Erro ao carregar o histórico de movimentações.');
        }
    }

    carregarHistorico();
});
