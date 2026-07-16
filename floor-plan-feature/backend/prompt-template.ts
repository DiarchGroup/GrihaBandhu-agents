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
  notes?: string;
}

export const NOTES_MAX_LENGTH = 300;

export function buildPrompt(input: FloorPlanRequest): string {
  const {
    plotWidth,
    plotDepth,
    unit,
    facing,
    floors,
    bedrooms,
    bathrooms,
    kitchenStyle,
    extras,
    notes,
  } = input;

  const extrasLine = extras && extras.length ? `Also include: ${extras.join(", ")}.` : "";
  const notesLine = notes ? `Additional preferences: ${notes.slice(0, NOTES_MAX_LENGTH)}` : "";

  // Drop the extras/notes bullets when the customer left them blank, rather than
  // sending the model a bare "- ".
  const prompt = `
A clean 2D architectural floor plan drawing, viewed strictly top-down (orthographic projection, no perspective, no isometric angle).

STYLE — enforce strictly:
- Black line-work on a white background.
- Exterior walls drawn as thick black lines with a diagonal hatch pattern between them (poché).
- Interior walls drawn as thin black lines.
- Doors shown as an opening in the wall with a thin quarter-circle arc indicating the swing direction.
- Windows shown as a break in the wall with a thin double parallel line.
- Furniture drawn as simple black line-art icons only, no color fill, no shading:
  beds shown as rectangles with a pillow rectangle,
  sofas as rectangles with cushion divisions,
  dining tables as a rectangle with chairs around it,
  kitchen counters as an L-shape or straight run with a sink circle and a stove square,
  toilets and basins as standard architectural symbols.
- Every room labeled with its name in plain sans-serif text and its dimensions in feet, e.g. "Bedroom 1  12' x 14'".
- A small north-arrow compass rose in one corner.
- A dimension line along the top and left showing overall plot dimensions.
- A title block along the bottom reading exactly: "Conceptual Plan — For visualization only".
- The overall look should read as a professional architect's black-ink drawing on white paper.

LAYOUT REQUIREMENTS:
- Plot size: ${plotWidth} ${unit} wide by ${plotDepth} ${unit} deep.
- Entry facing: ${facing}.
- Number of floors: ${floors} (draw only the ground floor).
- Bedrooms: ${bedrooms}.
- Bathrooms: ${bathrooms}.
- Kitchen: ${kitchenStyle === "open" ? "open kitchen connected to the dining/living area" : "separate enclosed kitchen"}.
- Include a living room and a main entry.
- ${extrasLine}
- ${notesLine}

DO NOT include:
- No photorealistic rendering. No watercolor. No 3D perspective or isometric view.
- No color fills, no gradients, no shadows, no textures other than the wall hatch.
- No people, no cars, no exterior landscaping or trees.
- No furniture rendered in perspective.
- No mirrored, upside-down, or rotated text.
`.trim();

  return prompt
    .split("\n")
    .filter((line) => line.trim() !== "-")
    .join("\n");
}
