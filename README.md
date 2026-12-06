# Sistema Para Denunciar Problemas Urbanos

Plataforma web para registrar e acompanhar problemas urbanos da cidade, como buracos nas vias, postes queimados e lixo acumulado. Cada denuncia aparece em um mapa para que outros moradores tenham ciencia do problema e possam acompanhar seu status.

## Visao geral

O projeto e dividido em duas partes independentes que se comunicam por HTTP:

| Pasta      | Descricao                                        | Stack                                   |
| ---------- | ------------------------------------------------ | --------------------------------------- |
| `backend`  | API REST com CRUD de denuncias                    | NestJS, TypeORM, SQLite, Zod, Swagger   |
| `frontend` | Aplicacao web com lista e mapa das denuncias      | Next.js, React, Tailwind CSS, Leaflet   |

## Funcionalidades

<<<<<<< Updated upstream
- Cadastro de denuncia com titulo, descricao, categoria, localizacao (latitude/longitude) e anexo opcional por URL
- Listagem com filtros por categoria, status, setor e busca por texto, mais opcao de exibir arquivadas; paginacao (maximo 100 por pagina)
- Atualizacao dos dados de uma denuncia enquanto estiver "recebida" (autor) ou a qualquer tempo (atendente/administrador)
- Maquina de estados do status: recebida -> encaminhada -> em_andamento -> resolvida; reabertura (resolvida -> recebida) exclusiva do administrador, com comentario (PATCH /api/denuncias/:id/status)
- Encaminhamento de denuncia para um setor (POST /api/denuncias/:id/encaminhamentos) e aceite do encaminhamento (PATCH /api/encaminhamentos/:id/aceite)
- Historico de mudancas de status e linha do tempo da denuncia (GET /api/denuncias/:id/historico e /linha-do-tempo)
- Mapa com marcadores por categoria e detalhes de cada denuncia (GET /api/denuncias/mapa)
- Anexo por URL a uma denuncia (limite de 5 anexos; somente denuncia nao arquivada)
- Arquivamento logico (soft-delete) de denuncias (DELETE /api/denuncias/:id = arquiva, nao remove fisicamente)
- Cadastro/listagem de cidadãos, atendentes e administradores; listagem agregada de usuarios (GET /api/usuarios)
- Cadastro, listagem, atualizacao e desativacao de setores (POST/PATCH /api/setores, PATCH /api/setores/:id/desativar)
- Autenticacao por cookie de sessao (httpOnly, assinado) com papéis: cidadao, atendente, administrador; desativacao logica de usuarios e setores
=======
- Cadastro de denuncia com titulo, descricao, categoria e localizacao (latitude e longitude)
- Anexo opcional de foto por URL
- Listagem com filtros por categoria e status
- Atualizacao do status: recebida, encaminhada, em andamento ou resolvida
- Mapa com marcadores por categoria e pop-up com detalhes de cada denuncia
- Remocao de denuncias
- Autenticacao por sessao (cookie httpOnly assinado) com papéis: cidadão, atendente e administrador
>>>>>>> Stashed changes

## Pré-requisitos

- Node.js 18.17 ou superior
- npm 10 ou superior

## Como executar

### Backend

```bash
cd backend
npm install
npm run start:dev
```

A API fica disponivel em `http://localhost:3001/api` e a documentacao Swagger em `http://localhost:3001/api/docs`. O banco de dados SQLite e criado automaticamente no arquivo `backend/dev.db`.

### Autenticacao

Todas as rotas da API (exceto `POST /api/sessao`) exigem autenticacao por sessao. Antes de consumir qualquer endpoint protegido, faca login:

```http
POST /api/sessao
Content-Type: application/json

{
  "email": "usuario@exemplo.com",
  "senha": "senha123"
}
```

O login cria um cookie de sessao `session_id` (httpOnly, assinado) que deve ser enviado nas requisicoes subsequentes. O papel do usuario (`cidadao`, `atendente` ou `administrador`) e obtido da sessao, nunca de cabecalhos enviados pelo cliente.

Ao criar uma denuncia, o autor e automaticamente o usuario logado da sessao (cidadaoId nao e mais enviado no corpo da requisicao).

### Frontend

```bash
cd frontend
npm install
npm run dev
```

A aplicacao fica disponivel em `http://localhost:3000`. O endereco da API pode ser configurado com a variavel `NEXT_PUBLIC_API_URL` (o padrao e `http://localhost:3001/api`).

## Scripts de execucao rapida

