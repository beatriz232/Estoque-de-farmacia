import os
from dotenv import load_dotenv

BASE_DIR = os.path.abspath(os.path.dirname(__file__))

load_dotenv(os.path.join(BASE_DIR, '.env'))


class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY')
    if not SECRET_KEY:
        raise RuntimeError(
            'SECRET_KEY não definida. Copie o arquivo .env.example para .env '
            'e preencha a variável SECRET_KEY.'
        )

    # SQLite por padrão; para MySQL use DATABASE_URL=mysql+pymysql://usuario:senha@host/banco
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or \
        'sqlite:///' + os.path.join(BASE_DIR, 'app.db')
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Regras de alerta
    ESTOQUE_MINIMO = 10            # produto com estoque disponível <= este valor gera alerta
    DIAS_ALERTA_VENCIMENTO = 30    # lotes que vencem dentro deste prazo geram alerta
