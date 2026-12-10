"""O motor de conversão (converter.py e companhia) fica na raiz do app: entra no sys.path para ser importado."""
import os
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
MOTOR = os.path.dirname(BASE)
if MOTOR not in sys.path:
    sys.path.insert(0, MOTOR)
