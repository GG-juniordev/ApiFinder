/**
 * Auth field rules shared by the server actions (authoritative) and the
 * forms' inline checks on blur, so both show the same messages.
 */

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const MIN_PASSWORD_LENGTH = 8
export const MIN_NAME_LENGTH = 2

export const AUTH_MESSAGES = {
  email: "Enter a valid email address.",
  name: "Enter your name.",
  password: "Enter your password.",
  newPassword: `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
} as const

export type FieldValidator = (value: string) => string | undefined

export const validateEmail: FieldValidator = (value) =>
  EMAIL_PATTERN.test(value.trim()) ? undefined : AUTH_MESSAGES.email

export const validateName: FieldValidator = (value) =>
  value.trim().length >= MIN_NAME_LENGTH ? undefined : AUTH_MESSAGES.name

export const validateNewPassword: FieldValidator = (value) =>
  value.length >= MIN_PASSWORD_LENGTH ? undefined : AUTH_MESSAGES.newPassword
