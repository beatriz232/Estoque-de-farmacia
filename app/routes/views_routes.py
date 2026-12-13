from flask import Blueprint, render_template, jsonify

from app import db
from app.models import Produto, Usuario
from .auth_routes import login_required, admin_required
from .alertas_routes import produtos_baixo_estoque, lotes_vencendo

bp_views = Blueprint('views', __name__)


@bp_views.route('/')
@login_required
def index():
    return render_template('dashboard.html')


@bp_views.route('/usuarios')
@login_required
@admin_required
def usuarios_page():
    return render_template('usuarios.html')


@bp_views.route('/produtos')
@login_required
def produtos_page():
    return render_template('produtos.html')


@bp_views.route('/estoque')
@login_required
def estoque_page():
    return render_template('estoque.html')


@bp_views.route('/historico')
@login_required
def historico_page():
    return render_template('historico.html')


@bp_views.route('/alertas')
@login_required
def alertas_page():
    return render_template('alertas.html')


@bp_views.route('/api/dashboard/stats')
@login_required
def dashboard_stats():
    return jsonify({
        'total_usuarios': db.session.query(Usuario).count(),
        'total_produtos': db.session.query(Produto).count(),
        'baixo_estoque': len(produtos_baixo_estoque()),
        'lotes_vencendo': len(lotes_vencendo()),
    })
