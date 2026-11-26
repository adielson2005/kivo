"""Boca do mascote: formas da boca ao longo de cada áudio da voz do app (lipsync.py).

Revision ID: 0009
Revises: 0008
Create Date: 2026-11-25
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0009"
down_revision: str | None = "0008"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("speech_audio", sa.Column("mouth", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("speech_audio", "mouth")
