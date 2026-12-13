from flask import Blueprint, request, jsonify, session, current_app

from app import db
from app.models import Usuario, HistoricoEstoque
from .auth_routes import login_required, admin_required

bp_usuarios = Blueprint('usuarios', __name__)

SENHA_MINIMA = 6
ERRO_INTERNO = 'Erro interno. Tente novamente mais tarde.'


def _normalizar_email(email):
    return (email or '').strip().lower()


@bp_usuarios.route('', methods=['POST'])
@login_required
@admin_required
def create_usuario():
    data = request.get_json(silent=True) or {}

    nome = (data.get('nome') or '').strip()
    email = _normalizar_email(data.get('email'))
    senha = data.get('senha') or ''

    if not nome or not email or not senha:
        return jsonify({'erro': 'Dados incompletos (nome, email e senha são obrigatórios).'}), 400
    if len(senha) < SENHA_MINIMA:
        return jsonify({'erro': f'A senha deve ter pelo menos {SENHA_MINIMA} caracteres.'}), 400
    if Usuario.query.filter_by(email=email).first():
        return jsonify({'erro': 'Este email já está cadastrado.'}), 409

    try:
        novo_usuario = Usuario(nome=nome, email=email, is_admin=bool(data.get('is_admin', False)))
        novo_usuario.set_password(senha)
        db.session.add(novo_usuario)
        db.session.commit()
    except Exception:
        db.session.rollback()
        current_app.logger.exception('Erro ao criar usuário')
        return jsonify({'erro': ERRO_INTERNO}), 500

    return jsonify(novo_usuario.to_dict()), 201


@bp_usuarios.route('', methods=['GET'])
@login_required
@admin_required
def get_all_usuarios():
    usuarios = Usuario.query.order_by(Usuario.nome).all()
    return jsonify([u.to_dict() for u in usuarios]), 200


@bp_usuarios.route('/<int:id>', methods=['GET'])
@login_required
@admin_required
def get_usuario_by_id(id):
    usuario = db.session.get(Usuario, id)
    if not usuario:
        return jsonify({'erro': 'Usuário não encontrado.'}), 404
    return jsonify(usuario.to_dict()), 200


@bp_usuarios.route('/<int:id>', methods=['PUT'])
@login_required
@admin_required
def update_usuario(id):
    usuario = db.session.get(Usuario, id)
    if not usuario:
        return jsonify({'erro': 'Usuário não encontrado.'}), 404

    data = request.get_json(silent=True) or {}

    if 'email' in data:
        novo_email = _normalizar_email(data.get('email'))
        if not novo_email:
            return jsonify({'erro': 'O email não pode ficar vazio.'}), 400
        if novo_email != usuario.email and Usuario.query.filter_by(email=novo_email).first():
            return jsonify({'erro': 'Email já cadastrado por outro usuário.'}), 409
        usuario.email = novo_email

    if 'nome' in data:
        nome = (data.get('nome') or '').strip()
        if not nome:
            return jsonify({'erro': 'O nome não pode ficar vazio.'}), 400
        usuario.nome = nome

    if 'is_admin' in data:
        novo_is_admin = bool(data.get('is_admin'))
        if usuario.id == session.get('user_id') and not novo_is_admin:
            return jsonify({'erro': 'Você não pode remover o seu próprio perfil de administrador.'}), 400
        usuario.is_admin = novo_is_admin

    try:
        db.session.commit()
    except Exception:
        db.session.rollback()
        current_app.logger.exception('Erro ao atualizar usuário %s', id)
        return jsonify({'erro': ERRO_INTERNO}), 500

    # Mantém o nome exibido no menu atualizado quando o admin edita o próprio cadastro
    if usuario.id == session.get('user_id'):
        session['username'] = usuario.nome

    return jsonify(usuario.to_dict()), 200


@bp_usuarios.route('/<int:id>', methods=['DELETE'])
@login_required
@admin_required
def delete_usuario(id):
    usuario = db.session.get(Usuario, id)
    if not usuario:
        return jsonify({'erro': 'Usuário não encontrado.'}), 404

    if usuario.id == session.get('user_id'):
        return jsonify({'erro': 'Você não pode excluir o seu próprio usuário.'}), 400

    if db.session.query(HistoricoEstoque.id).filter_by(usuario_id=usuario.id).first():
        return jsonify({'erro': 'Não é possível excluir: este usuário possui movimentações no histórico.'}), 409

    try:
        db.session.delete(usuario)
        db.session.commit()
    except Exception:
        db.session.rollback()
        current_app.logger.exception('Erro ao excluir usuário %s', id)
        return jsonify({'erro': ERRO_INTERNO}), 500

    return jsonify({'mensagem': 'Usuário excluído com sucesso.'}), 200
