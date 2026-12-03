"""País da conta e isenção do CPF para quem é de fora (geo.py): colunas country,
document_exempt, document_exempt_reason e document_waiver_requested_at em users.

As contas que já existem ficam sem país e sem isenção (document_exempt = false): nada muda
para elas — adolescentes e adultos continuam informando o CPF.

Revision ID: 0012
Revises: 0011
Create Date: 2026-12-03
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0012"
down_revision: str | None = "0011"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("users", sa.Column("country", sa.String(length=2), nullable=True))
    op.add_column(
        "users",
        sa.Column(
            "document_exempt", sa.Boolean(), nullable=False, server_default=sa.false()
        ),
    )
    op.add_column("users", sa.Column("document_exempt_reason", sa.String(length=8), nullable=True))
    op.add_column("users", sa.Column("document_waiver_requested_at", sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "document_waiver_requested_at")
    op.drop_column("users", "document_exempt_reason")
    op.drop_column("users", "document_exempt")
    op.drop_column("users", "country")
