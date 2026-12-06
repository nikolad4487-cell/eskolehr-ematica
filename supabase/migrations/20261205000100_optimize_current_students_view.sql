begin;
set local lock_timeout = '5s';

create index if not exists ematica_school_enrollment_current_lookup
on public.student_school_enrollments
  (student_id, (case when status = 'ACTIVE' then 0 else 1 end), enrolled_on desc, created_at desc);

create index if not exists ematica_class_enrollment_current_lookup
on public.student_class_enrollments
  (registry_student_id, (case when ematica_status = 'ACTIVE' then 0 else 1 end), school_year desc nulls last)
where registry_student_id is not null;

-- Keep the existing view columns and selection order. Look up only the
-- current enrollments of each student instead of sorting both entire tables.
create or replace view public.v_ematica_students_current as
select
  rs.id as registry_student_id,
  rs.first_name,
  rs.last_name,
  concat_ws(' ', rs.first_name, rs.last_name) as full_name,
  rs.date_of_birth,
  rs.oib,
  rs.email,
  rs.phone,
  rs.status as student_status,
  rs.ednevnik_student_id,
  rs.ednevnik_synced_at,
  rs.ednevnik_data_entry_blocked,
  lse.id as school_enrollment_id,
  coalesce(lse.school_id, c.school_id) as school_id,
  coalesce(s.name, class_school.name) as school_name,
  coalesce(lse.school_year_id, lce.school_year_id, c.school_year_id) as school_year_id,
  coalesce(sy.label, class_sy.label) as school_year_label,
  coalesce(lse.program_id, lce.program_id, c.program_id) as school_program_id,
  p.name as program_name,
  lse.status as school_enrollment_status,
  lse.enrolled_on,
  lse.exited_on,
  lse.exit_reason,
  lce.class_id,
  c.name as class_name,
  c.grade_level,
  c.section,
  lce.ematica_status as class_enrollment_status,
  coalesce(lce.ednevnik_data_entry_blocked, rs.ednevnik_data_entry_blocked) as data_entry_blocked,
  coalesce(s.education_level, class_school.education_level) as school_level,
  p.duration_years as program_duration_years
from public.registry_students rs
left join lateral (
  select sse.*
  from public.student_school_enrollments sse
  where sse.student_id = rs.id
  order by case when sse.status = 'ACTIVE' then 0 else 1 end,
           sse.enrolled_on desc, sse.created_at desc
  limit 1
) lse on true
left join public.schools s on s.id = lse.school_id
left join public.school_years sy on sy.id = lse.school_year_id
left join lateral (
  select sce.*
  from public.student_class_enrollments sce
  where sce.registry_student_id = rs.id
  order by case when sce.ematica_status = 'ACTIVE' then 0 else 1 end,
           sce.school_year desc nulls last
  limit 1
) lce on true
left join public.classes c on c.id = lce.class_id
left join public.schools class_school on class_school.id = c.school_id
left join public.school_years class_sy on class_sy.id = coalesce(lce.school_year_id, c.school_year_id)
left join public.programs p on p.id = coalesce(lse.program_id, lce.program_id, c.program_id);
commit;
