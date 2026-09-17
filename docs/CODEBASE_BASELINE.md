# 집안(JIPAN) 코드베이스 기준선

기준일: 2026-09-17
목적: 기능을 변경하지 않고 현재 MVP의 구조, 구현 범위, 테스트 상태와 운영 위험을 기록한다.

이 문서는 현재 스냅샷이다. 작업 규칙은 루트의 [`AGENTS.md`](../AGENTS.md)를 따른다. 코드가 바뀌면 관련 근거를 다시 검사한 뒤 이 문서의 해당 부분만 갱신한다.

## 1. 요약

현재 집안 MVP는 별도 framework, backend, API 또는 runtime database가 없는 정적 웹 애플리케이션이다. `AETHER_SPACE_Interior_Simulator.html` 한 파일에 마크업, CSS, 데이터 상수, 상태, 예산 휴리스틱, 공사 브리프와 VR 연동이 함께 있다. 2026-09-17 현재 정상본은 Git `main` 기준 branch의 baseline commit으로 보존한다.

Pannellum 2.5.7은 `vendor/pannellum/`에 로컬 vendoring 되어 있다. 판교원마을9단지 사례용 4개 샘플 공간은 cubemap으로 연결된다. VR 선택값은 브라우저 `localStorage`에 저장된다.

`data/AETHER_COST_DB_v0.3.xlsx`는 공사비 연구·적산용 workbook이지만 현재 HTML은 이 파일을 읽지 않는다. 화면의 예산·범위 결과는 HTML 내부의 샘플 데이터와 규칙으로 계산된다.

## 2. 파일 구성

| 경로 | 역할 | 런타임 여부 |
| --- | --- | --- |
| `AETHER_SPACE_Interior_Simulator.html` | 전체 웹 MVP | 예 |
| `assets/` | 기본 시안, 아이소메트릭, 장면 이미지 | 예 |
| `assets/scenes/` | 평형·스타일·예산 단계·공간 조합 이미지 | 예 |
| `assets/vr/pangyo9/` | 4개 panorama 원본과 24개 cubemap face | 예 |
| `vendor/pannellum/` | Pannellum 2.5.7 JS/CSS와 MIT license | 예 |
| `tools/equirect_to_cubemap.py` | 2:1 panorama를 cubemap으로 변환 | 아니오 |
| `data/AETHER_COST_DB_v0.3.xlsx` | 적산 연구·Prototype 데이터 | 아니오, 현재 미연결 |
| `집안_3D_VR_전략_리서치_2026-09-17.md` | 전략 참고자료 | 아니오 |
| 루트 ZIP·이미지·`PineTools.com_*` | 작업·보관 자산, 용도 추가 확인 필요 | 아니오로 추정, 임의 삭제 금지 |

전체 workspace에는 477개 파일, 약 478MB가 있다. 실제 이미지 256개가 약 253MB이고 ZIP 2개가 약 224MB다. AppleDouble/`.DS_Store` 계열 sidecar 210개와 `__pycache__`가 함께 있다.

## 3. Architecture

### Frontend

- 진입점: `AETHER_SPACE_Interior_Simulator.html`
- 마크업: 668–1238행
- 스타일: 11–666행의 내장 CSS와 반응형 media query
- 로직: 1241–2287행의 바닐라 JavaScript
- component framework: 없음
- styling framework: 없음
- 모듈 번들: 없음

화면은 논리적으로 다음 영역으로 나뉜다.

1. Hero와 서비스 설명
2. 집·공사 계획 입력
3. 취향 선택 또는 로컬 이미지 썸네일 업로드
4. 예산·우선순위·MUST/NICE/KEEP·현장 특이사항
5. 가능/조정/보류/현장검토 결과
6. 평형·스타일·예산 단계·공간별 정적 시안
7. 공사 브리프 모달
8. 판교원마을9단지 예시 360° VR 화면
9. 향후 견적 비교·운영 원칙 안내

### Routing

라우터가 없다. 페이지 내 앵커를 사용하며 VR 화면만 `#vr-demo` hash와 `hashchange` 이벤트로 진입·복귀한다. 나머지 화면은 같은 문서 안에서 표시된다.

### State management

1241–1442행의 상수와 `state` 객체가 유일한 상태 계층이다.

주요 state 필드:

