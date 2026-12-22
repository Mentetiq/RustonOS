import { DEFAULT_LOCALE, isLocale, type Locale } from "./i18n/locales";
import { PRESET_APPS, normalizeInstalled } from "./appCatalog";
import type { Id } from "./icons";

export type TaskbarPosition = "top" | "bottom" | "left" | "right";
export type TaskbarPreset = "ruston" | "windows" | "compact" | "dock" | "custom";
export type StartIcon = "crab" | "gear" | "star" | "grid";
export type AppsPlacement = "dock" | "taskbar" | "hidden";
export type DockAlign = "start" | "center" | "end";
export type ClockAnchor =
  | "taskbar"
  | "top-left"
  | "top-center"
  | "top-right"
  | "middle-left"
  | "center"
  | "middle-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right"
  | "free";

export type TaskbarOptions = {
  preset: TaskbarPreset;
  position: TaskbarPosition;
  size: number;
  startIcon: StartIcon;
  showStart: boolean;
  showSearch: boolean;
  showTray: boolean;
  showNetwork: boolean;
  showVolume: boolean;
  showBattery: boolean;
  showQuick: boolean;
  showNotifications: boolean;
  showClock: boolean;
  showDate: boolean;
  seconds: boolean;
  glass: boolean;
  border: boolean;
  appsPlacement: AppsPlacement;
  dockPosition: TaskbarPosition;
  dockAlign: DockAlign;
  clockAnchor: ClockAnchor;
  clockX: number;
  clockY: number;
  clockSize: number;
  clockCard: boolean;
  autoHide: boolean;
  floating: boolean;
  margin: number;
  radius: number;
  opacity: number;
  saturation: number;
  appIconSize: number;
  startLabel: boolean;
  trayIconSize: number;
  trayHiddenIcons: boolean;
  dockMagnify: boolean;
  dockHoverScale: number;
  dockGap: number;
  dockRadius: number;
  dockOpacity: number;
  appIndicator: "dot" | "line" | "glow" | "off";
  showWorkspaceSwitch: boolean;
  showTaskList: boolean;
  showDesktopButton: boolean;
};

export function defaultTaskbar(): TaskbarOptions {
  return {
    preset: "ruston",
    position: "top",
    size: 40,
    startIcon: "crab",
    showStart: true,
    showSearch: true,
    showTray: true,
    showNetwork: true,
    showVolume: true,
    showBattery: true,
    showQuick: true,
    showNotifications: true,
    showClock: true,
    showDate: true,
    seconds: false,
    glass: true,
    border: true,
    appsPlacement: "dock",
    dockPosition: "bottom",
    dockAlign: "center",
    clockAnchor: "taskbar",
    clockX: 50,
    clockY: 12,
    clockSize: 16,
    clockCard: false,
    autoHide: false,
    floating: false,
    margin: 0,
    radius: 0,
    opacity: 60,
    saturation: 100,
    appIconSize: 23,
    startLabel: false,
    trayIconSize: 18,
    trayHiddenIcons: false,
    dockMagnify: true,
    dockHoverScale: 112,
    dockGap: 13,
    dockRadius: 24,
    dockOpacity: 60,
    appIndicator: "dot",
    showWorkspaceSwitch: false,
    showTaskList: false,
    showDesktopButton: false,
  };
}

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function oneOf<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return typeof v === "string" && (allowed as readonly string[]).includes(v)
    ? (v as T)
    : fallback;
}

