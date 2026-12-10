# Web Formulários + Painel Administrativo

Landing page com **dois formulários de captação** (convidados gerais e personalidades públicas) e um painel administrativo para acompanhar, filtrar e exportar todas as submissões.

## Funcionalidades

- **API REST em Node/Express** com validação de payload, tratamento de erro e gravação no Firestore via `firebase-admin`
- **Dois fluxos distintos de formulário** — convidados gerais e personalidades públicas — com campos e regras próprias
- **Painel administrativo** para acompanhar, filtrar e exportar as submissões recebidas
- Controle de CORS, verificação de origem e proteção contra envios duplicados nas rotas
- Deploy estático da landing + API separada (Netlify para o front)

## Stack

| Camada | Tecnologias |
| --- | --- |
| Front-end | HTML/CSS, Bootstrap, JavaScript |
| API | Node.js, Express |
| Banco | Firestore (firebase-admin) |
| Deploy | Netlify (front), servidor Node (API) |

## Como rodar

```sh
npm install
netlify dev          # sobe front + API juntos (requer Netlify CLI)
```

A API também roda isolada:

```sh
node server/index.js   # porta definida no .env (PORT=3000)
```

## Estrutura

```
public/     landing e os dois formulários
admin/      painel administrativo
server/     API Express (index.js)
netlify.toml, _redirects
```

> ⚠️ A chave de serviço do Firebase (`server/serviceAccountKey.json*`) e o `.env` **não são versionados** — cada ambiente precisa fornecer os seus.


## Credenciais

### Firebase (frontend)

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com)
2. Substitua `SUA_FIREBASE_API_KEY` (e os demais campos do `firebaseConfig`) nos arquivos:
   - `public/public-form.html` e `public/general-form.html`
   - `public/js/public-form.js` e `public/js/general-form.js`
   - `admin/js/admin.js`

### API (servidor)

- `server/serviceAccountKey.json*` — chave de serviço do Firebase (**não versionada**): baixe em *Project settings → Service accounts*
- `.env` — `PORT`, `FIREBASE_DATABASE_URL`, `ADMIN_USER` e `ADMIN_PASS` (**não versionados**)
