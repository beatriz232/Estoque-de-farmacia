from flask import Blueprint, request, jsonify
from app import db
from app.models import Usuario

bp_usuarios = Blueprint('usuarios', __name__)

@bp_usuarios.route('', methods=['POST'])
def create_usuario():
    try:
        data = request.get_json()
        
        if not data or 'nome' not in data or 'email' not in data or 'senha' not in data:
            return jsonify({'erro': 'Dados incompletos (nome, email e senha são obrigatórios)'}), 400
        
        if Usuario.query.filter_by(email=data['email']).first():
            return jsonify({'erro': 'Este email já está cadastrado'}), 409
            
        novo_usuario = Usuario(
            nome=data['nome'],
            email=data['email'],
            is_admin=data.get('is_admin', False)
        )
        novo_usuario.set_password(data['senha'])
        
        db.session.add(novo_usuario)
        db.session.commit()
        
        return jsonify({
            'id': novo_usuario.id,
            'nome': novo_usuario.nome,
            'email': novo_usuario.email,
            'is_admin': novo_usuario.is_admin
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'erro': f'Erro interno: {str(e)}'}), 500

@bp_usuarios.route('', methods=['GET'])
def get_all_usuarios():
    try:
        usuarios = Usuario.query.order_by(Usuario.nome).all()
        output = [
            {
                'id': u.id, 
                'nome': u.nome, 
                'email': u.email, 
                'is_admin': u.is_admin
            } 
            for u in usuarios
        ]
        return jsonify(output), 200
    except Exception as e:
        return jsonify({'erro': f'Erro interno: {str(e)}'}), 500

@bp_usuarios.route('/<int:id>', methods=['GET'])
def get_usuario_by_id(id):
    try:
        usuario = Usuario.query.get(id)
        if not usuario:
            return jsonify({'erro': 'Usuário não encontrado'}), 404
            
        return jsonify({
            'id': usuario.id,
            'nome': usuario.nome,
            'email': usuario.email,
            'is_admin': usuario.is_admin
        }), 200
    except Exception as e:
        return jsonify({'erro': f'Erro interno: {str(e)}'}), 500

@bp_usuarios.route('/<int:id>', methods=['PUT'])
def update_usuario(id):
    try:
        usuario = Usuario.query.get(id)
        if not usuario:
            return jsonify({'erro': 'Usuário não encontrado'}), 404
            
        data = request.get_json()
        
        novo_email = data.get('email')
        if novo_email and novo_email != usuario.email:
            if Usuario.query.filter_by(email=novo_email).first():
                return jsonify({'erro': 'Email já cadastrado por outro usuário'}), 409
        
        usuario.nome = data.get('nome', usuario.nome)
        usuario.email = data.get('email', usuario.email)
        usuario.is_admin = data.get('is_admin', usuario.is_admin)
        
        db.session.commit()
        return jsonify({'id': usuario.id, 'nome': usuario.nome, 'email': usuario.email}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'erro': f'Erro interno: {str(e)}'}), 500

@bp_usuarios.route('/<int:id>', methods=['DELETE'])
def delete_usuario(id):
    try:
        usuario = Usuario.query.get(id)
        if not usuario:
            return jsonify({'erro': 'Usuário não encontrado'}), 404
            
        db.session.delete(usuario)
        db.session.commit()
        
        return jsonify({'mensagem': 'Usuário excluído com sucesso'}), 200
        
    except Exception as e:
        db.session.rollback()
        if 'foreign key constraint' in str(e).lower():
            return jsonify({'erro': 'Não é possível excluir: Usuário está vinculado a outros registros.'}), 400
        return jsonify({'erro': f'Erro interno: {str(e)}'}), 500