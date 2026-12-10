-- =====================================================================
-- 07_verificar_integridad_demo.sql
-- Caso T-10 del plan de pruebas: la base de datos rechaza los datos inválidos.
-- Es el bloque E de 03_verificar_tablas.sql, pero sirve con los datos de demostración
-- (06_datos_demo.sql), que es lo que tiene el servidor de AWS. Los intentos que dependen de una
-- fila existente (población repetida, correo repetido) la toman de la propia base.
--
-- NO deja datos: cada intento inválido se deshace aunque fuera aceptado.
--
-- Cómo ejecutarlo en el servidor (EC2 Instance Connect):
--   sudo -u postgres psql -d cesfam_santa_rosa -f /opt/cesfam/database/07_verificar_integridad_demo.sql
-- o pegarlo en el Query Tool de pgAdmin: los resultados salen en la pestaña "Messages".
-- Resultado esperado: 8 líneas "OK (rechazado)" y al final "Resultado: 8 de 8 ...".
-- =====================================================================
DO $$
DECLARE
    rechazados integer := 0;
    v_indicador integer;
    v_periodo   text;
    v_usuario   integer;
    v_email     text;
    v_pob_ind   integer;
    v_pob_per   text;
BEGIN
    SELECT id INTO v_usuario   FROM usuario ORDER BY id LIMIT 1;
    SELECT id INTO v_indicador FROM indicador ORDER BY id LIMIT 1;
    SELECT email INTO v_email  FROM usuario ORDER BY id LIMIT 1;
    SELECT indicador_id, periodo INTO v_pob_ind, v_pob_per FROM poblacion_denominador ORDER BY id LIMIT 1;
    SELECT periodo INTO v_periodo FROM poblacion_denominador ORDER BY id LIMIT 1;

    -- 1. Población negativa
    BEGIN
        INSERT INTO poblacion_denominador (indicador_id, periodo, valor, usuario_id)
        VALUES (v_pob_ind, '2099-01', -5, v_usuario);
        RAISE EXCEPTION 'ACEPTADO';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM = 'ACEPTADO' THEN RAISE NOTICE 'FALLO: aceptó población negativa';
        ELSE rechazados := rechazados + 1; RAISE NOTICE 'OK (rechazado): población negativa -> %', SQLERRM;
        END IF;
    END;

    -- 2. Misma población dos veces para el mismo indicador y período (se repite una fila que ya existe)
    BEGIN
        INSERT INTO poblacion_denominador (indicador_id, periodo, valor, usuario_id)
        VALUES (v_pob_ind, v_pob_per, 1600, v_usuario);
        RAISE EXCEPTION 'ACEPTADO';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM = 'ACEPTADO' THEN RAISE NOTICE 'FALLO: aceptó población duplicada';
        ELSE rechazados := rechazados + 1; RAISE NOTICE 'OK (rechazado): población duplicada -> %', SQLERRM;
        END IF;
    END;

    -- 3. Período con formato inválido
    BEGIN
        INSERT INTO carga_rem (periodo, archivo_nombre, usuario_id)
        VALUES ('2026-13', 'x.xlsx', v_usuario);
        RAISE EXCEPTION 'ACEPTADO';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM = 'ACEPTADO' THEN RAISE NOTICE 'FALLO: aceptó período 2026-13';
        ELSE rechazados := rechazados + 1; RAISE NOTICE 'OK (rechazado): período 2026-13 -> %', SQLERRM;
        END IF;
    END;

    -- 4. Correo repetido (se usa el de un usuario que ya existe)
    BEGIN
        INSERT INTO usuario (nombre, email, password_hash, rol_id)
        VALUES ('Otro', v_email, 'HASH_DE_EJEMPLO_NO_REAL', 3);
        RAISE EXCEPTION 'ACEPTADO';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM = 'ACEPTADO' THEN RAISE NOTICE 'FALLO: aceptó correo repetido';
        ELSE rechazados := rechazados + 1; RAISE NOTICE 'OK (rechazado): correo repetido -> %', SQLERRM;
        END IF;
    END;

    -- 5. Jefe de Programa sin programa
    BEGIN
        INSERT INTO usuario (nombre, email, password_hash, rol_id)
        VALUES ('Jefe sin programa', 'jefe.x@ejemplo.cl', 'HASH_DE_EJEMPLO_NO_REAL', 4);
        RAISE EXCEPTION 'ACEPTADO';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM = 'ACEPTADO' THEN RAISE NOTICE 'FALLO: aceptó Jefe sin programa';
        ELSE rechazados := rechazados + 1; RAISE NOTICE 'OK (rechazado): Jefe sin programa -> %', SQLERRM;
        END IF;
    END;

    -- 6. Indicador con denominador del REM pero sin celda
    BEGIN
        INSERT INTO indicador (nombre, programa_id, rem_codigo, celda_numerador,
                               origen_denominador, celda_denominador, meta_nacional)
        VALUES ('Prueba', (SELECT id FROM programa ORDER BY id LIMIT 1), 'REM-X', 'A1', 'REM', NULL, 50);
        RAISE EXCEPTION 'ACEPTADO';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM = 'ACEPTADO' THEN RAISE NOTICE 'FALLO: aceptó indicador REM sin celda';
        ELSE rechazados := rechazados + 1; RAISE NOTICE 'OK (rechazado): indicador REM sin celda -> %', SQLERRM;
        END IF;
    END;

    -- 7. Comentario vacío
    BEGIN
        INSERT INTO comentario_indicador (indicador_id, usuario_id, periodo, texto)
        VALUES (v_indicador, v_usuario, COALESCE(v_periodo, '2026-06'), '   ');
        RAISE EXCEPTION 'ACEPTADO';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM = 'ACEPTADO' THEN RAISE NOTICE 'FALLO: aceptó comentario vacío';
        ELSE rechazados := rechazados + 1; RAISE NOTICE 'OK (rechazado): comentario vacío -> %', SQLERRM;
        END IF;
    END;

    -- 8. Comentario sobre un indicador que no existe
    BEGIN
        INSERT INTO comentario_indicador (indicador_id, usuario_id, periodo, texto)
        VALUES (999999, v_usuario, COALESCE(v_periodo, '2026-06'), 'Hola');
        RAISE EXCEPTION 'ACEPTADO';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM = 'ACEPTADO' THEN RAISE NOTICE 'FALLO: aceptó indicador inexistente';
        ELSE rechazados := rechazados + 1; RAISE NOTICE 'OK (rechazado): indicador inexistente -> %', SQLERRM;
        END IF;
    END;

    RAISE NOTICE 'Resultado: % de 8 intentos inválidos fueron rechazados por la base de datos', rechazados;
END;
$$;
