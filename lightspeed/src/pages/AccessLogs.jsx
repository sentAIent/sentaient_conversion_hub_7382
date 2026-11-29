import React, { useState, useMemo } from 'react';
import { Search, Filter, ShieldCheck, AlertTriangle, Download, ArrowUpDown, Globe } from 'lucide-react';

const GENERATED_LOGS = Array.from({ length: 120 }, (_, i) => {
  const methods = ['GET', 'POST', 'PUT', 'DELETE'];
  const paths = [
    '/api/v1/auth/login',
    '/api/v1/iam/roles/assume',
    '/api/v1/cloudtrail/events',
    '/api/v1/workloads/k8s/pods',
    '/api/v1/secrets/vault/decrypt',
    '/v1/traces',
    '/health',
    '/metrics'
  ];
  const statuses = [200, 200, 201, 401, 403, 404, 500];
  const ips = [
    '52.95.110.1', '18.208.4.19', '198.51.100.42', '203.0.113.195',
    '10.0.14.88', '172.16.0.4', '192.168.1.105', '35.180.0.22'
  ];
  const userAgents = [
    'LightSpeed-Agent/2.4 (x86_64; Linux)',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    'aws-sdk-go/v1.44.0 (Linux)',
    'kube-probe/1.28',
    'python-requests/2.31.0'
  ];

  const method = methods[i % methods.length];
  const path = paths[i % paths.length];
  const status = statuses[i % statuses.length];
  const ip = ips[i % ips.length];
  const userAgent = userAgents[i % userAgents.length];
  const latency = Math.floor(Math.random() * 85 + 5);

  return {
    id: `log-${i + 1}`,
    timestamp: new Date(Date.now() - i * 42000).toISOString(),
    ip,
    method,
    path,
    status,
    latency: `${latency}ms`,
    userAgent
  };
});

