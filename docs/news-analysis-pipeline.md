# News Analysis Pipeline — Feature Artifact

> Status of the **news-analysis-pipeline** OpenSpec change as of 2026-08-04.
> All work below is **uncommitted** (working tree + untracked files) on top of `main` (`1cecb20`).
> Live verification was performed against the running Docker stack (`trading-tracker-rails-1`, `trading-tracker-frontend-1`, `trading-tracker-postgres-1`, `trading-tracker-redis-1`).

---

## 1. The Idea

The trading tracker previously had **no news awareness**: it tracked trades, open positions, goals, and real-time quotes, but nothing connected the market news stream to positions or gave the user a signal to act on.

The goal of this feature is to build a **structured news-signal layer** that:

1. **Ingests** market-moving articles from a curated list of financial news RSS feeds.
2. **Analyzes** each article with an LLM, extracting structured sentiment per mentioned company (one `Analysis` row per company per article).
3. **Enriches** each analyzed ticker with **technical indicators** (RSI, SMA/EMA, MACD, Bollinger, volume) from Yahoo Finance.
4. **Combines** sentiment + technicals + divergence + recency + volume into a single actionable **combined signal**.
5. **Delivers** everything to the UI in real-time via ActionCable and a new **"News & Signals"** / **"Signals"** UI on both web and mobile.

This is positioned as the **foundation for a future automated trading integration (IBKR)**. The OpenSpec spec adds three capabilities:

- `news-ingestion` — curated RSS discovery, GMT-3 publication handling, dedup by `source_url`
- `news-analysis` — LLM structured extraction, one analysis per company per article
- `news-display` — REST API, ActionCable `NewsChannel`, and frontend tabs

The design deliberately defers: a company→ticker lookup table, article-body storage, batched LLM calls, and automated trading decisions.

---

## 2. Architecture

### 2.1 System Context

```mermaid
flowchart LR
    subgraph External
        RSS[RSS Feeds<br/>MW Top Stories / Reuters / CNBC]
        OR[OpenRouter API<br/>gpt-4o-mini, deepseek-chat]
        YH[Yahoo Finance API]
    end

    subgraph Backend["Rails 8 API (Docker)"]
        POLL[RssPollingService]
        NA[NewsAnalysisService]
        TA[TechnicalAnalysisService]
        SIG[SignalService]
        JOB1[NewsPollingJob]
        JOB2[TechnicalAnalysisJob]
        CH["NewsChannel (ActionCable)"]
        API["/api/v1/analyses"]
        DB[(PostgreSQL<br/>analyses + technical_analyses)]
    end

    subgraph Frontend["React 19 / Expo"]
        WEB[Web App<br/>NewsSignalsTab + SignalsDashboard]
        MOB[Mobile App<br/>NewsSignalsScreen + SignalsScreen]
        CABLE[ActionCableClient]
    end

    RSS --> POLL
    POLL --> NA
    NA --> OR
    OR --> NA
    NA --> DB
    DB --> JOB2
    JOB2 --> TA
    TA --> YH
    TA --> SIG
    SIG --> DB
    DB --> API
    API --> WEB
    API --> MOB
    DB -.after_commit broadcast.-> CH
    CH --> CABLE
    CABLE --> WEB
    CABLE --> MOB
    JOB1 --> POLL
```

### 2.2 End-to-End Sequence

```mermaid
sequenceDiagram
    autonumber
    participant Cron/Rake as Rake task / Trade event
    participant RP as RssPollingService
    participant NAS as NewsAnalysisService
    participant OR as OpenRouterService
    participant DB as PostgreSQL
    participant TAJ as TechnicalAnalysisJob
    participant TAS as TechnicalAnalysisService
    participant SIG as SignalService
    participant YF as Yahoo Finance
    participant WS as NewsChannel (ActionCable)
    participant UI as Web / Mobile UI

    Cron/Rake->>RP: poll feeds
    RP->>RP: skip if source_url exists
    RP->>NAS: analyze(article)
    NAS->>OR: chat_completion (JSON schema, strict)
    OR-->>NAS: { companies: [...] } + model_used
    loop per company
        NAS->>DB: Analysis.create!(...published_at_gmt3, model)
    end
    DB-->>NAS: Analysis records
    NAS-->>WS: broadcast each new Analysis
    WS-->>UI: push serialized analysis

    DB-->>TAJ: after_commit :trigger_technical_analysis
    TAJ->>TAS: analyze(ticker)
    TAS->>YF: history + quote
    YF-->>TAS: OHLCV series
    TAS->>TAS: RSI/SMA/EMA/MACD/Bollinger/volume
    TAS->>TAJ: indicators + trend/signal/confidence
    TAJ->>DB: TechnicalAnalysis.create!(...)
    TAJ->>SIG: combined_signal(ticker)
    SIG->>SIG: divergence + recency + volume + combine
    SIG-->>TAJ: combined signal hash
    TAJ->>DB: update(combined_signal, divergence_type, volume_confirmed)
    TAJ-->>WS: broadcast updated analysis
```

