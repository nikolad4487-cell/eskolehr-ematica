begin;

create or replace function public.import_registry_workbook(class_id text, rows jsonb, preview boolean, replace_birth_dates boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  item jsonb;
  matched record;
  birth_dates date[] := '{}';
  gender_values text[] := '{}';
  expected integer := 0;
  saved integer;
  student uuid;
  birth_date date;
  gender_value text;
  seen uuid[] := '{}';
  max_rows integer := case when class_id is null then 2000 else 200 end;
  row_index integer := 0;
  dates integer := 0;
  genders integer := 0;
begin
  if preview is null or replace_birth_dates is null or jsonb_typeof(rows) is distinct from 'array' then
    raise exception 'Neispravna datoteka.';
  end if;
  if jsonb_array_length(rows) not between 1 and max_rows then
    raise exception 'Datoteka mora sadržavati od 1 do % učenika.', max_rows;
  end if;
  if not exists (
    select 1 from public.registry_workbook_classes() c where class_id is null or c.id=class_id
  ) then
    raise exception 'Razred nije dostupan.' using errcode='42501';
  end if;

  for item,row_index in
    select value,ordinality::integer
    from jsonb_array_elements(rows) with ordinality
  loop
    begin
      student := (item->>'ucenik_id')::uuid;
      birth_date := nullif(item->>'datum_rodenja','')::date;
    exception when data_exception then
      raise exception 'Zapis %: neispravan ID učenika ili datum rođenja.', row_index;
    end;
    gender_value := nullif(item->>'spol','');
    if student is null or student=any(seen) then
      raise exception 'Zapis %: nedostaje ID učenika ili se ID ponavlja.', row_index;
    end if;
    seen := array_append(seen,student);
    if birth_date is not null and (
      (item->>'datum_rodenja') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      or birth_date not between date '1900-01-01' and current_date
    ) then
      raise exception 'Zapis %: neispravan datum rođenja.', row_index;
    end if;
    if gender_value is not null and gender_value not in ('M','Ž') then
      raise exception 'Zapis %: spol mora biti M ili Ž.', row_index;
    end if;

    birth_dates := array_append(birth_dates,birth_date);
    gender_values := array_append(gender_values,gender_value);
  end loop;

  if not preview then
    perform 1 from public.registry_students s where s.id=any(seen) order by s.id for update;
  end if;

  for matched in
    with allowed_classes as materialized (
      select c.id from public.registry_workbook_classes() c where class_id is null or c.id=class_id
    )
    select i.row_index,i.birth_date,i.gender_value,s.id,s.date_of_birth,s.gender,
      exists (
        select 1 from public.student_class_enrollments e
        join allowed_classes c on c.id=e.class_id
        where e.status='ACTIVE' and e.registry_student_id=s.id
        union all
        select 1 from public.student_class_enrollments e
        join allowed_classes c on c.id=e.class_id
        where e.status='ACTIVE' and e.registry_student_id is null and e.student_id=s.ednevnik_student_id
      ) as allowed
    from unnest(seen,birth_dates,gender_values) with ordinality i(id,birth_date,gender_value,row_index)
    left join public.registry_students s on s.id=i.id
    order by i.row_index
  loop
    if not matched.allowed then
      raise exception 'Zapis %: učenik nije na popisu odabranih razreda.', matched.row_index;
    end if;
    birth_date := matched.birth_date;
    gender_value := matched.gender_value;
    if not replace_birth_dates and birth_date is not null and matched.date_of_birth is not null and matched.date_of_birth<>birth_date then
      raise exception 'Zapis %: u e-Matici već postoji drugačiji datum rođenja.', matched.row_index;
    end if;
    if gender_value is not null and nullif(matched.gender,'') is not null and matched.gender<>gender_value then
      raise exception 'Zapis %: u e-Matici već postoji drugačija oznaka spola.', matched.row_index;
    end if;
    if birth_date is not null and matched.date_of_birth is distinct from birth_date then dates := dates+1; end if;
    if gender_value is not null and nullif(matched.gender,'') is null then genders := genders+1; end if;
    if (birth_date is not null and matched.date_of_birth is distinct from birth_date)
      or (gender_value is not null and nullif(matched.gender,'') is null) then
      expected := expected+1;
    end if;
  end loop;

  if not preview and expected>0 then
    with allowed_classes as materialized (
      select c.id from public.registry_workbook_classes() c where class_id is null or c.id=class_id
    )
    update public.registry_students s
    set date_of_birth=case when replace_birth_dates then coalesce(i.birth_date,s.date_of_birth) else coalesce(s.date_of_birth,i.birth_date) end,
        gender=case when i.gender_value is not null then coalesce(nullif(s.gender,''),i.gender_value) else s.gender end
    from unnest(seen,birth_dates,gender_values) i(id,birth_date,gender_value)
    where s.id=i.id and ((i.birth_date is not null and s.date_of_birth is distinct from i.birth_date)
      or (i.gender_value is not null and nullif(s.gender,'') is null))
      and exists (
        select 1 from public.student_class_enrollments e
        join allowed_classes c on c.id=e.class_id
        where e.status='ACTIVE' and e.registry_student_id=s.id
        union all
        select 1 from public.student_class_enrollments e
        join allowed_classes c on c.id=e.class_id
        where e.status='ACTIVE' and e.registry_student_id is null and e.student_id=s.ednevnik_student_id
      );
    get diagnostics saved = row_count;
    if expected<>saved then
      raise exception 'Pristup ili popis učenika se promijenio. Ponovno provjerite Excel.';
    end if;
  end if;
  return jsonb_build_object('dates',dates,'genders',genders);
end $$;

revoke all on function public.import_registry_workbook(text,jsonb,boolean,boolean) from public,anon;
grant execute on function public.import_registry_workbook(text,jsonb,boolean,boolean) to authenticated;

notify pgrst, 'reload schema';

commit;
