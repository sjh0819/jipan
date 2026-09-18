import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../..");

const paths = {
  projectSchema: path.join(root, "schemas/jipan-project-spec.v0.1.schema.json"),
  requestSchema: path.join(root, "schemas/jipan-quote-request.v0.1.schema.json"),
  quoteSchema: path.join(root, "schemas/jipan-contractor-quote.v0.1.schema.json"),
  project: path.join(here, "fixtures/valid/project-spec.json"),
  request: path.join(here, "fixtures/valid/quote-request.json"),
  quote: path.join(here, "fixtures/valid/contractor-quote.json"),
  invalid: path.join(here, "fixtures/invalid"),
  mapping: path.join(root, "data/mappings/aether-cost-db-v0.3.mapping.json"),
  workbook: path.join(root, "data/AETHER_COST_DB_v0.3.xlsx")
};

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, "utf8"));
}

const [projectSchema, requestSchema, quoteSchema, baseProject, baseRequest, baseQuote, mapping] =
  await Promise.all([
    readJson(paths.projectSchema),
    readJson(paths.requestSchema),
    readJson(paths.quoteSchema),
    readJson(paths.project),
    readJson(paths.request),
    readJson(paths.quote),
    readJson(paths.mapping)
  ]);

const schemaByTarget = {
  projectSpec: projectSchema,
  quoteRequest: requestSchema,
  contractorQuote: quoteSchema
};

const baseByTarget = {
  projectSpec: baseProject,
  quoteRequest: baseRequest,
  contractorQuote: baseQuote
};

function clone(value) {
  return structuredClone(value);
}

function issue(code, at, message) {
  return { code, path: at, message };
}

function jsonEqual(left, right) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

function calculateProjectSpecHash(project) {
  const hashPayload = clone(project);
  delete hashPayload.specHash;
  if (hashPayload.approval) delete hashPayload.approval.approvedSpecHash;
  return `sha256:${createHash("sha256").update(canonicalJson(hashPayload)).digest("hex")}`;
}

function typeMatches(value, expected) {
  if (expected === "null") return value === null;
  if (expected === "array") return Array.isArray(value);
  if (expected === "object") return value !== null && typeof value === "object" && !Array.isArray(value);
  if (expected === "integer") return Number.isInteger(value);
  if (expected === "number") return typeof value === "number" && Number.isFinite(value);
  return typeof value === expected;
}

function resolveLocalRef(rootSchema, ref) {
  assert.ok(ref.startsWith("#/"), `외부 $ref는 v0.1 검증기에서 지원하지 않습니다: ${ref}`);
  return ref
    .slice(2)
    .split("/")
    .map((part) => part.replaceAll("~1", "/").replaceAll("~0", "~"))
    .reduce((node, key) => node[key], rootSchema);
}

/**
 * v0.1 schema에서 실제 사용한 keyword만 검사하는 의존성 없는 검증기다.
 * JSON Schema 전체 구현이 아니며 production에서는 draft 2020-12 호환 validator로 교체한다.
 */
