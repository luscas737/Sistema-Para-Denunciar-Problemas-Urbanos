# API — Sistema Para Denunciar Problemas Urbanos

Base URL: `http://localhost:3001/api`  
Documentação interativa (Swagger): `GET /api/docs`

## Autenticação e sessão

A autenticação é feita por **cookie de sessão** (`session_id`):

- `httpOnly`: não acessível por JavaScript no navegador (mitiga XSS).
- `signed`: assinado com `SESSION_SECRET` (cookie-parser).
- `sameSite=lax` e `secure` em produção.
- Definido em `POST /api/sessao` e enviado automaticamente pelo navegador nas requisições seguintes.

Endpoints de sessão:

| Método | Rota | Descrição | Acesso |
|--------|------|-----------|--------|
| `POST` | `/api/sessao` | Login (e-mail + senha). Cria o cookie de sessão. | Público |
| `GET` | `/api/sessao` | "Quem sou eu": dados do usuário logado (sem o hash de senha). | Autenticado |
| `DELETE` | `/api/sessao` | Logout: encerra a sessão e remove o cookie. | Autenticado |

O Swagger documenta o cookie de sessão via `addCookieAuth('session_id')` e os endpoints usam `@ApiCookieAuth()`.

## Papéis do sistema

Dois perfis de acesso controlam as rotas de escrita:

| Papel | Valor (`tipo`) | Descrição |
|-------|---------------|-----------|
| Cidadão | `cidadao` | Cadastra-se e acompanha sua própria conta/sessão. |
| Funcionário público | `atendente`, `administrador` | Gerencia usuários e denúncias (rotas de escrita). |

> Embora o banco modele três subtipos (`cidadao`, `atendente`, `administrador`), a matriz de controle de escrita agrupa os funcionários (`atendente` e `administrador`) como o papel que pode gravar dados; o cidadão só grava seu próprio cadastro.

## Matriz de acesso

`✔` = permitido | `–` = não permitido | `○` = público (sem autenticação)

| Rota | Cidadão | Atendente | Administrador | Observação |
|------|---------|-----------|---------------|------------|
| `POST /api/cidadaos` | ○ | ○ | ○ | Cadastro público de cidadão (sem senha inicial). |
| `GET /api/cidadaos` | – | ✔ | ✔ | Listagem com filtro. |
| `GET /api/cidadaos/:id` | – | ✔ | ✔ | Detalhe. |
| `PATCH /api/cidadaos/:id` | – | – | ✔ | Desativação/atualização. |
| `DELETE /api/cidadaos/:id` | – | – | ✔ | Desativação lógica (não exclui fisicamente). |
| `POST /api/atendentes` | – | – | ✔ | Apenas administrador cadastra atendente. |
| `GET /api/atendentes` | – | ✔ | ✔ | |
| `GET /api/atendentes/:id` | – | ✔ | ✔ | |
| `PATCH /api/atendentes/:id` | – | – | ✔ | |
| `DELETE /api/atendentes/:id` | – | – | ✔ | |
| `POST /api/administradores` | – | – | ✔ | Apenas administrador cadastra administrador. |
| `GET /api/administradores` | – | – | ✔ | |
| `GET /api/administradores/:id` | – | – | ✔ | |
| `PATCH /api/administradores/:id` | – | – | ✔ | |
| `DELETE /api/administradores/:id` | – | – | ✔ | |
| `POST /api/sessao` | ○ | ○ | ○ | Login; exige `senhaHash` definida no usuário. |
| `GET /api/sessao` | ✔ | ✔ | ✔ | Qualquer usuário com sessão ativa. |
| `DELETE /api/sessao` | ✔ | ✔ | ✔ | Qualquer usuário com sessão ativa. |

## Guards

Todas as rotas de escrita (`POST`, `PATCH`, `DELETE`) de usuários são protegidas pelo `TipoUsuarioGuard`, exceto o cadastro público de cidadão e o login, que devem permanecer abertos. Rotas de consulta de funcionários exigem o papel correspondente.

## Segurança de senha

- A entidade `Usuario` armazena a senha apenas como **hash Argon2** (`senhaHash`).
- O campo `senhaHash` **não é exposto em nenhuma resposta**: não consta em nenhum DTO de resposta nem no mapper (`usuarios.mapper.ts`).
- Senhas nunca são armazenadas nem transmitidas em texto simples fora do momento do login.

## Variáveis de ambiente (`.env` do backend)

| Variável | Exemplo | Obrigatório? |
|----------|---------|--------------|
| `SESSION_SECRET` | `chave-aleatória-e-segura` | Sim |
| `PORT` | `3001` | Não (padrão 3001) |
| `DB_PATH` | `dev.db` | Não |
| `CORS_ORIGIN` | `http://localhost:3000` | Não |
| `SESSION_TTL` | `28800000` (8h) | Não |

## Middleware global

- `helmet`: cabeçalhos de segurança (CSP desativado para não quebrar o Swagger UI).
- `CORS`: explícito, com `credentials: true` para funcionar com cookies de sessão.
- `cookie-parser`: assina/valida o cookie de sessão com `SESSION_SECRET`.
