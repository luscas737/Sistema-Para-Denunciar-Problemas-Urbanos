# Guia de Deploy — Sistema Para Denunciar Problemas Urbanos

Este documento permite que **outra pessoa** refaça o deploy do zero.

---

## 1. Arquitetura (C4 Nível 2)

```
┌─────────────┐     HTTPS      ┌─────────────┐     HTTP       ┌─────────────┐
│   Cliente   │ ◄─────────────► │   Render    │ ◄────────────► │   Neon      │
│  (Navegador)│                 │  (API Nest) │                │  (Postgres) │
└─────────────┘                 └─────────────┘                └─────────────┘
       ▲                              │
       │                              │
       │                         ┌────┴────┐
       │                         │  Sessões │
       │                         │ (Postgres)│
       │                         └─────────┘
       │
  HTTPS obrigatório
  Cookie Secure + HttpOnly
  Rate limit: 5 req/min no login
```

---

## 2. Contas e Onde Ficam os Segredos

| Segredo | Onde fica | Nunca no Git |
|---------|-----------|--------------|
| `DATABASE_URL` (interna) | Painel do Render → Environment | ✅ |
| `DATABASE_URL` (externa) | Gerenciador de senhas (1Password, Bitwarden) | ✅ |
| `SESSION_SECRET` (produção) | Painel do Render → Environment | ✅ |
| `SESSION_SECRET` (dev) | `.env` local | ❌ (já no .gitignore) |
| `CORS_ORIGIN` | Painel do Render | ✅ |

> **Regra:** Segredos de produção **nunca** vão para o repositório. Use variáveis de ambiente da plataforma.

---

## 3. Variáveis de Ambiente

### Produção (painel do Render)

| Variável | Valor | Exemplo |
|----------|-------|---------|
| `NODE_ENV` | `production` | `production` |
| `DATABASE_URL` | URL **interna** do Neon | `postgres://user:pass@ep-xxx.us-east-1.aws.neon.tech/db?sslmode=require` |
| `SESSION_SECRET` | String aleatória ≥ 32 chars | `a1b2c3d4e5f6...` (gere com `openssl rand -hex 32`) |
| `CORS_ORIGIN` | URL do frontend | `https://seu-frontend.vercel.app` |
| `SESSION_TTL` | `28800000` (8h) | `28800000` |
| `LOG_QUERIES` | `false` | `false` |

### Desenvolvimento (`.env` local)

```bash
cp .env.example .env
# Edite com sua DATABASE_URL local ou do Neon
```

---

## 3. Passo a Passo do Deploy

### 1. Preparar o Código

```bash
# No backend/package.json, já existem:
# "start:prod": "node dist/main.js"
# "migration:run:prod": "typeorm-ts-node-commonjs migration:run -d src/database/data-source.ts"
# "seed:admin": "node dist/seed-admin.js"
```

`main.ts` — porta dinâmica em todas as interfaces:
```ts
await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
```

`configurar-app.ts` — **primeira linha**:
```ts
app.set('trust proxy', 1);
```

### 2. Sessões no PostgreSQL (produção)

```bash
npm install connect-pg-simple
npm install -D @types/connect-pg-simple
npm run migration:create src/migracoes/CriaSessao
```

Migração `CriaSessao`:
```ts
public async up(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.query(`CREATE TABLE "sessao" ("sid" varchar NOT NULL PRIMARY KEY, "sess" json NOT NULL, "expire" timestamp(6) NOT NULL)`);
  await queryRunner.query(`CREATE INDEX "IDX_sessao_expire" ON "sessao" ("expire")`);
}
public async down(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.query(`DROP TABLE "sessao"`);
}
```

No `configurar-app.ts`:
```ts
import connectPgSimple from 'connect-pg-simple';

app.use(
  session({
    name: 'sid',
    store: new (connectPgSimple(session))({ conString: process.env.DATABASE_URL, tableName: 'sessao' }),
    // ...resto igual ao M08
  }),
);
```

### 3. Health Check

`src/saude/saude.controller.ts` (já criado):
```ts
@Get()
async verificar() {
  try {
    await this.banco.query('SELECT 1');
    return { status: 'ok' };
  } catch {
    throw new ServiceUnavailableException('Banco de dados indisponível');
  }
}
```

### 4. Ensaio Geral Local (simula produção)

```bash
# Linux/macOS/WSL/Git Bash
export NODE_ENV=production
export DATABASE_URL=postgres://usuario:senha@host:5432/banco?sslmode=require
export SESSION_SECRET=chave-super-secreta-com-mais-de-32-caracteres
export CORS_ORIGIN=http://localhost:3000
export SESSION_TTL=28800000

npm run build
npm run migration:run:prod
npm run seed:admin
npm run start:prod
```