- `complex`, `unit`, `scope`, `workType`, `selectedRooms`
- `style`, `tasteMethod`, `tasteRefs`, `tasteReasons`, `uploadedFiles`, `tasteConfirmed`
- `budget`, `budgetAmount`, `priority`, `mustItems`, `niceItems`, `keepItems`, `siteFlags`
- `vrScene`, `selectedMaterials`, `vrEstimatedBudget`

VR 장면·샘플 자재 선택은 `jiban-vr-prototype` localStorage key로 저장한다. 나머지 설문 상태는 새로고침하면 초기화된다.

### Backend, API, database

- backend: 없음
- API 호출: 없음
- runtime database: 없음
- 인증·사용자 계정: 없음
- 서버 저장: 없음
- 견적 발송·시공사 연결: 없음

사용자가 올리는 취향 이미지는 브라우저에서 `URL.createObjectURL`로 썸네일만 표시하며 외부 전송 코드는 없다.

### Build와 배포

- `package.json`, bundler 설정, build script, container, hosting 설정이 없다.
- 정적 파일을 직접 열거나 정적 HTTP 서버로 제공할 수 있는 구조다.
- 배포 대상 allowlist와 production security header 설정은 없다.

## 4. 런타임 데이터와 계산

### HTML 내부 데이터

- `complexes`: 4개 데모 단지 이름·주소
- `styleData`, `tasteProfiles`: 4개 스타일 설명과 취향 결과
- `budgetData`, `budgetScenarioLabels`: 3개 예산 단계
- `scopeData`: 집 전체, 거실·주방, 욕실 1개, 욕실 2개, 방 1개
- `roomData`: 장면 이름과 asset key
- `unitData`: 84㎡A, 96.86㎡, 109.11㎡
- `vrPrototypeData`: 4개 VR scene, hotspot, 샘플 자재·가격 조정값

### 예산·범위 로직

`getBudgetTier`, `getBudgetAnalysis`, `getScopeBreakdown`, `getCurrentBudget`가 입력 예산, 전체/부분 공사, 선택 항목과 우선순위를 바탕으로 샘플 결과를 만든다. 이 계산은 실제 공사비 DB나 업체 견적을 조회하지 않는다.

VR 예상범위는 입력 예산에 샘플 자재 조정값을 더한 뒤 ±5%를 10만원 단위로 반올림한다. 확정 견적이 아니다.

### Offline workbook

`data/AETHER_COST_DB_v0.3.xlsx`에는 다음 10개 sheet가 있다.

- `README`
- `Labor_Rates`
- `Work_Items`
- `Estimator`
- `Cost_Items_v02`
- `Customer_Survey`
- `Budget_Scenario`
- `Source_Register`
- `Engine_Rules`
- `Prototype_Data`

읽기 전용 검사에서 `Estimator`에 130개, `Budget_Scenario`에 2개의 formula가 있었고 저장된 cached value에 formula error는 없었다. 그러나 workbook 자체가 다수 항목을 `프로토타입 가정`, `원문 매핑 필요`, `미입력`, `부분완료`로 표시한다. Excel에서의 재계산과 공식 원문 값 검증은 이번 기준선 작업에서 수행하지 않았다.

## 5. 현재 구현된 사용자 기능

실제 코드에서 확인된 기능만 기록한다.

- 하드코딩된 4개 데모 단지 검색과 선택
- 3개 평형 선택 및 아이소메트릭 이미지 변경
- 전체/부분 리모델링과 다중 공간·공정 선택
- 해결 니즈, MUST/NICE/KEEP, 현장 특이사항 선택
- 준비된 이미지의 복수 취향 선택과 간단한 다수결 스타일 분류
- 로컬 이미지 최대 10장의 브라우저 썸네일 표시
- 예산 300만원–5억원 입력, 빠른 선택, 우선순위 선택
- 예산 휴리스틱에 따른 가능/조정/보류/현장검토 텍스트
- 4개 스타일, 3개 예산 단계, 5개 대표 범위의 정적 시안 탐색
- 2D 샘플 평면도와 아이소메트릭 뷰 전환
- 가상 리모델링 loading 연출
- 고객 선택값을 요약하는 컨셉 공사 브리프 모달
- Pannellum cubemap 기반 거실·주방·안방·욕실 360° 이동
- VR 방 버튼과 scene hotspot
- 바닥·벽·주방 샘플 자재 선택과 Prototype 예상범위 갱신
- VR 선택의 localStorage 복원과 브리프 반영
- 견적 비교·시공사 연결의 향후 흐름을 설명하는 toast와 문구

