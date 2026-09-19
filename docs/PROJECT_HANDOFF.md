# JIPAN Project Handoff

문서 작성 전 검증 기준: 2026-09-19, `main` commit `9531f041f220467f5295efe81f41bcf7e8b35e57`. 이 문서를 포함하는 후속 docs commit의 실제 hash는 `git rev-parse HEAD`와 `origin/main`으로 확인한다.

이 문서는 새 컴퓨터나 새 Codex 세션이 JIPAN 개발을 안전하게 이어가기 위한 현재 상태 요약이다. 상세 작업 규칙은 [`../AGENTS.md`](../AGENTS.md), 제품 기준선은 [`CODEBASE_BASELINE.md`](CODEBASE_BASELINE.md), 데이터 계약은 [`data/JIPAN_DATA_CONTRACT_V0.1.md`](data/JIPAN_DATA_CONTRACT_V0.1.md)를 함께 읽는다. 문서와 코드가 다르면 실제 repository를 다시 검사하고, 확인되지 않은 사실은 추측하지 않는다.

## 1. Project Mission

JIPAN은 3D/VR 기술회사가 아니라 리모델링 거래의 신뢰성과 표준화를 만드는 플랫폼이다. 고객의 집 조건, 취향, 예산, 우선순위와 공사 범위를 구조화하고, 모든 시공사가 같은 조건을 기준으로 견적을 제출하고 비교할 수 있게 하는 것이 핵심이다.

3D·AI 이미지·360° VR은 목적 자체가 아니다. 고객이 화면에서 한 선택을 공간, 공종, 자재, 옵션, 수량, 포함·제외 조건과 현장확인 조건으로 변환해 동일조건 견적 요청으로 연결하는 선택 인터페이스다.

목표 흐름은 다음과 같다.

`고객 선택 → ProjectSpec → 공사 브리프 → QuoteRequest → 시공사별 ContractorQuote → 동일조건 비교 → 계약·변경·검수`

현재 MVP는 이 목표를 검증하는 Prototype이며 실제 견적·계약 플랫폼은 아직 구현되지 않았다.

## 2. Current Product State

Repository에서 실제 확인되는 기능은 다음과 같다.

- 하드코딩된 4개 데모 단지 검색과 선택
- 3개 평형 선택과 아이소메트릭 이미지 변경
- 전체/부분 리모델링, 다중 공간·공정 선택
- 해결 니즈, MUST/NICE/KEEP, 현장 특이사항 선택
- 준비된 이미지의 복수 취향 선택과 브라우저 내 간단한 스타일 분류
- 사용자 로컬 이미지 최대 10장의 썸네일 표시; 외부 전송 없음
- 300만원~5억원 예산 입력, 빠른 선택, 우선순위 선택
- HTML 내부 휴리스틱에 따른 가능/조정/보류/현장검토 안내
- 평형·스타일·예산 단계·공간 조합의 준비된 정적 이미지 탐색
- 2D 샘플 평면도와 아이소메트릭 전환
- 가상 리모델링 loading 연출과 이미지 fallback
- 선택값을 요약하는 컨셉 공사 브리프 modal
- Pannellum cubemap 기반 거실·주방·안방·욕실 360° 이동
- VR 방 버튼·hotspot, 바닥·벽·주방 샘플 자재 선택
- 입력 예산과 샘플 옵션을 재표현하는 Prototype 예상범위
- VR 선택의 `localStorage` 복원과 브리프 반영
- 실제 전송 없이 끝나는 견적 비교·시공사 연결 안내

구현되지 않은 항목은 실제 AI 분석·생성 API, Workbook 연동 적산, 실제 평면·실측 기반 디지털 트윈, backend/API/database, 사용자 계정, 프로젝트 서버 저장, 시공사 견적 수신·비교, 계약·결제·보증·A/S 및 production 배포다.

## 3. Architecture

