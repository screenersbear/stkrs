// A PAIRING LINK OPENED ON A PHONE THAT IS PAIRED ALREADY ASKS FIRST (2026-12-24: any such link swapped the key without a
// word, and sync then stopped). The first pairing needs no question, and a link for somewhere else is turned down.
import { ask } from './ask.js';

// got: what the link did (pairFromAddress, ui/data/phone-store.js): 'paired', 'other' (not his notes) or 'ask'.
// again(): use the new key. say: the toast.
export async function takePairing(got, again, say) {
  if (got === 'paired') return say('Paired with your Mac. Your notes sync by themselves now.');
  if (got === 'other') return say('That link is not for your notes, so nothing changed.', true);
  const { ok } = await ask({ title: 'Pair again with this link?', words: 'This device is paired already. The link holds a different key. Use it only if you just made it on your Mac or PC.', yes: 'Use the new key', no: 'Keep the old one' });
  if (!ok) return undefined;
  again();
  return say('Paired again.');
}
