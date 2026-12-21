# Reporting checks with synthetic data

Run `python3 examples/sync.py` with Python 3.10 or newer. Only the standard library is used. The in-memory SQLite database disappears when the script exits.

The example loads two orders, replays the same batch, applies a correction and rejects a stale update. The SQL file reconciles the order count and amount by day. Compare the results with the accompanying DAX measures. The Power BI theme can be imported through the Themes menu.

These examples illustrate the techniques in [the CRM case study](https://www.analystvarun.com/crm-automation). All names and amounts are synthetic. The implementation contains no company records or production code.
