const respuestas = {
    personas: null,
    dispositivos: null,
    uso: new Set(),
    tv: null,
    contenido: new Set()
};

const canalesDestacados = {
    peliculas: {
        tv:    ['Cinema', 'West', 'Cine Premium', 'FMH Movies', 'Golden Edge', 'Golden Premier'],
        l1:    ['Cinema', 'West', 'TNT', 'Warner Channel', 'TNT Series', 'Golden Premier'],
        sport: ['Cinema', 'West', 'TNT', 'Warner Channel', 'Sony Channel', 'A&E', 'AXN', 'Space', 'TCM']
    },
    deportes_nac: {
        tv:    ['Azteca Deportes Network', 'Titan'],
        l1:    ['Liga 1 MAX', 'Liga 1', 'Azteca Deportes Network', 'Titan'],
        sport: ['Liga 1 MAX', 'Liga 1', 'Azteca Deportes Network', 'ESPN 1 al 7']
    },
    deportes_int: {
        sport: ['ESPN', 'ESPN 2', 'ESPN 3', 'ESPN 4', 'ESPN 5', 'ESPN 6', 'ESPN 7']
    },
    infantil: {
        tv:    ['DM Kids TV', 'FMH Kids', 'Clan HD', 'Kidoo', 'Canal Infantil'],
        l1:    ['DM Kids TV', 'FMH Kids', 'Clan HD', 'Kidoo', 'Canal Infantil'],
        sport: ['DM Kids TV', 'FMH Kids', 'Clan HD', 'Cartoon Network', 'Discovery Kids', 'Disney Channel', 'Disney Junior']
    },
    infantil_premium: {
        sport: ['Cartoon Network', 'Cartoonito', 'Discovery Kids', 'Disney Channel', 'Disney Junior', 'DM Kids TV', 'FMH Kids', 'Clan HD']
    },
    documentales: {
        tv:    ['Love Nature'],
        l1:    ['Discovery Channel', 'Animal Planet', 'Discovery H&H', 'Investigation Discovery', 'Discovery Science', 'Discovery Turbo', 'Love Nature'],
        sport: ['Discovery Channel', 'Animal Planet', 'Discovery H&H', 'Investigation Discovery', 'Discovery Science', 'Discovery Turbo', 'Love Nature']
    },
    noticias: {
        tv:    ['RPP', 'Exitosa', 'TV Perú', 'Panamericana HD'],
        l1:    ['RPP', 'Exitosa', 'TV Perú', 'CNN Español', 'CNN Internacional'],
        sport: ['RPP', 'Exitosa', 'TV Perú', 'CNN Español', 'CNN Internacional']
    }
};

function selChip(el, grupo, multi) {
    const contenedor = document.getElementById(grupo);

    if (!multi) {
        contenedor.querySelectorAll('.chip').forEach(c => c.classList.remove('activo'));
        el.classList.add('activo');
        respuestas[grupo] = el.dataset.val;

        if (grupo === 'tv') {
            const bloqueContenido = document.getElementById('bloque-contenido');
            if (el.dataset.val === 'si') {
                bloqueContenido.classList.remove('oculto');
            } else {
                bloqueContenido.classList.add('oculto');
                respuestas.contenido.clear();
                document.getElementById('contenido')
                    .querySelectorAll('.chip')
                    .forEach(c => c.classList.remove('activo'));
            }
        }
    } else {
        el.classList.toggle('activo');
        const val = el.dataset.val;
        if (respuestas[grupo].has(val)) {
            respuestas[grupo].delete(val);
        } else {
            respuestas[grupo].add(val);
        }
    }
}

