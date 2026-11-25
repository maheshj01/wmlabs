import React, { createContext, useContext, useState } from "react";
import { isAppleDevice } from "../epoch/stores";

export type Platform = "android" | "ios";

/** Screenshot size per platform: the framed exports differ in aspect. */
export const SHOT_SIZE: Record<Platform, { width: number; height: number }> = {
  android: { width: 720, height: 1516 },
  ios: { width: 720, height: 1449 },
};

const PlatformContext = createContext<{ platform: Platform; setPlatform: (p: Platform) => void }>({
  platform: "android",
  setPlatform: () => {},
});

/** Which phone the screenshots show: the visitor's own by default, switchable. */
export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [platform, setPlatform] = useState<Platform>(() => (isAppleDevice() ? "ios" : "android"));
  return <PlatformContext.Provider value={{ platform, setPlatform }}>{children}</PlatformContext.Provider>;
};

export const usePlatform = () => useContext(PlatformContext);

/** "Android | iPhone" switch for the screenshots. */
export const PlatformSwitch: React.FC = () => {
  const { platform, setPlatform } = usePlatform();
  const options: Array<[Platform, string]> = [
    ["android", "Android"],
    ["ios", "iPhone"],
  ];
  return (
    <div className="inline-flex items-center gap-3 text-sm text-tb-muted">
      <span id="tb-platform-label">Screens from</span>
      <div role="radiogroup" aria-labelledby="tb-platform-label" className="inline-flex rounded-full bg-tb-sunk p-1">
        {options.map(([value, label]) => {
          const selected = platform === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setPlatform(value)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                selected ? "bg-tb-card text-tb-ink shadow-sm" : "text-tb-muted hover:text-tb-ink"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
