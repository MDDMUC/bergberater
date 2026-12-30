"use client";

import { useId } from "react";

const PATHS: Record<string, string> = {
  house: '<path d="M3 10 12 3l9 7v11h-6v-7H9v7H3z"/>',
  chart: '<path d="M3 21V10m6 11V5m6 16V13m6 8V3"/>',
  activity: '<path d="M2 12h5l3-7 4 14 3-7h5"/>',
  trophy: '<path d="M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4m-5 4v5m-5 1h10"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m9 2 6 0 1 4 4 1 2 5-3 3 1 4-5 3-3-3-3 3-5-3 1-4-3-3 2-5 4-1z"/>',
  bike: '<circle cx="5" cy="17" r="4"/><circle cx="19" cy="17" r="4"/><path d="m5 17 5-9 5 9H5m10 0 4-10h-4M7 8h5"/>',
  ebike: '<circle cx="5" cy="17" r="4"/><circle cx="19" cy="17" r="4"/><path d="M5 17l5-9 5 9m2-10h3m-7-5-3 6h4l-3 5"/>',
  ski: '<path d="m2 17 6-7 4 4 4-10 6 13M6 22l13-8M2 20l5-3"/><path d="m14 8 2 2 2-2"/>',
  skiTour: '<path d="M2 19 9 8l4 5 4-9 5 15zM9 8l2 5m6-9 2 6M4 23l10-6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 2v6m8-6v6M7 14h2m3 0h2m3 0h1M7 17h2m3 0h2"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  up: '<path d="m5 15 7-7 7 7"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  refresh: '<path d="M20 8A8 8 0 0 0 5 5L2 8m0-5v5h5m-3 8a8 8 0 0 0 15 3l3-3m0 5v-5h-5"/>',
  ascent: '<path d="m3 18 7-8 4 4 7-10m-7 0h7v7"/>',
  descent: '<path d="m3 5 7 8 4-4 7 10m-7 0h7v-7"/>',
  play: '<path d="m8 4 13 8L8 20z"/>',
  pause: '<path d="M8 4v16m8-16v16"/>',
  flame: '<path d="M12 22c-5 0-8-4-7-8 1-4 4-6 7-11 0 5 6 6 6 12 0 4-2 7-6 7zM12 22c-2-2-3-4 0-7 3 3 3 5 0 7z"/>',
};

export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: PATHS[name] || PATHS.activity }}
    />
  );
}

function metal(type: string) {
  if (type === "2nd") return ["#F1F3F5", "#B4BCC6", "#929BA5"];
  if (type === "3rd") return ["#F4C6A2", "#C88956", "#AB7045"];
  return ["#FFE39A", "#E9AB32", "#C58D27"];
}

export function Badge({ type, size = 48 }: { type: string; size?: number }) {
  const id = `metal${useId().replace(/:/g, "")}`;
  const colors = metal(type);
  const label = type === "2nd" ? "2" : type === "3rd" ? "3" : type === "PB" ? "PB" : "PR";
  return (
    <svg className="badge" width={size} height={size} viewBox="0 0 80 88" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor={colors[0]} />
          <stop offset="100%" stopColor={colors[1]} />
        </linearGradient>
      </defs>
      {type === "QOM" || type === "KOM" ? (
        <>
          <path d="M9 28 26 42 40 18 54 42 71 28 63 67H17Z" fill={`url(#${id})`} stroke={colors[2]} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M18 62H62" stroke="#FFE7AA" strokeWidth="2" />
          <rect x="17" y="70" width="46" height="5" rx="1" fill={colors[2]} />
          <text x="40" y="56" textAnchor="middle" fontSize="13" fontWeight="800" fill="#53402E">{type}</text>
        </>
      ) : type === "Ziel" ? (
        <>
          <circle cx="40" cy="44" r="31" fill="#F9E4E6" stroke="#D54855" strokeWidth="1.5" />
          <path d="M40 32C17 16 13 49 40 64C67 49 63 16 40 32Z" fill="#D54855" />
          <path d="M40 33 28 22 38 24 43 15 49 25 54 23 48 34Z" fill="#65866A" />
          <g fill="#F9D7AC">
            <ellipse cx="32" cy="40" rx="1.6" ry="2.6" />
            <ellipse cx="47" cy="40" rx="1.6" ry="2.6" />
            <ellipse cx="40" cy="52" rx="1.6" ry="2.6" />
          </g>
        </>
      ) : type === "Serie" || type === "LL" ? (
        <>
          <circle cx="40" cy="44" r="30" fill={type === "Serie" ? "#F9E4E6" : "#E3EEE4"} stroke={type === "Serie" ? "#D54855" : "#65866A"} strokeWidth="1.5" />
          <g transform="translate(20 24) scale(1.7)" fill="none" stroke={type === "Serie" ? "#D54855" : "#65866A"} strokeWidth="1.8">
            {type === "Serie" ? (
              <path d="M12 22c-5 0-8-4-7-8 1-4 4-6 7-11 0 5 6 6 6 12 0 4-2 7-6 7zM12 22c-2-2-3-4 0-7 3 3 3 5 0 7z" />
            ) : (
              <path d="M5 7l7-4 7 4v10l-7 4-7-4zM8 12h8" />
            )}
          </g>
        </>
      ) : (
        <>
          <path d="M19 4H35L48 34H32Z" fill={colors[2]} />
          <path d="M45 4H61L48 34H32Z" fill={colors[1]} />
          <circle cx="40" cy="54" r="27" fill={`url(#${id})`} stroke={colors[2]} strokeWidth="1.5" />
          <circle cx="40" cy="54" r="22" fill="none" stroke={colors[2]} strokeWidth=".8" />
          <path d="M20 45A22 22 0 0 1 59 42" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1.5" />
          <text x="40" y="62" textAnchor="middle" fontSize="24" fontWeight="800" fill="#53402E">{label}</text>
          <path d="M35 33Q32 26 40 30Q48 26 45 33L40 36Z" fill="#487A43" />
        </>
      )}
    </svg>
  );
}
