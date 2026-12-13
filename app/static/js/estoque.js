document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('form-entrada-lote');
    const selectProduto = document.getElementById('select-produto');

    async function carregarDropdownProdutos() {
        try {
            const response = await fetch('/api/produtos');
            if (!response.ok) throw new Error('Falha ao carregar produtos');
            const produtos = await response.json();

            selectProduto.innerHTML = '<option value="">Selecione um produto...</option>';
            produtos.forEach(p => {
                const option = `<option value="${p.id}">${p.nome}</option>`;
                selectProduto.innerHTML += option;
            });
        } catch (error) {
            console.error("Erro ao carregar dropdown de produtos:", error);
            alert('Não foi possível carregar a lista de produtos.');
        }
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const data = {
            produto_id: selectProduto.value,
            codigo_lote: document.getElementById('codigo_lote').value,
            data_validade: document.getElementById('data_validade').value,
            quantidade: document.getElementById('quantidade').value
        };

        if (!data.produto_id || !data.codigo_lote || !data.data_validade || !data.quantidade) {
            alert('Todos os campos são obrigatórios.');
            return;
        }

        try {
            const response = await fetch('/api/estoque/entrada', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                form.reset();
                alert(result.mensagem);
            } else {
                alert(`Erro: ${result.erro}`);
            }
        } catch (error) {
            console.error('Erro ao registrar entrada de lote:', error);
            alert('Ocorreu um erro de comunicação. Tente novamente.');
        }
    });

    carregarDropdownProdutos();
});