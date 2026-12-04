"""Perfil dono (owner): o administrador protegido do painel.

Revision ID: 0013
Revises: 0012
Create Date: 2026-12-04
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0013"
down_revision: str | None = "0012"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

OLD_ROLES = (
    "role IN ('student', 'guardian', 'teacher', 'editor', 'reviewer', 'moderator', 'support', 'admin')"
)
NEW_ROLES = (
    "role IN ('student', 'guardian', 'teacher', 'editor', 'reviewer', 'moderator', "
    "'support', 'admin', 'owner')"
)


def upgrade() -> None:
    # O SQLite não troca CHECK no lugar: o modo batch recria a tabela com a regra nova.
    with op.batch_alter_table("users") as batch:
        batch.drop_constraint("ck_users_role", type_="check")
        batch.create_check_constraint("ck_users_role", NEW_ROLES)


def downgrade() -> None:
    # Sem o perfil dono, quem for dono volta a ser admin antes de a regra antiga valer de novo.
    op.execute("UPDATE users SET role = 'admin' WHERE role = 'owner'")
    with op.batch_alter_table("users") as batch:
        batch.drop_constraint("ck_users_role", type_="check")
        batch.create_check_constraint("ck_users_role", OLD_ROLES)
