import { useState, type FormEvent } from "react";
import {
  generateFloorPlan,
  type Facing,
  type FloorPlanRequest,
  type GenerateResponse,
  type KitchenStyle,
  type Unit,
} from "./api.ts";

const FACINGS: Facing[] = ["north", "south", "east", "west"];
const EXTRAS = [
  "dining area",
  "front porch",
  "study room",
  "pooja room",
  "utility room",
  "balcony",
];
const NOTES_MAX = 300;

const DEFAULT_FORM: FloorPlanRequest = {
  plotWidth: 30,
  plotDepth: 40,
  unit: "ft",
  facing: "east",
  floors: 1,
  bedrooms: 2,
  bathrooms: 1,
  kitchenStyle: "open",
  extras: [],
  notes: "",
};

type Status = "idle" | "loading" | "done" | "error";

export function FloorPlanPage() {
  const [form, setForm] = useState<FloorPlanRequest>(DEFAULT_FORM);
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<GenerateResponse | null>(null);
  const [error, setError] = useState("");

  function downloadPng(res: GenerateResponse) {
    const bytes = Uint8Array.from(atob(res.imageBase64), (char) => char.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `floor-plan-${res.generationId.slice(0, 8)}.png`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function update<K extends keyof FloorPlanRequest>(key: K, value: FloorPlanRequest[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleExtra(extra: string) {
    setForm((prev) => ({
      ...prev,
      extras: prev.extras.includes(extra)
        ? prev.extras.filter((e) => e !== extra)
        : [...prev.extras, extra],
    }));
  }

  async function generate() {
    setStatus("loading");
    setError("");
    try {
      // Phase 1 is ground floor only, regardless of what the form says.
      const response = await generateFloorPlan({ ...form, floors: 1 });
      setResult(response);
      setStatus("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void generate();
  }

  return (
    <div className="fp-page">
      <header className="fp-header">
        <h1>Design your floor plan</h1>
        <p>
          Tell us about your plot and we'll sketch a conceptual layout you can share with our design
          team.
        </p>
      </header>

      <div className="fp-layout">
        <form className="fp-panel fp-form" onSubmit={onSubmit}>
          <div className="fp-row">
            <label className="fp-field">
              <span>Plot width</span>
              <input
                type="number"
                min={15}
                max={100}
                value={form.plotWidth}
                onChange={(e) => update("plotWidth", Number(e.target.value))}
              />
            </label>
            <label className="fp-field">
              <span>Plot depth</span>
              <input
                type="number"
                min={15}
                max={100}
                value={form.plotDepth}
                onChange={(e) => update("plotDepth", Number(e.target.value))}
              />
            </label>
          </div>

          <fieldset className="fp-field">
            <legend>Unit</legend>
            <div className="fp-choices">
              {(["ft", "m"] as Unit[]).map((unit) => (
                <label key={unit} className="fp-radio">
                  <input
                    type="radio"
                    name="unit"
                    checked={form.unit === unit}
                    onChange={() => update("unit", unit)}
                  />
                  <span>{unit === "ft" ? "Feet" : "Metres"}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="fp-field">
            <span>Facing</span>
            <select
              value={form.facing}
              onChange={(e) => update("facing", e.target.value as Facing)}
            >
              {FACINGS.map((facing) => (
                <option key={facing} value={facing}>
                  {facing[0].toUpperCase() + facing.slice(1)}
                </option>
              ))}
            </select>
          </label>

          <fieldset className="fp-field">
            <legend>Floors</legend>
            <div className="fp-choices">
              <label className="fp-radio">
                <input type="radio" name="floors" checked readOnly />
                <span>1</span>
              </label>
              <label className="fp-radio fp-radio--disabled">
                <input type="radio" name="floors" disabled />
                <span>2</span>
                <em className="fp-soon">coming soon</em>
              </label>
            </div>
          </fieldset>

          <div className="fp-row">
            <Stepper
              label="Bedrooms"
              value={form.bedrooms}
              min={1}
              max={5}
              onChange={(v) => update("bedrooms", v)}
            />
            <Stepper
              label="Bathrooms"
              value={form.bathrooms}
              min={1}
              max={4}
              onChange={(v) => update("bathrooms", v)}
            />
          </div>

          <fieldset className="fp-field">
            <legend>Kitchen style</legend>
            <div className="fp-choices">
              {(["open", "separate"] as KitchenStyle[]).map((style) => (
                <label key={style} className="fp-radio">
                  <input
                    type="radio"
                    name="kitchen"
                    checked={form.kitchenStyle === style}
                    onChange={() => update("kitchenStyle", style)}
                  />
                  <span>{style === "open" ? "Open" : "Separate"}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="fp-field">
            <legend>Extras</legend>
            <div className="fp-extras">
              {EXTRAS.map((extra) => (
                <label key={extra} className="fp-check">
                  <input
                    type="checkbox"
                    checked={form.extras.includes(extra)}
                    onChange={() => toggleExtra(extra)}
                  />
                  <span>{extra}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="fp-field">
            <span>
              Additional notes
              <em className="fp-counter">
                {form.notes.length}/{NOTES_MAX}
              </em>
            </span>
            <textarea
              rows={3}
              maxLength={NOTES_MAX}
              value={form.notes}
              placeholder={'e.g. "master bedroom should be in the south-west corner"'}
              onChange={(e) => update("notes", e.target.value)}
            />
          </label>

          <button type="submit" className="fp-btn fp-btn--primary" disabled={status === "loading"}>
            {status === "loading" ? (
              <>
                <span className="fp-spinner" aria-hidden="true" />
                Generating your plan… this takes about 15–20 seconds
              </>
            ) : (
              "Generate Preview"
            )}
          </button>
        </form>

        <section className="fp-panel fp-preview">
          {status === "idle" && (
            <div className="fp-placeholder">
              <HouseIcon />
              <p>Fill in your requirements and click Generate.</p>
            </div>
          )}

          {status === "loading" && (
            <div className="fp-placeholder">
              <div className="fp-skeleton" />
              <p>Drawing your plan…</p>
            </div>
          )}

          {status === "error" && (
            <div className="fp-error">
              <h2>We couldn't generate your plan</h2>
              <p>{error}</p>
              <button type="button" className="fp-btn" onClick={() => void generate()}>
                Try again
              </button>
            </div>
          )}

          {status === "done" && result && (
            <div className="fp-result">
              <img
                src={`data:image/png;base64,${result.imageBase64}`}
                alt="Generated conceptual floor plan"
              />
              <button
                type="button"
                className="fp-btn fp-btn--primary"
                onClick={() => downloadPng(result)}
              >
                Download PNG
              </button>
              <p className="fp-disclaimer">
                Conceptual visualization only. Not for construction — final plans require licensed
                architectural review.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Stepper(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const { label, value, min, max, onChange } = props;
  return (
    <div className="fp-field">
      <span>{label}</span>
      <div className="fp-stepper">
        <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min}>
          −
        </button>
        <output>{value}</output>
        <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max}>
          +
        </button>
      </div>
    </div>
  );
}

function HouseIcon() {
  return (
    <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M10 21v-6h4v6" />
    </svg>
  );
}
