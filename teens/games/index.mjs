import { game as bank } from './bank.mjs?v=2';
import { game as call } from './call.mjs?v=2';
import { game as record } from './record.mjs?v=10';
import { game as print } from './print.mjs?v=5';
import { game as ticket } from './ticket.mjs?v=6';

// The first story weaves its interactions into the conversation itself.
export const games = { call, record, print, ticket, bank };
