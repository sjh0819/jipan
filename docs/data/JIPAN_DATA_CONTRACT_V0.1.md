# JIPAN 거래 명세 및 동일조건 견적 데이터 계약 v0.1

## 이 계약이 필요한 이유

집안은 고객에게 예쁜 이미지만 보여주는 서비스가 아니다. 고객이 선택한 공사조건을 시공사가 가격을 쓸 수 있는 같은 형식으로 바꾸고, 조건 차이까지 비교할 수 있어야 한다.

이 문서는 그 과정에서 사용하는 세 가지 공식 데이터 문서를 정의한다.

1. `JipanProjectSpec`: 고객이 승인한 공사조건 원본
2. `QuoteRequest`: 특정 공사조건 버전에 고정한 견적 요청
3. `ContractorQuote`: 시공사가 그 요청에 제출한 항목별 견적

현재 MVP 화면과 Workbook을 이 계약에 바로 연결하지는 않는다. 이번 v0.1은 연결 전에 데이터의 의미와 검증 기준을 먼저 고정한 것이다.

## 전체 흐름

```text
고객 선택
  ↓
JipanProjectSpec
  ├─ 공사 브리프: 고객이 읽기 쉬운 표현
  └─ QuoteRequest: 같은 조건으로 가격을 요청하는 문서
       ↓
시공사 A ContractorQuote
시공사 B ContractorQuote
시공사 C ContractorQuote
       ↓
항목별 가격·제외·대체 자재·현장조건 비교
```

공사 브리프는 `JipanProjectSpec`을 읽기 쉽게 보여주는 결과물이다. 브리프 문구를 수정했다고 공사조건 원본이 바뀌어서는 안 된다. 공사조건을 바꾸려면 ProjectSpec의 새 버전을 만든다.

## 모든 문서가 지키는 원칙

### 1. 이름보다 ID로 비교한다

“거실 바닥” 같은 이름은 화면에 보여주기 위한 값이다. 실제 비교는 `lineItemId`, `spaceId`, `workCategoryId`, `workItemId`, `materialId` 같은 안정적인 ID로 한다.

이름이 조금 달라도 ID가 같으면 같은 조건이다. 이름이 같아도 ID가 다르면 같은 항목으로 자동 합치지 않는다.

### 2. 확인되지 않은 수량을 숫자로 만들지 않는다

실측 전 수량은 다음처럼 기록한다.

```json
{
  "status": "TO_VERIFY",
  "value": null,
  "unit": "M2",
  "basis": "SITE_MEASUREMENT",
  "sourceRef": null
}
```

`TO_VERIFY`인데 `value`에 임의 숫자를 넣으면 계약 검증에 실패한다. 수량을 확인한 뒤에만 `status`를 `VERIFIED`로 바꾸고 값과 근거를 기록한다.

### 3. 포함·제외·현장확인을 나눈다

“철거 포함, 폐기물 별도, 바닥상태에 따라 추가”처럼 한 문장으로 합치지 않는다.

- `includedWorkIds`: 기본 가격에 포함된 작업
- `excludedWorkIds`: 기본 가격에서 제외된 작업
- `siteVerificationRequired`: 현장 확인 필요 여부
- ContractorQuote의 `exceptions`, `exclusions`, `siteVerificationConditions`: 시공사가 선언한 차이와 조건

이 구조를 사용하면 시공사별 총액이 다른 이유를 항목 단위로 설명할 수 있다.

### 4. 브리프는 source of truth가 아니다

브리프, PDF, 화면 요약은 모두 ProjectSpec에서 생성한다. 같은 ProjectSpec 버전으로 같은 브리프를 다시 만들 수 있어야 한다.

### 5. 견적 요청은 버전과 hash에 고정한다

QuoteRequest는 반드시 `specVersion`과 `specHash`를 함께 참조한다. 시공사가 견적을 제출하는 동안 고객이 조건을 바꾸면 기존 요청을 조용히 덮어쓰지 않는다. 새 ProjectSpec 버전과 새 QuoteRequest를 만든다.

v0.1의 `specHash`는 ProjectSpec에서 `specHash`와 `approval.approvedSpecHash`를 제외한 데이터를 key 정렬 canonical JSON으로 만든 뒤 SHA-256으로 계산한다. 두 hash 필드를 제외하는 이유는 자기 자신의 hash를 계산에 넣는 순환을 피하기 위해서다. 실제 서비스 도입 전에는 RFC 8785 같은 공식 canonical JSON 방식을 확정해야 한다.

### 6. 금액의 책임을 구분한다

