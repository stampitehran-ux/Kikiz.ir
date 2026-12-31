do $$ begin
 if has_table_privilege('anon','public.project_audit_log','SELECT') or has_table_privilege('anon','public.project_audit_log','INSERT') then raise exception 'anon audit grants present';end if;
 if has_table_privilege('anon','public.projects','INSERT') or has_table_privilege('anon','public.projects','UPDATE') or has_table_privilege('anon','public.projects','DELETE') then raise exception 'anon project write grants present';end if;
 if not has_table_privilege('authenticated','public.project_audit_log','SELECT') or has_table_privilege('authenticated','public.project_audit_log','INSERT') or has_table_privilege('authenticated','public.project_audit_log','UPDATE') or has_table_privilege('authenticated','public.project_audit_log','DELETE') then raise exception 'audit authenticated grants incorrect';end if;
 if not has_table_privilege('authenticated','public.projects','INSERT') or not has_table_privilege('anon','public.projects','SELECT') then raise exception 'expected project grants missing';end if;
 if (select count(*) from pg_indexes where schemaname='public' and indexname in('projects_created_by_idx','projects_updated_by_idx','project_audit_actor_idx','editorial_audit_actor_idx','team_audit_actor_idx'))<>5 then raise exception 'covering indexes missing';end if;
end $$;
