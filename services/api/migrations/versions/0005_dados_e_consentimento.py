"""Conta guarda preferências, biblioteca e os consentimentos (LGPD).

Revision ID: 0005
Revises: 0004
Create Date: 2026-11-13
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

NULLABLE_JSON = sa.JSON(none_as_null=True).with_variant(postgresql.JSONB(none_as_null=True), "postgresql")


def upgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.add_column(sa.Column("preferences", NULLABLE_JSON, nullable=True))
        batch.add_column(sa.Column("library", NULLABLE_JSON, nullable=True))
        batch.add_column(sa.Column("terms_version", sa.String(16), nullable=True))
        batch.add_column(sa.Column("terms_accepted_at", sa.DateTime(timezone=True), nullable=True))
        batch.add_column(sa.Column("guardian_consent_at", sa.DateTime(timezone=True), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("users") as batch:
        for column in ("guardian_consent_at", "terms_accepted_at", "terms_version", "library", "preferences"):
            batch.drop_column(column)
