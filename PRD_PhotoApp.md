# PRD — PhotoVault: Aplicativo Avançado de Organização de Fotos

## Contexto

O usuário deseja construir um aplicativo web de gerenciamento de fotos local-first — poderoso, bonito e fácil de usar. As fotos ficam no dispositivo do usuário (sem upload para nuvem). O app precisa oferecer organização em álbuns, sistema de tags, edição de imagens e funcionalidades de IA rodando inteiramente no navegador.

---

## 1. Visão do Produto

**Nome:** PhotoVault  
**Tagline:** Sua biblioteca de fotos, com inteligência. No seu computador.  
**Proposta de valor:** Transformar uma pasta de fotos bagunçada em uma biblioteca organizada, pesquisável e editável — sem instalar nada além do navegador, sem enviar fotos para a nuvem.

---

## 2. Personas

| Persona | Descrição | Principal necessidade |
|---|---|---|
| **Fotógrafo amador** | Acumula milhares de fotos sem organização | Encontrar fotos rapidamente, criar álbuns de eventos |
| **Usuário familiar** | Fotos de família espalhadas no computador | Agrupar por pessoas, criar álbuns por data/evento |
| **Criador de conteúdo** | Precisa editar e exportar fotos frequentemente | Edição rápida, tags para workflow, exportação em lote |

---

## 3. Funcionalidades Core

### 3.1 Importação e Biblioteca

- **Abertura de pasta local** via File System Access API — o usuário seleciona uma pasta (ou várias) e o app indexa todas as fotos recursivamente
- **Formatos suportados:** JPEG, PNG, WebP, HEIC, GIF, RAW (básico)
- **Grade de fotos** com scroll virtualizado (suporte a 100k+ fotos sem travar)
- **Visualizador de foto** com zoom, navegação por teclado (setas), miniaturas na parte inferior
- **Ordenação:** por data de captura (EXIF), data de modificação, nome, tamanho
- **Filtros rápidos:** por data, tipo, câmera (via EXIF), dimensões, presença de pessoas

### 3.2 Álbuns

- Criação de álbuns manuais (arrastar e soltar fotos)
- Álbuns inteligentes baseados em regras (ex: "fotos de 2023 com tag 'viagem'")
- Capa do álbum personalizável
- Compartilhar álbum como slideshow no próprio navegador

### 3.3 Sistema de Tags

- Tags livres criadas pelo usuário (texto colorido)
- Tags hierárquicas (ex: `viagem/europa/paris`)
- Barra lateral com todas as tags e contagem de fotos
- Atalho de teclado para taguear foto atual (T)
- Tags sugeridas pela IA automaticamente (ver seção 3.5)

### 3.4 Edição de Fotos

**Edições não-destrutivas** — ajustes armazenados como metadados; arquivo original nunca é alterado.

| Categoria | Ferramentas |
|---|---|
| **Básico** | Exposição, brilho, contraste, saturação, temperatura de cor, nitidez |
| **Recorte** | Cortar, girar, inverter, endireitar (straighten) |
| **Filtros** | 12+ filtros predefinidos com preview em tempo real |
| **IA** | Melhorar automaticamente, remover fundo, redução de ruído |

- **Exportar:** salvar edição como novo arquivo (JPEG, PNG, WebP) na pasta original ou pasta customizada
- Painel de edição deslizante lateral, não-modal
- Histórico de desfazer/refazer (undo/redo) ilimitado por sessão

### 3.5 Funcionalidades de IA (100% no navegador)

#### a) Busca Semântica
- Campo de busca em linguagem natural: `"praia ao pôr do sol"`, `"aniversário criança bolo"`
- Modelo: **CLIP via Transformers.js** (ONNX quantizado, ~40MB, carregado uma vez e cacheado)
- Embeddings gerados no primeiro scan da biblioteca e armazenados no IndexedDB
- Resultados rankeados por similaridade semântica com miniaturas

#### b) Reconhecimento de Pessoas
- Detecção automática de faces em todas as fotos (face-api.js)
- Agrupamento por similaridade facial (clustering com distância euclidiana nos descritores de 128 dimensões)
- O usuário nomeia os grupos ("Maria", "João") — passa a aparecer como tag pessoal
- Filtro "Fotos de João" no painel lateral

#### c) Tags Automáticas por IA
- Ao indexar uma foto, o modelo CLIP gera tags de conteúdo: `outdoor`, `comida`, `animais`, `veículo`, `paisagem`, `interior`, etc.
- Tags automáticas aparecem com ícone diferente das tags manuais
- Usuário pode aceitar, editar ou remover cada tag automática

#### d) Edição Assistida por IA
- **Auto-enhance:** análise de histograma + sugestão automática de ajustes (sem modelo pesado — lógica de visão computacional)
- **Remoção de fundo:** segmentação via modelo ONNX leve (~5MB) rodando no browser
- **Redução de ruído:** filtro WebGL via shader GLSL

