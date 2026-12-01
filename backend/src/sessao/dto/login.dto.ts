import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Informe um e-mail válido').max(160, 'O e-mail deve ter no máximo 160 caracteres'),
  senha: z
    .string()
    .min(6, 'A senha deve ter pelo menos 6 caracteres')
    .max(128, 'A senha deve ter no máximo 128 caracteres'),
});

export class LoginDto extends createZodDto(loginSchema) {}
