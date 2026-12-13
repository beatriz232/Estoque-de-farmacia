from datetime import datetime, date

from flask import Blueprint, request, jsonify, session, current_app

from app import db
from app.models import Produto, Lote, HistoricoEstoque
from .auth_routes import login_required

bp_estoque = Blueprint('estoque', __name__)

ERRO_INTERNO = 'Erro interno. Tente novamente mais tarde.'


@bp_estoque.route('/entrada', methods=['POST'])
@login_required
def entrada_de_estoque():
    data = request.get_json(silent=True) or {}
    user_id = session.get('user_id')
    produto_id = data.get('produto_id')
    codigo_lote = (data.get('codigo_lote') or '').strip()
    data_validade_str = data.get('data_validade')
    quantidade = data.get('quantidade')

    if not all([produto_id, codigo_lote, data_validade_str, quantidade, user_id]):
        return jsonify({'erro': 'Todos os campos são obrigatórios.'}), 400

    try:
        quantidade = int(quantidade)
        data_validade = datetime.strptime(data_validade_str, '%Y-%m-%d').date()
    except (ValueError, TypeError):
        return jsonify({'erro': 'Formato de dados inválido para quantidade ou data.'}), 400

    if quantidade <= 0:
        return jsonify({'erro': 'A quantidade deve ser um número positivo.'}), 400

    if data_validade < date.today():
        return jsonify({'erro': 'Não é possível dar entrada em um lote já vencido.'}), 400

    produto = db.session.get(Produto, produto_id)
    if not produto:
        return jsonify({'erro': 'Produto não encontrado.'}), 404

    lote = Lote.query.filter_by(produto_id=produto.id, codigo_lote=codigo_lote).first()

    if lote:
        # Mesmo código de lote = mesmo lote de fabricação, logo a validade tem que ser a mesma
        if lote.data_validade != data_validade:
            return jsonify({
                'erro': (f'O lote {lote.codigo_lote} já existe com validade '
                         f'{lote.data_validade.strftime("%d/%m/%Y")}. '
                         'Confira o código ou a data de validade.')
            }), 409
        lote.quantidade += quantidade
    else:
        lote = Lote(
            produto_id=produto.id,
            codigo_lote=codigo_lote,
            data_validade=data_validade,
            quantidade=quantidade,
        )
        db.session.add(lote)

    try:
        db.session.flush()
        db.session.add(HistoricoEstoque(
            tipo_movimento='Entrada',
            quantidade=quantidade,
            lote_id=lote.id,
            usuario_id=user_id,
        ))
        db.session.commit()
    except Exception:
        db.session.rollback()
        current_app.logger.exception('Erro ao registrar entrada de estoque')
        return jsonify({'erro': ERRO_INTERNO}), 500

    return jsonify({
        'mensagem': f'Entrada de {quantidade} unidade(s) do lote {lote.codigo_lote} registrada.',
        'produto_nome': produto.nome,
        'novo_estoque_total': produto.quantidade_total,
        'novo_estoque_disponivel': produto.quantidade_disponivel,
    }), 200


@bp_estoque.route('/saida', methods=['POST'])
@login_required
def saida_de_estoque():
    data = request.get_json(silent=True) or {}
    user_id = session.get('user_id')
    produto_id = data.get('produto_id')
    quantidade_a_remover = data.get('quantidade')

    if not all([produto_id, quantidade_a_remover, user_id]):
        return jsonify({'erro': 'ID do produto e quantidade são obrigatórios.'}), 400

    try:
        quantidade_a_remover = int(quantidade_a_remover)
    except (ValueError, TypeError):
        return jsonify({'erro': 'A quantidade deve ser um número inteiro.'}), 400
    if quantidade_a_remover <= 0:
        return jsonify({'erro': 'A quantidade deve ser um número positivo.'}), 400

    produto = db.session.get(Produto, produto_id)
    if not produto:
        return jsonify({'erro': 'Produto não encontrado.'}), 404

    # Só lotes dentro da validade podem ser vendidos
    disponivel = produto.quantidade_disponivel
    if disponivel < quantidade_a_remover:
        return jsonify({
            'erro': f'Estoque disponível insuficiente para "{produto.nome}" '
                    f'(disponível: {disponivel}; lotes vencidos não entram na conta).',
            'estoque_disponivel': disponivel,
        }), 400

    # FEFO: First Expired, First Out — sai primeiro o lote que vence antes
    lotes_validos = Lote.query.filter(
        Lote.produto_id == produto.id,
        Lote.quantidade > 0,
        Lote.data_validade >= date.today()
    ).order_by(Lote.data_validade.asc(), Lote.id.asc()).all()

    quantidade_removida = 0
    try:
        for lote in lotes_validos:
            if quantidade_removida >= quantidade_a_remover:
                break

            a_remover_deste_lote = min(lote.quantidade, quantidade_a_remover - quantidade_removida)
            lote.quantidade -= a_remover_deste_lote
            quantidade_removida += a_remover_deste_lote

            db.session.add(HistoricoEstoque(
                tipo_movimento='Saída',
                quantidade=a_remover_deste_lote,
                lote_id=lote.id,
                usuario_id=user_id,
            ))

        if quantidade_removida < quantidade_a_remover:
            db.session.rollback()
            return jsonify({'erro': 'Não foi possível remover a quantidade desejada de lotes válidos.'}), 400

        db.session.commit()
    except Exception:
        db.session.rollback()
        current_app.logger.exception('Erro ao registrar saída de estoque')
        return jsonify({'erro': ERRO_INTERNO}), 500

    return jsonify({
        'mensagem': f'Saída de {quantidade_removida} unidade(s) do produto "{produto.nome}" registrada com sucesso (FEFO).',
        'novo_estoque_total': produto.quantidade_total,
        'novo_estoque_disponivel': produto.quantidade_disponivel,
    }), 200
