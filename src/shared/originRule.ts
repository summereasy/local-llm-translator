export const ORIGIN_MODIFIER_RULE_ID = 1;

/**
 * 从配置的 baseUrl 提取标准 origin (仅接受 http/https)。
 * 例如 "http://localhost:8080/v1" -> "http://localhost:8080"。
 */
export function parseTargetOrigin(baseUrl: string): string | null {
  const trimmed = baseUrl.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * 为当前配置的后端生成单条动态 DNR 规则:
 * - 通过 initiatorDomains 仅匹配本扩展自身发起的请求,绝不影响普通网页。
 * - 通过 `|<origin>/` 精确锚定协议、主机与端口边界,避免 `:1234` 误伤 `:12345`。
 * - 将 origin 头设为目标后端自身的 origin,适配任意端口与主机名。
 */
export function buildOriginModifierRule(
  baseUrl: string,
  extensionId: string
): chrome.declarativeNetRequest.Rule | null {
  const origin = parseTargetOrigin(baseUrl);
  const trimmedExtensionId = extensionId.trim();
  if (!origin || !trimmedExtensionId) {
    return null;
  }

  return {
    id: ORIGIN_MODIFIER_RULE_ID,
    priority: 1,
    action: {
      type: "modifyHeaders" as chrome.declarativeNetRequest.RuleActionType,
      requestHeaders: [
        {
          header: "origin",
          operation: "set" as chrome.declarativeNetRequest.HeaderOperation,
          value: origin
        }
      ]
    },
    condition: {
      urlFilter: `|${origin}/`,
      initiatorDomains: [trimmedExtensionId],
      resourceTypes: ["xmlhttprequest" as chrome.declarativeNetRequest.ResourceType]
    }
  };
}
