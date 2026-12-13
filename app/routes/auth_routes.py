from flask import Blueprint, render_template, request, redirect, url_for, session, flash
from functools import wraps
from app.models import Usuario

bp_auth = Blueprint('auth', __name__)

def login_required(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'logged_in' not in session:
            flash('Por favor, faça login para acessar esta página.', 'warning')
            return redirect(url_for('auth.login'))
        return f(*args, **kwargs)
    return decorated_function

@bp_auth.route('/login', methods=['GET', 'POST'])
def login():
    error = None
    if request.method == 'POST':
        email = request.form['username']
        password = request.form['password']
        
        user = Usuario.query.filter_by(email=email).first()
        
        if user and user.check_password(password):
            session['logged_in'] = True
            session['user_id'] = user.id
            session['username'] = user.nome
            session['is_admin'] = user.is_admin
            flash('Login realizado com sucesso!', 'success')
            return redirect(url_for('views.index'))
        else:
            error = 'Email ou senha inválidos.'
            
    if 'logged_in' in session:
        return redirect(url_for('views.index'))

    return render_template('login.html', error=error)

@bp_auth.route('/logout')
def logout():
    session.pop('logged_in', None)
    session.pop('user_id', None)
    session.pop('username', None)
    session.pop('is_admin', None)
    flash('Você foi desconectado.', 'info')
    return redirect(url_for('auth.login'))