(function () {
  let pkTimer = null;
  let activePkId = null;
  let ending = false;

  function clearPkTimer() {
    if (pkTimer) {
      clearInterval(pkTimer);
      pkTimer = null;
    }
  }

  function startPk(options) {
    const opts = options || {};
    clearPkTimer();
    ending = false;
    activePkId = opts.pkId || 'pk_' + Date.now();

    let remainingSec = opts.durationSec || 180;
    if (typeof opts.onTick === 'function') {
      opts.onTick(remainingSec);
    }

    pkTimer = setInterval(function () {
      remainingSec -= 1;
      if (typeof opts.onTick === 'function') {
        opts.onTick(Math.max(0, remainingSec));
      }
      if (remainingSec <= 0) {
        endPk(opts);
      }
    }, 1000);

    return activePkId;
  }

  async function endPk(options) {
    const opts = options || {};
    if (ending) return { ok: false, busy: true };
    ending = true;

    clearPkTimer();
    const finishedPkId = opts.pkId || activePkId;
    activePkId = null;

    try {
      if (opts.supabase && opts.roomId) {
        if (opts.tableName) {
          await opts.supabase
            .from(opts.tableName)
            .update({
              is_pk_active: false,
              pk_status: 'ended',
              pk_ended_at: new Date().toISOString(),
            })
            .eq('id', opts.roomId);
        }

        if (opts.channel && typeof opts.channel.send === 'function') {
          await opts.channel.send({
            type: 'broadcast',
            event: 'pk_ended',
            payload: {
              pkId: finishedPkId,
              roomId: opts.roomId,
              endedAt: Date.now(),
            },
          });
        }
      }
    } catch (e) {
      console.error('PK bitirerken xeta:', e);
    } finally {
      ending = false;
      if (typeof opts.onEnded === 'function') {
        opts.onEnded({ pkId: finishedPkId });
      }
    }

    return { ok: true, pkId: finishedPkId };
  }

  window.PulTokPK = {
    startPk,
    endPk,
    clearPkTimer,
  };
})();
