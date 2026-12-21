INSERT INTO public.profiles (id, full_name, role, class_level, created_at, updated_at, email, reg_no, section, subject, is_suspended)
SELECT
  seed.id::uuid,
  seed.full_name,
  seed.role,
  seed.class_level,
  seed.created_at::timestamptz,
  seed.updated_at::timestamptz,
  seed.email,
  seed.reg_no,
  seed.section,
  seed.subject,
  seed.is_suspended
FROM (VALUES
('0e3130ec-e061-4464-8754-fc96fd8b12dd', 'Vaidik', 'admin', 10, '2026-11-12 10:29:39.894554+00', '2026-11-12 10:53:27.297589+00', 'vaidikproboy@gmail.com', '204416', 'A', null, false), ('279203b7-5b19-441e-9f44-defd95fc6400', 'admin check', 'admin', 10, '2026-11-21 05:04:10.297855+00', '2026-11-21 05:04:10.644287+00', 'itxethicalhacker0009@gmail.com', '123456', 'A', null, false), ('282305e2-c223-4af6-bb4d-ff71fabeb1d5', 'Sourav Sarkar', 'admin', 10, '2026-11-16 11:47:18.933111+00', '2026-11-16 11:47:19.488387+00', 'sarkarsouravkumar5@gmail.com', '12345', 'A', null, false), ('28582e05-7191-4bf4-a805-cbba4f26703c', 'bhargow', 'admin', 10, '2026-11-03 18:02:10.940278+00', '2026-12-10 03:40:20.96763+00', 'bhargow80@gmail.com', '214456', 'A', null, false), ('5bf3508c-af3e-48f0-84d9-f3f10be2436f', 'Pragyan', 'admin', 10, '2026-11-12 10:29:09.346924+00', '2026-11-21 05:05:58.495805+00', 'prakharpragyan25@gmail.com', '174196', 'A', null, false), ('7d01e39a-e96b-4fc3-9f27-cef7c97e606a', 'Aditya', 'admin', 10, '2026-11-03 14:15:16.522774+00', '2026-11-13 10:36:12.303847+00', 'adityaalt9090@gmail.com', '204454', 'A', null, false), ('c58882cc-b90e-494a-a3c4-5f308c2d1db2', 'Reyan', 'teacher', 10, '2026-11-13 18:28:36.163874+00', '2026-11-16 16:47:16.986591+00', 'reyanm807@gmail.com', 'TCH-001', null, 'Mathematics', false)
) AS seed(id, full_name, role, class_level, created_at, updated_at, email, reg_no, section, subject, is_suspended)
JOIN auth.users ON auth.users.id = seed.id::uuid
WHERE NOT EXISTS (
  SELECT 1 FROM public.profiles existing
  WHERE existing.id <> seed.id::uuid
    AND ((NULLIF(BTRIM(existing.email), '') IS NOT NULL AND LOWER(BTRIM(existing.email)) = LOWER(BTRIM(seed.email)))
      OR (NULLIF(BTRIM(existing.reg_no), '') IS NOT NULL AND LOWER(BTRIM(existing.reg_no)) = LOWER(BTRIM(seed.reg_no))))
)
ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name, role = EXCLUDED.role, class_level = EXCLUDED.class_level, updated_at = EXCLUDED.updated_at, email = EXCLUDED.email, reg_no = EXCLUDED.reg_no, section = EXCLUDED.section, subject = EXCLUDED.subject, is_suspended = EXCLUDED.is_suspended;
