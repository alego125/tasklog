const STYLES = {
  success: { bg:'var(--status-done-bg)', border:'var(--status-done)', icon:'✓', color:'var(--status-done)' },
  error:   { bg:'var(--status-overdue-bg)', border:'var(--status-overdue)', icon:'✕', color:'var(--status-overdue)' },
  warning: { bg:'var(--status-warning-bg)', border:'var(--status-warning)', icon:'⚠', color:'var(--status-warning)' },
  info:    { bg:'var(--bg-elevated)', border:'var(--border)', icon:'i', color:'var(--accent)' },
}

export default function Toast({ toasts, onDismiss }) {
  if (!toasts.length) return null

  return (
    <div style={{ position:'fixed', bottom:24, right:24, zIndex:9999, display:'flex', flexDirection:'column', gap:10, maxWidth:360, width:'calc(100vw - 48px)' }}>
      {toasts.map(t => {
        const s = STYLES[t.type] || STYLES.success
        return (
          <div
            key={t.id}
            role={t.type === "error" ? "alert" : "status"}
            style={{
              background: s.bg,
              border: `1px solid ${s.border}`,
              borderRadius: 10,
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              boxShadow: '0 4px 20px rgba(44,38,32,0.12)',
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              animation: 'toastIn .2s ease',
            }}
          >
            <span style={{ fontSize:16, flexShrink:0, marginTop:1, color:s.color }}>{s.icon}</span>
            <span style={{ fontSize:13, color: s.color, flex:1, lineHeight:1.5 }}>{t.message}</span>
            <button
              aria-label="Cerrar notificación"
              onClick={() => onDismiss(t.id)}
              style={{ background:'transparent', border:'none', color:'var(--text-muted)', cursor:'pointer', fontSize:16, padding:0, flexShrink:0, lineHeight:1 }}
            >✕</button>
          </div>
        )
      })}
      <style>{`
        @keyframes toastIn {
          from { opacity:0; transform:translateY(12px) }
          to   { opacity:1; transform:translateY(0) }
        }
      `}</style>
    </div>
  )
}
