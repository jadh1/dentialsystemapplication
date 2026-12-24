import React from "react";
import { View, Pressable } from "react-native";
import Svg, {
  Path,
  G,
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Ellipse,
  Circle,
} from "react-native-svg";
import { paths } from "./paths";

export function row(lower: boolean, child: boolean) {
  const offset = (lower ? 4 : 1) + (child ? 4 : 0);
  const n = child ? 5 : 8;
  return Array.from({ length: n * 2 }, (_, i) =>
    i < n ? offset * 10 + n - i : (offset + (lower ? -1 : 1)) * 10 + i - n + 1,
  );
}
export function shape(fdi: number) {
  const p = fdi % 10;
  return fdi > 50 && p > 3 ? p + 2 : p;
}
export type Finding = {
  surface: "M" | "D" | "O" | "V" | "L";
  status: "planned" | "performed" | "reversed";
  label: "filling" | "sealant";
};
export type Chart = Partial<Record<number, Finding>>;
export const samples: Chart[] = [
  {
    16: { surface: "O", status: "planned", label: "filling" },
    24: { surface: "D", status: "performed", label: "filling" },
    36: { surface: "O", status: "performed", label: "sealant" },
  },
  { 55: { surface: "O", status: "performed", label: "sealant" } },
];
export const color = (item?: Finding) =>
  item?.status === "planned"
    ? "#FFAD57"
    : item?.status === "performed"
      ? "#30DDC0"
      : "#B3BED0";
