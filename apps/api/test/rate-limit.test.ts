import "./setup";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { call, INTERNAL, startApi, stopApi } from "./helpers";

const message = { name: "Visitor", email: "visitor@test.local", subject: "general", message: "Hello there, a question.", locale: "en" };
const contact = (ip: string, headers: Record<string, string> = INTERNAL) => call("/contact", { method: "POST", headers: { ...headers, "X-Client-IP": ip }, body: message });

describe("public form rate limits", () => {
  before(startApi);
  after(stopApi);

  test("a visitor gets five contact messages per ten minutes, then 429", async () => {
    for (let i = 0; i < 5; i += 1) assert.equal((await contact("203.0.113.7")).status, 201);
    const blocked = await contact("203.0.113.7");
    assert.equal(blocked.status, 429);
  });

  test("other visitors are not affected", async () => {
    assert.equal((await contact("203.0.113.8")).status, 201);
  });

  test("the forwarded address is ignored without the internal key", async () => {
    assert.equal((await contact("198.51.100.1", {})).status, 403);
  });
});
