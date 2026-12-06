-- Restore a licensed Netflix still and a reviewed YOUKU cover.
update public.sb99_preview_watch_snapshot
set payload=jsonb_set(
  jsonb_set(payload,'{posterReview,approved}',
    $reviews${"wikimedia:170417474":"https://thumb.wikimedia.org/wikipedia/commons/thumb/4/4b/Sol_Levante_paint_cut_043.png/330px-Sol_Levante_paint_cut_043.png","screening:apotheosis":"https://i.ytimg.com/vi/Rec_iuK9T3s/hqdefault.jpg"}$reviews$::jsonb || (payload->'posterReview'->'approved')),
  '{posterReview,blocked}',
    case when (payload->'posterReview'->'blocked') ? 'https://i.ytimg.com/vi/zg9_4sqvEpI/hqdefault.jpg'
      then payload->'posterReview'->'blocked'
      else (payload->'posterReview'->'blocked') || jsonb_build_array('https://i.ytimg.com/vi/zg9_4sqvEpI/hqdefault.jpg') end)
where id='additional' and jsonb_typeof(payload->'posterReview'->'approved')='object'
  and jsonb_typeof(payload->'posterReview'->'blocked')='array';
