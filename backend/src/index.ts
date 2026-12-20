import app from './app.js'
import { env } from './lib/env.js'
import { startQuietLeadSweep } from './services/lead-summary.service.js'

app.listen(env.PORT, (err) => {
  if (err) throw err
  console.log(`API listening on http://localhost:${env.PORT}`)
  startQuietLeadSweep()
})
