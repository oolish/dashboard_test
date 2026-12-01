-- CMS영재관 경영관리 대시보드 (데모) — Supabase schema
-- 모든 캠퍼스 단위 데이터는 가상. 금액 단위: 원(bigint)

create table if not exists dim_campus (
  campus_id    text primary key,          -- 예: 'DAECHI'
  campus_name  text not null,             -- 예: '대치캠퍼스(가상)'
  region       text not null,             -- 서울/경기/인천/부산/대구/대전/광주/세종
  ownership    text not null default '직영' check (ownership in ('직영','가맹')),
  open_date    date not null,
  size_weight  numeric(4,2) not null,
  capacity     int not null,
  is_active    boolean not null default true
);

create table if not exists dim_program (
  program_id    text primary key,
  program_name  text not null,
  monthly_fee   int not null,
  seat_share    numeric(4,3) not null
);

create table if not exists dim_account (
  account_code  text primary key,         -- 예: 'REV_TUITION'
  account_name  text not null,
  account_group text not null check (account_group in ('매출','직접비','배부')),
  disclosure_map text,                    -- 공시 계정 매핑 (예: '직영학원 수강료')
  sort_order    int not null
);

-- 계정 마스터 시드 (fact_pl, fact_budget 외래키용)
insert into dim_account (account_code, account_name, account_group, disclosure_map, sort_order) values
  ('REV_TUITION',     '수강료',        '매출',   '직영학원 수강료', 10),
  ('REV_MATERIAL',    '교재교구',      '매출',   '교재교구',        20),
  ('REV_OTHER',       '기타매출',      '매출',   null,              30),
  ('COST_INSTRUCTOR', '강사급여',      '직접비', '강사급여',        110),
  ('COST_STAFF',      '직원급여',      '직접비', '종업원급여',      120),
  ('COST_RENT',       '임차료·관리비', '직접비', null,              130),
  ('COST_DEPR',       '감가상각',      '직접비', '감가상각',        140),
  ('COST_MATERIAL',   '교재원가',      '직접비', null,              150),
  ('COST_AD',         '광고선전비',    '직접비', null,              160),
  ('COST_FEE',        '지급수수료',    '직접비', '지급수수료',      170),
  ('COST_OTHER',      '기타비용',      '직접비', null,              180),
  ('ALLOC_HQ',        '본사공통비 배부','배부',  null,              210)
on conflict (account_code) do nothing;

create table if not exists fact_pl (
  campus_id    text references dim_campus(campus_id),
  ym           text not null,             -- 'YYYY-MM'
  period_date  date not null,
  account_code text references dim_account(account_code),
  amount       bigint not null,
  primary key (campus_id, ym, account_code)
);

create table if not exists fact_budget (
  campus_id    text references dim_campus(campus_id),
  ym           text not null,
  period_date  date not null,
  account_code text references dim_account(account_code),
  amount       bigint not null,
  primary key (campus_id, ym, account_code)
);

create table if not exists fact_enrollment (
  campus_id    text references dim_campus(campus_id),
  ym           text not null,
  period_date  date not null,
  students_end int not null,              -- 2024-12 행은 기초 재원생 (new/withdrawals = 0)
  new_students int not null,
  withdrawals  int not null,              -- 항등식: students_end = 전월말 + new - withdrawals (seed에서 assert)
  primary key (campus_id, ym)
);

create table if not exists fact_program_revenue (
  campus_id    text references dim_campus(campus_id),
  ym           text not null,
  period_date  date not null,
  program_id   text references dim_program(program_id),
  seats        int not null,
  revenue      bigint not null,
  primary key (campus_id, ym, program_id)
);

create table if not exists ref_anchor (
  anchor_id text primary key,
  scope     text, metric text, period text,
  value     numeric, unit text, basis text,
  source    text, note text,
  source_grade text,                      -- 공시(2차인용) / 보도 / 증권사 / 역산 / 가정 / 공개정보
  source_url   text,
  verified_at  date,                      -- DART·기사 원문 직접 대조한 날짜
  used_in_validation boolean not null default false
);

create table if not exists ai_reports (
  id              uuid primary key default gen_random_uuid(),
  ym              text not null,
  content_md      text not null,
  model           text,
  created_by      uuid,                   -- auth.users.id (서버가 getUser로 확인한 값)
  input_json      jsonb,                  -- 서버가 계산해 모델에 넘긴 숫자 (재현·감사용)
  numbers_verified boolean not null default false,  -- 출력 숫자가 input_json 집합에 있는지 후처리 결과
  created_at      timestamptz not null default now()
);

-- 호출 제한용. 사용자별 최근 호출 수를 세서 /api/report가 차단한다. service_role만 접근.
create table if not exists report_calls (
  id          bigint generated always as identity primary key,
  user_id     uuid not null,
  created_at  timestamptz not null default now()
);
create index if not exists idx_report_calls_user on report_calls(user_id, created_at desc);
create index if not exists idx_reports_ym on ai_reports(ym, created_at desc);

