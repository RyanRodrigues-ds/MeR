-- Rode no SQL Editor do Supabase. Contém as senhas: não publique este arquivo.
create extension if not exists pgcrypto with schema extensions;
create table reservas (
  id bigint generated always as identity primary key,
  tema text check (length(tema) <= 80),
  data_festa date not null,
  nome text not null check (length(nome) <= 80),
  telefone text not null check (length(telefone) <= 20),
  obs text check (length(obs) <= 500),
  turno text not null check (turno in ('Manhã','Tarde','Noite')),
  entrega boolean not null default false,
  endereco text check (length(endereco) <= 200),
  itens text check (length(itens) <= 500),
  status text not null default 'pendente' check (status in ('pendente','confirmado','cancelado')),
  criado_em timestamptz not null default now()
);
-- Um tema só pode ter uma reserva confirmada por data
create unique index uma_por_data on reservas (tema, data_festa) where status = 'confirmado';

alter table reservas enable row level security;
revoke all on reservas from anon, authenticated;

create table admins (nome text primary key, hash text not null, falhas int not null default 0, bloqueado_ate timestamptz);
create table sessoes (token uuid primary key default gen_random_uuid(), nome text not null references admins,
  expira timestamptz not null default now() + interval '12 hours');
alter table admins enable row level security;
alter table sessoes enable row level security;
revoke all on admins, sessoes from anon, authenticated;
insert into admins (nome, hash) values
  ('marilia', extensions.crypt('1512', extensions.gen_salt('bf'))),
  ('ryan', extensions.crypt('2709', extensions.gen_salt('bf')));

create function login(p_nome text, p_senha text) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare a admins; t uuid;
begin
  select * into a from admins where nome = p_nome for update;
  if not found or a.bloqueado_ate > now() then return null; end if;
  if a.hash = crypt(p_senha, a.hash) then
    update admins set falhas = 0, bloqueado_ate = null where nome = a.nome;
    insert into sessoes (nome) values (a.nome) returning token into t;
    return t;
  end if;
  update admins set falhas = (a.falhas + 1) % 5,
    bloqueado_ate = case when a.falhas >= 4 then now() + interval '15 minutes' end where nome = a.nome;
  return null;
end $$;

create function valida(p_token uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from sessoes where token = p_token and expira > now()) then raise exception 'sessão inválida'; end if;
end $$;
revoke execute on function valida(uuid) from public, anon, authenticated;

create function admin_listar(p_token uuid) returns setof reservas
language plpgsql security definer set search_path = public as $$
begin
  perform valida(p_token);
  return query select * from reservas where data_festa >= (now() at time zone 'America/Maceio')::date order by data_festa;
end $$;

create function admin_status(p_token uuid, p_id bigint, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform valida(p_token);
  update reservas set status = p_status where id = p_id;
end $$;

create function admin_reservar(p_token uuid, p_tema text, p_data date, p_turno text, p_nome text, p_telefone text, p_itens text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform valida(p_token);
  insert into reservas (tema, data_festa, turno, nome, telefone, itens, status)
  values (nullif(trim(p_tema), ''), p_data, p_turno, p_nome, p_telefone, p_itens, 'confirmado');
end $$;
grant execute on function login(text,text), admin_listar(uuid), admin_status(uuid,bigint,text),
  admin_reservar(uuid,text,date,text,text,text,text) to anon;

-- O cliente só cria pedidos pendentes, sem ler a tabela
create function criar_pedido(p_nome text, p_telefone text, p_data date, p_obs text, p_temas text[], p_turno text, p_entrega boolean, p_endereco text, p_itens text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_data < (now() at time zone 'America/Maceio')::date or coalesce(cardinality(p_temas),0) > 10
     or (coalesce(cardinality(p_temas),0) = 0 and coalesce(p_itens,'') = '')
     or (p_entrega and coalesce(trim(p_endereco),'') = '') then
    raise exception 'pedido inválido';
  end if;
  if exists (select 1 from reservas where status='confirmado' and data_festa=p_data and tema = any(p_temas)) then
    raise exception 'data ocupada';
  end if;
  insert into reservas (tema, data_festa, nome, telefone, obs, turno, entrega, endereco, itens)
  select t, p_data, p_nome, p_telefone, p_obs, p_turno, p_entrega, p_endereco, p_itens
  from unnest(case when coalesce(cardinality(p_temas),0) = 0 then array[null::text] else p_temas end) t;
end $$;

-- Expõe apenas tema e data, sem dados dos clientes
create function datas_ocupadas() returns table (tema text, data_festa date)
language sql stable security definer set search_path = public as $$
  select tema, data_festa from reservas where tema is not null and status='confirmado' and data_festa >= current_date
$$;
grant execute on function criar_pedido(text,text,date,text,text[],text,boolean,text,text), datas_ocupadas() to anon;
