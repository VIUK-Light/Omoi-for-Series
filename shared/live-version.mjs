import { LIVE_PROTOCOL } from './live-spec.mjs?v=6';

export { LIVE_PROTOCOL };
export const LIVE_VERSION_CODE = 'live_protocol_mismatch';
export const LIVE_UPDATE_MESSAGE = 'Omoi Liveの版が変わりました。ページを再読み込みしてから参加してください。';
export const LEGACY_ROOM_MESSAGE = 'このルームは前の版で作られたため続けられません。新しいルームを作ってください。';

export const liveVersionProblem = message => ({
  code: LIVE_VERSION_CODE, error: message, liveProtocol: LIVE_PROTOCOL,
});

export class LiveVersionError extends Error {
  constructor(message = LIVE_UPDATE_MESSAGE) {
    super(message);
    this.name = 'LiveVersionError';
  }
}
