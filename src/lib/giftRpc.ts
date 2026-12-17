export async function sendGiftSafe(
  supabase: any,
  params: {
    receiverId: string;
    amount: number;
    giftName?: string;
    roomId?: string | null;
  }
) {
  const { data, error } = await supabase.rpc('send_gift_rpc', {
    p_receiver_id: params.receiverId,
    p_amount: params.amount,
    p_gift_name: params.giftName ?? 'Hediyye',
    p_room_id: params.roomId ?? null,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data as {
    ok: boolean;
    new_balance: number;
    creator_share: number;
    platform_share: number;
  };
}
