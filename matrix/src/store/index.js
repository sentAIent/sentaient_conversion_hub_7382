const state = { rts: { playerId: null, units: {} } };
const listeners = new Set();

export const store = {
  getState: () => state,
  dispatch: (action) => {
    if (action?.type === 'rts/setPlayerId') {
      state.rts = { ...state.rts, playerId: action.payload };
    } else if (action?.type === 'rts/syncUnitPosition' && action.payload?.unitId) {
      state.rts = {
        ...state.rts,
        units: { ...state.rts.units, [action.payload.unitId]: action.payload },
      };
    }
    listeners.forEach((fn) => fn());
    return action;
  },
  subscribe: (fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
