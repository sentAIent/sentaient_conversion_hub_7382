# SPHINX Tactical OS — Database Backup & Point-In-Time-Recovery (PITR)

## 1. Architectural Strategy
SPHINX Tactical OS uses a dual-redundant architecture combining:
1. **Local-First Sovereign Storage:** IndexedDB + Encrypted LocalStorage on client nodes.
2. **PostgreSQL / Supabase Enterprise Database:** Multi-zone hot-standby replication with continuous WAL (Write-Ahead Logging).

---

## 2. Backup Schedules & Retention

| Backup Tier | Frequency | Retention Window | Storage Medium |
|---|---|---|---|
| Continuous WAL | Every transaction | 7 Days (PITR) | Encrypted S3 / Cloud Storage |
| Daily Logical Dumps | Daily @ 02:00 UTC | 30 Days | Multi-region Cold Vault |
| Ephemeral Auto-Purge | Daily @ 04:00 UTC | 30-day rolling window | Triggered via `purge_stale_telemetry()` |

---

## 3. Disaster Recovery (DR) Execution Runbook

### Point-in-Time Recovery (PITR)
To roll back the tactical database to a specific second before an incident:

```bash
# Example restoration to 2026-11-26 08:30:00 UTC
supabase db restore --timestamp "2026-11-26T08:30:00Z"
```

### Manual Logical Snapshot Restoration
```bash
# Restore cold backup into an air-gapped field instance
pg_restore --clean --if-exists --no-owner -h localhost -U postgres -d sphinx_db cold_backup_20261126.dump
```
