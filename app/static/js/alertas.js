document.addEventListener('DOMContentLoaded', () => {
    const tbodyBaixoEstoque = document.getElementById('lista-alertas-baixo-estoque');
    const tbodyVencimento = document.getElementById('lista-alertas-vencimento');

    async function carregarAlertasBaixoEstoque() {
        try {
            const produtos = await requisitar('/api/alertas/baixo-estoque');
            if (produtos.length === 0) {
                tbodyBaixoEstoque.innerHTML = linhaMensagem(4, 'Nenhum produto com estoque baixo no momento.');
                return;
            }
            tbodyBaixoEstoque.innerHTML = produtos.map((produto) => {
                const zerado = produto.quantidade_disponivel === 0;
                return `
                    <tr>
                        <td>${escapeHTML(produto.id)}</td>
                        <td>${escapeHTML(produto.nome)}</td>
                        <td>${escapeHTML(produto.fabricante || '—')}</td>
                        <td class="numero">
                            <span class="etiqueta ${zerado ? 'etiqueta-perigo' : 'etiqueta-aviso'}">
                                ${zerado ? 'Sem estoque' : `${escapeHTML(produto.quantidade_disponivel)} un.`}
                            </span>
                        </td>
                    </tr>
                `;
            }).join('');
        } catch (error) {
            console.error('Erro ao carregar alertas de baixo estoque:', error);
            tbodyBaixoEstoque.innerHTML = linhaMensagem(4, 'Erro ao carregar a lista de alertas de baixo estoque.');
        }
    }

    async function carregarAlertasVencimento() {
        try {
            const lotes = await requisitar('/api/alertas/vencimento');
            if (lotes.length === 0) {
                tbodyVencimento.innerHTML = linhaMensagem(6, 'Nenhum lote vencendo em breve.');
                return;
            }
            tbodyVencimento.innerHTML = lotes.map((lote) => `
                <tr>
                    <td>${escapeHTML(lote.id)}</td>
                    <td>${escapeHTML(lote.produto_nome)}</td>
                    <td>${escapeHTML(lote.codigo_lote)}</td>
                    <td>${escapeHTML(formatarData(lote.data_validade))}</td>
                    <td class="numero">${escapeHTML(lote.quantidade)}</td>
                    <td>${etiquetaPrazo(lote.dias_restantes)}</td>
                </tr>
            `).join('');
        } catch (error) {
            console.error('Erro ao carregar alertas de vencimento:', error);
            tbodyVencimento.innerHTML = linhaMensagem(6, 'Erro ao carregar a lista de alertas de vencimento.');
        }
    }

    carregarAlertasBaixoEstoque();
    carregarAlertasVencimento();
});
