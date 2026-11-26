import { z } from 'zod'

const emailSchema = z.string().trim().email().max(150)
const senhaSchema = z.string().min(1)
const perfilSchema = z.string().trim().min(1).max(50)


export const usuarioCreateSchema = z.object({
  nome: z.string().trim().min(1).max(150),
  email: emailSchema,
  senha_hash: senhaSchema,
  perfil: perfilSchema,
  ativo: z.boolean(),
})

export const usuarioLoginSchema = z.object({
  email: emailSchema,
  senha_hash: senhaSchema,
}).strict()

export const usuarioUpdateSchema = z.object({
  nome: z.string().trim().min(1).max(150).optional(),
  email: emailSchema.optional(),
  perfil: perfilSchema.optional(),
  ativo: z.boolean().optional(),
}).strict().refine(
  (dados) => Object.keys(dados).length > 0,
  'Informe ao menos um campo para atualizar.',
)

export const usuarioPasswordUpdateSchema = z.object({
  senha_hash: senhaSchema,
}).strict()

export const usuarioIdSchema = z.string()
  .regex(/^[1-9]\d*$/, 'O id informado é inválido.')
  .transform(Number)
  .refine(Number.isSafeInteger, 'O id informado é inválido.')

export type UsuarioCreate = z.infer<typeof usuarioCreateSchema>
export type UsuarioLogin = z.infer<typeof usuarioLoginSchema>
export type UsuarioUpdate = z.infer<typeof usuarioUpdateSchema>
export type UsuarioPasswordUpdate = z.infer<typeof usuarioPasswordUpdateSchema>
