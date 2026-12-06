# Backend — Sistema Para Denunciar Problemas Urbanos

API NestJS + TypeORM + SQLite.

## Autenticacao e autorizacao

- **Login**: `POST /api/sessao` com `{ email, senha }`. Cria um cookie `session_id` (httpOnly, assinado).
- **Sessao**: todas as rotas (exceto `POST /api/sessao`) exigem sessao valida. O `SessaoGuard` valida o cookie e popula `requisicao.usuario`.
- **Papeis**: `cidadao`, `atendente`, `administrador`. O papel e obtido da sessao, nunca de cabecalhos do cliente (corrigida falha de seguranca onde o cliente se auto-declarava via `x-tipo-usuario`).
- **Autor da denuncia**: ao criar uma denuncia (`POST /api/denuncias`), o `cidadaoId` e preenchido automaticamente a partir do usuario logado da sessao. Nao e mais aceito no corpo da requisicao.
- **Rotas protegidas por papel**: `@TiposPermitidos(...)` restringe endpoints a papeis especificos via `TipoUsuarioGuard`.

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
# 1. Certifique-se de que não há banco antigo (opcional, para começar limpo)
rm -f dev.db

# 2. Suba o banco a partir das migrações
npm run migration:run

# 3. Popule com dados de exemplo (exercita todas as relações, inclusive N-N)
npm run seed

# 4. Suba a API
npm run start:dev
# ou: npm run start (após npm run build)
```

A API escuta na porta 3001 (variável `PORT`). Rotas principais sob `/api`.

## Verificação de restrições

- **UNIQUE `usuarios.email`**: tentar cadastrar e-mail já existente retorna `409` (não `500`).
- **RESTRICT**: excluir um cidadão que possui denúncias vinculadas é rejeitado pelo banco (`FOREIGN KEY constraint failed`).
- **CASCADE**: excluir uma denúncia remove seus anexos e vínculos de categoria automaticamente.

## Arquivamento (soft-delete) e maquina de status

- **Denuncias**: o `DELETE /api/denuncias/:id` nao remove fisicamente; define `arquivada = true` e `arquivadaEm = data`. Denuncias arquivadas ficam fora da listagem por padrão (`?arquivadas=true` para ver) e do mapa, nao podem receber anexos nem mudar de status.
- **Usuarios e setores**: exclusao e desativacao sao logicas (`ativo = false`), nunca fisicas.
- **Maquina de estados do status** (`src/denuncias/status.transicoes.ts`):
  - `recebida` -> `encaminhada` (atendente/administrador; exige encaminhamento registrado)
  - `encaminhada` -> `em_andamento` (atendente/administrador; exige `setorAtual`)
  - `em_andamento` -> `resolvida` (atendente/administrador)
  - `resolvida` -> `recebida` (somente administrador, exige comentario; reabertura)

## Logging de consultas

Para ver todas as queries SQL (útil para contar consultas da listagem e confirmar ausência de N+1):

```bash
LOG_QUERIES=true npm run start:dev
```

A listagem de denúncias (`GET /api/denuncias`) carrega `setorAtual` e `categorias.categoria` via `LEFT JOIN` em uma única consulta (2 queries no total: 1 para `COUNT`, 1 para os dados), sem N+1.
