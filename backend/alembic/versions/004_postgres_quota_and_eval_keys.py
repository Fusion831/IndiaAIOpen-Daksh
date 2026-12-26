from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "004_postgres_quota_and_eval_keys"
down_revision: str | None = "003_g2_brand_configs"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "conversations",
        sa.Column("encrypted_tenant_key", sa.Text(), nullable=True),
    )
    op.add_column(
        "conversations",
        sa.Column("tenant_key_expires_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_table(
        "llm_quota_daily",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("model", sa.Text(), nullable=False),
        sa.Column("quota_date", sa.Text(), nullable=False),
        sa.Column("daily_used", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("exhausted_resets_at", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("model", "quota_date", name="uq_llm_quota_daily_model_date"),
    )


def downgrade() -> None:
    op.drop_table("llm_quota_daily")
    op.drop_column("conversations", "tenant_key_expires_at")
    op.drop_column("conversations", "encrypted_tenant_key")
