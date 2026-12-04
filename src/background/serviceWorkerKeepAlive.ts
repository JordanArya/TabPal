const KEEP_ALIVE_HEARTBEAT_INTERVAL_MS = 20_000;

let activeLeaseCount = 0;
let heartbeatTimerId: ReturnType<typeof setInterval> | null = null;

function sendServiceWorkerHeartbeat(): void {
  try {
    void chrome.runtime.getPlatformInfo().catch(() => {
      // Heartbeat failure is non-fatal; next interval will retry if leases remain.
    });
  } catch {
    // Ignore if runtime context is tearing down.
  }
}

function startHeartbeatIfNeeded(): void {
  if (heartbeatTimerId !== null) {
    return;
  }
  sendServiceWorkerHeartbeat();
  heartbeatTimerId = setInterval(
    sendServiceWorkerHeartbeat,
    KEEP_ALIVE_HEARTBEAT_INTERVAL_MS,
  );
}

function stopHeartbeatIfIdle(): void {
  if (activeLeaseCount > 0 || heartbeatTimerId === null) {
    return;
  }
  clearInterval(heartbeatTimerId);
  heartbeatTimerId = null;
}

export function acquireServiceWorkerKeepAlive(): () => void {
  activeLeaseCount += 1;
  startHeartbeatIfNeeded();

  let isReleased = false;
  return () => {
    if (isReleased) {
      return;
    }
    isReleased = true;
    activeLeaseCount = Math.max(0, activeLeaseCount - 1);
    stopHeartbeatIfIdle();
  };
}
