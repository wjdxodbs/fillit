type HexColor = `#${string}`;
type RgbaColor = `rgba(${string})`;
type Color = HexColor | RgbaColor;

export type Theme = {
  background: HexColor;
  homeInk: HexColor;
  homeButtonBg: Color;
  homeButtonActiveBg: HexColor;
  homeButtonActiveInk: HexColor;
  homePanelBg: Color;
  homeMonthTrack: Color;
  homeMonthBorder: Color;
  homeCurrentMonth: HexColor;
  goalInk: HexColor;
  goalSubInk: HexColor;
  goalCardBg: Color;
};

export const darkTheme: Theme = {
  background: "#0d1410",
  homeInk: "#f3f5ff",
  homeButtonBg: "rgba(255,255,255,0.14)",
  homeButtonActiveBg: "#f3f5ff",
  homeButtonActiveInk: "#141c3f",
  homePanelBg: "rgba(16,22,56,0.62)",
  homeMonthTrack: "rgba(8,10,28,0.75)",
  homeMonthBorder: "rgba(243,245,255,0.5)",
  homeCurrentMonth: "#ff9db1",
  goalInk: "#f6f8ff",
  goalSubInk: "#dfe6fb",
  goalCardBg: "rgba(9,13,44,0.24)",
};

export const lightTheme: Theme = {
  background: "#f5f5f5",
  homeInk: "#10263a",
  homeButtonBg: "rgba(255,255,255,0.62)",
  homeButtonActiveBg: "#10263a",
  homeButtonActiveInk: "#ffffff",
  homePanelBg: "rgba(255,255,255,0.72)",
  homeMonthTrack: "#4a2810",
  homeMonthBorder: "#7e838b",
  homeCurrentMonth: "#c01f45",
  goalInk: "#12281a",
  goalSubInk: "#1c3825",
  goalCardBg: "rgba(255,255,255,0.55)",
};
