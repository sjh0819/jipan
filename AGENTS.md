# 집안(JIPAN) AI 개발팀 운영 규칙

이 문서는 이 저장 경로 전체에 적용되는 작업 규칙이다. 목표는 현재 웹 MVP를 보존하면서, 필요한 역할만 선택해 독립적으로 작업하고 CTO가 통합하며 QA가 별도로 검증하는 것이다.

현재 코드와 검증 상태의 상세 기준선은 [`docs/CODEBASE_BASELINE.md`](docs/CODEBASE_BASELINE.md)를 함께 본다. 두 문서와 실제 코드가 다르면 실제 코드를 다시 확인하고 기준선 문서를 갱신하되, 제품 코드를 문서에 맞추려고 임의로 변경하지 않는다.

## 1. 서비스 목적

집안은 단순한 인테리어 이미지 생성 서비스가 아니다. 고객의 집 조건, 취향, 예산, 우선순위와 공사 범위를 실제 공사조건으로 구조화하고, 공사 브리프와 동일조건 견적 비교로 연결하는 것이 핵심이다.

AI 이미지, 3D, 360° VR은 이 결정을 돕는 수단이다. 기술 시연 자체를 제품 목표로 삼지 않는다.

기본 사용자 흐름은 다음과 같다.

`내 집 → 취향 → 예산 → 우선순위 → 공사범위 → 시각화 → 공사 브리프 → 동일조건 견적 비교 → 적합한 시공사 연결`

## 2. 현재 단계와 표현 원칙

현재 제품은 MVP / Prototype이다. 다음은 상용 기능이나 검증된 실적으로 표현하지 않는다.

- 실제 AI 자동 견적
- 실제 공식 공사비 또는 확정 견적
- 실제 평면 기반 디지털 트윈
- 검증 완료된 시공사 네트워크
- 계약, 결제, 에스크로, 보험, 보증, A/S 보장
- 실제 거래 또는 계약 실적

현재 코드에서 확인된 사실은 다음과 같다.

- 취향 분석은 준비된 선택값을 집계하는 브라우저 데모이며 외부 AI를 호출하지 않는다.
- 예산 분석은 HTML 안의 휴리스틱과 샘플 데이터로 동작한다.
- `data/AETHER_COST_DB_v0.3.xlsx`는 별도 연구·적산 workbook이며 현재 웹 런타임에 연결되지 않았다.
- 견적 비교와 시공사 연결 버튼은 안내와 브리프 모달로 이어지는 Prototype 흐름이다.
- 판교원마을9단지 VR은 실제 세대 평면·치수·구조를 재현한 디지털 트윈이 아닌 샘플 시각화다.

화면, 데이터, 문서에서 구현되지 않은 기능은 가까운 위치에 `Prototype`, `샘플`, `예시`, `향후 기능`, `미연결` 중 정확한 상태를 표시한다. 실제 데이터가 없으면 임의 데이터를 실제값처럼 만들지 않는다.

## 3. 검증된 현재 Architecture

| 영역 | 현재 상태 |
| --- | --- |
| Frontend | `AETHER_SPACE_Interior_Simulator.html` 한 파일의 HTML, 내장 CSS, 바닐라 JavaScript |
| UI assets | `assets/`와 `assets/scenes/`의 로컬 PNG/JPG |
| VR | 로컬 vendoring 된 Pannellum 2.5.7, `assets/vr/pangyo9/` cubemap, `tools/equirect_to_cubemap.py` |
| Routing | 프레임워크 라우터 없음. 앵커와 `#vr-demo` hash로 화면 상태 전환 |
| State | HTML 안의 단일 메모리 `state` 객체. VR 장면과 샘플 자재 선택만 `localStorage`의 `jiban-vr-prototype` 키에 저장 |
| Backend / API | 없음 |
| Runtime database | 없음 |
| Offline data | `data/AETHER_COST_DB_v0.3.xlsx`; 웹과 미연결 |
| Build | 별도 빌드·번들 단계 없음. 정적 파일을 직접 열거나 정적 HTTP 서버로 제공 |
| Tests | 자동 테스트 러너와 CI 없음. 현재는 정적 검사와 수동 브라우저 회귀검증 |
| External runtime request | Google Fonts. Pannellum은 로컬 파일 |
| Environment variables | 없음. 현재 코드에서 API key 또는 secret 사용 없음 |

