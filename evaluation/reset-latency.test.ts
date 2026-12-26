// Post-hoc observation only. Keep separate from the eight scored cases.
import { afterEach, expect, test, vi } from "vitest";
import { observe, type Controller } from "@src/content/observe";

const start = Date.parse("2027-01-09T16:08:00Z");
let controller: Controller | undefined;

afterEach(() => {
  controller?.stop();
  controller = undefined;
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

test.each([0, 3, 250])("first callback delayed by %i ms", (lag) => {
  vi.useFakeTimers();
  vi.setSystemTime(start);
  const schedule = window.setTimeout.bind(window);
  let requested: number | undefined;
  // Delay just the first observer wake-up. Keep the target and system clock fixed.
  vi.spyOn(window, "setTimeout").mockImplementationOnce((fn, delay, ...args) => {
    requested = Number(delay);
    return schedule(fn, requested + lag, ...args);
  });
  document.body.innerHTML = '<section data-testid="codex-usage-card">' +
    '<p>Resets at 2027-01-09T16:08:07Z</p></section>';
  controller = observe("UTC");
  const label = () => document.querySelector("[data-wr-distance]")?.textContent;
  expect(requested).toBeDefined();
  expect(vi.getTimerCount()).toBe(1);
  vi.advanceTimersByTime(6999);
  const before = label();
  vi.advanceTimersByTime(1 + lag);
  const after = label();
  expect(Date.now()).toBe(start + 7000 + lag);
  vi.advanceTimersByTime(53000);
  const minute = label();
  const fields = [before, after, minute];
  for (const value of fields) expect(value).toBeTruthy();
  console.log("RESET_OBSERVATION " + JSON.stringify({lag, requested, before, after, minute}));
});
