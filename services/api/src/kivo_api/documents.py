"""
CPF da conta: uma pessoa, uma conta.

- O cadastro não pede CPF. Depois de criada, a conta (adolescentes e adultos) precisa
  informar o CPF para continuar; contas de crianças não pedem (LGPD: só o necessário).
- **Nunca guardamos o CPF.** Guardamos uma impressão dele (HMAC-SHA256 com um segredo do
  servidor, `KIVO_DOCUMENT_PEPPER`) e os 2 últimos dígitos, para a pessoa reconhecer o
  dela. A impressão é única no banco: o mesmo CPF não entra em duas contas. Sem o segredo,
  quem copiasse o banco não conseguiria testar os ~10 bilhões de CPFs possíveis.
- A Carteira de Identidade Nacional (o RG novo) usa o próprio CPF como número: conferir o
  CPF já cobre o documento de identidade.
- Excluir a conta libera o CPF (a impressão sai junto com a conta).
- Tentativa de usar um CPF que já está em outra conta fica registrada (DocumentAttempt) para
  o painel acompanhar; várias seguidas travam a conta que tenta.
"""

import hashlib
import hmac
import re

from .config import Settings

KIND = "cpf"
NON_DIGITS = re.compile(r"\D")


def normalize_cpf(value: str) -> str:
    """Só os dígitos (o app pode mandar com pontos e traço)."""
    return NON_DIGITS.sub("", value or "")


def _check_digit(digits: str) -> int:
    weight = len(digits) + 1
    total = sum(int(d) * (weight - i) for i, d in enumerate(digits))
    rest = total % 11
    return 0 if rest < 2 else 11 - rest


def cpf_error(value: str) -> str | None:
    """A mensagem do erro, ou None se o CPF é válido (dígitos verificadores certos)."""
    cpf = normalize_cpf(value)
    if not cpf:
        return "Informe o seu CPF."
    if len(cpf) != 11:
        return "O CPF tem 11 números."
    # 000.000.000-00, 111.111.111-11…: passam na conta, mas não existem.
    if cpf == cpf[0] * 11:
        return "Esse CPF não é válido. Confira os números."
    if _check_digit(cpf[:9]) != int(cpf[9]) or _check_digit(cpf[:10]) != int(cpf[10]):
        return "Esse CPF não é válido. Confira os números."
    return None


def digest(settings: Settings, cpf: str) -> str:
    """Impressão do CPF (HMAC-SHA256 com o segredo do servidor). O mesmo CPF, a mesma impressão."""
    message = f"{KIND}:{normalize_cpf(cpf)}".encode()
    return hmac.new(settings.document_key, message, hashlib.sha256).hexdigest()


def hint(cpf: str) -> str:
    """Os 2 últimos dígitos (o resto não é guardado)."""
    return normalize_cpf(cpf)[-2:]


def masked(last_two: str | None) -> str | None:
    """Como o CPF aparece na tela: •••.•••.•••-12."""
    return f"•••.•••.•••-{last_two}" if last_two else None