| 영역 | 현재 상태 |
| --- | --- |
| Frontend | `AETHER_SPACE_Interior_Simulator.html` 단일 파일의 HTML, 내장 CSS, Vanilla JavaScript |
| Routing | framework router 없음. 앵커와 `#vr-demo` hash 사용 |
| State | HTML 내부 단일 메모리 `state` 객체 |
| Persistence | VR 장면·샘플 자재만 `localStorage`의 `jiban-vr-prototype`에 저장 |
| 360 viewer | 로컬 vendoring 된 Pannellum 2.5.7 |
| Assets | `assets/`, `assets/scenes/`, `assets/vr/pangyo9/`의 로컬 PNG/JPG |
| Offline workbook | `data/AETHER_COST_DB_v0.3.xlsx`; 웹 런타임과 미연결 |
| Data contract | `schemas/`의 JSON Schema 3개와 `data/mappings/`의 Workbook mapping |
| Contract tests | Node.js 내장 모듈 기반 `tests/contracts/validate-contracts.mjs`와 valid/invalid fixture |
| Backend/API/database | 없음 |
| Build/bundle | 없음. 정적 HTTP 서버로 제공 |
| Frontend test/CI | 없음. 기준선은 정적 검사와 수동 브라우저 회귀검증 |

제품 런타임 경계는 HTML, `assets/`, `vendor/pannellum/`이다. Workbook, schema, mapping, tests, docs와 변환 도구는 개발·운영 자료이며 정적 제품 배포에 자동 포함하면 안 된다.

## 4. Important Product Decisions

1. JIPAN의 핵심 산출물은 예쁜 이미지가 아니라 동일조건 견적을 가능하게 하는 구조화 거래 명세다.
2. VR은 거래명세 생성 수단이다. VR 선택이 견적 조건이 되려면 ProjectSpec의 line item으로 연결되어야 한다.
3. 공사 브리프는 ProjectSpec에서 생성하는 사용자용 표현이며 source of truth가 아니다.
4. ProjectSpec이 고객 승인 공사조건의 구조화된 기준 데이터다.
5. 비교 기준은 사람이 읽는 이름이 아니라 stable ID다.
6. 공간·공종·자재·옵션의 공식 ID는 JIPAN이 중앙 관리한다. 발급된 ID는 재사용하지 않고, 사용중지는 삭제 대신 `DEPRECATED`로 보존하며, 의미가 바뀌면 신규 ID를 발급한다. replacement/superseded 관계를 기록할 수 있어야 한다.
7. 위 ID 운영 정책은 승인된 제품 결정이지만, 현재 v0.1 schema에는 registry 상태·`DEPRECATED`·replacement 관계가 아직 구현되지 않았다.
8. 확인되지 않은 수량을 추측하지 않는다. `quantity.status: TO_VERIFY`이면 `value`는 `null`이어야 한다.
9. 포함 작업, 제외 작업, 현장확인 조건은 한 문장에 섞지 않고 구조화한다.
10. QuoteRequest는 승인된 ProjectSpec의 변경 불가능한 `specVersion + specHash`에 고정한다.
11. 현재 hash 검증기는 `specHash`와 `approval.approvedSpecHash`를 제외한 객체를 key 정렬한 뒤 SHA-256을 계산한다. RFC 8785 JCS 채택은 후보안일 뿐 아직 최종 승인·구현되지 않았다.
12. Workbook의 50개 work item은 공식 영구 ID가 아니라 `PROVISIONAL`로 취급한다. `UNVERIFIED`/`BLOCKED` 항목은 승인 전 실제 고객 견적이나 공식 공사비에 사용하지 않는다.

금액의 책임은 다음처럼 구분한다.

| 개념 | 현재 계약 표현 | 의미 |
| --- | --- | --- |
| 고객 예산 | `CUSTOMER_BUDGET` | 고객이 지출하고 싶은 금액. Estimate나 견적이 아님 |
| Prototype estimate | `PROTOTYPE_SAMPLE` | 현재 MVP 흐름을 보여주는 샘플. `PROTOTYPE_ESTIMATE`라는 enum은 현재 schema에 없음 |
| JIPAN Estimate | `JIPAN_ESTIMATE` | 검증된 수량·단가·가정이 있을 때만 가능한 비구속 예상범위 |
| Contractor Quote | `CONTRACTOR_QUOTE` | 시공사가 특정 QuoteRequest에 책임지고 제출한 견적 |

