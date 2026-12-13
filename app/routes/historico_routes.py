from flask import Blueprint, jsonify

from app.models import HistoricoEstoque, Lote, Produto, Usuario
from .auth_routes import login_required

bp_historico = Blueprint('historico', __name__)


@bp_historico.route('', methods=['GET'])
@login_required
def get_historico():
    historico_query = (
        HistoricoEstoque.query.join(Lote).join(Produto).join(Usuario)
        .order_by(HistoricoEstoque.timestamp.desc(), HistoricoEstoque.id.desc())
        .limit(200).all()
    )

    resultado = [
        {
            'id': item.id,
            'timestamp': item.timestamp.isoformat(timespec='seconds'),
            'tipo_movimento': item.tipo_movimento,
            'quantidade': item.quantidade,
            'produto_nome': item.lote.produto.nome,
            'codigo_lote': item.lote.codigo_lote,
            'data_validade': item.lote.data_validade.isoformat(),
            'usuario_nome': item.usuario.nome,
        }
        for item in historico_query
    ]
    return jsonify(resultado)
