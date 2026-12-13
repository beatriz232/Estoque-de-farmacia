document.addEventListener('DOMContentLoaded', async () => {
    const alertBadge = document.getElementById('alert-badge');

    if (!alertBadge) return;

    async function atualizarContadorAlertas() {
        let totalAlertas = 0;

        try {
            const responseBaixoEstoque = await fetch('/api/alertas/baixo-estoque');
            if (responseBaixoEstoque.ok) {
                const produtosBaixoEstoque = await responseBaixoEstoque.json();
                totalAlertas += produtosBaixoEstoque.length;
            }
        } catch (error) {
            console.error('Erro ao buscar alertas de baixo estoque:', error);
        }

        try {
            const responseVencimento = await fetch('/api/alertas/vencimento');
            if (responseVencimento.ok) {
                const lotesVencendo = await responseVencimento.json();
                totalAlertas += lotesVencendo.length;
            }
        } catch (error) {
            console.error('Erro ao buscar alertas de vencimento:', error);
        }

        if (totalAlertas > 0) {
            alertBadge.textContent = totalAlertas;
            alertBadge.style.display = 'inline-block';
        } else {
            alertBadge.style.display = 'none';
        }
    }

    atualizarContadorAlertas();
    setInterval(atualizarContadorAlertas, 60000);
});