## 5. Git History / Recovery Points

### `d0556b466439b0b22cb738da11375bc9b09ee5f7`

`baseline: working JIPAN MVP with VR prototype`

- 단일 HTML MVP, 로컬 이미지, Pannellum 360 VR, Workbook과 기준선 문서를 보존한 최초 Git 기준점이다.
- 제품 상태 복구와 회귀 비교의 기준이다.

### `9531f041f220467f5295efe81f41bcf7e8b35e57`

`feat(data): add JIPAN transaction data contract v0.1`

- JIPAN-001의 ProjectSpec, QuoteRequest, ContractorQuote schema를 추가했다.
- Workbook mapping, valid/invalid fixture와 의존성 없는 계약 검증기를 추가했다.
- 제품 HTML, Workbook, assets와 vendor는 `d0556b4`에서 변경하지 않았다.

두 commit은 `main` history에 순서대로 보존되어 있다. 복구가 필요해도 기존 작업을 파괴하는 `reset --hard`를 임의로 사용하지 말고, 먼저 상태를 보고한 뒤 승인된 branch/worktree 방식으로 처리한다.

## 6. GitHub / Multi-PC Setup

- GitHub repository: `https://github.com/sjh0819/jipan.git`
- Visibility: Private — 사용자가 확인한 설정이며 repository 파일만으로 재검증할 수 없음
- Remote name: `origin`
- Default development base: `main`
- 이 문서 작업 시작 시 local `main`과 `origin/main`: `9531f041f220467f5295efe81f41bcf7e8b35e57`
- 최초 push 범위: `main`만 원격에 전송. OMEN의 과거 task branch/worktree는 GitHub 기준선이 아님
- Binary assets: 현재 모두 일반 Git이며 Git LFS tracked file은 없음. LFS나 history migration은 별도 승인 없이 적용하지 않음

```text
OMEN Windows PC
      ↕
GitHub Private Repository (origin)
      ↕
MacBook / other development computer
```

GitHub가 컴퓨터 사이의 중앙 교환점이다. 한 컴퓨터의 작업 폴더를 다른 컴퓨터가 직접 공유하지 않는다. 인증정보, local worktree, Codex cache와 untracked 파일은 GitHub에 저장되지 않는다.

## 7. Multi-PC Working Procedure

### 다른 컴퓨터에서 작업을 시작할 때

1. repository 경로에서 `git status`를 확인한다.
2. current branch와 local HEAD를 확인한다.
3. origin URL을 확인하고 `git fetch origin`으로 원격 상태만 갱신한다.
4. local branch와 `origin/main`의 ahead/behind/diverged 상태를 확인한다.
5. local 변경이 없고 fast-forward가 안전한 경우에만 최신 상태를 반영한다.
6. [`../AGENTS.md`](../AGENTS.md), 이 문서, [`CODEBASE_BASELINE.md`](CODEBASE_BASELINE.md)를 읽는다.
7. 현재 task, 허용 파일, 테스트와 rollback 기준을 정한 뒤 개발한다.

무조건 `pull`하거나 자동 병합하지 않는다. uncommitted 변경, diverged branch, 충돌 가능성 또는 예상하지 않은 commit이 있으면 파일을 수정하지 말고 사용자에게 보고한다.

### 작업을 끝낼 때

1. `git status`와 diff로 변경 파일을 확인한다.
2. 관련 테스트와 회귀검증을 실행한다.
3. 승인된 범위만 commit한다.
4. 권한이 있는 경우에만 해당 branch를 push한다.
5. local HEAD와 remote branch HEAD가 같은지 확인한다.
6. 이 문서의 갱신 조건에 해당하는지 판단한다.
7. 다른 컴퓨터로 이동하기 전에 남은 uncommitted 작업과 remote 미반영 commit이 없는지 확인한다.

## 8. Branch / Worktree Rules

