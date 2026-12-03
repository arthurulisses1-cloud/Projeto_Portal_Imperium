-- Vídeos de especialistas nas aulas do módulo "Arquitetura de Receita" (2026-12-03). 28 vídeos do YouTube, 1 a 3 por aula, curados em
-- content/academy/arquitetura-de-receita/videos-curadoria.md. Cada vídeo é um item do módulo logo após a aula (ordem = aula x 10 + 1..3).
-- Idempotente: roda de novo sem duplicar.

insert into academy_modulo_itens (modulo_id, titulo, resumo, tipo, video_url, ordem)
select m.id, v.titulo, v.resumo, 'video', v.video_url, v.ordem
from academy_modulos m
cross join (values
    ('Vídeo · Aula 01 · Jacco van der Kooij: Scaling sales from $1M to $10M', 'Freshsales, com Jacco (Winning by Design). Vídeo de apoio da aula "O que é arquitetura de receita", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=G_CHSsQWp28', 11),
    ('Vídeo · Aula 02 · Why CAC Payback Period Beats LTV/CAC (Datadog)', 'Run the Numbers, CJ Gustafson. Vídeo de apoio da aula "A matemática da receita", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=NNMubGgtQw4', 21),
    ('Vídeo · Aula 02 · The Ultimate SaaS Unit Economics Tutorial', 'Eric Andrews. Vídeo de apoio da aula "A matemática da receita", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=8eHInIdNfa0', 22),
    ('Vídeo · Aula 03 · Positioning in Crowded Markets (Obviously Awesome)', 'April Dunford, Wynter. Vídeo de apoio da aula "Mercado, ICP e posicionamento", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=j7gYVXjDePw', 31),
    ('Vídeo · Aula 03 · How to Nail Your Product Positioning', 'April Dunford, ProductLed. Vídeo de apoio da aula "Mercado, ICP e posicionamento", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=0dGps9fKO4Q', 32),
    ('Vídeo · Aula 04 · Mastering Go-To-Market Strategy with Carol Malakasis', 'Startups Decoded. Vídeo de apoio da aula "Go-to-market", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=jE8yxJdvBGs', 41),
    ('Vídeo · Aula 04 · Go-to-Market com Giovanni Salvador', 'Vamos de Vendas (Zoho CRM Brasil), fundador da SCIENT. Vídeo de apoio da aula "Go-to-market", em português.', 'https://www.youtube.com/watch?v=u4oisOMcvas', 42),
    ('Vídeo · Aula 04 · Panorama do Go-To-Market no Brasil 2026', 'HubSpot Brasil (webinar). Vídeo de apoio da aula "Go-to-market", em português.', 'https://www.youtube.com/watch?v=yeKAjqUSNAs', 43),
    ('Vídeo · Aula 05 · Alex Hormozi''s Value Equation & $100M Offers, Part 2', 'Young and Profiting (entrevista). Vídeo de apoio da aula "Oferta, preço e packaging", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=A53JTxlm7pM', 51),
    ('Vídeo · Aula 05 · One Job, One Package (SaaS Pricing)', 'Willingness to Pay. Vídeo de apoio da aula "Oferta, preço e packaging", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=2b67VUonQ8Q', 52),
    ('Vídeo · Aula 06 · How to Perform a World Class Discovery Call', 'Winning by Design. Vídeo de apoio da aula "Venda por valor", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=XZ_wT4Ev41M', 61),
    ('Vídeo · Aula 06 · The Art of Value Discovery and Value Conversations', 'LeveragePoint. Vídeo de apoio da aula "Venda por valor", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=YukV5_zOg7M', 62),
    ('Vídeo · Aula 07 · Create demand, not just sales', 'Chris Walker (Refine Labs), Typeform. Vídeo de apoio da aula "Arquitetura de demanda", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=o8OqbkD2jSM', 71),
    ('Vídeo · Aula 07 · Chris Walker: Winning Strategies For High-Growth B2B Companies', 'Leadership Learns Podcast. Vídeo de apoio da aula "Arquitetura de demanda", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=MXb42e9NRuQ', 72),
    ('Vídeo · Aula 08 · The Truth About MEDDICC: Sales Secrets from its Creator', 'Sales Gym (criador do método). Vídeo de apoio da aula "Processo comercial", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=uQ8GMbOlHdI', 81),
    ('Vídeo · Aula 08 · How to Design a Customer Centric Sales Process', 'Winning by Design. Vídeo de apoio da aula "Processo comercial", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=4RwMRsh1q_8', 82),
    ('Vídeo · Aula 09 · What Is A Pipeline Coverage Ratio', 'Sales for Life (complementar, nível médio). Vídeo de apoio da aula "Conversão e funil", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=sSKYs6aUO8w', 91),
    ('Vídeo · Aula 10 · Customer Success, de Nick Mehta, Dan Steinman e Lincoln Murphy', 'What You Will Learn. Vídeo de apoio da aula "Retenção e expansão", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=12p20BuowyA', 101),
    ('Vídeo · Aula 10 · The Ins and Outs of Customer Success w/ Lincoln Murphy', 'Revenue (podcast). Vídeo de apoio da aula "Retenção e expansão", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=tUfN5X23W1M', 102),
    ('Vídeo · Aula 11 · The True Cost of Sales Compensation', 'Qobra. Vídeo de apoio da aula "Pessoas, estrutura e incentivos", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=3HOYp6bgpMw', 111),
    ('Vídeo · Aula 11 · BDR e SDR explicados', 'Agendor, com Receita Previsível. Vídeo de apoio da aula "Pessoas, estrutura e incentivos", em português.', 'https://www.youtube.com/watch?v=2I-ISlimAjU', 112),
    ('Vídeo · Aula 12 · Pillars of Revenue Operations (RevOps) explained', 'TechCXO. Vídeo de apoio da aula "Dados, RevOps e governança", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=bDSMX4lScaE', 121),
    ('Vídeo · Aula 12 · Streamlining Forecasting and Pipeline Management for Revenue Ops', 'Outreach. Vídeo de apoio da aula "Dados, RevOps e governança", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=gIOAey--kGs', 122),
    ('Vídeo · Aula 13 · How I Forecast SaaS Revenue (after 1,000+ forecasts)', 'The SaaS CFO. Vídeo de apoio da aula "Modelagem financeira", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=_M3evLR7rHw', 131),
    ('Vídeo · Aula 13 · Bottom-Up Sales Forecasting Explained', 'Weflow. Vídeo de apoio da aula "Modelagem financeira", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=yZdcUdZgsk0', 132),
    ('Vídeo · Aula 14 · Maximizing the impact of outsourced SDRs: lessons from a CRO''s playbook', 'memoryBlueSales. Vídeo de apoio da aula "VaaS", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=mxlAy3BRFsY', 141),
    ('Vídeo · Aula 14 · How To Build Your Outbound Sales Process Through Predictable Revenue', 'Aaron Ross, GTMnow. Vídeo de apoio da aula "VaaS", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=c89JJ4RnMcc', 142),
    ('Vídeo · Aula 15 · Good Strategy/Bad Strategy: who succeeds in business?', 'Richard Rumelt, entrevista na News24. Vídeo de apoio da aula "Estratégia e portfólio", em inglês (ative a legenda).', 'https://www.youtube.com/watch?v=tL_sQddBtU4', 151)
) as v(titulo, resumo, video_url, ordem)
where m.titulo = 'Arquitetura de Receita'
  and not exists (select 1 from academy_modulo_itens i where i.modulo_id = m.id and i.video_url = v.video_url);

insert into schema_migrations (filename) values ('0130_academy_arquitetura_videos.sql')
on conflict (filename) do nothing;
