// Fire-and-forget work after a response is sent (Twilio webhooks must answer
// within 15 s). In-process only: lost if the server restarts mid-task. A job
// queue replaces this before launch — see docs/reminders/README.md.
export function runInBackground(label: string, task: () => Promise<unknown>) {
  task().catch((err: unknown) => {
    console.error(`Background task failed: ${label}`, err)
  })
}