/** Merge persisted taskbar preferences with defaults, validating every field. */
export function normalizeTaskbar(raw: unknown): TaskbarOptions {
  const base = defaultTaskbar();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Record<string, unknown>;
  return {
    preset: oneOf(
      r.preset,
      ["ruston", "windows", "compact", "dock", "custom"] as const,
      base.preset,
    ),
    position: oneOf(
      r.position,
      ["top", "bottom", "left", "right"] as const,
      base.position,
    ),
    size: Math.round(num(r.size, base.size, 32, 64)),
    startIcon: oneOf(
      r.startIcon,
      ["crab", "gear", "star", "grid"] as const,
      base.startIcon,
    ),
    showStart: bool(r.showStart, base.showStart),
    showSearch: bool(r.showSearch, base.showSearch),
    showTray: bool(r.showTray, base.showTray),
    showNetwork: bool(r.showNetwork, base.showNetwork),
    showVolume: bool(r.showVolume, base.showVolume),
    showBattery: bool(r.showBattery, base.showBattery),
    showQuick: bool(r.showQuick, base.showQuick),
    showNotifications: bool(r.showNotifications, base.showNotifications),
    showClock: bool(r.showClock, base.showClock),
    showDate: bool(r.showDate, base.showDate),
    seconds: bool(r.seconds, base.seconds),
    glass: bool(r.glass, base.glass),
    border: bool(r.border, base.border),
    appsPlacement: oneOf(
      r.appsPlacement,
      ["dock", "taskbar", "hidden"] as const,
      base.appsPlacement,
    ),
    dockPosition: oneOf(
      r.dockPosition,
      ["top", "bottom", "left", "right"] as const,
      base.dockPosition,
    ),
    dockAlign: oneOf(
      r.dockAlign,
      ["start", "center", "end"] as const,
      base.dockAlign,
    ),
    clockAnchor: oneOf(
      r.clockAnchor,
      [
        "taskbar",
        "top-left",
        "top-center",
        "top-right",
        "middle-left",
        "center",
        "middle-right",
        "bottom-left",
        "bottom-center",
        "bottom-right",
        "free",
      ] as const,
      base.clockAnchor,
    ),
    clockX: Math.round(num(r.clockX, base.clockX, 0, 100)),
    clockY: Math.round(num(r.clockY, base.clockY, 0, 100)),
    clockSize: Math.round(num(r.clockSize, base.clockSize, 12, 48)),
    clockCard: bool(r.clockCard, base.clockCard),
    autoHide: bool(r.autoHide, base.autoHide),
    floating: bool(r.floating, base.floating),
    margin: Math.round(num(r.margin, base.margin, 0, 24)),
    radius: Math.round(num(r.radius, base.radius, 0, 28)),
    opacity: Math.round(num(r.opacity, base.opacity, 20, 100)),
    saturation: Math.round(num(r.saturation, base.saturation, 50, 150)),
    appIconSize: Math.round(num(r.appIconSize, base.appIconSize, 14, 36)),
    startLabel: bool(r.startLabel, base.startLabel),
    trayIconSize: Math.round(num(r.trayIconSize, base.trayIconSize, 12, 26)),
    trayHiddenIcons: bool(r.trayHiddenIcons, base.trayHiddenIcons),
    dockMagnify: bool(r.dockMagnify, base.dockMagnify),
    dockHoverScale: Math.round(num(r.dockHoverScale, base.dockHoverScale, 100, 150)),
    dockGap: Math.round(num(r.dockGap, base.dockGap, 4, 24)),
    dockRadius: Math.round(num(r.dockRadius, base.dockRadius, 0, 36)),
    dockOpacity: Math.round(num(r.dockOpacity, base.dockOpacity, 20, 100)),
    appIndicator: oneOf(
      r.appIndicator,
      ["dot", "line", "glow", "off"] as const,
      base.appIndicator,
    ),
    showWorkspaceSwitch: bool(r.showWorkspaceSwitch, base.showWorkspaceSwitch),
    showTaskList: bool(r.showTaskList, base.showTaskList),
    showDesktopButton: bool(r.showDesktopButton, base.showDesktopButton),
  };
}

export type AppearanceUi = {
  accentMode: "preset" | "custom" | "auto";
  accentCustom: string;
  radius: number;
  blur: number;
  opacity: number;
  density: "compact" | "normal" | "spacious";
  animationSpeed: number;
  windowOpenStyle: "scale" | "fade" | "slide";
  inactiveOpacity: number;
  titlebarStyle: "full" | "compact" | "minimal";
  titlebarButtons: "right" | "left";
  wallpaperFit: "cover" | "contain" | "tile" | "center";
  wallpaperDim: number;
  wallpaperBlur: number;
  wallpaperVignette: number;
  iconShape: "squircle" | "circle" | "square";
  reduceMotion: boolean;
};

export type DesktopUi = {
  showShortcuts: boolean;
  shortcutSide: "left" | "right";
  shortcutsSingleClick: boolean;
  doubleClickTitle: "maximize" | "minimize";
  focusFollowsMouse: boolean;
  scrollSwitch: boolean;
  edgeSnap: boolean;
  hotCorners: boolean;
  hotCornerTL: string;
  hotCornerTR: string;
  hotCornerBL: string;
  hotCornerBR: string;
};