Para iniciar backend e frontend com um unico comando:

- Linux e macOS: `./start.sh`
- Windows: execute `start.bat` (ou clique duas vezes nele)

Os scripts instalam as dependencias caso ainda nao existam, sobem a API e o aplicativo, aguardam o frontend responder e abrem o navegador em `http://localhost:3000`. No Linux e no macOS, pressione Ctrl+C para encerrar os dois processos; no Windows, feche as janelas do backend e do frontend.

## Endpoints da API

| Metodo | Rota                                      | Descricao                                                                        
| ------ | ----------------------------------------- | -------------------------------------------------------------------------------- 
| POST   | `/api/denuncias`                          | Cadastra uma denuncia (status `recebida`)                                        
| GET    | `/api/denuncias`                          | Lista denuncias (`?categoria=`, `?status=`, `?setor=`, `?busca=`, `?arquivadas=`, `?pagina=`, `?limite=`) |
| GET    | `/api/denuncias/mapa`                     | Lista denuncias ativas para o mapa (sem paginacao)                               
| GET    | `/api/denuncias/:id`                      | Detalha uma denuncia                                                             
| PATCH  | `/api/denuncias/:id`                      | Atualiza campos (status tem rota propria)                                        
| PATCH  | `/api/denuncias/:id/status`               | Muda o status seguindo fluxo recebida -> encaminhada -> em_andamento -> resolvida |
| DELETE | `/api/denuncias/:id`                      | Arquiva (soft-delete) uma denuncia                                               
| POST   | `/api/denuncias/:id/anexos`               | Adiciona anexo por URL (limite 5; 409 se arquivada)                              
| GET    | `/api/denuncias/:id/anexos`               | Lista anexos de uma denuncia                                                     
| DELETE | `/api/denuncias/:id/anexos/:anexoId`      | Remove um anexo                                                                  
| POST   | `/api/denuncias/:id/encaminhamentos`      | Encaminha denuncia para setor e move para `encaminhada` (mesma transacao)        
| GET    | `/api/denuncias/:id/encaminhamentos`      | Lista encaminhamentos de uma denuncia                                            
| PATCH  | `/api/encaminhamentos/:id/aceite`         | Confirma o recebimento (aceite) do encaminhamento                                
| GET    | `/api/denuncias/:id/historico`            | Linha de mudancas de status da denuncia                                          
| GET    | `/api/denuncias/:id/linha-do-tempo`       | Linha do tempo (historico + encaminhamentos + anexos)                            
| POST   | `/api/setores`                            | Cadastra setor (administrador)                                                   
| GET    | `/api/setores`                            | Lista setores (paginado)                                                         
| GET    | `/api/setores/:id`                        | Detalha um setor                                                                 
| PATCH  | `/api/setores/:id`                        | Atualiza um setor (administrador)                                                
| PATCH  | `/api/setores/:id/desativar`              | Desativa (soft-delete) um setor                                                  
| GET    | `/api/usuarios`                           | Lista usuarios (filtro por tipo/ativo/nome)                                      
| GET    | `/api/usuarios/:id`                       | Detalha um usuario                                                               
| POST   | `/api/cidadaos`                           | Cadastro publico de cidadao                                                      
| GET/PATCH/DELETE | `/api/cidadaos/:id`              | Lista/detalha/desativa cidadao                                                  
| POST/GET/PATCH/DELETE | `/api/atendentes/:id`        | Cadastro/lista/detalha/atualiza/desativa atendente                             
| POST/GET/PATCH/DELETE | `/api/administradores/:id`     | Cadastro/lista/detalha/atualiza/desativa administrador                       
| POST   | `/api/sessao`                             | Login (cookie de sessao)                                                         
| GET    | `/api/sessao`                             | Quem sou eu                                                                      
| DELETE | `/api/sessao`                             | Logout                                                                           

## Validacao

O backend valida as requisicoes com schemas Zod por meio do `nestjs-zod`. Campos fora das regras (titulo 5-100, descricao 10-1000, coordenadas entre -90/90 e -180/180, categoria valida, URL valida) retornam erro 400 com detalhes do campo invalido. Transicoes de status invalidas retornam 409; anexo acima do limite (5) ou denuncia arquivada retorna 409. O formulario do frontend aplica as mesmas regras de validacao no cliente antes de enviar.

## Documentacao

- `docs/Canvas.md`: canvas do projeto com problema, solucao, publico-alvo e criterios de sucesso.

## Licenca

MIT, conforme definido no canvas do projeto.