## 6. 구현되지 않은 항목

- 실제 AI 이미지·취향 분석 API
- 실제 공사비 workbook 연동
- 실제 도면·치수·구조 기반 공간 모델
- 실제 3D 재질 즉시 교체
- 사용자 계정과 프로젝트 저장
- backend, database, 견적 API
- 시공사 네트워크, 견적 수신·비교, 계약·결제
- 보증, 보험, 에스크로, A/S 운영
- production build, deploy pipeline, monitoring
- 자동 unit/integration/E2E test와 CI

## 7. 현재 사용자 흐름

1. 취향 레퍼런스 또는 로컬 사진을 선택한다.
2. 단지·평형, 전체/부분 공사와 니즈를 선택한다.
3. 예산과 우선순위를 입력한다.
4. MUST/NICE/KEEP와 현장 특이사항을 선택한다.
5. 휴리스틱이 가능/조정/보류/현장검토 범위를 갱신한다.
6. 평형·스타일·예산 단계·공간별 준비 이미지를 탐색한다.
7. 선택값을 컨셉 브리프로 확인한다.
8. 선택적으로 샘플 360° VR에서 공간과 자재를 선택한다.
9. VR 조건을 브리프에 반영한다.
10. 실제로 연결되지 않은 견적 비교·시공사 연결의 향후 단계를 안내한다.

## 8. 위험 등록부

### CRITICAL

현재 정적 MVP의 작동이나 저장 데이터 안전을 즉시 파괴하는 CRITICAL 문제는 확인되지 않았다.

### HIGH

| ID | 위험 | 영향 | 현재 대응 |
| --- | --- | --- | --- |
| H-02 | UI, CSS, 데이터, 상태, VR, 브리프가 2,290행 단일 HTML에 결합 | 병렬 수정 충돌과 광범위 회귀 가능성 | HTML 독점 작성과 CTO 통합을 `AGENTS.md`에서 강제 |
| H-03 | 자동 test, build, CI가 없음 | 회귀를 사람과 브라우저 검증에 의존 | 정적 검사 + 핵심 수동 회귀 + 상태별 보고 |
| H-04 | 화면의 예상범위가 적산 결과가 아니라 입력 예산·고정 임계치·샘플 옵션의 재표현 | Prototype 표기를 제거하면 공식 견적으로 오해될 수 있음 | `Prototype 예상범위`, `샘플 데이터`, `현장 확인 전` 문구를 안전장치로 유지 |
| H-05 | `needs`, `tasteReasons`, `tasteConfirmed`와 직접 수정한 취향 문구가 결과·브리프 계산에 연결되지 않음 | 입력이 반영된 것처럼 보이나 실제로는 일부가 무시됨 | 후속 기능에서 데이터 계약과 수용 기준을 먼저 정의. 현재는 자동 분석으로 과장 금지 |
| H-06 | 정적 배포 경계가 없고 루트에 대형 ZIP, workbook, 전략자료와 원본 자산이 있음 | workspace root를 공개하면 내부 자료 노출과 과도한 배포 가능 | 제품 런타임 allowlist 또는 별도 publish directory가 필요 |

### MEDIUM