### 2.3 Backend Components

```mermaid
classDiagram
    class RssPollingService {
        +DEFAULT_FEEDS[]
        +poll() Article[]
        -fetch_feed_items(url)
        -convert_to_gmt3(dt)
    }
    class NewsAnalysisService {
        +analyze(...) Analysis[]
        +fetch_article_content(url)
    }
    class NewsAnalysisPrompt {
        +SYSTEM_PROMPT
        +JSON_SCHEMA
        +messages_for(...)
    }
    class OpenRouterService {
        +DEFAULT_PROVIDERS[]
        +chat_completion(messages, response_format) [parsed, model]
        -post_to_openrouter(model, ...)
    }
    class TechnicalAnalysisService {
        +analyze(ticker:) Hash
        -fetch_yahoo_history / fetch_yahoo_quote
        -calculate_indicators / RSI / SMA / EMA / MACD / Bollinger
    }
    class SignalService {
        +combined_signal(ticker:) Hash
        +divergence_for_analysis(analysis)
        -detect_divergence / recency_weight / volume_confirmation / combine
    }
    class TechnicalAnalysisJob {
        +perform(analysis_id)
    }
    class NewsPollingJob {
        +perform()
    }
    class NewsChannel {
        +subscribed() snapshot
        +broadcast_analysis(analysis)
    }
    class Analysis {
        +source_url (unique)
        +sentiment / short/long_term_impact
        +confidence / reasoning / model
        +published_at_gmt3
        +has_one technical_analysis
        +after_commit trigger_technical_analysis
    }
    class TechnicalAnalysis {
        +rsi/sma_50/sma_200/ema_12/ema_26/macd/bollinger
        +volume / volume_sma / trend / signal / confidence
        +combined_signal / divergence_type / volume_confirmed
        +belongs_to analysis
    }
    class ApiV1AnalysesController {
        +index() ticker filter + pagination
    }

    NewsPollingJob --> RssPollingService
    NewsPollingJob --> NewsAnalysisService
    NewsAnalysisService --> NewsAnalysisPrompt
    NewsAnalysisService --> OpenRouterService
    TechnicalAnalysisJob --> TechnicalAnalysisService
    TechnicalAnalysisJob --> SignalService
    TechnicalAnalysisService --> OpenRouterService : llm_interpret
    Analysis --> TechnicalAnalysisJob : after_commit
    TechnicalAnalysis --> Analysis : belongs_to
    TechnicalAnalysis --> NewsChannel : after_commit broadcast
    ApiV1AnalysesController --> Analysis
```

### 2.4 Signal Computation

```mermaid
flowchart TD
    A[Analysis.sentiment<br/>positive/negative/neutral] --> D{Divergence detection}
    B[Technical trend + signal<br/>up/down · buy/sell/hold] --> D
    D -->|sentiment negative + techs bullish| DV[bullish_divergence]
    D -->|sentiment positive + techs bearish| DB[bearish_divergence]
    D -->|aligned| AL[aligned]

    A --> RW[Recency weight<br/>1.0 ≤1h · 0.9 ≤3h · 0.7 ≤6h · 0.5 ≤12h · 0.3 ≤24h]
    B --> VC[Volume confirmation<br/>vol ≥ 1.5× SMA → confirmed]
    DV --> CS[Combined score]
    DB --> CS
    AL --> CS
    RW --> CS
    VC --> CS
    CONF[technical confidence] --> CS

    CS -->|score &gt; 0.2| BUY[buy]
    CS -->|score &lt; -0.2| SELL[sell]
    CS -->|else| HOLD[hold]
    BUY --> OUT[(stored on<br/>technical_analyses)]
    SELL --> OUT
    HOLD --> OUT
```

### 2.5 Real-time Delivery

