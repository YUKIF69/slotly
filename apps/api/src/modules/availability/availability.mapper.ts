import type { TimeInterval } from './availability.types.js';

export type SlotDto = {
  start: string;
  end: string;
};

export const toSlotDto = (slot: TimeInterval): SlotDto => ({
  start: slot.start.toISOString(),
  end: slot.end.toISOString(),
});

export const toSlotsDto = (slots: TimeInterval[]): SlotDto[] => slots.map(toSlotDto);
