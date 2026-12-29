create table public.workspaces (
 owner uuid primary key references auth.users on delete cascade,
 revision bigint not null default 0 check (revision >= 0),
 template_version int not null default 1,
 updated_at timestamptz not null default now()
);
create table public.items (
 owner uuid not null references public.workspaces on delete cascade,
 id uuid not null, kind text not null, parent uuid, related uuid,
 data jsonb not null check (jsonb_typeof(data)='object' and length(data->>'title') between 1 and 300),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 primary key(owner,id),
 foreign key(owner,parent) references public.items(owner,id) deferrable initially deferred,
 foreign key(owner,related) references public.items(owner,id) deferrable initially deferred,
 check (parent<>id and related<>id),
 check (kind=data->>'kind' and id=(data->>'id')::uuid)
);
create index items_parent on public.items(owner,parent);
create index items_related on public.items(owner,related);
create index items_kind on public.items(owner,kind);
create index items_due on public.items(owner,(data->>'due'));
create unique index personal_profile on public.items(owner) where kind='Profile';
create unique index one_timer on public.items(owner) where kind='Session' and data->>'status'='Active' and coalesce(data->>'deleted','')='';
create table public.audit (
 id uuid primary key default gen_random_uuid(), owner uuid not null references public.workspaces on delete cascade,
 action text not null, changed int not null, created_at timestamptz not null default now()
);
create index audit_owner on public.audit(owner,created_at);
alter table public.workspaces enable row level security;
alter table public.items enable row level security;
alter table public.audit enable row level security;
revoke all on public.items,public.workspaces,public.audit from public,anon,authenticated;
grant select on public.items,public.workspaces,public.audit to authenticated;
grant all on public.items,public.workspaces,public.audit to service_role;
create policy own_workspace on public.workspaces for select to authenticated using (owner=(select auth.uid()));
create policy own_item on public.items for select to authenticated using (owner=(select auth.uid()));
create policy own_audit on public.audit for select to authenticated using (owner=(select auth.uid()));

-- Only the authenticated server handler can call this function.
create function public.commit_workspace(subject uuid, expected bigint, changes jsonb, replace_all boolean default false)
returns bigint language plpgsql security invoker set search_path='' as $$
declare v bigint;
begin
 insert into public.workspaces(owner) values(subject) on conflict do nothing;
 select revision into v from public.workspaces where owner=subject for update;
 if v<>expected then raise exception 'revision_conflict'; end if;
 if (select count(*) from public.audit where owner=subject and created_at>now()-interval '1 minute')>=180 then raise exception 'rate_limit'; end if;
 if replace_all then delete from public.items where owner=subject; end if;
 insert into public.items(owner,id,kind,parent,related,data)
 select subject,(x->>'id')::uuid,x->>'kind',nullif(x->>'parent','')::uuid,nullif(x->>'link','')::uuid,x
 from jsonb_array_elements(changes) x
 on conflict(owner,id) do update set parent=excluded.parent, related=excluded.related,data=excluded.data,updated_at=now()
 where items.kind=excluded.kind;
 if exists (
 with recursive lineage as (
 select id,parent,array[id] path,false as cycle from public.items where owner=subject and parent is not null
 union all
 select i.id,i.parent,l.path||i.id,i.id=any(l.path) from lineage l join public.items i on i.id=l.parent and i.owner=subject where not l.cycle and cardinality(l.path)<=101
 ) select 1 from lineage where cycle or cardinality(path)>101
 ) then raise exception 'invalid_hierarchy'; end if;
 update public.workspaces set revision=v+1,updated_at=now() where owner=subject;
 insert into public.audit(owner,action,changed) values(subject,case when replace_all then 'restore' when v=0 then 'seed' else 'edit' end,jsonb_array_length(changes));
 return v+1;
end $$;
revoke execute on function public.commit_workspace(uuid,bigint,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.commit_workspace(uuid,bigint,jsonb,boolean) to service_role;
create function public.read_workspace() returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('revision',coalesce((select revision from public.workspaces where owner=auth.uid()),0),
 'rows',coalesce((select jsonb_agg(data order by created_at,id) from public.items where owner=auth.uid()),'[]'::jsonb))
$$;
revoke execute on function public.read_workspace() from public,anon;
grant execute on function public.read_workspace() to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('evidence','evidence',false,3145728,array['image/png','image/jpeg','application/pdf','text/plain'])
on conflict(id) do nothing;
-- Uploads through the server only. Downloads require ownership.
create policy own_evidence on storage.objects for select to authenticated using (
bucket_id='evidence' and (storage.foldername(name))[1]=(select auth.uid())::text
);