- `main`은 마지막으로 검증된 안정 branch로 유지한다.
- 작은 운영 문서 변경 외의 큰 작업은 `task/<id>-<role>` branch에서 진행한다.
- 격리가 필요하면 main의 검증된 commit에서 별도 worktree를 만든다.
- 같은 핵심 파일을 여러 Agent가 동시에 수정하지 않는다.
- 단일 HTML은 항상 한 명의 독점 작성자만 둔다.
- QA PASS 전에는 main에 merge하지 않는다.
- FAIL 상태 변경은 main에 통합하지 않는다.
- force push와 history rewrite는 금지한다.
- 사용자의 작업을 파괴하는 reset/checkout/restore를 임의로 실행하지 않는다.
- worktree가 있어도 branch·commit·untracked 파일은 자동으로 다른 PC에 전달되지 않는다. 필요한 commit만 push한다.

## 9. Completed Work

- JIPAN 정적 웹 MVP 구축
- 고객 입력, 취향·예산·우선순위·공사범위 흐름
- 컨셉 공사 브리프 Prototype
- Pannellum 기반 4개 공간 360° VR Prototype
- VR 장면 이동, hotspot, 샘플 자재 선택, 예상범위와 브리프 연동
- 3D/VR 및 리모델링 거래 플랫폼 전략 리서치
- Git repository와 MVP baseline commit 구축
- JIPAN-001 거래 명세 및 동일조건 견적 데이터 계약 v0.1
- Workbook 50개 catalog/10개 legacy estimator mapping 초안
- 계약 valid/invalid fixture와 자동 validator
- GitHub Private Repository `origin` 연결
- OMEN Windows PC의 `main` 최초 push 및 `origin/main` upstream 설정

## 10. Known Issues

### 기존 baseline known FAIL

- **Brief modal keyboard focus issue:** modal을 열어도 초기 초점이 이동하지 않고, focus trap과 닫은 뒤 호출 요소로의 초점 복귀가 없다. 키보드 사용자가 Tab으로 배경 UI에 이동할 수 있다.
- 이 문제는 JIPAN-001이나 이 문서 작업의 새로운 FAIL이 아니다. 접근성 전용 task와 회귀검증 없이 다른 작업에 몰래 포함해 수정하지 않는다.

### 현재 제한과 WARNING

- Frontend 자동 unit/integration/E2E test와 CI가 없다.
- UI, 상태, 브리프, VR 로직이 단일 HTML에 결합되어 변경 충돌 위험이 높다.
- MVP 예상범위는 공식 적산이 아니라 `PROTOTYPE_SAMPLE`이다.
- 대부분의 설문 상태는 새로고침 시 초기화되지만 VR 상태는 localStorage에 남아 세션 조건이 섞일 수 있다.
- 자산의 production 사용권·파생권은 코드만으로 확정되지 않았다.
- `CODEBASE_BASELINE.md`의 M-12 “remote 없음”은 2026-09-19 GitHub 연결 전의 역사적 스냅샷이며 현재는 해소됐다. 기준선의 제품 검사 결과 자체는 유효하다.

이 handoff 작성 과정에서 새로운 제품 기능 FAIL은 발견되지 않았다. 제품 브라우저 회귀는 코드 변경이 없어 재실행 대상에서 제외하며, 실행하지 않은 항목은 PASS로 간주하지 않는다.

## 11. Current Data Contract State

JIPAN-001은 UI에 연결되지 않은 v0.1 데이터 계약 기반이다.

### ProjectSpec

- 고객 승인 공사조건의 source of truth
- 집·세대 타입, 고객 의도와 예산, 범위, line item, 자재·옵션·수량, 포함·제외·현장확인, VR 선택, 예상범위, 승인·버전 metadata를 구조화
- `TO_VERIFY` 수량에 임의 숫자를 허용하지 않음

### QuoteRequest

- 승인된 ProjectSpec의 `specVersion + specHash`를 참조
- 요청 line item, 수량·대체 정책, 항목별 가격·예외·제외·대체·현장조건 제출 의무, VAT, 통화, 마감일, 첨부자료를 구조화

### ContractorQuote

