insert into public.projects (slug,name,category,status,sort_order)
values
('huqqa-lounge','Huqqa Lounge','Hospitality','draft',10),
('clap-farmanieh','Clap Farmanieh','Restaurant','draft',20),
('azulik','Azulik','Restaurant','draft',30),
('interney','Interney','Restaurant','draft',40),
('mayfair-niyavaran','Mayfair Niyavaran','Restaurant','draft',50),
('tissa','Tissa','Restaurant','draft',60),
('tomo','Tomo','Restaurant','draft',70),
('neptune','Neptune','Restaurant','draft',80),
('violab','Violab','Food & Beverage','draft',90),
('zouzou','Zouzou','Food & Beverage','draft',100),
('indochine','Indochine','Restaurant','draft',110),
('munchi','Munchi','Food brand','draft',120),
('puffy-patty','Puffy Patty','Food brand','draft',130)
on conflict (slug) do nothing;
