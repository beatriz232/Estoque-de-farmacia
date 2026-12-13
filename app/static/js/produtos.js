document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('form-produto');
    const tbody = document.getElementById('lista-produtos');
    const formTitle = document.getElementById('form-title');
    const produtoIdInput = document.getElementById('produto-id');
    const botaoSalvar = form.querySelector('button[type="submit"]');
    const filtrar = ativarBusca(document.getElementById('busca-produtos'), tbody);

    const loteModal = document.getElementById('lote-modal');
    const loteList = document.getElementById('lote-list');
    const modalProductName = document.getElementById('lote-modal-product-name');

    const diasAlerta = Number(document.body.dataset.diasAlerta) || 30;

    async function carregarProdutos() {
        try {
            const produtos = await requisitar('/api/produtos');
            if (produtos.length === 0) {
                tbody.innerHTML = linhaMensagem(6, 'Nenhum produto cadastrado.');
                return;
            }

            tbody.innerHTML = produtos.map((produto) => {
                const id = escapeHTML(produto.id);
                const nome = escapeHTML(produto.nome);
                const disponivel = produto.quantidade_disponivel;
                const vencidos = produto.quantidade_total - disponivel;
                const avisoVencidos = vencidos > 0
                    ? `<br><small class="texto-perigo">+${escapeHTML(vencidos)} vencido(s)</small>`
                    : '';
                return `
                    <tr>
                        <td>${id}</td>
                        <td>${nome}</td>
                        <td>${escapeHTML(produto.fabricante || '—')}</td>
                        <td class="numero nowrap">${escapeHTML(formatarMoeda(produto.preco))}</td>
                        <td class="numero">${escapeHTML(disponivel)}${avisoVencidos}</td>
                        <td class="actions">
                            <div class="grupo-acoes">
                                <button type="button" class="btn-info btn-sm btn-ver-lotes" data-id="${id}" data-nome="${nome}">Ver lotes</button>
                                <button type="button" class="btn-primary btn-sm btn-vender" data-id="${id}" data-nome="${nome}" data-estoque="${escapeHTML(disponivel)}"${disponivel === 0 ? ' disabled title="Sem estoque disponível"' : ''}>Vender</button>
                                <button type="button" class="btn-warning btn-sm btn-editar" data-id="${id}">Editar</button>
                                <button type="button" class="btn-danger btn-sm btn-excluir" data-id="${id}" data-nome="${nome}">Excluir</button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');
            filtrar();
        } catch (error) {
            console.error('Erro ao carregar produtos:', error);
            tbody.innerHTML = linhaMensagem(6, 'Erro ao carregar a lista de produtos.');
        }
    }

    function resetForm() {
        form.reset();
        produtoIdInput.value = '';
        formTitle.textContent = 'Cadastrar Novo Produto';
        botaoSalvar.textContent = 'Cadastrar';
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!form.reportValidity()) return;

        const id = produtoIdInput.value;
        const data = {
            nome: document.getElementById('nome').value.trim(),
            descricao: document.getElementById('descricao').value,
            fabricante: document.getElementById('fabricante').value,
            preco: document.getElementById('preco').value,
        };

        botaoSalvar.disabled = true;
        try {
            await requisitar(id ? `/api/produtos/${id}` : '/api/produtos', {
                method: id ? 'PUT' : 'POST',
                json: data,
            });
            resetForm();
            await carregarProdutos();
            notificar(id ? 'Produto atualizado com sucesso!' : 'Produto criado com sucesso!', 'sucesso');
        } catch (error) {
            console.error('Erro ao salvar produto:', error);
            notificar(error.message, 'erro');
        } finally {
            botaoSalvar.disabled = false;
        }
    });

    async function excluirProduto(botao) {
        const { id, nome } = botao.dataset;
        const ok = await confirmar({
            titulo: 'Excluir produto',
            html: `<p>Tem certeza que deseja excluir <strong>${escapeHTML(nome)}</strong>?</p>
                   <p class="texto-suave">Os lotes do produto também serão excluídos. Produtos que já tiveram
                   entradas ou saídas não podem ser excluídos, para preservar o histórico.</p>`,
            textoConfirmar: 'Excluir',
            perigo: true,
        });
        if (!ok) return;

        try {
            await requisitar(`/api/produtos/${id}`, { method: 'DELETE' });
            if (produtoIdInput.value === id) resetForm();
            await carregarProdutos();
            notificar('Produto excluído com sucesso.', 'sucesso');
            document.dispatchEvent(new Event('estoque-alterado'));
        } catch (error) {
            console.error('Erro ao excluir produto:', error);
            notificar(error.message, 'erro');
        }
    }

    async function editarProduto(botao) {
        try {
            const produto = await requisitar(`/api/produtos/${botao.dataset.id}`);
            produtoIdInput.value = produto.id;
            document.getElementById('nome').value = produto.nome;
            document.getElementById('descricao').value = produto.descricao || '';
            document.getElementById('fabricante').value = produto.fabricante || '';
            document.getElementById('preco').value = produto.preco;

            formTitle.textContent = `Editando Produto #${produto.id}`;
            botaoSalvar.textContent = 'Atualizar';

            form.scrollIntoView({ behavior: 'smooth', block: 'start' });
            document.getElementById('nome').focus({ preventScroll: true });
        } catch (error) {
            console.error('Erro ao buscar produto para edição:', error);
            notificar(error.message, 'erro');
        }
    }

    async function venderProduto(botao) {
        const { id, nome } = botao.dataset;
        const estoque = parseInt(botao.dataset.estoque, 10);

        const quantidade = await pedirNumero({
            titulo: 'Registrar venda',
            html: `<p><strong>${escapeHTML(nome)}</strong></p>
                   <p>Estoque disponível: <strong>${escapeHTML(estoque)}</strong> unidade(s).</p>
                   <p class="texto-suave">A saída segue o FEFO: as unidades são retiradas primeiro do lote
                   que vence antes. Lotes vencidos não são vendidos.</p>`,
            rotulo: 'Quantidade a vender',
            min: 1,
            max: estoque,
            valorInicial: 1,
            textoConfirmar: 'Vender',
        });
        if (quantidade === null) return;

        try {
            const result = await requisitar('/api/estoque/saida', {
                json: { produto_id: id, quantidade },
            });
            await carregarProdutos();
            notificar(result.mensagem, 'sucesso');
            document.dispatchEvent(new Event('estoque-alterado'));
        } catch (error) {
            console.error('Erro ao registrar venda:', error);
            notificar(error.message, 'erro');
        }
    }

    async function verLotes(botao) {
        const { id, nome } = botao.dataset;
        try {
            const lotes = await requisitar(`/api/produtos/${id}/lotes`);
            modalProductName.textContent = nome;

            if (lotes.length === 0) {
                loteList.innerHTML = '<li class="lote-vazio">Nenhum lote ativo para este produto.</li>';
            } else {
                loteList.innerHTML = lotes.map((lote, indice) => {
                    const dias = diasAte(lote.data_validade);
                    const prazo = dias <= diasAlerta
                        ? etiquetaPrazo(dias)
                        : `<span class="etiqueta etiqueta-neutra">${escapeHTML(dias)} dias</span>`;
                    return `
                        <li>
                            <div>
                                <strong>Lote ${escapeHTML(lote.codigo_lote)}</strong>
                                ${indice === 0 ? '<span class="etiqueta etiqueta-entrada">Próximo a sair</span>' : ''}
                                <br><small class="texto-suave">Validade: ${escapeHTML(formatarData(lote.data_validade))}</small>
                            </div>
                            <div class="lote-dados">
                                <span>${escapeHTML(lote.quantidade)} un.</span>
                                ${prazo}
                            </div>
                        </li>
                    `;
                }).join('');
            }
            loteModal.showModal();
        } catch (error) {
            console.error('Erro ao carregar lotes:', error);
            notificar('Não foi possível carregar os lotes do produto.', 'erro');
        }
    }

    tbody.addEventListener('click', (e) => {
        const botao = e.target.closest('button');
        if (!botao || botao.disabled) return;

        if (botao.classList.contains('btn-excluir')) excluirProduto(botao);
        else if (botao.classList.contains('btn-editar')) editarProduto(botao);
        else if (botao.classList.contains('btn-vender')) venderProduto(botao);
        else if (botao.classList.contains('btn-ver-lotes')) verLotes(botao);
    });

    document.getElementById('cancel-button').addEventListener('click', resetForm);

    // Fecha o diálogo de lotes pelo botão ou clicando fora dele
    loteModal.querySelector('.close-button').addEventListener('click', () => loteModal.close());
    loteModal.addEventListener('click', (e) => {
        if (e.target === loteModal) loteModal.close();
    });

    carregarProdutos();
});
