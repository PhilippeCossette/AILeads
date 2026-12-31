import type {
  AssistantFirstMessageResponse,
  AssistantPreviewInput,
  AssistantPreviewResponse,
} from 'backend/src/contracts/assistant'
import type {
  BusinessFaqsResponse,
  BusinessProfileDraft,
  BusinessServicesResponse,
  BusinessSuggestInput,
  PutBusinessFaqsInput,
  PutBusinessServicesInput,
} from 'backend/src/contracts/business'
import type { ErrorResponse } from 'backend/src/contracts/error'
import type {
  CreateLeadInput,
  LeadDraft,
  LeadDraftInput,
  LeadListQuery,
  LeadListResponse,
  LeadResponse,
  LeadSummaryResponse,
  UpdateLeadInput,
} from 'backend/src/contracts/lead'
import type { MeResponse } from 'backend/src/contracts/me'
import type {
  CreateOrganizationInput,
  OrganizationResponse,
  UpdateOrganizationInput,
} from 'backend/src/contracts/organization'
import type {
  AlertPhoneInput,
  PhoneNumberResponse,
  ProvisionPhoneNumberInput,
  VerifyAlertPhoneInput,
  VoicemailGreetingInput,
} from 'backend/src/contracts/phone-number'
import type { CitySearchResponse } from 'backend/src/contracts/place'
import { BACKEND_URL } from './config'

export const API_URL = `${BACKEND_URL}/api`

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
}

// Every backend call goes through here: base URL, cookies, JSON, JSON errors.
async function request<T>(
  path: string,
  { method = 'GET', body }: RequestOptions = {},
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    credentials: 'include',
    ...(body === undefined
      ? {}
      : {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
  })
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as ErrorResponse | null
    throw new ApiError(
      res.status,
      data?.error ?? `Request failed (${res.status})`,
    )
  }
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
}

// One typed function per endpoint, typed with the backend contracts.
export const getMe = () => request<MeResponse>('/me')

export const getOrganization = () =>
  request<OrganizationResponse>('/organization')

export const createOrganization = (input: CreateOrganizationInput) =>
  request<OrganizationResponse>('/organization', {
    method: 'POST',
    body: input,
  })

export const updateOrganization = (input: UpdateOrganizationInput) =>
  request<OrganizationResponse>('/organization', {
    method: 'PATCH',
    body: input,
  })

// End of the setup wizard.
export const completeOnboarding = () =>
  request<OrganizationResponse>('/organization/onboarding/complete', {
    method: 'POST',
  })

// What the assistant knows: the services (with prices) and the answers.
export const listServices = () =>
  request<BusinessServicesResponse>('/business/services')

// The whole list: a row left out is deleted, a row without an id is new.
export const putServices = (input: PutBusinessServicesInput) =>
  request<BusinessServicesResponse>('/business/services', {
    method: 'PUT',
    body: input,
  })

export const listFaqs = () => request<BusinessFaqsResponse>('/business/faqs')

export const putFaqs = (input: PutBusinessFaqsInput) =>
  request<BusinessFaqsResponse>('/business/faqs', {
    method: 'PUT',
    body: input,
  })

// « Tester mon assistant »: the same AI turn as a real client gets. Nothing
// is sent or saved.
export const getAssistantFirstMessage = () =>
  request<AssistantFirstMessageResponse>('/assistant/preview')

export const previewAssistant = (input: AssistantPreviewInput) =>
  request<AssistantPreviewResponse>('/assistant/preview', {
    method: 'POST',
    body: input,
  })

// Reads his website and suggests a profile. Nothing is saved.
export const suggestBusinessProfile = (input: BusinessSuggestInput) =>
  request<BusinessProfileDraft>('/business/suggest', {
    method: 'POST',
    body: input,
  })

// Quebec municipalities for the service-area picker.
export const searchCities = (q: string) =>
  request<CitySearchResponse>(`/places/cities?q=${encodeURIComponent(q)}`)

export const getPhoneNumber = () =>
  request<PhoneNumberResponse>('/phone-number')

export const provisionPhoneNumber = (input: ProvisionPhoneNumberInput) =>
  request<PhoneNumberResponse>('/phone-number', { method: 'POST', body: input })

export const requestAlertPhoneCode = (input: AlertPhoneInput) =>
  request<void>('/phone-number/alert-phone', { method: 'POST', body: input })

export const verifyAlertPhone = (input: VerifyAlertPhoneInput) =>
  request<PhoneNumberResponse>('/phone-number/alert-phone/verify', {
    method: 'POST',
    body: input,
  })

export const updateVoicemailGreeting = (input: VoicemailGreetingInput) =>
  request<PhoneNumberResponse>('/phone-number/voicemail-greeting', {
    method: 'PUT',
    body: input,
  })

// Calls the user's verified cell to record the greeting.
export const callToRecordGreeting = () =>
  request<void>('/phone-number/greeting-recording', { method: 'POST' })

export const deleteGreetingRecording = () =>
  request<PhoneNumberResponse>('/phone-number/greeting-recording', {
    method: 'DELETE',
  })

// For <audio src>. The id only makes the browser load a new recording.
export const greetingRecordingUrl = (recordingId: string) =>
  `${API_URL}/phone-number/greeting-recording?v=${encodeURIComponent(recordingId)}`

export type LeadListParams = Pick<LeadListQuery, 'status' | 'q' | 'cursor'>

export function listLeads(params: LeadListParams) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value)
  }
  const query = search.toString()
  return request<LeadListResponse>(`/leads${query ? `?${query}` : ''}`)
}

export const getLeadSummary = () =>
  request<LeadSummaryResponse>('/leads/summary')

export const getLead = (leadId: string) =>
  request<LeadResponse>(`/leads/${encodeURIComponent(leadId)}`)

export const createLead = (input: CreateLeadInput) =>
  request<LeadResponse>('/leads', { method: 'POST', body: input })

// AI reads what he said. Saves nothing.
export const draftLead = (input: LeadDraftInput) =>
  request<LeadDraft>('/leads/draft', { method: 'POST', body: input })

export const updateLead = (leadId: string, input: UpdateLeadInput) =>
  request<LeadResponse>(`/leads/${encodeURIComponent(leadId)}`, {
    method: 'PATCH',
    body: input,
  })

export const deleteLead = (leadId: string) =>
  request<void>(`/leads/${encodeURIComponent(leadId)}`, { method: 'DELETE' })

// For <audio src>: the browser sends the session cookie itself.
export const leadVoicemailUrl = (leadId: string) =>
  `${API_URL}/leads/${encodeURIComponent(leadId)}/voicemail`
