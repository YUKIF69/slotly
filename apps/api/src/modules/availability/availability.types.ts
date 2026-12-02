export type TimeInterval = {
  start: Date;
  end: Date;
};

export type WorkingInterval = {
  weekday: number;
  startMin: number;
  endMin: number;
};

export type BookedInterval = TimeInterval & {
  bufferMin: number;
};

export type SlotServiceParams = {
  durationMin: number;
  bufferMin: number;
  slotStepMin: number;
};

export type FindSlotsInput = {
  date: string;
  timeZone: string;
  now: Date;
  workingHours: WorkingInterval[];
  timeOff: TimeInterval[];
  bookings: BookedInterval[];
  service: SlotServiceParams;
};