export type DisplayUi = {
  contrast: number;
  saturation: number;
  gamma: number;
  nightLight: boolean;
  nightWarmth: number;
  nightSchedule: boolean;
  nightStart: string;
  nightEnd: string;
  colorFilter: string;
  screensaver: boolean;
  screensaverTimeout: number;
  screensaverStyle: string;
};

export type NotificationsUi = {
  toasts: boolean;
  sound: boolean;
  dnd: boolean;
  position: string;
  opacity: number;
  animation: string;
  showPreview: boolean;
  toastDuration: number;
  fullscreenDnd: boolean;
  dndSchedule: boolean;
  dndStart: string;
  dndEnd: string;
  badge: boolean;
  badgeStyle: string;
};

export type DateTimeUi = {
  format: "24h" | "12h";
  seconds: boolean;
  firstDay: string;
  dateFormat: string;
  panelClock: string;
  timezoneOverride: string;
};

export type AccessibilityUi = {
  highContrast: boolean;
  textScale: number;
  cursorSize: number;
  underlineLinks: boolean;
  alwaysFocus: boolean;
  focusRing: number;
  reduceTransparency: boolean;
  reduceAnimations: boolean;
  stickyKeys: boolean;
  filterKeys: boolean;
  onScreenKeyboard: boolean;
  screenReader: boolean;
  flashReduction: boolean;
  scrollbarAlways: boolean;
  largerTargets: boolean;
};

export type ShortcutsUi = {
  enabled: boolean;
  repeatKeys: boolean;
  wheelSwitch: boolean;
  aiAssistant: string;
  search: string;
  appsMenu: string;
  quickSettings: string;
  settings: string;
  files: string;
  terminal: string;
  calendar: string;
  notifications: string;
  showDesktop: string;
  nextWorkspace: string;
  prevWorkspace: string;
  maximize: string;
  minimize: string;
  tileLeft: string;
  tileRight: string;
  privateHotkey: string;
  clipboard: string;
  screenshot: string;
};

export type WidgetsUi = {
  enabled: boolean;
  snapToGrid: boolean;
  gridSize: number;
  opacity: number;
  monitorEnabled: boolean;
  monitorX: number;
  monitorY: number;
  monitorSize: "small" | "medium" | "large";
  monitorCpu: boolean;
  monitorMemory: boolean;
  monitorDisk: boolean;
  monitorNetwork: boolean;
  monitorRefresh: number;
  notesEnabled: boolean;
  notesText: string;
  notesX: number;
  notesY: number;
  notesSize: "small" | "medium" | "large";
  calendarEnabled: boolean;
  calendarX: number;
  calendarY: number;
  calendarSize: "small" | "medium" | "large";
};

export type AdvancedUi = {
  fpsOverlay: boolean;
  layoutDebug: boolean;
  slowAnimations: boolean;
  simulateOffline: boolean;
  simulateLowBattery: boolean;
  hardwareAcceleration: boolean;
  experimentalWidgets: boolean;
};

export type ShellUi = {
  appearance: AppearanceUi;
  desktop: DesktopUi;
  display: DisplayUi;
  notifications: NotificationsUi;
  dateTime: DateTimeUi;
  accessibility: AccessibilityUi;
  shortcuts: ShortcutsUi;
  widgets: WidgetsUi;
  advanced: AdvancedUi;
};

