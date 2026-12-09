# Pricing methodology

Historical obligations, reported award values, ceilings, and task-order values are distinct measures. None is a submitted bid price, actual cost, margin, or guaranteed revenue. The helper requires one named measure at a time and exact field filters so separate value types are not combined.

`capturelens.analytics.pricing_benchmark` reports minimum, p25, median, p75, maximum, interquartile range, sample size, and outlier award keys. Percentiles use Hyndman–Fan type 7 continuous linear interpolation. Outliers are values outside 1.5 times the interquartile range. Results are withheld below the requested minimum sample size, which defaults to five records.

The helper operates on caller-supplied records; it does not yet build a production cohort from the complete source history or offer duration annualization, inflation adjustment, cost modeling, or pricing charts. A reported benchmark is a historical scale indicator only.
