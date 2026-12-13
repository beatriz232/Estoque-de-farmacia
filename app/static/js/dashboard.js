document.addEventListener('DOMContentLoaded', () => {
    const LIMITE_LINHAS = 5;

    async function carregarEstatisticas() {
        try {
            const stats = await requisitar('/api/dashboard/stats');
            document.getElementById('count-produtos').textContent = stats.total_produtos;
            document.getElementById('count-baixo-estoque').textContent = stats.baixo_estoque;
            document.getElementById('count-vencendo').textContent = stats.lotes_vencendo;
            document.getElementById('count-usuarios').textContent = stats.total_usuarios;
        } catch (error) {
            console.error('Erro ao carregar estatísticas do dashboard:', error);
            notificar(`Não foi possível carregar as estatísticas: ${error.message}`, 'erro');
        }
    }

    async function carregarBaixoEstoque() {
        const tbody = document.getElementById('painel-baixo-estoque');
        try {
            const produtos = await requisitar('/api/alertas/baixo-estoque');
            if (produtos.length === 0) {
                tbody.innerHTML = linhaMensagem(2, 'Nenhum produto com estoque baixo.');
                return;
            }
            tbody.innerHTML = produtos.slice(0, LIMITE_LINHAS).map((p) => `
                <tr>
                    <td>${escapeHTML(p.nome)}</td>
                    <td class="numero"><span class="etiqueta ${p.quantidade_disponivel === 0 ? 'etiqueta-perigo' : 'etiqueta-aviso'}">${escapeHTML(p.quantidade_disponivel)}</span></td>
                </tr>
            `).join('');
        } catch (error) {
            console.error('Erro ao carregar painel de estoque baixo:', error);
            tbody.innerHTML = linhaMensagem(2, 'Erro ao carregar os dados.');
        }
    }

    async function carregarVencimentos() {
        const tbody = document.getElementById('painel-vencimentos');
        try {
            const lotes = await requisitar('/api/alertas/vencimento');
            if (lotes.length === 0) {
                tbody.innerHTML = linhaMensagem(3, 'Nenhum lote vencendo em breve.');
                return;
            }
            tbody.innerHTML = lotes.slice(0, LIMITE_LINHAS).map((l) => `
                <tr>
                    <td>${escapeHTML(l.produto_nome)}<br><small class="texto-suave">Lote ${escapeHTML(l.codigo_lote)}</small></td>
                    <td>${escapeHTML(formatarData(l.data_validade))}</td>
                    <td>${etiquetaPrazo(l.dias_restantes)}</td>
                </tr>
            `).join('');
        } catch (error) {
            console.error('Erro ao carregar painel de vencimentos:', error);
            tbody.innerHTML = linhaMensagem(3, 'Erro ao carregar os dados.');
        }
    }

    carregarEstatisticas();
    carregarBaixoEstoque();
    carregarVencimentos();
});
