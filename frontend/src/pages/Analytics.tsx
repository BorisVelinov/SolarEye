import { SideBar } from "@/components/sideBar";
import { TopBar } from "@/components/topBar";
import { AlertTriangle, CircleCheck, Sun, Zap } from "lucide-react";
import { useMemo, useState } from "react";

type StoredArray = {
  id: number;
  name: string;
  data: string;
};

type StoredPanel = {
  id: number;
  peak: number;
  currentOutput: number;
  direction: string;
};

type Health = "healthy" | "warning" | "critical";

function getHealth(panel: StoredPanel): Health {
  const safePeak = Math.max(panel.peak, 1);
  const ratio = panel.currentOutput / safePeak;
  if (ratio < 0.25) return "critical";
  if (ratio < 0.5) return "warning";
  return "healthy";
}

function getIssueReason(panel: StoredPanel): string {
  const health = getHealth(panel);
  if (health === "healthy") {
    return "Output is within expected range for current orientation.";
  }
  if (health === "warning") {
    return "Likely partial shading, dirt buildup, or non-optimal angle.";
  }
  return "Severe underperformance. Check inverter, cables, and panel surface damage.";
}

function readMockArrays(): StoredArray[] {
  try {
    const raw = localStorage.getItem("mock_arrays");
    if (!raw) return [];
    return JSON.parse(raw) as StoredArray[];
  } catch {
    return [];
  }
}

function readPanelsFromArrays(arrays: StoredArray[]): Array<
  StoredPanel & { arrayName: string; arrayId: number }
> {
  const panels: Array<StoredPanel & { arrayName: string; arrayId: number }> = [];
  arrays.forEach((array) => {
    const parsed = array.data ? (JSON.parse(array.data) as StoredPanel[]) : [];
    parsed.forEach((panel) => {
      panels.push({ ...panel, arrayName: array.name, arrayId: array.id });
    });
  });
  return panels;
}

function Analytics() {
  const [isSideBarOpen, setSideBarOpen] = useState(true);

  const arrays = useMemo(() => readMockArrays(), []);
  const panels = useMemo(() => readPanelsFromArrays(arrays), [arrays]);

  const totalOutput = panels.reduce((sum, panel) => sum + panel.currentOutput, 0);
  const totalPeak = panels.reduce((sum, panel) => sum + panel.peak, 0);
  const healthy = panels.filter((p) => getHealth(p) === "healthy").length;
  const warning = panels.filter((p) => getHealth(p) === "warning").length;
  const critical = panels.filter((p) => getHealth(p) === "critical").length;

  const topIssues = panels
    .filter((p) => getHealth(p) !== "healthy")
    .sort((a, b) => a.currentOutput / Math.max(a.peak, 1) - b.currentOutput / Math.max(b.peak, 1))
    .slice(0, 8);

  return (
    <div className="h-screen flex flex-col md:flex-row w-full flex-1 mx-auto overflow-hidden">
      <SideBar isOpen={isSideBarOpen} setOpen={setSideBarOpen} />
      <div className="flex flex-1">
        <div className="px-2 pb-6 md:px-10 rounded-tl-2xl flex flex-col gap-4 flex-1 w-full h-full overflow-y-auto bg-gradient-to-b from-slate-50 via-emerald-50 to-amber-50">
          <TopBar />
          <section className="flex items-center justify-between rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3">
            <div>
              <h1 className="text-lg font-semibold text-slate-900">Analytics Overview</h1>
              <p className="text-sm text-slate-600">Inspect system health, then jump back to editing/viewing arrays.</p>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="rounded-xl bg-white/80 border border-emerald-200 p-4 shadow-sm">
              <div className="flex items-center justify-between text-emerald-700">
                <span className="text-sm font-medium">Live Output</span>
                <Zap className="h-4 w-4" />
              </div>
              <div className="text-2xl font-bold text-emerald-900 mt-2">{Math.round(totalOutput)} W</div>
            </div>
            <div className="rounded-xl bg-white/80 border border-blue-200 p-4 shadow-sm">
              <div className="flex items-center justify-between text-blue-700">
                <span className="text-sm font-medium">Installed Peak</span>
                <Sun className="h-4 w-4" />
              </div>
              <div className="text-2xl font-bold text-blue-900 mt-2">{Math.round(totalPeak)} W</div>
            </div>
            <div className="rounded-xl bg-white/80 border border-amber-200 p-4 shadow-sm">
              <div className="flex items-center justify-between text-amber-700">
                <span className="text-sm font-medium">Warnings</span>
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div className="text-2xl font-bold text-amber-900 mt-2">{warning}</div>
            </div>
            <div className="rounded-xl bg-white/80 border border-red-200 p-4 shadow-sm">
              <div className="flex items-center justify-between text-red-700">
                <span className="text-sm font-medium">Critical</span>
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div className="text-2xl font-bold text-red-900 mt-2">{critical}</div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white/85 shadow-sm p-4">
            <h2 className="text-lg font-semibold text-slate-900">System Health Overview</h2>
            <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3">
                <p className="text-sm text-emerald-800">Healthy Panels</p>
                <p className="text-2xl font-bold text-emerald-900">{healthy}</p>
              </div>
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-3">
                <p className="text-sm text-amber-800">Warning Panels</p>
                <p className="text-2xl font-bold text-amber-900">{warning}</p>
              </div>
              <div className="rounded-lg bg-red-50 border border-red-200 p-3">
                <p className="text-sm text-red-800">Critical Panels</p>
                <p className="text-2xl font-bold text-red-900">{critical}</p>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white/90 shadow-sm p-4 mb-6">
            <h2 className="text-lg font-semibold text-slate-900">Detailed Malfunction Insights</h2>
            {topIssues.length === 0 ? (
              <div className="mt-3 rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-emerald-900 flex items-center gap-2">
                <CircleCheck className="h-4 w-4" />
                All monitored panels are currently healthy.
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-3">
                {topIssues.map((panel) => {
                  const health = getHealth(panel);
                  const cardColor =
                    health === "critical"
                      ? "bg-red-50 border-red-200"
                      : "bg-amber-50 border-amber-200";
                  return (
                    <article key={`${panel.arrayId}-${panel.id}`} className={`rounded-lg border p-3 ${cardColor}`}>
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-slate-900">
                          {panel.arrayName} - Panel #{panel.id}
                        </h3>
                        <span className={`text-xs font-semibold uppercase ${health === "critical" ? "text-red-700" : "text-amber-700"}`}>
                          {health}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 mt-1">
                        Output: <strong>{Math.round(panel.currentOutput)}W</strong> / Peak:{" "}
                        <strong>{Math.round(panel.peak)}W</strong> ({panel.direction})
                      </p>
                      <p className="text-sm text-slate-700 mt-2">{getIssueReason(panel)}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export { Analytics };
