from datetime import date

from flask import Blueprint, request, jsonify, current_app
from sqlalchemy.exc import IntegrityError

from app import db
from app.models import Produto, Lote, HistoricoEstoque
from .auth_routes import login_required

bp_produtos = Blueprint('produtos', __name__)

ERRO_INTERNO = 'Erro interno. Tente novamente mais tarde.'
ERRO_NOME_DUPLICADO = 'Já existe um produto com este nome.'


def _validar_preco(valor):
    """Converte o preço; devolve (preco, None) ou (None, mensagem de erro)."""
    try:
        preco = float(valor)
    except (TypeError, ValueError):
        return None, 'Preço inválido.'
    if preco < 0:
        return None, 'O preço não pode ser negativo.'
    return round(preco, 2), None


def _nome_em_uso(nome, ignorar_id=None):
    query = Produto.query.filter(db.func.lower(Produto.nome) == nome.lower())
    if ignorar_id is not None:
        query = query.filter(Produto.id != ignorar_id)
    return db.session.query(query.exists()).scalar()


def _salvar():
    """Commit com tratamento de nome duplicado (409) e erro inesperado (500)."""
    try:
        db.session.commit()
        return None
    except IntegrityError:
        db.session.rollback()
        return jsonify({'erro': ERRO_NOME_DUPLICADO}), 409
    except Exception:
        db.session.rollback()
        current_app.logger.exception('Erro ao salvar produto')
        return jsonify({'erro': ERRO_INTERNO}), 500


@bp_produtos.route('', methods=['POST'])
@login_required
def create_produto():
    data = request.get_json(silent=True) or {}

    nome = (data.get('nome') or '').strip()
    if not nome or data.get('preco') in (None, ''):
        return jsonify({'erro': 'Dados incompletos (nome e preço são obrigatórios).'}), 400

    preco, erro = _validar_preco(data.get('preco'))
    if erro:
        return jsonify({'erro': erro}), 400

    if _nome_em_uso(nome):
        return jsonify({'erro': ERRO_NOME_DUPLICADO}), 409

    novo_produto = Produto(
        nome=nome,
        descricao=(data.get('descricao') or '').strip() or None,
        fabricante=(data.get('fabricante') or '').strip() or None,
        preco=preco,
    )
    db.session.add(novo_produto)

    falha = _salvar()
    if falha:
        return falha
    return jsonify(novo_produto.to_dict()), 201


@bp_produtos.route('', methods=['GET'])
@login_required
def get_all_produtos():
    produtos = Produto.query.order_by(Produto.nome).all()
    return jsonify([p.to_dict() for p in produtos]), 200


@bp_produtos.route('/<int:id>', methods=['GET'])
@login_required
def get_produto_by_id(id):
    produto = db.session.get(Produto, id)
    if not produto:
        return jsonify({'erro': 'Produto não encontrado.'}), 404
    return jsonify(produto.to_dict()), 200


@bp_produtos.route('/<int:id>', methods=['PUT'])
@login_required
def update_produto(id):
    produto = db.session.get(Produto, id)
    if not produto:
        return jsonify({'erro': 'Produto não encontrado.'}), 404

    data = request.get_json(silent=True) or {}

    if 'nome' in data:
        nome = (data.get('nome') or '').strip()
        if not nome:
            return jsonify({'erro': 'O nome não pode ficar vazio.'}), 400
        if _nome_em_uso(nome, ignorar_id=produto.id):
            return jsonify({'erro': ERRO_NOME_DUPLICADO}), 409
        produto.nome = nome

    if 'preco' in data:
        preco, erro = _validar_preco(data.get('preco'))
        if erro:
            return jsonify({'erro': erro}), 400
        produto.preco = preco

    if 'descricao' in data:
        produto.descricao = (data.get('descricao') or '').strip() or None
    if 'fabricante' in data:
        produto.fabricante = (data.get('fabricante') or '').strip() or None

    falha = _salvar()
    if falha:
        return falha
    return jsonify(produto.to_dict()), 200


@bp_produtos.route('/<int:id>', methods=['DELETE'])
@login_required
def delete_produto(id):
    produto = db.session.get(Produto, id)
    if not produto:
        return jsonify({'erro': 'Produto não encontrado.'}), 404

    # Preserva a rastreabilidade: produto com movimentações não pode ser apagado
    tem_movimentacao = db.session.query(
        HistoricoEstoque.query.join(Lote).filter(Lote.produto_id == produto.id).exists()
    ).scalar()
    if tem_movimentacao:
        return jsonify({'erro': 'Não é possível excluir: este produto possui movimentações no histórico.'}), 409

    try:
        db.session.delete(produto)  # lotes são removidos em cascata
        db.session.commit()
    except Exception:
        db.session.rollback()
        current_app.logger.exception('Erro ao excluir produto %s', id)
        return jsonify({'erro': ERRO_INTERNO}), 500

    return jsonify({'mensagem': 'Produto excluído com sucesso.'}), 200


@bp_produtos.route('/<int:id>/lotes', methods=['GET'])
@login_required
def get_lotes_by_produto_id(id):
    produto = db.session.get(Produto, id)
    if not produto:
        return jsonify({'erro': 'Produto não encontrado.'}), 404

    lotes = Lote.query.filter(
        Lote.produto_id == produto.id,
        Lote.quantidade > 0,
        Lote.data_validade >= date.today()
    ).order_by(Lote.data_validade.asc()).all()

    output = [
        {
            'id': lote.id,
            'codigo_lote': lote.codigo_lote,
            'data_validade': lote.data_validade.isoformat(),
            'quantidade': lote.quantidade,
        }
        for lote in lotes
    ]
    return jsonify(output), 200
