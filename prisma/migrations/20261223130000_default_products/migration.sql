-- Productos por defecto (85): precios de la tienda pública de Prolimpio leídos el
-- 2026-12-23. La tienda publica con IVA: acá va round(precio / 1.22, 2). Solo
-- agrega; volver a correrla no pisa lo editado ni desarchiva nada. La hora es
-- mediodía UTC para que en Montevideo sea el mismo día.
INSERT INTO "Product" ("id", "name", "presentation", "category", "supplier", "supplierUrl", "netPrice", "ivaPercent", "priceCheckedAt", "defaultKey", "updatedAt")
SELECT v."id", v."name", v."presentation", v."category", 'Prolimpio', v."url", v."netPrice", 22, TIMESTAMP '2026-12-23 12:00:00', v."key", CURRENT_TIMESTAMP
FROM (VALUES
  ('prolimpio-agua-lavandina-5l', 'Agua lavandina', '5 L', 'Químicos', 'https://www.prolimpio.com.uy/producto/agua-lavandina-5-lt/', 187.70, 'prolimpio-agua-lavandina-5l'),
  ('prolimpio-detergente-clasico-5l', 'Detergente clásico concentrado', '5 L', 'Químicos', 'https://www.prolimpio.com.uy/producto/detergente-clasico-concentrado-para-todo-uso-5-litros/', 226.23, 'prolimpio-detergente-clasico-5l'),
  ('prolimpio-detergente-pesado-5l', 'Detergente servicio pesado', '5 L', 'Químicos', 'https://www.prolimpio.com.uy/producto/detergente-servicio-pesado-5-litros/', 438.52, 'prolimpio-detergente-pesado-5l'),
  ('prolimpio-desengrasante-universal-5l', 'Desengrasante universal', '5 L', 'Químicos', 'https://www.prolimpio.com.uy/producto/desengrasante-universal-5-litros/', 816.39, 'prolimpio-desengrasante-universal-5l'),
  ('prolimpio-antigrasa-5l', 'Antigrasa usos múltiples', '5 L', 'Químicos', 'https://www.prolimpio.com.uy/producto/anti-grasa-en-5-litros-para-usos-multiples/', 499.18, 'prolimpio-antigrasa-5l'),
  ('prolimpio-limpiador-lavanda-5l', 'Limpiador desinfectante lavanda', '5 L', 'Químicos', 'https://www.prolimpio.com.uy/producto/limpiador-desinfectante-y-perfumador-lavanda-5lt/', 248.36, 'prolimpio-limpiador-lavanda-5l'),
  ('prolimpio-bactipro-5l', 'Desinfectante sin cloro Bactipro', '5 L', 'Químicos', 'https://www.prolimpio.com.uy/producto/bactipro-desinfectante-y-bactericida-libre-de-cloro-5-litros/', 397.54, 'prolimpio-bactipro-5l'),
  ('prolimpio-limpiavidrios-5l', 'Limpiavidrios', '5 L', 'Químicos', 'https://www.prolimpio.com.uy/producto/limpia-vidrio-5lt-liquido-para-todo-tipo-de-vidrios/', 406.56, 'prolimpio-limpiavidrios-5l'),
  ('prolimpio-alcohol-70-1l', 'Alcohol 70 %', '1 L', 'Químicos', 'https://www.prolimpio.com.uy/producto/alcohol-rectificado-sanitizante-al-70-prolimpio/', 136.07, 'prolimpio-alcohol-70-1l'),
  ('prolimpio-limpiabanos-500ml', 'Limpiabaños', '500 ml con gatillo', 'Químicos', 'https://www.prolimpio.com.uy/producto/limpia-banos-500ml-con-gatillo-para-limpiezas-profundas/', 122.13, 'prolimpio-limpiabanos-500ml'),
  ('prolimpio-limpiabanos-5l', 'Limpiabaños', '5 L', 'Químicos', 'https://www.prolimpio.com.uy/producto/limpia-banos-5-litros-para-limpiezas-profundas/', 713.11, 'prolimpio-limpiabanos-5l'),
  ('prolimpio-quitasarro-1l', 'Quitasarro', '1 L', 'Químicos', 'https://www.prolimpio.com.uy/producto/quita-sarro/', 135.25, 'prolimpio-quitasarro-1l'),
  ('prolimpio-cif-crema-750cc', 'Cif crema original', '750 cc', 'Químicos', 'https://www.prolimpio.com.uy/producto/cif-crema-multiuso-original/', 154.10, 'prolimpio-cif-crema-750cc'),
  ('prolimpio-lustramuebles-1l', 'Lustramuebles', '1 L', 'Químicos', 'https://www.prolimpio.com.uy/producto/lustra-mueble-1-lt-brillo-y-proteccion-para-madera/', 277.05, 'prolimpio-lustramuebles-1l'),
  ('prolimpio-cera-acrilica-5l', 'Cera acrílica incolora', '5 L', 'Químicos', 'https://www.prolimpio.com.uy/producto/cera-al-agua-acrilica-auto-brillo-incolora-5-litros/', 522.95, 'prolimpio-cera-acrilica-5l'),
  ('prolimpio-jabon-manos-5l', 'Jabón líquido para manos', '5 L', 'Químicos', 'https://www.prolimpio.com.uy/producto/jabon-liquido-para-manos-original-5-litros/', 645.90, 'prolimpio-jabon-manos-5l'),
  ('prolimpio-bolsa-50x56-30u', 'Bolsa de residuos 50 x 56 cm', 'Rollo de 30', 'Bolsas', 'https://www.prolimpio.com.uy/producto/bolsa-de-residuos-50x56cm-30-unidades-en-rollo-herradura/', 74.59, 'prolimpio-bolsa-50x56-30u'),
  ('prolimpio-bolsa-50x56-100u', 'Bolsa de residuos 50 x 56 cm', 'Rollo de 100', 'Bolsas', 'https://www.prolimpio.com.uy/producto/bolsa-de-residuos-50-x-56-cm-100-unidades-en-rollo-herradura/', 229.51, 'prolimpio-bolsa-50x56-100u'),
  ('prolimpio-bolsa-100x120-10u', 'Bolsa de residuos 100 x 120 cm', 'Rollo de 10', 'Bolsas', 'https://www.prolimpio.com.uy/producto/bolsa-de-residuos-100x120-cm-10-unidades-en-rollo-herradura/', 166.39, 'prolimpio-bolsa-100x120-10u'),
  ('prolimpio-microfibra-jaspe-3u', 'Paño de microfibra Jaspe', 'Pack de 3, 28,5 x 30 cm', 'Paños y esponjas', 'https://www.prolimpio.com.uy/producto/pano-de-microfibra-jaspe-x3-unidades/', 140.16, 'prolimpio-microfibra-jaspe-3u'),
  ('prolimpio-microfibra-vidrios', 'Paño de microfibra para vidrios', '35 x 35 cm', 'Paños y esponjas', 'https://www.prolimpio.com.uy/producto/pano-microfibra-vidrios/', 101.64, 'prolimpio-microfibra-vidrios'),
  ('prolimpio-rejilla-microfibra', 'Rejilla de microfibra', '50 x 55 cm', 'Paños y esponjas', 'https://www.prolimpio.com.uy/producto/rejilla-microfibra-multiuso-50x55cm-super-absorbente-duramas-atersa/', 75.41, 'prolimpio-rejilla-microfibra'),
  ('prolimpio-pano-de-piso', 'Paño de piso', '54 x 65 cm', 'Paños y esponjas', 'https://www.prolimpio.com.uy/producto/pano-de-piso-extra-grande-blanco-54-x-65-cm-duramas/', 74.59, 'prolimpio-pano-de-piso'),
  ('prolimpio-esponja-delicada', 'Esponja para superficies delicadas', '3 esponjas x 2', 'Paños y esponjas', 'https://www.prolimpio.com.uy/producto/esponja-jaspe-cuadritos-superficies-delicadas/', 126.23, 'prolimpio-esponja-delicada'),
  ('prolimpio-fibra-jaspe-3u', 'Fibra Jaspe', 'Pack de 3, 10 x 26 cm', 'Paños y esponjas', 'https://www.prolimpio.com.uy/producto/pads-fibras-10x26-jaspe/', 84.43, 'prolimpio-fibra-jaspe-3u'),
  ('prolimpio-guante-bicolor', 'Guantes de goma bicolor', 'Talle 8', 'Descartables y guantes', 'https://www.prolimpio.com.uy/producto/guante-de-goma-bicolor-super-resistentes-sintalc-n8/', 160.66, 'prolimpio-guante-bicolor'),
  ('prolimpio-guante-domestico', 'Guantes de goma domésticos', 'Talle 9', 'Descartables y guantes', 'https://www.prolimpio.com.uy/producto/guante-de-goma-domestico-sintalc-n9/', 140.98, 'prolimpio-guante-domestico'),
  ('prolimpio-lampazo-ideal', 'Lampazo de goma Ideal', '40 cm, con cabo', 'Herramientas', 'https://www.prolimpio.com.uy/producto/lampazo-ideal-con-cabo-40-cm-prolimpio-limpieza/', 247.54, 'prolimpio-lampazo-ideal'),
  ('prolimpio-lampazo-limpiamas', 'Lampazo LimpiaMás', '40 cm, con cabo', 'Herramientas', 'https://www.prolimpio.com.uy/producto/lampazo-con-cabo-limpiamas/', 130.33, 'prolimpio-lampazo-limpiamas'),
  ('prolimpio-escoba-doble-barrido', 'Escoba doble barrido LimpiaMás', '32 cm, con cabo', 'Herramientas', 'https://www.prolimpio.com.uy/producto/escoba-doble-barrido-con-cabo-limpiamas/', 105.74, 'prolimpio-escoba-doble-barrido'),
  ('prolimpio-escoba-novica', 'Escoba Novica multiuso', '31,5 cm', 'Herramientas', 'https://www.prolimpio.com.uy/producto/escoba-novica-original-multiuso-duo/', 294.26, 'prolimpio-escoba-novica'),
  ('prolimpio-pala-mango-largo', 'Pala con mango largo', NULL, 'Herramientas', 'https://www.prolimpio.com.uy/producto/pala-con-mango-largo-ideal/', 226.23, 'prolimpio-pala-mango-largo'),
  ('prolimpio-balde-10l', 'Balde', '10 L', 'Herramientas', 'https://www.prolimpio.com.uy/producto/balde-economico-negro-de-pvc-para-limpieza/', 90.98, 'prolimpio-balde-10l'),
  ('prolimpio-escobilla-bano', 'Escobilla de baño', 'Con base', 'Herramientas', 'https://www.prolimpio.com.uy/producto/cepillo-escobilla-para-bano-limpia-inodoro-con-base/', 80.33, 'prolimpio-escobilla-bano')
) AS v("id", "name", "presentation", "category", "url", "netPrice", "key")
ON CONFLICT ("defaultKey") DO NOTHING;
