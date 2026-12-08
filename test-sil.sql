-- TA2IW: test kayitlarini sil (tek satir)
delete from public.uyelik where upper(callsign) in ('TA2TEST','TA2IW');
