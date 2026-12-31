import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { FormAlert } from '#/components/form/form-alert'
import { Button } from '#/components/ui/button'
import {
  callToRecordGreeting,
  deleteGreetingRecording,
  greetingRecordingUrl,
} from '#/lib/api'
import { t } from '#/lib/i18n'
import { phoneNumberQuery } from '#/lib/queries'
import { phoneErrorMessage } from './phone-errors'

const REFRESH_MS = 5_000
const MAX_WAIT_MS = 3 * 60_000

// The greeting in his own voice: we call his cell, he records it.
export function GreetingRecording({
  recordingId,
}: {
  recordingId: string | null
}) {
  const queryClient = useQueryClient()
  const [waiting, setWaiting] = useState(false)

  // The recording arrives by webhook after the call, so look for it.
  useQuery({
    ...phoneNumberQuery,
    refetchInterval: waiting ? REFRESH_MS : false,
  })

  const call = useMutation({
    mutationFn: callToRecordGreeting,
    onSuccess: () => setWaiting(true),
  })
  const remove = useMutation({
    mutationFn: deleteGreetingRecording,
    onSuccess: (settings) => {
      queryClient.setQueryData(phoneNumberQuery.queryKey, settings)
      toast.success(t.phone.ownVoiceDeleted)
    },
  })

  // A new id while waiting = the new recording is saved.
  const [seenId, setSeenId] = useState(recordingId)
  if (recordingId !== seenId) {
    setSeenId(recordingId)
    if (waiting && recordingId) {
      setWaiting(false)
      toast.success(t.phone.ownVoiceSaved)
    }
  }

  useEffect(() => {
    if (!waiting) return
    const timer = setTimeout(() => setWaiting(false), MAX_WAIT_MS)
    return () => clearTimeout(timer)
  }, [waiting])

  const error = call.error ?? remove.error
  return (
    <div className="flex flex-col gap-3">
      <h3 className="font-medium">{t.phone.ownVoice}</h3>
      {recordingId && (
        <>
          <p className="text-sm">{t.phone.ownVoiceActive}</p>
          <audio
            controls
            preload="none"
            src={greetingRecordingUrl(recordingId)}
            className="w-full"
          />
        </>
      )}
      <p className="text-muted-foreground text-sm" aria-live="polite">
        {waiting ? t.phone.ownVoiceWaiting : t.phone.ownVoiceIntro}
      </p>
      {error && (
        <FormAlert>
          {phoneErrorMessage(error, {
            409: t.phone.errors.cellNotVerified,
            429: t.phone.errors.callTooSoon,
          })}
        </FormAlert>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="strong"
          disabled={call.isPending || waiting}
          onClick={() => call.mutate()}
        >
          {recordingId ? t.phone.ownVoiceAgain : t.phone.ownVoiceCall}
        </Button>
        {recordingId && (
          <Button
            type="button"
            variant="outline"
            disabled={remove.isPending || waiting}
            onClick={() => remove.mutate()}
          >
            {t.phone.ownVoiceDelete}
          </Button>
        )}
      </div>
    </div>
  )
}
