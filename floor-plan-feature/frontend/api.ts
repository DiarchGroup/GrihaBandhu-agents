export type Unit = "ft" | "m";
export type Facing = "north" | "south" | "east" | "west";
export type KitchenStyle = "open" | "separate";

export interface FloorPlanRequest {
  plotWidth: number;
  plotDepth: number;
  unit: Unit;
  facing: Facing;
  floors: number;
  bedrooms: number;
  bathrooms: number;
  kitchenStyle: KitchenStyle;
  extras: string[];
  notes: string;
}

export interface GenerateResponse {
  imageBase64: string;
  generationId: string;
  prompt: string;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error((data as { error?: string }).error ?? "Something went wrong. Please try again.");
  }
  return data as T;
}

export function generateFloorPlan(request: FloorPlanRequest): Promise<GenerateResponse> {
  return post<GenerateResponse>("/api/floor-plan/generate", request);
}
