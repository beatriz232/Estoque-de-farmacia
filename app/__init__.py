from datetime import date

from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from config import Config

db = SQLAlchemy()
migrate = Migrate()


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    db.init_app(app)
    migrate.init_app(app, db)

    from .routes.views_routes import bp_views
    app.register_blueprint(bp_views, url_prefix='/')

    from .routes.produtos_routes import bp_produtos
    app.register_blueprint(bp_produtos, url_prefix='/api/produtos')

    from .routes.estoque_routes import bp_estoque
    app.register_blueprint(bp_estoque, url_prefix='/api/estoque')

    from .routes.usuarios_routes import bp_usuarios
    app.register_blueprint(bp_usuarios, url_prefix='/api/usuarios')

    from .routes.historico_routes import bp_historico
    app.register_blueprint(bp_historico, url_prefix='/api/historico')

    from .routes.alertas_routes import bp_alertas
    app.register_blueprint(bp_alertas, url_prefix='/api/alertas')

    from .routes.auth_routes import bp_auth
    app.register_blueprint(bp_auth, url_prefix='/')

    from . import models  # noqa: F401

    @app.context_processor
    def inject_globals():
        return {'ano_atual': date.today().year}

    return app
