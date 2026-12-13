document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('form-usuarios');
    const tbody = document.getElementById('lista-usuarios');
    const formTitle = document.getElementById('form-title');
    const userIdInput = document.getElementById('usuario-id');
    const passwordGroup = document.getElementById('password-group');
    const passwordInput = document.getElementById('senha');
    const botaoSalvar = form.querySelector('button[type="submit"]');
    const usuarioLogadoId = document.body.dataset.usuarioId;

    async function carregarUsuarios() {
        try {
            const usuarios = await requisitar('/api/usuarios');
            if (usuarios.length === 0) {
                tbody.innerHTML = linhaMensagem(5, 'Nenhum usuário cadastrado.');
                return;
            }

            tbody.innerHTML = usuarios.map((usuario) => {
                const id = escapeHTML(usuario.id);
                const souEu = String(usuario.id) === usuarioLogadoId;
                const perfil = usuario.is_admin
                    ? '<span class="etiqueta etiqueta-admin">Administrador</span>'
                    : '<span class="etiqueta etiqueta-neutra">Funcionário</span>';
                return `
                    <tr>
                        <td>${id}</td>
                        <td>${escapeHTML(usuario.nome)}${souEu ? ' <small class="texto-suave">(você)</small>' : ''}</td>
                        <td>${escapeHTML(usuario.email)}</td>
                        <td>${perfil}</td>
                        <td class="actions">
                            <div class="grupo-acoes">
                                <button type="button" class="btn-warning btn-sm btn-editar" data-id="${id}">Editar</button>
                                <button type="button" class="btn-danger btn-sm btn-excluir" data-id="${id}" data-nome="${escapeHTML(usuario.nome)}"${souEu ? ' disabled title="Você não pode excluir o seu próprio usuário"' : ''}>Excluir</button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');
        } catch (error) {
            console.error('Erro ao carregar usuários:', error);
            tbody.innerHTML = linhaMensagem(5, `Erro ao carregar a lista de usuários: ${error.message}`);
        }
    }

    function resetForm() {
        form.reset();
        userIdInput.value = '';
        formTitle.textContent = 'Cadastrar Novo Usuário';
        botaoSalvar.textContent = 'Cadastrar';
        passwordGroup.hidden = false;
        passwordInput.required = true;
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!form.reportValidity()) return;

        const id = userIdInput.value;
        const data = {
            nome: document.getElementById('nome').value.trim(),
            email: document.getElementById('email').value.trim().toLowerCase(),
            is_admin: document.getElementById('is_admin').checked,
        };
        if (!id) data.senha = passwordInput.value;

        botaoSalvar.disabled = true;
        try {
            await requisitar(id ? `/api/usuarios/${id}` : '/api/usuarios', {
                method: id ? 'PUT' : 'POST',
                json: data,
            });
            resetForm();
            await carregarUsuarios();
            notificar(id ? 'Usuário atualizado com sucesso!' : 'Usuário criado com sucesso!', 'sucesso');
        } catch (error) {
            console.error('Erro ao salvar usuário:', error);
            notificar(error.message, 'erro');
        } finally {
            botaoSalvar.disabled = false;
        }
    });

    async function excluirUsuario(botao) {
        const { id, nome } = botao.dataset;
        const ok = await confirmar({
            titulo: 'Excluir usuário',
            html: `<p>Tem certeza que deseja excluir <strong>${escapeHTML(nome)}</strong>?</p>
                   <p class="texto-suave">Usuários com movimentações no histórico não podem ser excluídos.</p>`,
            textoConfirmar: 'Excluir',
            perigo: true,
        });
        if (!ok) return;

        try {
            await requisitar(`/api/usuarios/${id}`, { method: 'DELETE' });
            if (userIdInput.value === id) resetForm();
            await carregarUsuarios();
            notificar('Usuário excluído com sucesso.', 'sucesso');
        } catch (error) {
            console.error('Erro ao excluir usuário:', error);
            notificar(error.message, 'erro');
        }
    }

    async function editarUsuario(botao) {
        try {
            const usuario = await requisitar(`/api/usuarios/${botao.dataset.id}`);
            userIdInput.value = usuario.id;
            document.getElementById('nome').value = usuario.nome;
            document.getElementById('email').value = usuario.email;
            document.getElementById('is_admin').checked = usuario.is_admin;

            formTitle.textContent = `Editando Usuário #${usuario.id}`;
            botaoSalvar.textContent = 'Atualizar';
            passwordGroup.hidden = true;
            passwordInput.required = false;

            form.scrollIntoView({ behavior: 'smooth', block: 'start' });
            document.getElementById('nome').focus({ preventScroll: true });
        } catch (error) {
            console.error('Erro ao buscar usuário para edição:', error);
            notificar(error.message, 'erro');
        }
    }

    tbody.addEventListener('click', (e) => {
        const botao = e.target.closest('button');
        if (!botao || botao.disabled) return;
        if (botao.classList.contains('btn-excluir')) excluirUsuario(botao);
        else if (botao.classList.contains('btn-editar')) editarUsuario(botao);
    });

    document.getElementById('cancel-button').addEventListener('click', resetForm);

    carregarUsuarios();
});
