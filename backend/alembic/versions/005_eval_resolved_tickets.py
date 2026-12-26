from collections.abc import Sequence

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

revision: str = "005_eval_resolved_tickets"
down_revision: str | None = "004_postgres_quota_and_eval_keys"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "eval_resolved_tickets",
        sa.Column("conversation_id", sa.Text(), nullable=False),
        sa.Column("awb", sa.Text(), nullable=False),
        sa.Column("action", sa.Text(), nullable=False),
        sa.Column("language", sa.Text(), nullable=False),
        sa.Column("brand", sa.Text(), nullable=False),
        sa.Column("reason_code", sa.Text(), nullable=False),
        sa.Column("passed", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("failure_reason", sa.Text(), nullable=True),
        sa.Column("latency_sec", sa.Float(), nullable=False, server_default=sa.text("0")),
        sa.Column("input_tokens", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("output_tokens", sa.Integer(), nullable=False, server_default=sa.text("0")),
        sa.Column("cost_inr", sa.Float(), nullable=False, server_default=sa.text("0")),
        sa.Column("opening_message", sa.Text(), nullable=False),
        sa.Column(
            "customer_turns",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'[]'::jsonb"),
        ),
        sa.Column(
            "agent_replies",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'[]'::jsonb"),
        ),
        sa.Column(
            "writes",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'[]'::jsonb"),
        ),
        sa.Column("conv_status", sa.Text(), nullable=True),
        sa.Column("shipment_status", sa.Text(), nullable=True),
        sa.Column(
            "gold",
            postgresql.JSONB(astext_type=sa.Text()),
            nullable=False,
            server_default=sa.text("'{}'::jsonb"),
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.PrimaryKeyConstraint("conversation_id"),
    )
    op.create_index("ix_eval_resolved_tickets_awb", "eval_resolved_tickets", ["awb"])
    op.create_index("ix_eval_resolved_tickets_action", "eval_resolved_tickets", ["action"])
    op.create_index("ix_eval_resolved_tickets_language", "eval_resolved_tickets", ["language"])
    op.create_index("ix_eval_resolved_tickets_brand", "eval_resolved_tickets", ["brand"])


def downgrade() -> None:
    op.drop_index("ix_eval_resolved_tickets_brand", table_name="eval_resolved_tickets")
    op.drop_index("ix_eval_resolved_tickets_language", table_name="eval_resolved_tickets")
    op.drop_index("ix_eval_resolved_tickets_action", table_name="eval_resolved_tickets")
    op.drop_index("ix_eval_resolved_tickets_awb", table_name="eval_resolved_tickets")
    op.drop_table("eval_resolved_tickets")