```mermaid
flowchart LR
    subgraph Producers
        P1[NewsPollingJob<br/>after analysis create]
        P2[TechnicalAnalysisJob<br/>after combined signal]
        P3[TechnicalAnalysis<br/>after_commit broadcast]
        P4[Api::V1::TradesController<br/>trigger_news_for_ticker]
    end
    P1 --> WS[ActionCable 'news' stream]
    P2 --> WS
    P3 --> WS
    P4 --> WS
    WS --> C[ActionCableClient.subscribe news]
    C --> H1[useAnalyses handler<br/>prepend by id, dedup]
    C --> H2[App.tsx no-op handler]
    H1 --> NEWS[NewsSignalsTab / SignalsDashboard / mobile screens]
```

---

## 3. What's Implemented

### 3.1 Data Layer

- **`Analysis` model** (`backend/app/models/analysis.rb`) — validations, `for_ticker`, `recent`, `with_strong_signal` scopes, `has_one :technical_analysis (dependent: :nullify)`, `after_commit :trigger_technical_analysis` on create.
- **`TechnicalAnalysis` model** (`backend/app/models/technical_analysis.rb`) — full indicator set, `after_commit :broadcast_update` on create.
- **6 migrations** (schema version `2026_08_05_120000`):
  - `20260725003538_create_analyses`
  - `20260803000000_add_model_to_analyses`
  - `20260804000000_add_published_at_gmt3_to_analyses`
  - `20260805000000_create_technical_analyses`
  - `20260805110000_add_llm_interpretation_to_technical_analyses`
  - `20260805120000_add_signal_fields_to_technical_analyses`
- **`AnalysisSerializer`** (`backend/app/serializers/analysis_serializer.rb`) — exposes every analysis field plus the nested `technical_analysis` object.

### 3.2 LLM / News Analysis

- **`OpenRouterService`** (`backend/app/services/open_router_service.rb`) — provider auto-rotation over `openai/gpt-4o-mini` and `deepseek/deepseek-chat` (overridable via `OPENROUTER_MODELS`), HTTP + JSON timeout handling, retries across providers on failure.
- **`NewsAnalysisPrompt`** — strict JSON Schema (one `companies[]` entry per company; `sentiment`/impacts enum-constrained).
- **`NewsAnalysisService`** — fetches article HTML (User-Agent set, strips scripts/styles/tags), calls the LLM, creates one `Analysis` per returned company, upcases tickers, stores `published_at_gmt3`.

### 3.3 Ingestion

- **`RssPollingService`** (`backend/app/services/rss_polling_service.rb`) — 3 curated feeds (MarketWatch/Dow Jones, Reuters, CNBC), configurable via `NEWS_RSS_FEEDS`, dedup by `source_url` (enforced by unique DB index), GMT-3 conversion.
- **Rake tasks** (`backend/lib/tasks/news.rake`): `news:poll`, `news:analyze[url]`, `news:analyze_all`, `news:trigger_ticker[AAPL]`, `news:full_pipeline`.
- **`NewsPollingJob`** (`backend/app/jobs/news_polling_job.rb`) — polls and analyzes, broadcasting each new analysis.

### 3.4 Technical Analysis

- **`TechnicalAnalysisService`** (`backend/app/services/technical_analysis_service.rb`) — 6-month daily history + quote from Yahoo Finance; computes RSI(14), SMA(50/200), EMA(12/26), MACD(+signal/histogram), Bollinger(20), volume SMA(20); derives `trend`, `signal`, `confidence`, free-text `reasoning`, and an optional LLM interpretation via OpenRouter.
- **`TechnicalAnalysisJob`** (`backend/app/jobs/technical_analysis_job.rb`) — creates the `TechnicalAnalysis`, then computes and persists the combined signal.

### 3.5 Signal Service

- **`SignalService`** (`backend/app/services/signal_service.rb`) — divergence detection (bullish/bearish/aligned with RSI-based strength), recency weighting (5-tier decay over 24h), volume confirmation (≥1.5× SMA = confirmed), and a scored combination → `buy`/`sell`/`hold` with confidence and human-readable reasoning.

### 3.6 API + Real-time

- **`Api::V1::AnalysesController#index`** — ticker filter (upcased), `page`/`per_page` pagination, ordered by `analyzed_at DESC`. Route registered in `backend/config/routes.rb`.
- **`NewsChannel`** (`backend/app/channels/news_channel.rb`) — streams `"news"`, transmits a 20-item snapshot on subscribe, and provides `broadcast_analysis`.
- **Trades integration** (`backend/app/controllers/api/v1/trades_controller.rb`) — `trigger_news_for_ticker` on create/update/close: broadcasts recent analyses for the ticker and enqueues `NewsPollingJob`.