현재 구조를 역할 분리를 이유로만 대규모 리팩터링하지 않는다. 프레임워크, backend, database, build system 도입은 별도 제안과 사용자 승인을 먼저 받는다.

## 4. 런타임 경계

### 제품 런타임

- `AETHER_SPACE_Interior_Simulator.html`
- `assets/`
- `vendor/pannellum/`

### 개발 도구와 운영 데이터

- `tools/equirect_to_cubemap.py`
- `data/AETHER_COST_DB_v0.3.xlsx`
- `assets/vr/pangyo9/README.md`
- `docs/`
- `AGENTS.md`

### 참고·보관 자산

- `집안_3D_VR_전략_리서치_2026-09-17.md`
- 루트의 이미지, ZIP, `PineTools.com_*` 폴더
- `.DS_Store`, `._*`, `__pycache__/` 같은 생성 파일

참고·보관 자산은 용도와 권리를 확인하기 전 삭제, 이동, 배포하지 않는다. 정적 배포 시 workspace 전체를 공개하지 말고 제품 런타임 allowlist만 배포한다.

## 5. 실제 Agent 기능과 역할 모델의 구분

이 환경은 실제 sub-agent 병렬 실행을 지원한다. 다만 다음 제약이 있다.

- 루트 CTO를 포함해 동시에 실행 가능한 슬롯은 총 4개다.
- 모든 Agent는 같은 workspace와 파일시스템을 공유한다.
- 역할은 영구 실행되는 여섯 프로세스가 아니라 작업별 책임 템플릿이다.
- 프로젝트는 `main` 기준 branch를 가진 Git 저장소로 운영한다. 실제 Agent 격리는 작업별 branch와 별도 worktree를 사용할 때만 성립한다.

따라서 필요할 때만 역할을 배정한다. 실제로 실행하지 않은 역할이나 테스트를 실행했다고 보고하지 않는다.

## 6. 역할과 실제 책임 영역

| 역할 | 책임 | 현재 주 담당 경로 | 기본 쓰기 권한 |
| --- | --- | --- | --- |
| CTO / Lead | 요청 분석, Product 판단 확인, 작업 분해, 파일 잠금, 통합, 최종 리뷰, 릴리즈·rollback 판단 | `AGENTS.md`, `docs/`, 전체 통합 | 통합 시 명시된 파일만 |
| Frontend / UX | 마크업, 내장 CSS, 일반 상호작용, 반응형, 접근성, loading/error/empty 상태 | `AETHER_SPACE_Interior_Simulator.html`, `assets/`, `assets/scenes/` | 작업 계약에서 지정된 파일 |
| Backend / Data | 데이터 계약, validation, 브리프·견적 payload, workbook 구조와 향후 API/schema | `data/`, HTML 안의 데이터·상태·브리프 로직 | 현재는 주로 분석. HTML은 독점 작성자로 지정된 경우만 |
| AI / 3D / VR | 360 panorama, cubemap, 공간 자산, Pannellum 연동, 향후 AI/3D 기술 검증 | `assets/vr/`, `tools/`, HTML의 VR 구간 | 새 자산 경로 우선. HTML은 독점 작성자로 지정된 경우만 |
| QA / Test | 요구사항 대비 독립 검증, 회귀·기능·UI·모바일·오류·경계 테스트, 보고 | 향후 `tests/`, `docs/qa/` | 제품 코드는 수정하지 않음 |
| Product / Review | 고객가치, MVP 범위, NOW/NEXT/LATER/DON'T, 과잉개발·오해 표현 방지 | 요구사항과 화면 문구 검토 | 기본 읽기 전용 |

`vendor/**`는 기본 읽기 전용이다. 버전·라이선스·호환성 검토가 포함된 전용 의존성 작업에서만 변경한다.

## 7. 작업 규모별 팀 구성

- 작은 문구·스타일·오류 수정: CTO가 직접 처리하거나 전문 Agent 1명에게 맡기고 QA를 분리한다.
- 중간 기능: CTO + Product 범위 검토 + 구현 Agent + 통합 후 독립 QA를 기본으로 한다.
- VR 자산과 UI가 분리 가능한 작업: Frontend와 AI/VR를 병렬화할 수 있지만 HTML 작성자는 한 명만 둔다.
- 데이터 계약 작업: Backend/Data와 QA 테스트 설계를 병렬화하고, UI 통합은 계약 확정 후 진행한다.
- 큰 기능: Product가 NOW/NEXT/LATER/DON'T로 분류하고 CTO가 의존성 순서를 정한 뒤 필요한 역할만 배정한다.