| 구분 | 데이터 분류 | 의미 | 사용하면 안 되는 표현 |
| --- | --- | --- | --- |
| 고객 예산 | `CUSTOMER_BUDGET` | 고객이 지출하고 싶은 금액 | 예상 견적, 공사비 |
| Prototype 샘플 | `PROTOTYPE_SAMPLE` | 화면 흐름과 선택 반영을 확인하는 샘플 | AI 견적, 실제 예상 공사비 |
| 집안 예상범위 | `JIPAN_ESTIMATE` | 검증된 수량·단가·가정으로 계산한 비구속 범위 | 시공사 견적, 확정 금액 |
| 시공사 제출 견적 | `CONTRACTOR_QUOTE` | 시공사가 특정 요청 버전에 제출한 견적 | 집안 예상범위, Prototype |

현재 MVP의 “입력 예산 + 샘플 옵션 조정 ±5%”는 `PROTOTYPE_SAMPLE`이다. `JIPAN_ESTIMATE`로 승격하려면 수량, 가격 출처, 기준일, 포함·제외, 현장 보정과 검증 기록이 필요하다.

## JipanProjectSpec

ProjectSpec은 고객 선택을 견적 가능한 공사조건으로 고정한 원본이다.

### 기본 식별과 버전

- `schemaVersion`: 데이터 구조 버전. v0.1은 `jipan.project-spec/0.1`
- `projectId`: 고객 프로젝트 ID
- `specVersion`: 공사조건 버전
- `specHash`: 해당 버전 내용의 SHA-256
- `status`: 작성 중, 견적 준비, 승인, 대체됨, 보관 상태

### 주택 정보 `home`

- 아파트 ID, 단지명, 주소, 세대 타입 ID
- 전용·공급 면적
- 실측 버전
- Prototype, 미검증, 부분검증, 검증완료 등 정확성 상태

단지명과 평형 문자열만으로 실제 주택 타입을 확정하지 않는다. `apartmentId`와 `unitTypeId`를 함께 사용한다.

### 고객 의도 `customerIntent`

- 스타일
- 해결하려는 니즈
- 고객 예산
- 우선순위
- 반드시 할 항목, 가능하면 할 항목, 유지할 항목

고객 예산의 `classification`은 항상 `CUSTOMER_BUDGET`이다.

### 공사 범위 `scope`

- 전체공사 또는 부분공사
- 선택 공간 ID
- 제외 공간 ID

같은 공간을 선택과 제외 양쪽에 동시에 넣을 수 없다.

### 공사 항목 `lineItems`

각 항목은 다음 내용을 가진다.

- 어느 공간의 어떤 공종인지
- 반드시 포함, 선택, 제외 중 어떤 요구인지
- 선택 자재, 자재 등급, 제품
- 옵션
- 수량, 단위, 산정 근거, 확인 상태
- 포함 작업과 제외 작업
- 현장확인 필요 여부
- 어떤 VR 선택에서 만들어졌는지

`lineItemId`는 한 ProjectSpec 안에서 중복될 수 없다.

### VR 선택 `vrSelections`

VR 장면, hotspot, 옵션, 자재 선택을 기록하고 영향을 받은 `lineItemId`와 연결한다. VR 선택 자체가 공사 항목은 아니다. 견적에 포함하려면 반드시 line item으로 변환되어야 한다.

### 예상범위 `estimate`

ProjectSpec의 estimate에는 `PROTOTYPE_SAMPLE` 또는 `JIPAN_ESTIMATE`만 들어갈 수 있다. `CUSTOMER_BUDGET`이나 `CONTRACTOR_QUOTE`를 넣을 수 없다.

### 승인과 변경 이력

승인 시각, 승인한 `specVersion`, 승인한 `specHash`, 이전 버전, 변경 이유를 기록한다. 승인 후 내용을 직접 바꾸지 않고 새 버전을 만든다.

## QuoteRequest

QuoteRequest는 여러 시공사에게 같은 조건을 전달하는 문서다.

필수 내용:

- 요청 ID와 프로젝트 ID
- 승인된 ProjectSpec의 schema 버전, `specVersion`, `specHash`, 승인 시각
- 견적을 받아야 하는 line item 목록
- 각 항목의 수량 사용 정책과 대체 자재 허용 정책
- 항목별 가격, 예외, 제외, 대체 자재, 현장확인 조건의 제출 의무
- VAT 표시 방식, 통화, 마감 시각
- 도면, 실측, 사진, 브리프 등 첨부자료와 파일 hash
- 요청 revision

QuoteRequest에 없는 line item을 ContractorQuote가 임의로 추가할 수 없다. 추가 작업을 제안하려면 먼저 예외 또는 별도 변경 요청 절차를 사용하고, 향후 계약 버전에서 정책을 확정한다.

## ContractorQuote

