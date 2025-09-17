// ExplanationCard.jsx
// Requires TailwindCSS + daisyUI in your project.

import React from "react";

/**
 * This component is defensive about the incoming shape.
 * It will try to extract word-weight pairs from:
 * - data.tokens / data.word_importance / data.explanations / data.pairs
 * - OR from enumerable properties that look like ['word', number]
 */
function extractPairs(data) {
  if (!data) return [];
  const candidateKeys = ["tokens", "word_importance", "explanations", "pairs", "contributions"];
  for (const k of candidateKeys) {
    if (Array.isArray(data[k]) && data[k].every(v => Array.isArray(v) && v.length === 2)) {
      return data[k];
    }
  }
  // Some backends return an Array with extra props (like your dump).
  if (Array.isArray(data) && data.every(v => Array.isArray(v) && v.length === 2)) {
    return data;
  }
  // Fallback: scan values on the object
  try {
    const vals = Object.values(data);
    const pairs = vals.filter(v =>
      Array.isArray(v) &&
      v.length === 2 &&
      typeof v[0] === "string" &&
      typeof v[1] === "number"
    );
    return pairs.length ? pairs : [];
  } catch {
    return [];
  }
}

function percentOfMaxAbs(value, maxAbs) {
  if (!maxAbs) return 0;
  return Math.min(100, Math.round(Math.abs(value) / maxAbs * 100));
}

export default function ExplanationCard({ data }) {
  const pairs = extractPairs(data);
  const maxAbs = pairs.reduce((m, [, w]) => Math.max(m, Math.abs(w)), 0);

  const label = data?.prediction?.label ?? "—";
  const confidence = typeof data?.prediction?.confidence === "number"
    ? (data.prediction.confidence * 100)
    : null;

  const labelBadge =
    label.toLowerCase() === "negative"
      ? "badge-error"
      : label.toLowerCase() === "positive"
      ? "badge-success"
      : "badge-ghost";

  return (
    <div className="card bg-base-100 shadow-xl">
      <div className="card-body gap-4">
        <div className="flex items-start justify-between gap-4">
          <h2 className="card-title">AI Explanation</h2>
          <div className={`badge ${labelBadge} badge-lg`}>{label}</div>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <p className="text-sm text-base-content/70">Original Text</p>
            <p className="text-base font-medium">{data?.original_text || data?.processed_text || "—"}</p>
          </div>

          <div className="flex items-center gap-4 justify-between md:justify-end">
            <div>
              <p className="text-sm text-base-content/70">Language</p>
              <p className="font-medium">{data?.language || "—"}</p>
            </div>

            <div className="text-center">
              <div
                className="radial-progress"
                style={{
                  // daisyUI radial-progress uses --value (0–100)
                  "--value": confidence ? Math.round(confidence) : 0,
                  "--size": "4rem",
                }}
                role="progressbar"
              >
                {confidence ? `${confidence.toFixed(1)}%` : "—"}
              </div>
              <p className="mt-1 text-xs text-base-content/70">Confidence</p>
            </div>
          </div>
        </div>

        <div className="divider">Word Contributions</div>

        {pairs.length === 0 ? (
          <div className="alert alert-warning">
            <span>No word-level contributions found.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table table-zebra">
              <thead>
                <tr>
                  <th className="w-1/4">Token</th>
                  <th className="w-1/4">Weight</th>
                  <th className="w-2/4">Impact</th>
                </tr>
              </thead>
              <tbody>
                {pairs.map(([token, weight], idx) => {
                  const isPositive = weight > 0;
                  const barPct = percentOfMaxAbs(weight, maxAbs);
                  const barColor = isPositive ? "bg-success" : "bg-error";
                  const badgeTone = isPositive ? "badge-success" : "badge-error";
                  return (
                    <tr key={`${token}-${idx}`}>
                      <td>
                        <div className={`badge ${badgeTone} badge-sm`}>
                          {token}
                        </div>
                      </td>
                      <td className="font-mono">{weight.toFixed(6)}</td>
                      <td>
                        <div className="w-full bg-base-300 rounded h-2">
                          <div
                            className={`h-2 rounded ${barColor}`}
                            style={{ width: `${barPct}%` }}
                            title={`${barPct}% of max | ${isPositive ? "↑ positive" : "↓ negative"}`}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3}>
                    <div className="flex items-center gap-4 text-sm text-base-content/60">
                      <span className="inline-flex items-center gap-2">
                        <span className="w-3 h-3 rounded bg-success" /> pushes Positive
                      </span>
                      <span className="inline-flex items-center gap-2">
                        <span className="w-3 h-3 rounded bg-error" /> pushes Negative
                      </span>
                      <span className="ml-auto">
                        Bars are normalized by |max weight| = <span className="font-mono">{maxAbs.toFixed(6)}</span>
                      </span>
                    </div>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
