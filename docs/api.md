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
| `POST /api/denuncias`| ✔ | – | – | Cidadao logado vira autor; senao anonimo |
| `GET /api/denuncias`| ✔ | ✔ | ✔ | Filtros + paginacao |
| `GET /api/denuncias/mapa`| ○ | ○ | ○ | Publico, sem paginacao |
| `GET /api/denuncias/:id`                  | ✔       | ✔         | ✔             |                                            |
| `PATCH /api/denuncias/:id`                | ✔*      | ✔         | ✔             | *So enquanto status = recebida             |
| `PATCH /api/denuncias/:id/status`         | –       | ✔         | ✔             | Regras de transicao (reabertura so admin)  |
| `DELETE /api/denuncias/:id` (arquivar)    | ✔*      | ✔         | ✔             | *Somente o autor                           |
| `POST /api/denuncias/:id/anexos`          | ✔       | ✔         | ✔             | Limite 5; 409 se arquivada                 |
| `GET /api/denuncias/:id/anexos`           | ✔       | ✔         | ✔             |                                            |
| `DELETE /api/denuncias/:id/anexos/:anexoId`| ✔*     | –         | ✔             | *Somente o autor do anexo                  |
| `POST /api/denuncias/:id/encaminhamentos` | –       | ✔         | ✔             | Cria encaminhamento + move para encaminhada|
| `GET /api/denuncias/:id/encaminhamentos`  | ✔       | ✔         | ✔             |                                            |
| `PATCH /api/encaminhamentos/:id/aceite`   | –       | ✔         | ✔             |                                            |
| `GET /api/denuncias/:id/historico`        | ✔       | ✔         | ✔             |                                            |
| `GET /api/denuncias/:id/linha-do-tempo`   | ✔       | ✔         | ✔             | Read model (historico + encaminhamentos)   |
| `POST /api/setores`                       | –       | –         | ✔             |                                            |
| `GET /api/setores`                        | ✔       | ✔         | ✔             |                                            |
| `GET /api/setores/:id`                    | ✔       | ✔         | ✔             |                                            |
| `PATCH /api/setores/:id`                  | –       | –         | ✔             |                                            |
| `PATCH /api/setores/:id/desativar`        | –       | –         | ✔             |                                            |
| `GET /api/usuarios`                       | –       | ✔         | ✔             | Agregado de todos os tipos                 |
| `GET /api/usuarios/:id`                   | –       | ✔         | ✔             |                                            |

## Maquina de estados do status

Rota: `PATCH /api/denuncias/:id/status` (atendente/administrador).

| De | Para | Permitido | Regras |
|----|------|-----------|--------|
| recebida | encaminhada | atendente, administrador | Exige encaminhamento registrado para a denuncia |
| encaminhada | em_andamento | atendente, administrador | Exige `setorAtualId` preenchido |
| em_andamento | resolvida | atendente, administrador | – |
| resolvida | recebida | somente administrador | Exige comentario (reabertura) |

Transicao invalida responde `409` com a lista de destinos possíveis.

## Anexos

- Rota: `POST /api/denuncias/:id/anexos` (anexo por URL; sem upload de arquivo).
- Limite: 5 anexos por denuncia (exceder retorna `409`).
- Denuncia arquivada nao aceita novos anexos (`409`).
- Tipo: `imagem` ou `documento`.
- Exclusao fisica do anexo: `DELETE /api/denuncias/:id/anexos/:anexoId`.

## Arquivamento (soft-delete)

- `DELETE /api/denuncias/:id` marca `arquivada = true` + `arquivadaEm`, sem remover linhas.
- Denuncias arquivadas sao excluídas da listagem e do mapa por padrão; use `?arquivadas=true` para exibi-las.
- Usuarios e setores tambem usam desativacao logica (`ativo = false`), nunca exclusao fisica.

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