---

## 4. Stack Tecnológico Recomendado

| Camada | Tecnologia | Justificativa |
|---|---|---|
| **Framework** | Vite + React 18 + TypeScript | Local-first não precisa de SSR; Vite é mais adequado que Next.js para apps offline |
| **UI / Estilos** | Tailwind CSS + shadcn/ui | Design system bonito e acessível, altamente customizável |
| **Virtualização de lista** | TanStack Virtual | Grade de 100k+ fotos sem degradação de performance |
| **Metadados / DB** | Dexie.js (IndexedDB) | Melhor API para IndexedDB, suporte a migrações de schema |
| **Acesso a arquivos** | File System Access API | Ler pasta local do usuário; thumbnails via createObjectURL |
| **IA - Semântica/Tags** | Transformers.js (Xenova/CLIP) | ONNX Runtime, WebGPU opcional, roda 100% no browser |
| **IA - Faces** | face-api.js | Detecta e gera descritores de 128 dim, modelos ~6MB |
| **Edição leve** | Canvas 2D API + react-image-crop | Crop, rotate, filtros de pixel |
| **Edição avançada** | WebGL (shaders GLSL) + Pixi.js | Filtros GPU, remoção de fundo, redução de ruído |
| **Canvas UI** | Fabric.js | Camada de abstração para ferramentas de edição interativa |
| **EXIF** | exifr | Leitura de metadados EXIF/GPS/IPTC das fotos |
| **Estado global** | Zustand | Leve e simples para gerenciar biblioteca, seleções, modo de edição |
| **Testes** | Vitest + React Testing Library | Alinhado ao Vite, rápido |

---

## 5. Modelo de Dados (IndexedDB via Dexie.js)

```typescript
// Tabelas principais
interface Photo {
  id: string;           // hash SHA-1 do arquivo
  filePath: string;     // path relativo à pasta raiz
  fileName: string;
  width: number;
  height: number;
  sizeBytes: number;
  takenAt: Date;        // data EXIF ou data do arquivo
  importedAt: Date;
  exif: Record<string, unknown>;
  embedding?: number[]; // vetor CLIP 512-dim para busca semântica
  faceIds: string[];    // IDs dos grupos de faces detectados
  edits?: PhotoEdits;   // ajustes não-destrutivos
  autoTags: string[];   // tags geradas por IA
  userTags: string[];   // tags manuais do usuário
  albumIds: string[];
  isFavorite: boolean;
  isHidden: boolean;
}

interface Album {
  id: string;
  name: string;
  description?: string;
  coverId?: string;    // Photo.id da capa
  photoIds: string[];
  isSmartAlbum: boolean;
  smartRules?: SmartRule[];
  createdAt: Date;
}

interface Person {
  id: string;
  name: string;
  descriptor: number[]; // centroide 128-dim do cluster facial
  photoIds: string[];
  coverPhotoId?: string;
}

interface PhotoEdits {
  exposure: number;     // -100 a +100
  contrast: number;
  saturation: number;
  temperature: number;
  sharpness: number;
  crop?: CropRect;
  rotation: number;     // 0, 90, 180, 270
  filterName?: string;
  backgroundRemoved: boolean;
}
```

---

## 6. Arquitetura de IA — Fluxo de Indexação

```
Usuário abre pasta
       ↓
Scan recursivo de arquivos de imagem
       ↓  (Web Workers, paralelo)
Para cada foto:
  1. Gerar thumbnail (Canvas 2D, 256px)
  2. Ler EXIF (exifr)
  3. Detectar faces (face-api.js) → armazenar descritores
  4. Gerar embedding CLIP (Transformers.js) → armazenar vetor
  5. Gerar auto-tags (CLIP zero-shot classification)
       ↓
Salvar tudo no Dexie (IndexedDB)
       ↓
Clustering de faces em background (K-means incremental)
       ↓
Biblioteca pronta para uso
```

Todo o processamento roda em **Web Workers** para não bloquear a UI. Barra de progresso durante indexação inicial.

---

## 7. UI/UX — Telas Principais

### 7.1 Layout Geral
```
┌──────────────────────────────────────────────────────┐
│  [Logo]  [Busca semântica...]         [Config]        │  ← TopBar
├──────────┬───────────────────────────────────────────┤
│ Biblioteca│                                           │
│ Pessoas  │         Grade de Fotos                    │
│ Álbuns   │         (virtualizada, zoom ajustável)    │
│ Tags     │                                           │
│          │                                           │
│ Favoritos│                                           │
│ Lixeira  │                                           │
└──────────┴───────────────────────────────────────────┘
```

