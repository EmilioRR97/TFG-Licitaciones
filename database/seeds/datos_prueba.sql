-- ============================================================
-- Datos de prueba — Licicar.com
-- Contraseña para todos los usuarios: "Prueba1234!"
-- ============================================================

-- Limpiar datos previos (en orden para respetar FK)
TRUNCATE notificaciones, documentos,
         solicitudes_participacion, vehiculos_licitacion,
         vehiculos, licitaciones, usuarios, concesionarios
RESTART IDENTITY CASCADE;

-- ──────────────────────────────────────────────
-- Concesionarios
-- ──────────────────────────────────────────────

INSERT INTO concesionarios (nombre, cif, ciudad, provincia, telefono, email, activo) VALUES
  ('AutoNorte Madrid S.L.',           'B12345678', 'Madrid',         'Madrid',         '910001001', 'contacto@autonorte.com',       true),
  ('Grupo Motor Sur S.A.',            'A87654321', 'Sevilla',        'Sevilla',        '954002002', 'contacto@motorsur.com',        true),
  ('Vehículos del Este Canarias',     'B11223344', 'Las Palmas',     'Las Palmas',     '928003003', 'contacto@vestecan.com',        true),
  ('Auto Levante Premium S.L.',       'B55667788', 'Valencia',       'Valencia',       '963004004', 'contacto@autolevante.com',     true),
  ('Concesur Málaga S.A.',            'A22334455', 'Málaga',         'Málaga',         '952005005', 'info@concesurmalaga.com',      true),
  ('Galicia Auto Group S.L.',         'B66778899', 'Vigo',           'Pontevedra',     '986006006', 'info@galiciaauto.com',         true),
  ('Norte Motor Bilbao S.A.',         'A33445566', 'Bilbao',         'Vizcaya',        '944007007', 'contacto@nortemotor.com',      true),
  ('Aragón Vehículos S.L.',           'B77889900', 'Zaragoza',       'Zaragoza',       '976008008', 'info@aragonvehiculos.com',     true),
  ('Mediterráneo Cars S.L.',          'B44556677', 'Alicante',       'Alicante',       '965009009', 'info@medcars.com',             true),
  ('CastillaFleet Valladolid S.A.',   'A55667788', 'Valladolid',     'Valladolid',     '983010010', 'flota@castillafleet.com',      true),
  ('Canarias Motor Sur S.L.',         'B88990011', 'Santa Cruz',     'Tenerife',       '922011011', 'info@canariasmotor.com',       false),
  ('Extremadura Autos S.L.',          'B99001122', 'Badajoz',        'Badajoz',        '924012012', 'contacto@extremaautos.com',    true);

-- ──────────────────────────────────────────────
-- Usuarios
-- ──────────────────────────────────────────────

