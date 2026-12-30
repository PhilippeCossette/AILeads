import app from './app.js'
import { env } from './lib/env.js'
import { startDailyReminderSweep } from './services/daily-reminder.service.js'
import { startFirstSmsSweep } from './services/first-sms.service.js'
import { startQuietLeadSweep } from './services/lead-summary.service.js'
import { syncNumberWebhooks } from './services/phone-number.service.js'

app.listen(env.PORT, (err) => {
  if (err) throw err
  console.log(`API listening on http://localhost:${env.PORT}`)
  startQuietLeadSweep()
  startFirstSmsSweep()
  startDailyReminderSweep()
  // Dev only: the ngrok URL changes at each start. In production the URL is
  // stable (see docs/reminders/README.md).
  if (env.NODE_ENV !== 'production') {
    syncNumberWebhooks()
      .then((count) => {
        console.log(`Twilio webhooks → ${env.PUBLIC_API_URL} (${count} numbers)`)
      })
      .catch((err: unknown) => {
        console.error('Twilio webhook sync failed', err)
      })
  }
})
