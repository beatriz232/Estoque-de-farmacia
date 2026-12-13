# Sistema de Gestão de Farmácia

Sistema web para controlar o estoque de uma farmácia por lote e validade, com saída automática pelo lote que vence primeiro (FEFO).

> 📚 Projeto desenvolvido no curso do **SENAI**. Todos os dados (produtos, lotes e usuários) são **fictícios**.

<!-- Para mostrar a prévia, salve um print da tela em docs/preview.png e remova este comentário:
![Prévia do sistema](docs/preview.png)
-->

## Funcionalidades

- **Login com perfis**: administrador e funcionário. A área de usuários é exclusiva do administrador.
- **Painel** com totais de produtos, itens em baixo estoque, lotes vencendo e usuários, além das 5 primeiras linhas de cada alerta.
- **Produtos**: cadastro, edição, exclusão, busca, consulta de lotes e registro de venda.
- **Entrada de lotes** com código, validade e quantidade.
- **Venda com FEFO** (*First Expired, First Out*): as unidades saem primeiro do lote que vence antes.
- **Histórico** de todas as entradas e saídas, com data/hora, lote e usuário responsável, e busca.
- **Alertas** de estoque baixo e de lotes próximos do vencimento, com contador no menu.
- **Interface responsiva** em tema escuro, com menu lateral, notificações e diálogos acessíveis.

## Regras de negócio

| Regra | Onde fica |
|---|---|
| Venda segue FEFO: sai primeiro o lote com validade mais próxima | `app/routes/estoque_routes.py` |
| Lotes vencidos não podem ser vendidos nem contam no estoque disponível | `app/models.py` (`quantidade_disponivel`) e `app/routes/estoque_routes.py` |
| Não é possível dar entrada em lote já vencido | `app/routes/estoque_routes.py` |
| Mesmo código de lote no mesmo produto precisa ter a mesma validade (senão `409`) | `app/routes/estoque_routes.py` |
| Toda entrada e saída é registrada no histórico com o usuário | `app/routes/estoque_routes.py` e `app/models.py` |
| Produto com movimentações no histórico não pode ser excluído (`409`). Sem movimentações, ele é excluído junto com os lotes | `app/routes/produtos_routes.py` |
| Nome de produto é único (`409`) e o preço não pode ser negativo | `app/routes/produtos_routes.py` |
| Alerta de estoque baixo quando o disponível é ≤ `ESTOQUE_MINIMO` (10) | `config.py` e `app/routes/alertas_routes.py` |
| Alerta de vencimento para lotes que vencem em até `DIAS_ALERTA_VENCIMENTO` (30) dias | `config.py` e `app/routes/alertas_routes.py` |
| Somente administradores gerenciam usuários | `app/routes/auth_routes.py` (`admin_required`) e `app/routes/usuarios_routes.py` |
| Administrador não pode excluir a si mesmo nem remover o próprio perfil de admin | `app/routes/usuarios_routes.py` |
| Usuário com movimentações no histórico não pode ser excluído | `app/routes/usuarios_routes.py` |
| Senha com no mínimo 6 caracteres e email sempre em minúsculo | `app/routes/usuarios_routes.py` |

## Tecnologias

- **Back-end:** Python 3, Flask, Flask-SQLAlchemy, Flask-Migrate (Alembic)
- **Banco de dados:** SQLite (padrão) ou MySQL (via PyMySQL)
- **Front-end:** HTML com Jinja2, CSS puro e JavaScript sem frameworks (`fetch`, `<dialog>`)

## Estrutura

```
├── app/
│   ├── __init__.py          # create_app, blueprints e context_processor
│   ├── models.py            # Usuario, Produto, Lote, HistoricoEstoque
│   ├── routes/
│   │   ├── auth_routes.py       # login, logout, login_required, admin_required
│   │   ├── views_routes.py      # páginas e /api/dashboard/stats
│   │   ├── produtos_routes.py   # /api/produtos
│   │   ├── estoque_routes.py    # /api/estoque (entrada e saída FEFO)
│   │   ├── historico_routes.py  # /api/historico
│   │   ├── alertas_routes.py    # /api/alertas
│   │   └── usuarios_routes.py   # /api/usuarios (somente admin)
│   ├── templates/           # base.html, _icones.html e uma página por tela
│   └── static/
│       ├── css/style.css
│       └── js/              # nav.js (funções globais) + um script por página
├── migrations/              # migrações do banco (Alembic)
├── config.py                # configurações lidas do .env
├── seed.py                  # dados de demonstração
├── run.py                   # inicia o servidor
├── requirements.txt
└── .env.example
```

