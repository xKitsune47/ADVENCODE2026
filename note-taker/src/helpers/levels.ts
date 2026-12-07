import { useSyncExternalStore } from "react";
import type { Channel } from "./transcript";

type ChannelLevel = {
  rms: number;
  speaking: boolean;
};

type Levels = Record<Channel, ChannelLevel>;

const INITIAL_LEVELS: Levels = {
  mic: { rms: 0, speaking: false },
  system: { rms: 0, speaking: false },
};

const listeners = new Set<() => void>();
let levels = INITIAL_LEVELS;

const notify = () => {
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};

const getLevels = () => {
  return levels;
};

const setLevel = (channel: Channel, rms: number) => {
  levels = { ...levels, [channel]: { ...levels[channel], rms } };
  notify();
};

const setSpeaking = (channel: Channel, speaking: boolean) => {
  if (levels[channel].speaking === speaking) {
    return;
  }

  levels = { ...levels, [channel]: { ...levels[channel], speaking } };
  notify();
};

const resetLevels = () => {
  levels = INITIAL_LEVELS;
  notify();
};

const useLevels = () => {
  return useSyncExternalStore(subscribe, getLevels);
};

export type { ChannelLevel, Levels };
export { getLevels, setLevel, setSpeaking, resetLevels };
export default useLevels;
