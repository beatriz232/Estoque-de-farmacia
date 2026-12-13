document.addEventListener('DOMContentLoaded', async () => {
    try {
        const response = await fetch('/api/dashboard/stats');
        
        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                window.location.href = '/login'; 
                return;
            }
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const stats = await response.json();
        
        document.getElementById('count-produtos').innerText = stats.total_produtos;
        document.getElementById('count-baixo-estoque').innerText = stats.baixo_estoque;
        document.getElementById('count-usuarios').innerText = stats.total_usuarios;
        
    } catch (error) {
        console.error("Erro ao carregar estatísticas do dashboard:", error);
        const statsContainer = document.getElementById('dashboard-stats');
        if (statsContainer) {
            statsContainer.innerHTML = 
                '<p style="color: #ff9800;">Erro ao carregar estatísticas. A API pode estar offline.</p>';
        }
    }
});