const MAIN_COLOR = "#00C49A";
const DANGER_COLOR = "#ef4444";

type HexColor = `#${string}`;
type RgbaColor = `rgba(${string})`;
type Color = HexColor | RgbaColor;

export type Theme = {
  background: HexColor;
  backgroundSecondary: HexColor;
  surface: HexColor;
  text: HexColor;
  textSecondary: HexColor;
  grassFilled: HexColor;
  grassEmpty: HexColor;
  border: HexColor;
  danger: HexColor;
  heroGradientStart: HexColor;
  heroGradientEnd: HexColor;
  heroBorder: Color;
  heroChipBg: Color;
  heroChipBorder: Color;
  heroMutedText: HexColor;
  heroBarTrack: Color;
  gardenCardBg: HexColor;
  gardenCardBorder: Color;
  homeInk: HexColor;
  homeButtonBg: Color;
  homeButtonActiveBg: HexColor;
  homeButtonActiveInk: HexColor;
  homePanelBg: Color;
  homeMonthTrack: Color;
  homeMonthBorder: Color;
  homeCurrentMonth: HexColor;
};

export const darkTheme: Theme = {
  background: "#0d1410",
  backgroundSecondary: "#1a1a1a",
  surface: "#252525",
  text: "#e0e0e0",
  textSecondary: "#9e9e9e",
  grassFilled: MAIN_COLOR,
  grassEmpty: "#1f2a23",
  border: "#333333",
  danger: DANGER_COLOR,
  heroGradientStart: "#1a3528",
  heroGradientEnd: "#0f2419",
  heroBorder: "rgba(0,196,154,0.18)",
  heroChipBg: "rgba(255,255,255,0.05)",
  heroChipBorder: "rgba(255,255,255,0.06)",
  heroMutedText: "#8fb59c",
  heroBarTrack: "rgba(255,255,255,0.06)",
  gardenCardBg: "#141c17",
  gardenCardBorder: "rgba(255,255,255,0.07)",
  homeInk: "#f3f5ff",
  homeButtonBg: "rgba(255,255,255,0.14)",
  homeButtonActiveBg: "#f3f5ff",
  homeButtonActiveInk: "#141c3f",
  homePanelBg: "rgba(16,22,56,0.62)",
  homeMonthTrack: "rgba(8,10,28,0.75)",
  homeMonthBorder: "rgba(243,245,255,0.5)",
  homeCurrentMonth: "#ff9db1",
};

export const lightTheme: Theme = {
  background: "#f5f5f5",
  backgroundSecondary: "#ffffff",
  surface: "#ffffff",
  text: "#1f2922",
  textSecondary: "#678871",
  grassFilled: "#5BC27F",
  grassEmpty: "#E8EEE9",
  border: "#d9e6db",
  danger: DANGER_COLOR,
  heroGradientStart: "#B8E8CB",
  heroGradientEnd: "#D4F0BC",
  heroBorder: "#B8E8CB",
  heroChipBg: "#ffffff",
  heroChipBorder: "rgba(255,255,255,0)",
  heroMutedText: "#4a6454",
  heroBarTrack: "rgba(255,255,255,0.6)",
  gardenCardBg: "#ffffff",
  gardenCardBorder: "#e6ece7",
  homeInk: "#10263a",
  homeButtonBg: "rgba(255,255,255,0.62)",
  homeButtonActiveBg: "#10263a",
  homeButtonActiveInk: "#ffffff",
  homePanelBg: "rgba(255,255,255,0.72)",
  homeMonthTrack: "#4a2810",
  homeMonthBorder: "#7e838b",
  homeCurrentMonth: "#c01f45",
};
