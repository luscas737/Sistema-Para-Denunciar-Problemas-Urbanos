# Manual de Manutenção — Sistema Para Denunciar Problemas Urbanos

> **Escrito como se o sistema fosse ser entregue amanhã.**  
> Base do termo de transferência da P4.

---

## 1. Quem Opera no Dia a Dia?

| Função | Quem | Como acessa |
|--------|------|-------------|
| Operação diária (criar/visualizar denúncias) | Secretária da Ouvidoria | `/api/docs` ou painel web |
| Triagem e encaminhamento | Atendente da Ouvidoria | `/api/docs` ou painel web |
| Gestão de usuários/setores | Administrador do sistema | `/api/docs` ou painel web |

---

## 2. Quem Corrige Erros e Até Quando?

| Período | Responsável | Contato |
|---------|-------------|---------|
| Até dez/2026 | Equipe de desenvolvimento original | Canal da equipe no Slack/Teams |
| Após dez/2026 | TI da organização / Empresa contratada | Contrato de suporte a definir |

**SLA combinado:** Resposta em até 4h úteis para falha crítica (API fora do ar); 24h úteis para bugs não críticos.

---

## 3. Como Pedir Ajuda e Tempo de Resposta

| Canal | Prazo de Resposta | Uso |
|-------|-------------------|-----|
| Canal da equipe (Slack/Teams) | 30 min (horário comercial) | Dúvidas rápidas, avisos |
| E-mail da coordenação | 4h úteis | Falhas, solicitações formais |
| Issue no GitHub | 24h úteis | Bugs, melhorias |

---

## 4. Onde Estão as Credenciais?

| Credencial | Onde Fica (Lugar, NUNCA o Valor) |
|------------|----------------------------------|
| `DATABASE_URL` (produção) | Painel do Render → Environment Variables |
| `DATABASE_URL` (externa) | Gerenciador de senhas da equipe (1Password/Bitwarden) |
| `SESSION_SECRET` (prod) | Painel do Render → Environment Variables |
| `SESSION_SECRET` (dev) | `.env` local (não versionado) |
| `CORS_ORIGIN` | Painel do Render |
| Credenciais do Neon | Gerenciador de senhas da equipe |
| Credenciais do Render | Gerenciador de senhas da equipe |

> **Regra:** Valores **nunca** em arquivos versionados, drives compartilhados sem controle de acesso, ou e-mails.

---

## 5. Quanto Custa por Mês?

| Recurso | Plano Atual | Custo Atual | Custo Projetado (pós-gratuito) |
|---------|-------------|-------------|-------------------------------|
| Render Web Service | Free | $0 | Starter: $7/mês |
| Neon PostgreSQL | Free | $0 | Scale: $19/mês |
| **Total** | | **$0** | **~$26/mês** |

**Quem paga quando deixar de ser gratuito?** Combinado por escrito no termo de transferência (P4).

---

## 6. Como Fazer Backup e Restaurar

### Backup Automático (Neon)
- O Neon faz **Point-in-time recovery** automático (até 7 dias no plano free).
- Verifique no painel do Neon: **Branches** → **Point-in-time recovery**.

### Backup Manual (sob demanda)

```bash
# 1. No container do banco (ou local com pg_dump)
docker compose exec db pg_dump --dbname="<DATABASE_URL_EXTERNA>" -Fc -f /tmp/backup.dump
docker compose cp db:/tmp/backup.dump ./backup.dump

# 2. Copie o backup.dump para local seguro (fora do repo, fora de drive compartilhado sem controle)
```

### Restauração (testada em 09/12/2026)

```bash
# 1. Crie banco de restauração no Neon
# Painel do Neon → Create branch → "Restore from point in time" OU
docker compose exec db createdb -U app app_restaurado

# 2. Restaure
docker compose cp ./backup.dump db:/tmp/backup.dump
docker compose exec db pg_restore -U app -d app_restaurado --no-owner /tmp/backup.dump

# 3. Verifique
docker compose exec db psql -U app -d app_restaurado -c "SELECT count(*) FROM denuncias;"
docker compose exec db psql -U app -d app_restaurado -c "SELECT count(*) FROM usuarios;"

# 4. Teste funcional
# Aponte a API para o banco restaurado (altere DATABASE_URL)
# npm run start:dev → teste login, listagem, criação
```

