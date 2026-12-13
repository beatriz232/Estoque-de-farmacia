from datetime import date, timedelta

from flask import Blueprint, jsonify, current_app

from app.models import Produto, Lote
from .auth_routes import login_required

bp_alertas = Blueprint('alertas', __name__)


def produtos_baixo_estoque():
    """Produtos cujo estoque disponível (lotes válidos) está no limite mínimo ou abaixo."""
    limite = current_app.config['ESTOQUE_MINIMO']
    produtos = Produto.query.order_by(Produto.nome).all()
    return [p for p in produtos if p.quantidade_disponivel <= limite]


def lotes_vencendo():
    """Lotes com saldo que vencem entre hoje e hoje + DIAS_ALERTA_VENCIMENTO."""
    hoje = date.today()
    data_limite = hoje + timedelta(days=current_app.config['DIAS_ALERTA_VENCIMENTO'])
    return Lote.query.join(Produto).filter(
        Lote.data_validade <= data_limite,
        Lote.data_validade >= hoje,
        Lote.quantidade > 0
    ).order_by(Lote.data_validade.asc()).all()


@bp_alertas.route('/baixo-estoque', methods=['GET'])
@login_required
def get_baixo_estoque():
    resultado = [
        {
            'id': p.id,
            'nome': p.nome,
            'fabricante': p.fabricante,
            'quantidade_total': p.quantidade_total,
            'quantidade_disponivel': p.quantidade_disponivel,
        }
        for p in produtos_baixo_estoque()
    ]
    return jsonify(resultado)


@bp_alertas.route('/vencimento', methods=['GET'])
@login_required
def get_alertas_vencimento():
    hoje = date.today()
    resultado = [
        {
            'id': lote.id,
            'produto_nome': lote.produto.nome,
            'codigo_lote': lote.codigo_lote,
            'data_validade': lote.data_validade.isoformat(),
            'quantidade': lote.quantidade,
            'dias_restantes': (lote.data_validade - hoje).days,
        }
        for lote in lotes_vencendo()
    ]
    return jsonify(resultado)
