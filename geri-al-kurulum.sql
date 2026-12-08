-- TA2IW: onay geri alma fonksiyonu
-- Supabase > SQL Editor: bu dosyanin TAMAMINI tek seferde calistir.
-- Sifre: ta2iw-onay-2026 (yonetim.html icindeki ONAY_SIFRE ile ayni olmali)

create or replace function public.geri_al(p_callsign text, p_sifre text)
returns json
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_sifre <> 'ta2iw-onay-2026' then
    return json_build_object('ok', false, 'hata', 'sifre');
  end if;

  update public.uyelik
     set status = 'pending',
         approved_at = null
   where upper(callsign) = upper(p_callsign);

  if not found then
    return json_build_object('ok', false, 'hata', 'bulunamadi');
  end if;

  return json_build_object('ok', true, 'callsign', upper(p_callsign));
end;
$$;

grant execute on function public.geri_al(text, text) to anon;