- 시공사·요청·ProjectSpec 참조를 고정
- 항목별 수량·단위·재료비·노무비·경비·소계, 대체, 예외, 제외, 현장조건, VAT, 합계, 일정, 기간, 지급조건, 유효기간과 revision을 구조화

### Mapping과 tests

- 50개 Workbook catalog 항목: 45 `UNVERIFIED`, 5 `BLOCKED`, 0 `MAPPED`, 0 `PARTIAL`
- 10개 legacy estimator 관계: 9 `PARTIAL`, 1 `UNVERIFIED`
- valid fixture 3개와 요구된 invalid fixture 8개가 있음
- validator는 schema 핵심 keyword와 ID·hash/version 참조, 항목 범위, 합계·VAT·지급비율, Workbook hash/mapping을 검사
- validator는 JSON Schema draft 2020-12 전체 구현이 아니며 production validator가 아님

아직 UNVERIFIED/BLOCKED인 사항은 50개 공종의 원문 품셈 대응, 노임 직종 코드, 자재 가격·등급·규격·지역·세금·유효기간, 실제 수량, 현장 비용, 전기/HVAC 경계와 legacy→catalog 공식 계산 규칙이다.

## 12. Workbook Status

`data/AETHER_COST_DB_v0.3.xlsx`는 웹에 연결되지 않은 연구·적산 Prototype workbook이다. 공식 견적 DB나 검증된 공사비 source of truth가 아니다.

- 파일명은 v0.3이지만 Workbook README 표기는 v0.1이라 버전 기준이 불일치한다.
- `Cost_Items_v02`에는 50개 catalog 항목이 있으나 모두 품셈 원문 매핑이 필요하다.
- `Work_Items`의 10개 estimator 항목은 품 상태가 `프로토타입 가정`이다.
- 재료비는 0 또는 `미입력` 상태가 포함된다.
- productivity, labor rates, material costs, 실제 quantity, 지역·세금·유효기간과 현장 비용은 검증되지 않았거나 불완전하다.
- Excel 전체 재계산과 공식 원문 대조는 수행되지 않았다.

검증 책임자, 출처, 기준일, 산식, 적용 범위와 승인 기록이 갖춰지기 전에는 Workbook 값을 실제 고객 견적, 공식 예상 공사비 또는 시공사 견적으로 표시하지 않는다.

## 13. VR Status

현재 360 VR은 판교원마을9단지 예시의 거실·주방·안방·욕실 4개 샘플 장면이다. 각 장면은 panorama 원본과 6면 cubemap을 가지며 Pannellum으로 표시한다. 방 버튼과 hotspot으로 이동하고, 바닥·벽·주방 샘플 자재 선택을 localStorage에 저장하며 브리프와 Prototype 예상범위에 반영한다.

이는 실제 세대의 평면·치수·구조를 재현한 digital twin이 아니다. 실제 AI 견적, 실시간 3D 재질 교체, 자유 보행, 실측 수량 산출 또는 실제 자재 조달 연결도 아니다. 공개 포털 평면을 제품 자산으로 무단 복제하지 않으며, 실제 타입 승격에는 권리·실측·구조·설비·자재 검증이 필요하다.

## 14. Do Not Do

- 검증되지 않은 Workbook 값을 실제 견적이나 공식 공사비로 사용하지 않는다.
- `PROTOTYPE_SAMPLE`을 `JIPAN_ESTIMATE`나 `CONTRACTOR_QUOTE`로 표시하지 않는다.
- 고객 예산을 예상 견적이라고 부르지 않는다.
- 50개 provisional work item을 승인 없이 영구 canonical ID로 확정하지 않는다.
- 확인되지 않은 수량을 임의 숫자로 채우지 않는다.
- 전국 평면 DB부터 구축하지 않는다.
- Unreal급 자유 보행이나 범용 2D→3D 엔진을 우선 개발하지 않는다.
- backend, auth, payment, database, hosting을 임의로 추가하지 않는다.
- schema와 adapter 계약보다 먼저 단일 HTML을 대규모 refactor하지 않는다.
- 여러 Agent가 같은 HTML이나 바이너리 자산을 동시에 수정하지 않는다.
- 기존 brief modal focus FAIL을 다른 task에 숨겨 수정하지 않는다.
- workspace 전체를 제품으로 배포하지 않는다.
- 채팅 기억을 repository의 schema·commit·문서보다 우선하지 않는다.