| ID | 위험 | 영향 | 현재 대응 |
| --- | --- | --- | --- |
| M-01 | workbook과 웹 계산이 분리되어 두 개의 source of truth가 존재 | 화면 결과와 향후 적산 결과가 다를 수 있음 | 현재는 `Prototype 예상범위`로만 표시. 연결 전에 데이터 계약 필요 |
| M-02 | 가격·노임·품셈 workbook의 일부 값과 매핑이 자체적으로 미검증 상태 | 공식 공사비로 오해하면 재무·신뢰 위험 | 실제값 승격 전 원문·범위·기준일 검증 필요 |
| M-03 | 초기 화면에서 관찰된 이미지 12개만 약 13.69MB이고 전체 자산이 큼 | 느린 모바일 회선에서 초기 표시와 전환이 지연될 수 있음 | 실제 성능 측정 후 압축, responsive source, lazy loading, cache 전략 검토 |
| M-04 | 단지 선택과 평형 이미지는 정적 샘플이며 실제 단지별 평면 연결이 아님 | 사용자가 실제 도면으로 오해할 수 있음 | 현재 샘플·실제 도면 아님 문구 유지. 권리·정확성 검증 전 승격 금지 |
| M-05 | 검색창 텍스트는 목록 항목을 클릭해야만 `state.complex`에 반영됨 | 사용자가 직접 쓴 단지와 브리프의 내부 단지가 달라질 수 있음 | 선택 확정 규칙과 validation을 후속 작업에서 정의 |
| M-06 | 자산의 전체 출처·사용권·파생 권한을 코드만으로 확정할 수 없음 | production 공개와 파생 사용의 법적 위험 | asset registry와 권리 검토 필요 |
| M-07 | localStorage payload에 schema version·만료·삭제 정책이 없음 | 구조 변경 후 stale 데이터, 공유기기 잔존 | 민감정보 금지, 향후 version·migration·clear 정책 필요 |
| M-08 | 브리프 modal이 초기 초점, 초점 trap, 닫은 뒤 초점 복귀를 제공하지 않음 | 키보드 사용자가 열린 modal을 벗어나 배경 UI로 이동 | 브라우저 QA에서 FAIL로 기록. 접근성 수정 후 재검증 필요 |
| M-09 | `innerHTML` 삽입 지점은 현재 하드코딩 데이터라 즉시 취약하지 않지만 향후 API 값에 그대로 쓰기 위험 | 외부 데이터 연결 시 XSS 가능성 | API 연동 전에 `textContent` 또는 명시적 escaping 계약 필요 |
| M-10 | vendored Pannellum의 업데이트·보안 점검 절차가 없음 | 오래된 dependency 위험을 놓칠 수 있음 | license는 보존. 전용 dependency review에서만 갱신 |
| M-11 | workbook 안에 10개 공종 estimator와 50개 공종 모델이 분리되어 있고 파일명 v0.3과 README v0.1이 불일치 | 적산 기준과 버전의 단일 진실 공급원이 불명확 | 실제 연결 전에 모델·버전·승격 기준 통합 필요 |
| M-12 | Git baseline은 로컬에만 있으며 remote·off-machine backup은 구성되지 않음 | 장치 장애 시 저장소와 대용량 자산을 함께 잃을 수 있음 | 원격 정책과 자산 저장 방식을 별도 승인 후 결정 |

### LOW

| ID | 위험 | 영향 | 현재 대응 |
| --- | --- | --- | --- |
| L-01 | 반복 이미지 업로드 때 이전 object URL을 revoke하지 않음 | 긴 세션에서 브라우저 메모리 증가 가능 | 업로드 기능 수정 시 회수 처리 검토 |
| L-02 | radiogroup 의미, listbox 키보드 탐색, tab 방향키, 작은 글자 등 추가 접근성 검증이 남음 | 키보드·스크린리더 사용성 저하 | Frontend 변경 시 접근성 회귀 항목 포함 |
| L-03 | Google Fonts 외부 요청 | offline/privacy 환경에서 폰트 요청 실패 가능 | 시스템 fallback 존재. 배포 정책에서 자체 호스팅 여부 검토 |
| L-04 | AppleDouble/`.DS_Store`, pyc, 작업 이미지와 ZIP이 혼재 | 탐색·배포·향후 Git 관리가 복잡 | 승인 없이 삭제하지 말고 Git/배포 정책에서 제외 |
| L-05 | 코드명 AETHER와 서비스명 집안/JIPAN이 혼재 | 운영·문서·파일 탐색의 혼동 | 기능 변경과 분리한 명명 정책 작업으로 처리 |
| L-06 | 화면의 단계 번호와 실제 DOM 순서가 일부 불일치 | 사용자와 개발자의 흐름 이해가 혼동될 수 있음 | Product/UX 수정 작업에서 별도로 정리 |

## 9. 기준선 검사 결과

### PASS

