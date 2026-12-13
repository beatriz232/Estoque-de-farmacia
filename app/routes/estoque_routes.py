from flask import Blueprint, request, jsonify, session
from app import db
from app.models import Produto, Lote, HistoricoEstoque
from .auth_routes import login_required
from datetime import datetime, date

bp_estoque = Blueprint('estoque', __name__)

@bp_estoque.route('/entrada', methods=['POST'])
@login_required
def entrada_de_estoque():
    data = request.get_json()
    user_id = session.get('user_id')
    produto_id = data.get('produto_id')
    codigo_lote = data.get('codigo_lote')
    data_validade_str = data.get('data_validade')
    quantidade = data.get('quantidade')

    if not all([produto_id, codigo_lote, data_validade_str, quantidade, user_id]):
        return jsonify({'erro': 'Todos os campos são obrigatórios'}), 400

    try:
        quantidade = int(quantidade)
        data_validade = datetime.strptime(data_validade_str, '%Y-%m-%d').date()
        if quantidade <= 0:
            return jsonify({'erro': 'A quantidade deve ser um número positivo.'}), 400
    except (ValueError, TypeError):
        return jsonify({'erro': 'Formato de dados inválido para quantidade ou data.'}), 400

    produto = Produto.query.get(produto_id)
    if not produto:
        return jsonify({'erro': 'Produto não encontrado'}), 404

    lote = Lote.query.filter_by(produto_id=produto.id, codigo_lote=codigo_lote).first()

    if lote:
        lote.quantidade += quantidade
    else:
        lote = Lote(
            produto_id=produto.id,
            codigo_lote=codigo_lote,
            data_validade=data_validade,
            quantidade=quantidade
        )
        db.session.add(lote)
    
    db.session.flush()

    historico = HistoricoEstoque(
        tipo_movimento='Entrada',
        quantidade=quantidade,
        lote_id=lote.id,
        usuario_id=user_id
    )
    db.session.add(historico)
    
    db.session.commit()

    return jsonify({
        'mensagem': f'Entrada de {quantidade} unidade(s) do lote {lote.codigo_lote} registrada.',
        'produto_nome': produto.nome,
        'novo_estoque_total': produto.quantidade_total
    }), 200

@bp_estoque.route('/saida', methods=['POST'])
@login_required
def saida_de_estoque():
    data = request.get_json()
    user_id = session.get('user_id')
    produto_id = data.get('produto_id')
    quantidade_a_remover = data.get('quantidade')

    if not all([produto_id, quantidade_a_remover, user_id]):
        return jsonify({'erro': 'ID do produto e quantidade são obrigatórios'}), 400

    try:
        quantidade_a_remover = int(quantidade_a_remover)
        if quantidade_a_remover <= 0:
            return jsonify({'erro': 'A quantidade deve ser um número positivo.'}), 400
    except (ValueError, TypeError):
        return jsonify({'erro': 'A quantidade deve ser um número inteiro.'}), 400

    produto = Produto.query.get(produto_id)
    if not produto:
        return jsonify({'erro': 'Produto não encontrado'}), 404

    if produto.quantidade_total < quantidade_a_remover:
        return jsonify({
            'erro': f'Estoque total insuficiente para o produto "{produto.nome}".',
            'estoque_atual': produto.quantidade_total
        }), 400

    lotes_validos = Lote.query.filter(
        Lote.produto_id == produto.id,
        Lote.quantidade > 0,
        Lote.data_validade >= date.today()
    ).order_by(Lote.data_validade.asc()).all()

    quantidade_removida = 0
    for lote in lotes_validos:
        if quantidade_removida >= quantidade_a_remover:
            break

        a_remover_deste_lote = min(lote.quantidade, quantidade_a_remover - quantidade_removida)
        
        lote.quantidade -= a_remover_deste_lote
        quantidade_removida += a_remover_deste_lote

        historico = HistoricoEstoque(
            tipo_movimento='Saída',
            quantidade=a_remover_deste_lote,
            lote_id=lote.id,
            usuario_id=user_id
        )
        db.session.add(historico)

    if quantidade_removida < quantidade_a_remover:
        db.session.rollback()
        return jsonify({'erro': 'Não foi possível remover a quantidade desejada de lotes válidos (verifique datas de validade).'}), 400

    db.session.commit()

    return jsonify({
        'mensagem': f'Saída de {quantidade_removida} unidade(s) do produto "{produto.nome}" registrada com sucesso (FEFO).',
        'novo_estoque_total': produto.quantidade_total
    }), 200