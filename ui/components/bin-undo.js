// The line after a delete, with Undo (ui/logic/bin.mjs putBack says what comes back when something was written since).
// was: the scraps before it; wrote: those it saved, by id; also(): what else Undo does; said: the line.
import { toast } from './toast.js';

export function binnedSaid(ctx, was, wrote = {}, also = undefined, said = 'In the Bin for 30 days.') {
  const undo = async () => {
    try {
      await ctx.restore(was, wrote);
      await also?.();
      toast('Put back as it was.');
    } catch (error) { toast(error.message, true); }
  };
  toast(said, false, { label: 'Undo', run: undo });
}
