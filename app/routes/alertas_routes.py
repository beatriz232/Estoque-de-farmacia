from flask import Blueprint, jsonify
from app import db
from app.models import Produto, Lote
from .auth_routes import login_required
from datetime import date, timedelta

bp_alertas = Blueprint('alertas', __name__)

@bp_alertas.route('/baixo-estoque', methods=['GET'])
@login_required
def get_baixo_estoque():
    try:
        produtos = Produto.query.order_by(Produto.nome).all()
        
        produtos_baixo_estoque = [p for p in produtos if p.quantidade_total <= 10]

        resultado = [
            {
                "id": p.id,
                "nome": p.nome,
                "fabricante": p.fabricante,
                "quantidade_total": p.quantidade_total
            }
            for p in produtos_baixo_estoque
        ]
        
        return jsonify(resultado)
    except Exception as e:
        return jsonify({"erro": f"Erro ao buscar alertas de estoque: {str(e)}"}), 500

@bp_alertas.route('/vencimento', methods=['GET'])
@login_required
def get_alertas_vencimento():
    dias_para_vencimento = 30
    data_limite = date.today() + timedelta(days=dias_para_vencimento)

    lotes_vencendo = Lote.query.join(Produto).filter(
        Lote.data_validade <= data_limite,
        Lote.data_validade >= date.today(),
        Lote.quantidade > 0
    ).order_by(Lote.data_validade.asc()).all()

    resultado = [
        {
            "id": lote.id,
            "produto_nome": lote.produto.nome,
            "codigo_lote": lote.codigo_lote,
            "data_validade": lote.data_validade.isoformat(),
            "quantidade": lote.quantidade,
            "dias_restantes": (lote.data_validade - date.today()).days
        }
        for lote in lotes_vencendo
    ]

    return jsonify(resultado)
