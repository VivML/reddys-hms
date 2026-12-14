import React, { useState } from "react";
import { day, type Row } from "../shared";
export function Harbor() {
  return (
    <svg className="harbor" viewBox="0 0 640 200" aria-hidden="true">
      <defs>
        <linearGradient id="glass" x2="0.3" y2="1">
          <stop stopColor="#fff" />
          <stop offset="1" stopColor="#b1defc" />
        </linearGradient>
        <linearGradient id="sea" x2="1" y2=".4">
          <stop stopColor="#86d5ff" stopOpacity="0" />
          <stop offset="1" stopColor="#67b7fe" />
        </linearGradient>
        <pattern
          id="panes"
          width="16"
          height="19"
          patternUnits="userSpaceOnUse"
        >
          <rect width="10" height="13" rx="2" fill="#6aa5ed" />
          <path d="M0 11L10 1V6L3 13H0" fill="#b5e4ff" />
        </pattern>
      </defs>
      <circle cx="465" cy="112" r="100" fill="#fff" opacity=".34" />
      <circle cx="465" cy="112" r="83" fill="#fff" opacity=".52" />
      <g fill="#fff" opacity=".88" className="cloud">
        <path d="M155 56q3-11 19-10a16 16 0 0131-3q20-4 25 13Z" />
        <path d="M484 41q4-9 15-8q14-24 29 0q12-2 17 8z" />
      </g>
      <path fill="url(#sea)" d="M0 178Q175 158 236 135T640 84V200H0Z" />
      <path fill="url(#sea)" d="M0 190L640 128V200H0Z" />
      <g stroke="#fff" opacity=".8" strokeWidth="2" strokeLinecap="round">
        <path d="M102 188h70m85-18h40m-98 19h32m290-7h50m15-19h48m-315 32h65m82-10h28" />
      </g>
      <g className="boat">
        <path d="M176 148h42l-9 8h-24z" fill="#3261b5" />
        <path d="M199 115v31h-20z" fill="white" />
        <path d="M202 121v25h13z" fill="#ff9d6e" />
      </g>
      <g fill="none" stroke="#517bc8" strokeWidth="2" strokeLinecap="round">
        <path d="M270 38q6-2 9 4q3-7 10-7M305 24q5 0 7 4q3-6 9-6M571 66q5 0 7 4q3-6 9-6" />
      </g>
      <path
        d="M234 164Q290 123 403 136T573 148L537 171 309 180Z"
        fill="#6aacce"
      />
      <path
        d="M234 164Q290 119 403 131T573 148L537 164 309 173Z"
        fill="#b7efdd"
      />
      {[
        [278, 94, 112, 62],
        [420, 78, 98, 76],
        [335, 42, 113, 118],
      ].map(([x, y, w, height]) => (
        <g key={x}>
          <rect
            x={x + 15}
            y={y + 5}
            width={w + 7}
            height={height - 5}
            rx="3"
            fill="#477bc8"
          />
          <rect
            x={x}
            y={y}
            width={w}
            height={height}
            rx="3"
            fill="url(#glass)"
          />
          <rect
            x={x + 8}
            y={y + 13}
            width={w - 16}
            height={height - 18}
            fill="url(#panes)"
          />
          <path
            d={"M" + (x - 3) + " " + y + "h" + (w + 6)}
            stroke="#fff"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </g>
      ))}
      <rect x="370" y="24" width="43" height="42" rx="10" fill="#3665e0" />
      <path stroke="white" strokeWidth="8" d="M391 32v26m-13-13h26" />
      <rect x="367" y="125" width="48" height="35" fill="#315c9d" />
      <path d="M391 128v33" stroke="#b9efff" strokeWidth="3" />
      <rect x="354" y="119" width="74" height="10" rx="3" fill="white" />
      {[
        [265, 151],
        [306, 162],
        [323, 159],
        [477, 159],
        [537, 146],
        [553, 143],
      ].map(([x, y], i) => (
        <g key={x}>
          <ellipse
            cx={x}
            cy={y - 21}
            rx={i % 2 ? 10 : 13}
            ry={i % 2 ? 17 : 25}
            fill={i % 2 ? "#26aca4" : "#138f98"}
          />
          <path
            stroke="#135e78"
            strokeWidth="2"
            d={"M" + x + " " + y + "v-23l5 -6"}
          />
        </g>
      ))}
    </svg>
  );
}
export function Trend({ rows, branch }: { rows: Row[]; branch: string }) {
  const [span, set] = useState(7),
    [hover, focus] = useState<number>();
  const data = Array.from({ length: span }, (_, i) => {
    const d = Date.now() - (span - 1 - i) * 86400000;
    return {
      date: new Date(d + 19800000).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }),
      n: rows.filter(
        (x) => x.branch === branch && day(Date.parse(x.created)) === day(d),
      ).length,
    };
  });
  const max = Math.max(4, Math.ceil(Math.max(...data.map((x) => x.n)) / 4) * 4);
  const points = data.map(({ n }, i) => [
    32 + (i * 504) / (span - 1),
    146 - (n * 130) / max,
  ]);
  const path = points
    .map(([x, y], i) => {
      if (!i) return "M" + x + " " + y;
      const [px, py] = points[i - 1],
        m = (px + x) / 2;
      return "C" + m + " " + py + " " + m + " " + y + " " + x + " " + y;
    })
    .join(" ");
  return (
    <section className="trend">
      <div className="bar">
        <h3>Patient registrations</h3>
        <div className="push" />
        <select
          value={span}
          aria-label="Registration period"
          onChange={(e) => {
            set(+e.target.value);
            focus(undefined);
          }}
        >
          <option value="7">Last 7 days</option>
          <option value="14">Last 14 days</option>
        </select>
      </div>
      <p>
        {hover == null
          ? data.reduce((s, x) => s + x.n, 0) + " new patients · " + branch
          : data[hover].date + " · " + data[hover].n + " new patients"}
      </p>
      <svg
        viewBox="0 0 558 175"
        role="img"
        aria-label={data.map((x) => x.date + " " + x.n).join(", ")}
        onMouseLeave={() => focus(undefined)}
      >
        <defs>
          <linearGradient id="fill" x2="0" y2="1">
            <stop stopColor="#4476ff" stopOpacity=".33" />
            <stop offset="1" stopColor="#448aff" stopOpacity=".01" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <text x="0" y={20 + i * 32.5}>
              {((4 - i) * max) / 4}
            </text>
            <path
              d={"M32 " + (16 + i * 32.5) + "h504"}
              stroke="#e1e9f5"
              strokeDasharray="4 4"
            />
          </g>
        ))}
        <path d={path + "L536 146H32Z"} fill="url(#fill)" />
        <path
          className="draw"
          d={path}
          fill="none"
          stroke="#386bf3"
          strokeWidth="3"
        />
        {points.map(([x, y], i) => (
          <g key={i} onMouseEnter={() => focus(i)}>
            {hover === i && (
              <path
                d={"M" + x + " 16V146"}
                stroke="#7ba2ff"
                strokeDasharray="3 3"
              />
            )}
            <circle
              cx={x}
              cy={y}
              r={hover === i ? 6 : 3.5}
              fill="white"
              stroke="#326aff"
              strokeWidth="2"
            />
            {(span === 7 || i % 2 === 1) && (
              <text x={x} y="170" textAnchor="middle">
                {data[i].date}
              </text>
            )}
            <rect
              x={x - 252 / (span - 1)}
              y="5"
              width={504 / (span - 1)}
              height="157"
              fill="transparent"
            />
          </g>
        ))}
      </svg>
    </section>
  );
}
export function Census({ beds, go }: { beds: Row[]; go: (s: string) => void }) {
  const ready = beds.filter((x) => x.status === "Available").length,
    clean = beds.filter((x) => x.status === "Cleaning").length,
    used = beds.length - ready - clean;
  const a = (100 * used) / (beds.length || 1),
    b = (100 * ready) / (beds.length || 1);
  return (
    <section className="census">
      <div className="bar">
        <h3>Bed occupancy</h3>
        <div className="push" />
        <button className="link" onClick={() => go("Admissions")}>
          Bed board ↗
        </button>
      </div>
      <div className="capacity">
        <div
          className="ring"
          style={{
            background:
              "conic-gradient(#436bf5 " +
              a +
              "%,#32c4ac " +
              a +
              "% " +
              (a + b) +
              "%,#ffe0a5 0)",
          }}
        >
          <div>
            <b>{Math.round(a)}%</b>
            <small>Occupied</small>
          </div>
        </div>
        <div>
          {[
            ["Occupied", used],
            ["Available", ready],
            ["Cleaning", clean],
          ].map(([label, n]) => (
            <p key={label}>
              <i />
              {label}
              <b>{n}</b>
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
