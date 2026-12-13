document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('form-usuarios');
    const tbody = document.getElementById('lista-usuarios');
    const formTitle = document.getElementById('form-title');
    const userIdInput = document.getElementById('usuario-id');
    const passwordGroup = document.getElementById('password-group');
    const passwordInput = document.getElementById('senha');

    async function carregarUsuarios() {
        try {
            const response = await fetch('/api/usuarios');
            if (!response.ok) throw new Error('Falha ao carregar usuários');
            const usuarios = await response.json();

            tbody.innerHTML = '';
            if (usuarios.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5">Nenhum usuário cadastrado.</td></tr>';
                return;
            }

            usuarios.forEach(usuario => {
                const tr = document.createElement('tr');
                tr.innerHTML = `
                    <td>${usuario.id}</td>
                    <td>${usuario.nome}</td>
                    <td>${usuario.email}</td>
                    <td>${usuario.is_admin ? 'Sim' : 'Não'}</td>
                    <td class="actions">
                        <button class="btn-warning btn-sm btn-editar" data-id="${usuario.id}">Editar</button>
                        <button class="btn-danger btn-sm btn-excluir" data-id="${usuario.id}">Excluir</button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        } catch (error) {
            console.error("Erro ao carregar usuários:", error);
            tbody.innerHTML = '<tr><td colspan="5">Erro ao carregar a lista de usuários.</td></tr>';
        }
    }

    function resetForm() {
        form.reset();
        userIdInput.value = '';
        formTitle.textContent = 'Cadastrar Novo Usuário';
        document.querySelector('button[type="submit"]').textContent = 'Cadastrar';
        passwordGroup.style.display = 'block';
        passwordInput.required = true;
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const id = userIdInput.value;
        const data = {
            nome: document.getElementById('nome').value,
            email: document.getElementById('email').value,
            is_admin: document.getElementById('is_admin').checked
        };

        if (!id) {
            data.senha = passwordInput.value;
        }

        const url = id ? `/api/usuarios/${id}` : '/api/usuarios';
        const method = id ? 'PUT' : 'POST';

        try {
            const response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            if (response.ok) {
                resetForm();
                await carregarUsuarios();
                alert(id ? 'Usuário atualizado com sucesso!' : 'Usuário criado com sucesso!');
            } else {
                const erro = await response.json();
                alert(`Erro: ${erro.erro}`);
            }
        } catch (error) {
            console.error('Erro ao salvar usuário:', error);
            alert('Ocorreu um erro de comunicação. Tente novamente.');
        }
    });

    tbody.addEventListener('click', async (e) => {
        const target = e.target;

        if (target.classList.contains('btn-excluir')) {
            const id = target.dataset.id;
            if (confirm(`Tem certeza que deseja excluir o usuário ID ${id}?`)) {
                try {
                    const response = await fetch(`/api/usuarios/${id}`, { method: 'DELETE' });
                    if (response.ok) {
                        await carregarUsuarios();
                        alert('Usuário excluído com sucesso.');
                    } else {
                        const erro = await response.json();
                        alert(`Erro: ${erro.erro}`);
                    }
                } catch (error) {
                    console.error('Erro ao excluir usuário:', error);
                    alert('Ocorreu um erro de comunicação. Tente novamente.');
                }
            }
        }

        if (target.classList.contains('btn-editar')) {
            const id = target.dataset.id;
            try {
                const response = await fetch(`/api/usuarios/${id}`);
                if (!response.ok) {
                    alert('Não foi possível carregar os dados do usuário para edição.');
                    return;
                }
                const usuario = await response.json();

                userIdInput.value = usuario.id;
                document.getElementById('nome').value = usuario.nome;
                document.getElementById('email').value = usuario.email;
                document.getElementById('is_admin').checked = usuario.is_admin;

                formTitle.textContent = `Editando Usuário #${usuario.id}`;
                document.querySelector('button[type="submit"]').textContent = 'Atualizar';
                passwordGroup.style.display = 'none';
                passwordInput.required = false;

                window.scrollTo(0, 0);
                document.getElementById('nome').focus();
            } catch (error) {
                console.error('Erro ao buscar usuário para edição:', error);
                alert('Ocorreu um erro de comunicação. Tente novamente.');
            }
        }
    });
    
    const cancelButton = document.getElementById('cancel-button');
    if (cancelButton) {
        cancelButton.addEventListener('click', () => {
            resetForm();
        });
    }

    carregarUsuarios();
});