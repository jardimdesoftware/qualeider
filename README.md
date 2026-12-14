![License](https://img.shields.io/github/license/jardimdesoftware/qualeider)
![Last Commit](https://img.shields.io/github/last-commit/jardimdesoftware/qualeider)
![Top Languages](https://img.shields.io/github/languages/top/jardimdesoftware/qualeider)
![Repo Size](https://img.shields.io/github/repo-size/jardimdesoftware/qualeider)
![Contributors](https://img.shields.io/github/contributors/jardimdesoftware/qualeider)
![Open Issues](https://img.shields.io/github/issues/jardimdesoftware/qualeider)
![Open PRs](https://img.shields.io/github/issues-pr/jardimdesoftware/qualeider)
![Forks](https://img.shields.io/github/forks/jardimdesoftware/qualeider)
![Stars](https://img.shields.io/github/stars/jardimdesoftware/qualeider)

![Backend CI/CD](https://github.com/jardimdesoftware/qualeider/actions/workflows/backend-ci.yml/badge.svg)
![Frontend CI/CD](https://github.com/jardimdesoftware/qualeider/actions/workflows/frontend-ci.yml/badge.svg)
![CodeQL](https://github.com/jardimdesoftware/qualeider/actions/workflows/codeql.yml/badge.svg)
[![Code Quality](https://img.shields.io/badge/code%20quality-Excellent%20%C2%B7%200%20findings-brightgreen)](evidencias/code-quality-2026-12-14.jpg)
![OWASP ZAP](https://github.com/jardimdesoftware/qualeider/actions/workflows/owasp-zap.yml/badge.svg)
![Vulnerabilidades](https://raw.githubusercontent.com/jardimdesoftware/qualeider/badges/vulnerabilidades.svg)
![Cobertura backend](https://raw.githubusercontent.com/jardimdesoftware/qualeider/badges/cobertura-backend.svg)
![Branches backend](https://raw.githubusercontent.com/jardimdesoftware/qualeider/badges/branches-backend.svg)
![Cobertura frontend](https://raw.githubusercontent.com/jardimdesoftware/qualeider/badges/cobertura-frontend.svg)
![Branches frontend](https://raw.githubusercontent.com/jardimdesoftware/qualeider/badges/branches-frontend.svg)

# 🐄🥛 QuaLact

Plataforma web para gestão de produtores, animais e coletas diárias de leite,
apoiando o IFPE e os produtores no acompanhamento da produção leiteira com
mais organização, rastreabilidade e segurança.

Acesse agora pelo [link](https://alexandrejota.me/).

> **Nome do app:** o produto se chama **QuaLact** em toda a interface e documentação. `qualeider` é só o identificador técnico do repositório, das imagens Docker e do banco de dados.

## 💻 Tecnologias Utilizadas

- **Front-end:** Next.js, React e Tailwind CSS
- **Back-end:** NestJS, Prisma ORM e JWT
- **Banco de Dados:** PostgreSQL
- **Infraestrutura:** Docker, GitHub Actions, GHCR e Azure Container Apps

![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwind-css&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)
![Azure](https://img.shields.io/badge/Azure_Container_Apps-0078D4?style=for-the-badge&logo=microsoftazure&logoColor=white)

## 📅 Weekly
Acesse nossa weekly no [Canva](https://canva.link/cjnkfhj7uqdhunl).

## 🛠️ Rodando localmente

Use o [Makefile](Makefile) como ponto de entrada (`make help` lista os alvos disponíveis):

```bash
make setup   # cria os .env a partir dos .example
make dev     # sobe o postgres de desenvolvimento e roda o seed
make backend # roda o backend em modo watch
make frontend # roda o frontend em modo dev
```

## 👥 Equipe e Papéis

| Nome | Função |
|---|---|
| Marcelo Chagas | Dev Backend e DevSecOps |
| Jota Quaresma | UI/UX |
| Valéria Lima | DevSecOps |

Detalhes de responsabilidades na [Wiki](https://github.com/jardimdesoftware/qualeider/wiki#-equipe-do-projeto).

## 🎨 Protótipos

Protótipo de alta fidelidade das telas, em desktop e mobile, com o fluxo de navegação e a ligação de cada tela com as user stories: [docs/prototipo](docs/prototipo/README.md).

![Painel do QuaLact](docs/prototipo/03-painel.png)

## 🗂️ Gestão do projeto

- **Backlog e sprints:** [GitHub Projects](https://github.com/orgs/jardimdesoftware/projects/1)
- **User stories:** [Wiki](https://github.com/jardimdesoftware/qualeider/wiki/User-Stories); cada tarefa vira uma issue e cada PR cita a issue (`Closes #N`).

## 📖 Documentação

A documentação de arquitetura, modelagem de dados, plano de testes e outros documentos do projeto estão na [Wiki](https://github.com/jardimdesoftware/qualeider/wiki). As revisões de código seguem os responsáveis definidos em [CODEOWNERS](.github/CODEOWNERS).

## 🔒 Segurança

Política de segurança, triagem de alertas e escopo de disclosure em [SECURITY.md](SECURITY.md).

Qualidade de código: o [GitHub Code Quality](https://github.com/jardimdesoftware/qualeider/security/quality) classifica o projeto como **Excellent** em manutenibilidade e em confiabilidade, com 0 findings abertos ([evidência de 14/12/2026](evidencias/code-quality-2026-12-14.jpg)).

## 🤝 Contribuição

Consulte o [guia de contribuição](CONTRIBUTING.md) antes de abrir issues, branches ou pull requests.

## Operação e conformidade

- [Manual de Uso do Sistema](https://github.com/jardimdesoftware/qualeider/wiki/Manual-de-Uso)
- [Guia de Segurança e Privacidade](docs/SECURITY_AND_PRIVACY.md)
- [VM pública, TLS, Portainer e observabilidade](docs/operations/PRODUCTION.md)
- [Teste de carga básico com k6](k6/README.md)
