# Data dictionary

The initial relational schema lives in `database/postgres/migrations/000001_initial.sql`. Monetary fields use `numeric(20,2)` for source transaction obligation, cumulative values, and ceilings. These measures have distinct meanings and must not be conflated. `award_transactions.obligation` is action-level signed obligation, including negative deobligations. `cumulative_value` is a source-reported cumulative amount and is never summed across actions. `ceiling` is a maximum contract value and does not represent orders, obligations, or bid prices.

Award end dates have a `reported`, `estimated`, or `unknown` status. Source links and snapshot IDs attach evidence to claims. Recipient links are separate from aliases and relationships; inferred relationships carry an explicit confidence label. Eligibility and other absent values remain unknown.
