export enum DeviceState {
  Pending = 'pending',
  Approved = 'approved',
  Revoked = 'revoked'
}

export enum DeviceEvent {
  Approve = 'approve',
  Revoke = 'revoke'
}

const TRANSITIONS: Record<DeviceState, Partial<Record<DeviceEvent, DeviceState>>> = {
  [DeviceState.Pending]: { [DeviceEvent.Approve]: DeviceState.Approved, [DeviceEvent.Revoke]: DeviceState.Revoked },
  [DeviceState.Approved]: { [DeviceEvent.Revoke]: DeviceState.Revoked },
  [DeviceState.Revoked]: {}
};

export const step = (state: DeviceState, event: DeviceEvent): DeviceState | null => TRANSITIONS[state][event] ?? null;

export const canLink = (state: DeviceState): boolean => state !== DeviceState.Revoked;