export function defaultShellUi(): ShellUi {
  return {
    appearance: {
      accentMode: "preset",
      accentCustom: "#ffa476",
      radius: 20,
      blur: 22,
      opacity: 90,
      density: "normal",
      animationSpeed: 100,
      windowOpenStyle: "scale",
      inactiveOpacity: 100,
      titlebarStyle: "full",
      titlebarButtons: "right",
      wallpaperFit: "cover",
      wallpaperDim: 0,
      wallpaperBlur: 0,
      wallpaperVignette: 0,
      iconShape: "squircle",
      reduceMotion: false,
    },
    desktop: {
      showShortcuts: false,
      shortcutSide: "left",
      shortcutsSingleClick: false,
      doubleClickTitle: "maximize",
      focusFollowsMouse: false,
      scrollSwitch: false,
      edgeSnap: false,
      hotCorners: false,
      hotCornerTL: "none",
      hotCornerTR: "none",
      hotCornerBL: "none",
      hotCornerBR: "none",
    },
    display: {
      contrast: 100,
      saturation: 100,
      gamma: 100,
      nightLight: false,
      nightWarmth: 16,
      nightSchedule: false,
      nightStart: "20:00",
      nightEnd: "07:00",
      colorFilter: "none",
      screensaver: false,
      screensaverTimeout: 10,
      screensaverStyle: "clock",
    },
    notifications: {
      toasts: true,
      sound: true,
      dnd: false,
      position: "bottom-right",
      opacity: 100,
      animation: "slide",
      showPreview: true,
      toastDuration: 4,
      fullscreenDnd: true,
      dndSchedule: false,
      dndStart: "22:00",
      dndEnd: "08:00",
      badge: true,
      badgeStyle: "dot",
    },
    dateTime: {
      format: "24h",
      seconds: false,
      firstDay: "mon",
      dateFormat: "dmy",
      panelClock: "datetime",
      timezoneOverride: "",
    },
    accessibility: {
      highContrast: false,
      textScale: 100,
      cursorSize: 24,
      underlineLinks: false,
      alwaysFocus: true,
      focusRing: 2,
      reduceTransparency: false,
      reduceAnimations: false,
      stickyKeys: false,
      filterKeys: false,
      onScreenKeyboard: false,
      screenReader: false,
      flashReduction: false,
      scrollbarAlways: false,
      largerTargets: false,
    },
    shortcuts: {
      enabled: true,
      repeatKeys: true,
      wheelSwitch: false,
      aiAssistant: "Super+Space",
      search: "Ctrl+K",
      appsMenu: "Super+A",
      quickSettings: "Super+S",
      settings: "Super+I",
      files: "Super+E",
      terminal: "Ctrl+Alt+T",
      calendar: "Super+C",
      notifications: "Super+N",
      showDesktop: "Super+D",
      nextWorkspace: "Ctrl+Alt+Right",
      prevWorkspace: "Ctrl+Alt+Left",
      maximize: "Super+Up",
      minimize: "Super+Down",
      tileLeft: "Super+Left",
      tileRight: "Super+Right",
      privateHotkey: "Super+L",
      clipboard: "Super+V",
      screenshot: "PrintScreen",
    },
    widgets: {
      enabled: true,
      snapToGrid: true,
      gridSize: 16,
      opacity: 90,
      monitorEnabled: false,
      monitorX: 80,
      monitorY: 46,
      monitorSize: "medium",
      monitorCpu: true,
      monitorMemory: true,
      monitorDisk: true,
      monitorNetwork: true,
      monitorRefresh: 2,
      notesEnabled: false,
      notesText: "Заметка",
      notesX: 80,
      notesY: 72,
      notesSize: "medium",
      calendarEnabled: false,
      calendarX: 80,
      calendarY: 15,
      calendarSize: "medium",
    },
    advanced: {
      fpsOverlay: false,
      layoutDebug: false,
      slowAnimations: false,
      simulateOffline: false,
      simulateLowBattery: false,
      hardwareAcceleration: true,
      experimentalWidgets: false,
    },
  };
}

function rec(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
}
function str(v: unknown, fallback: string): string {
  return typeof v === "string" ? v : fallback;
}
function int(v: unknown, fallback: number, min: number, max: number): number {
  return Math.round(num(v, fallback, min, max));
}
function sizeOf(v: unknown): "small" | "medium" | "large" {
  return oneOf(v, ["small", "medium", "large"] as const, "medium");
}

