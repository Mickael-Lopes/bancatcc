# BancaTCC

Sistema web para agendar e acompanhar bancas de TCC. O aluno cadastra o trabalho e envia o PDF, o orientador aprova a versão, o aluno solicita a banca, a coordenação confirma a data e os membros registram as notas. No fim, o sistema gera a ata.

## Equipe

- Mickael Lopes
- Henrique Paixão

## Tecnologias

- React 19 + TypeScript (modo `strict`)
- Vite
- React Router
- Bootstrap 5
- JSON Server (API simulada a partir do `db.json`)
- lucide-react (ícones)

## Como executar

É preciso ter o Node.js 20 ou mais recente.

```bash
npm install
npm run api
npm run dev
```

Rode `npm run api` e `npm run dev` em terminais separados. A API sobe em `http://localhost:3001` e a aplicação em `http://localhost:5173`.

Outros comandos:

```bash
npm run build
npm run lint
```

## Usuários de teste

Todos usam a senha `123`. Na tela de login também há botões de acesso rápido.

| Perfil | E-mail | Situação no banco de exemplo |
| --- | --- | --- |
| Aluno | ana@univ.edu.br | PDF aprovado, apta a solicitar banca |
| Aluno | bruno@univ.edu.br | Banca confirmada para 10/12/2026 |
| Aluno | diego@univ.edu.br | Banca realizada, aprovado com ressalvas |
| Aluno | fernanda@univ.edu.br | PDF aguardando o orientador |
| Aluno | gabriel@univ.edu.br | Ainda sem TCC cadastrado |
| Professor | carlos@univ.edu.br | Orienta Ana, Diego e Fernanda; avaliador na banca do Bruno |
| Professor | marina@univ.edu.br | Presidente da banca do Bruno |
| Professor | roberto@univ.edu.br | Suplente com convite pendente |
| Professor | juliana@ufsc.br | Membro externo (UFSC) |
| Professor | paulo@univ.edu.br | Coorientador do Bruno; suplente na banca do Diego |
| Coordenador | helena@univ.edu.br | Coordenação do curso |

## Estrutura de pastas

```
src/
  components/   componentes reutilizáveis (Button, Input, Select, Table, Modal, Card, Alert...)
  contexts/     sessão do usuário logado
  hooks/        useRecurso, para carregar dados da API
  layouts/      layout principal, menus por perfil e rota protegida
  models/       interfaces, tipos e regras de negócio (conflitos, nota final, resultado)
  pages/        telas do sistema
  services/     acesso à API (um serviço por recurso)
  utils/        formatação de datas, notas e rótulos
```

Os componentes não chamam a API: recebem tudo por props. As chamadas ficam nos `services`, e as regras de negócio ficam nos `models`, em funções puras.

## Requisitos implementados

| RF | Requisito | Tipo | Onde |
| --- | --- | --- | --- |
| RF01 | Login com redirecionamento por perfil | Obrigatório | `Login`, `RotaProtegida` |
| RF02 | Manter salas | Obrigatório | `Salas` |
| RF03 | Manter períodos letivos (janela de agendamento e prazos) | Obrigatório | `Periodos` |
| RF04 | Manter professores (titulação e membro externo) | Obrigatório | `Professores` |
| RF05 | Cadastrar TCC | Obrigatório | `MeuTcc` |
| RF06 | Enviar PDF | Obrigatório | `EnvioPdf` |
| RF07 | Validar arquivo (só PDF, até 20 MB) | Obrigatório | `EnvioPdf`, `models/ArquivoTcc.ts` |
| RF08 | Histórico de versões | Obrigatório | `HistoricoVersoes` |
| RF09 | Aprovar ou rejeitar PDF | Obrigatório | `Orientacoes` |
| RF10 | Solicitar banca (só para TCC `APTO_BANCA`) | Obrigatório | `SolicitarBanca` |
| RF11 | Verificar conflito de sala | Obrigatório | `models/Banca.ts` |
| RF12 | Agenda de bancas (filtro por status, confirmar, reagendar, cancelar) | Obrigatório | `AgendaBancas` |
| RF13 | Registrar avaliação (nota de 0 a 10 e parecer) | Obrigatório | `AvaliacaoBanca` |
| RF14 | Calcular resultado | Obrigatório | `models/Banca.ts`, `resultadoService` |
| RF15 | Disponibilidade do professor e horários livres em comum | Bônus | `Disponibilidade`, `SolicitarBanca` |
| RF16 | Gerar ata imprimível | Bônus | `AtaBanca` |
| RF17 | Notificações com indicador de não lidas | Bônus | `Notificacoes`, `Navbar` |
| RF18 | Painel inicial com indicadores e próximas ações por perfil | Bônus | `Painel`, `PainelAluno`, `PainelProfessor`, `PainelCoordenador` |

Os 18 requisitos foram implementados. Além deles, o sistema calcula o hash SHA-256 do PDF e guarda uma cópia do arquivo em Base64.

## Regras de negócio

- Aprovar uma versão `PRE_BANCA` muda o TCC para `APTO_BANCA`. Só nesse status o aluno pode solicitar a banca.
- Duas bancas ativas (solicitadas, confirmadas ou reagendadas) não podem usar a mesma sala em horários sobrepostos. O sistema também impede que um professor esteja em duas bancas ao mesmo tempo.
- O agendamento só é aceito dentro da janela do período letivo.
- A nota final é a média das notas dos membros titulares (presidente e avaliadores):
  - média menor que 6,0: `REPROVADO`;
  - média maior ou igual a 6,0 e algum membro exigiu correções: `APROVADO_COM_RESSALVAS`, com prazo de 15 dias para a versão corrigida;
  - nos demais casos: `APROVADO`.

## Observação sobre o modelo de dados

A tabela `avaliacoes` tem o campo `exigeCorrecoes`, que não está no MER original. Ele foi incluído para que cada membro indique se o trabalho precisa de correções, e é a partir dele que o sistema decide entre "aprovado" e "aprovado com ressalvas".

O `db.json` já vem com dados de exemplo para testar todos os fluxos.