function recomendar() {
    const resultado = document.getElementById('resultado');

    if (!respuestas.personas)
        return mostrarError('Indica cuántas personas usan internet en casa.');
    if (!respuestas.dispositivos)
        return mostrarError('Indica cuántos dispositivos se conectan.');
    if (respuestas.uso.size === 0)
        return mostrarError('Indica para qué usan el internet.');
    if (!respuestas.tv)
        return mostrarError('Indica si el cliente quiere agregar TV.');
    if (respuestas.tv === 'si' && respuestas.contenido.size === 0)
        return mostrarError('Indica qué contenido le interesa ver.');

    // ── LÓGICA DE VELOCIDAD ──────────────────────────────────────────
    const personas     = Number(respuestas.personas);
    const dispositivos = Number(respuestas.dispositivos);
    const gaming       = respuestas.uso.has('gaming');
    const streaming    = respuestas.uso.has('streaming');
    const trabajo      = respuestas.uso.has('trabajo');

    let mbpsMin  = 500;
    let razonVel = [];

    if (personas >= 6) {
        mbpsMin = Math.max(mbpsMin, 2500);
        razonVel.push('5 o más personas en casa');
    } else if (personas >= 4) {
        mbpsMin = Math.max(mbpsMin, 1500);
        razonVel.push('familia de 3 a 4 personas');
    }

    if (dispositivos >= 12) {
        mbpsMin = Math.max(mbpsMin, 2500);
        razonVel.push('más de 10 dispositivos conectados');
    } else if (dispositivos >= 8) {
        mbpsMin = Math.max(mbpsMin, 1500);
        razonVel.push('entre 6 y 10 dispositivos conectados');
    } else if (dispositivos >= 5) {
        mbpsMin = Math.max(mbpsMin, 1500);
        razonVel.push('entre 3 y 5 dispositivos conectados');
    }

    if (gaming) {
        mbpsMin = Math.max(mbpsMin, 1500);
        razonVel.push('videojuegos online (WiFi 6 reduce la latencia hasta 75%, clave para gaming)');
    }

    if (streaming && personas >= 4) {
        mbpsMin = Math.max(mbpsMin, 1500);
        razonVel.push('streaming simultáneo en varios dispositivos (cada stream 4K usa ~25 Mbps)');
    }

    if (trabajo && personas >= 4) {
        mbpsMin = Math.max(mbpsMin, 1500);
        razonVel.push('videollamadas de trabajo simultáneas (Zoom/Teams en HD requiere ~5 Mbps por llamada)');
    }

    if (gaming && dispositivos >= 12) {
        mbpsMin = 5000;
        razonVel.push('combinación de gaming competitivo y más de 10 dispositivos simultáneos');
    }

    if (razonVel.length === 0) {
        razonVel.push('uso individual o en pareja con pocos dispositivos — 500 Mbps cubre con amplio margen');
    }

    // ── LÓGICA DE PLAN TV ────────────────────────────────────────────
    const conTV            = respuestas.tv === 'si';
    const contenido        = respuestas.contenido;
    const deportes_int     = contenido.has('deportes_int');
    const deportes_nac     = contenido.has('deportes_nac');
    const infantil_premium = contenido.has('infantil_premium');

    let planId, planNombre, canales, razonPlan, planKey;

    if (!conTV) {
        planId     = 'solo';
        planNombre = 'Internet 100% Fibra Óptica';
        canales    = null;
        razonPlan  = 'El cliente solo necesita internet, sin TV.';
        planKey    = null;
    } else if (deportes_int || infantil_premium) {
        planId     = 'sport';
        planNombre = 'Fibra Óptica + Mi Fibra TV + Sport Max';
        canales    = 95;
        planKey    = 'sport';
        if (deportes_int && infantil_premium) {
            razonPlan = 'Sport Max es el único paquete que incluye ESPN 1 al 7 para deportes internacionales, y canales como Cartoon Network y Disney Channel para los niños.';
        } else if (deportes_int) {
            razonPlan = 'Sport Max es el único paquete que incluye ESPN 1 al 7, indispensable para ver deportes internacionales.';
        } else {
            razonPlan = 'Sport Max es el único paquete que incluye Cartoon Network, Disney Channel y Discovery Kids — la opción más completa para contenido infantil premium.';
        }
    } else if (deportes_nac) {
        planId     = 'l1';
        planNombre = 'Fibra Óptica + Mi Fibra TV + L1MAX';
        canales    = 85;
        razonPlan  = 'L1MAX incluye Liga 1 MAX y Liga 1 para ver fútbol peruano, más un paquete completo de canales de documentales y series internacionales.';
        planKey    = 'l1';
    } else {
        planId     = 'tv';
        planNombre = 'Fibra Óptica + Mi Fibra TV';
        canales    = 60;
        razonPlan  = 'Mi Fibra TV cubre los intereses del cliente con películas, series, canales infantiles, noticias y musicales.';
        planKey    = 'tv';
    }

    // ── CANALES RELEVANTES ───────────────────────────────────────────
    const etiquetas = {
        peliculas:        'Películas y series',
        deportes_nac:     'Deportes nacionales',
        deportes_int:     'Deportes internacionales',
        infantil:         'Infantil',
        infantil_premium: 'Infantil premium',
        documentales:     'Documentales',
        noticias:         'Noticias'
    };

    let canalesTexto = [];
    if (planKey) {
        contenido.forEach(interes => {
            const grupo = canalesDestacados[interes];
            if (grupo) {
                const lista = grupo[planKey] || grupo['tv'] || [];
                if (lista.length > 0) {
                    canalesTexto.push(
                        `<strong>${etiquetas[interes]}:</strong> ${lista.slice(0, 4).join(', ')}${lista.length > 4 ? ' y más' : ''}`
                    );
                }
            }
        });
    }

    // ── TABLA DE PRECIOS ─────────────────────────────────────────────
    const precios = {
        500:  { solo: [59.90, 79.90],   tv: [60.90, 89.90],   l1: [60.90, 104.90],  sport: [79.90, 129.90]  },
        1500: { solo: [69.90, 99.90],   tv: [70.90, 109.90],  l1: [70.90, 124.90],  sport: [89.90, 149.90]  },
        2500: { solo: [89.90, 129.90],  tv: [90.90, 139.90],  l1: [89.90, 139.90],  sport: [109.90, 159.90] },
        5000: { solo: [119.90, 189.90], tv: [120.90, 199.90], l1: [119.90, 199.90], sport: [139.90, 219.90] }
    };

    const velocidades = [
        { mbps: 500,  label: '500 Mbps',  promo: '+1000 Mbps x 6 meses',  wifi: 'Router WiFi 5' },
        { mbps: 1500, label: '1500 Mbps', promo: '+2000 Mbps x 6 meses',  wifi: 'Router WiFi 6' },
        { mbps: 2500, label: '2500 Mbps', promo: '+3000 Mbps x 12 meses', wifi: 'Router WiFi 6' },
        { mbps: 5000, label: '5000 Mbps', promo: null,                     wifi: 'Router WiFi 6' }
    ];

    const velsDisponibles = velocidades.filter(v => v.mbps >= mbpsMin);

    // ── CONSTRUIR HTML ───────────────────────────────────────────────
    let html = '';

    html += `
        <div class="res-plan">
            <div class="res-plan-nombre">✅ ${planNombre}</div>
            ${canales ? `<div class="res-plan-canales">📺 ${canales} canales incluidos</div>` : ''}
            <div class="res-razon">
                <strong>¿Por qué este plan?</strong><br>${razonPlan}
            </div>
        </div>
    `;

    if (canalesTexto.length > 0) {
        html += `
            <div class="res-canales-destaque">
                <strong>Canales según sus intereses:</strong><br>
                ${canalesTexto.join('<br>')}
            </div>
        `;
    }

    html += `<div class="velocidades">`;
    velsDisponibles.forEach((v, i) => {
        const p = precios[v.mbps][planId];
        html += `
            <div class="vel-card ${i === 0 ? 'destacado' : ''}">
                ${i === 0 ? '<div class="vel-sugerido">Sugerido</div>' : ''}
                <div class="vel-mbps">${v.label}</div>
                ${v.promo ? `<div class="vel-promo">${v.promo}</div>` : ''}
                <div class="vel-precio">S/ ${p[0].toFixed(2)}</div>
                <div class="vel-despues">Después S/ ${p[1].toFixed(2)}</div>
                <div class="vel-wifi">📶 ${v.wifi}</div>
            </div>
        `;
    });
    html += `</div>`;

    html += `
        <div class="res-razon" style="margin-bottom:14px;">
            <strong>¿Por qué esta velocidad?</strong><br>
            Se recomienda desde <strong>${velsDisponibles[0].label}</strong> por: ${razonVel.join(', ')}.
            ${mbpsMin >= 1500
                ? ' Incluye <strong>router WiFi 6</strong>, que maneja múltiples dispositivos simultáneos con menor latencia.'
                : ' Incluye <strong>router WiFi 5</strong>, ideal para este perfil de uso.'}
        </div>
    `;

    html += `
        <div class="nota-zona">
            <strong>Lima Norte</strong> (Comas, Independencia, Los Olivos, SMP) y Callao: <strong>4 meses</strong> de descuento.<br>
            <strong>Resto de Lima:</strong> <strong>6 meses</strong> de descuento.
        </div>
    `;

    resultado.innerHTML = html;
    resultado.classList.add('visible');
    resultado.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function mostrarError(mensaje) {
    const resultado = document.getElementById('resultado');
    resultado.classList.add('visible');
    resultado.innerHTML = `<div class="error-msg">⚠️ ${mensaje}</div>`;
    resultado.scrollIntoView({ behavior: 'smooth', block: 'start' });
}