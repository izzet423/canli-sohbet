async function sendGiftRPC(receiverId, amount, giftName = "gift") {
  const client = window.supabaseClient || window.supabase;
  if (!client) {
    alert("Supabase qoşulması tapılmadı.");
    return { ok: false };
  }

  const { data, error } = await client.rpc("send_gift", {
    p_receiver_id: receiverId,
    p_amount: Number(amount),
    p_gift_name: giftName
  });

  if (error) {
    alert("Xəta baş verdi: " + error.message);
    return { ok: false, error: error.message };
  }

  if (!data || !data.ok) {
    alert((data && data.error) || "Hədiyyə göndərilmədi.");
    return data || { ok: false };
  }

  return data;
}

window.sendGiftRPC = sendGiftRPC;