function Enamel() {
  return (
    <Defs>
      <RadialGradient id="ivory" cx="40%" cy="33%" r="70%">
        <Stop stopColor="#fff" />
        <Stop offset=".56" stopColor="#fdf7eb" />
        <Stop offset=".84" stopColor="#d4d9da" />
        <Stop offset="1" stopColor="#98aeba" />
      </RadialGradient>
      <LinearGradient id="bone">
        <Stop stopColor="#9daaae" />
        <Stop offset=".28" stopColor="#fff2dc" />
        <Stop offset=".74" stopColor="#dfd3bf" />
        <Stop offset="1" stopColor="#a89b8e" />
      </LinearGradient>
      <RadialGradient id="cusp" cx="38%" cy="25%" r="77%">
        <Stop stopColor="#fff" />
        <Stop offset=".8" stopColor="#ebe5db" />
        <Stop offset="1" stopColor="#c3bcb3" />
      </RadialGradient>
    </Defs>
  );
}
export function Profile({ id }: { id: number }) {
  const [box, crown, root] = paths[shape(id) - 1];
  const [, , w, h] = box.split(" ").map(Number);
  const q = Math.floor(id / 10);
  const flipX = [2, 3, 6, 7].includes(q),
    flipY = [3, 4, 7, 8].includes(q);
  return (
    <Svg width={74} height={114} viewBox={box}>
      <Enamel />
      <G
        transform={`translate(${flipX ? w : 0} ${flipY ? h : 0}) scale(${flipX ? -1 : 1} ${flipY ? -1 : 1})`}
      >
        <Path d={root} fill="url(#bone)" stroke="#aa9f91" strokeWidth=".45" />
        <Path d={crown} fill="url(#ivory)" stroke="#abbec6" strokeWidth=".55" />
      </G>
    </Svg>
  );
}
const contour = [
  "M-17 -5Q-17 -12 -10 -12L11 -12Q19 -11 17 -3Q15 9 3 11Q-12 13 -17 -5Z",
  "M-15 -4Q-16 -11 0 -15Q16 -10 15 -3Q14 12 0 16Q-16 11 -15 -4Z",
  "M-14 -11Q-11 -20 1 -19Q16 -17 15 -3L13 10Q10 19 -2 18Q-17 16 -14 -11Z",
  "M-19 -10Q-16 -22 -2 -18Q16 -22 19 -9Q23 1 17 13Q11 21 0 17Q-15 22 -18 11Q-22 1 -19 -10Z",
];
function Crown({ position }: { position: number }) {
  const kind = position < 3 ? 0 : position === 3 ? 1 : position < 6 ? 2 : 3;
  return (
    <G>
      <Path
        d={contour[kind]}
        fill="#021c32"
        opacity={0.55}
        transform="translate(0 3)"
      />
      <Path
        d={contour[kind]}
        fill="url(#ivory)"
        stroke="#fcffff"
        strokeWidth=".65"
      />
      {kind < 2 ? (
        <>
          <Path
            d="M-13 -6Q0 -10 13 -6"
            stroke="white"
            strokeWidth={3}
            fill="none"
            strokeLinecap="round"
          />
          <Path d="M-11 -2Q0 9 11 -2Q0 4 -11 -2" fill="#bdafa2" />
        </>
      ) : (
        <>
          {(kind === 2
            ? [
                [0, -8],
                [0, 8],
              ]
            : [
                [-8, -8],
                [8, -8],
                [-8, 8],
                [8, 8],
              ]
          ).map(([x, y]) => (
            <Ellipse
              key={x + "," + y}
              cx={x}
              cy={y}
              rx={kind === 2 ? 11 : 9}
              ry={8}
              fill="url(#cusp)"
            />
          ))}
          <Path
            d={
              kind === 3
                ? "M-15 -3L-8 1L-3 -1L2 2L9 -2L14 2 M-1 -14L-3 -8L0 0L-3 7L0 14"
                : "M-11 -3L-7 0L-9 4 M-7 0L0 -2L6 1L10 -3 M6 1L10 5"
            }
            stroke="#a69b91"
            strokeWidth={1.15}
            strokeLinecap="round"
            fill="none"
          />
        </>
      )}
    </G>
  );
}
const coords = [
  [19, 25, 10],
  [55, 33, 20],
  [86, 50, 38],
  [110, 78, 60],
  [126, 110, 72],
  [137, 148, 81],
  [142, 191, 87],
  [143, 233, 93],
];
export function Arch({
  ids,
  lower,
  selected,
  onPick,
  chart,
}: {
  ids: number[];
  lower: boolean;
  selected: number;
  onPick: (id: number) => void;
  chart: Chart;
}) {
  const child = ids.length === 10;
  const width = child ? 320 : 364,
    height = child ? 170 : 266;
  const positions = ids.map((id, i) => {
    const side = i < ids.length / 2 ? -1 : 1;
    const [dx, dy, a] = coords[(id % 10) - 1];
    const y = child && id % 10 === 5 ? dy + 10 : dy;
    return {
      id,
      x: width / 2 + side * dx,
      y: lower ? height - y : y,
      angle: (lower ? 180 - a : a) * side,
    };
  });
  return (
    <View
      style={{ width: "100%", aspectRatio: width / height, direction: "ltr" }}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}>
        <Enamel />
        <Path
          d={positions
            .map(({ x, y }, i) => (i ? "L" : "M") + x + " " + y)
            .join(" ")}
          stroke="#38647a"
          strokeWidth={48}
          strokeLinejoin="round"
          strokeLinecap="round"
          fill="none"
        />
        {positions.map(({ id, x, y, angle }) => (
          <G key={id} transform={`translate(${x} ${y})`}>
            {id === selected && (
              <Circle
                r={24}
                fill="#008ccd"
                stroke="#7ee9ff"
                strokeWidth={2.5}
              />
            )}
            <G
              transform={`rotate(${angle}) scale(${id % 10 === 2 || id % 10 === 8 ? 0.88 : 1})`}
            >
              <Crown position={shape(id)} />
              {chart[id] && (
                <Circle
                  cx={surfacePoint(id, chart[id]!.surface)[0]}
                  cy={surfacePoint(id, chart[id]!.surface)[1]}
                  r={6}
                  stroke="#092c40"
                  strokeWidth={1.6}
                  fill={color(chart[id])}
                />
              )}
            </G>
          </G>
        ))}
      </Svg>
      {positions.map(({ id, x, y }) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityLabel={"FDI " + id}
          accessibilityState={{ selected: selected === id }}
          onPress={() => onPick(id)}
          style={{
            position: "absolute",
            left: `${(100 * (x - 17)) / width}%`,
            top: `${(100 * (y - 17)) / height}%`,
            width: `${3400 / width}%`,
            height: `${3400 / height}%`,
          }}
        />
      ))}
    </View>
  );
}

// The local crown faces outward at negative Y. After rotation the distal edge
// follows the arch away from the midline, reversing on the lower jaw.
export function surfacePoint(
  id: number,
  surface: Finding["surface"],
): [number, number] {
  const distal = [1, 3, 5, 7].includes(Math.floor(id / 10)) ? -10 : 10;
  switch (surface) {
    case "M":
      return [-distal, 0];
    case "D":
      return [distal, 0];
    case "V":
      return [0, -9];
    case "L":
      return [0, 9];
    case "O":
      return [0, 0];
  }
}