create index if not exists idx_pl_ym on fact_pl(ym);
create index if not exists idx_budget_ym on fact_budget(ym);
create index if not exists idx_enr_ym on fact_enrollment(ym);

-- ===== 집계 뷰 =====
create or replace view v_campus_month as
select
  p.campus_id, p.ym, p.period_date,
  sum(p.amount) filter (where a.account_group = '매출')                 as revenue,
  sum(p.amount) filter (where p.account_code = 'REV_TUITION')          as tuition_revenue,
  sum(p.amount) filter (where a.account_group = '직접비')               as direct_cost,
  sum(p.amount) filter (where p.account_code = 'COST_INSTRUCTOR')      as instructor_cost,
  sum(p.amount) filter (where a.account_group = '배부')                 as allocated_cost
from fact_pl p join dim_account a using (account_code)
group by p.campus_id, p.ym, p.period_date;

create or replace view v_campus_month_budget as
select
  b.campus_id, b.ym,
  sum(b.amount) filter (where a.account_group = '매출')   as revenue_budget,
  sum(b.amount) filter (where a.account_group = '직접비') as direct_cost_budget,
  sum(b.amount) filter (where a.account_group = '배부')   as allocated_cost_budget
from fact_budget b join dim_account a using (account_code)
group by b.campus_id, b.ym;

create or replace view v_campus_kpi as
select
  m.campus_id, c.campus_name, c.region, c.open_date, m.ym, m.period_date,
  m.revenue, bb.revenue_budget,
  m.revenue - m.direct_cost                                   as contribution,
  m.revenue - m.direct_cost - m.allocated_cost                as operating_profit,
  bb.revenue_budget - bb.direct_cost_budget - bb.allocated_cost_budget as operating_profit_budget,
  m.instructor_cost, m.tuition_revenue,
  e.students_end, e.new_students, e.withdrawals,
  ep.students_end as students_prev   -- 2024-12 기초 행이 있어 2025-01도 값이 나온다
from v_campus_month m
join dim_campus c using (campus_id)
left join v_campus_month_budget bb on bb.campus_id = m.campus_id and bb.ym = m.ym
left join fact_enrollment e on e.campus_id = m.campus_id and e.ym = m.ym
left join fact_enrollment ep on ep.campus_id = m.campus_id
                            and ep.period_date = (m.period_date - interval '1 month')::date;

-- 브랜드(전체 캠퍼스) 월 합계. 실적이 없는 예산 전용 월(2026-11, 12)도 포함한다.
create or replace view v_brand_month as
with act as (
  select ym, sum(revenue) revenue, sum(direct_cost) direct_cost,
         sum(allocated_cost) allocated_cost, sum(instructor_cost) instructor_cost,
         sum(tuition_revenue) tuition_revenue
  from v_campus_month group by ym
), bud as (
  select ym, sum(revenue_budget) revenue_budget, sum(direct_cost_budget) direct_cost_budget,
         sum(allocated_cost_budget) allocated_cost_budget
  from v_campus_month_budget group by ym
), enr as (
  select ym, sum(students_end) students_end, sum(new_students) new_students,
         sum(withdrawals) withdrawals
  from fact_enrollment group by ym
)
select
  coalesce(act.ym, bud.ym) as ym,
  to_date(coalesce(act.ym, bud.ym) || '-01', 'YYYY-MM-DD') as period_date,
  act.revenue, act.direct_cost, act.allocated_cost, act.instructor_cost, act.tuition_revenue,
  bud.revenue_budget, bud.direct_cost_budget, bud.allocated_cost_budget,
  enr.students_end, enr.new_students, enr.withdrawals
from act
full join bud on bud.ym = act.ym
left join enr on enr.ym = coalesce(act.ym, bud.ym);

-- ===== RLS: 데모는 인증 사용자 읽기 전용 =====
-- 주의: Supabase Auth > Providers > Email에서 "Allow new users to sign up"을 반드시 끈다.
--       (켜져 있으면 누구나 가입해서 authenticated 권한으로 읽을 수 있다)
do $$
declare t text;
begin
  foreach t in array array['dim_campus','dim_program','dim_account','fact_pl','fact_budget',
                           'fact_enrollment','fact_program_revenue','ref_anchor','ai_reports']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists read_auth on %I', t);
    execute format('create policy read_auth on %I for select to authenticated using (true)', t);
  end loop;
end $$;
-- insert/update/delete 정책은 만들지 않는다 → service_role(서버, seed)만 쓰기 가능.
-- report_calls는 RLS만 켜고 정책을 두지 않는다 → 클라이언트(anon, authenticated)는 접근 불가.
alter table report_calls enable row level security;

-- 뷰는 호출자 권한으로 실행해 RLS를 우회하지 않게 한다 (Postgres 15+, Supabase 기본 충족)
alter view v_campus_month set (security_invoker = on);
alter view v_campus_month_budget set (security_invoker = on);
alter view v_campus_kpi set (security_invoker = on);
alter view v_brand_month set (security_invoker = on);

-- 익명(anon) 롤은 아무 것도 읽지 못하게 명시적으로 회수
revoke all on all tables in schema public from anon;
