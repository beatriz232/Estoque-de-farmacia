"""Popula o banco com dados fictícios para demonstração.

ATENÇÃO: apaga todos os dados existentes antes de inserir os novos.
Uso: python seed.py
"""
from datetime import date, timedelta

from app import create_app, db
from app.models import Usuario, Produto, Lote, HistoricoEstoque

ADMIN_EMAIL = 'admin@farmacia.com'
ADMIN_SENHA = 'admin123'
FUNCIONARIO_EMAIL = 'funcionario@farmacia.com'
FUNCIONARIO_SENHA = 'func123'


def seed_data():
    app = create_app()
    with app.app_context():
        # Ordem importa por causa das chaves estrangeiras:
        # histórico -> lotes -> produtos -> usuários
        db.session.query(HistoricoEstoque).delete()
        db.session.query(Lote).delete()
        db.session.query(Produto).delete()
        db.session.query(Usuario).delete()
        db.session.commit()

        admin = Usuario(nome='Admin', email=ADMIN_EMAIL, is_admin=True)
        admin.set_password(ADMIN_SENHA)
        funcionario = Usuario(nome='Funcionário Demo', email=FUNCIONARIO_EMAIL, is_admin=False)
        funcionario.set_password(FUNCIONARIO_SENHA)
        db.session.add_all([admin, funcionario])
        db.session.commit()

        produto1 = Produto(nome='Paracetamol 750mg', fabricante='Genérico', preco=10.50, descricao='Analgésico e antitérmico.')
        produto2 = Produto(nome='Dipirona 500mg/ml Gotas', fabricante='Medley', preco=8.75, descricao='Analgésico e antitérmico.')
        produto3 = Produto(nome='Amoxicilina 500mg', fabricante='EMS', preco=25.00, descricao='Antibiótico. Requer receita.')
        produto4 = Produto(nome='Loratadina 10mg', fabricante='Cimed', preco=12.00, descricao='Antialérgico.')
        produto5 = Produto(nome='Vitamina C Efervescente', fabricante='Redoxon', preco=30.25, descricao='Suplemento vitamínico.')
        produto6 = Produto(nome='Ibuprofeno 400mg', fabricante='Genérico', preco=9.00, descricao='Anti-inflamatório. Baixo estoque!')
        produto7 = Produto(nome='Soro Fisiológico 500ml', fabricante='Needs', preco=5.50, descricao='Solução de cloreto de sódio 0,9%.')

        db.session.add_all([produto1, produto2, produto3, produto4, produto5, produto6, produto7])
        db.session.commit()

        hoje = date.today()
        lotes = [
            Lote(produto=produto1, codigo_lote='PARA001', data_validade=hoje + timedelta(days=365), quantidade=100),
            Lote(produto=produto1, codigo_lote='PARA002', data_validade=hoje + timedelta(days=180), quantidade=50),
            Lote(produto=produto2, codigo_lote='DIP001', data_validade=hoje + timedelta(days=200), quantidade=80),
            # Vence em 20 dias: aparece nos alertas de vencimento e sai primeiro na venda (FEFO)
            Lote(produto=produto2, codigo_lote='DIP002', data_validade=hoje + timedelta(days=20), quantidade=15),
            Lote(produto=produto3, codigo_lote='AMOXI001', data_validade=hoje + timedelta(days=90), quantidade=20),
            Lote(produto=produto3, codigo_lote='AMOXI002', data_validade=hoje + timedelta(days=400), quantidade=20),
            Lote(produto=produto4, codigo_lote='LORA001', data_validade=hoje + timedelta(days=250), quantidade=120),
            Lote(produto=produto5, codigo_lote='VITC001', data_validade=hoje + timedelta(days=500), quantidade=200),
            Lote(produto=produto6, codigo_lote='IBU001', data_validade=hoje + timedelta(days=100), quantidade=5),
            Lote(produto=produto7, codigo_lote='SORO001', data_validade=hoje + timedelta(days=700), quantidade=300),
        ]
        db.session.add_all(lotes)
        db.session.commit()

    print('Banco populado com dados de demonstração.')
    print(f'  Administrador: {ADMIN_EMAIL} / {ADMIN_SENHA}')
    print(f'  Funcionário:   {FUNCIONARIO_EMAIL} / {FUNCIONARIO_SENHA}')


if __name__ == '__main__':
    seed_data()
