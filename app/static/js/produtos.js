document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('form-produto');
    const tbody = document.getElementById('lista-produtos');
    const formTitle = document.getElementById('form-title');
    const produtoIdInput = document.getElementById('produto-id');

    const loteModal = document.getElementById('lote-modal');
    const spanClose = document.getElementsByClassName('close-button')[0];
    const loteList = document.getElementById('lote-list');
    const modalProductName = document.getElementById('lote-modal-product-name');

    async function carregarProdutos() {
        try {
            const response = await fetch('/api/produtos');
            if (!response.ok) throw new Error('Falha ao carregar produtos');
            const produtos = await response.json();

            tbody.innerHTML = '';
            if (produtos.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7">Nenhum produto cadastrado.</td></tr>';
                return;
            }

            produtos.forEach(produto => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${produto.id}</td>
                    <td>${produto.nome}</td>
                    <td>${produto.fabricante || 'N/A'}</td>
                    <td>R$ ${produto.preco.toFixed(2)}</td>
                    <td>${produto.quantidade_total}</td>
                    <td class="actions">
                        <button class="btn-info btn-sm btn-ver-lotes" data-id="${produto.id}" data-nome="${produto.nome}">Ver Lotes</button>
                        <button class="btn-primary btn-sm btn-vender" data-id="${produto.id}" data-nome="${produto.nome}" data-estoque="${produto.quantidade_total}">Vender</button>
                        <button class="btn-warning btn-sm btn-editar" data-id="${produto.id}">Editar</button>
                        <button class="btn-danger btn-sm btn-excluir" data-id="${produto.id}">Excluir</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        } catch (error) {
            console.error("Erro ao carregar produtos:", error);
            tbody.innerHTML = '<tr><td colspan="7">Erro ao carregar a lista de produtos.</td></tr>';
        }
    }

    function resetForm() {
        form.reset();
        produtoIdInput.value = '';
        formTitle.textContent = 'Cadastrar Novo Produto';
        document.querySelector('button[type="submit"]').textContent = 'Cadastrar';
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const id = produtoIdInput.value;
        const data = {
            nome: document.getElementById('nome').value,
            descricao: document.getElementById('descricao').value,
            fabricante: document.getElementById('fabricante').value,
            preco: document.getElementById('preco').value
        };

        const url = id ? `/api/produtos/${id}` : '/api/produtos';
        const method = id ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            if (response.ok) {
                resetForm();
                await carregarProdutos();
                alert(id ? 'Produto atualizado com sucesso!' : 'Produto criado com sucesso!');
            } else {
                const erro = await response.json();
                alert(`Erro: ${erro.erro}`);
            }
        } catch (error) {
            console.error('Erro ao salvar produto:', error);
            alert('Ocorreu um erro de comunicação. Tente novamente.');
        }
    });

    tbody.addEventListener('click', async (e) => {
        const target = e.target;

        if (target.classList.contains('btn-excluir')) {
            const id = target.dataset.id;
            if (confirm(`Tem certeza que deseja excluir o produto ID ${id}? (Isso excluirá todos os lotes associados)`)) {
                try {
                    const response = await fetch(`/api/produtos/${id}`, { method: 'DELETE' });
                    if (response.ok) {
                        await carregarProdutos();
                        alert('Produto excluído com sucesso.');
                    } else {
                        const erro = await response.json();
                        alert(`Erro: ${erro.erro}`);
                    }
                } catch (error) {
                    console.error('Erro ao excluir produto:', error);
                    alert('Ocorreu um erro de comunicação. Tente novamente.');
                }
            }
        }

        if (target.classList.contains('btn-editar')) {
            const id = target.dataset.id;
            try {
                const response = await fetch(`/api/produtos/${id}`);
                if (!response.ok) {
                    alert('Não foi possível carregar os dados do produto para edição.');
                    return;
                }
                const produto = await response.json();

                produtoIdInput.value = produto.id;
                document.getElementById('nome').value = produto.nome;
                document.getElementById('descricao').value = produto.descricao;
                document.getElementById('fabricante').value = produto.fabricante;
                document.getElementById('preco').value = produto.preco;

                formTitle.textContent = `Editando Produto #${produto.id}`;
                document.querySelector('button[type="submit"]').textContent = 'Atualizar';

                window.scrollTo(0, 0);
                document.getElementById('nome').focus();
            } catch (error) {
                console.error('Erro ao buscar produto para edição:', error);
                alert('Ocorreu um erro de comunicação. Tente novamente.');
            }
        }

        if (target.classList.contains('btn-vender')) {
            const id = target.dataset.id;
            const nome = target.dataset.nome;
            const estoque_atual = parseInt(target.dataset.estoque);

            let quantidade_venda = prompt(`Quantas unidades de "${nome}" deseja vender? (Estoque atual: ${estoque_atual})`);
            
            if (quantidade_venda === null) return;
            quantidade_venda = parseInt(quantidade_venda);

            if (isNaN(quantidade_venda) || quantidade_venda <= 0) {
                alert('Por favor, insira uma quantidade válida e positiva.');
                return;
            }
            if (quantidade_venda > estoque_atual) {
                alert(`A quantidade solicitada (${quantidade_venda}) excede o estoque disponível (${estoque_atual}).`);
                return;
            }

            try {
                const response = await fetch('/api/estoque/saida', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ produto_id: id, quantidade: quantidade_venda })
                });

                const result = await response.json();

                if (response.ok) {
                    await carregarProdutos();
                    alert(result.mensagem);
                } else {
                    alert(`Erro: ${result.erro}`);
                }
            } catch (error) {
                console.error('Erro ao registrar venda:', error);
                alert('Ocorreu um erro de comunicação. Tente novamente.');
            }
        }

        if (target.classList.contains('btn-ver-lotes')) {
            const id = target.dataset.id;
            const nome = target.dataset.nome;
            modalProductName.textContent = nome;

            try {
                const response = await fetch(`/api/produtos/${id}/lotes`);
                if (!response.ok) throw new Error('Falha ao carregar lotes do produto.');
                const lotes = await response.json();

                loteList.innerHTML = '';
                if (lotes.length === 0) {
                    loteList.innerHTML = '<p>Nenhum lote ativo para este produto.</p>';
                } else {
                    lotes.forEach(lote => {
                        const li = document.createElement('li');
                        li.textContent = `Lote: ${lote.codigo_lote}, Validade: ${new Date(lote.data_validade).toLocaleDateString()}, Qtd: ${lote.quantidade}`;
                        loteList.appendChild(li);
                    });
                }
                loteModal.style.display = 'block';
            } catch (error) {
                console.error('Erro ao carregar lotes:', error);
                alert('Não foi possível carregar os detalhes do lote.');
            }
        }
    });
    
    const cancelButton = document.getElementById('cancel-button');
    if (cancelButton) {
        cancelButton.addEventListener('click', () => {
            resetForm();
        });
    }

    spanClose.onclick = function() {
        loteModal.style.display = 'none';
        loteList.innerHTML = '';
    }

    window.onclick = function(event) {
        if (event.target == loteModal) {
            loteModal.style.display = 'none';
            loteList.innerHTML = '';
        }
    }

    carregarProdutos();
});