### 7.2 Telas
1. **Biblioteca** — grade principal, filtros no topo (data range slider, tipo, câmera)
2. **Álbuns** — grid de álbuns com capa; criar/editar álbum
3. **Pessoas** — grid de rostos detectados; clicar para ver todas as fotos daquela pessoa
4. **Tags** — sidebar + cloud de tags; clicar para filtrar
5. **Visualizador** — foto em tela cheia, painel de info/tags, navegação por teclado
6. **Editor** — painel lateral de ferramentas + canvas da foto em tempo real
7. **Busca** — resultados semânticos com score de relevância exibido

---

## 8. Requisitos Não-Funcionais

| Requisito | Meta |
|---|---|
| **Carregamento inicial** | < 3s até a grade aparecer (thumbnails são lazy) |
| **Scroll de 10k fotos** | 60 FPS constante (TanStack Virtual) |
| **Busca semântica** | < 500ms por query após embeddings indexados |
| **Edição ao vivo** | Preview de ajustes em < 100ms |
| **Scan inicial** | ~500 fotos/segundo por Web Worker |
| **Offline** | 100% funcional sem internet após primeiro carregamento |
| **Acessibilidade** | WCAG 2.1 AA — navegação por teclado completa |
| **Tamanho do bundle** | < 5MB JS inicial; modelos IA carregados sob demanda |

---

## 9. Roadmap de Desenvolvimento

### Fase 1 — MVP (4–6 semanas)
- [ ] Setup: Vite + React + TypeScript + Tailwind + shadcn/ui
- [ ] File System Access API: abrir pasta, listar fotos, thumbnails
- [ ] IndexedDB com Dexie.js: schema, CRUD de fotos
- [ ] Grade virtualizada com TanStack Virtual
- [ ] Visualizador de foto (zoom, navegação)
- [ ] Álbuns manuais (criar, adicionar fotos, renomear, deletar)
- [ ] Tags manuais básicas
- [ ] Filtros por data

### Fase 2 — IA e Edição (4–6 semanas)
- [ ] Integrar Transformers.js: gerar embeddings CLIP no scan
- [ ] Busca semântica funcional com ranking
- [ ] Auto-tags por IA com aceitar/rejeitar
- [ ] Edição básica: exposição, contraste, saturação, crop, rotate
- [ ] Filtros de foto predefinidos (Canvas 2D)
- [ ] Exportar foto editada

### Fase 3 — Pessoas e IA Avançada (3–4 semanas)
- [ ] face-api.js: detectar faces, gerar descritores
- [ ] Clustering K-means: agrupar pessoas automaticamente
- [ ] UI "Pessoas": nomear grupos, ver fotos por pessoa
- [ ] Remoção de fundo (modelo ONNX)
- [ ] Redução de ruído (shader WebGL)
- [ ] Álbuns inteligentes com regras

### Fase 4 — Polimento (2–3 semanas)
- [ ] Temas claro/escuro
- [ ] Modo slideshow para álbuns
- [ ] Atalhos de teclado completos (mostrar com `?`)
- [ ] Onboarding para primeiro acesso
- [ ] Performance audit e otimizações finais
- [ ] Testes E2E com Playwright

---

## 10. Verificação e Testes

### Como testar ao longo do desenvolvimento
1. `npm run dev` → abrir `http://localhost:5173` no Chrome/Edge (obrigatório para File System API)
2. Selecionar uma pasta com fotos de teste (mínimo 50 fotos)
3. Verificar no DevTools → Application → IndexedDB que metadados foram indexados
4. Testar busca semântica com termos em português e inglês
5. Verificar scroll suave em pastas com 1000+ fotos
6. Testar edições: ajustar exposição e exportar — comparar com original
7. Verificar que nenhum arquivo original é modificado após edições

### Testes automatizados
- `vitest` para lógica de negócio (clustering, normalização de EXIF, queries Dexie)
- `@testing-library/react` para componentes UI
- Playwright para fluxos críticos (importar pasta → ver grade → editar → exportar)

---

## 11. Decisões de Design a Confirmar

> Essas decisões foram tomadas com base nos requisitos fornecidos. Podem ser revisadas antes da implementação.

1. **Sem autenticação:** app é completamente local, sem login
2. **Sem sync cloud:** por enquanto fora do escopo (pode ser Fase 5)
3. **HEIC support:** depende de suporte do browser (Chrome 105+ via codec WebCodecs); fallback: exibir mensagem de formato não suportado
4. **Idioma da UI:** Português (BR) por padrão, com suporte a i18n para expansão futura
5. **Modelos IA baixados:** na primeira vez que o usuário usa busca semântica ou reconhecimento facial, o modelo (~40-50MB) é baixado e cacheado via Cache API — o usuário verá uma barra de progresso única
