# Supabase PgBouncer & Connection Pooling Readiness

To support 100,000+ concurrent riders during live World Cup events and peak winter sessions, Snowboarder's Paradise connects through Supabase's transaction-mode PgBouncer connection pool.

---

## 1. Connection Pooling Configuration

- **Pool Mode:** `transaction`
- **Default Port:** `6543` (PgBouncer) vs `5432` (Direct Session)
- **Max Client Connections:** `1,500`
- **Default Pool Size:** `25` per tenant

```env
# Production PgBouncer URI
DATABASE_URL=postgres://postgres.[PROJECT_REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true
```

---

## 2. Best Practices Enforced
- **Prepared Statements**: Disabled (`prepare: false` in ORMs) to accommodate transaction-level pooling.
- **Stateless Sessions**: Authentication state is checked via JWT claims rather than Postgres session variables.
- **Short-Lived Transactions**: All writes are committed immediately (<50ms execution window).
