# Recipient identities

Normalized award groups retain the source recipient UEI and recipient name. Missing UEIs remain missing. Similar names are not merged, and the current pipeline does not infer parent/subsidiary relationships or resolve historical aliases.

The PostgreSQL schema separates canonical recipients, stable identifiers, dated aliases, and recipient relationships. Those tables are not populated by the current ingestion pipeline. The dashboard reports distinct known UEIs in the selected transaction slice; this is not a count of verified legal entities or active contractors.
