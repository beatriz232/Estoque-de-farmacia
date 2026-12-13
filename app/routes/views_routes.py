from flask import Blueprint, render_template, jsonify
from .auth_routes import login_required, admin_required
from app.models import Produto, Usuario
from app import db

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
    try:
        total_usuarios = db.session.query(Usuario).count()
        produtos = db.session.query(Produto).all()
        total_produtos = len(produtos)
        
        baixo_estoque_count = sum(1 for p in produtos if p.quantidade_total <= 10)

        stats = {
            "total_usuarios": total_usuarios,
            "total_produtos": total_produtos,
            "baixo_estoque": baixo_estoque_count
        }
        return jsonify(stats)
    except Exception as e:
        return jsonify({"erro": f"Erro ao calcular estatísticas: {str(e)}"}), 500