## 15. Next Recommended Work

JIPAN-001은 완료됐으므로 다시 구현하지 않는다.

### Phase 2 전 확정할 결정

1. **ProjectSpec hash 정책:** RFC 8785 JCS + SHA-256 후보안의 최종 승인, hash 포함·제외 필드, number/null/array/timestamp 처리와 과거 버전 검증 규칙
2. **수량 정책:** 단위 registry, 단위 변환, 반올림·허용오차, 실측 source와 수정 이력
3. **Workbook governance:** 검증 책임자, 근거 문서, `PROVISIONAL/UNVERIFIED/BLOCKED` 승격 절차
4. **변경·대체 정책:** 시공사의 추가공사 제안, 대체 자재와 고객 승인 방식
5. **VAT 비교 정책:** 포함·별도 견적을 동일 비교 화면에서 정규화하는 기준
6. **ID registry schema:** 승인된 중앙 ID 운영 정책의 `ACTIVE/DEPRECATED`, replacement/superseded 관계를 어떤 버전에서 구현할지 결정

### Phase 2 후보

1. **JIPAN-002 — MVP state → ProjectSpec adapter와 contract tests**
   - 단일 HTML을 먼저 분해하지 않고, 현재 state를 v0.1/vNext ProjectSpec 초안으로 변환하는 순수 adapter를 새 파일과 fixture로 구현한다.
   - 매핑할 수 없는 값은 `TO_VERIFY` 또는 명시적 미연결 상태로 남기며 가짜 ID·수량을 만들지 않는다.
2. VR 선택을 `selectionRefs`와 line item으로 연결한다.
3. 현재 brief를 ProjectSpec의 projection으로 생성하되 source of truth로 사용하지 않는다.
4. 현재 예상범위를 `PROTOTYPE_SAMPLE`로 보존하고, JIPAN Estimate 승격 gate를 별도로 둔다.
5. 통합된 adapter 테스트가 PASS한 뒤에만 HTML 연결을 최소 범위로 수행한다.

첫 구현 task 전에 위 정책 결정을 문서화하고 schema version 영향을 판단해야 한다. RFC 8785 후보안을 승인된 결정으로 간주하거나 현재 custom canonicalization을 production 규칙으로 확정해서는 안 된다.

## 16. Session Continuity Rule

전체 채팅 전문을 repository에 저장하지 않는다. 다음 중 하나가 발생하면 이 문서를 갱신한다.

- 주요 기능 완료 또는 main의 중요한 merge
- architecture나 schema 변경
- 중요한 제품·데이터 결정 확정
- 새로운 known issue 또는 기존 issue 해소
- dependency, Git/GitHub workflow 변경
- 다음 작업 우선순위 변경

단순 조사·대화만 있었고 repository 상태나 승인된 결정이 바뀌지 않았다면 불필요한 문서 commit을 만들지 않는다. 채팅은 배경 자료일 뿐 source of truth는 repository의 commit, schema, tests와 문서다.

## 17. New Codex Session Startup

1. repository root의 `AGENTS.md`를 끝까지 읽는다.
2. `docs/PROJECT_HANDOFF.md`를 읽는다.
3. `docs/CODEBASE_BASELINE.md`와 현재 task 관련 schema/docs/tests를 읽는다.
4. `git status --short --branch`, current branch와 local HEAD를 확인한다.
5. origin URL을 확인하고 인증정보를 출력하지 않은 채 `git fetch origin`으로 원격 상태를 갱신한다.
6. local branch와 `origin/main`의 일치·ahead·behind·diverged 상태를 확인한다.
7. local 변경이나 divergence가 있으면 자동 pull/merge/reset하지 말고 사용자에게 보고한다.
8. 현재 task의 허용 파일, 읽기 전용 파일, 완료 기준, 테스트와 rollback을 정한 뒤 작업을 시작한다.
