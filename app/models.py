from datetime import date, datetime

from werkzeug.security import generate_password_hash, check_password_hash

from app import db


class Usuario(db.Model):
    __tablename__ = 'usuarios'
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    senha_hash = db.Column(db.String(256), nullable=False)
    is_admin = db.Column(db.Boolean, default=False)
    historico_movimentacoes = db.relationship('HistoricoEstoque', back_populates='usuario', lazy='dynamic')

    def set_password(self, senha):
        self.senha_hash = generate_password_hash(senha)

    def check_password(self, senha):
        return check_password_hash(self.senha_hash, senha)

    def to_dict(self):
        return {
            'id': self.id,
            'nome': self.nome,
            'email': self.email,
            'is_admin': bool(self.is_admin),
        }

    def __repr__(self):
        return f'<Usuario {self.nome}>'


class Produto(db.Model):
    __tablename__ = 'produtos'
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(255), nullable=False, unique=True)
    descricao = db.Column(db.Text, nullable=True)
    fabricante = db.Column(db.String(100), nullable=True)
    preco = db.Column(db.Float, nullable=False, default=0.0)
    lotes = db.relationship('Lote', back_populates='produto', lazy='dynamic', cascade="all, delete-orphan")

    @property
    def quantidade_total(self):
        """Soma de todos os lotes, inclusive os vencidos."""
        return sum(lote.quantidade for lote in self.lotes)

    @property
    def quantidade_disponivel(self):
        """Soma apenas dos lotes que ainda estão na validade (os únicos que podem ser vendidos)."""
        hoje = date.today()
        return sum(lote.quantidade for lote in self.lotes if lote.data_validade >= hoje)

    def to_dict(self):
        return {
            'id': self.id,
            'nome': self.nome,
            'descricao': self.descricao,
            'fabricante': self.fabricante,
            'preco': self.preco,
            'quantidade_total': self.quantidade_total,
            'quantidade_disponivel': self.quantidade_disponivel,
        }

    def __repr__(self):
        return f'<Produto {self.nome}>'


class Lote(db.Model):
    __tablename__ = 'lotes'
    id = db.Column(db.Integer, primary_key=True)
    codigo_lote = db.Column(db.String(100), nullable=False)
    data_validade = db.Column(db.Date, nullable=False)
    quantidade = db.Column(db.Integer, nullable=False, default=0)
    produto_id = db.Column(db.Integer, db.ForeignKey('produtos.id'), nullable=False)
    produto = db.relationship('Produto', back_populates='lotes')
    historico = db.relationship('HistoricoEstoque', back_populates='lote', lazy='dynamic', cascade="all, delete-orphan")

    def __repr__(self):
        return f'<Lote {self.codigo_lote} - Produto: {self.produto.nome}>'


class HistoricoEstoque(db.Model):
    __tablename__ = 'historico_estoque'
    id = db.Column(db.Integer, primary_key=True)
    # Horário local do servidor (antes era UTC e aparecia 3h adiantado na tela)
    timestamp = db.Column(db.DateTime, nullable=False, default=datetime.now)
    tipo_movimento = db.Column(db.Enum('Entrada', 'Saída', name='tipo_movimento_enum'), nullable=False)
    quantidade = db.Column(db.Integer, nullable=False)
    lote_id = db.Column(db.Integer, db.ForeignKey('lotes.id'), nullable=False)
    usuario_id = db.Column(db.Integer, db.ForeignKey('usuarios.id'), nullable=False)
    lote = db.relationship('Lote', back_populates='historico')
    usuario = db.relationship('Usuario', back_populates='historico_movimentacoes')

    def __repr__(self):
        return f'<Historico {self.id} - {self.lote.codigo_lote} - {self.tipo_movimento}>'
