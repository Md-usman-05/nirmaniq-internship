export interface KpiMetric {
  label: string;
  value: string;
  delta: string;
}

export interface TowerSummary {
  id: string;
  name: string;
  status: "On Track" | "At Risk";
  floorsCompleted: number;
  totalFloors: number;
  progress: number;
  leadEngineer: string;
}

export interface InspectionRow {
  id: string;
  tower: string;
  floor: string;
  inspector: string;
  status: "Approved" | "Pending" | "Flagged";
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Zone 1: Fast query (800ms)
export async function getProjectKpis(): Promise<KpiMetric[]> {
  await wait(800);
  return [
    { label: "Active Towers", value: "12", delta: "+2 this quarter" },
    { label: "Floors Completed", value: "148", delta: "+14 vs last week" },
    { label: "Open Safety Flags", value: "3", delta: "-4 since Monday" },
  ];
}

// Zone 2: Medium query (1600ms)
export async function getTowerSummaries(): Promise<TowerSummary[]> {
  await wait(1600);
  return [
    {
      id: "t1",
      name: "Tower Alpha",
      status: "On Track",
      floorsCompleted: 18,
      totalFloors: 25,
      progress: 72,
      leadEngineer: "A. Sharma",
    },
    {
      id: "t2",
      name: "Tower Beta",
      status: "At Risk",
      floorsCompleted: 9,
      totalFloors: 20,
      progress: 45,
      leadEngineer: "R. Nair",
    },
  ];
}

// Zone 3: Slowest query (2400ms)
export async function getRecentInspections(): Promise<InspectionRow[]> {
  await wait(2400);
  return [
    { id: "INS-401", tower: "Tower Alpha", floor: "Floor 18", inspector: "K. Rao", status: "Approved" },
    { id: "INS-402", tower: "Tower Beta", floor: "Floor 9", inspector: "M. Patel", status: "Flagged" },
    { id: "INS-403", tower: "Tower Alpha", floor: "Floor 17", inspector: "S. Verma", status: "Approved" },
    { id: "INS-404", tower: "Tower Beta", floor: "Floor 8", inspector: "K. Rao", status: "Pending" },
  ];
}