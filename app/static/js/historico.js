document.addEventListener('DOMContentLoaded', () => {
    const tbody = document.getElementById('lista-historico');

    async function carregarHistorico() {
        try {
            const response = await fetch('/api/historico');
            if (!response.ok) throw new Error('Falha ao carregar o histórico');
            const historico = await response.json();

            tbody.innerHTML = '';
            if (historico.length === 0) {
                tbody.innerHTML = '<tr><td colspan="8">Nenhuma movimentação de estoque registrada.</td></tr>';
                return;
            }

            historico.forEach(item => {
                const tr = document.createElement('tr');
                const timestamp = new Date(item.timestamp).toLocaleString('pt-BR');
                const dataValidade = new Date(item.data_validade).toLocaleDateString('pt-BR');
                const tipoClasse = item.tipo_movimento === 'Entrada' ? 'status-entrada' : 'status-saida';

                tr.innerHTML = `
                    <td>${item.id}</td>
                    <td>${timestamp}</td>
                    <td>${item.produto_nome}</td>
                    <td>${item.codigo_lote}</td>
                    <td>${dataValidade}</td>
                    <td><span class="status ${tipoClasse}">${item.tipo_movimento}</span></td>
                    <td>${item.quantidade}</td>
                    <td>${item.usuario_nome}</td>
                `;
                tbody.appendChild(tr);
            });
        } catch (error) {
            console.error("Erro ao carregar histórico:", error);
            tbody.innerHTML = '<tr><td colspan="8">Erro ao carregar o histórico de movimentações.</td></tr>';
        }
    }

    carregarHistorico();
});