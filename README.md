# PhotoVault

Aplicativo web de gerenciamento de fotos local-first — poderoso, bonito e privado. As fotos ficam no seu computador, sem upload para nuvem.

## Funcionalidades

### Biblioteca
- Importar fotos individuais ou uma pasta inteira (incluindo subpastas)
- Grade virtualizada com suporte a 100k+ fotos sem travamento
- Ordenação por data, data de importação, nome ou tamanho
- Filtro por ano na toolbar
- Zoom ajustável nas miniaturas
- Deletar fotos da biblioteca (arquivo original nunca é apagado)

### Visualizador
- Foto em tela cheia com zoom livre
- Navegação por teclado (← →)
- Painel de informações: EXIF, câmera, GPS, tags
- Tags manuais: adicionar, remover
- Slideshow automático com intervalo de 4s
- Filmstrip de miniaturas na parte inferior

### Editor não-destrutivo
- Exposição, brilho, contraste, saturação, temperatura, nitidez
- Crop e rotação (90°, 180°, 270°)
- Espelhar horizontal e vertical
- 12+ filtros predefinidos com preview ao vivo
- Desfazer/refazer ilimitado por sessão
- Exportar como JPEG, PNG ou WebP

### Álbuns
- Álbuns manuais: criar, renomear, excluir
- Álbuns inteligentes com regras (tag, ano, favoritos, câmera)
- Adicionar fotos a álbum direto da seleção na grade

### Pessoas (IA)
- Detecção automática de faces com face-api.js
- Agrupamento por similaridade facial (clustering greedy)
- Nomear grupos — nome preservado em reclusterizações futuras
- Ver todas as fotos de uma pessoa

### Busca e Tags
- Busca semântica em linguagem natural via CLIP (Transformers.js)
- Tags sugeridas automaticamente por IA com aceitar/rejeitar
- Tags manuais livres
- Filtro por tag na sidebar

### Interface
- Tema claro e escuro
- Atalhos de teclado completos (pressione `?` para ver)
- Onboarding na primeira visita
- 14 testes E2E com Playwright

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Vite + React 18 + TypeScript |
| Estilos | Tailwind CSS |
| Banco de dados | Dexie.js (IndexedDB) |
| Virtualização | TanStack Virtual |
| IA — Semântica | Transformers.js (CLIP) |
| IA — Faces | @vladmandic/face-api |
| Estado global | Zustand |
| EXIF | exifr |
| Testes | Playwright |

## Como rodar

Requer Chrome ou Edge (File System Access API).

```bash
npm install
npm run dev
```

Abra `http://localhost:5173` no Chrome ou Edge.

## Build de produção

```bash
npm run build
```

Os arquivos são gerados em `dist/`. Como o app usa a File System Access API, ele precisa ser servido via HTTPS ou localhost — não funciona abrindo o `index.html` direto no navegador.

## Testes E2E

```bash
npx playwright test
```

## Arquitetura

Todo o processamento de IA roda no navegador via Web Workers — sem servidor, sem API externa:

```
Usuário importa pasta
        ↓
Scan recursivo de imagens
        ↓  (por foto)
  1. Gerar thumbnail (Canvas 2D, 256px)
  2. Ler EXIF (exifr)
  3. Gerar embedding CLIP → busca semântica + auto-tags
  4. Detectar faces → agrupamento por pessoa
        ↓
Salvar no IndexedDB (Dexie.js)
        ↓
Biblioteca pronta — 100% offline
```

## Privacidade

Nenhum dado sai do seu computador. Sem conta, sem login, sem telemetria.