### 3.7 Frontend

- **Web** (`frontend/`):
  - `src/api/client.ts` — `analysesApi.list(ticker)`, ActionCable client.
  - `src/hooks/useAnalyses.ts` — REST load + real-time prepend with dedup by id + optional ticker filter.
  - `src/components/NewsSignalsTab.tsx` — analysis feed with **age formatting** (`formatAge`), sentiment/impact badges, nested technical data, divergence + volume indicators, source link.
  - `src/components/SignalsDashboard.tsx` — strong-signal cards (combined signal, divergence banner, volume confirmation, RSI/price/trend).
  - `App.tsx` — two new tabs: **News & Signals**, **Signals Dashboard**.
- **Mobile** (`frontend/mobile/`):
  - `src/screens/NewsSignalsScreen.tsx` and `src/screens/SignalsScreen.tsx` wired as **News & Signals** and **Signals** tabs in `App.tsx`.

### 3.8 OpenAPI

- `backend/public/openapi.json` documents **`GET /api/v1/analyses`** (matches the implementation) and **`GET /api/v1/technical_analyses`** (does NOT match — see §4).

---

## 4. Missing or Broken

### 4.1 ❌ BLOCKER — Syntax error in `TechnicalAnalysisService` kills the technical + signal step

`backend/app/services/technical_analysis_service.rb:262` contains an **orphaned duplicate block** — the file has `def self.determine_signal` ending at line 261, followed by a stray second `elsif trend == "down" ... end` block (lines 262–279) that is not attached to any `if`.

```ruby
# line 261
end                          # closes determine_signal
elsif trend == "down"        # <-- line 262: SyntaxError, no matching if
  if rsi && rsi > 70
    "sell"
  ...
```

Verified in the container:

```
/rails/app/services/technical_analysis_service.rb:262: syntax errors found
```

Because the service is autoloaded lazily, the Rails server still boots and `/api/v1/analyses` works — but the moment `TechnicalAnalysisJob` runs it autoloads the file and raises a `SyntaxError`, which **is not caught by the job's `rescue StandardError`** (`SyntaxError < ScriptError`). Consequences:

- Every new `Analysis` triggers `TechnicalAnalysisJob` → fails → **no technical data or combined signal is ever produced again**.
- The Signals Dashboard and signal pipeline are effectively **dead** until this is fixed.
- The 32 existing `technical_analyses` rows were created *before* this regression (latest `analyzed_at` 2026-08-04 13:16 UTC).

**Fix:** delete lines 262–279 (the duplicate tail of `determine_signal`).

### 4.2 ⚠️ OpenAPI spec drift — documented endpoint does not exist

`backend/public/openapi.json:726` documents `GET /api/v1/technical_analyses`, but:

- no route in `backend/config/routes.rb` (only `resources :analyses, only: [:index]`),
- no controller (`backend/app/controllers/api/v1/` has no `technical_analyses_controller.rb`).

Live check: `GET /api/v1/technical_analyses` → **404**. This violates AGENTS.md ("OpenAPI spec is the single source of truth ... Do not leave endpoints undocumented" — and conversely, don't document endpoints that don't exist). Either implement the endpoint or remove it from the spec.

### 4.3 ⚠️ No automated ingestion scheduler

`NewsPollingJob` is **only invoked from `Api::V1::TradesController#trigger_news_for_ticker`** (`backend/app/controllers/api/v1/trades_controller.rb:71`). There is no Sidekiq / clockwork / whenever / cron anywhere in `docker-compose.yml`, the Gemfile, or initializers.

- The proposal promised a "background job scheduler for RSS polling (market-hours-aware cadence)".
- The design doc explicitly says manual Rake triggers are a *development-phase* stopgap until the automated system is wired.
- Net effect: without a trade event or a manual `rake news:full_pipeline`, **no new articles are ever ingested automatically**. Also note the async adapter runs jobs in-process in development — there's no durable queue yet for production.

### 4.4 ⚠️ Mobile screens have broken import paths

`frontend/mobile/src/screens/NewsSignalsScreen.tsx:3` and `frontend/mobile/src/screens/SignalsScreen.tsx:3` import:

```ts
import { useAnalyses } from '../../src/hooks/useAnalyses';
```

This resolves to `frontend/mobile/src/hooks/useAnalyses` — which **does not exist** (that directory is empty). Every other mobile screen correctly imports the shared code with three levels of `..`:

```ts
// e.g. frontend/mobile/src/screens/TradesScreen.tsx:10
import { api } from '../../../src/api/client';
```

