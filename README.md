# Sistema Para Denunciar Problemas Urbanos

Plataforma web para registrar e acompanhar problemas urbanos da cidade, como buracos nas vias, postes queimados e lixo acumulado. Cada denúncia aparece em um mapa para que outros moradores tenham ciência do problema e possam acompanhar seu status.

---

## Visão geral

O projeto é dividido em duas partes independentes que se comunicam por HTTP:

| Pasta      | Descrição                                        | Stack                                   |
| ---------- | ------------------------------------------------ | --------------------------------------- |
| `backend`  | API REST com CRUD de denúncias                    | NestJS, TypeORM, PostgreSQL, Zod, Swagger |
| `frontend` | Aplicação web com lista e mapa das denúncias      | Next.js, React, Tailwind CSS, Leaflet   |

---

## Funcionalidades

- Cadastro de denúncia com título, descrição, categoria, localização e anexo opcional por URL
- Listagem com filtros por categoria, status, setor e busca por texto, mais opção de exibir arquivadas; paginação
- Atualização dos dados de uma denúncia enquanto estiver "recebida" (autor) ou a qualquer tempo (atendente/administrador)
- Máquina de estados do status: recebida → encaminhada → em_andamento → resolvida; reabertura exclusiva do administrador, com comentário
- Encaminhamento de denúncia para um setor e aceite do encaminhamento
- Histórico de mudanças de status e linha do tempo da denúncia
- Mapa com marcadores por categoria e detalhes de cada denúncia
- Anexo por URL a uma denúncia (limite de 5 anexos; somente denúncia não arquivada)
- Arquivamento lógico (soft-delete) de denúncias — somente o autor ou atendente/administrador pode arquivar
- Cadastro/listagem de cidadãos, atendentes e administradores
- Cadastro, listagem, atualização e desativação de setores
- Autenticação por cookie de sessão (httpOnly, assinado) com papéis: cidadão, atendente, administrador
- Rate limit no login (máximo 5 tentativas por minuto por IP)
- Papel do usuário obtido exclusivamente da sessão (não de cabeçalhos enviados pelo cliente)

---

## Segurança (M08 e M09)

- **Login por sessão:** `POST /api/sessao` com `{ email, senha }`. Cria um cookie `session_id` (httpOnly, assinado, com rate limit).
- **Papel vem da sessão:** O `TipoUsuarioGuard` lê o papel do usuário logado na sessão — nunca de cabeçalhos enviados pelo cliente. Isso elimina a falha onde qualquer pessoa se declarava administrador.
- **Autor da denúncia:** Ao criar uma denúncia, o `cidadaoId` é preenchido automaticamente a partir do usuário logado. Não é mais enviado no corpo da requisição.
- **Autorização por dono do recurso:** Arquivar uma denúncia é permitido apenas ao autor (cidadaoId) ou a atendente/administrador.
- **Configuração segura:** Helmet, CORS explícito, segredos somente em variáveis de ambiente, erro sem stack trace ao cliente.

---

## Pré-requisitos

- Node.js 18.17 ou superior
- npm 10 ou superior
- Banco PostgreSQL (Neon ou local) com a URL configurada em `DATABASE_URL`

---

## Como executar

### Backend

```bash
cd backend
npm install
```

Configure o arquivo `backend/.env` com a URL do banco PostgreSQL:

```
DATABASE_URL=postgres://usuario:senha@host:5432/banco?sslmode=require
```

Em seguida:

```bash
npm run migration:run
npm run start:dev
```

A API fica disponível em `http://localhost:3001/api` e a documentação Swagger em `http://localhost:3001/api/docs`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

A aplicação fica disponível em `http://localhost:3000`. O endereço da API pode ser configurado com a variável `NEXT_PUBLIC_API_URL` (o padrão é `http://localhost:3001/api`).

---

## Scripts de execução rápida

Para iniciar backend e frontend com um único comando:

- Linux e macOS: `./start.sh`
- Windows: execute `start.bat` (ou clique duas vezes nele)

---

## Endpoints da API (sob `/api`)

| Método | Rota | Descrição | Login? |
|--------|------|-----------|--------|
| POST | `/api/sessao` | Login (retorna cookie de sessão, rate limit 5/min) | Não |
| GET | `/api/sessao` | Quem sou eu | Sim |
| DELETE | `/api/sessao` | Logout | Sim |
| GET | `/api/denuncias` | Listar denúncias (filtros + paginação) | Não |
| GET | `/api/denuncias/mapa` | Denúncias para o mapa | Não |
| GET | `/api/denuncias/:id` | Detalhar uma denúncia | Não |
| POST | `/api/denuncias` | Criar denúncia (autor = logado) | Sim |
| PATCH | `/api/denuncias/:id` | Atualizar dados da denúncia | Sim |
| PATCH | `/api/denuncias/:id/status` | Mudar status (atendente/admin) | Sim |
| DELETE | `/api/denuncias/:id` | Arquivar (soft-delete) — somente autor ou admin/atendente | Sim |
| GET | `/api/denuncias/:id/anexos` | Listar anexos | Não |
| POST | `/api/denuncias/:id/anexos` | Adicionar anexo por URL | Sim |
| DELETE | `/api/denuncias/:id/anexos/:anexoId` | Remover anexo | Sim |
| GET | `/api/denuncias/:id/historico` | Histórico de mudanças de status | Não |
| GET | `/api/denuncias/:id/linha-do-tempo` | Linha do tempo completa | Não |
| POST | `/api/denuncias/:id/encaminhamentos` | Encaminhar para um setor | Sim (atendente/admin) |
| GET | `/api/denuncias/:id/encaminhamentos` | Listar encaminhamentos | Não |
| PATCH | `/api/encaminhamentos/:id/aceite` | Confirmar recebimento do encaminhamento | Sim (atendente/admin) |
| GET | `/api/setores` | Listar setores | Não |
| POST | `/api/setores` | Criar setor | Sim (admin) |
| PATCH | `/api/setores/:id` | Atualizar setor | Sim (admin) |
| PATCH | `/api/setores/:id/desativar` | Desativar setor | Sim (admin) |
| GET | `/api/usuarios` | Listar usuários | Sim (atendente/admin) |
| GET | `/api/usuarios/:id` | Buscar usuário | Sim (atendente/admin) |

---

## Testes

O backend possui testes automatizados cobrindo regras de negócio. Todos passam:

```bash
cd backend
npm test
```

---

## Variáveis de ambiente importantes (backend/.env)

```
PORT=3001
DATABASE_URL=postgres://usuario:senha@host:5432/banco?sslmode=require
SESSION_SECRET=troque-esta-chave-por-uma-segura-e-aleatoria-em-producao
CORS_ORIGIN=http://localhost:3000
SESSION_TTL=28800000
LOG_QUERIES=false
```

> `DATABASE_URL` é a string de conexão do PostgreSQL (ex: Neon).  
> `SESSION_SECRET` é usado para assinar o cookie de sessão. Nunca commite este arquivo.

---

## Licença

MIT.
