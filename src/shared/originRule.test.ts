import { describe, expect, test } from "bun:test";
import { buildOriginModifierRule, ORIGIN_MODIFIER_RULE_ID, parseTargetOrigin } from "./originRule";

describe("parseTargetOrigin", () => {
  test("extracts origin for custom ports and paths", () => {
    expect(parseTargetOrigin("http://127.0.0.1:12345/v1")).toBe("http://127.0.0.1:12345");
    expect(parseTargetOrigin("http://localhost:8080/v1")).toBe("http://localhost:8080");
    expect(parseTargetOrigin("https://llm.example.com/openai/v1")).toBe("https://llm.example.com");
  });

  test("rejects empty, malformed, or non-http URLs", () => {
    expect(parseTargetOrigin("")).toBeNull();
    expect(parseTargetOrigin("not-a-url")).toBeNull();
    expect(parseTargetOrigin("file:///tmp/model")).toBeNull();
    expect(parseTargetOrigin("chrome-extension://abcdef")).toBeNull();
  });
});

describe("buildOriginModifierRule", () => {
  test("scopes rule to extension initiator and anchored origin boundary", () => {
    const rule = buildOriginModifierRule("http://localhost:8080/v1", "ext-id-123");
    expect(rule).toEqual({
      id: ORIGIN_MODIFIER_RULE_ID,
      priority: 1,
      action: {
        type: "modifyHeaders" as chrome.declarativeNetRequest.RuleActionType,
        requestHeaders: [
          {
            header: "origin",
            operation: "set" as chrome.declarativeNetRequest.HeaderOperation,
            value: "http://localhost:8080"
          }
        ]
      },
      condition: {
        urlFilter: "|http://localhost:8080/",
        initiatorDomains: ["ext-id-123"],
        resourceTypes: ["xmlhttprequest" as chrome.declarativeNetRequest.ResourceType]
      }
    });
  });

  test("returns null when baseUrl or extensionId is invalid", () => {
    expect(buildOriginModifierRule("invalid", "ext-id-123")).toBeNull();
    expect(buildOriginModifierRule("http://localhost:8080/v1", "")).toBeNull();
  });
});