- HTML inline JavaScript와 `vendor/pannellum/pannellum.js` 문법 컴파일
- HTML ID 113개 중 중복 없음
- `getElementById` 참조 110개에 누락된 target 없음
- 앵커, `<label for>`, ARIA 참조 target 누락 없음
- 정적 `src`/`href` 로컬 참조 누락 없음
- 평형×스타일×예산×공간, 욕실 2, VR, vendor를 포함한 예상 runtime 자산 189개 누락 없음
- sidecar를 제외한 실제 이미지 256개 decode 검사 오류 없음
- VR 4개 panorama 모두 2:1이며 각 scene의 6개 face가 512×512 RGB
- `equirect_to_cubemap.py`를 import해 64×64 `uint8` face sampling 실행
- workbook 10개 sheet 읽기, formula 132개 cached error 없음
- localhost HTTP와 Chromium 기반 인앱 브라우저에서 1280×720 데스크톱, 390×844 모바일 초기 화면의 가로 넘침·표시 이미지 오류 없음
- 단지 검색, 평형 변경, 전체/부분공사, 예산 300만원·5억원 경계, 우선순위·현장조건, 취향 분석 데모
- 2D/아이소메트릭 전환, 109.11㎡·욕실2·딥 모던·프리미엄 복합 시안, loading 데모
- 공사 브리프 데이터 연동과 실제 전송 없이 종료되는 견적 비교 경계
- Pannellum 초기화, 방 버튼·hotspot 장면 이동, VR 자재 합계·예상범위, VR→브리프 연결
- 모바일 VR 349×464 canvas와 단일열 레이아웃
- 위 브라우저 상호작용 후 console warning/error 0건
- 현재 제품 핵심 파일의 SHA-256 기록

### WARNING

- Git baseline은 있으나 remote, 자동 test, build, CI, production deployment 설정은 없다.
- workbook 검사 결과는 저장된 cached value 기준이며 Excel 재계산·공식 원문 검증이 아니다.
- 자산 권리와 production 배포 범위는 코드만으로 확정할 수 없다.
- 초기 화면에서 관찰된 이미지 12개가 약 13.69MB다. 느린 모바일 네트워크 성능은 측정하지 않았다.
- VR scene·자재만 localStorage에 남고 나머지 입력은 새로고침 때 초기화되어 서로 다른 세션의 조건이 섞일 수 있다.

### FAIL

- 브리프 modal을 열어도 초점이 호출 버튼에 남고, Tab을 누르면 modal 내부가 아니라 배경의 VR 버튼으로 이동한다. 초기 초점, focus trap, 닫은 뒤 focus 복귀가 없다.

### NOT TESTED

- 실제 사용자 이미지의 파일 선택·drag and drop
- Safari, Firefox와 실제 iOS/Android 기기
- screen reader, touch gesture와 전체 키보드 접근성
- `file://` 직접 실행
- network 차단·느린 네트워크에서 Google Fonts 동작
- production hosting, security headers, cache 정책
- 실제 AI, backend, database, 시공사, 견적, 결제·계약 통합: 구현되어 있지 않음
- Excel desktop에서 workbook 전체 재계산과 공식 원문 대조

## 10. 제품 핵심 파일 hash

기능 미변경 기준을 확인하기 위해 작업 시작 시 기록한 SHA-256이다.

| 파일 | SHA-256 |
| --- | --- |
| `AETHER_SPACE_Interior_Simulator.html` | `2EA9B9FE0F190C0472A96A4EA01D8F6F3022EC9B9E96E35D280706AD30CEB312` |
| `data/AETHER_COST_DB_v0.3.xlsx` | `6D9F79B0325DBF0025159136479289177020A94A60930E5E80146ED25D9FB6E9` |
| `tools/equirect_to_cubemap.py` | `C9AD124C85A6FD4D51E72E0BF22E9E8C4909FC23095371C80A76E7CA07ECD215` |
| `assets/vr/pangyo9/README.md` | `F7BE5828EDEC3D26DBCDDA1D6C2879988B62C51DE228D2E410349366C181626D` |

## 11. 기준선 갱신 방법

제품 변경 후 다음만 갱신한다.

1. 바뀐 architecture, 사용자 흐름과 구현 범위
2. 새로 생기거나 해소된 위험
3. 실제 실행한 QA 결과와 NOT TESTED 범위
4. 제품 핵심 파일 hash

문서 갱신을 기능 완료의 대체물로 사용하지 않는다. QA FAIL이 있으면 기준선에 기록하고 담당 구현으로 되돌린다.