export function normalizeShellUi(raw: unknown): ShellUi {
  const base = defaultShellUi();
  const r = rec(raw);
  const a = rec(r.appearance);
  const d = rec(r.desktop);
  const dsp = rec(r.display);
  const n = rec(r.notifications);
  const dt = rec(r.dateTime);
  const ac = rec(r.accessibility);
  const sc = rec(r.shortcuts);
  const w = rec(r.widgets);
  const adv = rec(r.advanced);
  return {
    appearance: {
      accentMode: oneOf(a.accentMode, ["preset", "custom", "auto"] as const, base.appearance.accentMode),
      accentCustom: str(a.accentCustom, base.appearance.accentCustom),
      radius: int(a.radius, base.appearance.radius, 0, 28),
      blur: int(a.blur, base.appearance.blur, 0, 40),
      opacity: int(a.opacity, base.appearance.opacity, 40, 100),
      density: oneOf(a.density, ["compact", "normal", "spacious"] as const, base.appearance.density),
      animationSpeed: int(a.animationSpeed, base.appearance.animationSpeed, 50, 200),
      windowOpenStyle: oneOf(a.windowOpenStyle, ["scale", "fade", "slide"] as const, base.appearance.windowOpenStyle),
      inactiveOpacity: int(a.inactiveOpacity, base.appearance.inactiveOpacity, 30, 100),
      titlebarStyle: oneOf(a.titlebarStyle, ["full", "compact", "minimal"] as const, base.appearance.titlebarStyle),
      titlebarButtons: oneOf(a.titlebarButtons, ["right", "left"] as const, base.appearance.titlebarButtons),
      wallpaperFit: oneOf(a.wallpaperFit, ["cover", "contain", "tile", "center"] as const, base.appearance.wallpaperFit),
      wallpaperDim: int(a.wallpaperDim, base.appearance.wallpaperDim, 0, 70),
      wallpaperBlur: int(a.wallpaperBlur, base.appearance.wallpaperBlur, 0, 20),
      wallpaperVignette: int(a.wallpaperVignette, base.appearance.wallpaperVignette, 0, 80),
      iconShape: oneOf(a.iconShape, ["squircle", "circle", "square"] as const, base.appearance.iconShape),
      reduceMotion: bool(a.reduceMotion, base.appearance.reduceMotion),
    },
    desktop: {
      showShortcuts: bool(d.showShortcuts, base.desktop.showShortcuts),
      shortcutSide: oneOf(d.shortcutSide, ["left", "right"] as const, base.desktop.shortcutSide),
      shortcutsSingleClick: bool(d.shortcutsSingleClick, base.desktop.shortcutsSingleClick),
      doubleClickTitle: oneOf(d.doubleClickTitle, ["maximize", "minimize"] as const, base.desktop.doubleClickTitle),
      focusFollowsMouse: bool(d.focusFollowsMouse, base.desktop.focusFollowsMouse),
      scrollSwitch: bool(d.scrollSwitch, base.desktop.scrollSwitch),
      edgeSnap: bool(d.edgeSnap, base.desktop.edgeSnap),
      hotCorners: bool(d.hotCorners, base.desktop.hotCorners),
      hotCornerTL: str(d.hotCornerTL, base.desktop.hotCornerTL),
      hotCornerTR: str(d.hotCornerTR, base.desktop.hotCornerTR),
      hotCornerBL: str(d.hotCornerBL, base.desktop.hotCornerBL),
      hotCornerBR: str(d.hotCornerBR, base.desktop.hotCornerBR),
    },
    display: {
      contrast: int(dsp.contrast, base.display.contrast, 50, 150),
      saturation: int(dsp.saturation, base.display.saturation, 0, 150),
      gamma: int(dsp.gamma, base.display.gamma, 60, 140),
      nightLight: bool(dsp.nightLight, base.display.nightLight),
      nightWarmth: int(dsp.nightWarmth, base.display.nightWarmth, 10, 40),
      nightSchedule: bool(dsp.nightSchedule, base.display.nightSchedule),
      nightStart: str(dsp.nightStart, base.display.nightStart),
      nightEnd: str(dsp.nightEnd, base.display.nightEnd),
      colorFilter: str(dsp.colorFilter, base.display.colorFilter),
      screensaver: bool(dsp.screensaver, base.display.screensaver),
      screensaverTimeout: int(dsp.screensaverTimeout, base.display.screensaverTimeout, 1, 60),
      screensaverStyle: str(dsp.screensaverStyle, base.display.screensaverStyle),
    },
    notifications: {
      toasts: bool(n.toasts, base.notifications.toasts),
      sound: bool(n.sound, base.notifications.sound),
      dnd: bool(n.dnd, base.notifications.dnd),
      position: str(n.position, base.notifications.position),
      opacity: int(n.opacity, base.notifications.opacity, 40, 100),
      animation: str(n.animation, base.notifications.animation),
      showPreview: bool(n.showPreview, base.notifications.showPreview),
      toastDuration: int(n.toastDuration, base.notifications.toastDuration, 1, 15),
      fullscreenDnd: bool(n.fullscreenDnd, base.notifications.fullscreenDnd),
      dndSchedule: bool(n.dndSchedule, base.notifications.dndSchedule),
      dndStart: str(n.dndStart, base.notifications.dndStart),
      dndEnd: str(n.dndEnd, base.notifications.dndEnd),
      badge: bool(n.badge, base.notifications.badge),
      badgeStyle: str(n.badgeStyle, base.notifications.badgeStyle),
    },
    dateTime: {
      format: oneOf(dt.format, ["24h", "12h"] as const, base.dateTime.format),
      seconds: bool(dt.seconds, base.dateTime.seconds),
      firstDay: str(dt.firstDay, base.dateTime.firstDay),
      dateFormat: str(dt.dateFormat, base.dateTime.dateFormat),
      panelClock: str(dt.panelClock, base.dateTime.panelClock),
      timezoneOverride: str(dt.timezoneOverride, base.dateTime.timezoneOverride),
    },
    accessibility: {
      highContrast: bool(ac.highContrast, base.accessibility.highContrast),
      textScale: int(ac.textScale, base.accessibility.textScale, 90, 150),
      cursorSize: int(ac.cursorSize, base.accessibility.cursorSize, 16, 40),
      underlineLinks: bool(ac.underlineLinks, base.accessibility.underlineLinks),
      alwaysFocus: bool(ac.alwaysFocus, base.accessibility.alwaysFocus),
      focusRing: int(ac.focusRing, base.accessibility.focusRing, 1, 4),
      reduceTransparency: bool(ac.reduceTransparency, base.accessibility.reduceTransparency),
      reduceAnimations: bool(ac.reduceAnimations, base.accessibility.reduceAnimations),
      stickyKeys: bool(ac.stickyKeys, base.accessibility.stickyKeys),
      filterKeys: bool(ac.filterKeys, base.accessibility.filterKeys),
      onScreenKeyboard: bool(ac.onScreenKeyboard, base.accessibility.onScreenKeyboard),
      screenReader: bool(ac.screenReader, base.accessibility.screenReader),
      flashReduction: bool(ac.flashReduction, base.accessibility.flashReduction),
      scrollbarAlways: bool(ac.scrollbarAlways, base.accessibility.scrollbarAlways),
      largerTargets: bool(ac.largerTargets, base.accessibility.largerTargets),
    },
    shortcuts: {
      enabled: bool(sc.enabled, base.shortcuts.enabled),
      repeatKeys: bool(sc.repeatKeys, base.shortcuts.repeatKeys),
      wheelSwitch: bool(sc.wheelSwitch, base.shortcuts.wheelSwitch),
      aiAssistant: str(sc.aiAssistant, base.shortcuts.aiAssistant),
      search: str(sc.search, base.shortcuts.search),
      appsMenu: str(sc.appsMenu, base.shortcuts.appsMenu),
      quickSettings: str(sc.quickSettings, base.shortcuts.quickSettings),
      settings: str(sc.settings, base.shortcuts.settings),
      files: str(sc.files, base.shortcuts.files),
      terminal: str(sc.terminal, base.shortcuts.terminal),
      calendar: str(sc.calendar, base.shortcuts.calendar),
      notifications: str(sc.notifications, base.shortcuts.notifications),
      showDesktop: str(sc.showDesktop, base.shortcuts.showDesktop),
      nextWorkspace: str(sc.nextWorkspace, base.shortcuts.nextWorkspace),
      prevWorkspace: str(sc.prevWorkspace, base.shortcuts.prevWorkspace),
      maximize: str(sc.maximize, base.shortcuts.maximize),
      minimize: str(sc.minimize, base.shortcuts.minimize),
      tileLeft: str(sc.tileLeft, base.shortcuts.tileLeft),
      tileRight: str(sc.tileRight, base.shortcuts.tileRight),
      privateHotkey: str(sc.privateHotkey, base.shortcuts.privateHotkey),
      clipboard: str(sc.clipboard, base.shortcuts.clipboard),
      screenshot: str(sc.screenshot, base.shortcuts.screenshot),
    },
    widgets: {
      enabled: bool(w.enabled, base.widgets.enabled),
      snapToGrid: bool(w.snapToGrid, base.widgets.snapToGrid),
      gridSize: int(w.gridSize, base.widgets.gridSize, 8, 64),
      opacity: int(w.opacity, base.widgets.opacity, 30, 100),
      monitorEnabled: bool(w.monitorEnabled, base.widgets.monitorEnabled),
      monitorX: int(w.monitorX, base.widgets.monitorX, 0, 100),
      monitorY: int(w.monitorY, base.widgets.monitorY, 0, 100),
      monitorSize: sizeOf(w.monitorSize),
      monitorCpu: bool(w.monitorCpu, base.widgets.monitorCpu),
      monitorMemory: bool(w.monitorMemory, base.widgets.monitorMemory),
      monitorDisk: bool(w.monitorDisk, base.widgets.monitorDisk),
      monitorNetwork: bool(w.monitorNetwork, base.widgets.monitorNetwork),
      monitorRefresh: int(w.monitorRefresh, base.widgets.monitorRefresh, 1, 5),
      notesEnabled: bool(w.notesEnabled, base.widgets.notesEnabled),
      notesText: str(w.notesText, base.widgets.notesText),
      notesX: int(w.notesX, base.widgets.notesX, 0, 100),
      notesY: int(w.notesY, base.widgets.notesY, 0, 100),
      notesSize: sizeOf(w.notesSize),
      calendarEnabled: bool(w.calendarEnabled, base.widgets.calendarEnabled),
      calendarX: int(w.calendarX, base.widgets.calendarX, 0, 100),
      calendarY: int(w.calendarY, base.widgets.calendarY, 0, 100),
      calendarSize: sizeOf(w.calendarSize),
    },
    advanced: {
      fpsOverlay: bool(adv.fpsOverlay, base.advanced.fpsOverlay),
      layoutDebug: bool(adv.layoutDebug, base.advanced.layoutDebug),
      slowAnimations: bool(adv.slowAnimations, base.advanced.slowAnimations),
      simulateOffline: bool(adv.simulateOffline, base.advanced.simulateOffline),
      simulateLowBattery: bool(adv.simulateLowBattery, base.advanced.simulateLowBattery),
      hardwareAcceleration: bool(adv.hardwareAcceleration, base.advanced.hardwareAcceleration),
      experimentalWidgets: bool(adv.experimentalWidgets, base.advanced.experimentalWidgets),
    },
  };
}