function validateSchema(instance, schema, rootSchema = schema, at = "$") {
  const errors = [];
  if (schema.$ref) return validateSchema(instance, resolveLocalRef(rootSchema, schema.$ref), rootSchema, at);

  if (schema.oneOf) {
    const branches = schema.oneOf.map((branch) => validateSchema(instance, branch, rootSchema, at));
    const matched = branches.filter((branchErrors) => branchErrors.length === 0).length;
    if (matched !== 1) {
      errors.push(issue("SCHEMA_ONE_OF", at, `oneOf 일치 개수는 1이어야 하나 ${matched}개입니다.`));
      if (matched === 0) errors.push(...branches.flat());
      return errors;
    }
  }

  if (schema.anyOf) {
    const branches = schema.anyOf.map((branch) => validateSchema(instance, branch, rootSchema, at));
    if (!branches.some((branchErrors) => branchErrors.length === 0)) {
      errors.push(issue("SCHEMA_ANY_OF", at, "anyOf 조건을 만족하는 분기가 없습니다."));
      errors.push(...branches.flat());
      return errors;
    }
  }

  if (schema.allOf) {
    for (const branch of schema.allOf) errors.push(...validateSchema(instance, branch, rootSchema, at));
  }

  if (schema.if) {
    const conditionMatched = validateSchema(instance, schema.if, rootSchema, at).length === 0;
    if (conditionMatched && schema.then) errors.push(...validateSchema(instance, schema.then, rootSchema, at));
    if (!conditionMatched && schema.else) errors.push(...validateSchema(instance, schema.else, rootSchema, at));
  }

  if (schema.type) {
    const expectedTypes = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!expectedTypes.some((expected) => typeMatches(instance, expected))) {
      errors.push(issue("SCHEMA_TYPE", at, `허용 타입: ${expectedTypes.join(", ")}`));
      return errors;
    }
  }

  if (Object.hasOwn(schema, "const") && !jsonEqual(instance, schema.const)) {
    errors.push(issue("SCHEMA_CONST", at, `값은 ${JSON.stringify(schema.const)}이어야 합니다.`));
  }
  if (schema.enum && !schema.enum.some((value) => jsonEqual(instance, value))) {
    errors.push(issue("SCHEMA_ENUM", at, `허용 값: ${schema.enum.join(", ")}`));
  }

  if (typeof instance === "string") {
    if (schema.minLength !== undefined && instance.length < schema.minLength) {
      errors.push(issue("SCHEMA_MIN_LENGTH", at, `최소 길이는 ${schema.minLength}입니다.`));
    }
    if (schema.pattern && !new RegExp(schema.pattern).test(instance)) {
      errors.push(issue("SCHEMA_PATTERN", at, `패턴 ${schema.pattern}과 일치하지 않습니다.`));
    }
    if (schema.format === "date-time" && Number.isNaN(Date.parse(instance))) {
      errors.push(issue("SCHEMA_FORMAT", at, "유효한 date-time이 아닙니다."));
    }
    if (schema.format === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(instance)) {
      errors.push(issue("SCHEMA_FORMAT", at, "유효한 YYYY-MM-DD 날짜가 아닙니다."));
    }
  }

  if (typeof instance === "number" && Number.isFinite(instance)) {
    if (schema.minimum !== undefined && instance < schema.minimum) {
      errors.push(issue("SCHEMA_MINIMUM", at, `${schema.minimum} 이상이어야 합니다.`));
    }
    if (schema.exclusiveMinimum !== undefined && instance <= schema.exclusiveMinimum) {
      errors.push(issue("SCHEMA_EXCLUSIVE_MINIMUM", at, `${schema.exclusiveMinimum}보다 커야 합니다.`));
    }
    if (schema.maximum !== undefined && instance > schema.maximum) {
      errors.push(issue("SCHEMA_MAXIMUM", at, `${schema.maximum} 이하여야 합니다.`));
    }
  }

  if (Array.isArray(instance)) {
    if (schema.minItems !== undefined && instance.length < schema.minItems) {
      errors.push(issue("SCHEMA_MIN_ITEMS", at, `최소 항목 수는 ${schema.minItems}입니다.`));
    }
    if (schema.uniqueItems) {
      const unique = new Set(instance.map((value) => JSON.stringify(value)));
      if (unique.size !== instance.length) errors.push(issue("SCHEMA_UNIQUE_ITEMS", at, "중복 항목이 있습니다."));
    }
    if (schema.items) {
      instance.forEach((value, index) => {
        errors.push(...validateSchema(value, schema.items, rootSchema, `${at}[${index}]`));
      });
    }
  }

  if (instance !== null && typeof instance === "object" && !Array.isArray(instance)) {
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(instance, key)) errors.push(issue("SCHEMA_REQUIRED", `${at}.${key}`, "필수 필드가 없습니다."));
    }
    for (const [key, value] of Object.entries(instance)) {
      if (schema.properties?.[key]) {
        errors.push(...validateSchema(value, schema.properties[key], rootSchema, `${at}.${key}`));
      } else if (schema.additionalProperties === false) {
        errors.push(issue("SCHEMA_ADDITIONAL_PROPERTY", `${at}.${key}`, "허용되지 않은 필드입니다."));
      }
    }
  }

  return errors;
}

