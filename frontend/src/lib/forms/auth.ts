import { z } from 'zod'
import { t } from '../i18n'

// Client-side validation for UX only; the backend is the real validation.
const v = t.validation

export const emailField = z
  .string()
  .trim()
  .min(1, v.required)
  .pipe(z.email(v.email))
export const newPasswordField = z
  .string()
  .min(8, v.passwordMin)
  .max(128, v.passwordMax)
const requiredPassword = z.string().min(1, v.required)
export const personNameField = z
  .string()
  .trim()
  .min(1, v.required)
  .max(100, v.nameMax)

export const loginSchema = z.object({
  email: emailField,
  password: requiredPassword,
})

export const signupSchema = z.object({
  name: personNameField,
  email: emailField,
  password: newPasswordField,
})

export const forgotPasswordSchema = z.object({ email: emailField })

const passwordsMatch = {
  check: (values: { newPassword: string; confirmPassword: string }) =>
    values.newPassword === values.confirmPassword,
  params: { message: v.passwordsMismatch, path: ['confirmPassword'] },
}

export const resetPasswordSchema = z
  .object({ newPassword: newPasswordField, confirmPassword: z.string() })
  .refine(passwordsMatch.check, passwordsMatch.params)

export const changePasswordSchema = z
  .object({
    currentPassword: requiredPassword,
    newPassword: newPasswordField,
    confirmPassword: z.string(),
  })
  .refine(passwordsMatch.check, passwordsMatch.params)

export const changeNameSchema = z.object({ name: personNameField })
export const changeEmailSchema = z.object({ newEmail: emailField })
export const deleteAccountSchema = z.object({ password: requiredPassword })
