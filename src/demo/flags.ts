// Switches that only the hosted demo turns on (see src/demo/replay.ts).
export const demoFlags = {
  /**
   * When a browser's journal is replayed on a fresh demo server, the questions that
   * server picks at random differ from the ones the student saw. With this on, an
   * answer to a real question of the right stage still counts.
   */
  lenientKeys: false,
};
