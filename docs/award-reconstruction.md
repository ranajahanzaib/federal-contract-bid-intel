# Award reconstruction

The HHS NAICS 54 ingestion groups transactions by the source award key and deduplicates source transaction identifiers. Net obligations are the sum of signed action obligations in the selected file slice, so deobligations reduce the total. Current and potential reported award values are kept as the latest observed attributes and are not summed across modifications.

The current slice includes FY2024–2026 actions only. It can omit earlier actions for awards created before FY2024; every reconstructed award is therefore marked `history_complete=false`. Award groups are not complete lifetime histories.

The transaction records retain source identifiers, PIID, recipient UEI/name, NAICS, PSC, action dates, performance period dates, and USAspending source links. The current ingestion does not classify action codes into options, extensions, scope changes, or terminations, and it does not publish reconstructed rows to PostgreSQL.