-- Admin
INSERT INTO usuarios (nombre, email, contrasena_hash, rol) VALUES
  ('Admin Licicar', 'admin@licicar.com',
   '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'admin');

-- Clientes (uno o dos por concesionario)
INSERT INTO usuarios (nombre, email, contrasena_hash, rol, concesionario_id) VALUES
  ('Carlos Martínez',    'carlos@autonorte.com',       '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente',  1),
  ('Laura Gómez',        'laura@autonorte.com',         '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente',  1),
  ('Ana López',          'ana@motorsur.com',             '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente',  2),
  ('Pedro Santana',      'pedro@vestecan.com',           '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente',  3),
  ('María Fernández',    'maria@autolevante.com',        '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente',  4),
  ('Javier Ruiz',        'javier@concesurmalaga.com',    '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente',  5),
  ('Sofía Castro',       'sofia@galiciaauto.com',        '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente',  6),
  ('Iñaki Urrutia',      'inaki@nortemotor.com',         '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente',  7),
  ('Raquel Herrero',     'raquel@aragonvehiculos.com',   '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente',  8),
  ('Tomás Vidal',        'tomas@medcars.com',            '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente',  9),
  ('Beatriz Nieto',      'beatriz@castillafleet.com',    '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente', 10),
  ('Diego Pacheco',      'diego@canariasmotor.com',      '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente', 11),
  ('Elena Romero',       'elena@extremaautos.com',       '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente', 12),
  ('Marcos Iglesias',    'marcos@motorsur.com',          '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente',  2),
  ('Cristina Morales',   'cristina@nortemotor.com',      '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente',  7),
  ('Roberto Delgado',    'roberto@castillafleet.com',    '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente', 10),
  ('Natalia Serrano',    'natalia@autolevante.com',      '$2a$12$eJ3G.vC6pH8Z32ctp9UOfeCkb0RhEAYmY8HoAXseLwoVC5caH16qC', 'cliente',  4);

-- ──────────────────────────────────────────────
-- Licitaciones
-- ──────────────────────────────────────────────

INSERT INTO licitaciones (referencia, titulo, descripcion, estado, presupuesto_base, fecha_publicacion, fecha_limite, concesionario_id) VALUES
  ('LIC-2024-001',
   'Adquisición de turismos para flota municipal — Madrid',
   'Suministro de 10 vehículos turismo para la flota del Ayuntamiento de Madrid. Se requieren vehículos de bajo consumo con etiqueta ECO o Cero emisiones.',
   'disponible', 280000.00, '2024-01-15', '2024-06-30', 1),

  ('LIC-2024-002',
   'Furgonetas comerciales para empresa de reparto — Sevilla',
   'Adquisición de 5 furgonetas de carga para empresa de logística con sede en Sevilla. Carga útil mínima 800 kg.',
   'en_proceso', 95000.00, '2024-01-20', '2024-07-15', 2),

  ('LIC-2024-003',
   'Flota de SUV para empresa turística — Canarias',
   'Suministro de 3 vehículos SUV para empresa de turismo activo en Gran Canaria.',
   'aceptada', 120000.00, '2023-11-01', '2024-03-15', 3),

  ('LIC-2024-004',
   'Turismos híbridos para administración pública — Valencia',
   'Renovación de flota de 8 turismos híbridos para organismo público de la Comunitat Valenciana.',
   'disponible', 220000.00, '2024-02-01', '2024-08-31', 4),

  ('LIC-2024-005',
   'Furgonetas frigoríficas para distribuidor alimentario — Madrid',
   'Suministro de 4 furgonetas con equipo frigorífico para empresa de distribución alimentaria en Madrid.',
   'solicitada', 140000.00, '2024-03-01', '2024-09-30', 1),

  ('LIC-2024-006',
   'Vehículos eléctricos para empresa tecnológica — Barcelona',
   'Adquisición de 6 turismos eléctricos 100% para empresa del sector tecnológico con sede en Barcelona.',
   'presentada', 180000.00, '2024-02-15', '2024-07-31', 2),

  ('LIC-2024-007',
   'Vehículos todoterreno para Diputación Provincial — Málaga',
   'Adquisición de 4 vehículos todoterreno para labores de mantenimiento de carreteras provinciales.',
   'disponible', 160000.00, '2024-03-10', '2024-09-10', 5),

  ('LIC-2024-008',
   'Flota de turismos para empresa constructora — Vigo',
   'Suministro de 7 turismos de segmento medio para directivos y técnicos de empresa constructora.',
   'en_proceso', 175000.00, '2024-02-20', '2024-08-20', 6),

  ('LIC-2024-009',
   'Furgonetas para servicio municipal de limpieza — Bilbao',
   'Adquisición de 6 furgonetas de carga para el servicio de limpieza viaria del Ayuntamiento de Bilbao.',
   'aceptada', 108000.00, '2023-12-01', '2024-04-30', 7),

  ('LIC-2024-010',
   'Turismos para Comunidad Autónoma de Aragón',
   'Renovación de 12 turismos para distintas consejerías del Gobierno de Aragón. Etiqueta mínima ECO.',
   'presentada', 312000.00, '2024-01-25', '2024-07-25', 8),

  ('LIC-2024-011',
   'Vehículos eléctricos para empresa hotelera — Alicante',
   'Adquisición de 5 vehículos eléctricos de representación para cadena hotelera de la Costa Blanca.',
   'disponible', 195000.00, '2024-04-01', '2024-10-01', 9),

  ('LIC-2024-012',
   'Furgonetas para empresa de mensajería — Valladolid',
   'Suministro de 8 furgonetas compactas para empresa de última milla en Valladolid y alrededores.',
   'rechazada', 144000.00, '2023-10-15', '2024-02-15', 10),

  ('LIC-2024-013',
   'SUV para empresa agrícola — Extremadura',
   'Adquisición de 3 vehículos SUV 4x4 para labores de supervisión de explotaciones agrícolas.',
   'disponible', 105000.00, '2024-04-10', '2024-10-10', 12),

  ('LIC-2024-014',
   'Microbuses para colegio concertado — Madrid',
   'Suministro de 2 microbuses de 16 plazas para transporte escolar en centro educativo de Madrid.',
   'solicitada', 90000.00, '2024-03-20', '2024-09-20', 1),

  ('LIC-2024-015',
   'Turismos para gestoría y despacho de abogados — Sevilla',
   'Adquisición de 4 turismos de gama alta para uso de socios de despacho profesional en Sevilla.',
   'en_proceso', 128000.00, '2024-02-28', '2024-08-28', 2),

  ('LIC-2024-016',
   'Furgonetas para empresa de mudanzas — Bilbao',
   'Suministro de 3 furgonetas grandes para empresa de mudanzas con base en Bilbao.',
   'disponible', 81000.00, '2024-04-15', '2024-10-15', 7),

  ('LIC-2024-017',
   'Vehículos híbridos enchufables para empresa farmacéutica — Valencia',
   'Adquisición de 10 turismos híbridos enchufables para red de visitadores médicos en la Comunitat Valenciana.',
   'aceptada', 350000.00, '2023-09-01', '2024-01-31', 4),

  ('LIC-2024-018',
   'Furgones para empresa de catering — Málaga',
   'Suministro de 4 furgones isotérmicos para distribución de catering en eventos y hostelería.',
   'solicitada', 112000.00, '2024-03-25', '2024-09-25', 5),

  ('LIC-2024-019',
   'Turismos para empresa de seguros — Zaragoza',
   'Adquisición de 6 turismos de segmento D para peritos y comerciales de compañía aseguradora.',
   'disponible', 162000.00, '2024-04-20', '2024-10-20', 8),

  ('LIC-2024-020',
   'Vehículos de emergencia para empresa de seguridad — Alicante',
   'Suministro de 5 todoterrenos preparados para intervención rápida para empresa de seguridad privada.',
   'en_proceso', 225000.00, '2024-03-05', '2024-09-05', 9),

  ('LIC-2024-021',
   'Flota de camionetas para empresa de telecomunicaciones — Vigo',
   'Adquisición de 9 pick-up doble cabina para técnicos de instalación de fibra óptica.',
   'presentada', 270000.00, '2024-01-30', '2024-07-30', 6),

  ('LIC-2024-022',
   'Turismos eléctricos para ayuntamiento — Valladolid',
   'Renovación parcial de flota municipal con 5 turismos de cero emisiones.',
   'rechazada', 175000.00, '2023-11-15', '2024-03-15', 10),

  ('LIC-2024-023',
   'Furgonetas para taller de mantenimiento industrial — Badajoz',
   'Suministro de 4 furgonetas taller equipadas con módulo de herramientas para empresa de mantenimiento.',
   'disponible', 96000.00, '2024-04-25', '2024-10-25', 12),

  ('LIC-2024-024',
   'Autobuses para empresa de transporte escolar — Madrid',
   'Adquisición de 3 autobuses de 50 plazas con sistema de climatización y cinturones de seguridad.',
   'solicitada', 420000.00, '2024-03-15', '2024-09-15', 1),

  ('LIC-2024-025',
   'Vehículos de lujo para empresa de rent-a-car premium — Málaga',
   'Suministro de 8 vehículos de alta gama para flota de alquiler VIP en Costa del Sol.',
   'en_proceso', 480000.00, '2024-02-10', '2024-08-10', 5);

-- ──────────────────────────────────────────────
-- Vehículos por licitación
-- ──────────────────────────────────────────────

INSERT INTO vehiculos_licitacion (licitacion_id, marca, modelo, version, cantidad, precio_unitario) VALUES
  (1,  'Volkswagen', 'Passat',        'Business 2.0 TDI 150cv',        10,  28000.00),
  (2,  'Ford',       'Transit',       'Custom L1 Trend',                 5,  19000.00),
  (3,  'Seat',       'Tarraco',       'FR 2.0 TSI 4Drive',               3,  40000.00),
  (4,  'Toyota',     'Corolla',       'Active Tech 1.8 HSD',             8,  27500.00),
  (5,  'Peugeot',    'Partner',       'Premium 1.5 BlueHDI Frigorifico', 4,  22000.00),
  (6,  'Renault',    'Megane',        'E-Tech Electric 220cv',           6,  30000.00),
  (7,  'Toyota',     'Land Cruiser',  '2.8 D-4D GX',                     4,  40000.00),
  (8,  'BMW',        'Serie 5',       '520d Business',                   7,  25000.00),
  (9,  'Citroën',    'Berlingo',      'Furgón XL BlueHDi 100',           6,  18000.00),
  (10, 'Seat',       'Leon',          'FR 1.5 TSI 150cv',               12,  26000.00),
  (11, 'Tesla',      'Model 3',       'Long Range AWD',                   5,  39000.00),
  (12, 'Renault',    'Trafic',        'Furgón dCi 120cv',                8,  18000.00),
  (13, 'Mitsubishi', 'Eclipse Cross', '2.4 PHEV 4WD',                    3,  35000.00),
  (14, 'Mercedes',   'Sprinter',      '316 CDI Microbus 16pl',           2,  45000.00),
  (15, 'Audi',       'A6',            '40 TDI S-Tronic',                 4,  32000.00),
  (16, 'Ford',       'Transit',       'Custom L2 H2 Trend',              3,  27000.00),
  (17, 'Volkswagen', 'Passat GTE',    'Hybrid 218cv',                   10,  35000.00),
  (18, 'Volkswagen', 'Crafter',       'Furgón L3H3 TDI 140cv',           4,  28000.00),
  (19, 'Toyota',     'Camry',         'Hybrid Executive',                6,  27000.00),
  (20, 'Toyota',     'Land Cruiser',  '300 GX 3.3 D',                    5,  45000.00),
  (21, 'Ford',       'Ranger',        'Wildtrak 2.0 EcoBlue 4x4',        9,  30000.00),
  (22, 'Volkswagen', 'ID.4',          'Pro Performance 204cv',           5,  35000.00),
  (23, 'Citroën',    'Jumpy',         'Furgón M BlueHDi 120',            4,  24000.00),
  (24, 'Mercedes',   'Citaro',        'G LE Ü bus 50pl',                 3, 140000.00),
  (25, 'BMW',        'Serie 7',       '740d xDrive M Sport',             4,  80000.00),
  (25, 'Mercedes',   'Clase S',       'S 400d 4MATIC',                   4,  80000.00);

-- ──────────────────────────────────────────────
-- Solicitudes de participación
-- ──────────────────────────────────────────────
-- usuario_id: 2=Carlos(c1), 3=Laura(c1), 4=Ana(c2), 5=Pedro(c3),
--             6=María(c4), 7=Javier(c5), 8=Sofía(c6), 9=Iñaki(c7),
--             10=Raquel(c8), 11=Tomás(c9), 12=Beatriz(c10), 14=Elena(c12)
--             15=Marcos(c2), 16=Cristina(c7), 17=Roberto(c10), 18=Natalia(c4)

INSERT INTO solicitudes_participacion (licitacion_id, usuario_id, estado, comentario, respuesta) VALUES
  -- LIC-002 (en_proceso) — Grupo Motor Sur
  (2,  4, 'en_proceso',
   'Tenemos experiencia en suministro de flotas comerciales. Stock disponible.',
   'Solicitud aceptada. Tramitando documentación técnica.'),

  -- LIC-003 (aceptada) — Vehículos del Este Canarias
  (3,  5, 'viable',
   'Disponemos del modelo exacto solicitado con entrega inmediata.',
   'Viabilidad confirmada. Procedemos con la presentación.'),

  -- LIC-005 (solicitada) — AutoNorte
  (5,  2, 'pendiente',
   'Muy interesados. Podemos cumplir el plazo requerido.', NULL),

  -- LIC-006 (presentada) — Motor Sur
  (6,  4, 'en_proceso',
   'Contamos con los vehículos eléctricos requeridos en stock.',
   'En proceso de elaboración de la oferta técnica.'),

  -- LIC-008 (en_proceso) — Galicia Auto
  (8,  8, 'en_proceso',
   'Stock disponible de los modelos solicitados. Entrega en 3 semanas.',
   'Solicitud en estudio. Contactaremos para detalles.'),

  -- LIC-009 (aceptada) — Norte Motor
  (9,  9, 'viable',
   'Disponemos de las unidades necesarias.',
   'Oferta aceptada. Contrato en preparación.'),

  -- LIC-010 (presentada) — Aragón Vehículos
  (10, 10, 'en_proceso',
   'Podemos suministrar todos los modelos requeridos con etiqueta ECO.',
   'Oferta elaborada y presentada.'),

  -- LIC-014 (solicitada) — AutoNorte segunda solicitud
  (14, 3, 'en_estudio',
   'Tenemos experiencia en suministro de vehículos escolares.',
   'Estudiando la viabilidad del suministro.'),

  -- LIC-015 (en_proceso) — Motor Sur
  (15, 15, 'en_proceso',
   'Disponemos de los modelos de alta gama solicitados.',
   'Solicitud viable. Elaborando oferta.'),

  -- LIC-017 (aceptada) — Auto Levante
  (17, 6, 'viable',
   'Stock completo disponible. Condiciones especiales para flota.',
   'Licitación adjudicada. Contrato firmado.'),

  -- LIC-018 (solicitada) — Concesur Málaga
  (18, 7, 'pendiente',
   'Disponemos de furgones isotérmicos homologados para transporte alimentario.', NULL),

  -- LIC-020 (en_proceso) — Mediterráneo Cars
  (20, 11, 'en_proceso',
   'Contamos con los vehículos requeridos y experiencia en flotas de seguridad.',
   'Solicitud viable. Preparando documentación.'),

  -- LIC-021 (presentada) — Galicia Auto
  (21, 8, 'en_proceso',
   'Tenemos el modelo Ranger en stock. Entrega inmediata.',
   'Oferta técnica presentada al cliente.'),

  -- LIC-024 (solicitada) — AutoNorte
  (24, 2, 'en_estudio',
   'Trabajamos con Mercedes-Benz para suministro de autobuses escolares.',
   'Revisando especificaciones técnicas del pliego.'),

  -- LIC-025 (en_proceso) — Concesur Málaga
  (25, 7, 'en_proceso',
   'Somos distribuidores oficiales de BMW y Mercedes en la zona. Alta disponibilidad.',
   'Solicitud aceptada. Preparando propuesta VIP.');

-- ──────────────────────────────────────────────
-- Notificaciones
-- ──────────────────────────────────────────────

INSERT INTO notificaciones (usuario_id, tipo, titulo, mensaje) VALUES
  (2,  'nueva_licitacion',      'Nueva licitación disponible',
   'Se ha publicado LIC-2024-001: Adquisición de turismos para flota municipal de Madrid.'),
  (2,  'solicitud_actualizada', 'Solicitud en estudio',
   'Tu solicitud para LIC-2024-024 está siendo revisada por el equipo de Licicar.'),
  (3,  'solicitud_actualizada', 'Solicitud recibida',
   'Hemos recibido tu solicitud para LIC-2024-014. La revisaremos en breve.'),
  (4,  'cambio_estado',         'Licitación en proceso',
   'La licitación LIC-2024-002 en la que participas ha avanzado a estado En proceso.'),
  (5,  'cambio_estado',         'Licitación aceptada',
   'La licitación LIC-2024-003 en la que participaste ha sido adjudicada con éxito.'),
  (6,  'cambio_estado',         'Licitación aceptada',
   'La licitación LIC-2024-017 ha sido adjudicada. Enhorabuena.'),
  (7,  'solicitud_actualizada', 'Solicitud recibida',
   'Hemos recibido tu solicitud para LIC-2024-018. La revisaremos en breve.'),
  (8,  'cambio_estado',         'Oferta presentada',
   'La licitación LIC-2024-021 ha avanzado a estado Presentada.'),
  (9,  'cambio_estado',         'Licitación aceptada',
   'La licitación LIC-2024-009 ha sido adjudicada a Norte Motor Bilbao.'),
  (10, 'cambio_estado',         'Oferta presentada',
   'La licitación LIC-2024-010 ha avanzado a Presentada. Pendiente de resolución.'),
  (11, 'nueva_licitacion',      'Nueva licitación disponible',
   'Se ha publicado LIC-2024-011: Vehículos eléctricos para empresa hotelera en Alicante.'),
  (12, 'cambio_estado',         'Licitación rechazada',
   'La licitación LIC-2024-012 no fue adjudicada. Contacta con Licicar para más información.'),
  (15, 'cambio_estado',         'Solicitud en proceso',
   'Tu solicitud para LIC-2024-015 ha avanzado. Elaborando oferta técnica.'),
  (17, 'nueva_licitacion',      'Nueva licitación disponible',
   'Se ha publicado LIC-2024-004: Turismos híbridos para administración pública de Valencia.');