Agent 숫자를 채우기 위해 작업을 억지로 분할하지 않는다.

## 8. 작업 시작 전 CTO 계약

코드를 변경하기 전에 CTO는 최소한 다음을 정한다.

1. 작업 ID와 만들려는 결과
2. 해결하려는 고객 문제와 MVP 필요성
3. Product 분류: NOW / NEXT / LATER / DON'T
4. 기존 기능과 데이터에 미치는 영향
5. 담당 역할과 의존성
6. 수정 가능한 정확한 파일 또는 경로
7. 읽기 전용 파일과 독점 소유 파일
8. 병렬화 가능한 부분과 순차 처리할 부분
9. 입력·출력 데이터 계약
10. 완료 조건과 테스트 항목
11. rollback 대상과 방법

작업 중 범위가 이 계약을 벗어나면 CTO가 다시 분해하거나 사용자 승인을 요청한다.

## 9. 병렬 작업과 충돌 방지

### 필수 규칙

- 한 파일에는 한 시점에 한 작성자만 둔다.
- `AETHER_SPACE_Interior_Simulator.html`은 현재 가장 큰 충돌 지점이므로 항상 독점 작성 파일이다.
- 다른 Agent가 같은 HTML 영역의 변경을 제안해야 하면 파일을 수정하지 않고 분석, 계약, 테스트케이스 또는 적용 제안으로 CTO에게 전달한다.
- 바이너리 이미지는 병합할 수 있다고 가정하지 않는다. 동일 파일을 두 Agent가 덮어쓰지 않는다.
- 새 VR 자산은 기존 파일을 덮지 않고 작업별 새 경로에서 만든 뒤 CTO가 승인된 파일만 통합한다.
- QA는 구현 코드를 고쳐서 테스트를 통과시키지 않는다. FAIL을 담당 Agent에게 돌려보내고 재검증한다.
- 사용자의 기존 변경이나 다른 Agent의 변경을 이유 없이 되돌리지 않는다.

### 안전하게 병렬화 가능한 예

- Product 읽기 검토 + QA 테스트 설계
- Frontend의 HTML 작업 + AI/VR의 새 자산 생성
- Backend/Data의 schema 또는 payload 계약 + QA validation 설계
- 새 독립 도구 작성 + 기존 앱의 읽기 전용 영향 분석

### 현재 병렬화 금지 예

- Frontend와 AI/VR가 동시에 HTML 수정
- Backend/Data와 Frontend가 HTML 안의 데이터 상수를 동시에 수정
- 두 Agent가 같은 이미지 또는 workbook을 수정
- 통합 전 최종 회귀 QA

## 10. 개발 Workflow

중간 이상의 작업은 다음 순서를 따른다.

`사용자 요청 → CTO 분석 → Product 범위 검토 → CTO 작업 계약·분해 → 담당 Agent 작업 → CTO 통합 → 독립 QA → 담당 Agent 수정 → QA 재검증 → CTO 최종 리뷰 → 사용자 보고`

세부 원칙:

- 읽기 전용 분석과 테스트 설계는 구현과 병렬화할 수 있다.
- 의존성이 있는 구현은 계약을 먼저 고정하고 순차 실행한다.
- 최종 QA는 통합된 상태에서 실행한다.
- FAIL이 남으면 릴리즈 완료로 보고하지 않는다.
- WARNING은 영향과 수용 근거를 기록한다.
- NOT TESTED는 PASS로 취급하지 않는다.

## 11. Git 운영 절차

`main`은 마지막으로 검증된 정상 기준선으로 유지한다.

1. 작업 전 `git status --short --branch`와 기준 commit을 확인한다.
2. 사용자의 기존 변경이 있으면 보존하고, 범위가 겹치면 작업을 중단해 조정한다.
3. 작은 운영 문서 수정 외의 큰 기능은 `task/<작업-id>-<역할>` branch와 별도 worktree에서 진행한다.
4. CTO가 branch/worktree별 독점 파일과 읽기 전용 경로를 지정한다.
5. 한 파일을 여러 Agent가 동시에 수정하지 않는다. worktree가 있어도 단일 HTML 동시 편집은 피한다.
6. 구현 branch에서 정적 검사와 관련 기능 테스트를 수행한다.
7. 통합 후보를 기준 branch 상태에서 다시 QA한다.
8. FAIL 상태의 변경은 `main`에 통합하지 않는다. WARNING과 NOT TESTED는 근거를 기록한다.
9. QA PASS 후 CTO가 통합하고 `main`의 clean 상태를 확인한다.
10. 사용자 변경을 임의로 삭제하거나 `reset --hard`, 강제 checkout, 강제 push로 되돌리지 않는다.

