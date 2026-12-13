document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('form-entrada-lote');
    const selectProduto = document.getElementById('select-produto');
    const inputValidade = document.getElementById('data_validade');
    const botaoEnviar = form.querySelector('button[type="submit"]');

    // Impede escolher uma validade no passado (o servidor também valida)
    inputValidade.min = hojeISO();

    async function carregarDropdownProdutos() {
        try {
            const produtos = await requisitar('/api/produtos');
            const opcoes = produtos.map((p) =>
                `<option value="${escapeHTML(p.id)}">${escapeHTML(p.nome)}</option>`
            ).join('');
            selectProduto.innerHTML = `<option value="">Selecione um produto...</option>${opcoes}`;

            // Permite chegar aqui já com o produto escolhido: /estoque?produto=3
            const produtoUrl = new URLSearchParams(window.location.search).get('produto');
            if (produtoUrl) selectProduto.value = produtoUrl;
        } catch (error) {
            console.error('Erro ao carregar dropdown de produtos:', error);
            selectProduto.innerHTML = '<option value="">Erro ao carregar produtos</option>';
            notificar('Não foi possível carregar a lista de produtos.', 'erro');
        }
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!form.reportValidity()) return;

        const data = {
            produto_id: selectProduto.value,
            codigo_lote: document.getElementById('codigo_lote').value.trim(),
            data_validade: inputValidade.value,
            quantidade: document.getElementById('quantidade').value,
        };

        botaoEnviar.disabled = true;
        try {
            const result = await requisitar('/api/estoque/entrada', { json: data });
            form.reset();
            notificar(result.mensagem, 'sucesso');
            document.dispatchEvent(new Event('estoque-alterado'));
            selectProduto.focus();
        } catch (error) {
            console.error('Erro ao registrar entrada de lote:', error);
            notificar(error.message, 'erro');
        } finally {
            botaoEnviar.disabled = false;
        }
    });

    carregarDropdownProdutos();
});
