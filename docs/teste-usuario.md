# Relatório de Teste com Usuário — Sistema Para Denunciar Problemas Urbanos

> **Critério 4 da Rubrica P3:** 1 sessão, 3 correções registradas  
> **Data:** `<data>` | **Testador:** `<nome/perfil>` | **Observador:** `<nome>`

---

## 1. Perfil do Testador

| Campo | Valor |
|-------|-------|
| Nome | `<nome>` |
| Perfil | `<cidadão / atendente / administrador / outro>` |
| Experiência prévia com sistemas similares | `<sim/não — descreva>` |
| Dispositivo usado | `<navegador / celular / tablet>` |
| Rede | `<wifi / 4G / cabo>` |

---

## 2. Cenário Principal Testado

> **Cenário:** Cidadão cria denúncia de buraco na via, acompanha status no mapa, recebe notificação de encaminhamento e vê denúncia resolvida.

| Passo | Ação esperada | Resultado | Tempo | Observações |
|-------|---------------|-----------|-------|-------------|
| 1 | Acessa `/api/docs` | ✅/❌ | | |
| 2 | Faz login (`POST /api/sessao`) | ✅/❌ | | |
| 3 | Cria denúncia (`POST /api/denuncias`) | ✅/❌ | | |
| 4 | Verifica denúncia no mapa (`GET /api/denuncias/mapa`) | ✅/❌ | | |
| 5 | Login como atendente → encaminha (`POST /encaminhamentos`) | ✅/❌ | | |
| 6 | Muda status para `encaminhada` | ✅/❌ | | |
| 7 | Muda status para `em_andamento` | ✅/❌ | | |
| 8 | Muda status para `resolvida` | ✅/❌ | | |
| 9 | Verifica linha do tempo (`GET /linha-do-tempo`) | ✅/❌ | | |

---

## 3. Problemas Encontrados (máximo 3 correções prioritárias)

| # | Problema | Severidade | Onde ocorreu | Correção aplicada | Status |
|---|----------|------------|--------------|-------------------|--------|
| 1 | | 🔴 Crítica / 🟡 Média / 🟢 Baixa | | | ✅ Corrigido / ⏳ Pendente |
| 2 | | 🔴 Crítica / 🟡 Média / 🟢 Baixa | | | ✅ Corrigido / ⏳ Pendente |
| 3 | | 🔴 Crítica / 🟡 Média / 🟢 Baixa | | | ✅ Corrigido / ⏳ Pendente |

> **Regra:** Registre **exatamente 3 problemas** (ou marque "Nenhum problema adicional" se não houver mais).  
> Se houver mais de 3, priorize os 3 mais graves.

---

## 4. Observações Livres do Testador

> **O que mais chamou atenção (positivo ou negativo)?**  
> `<texto livre>`

> **O que foi mais confuso ou difícil?**  
> `<texto livre>`

> **O que funcionou muito bem?**  
> `<texto livre>`

> **Sugestões de melhoria**  
> `<texto livre>`

---

## 5. Tempo Total da Sessão

| Início | Fim | Duração |
|--------|-----|---------|
| `<hh:mm>` | `<hh:mm>` | `<minutos>` |

---

## 6. Assinaturas

| Papel | Nome | Assinatura | Data |
|-------|------|------------|------|
| Testador | `<nome>` | | `<data>` |
| Observador | `<nome>` | | `<data>` |

---

## Checklist Final (critério 4 da rubrica)

- [ ] 1 sessão de teste realizada com usuário **de fora da equipe**
- [ ] 3 correções prioritárias registradas (ou "nenhum problema adicional")
- [ ] Correções aplicadas e validadas
- [ ] Documento salvo em `docs/teste-usuario.md`
- [ ] Commits das correções feitos no repositório
