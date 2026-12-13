from flask import Blueprint, request, jsonify
from app import db
from app.models import Produto, Lote
from .auth_routes import login_required
from datetime import date

bp_produtos = Blueprint('produtos', __name__)

@bp_produtos.route('', methods=['POST'])
@login_required
def create_produto():
    data = request.get_json()
    
    if not data or 'nome' not in data or 'preco' not in data:
        return jsonify({'erro': 'Dados incompletos (nome e preço são obrigatórios)'}), 400
    
    novo_produto = Produto(
        nome=data['nome'],
        descricao=data.get('descricao'),
        fabricante=data.get('fabricante'),
        preco=float(data['preco'])
    )
    
    db.session.add(novo_produto)
    db.session.commit()
    
    return jsonify({
        'id': novo_produto.id,
        'nome': novo_produto.nome,
        'fabricante': novo_produto.fabricante,
        'preco': novo_produto.preco
    }), 201

@bp_produtos.route('', methods=['GET'])
@login_required
def get_all_produtos():
    produtos = Produto.query.order_by(Produto.nome).all()
    
    output = [
        {
            'id': p.id, 
            'nome': p.nome, 
            'descricao': p.descricao,
            'fabricante': p.fabricante,
            'preco': p.preco,
            'quantidade_total': p.quantidade_total
        } 
        for p in produtos
    ]
    return jsonify(output), 200

@bp_produtos.route('/<int:id>', methods=['GET'])
@login_required
def get_produto_by_id(id):
    produto = Produto.query.get(id)
    if not produto:
        return jsonify({'erro': 'Produto não encontrado'}), 404
        
    return jsonify({
        'id': produto.id,
        'nome': produto.nome,
        'descricao': produto.descricao,
        'fabricante': produto.fabricante,
        'preco': produto.preco,
        'quantidade_total': produto.quantidade_total
    }), 200

@bp_produtos.route('/<int:id>', methods=['PUT'])
@login_required
def update_produto(id):
    produto = Produto.query.get(id)
    if not produto:
        return jsonify({'erro': 'Produto não encontrado'}), 404
        
    data = request.get_json()
    
    produto.nome = data.get('nome', produto.nome)
    produto.descricao = data.get('descricao', produto.descricao)
    produto.fabricante = data.get('fabricante', produto.fabricante)
    produto.preco = float(data.get('preco', produto.preco))
    
    db.session.commit()
    
    return jsonify({'id': produto.id, 'nome': produto.nome}), 200

@bp_produtos.route('/<int:id>', methods=['DELETE'])
@login_required
def delete_produto(id):
    produto = Produto.query.get(id)
    if not produto:
        return jsonify({'erro': 'Produto não encontrado'}), 404
        
    db.session.delete(produto)
    db.session.commit()
    
    return jsonify({'mensagem': 'Produto excluído com sucesso'}), 200

@bp_produtos.route('/<int:id>/lotes', methods=['GET'])
@login_required
def get_lotes_by_produto_id(id):
    produto = Produto.query.get(id)
    if not produto:
        return jsonify({'erro': 'Produto não encontrado'}), 404
    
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
            'quantidade': lote.quantidade
        }
        for lote in lotes
    ]
    return jsonify(output), 200