function findDuplicates(values) {
  const seen = new Set();
  const duplicate = new Set();
  for (const value of values) seen.has(value) ? duplicate.add(value) : seen.add(value);
  return [...duplicate];
}

function validateProjectBusiness(project) {
  const errors = [];
  const calculatedHash = calculateProjectSpecHash(project);
  if (project.specHash !== calculatedHash) {
    errors.push(issue("SPEC_HASH_CONTENT_MISMATCH", "$.specHash", `계산값 ${calculatedHash}`));
  }
  const lineIds = project.lineItems?.map((item) => item.lineItemId) ?? [];
  const selectionIds = project.vrSelections?.map((item) => item.selectionId) ?? [];
  for (const id of findDuplicates(lineIds)) errors.push(issue("DUPLICATE_LINE_ITEM_ID", "$.lineItems", id));
  for (const id of findDuplicates(selectionIds)) errors.push(issue("DUPLICATE_VR_SELECTION_ID", "$.vrSelections", id));

  const selected = new Set(project.scope?.selectedSpaceIds ?? []);
  for (const id of project.scope?.excludedSpaceIds ?? []) {
    if (selected.has(id)) errors.push(issue("SCOPE_SELECTED_EXCLUDED_OVERLAP", "$.scope", id));
  }

  for (const [index, item] of (project.lineItems ?? []).entries()) {
    if (item.quantity?.status === "TO_VERIFY" && item.quantity.value !== null) {
      errors.push(issue("QUANTITY_TO_VERIFY_VALUE", `$.lineItems[${index}].quantity.value`, "TO_VERIFY 수량은 null이어야 합니다."));
    }
    if (item.quantity?.status === "VERIFIED" && !(item.quantity.value > 0)) {
      errors.push(issue("QUANTITY_VERIFIED_VALUE", `$.lineItems[${index}].quantity.value`, "VERIFIED 수량은 0보다 커야 합니다."));
    }
    const included = new Set(item.includedWorkIds ?? []);
    for (const id of item.excludedWorkIds ?? []) {
      if (included.has(id)) errors.push(issue("INCLUDED_EXCLUDED_OVERLAP", `$.lineItems[${index}]`, id));
    }
    for (const selectionRef of item.selectionRefs ?? []) {
      if (!selectionIds.includes(selectionRef)) {
        errors.push(issue("UNKNOWN_SELECTION_REF", `$.lineItems[${index}].selectionRefs`, selectionRef));
      }
    }
  }

  for (const [index, selection] of (project.vrSelections ?? []).entries()) {
    for (const lineRef of selection.linkedLineItemIds ?? []) {
      if (!lineIds.includes(lineRef)) {
        errors.push(issue("UNKNOWN_VR_LINE_REF", `$.vrSelections[${index}].linkedLineItemIds`, lineRef));
      }
    }
  }

  if (project.estimate && project.estimate.lowAmount > project.estimate.highAmount) {
    errors.push(issue("ESTIMATE_RANGE_ORDER", "$.estimate", "lowAmount가 highAmount보다 큽니다."));
  }
  if (project.customerIntent?.budget?.classification !== "CUSTOMER_BUDGET") {
    errors.push(issue("CUSTOMER_BUDGET_CLASSIFICATION", "$.customerIntent.budget.classification", "고객 예산은 CUSTOMER_BUDGET이어야 합니다."));
  }
  if (project.approval?.status === "APPROVED") {
    if (project.approval.approvedSpecVersion !== project.specVersion) {
      errors.push(issue("APPROVAL_VERSION_MISMATCH", "$.approval.approvedSpecVersion", "승인 버전이 ProjectSpec과 다릅니다."));
    }
    if (project.approval.approvedSpecHash !== project.specHash) {
      errors.push(issue("APPROVAL_HASH_MISMATCH", "$.approval.approvedSpecHash", "승인 hash가 ProjectSpec과 다릅니다."));
    }
  }
  return errors;
}