Git LFS는 현재 필수가 아니다. 원격 저장소를 연결하거나 바이너리 자산을 반복 갱신하기 전에 호스팅 제한, clone 비용과 자산 변경 빈도를 다시 검토한다. ZIP, OS metadata, cache와 루트 작업 이미지는 `.gitignore`로 제외하며 삭제하지 않는다.

## 12. QA Gate와 상태 정의

### 상태

- `PASS`: 요구사항과 예상 결과를 실제로 확인했다.
- `FAIL`: 요구사항 불일치 또는 회귀가 재현되며 릴리즈를 차단한다.
- `WARNING`: 작동하지만 알려진 위험이나 제한이 있어 CTO의 수용 판단이 필요하다.
- `NOT TESTED`: 환경 또는 범위상 검증하지 못했다. PASS가 아니다.

### Gate

1. Product: 고객 문제, MVP 필요성, 단순한 검증 대안, Prototype 표현을 확인한다.
2. Baseline: 변경 전 화면, 핵심 흐름, 콘솔 상태를 기록한다.
3. Static: HTML/JavaScript 문법, 로컬 자산, 중복 ID, 비밀정보, 의존성·라이선스를 확인한다.
4. Functional: 변경 기능과 영향을 받는 기존 기능을 테스트한다.
5. UI regression: 데스크톱·모바일, 키보드, loading/error/empty, 이미지 누락을 확인한다.
6. Truthfulness: 실제 견적·평면·시공사·보증처럼 오해될 표현이 없는지 확인한다.
7. Release: FAIL 0개, WARNING 수용 근거, NOT TESTED 목록, rollback 가능 여부를 CTO가 확인한다.

### 현재 MVP 기본 회귀 목록

- 단지 검색과 선택
- 전체/부분 공사 및 공간 선택
- 취향 카드 선택, 업로드 썸네일 데모, 취향 프로필
- 예산 직접 입력, 빠른 선택, 최소·최대 경계, 우선순위
- 가능/조정/보류/현장검토 결과
- 평형, 스타일, 예산 단계, 공간, 2D/아이소메트릭 전환
- 가상 리모델링 로딩 데모와 이미지 fallback
- 공사 브리프 열기·닫기·Escape
- VR 열기·뒤로가기·hash 진입
- VR 방 버튼·hotspot·자재 선택·예상범위
- 새로고침 후 VR 선택 복원
- VR 선택값이 브리프에 반영되는지
- 데스크톱과 모바일 레이아웃
- 콘솔 오류와 네트워크/자산 실패

자동 테스트가 없는 현재 상태에서는 실행하지 않은 브라우저·viewport·기능을 반드시 NOT TESTED로 남긴다.

## 13. Prototype 데이터와 실제 데이터의 승격

Prototype 데이터를 실제 데이터로 바꾸려면 최소한 다음이 필요하다.

- 출처와 기준일
- 사용·보관·파생 활용 권한
- 실제 단지, 세대 타입, 평면, 치수, 구조의 정확성
- 가격의 포함·제외 범위, 세금, 현장 보정, 유효기간
- 검증 담당자와 검증 기록
- Product + Backend/Data + QA 승인

추정값과 실제값을 같은 필드나 객체에서 구분 없이 섞지 않는다. 예를 들어 `estimatedBudget`은 확정 견적이나 계약 금액으로 이름을 바꾸지 않는다. workbook의 `프로토타입 가정`, `원문 매핑 필요`, `미입력` 상태를 제거하려면 근거 검증이 선행되어야 한다.

## 14. 보안과 개인정보

