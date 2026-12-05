# BancaTCC

Sistema de agendamento de banca de TCC e postagem do PDF.

**Tecnologias:** React (Vite) · TypeScript (`strict`) · Bootstrap 5 · React Router · JSON Server

## Integrantes

- Heitor Felipe Trindade Deodato — matrícula 20241002801921

## Como executar

```bash
npm install
npm run api   # terminal 1 — JSON Server em http://localhost:3001
npm run dev   # terminal 2 — aplicação em http://localhost:5173
```

Para conferir a compilação: `npm run build`.

## Usuários de teste

O `db.json` começa vazio, só com o coordenador. Os demais dados são cadastrados pelo próprio sistema.

| Perfil      | E-mail             | Senha |
|-------------|--------------------|-------|
| Coordenador | helena@univ.edu.br | 123   |

Alunos e professores podem se cadastrar sozinhos pelo link **"Cadastre-se"** na tela de login
(o aluno precisa de um curso já cadastrado pelo coordenador). Os cadastrados pelo coordenador
recebem a senha **123**.

### Roteiro de uso

1. **Coordenador:** cadastra curso, salas e o período letivo.
   Alunos e professores fazem o autocadastro (ou o coordenador cadastra).
2. **Aluno:** cadastra o TCC em "Meu TCC" e envia o PDF de pré-banca em "Enviar PDF".
3. **Orientador:** aprova o PDF em "PDFs dos orientandos" → o TCC fica APTO_BANCA.
4. **Aluno:** solicita a banca (avaliadores, data, modalidade e sala ou link).
5. **Coordenador:** confirma, reagenda ou cancela a banca na "Agenda de bancas".
6. **Professores da banca:** registram nota e parecer em "Minhas bancas" → o sistema calcula a nota final e o resultado.

## Estrutura

```
src/
├── components/  componentes visuais reutilizáveis (não acessam a API)
├── models/      interfaces do MER, tipos de união e regras puras (ex.: calcularNotaFinal)
├── pages/       telas (uma por rota), chamam os services
├── services/    acesso tipado ao JSON Server (api.ts tem o request<T> e o CRUD genérico crud<T>)
├── App.tsx      rotas e proteção por perfil
└── main.tsx
```

## Requisitos implementados

| ID   | Requisito                     | Onde                                                     |
|------|-------------------------------|----------------------------------------------------------|
| RF01 | Login                         | `pages/Login.tsx`, `services/usuarioService.ts`          |
| RF02 | Manter salas                  | `pages/Salas.tsx`                                        |
| RF03 | Manter períodos letivos       | `pages/Periodos.tsx`                                     |
| RF04 | Manter professores            | `pages/Professores.tsx`                                  |
| RF05 | Cadastrar TCC                 | `pages/CadastroTcc.tsx`                                  |
| RF06 | Enviar PDF                    | `pages/EnvioPdf.tsx`                                     |
| RF07 | Validar arquivo (PDF ≤ 20 MB) | `models/ArquivoTcc.ts` → `validarArquivoPdf`             |
| RF08 | Histórico de versões          | `pages/EnvioPdf.tsx`, `pages/ArquivosOrientandos.tsx`    |
| RF09 | Aprovar ou rejeitar PDF       | `pages/ArquivosOrientandos.tsx`                          |
| RF10 | Solicitar banca               | `pages/SolicitarBanca.tsx`                               |
| RF11 | Verificar conflito de sala    | `models/Banca.ts` → `buscarConflitoDeSala`               |
| RF12 | Agenda de bancas              | `pages/AgendaBancas.tsx`                                 |
| RF13 | Registrar avaliação           | `pages/AvaliacaoBanca.tsx`                               |
| RF14 | Calcular resultado            | `models/Avaliacao.ts` → `calcularNotaFinal`, `calcularResultado` |

Os requisitos bônus (RF15–RF18) não foram implementados. Também foram incluídas as telas de
**Alunos** e **Cursos** para o coordenador, já que o banco começa vazio.

## Observações e simplificações

- O login é simulado (busca em `/usuarios` por e-mail e senha, sem criptografia).
- O JSON Server não guarda arquivos: em `arquivos` ficam só os metadados do PDF
  (nome, tamanho, tipo, versão, data e o hash SHA-256 calculado no navegador).
- Em `avaliacoes` foi incluído o campo `exigeCorrecoes`, necessário para o RF14.
- Os membros da banca já entram com o convite ACEITO, para simplificar o fluxo.
- Ao rejeitar um PDF, o motivo fica no campo `observacao` da versão, visível no histórico do aluno.
- O JSON Server 0.17 apaga em cascata os registros ligados; por isso o sistema não deixa excluir
  salas, períodos, cursos, alunos ou professores que já estão em uso.
- O script `api` roda sem `--watch`: no Windows o `--watch` reinicia o servidor a cada gravação.
