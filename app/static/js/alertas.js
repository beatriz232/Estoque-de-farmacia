document.addEventListener('DOMContentLoaded', () => {
    const tbodyBaixoEstoque = document.getElementById('lista-alertas-baixo-estoque');
    const tbodyVencimento = document.getElementById('lista-alertas-vencimento');

    async function carregarAlertasBaixoEstoque() {
        try {
            const response = await fetch('/api/alertas/baixo-estoque');
            if (!response.ok) throw new Error('Falha ao carregar alertas de baixo estoque');
            const produtos = await response.json();

            tbodyBaixoEstoque.innerHTML = '';
            if (produtos.length === 0) {
                tbodyBaixoEstoque.innerHTML = '<tr><td colspan="4">Nenhum produto com estoque baixo no momento.</td></tr>';
                return;
            }

            produtos.forEach(produto => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${produto.id}</td>
                    <td>${produto.nome}</td>
                    <td>${produto.fabricante || 'N/A'}</td>
                    <td>${produto.quantidade_total}</td>
                `;
                tbodyBaixoEstoque.appendChild(tr);
            });
        } catch (error) {
            console.error("Erro ao carregar alertas de baixo estoque:", error);
            tbodyBaixoEstoque.innerHTML = '<tr><td colspan="4">Erro ao carregar a lista de alertas de baixo estoque.</td></tr>';
        }
    }

    async function carregarAlertasVencimento() {
        try {
            const response = await fetch('/api/alertas/vencimento');
            if (!response.ok) throw new Error('Falha ao carregar alertas de vencimento');
            const lotes = await response.json();

            tbodyVencimento.innerHTML = '';
            if (lotes.length === 0) {
                tbodyVencimento.innerHTML = '<tr><td colspan="5">Nenhum lote vencendo em breve.</td></tr>';
                return;
            }

            lotes.forEach(lote => {
                const tr = document.createElement('tr');
                const dataValidade = new Date(lote.data_validade).toLocaleDateString('pt-BR');
                tr.innerHTML = `
                    <td>${lote.id}</td>
                    <td>${lote.produto_nome}</td>
                    <td>${lote.codigo_lote}</td>
                    <td>${dataValidade}</td>
                    <td>${lote.quantidade} (${lote.dias_restantes} dias)</td>
                `;
                tbodyVencimento.appendChild(tr);
            });
        } catch (error) {
            console.error("Erro ao carregar alertas de vencimento:", error);
            tbodyVencimento.innerHTML = '<tr><td colspan="5">Erro ao carregar a lista de alertas de vencimento.</td></tr>';
        }
    }

    carregarAlertasBaixoEstoque();
    carregarAlertasVencimento();
});