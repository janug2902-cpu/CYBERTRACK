-- Restrict direct REST and Storage reads to sessions satisfying enrolled MFA.
create function public.assurance_ok() returns boolean language sql stable
security definer set search_path='' as $$
 select coalesce(auth.jwt()->>'aal','')='aal2' or not exists (
 select 1 from auth.mfa_factors where user_id=auth.uid() and status='verified')
$$;
revoke all on function public.assurance_ok() from public,anon;
grant execute on function public.assurance_ok() to authenticated;
alter policy own_workspace on public.workspaces using (owner=(select auth.uid()) and (select public.assurance_ok()));
alter policy own_item on public.items using (owner=(select auth.uid()) and (select public.assurance_ok()));
alter policy own_audit on public.audit using (owner=(select auth.uid()) and (select public.assurance_ok()));
alter policy own_evidence on storage.objects using (bucket_id='evidence' and (storage.foldername(name))[1]=(select auth.uid())::text and (select public.assurance_ok()));
create function public.take_upload_slot(subject uuid) returns boolean language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from public.workspaces where owner=subject for update;
 if not found or (select count(*) from public.audit where owner=subject and action='upload' and created_at>now()-interval '1 minute')>=15 then return false; end if;
 insert into public.audit(owner,action,changed) values(subject,'upload',1);
 return true;
end $$;
revoke execute on function public.take_upload_slot(uuid) from public,anon,authenticated;
grant execute on function public.take_upload_slot(uuid) to service_role;
