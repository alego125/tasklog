const { createHash, timingSafeEqual } = require('node:crypto')
const { route } = require('../http')
const { loginLimiter } = require('./auth')

const PATH = '/api/integrations/due-digest'
const MAX_ROWS = 10000
const TIME_ZONE = 'America/Argentina/Buenos_Aires'
const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

function registerDueDigest(app, { db, userId, tokenHash, now = () => new Date() }) {
  // Both settings are required. Disabled or invalid configuration exposes no route.
  if (!/^[1-9]\d{0,9}$/.test(String(userId)) || Number(userId) > 2147483647) return
  if (typeof tokenHash !== 'string' || !/^[a-f0-9]{64}$/.test(tokenHash)) return
  const expected = Buffer.from(tokenHash, 'hex')

  app.all(
    PATH,
    (req, res, next) => {
      res.set({
        'Cache-Control': 'private, no-store, max-age=0',
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex, nofollow',
      })
      if (req.method !== 'GET') {
        res.set('Allow', 'GET')
        return res.status(405).json({ error: 'Método no permitido' })
      }
      next()
    },
    loginLimiter({ max: 10, windowMs: 60_000 }),
    route(async (req, res) => {
      // Standalone opaque token. It never passes through the normal JWT middleware.
      const provided = /^Bearer (cursor_digest_[a-f0-9]{64})$/.exec(req.get('Authorization') || '')
      const matches = provided && timingSafeEqual(
        createHash('sha256').update(provided[1]).digest(),
        expected
      )
      if (!matches) {
        res.set('WWW-Authenticate', 'Bearer realm="cursor-due-digest"')
        return res.status(401).json({ error: 'No autorizado' })
      }
      if (Object.keys(req.query).length)
        return res.status(400).json({ error: 'El informe no admite parámetros' })

      const parts = Object.fromEntries(dayFormatter.formatToParts(now()).map(p => [p.type, p.value]))
      const asOf = `${parts.year}-${parts.month}-${parts.day}`
      // The bound user is not controlled by the caller. Current membership applies
      // on each read. Meeting topics and archived projects are out of scope.
      const { rows } = await db.query(
        `SELECT t.title AS task, p.name AS project, to_char(t.due_date, 'YYYY-MM-DD') AS due_date,
                nullif(btrim(t.responsible), '') AS responsible,
                CASE WHEN t.due_date < $2::date THEN 'overdue'
                     WHEN t.due_date = $2::date THEN 'today' ELSE 'upcoming' END AS status
         FROM tasks t
         JOIN projects p ON p.id = t.project_id
         JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = $1
         WHERE NOT p.archived AND p.meeting_id IS NULL
           AND NOT t.done AND t.due_date <= ($2::date + 3)
         ORDER BY t.due_date, p.id, t.id
         LIMIT $3`,
        [Number(userId), asOf, MAX_ROWS + 1]
      )
      if (rows.length > MAX_ROWS)
        return res.status(503).json({ error: 'No se pudo preparar un informe completo' })
      res.json({ as_of: asOf, time_zone: TIME_ZONE, tasks: rows })
    })
  )
}
module.exports = { registerDueDigest }
