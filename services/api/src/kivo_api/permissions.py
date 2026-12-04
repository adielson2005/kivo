"""
Permissões por perfil (RBAC). O painel esconde o que a pessoa não pode fazer, mas quem
decide é sempre a API: toda rota administrativa confere a permissão aqui.
"""

from enum import StrEnum


class Perm(StrEnum):
    PANEL = "panel"  # entrar no painel administrativo
    CONTENT_READ = "content.read"
    CONTENT_EDIT = "content.edit"  # criar e editar rascunhos, enviar para revisão
    CONTENT_REVIEW = "content.review"  # aprovar e publicar, ou devolver para ajustes
    CONTENT_ARCHIVE = "content.archive"  # tirar do ar e devolver ao rascunho
    USERS_READ = "users.read"
    USERS_ROLES = "users.roles"
    AUDIT_READ = "audit.read"
    BILLING_READ = "billing.read"  # ver assinaturas, pagamentos e pedidos de escolas
    BILLING_MANAGE = "billing.manage"  # escolas (vagas, ativação, link de pagamento) e reembolsos


_STAFF = {Perm.PANEL, Perm.CONTENT_READ}

PERMISSIONS: dict[str, frozenset[Perm]] = {
    "student": frozenset(),
    "guardian": frozenset(),
    # Professor e editor escrevem; o revisor técnico aprova. Ninguém aprova o que ele mesmo editou.
    "teacher": frozenset(_STAFF | {Perm.CONTENT_EDIT}),
    "editor": frozenset(_STAFF | {Perm.CONTENT_EDIT}),
    "reviewer": frozenset(_STAFF | {Perm.CONTENT_REVIEW}),
    "moderator": frozenset(_STAFF),
    "support": frozenset(_STAFF | {Perm.USERS_READ, Perm.BILLING_READ}),
    "admin": frozenset(Perm),
    # O dono pode tudo que o admin pode; a diferença é a proteção (admin.py), não a permissão.
    "owner": frozenset(Perm),
}

#: Perfis com acesso ao painel (têm a permissão PANEL). Usado na tela de gestão de acessos.
STAFF_ROLES = tuple(role for role, perms in PERMISSIONS.items() if Perm.PANEL in perms)

#: Perfis que o painel pode conceder a alguém. `owner` fica de fora de propósito: só nasce do
#: KIVO_OWNER_EMAIL, para que ninguém crie outro dono nem se promova a dono pela tela.
ASSIGNABLE_ROLES = tuple(role for role in PERMISSIONS if role != "owner")


def permissions_of(role: str) -> frozenset[Perm]:
    return PERMISSIONS.get(role, frozenset())


def can(role: str, perm: Perm) -> bool:
    return perm in permissions_of(role)
