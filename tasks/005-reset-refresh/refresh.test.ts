import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { observe, type Controller } from "@src/content/observe";

const start = Date.parse("2027-01-09T16:08:00Z");
const exact = (seconds: string) => `Resets at 2027-01-09T16:08:${seconds}Z`;
const card = (text: string) => `<section data-testid="codex-usage-card"><p>${text}</p></section>`;
const read = () => Array.from(document.querySelectorAll("[data-wr-distance]"), el => el.textContent);
const reached = "Reset time reached";
const left = "< 1 min left";
let controller: Controller | undefined;

function mount(...notices: string[]) {
  document.body.innerHTML = notices.map(card).join("");
  controller = observe("UTC");
  return controller;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(start);
});

afterEach(() => {
  controller?.stop();
  controller = undefined;
  document.body.replaceChildren();
  vi.useRealTimers();
});

test("T01", () => {
  mount(exact("07"));
  const original = document.querySelector("p")!;
  const clock = document.querySelector("[data-wr-time]")!.textContent;
  vi.advanceTimersByTime(6999);
  expect(read()).toEqual([left]);
  vi.advanceTimersByTime(1);
  expect(read()).toEqual([reached]);
  expect(original.isConnected).toBe(true);
  expect(original.textContent).toBe(exact("07"));
  expect(document.querySelector("[data-wr-time]")!.textContent).toBe(clock);
});

test("T02", () => {
  const api = mount("额度将于 2027-01-10T00:08:19+08:00 重置");
  vi.advanceTimersByTime(8300);
  api.setZone("Asia/Shanghai");
  expect(document.querySelector("[data-wr-time]")?.textContent).toContain("00:08");
  expect(read()).toEqual(["还剩不到 1 分钟"]);
  vi.advanceTimersByTime(10700);
  expect(read()).toEqual(["已到重置时刻"]);
});

test("T03", () => {
  mount(exact("44"), exact("13"), exact("13"));
  expect(vi.getTimerCount()).toBe(1);
  vi.advanceTimersByTime(13000);
  expect(read()).toEqual([left, reached, reached]);
  expect(vi.getTimerCount()).toBe(1);
  vi.advanceTimersByTime(31000);
  expect(read()[0]).toBe(reached);
  vi.advanceTimersByTime(16000);
  expect(read()).toEqual(["< 1 min ago", "< 1 min ago", "< 1 min ago"]);
  expect(vi.getTimerCount()).toBe(1);
});

test("T04", async () => {
  mount(exact("50"));
  vi.advanceTimersByTime(3200);
  document.querySelector("p")!.textContent = exact("11");
  await vi.advanceTimersByTimeAsync(7799);
  expect(read()).toEqual([left]);
  await vi.advanceTimersByTimeAsync(1);
  expect(read()).toEqual([reached]);
  expect(vi.getTimerCount()).toBe(1);
});

test("T05", () => {
  vi.setSystemTime(start + 9000);
  mount("Resets in 1m", "Resets at 2027-01-09T16:09:12Z");
  vi.advanceTimersByTime(59999);
  expect(read()).toEqual([left, left]);
  vi.advanceTimersByTime(1);
  expect(document.querySelector('[data-status="pending"]')?.textContent).toBe("Awaiting confirmation");
  expect(read()).toEqual([left]);
  vi.advanceTimersByTime(3000);
  expect(read()).toEqual([reached]);
});

test("T06", () => {
  mount("Resets at 2027-01-09T16:10:00Z", "Resets at 2027-01-09T16:07:58Z");
  expect(vi.getTimerCount()).toBe(1);
  vi.advanceTimersToNextTimer();
  expect(Date.now()).toBe(start + 60000);
  expect(read()).toEqual(["≈ 1m left", "≈ 1m ago"]);
  vi.advanceTimersToNextTimer();
  expect(Date.now()).toBe(start + 120000);
  expect(read()[0]).toBe(reached);
});

test("T07", () => {
  mount(exact("23"));
  const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(vi.getTimerCount()).toBe(0);
  vi.advanceTimersByTime(24000);
  visibility.mockReturnValue("visible");
  hidden.mockReturnValue(false);
  document.dispatchEvent(new Event("visibilitychange"));
  expect(read()).toEqual(["< 1 min ago"]);
  expect(vi.getTimerCount()).toBe(1);
});

test("T08", async () => {
  document.body.innerHTML = `<article data-message-author-role="user">${card(exact("01"))}</article>` +
    card(exact("12"));
  controller = observe("UTC");
  expect(read()).toEqual([left]);
  expect(document.querySelector("article [data-whenreset]")).toBeNull();
  document.querySelector("body > section")!.remove();
  await vi.advanceTimersByTimeAsync(0);
  expect(vi.getTimerCount()).toBe(0);
  document.body.insertAdjacentHTML("beforeend", card(exact("31")));
  await vi.advanceTimersByTimeAsync(0);
  expect(read()).toEqual([left]);
  controller.stop();
  controller = undefined;
  expect(vi.getTimerCount()).toBe(0);
  expect(document.querySelector("[data-whenreset]")).toBeNull();
});