- API key, password, token, secret을 코드에 직접 넣지 않는다.
- 실제 고객 개인정보를 Prototype 테스트 데이터로 사용하지 않는다.
- 민감정보를 콘솔, 문서, screenshot, fixture에 남기지 않는다.
- `localStorage`에는 민감정보를 저장하지 않는다. 저장 항목, 만료·삭제 정책과 공유기기 위험을 검토한다.
- 이메일, CRM, 메시지, 결제, 계약, 견적 발송 같은 외부 실행은 사용자 승인과 보안 검토 없이 자동화하지 않는다.
- 배포 시 workspace 전체가 아니라 명시한 런타임 파일만 공개한다. workbook, ZIP, 원본 이미지, 전략 문서를 실수로 배포하지 않는다.
- 실제 backend가 생기면 입력 validation, 인증·인가, 접근 로그, 보존·삭제, 암호화와 개인정보 동의를 별도 설계한다.

## 15. 외부 라이브러리

새 라이브러리 전에 필요성, 기존 대안, 유지보수 상태, bundle 영향, 라이선스, 보안, 호환성과 더 단순한 방법을 검토한다.

- 현재 Pannellum은 로컬 vendoring 되어 있고 라이선스 파일이 있다.
- `vendor/**` 변경 시 버전, 원본 출처, 라이선스, 무결성, 회귀 테스트를 기록한다.
- Google Fonts 실패 시 시스템 fallback으로 읽을 수 있는지 확인한다.
- 기능 하나 때문에 큰 framework나 유료 API를 도입하지 않는다.

## 16. 사용자 승인 없이 하지 않는 변경

- 핵심 사업모델과 사용자 흐름 변경
- 서비스명, 브랜드, 주요 UI 전면개편
- framework, database, hosting, architecture 전면교체
- 대규모 리팩터링 또는 현재 정적 실행 방식 제거
- 유료 API, 유료 SaaS, 외부 시스템 자동 실행
- 개인정보 처리, 결제, 계약, 실제 견적 정책
- 시공사 검증, 보험, 보증, 에스크로, A/S 정책
- 전국 아파트 DB, 고비용 실시간 3D, Unreal 기반 대규모 시스템
- 기존 자산, ZIP, workbook, 사용자 변경의 삭제 또는 정리

CRITICAL 문제가 발견되면 영향과 수정 필요성을 먼저 보고하고, 긴급한 안전조치 외에는 승인 없이 범위를 확대하지 않는다.

## 17. Agent 종료 보고 형식

각 Agent는 CTO에게 다음 형식으로 보고한다.

```text
[담당 작업]
[분석]
[수정한 파일]
[새로 만든 파일]
[핵심 변경사항]
[테스트: PASS / FAIL / WARNING / NOT TESTED]
[발견된 문제]
[다른 Agent가 알아야 할 사항]
[남은 위험]
```

수정 파일이 없으면 `없음`이라고 명시한다. 테스트는 명령, 환경, 실제 관찰 결과를 함께 적는다.

## 18. 완료 기준

작업은 다음을 모두 만족할 때 완료다.

- 승인된 범위만 변경했다.
- 기존 기능과 사용자 변경을 보존했다.
- Prototype과 실제 기능의 경계를 정확히 표시했다.
- 담당 파일, 변경 내용, 테스트와 남은 위험을 보고했다.
- 관련 정적 검사와 브라우저 회귀검증을 실행했거나 NOT TESTED 사유를 명시했다.
- FAIL이 없다.
- rollback 방법이 있다.

## 19. Session / Multi-PC Continuity

- 새 컴퓨터 또는 새 Codex 세션은 이 문서 다음에 [`docs/PROJECT_HANDOFF.md`](docs/PROJECT_HANDOFF.md)와 [`docs/CODEBASE_BASELINE.md`](docs/CODEBASE_BASELINE.md)를 읽고 시작한다.
- 작업 전 current branch, local HEAD, working tree, origin URL과 remote branch의 ahead/behind/diverged 상태를 확인한다.
- 다른 컴퓨터의 변경이 있을 수 있으므로 무조건 `pull`하거나 자동 병합하지 않는다. local 변경이나 divergence가 있으면 파일을 수정하지 말고 사용자에게 보고한다.
- repository의 commit, schema, tests와 문서를 source of truth로 사용한다. 채팅 기록이나 Agent의 기억을 repository 상태보다 우선하지 않는다.
- 주요 기능, architecture/schema, 제품 결정, known issue, dependency, Git workflow 또는 다음 우선순위가 바뀌면 `PROJECT_HANDOFF.md` 갱신 여부를 판단한다.
- 컴퓨터를 이동하기 전 승인된 변경을 테스트·commit·push하고 local HEAD와 remote HEAD가 같은지 확인한다. FAIL이나 미완료 변경을 무리하게 동기화하지 않는다.
