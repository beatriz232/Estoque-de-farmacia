from app import create_app, db
from app.models import Usuario, Produto, Lote
from datetime import date, timedelta

def seed_data():
    app = create_app()
    with app.app_context():
        db.session.query(Lote).delete()
        db.session.query(Produto).delete()
        db.session.query(Usuario).delete()
        db.session.commit()

        admin_user = Usuario(
            nome='Admin',
            email='admin@farmacia.com',
            is_admin=True
        )
        admin_user.set_password('admin')
        db.session.add(admin_user)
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

        lote1_p1 = Lote(produto=produto1, codigo_lote='PARA001', data_validade=date.today() + timedelta(days=365), quantidade=100)
        lote2_p1 = Lote(produto=produto1, codigo_lote='PARA002', data_validade=date.today() + timedelta(days=180), quantidade=50)
        
        lote1_p2 = Lote(produto=produto2, codigo_lote='DIP001', data_validade=date.today() + timedelta(days=200), quantidade=80)
        
        lote1_p3 = Lote(produto=produto3, codigo_lote='AMOXI001', data_validade=date.today() + timedelta(days=90), quantidade=20)
        lote2_p3 = Lote(produto=produto3, codigo_lote='AMOXI002', data_validade=date.today() + timedelta(days=400), quantidade=20)
        
        lote1_p4 = Lote(produto=produto4, codigo_lote='LORA001', data_validade=date.today() + timedelta(days=250), quantidade=120)
        
        lote1_p5 = Lote(produto=produto5, codigo_lote='VITC001', data_validade=date.today() + timedelta(days=500), quantidade=200)
        
        lote1_p6 = Lote(produto=produto6, codigo_lote='IBU001', data_validade=date.today() + timedelta(days=100), quantidade=5)
        
        lote1_p7 = Lote(produto=produto7, codigo_lote='SORO001', data_validade=date.today() + timedelta(days=700), quantidade=300)

        db.session.add_all([lote1_p1, lote2_p1, lote1_p2, lote1_p3, lote2_p3, lote1_p4, lote1_p5, lote1_p6, lote1_p7])
        db.session.commit()

if __name__ == '__main__':
    seed_data()
