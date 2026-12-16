import test from "node:test";
import assert from "node:assert/strict";
import { dnsFlights, dnsTheaterFrame as frame } from "../src/dnsTheaterModel";

test("unified DNS keeps referrals separate from final address delivery", () => {
  for (const step of [2, 3]) {
    assert.deepEqual(
      dnsFlights[step].map((f) => f.kind),
      ["query", "guide"],
    );
    assert.equal(frame(step, 1).cacheIp, "");
    assert.equal(frame(step, 1).aIp, "");
  }
  assert.equal(frame(4, 0.929).answerArrived, false);
  assert.equal(frame(4, 0.93).answerArrived, true);
  assert.equal(frame(5, 0.169).cacheIp, "");
  assert.equal(frame(5, 0.17).cacheIp, "192.0.2.80");
  assert.equal(frame(5, 0.469).aIp, "");
  assert.equal(frame(5, 0.47).aIp, "192.0.2.80");
});
test("unified DNS second visitor uses remaining TTL without a refresh or upstream query", () => {
  assert.equal(frame(6, 0.27).elapsed, 10);
  assert.equal(frame(6, 1).ttl, 20);
  assert.deepEqual(
    dnsFlights[6].map((f) => [f.from, f.to]),
    [
      ["b", "resolver"],
      ["resolver", "b"],
    ],
  );
  assert.equal(frame(6, 0.939).bIp, "");
  assert.equal(frame(6, 0.94).bIp, "192.0.2.80");
});
test("unified DNS authority edit neither pushes data nor invalidates unexpired client answers", () => {
  assert.equal(frame(7, 0.549).authIp, "192.0.2.80");
  assert.equal(frame(7, 0.55).authIp, "192.0.2.81");
  assert.equal(frame(7, 1).cacheIp, "192.0.2.80");
  assert.equal(frame(7, 1).ttl, 20);
  assert.equal(dnsFlights[7].length, 0);
  assert.equal(frame(8, 0).bIp, "192.0.2.80");
  assert.ok(frame(8, 0.23).ttl! > 0);
  assert.equal(frame(8, 0.25).bIp, "");
});
test("unified DNS expiration rejects stale data and refreshes only on answer arrival", () => {
  const expired = frame(8, 0.25);
  assert.equal(expired.elapsed, 31);
  assert.equal(expired.ttl, 0);
  assert.equal(expired.expired, true);
  assert.equal(expired.authGuide, true);
  assert.deepEqual(
    dnsFlights[8]
      .filter((f) => f.from === "resolver" && f.kind === "query")
      .map((f) => f.to),
    ["auth"],
  );
  assert.equal(frame(8, 0.829).cacheIp, "192.0.2.80");
  assert.equal(frame(8, 0.83).cacheIp, "192.0.2.81");
  assert.equal(frame(8, 0.83).ttl, 30);
  assert.equal(frame(8, 0.83).bIp, "");
  assert.equal(frame(8, 0.99).bIp, "192.0.2.81");
});
test("unified DNS browser contacts the website only after receiving its DNS answer", () => {
  const answer = dnsFlights[5].find(
    (f) => f.to === "a" && f.kind === "answer",
  )!;
  const request = dnsFlights[5].find((f) => f.to === "web")!;
  const response = dnsFlights[5].find((f) => f.from === "web")!;
  assert.ok(answer.end < request.start && request.end < response.start);
  assert.equal(frame(5, 0.969).webReady, false);
  assert.equal(frame(5, 0.97).webReady, true);
});
