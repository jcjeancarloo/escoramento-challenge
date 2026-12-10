'use client'

import { z } from 'zod'
import {
  CreateRequestSchema,
  type CreateRequestInput,
  AdminLoginSchema,
  type AdminLoginInput,
  TrackQuerySchema,
  type TrackQuery,
  VALID_TRANSITIONS,
} from '@escoramento/contracts'

export const createRequestSchema = z.object({
  name: z
    .string()
    .min(1, 'Informe o nome completo')
    .max(200, 'O nome deve ter no máximo 200 caracteres'),
  email: z.string().email('Informe um e-mail válido'),
  phone: z
    .string()
    .min(1, 'Informe um telefone com DDD')
    .max(20, 'O telefone deve ter no máximo 20 caracteres')
    .refine(
      (value) => value.replace(/\D/g, '').length >= 10,
      'Informe um telefone com DDD',
    ),
  description: z
    .string()
    .min(1, 'Informe a descrição da solicitação')
    .max(5000, 'A descrição deve ter no máximo 5000 caracteres'),
})
export type CreateRequestFormData = CreateRequestInput

export const adminLoginSchema = AdminLoginSchema
export type AdminLoginFormData = AdminLoginInput

export const trackQuerySchema = TrackQuerySchema
export type TrackQueryFormData = TrackQuery

export const phoneSchema = z
  .string()
  .min(1, 'Informe um telefone com DDD')
  .max(20, 'O telefone deve ter no máximo 20 caracteres')
  .refine(
    (value) => value.replace(/\D/g, '').length >= 10,
    'Informe um telefone com DDD',
  )

export function isValidTransition(from: string, to: string): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false
}

export const MAX_FILE_SIZE = 10 * 1024 * 1024
export const MAX_FILES = 5
export const ALLOWED_MIME_TYPES = ['application/pdf', 'image/png', 'image/jpeg'] as const

export type AllowedMimeType = typeof ALLOWED_MIME_TYPES[number]

export function validateFileType(file: File): { valid: boolean; error?: string } {
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: `Arquivo excede o limite de ${MAX_FILE_SIZE / (1024 * 1024)}MB` }
  }
  if (!ALLOWED_MIME_TYPES.includes(file.type as AllowedMimeType)) {
    return { valid: false, error: 'Tipo de arquivo não permitido. Envie PDF, PNG ou JPEG' }
  }
  return { valid: true }
}

export function validateFileCount(count: number): { valid: boolean; error?: string } {
  if (count > MAX_FILES) {
    return { valid: false, error: `Máximo de ${MAX_FILES} arquivos por solicitação` }
  }
  return { valid: true }
}