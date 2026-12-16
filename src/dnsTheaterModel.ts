export type DnsActor =
  | "url"
  | "a"
  | "b"
  | "resolver"
  | "root"
  | "tld"
  | "auth"
  | "cache"
  | "web";
export type DnsFlight = {
  from: DnsActor;
  to: DnsActor;
  start: number;
  end: number;
  label: string;
  kind: "query" | "guide" | "answer" | "local" | "web";
};
const flight = (
  from: DnsActor,
  to: DnsActor,
  start: number,
  end: number,
  label: string,
  kind: DnsFlight["kind"],
): DnsFlight => ({ from, to, start, end, label, kind });
export const dnsFlights: DnsFlight[][] = [
  [flight("url", "a", 0.08, 0.65, "www.example.com", "local")],
  [flight("a", "resolver", 0.07, 0.63, "请替我查到答案", "query")],
  [
    flight("resolver", "root", 0.04, 0.39, "查 www.example.com", "query"),
    flight("root", "resolver", 0.53, 0.93, "去找 .com", "guide"),
  ],
  [
    flight("resolver", "tld", 0.04, 0.39, "查 www.example.com", "query"),
    flight("tld", "resolver", 0.53, 0.93, "去找 example.com 权威", "guide"),
  ],
  [
    flight("resolver", "auth", 0.04, 0.39, "查 www.example.com", "query"),
    flight("auth", "resolver", 0.53, 0.93, "A = 192.0.2.80", "answer"),
  ],
  [
    flight("resolver", "cache", 0.02, 0.17, "存入答案 · 30 秒", "local"),
    flight("resolver", "a", 0.23, 0.47, "192.0.2.80", "answer"),
    flight("a", "web", 0.55, 0.73, "按 IP 访问", "web"),
    flight("web", "a", 0.79, 0.97, "网页内容", "web"),
  ],
  [
    flight("b", "resolver", 0.31, 0.56, "同一个名字", "query"),
    flight("resolver", "b", 0.64, 0.94, ".80 · 剩余 20 秒", "answer"),
  ],
  [],
  [
    flight("b", "resolver", 0.28, 0.4, "再问这个名字", "query"),
    flight("resolver", "auth", 0.44, 0.61, "有效指引直达权威", "query"),
    flight("auth", "resolver", 0.66, 0.83, "A = 192.0.2.81", "answer"),
    flight("resolver", "b", 0.87, 0.99, ".81 · TTL 30 秒", "answer"),
  ],
];
export function dnsTheaterFrame(index: number, progress: number) {
  const p = Math.max(0, Math.min(1, progress));
  const completed = (step: number, at = 1) =>
    index > step || (index === step && p >= at);
  const elapsed =
    index < 6
      ? 0
      : index === 6
        ? Math.min(10, (10 * p) / 0.27)
        : index === 7
          ? 10
          : 10 + Math.min(21, (21 * p) / 0.25);
  const fresh = completed(8, 0.83),
    expired = index === 8 && elapsed >= 30 && !fresh;
  const stored = completed(5, 0.17);
  const ttl = fresh ? 30 : stored ? Math.max(0, 30 - elapsed) : null;
  const cacheIp = fresh ? "192.0.2.81" : stored ? "192.0.2.80" : "";
  const authIp = completed(7, 0.55) ? "192.0.2.81" : "192.0.2.80";
  const aIp = completed(5, 0.47) ? "192.0.2.80" : "";
  const bIp =
    (index === 6 && p >= 0.94) || index === 7 || (index === 8 && elapsed < 30)
      ? "192.0.2.80"
      : index === 8 && p >= 0.99
        ? "192.0.2.81"
        : "";
  return {
    p,
    elapsed,
    ttl,
    cacheIp,
    expired,
    fresh,
    authIp,
    aIp,
    bIp,
    rootHint: completed(1, 0.83),
    comGuide: completed(2, 0.93),
    authGuide: completed(3, 0.93),
    answerArrived: completed(4, 0.93),
    webReady: completed(5, 0.97),
    flights: dnsFlights[index] ?? [],
    activeFlight: (dnsFlights[index] ?? []).find(
      (f) => p >= f.start && p < f.end,
    ),
  };
}