function validateRequestBusiness(project, request) {
  const errors = [];
  if (request.projectId !== project.projectId) errors.push(issue("PROJECT_ID_MISMATCH", "$.projectId", "ProjectSpec과 다릅니다."));
  if (request.specRef?.specVersion !== project.specVersion) errors.push(issue("SPEC_VERSION_MISMATCH", "$.specRef.specVersion", "ProjectSpec과 다릅니다."));
  if (request.specRef?.specHash !== project.specHash) errors.push(issue("SPEC_HASH_MISMATCH", "$.specRef.specHash", "ProjectSpec과 다릅니다."));
  const projectLineIds = new Set(project.lineItems?.map((item) => item.lineItemId));
  const requestLineIds = request.requestedLineItems?.map((item) => item.lineItemId) ?? [];
  for (const id of findDuplicates(requestLineIds)) errors.push(issue("DUPLICATE_REQUEST_LINE_ID", "$.requestedLineItems", id));
  for (const [index, item] of (request.requestedLineItems ?? []).entries()) {
    if (!projectLineIds.has(item.lineItemId)) errors.push(issue("REQUEST_LINE_NOT_IN_SPEC", `$.requestedLineItems[${index}]`, item.lineItemId));
  }
  return errors;
}

function validateQuoteBusiness(request, quote) {
  const errors = [];
  if (quote.classification !== "CONTRACTOR_QUOTE") {
    errors.push(issue("CONTRACTOR_QUOTE_CLASSIFICATION", "$.classification", "Prototype 또는 Estimate를 시공사 견적으로 분류할 수 없습니다."));
  }
  if (quote.quoteRequestId !== request.quoteRequestId) errors.push(issue("QUOTE_REQUEST_ID_MISMATCH", "$.quoteRequestId", "QuoteRequest와 다릅니다."));
  if (quote.specVersion !== request.specRef?.specVersion) errors.push(issue("SPEC_VERSION_MISMATCH", "$.specVersion", "QuoteRequest와 다릅니다."));
  if (quote.specHash !== request.specRef?.specHash) errors.push(issue("SPEC_HASH_MISMATCH", "$.specHash", "QuoteRequest와 다릅니다."));
  if (quote.currency !== request.currency) errors.push(issue("QUOTE_CURRENCY_MISMATCH", "$.currency", "QuoteRequest와 다릅니다."));
  if (quote.vat?.treatment !== request.taxTreatment) errors.push(issue("QUOTE_TAX_TREATMENT_MISMATCH", "$.vat.treatment", "QuoteRequest와 다릅니다."));

  const requestedIds = new Set(request.requestedLineItems?.map((item) => item.lineItemId));
  const quotedIds = quote.lineItems?.map((item) => item.lineItemId) ?? [];
  for (const id of findDuplicates(quotedIds)) errors.push(issue("DUPLICATE_QUOTE_LINE_ID", "$.lineItems", id));
  for (const [index, item] of (quote.lineItems ?? []).entries()) {
    if (!requestedIds.has(item.lineItemId)) errors.push(issue("QUOTE_LINE_NOT_REQUESTED", `$.lineItems[${index}]`, item.lineItemId));
    const expectedSubtotal = item.materialCost + item.laborCost + item.expenseCost;
    if (Math.abs(item.subtotal - expectedSubtotal) > 1) {
      errors.push(issue("QUOTE_LINE_SUBTOTAL_MISMATCH", `$.lineItems[${index}].subtotal`, `예상 ${expectedSubtotal}`));
    }
  }
  for (const requested of request.requestedLineItems ?? []) {
    if (requested.pricingRequired && !quotedIds.includes(requested.lineItemId)) {
      errors.push(issue("QUOTE_REQUIRED_LINE_MISSING", "$.lineItems", requested.lineItemId));
    }
  }

  const subtotalSum = (quote.lineItems ?? []).reduce((sum, item) => sum + item.subtotal, 0);
  if (Math.abs(quote.preTaxTotal - subtotalSum) > 1) {
    errors.push(issue("QUOTE_PRETAX_TOTAL_MISMATCH", "$.preTaxTotal", `예상 ${subtotalSum}`));
  }
  const expectedVat = Math.round(quote.preTaxTotal * quote.vat.rate);
  if (Math.abs(quote.vat.amount - expectedVat) > 1) {
    errors.push(issue("QUOTE_VAT_MISMATCH", "$.vat.amount", `예상 ${expectedVat}`));
  }
  if (Math.abs(quote.total - (quote.preTaxTotal + quote.vat.amount)) > 1) {
    errors.push(issue("QUOTE_TOTAL_MISMATCH", "$.total", `예상 ${quote.preTaxTotal + quote.vat.amount}`));
  }
  const paymentPercent = (quote.paymentTerms ?? []).reduce((sum, term) => sum + term.percent, 0);
  if (Math.abs(paymentPercent - 100) > 0.0001) {
    errors.push(issue("PAYMENT_TERMS_PERCENT", "$.paymentTerms", `합계 ${paymentPercent}%`));
  }
  if (Date.parse(quote.schedule?.proposedStartDate) > Date.parse(quote.schedule?.proposedEndDate)) {
    errors.push(issue("QUOTE_SCHEDULE_ORDER", "$.schedule", "종료일이 시작일보다 빠릅니다."));
  }
  if (Date.parse(quote.validity?.validFrom) >= Date.parse(quote.validity?.validUntil)) {
    errors.push(issue("QUOTE_VALIDITY_ORDER", "$.validity", "validUntil은 validFrom보다 늦어야 합니다."));
  }
  return errors;
}

