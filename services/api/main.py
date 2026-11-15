"""
Entrada da API na Vercel (Services): a Vercel procura um app FastAPI chamado `app` aqui.

Em qualquer outro lugar a API sobe pela fábrica (`uvicorn kivo_api.main:create_app --factory`,
como no Dockerfile); este arquivo só cria o app uma vez por instância da função.
"""

import sys
from pathlib import Path

# O código fica em src/ (layout de pacote); garante o import mesmo sem instalar o pacote.
sys.path.insert(0, str(Path(__file__).resolve().parent / "src"))

from kivo_api.main import create_app

app = create_app()