export type Options = {
  light: boolean;
  hue: number;
  motion: boolean;
  size: number;
  volume: number;
  brightness: number;
  locale: Locale;
  installed: Id[];
  onboarded: boolean;
  taskbar: TaskbarOptions;
  ui: ShellUi;
};

export type SetupDraft = Pick<Options, "locale" | "installed" | "light">;

export function defaultOptions(): Options {
  return {
    light: false,
    hue: 0,
    motion: true,
    size: 48,
    volume: 65,
    brightness: 100,
    locale: DEFAULT_LOCALE,
    installed: [...PRESET_APPS.comfort],
    onboarded: false,
    taskbar: defaultTaskbar(),
    ui: defaultShellUi(),
  };
}

function num(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

/** Merge persisted options with defaults, validating every field. */
export function normalizeOptions(raw: unknown): Options {
  const base = defaultOptions();
  if (!raw || typeof raw !== "object") return base;
  const r = raw as Record<string, unknown>;
  return {
    light: typeof r.light === "boolean" ? r.light : base.light,
    hue: Math.round(num(r.hue, base.hue, 0, 2)),
    motion: typeof r.motion === "boolean" ? r.motion : base.motion,
    size: num(r.size, base.size, 36, 60),
    volume: num(r.volume, base.volume, 0, 100),
    brightness: num(r.brightness, base.brightness, 35, 100),
    locale: isLocale(r.locale) ? r.locale : base.locale,
    installed: normalizeInstalled(r.installed),
    onboarded: r.onboarded === true,
    taskbar: normalizeTaskbar(r.taskbar),
    ui: normalizeShellUi(r.ui),
  };
}

export function draftOf(opt: Options): SetupDraft {
  return { locale: opt.locale, installed: [...opt.installed], light: opt.light };
}