## Como rodar (Windows)

Pré-requisito: [Python 3.11+](https://www.python.org/downloads/) instalado.

```powershell
# 1. Clone o repositório e entre na pasta
git clone https://github.com/beatriz232/sistema-gestao-farmacia.git
cd sistema-gestao-farmacia

# 2. Crie e ative o ambiente virtual
python -m venv .venv
.venv\Scripts\activate

# 3. Instale as dependências
pip install -r requirements.txt

# 4. Crie o arquivo de configuração e troque a SECRET_KEY
copy .env.example .env
#    gere uma chave com: python -c "import secrets; print(secrets.token_hex(32))"

# 5. Crie as tabelas do banco
flask --app run db upgrade

# 6. Popule com dados de demonstração (apaga os dados existentes)
python seed.py

# 7. Inicie o servidor
python run.py
```

Acesse **http://127.0.0.1:5000**.

> Para usar MySQL, defina no `.env`: `DATABASE_URL=mysql+pymysql://usuario:senha@localhost:3306/farmacia`

## Login de demonstração

| Perfil | Email | Senha |
|---|---|---|
| Administrador | `admin@farmacia.com` | `admin123` |
| Funcionário | `funcionario@farmacia.com` | `func123` |

O seed cria um lote de Dipirona que vence em 20 dias e um produto com estoque baixo (Ibuprofeno), para que os alertas apareçam.

## API

Todas as rotas exigem login. Sem sessão, a resposta é `401`; sem permissão, `403`. Os erros vêm no formato `{"erro": "mensagem"}`.

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/api/produtos` | Lista produtos com estoque total e disponível |
| `POST` | `/api/produtos` | Cadastra produto |
| `GET` | `/api/produtos/<id>` | Detalhes de um produto |
| `PUT` | `/api/produtos/<id>` | Atualiza produto |
| `DELETE` | `/api/produtos/<id>` | Exclui produto (bloqueado se houver movimentações) |
| `GET` | `/api/produtos/<id>/lotes` | Lotes válidos do produto, em ordem FEFO |
| `POST` | `/api/estoque/entrada` | Entrada de lote (`produto_id`, `codigo_lote`, `data_validade`, `quantidade`) |
| `POST` | `/api/estoque/saida` | Saída/venda com FEFO (`produto_id`, `quantidade`) |
| `GET` | `/api/historico` | Últimas 200 movimentações |
| `GET` | `/api/alertas/baixo-estoque` | Produtos com estoque baixo |
| `GET` | `/api/alertas/vencimento` | Lotes que vencem em breve |
| `GET` | `/api/dashboard/stats` | Totais do painel |
| `GET` | `/api/usuarios` | Lista usuários (admin) |
| `POST` | `/api/usuarios` | Cadastra usuário (admin) |
| `GET` | `/api/usuarios/<id>` | Detalhes de um usuário (admin) |
| `PUT` | `/api/usuarios/<id>` | Atualiza usuário (admin) |
| `DELETE` | `/api/usuarios/<id>` | Exclui usuário (admin) |

## O que pratiquei

- Modelagem relacional com SQLAlchemy (produto → lotes → histórico) e migrações com Alembic.
- Regras de negócio no back-end: FEFO, bloqueio de lotes vencidos e integridade do histórico.
- Autenticação com sessão e autorização por perfil usando decorators (`login_required`, `admin_required`).
- API REST com códigos HTTP adequados (`400`, `401`, `403`, `404`, `409`) e erros internos registrados em log sem expor detalhes.
- Front-end sem frameworks: `fetch`, `<dialog>` nativo, notificações e proteção contra XSS com `escapeHTML`.
- Tratamento de datas sem erro de fuso horário (`"2026-05-10"` não vira 09/05).
- CSS com variáveis, layout responsivo e acessibilidade (foco visível, `prefers-reduced-motion`).
- Configuração por variáveis de ambiente (`.env`) e versionamento sem segredos.

---

Feito por **Beatriz Carvalho** · https://github.com/beatriz232