ContractorQuote는 시공사가 제출한 가격과 조건이다. 다음을 구조화한다.

- 시공사·견적·견적요청 ID
- 견적한 ProjectSpec의 `specVersion`과 `specHash`
- 항목별 수량과 단위
- 재료비, 노무비, 경비, 소계
- 대체 자재와 사유·가격 영향
- 예외와 제외 항목
- 현장에서 확인할 조건과 결과 처리 규칙
- VAT 방식·세율·금액
- 세전 합계와 최종 합계
- 시작·종료 일정과 공사기간
- 지급 조건
- 견적 유효기간
- 제출 시각과 revision

v0.1에서 항목별 비용은 VAT 전 금액으로 기록한다. `subtotal = materialCost + laborCost + expenseCost`, `preTaxTotal = 모든 subtotal의 합`, `total = preTaxTotal + VAT 금액`이어야 한다.

## Workbook 연결 초안

원본 `data/AETHER_COST_DB_v0.3.xlsx`는 수정하지 않았다. 연결 초안은 `data/mappings/aether-cost-db-v0.3.mapping.json`에 있다.

### 50개 catalog 항목

`Cost_Items_v02`의 50개 공종 ID를 `work-item:<원본 ID>` 형식의 canonical JIPAN ID와 연결했다. 원본 ID를 보존하여 의미가 검증되기 전 잘못 합치거나 이름을 바꾸는 위험을 줄였다.

상태 요약:

- `UNVERIFIED`: 45개
- `BLOCKED`: 5개
- `MAPPED`: 0개
- `PARTIAL`: 0개

50개 항목 모두 Workbook에서 품셈 검증상태가 `원문 매핑 필요`이다. 따라서 taxonomy 연결은 가능하지만 실제 단가나 품을 검증한 `MAPPED`로 표시하지 않았다.

차단 항목:

- `ELE-01`, `ELE-02`: 전기 직종 매핑 추가 필요
- `LGT-01`, `LGT-02`: 전기 관련 대표 직종 코드 필요
- `HVAC-01`: MVP 계산 제외, 별도 전문견적 권장

### 기존 10개 estimator 항목

`Work_Items`의 10개 항목과 50개 catalog의 후보 관계를 별도로 기록했다.

- 9개 관계는 하나의 legacy 항목이 여러 catalog 항목으로 분해되므로 `PARTIAL`
- `I01 실내 마감/수장`은 범위가 너무 넓어 `UNVERIFIED`

이는 계산식 연결이 아니라 후보 관계다. Work_Items의 품은 모두 `프로토타입 가정`, 재료비는 0, 재료비 상태는 `미입력`이다.

### 아직 검증되지 않은 데이터

- 품셈 원문 항목과 50개 공종의 정확한 대응
- 노임 보고서 원문 행과 직종 코드
- 자재 가격, 브랜드, 등급, 규격, 지역, 세금, 기준일과 유효기간
- 실측 수량과 도면·실측 버전
- 폐기물, 양중, 주차, 엘리베이터, 보양 등 현장 비용
- 전기 직종 코드와 HVAC 전문견적 경계
- 10개 estimator에서 50개 catalog로 계산을 이전하는 공식 규칙

이 항목이 검증되기 전에는 Workbook을 실제 고객 견적이나 공식 공사비 계산에 사용하지 않는다.

## 파일 구성

- `schemas/jipan-project-spec.v0.1.schema.json`
- `schemas/jipan-quote-request.v0.1.schema.json`
- `schemas/jipan-contractor-quote.v0.1.schema.json`
- `data/mappings/aether-cost-db-v0.3.mapping.json`
- `tests/contracts/fixtures/valid/`
- `tests/contracts/fixtures/invalid/`
- `tests/contracts/validate-contracts.mjs`

## 테스트와 다음 단계

다음 명령은 새 패키지 없이 Node.js 내장 기능으로 실행된다.

```powershell
node tests/contracts/validate-contracts.mjs
```

저장소 검증기는 v0.1 schema에서 실제 사용하는 JSON Schema keyword와 문서 사이의 핵심 업무 불변식을 검사한다. JSON Schema draft 2020-12 전체 엔진은 아니다. 실제 API나 CI를 도입할 때는 승인된 표준 validator로 교체하고 같은 fixture를 다시 실행한다.

Phase 2 전에 결정할 사항:

1. 공간·공종·자재·옵션 ID의 운영 주체와 변경 정책
2. ProjectSpec hash canonicalization 표준
3. 수량 단위와 반올림 규칙
4. Workbook 항목의 검증 책임자와 승격 절차
5. 시공사의 추가 공사 제안과 대체 자재 승인 절차
6. VAT 포함·별도 표시를 비교 화면에서 정규화하는 방식