**Último teste de restauração:** 09/12/2026 — OK (contagens batem, login funciona).

> ⚠️ O `backup.dump` contém dados pessoais de todo mundo: **nunca** no Git nem em drive compartilhado sem controle de acesso. Apague a cópia local quando terminar.

---

## 7. Como Continuar o Desenvolvimento

| Artefato | Onde está | Como usar |
|----------|-----------|-----------|
| Código fonte | Repositório GitHub | `git clone`, `npm install`, `npm run start:dev` |
| Como rodar local | `README.md` (raiz) | `cd backend && npm run start:dev` |
| Como implantar | `docs/deploy.md` | Este arquivo |
| Como restaurar backup | `docs/deploy.md` seção 6 | Ver seção 6 acima |
| Documentação da API | `/api/docs` (Swagger) | `http://localhost:3001/api/docs` |
| Contrato OpenAPI | `backend/openapi.json` | `npm run gerar:schema` |
| Testes | `npm test` | `cd backend && npm test` |
| CI/CD | `.github/workflows/ci.yml` | Push na `main` → CI → Deploy automático |

---

## 8. Runbook — "A API Está Fora do Ar"

Seis passos de diagnóstico, do mais provável ao menos provável:

| Passo | Verificação | Comando/Local | Ação se Falhar |
|-------|-------------|---------------|----------------|
| 1 | `/api/health` responde? | `curl https://sua-api.onrender.com/api/health` | Se 503/timeout → passo 2 |
| 2 | Painel do Render mostra serviço ativo? | Dashboard Render → Services | Se "Deploy failed" → ver logs do deploy |
| 3 | Último deploy terminou? | Render → Deploy logs | Se falhou → ver erro (migração, build, variável) |
| 4 | Banco acessível? | Neon Dashboard → Connection info | Se "Connection refused" → ver credenciais/IP allowlist |
| 5 | Último deploy foi revertido? | Render → Deploy history → Rollback | Se sim → investigar commit quebrado |
| 6 | Logs da aplicação | Render → Logs do serviço | Procurar `ERROR`, `FATAL`, stack traces |

**Contato de escalação:** Se nada resolver em 15 min → escalar para coordenação da equipe.

---

## 9. Custo Mensal e Renovação

| Item | Custo Atual | Próxima Revisão | Responsável |
|------|-------------|-----------------|-------------|
| Render Web Service | $0 (Free) | Dez/2026 | Coordenação da equipe |
| Neon PostgreSQL | $0 (Free) | Dez/2026 | Coordenação da equipe |
| Domínio (se houver) | — | — | — |

**Quando deixar de ser gratuito:** Contratar plano pago **antes** de estourar limite (ex.: 400MB no Neon, 750h/mês no Render).

---

## 10. Decisões de Arquitetura (Resumo)

| Decisão | Justificativa |
|---------|---------------|
| Render + Neon | Deploy automático, PostgreSQL gerenciado, HTTPS grátis |
| Sessões no Postgres | Sobrevive a restart, compartilhado entre instâncias |
| `trust proxy: 1` | Necessário para cookie `Secure` atrás do proxy do Render |
| `SESSION_SECRET` único de produção | Segurança: segredo de dev ≠ segredo de prod |
| Backup automático Neon | Point-in-time recovery (até 7 dias no free) |
| `trust proxy: 1` (não `true`) | Segurança: confia só no primeiro proxy |
| Rate limit no login | 5 req/min por IP — previne brute force |

---

## Contato

- **Repositório:** https://github.com/seu-usuario/seu-repo
- **API Docs:** https://sua-api.onrender.com/api/docs
- **Health Check:** https://sua-api.onrender.com/api/health
- **Canal da equipe:** #sistema-denuncias (Slack/Teams)
