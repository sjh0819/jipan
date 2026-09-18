# JIPAN 데이터 계약 테스트

실행 명령:

```powershell
node tests/contracts/validate-contracts.mjs
```

새 패키지를 설치하지 않는다. 검증기는 Node.js 내장 모듈만 사용한다.

검증 범위:

- 세 JSON Schema 파일과 정상 fixture의 JSON 구문
- 이번 v0.1 schema가 사용하는 `type`, `required`, `properties`, `additionalProperties`, `enum`, `const`, `pattern`, `oneOf`, `anyOf`, `allOf`, `if/then`, 배열·숫자 제약
- line item과 VR selection ID 중복
- ProjectSpec, QuoteRequest, ContractorQuote 사이의 `specVersion`과 `specHash`
- 견적 항목이 요청 항목에 포함되는지 여부
- 수량 상태, 항목별 소계, 세전 합계, VAT, 최종 합계, 결제 비율
- Workbook baseline SHA-256과 mapping 항목 수·ID·상태
- 사용자 요구의 8개 invalid fixture가 각각 기대 사유로 실패하는지 여부

이 스크립트는 JSON Schema draft 2020-12 전체 엔진이 아니다. 현재 v0.1 계약이 실제로 사용하는 keyword만 검사하는 저장소 내부 안전망이다. Production API나 CI에 데이터 계약을 연결할 때는 별도 승인을 거쳐 draft 2020-12 호환 validator를 사용해야 한다.
