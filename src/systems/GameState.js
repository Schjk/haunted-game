export const STATES = {
  LOADING: 'loading',
  START_SCREEN: 'start_screen',
  PLAYING: 'playing',
};

export class GameState {
  constructor() {
    this.current = STATES.LOADING;
    this.listeners = [];
  }

  onChange(fn) {
    this.listeners.push(fn);
  }

  set(newState) {
    const prev = this.current;
    this.current = newState;
    for (const fn of this.listeners) {
      fn(newState, prev);
    }
  }

  is(state) {
    return this.current === state;
  }
}