So the two new mobile tabs would fail to bundle in Expo. Fix: change to `../../../src/hooks/useAnalyses`.

### 4.5 ⚠️ Stale/backfilled data — no combined signals on existing rows

All 32 existing `technical_analyses` rows have `combined_signal`, `combined_confidence`, and `divergence_type` = **NULL** (they were created before the `add_signal_fields` migration, and the combined-signal update in `TechnicalAnalysisJob` never ran on them). Verified live: `with combined_signal NOT NULL → 0 rows`.

Effects:
- Web `SignalsDashboard` (`SignalsDashboard.tsx:30-32`) filters on `combined_confidence || confidence >= 0.5` → falls back to raw technical confidence, so it may still show some rows, but no divergence/combined badges.
- Once §4.1 is fixed, only **newly created** analyses get combined signals; existing data needs a backfill job (re-run `SignalService.combined_signal` per ticker and `update!` the technical rows).

### 4.6 ⚠️ Threshold inconsistency between web and mobile

- Web signals filter: `combined_confidence || confidence >= 0.5` (`SignalsDashboard.tsx:31`).
- Mobile signals filter: `confidence >= 0.7` (`SignalsScreen.tsx:9`).

Different strength thresholds produce different "strong signal" lists on web vs mobile. Should be unified.

### 4.7 Minor / cosmetic issues

- **Mobile age formatting missing**: both mobile screens render `published_at_gmt3.toLocaleString()` raw; the "20m ago / 4h ago" age formatting (task 7.6) is only implemented on web (`NewsSignalsTab.tsx:3`).
- **Web real-time snapshot dropped**: `App.tsx`'s ActionCable handler is a no-op, and `useAnalyses.ts`'s handler ignores messages without `message.id` — the `NewsChannel` snapshot payload (`{ event: "snapshot", analyses: [...] }`) is therefore never consumed (initial data comes from REST, so this is benign).
- **Duplicate subscriptions**: both `App.tsx` and `useAnalyses` call `actionCable.subscribe('news', ...)`; harmless but redundant.
- **LLM cost / rate risk**: per design, each article with N companies costs N LLM calls (or 1 article-scoped call that returns N companies — see `NewsAnalysisService`), plus a technical LLM interpretation per ticker. No batching or per-ticker caching exists.
- **`source_name` derivation**: RSS source name is derived from the feed host (`rss_polling_service.rb:86-89`) — e.g. the CNBC search feed renders as `"Search"` (visible in live API output).
- **Some legacy `analyses` have `model = NULL`** even though the current model validates `presence: true` (rows predate `add_model_to_analyses`).

---

## 5. Current Live State (verified)

| Check | Result |
|---|---|
| Rails server boots (Docker) | ✅ `BOOT OK`, migrations applied |
| `GET /api/v1/analyses?per_page=1` | ✅ 200, returns full serialized payload incl. `published_at_gmt3` |
| `GET /api/v1/technical_analyses` | ❌ 404 (documented but not implemented) |
| `analyses` rows in DB | 82 |
| `technical_analyses` rows in DB | 32 (all with `combined_signal = NULL`) |
| LLM models in use | `openai/gpt-4o-mini`, `deepseek/deepseek-chat` (rotation working) |
| Most recent technical analysis | 2026-08-04 13:16 UTC |
| Web typecheck (`tsc --noEmit`) | ✅ exit 0 |
| `TechnicalAnalysisService` load | ❌ SyntaxError at `:262` |
| Mobile screen imports | ❌ wrong relative path (missing module) |

---

## 6. Recommended Fix Order

1. **Fix the SyntaxError** in `backend/app/services/technical_analysis_service.rb` (delete orphaned lines 262–279) — restores the whole technical/signal pipeline. Verify with `rails runner 'TechnicalAnalysisService'`.
2. **Fix mobile import paths** in `NewsSignalsScreen.tsx` and `SignalsScreen.tsx` (`../../../src/hooks/useAnalyses`).
3. **Resolve OpenAPI drift** — either add the `technical_analyses` route + controller or drop the path from `openapi.json` (AGENTS.md requirement).
4. **Backfill combined signals** for existing `technical_analyses` (run `SignalService.combined_signal` per ticker).
5. **Add a scheduler** for `NewsPollingJob` (clockwork/whenever/Sidekiq + market-hours-aware cadence) to satisfy the proposal.
6. **Unify the strong-signal threshold** (web 0.5 vs mobile 0.7) and add mobile age formatting if desired.