Em outro terminal:
```bash
curl -H "X-Forwarded-Proto: https" http://localhost:3001/api/health
# Deve retornar: {"status":"ok"}

curl -c cookies.txt -X POST http://localhost:3001/api/sessao \
  -H "Content-Type: application/json" \
  -d '{"email":"ana@prefeitura.gov.br","senha":"senha123"}'
# Deve retornar Set-Cookie com Secure
```

---

## 4. Banco e Serviço no Render

### Banco PostgreSQL (Neon)
1. Crie projeto no [Neon](https://neon.tech)
2. Crie banco `sistema_denuncias`
3. Copie a **URL interna** (para a API) e a **externa** (para seu acesso)
4. Ative **backup automático** (Point-in-time recovery)

### Serviço Web (Render)
1. New → Web Service → Conecte o repositório GitHub
2. Configuração:

| Campo | Valor |
|-------|-------|
| Branch | `main` |
| Root Directory | raiz do repo (onde está `package-lock.json`) |
| Build Command | `npm ci && npm run build -w backend` |
| Start Command | `npm run migration:run:prod -w backend && npm run start:prod -w backend` |
| Health Check Path | `/api/health` |

3. Environment Variables (copie da tabela acima)

---

## 5. Primeiro Usuário em Produção

```bash
# Da sua máquina, contra a URL EXTERNA do Neon
export DATABASE_URL="postgres://user:pass@ep-xxx.us-east-1.aws.neon.tech/db?sslmode=require"
export ADMIN_EMAIL="coordenacao@orgao.gov.br"
export ADMIN_SENHA="senha-muito-longa-e-segura-so-de-producao"

cd backend
npm run build
npm run seed:admin

# Limpe as variáveis
unset DATABASE_URL ADMIN_EMAIL ADMIN_SENHA
```

---

## 6. Checklist de Verificação

- [ ] `https://sua-api.onrender.com/api/health` → `{"status":"ok"}`
- [ ] Cabeçalhos: `strict-transport-security` presente, sem `x-powered-by`
- [ ] Login devolve `Set-Cookie` com `Secure; HttpOnly; SameSite=Lax`
- [ ] Requisição autenticada subsequente retorna 200
- [ ] `/api/docs` abre corretamente
- [ ] `http://` redireciona para `https://`
- [ ] **Teste no celular com 4G** (fora da rede do campus)

---

## 7. Deploy Contínuo

No Render: **Auto-Deploy** → `Yes` (e marque "Wait for CI" se disponível).

Fluxo:
```mermaid
flowchart LR
    B[branch] --> PR[PR] --> CI{CI verde?}
    CI -- não --> B
    CI -- sim --> M[merge na main] --> D[deploy] --> H{health ok?}
    H -- sim --> N[nova versão no ar]
    H -- não --> V[versão anterior continua]
```

---

## 8. Como Reverter

### Código com bug → Rollback do deploy
No painel do Render: **Rollback** para o deploy anterior.

### Dado destruído → Restaurar backup
```bash
# 1. Crie banco de restauração no Neon
# 2. Baixe o backup (Point-in-time recovery) do painel do Neon
# 3. Restaure no banco de restauração
# 4. Aponte a API para o banco restaurado (altere DATABASE_URL)
# 5. Teste: login, listagem, criação
```

---

## 9. Custo Mensal Estimado

| Recurso | Plano | Custo |
|---------|-------|-------|
| Render Web Service | Free (dorme após 15min inativo) | $0 |
| Neon PostgreSQL | Free (0.5 GB) | $0 |
| **Total** | | **$0** |

> ⚠️ Quando sair do gratuito: Render Starter $7/mês + Neon Scale $19/mês ≈ **$26/mês**.

---

## 10. Decisões Registradas

| Decisão | Justificativa |
|---------|---------------|
| Plataforma: Render | Deploy automático, PostgreSQL gerenciado no Neon, HTTPS grátis |
| Banco: Neon | PostgreSQL gerenciado, backup point-in-time, branch de banco |
| Sessões no Postgres | Sobrevive a restart, compartilhado entre instâncias |
| `trust proxy: 1` | Necessário para cookie `Secure` atrás do proxy do Render |
| `SESSION_SECRET` único de produção | Segurança: segredo de dev ≠ segredo de prod |
| Backup automático Neon | Point-in-time recovery (até 7 dias no free) |

---

## Contato

- **Repositório:** https://github.com/seu-usuario/seu-repo
- **API Docs:** https://sua-api.onrender.com/api/docs
- **Health Check:** https://sua-api.onrender.com/api/health

---

> **Teste final:** Abra a URL no celular com 4G (fora da rede do campus). Se funcionar, o deploy está pronto para a P3.
