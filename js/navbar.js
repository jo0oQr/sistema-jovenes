// ===== Componente: menú inferior =====
// Se escribe UNA vez aquí y se usa en todas las páginas.
// Uso en el HTML:  <nav id="nav-inferior" data-activa="calendario"></nav>

// Lista de opciones del menú (para agregar una, solo se suma aquí)
const OPCIONES_NAV = [
    {
        id: "calendario",
        texto: "Calendario",
        href: "calendario.html",
        icono: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>'
    },
    {
        id: "jovenes",
        texto: "Jóvenes",
        href: "jovenes.html",
        icono: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-6 6.5-6s6.5 2.5 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2 .7 3.5 2.6 3.5 5.5"/>'
    },
    {
        id: "ventas",
        texto: "Ventas",
        href: "ventas.html",
        icono: '<path d="M3 12V4h8l10 10-8 8L3 12z"/><circle cx="7.5" cy="8.5" r="1"/>'
    },
    {
        id: "tesoreria",
        texto: "Tesorería",
        href: "tesoreria.html",
        icono: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14.5" r="1"/>'
    }
];

function crearNav() {
    const nav = document.getElementById("nav-inferior");
    if (!nav) return;

    nav.className = "nav-inferior";
    const activa = nav.dataset.activa; // lee data-activa del HTML
    const rolGuardado = sessionStorage.getItem("sj_rol_actual");

    if (rolGuardado === "joven") {
        nav.style.display = "none";
    }

    const contenido = document.createElement("div");
    contenido.className = "nav-inferior__contenido";

    const dot = document.createElement("span");
    dot.className = "nav-dot";
    dot.setAttribute("aria-hidden", "true");

    function posicionarDot(enlace, sinAnimacion) {
        if (!enlace) return;
        if (sinAnimacion) {
            dot.style.transition = "none";
        }
        const centro = enlace.offsetLeft + enlace.offsetWidth / 2;
        dot.style.transform = "translateX(" + centro + "px)";
        if (sinAnimacion) {
            dot.offsetWidth; // fuerza reflujo antes de reactivar la transición
            dot.style.transition = "";
        }
    }

    let enlaceActivo = null;

    OPCIONES_NAV.forEach(function (op) {
        const enlace = document.createElement("a");
        enlace.href = op.href;
        if (op.id === activa) {
            enlace.classList.add("activa");
            enlace.setAttribute("aria-current", "page");
            enlaceActivo = enlace;
        }
        if (rolGuardado === "tesorera" && op.id !== "calendario" && op.id !== "ventas" && op.id !== "tesoreria") {
            enlace.style.display = "none";
        }
        enlace.innerHTML =
            '<svg viewBox="0 0 24 24" aria-hidden="true">' + op.icono + "</svg>" +
            "<span>" + op.texto + "</span>";

        enlace.addEventListener("click", function (e) {
            if (enlace.classList.contains("activa")) {
                e.preventDefault();
                return;
            }
            e.preventDefault();

            if (enlaceActivo) {
                enlaceActivo.classList.remove("activa");
                enlaceActivo.removeAttribute("aria-current");
            }
            enlace.classList.add("activa");
            enlace.setAttribute("aria-current", "page");
            enlaceActivo = enlace;

            posicionarDot(enlace, false);

            const pantalla = document.querySelector(".pantalla");
            if (pantalla) pantalla.classList.add("pantalla--saliendo");

            setTimeout(function () {
                location.href = enlace.href;
            }, 500);
        });

        contenido.appendChild(enlace);
    });

    contenido.appendChild(dot);
    nav.appendChild(contenido);

    posicionarDot(enlaceActivo, true);
    window.reposicionarNavDot = function () {
        posicionarDot(enlaceActivo, true);
    };
    window.addEventListener("resize", function () {
        posicionarDot(enlaceActivo, true);
    });
}

crearNav();