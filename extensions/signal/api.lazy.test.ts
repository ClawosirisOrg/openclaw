import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("Signal public API lazy runtime boundaries", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.doUnmock("./src/monitor.js");
    vi.doUnmock("./src/probe.js");
    vi.resetModules();
  });

  it("keeps monitor and probe runtimes cold until their public methods are called", async () => {
    const monitorSignalProvider = vi.fn().mockResolvedValue(undefined);
    const evaluateMonitorRuntime = vi.fn(() => ({ monitorSignalProvider }));
    vi.doMock("./src/monitor.js", evaluateMonitorRuntime);

    const probeResult = { ok: true, elapsedMs: 3 };
    const probeSignal = vi.fn().mockResolvedValue(probeResult);
    const evaluateProbeRuntime = vi.fn(() => ({ probeSignal }));
    vi.doMock("./src/probe.js", evaluateProbeRuntime);

    const signalApi = await import("./api.js");
    expect(evaluateMonitorRuntime).not.toHaveBeenCalled();
    expect(evaluateProbeRuntime).not.toHaveBeenCalled();

    const monitorOptions = { accountId: "ops" };
    await expect(signalApi.monitorSignalProvider(monitorOptions)).resolves.toBeUndefined();
    expect(monitorSignalProvider).toHaveBeenCalledWith(monitorOptions);
    expect(evaluateMonitorRuntime).toHaveBeenCalledTimes(1);
    expect(evaluateProbeRuntime).not.toHaveBeenCalled();

    await expect(signalApi.probeSignal("http://127.0.0.1:8080", 1_000)).resolves.toBe(probeResult);
    expect(probeSignal).toHaveBeenCalledWith("http://127.0.0.1:8080", 1_000);
    expect(evaluateProbeRuntime).toHaveBeenCalledTimes(1);
  });
});
