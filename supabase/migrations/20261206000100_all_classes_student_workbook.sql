begin;

create or replace function public.registry_workbook_students(class_id text)
returns table (ucenik_id uuid, ime text, prezime text, datum_rodenja date, spol text)
language plpgsql stable security invoker set search_path='' as $$
begin
  if not exists (
    select 1 from public.registry_workbook_classes() c where class_id is null or c.id=class_id
  ) then
    raise exception 'Razred nije dostupan.' using errcode='42501';
  end if;
  return query
    select s.id,s.first_name::text,s.last_name::text,s.date_of_birth,s.gender
    from public.registry_students s
    where exists (
      select 1 from public.student_class_enrollments e
      join public.registry_workbook_classes() c on c.id=e.class_id
      where (registry_workbook_students.class_id is null or e.class_id=registry_workbook_students.class_id)
        and (e.registry_student_id=s.id or (e.registry_student_id is null and e.student_id=s.ednevnik_student_id))
        and e.status='ACTIVE'
    )
    order by s.last_name,s.first_name,s.id
    limit (case when class_id is null then 2001 else 201 end);
end $$;

create or replace function public.import_registry_workbook(class_id text, rows jsonb, preview boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  item jsonb;
  matched record;
  student uuid;
  birth_date date;
  gender_value text;
  seen uuid[] := '{}';
  valid_students uuid[];
  max_rows integer := case when class_id is null then 2000 else 200 end;
  row_index integer := 0;
  dates integer := 0;
  genders integer := 0;
begin
  if preview is null or jsonb_typeof(rows) is distinct from 'array' then
    raise exception 'Neispravna datoteka.';
  end if;
  if jsonb_array_length(rows) not between 1 and max_rows then
    raise exception 'Datoteka mora sadržavati od 1 do % učenika.', max_rows;
  end if;
  select coalesce(array_agg(s.ucenik_id),'{}') into valid_students from public.registry_workbook_students(class_id) s;
  if cardinality(valid_students)>max_rows then
    raise exception 'Odabir sadrži više od % učenika.', max_rows;
  end if;

  -- Lock rows in a consistent order when two workbooks overlap.
  for item,row_index in
    select value,ordinality::integer
    from jsonb_array_elements(rows) with ordinality
    order by value->>'ucenik_id',ordinality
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

    if not (student=any(valid_students)) then
      raise exception 'Zapis %: učenik nije na popisu odabranih razreda.', row_index;
    end if;
    if not preview then
      perform 1 from public.registry_students s where s.id=student for update;
    end if;
    select s.date_of_birth,s.gender into matched from public.registry_students s where s.id=student;
    if not found then
      raise exception 'Zapis %: učenik više nije dostupan.', row_index;
    end if;
    if birth_date is not null and matched.date_of_birth is not null and matched.date_of_birth<>birth_date then
      raise exception 'Zapis %: u e-Matici već postoji drugačiji datum rođenja.', row_index;
    end if;
    if gender_value is not null and nullif(matched.gender,'') is not null and matched.gender<>gender_value then
      raise exception 'Zapis %: u e-Matici već postoji drugačija oznaka spola.', row_index;
    end if;

    if birth_date is not null and matched.date_of_birth is null then dates := dates+1; end if;
    if gender_value is not null and nullif(matched.gender,'') is null then genders := genders+1; end if;
    if not preview and ((birth_date is not null and matched.date_of_birth is null)
      or (gender_value is not null and nullif(matched.gender,'') is null)) then
      update public.registry_students s
      set date_of_birth=coalesce(s.date_of_birth,birth_date),
          gender=case when gender_value is not null then coalesce(nullif(s.gender,''),gender_value) else s.gender end
      where s.id=student and exists (
        select 1 from public.student_class_enrollments e
        join public.classes c on c.id=e.class_id
        join public.registry_workbook_classes() allowed on allowed.id=c.id
        where (import_registry_workbook.class_id is null or e.class_id=import_registry_workbook.class_id)
          and (e.registry_student_id=student or (e.registry_student_id is null and e.student_id=s.ednevnik_student_id))
          and e.status='ACTIVE'
      );
      if not found then
        raise exception 'Zapis %: učenik više nije dostupan za unos.', row_index;
      end if;
    end if;
  end loop;
  return jsonb_build_object('dates',dates,'genders',genders);
end $$;

revoke all on function public.registry_workbook_classes(),public.registry_workbook_students(text),public.import_registry_workbook(text,jsonb,boolean) from public,anon;
grant execute on function public.registry_workbook_classes(),public.registry_workbook_students(text),public.import_registry_workbook(text,jsonb,boolean) to authenticated;

commit;