function validateAll(project, request, quote) {
  return [
    ...validateSchema(project, projectSchema),
    ...validateSchema(request, requestSchema),
    ...validateSchema(quote, quoteSchema),
    ...validateProjectBusiness(project),
    ...validateRequestBusiness(project, request),
    ...validateQuoteBusiness(request, quote)
  ];
}

function applyMutation(document, mutation) {
  const keys = mutation.path.split(".");
  const leaf = keys.pop();
  let cursor = document;
  for (const key of keys) cursor = cursor[Number.isInteger(Number(key)) && key !== "" ? Number(key) : key];
  if (mutation.operation === "delete") delete cursor[leaf];
  else if (mutation.operation === "set") cursor[leaf] = mutation.value;
  else throw new Error(`지원하지 않는 mutation: ${mutation.operation}`);
}

test("schema 파일은 draft 2020-12 메타데이터와 고정 schemaVersion을 가진다", () => {
  for (const schema of [projectSchema, requestSchema, quoteSchema]) {
    assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema");
    assert.equal(schema.type, "object");
    assert.equal(schema.additionalProperties, false);
    assert.ok(schema.properties?.schemaVersion?.const);
    assert.ok(Array.isArray(schema.required));
  }
});

test("정상 ProjectSpec / QuoteRequest / ContractorQuote가 schema와 계약 불변식을 통과한다", () => {
  assert.deepEqual(validateAll(baseProject, baseRequest, baseQuote), []);
});

test("stable ID와 lineItem ID가 중복되지 않고 모든 참조가 연결된다", () => {
  assert.deepEqual(findDuplicates(baseProject.lineItems.map((item) => item.lineItemId)), []);
  assert.deepEqual(findDuplicates(baseProject.vrSelections.map((item) => item.selectionId)), []);
  assert.deepEqual(findDuplicates(baseRequest.requestedLineItems.map((item) => item.lineItemId)), []);
  assert.deepEqual(findDuplicates(baseQuote.lineItems.map((item) => item.lineItemId)), []);
});

