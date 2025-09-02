I need a deterministic sort comparator for players with this exact tie-break order:

1) score desc
2) last_active_ts desc
3) days_active_last_30 desc
4) seeded(player_id) asc

Constraints:
- Seed is used only at the LAST step as a stable tie-breaker.
- Provide a small seeded hash function for strings (e.g., FNV-1a style) that returns a 32-bit int.
- Give safe TypeScript code that handles undefined values without NaNs.