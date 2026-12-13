from functools import wraps

from flask import (Blueprint, render_template, request, redirect, url_for,
                   session, flash, jsonify)

from app.models import Usuario

bp_auth = Blueprint('auth', __name__)


def _is_api_request():
    return request.path.startswith('/api/')


def login_required(f):
    """Exige sessão ativa. Em /api/ responde 401 em JSON; nas páginas redireciona ao login."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if not session.get('logged_in'):
            if _is_api_request():
                return jsonify({'erro': 'Autenticação necessária.'}), 401
            flash('Por favor, faça login para acessar esta página.', 'warning')
            return redirect(url_for('auth.login'))
        return f(*args, **kwargs)
    return decorated_function


def admin_required(f):
    """Exige perfil de administrador. Use sempre depois de @login_required."""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if not session.get('is_admin'):
            if _is_api_request():
                return jsonify({'erro': 'Acesso restrito a administradores.'}), 403
            flash('Acesso restrito a administradores.', 'error')
            return redirect(url_for('views.index'))
        return f(*args, **kwargs)
    return decorated_function


@bp_auth.route('/login', methods=['GET', 'POST'])
def login():
    if session.get('logged_in'):
        return redirect(url_for('views.index'))

    error = None
    if request.method == 'POST':
        email = request.form.get('username', '').strip().lower()
        password = request.form.get('password', '')

        user = Usuario.query.filter_by(email=email).first()

        if user and user.check_password(password):
            session.clear()
            session['logged_in'] = True
            session['user_id'] = user.id
            session['username'] = user.nome
            session['is_admin'] = bool(user.is_admin)
            flash(f'Bem-vindo(a), {user.nome}!', 'success')
            return redirect(url_for('views.index'))

        error = 'Email ou senha inválidos.'

    return render_template('login.html', error=error)


@bp_auth.route('/logout')
def logout():
    session.clear()
    flash('Você foi desconectado.', 'info')
    return redirect(url_for('auth.login'))
