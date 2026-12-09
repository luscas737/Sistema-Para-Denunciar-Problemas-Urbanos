# Backend — Sistema Para Denunciar Problemas Urbanos

API NestJS + TypeORM + PostgreSQL (Neon).

## Autenticação e autorização

- **Login**: `POST /api/sessao` com `{ email, senha }`. Cria um cookie `session_id` (httpOnly, assinado). Rate limit: máximo 5 tentativas por minuto por IP.
- **Sessão**: rotas de escrita (POST, PATCH, DELETE) e algumas leituras exigem sessão válida. O `SessaoGuard` valida o cookie e popula `requisicao.usuario`. Leituras públicas (GET de denúncias, mapa, anexos, histórico) ficam abertas.
- **Papéis**: `cidadao`, `atendente`, `administrador`. O papel é obtido da sessão, nunca de cabeçalhos do cliente (corrigida falha de segurança onde o cliente se auto-declarava via `x-tipo-usuario`).
- **Autor da denúncia**: ao criar uma denúncia (`POST /api/denuncias`), o `cidadaoId` é preenchido automaticamente a partir do usuário logado da sessão. Não é mais aceito no corpo da requisição.
- **Arquivamento por dono**: `DELETE /api/denuncias/:id` só pode ser feito pelo autor da denúncia ou por atendente/administrador.
- **Rotas protegidas por papel**: `@TiposPermitidos(...)` restringe endpoints a papéis específicos via `TipoUsuarioGuard`.
- **Rate limit no login**: `@nestjs/throttler` limita a 5 tentativas por minuto por IP no endpoint `POST /api/sessao`.

## Scripts disponíveis

| Script | Descrição |
|--------|-----------|
| `npm run build` | Compila o TypeScript para `dist/` |
| `npm run start:dev` | Inicia a API em modo watch (ts-node) |
| `npm run start` | Inicia a API a partir de `dist/` |
| `npm run migration:run` | Aplica todas as migrações pendentes |
| `npm run migration:revert` | Desfaz a última migração aplicada |
| `npm run migration:generate src/migracoes/<Nome>` | Gera uma nova migração comparando entidades com o banco |
| `npm run migration:create src/database/migrations/<Nome>` | Cria um arquivo de migração em branco |
| `npm run seed` | Popula o banco com dados de exemplo (semear.ts) |
| `npm test` | Executa os testes (jest) |

## Sequência para subir o ambiente do zero

```bash
# 1. Configure o arquivo .env com a URL do banco PostgreSQL
cp .env.example .env
# Edite o .env com sua DATABASE_URL (Neon ou local)

# 2. Suba o banco a partir das migrações
npm run migration:run

# 3. Popule com dados de exemplo (usuários com senha 'senha123')
npm run seed

# 4. Suba a API
npm run start:dev
```

A API escuta na porta 3001 (variável `PORT`). Rotas principais sob `/api`.

## Banco de dados

O projeto usa PostgreSQL (recomendado: Neon). Configure a variável `DATABASE_URL` no arquivo `.env`:

```
DATABASE_URL=postgres://usuario:senha@host:5432/banco?sslmode=require
```

Não há mais suporte a SQLite. O arquivo `dev.db` não é mais usado.

## Verificação de restrições

- **UNIQUE `usuarios.email`**: tentar cadastrar e-mail já existente retorna `409` (não `500`).
- **Arquivamento**: somente o autor da denúncia (cidadaoId) ou atendente/administrador pode arquivar. Qualquer outro usuário recebe `403`.
- **Rate limit no login**: máximo 5 tentativas por minuto por IP no `POST /api/sessao`. Excedido retorna `429`.

## Logging de consultas

Para ver todas as queries SQL:

```bash
LOG_QUERIES=true npm run start:dev
```