export default function AccessLogs() {
  const [logs] = useState(GENERATED_LOGS);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchesSearch = 
        log.ip.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.path.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.userAgent.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.status.toString().includes(searchQuery);

      const matchesStatus = 
        statusFilter === 'ALL' ||
        (statusFilter === '2xx' && log.status >= 200 && log.status < 300) ||
        (statusFilter === '4xx' && log.status >= 400 && log.status < 500) ||
        (statusFilter === '5xx' && log.status >= 500);

      const matchesMethod = 
        methodFilter === 'ALL' || log.method === methodFilter;

      return matchesSearch && matchesStatus && matchesMethod;
    });
  }, [logs, searchQuery, statusFilter, methodFilter]);

  const totalPages = Math.ceil(filteredLogs.length / pageSize) || 1;
  const paginatedLogs = filteredLogs.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const exportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(filteredLogs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `lightspeed_access_logs_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="page-content fade-in" style={{ padding: '2rem' }}>
      {/* 80% Cloud Breach Value Metric Banner */}
      <div style={{
        background: 'linear-gradient(90deg, rgba(239, 68, 68, 0.15) 0%, rgba(30, 41, 59, 0.6) 100%)',
        border: '1px solid rgba(239, 68, 68, 0.35)',
        borderRadius: '8px',
        padding: '1rem 1.5rem',
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <AlertTriangle color="#ef4444" size={24} />
          <div>
            <div style={{ fontWeight: 700, color: '#f8fafc', fontSize: '0.95rem' }}>
              Core Value Metric: 80% of all cloud breaches stem from excessive IAM permissions or manual ClickOps changes.
            </div>
            <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
              Correlating ingress IP access logs with CloudTrail API call signatures to identify ClickOps drift and unauthenticated egress in real time.
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>Active Telemetry Ingress:</span>
          <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#3b82f6', fontSize: '1.1rem' }}>
            {filteredLogs.length} Records
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '1.8rem', color: '#f8fafc', margin: 0 }}>
            <Globe color="#10b981" size={28} /> Enterprise Runtime Access Logs
          </h1>
          <p style={{ color: 'var(--text-muted)', margin: '0.3rem 0 0 0', fontSize: '0.9rem' }}>
            High-speed native log indexing with real-time HTTP verb, latency profiling, and IAM anomaly isolation.
          </p>
        </div>

        <button 
          onClick={exportJSON}
          className="glass-button" 
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Download size={16} /> Export Dossier (.JSON)
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div style={{
        display: 'flex',
        gap: '1rem',
        alignItems: 'center',
        background: 'rgba(15, 23, 42, 0.6)',
        padding: '0.8rem 1rem',
        borderRadius: '8px',
        border: '1px solid rgba(255, 255, 255, 0.1)',
        marginBottom: '1.5rem',
        flexWrap: 'wrap'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1, minWidth: '240px' }}>
          <Search size={18} color="var(--text-muted)" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
            placeholder="Search by IP, path (e.g. /iam), status code, or user agent..."
            style={{
              background: 'transparent',
              border: 'none',
              color: 'white',
              width: '100%',
              outline: 'none',
              fontSize: '0.9rem'
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Status:</span>
          {['ALL', '2xx', '4xx', '5xx'].map(s => (
            <button
              key={s}
              onClick={() => { setStatusFilter(s); setCurrentPage(1); }}
              className="glass-button"
              style={{
                fontSize: '0.75rem',
                padding: '0.25rem 0.6rem',
                background: statusFilter === s ? 'rgba(59, 130, 246, 0.3)' : 'transparent',
                borderColor: statusFilter === s ? '#3b82f6' : 'rgba(255, 255, 255, 0.1)'
              }}
            >
              {s}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Method:</span>
          {['ALL', 'GET', 'POST', 'PUT', 'DELETE'].map(m => (
            <button
              key={m}
              onClick={() => { setMethodFilter(m); setCurrentPage(1); }}
              className="glass-button"
              style={{
                fontSize: '0.75rem',
                padding: '0.25rem 0.6rem',
                background: methodFilter === m ? 'rgba(16, 185, 129, 0.3)' : 'transparent',
                borderColor: methodFilter === m ? '#10b981' : 'rgba(255, 255, 255, 0.1)'
              }}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Access Logs Table */}
      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Source IP</th>
              <th>Method</th>
              <th>Path / Resource</th>
              <th>Status</th>
              <th>Latency</th>
              <th>User Agent</th>
            </tr>
          </thead>
          <tbody>
            {paginatedLogs.map(log => (
              <tr key={log.id}>
                <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  {new Date(log.timestamp).toLocaleTimeString()}
                </td>
                <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#93c5fd' }}>
                  {log.ip}
                </td>
                <td>
                  <span style={{
                    padding: '2px 6px',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    background: log.method === 'GET' ? 'rgba(59, 130, 246, 0.2)' :
                                log.method === 'POST' ? 'rgba(16, 185, 129, 0.2)' :
                                log.method === 'DELETE' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(245, 158, 11, 0.2)',
                    color: log.method === 'GET' ? '#60a5fa' :
                           log.method === 'POST' ? '#34d399' :
                           log.method === 'DELETE' ? '#f87171' : '#fbbf24'
                  }}>
                    {log.method}
                  </span>
                </td>
                <td style={{ fontFamily: 'monospace', color: '#f8fafc', fontSize: '0.85rem' }}>
                  {log.path}
                </td>
                <td>
                  <span className={`status-badge ${
                    log.status >= 500 ? 'status-danger' :
                    log.status >= 400 ? 'status-warning' : 'status-safe'
                  }`}>
                    {log.status}
                  </span>
                </td>
                <td style={{ fontFamily: 'monospace', color: '#cbd5e1', fontSize: '0.85rem' }}>
                  {log.latency}
                </td>
                <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {log.userAgent}
                </td>
              </tr>
            ))}
            {paginatedLogs.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
                  No matching access logs found for the selected filter query.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
        <div>
          Showing {paginatedLogs.length} of {filteredLogs.length} filtered entries
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="glass-button"
            style={{ padding: '0.3rem 0.7rem', fontSize: '0.8rem', opacity: currentPage === 1 ? 0.4 : 1 }}
          >
            Previous
          </button>
          <span>Page {currentPage} of {totalPages}</span>
          <button
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="glass-button"
            style={{ padding: '0.3rem 0.7rem', fontSize: '0.8rem', opacity: currentPage === totalPages ? 0.4 : 1 }}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