test("Workbook mapping은 baseline hash와 50개 catalog / 10개 legacy 항목을 보존한다", async () => {
  const expectedCatalogIds = [
    "DEM-01", "DEM-02", "DEM-03", "DEM-04", "DEM-05",
    "CAR-01", "CAR-02", "CAR-03", "CAR-04",
    "WAT-01", "WAT-02", "WAT-03",
    "PLS-01", "PLS-02",
    "TIL-01", "TIL-02", "TIL-03", "TIL-04", "TIL-05",
    "PNT-01", "PNT-02", "PNT-03",
    "WAL-01", "WAL-02",
    "FLR-01", "FLR-02",
    "FIL-01", "FIL-02", "FIL-03",
    "PLB-01", "PLB-02", "PLB-03",
    "SAN-01", "SAN-02", "SAN-03",
    "KIT-01", "KIT-02", "KIT-03", "KIT-04",
    "STO-01", "STO-02",
    "DOR-01", "DOR-02", "WIN-01",
    "ELE-01", "ELE-02", "LGT-01", "LGT-02", "HVAC-01", "CLN-01"
  ].sort();
  const expectedLegacyIds = ["D01", "C01", "W01", "P01", "T01", "F01", "I01", "P02", "PL01", "WD01"].sort();
  const workbookHash = createHash("sha256").update(await readFile(paths.workbook)).digest("hex").toUpperCase();
  assert.equal(workbookHash, mapping.sourceWorkbookSha256);
  assert.equal(mapping.catalogMappings.length, 50);
  assert.equal(mapping.legacyEstimatorMappings.length, 10);
  assert.deepEqual(findDuplicates(mapping.catalogMappings.map((item) => item.sourceWorkItemId)), []);
  assert.deepEqual(findDuplicates(mapping.catalogMappings.map((item) => item.canonicalWorkItemId)), []);
  assert.deepEqual(mapping.catalogMappings.map((item) => item.sourceWorkItemId).sort(), expectedCatalogIds);
  assert.deepEqual(mapping.legacyEstimatorMappings.map((item) => item.legacyWorkItemId).sort(), expectedLegacyIds);
  const allowedStatus = new Set(["MAPPED", "PARTIAL", "UNVERIFIED", "BLOCKED"]);
  assert.ok(mapping.catalogMappings.every((item) => allowedStatus.has(item.mappingStatus)));
  assert.ok(mapping.legacyEstimatorMappings.every((item) => allowedStatus.has(item.mappingStatus)));
  const catalogIds = new Set(mapping.catalogMappings.map((item) => item.sourceWorkItemId));
  for (const relation of mapping.legacyEstimatorMappings) {
    for (const candidate of relation.catalogCandidateIds) assert.ok(catalogIds.has(candidate), candidate);
  }
});

const invalidFiles = (await readdir(paths.invalid)).filter((name) => name.endsWith(".json")).sort();
for (const fileName of invalidFiles) {
  const invalidCase = await readJson(path.join(paths.invalid, fileName));
  test(`invalid fixture FAIL: ${invalidCase.caseId}`, () => {
    const project = clone(baseProject);
    const request = clone(baseRequest);
    const quote = clone(baseQuote);
    const targetDocument = { projectSpec: project, quoteRequest: request, contractorQuote: quote }[invalidCase.target];
    assert.ok(targetDocument, `알 수 없는 target: ${invalidCase.target}`);
    applyMutation(targetDocument, invalidCase.mutation);
    const errors = validateAll(project, request, quote);
    assert.ok(errors.length > 0, "invalid fixture가 예상과 달리 PASS했습니다.");
    assert.ok(
      errors.some((error) => error.code === invalidCase.expectedErrorCode),
      `기대 오류 ${invalidCase.expectedErrorCode} 없음. 실제: ${errors.map((error) => error.code).join(", ")}`
    );
  });
}
